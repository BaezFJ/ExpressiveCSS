import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { checkContrast, composite, contrastRatio, parseColor } from '../scripts/lib/contrast.mjs';
import { classifyTargets } from '../scripts/lib/touch-targets.mjs';

const cli = (...args) => {
  const result = spawnSync(process.execPath, ['scripts/lib/contrast.mjs', ...args], { encoding: 'utf8' });
  return { code: result.status, json: result.stdout ? JSON.parse(result.stdout) : null, stderr: result.stderr };
};

test('contrast parser reads hex and rgb() forms and rejects what it cannot resolve', () => {
  assert.deepEqual(parseColor('#fff'), [255, 255, 255, 1]);
  assert.deepEqual(parseColor('#00000080'), [0, 0, 0, 128 / 255]);
  assert.deepEqual(parseColor('#1A2b3C'), [26, 43, 60, 1]);
  assert.deepEqual(parseColor('rgb(10, 20, 30)'), [10, 20, 30, 1]);
  assert.deepEqual(parseColor('rgba(10,20,30,0.5)'), [10, 20, 30, 0.5]);
  assert.deepEqual(parseColor('rgb(10 20 30 / 25%)'), [10, 20, 30, 0.25]);
  assert.deepEqual(parseColor('rgb(100% 0% 50%)'), [255, 0, 127.5, 1]);
  for (const value of ['red', 'oklch(0.5 0.1 200)', '#12', 'rgb(1,2)', '', 'var(--md-sys-color-primary)', 'rgb(0 0 0 0.5)', 'rgb(1,2,3/0.5)', 'rgb(1, 2 3)']) assert.throws(() => parseColor(value), /Unsupported color/);
});

test('contrast ratios follow WCAG relative luminance and are never rounded up', () => {
  assert.equal(contrastRatio([0, 0, 0, 1], [255, 255, 255, 1]), 21);
  assert.equal(contrastRatio([255, 255, 255, 1], [255, 255, 255, 1]), 1);
  const gray = checkContrast({ fg: '#777', bg: '#fff' });
  assert.equal(gray.ratio, 4.47, 'Math.round would report 4.48');
  assert.equal(gray.results.text.pass, false);
  assert.equal(gray.results.text.threshold, 4.5);
  assert.equal(gray.results.text.criterion, 'WCAG 2.2 SC 1.4.3 (AA)');
  assert.equal(gray.results.nonText.pass, true);
  assert.equal(gray.results.enhanced.pass, false);
  assert.equal(checkContrast({ fg: '#767676', bg: '#ffffff' }).results.text.pass, true);
});

test('large text uses the 3:1 threshold only at 24px, or 18.67px when bold', () => {
  assert.equal(checkContrast({ fg: '#777', bg: '#fff', sizePx: 24 }).results.text.pass, true);
  assert.equal(checkContrast({ fg: '#777', bg: '#fff', sizePx: 23.9 }).results.text.pass, false);
  assert.equal(checkContrast({ fg: '#777', bg: '#fff', sizePx: 18.67, bold: true }).large, true);
  assert.equal(checkContrast({ fg: '#777', bg: '#fff', sizePx: 18.67, bold: false }).large, false);
  assert.equal(checkContrast({ fg: '#777', bg: '#fff', sizePx: 18.5, bold: true }).large, false);
  assert.equal(checkContrast({ fg: '#777', bg: '#fff', sizePx: 24 }).results.enhanced.threshold, 4.5);
});

test('translucent foregrounds composite over the background; translucent backgrounds need a backdrop', () => {
  assert.deepEqual(composite([0, 0, 0, 0.5], [255, 255, 255, 1]), [127.5, 127.5, 127.5, 1]);
  const half = checkContrast({ fg: 'rgba(0,0,0,0.5)', bg: '#fff' });
  assert.equal(half.ratio, Math.floor(contrastRatio([127.5, 127.5, 127.5, 1], [255, 255, 255, 1]) * 100) / 100);
  assert.deepEqual(half.foreground.composited, [127.5, 127.5, 127.5]);
  assert.throws(() => checkContrast({ fg: '#000', bg: 'rgba(255,255,255,0.5)' }), /opaque/);
});

