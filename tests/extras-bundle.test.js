// The @expressivecss/extras bundles load after core and reuse it: they import
// `@expressivecss/expressive/core` (ESM) or read `Expressive.core` (IIFE) and
// never carry a copy of Component, Utils or AutoInit.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { JSDOM } from "jsdom";

import { Expressive, ExpressiveExtras, resetBody } from "./setup.js";
import { parseRules } from "./css.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const { version } = JSON.parse(read("extras/package.json"));
const esm = readdirSync(new URL("../extras/dist/js/", import.meta.url), { recursive: true })
  .filter((file) => file.endsWith(".mjs"))
  .map((file) => read(`extras/dist/js/${file.replaceAll("\\", "/")}`))
  .join("\n");

test("the ESM bundle loads after core and reports the extras version", async () => {
  assert.equal(ExpressiveExtras.version, version);
  const modular = await import("../extras/dist/js/modular.mjs");
  assert.equal(modular.version, version);
});

test("the ESM bundle imports core from the package subpath instead of bundling it", () => {
  assert.match(esm, /from\s*["']@expressivecss\/expressive\/core["']/);
  assert.doesNotMatch(esm, /class Component\b|class Utils\b|function AutoInit\b/);
});

for (const file of ["extras.js", "extras.min.js"]) {
  test(`${file} defines ExpressiveExtras after expressive.js and reads Expressive.core`, () => {
    const iife = read(`extras/dist/js/${file}`);
    assert.doesNotMatch(iife, /class Component\b|class Utils\b|function AutoInit\b/);
    const dom = new JSDOM("<!doctype html><html><body></body></html>", {
      url: "http://localhost/", runScripts: "outside-only", pretendToBeVisual: true,
    });
    try {
      assert.throws(() => dom.window.eval(iife), /expressive\.js/, "loading extras first must say what is missing");
      dom.window.eval(read("dist/js/expressive.js"));
      dom.window.eval(iife);
      assert.equal(dom.window.ExpressiveExtras.version, version);
    } finally {
      dom.window.close();
    }
  });
}

test("the stylesheets do not re-emit core tokens, fonts or base styles", () => {
  for (const file of ["extras.css", "extras.min.css"]) {
    const css = read(`extras/dist/css/${file}`);
    // A style() query reads a token, as the squircle popover does; it does not emit one.
    assert.doesNotMatch(css, /(?<!style\()--md-sys-[\w-]+\s*:|@font-face|\bhtml\s*\{/, file);
  }
});

const CHARTS = ["line", "column", "bar", "pie", "heatmap", "radar", "radial", "mixed", "scatter", "funnel", "sankey", "treemap"];
const CHART_CLASSES = CHARTS.map((name) => `${name[0].toUpperCase()}${name.slice(1)}Chart`);

// The components that moved out of core: no rule in core's sheet starts at
// their root any more, and the extras sheet has those rules. A core rule may
// still name one in passing, as the busy button's exclusion names .mega-menu.
const MOVED_ROOTS = [
  "aura", "message-bubble", "stats", "description-list", "kpi", "countdown", "timeline", "calendar-year",
  "org-chart", "popover", "skeleton", "empty-state", "marquee", "rating", "color-swatches", "stepper",
  "mega-menu", "tree", ...CHARTS.map((name) => `${name}-chart`),
  "back-to-top", "message-scroller", "pull-to-refresh", "list.swipeable", "show-more", "loading-overlay", "confetti",
  "particles", "lightboxed", "map", "command-palette", "menubar", "scrollspy", "table-of-contents", "tour", "image-compare",
  "rich-text-editor", "drop-zone", "cascader-options", "cascader-popover", "transfer-list", "color-picker", "keypad", "keyboard",
  "questionnaire",
];
const PAGE_FOOTER = "footer:not(.status-bar, :has(> .navigation-bar:only-child))";

test("moved components are styled by extras.css, not expressive.css", () => {
  const roots = (file) => parseRules(read(file).replace(/\/\*[\s\S]*?\*\//g, "")).flatMap((rule) => rule.selectors);
  const core = roots("dist/css/expressive.css");
  const extras = roots("extras/dist/css/extras.css");
  for (const name of MOVED_ROOTS) {
    const root = new RegExp(`^[a-z]*\\.${name}(?![\\w-])`);
    assert.ok(!core.some((selector) => root.test(selector)), `expressive.css still styles .${name}`);
    assert.ok(extras.some((selector) => root.test(selector)), `extras.css does not style .${name}`);
  }
  assert.ok(!core.some((selector) => selector.startsWith(PAGE_FOOTER)), "expressive.css still styles the page footer");
  assert.ok(extras.some((selector) => selector.startsWith(PAGE_FOOTER)), "extras.css does not style the page footer");
});

test("the charts are exported by extras, not by core", async () => {
  const coreModular = await import("../dist/js/modular.mjs");
  const coreApi = await import("../dist/js/core.mjs");
  const extrasModular = await import("../extras/dist/js/modular.mjs");
  for (const name of CHART_CLASSES) {
    assert.ok(!(name in Expressive) && !(name in coreModular) && !(name in coreApi), `core still exports ${name}`);
    assert.equal(typeof ExpressiveExtras[name], "function", `extras does not export ${name}`);
    assert.equal(extrasModular[name], ExpressiveExtras[name]);
  }
  assert.doesNotMatch(read("dist/css/expressive.css"), /\.(?:line|column|bar|pie|heatmap|radar|radial|mixed|scatter|funnel|sankey|treemap)-chart(?![\w-])/,
    "expressive.css names a chart class");
});

// The interactive components and behaviors that moved in the same release.
const MOVED_INTERACTIVE = [
  "BackToTop", "MessageScroller", "PullToRefresh", "SwipeActions", "ShowMore", "HoverCard", "LoadingOverlay", "Confetti",
  "Particles", "Lightbox", "MapView", "CommandPalette", "Menubar", "ScrollSpy", "Tour", "ImageCompare",
];

test("the moved interactive components and behaviors are exported by extras, not by core", async () => {
  const coreModular = await import("../dist/js/modular.mjs");
  const coreApi = await import("../dist/js/core.mjs");
  const extrasModular = await import("../extras/dist/js/modular.mjs");
  for (const name of MOVED_INTERACTIVE) {
    assert.ok(!(name in Expressive) && !(name in coreModular) && !(name in coreApi), `core still exports ${name}`);
    assert.equal(typeof ExpressiveExtras[name], "function", `extras does not export ${name}`);
    assert.equal(extrasModular[name], ExpressiveExtras[name]);
  }
  // Sortable stays in core: the core Lists page documents it.
  assert.equal(typeof Expressive.Sortable, "function");
});

test("extras imports public core components from the modular entry, sharing their instances", () => {
  assert.match(esm, /from\s*["']@expressivecss\/expressive\/modular["']/);
  assert.doesNotMatch(esm, /class Menu\b/, "extras bundles a copy of Menu");
  try {
    document.body.innerHTML = `<nav class="menubar"><button class="menu-trigger" data-target="file-menu">File</button></nav>
      <ul id="file-menu" class="menu"><li><button>New</button></li></ul>`;
    const bar = ExpressiveExtras.Menubar.init(document.querySelector(".menubar"));
    try {
      assert.ok(Expressive.Menu.getInstance(document.querySelector(".menu-trigger")) instanceof Expressive.Menu,
        "the Menubar's menu is not core's Menu");
    } finally {
      bar.destroy();
    }
  } finally {
    resetBody();
  }
});

// The form extras that moved in the same release, with the drop zone's behavior.
const MOVED_FORMS = [
  "InputMask", "CurrencyInput", "RichTextEditor", "TreeSelect", "Cascader", "TransferList", "ColorPicker", "Keypad",
  "Questionnaire", "DropZone",
];

test("the form extras are exported by extras, not by core", async () => {
  const coreModular = await import("../dist/js/modular.mjs");
  const coreApi = await import("../dist/js/core.mjs");
  const extrasModular = await import("../extras/dist/js/modular.mjs");
  for (const name of MOVED_FORMS) {
    assert.ok(!(name in Expressive) && !(name in coreModular) && !(name in coreApi), `core still exports ${name}`);
    assert.equal(typeof ExpressiveExtras[name], "function", `extras does not export ${name}`);
    assert.equal(extrasModular[name], ExpressiveExtras[name]);
  }
  // Core Forms keeps generic validation; the drop zone's file rules and list moved with it.
  assert.equal(typeof Expressive.Forms.validateField, "function");
  assert.ok(!("listDropZoneFiles" in Expressive.Forms) && !("markDropZone" in Expressive.Forms), "core Forms still handles drop zones");
  assert.doesNotMatch(read("dist/js/expressive.js"), /drop-zone-files|data-max-files|data-mask|data-currency/, "core's bundle handles a form extra");
  // TreeSelect builds on core's FormSelect instead of bundling a copy.
  assert.ok(Object.getPrototypeOf(ExpressiveExtras.TreeSelect) === Expressive.FormSelect, "TreeSelect does not extend core's FormSelect");
  assert.doesNotMatch(read("dist/css/expressive.css"), /role="?tree"?\]/, "expressive.css styles the tree select");
  assert.match(read("extras/dist/css/extras.css"), /ul\[role="?tree"?\]/, "extras.css does not style the tree select");
});

test("AutoInit started through core starts the form extras", () => {
  try {
    document.body.innerHTML = `<input data-mask="999"><input data-currency="USD">
      <div class="field"><select data-tree><option value="a">A</option></select><label>Tree</label></div>
      <div class="keypad"><button type="button">1</button></div><div class="color-picker"><input type="color"></div>`;
    Expressive.AutoInit();
    const started = [
      [ExpressiveExtras.InputMask, "input[data-mask]"], [ExpressiveExtras.CurrencyInput, "input[data-currency]"],
      [ExpressiveExtras.TreeSelect, "select[data-tree]"], [ExpressiveExtras.Keypad, ".keypad"], [ExpressiveExtras.ColorPicker, ".color-picker"],
    ];
    assert.equal(Expressive.FormSelect.getInstance(document.querySelector("select")), undefined, "core's FormSelect claimed the tree select");
    for (const [component, selector] of started) {
      const instance = component.getInstance(document.querySelector(selector));
      assert.ok(instance, `${component.name} did not start`);
      instance.destroy();
    }
  } finally {
    resetBody();
  }
});

test("AutoInit started through core starts the extras charts", () => {
  try {
    document.body.innerHTML = CHARTS.map((name) => `<figure class="${name}-chart"><figcaption>${name}</figcaption><table>
      <thead><tr><th>Name</th><th>A</th><th>B</th></tr></thead>
      <tbody><tr><th>One</th><td>1</td><td>2</td></tr><tr><th>Two</th><td>3</td><td>4</td></tr></tbody></table></figure>`).join("");
    Expressive.AutoInit();
    for (const [i, name] of CHART_CLASSES.entries()) {
      const el = document.querySelector(`.${CHARTS[i]}-chart`);
      assert.ok(ExpressiveExtras[name].getInstance(el), `${name} did not start`);
      ExpressiveExtras[name].getInstance(el).destroy();
    }
  } finally {
    resetBody();
  }
});
