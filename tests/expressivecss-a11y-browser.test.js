import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import test from 'node:test';
import { chromium } from '@playwright/test';
import { auditPage, CHECK_IDS, MANUAL_CHECKS } from '../scripts/lib/a11y-audit.mjs';
import { checkTouchTargets } from '../scripts/lib/touch-targets.mjs';

const chromiumRun = !process.env.EXPRESSIVECSS_TEST_BROWSER || process.env.EXPRESSIVECSS_TEST_BROWSER === 'chromium';
const browserTest = chromiumRun && existsSync(chromium.executablePath()) ? test : test.skip;
const GIF = Buffer.from('R0lGODlhAQABAAAAACw=', 'base64');

const PAGES = {
  '/targets': `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Targets</title>
<style>body{margin:0;font:16px/1.5 sans-serif} button{border:0;padding:0} .s{width:16px;height:16px}
#big{width:48px;height:48px} .row{position:absolute;top:120px;left:20px;display:flex;gap:4px} #lonely{position:absolute;top:300px;left:300px}
#wrap{position:absolute;top:400px;left:20px;display:block;width:200px;height:48px} p{position:absolute;top:500px;left:20px}</style>
<a id="skip" href="#big" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)">Skip to content</a>
<main><button id="big">Go</button>
<div class="row"><button class="s" id="crowdA" aria-label="A"></button><button class="s" id="crowdB" aria-label="B"></button></div>
<button class="s" id="lonely" aria-label="Lonely"></button>
<label id="wrap"><input type="checkbox" style="width:12px;height:12px;margin:0"> Accept</label>
<button class="s" id="off" disabled>X</button>
<p>Read the <a id="inline" href="/terms">terms</a> before you go.</p>
<input type="checkbox" id="hid" style="position:absolute;top:600px;left:20px;width:1px;height:1px;margin:0;opacity:0">
<label for="hid" style="position:absolute;top:600px;left:40px;width:16px;height:16px;font-size:10px">a</label></main>`,
  '/audit': `<!doctype html><html><meta name="viewport" content="width=device-width"><title>Audit</title>
<style>body{margin:0;background:#fff;color:#111;font:16px sans-serif} .low{color:#999} .big{font-size:24px;color:#777}
.grad{background:linear-gradient(#000,#fff);color:#fff} #nofocus:focus{outline:none} @keyframes spin{to{transform:rotate(1turn)}} .spin{animation:spin 1s infinite;width:10px;height:10px}</style>
<nav><a href="/a">Home</a></nav><main><h1>Title</h1><h3>Skipped level</h3>
<p class="low" id="low">Low contrast</p><p class="big" id="bigtext">Large gray</p>
<div class="grad"><span id="gradtext">On gradient</span></div>
<button id="iconbtn"><span class="material-symbols">close</span></button><button id="empty"></button>
<img src="/pixel.gif" id="noalt"><img src="/pixel.gif" alt="" id="decor">
<input id="unlabeled" type="text"><label>Email <input id="labeled" type="email"></label>
<div aria-hidden="true"><button id="hiddenbtn">Hidden</button></div>
<div tabindex="3" id="positive">Positive</div><span id="dup">a</span><span id="dup">b</span>
<button id="nofocus">No focus ring</button><div class="spin" id="spinner"></div>
<img src="/pixel.gif" aria-label="Logo" id="labelledimg"><img src="/pixel.gif" role="presentation" id="presentational">
<div style="position:relative"><img src="/pixel.gif" alt="" style="position:absolute;inset:0;width:100%;height:100%"><span id="overimg" style="position:relative">Over image</span></div>
<svg width="60" height="20"><text id="svgtext" y="15">Chart</text></svg>
<span id="${'x'.repeat(300)}"></span><span id="${'x'.repeat(300)}"></span></main>`,
  '/clean': `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Clean</title>
<style>body{margin:0;font:16px/1.5 sans-serif;color:#1d1b20;background:#fef7ff} a,button{display:inline-block;min-width:48px;min-height:48px} label{display:block;min-height:48px}</style>
<header><nav aria-label="Primary"><a href="/a">Home</a></nav></header>
<main><h1>Clean</h1><h2>Section</h2><p>Body text.</p><button>Save</button><label>Name <input></label>
<img src="/pixel.gif" alt="Logo"><span class="material-symbols" aria-hidden="true">home</span></main>`,
  '/many': `<!doctype html><html lang="en"><title>Many</title>${'<p>Line</p>'.repeat(510)}`,
  '/frame': `<!doctype html><html lang="en"><title>Frame</title><button>One</button><iframe title="Embedded" srcdoc="<button>Inner</button>"></iframe><button>Two</button>`,
  '/hang': `<!doctype html><html lang="en"><title>Hang</title><p>Busy</p><script>Object.defineProperty(globalThis, '__expressiveA11y', { set() { for (;;) {} } })</script>`,
};

