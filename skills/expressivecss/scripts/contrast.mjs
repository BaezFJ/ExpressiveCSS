// Generated from scripts/lib/contrast.mjs. Do not edit.
import { realpath } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const unsupported = (value) => new Error(`Unsupported color "${String(value).slice(0, 80)}": use hex or rgb(), resolved in the browser if it comes from a token`);

/** Returns [r, g, b, alpha] with channels 0–255 and alpha 0–1. */
export function parseColor(value) {
  const text = String(value).trim().toLowerCase();
  const hex = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/u.exec(text)?.[1];
  if (hex) {
    const [r, g, b, a = 255] = (hex.length <= 4 ? [...hex].map((digit) => digit + digit) : hex.match(/../gu)).map((pair) => parseInt(pair, 16));
    return [r, g, b, a / 255];
  }
  const body = /^rgba?\(([^()]*)\)$/u.exec(text)?.[1];
  if (!body) throw unsupported(value);
  // Legacy syntax separates every part with commas; modern syntax uses spaces and a slash before alpha.
  const legacy = body.includes(',');
  const [channels, slashAlpha, ...extra] = body.split('/');
  const parts = legacy ? channels.split(',').map((part) => part.trim()) : channels.trim().split(/\s+/u);
  if (extra.length || (legacy ? slashAlpha !== undefined || (parts.length !== 3 && parts.length !== 4) : parts.length !== 3)) throw unsupported(value);
  const number = (part, scale) => {
    const match = /^(-?\d*\.?\d+)(%?)$/u.exec(part.trim());
    if (!match) throw unsupported(value);
    return Math.min(scale, Math.max(0, match[2] ? Number(match[1]) * scale / 100 : Number(match[1])));
  };
  const alpha = slashAlpha ?? parts[3];
  return [...parts.slice(0, 3).map((part) => number(part, 255)), alpha === undefined ? 1 : number(alpha, 1)];
}

/** Source-over compositing of `top` onto `bottom`. */
export function composite(top, bottom) {
  const alpha = top[3] + bottom[3] * (1 - top[3]);
  if (alpha === 0) return [0, 0, 0, 0];
  return [0, 1, 2].map((i) => (top[i] * top[3] + bottom[i] * bottom[3] * (1 - top[3])) / alpha).concat(alpha);
}

const luminance = ([r, g, b]) => {
  const [lr, lg, lb] = [r, g, b].map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
};

/** Exact WCAG contrast ratio between two opaque colors. */
export function contrastRatio(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const toColor = (value) => typeof value === 'string' ? parseColor(value) : value;

/** WCAG 1.4.3, 1.4.6, and 1.4.11 outcomes for one foreground/background pair. */
export function checkContrast({ fg, bg, sizePx, bold = false }) {
  const background = toColor(bg);
  if (background[3] < 1) throw new Error('Background must be opaque; composite it over its real backdrop first');
  const foreground = toColor(fg);
  const composited = composite(foreground, background);
  const exact = contrastRatio(composited, background);
  // 18pt = 24px, 14pt bold ≈ 18.67px; a 500 weight is not bold.
  const large = sizePx !== undefined && (sizePx >= 24 || (bold && sizePx >= 18.66));
  const result = (criterion, threshold) => ({ criterion, threshold, pass: exact >= threshold });
  return {
    foreground: { rgba: foreground, composited: composited.slice(0, 3) },
    background: { rgb: background.slice(0, 3) },
    // Floored so a failing ratio is never reported as passing.
    ratio: Math.floor(exact * 100) / 100,
    large,
    results: {
      text: result('WCAG 2.2 SC 1.4.3 (AA)', large ? 3 : 4.5),
      nonText: result('WCAG 2.2 SC 1.4.11 (AA)', 3),
      enhanced: result('WCAG 2.2 SC 1.4.6 (AAA)', large ? 4.5 : 7),
    },
  };
}

// Real paths: a skill folder linked into .agents/skills runs this through a symlink.
if (import.meta.main ?? (process.argv[1] && await realpath(process.argv[1]) === fileURLToPath(import.meta.url))) {
  try {
    const { values } = parseArgs({ options: { fg: { type: 'string' }, bg: { type: 'string' }, size: { type: 'string' }, bold: { type: 'boolean', default: false }, 'non-text': { type: 'boolean', default: false } } });
    if (!values.fg || !values.bg) throw new Error('Required: --fg <color> --bg <color> [--size <px>] [--bold] [--non-text]');
    const sizePx = values.size === undefined ? undefined : Number(values.size);
    if (sizePx !== undefined && !(sizePx > 0)) throw new Error('--size must be a positive CSS pixel value');
    const report = checkContrast({ fg: values.fg, bg: values.bg, sizePx, bold: values.bold });
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = report.results[values['non-text'] ? 'nonText' : 'text'].pass ? 0 : 1;
  } catch (error) { console.error(error.message); process.exitCode = 2; }
}
