// Generated from scripts/lib/touch-targets.mjs. Do not edit.
import assert from 'node:assert/strict';
import { realpath } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createBrowserSession } from './consumer-browser.mjs';
import { validateOrigin } from './verify-consumer.mjs';

const RADIUS = 12;
const MAX_FINDINGS = 200;
export const errorText = (error) => String(error?.message ?? error).replace(/https?:\/\/[^\s"'<>]+/gu, '[URL]').slice(0, 2048);

/** WCAG 2.5.8 (with its spacing test), AAA 2.5.5, and Material's 48 by 48 recommendation, in CSS pixels. */
export function classifyTargets(targets) {
  const centers = targets.map(({ rect }) => [rect.x + rect.width / 2, rect.y + rect.height / 2]);
  const small = targets.map(({ rect }) => rect.width < 24 || rect.height < 24);
  const toRect = ([cx, cy], { x, y, width, height }) => Math.hypot(Math.max(x - cx, 0, cx - x - width), Math.max(y - cy, 0, cy - y - height));
  // A focusable card or scroll region around a small target is its container, not a neighbor.
  const contains = (outer, inner) => outer.x <= inner.x && outer.y <= inner.y && outer.x + outer.width >= inner.x + inner.width && outer.y + outer.height >= inner.y + inner.height;
  return targets.map((target, i) => {
    const { width, height } = target.rect;
    const result = { ...target, width, height, wcag: 'pass', aaa: width >= 44 && height >= 44, material: width >= 48 && height >= 48 };
    if (!small[i]) return result;
    // A 24px circle on this target must not intersect another target, nor another undersized target's circle.
    result.conflicts = targets.flatMap((other, j) => j !== i && !contains(other.rect, target.rect) && (toRect(centers[i], other.rect) < RADIUS
      || (small[j] && Math.hypot(centers[i][0] - centers[j][0], centers[i][1] - centers[j][1]) < RADIUS * 2)) ? [other.selector] : []);
    result.wcag = !result.conflicts.length ? 'spacing' : target.inline ? 'inline' : 'fail';
    return result;
  });
}

/** Unique-enough selector; installed into the page by openAuditPage. */
function cssPath(element) {
  const parts = [];
  for (let node = element; node?.nodeType === 1 && parts.length < 5; node = node.parentElement) {
    if (node.id) { parts.unshift(`#${CSS.escape(node.id)}`); break; }
    const same = node.parentElement ? [...node.parentElement.children].filter((child) => child.localName === node.localName) : [];
    parts.unshift(same.length > 1 ? `${node.localName}:nth-of-type(${same.indexOf(node) + 1})` : node.localName);
  }
  // Page-controlled ids flow into an agent-facing report; keep them short.
  return parts.join(' > ').slice(0, 120);
}

/** Runs in the page: every enabled, rendered pointer target and its hit box in document coordinates. */
export function collectTargets() {
  const selector = 'a[href], area[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]:not([tabindex^="-"]), '
    + ['button', 'link', 'checkbox', 'radio', 'switch', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'slider', 'spinbutton', 'combobox', 'treeitem'].map((role) => `[role="${role}"]`).join(', ');
  const targets = [], skipped = { disabled: 0, hidden: 0 };
  for (const element of document.querySelectorAll(selector)) {
    if (element.matches(':disabled') || element.closest('[aria-disabled="true"]')) { skipped.disabled++; continue; }
    // A wrapping label is part of its control's hit area, and any label is the hit area of a visually hidden control.
    const own = element.getBoundingClientRect();
    const label = element.closest('label');
    const box = (label?.control === element ? label : (own.width <= 1 || own.height <= 1) && element.labels?.[0]) || element;
    const rect = box.getBoundingClientRect();
    // 1px boxes are visually hidden (skip links until focused), not pointer targets.
    if (element.closest('[inert]') || !box.checkVisibility({ visibilityProperty: true }) || rect.width <= 1 || rect.height <= 1) { skipped.hidden++; continue; }
    const parentText = element.parentElement?.textContent.trim().length ?? 0;
    const inline = element.localName === 'a' && getComputedStyle(element).display === 'inline' && parentText > element.textContent.trim().length;
    const name = (element.getAttribute('aria-label') ?? element.textContent ?? '').trim().replace(/\s+/gu, ' ').slice(0, 60);
    targets.push({ selector: globalThis.__expressiveA11y.path(element), name, inline, rect: { x: rect.x + scrollX, y: rect.y + scrollY, width: rect.width, height: rect.height } });
  }
  return { targets, skipped };
}

function validateSettings({ path: route = '/', width = 1280, height = 900, colorScheme = 'light', reducedMotion = 'no-preference' }) {
  assert.ok(typeof route === 'string' && route.length <= 1024 && route.startsWith('/') && !route.startsWith('//') && !route.includes('\\'), 'Path must be local and absolute, for example /settings');
  for (const [key, value, min, max] of [['width', width, 320, 1920], ['height', height, 320, 1200]]) assert.ok(Number.isInteger(value) && value >= min && value <= max, `${key} must be an integer from ${min} to ${max}`);
  assert.ok(['light', 'dark'].includes(colorScheme), 'color scheme must be light or dark');
  assert.ok(['reduce', 'no-preference'].includes(reducedMotion), 'reduced motion must be reduce or no-preference');
  return { path: route, width, height, colorScheme, reducedMotion };
}

/** Opens one route in the project's own Chromium behind the shared loopback-only network boundary. */
export async function openAuditPage(options, inspect) {
  const report = { status: 'blocked', settings: null, browser: null, blockedRequests: 0 };
  let browser, timer;
  const deadline = options.deadlineMs ?? 60_000;
  try {
    const origin = validateOrigin(options.origin);
    report.settings = validateSettings(options);
    const require = createRequire(path.join(path.resolve(options.projectRoot ?? '.'), 'package.json'));
    // Use the consumer's installed runner and browser; never download tooling implicitly.
    const { chromium } = require('@playwright/test');
    browser = await chromium.launch({ headless: true, timeout: 8000 });
    report.browser = { engine: 'chromium', version: browser.version(), playwright: require('@playwright/test/package.json').version };
    const { width, height, colorScheme, reducedMotion } = report.settings;
    const work = (async () => {
      const session = await createBrowserSession(browser, origin, { viewport: { width, height }, colorScheme, reducedMotion });
      const response = await session.page.goto(origin + report.settings.path, { waitUntil: 'load', timeout: 8000 });
      assert.ok(response?.ok(), `Route returned HTTP ${response?.status() ?? 'unavailable'}`);
      // Icon ligatures change size once their font loads.
      await session.page.evaluate(() => Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 3000))]).then(() => undefined));
      await session.page.evaluate(`globalThis.__expressiveA11y = { path: ${cssPath} }`);
      const result = await inspect(session.page);
      return { ...result, blockedRequests: session.blockedRequests.length };
    })();
    // page.evaluate has no timeout, so a page that never yields would hang the run.
    work.catch(() => {});
    Object.assign(report, await Promise.race([work, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`Audit exceeded its ${deadline / 1000} second deadline`)), deadline); })]));
  } catch (error) { report.status = 'blocked'; report.error = errorText(error); }
  finally { clearTimeout(timer); await browser?.close(); }
  return report;
}

