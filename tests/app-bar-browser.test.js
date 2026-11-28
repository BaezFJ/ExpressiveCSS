// App bar layout and scroll behavior that only a browser can measure: the
// search field's width rule, hiding on scroll, the transparent bar, the
// search container's scroll color, and images. CSS rules run in
// tests/app-bar.test.js, AppBar logic in tests/app-bar-js.test.js.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { engines, leaseBrowser } from './browser.js';

const css = readFileSync(new URL('../dist/css/expressive.css', import.meta.url), 'utf8');
const js = readFileSync(new URL('../dist/js/expressive.js', import.meta.url), 'utf8');

const icon = (name) => `<span class="material-symbols" aria-hidden="true">${name}</span>`;
const action = (id, name) => `<button type="button" id="${id}" aria-label="${name}">${icon(name)}</button>`;
const tall = '<main><div style="height:4000px">Content</div></main>';
const page = (body) => `<!doctype html><html lang="en"><head><style>${css}</style>
<style>/* No icon font loads here; clip the glyph name as the font would. */
.material-symbols{overflow:hidden}</style></head><body>${body}<script>${js}</script>
<script>Expressive.AutoInit();</script></body></html>`;

const searchBar = (trailing) => `<header id="bar"><nav aria-label="Main">${action('menu', 'menu')}
<search class="search-bar" id="search" aria-label="Search"><input type="search" aria-label="Search mail" placeholder="Search mail"></search>
${trailing}</nav></header>${tall}`;

async function open(type, html, { width = 1280, height = 800 } = {}) {
  const browser = await leaseBrowser(type);
  const tab = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  await tab.setContent(html);
  const box = (sel) => tab.locator(sel).evaluate((el) => el.getBoundingClientRect().toJSON());
  const style = (sel, prop) => tab.locator(sel).evaluate((el, prop) => getComputedStyle(el)[prop], prop);
  // Scroll, then wait two frames so scroll-driven animations and listeners settle.
  const scroll = (y) => tab.evaluate((y) => new Promise((done) => {
    window.scrollTo(0, y);
    requestAnimationFrame(() => requestAnimationFrame(done));
  }), y);
  return { browser, tab, box, style, scroll };
}

// Computed colors serialize in whatever space color-mix() or the token used,
// so compare them as the RGBA pixel a canvas paints.
const pixel = (tab, color) => tab.evaluate((color) => {
  const context = document.createElement('canvas').getContext('2d');
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  return [...context.getImageData(0, 0, 1, 1).data];
}, color);

// A color role's computed value, read from a probe painted with it.
const role = (tab, name) => tab.evaluate((name) => {
  const probe = document.body.appendChild(document.createElement('div'));
  probe.style.backgroundColor = `var(--md-sys-color-${name})`;
  const value = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return value;
}, name);

async function sameColor(tab, actual, expected, msg) {
  const [a, b] = [await pixel(tab, actual), await pixel(tab, expected)];
  assert.ok(a.every((channel, i) => Math.abs(channel - b[i]) <= 1), `${msg}: ${actual} vs ${expected}`);
}

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1, `${msg}: ${a} vs ${b}`);

