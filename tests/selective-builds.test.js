import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { compile, compileString } from 'sass';
import { JSDOM } from 'jsdom';
import { build } from 'esbuild';
import { fixtures, consumerBuild, sizes, root } from './fixtures/selective-builds.mjs';

test('a consumer of DataTables alone gets no chart code', async () => {
  const { outputFiles } = await build({
    stdin: { contents: "import { DataTables } from '@expressivecss/expressive/modular'; window.DataTables = DataTables;", resolveDir: root },
    bundle: true, minify: true, format: 'iife', target: 'es2020', write: false,
  });
  assert.doesNotMatch(outputFiles[0].text, /Expressive_LineChart/);
});

test('modular imports are inert and share the legacy ESM constructors', async () => {
  const dom = new JSDOM('<input type="range"><div class="chips"><span class="chip">Chip<button class="close">Close</button></span></div>');
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const prototype = dom.window.EventTarget.prototype;
  const add = prototype.addEventListener;
  let listeners = 0;
  try {
    await new Promise(resolve => dom.window.addEventListener('load', resolve, { once: true }));
    globalThis.document = dom.window.document;
    prototype.addEventListener = function (...args) { listeners++; return add.apply(this, args); };
    const before = document.body.innerHTML;
    const modular = await import('../dist/js/modular.mjs');
    assert.equal(listeners, 0);
    assert.equal(document.body.innerHTML, before);
    assert.equal(document.querySelector('input').Expressive_Slider, undefined);
    delete globalThis.document;
    const legacy = await import('../dist/js/expressive.mjs');
    assert.deepEqual(Object.keys(modular), Object.keys(legacy));
    for (const key of Object.keys(modular)) assert.equal(modular[key], legacy[key], key);
  } finally {
    prototype.addEventListener = add;
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else delete globalThis.document;
    dom.window.close();
  }
});

test('selective consumer builds remove unused components and reduce transfers', async t => {
  const report = {};
  for (const name of Object.keys(fixtures)) {
    const full = await consumerBuild(name, false);
    const selective = await consumerBuild(name, true);
    for (const asset of ['js', 'css']) {
      for (const encoding of ['raw', 'gzip', 'brotli']) {
        assert.ok(selective.sizes[asset][encoding] < full.sizes[asset][encoding], `${name} ${asset} ${encoding}`);
      }
    }
    assert.doesNotMatch(selective.js, /Expressive_Timepicker|Expressive_NavigationDrawer/);
    if (name === 'tabs') assert.doesNotMatch(selective.js, /Expressive_Datepicker|Expressive_FormSelect/);
    // Swipeable tabs scroll their own track, so Tabs pulls in no Carousel.
    if (name === 'tabs') assert.doesNotMatch(selective.js, /Expressive_Carousel/);
    assert.match(selective.js, name === 'tabs' ? /Expressive_Tabs/ : /Expressive_Menu/);
    report[name] = { full: full.sizes, selective: selective.sizes };
  }
  mkdirSync(`${root}/.cache/selective-builds`, { recursive: true });
  writeFileSync(`${root}/.cache/selective-builds/sizes.json`, JSON.stringify(report, null, 2));
  t.diagnostic(JSON.stringify(report));
});