export const capped = (items) => items.length > MAX_FINDINGS ? { items: items.slice(0, MAX_FINDINGS), truncated: items.length - MAX_FINDINGS } : { items };

export async function measureTargets(page) {
  const { targets, skipped } = await page.evaluate(collectTargets);
  const classified = classifyTargets(targets);
  const count = (predicate) => classified.filter(predicate).length;
  const summary = { total: classified.length, skipped, pass: count((t) => t.wcag === 'pass'), spacing: count((t) => t.wcag === 'spacing'), inline: count((t) => t.wcag === 'inline'), fail: count((t) => t.wcag === 'fail'), belowAaa: count((t) => !t.aaa), belowMaterial: count((t) => !t.material) };
  // Fully passing targets are omitted; the summary counts them.
  const { items, truncated } = capped(classified.filter((t) => !t.material).sort((a, b) => ['fail', 'inline', 'spacing', 'pass'].indexOf(a.wcag) - ['fail', 'inline', 'spacing', 'pass'].indexOf(b.wcag)));
  return { summary, targets: items, ...(truncated ? { truncatedTargets: truncated } : {}) };
}

export const TARGET_NOTES = [
  'Sizes are CSS pixels from getBoundingClientRect of the element or its wrapping label; rounded, clipped, or pseudo-element hit areas need hit testing.',
  'An inline result is only a candidate: confirm the link sits in a sentence or is constrained by surrounding text line height.',
  'The equivalent, user-agent, and essential exceptions are not detected.',
  'Material 48 by 48 is a design recommendation, not a WCAG requirement; WCAG 2.5.5 (44 by 44) is AAA.',
];

export async function checkTouchTargets(options) {
  const report = await openAuditPage(options, async (page) => {
    const measured = await measureTargets(page);
    return { status: measured.summary.fail ? 'failed' : 'passed', ...measured };
  });
  return { schemaVersion: 1, tool: 'touch-targets', ...report, notes: TARGET_NOTES };
}

export const cliOptions = {
  'project-root': { type: 'string', default: '.' }, origin: { type: 'string' }, path: { type: 'string', default: '/' },
  width: { type: 'string', default: '1280' }, height: { type: 'string', default: '900' },
  'color-scheme': { type: 'string', default: 'light' }, 'reduced-motion': { type: 'string', default: 'no-preference' },
};
export const optionsFrom = (values) => ({ projectRoot: values['project-root'], origin: values.origin, path: values.path, width: Number(values.width), height: Number(values.height), colorScheme: values['color-scheme'], reducedMotion: values['reduced-motion'] });
export const exitCode = (status) => status === 'passed' ? 0 : status === 'failed' ? 1 : 2;

// Real paths: a skill folder linked into .agents/skills runs this through a symlink.
if (import.meta.main ?? (process.argv[1] && await realpath(process.argv[1]) === fileURLToPath(import.meta.url))) {
  try {
    const { values } = parseArgs({ options: cliOptions });
    assert.ok(values.origin, 'Required: --origin http://127.0.0.1:<port> [--path /route] [--width 1280] [--height 900]');
    const report = await checkTouchTargets(optionsFrom(values));
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = exitCode(report.status);
  } catch (error) { console.error(errorText(error)); process.exitCode = 2; }
}