for (const [name, type, run] of engines) {
  for (const [width, trailing] of [[360, 1], [600, 2], [1280, 4]]) {
    run(`${name}: the search fills the space up to 312px, then half of it, at ${width}px`, { timeout: 30000 }, async () => {
      const icons = Array.from({ length: trailing }, (_, i) => action(`t${i}`, 'mic')).join('');
      const { browser, tab, box } = await open(type, page(searchBar(icons)), { width });
      try {
        const menu = await box('#menu');
        const last = await box(`#t${trailing - 1}`);
        const first = await box('#t0');
        const search = await box('#search');
        const space = first.left - menu.right;
        near(search.width, Math.min(space, Math.max(312, space / 2)), 'search width');
        // The spare space splits evenly, so the field stays centred in it.
        near(search.left - menu.right, first.left - search.right, 'search centred');
        assert.ok(last.right <= width, 'the trailing actions stay on screen');
      } finally {
        await browser.close();
      }
    });
  }

  run(`${name}: the search steps from surface-container to surface-container-highest on scroll`, { timeout: 30000 }, async () => {
    const { browser, tab, style, scroll } = await open(type, page(searchBar(action('t0', 'mic'))));
    try {
      await sameColor(tab, await style('#search', 'backgroundColor'), await role(tab, 'surface-container'), 'search at rest');
      if (await tab.evaluate(() => CSS.supports('animation-timeline: scroll()'))) {
        await scroll(400);
        await sameColor(tab, await style('#search', 'backgroundColor'), await role(tab, 'surface-container-highest'), 'search scrolled');
        await sameColor(tab, await style('#bar', 'backgroundColor'), await role(tab, 'surface-container'), 'bar scrolled');
      }
    } finally {
      await browser.close();
    }
  });

  run(`${name}: a bar that hides on scroll leaves with its chip row and returns on scroll up or focus`, { timeout: 30000 }, async () => {
    const html = page(`<header id="bar" class="hide-on-scroll"><nav aria-label="Main">${action('back', 'arrow_back')}<h1>Photos</h1></nav>
<div id="chips"><button type="button" class="chip">Recent</button></div></header>${tall}`);
    const { browser, tab, box, scroll } = await open(type, html);
    try {
      await scroll(40);
      assert.ok((await box('#bar')).top >= 0, 'shown within its own height');
      await scroll(600);
      assert.ok((await box('#bar')).bottom <= 0, 'hidden after scrolling down');
      assert.ok((await box('#chips')).bottom <= 0, 'the chip row leaves with the bar');
      await tab.focus('#back');
      near((await box('#bar')).top, 0, 'focus inside brings it back');
      await tab.evaluate(() => document.activeElement.blur());
      await scroll(900);
      assert.ok((await box('#bar')).bottom <= 0, 'hidden again');
      await scroll(700);
      near((await box('#bar')).top, 0, 'shown on scroll up');
    } finally {
      await browser.close();
    }
  });

  run(`${name}: a transparent bar stays clear and gives its icon actions a tonal container once scrolled`, { timeout: 30000 }, async () => {
    const html = page(`<header id="bar" class="transparent"><nav aria-label="Main">${action('back', 'arrow_back')}<h1>Place</h1>${action('share', 'share')}</nav></header>${tall}`);
    const { browser, tab, style, scroll } = await open(type, html);
    try {
      // Without scroll timelines the container is on from the start instead.
      if (await tab.evaluate(() => CSS.supports('animation-timeline: scroll()'))) {
        await sameColor(tab, await style('#back', 'backgroundColor'), 'transparent', 'action at rest');
      }
      await scroll(400);
      await sameColor(tab, await style('#bar', 'backgroundColor'), 'transparent', 'bar');
      const tonal = await role(tab, 'secondary-container');
      await sameColor(tab, await style('#back', 'backgroundColor'), tonal, 'leading action');
      await sameColor(tab, await style('#share', 'backgroundColor'), tonal, 'trailing action');
    } finally {
      await browser.close();
    }
  });

  run(`${name}: an image stands in for a small headline and sits above a flexible one`, { timeout: 30000 }, async () => {
    const img = (id) => `<img id="${id}" alt="Acme" width="120" height="40" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='40'/%3E">`;
    const html = page(`<header id="small"><nav aria-label="Main"><h1 id="sh">${img('si')}</h1>${action('s0', 'search')}</nav></header>
<header id="medium" class="medium"><nav aria-label="Flexible">${action('m0', 'arrow_back')}${img('mi')}<h2 id="mh">Title</h2>${action('m1', 'share')}</nav></header>${tall}`);
    const { browser, box } = await open(type, html);
    try {
      const small = await box('#si');
      near(small.height, 32, 'small bar image height');
      near(small.width, 96, 'the image keeps its aspect');
      const image = await box('#mi');
      const title = await box('#mh');
      assert.ok(image.top >= (await box('#m0')).bottom - 1, 'the image is below the icon row');
      assert.ok(image.bottom <= title.top + 1, 'the image is above the headline');
      assert.ok((await box('#m1')).right > (await box('#medium')).right - 60, 'the trailing action stays on the end');
    } finally {
      await browser.close();
    }
  });
}