test('default custom Sass matches the complete stylesheet and preserves configuration', () => {
  const options = { style: 'compressed', loadPaths: [`${root}/src/sass`], logger: { warn() {} } };
  const full = compile(`${root}/src/sass/expressive.scss`, options).css;
  assert.equal(compile(`${root}/src/sass/custom.scss`, options).css, full);
  const empty = compileString('@use "custom" with ($components: (), $utilities: (), $expressive-include-fonts: false);', options).css;
  assert.match(empty, /@layer tokens,\s*base,\s*components,\s*utilities/);
  assert.match(empty, /:host/);
  assert.match(empty, /--md-sys-color-primary:/);
  assert.doesNotMatch(empty, /@font-face|\.datepicker|\.tabs/);
  assert.doesNotMatch(empty, /\.scroll-area/);
  const seeded = compileString('@use "expressive" with ($md-source: #6750a4, $expressive-include-fonts: false);', options).css;
  assert.match(seeded, /--md-source: ?#6750a4/);
  const expandMore = compileString('@use "expressive" with ($expand-more: url("x.svg"), $expressive-include-fonts: false);', options).css;
  assert.match(expandMore, /url\("?x\.svg"?\)/);
  const textColor = compileString('@use "expressive" with ($text-color: red, $expressive-include-fonts: false);', options).css;
  assert.match(textColor, /body,:host\{color:red\}/);
  const scrollArea = compileString('@use "custom" with ($components: (), $utilities: ("scroll-area"), $expressive-include-fonts: false);', options).css;
  assert.match(scrollArea, /\.scroll-area\{overflow:auto;scrollbar-width:thin/);
  assert.doesNotMatch(scrollArea, /\.datepicker|\.tabs|\.overflow-x-auto|\.scroll-area-bar/);
  const customScrollArea = compileString('@use "custom" with ($components: ("scroll-area"), $utilities: ("scroll-area"), $expressive-include-fonts: false);', options).css;
  assert.match(customScrollArea, /\.scroll-area-bar/);
  assert.match(customScrollArea, /\.scroll-area-frame/);
  assert.match(customScrollArea, /scrollbar-width:none/);
  assert.doesNotMatch(customScrollArea, /\.datepicker|\.tabs/);
  const shapes = compileString('@use "custom" with ($components: (), $utilities: ("shapes"), $expressive-include-fonts: false);', options).css;
  const masks = [...shapes.matchAll(/\.shape-([a-z0-9-]+)\{--shape-mask: ?url\("data:image\/svg\+xml,([^"]+)"\)/g)];
  assert.equal(masks.length, 20);
  for (const [, name, svg] of masks) assert.match(decodeURIComponent(svg), /<path d='M[-\d. MLQ]+Z'\/><\/svg>$/, name);
  assert.match(shapes, /:focus-visible::after\{/);
  assert.doesNotMatch(empty, /\.shape-/);
  const fonts = compileString('@use "custom" with ($components: (), $utilities: (), $expressive-font-path: "/assets/fonts");', options).css;
  assert.match(fonts, /url\("?\/assets\/fonts\/material-symbols-outlined.woff2/);
  assert.throws(() => compileString('@use "custom" with ($components: ("missing-component",));', options), /Can't find stylesheet/);
  assert.match(full, /@container style\(--expressive-glass: ?true\)/);
  assert.doesNotMatch(full, /not style\(--expressive-glass/);
  const glass = compileString('@use "custom" with ($components: ("menu"), $utilities: (), $expressive-include-fonts: false, $expressive-glass: true, $expressive-glass-blur: 24px);', options).css;
  assert.match(glass, /@container not style\(--expressive-glass: ?false\)/);
  assert.match(glass, /backdrop-filter:blur\(var\(--expressive-glass-blur, ?24px\)\)/);
  assert.match(glass, /color-mix\(in oklab, ?var\(--md-comp-menu-container-color\) var\(--expressive-glass-opacity, ?72%\), ?transparent\)/);
  assert.match(glass, /@media ?\(prefers-reduced-transparency: ?reduce\), ?\(prefers-contrast: ?more\)/);
  assert.throws(() => compileString('@use "custom" with ($components: ("menu"), $utilities: (), $expressive-glass: true, $expressive-glass-opacity: 0.7);', options), /must be a percentage/);
});

test('axis gaps ship with spacing alone and stay out of builds without spacing', () => {
  const options = { style: 'compressed', loadPaths: [`${root}/src/sass`], logger: { warn() {} } };
  const spacing = compileString('@use "custom" with ($components: (), $utilities: ("spacing"), $expressive-include-fonts: false);', options).css;
  const empty = compileString('@use "custom" with ($components: (), $utilities: (), $expressive-include-fonts: false);', options).css;
  for (const prefix of ['', 'medium\\:', 'expanded\\:', 'large\\:', 'extra-large\\:']) {
    for (const [step, value] of ['0', '.25rem', '.5rem', '.75rem', '1rem', '1.5rem', '3rem'].entries()) {
      assert.ok(spacing.includes(`.${prefix}gap-x-${step}{column-gap:${value} !important}`), `${prefix}gap-x-${step}`);
      assert.ok(spacing.includes(`.${prefix}gap-y-${step}{row-gap:${value} !important}`), `${prefix}gap-y-${step}`);
    }
  }
  assert.doesNotMatch(spacing, /gap-[xy]-auto|\.flex\{/);
  assert.doesNotMatch(empty, /gap-[xy]-\d/);
  const configured = compileString('@use "custom" with ($components: (), $utilities: ("spacing"), $breakpoints: ("medium": 650px, "expanded": 900px, "large": 1300px, "extra-large": 1700px));', options).css;
  assert.match(configured, /@media\(width >= 650px\)\{[^@]*\.medium\\:gap-x-1\{/);
});

test('child sizing variants belong to the helpers utility in full and selective builds', () => {
  const options = { style: 'compressed', loadPaths: [`${root}/src/sass`], logger: { warn() {} } };
  const full = readFileSync(`${root}/dist/css/expressive.min.css`, 'utf8');
  const helpers = compileString('@use "custom" with ($components: (), $utilities: ("helpers",), $expressive-include-fonts: false);', options).css;
  const empty = compileString('@use "custom" with ($components: (), $utilities: (), $expressive-include-fonts: false);', options).css;
  const rules = { 'flex-1': 'flex:1 1 0', 'flex-none': 'flex:none', 'flex-initial': 'flex:0 1 auto', 'shrink-0': 'flex-shrink:0', 'shrink-1': 'flex-shrink:1' };
  for (const css of [full, helpers]) {
    for (const [name, declaration] of Object.entries(rules)) {
      const base = `.${name}{${declaration}}`;
      assert.equal(css.split(base).length - 1, 1, `${name} has one base declaration`);
      assert.ok(css.indexOf(base) > css.indexOf('@layer utilities{'));
      assert.ok(!empty.includes(base));
      for (const [prefix, width] of [['medium', 600], ['expanded', 840], ['large', 1200], ['extra-large', 1600]]) {
        const rule = `.${prefix}\\:${name}{${declaration}}`;
        const index = css.indexOf(rule);
        assert.ok(index > css.indexOf(`@media(width >= ${width}px){`), rule);
        assert.ok(index > css.indexOf(base), rule);
        assert.ok(!empty.includes(rule));
      }
    }
  }
});

test('complete minified artifacts stay within the reviewed gzip budgets', () => {
  const js = readFileSync(`${root}/dist/js/expressive.min.js`, 'utf8').replace(/^\/\/# sourceMappingURL=.*\n?/m, '');
  const css = readFileSync(`${root}/dist/css/expressive.min.css`, 'utf8').replace(/\/\*# sourceMappingURL=.*?\*\//, '').trimEnd();
  // Reviewed TypeScript roadmap and cross-browser fixes: 45,117 gzip bytes (+475).
  // Reviewed context menus, the password toggle and drop zone behavior: 45,923 gzip bytes (+804).
  // Reviewed the command palette: 47,077 gzip bytes (+1,154).
  // Reviewed fixes to context menus, the palette, the password toggle and drop zone reset: 47,483 gzip bytes (+406).
  // Reviewed context menu bounds and palette filtering fixes: 47,896 gzip bytes (+413).
  // Reviewed the line chart: 49,845 gzip bytes (+1,949).
  // Reviewed stacked line charts: 50,042 gzip bytes (+197).
  // Reviewed the column chart: 50,458 gzip bytes (+416).
  // Reviewed the bar chart: 50,589 gzip bytes (+131).
  // Reviewed bar chart values past short bars and chart taps: 50,714 gzip bytes (+125).
  // Reviewed the pie chart and its review fixes: 52,188 gzip bytes (+1,474).
  // Reviewed the heatmap chart: 53,108 gzip bytes (+920).
  // Reviewed the heatmap legend range fix: 53,190 gzip bytes (+82).
  // Reviewed heatmap hit testing by position, Escape and pointer focus fixes: 53,329 gzip bytes (+139).
  // Reviewed the radar chart and the shared circular chart hooks: 53,801 gzip bytes (+472).
  // Reviewed the radial chart and its review fixes: 54,640 gzip bytes (+839).
  // Reviewed the mixed chart and per-series chart scales: 54,982 gzip bytes (+342).
  // Reviewed the questionnaire and its requestSubmit validation: 56,500 gzip bytes (+1,518).
  // Reviewed the message scroller: 58,242 gzip bytes (+1,742).
  // Reviewed the rich text editor, which leaves Tiptap to the page: 59,024 gzip bytes (+782).
  // Reviewed carousel snapping held off during programmatic scrolls: 59,050 gzip bytes (+26).
  // Reviewed confetti: 60,733 gzip bytes (+1,683).
  // Reviewed particles: 61,568 gzip bytes (+835).
  // Reviewed the map, which leaves MapLibre to the page: 64,375 gzip bytes (+2,807).
  // Reviewed Autocomplete highlighting inside text nodes for unsafe HTML labels: 64,477 gzip bytes (+102).
  // Reviewed hot-path fixes in Datepicker, Autocomplete, Particles, Carousel and Tabs: 64,617 gzip bytes (+140).
  // Reviewed idle document listeners, repeat Init() calls and hot-path fixes in ScrollSpy, MapView, PieChart, Snackbar, Slider, the heatmap, Menu and Datepicker: 64,860 gzip bytes (+243).
  // Reviewed the 0.14.0 version export: 64,861 gzip bytes (+1).
  // Reviewed the Tabs indicator re-measure after web fonts load: 64,881 gzip bytes (+20).
  // Reviewed the keypad and keyboard, with keys in the field: 65,806 gzip bytes (+925).
  // Reviewed Tooltip and Tabs logging bad markup instead of aborting AutoInit: 65,924 gzip bytes (+118).
  // Reviewed Datepicker reading back its own input value without the default parser: 65,996 gzip bytes (+72).
  // Reviewed Autocomplete leaving Space and Enter to its text field: 66,022 gzip bytes (+26).
  // Reviewed the error summary and pane resizing: 66,862 gzip bytes (+840).
  // Reviewed the splitter's padded bounds and keyboard click after a touch drag, and wrapped select labels: 66,897 gzip bytes (+35).
  // Reviewed the menubar, tour, sortable lists and image compare: 69,030 gzip bytes (+2,133).
  // Reviewed the 1.0 alias removal with scroll-snap swipeable tabs: 69,143 gzip bytes (+113).
  // Reviewed swipeable tabs re-aligning only when the track's width changes: 69,170 gzip bytes (+27).
  // Reviewed document behaviors reading composedPath() inside shadow roots: 69,299 gzip bytes (+129).
  // Reviewed keyboard and focus fixes in Tooltip, Menu, Timepicker and Chips: 69,490 gzip bytes (+191).
  // Reviewed Datepicker typed-date, initial-value and reset fixes, Slider reset and Questionnaire skip: 69,877 gzip bytes (+387).
  // Reviewed docked range end input, document-level menu dismissal, MapView coordinate checks, Tour restart and late Autocomplete results: 70,066 gzip bytes (+189).
  // Reviewed NavigationRail scrim taps measured against the rail's box: 70,109 gzip bytes (+43).
  // Reviewed the time picker sizing its clock face from dialRadius: 69,184 gzip bytes (+14).
  // Reviewed tooltips and snackbars in the top layer over modal dialogs: 69,446 gzip bytes (+262).
  // Reviewed keeping the snackbar out of modal dialogs: 69,325 gzip bytes (-121).
  // Reviewed the character counter floating to inline-end: 69,328 gzip bytes (+3).
  // Reviewed reverting the top-layer tooltip and snackbar: 69,187 gzip bytes (-141).
  // Reviewed isRTL mirroring the date picker through the table's dir: 69,191 gzip bytes (+4).
  // Reviewed the carousel keeping its item when later items share the clamped scroll end: 69,203 gzip bytes (+12).
  // Reviewed the TypeScript review fixes from #312 on top of the Sass review fixes: 70,146 gzip bytes (+943).
  // Reviewed dropping the isRTL table dir and the counter's inline float on top of #312: 70,130 gzip bytes (-16).
  // Reviewed navigation rail side panels opening on hover, pinning on click and closing on Escape: 70,556 gzip bytes (+426).
  // Reviewed a side panel destination never becoming the rail's menu toggle: 70,562 gzip bytes (+6).
  // Reviewed the src/ts review fixes across 23 components and behaviors: 72,163 gzip bytes (+1,601).
  // Reviewed Tabs decoding the href too when matching location.hash: 72,173 gzip bytes (+10).
  // Reviewed swipeable Tabs holding a scroll target until the track arrives: 72,196 gzip bytes (+23).
  // Reviewed the lightbox image reading --expressive-z-lightbox: 72,205 gzip bytes (+9).
  // Reviewed the color picker: 73,629 gzip bytes (+1,424).
  // Reviewed the number stepper in the Forms behavior: 73,769 gzip bytes (+140).
  // Reviewed the confetti overlay reading --expressive-z-confetti: 73,788 gzip bytes (+19).
  // Reviewed the tabs indicator reading the spring tokens: 73,840 gzip bytes (+52).
  // Reviewed tooltips anchored with CSS anchor positioning where supported: 74,099 gzip bytes (+259).
  // Reviewed trigger-opened menus anchored with CSS anchor positioning where supported: 74,386 gzip bytes (+287).
  // Reviewed value axes for the line, column, bar, mixed and radar charts: 75,139 gzip bytes (+753).
  // Reviewed modal date and time pickers and spin-button time fields: 75,723 gzip bytes (+584).
  // Reviewed arrow keys for tabs and for lists of link or button rows: 76,142 gzip bytes (+419).
  // Reviewed expandable bottom sheets switching heights by drag and handle: 76,397 gzip bytes (+255).
  // Reviewed pie chart names outside the slices: 76,703 gzip bytes (+306).
  // Reviewed radial chart ring names at each ring's start: 76,892 gzip bytes (+189).
  // Reviewed pie chart leader lines and gauge ring names: 76,978 gzip bytes (+86).
  // Reviewed pie chart data-other grouping small rows: 77,424 gzip bytes (+446).
  // Reviewed radar chart outlines broken at gaps: 77,562 gzip bytes (+138).
  // Reviewed heatmap diverging and stepped scales and scrolling grids: 77,886 gzip bytes (+324).
  // Reviewed mixed chart stacked columns, and line points and straight lines: 77,966 gzip bytes (+80).
  // Reviewed range columns and bars: 78,189 gzip bytes (+223).
  // Reviewed radial chart segments and gradient fills: 78,435 gzip bytes (+246).
  // Reviewed chart review fixes: segment sizes, stacked ranges, diverging bounds and scrolling tooltips: 78,612 gzip bytes (+177).
  // Reviewed keypad caps lock, layers, hardware key highlight and minlength: 78,993 gzip bytes (+381).
  // Reviewed questionnaire shortcuts, review step and saved progress: 80,137 gzip bytes (+1,144).
  // Reviewed time picker hours stepping round the day: 80,229 gzip bytes (+92).
  // Reviewed autocomplete search abort signal: 80,273 gzip bytes (+44).
  // Reviewed component review fixes: keypad messages, safe restores and shortcut counts: 80,455 gzip bytes (+182).
  // Reviewed heatmap row labels kept in view beside scrolling cells: 80,514 gzip bytes (+59).
  // Reviewed radial gradients that follow the ring: 80,699 gzip bytes (+185).
  // Reviewed runtime spring snap-back for dragged sheets: 81,309 gzip bytes (+610).
  // Reviewed sheet springs ending on close, reduced motion and token overrides: 81,465 gzip bytes (+156).
  // Reviewed shared anchor names, 24-hour time inputs and Tab closing the lightbox: 81,637 gzip bytes (+172).
  // Reviewed expressive:* open and close events with state guards: 81,781 gzip bytes (+144).
  // Reviewed change, select, confirm, cancel, autocomplete and chip events: 82,098 gzip bytes (+317).
  // Reviewed Tooltip, Snackbar, ButtonGroup, ScrollSpy, Tour and Copy events: 82,285 gzip bytes (+187).
  // Reviewed touch: map marker hit area and the snackbar close default: 82,319 gzip bytes (+34).
  // Reviewed map tap-to-move markers, arrow nudge and pan actions: 82,916 gzip bytes (+597).
  // Reviewed the snackbar queue and replace option: 83,253 gzip bytes (+337).
  // Reviewed the opt-in tablist and revealing the selected tab: 83,734 gzip bytes (+481).
  // Reviewed chart update(): 83,906 gzip bytes (+172).
  // Reviewed the .toggle chart legend: 84,157 gzip bytes (+251).
  // Reviewed keyboard and IME fixes: search view, slider ring, popover fallback: 84,223 gzip bytes (+66).
  // Reviewed data table sorting and select-all: 85,710 gzip bytes (+1,487).
  // Reviewed chart label thinning and navbar destination wrap: 85,993 gzip bytes (+283).
  // Reviewed Datepicker and Timepicker names, first day and clock from the page's lang, and dates read in their format: 86,838 gzip bytes (+845).
  // Reviewed chips form values, required, reset and pasted lists: 87,870 gzip bytes (+1,032).
  // Reviewed menu Home and End, and placement top with the anchored side chosen to fit its containing block and kept on scroll: 88,407 gzip bytes (+537).
  // Reviewed tooltip long press on touch: 88,766 gzip bytes (+359).
  // Reviewed heatmap column label thinning: 88,873 gzip bytes (+107).
  // Reviewed aria-invalid and the error description on .validate fields: 89,014 gzip bytes (+141).
  // Reviewed palette Escape, keypad Call and progress ring in forced colors: 89,054 gzip bytes (+40).
  // Reviewed menu checkbox items that toggle aria-checked and stay open: 89,222 gzip bytes (+168).
  // Reviewed menu group rows reached by arrow keys and type-ahead: 89,252 gzip bytes (+30).
  // Reviewed menu radio items that check within their group, and Space keeping the menu open: 89,369 gzip bytes (+117).
  // Reviewed Autocomplete searchDelay, which waits for typing to pause before onSearch: 89,470 gzip bytes (+101).
  // Reviewed Autocomplete allowCreate, an "Add" row for text that matches no suggestion: 89,710 gzip bytes (+240).
  // Reviewed Chips adding a chip from the Autocomplete "Add" row: 89,760 gzip bytes (+50).
  // Reviewed the "Add" row keeping the text it offers: 89,762 gzip bytes (+2).
  // Reviewed the tooltip shared delay, which skips enterDelay just after another tooltip closes: 89,846 gzip bytes (+84).
  // Reviewed the Autocomplete no-results row, which Chips closes on Enter: 89,980 gzip bytes (+134).
  // Reviewed Chips form values, reset and required through a form-associated custom element: 90,025 gzip bytes (+45).
  // Reviewed Timepicker showSeconds, a seconds field written as HH:MM:SS: 90,352 gzip bytes (+327).
  // Reviewed AutoInit reading data-<name>-options from markup, checked against each default's kind: 90,942 gzip bytes (+590).
  // Reviewed Tooltip openOnClick, which toggles on click and closes on a click elsewhere: 91,199 gzip bytes (+257).
  // Reviewed chart update() transitions from the old values to the new: 91,795 gzip bytes (+596).
  // Reviewed charts that watch their table and redraw once per batch of edits: 91,981 gzip bytes (+186).
  // Reviewed Timepicker minTime and maxTime across the fields, AM/PM and dial: 92,729 gzip bytes (+748).
  // Reviewed AutoInit watch mode, which starts components in added markup and destroys them in removed markup: 93,009 gzip bytes (+280).
  // Reviewed the runtime audit: one AbortController per component, instance keys in Component and shared helpers: 89,842 gzip bytes (-3,167).
  // Reviewed the viewport clamp that replaced the body-box edge check: 89,645 gzip bytes (-197).
  // Reviewed menus opened as manual popovers in the top layer, without the clipping-ancestor walk: 89,279 gzip bytes (-366).
  // Reviewed the lightbox shown as manual popovers instead of clearing ancestor overflow: 89,011 gzip bytes (-268).
  // Reviewed measured menus keeping their scroll position and identity transforms leaving menus anchored: 89,099 gzip bytes (+88).
  // Reviewed the audit fixes: Autocomplete ids stay text, questionnaires skip password and hidden inputs, and the label split into helpers for the complexity gate: 89,154 gzip bytes (+55).
  // Reviewed data table column resize by pointer drag, with the fixed-layout width model and setWidth: 89,569 gzip bytes (+415).
  // Reviewed column resize arrow keys, Home and End, and click steps through narrow, middle and wide: 89,737 gzip bytes (+168).
  // Reviewed data table column toggles: menu checkbox items with data-column hide and show a column: 90,022 gzip bytes (+285).
  // Reviewed hidden columns in the resize width model: held widths and the table width skip them: 90,069 gzip bytes (+47).
  // Reviewed the scatter chart: points from a shared x column on both scales: 90,582 gzip bytes (+513).
  // Reviewed the scatter chart's x axis labels and the shared tick label helper: 90,733 gzip bytes (+151).
  // Reviewed scatter chart points by keyboard and pointer, with the marker and tooltip: 91,122 gzip bytes (+389).
  // Reviewed scatter chart points moving from their old places after update(): 91,227 gzip bytes (+105).
  // Reviewed matching moved scatter points through a map instead of a search per point: 91,241 gzip bytes (+14).
  // Reviewed scatter chart bubbles sized by the last column, one path each: 91,434 gzip bytes (+193).
  // Reviewed the bubble size in the tooltip and marker, and bubbles growing from their old size after update(): 91,624 gzip bytes (+190).
  // Reviewed one pass for bubble sizes, sharing the scatter chart's drawn-row check: 91,630 gzip bytes (+6).
  // Reviewed one tooltip helper for the scatter chart's x and size columns: 91,634 gzip bytes (+4).
  // Reviewed pull-to-refresh: a touch pull from the top, the refresh button, waitUntil() and complete(): 92,325 gzip bytes (+691).
  // Reviewed dropping pull-to-refresh's scroll check on touchstart, which the first move repeats: 92,317 gzip bytes (-8).
  // Reviewed pull-to-refresh review fixes: scrolled-down inner and surrounding scrollers keep the drag, a second finger ends a pull, shadow-safe button lookup: 92,401 gzip bytes (+84).
  // Reviewed the pull-to-refresh status region and i18n, the guard for a throwing onRefresh, rejections passed on and the threshold check: 92,556 gzip bytes (+155).
  // Reviewed swipe actions: a touch swipe that reveals a row's actions, the toggle, focus and Escape, one open row: 93,575 gzip bytes (+1,019).
  // Reviewed swipe actions destroy() also putting back a row part-way through a swipe: 93,590 gzip bytes (+15).
  // Reviewed swipe actions closing a row whose action removed it from the list at once: 93,587 gzip bytes (-3).
  // Reviewed the input mask: typed, pasted and composed text formatted to a data-mask pattern, with the caret after the edit: 94,178 gzip bytes (+591).
  // Reviewed input mask deletes across literals and formatting after a form reset: 94,451 gzip bytes (+273).
  // Reviewed the input mask skipping a mask with no slot, which would erase a saved value: 94,461 gzip bytes (+10).
  // Reviewed the currency input: an amount shown in the locale and currency on blur, the plain number in the form data: 95,116 gzip bytes (+655).
  // Reviewed currency input focus editing, the validity message, formatting after a form reset and destroy(): 95,276 gzip bytes (+160).
  // Reviewed currency input waiting for blur after Enter and listening in a shadow root: 95,306 gzip bytes (+30).
  // Reviewed the loading overlay: inert while aria-busy is "true", the status region after it and focus put back on clear: 95,566 gzip bytes (+260).
  // Reviewed the loading overlay review fixes: the blurred control, its root node's focus and the deferred first announcement: 95,625 gzip bytes (+59).
  // Reviewed the sankey chart: flows read from the table, nodes in columns, links on one scale, node names and colors, link keys, pointer hits and tooltip, and update() motion: 97,012 gzip bytes (+1,387).
  // Reviewed the funnel chart: a centered stage per row as wide as its value against the largest, and the tooltip's share of the first stage: 97,313 gzip bytes (+332 over master's 96,981 build).
  // Reviewed the transfer list: rows moved by its four buttons and back to their slots, the chosen values in the form data, the announcement, expressive:transfer and form reset: 98,124 gzip bytes (+811).
  // Reviewed the hover card: a link's aria-details card shown with showPopover({ source }), open(), close() and destroy(): 98,362 gzip bytes (+238).
  // Reviewed hover card timers: shown after enterDelay while the pointer is on the link or card, hidden after exitDelay, touch ignored: 98,543 gzip bytes (+181).
  // Reviewed hover card keyboard focus holding the card, and Escape taken only from the link or card, with focus back on the link: 98,727 gzip bytes (+184).
  // Reviewed hover card review fixes: a shared card handed between links on a named anchor, no state left by a failed showPopover, and Escape left to IME composition: 98,837 gzip bytes (+110).
  // Reviewed Dialogs.confirm(): a promise-based alert dialog with Dialogs.i18n labels, removed once it closes: 99,202 gzip bytes (+367).
  // Reviewed Dialogs.confirm() answering false when page code removes the open dialog: 99,221 gzip bytes (+19).
  // Reviewed the treemap chart: rows squarified into rectangles whose areas follow their values: 99,814 gzip bytes (+593).
  // Reviewed treemap chart keys in table order, the rectangle under the pointer and the tooltip with each row's share: 100,184 gzip bytes (+370).
  // Reviewed BackToTop: the threshold sentinel, the inert link kept while focused, the scroll to the top, focus on the href target with a temporary tabindex, modified clicks left alone and the threshold check: 100,828 gzip bytes (+644).
  // Reviewed show more: the toggle, the fit check with its focus, blur and font rechecks, the swapped label and destroy(): 101,521 gzip bytes (+693).
  // Reviewed the cascader: nested options in listbox columns, keys in both directions, the path submitted through the form control it now shares with Chips in core/formControl, and the review fixes: 103,607 gzip bytes (+2,086).
  // Reviewed the tree select: a role="tree" list in the Menu surface over a data-tree select, the full tree keyboard contract in both directions, branch options kept out of the form, refresh() keeping open branches and focus, and FormSelect's hooks, focus redirect and skipped destroy(): 105,464 gzip bytes (+1,857 over master's 103,607 build).
  // Reviewed opt-in single-select search, native selection, popup keyboard handling, reset and refresh: 106,503 gzip bytes (+1,039 over the Phase 62 base).
  // Reviewed opt-in multiple-select search, with the multi-select state on the inner listbox: 106,526 gzip bytes (+23 over the Phase 63 base).
  // Reviewed Autocomplete disabled entries: refused by every selection path, skipped by the arrows, left out of the result count, with presses on them cancelled: 106,580 gzip bytes (+54 over the Phase 64 base).
  // Reviewed Autocomplete option groups: entries gathered under labelled role="group" lists where each group first appears, rows found inside groups, and presses on headings cancelled: 106,724 gzip bytes (+144 over the Phase 65 base).
  // Reviewed table filtering with batched visibility reads, authored counts and visible-record selection: 107,109 gzip bytes (+385 over the Phase 66 base).
  // Reviewed Escape dismissal from an opening menu's trigger, preserving IME keys: 107,136 gzip bytes (+27).
  // Reviewed cancelable filtering, silent server ownership and newer-request precedence: 107,235 gzip bytes (+99).
  // Reviewed local record-group paging, retained selections and authored page controls: 107,683 gzip bytes (+448).
  // Reviewed authored page-size controls through shared paging and native input/change: 107,786 gzip bytes (+103).
  // Reviewed atomic server page state, cancelable requests and newer-response precedence: 108,215 gzip bytes (+429).
  // Reviewed first activation of unsynced local pages without mutating canceled views: 108,250 gzip bytes (+35).
  // Reviewed opt-in drop-zone type matching, accessible feedback, rejection snapshots and native reset recovery: 109,246 gzip bytes (+996).
  // Reviewed independent per-file byte limits through shared file validity, messages and constraint-aware rejection: 109,451 gzip bytes (+205).
  // Reviewed independent file-count limits through shared validation and all-file rejection snapshots: 109,541 gzip bytes (+90).
  // Reviewed search-result focus preserved when opening completes after navigation: 109,553 gzip bytes (+12).
  // Reviewed tree search through shared controls, retained leaf paths and pre-query expansion recovery: 109,867 gzip bytes (+314).
  // Reviewed native popup hiding before disabled controls can initialize Menu: 109,878 gzip bytes (+11).
  // Reviewed search-surface resizing after result and localized-status updates: 109,888 gzip bytes (+10).
  // Reviewed multiple tree semantics and leaf-only native synchronization: 109,939 gzip bytes (+51).
  // Reviewed multiple-tree search and focus preservation: 109,950 gzip bytes (+11).
  // Reviewed rejecting non-checkbox input before table selection scans: 109,951 gzip bytes (+1).
  // Reviewed extracting table sort keys once per record: 109,990 gzip bytes (+39).
  // Reviewed skipping AutoInit registry scans for inert mutation roots: 110,048 gzip bytes (+58).
  // Reviewed scatter geometry reads, scoped questionnaire validation and treemap highlighting: 110,088 gzip bytes (+40).
  // Reviewed linear select-group filtering and two-path Sankey highlighting: 110,097 gzip bytes (+9).
  // Autocomplete render limits, selected-ID lookup and shared image URL validation: 110,205 gzip bytes (+108).
  // Reviewed AutoInit surviving a throwing constructor or teardown, owner-checked destroy(), clamped emptied Timepicker fields, data tables in hidden panels and treemap update() with no rows: 110,298 gzip bytes (+93).
  // Reviewed undefined options keeping their defaults, Autocomplete presses released outside the list and its no-results count, LineChart without a table and ShowMore without clamped text: 110,424 gzip bytes (+126).
  // Reviewed modal pickers ignoring drags that end on the scrim, a linear TransferList move, Chips trimming typed text and typed component instances: 110,538 gzip bytes (+114).
  // Reviewed noImplicitAny: typed datepicker handlers, the MapLibre and Tiptap surfaces, and Reflect-based instance storage, and typed MapView and RichTextEditor init: 110,642 gzip bytes (+104).
  // Reviewed Autocomplete preselected ids looked up through a Map and a Set: 110,662 gzip bytes (+20).
  // Reviewed masked questionnaire summaries, validated starting chips, shadow-root picker selectors, RichTextEditor form reset and ignored clicks on the shown tab: 110,849 gzip bytes (+187).
  // Reviewed Autocomplete minLength gating onSearch, Datepicker date bounds and unchanged-date reads, Clear waiting for Ok, Menu, Chips and Carousel teardown, completed replaced snackbars, shared field reset handling and Confetti fire() defaults: 111,505 gzip bytes (+656).
  // Reviewed clearing the Autocomplete status when text drops below minLength: 111,510 gzip bytes (+5).
  // Reviewed shared form reset handling for pickers, Slider, FormSelect, RichTextEditor, ColorPicker, CharacterCounter, validation, ImageCompare and select-all, disabled month arrow icons, near-whole pie slices, distinct axis labels, reset handling that follows a form into a shadow root, and painting particles on resize: 111,636 gzip bytes (+126).
  // Reviewed shadow-root focus checks through focusIsIn, guarded Forms re-init, chart resize observers released on update(), a composed transfer event, Datepicker selects kept across years, one roving-focus sync per arrow key, memoized Timepicker ranges, flyout measurement per row entry and DataTables views without toggle scans: 111,677 gzip bytes (+41).
  // Reviewed shared core helpers for right-to-left checks, ID lists, the active descendant and resize handles, and shared chart marks: 111,422 gzip bytes (-255).
  // Reviewed DataTables.showPage, which restores a local page from the URL without events, with its validation split out for the complexity gate: 111,466 gzip bytes (+44).
  // Reviewed the BusyButtons press guard and the keypad's check of the form's default button: 111,601 gzip bytes (+135).
  // Reviewed the BusyButtons keydown guard for components that activate on Enter or Space: 111,622 gzip bytes (+21).
  // Reviewed the navigation rail peek under nav-rail="hover" (mouse rest or keyboard focus entering the rail), read from the rail, an ancestor or its shadow host: 111,666 gzip bytes (+244).
  // Reviewed the milestone merged with the compact and hover navigation rail from master: 111,898 gzip bytes (+32 over the two sides' sum).
  // Reviewed outside navigation rail toggles and the first-child toggle lookup: 111,741 gzip bytes (+349).
  // Reviewed the rail reading its overlay state from the stylesheet: 111,750 gzip bytes (+9).
  // Reviewed the scaffold milestone merged with master's busy buttons, data table pages and compact and hover rail: 112,245 gzip bytes.
  // Custom scrollbars phase 99: 112,969 gzip bytes.
  // Custom scrollbars phase 100: 113,294 gzip bytes.
  // Custom scrollbars phase 101: 113,801 gzip bytes.
  // Custom scrollbars phase 102: 114,352 gzip bytes.
  // Custom scrollbars phase 103: 114,377 gzip bytes.
  // Custom scrollbars phase 104: 114,575 gzip bytes.
  // Custom scrollbars phase 105: 114,867 gzip bytes.
  // Custom scrollbars phase 106: 115,288 gzip bytes.
  // Reviewed Expressive.core and AutoInit.register for @expressivecss/extras: 115,599 gzip bytes (+311).
  // Reviewed moving the charts to @expressivecss/extras: 100,113 gzip bytes (-15,486).
  // Reviewed moving the interactive components, Tour and ImageCompare to @expressivecss/extras: 82,240 gzip bytes (-17,873).
  // Reviewed moving the form extras, TransferList and the drop zone behavior to @expressivecss/extras: 67,095 gzip bytes (-15,145).
  // Reviewed AppBar hiding on scroll for header.hide-on-scroll: 67,215 gzip bytes (+120).
  // Reviewed arrow keys moving between navigation rail destinations: 67,343 gzip bytes (+128).
  assert.ok(sizes(js).gzip <= 67343, `JavaScript gzip: ${sizes(js).gzip}`);
  const extrasJs = readFileSync(`${root}/extras/dist/js/extras.min.js`, 'utf8').replace(/^\/\/# sourceMappingURL=.*\n?/m, '');
  // Reviewed the charts moved from core, registered with core's AutoInit: 16,457 gzip bytes.
  // Reviewed the interactive components, Tour and ImageCompare moved from core, with Menu read from core's modular entry: 35,318 gzip bytes (+18,861).
  // Reviewed the form extras, TransferList and DropZone moved from core, with FormSelect and Forms read from core's modular entry: 50,805 gzip bytes (+15,487).
  // Reviewed the AutoInit table moving to its own module for the CLI style index: 50,811 gzip bytes (+6).
  assert.ok(sizes(extrasJs).gzip <= 50811, `Extras JavaScript gzip: ${sizes(extrasJs).gzip}`);
  // Reviewed accordion, data table, avatar, skeleton and empty state: 50,062 gzip bytes (+387).
  // Reviewed popover, stepper, drop zone and text field add-ons: 51,878 gzip bytes (+1,816).
  // Reviewed timeline, stat, tree, rating, command palette and the kbd keycap: 53,687 gzip bytes (+1,809).
  // Reviewed the disabled star fix: 53,701 gzip bytes (+14).
  // Reviewed disabled palette commands and the RTL popover actions: 53,745 gzip bytes (+44).
  // Reviewed the line chart: 54,625 gzip bytes (+880).
  // Reviewed stacked line charts: 54,635 gzip bytes (+10).
  // Reviewed the column chart: 55,374 gzip bytes (+739).
  // Reviewed the bar chart: 56,396 gzip bytes (+1,022).
  // Reviewed bar chart values past short bars and forced colors: 56,532 gzip bytes (+136).
  // Reviewed the pie chart: 57,343 gzip bytes (+811).
  // Reviewed the heatmap chart: 58,042 gzip bytes (+699).
  // Reviewed heatmap text contrast and the legend range: 58,097 gzip bytes (+55).
  // Reviewed heatmap row label width and gap swatches: 58,103 gzip bytes (+6).
  // Reviewed the radar chart and its label room: 58,869 gzip bytes (+766).
  // Reviewed the radial chart and its review fixes: 59,469 gzip bytes (+600).
  // Reviewed the mixed chart: 60,187 gzip bytes (+718).
  // Reviewed the twenty .shape-* masks: 63,077 gzip bytes (+2,890).
  // Reviewed the height-derived selected button-group corner: 63,119 gzip bytes (+42).
  // Reviewed the aura and its stepped turn for shadow-only loads: 63,985 gzip bytes (+866).
  // Reviewed the countdown digit strips: 64,561 gzip bytes (+576).
  // Reviewed the KPI card: 65,104 gzip bytes (+543).
  // Reviewed the questionnaire: 65,569 gzip bytes (+465).
  // Reviewed the message scroller: 65,721 gzip bytes (+152).
  // Reviewed the marquee: 66,079 gzip bytes (+358).
  // Reviewed the rich text editor: 66,394 gzip bytes (+315).
  // Reviewed <mark> and ::highlight(mark): 66,424 gzip bytes (+30).
  // Reviewed the inline legacy checkbox span: 66,444 gzip bytes (+20).
  // Reviewed the particles canvas: 66,461 gzip bytes (+17).
  // Reviewed the map: 67,259 gzip bytes (+798).
  // Reviewed the 48dp table-of-contents item height token: 67,269 gzip bytes (+10).
  // Reviewed the keypad and keyboard, with two-cell wide keys, a number row and the shared spring: 68,158 gzip bytes (+889).
  // Reviewed the description list, data table bulk actions and row expansion, and resizable panes: 68,410 gzip bytes (+252).
  // Reviewed data table toggles that leave row menus alone: 68,426 gzip bytes (+16).
  // Reviewed the mega menu, menubar, tour, calendar, image compare, sortable rows and color inputs: 70,392 gzip bytes (+1,966).
  // Reviewed the 1.0 alias and legacy color role removal: 68,614 gzip bytes (-1,778).
  // Reviewed touch-action on the sheet drag handle and header: 68,632 gzip bytes (+18).
  // Reviewed disabled guards on FAB menu, toolbar FAB and .hoverable states: 68,676 gzip bytes (+62).
  // Reviewed the shared $disabled selector and host disabled paint for FAB menu items and toolbar FABs: 68,787 gzip bytes (+111).
  // Reviewed forced-colors states for selection, form controls, the datepicker and indicators: 69,228 gzip bytes (+617).
  // Reviewed logical properties and :dir() swaps for right-to-left fields, checkboxes, menus and overlays: 69,311 gzip bytes (+83).
  // Reviewed the popover resets for top-layer tooltips and snackbars: 69,321 gzip bytes (+10).
  // Reviewed the disabled guards from #310 on top of the systemic fixes: 69,392 gzip bytes (+71).
  // Reviewed field padding keyed to the field's direction and the RTL follow-ups: 69,450 gzip bytes (+58).
  // Reviewed the shared disabled selector from #310 on top of the systemic fixes: 69,541 gzip bytes (+91).
  // Reviewed reverting the popover resets for top-layer tooltips and snackbars: 69,528 gzip bytes (-13).
  // Reviewed field label, toggle and padding keyed to :dir() and logical date range bands: 69,633 gzip bytes (+105).
  // Reviewed the sheet touch-action from #312 on top of the Sass review fixes: 69,649 gzip bytes (+16).
  // Reviewed aria-disabled pointer events, page-direction date range bands and the carousel's reduced-motion block on top of #312: 69,701 gzip bytes (+52).
  // Reviewed the organization chart on top of the #315 review commits: 70,262 gzip bytes (+561).
  // Reviewed navigation rail side panels with grouped links: 70,759 gzip bytes (+497).
  // Reviewed side panel destinations laid out as destinations when they come first, at full height: 70,787 gzip bytes (+28).
  // Reviewed md.sys.motion tokens read by every on-scale component transition: 71,199 gzip bytes (+412).
  // Reviewed md.sys.shape.corner tokens read by component shape tokens: 71,539 gzip bytes (+340).
  // Reviewed the --expressive-z-* stacking scale: 71,661 gzip bytes (+122).
  // Reviewed the window-size layout prefixes and the display, sizing, border and corner helpers: 72,680 gzip bytes (+1,019).
  // Reviewed underlined links in running text: 72,725 gzip bytes (+45).
  // Reviewed print styles and the print visibility helpers: 72,957 gzip bytes (+232).
  // Reviewed logical properties for blockquotes and table cells: 72,975 gzip bytes (+18).
  // Reviewed balanced headings and pretty paragraphs: 73,001 gzip bytes (+26).
  // Reviewed .prose for bare long-form HTML: 73,237 gzip bytes (+236).
  // Reviewed .query-container and container-width stacking for horizontal cards and description lists: 73,274 gzip bytes (+37).
  // Reviewed the prefers-contrast: more outline mapping: 73,300 gzip bytes (+26).
  // Reviewed the color swatches component: 73,556 gzip bytes (+256).
  // Reviewed the color picker: 73,988 gzip bytes (+432).
  // Reviewed elevation tokens and the medium and high contrast schemes: 74,095 gzip bytes (+107).
  // Reviewed the number stepper field: 74,167 gzip bytes (+72).
  // Reviewed the fifteen emphasized type roles, their weight tokens and the 700 faces: 74,518 gzip bytes (+351).
  // Reviewed window-size prefixes for margin, padding and .hide, without physical left and right: 76,799 gzip bytes (+2,281).
  // Reviewed the standard and expressive spring tokens, nine 24-sample linear() curves: 77,624 gzip bytes (+825).
  // Reviewed the cut corner family, the corners switch and .corner-cut: 77,790 gzip bytes (+166).
  // Reviewed the Latin Extended, Cyrillic, Greek, Vietnamese and Devanagari text faces at 400, 500 and 700: 78,604 gzip bytes (+814).
  // Reviewed the bottom sheet on the default spatial spring with a 24px bleed: 78,655 gzip bytes (+51).
  // Reviewed the side sheet on the default spatial spring with a 24px bleed: 78,694 gzip bytes (+39).
  // Reviewed the navigation rail resizing on the default spatial spring: 78,746 gzip bytes (+52).
  // Reviewed FAB menu actions on the fast spatial and effects springs: 78,769 gzip bytes (+23).
  // Reviewed the basic dialog entry on the default spatial and fast effects springs: 78,863 gzip bytes (+94).
  // Reviewed the expanding card on the slow spatial, default spatial and fast effects springs: 78,890 gzip bytes (+27).
  // Reviewed every motion duration token set to 0s under reduced motion: 79,004 gzip bytes (+114).
  // Reviewed button groups and the keypad on the spring tokens, dropping two copies of the sampled curve: 78,791 gzip bytes (-213).
  // Reviewed the tabs indicator, switch handle and chip set on springs: 78,870 gzip bytes (+79).
  // Reviewed value axes for the line, column, bar, mixed and radar charts: 79,449 gzip bytes (+579).
  // Reviewed the modal picker dialog fit: 79,497 gzip bytes (+48).
  // Reviewed the expandable bottom sheet's two heights and fallbacks for the chart axis --at: 79,548 gzip bytes (+51).
  // Reviewed pie chart names outside the slices: 79,675 gzip bytes (+127).
  // Reviewed radial chart ring names at each ring's start: 79,745 gzip bytes (+70).
  // Reviewed pie chart leader lines and gauge ring names: 80,094 gzip bytes (+349).
  // Reviewed radar chart outlines broken at gaps: 80,095 gzip bytes (+1).
  // Reviewed heatmap diverging and stepped scales and scrolling grids: 80,253 gzip bytes (+158).
  // Reviewed mixed chart stacked columns, and line points and straight lines: 80,338 gzip bytes (+85).
  // Reviewed range columns and bars: 80,371 gzip bytes (+33).
  // Reviewed radial chart segments and gradient fills: 80,410 gzip bytes (+39).
  // Reviewed chart review fixes: segment sizes, stacked ranges, diverging bounds and scrolling tooltips: 80,415 gzip bytes (+5).
  // Reviewed keypad caps lock, layers, hardware key highlight and minlength: 80,435 gzip bytes (+20).
  // Reviewed questionnaire shortcuts, review step and saved progress: 80,608 gzip bytes (+173).
  // Reviewed common button square shape, toggles and press morph: 81,001 gzip bytes (+393).
  // Reviewed linear progress end stop and wavy indicator: 81,405 gzip bytes (+404).
  // Reviewed heatmap row labels kept in view beside scrolling cells: 81,429 gzip bytes (+24).
  // Reviewed radial gradients that follow the ring: 81,497 gzip bytes (+68).
  // Reviewed wavy circular progress: 82,132 gzip bytes (+635).
  // Reviewed radial gradient reveal and wavy forced colors fixes: 82,210 gzip bytes (+78).
  // Reviewed Noto Sans Arabic, Hebrew and Thai faces: 82,506 gzip bytes (+296).
  // Reviewed runtime spring snap-back for dragged sheets: 82,608 gzip bytes (+102).
  // Reviewed forced-colors edges, glyphs and disabled states: 82,931 gzip bytes (+323).
  // Reviewed forced-colors FAB edges, column track, picker area and aura variants: 82,968 gzip bytes (+37).
  // Reviewed nowrap breadcrumbs and trailing list badges: 82,995 gzip bytes (+27).
  // Reviewed rem sizes for controls that hold text or icons: 83,140 gzip bytes (+145).
  // Reviewed rem sizes for charts, cards, stat, KPI and the org chart: 83,153 gzip bytes (+13).
  // Reviewed touch: map marker hit area and the snackbar close default: 83,168 gzip bytes (+15).
  // Reviewed map tap-to-move markers, arrow nudge and pan actions: 83,204 gzip bytes (+36).
  // Reviewed the marquee item box-sizing: 83,207 gzip bytes (+3).
  // Reviewed the .toggle chart legend, written once for every chart: 83,405 gzip bytes (+198).
  // Reviewed keyboard and IME fixes: search view, slider ring, popover fallback: 83,467 gzip bytes (+62).
  // Reviewed chart label thinning and navbar destination wrap: 83,750 gzip bytes (+283).
  // Reviewed pie slice contrast and forced-colors invalid checkboxes: 83,890 gzip bytes (+140).
  // Reviewed heatmap column label thinning: 84,031 gzip bytes (+141).
  // Reviewed palette Escape, keypad Call and progress ring in forced colors: 84,066 gzip bytes (+35).
  // Reviewed menu group rows styled as direct rows, in menus and submenus: 84,513 gzip bytes (+447).
  // Reviewed the Autocomplete no-results row: 84,585 gzip bytes (+72).
  // Reviewed the Timepicker seconds field and the narrower three-field row: 84,659 gzip bytes (+74).
  // Reviewed disabled Timepicker ticks outside minTime and maxTime: 84,671 gzip bytes (+14 from 84,657 at the base).
  // Reviewed the Sass cleanup: shared header, label and trend-arrow mixins, state-opacity() for menu, navbar and slider layers: 84,667 gzip bytes (-4).
  // Reviewed calendar week, day and year views: 85,031 gzip bytes (+364).
  // Reviewed shared navigation destination mixins; one badge rule moves after its siblings: 85,033 gzip bytes (+2).
  // Reviewed base rules that restated the browser's own em, i, cell and root weight values: 85,016 gzip bytes (-17).
  // Reviewed $text-color moved onto body and :host, so it reaches the page: 85,015 gzip bytes (-1).
  // Reviewed the x and y spacing helpers as margin-inline, margin-block and their padding twins: 84,891 gzip bytes (-124).
  // Reviewed the horizontal card grid written once for the card and its primary action: 84,820 gzip bytes (-71).
  // Reviewed the text input selector as one :is() list at the same specificity: 84,821 gzip bytes (+1).
  // Reviewed row badges that restated the navigation badge transform and a left lost to inset-inline-start: 84,778 gzip bytes (-43).
  // Reviewed the open menu shown by :popover-open in place of an inline display: 84,789 gzip bytes (+11).
  // Reviewed the lightbox resets for the UA popover box: 84,819 gzip bytes (+30).
  // Reviewed the line clamp utilities and their window-size prefixes: 85,005 gzip bytes (+186).
  // Reviewed the .opacity-0 to .opacity-100 helpers: 85,049 gzip bytes (+44).
  // Reviewed the pointer-events and cursor-pointer helpers: 85,077 gzip bytes (+28).
  // Reviewed the .list-unstyled helper: 85,097 gzip bytes (+20).
  // Reviewed position and inset helpers with logical edge pins: 85,161 gzip bytes (+64).
  // Reviewed the .grid-auto-fill utility: 85,232 gzip bytes (+71).
  // Reviewed the .sticky-column data table pinning and its row-state fill: 85,400 gzip bytes (+168).
  // Reviewed the data table column resize handle and the sort rules that skip it: 85,475 gzip bytes (+75).
  // Reviewed end padding on resizable header cells that clears the handle's hit area: 85,486 gzip bytes (+11).
  // Reviewed dropping the global display: table-cell on td and th, which kept hidden cells showing: 85,480 gzip bytes (-6).
  // Reviewed the scatter chart: the shared chart parts, axis and point styles: 85,984 gzip bytes (+504).
  // Reviewed the scatter chart's x axis labels and vertical grid lines: 86,050 gzip bytes (+66).
  // Reviewed the scatter chart's point marker and level tooltip: 86,100 gzip bytes (+50).
  // Reviewed scatter chart bubble sizes and their opacity: 86,141 gzip bytes (+41).
  // Reviewed the registered bubble size property and the marker sized to its bubble: 86,183 gzip bytes (+42).
  // Reviewed room around a bubble chart's plot for the largest radius, with the axis labels moved out: 86,273 gzip bytes (+90).
  // Reviewed pull-to-refresh: the sticky indicator that follows a pull and holds while busy, and contained overscroll: 86,524 gzip bytes (+251).
  // Reviewed the pull-to-refresh indicator taking no taps and fading out as it goes back up: 86,534 gzip bytes (+10).
  // Reviewed the visually hidden pull-to-refresh status region: 86,567 gzip bytes (+33).
  // Reviewed swipe actions: the clipped list, the sliding row, the trailing toggle and the actions past the row's end: 86,736 gzip bytes (+169).
  // Reviewed .defer-render: content-visibility on off-screen rows except swipe rows, their reserved size and inset focus rings: 86,844 gzip bytes (+108).
  // Reviewed the loading overlay: the surface scrim and centred indicator while busy, their fade, the forced-colors wash and the hidden status region: 87,040 gzip bytes (+196).
  // Reviewed the loading overlay review fixes: isolation only while busy, the scrim and indicator above component layers, and the inherited radius: 87,044 gzip bytes (+4).
  // Reviewed the sankey chart: the shared chart parts, an unlined plot, filled nodes and links in six colors, the marked link, the tooltip and node names: 87,630 gzip bytes (+586).
  // Reviewed the funnel chart: the label column, centered stages that grow from their old width and keep their color in forced colors, and the row band: 88,205 gzip bytes (+620 over master's 87,585 build).
  // Reviewed the transfer list: two outlined lists that scroll, the buttons between them, stacking below medium and flipped icons in RTL: 88,345 gzip bytes (+140).
  // Reviewed the treemap chart: the chart() plot and tooltip with absolutely placed rectangles: 88,681 gzip bytes (+336).
  // Reviewed treemap chart colors, the gap as an inset fill, names and cells that show only where they fit, and forced-color edges: 88,991 gzip bytes (+310).
  // Reviewed the treemap chart's ring round the highlighted rectangle, in Highlight under forced colors: 89,019 gzip bytes (+28).
  // Reviewed .back-to-top: the fixed corner link, its offset and stacking tokens, and the inert link hidden at once after a fade in: 89,129 gzip bytes (+110).
  // Reviewed show more: the rule that keeps a hidden button hidden despite the button display rule: 89,143 gzip bytes (+14).
  // Reviewed the cascader: the hidden source lists, the popover surface and columns, the selected path, chevron, forced colors and the label floating through the form control: 89,668 gzip bytes (+525).
  // Reviewed list rows centering a single line and no row gap, and the list row inset for the checkbox mark: 89,703 gzip bytes (+35).
  // Reviewed the tree select's rows under ul[role="tree"], the chevron shared with .tree through a mixin, guide lines, the focused chosen row, forced colors and reduced motion: 90,048 gzip bytes (+345 over master's 89,703 build).
  // Reviewed icons, their boxes and the Timepicker tick text sized in rem, with the timeline and map popup clearances in calc() and a timeline icon row that holds its circle: 90,074 gzip bytes (+26).
  // Reviewed chip label-large font size and rem content boxes, with px spacing retained: 90,071 gzip bytes (-3).
  // Reviewed the map popup shadow reading the level 2 elevation token instead of an inlined shadow: 90,045 gzip bytes (-26).
  // Reviewed complete body-large and title-medium roles for app bar form inputs and card captions: 90,048 gzip bytes (+3).
  // Reviewed chip component-prefixed sizing properties with legacy fallbacks: 90,067 gzip bytes (+19).
  // Reviewed the Timepicker canvas and expanding-card content delay reading motion tokens: 90,072 gzip bytes (+5).
  // Reviewed axis-specific gaps on the spacing scale with all four window-size prefixes: 90,374 gzip bytes (+302).
  // Reviewed responsive child sizing and both resets across four breakpoints: 90,471 gzip bytes (+97 over the Phase 59 base).
  // Reviewed .self-auto and window-size prefixes for the self-alignment classes: 90,559 gzip bytes (+88 over the Phase 60 base).
  // Reviewed .order-none and window-size prefixes for the three order classes: 90,609 gzip bytes (+50 over the Phase 61 base).
  // Reviewed the searchable select popup, scrolling list, token-based search field and focus ring, and reduced motion: 90,754 gzip bytes (+145 over the Phase 62 base).
  // Reviewed Autocomplete disabled rows taking the pointer so a press on them is cancelled: 90,780 gzip bytes (+26 over the Phase 64 base).
  // Reviewed Autocomplete group headings styled as Menu labels that take the pointer, and group lists filling the row: 90,826 gzip bytes (+46 over the Phase 65 base).
  // Reviewed filter-owned row hiding that preserves author-hidden state: 90,834 gzip bytes (+8 over the Phase 66 base).
  // Reviewed page-owned row hiding alongside filter hiding: 90,848 gzip bytes (+14).
  // Reviewed drop-zone error borders and direct live feedback with existing theme tokens: 90,893 gzip bytes (+45).
  // Reviewed the existing file-error selectors also covering size-only opt-ins: 90,904 gzip bytes (+11).
  // Reviewed the existing file-error selectors also covering count-only opt-ins: 90,909 gzip bytes (+5).
  // Reviewed hidden tree rows and independently scrolling tree-search results: 90,928 gzip bytes (+19).
  // Reviewed shared menu tokens reaching tree-search dialogs without duplicate token declarations: 90,945 gzip bytes (+17).
  // Reviewed composited skeleton shimmer preserving shapes and preference fallbacks: 90,951 gzip bytes (+6).
  // Reviewed fixed-size progress clipping and Aura's forced-colors animation stop: 91,055 gzip bytes (+104).
  // Reviewed shared icon sizing, button state and toggle color sources, dead WebKit scrollbar rules removed, and forced-colors fills on the mega menu and rail panel chevrons: 91,010 gzip bytes (-45).
  // Reviewed shared selection-control, chart, header-bar, text-action and small layout mixins, with charts dropping grid rules they undid: 90,681 gzip bytes (-329).
  // Reviewed the app bar search form focus ring and a configurable $expand-more: 90,693 gzip bytes (+12).
  // Reviewed forced-colors edges on tooltips, snackbars, menus, dialogs and sheets, one-time code cells in forced colors, file field and tree row focus rings, 24px carousel dot targets, RTL switches and AM/PM seams, the modal rail surface over its scrim, hidden map controls and reduced-motion chevrons: 90,881 gzip bytes (+188).
  // Reviewed filled-button colors and nested medium contrast preserving vibrant foregrounds: 90,915 gzip bytes (+34).
  // Reviewed semantic-button cut corners preserving host-owned shapes: 90,917 gzip bytes (+2).
  // Reviewed selection-control focus rings, selected list rows, a global hidden rule, section pane bodies and aria-disabled buttons: 91,011 gzip bytes (+94).
  // Reviewed backdrop blur on basic dialogs only, a parallax image without a transition, no lightbox layer hack and the loading indicator spin on its host: 91,020 gzip bytes (+9).
  // Reviewed one menu surface for menus and flyouts, one selected-row selector for lists and pane anatomy under one :is(): 90,456 gzip bytes (-564).
  // Reviewed nesting expanding-card, icon-button and select rules under their parents, with print hiding inside each component block; same declarations, reordered: 90,461 gzip bytes (+5).
  // Reviewed .grid-auto-fit, .tabular-nums, .max-w-prose, summary.button, list rows without a leading element (supporting text under bare label text included) and lone-button list rows that dim when disabled: 90,717 gzip bytes (+256).
  // Reviewed .field.label-above, its select and date input alignment, and Datepicker range and multiple-selection inputs stacking under it: 90,891 gzip bytes (+174).
  // Reviewed --md-sys-state-focus-indicator-* tokens behind every 3px component focus ring (snackbar included), and the .focus-ring utility: 91,061 gzip bytes (+170).
  // Reviewed .status-bar (bar, items, end group and its compact fallback, vibrant bar, compact priority hiding, forced-colors edge, badge anchor), status bar items leaving the common button rules, and the page, pane and questionnaire footers stepping aside for it: 91,445 gzip bytes (+384).
  // Reviewed a --md-sys-typescale-{role}-font shorthand token for each of the 15 roles, built from the role's longhand tokens: 91,770 gzip bytes (+325).
  // Reviewed the aria-busy button spinner on shaped buttons, with its reduced-motion rule and the data table and menu buttons left out: 92,147 gzip bytes (+377).
  // Reviewed leaving buttons with a .shape-* utility out of the busy spinner: 92,160 gzip bytes (+13).
  // Reviewed anchored headings resting below a page-level sticky top app bar, outside dialogs and panes, with the offset token per bar size: 92,310 gzip bytes (+150).
  // Reviewed nav-rail="compact" (72dp icon-only rail) and nav-rail="hover" (the expanded layout as a .peek over the page, keeping the collapsed footprint and row heights from the live indicator token, raised only while it peeks and never over a modal rail, which rises at once), set on the root, a shadow host or one rail: 92,124 gzip bytes (+354).
  // Reviewed the milestone merged with the compact and hover navigation rail from master: 92,665 gzip bytes (+1 over the two sides' sum).
  // Reviewed .scaffold (window-height grid areas, child and region-class placement, the pane scroller and its scroll timeline, scrolling custom rail and trailing content, the rail's height override, the trailing toolbar's position, the app bar's private timeline property, print): 92,076 gzip bytes (+306).
  // Reviewed .scaffold.tall-rail (full-height rail and trailing areas, bar over the pane): 92,098 gzip bytes (+22).
  // Reviewed the scaffold's medium rail overlay, its held rail column (released for a hidden rail), the snapping collapse and the overlay flag the runtime reads: 92,242 gzip bytes (+144).
  // Reviewed the scaffold's compact layout (document scrolling, the pinned navigation bar region, the hidden rail): 92,350 gzip bytes (+108).
  // Reviewed the compact scaffold's pinned custom bar and unstretched trailing toolbar: 92,373 gzip bytes (+23).
  // Reviewed compact scroll padding that keeps focus clear of the pinned bars: 92,421 gzip bytes (+48).
  // Reviewed the compact scaffold's floating trailing toolbar (row layout, sticky placement, top tooltips, scroll padding, safe-area margin): 92,636 gzip bytes (+215).
  // Reviewed hidden navigation bars and toolbars left out of the compact offsets and scroll padding (plain declarations, no root custom properties): 92,677 gzip bytes (+41).
  // Reviewed the scaffold's status bar row: 92,695 gzip bytes (+18).
  // Reviewed the scaffold's floating pane surface (shell and bar colors, rounded pane with gaps, panes exceptions, forced-colors edge): 92,859 gzip bytes (+164).
  // Reviewed the floating pane kept to screen, so print drops its gaps and corners: 92,866 gzip bytes (+7).
  // Reviewed the floating pane's top gap without a bar, an empty custom rail counting as absent, and its gaps set once on the shell: 92,906 gzip bytes (+40).
  // Reviewed the scaffold's side sheet column (a fourth track, the static sheet, its gap): 93,031 gzip bytes (+125).
  // Reviewed the sheet column existing only while a sheet is open, its scrolling, stacking and effects-spring snap-back: 93,078 gzip bytes (+47).
  // Reviewed a .modal rail keeping its held column with a side sheet open: 93,092 gzip bytes (+14).
  // Reviewed the scaffold's safe-area insets (shell padding, compact bar and shell, rail overlay, scroll padding): 93,258 gzip bytes (+166).
  // Reviewed the app bar reaching into the inset strips, the widened rail overlay and the compact inset on the app bar only: 93,350 gzip bytes (+92).
  // Reviewed the exact app bar selector in the scaffold and the tall-rail bar reaching into empty side strips: 93,409 gzip bytes (+59).
  // Reviewed direction-aware tall-rail bar strips: 93,474 gzip bytes (+65).
  // Reviewed the navigation bar row kept from 600px when no rail shows: 93,509 gzip bytes (+35).
  // Reviewed the navigation bar leaving the bottom inset to a status bar below it: 93,529 gzip bytes (+20).
  // Reviewed the trailing toolbar's 4px margin, read from no token: 93,517 gzip bytes (-12).
  // Reviewed the sheet column as a detached sheet (corners and gaps like the pane): 93,553 gzip bytes (+36).
  // Reviewed the scaffold milestone merged with master's busy spinner, anchored headings and compact and hover rail, with the scaffold holding a compact rail's 72px column: 94,450 gzip bytes.
  // Reviewed card media keeping its aspect ratio when the image has width and height attributes: 94,452 gzip bytes (+2).
  // Custom scrollbars phase 99: 94,637 gzip bytes.
  // Custom scrollbars phase 100: 94,637 gzip bytes.
  // Custom scrollbars phase 101: 94,673 gzip bytes.
  // Custom scrollbars phase 102: 94,749 gzip bytes.
  // Custom scrollbars phase 103: 94,857 gzip bytes.
  // Custom scrollbars phase 104: 94,892 gzip bytes.
  // Custom scrollbars phase 105: 94,922 gzip bytes.
  // Custom scrollbars phase 106: 94,925 gzip bytes.
  // Reviewed moving the CSS-only components to @expressivecss/extras: 86,848 gzip bytes (-8,077).
  // Reviewed moving the charts and their mixins to @expressivecss/extras, with card media figures told apart by their table: 75,804 gzip bytes (-11,044).
  // Reviewed moving the interactive components, the table of contents and the carousel's lightbox rule to @expressivecss/extras: 72,648 gzip bytes (-3,156).
  // Reviewed moving the form extras, the drop zone and the tree select rules to @expressivecss/extras: 68,727 gzip bytes (-3,921).
  // Reviewed app bar images, hiding on scroll, the transparent bar and the search app bar's width and scroll color: 69,278 gzip bytes (+551).
  // Reviewed the navigation bar's flexible-bar label color and weight, indicator width and horizontal gap: 69,322 gzip bytes (+44).
  // Reviewed the navigation rail's collapsed label color, expanded row type and spacing, and modal corners and elevation: 69,371 gzip bytes (+49).
  // Reviewed the navigation rail's surface container, hover, focus and press layers on every destination, and the expanded rail's badge beside the label: 69,681 gzip bytes (+310).
  // Reviewed the squircle corner family, corners="squircle", .corner-squircle and round pill buttons: 69,754 gzip bytes (+73).
  // Reviewed squircle radii scaled by 1.84 on squircled surfaces, square and pressed buttons and the corner utilities: 70,005 gzip bytes (+251).
  assert.ok(sizes(css).gzip <= 70005, `CSS gzip: ${sizes(css).gzip}`);
  const extrasCss = readFileSync(`${root}/extras/dist/css/extras.min.css`, 'utf8').replace(/\/\*# sourceMappingURL=.*?\*\//, '').trimEnd();
  // Reviewed the CSS-only components moved from core, with the footer grid at the base rule's weight: 9,385 gzip bytes.
  // Reviewed the charts and their mixins moved from core: 20,263 gzip bytes (+10,878).
  // Reviewed the interactive components, the table of contents and the carousel's lightbox rule moved from core: 23,602 gzip bytes (+3,339).
  // Reviewed the form extras, the drop zone and the tree select rules moved from core: 27,588 gzip bytes (+3,986).
  // Reviewed the squircle popover's scaled radius: 27,634 gzip bytes (+46).
  assert.ok(sizes(extrasCss).gzip <= 27634, `Extras CSS gzip: ${sizes(extrasCss).gzip}`);
});