test('contrast CLI prints JSON and exits 0 on pass, 1 on fail, 2 on bad input', () => {
  const fail = cli('--fg', '#777', '--bg', '#fff');
  assert.equal(fail.code, 1);
  assert.equal(fail.json.ratio, 4.47);
  const pass = cli('--fg', '#777', '--bg', '#fff', '--size', '24');
  assert.equal(pass.code, 0);
  assert.equal(pass.json.large, true);
  assert.equal(cli('--fg', '#949494', '--bg', '#fff', '--non-text').code, 0);
  assert.equal(cli('--fg', '#aaa', '--bg', '#fff', '--non-text').code, 1);
  const bad = cli('--fg', 'tomato', '--bg', '#fff');
  assert.equal(bad.code, 2);
  assert.match(bad.stderr, /Unsupported color/);
  assert.equal(cli('--fg', '#000').code, 2);
});

const target = (id, x, y, width, height, inline = false) => ({ id, selector: `#${id}`, rect: { x, y, width, height }, inline });

test('target classifier separates WCAG 2.5.8, AAA 2.5.5, and the Material recommendation', () => {
  const [big, mid, wcagOnly] = classifyTargets([target('big', 0, 0, 48, 48), target('mid', 100, 0, 44, 44), target('min', 200, 0, 24, 24)]);
  assert.deepEqual([big.wcag, big.aaa, big.material], ['pass', true, true]);
  assert.deepEqual([mid.wcag, mid.aaa, mid.material], ['pass', true, false]);
  assert.deepEqual([wcagOnly.wcag, wcagOnly.aaa, wcagOnly.material], ['pass', false, false]);
});

test('undersized targets pass only through the 24px circle spacing test or an inline candidate', () => {
  const results = classifyTargets([
    target('lonely', 0, 0, 16, 16),
    // Two 16px targets 20px apart center to center: their circles intersect.
    target('crowdedA', 200, 0, 16, 16), target('crowdedB', 220, 0, 16, 16),
    // A small target whose circle reaches into a large neighbour.
    target('nearBig', 400, 0, 16, 16), target('bigNeighbour', 418, 0, 48, 48),
    // Exactly 24px apart: circles touch but do not intersect.
    target('touchA', 600, 0, 16, 16), target('touchB', 624, 0, 16, 16),
    target('inlineLink', 800, 0, 30, 18, true), target('inlineCrowded', 800, 18, 30, 18, true),
  ]);
  const byId = Object.fromEntries(results.map((entry) => [entry.id, entry]));
  assert.equal(byId.lonely.wcag, 'spacing');
  assert.equal(byId.crowdedA.wcag, 'fail');
  assert.equal(byId.crowdedB.wcag, 'fail');
  assert.equal(byId.nearBig.wcag, 'fail');
  assert.equal(byId.bigNeighbour.wcag, 'pass');
  assert.equal(byId.touchA.wcag, 'spacing');
  assert.equal(byId.touchB.wcag, 'spacing');
  assert.equal(byId.inlineLink.wcag, 'inline');
  assert.equal(byId.inlineCrowded.wcag, 'inline');
  assert.deepEqual(byId.crowdedA.conflicts, ['#crowdedB']);
  assert.equal(byId.lonely.width, 16);
});

test('a focusable container around an undersized target is not a spacing conflict', () => {
  const [card, icon] = classifyTargets([target('card', 0, 0, 300, 200), target('icon', 10, 10, 20, 20)]);
  assert.equal(card.wcag, 'pass');
  assert.equal(icon.wcag, 'spacing');
  assert.deepEqual(icon.conflicts, []);
});