async function fixture() {
  const server = createServer((request, response) => {
    if (request.url === '/pixel.gif') { response.setHeader('Content-Type', 'image/gif'); response.end(GIF); return; }
    response.setHeader('Content-Type', 'text/html');
    response.end(PAGES[request.url] ?? '<!doctype html><title>Other</title>');
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((resolve) => { server.close(resolve); server.closeAllConnections(); }) };
}

const options = (origin, path, extra = {}) => ({ projectRoot: '.', origin, path, width: 1280, height: 900, ...extra });
const check = (report, id) => report.checks.find((entry) => entry.id === id);
const selectors = (entry) => (entry.findings ?? []).map((finding) => finding.selector);

browserTest('touch-target runner measures hit boxes, spacing, labels, and skips disabled controls', async () => {
  const server = await fixture();
  try {
    const report = await checkTouchTargets(options(server.origin, '/targets'));
    assert.equal(report.status, 'failed', JSON.stringify(report));
    assert.equal(report.tool, 'touch-targets');
    assert.match(report.browser.version, /^\d/);
    const byId = Object.fromEntries(report.targets.map((target) => [target.selector, target]));
    assert.equal(byId['#crowdA'].wcag, 'fail');
    assert.deepEqual(byId['#crowdA'].conflicts, ['#crowdB']);
    assert.equal(byId['#lonely'].wcag, 'spacing');
    assert.equal(byId['#inline'].inline, true);
    assert.equal(report.summary.fail, 2);
    assert.equal(report.summary.skipped.disabled, 1);
    assert.equal(report.summary.skipped.hidden, 1, 'a visually hidden skip link is not a pointer target');
    assert.ok(!report.targets.some((target) => target.selector.includes('input')), 'a wrapping label is the checkbox hit area');
    assert.ok(!byId['#big'], 'targets meeting every threshold are only counted');
    assert.equal(byId['#hid'].width, 16, 'a separate label is the hit area of a visually hidden input');
    assert.equal(report.summary.total, 7);
  } finally { await server.close(); }
});

browserTest('touch-target runner blocks non-loopback origins and missing routes instead of passing', async () => {
  const server = await fixture();
  try {
    assert.equal((await checkTouchTargets(options('https://example.com', '/'))).status, 'blocked');
    assert.equal((await checkTouchTargets(options(server.origin, '//evil.test'))).status, 'blocked');
    const missing = await checkTouchTargets({ ...options(server.origin, '/'), projectRoot: '/nonexistent-root' });
    assert.equal(missing.status, 'blocked');
    assert.match(missing.error, /Cannot find module/);
  } finally { await server.close(); }
});

browserTest('auditor reports planted failures with their criterion and leaves good markup alone', async () => {
  const server = await fixture();
  try {
    const report = await auditPage(options(server.origin, '/audit', { reducedMotion: 'reduce' }));
    assert.equal(report.status, 'failed', JSON.stringify(report.error));
    assert.deepEqual(report.checks.map((entry) => entry.id), CHECK_IDS);
    for (const entry of report.checks) assert.ok(entry.source && ['pass', 'fail', 'warn', 'unverified'].includes(entry.status), entry.id);
    assert.equal(check(report, 'document-language').status, 'fail');
    assert.equal(check(report, 'document-title').status, 'pass');

    const contrast = check(report, 'text-contrast');
    assert.equal(contrast.status, 'fail');
    const low = contrast.findings.find((finding) => finding.selector === '#low');
    assert.deepEqual([low.ratio, low.threshold], [2.84, 4.5]);
    assert.ok(!selectors(contrast).includes('#bigtext'), '24px text uses the large-text threshold');
    assert.ok(contrast.unverified.some((entry) => entry.selector === '#gradtext' && /background-image/.test(entry.reason)));
    assert.ok(contrast.unverified.some((entry) => entry.selector === '#overimg' && /beneath/.test(entry.reason)), 'text over a positioned sibling');
    assert.ok(contrast.unverified.some((entry) => entry.selector === '#svgtext' && /SVG/.test(entry.reason)));

    assert.deepEqual(selectors(check(report, 'control-name')), ['#empty']);
    assert.deepEqual(selectors(check(report, 'form-label')), ['#unlabeled']);
    assert.deepEqual(selectors(check(report, 'image-alt')), ['#noalt']);
    assert.equal(check(report, 'navigation-label').status, 'fail');
    assert.ok(selectors(check(report, 'decorative-icon')).some((selector) => selector.startsWith('#iconbtn')));
    assert.deepEqual(selectors(check(report, 'hidden-focusable')), ['#hiddenbtn']);
    assert.deepEqual([check(report, 'positive-tabindex').status, ...selectors(check(report, 'positive-tabindex'))], ['warn', '#positive']);
    assert.equal(check(report, 'duplicate-id').findings[0].id, 'dup');
    assert.ok(check(report, 'duplicate-id').findings.every((finding) => finding.id.length <= 120), 'page strings are capped');
    assert.equal(check(report, 'heading-order').status, 'warn');
    assert.equal(check(report, 'reflow').status, 'unverified', 'only a 320px run can pass reflow');
    assert.ok(selectors(check(report, 'focus-visible')).includes('#nofocus'));
    assert.ok(!selectors(check(report, 'focus-visible')).includes('#empty'), 'default focus rings count as visible');
    assert.ok(selectors(check(report, 'reduced-motion')).includes('#spinner'));
    assert.ok(check(report, 'target-size').summary.total > 0);
    assert.ok(report.manual.length > 0);
  } finally { await server.close(); }
});

browserTest('auditor passes a clean page at 320px with reduced motion', async () => {
  const server = await fixture();
  try {
    const report = await auditPage(options(server.origin, '/clean', { width: 320, height: 640, reducedMotion: 'reduce' }));
    const noisy = report.checks.filter((entry) => entry.status !== 'pass');
    assert.equal(report.status, 'passed', JSON.stringify(noisy, null, 2));
    assert.deepEqual(noisy, []);
  } finally { await server.close(); }
});

browserTest('auditor reports partial coverage as unverified and stops a hung page', async () => {
  const server = await fixture();
  try {
    const many = check(await auditPage(options(server.origin, '/many')), 'text-contrast');
    assert.equal(many.status, 'unverified');
    assert.ok(many.truncated >= 10);
    const frame = check(await auditPage(options(server.origin, '/frame')), 'focus-visible');
    assert.equal(frame.status, 'unverified');
    assert.match(frame.note, /iframe/);
    const started = Date.now();
    const hung = await auditPage({ ...options(server.origin, '/hang'), deadlineMs: 3000 });
    assert.equal(hung.status, 'blocked');
    assert.match(hung.error, /deadline/);
    assert.ok(Date.now() - started < 15_000);
  } finally { await server.close(); }
});

test('every automated and manual check id appears in the bundled audit checklist', async () => {
  const checklist = await readFile('skills/expressivecss/expressivecss-accessibility/references/audit-checklist.md', 'utf8');
  for (const id of CHECK_IDS) assert.match(checklist, new RegExp(`\`auto:${id}\``), id);
  for (const { id } of MANUAL_CHECKS) assert.match(checklist, new RegExp(`\`manual:${id}\``), id);
});
