# Development notes

Engineering reference for contributors and agents. Paths in code spans are relative to the repository root. Start with [CONTRIBUTING.md](../CONTRIBUTING.md); release policy lives in [RELEASING.md](../RELEASING.md).

## What this project is

ExpressiveCSS is a Material Design 3 front-end framework. Framework source lives in `src/ts` and `src/sass`, with Astro documentation and examples in `docs/`.

For agents, `llm.md` covers markup and JavaScript APIs; `m3-guidelines.md` covers Material 3 usage, anatomy, placement, adaptive design, and component behavior.

Public APIs and markup use ExpressiveCSS names. Elements store instances as `el['Expressive_<Component>']`, the IIFE global is `Expressive`, and `src/ts/modular.ts` exports `version = '0.16.0'` to match `package.json`. The renamed classes and APIs are:

| Upstream | Expressive |
| --- | --- |
| `Materialbox` / `.materialboxed` / `#materialbox-overlay` | `Lightbox` / `.lightboxed` / `#lightbox-overlay` |
| `.materialize-textarea` | `.expressive-textarea` |
| `el['M_<Component>']`, global `M` | `el['Expressive_<Component>']`, global `Expressive` |

Icons use Material Symbols, outlined by default (`--md-icon-font`). Select the outlined, rounded, or sharp font family with the `icon-style` attribute or `--md-icon-font`. Fill, weight, grade, and optical size are variation axes (`--md-icon-fill`, `--md-icon-weight`, `--md-icon-grade`, `--md-icon-optical-size`).

The compiled CSS includes unlayered `@font-face` rules. `dist/fonts/` holds the woff2 files: outlined, rounded, and sharp variable Symbols (opsz / wght / FILL / GRAD), Latin Roboto 400/500, and Latin Noto Sans 400/500. `build:css` copies them from Fontsource packages via `scripts/copy-fonts.mjs`. Browsers fetch a family only after markup uses it. Keep `dist/fonts/` next to `dist/css/` so `url(../fonts/...)` resolves. Sass consumers can set `$expressive-font-path` or `$expressive-include-fonts: false`.

Do not ship the older Material Icons font; `.material-icons` was removed in 0.16.0. The `--md-sys-*` and `--md-ref-*` tokens retain their Material Design 3 spec names.

Preserve third-party copyright and license notices in `LICENSE` and the packaged license.

## Build commands

Framework build uses dart-sass, esbuild, and tsc. Use Node 24 and `npm ci` first.

```bash
npm run build          # css + js + type declarations -> dist/
npm run build:fonts    # copy woff2 files from Fontsource into dist/fonts/
npm run build:css      # fonts + sass -> dist/css/expressive.css (+ .min.css, source maps)
npm run build:js       # esbuild -> dist/js/expressive.{mjs,cjs,js,min.js}
npm run build:types    # tsc --emitDeclarationOnly -> dist/types/
npm run typecheck      # tsc --noEmit, no output
npm test               # rebuild every JS bundle + the CSS, then run the jsdom suite
npm run test:run       # run tests against the existing dist/ bundle
npm run watch          # sass --watch + esbuild --watch in parallel
npm run build:semantics # semantics.json -> SEMANTICS.md
npm run test:visual    # screenshot the merge base, then this tree, and diff
npm run clean          # remove dist/
```

`npm test` runs a single test file with `node --test path/to/file.test.js`, or filter by name with `node --test --test-name-pattern "NavigationRail"`.

Entry points are `src/sass/expressive.scss` and `src/ts/index.ts`. The IIFE bundle exposes the global `Expressive` for `<script>` usage (`Expressive.AutoInit()`, `Expressive.NavigationRail.getInstance(el)`).

### Fallow analysis

Run `npx --no-install fallow` with the installed version. `.fallowrc.json`
declares standalone preview, browser-test, and fixture assets as entry points.
Sass layer indexes are explicit because Fallow does not follow `meta.load-css()`.
`scripts/copy-fonts.mjs` copies the Fontsource dependencies. Fixture URLs listed
as exceptions resolve after the fixtures are written into a consumer project.
Fallow excludes generated skill/MCP scripts and analyzes their sources in
`scripts/lib/`. The exported auto-init registry remains for compatibility.

The optional `.design-sync` preview project is outside this audit. Fallow may
warn about missing root `.astro` types even when `docs/.astro/types.d.ts` exists;
the docs use `--root docs`. Check that location before running Astro sync.
Complexity and duplicate counts guide review, not automatic deletion. Fallow's
estimated coverage is not a test-coverage measurement.

The Astro documentation site runs on Node (ADR 0003). After installing
dependencies, `docs:dev` builds the framework and starts the server:

```bash
npm run docs:dev       # build the framework, then its watchers beside astro dev
npm run docs:build     # -> _site/ (gitignored), then verifies it
npm run docs:preview   # serve what docs:build wrote
npm run docs:verify    # re-check the built _site/ on its own
```


`.claude/launch.json` is gitignored. To use the editor's preview pane in a fresh
clone, create it with the configuration below. Match `port` to Astro's port:
4321 unless `docs/astro.config.mjs` overrides it.

```json
{
  "version": "0.0.1",
  "configurations": [
    {
      "name": "docs",
      "runtimeExecutable": "npm",
      "runtimeArgs": ["run", "docs:dev"],
      "port": 4321
    }
  ]
}
```

Notes:

- Tests are `node:test` + jsdom in `tests/`, run against the **built** bundles — so a stale bundle tests stale code; `npm test` rebuilds first. Two artifacts are needed, not one: `tests/setup.js` imports `dist/js/expressive.mjs`, and `bundle.test.js` reads the IIFE `dist/js/expressive.js`. That is why `test` runs `build:js` (all four formats) rather than `build:js:esm` — building only the ESM bundle passes locally off a warm `dist/` and fails on a clean checkout. `test` also runs `build:css`, because `regressions.test.js` asserts against the compiled `dist/css/expressive.css`; the same warm-`dist/` trap sank the v0.4.0 publish, which CI missed because `ci.yml` runs a full `npm run build` before `test:run` while `release.yml` runs `npm test`. `tests/setup.js` owns the jsdom environment and its shims (`innerText`, `matchMedia`, element constructors); `tests/fixtures.js` is a hand-written table of markup per auto-init component, deliberately independent of `components/registry.ts` so a wrong selector fails the suite. Beyond the per-component tests: `teardown.test.js` (does `destroy()` hand back every window/document/body listener), `hot-paths.test.js` (work per event — rect reads per scroll tick, draws per click), `injection.test.js` (author-controlled values must not become markup or selector syntax), `regressions.test.js` (one test per fixed bug).
- **A test that leaves a live timer wedges the whole run.** `node --test` waits for the event loop to drain and any pending timer keeps it alive, so a failed assertion that skipped teardown hangs the file with *no output at all* rather than failing. No component calls `setInterval` any more — the one that did, `slideshow.ts`, is gone — but `carousel.ts` re-arms a `setTimeout` after every auto-advance, which holds the loop open in precisely the same way: a repeating timer is the hazard, not the function that made it. The hazard is wider than that one, because seven schedule one-shot `setTimeout`s — `menu`, `timepicker`, `carousel`, `tooltip`, `autocomplete`, `lightbox`, `snackbar`. Tear down in a `finally`.
- **Browser tests lease a browser instead of launching one.** `await leaseBrowser(type)` from `tests/browser.js` returns the file's shared browser for that engine; its `close()` closes only the pages and contexts the test opened. Launch and close were about 70% of Firefox's browser-test time when every test started its own browser, and leasing in the 25 files that launch more than once cut the local Firefox run from 135 s to 91 s. Call `type.launch()` directly only when a test needs its own launch options (`executablePath`, `args`).
- jsdom does no layout — `getBoundingClientRect()` and every `offset*`/`client*` read returns 0. Geometry-dependent tests stub the rect on the element (`regressions.test.js`), and counting stubbed rect calls is how the scroll-path tests assert layout work. jsdom also lazily attaches its own `handleFocusEvent`/`handleKeyboardEvent`/`handleMouseEvent` to `window` once a form control is involved; listener-leak tests filter those by name.
- To confirm a new test actually catches the bug it names: `git stash push -- src/ts`, `npm run build:js`, run the one file, `git stash pop` — **as separate Bash calls**, so a hung run can't strand the stash.
- There is no linter. Several files carry `@typescript-eslint` disable comments inherited from upstream with no ESLint config behind them.
- `useDefineForClassFields` is deliberately `false` in `tsconfig.json`: the vendored components declare fields that the constructor assigns after `super()`, and define semantics would reset them to `undefined`.
- `watch:js` uses esbuild contexts for all four JavaScript outputs. It stays active when stdin closes and disposes the contexts on SIGINT or SIGTERM. `build:js` builds the same outputs concurrently. `typecheck:strict` checks the image URL and spring utilities with strict compiler options; expand its include list as legacy modules become ready.
- The build targets `es2020` and emits no vendor prefixes — no autoprefixer/postcss step exists. Browser support is the last 5 Chrome and last 5 Firefox versions, no IE, declared in `package.json` under `browserslist`; nothing reads it automatically, it documents the baseline every judgement call is made against. The Sass relies on modern CSS directly and without fallbacks: `@layer`, `light-dark()`, `color-mix()`, `clamp()`, `aspect-ratio`, `inset`, and media-query range syntax. A vendor prefix is only justified for a non-standard property with no unprefixed form (`-webkit-tap-highlight-color`, `-webkit-font-smoothing`) or an engine-private pseudo-element (`::-webkit-slider-thumb`, `::-moz-range-track`); everything else was removed.

## Releasing

Follow [RELEASING.md](../RELEASING.md). The framework package version and runtime
version export must agree. Stable release prose moves with stable releases;
prereleases intentionally leave installation prose on the latest stable version.
Never move or delete a published tag. Release a corrective version instead.

`sourceRevision` in `docs/src/data/component-decisions.json` must be a commit
on `master`. PRs are squash-merged, so a commit from a PR branch disappears
after merge and the release job's `git ls-tree` check fails. That stopped
`v0.13.0` and `v0.14.0` before publishing. The roadmap test now also requires
the pin to be an ancestor of `HEAD`, so a branch pin fails on `master` CI right
after its merge. Pin a commit already on `master`, such as the branch's base.

## Visual regression

`npm run test:visual` photographs the merge base, then this working tree, and
reports every page that moved. `npm run test:visual:report` opens the diffs.
`visual/run.mjs` is the orchestrator and its header states the usage. It runs
locally only; the pull request job was removed because nobody read its report.

- **No baselines are committed, on purpose.** 59 pages x 4 variants of
  full-page PNG is 100+ MB per revision. Each run instead builds the base
  revision in a throwaway git worktree (`.visual-base/`), installs that
  revision with `npm ci`, photographs it into `visual/__shots__/`, then compares
  it with this checkout. Nothing binary enters git, there is no "update the
  snapshots" ritual to forget, and the comparison is always the branch against
  its own merge base rather than against whatever was blessed months ago. The
  cost is one extra build and one cache-backed install per run.

  **Each revision builds with its own lockfile.** CI's first `npm ci` installs
  the candidate; `visual/run.mjs` installs the base worktree separately before
  building it. When the lockfiles agree, both passes resolve the same versions.
  When a dependency bump changes Sass, esbuild, Astro or Vite output, it reaches
  only the candidate and the visual diff attributes the moved pages to it rather
  than cancelling the change out on both sides. The runner prints the base
  install duration so the added wall clock is recorded locally and in CI. If an
  old base lockfile cannot install under the current Node or npm, the run aborts
  before either build with an explicit base-dependency error instead of
  reporting a visual result from the wrong tools.
- **The tolerance is `maxDiffPixels`, never a ratio.** These are full-page
  screenshots of long pages, and 0.001 of a 1440x9000 page is 12,960 pixels --
  enough to swallow a 20px -> 4px corner radius on every button on the buttons
  page, which is exactly what it did when this was first written. Real changes
  are small in absolute terms and the pages they sit on are enormous, so a
  ratio scales the tolerance with the wrong thing.
- **Both revisions are built and served through Astro.** The base worktree and
  this tree each run their own `npm run docs:build`, so the comparison exercises
  the same routes, assets, scripts and verification seam as production.

  **`astro preview` is deliberately not the Astro server.** It forks a child
  that on some Node builds exits without printing anything, and it would tie
  the pass to astro's CLI when what is being compared is a directory of files.
  `visual/serve.mjs` is that directory server, a page of `node:http`, and its
  one load-bearing detail is the content-type table: a stylesheet served as
  `application/octet-stream` is not applied, and every page would then differ
  by the whole of its styling.
- **The page list is the shared catalogue** (`docs/src/data/nav.ts`). Redirects
  carry no component rendering and are not photographed. A page this branch
  adds has no baseline: the base pass skips it on the 404, the head pass skips
  it on the missing file.

  **The shot is named for the page's route, not its id**, and the difference is
  not cosmetic. Nineteen ids carry an underscore,
  which Playwright rewrites to a hyphen on its way into a snapshot path: the
  base pass wrote `side-sheet--large.png`, the head pass looked for
  `side_sheet--large.png`, found nothing, and skipped itself as a new page.
  Seventy-six shots went uncompared and **the run still reported success**,
  which is the part worth remembering -- the missing-baseline skip is a silent
  path by design, so anything that perturbs a shot name disables coverage
  without failing.
- **The landing page is photographed at the site root.**
  `/getting-started.html` is a compatibility redirect. The catalogue routes the
  landing page to `/`, so both passes photograph the same canonical page into
  the shot `index`.
- **Every non-font third party is stubbed.** picsum.photos serves 51 demo
  images and is fulfilled with an SVG of exactly the requested size; the live
  YouTube iframe and MDN video on `media-css.html` are aborted. An image
  landing between two stabilisation captures changes the page height, which is precisely how
  the first CI run failed (1440x8729 against 1440x8786). The icon font is the
  one exception: icon sizing is a regression this exists to catch (24px ->
  18px shipped once), so the self-hosted faces in the compiled sheet load and
  `document.fonts.ready` is awaited before the shutter.
- **`page.clock.install()` then `runFor`, never `setFixedTime`.** The pickers
  open on *now*, so the clock has to be pinned or the minute digit ticks over
  between the two passes. But freezing `Date` outright breaks
  `Carousel._autoScroll`, which eases by `amplitude * exp(-elapsed /
  duration)` over a `Date.now()` delta: with `elapsed` permanently 0 the
  easing never decays below its threshold and the carousel never reaches its
  target. A fake clock that advances *on command* gives both -- one fixed
  instant at init, then a fixed number of milliseconds of animation, the same
  on any machine.
- **Freeze layout reactions at the shutter, and stabilise the base pass by
  hand.** Two separate races, both of which failed a different page on every
  run with no source change between the revisions. First: a full-page
  screenshot resizes the viewport to reach beyond it, Carousel observes its
  element with a ResizeObserver and recomputes item offsets on a throttled
  resize, and whether that lands before the pixel readback is a coin flip. The
  spec records every observer and `resize` listener as they register and
  disconnects them once the page has settled -- the settled state is what is
  worth photographing, and the mid-capture resize is the tool perturbing the
  page. Second, and subtler: `toHaveScreenshot` re-captures until two
  consecutive frames agree, *but only when it has something to compare
  against*. Writing a missing snapshot under `--update-snapshots` is a single
  shot with no loop, so a baseline could be an unsettled frame while the head
  pass, which does loop, was settled -- a stable-but-wrong diff of 11,711
  pixels on collections, 2,733 on range. The base pass now loops on its own
  until two captures match.
- **The docs chrome is taken out of the picture, and how differs per element.**
  `macros/nav.html` renders the sidenav *and* the footer from `NAV`, so
  documenting one component relinked every page and failed the whole suite.
  The footer is **hidden**, not masked: the failure was a *dimension* mismatch
  (388x7118 against 388x7166, one link row taller), and a mask paints pixels
  without changing the image size, so the page stays 48px taller and still
  fails. The sidenav is **masked** instead -- its box is viewport-height either
  way so it costs no height, and `display: none` on a fixed drawer risks
  reflowing the content beside it.

  **Both selectors have to match the base revision too.** The spec is always the
  head's, so a new hook added only to this tree would hide chrome on one side
  and not the other. `body > footer` is the chrome's own stable shape -- a
  sibling of `<main>`, while the Footer page's demo footers sit inside it -- and
  `#nav-mobile` is the drawer's stable id.

  **Masking the chrome costs no component coverage, but check that rather than
  assuming it.** The Sidenav page's `.navigation-drawer-demo` is made static
  with `transform: none` by `docs.css`, so it sits in flow and is photographed;
  the two `#slide-out` drawers beside it are off-canvas and never were. A
  deliberate restyle of `.navigation-drawer, .sidenav` fails `sidenav` at all
  four widths with the mask on, and a restyled footer fails `footer` at all
  four. Probing this needs a `background-color`, not an `outline` - an outline
  draws outside the element box, escapes the mask, and fails 175 shots that are
  perfectly fine.

- Expanding-card close cleanup observes only the dialog's actual `clip-path`
  transition through [`getAnimations()`](https://developer.mozilla.org/en-US/docs/Web/API/Element/getAnimations)
  and settled `finished` promises. Do not
  restore a duplicate duration timer or wait for arbitrary consumer animations.
  Reopening, native close and destruction invalidate pending completion; removed
  cards must not move focus. The scale utility uses `transition: none !important`
  under reduced motion to cancel active motion as well as suppress new motion.

- **`transition-duration: 0s` does not stop a transition that is already
  running.** Per spec a running transition keeps the timing it started with, so
  changing its duration afterwards has no effect on it; only removing
  `transition-property` cancels it and snaps the value to its target. The
  stabilisation style tag sets both. The carousel showed why: its hero item's
  `flex-basis` was caught mid-interpolation at the shutter, one pass at weight
  1.2e-09 and the other at 1.07e-03 -- 40px against 40.09px, which resamples
  every edge and placeholder diagonal across three items and lands at 210
  pixels, just past the 100 the tolerance allows.

  **That fix alone did not make the carousel deterministic, and the cause
  recorded here was wrong.** This file used to say the residual flake was the
  hero's small items sitting on a `clamp()` boundary, flipping between 40px and
  40.09px. Measured, that is not what happens: across six runs on an unchanged
  tree under contention, every item's box, its `flex-basis` and every track's
  `scrollLeft` are identical to four decimal places. The only value that moves
  is the parallax translate on three hero images -- 8.34111px, 8.34167px,
  8.34278px, then 8.58722px -- and a quarter of a pixel there resamples every
  diagonal in the placeholder image behind it, which is the 184 to 1,432 pixels
  the page failed by. Measuring the items is exactly why this was missed for so
  long: the items are fine.

- **`reducedMotion: 'reduce'` in the Playwright config never reached the page**,
  and that was the carousel's fourth race. As of Playwright 1.62.1 the `use`
  option does not survive to `matchMedia`, while `newContext({ reducedMotion })`
  and `page.emulateMedia()` both do -- verified with a config carrying nothing
  else. `Carousel._updateParallax` zeroes every item's offset when that query
  matches and otherwise writes one derived from the scroll position, recomputed
  at most once per animation frame by a `requestAnimationFrame`-coalesced scroll
  handler and never again once scrolling stops. The photographed value was
  therefore whatever the last frame to render after the last scroll event had
  computed, and how many frames the machine managed decided which. The spec now
  calls `emulateMedia` and **asserts it landed** -- the assertion is the point,
  since this failed silently for as long as the config line has existed. Every
  page is now photographed in the reduced-motion state the config always
  claimed.

  **Do not settle this by driving the component from the spec.** Dispatching
  `scroll` on each track does force the recompute and does make the parallax
  deterministic -- and it also re-enters `_handleFlatScroll`'s index sync, which
  scrolls the track, which schedules another recompute: `carousel @ expanded`
  then fails "never settled" on every run instead of flaking on some.

  **A component-side fix cannot stabilise this suite on the change that
  introduces it**, which is the general rule the above is one instance of. The
  spec is always the head's, but the base pass runs the *base* revision's
  `dist/`, so a fix written in a component leaves the base pass exactly as
  nondeterministic as it was and the comparison keeps failing. Only something
  in `visual/` reaches both revisions.

  **What reduce costs, stated plainly.** Twelve partials carry a
  `prefers-reduced-motion` block, and every page is now photographed on the
  `reduce` side of them: spinners stop animating, sheets and menus stop
  transitioning, and the one `no-preference` rule -- scrollspy's smooth
  scrolling -- is not exercised at all. That is a state most real users do not
  see. It is the right trade for a screenshot suite: every one of those rules exists to remove motion, and
  motion is the thing a shutter cannot photograph twice the same way. Sizing,
  spacing, colour and token regressions -- what this suite is for -- are
  unaffected by any of them.

  **Reproduce contention with `taskset -c 0,1 env CI=1 npm run test:visual`.**
  The config runs 4 workers under CI against a 2-core runner, and that
  starvation is the whole difference -- none of this reproduces on a 32-core
  machine at default worker counts. Instrument with care: adding a
  `page.evaluate()` before the layout freeze inserts enough delay to hide the
  failure, so a probe can make a flake look fixed.


## HTML semantics

`SEMANTICS.md` is the normative markup standard: which element each component is
written with, and the ARIA that element choice implies. It is **generated** from
`semantics.json` — edit the JSON, run `npm run build:semantics`, commit both.
`CONTEXT.md` is the glossary for the terms it uses (*static semantics*, *dynamic
state*, *composite role*, *display chip*); it is a glossary and nothing else.

Scope is element choice, landmarks, and implied ARIA. Keyboard interaction, focus
management and contrast are deliberately **out**, which is what rule 2 below turns
on. The five rules:

1. Static semantics are the author's, dynamic state is the framework's. Element,
   role, landmark, `aria-hidden` on decoration and the *presence* of a label go in
   the markup; only a state's changing *value* (`aria-expanded="true"`) is the
   component's. Label *text* is authored content — hence rule 5.
2. **A component may declare a composite role only if its keyboard contract is
   implemented and tested.** `role="tablist"` promises arrow-key navigation; a
   component that promises and does not deliver is worse than one that says
   nothing. Tabs are navigation by default (`<nav>` + anchors +
   `aria-current`). Once `tabs.ts` implemented and tested the tabs keyboard
   model, a strip the page marks `role="tablist"` became allowed: the author
   writes the roles, and the component keeps `aria-selected` and a roving
   `tabindex` (October 2026).

   **Carousel is not the same case, though this file long said it was.**
   `carousel.ts` implements arrows plus Home/End with focus movement and is
   tested for it, so nothing is owed. It declines `tablist` because it writes
   the ARIA carousel pattern instead — `aria-roledescription` on a group, with
   independent indicator controls. That is a *rejected* role, and conflating the
   two puts a false statement about the code into `semantics.json`: debt says
   "coming once the code catches up", and Carousel's code is not behind.
3. **Never tell an icon from a label by its element.** `$icon` and `$icon-label`
   in `abstracts/_variables` are the one place that distinction is made; five
   selectors used to make it themselves with `i` versus `span`, and all five
   broke silently the day the canonical icon became a `<span>` — icon+label
   buttons lost their leading inset, icon-only toolbar actions turned into text
   pills. `i` stayed in `$icon` for pre-0.8.0 markup until 0.16.0 removed it.

   Icons are `<span class="material-symbols">`, and each one declares itself:
   `aria-hidden="true"` for decoration (the usual case, with the enclosing
   control carrying the name) or `role="img"` plus a label when the icon reports
   something no neighbouring text does. **Hiding an icon hides everything inside
   it** — that is how a badge count nested in an icon becomes inaudible, and
   `aria-hidden="false"` on the descendant does not rescue it. The ligature is
   real text and is announced. An `<i>` with an icon class still renders; a bare
   `<i>` is not an icon since 1.0. The size and
   float modifiers hang off the `$_icon` class list in
   `components/_icons-material-design.scss`, never off the `i` element — they were
   keyed on `i` in `base/_global.scss`, which meant the canonical `<span>` form
   silently lost them.

   **Inside a `.field` this bites twice.** The old icon rules used
   `:first-of-type` / `:last-of-type`, which count elements of the same *type* —
   unwidenable to spans, because a field is full of other spans. So a field icon
   must name its side with `.prefix` / `.suffix`; the positional `i` rules remain
   for old markup. And every "the label, or the span standing in for it" rule
   must exclude the icons, or they inherit the floating label's position. That
   exclusion is `$_not-label` in `forms/_input-fields.scss` — **one variable, five
   rules**. It was five hand-copied lists that had already drifted, and adding
   `.prefix` / `.suffix` to four of the five is exactly how the leading icon ended
   up indented past its own padding.
4. `<nav>` for genuine navigation only, each with a required `aria-label`. A card's
   action row is buttons, not destinations, and a toolbar holds commands. Note what
   rule 2 forbids here: `role="toolbar"` is a *composite* role and promises arrow-key
   navigation, so a toolbar drops `<nav>` without gaining `role` until someone builds
   that keyboard model.

   The rule is written with three carve-outs — `article nav`, `.tooltip nav`,
   `.toolbar` — each an action row that should not be `<nav>` at all, where
   *labelling* it would entrench the error. **Delete each carve-out with the sweep
   that owns it.** Two hosts are element-locked and are why those sweeps are
   separate: `article > nav:not(.tabs)` in `_cards.scss`, and the `$_toolbar`
   variable in `_toolbar.scss` — `:is(nav.toolbar, .toolbar:not(.fixed-action-btn):not(.fab))`,
   written that way deliberately, to miss `div.fixed-action-btn.toolbar`.

   The app bar took the same treatment: `$_bar` in `_navbar.scss` is
   `:is(nav:not(…), .bar)`, so a bar holding only a title and controls is a
   `.bar` rather than an empty landmark. **Wrap any such variable in `:is()`** —
   interpolating a bare comma-separated list breaks out of its context, and
   `header.medium > #{$_bar}` duly emitted a top-level `.bar` rule that styled
   every `.bar` on the page. Same trap as `$_icon`.
5. Every user-facing string the framework generates gets an `i18n` option
   (Datepicker and Timepicker already had one; Chips now does).

`tests/semantics.test.js` enforces the rules against the surfaces that state
markup — `llm.md`, `m3-guidelines.md`, `docs/src/**/*.astro` and
`tests/fixtures.js`. Those are fragments; the whole-document questions are
asked of the built site by `scripts/verify-site.mjs`, which runs the same rules
out of `scripts/semantics-rules.mjs`. Notes that matter when working on it:

- **The sweep is complete: 51 of 51 rows enforced, 48 of them components.** Chips,
  then forms, then navigation, then the rest (`input-fields`,
  `fieldset`, `checkboxes`, `radio-buttons`, `switches`, `select`,
  `file-input`, `range`, `autocomplete`, `character-counter`; then `landmarks`,
  `navbar`, `navigation-bar`, `navigation-rail`, `breadcrumb`,
  `pagination`, `tabs`, `menu`, `scrollspy`, `page-footer`; then icons,
  badges, buttons, cards, toolbar, list, tooltip, preloader, dialog, panes,
  carousel, lightbox, icon-buttons, and nine rows that state no markup of their
  own and say so in their note). **The exempt list is empty — keep it that way.** A
  new component ships enforced or the roster test fails.
- **A row is a component unless it says otherwise.** `kind` names the exception
  and the vocabulary is `rowKinds`, which restates CONTEXT.md: a `foundation`
  has no markup of its own (`transitions`), a `behavior` attaches to markup the
  author already wrote and generates whatever element it needs
  (`docked-display`, `character-counter`). The rules of a non-component row run
  exactly as a component's do — a kind says what the row *is*, not whether it is
  checked — so reclassifying costs no coverage, which is the whole reason the
  roster can be honest without deleting anything.
- **Four rule kinds, and the last two exist for opposite reasons.** `forbid` and
  `require-attr` are selector-level. `require-accessible-name` is not, because
  whether a control ends up named depends on text *nodes* and CSS cannot see
  them. `:has(> .icon:only-child)` counts elements, so it flags
  `<a><span icon/>Five</a>` even though it has text. Use this selector only
  when the rule should ignore text nodes.

  `forbid-composite-roles` **is** selector-level — it is a macro. The rule
  states the component's own selector and the checker expands it over
  `compositeRoles`, so the ten roles are named once in `semantics.json` rather
  than once per component, and adding one tightens every such rule instead of
  leaving each a role short. It exists because the alternative had already
  failed: Carousel and Toolbar each named a single role and left the other nine
  legal. Expansion is root-only and the base selector must be the component's
  root with no `:not()` or `:has()` — a conditional or descendant base would
  report blocking all ten while enforcing something narrower, and the invariant
  that every declaring component blocks every composite role rests on it.
- **The built site is checked as whole pages, not as another surface.** Its
  fragments are the authored ones and checking those twice would be pointless,
  but a composed page answers questions a fragment cannot: `<main>` nesting,
  whether a dialog is named, and whether two landmarks on the same page share a
  name — that last has no rule behind it, because there is no fragment to write
  one against. It found 31 landmarks called "Main" on the navbar page. That
  pass lives in `scripts/verify-site.mjs` and reads `_site/`, so it runs on
  `npm run docs:build` rather than in `npm test`: the site is gitignored, and a
  check that read a committed snapshot would pass against the previous state.
  66 pages, under a second.
- **Docs pages are demos, and a demo is a specimen.** A page stacking ten app
  bar examples needs ten distinguishable names, so the live demos are labelled
  by their section (`Main — Center-aligned`) while the `code()` samples keep the
  plain canonical name a reader should copy. The chrome owns the unqualified
  one.
- **`m3-guidelines.md` is a surface checked differently.** It states
  markup as inline code spans in prose, not as fenced examples, so only rules
  marked `fragmentSafe` run against it — the ones that fire on a *wrong thing
  present*. That is **not** the same as `kind: "forbid"`:
  `fieldset:not(:has(> legend))` forbids, but what it detects is an omission,
  and a fragment omits by nature.
- **The extractor keys on the fence tag**, so a markup sample written as
  ` ```text ` is invisible to it. 37 blocks were in that state, Fieldsets
  entirely. A test now fails any non-`html` fence containing markup — walk the
  fences line by line if you touch it, because an "opening fence" regex also
  matches every closing one.
- A component is `enforced` or `exempt`. **Exempt is the backlog and only ever
  shrinks.** The roster test asserts `semantics.json` rows match the sass partials
  plus `additional`, minus `notComponents`, exactly — so a new component cannot
  ship without a row, which is what makes it enforced from its first commit.
  **`notComponents` is the only way a partial gets out of the roster, and it is
  guarded**: every entry must name a partial that still exists and state why it
  is not a component, so it cannot become a quiet exemption list. One entry sits
  there — `table_of_contents`, whose list is Scrollspy's markup; the partial
  stays in the sheet and `scrollspy` owns the rule for it.
- The check **must never initialize a component**. It parses with jsdom and reads
  the DOM. Components schedule timers (`carousel` a repeating one, eight others
  `setTimeout`s), and a live timer wedges the whole `node --test` run with no
  output.
- One example can opt out with a stated reason: ` ```html ignore-semantics: why `
  in Markdown, `code(check=false, reason="why")` in a template. A reason is
  required — the test fails on a bare opt-out.
- Legacy markup breaks **silently**. No runtime warnings: 26+ components are
  CSS-only and could not emit them, so coverage would be partial and the absence
  of a warning would read as conformance. Migration lives in the CHANGELOG.

## Component naming

Component names follow **Material 3's**, and the divergences that remain are
deliberate:

| M3 | ExpressiveCSS | Note |
| --- | --- | --- |
| Slider | `.slider` / `Slider` | Held the image slideshow before 0.8.0; now the range control |
| FAB | `.circle.extra` | The `.fab` and `.fixed-action-btn` speed-dial wrappers were removed |
| Progress indicators | `.progress`, `.progress.circular` | `.preloader` removed in 0.16.0 |
| Date / Time pickers | `.date-picker`, `.time-picker` | Unhyphenated root classes removed in 0.16.0; the generated parts keep `.datepicker-*` / `.timepicker-*` |
| Drag handle | `.drag-handle` | `.handle`, the bottom sheet's pre-1.0 slot class, removed in 0.16.0 |
| Text fields | `.field` | **Deliberately not `.text-field`** — the same container wraps `<select>`, autocomplete and file inputs, so the M3 name would be wrong for most of its uses |

From 0.8.0 to 0.15.x every rename was **additive**: the old class stayed in the
selector list and the old export stayed as an alias. 0.16.0 removes the old names
(`.searchbar`, `.handle`, `.preloader`, `.material-icons`, the unhyphenated
picker roots, `Range` and the rest listed in the CHANGELOG), and
`tests/m3-naming.test.js` now asserts they stay gone.

**One rename changed meaning rather than adding a name.** `Slider` was the image
slideshow and is now the range control, because that is what M3 calls a slider.
Aliasing it would have defeated the rename. As of 0.8.0 `.slider` belongs only to
the range control; the slideshow is removed and Carousel covers the case, so no
selector has to inspect what a `.slider` contains. `Expressive.Slider` in
*script* changed meaning too — that is a documented break, as is the removal
itself: there is no `Slideshow` alias, because an alias would keep both concepts
alive while pretending one had died.

**The button size classes changed meaning too, and could not be aliased
either.** `.small` was 32dp and `.large` 56dp; M3 names those `xsmall` and
`medium`, and its `small` — 40dp — is the default size. Holding `.small` at
32dp would put two names on one rung and leave M3's small with none, so the
whole ladder would be off by one. `.extra` resolved to the 56dp geometry
until 0.16.0, which removed that size alias and left `.extra` marking only the
`circle extra` FAB; `.small` and `.large` were
breaks, recorded in the CHANGELOG's migration notes. This is a 0.16.0 change, and
the only reason it is not a `.slider`-style content test is that a size has no
content to tell it apart by.

**`.button.circle` follows the *button* ladder, not the icon-button one** (#72).
It is a round common button, so its glyph uses
`--md-comp-filled-button-icon-size`. `.icon-button` has separate M3 tokens,
sizes, and colors. At 40dp, M3 specifies a 24dp glyph for an icon button and a
20dp glyph for a common button. `.circle` used to keep a 24px glyph at every
size, including the 136dp `xlarge` button. Use `.icon-button` for icon-button
sizing. `.circle.extra` / `.circle.large` use the separate FAB size scale and
`--md-comp-fab-icon-size`.

## Sass architecture

**Read `src/sass/README.md` before touching styles** — it is the working guide (layer map, the two rules, where new code goes). Summary:

`src/sass/expressive.scss` is the entry point. It forwards `custom.scss` with `$components` and `$utilities` hidden, so the complete build and the default selective build are one file. `custom.scss` declares `@layer tokens, base, components, utilities;` and pulls each one in with `meta.load-css()` (`@forward` cannot appear inside `@layer`), plus `@forward "abstracts"` for the Sass API — `abstracts` is inert and is not a cascade layer. Each layer has an `_index.scss` that forwards its own files; `custom.scss` is the only place cascade order is decided.

Utilities are emitted **after** components now, and win by layer order rather than specificity. Their `!important` flags are deliberately retained: a normal declaration inside a layer loses to any *unlayered* consumer declaration, so dropping the flag would silently stop `.hide` beating a consumer's own `display`.

Three hard invariants, all learned from bugs:

- **Partials import `abstracts` and nothing else** (`@use "../abstracts" as *;`, one line, every file). That means no second *project-local* `@use`, which is what `src/sass/README.md` states and what keeps `custom.scss` the only place cascade order is decided; a Sass built-in (`sass:map`, `sass:math`) is not a partial and carries no CSS, so it does not count — `utilities/_z-depth.scss` and `components/_icon-buttons.scss` both take one. `abstracts/` must never emit a selector.
- **No `@extend` across files.** `@extend` only resolves if the extending file loads the defining module, which is why components used to `@use` CSS-emitting files and let the dependency graph — not the entry point — decide output position. Use `@include z-depth("1")` or write the declaration directly. Same-file `@extend` and placeholders are fine.

- **A rule that declares a token pairs its anchor with a `:host` twin** — `:root` with `:host`, `:root[theme='dark']` with `:host([theme='dark'])`, `[vibrant]` with `:host([vibrant])`, `body` with `:host`. The sheet is supported as a shadow root's *only* stylesheet (`adr/0002-shadow-only-stylesheet-adoption.md`), and `:root` matches the document element and nothing else — nor are `html` and `body` reachable — so an unpaired anchor leaves its tokens undefined there — which takes every declaration reading one down with it, invalid at computed-value time. `color-scheme` counts as a token: `light-dark()` resolves against the element's used value. This was half-applied for a long time and nothing caught it; `tests/shadow-dom.test.js` does now.

Two color systems coexist:

1. **Material Design 3 tokens** — `tokens/_reference.scss` **generates** five of the six tonal ramps (`--md-ref-palette-primary40`) from `--md-source` using relative color syntax (`oklch(from var(--md-source) …)`), then resolves them into the `--md-sys-color-*-light` / `-dark` pairs. Setting `--md-source` re-themes everything at runtime, no rebuild.

   The generation hinges on the `$tones` table, and the reason is easy to get wrong: **M3 "tone" is CIELAB L\*, not OKLCH lightness**. Tone 40 is L\* 40 but OKLCH L 48.14%, so `oklch(40% c h)` drifts a mean ΔEok of 0.063 (max 0.147) — several times the ~0.02 JND, turning `#006495` into `#004d74`. Going through the table brings that to mean 0.0026, max 0.0069. The table is shared by all ramps because the mapping is near enough hue-independent.

   The **error ramp is deliberately literal hex, not generated** — M3 fixes the error hue rather than deriving it, and it is also the highest-chroma ramp, where OKLab and CIELAB lightness diverge most (it was the only ramp to exceed JND when generated). Do not add `"error"` to `$ramps`.

   `tests/color-drift.test.js` reads the constants out of the Sass, recomputes every ramp entry, and fails if any moves more than `DRIFT_BUDGET` (0.010) from the checked-in Material Theme Builder values in `tests/m3-reference-ramps.js`. It reports each ramp's remaining headroom as a diagnostic. If headroom shrinks toward zero, re-fit the constants — minimising **worst-case** drift, not mean — rather than raising the budget. `tokens/_theme.scss` maps those onto the live `--md-sys-color-*` names once, via `light-dark()` in an `@each` over `$sys-color-roles`, and `:root[theme='light'|'dark']` only set `color-scheme`. The `-light`/`-dark` pairs are public API (the docs' Themes page documents overriding them) and must stay. `light-dark()` resolves against the element's used `color-scheme` at the point of use, so `color-scheme` is load-bearing and a subtree can be re-themed on its own. `utilities/_colors.scss` exposes the live names as utility classes (`.primary`, `.on-surface-text`, …). New styling should consume `--md-sys-color-*` — never the `-light`/`-dark` pair, which locks the rule to one theme.
2. **Legacy color palette — removed.** `abstracts/_palette.scss` (`$colors`, `colorFunc()`) and `utilities/_palette-classes.scss` (`.red.lighten-2`) are gone: 532 rules, 18% of the compiled sheet, expressing a design opinion the framework does not hold, and never theme-aware. The framework consumed exactly one value from it (`$link-color`), now `var(--md-sys-color-primary)`. There is deliberately no Sass color function — a build-time function cannot follow a theme the user switches at runtime. Do not reintroduce one.

All `color-mix()` uses `in oklab`, never `in srgb`: sRGB interpolation dips in lightness through the midtones, so the same percentage reads differently per hue. `oklab` rather than `oklch` because `oklch` interpolates the hue angle and can swing a tint through unrelated hues.

Other things worth knowing:

- `abstracts/_mixins.scss` (`btn`, `btn-filled`, `btn-tonal`, `btn-outlined`, `btn-flat`, `btn-disabled`, `focus-visible`) builds states with `color-mix()` over `--md-sys-color-*`.
- **Translucent colors use `color-mix(in oklab, var(--token) N%, transparent)`, never `rgba(var(--token), 0.N)`.** The tokens hold hex colors, not comma-separated channels, so the `rgba(var(…))` form is invalid and the browser drops the declaration silently — it accounted for every dead rule found so far (hover tints, disabled inputs, medium-emphasis text).
- `abstracts/_elevation.scss` owns the shadow map; the `.z-depth-*` classes in `base/_global.scss` are generated from it, so the classes and the `z-depth()` mixin cannot drift.
- `abstracts/_breakpoints.scss` owns the exact M3 window size classes: Compact `< 600px`, Medium `600–839px`, Expanded `840–1199px`, Large `1200–1599px`, and Extra-large `>= 1600px`. The canonical Sass keys are `compact`, `medium`, `expanded`, `large`, and `extra-large`; `bp-up()` / `bp-down()` / `bp-between()` emit media-query range syntax. Grid prefixes remain `.s` / `.m` / `.l` / `.xl` / `.xxl` in that order. At Extra-large the container cap is 1920px; `.container.wide` caps at 2400px and `.container.max` has no cap.
- `abstracts/_variables.scss` holds the remaining Sass-time knobs (`$root-font-size`, the flow-text bounds, `$font-stack`, `$gutter-width`, `$expressive-font-path`, `$expressive-include-fonts`, and the `$expressive-glass` / `-blur` / `-opacity` frosted-glass defaults) — mostly `!default`, several now aliasing CSS custom properties. Typography leaves the browser root size untouched and converts M3's sp values to rem on the standard 16px basis. The type-scale roles choose `--md-ref-typeface-brand` or `--md-ref-typeface-plain`; both default to Roboto and append the Noto Sans fallback. `base/_fonts.scss` is loaded unlayered from `custom.scss` (not inside `@layer base`) and emits the `@font-face` rules. `tests/fonts.test.js` asserts the woff2 files, relative urls, and `package.json` `./fonts/*` export.
- `glass($color)` in `abstracts/_mixins.scss` frosts a floating surface. The rules always ship inside `@container style(--expressive-glass: true)`, so plain-CSS users turn glass on with a custom property. `$expressive-glass: true` flips the query to `not style(--expressive-glass: false)`, which keeps the CSS override in both directions. A style query reads the parent's computed value, so the switch has no effect when set on the surface itself. In Playwright's Firefox, a loaded page doesn't restyle when media emulation changes, so `tests/glass-browser.test.js` reloads its content after each switch. Each in-scope component calls it right after its container `background-color`, so selective `custom.scss` builds only get glass for the components they load. The blur and opacity are read through `var(--expressive-glass-*, <Sass value>)` fallbacks and never declared, which keeps them out of the `:root, :host` pairing rule. `backdrop-filter` makes the element the containing block for `position: fixed` descendants, so the modal navigation rail opts out to keep its fixed `::before` scrim full-viewport. Grouped menus opt out because their parent `filter: drop-shadow` becomes the items' backdrop root. The expanding-card dialog opts out because it is opaque and would pay for a blur on every animation frame.
- Partials renamed with their components in 0.8.0: `_sidenav` → `_navigation-drawer`, `forms/_range` → `forms/_slider`, `_preloader` → `_progress`. The old slideshow partial, `_slider`, was deleted with that component.
- `base/_normalize.scss` is normalize.css v8.0.1 trimmed to the support baseline: every rule whose own comment named IE, Edge Legacy or Chrome 57- is gone, and the removals are listed in a header comment so nobody re-adds them. `::-webkit-file-upload-button` became the standard `::file-selector-button`.
- `base/_global.scss` (181 lines, down from 433) is element defaults only — box-sizing, `body`, form-control fonts, links, blockquote, tables. Every selector in it is a bare element; helper classes live in `utilities/`, and component-owned rules in that component's partial (`components/_page-footer`, `_docked-display`, `_transitions`).
- `utilities/_typescale.scss` generates the 15 `.display-large` … `.title-small` classes from a `$typescale-roles` list. Every property it sets must map to a token `tokens/_reference.scss` actually defines — a `var()` pointing at an undefined custom property invalidates the whole declaration silently, which is how these classes previously did nothing. `font-style` is deliberately not set: the `-font-family-style` token holds "Regular"/"Medium", which are weights, not CSS font-style keywords.

## TypeScript architecture

**Read `src/ts/README.md` before adding code** — layout, the add-a-component steps, and the Component contract. Layers: `core/` (base class, `Utils`, types) ← `components/` (per-element widgets) and `behaviors/` (document-level enhancers: `Forms`, `Dialogs`); `plugins/` holds non-`Component` helpers; `index.ts` is the public entry.

`src/ts/core/component.ts` defines the `Component<O extends BaseOptions>` base class. Every component follows the same shape (see `components/carousel.ts` and `components/navigationRail.ts` for full examples):

```ts
export interface XOptions extends BaseOptions { /* … */ }
const _defaults = { /* … */ };
export class X extends Component<XOptions> {
  static key = 'Expressive_X';
  constructor(el, options) { super(el, options); }   // super merges X.defaults and sets el.Expressive_X
  static get defaults() { return _defaults; }
  destroy() { /* remove handlers */ super.destroy(); }   // super clears el.Expressive_X
}
```

The base constructor destroys any pre-existing instance found via `getInstance`, so re-initializing an element is safe, then spreads `options` over `new.target.defaults` and stores the instance under `X.key`. `X.getInstance(el)` is inherited and typed on `this`, and the base `destroy()` clears the key. `X.init(el | els, options)` is inherited: the base `init` is typed on `this`, so it returns `X` or `X[]` and takes its element and options types from X's constructor and `options`.

`src/ts/components/registry.ts` holds `AUTO_INIT_COMPONENTS`, a table of `{ component, selector }` keyed by name. It is the single source of truth: the exported `AutoInitOptions` type is a mapped type over it, and `AutoInit(context, options)` loops it (each entry gets a `.no-autoinit` opt-out). Components absent from the table are never auto-started (`Snackbar`, `CharacterCounter`).

`src/ts/index.ts` re-exports `components/`, `Forms`, `Dialogs`, `BottomSheets`, `SideSheets`, `AutoInit` and `version`, and runs the import-time side effects: `Forms.Init()`, `Chips.Init()`, `Slider.Init()`, `Cards.Init()`, `ExpandingCard.Init()`, `Dialogs.Init()`, `BottomSheets.Init()`, `SideSheets.Init()`, plus document-level keyboard/focus listeners from `Utils`.

**Adding a component** touches: the new `src/ts/components/<name>.ts`, one export line in `components/index.ts`, one line in `components/registry.ts` if it auto-inits, and a `src/sass/components/_<name>.scss` partial `@forward`ed from `components/_index.scss`.

Supporting files: `core/utils.ts` (shared `Utils` statics — `_repositionWithinScreen`, `guid`, `onDocumentReady`, global key/focus state); `core/bounding.ts` and `core/edges.ts` are type-only; `plugins/dockedDisplayPlugin.ts` wraps an element in a `.display-docked` container and positions/animates it (used for picker-style popovers). Dialogs are native `<dialog>` plus `behaviors/dialogs.ts` for light-dismiss — there is no `Modal` plugin.

### Cross-cutting invariants

These were all learned from bugs in the vendored source:

- **Shared document/window listeners need a stable function identity.** ScrollSpy uses a section-owned IntersectionObserver so each offset is honored. Destroy disconnects it, and its callback ignores a destroyed or replaced instance. Sections sharing one `getActiveElement` function share current-link state.
- **`Utils.onDocumentReady(fn)`, never a bare `DOMContentLoaded` listener** — the event has already fired when the bundle is loaded async or by dynamic import, and the listener then never runs. All eight `Init()` entry points (`Forms`, `Chips`, `Slider`, `Cards`, `ExpandingCard`, `Dialogs`, `BottomSheets`, `SideSheets`) go through it.
- **Never build markup out of values the page author controls.** `optgroup` labels, option text, ids and i18n strings reach the DOM as nodes (`textContent`, `setAttribute`, `getElementById`) — not via `innerHTML` or an interpolated `#${…}` selector, which also throws on any id that is not a bare identifier. `Datepicker.draw()` is the exception: it still assembles an HTML string, so every i18n value it splices in goes through `Datepicker._escape()`.
- **`Datepicker.draw()` is batchable.** One input click legitimately reaches it three times (through `setDate`, directly for the unparseable-input case, and through the trailing `gotoDate`), and each draw destroys and rebuilds two `FormSelect`s. `_batchDraws()` collapses them to one. It is deliberately synchronous — callers read `calendarEl` immediately after `init()`.
- **Resize handlers are stable per-instance functions.** Carousel's `_handleThrottledResize` measures at once, then once more 200ms later, and ignores events in between. Register that field itself; wrapping a throttle in an arrow per event (`x = () => throttle(fn, 200)`) builds a fresh closure each time and never calls it, which is how resize handling was dead in three components.
- Scroll and touch handlers that never call `preventDefault()` are registered `{ passive: true }`, and anything running per pointer-move or per scroll reads layout before it writes style.

## docs/

**Every class the docs teach must exist in the sheet**, or be a deliberate hook
(a JS selector like `.tooltipped`, or a documented style-free one like
`chips-initial`). Three ways this rots, all of which have happened: a class is
removed from the Sass and the prose keeps teaching it; the prose asserts an
alias "still works" when nothing matches it (`.page-footer`, `.footer-copyright`,
`carousel-slider`, `.prev` / `.next` were all claimed and all inert); or a code
block is swept and the sentence around it is not. Grep the compiled
`dist/css/expressive.css` for a class before documenting it.

The site serves the npm build **directly out of `dist/`** — there is no copy
step, so `npm run docs:dev` (which runs `npm run watch` beside `astro dev`) plus
a browser reload is the dev loop. Astro reaches it through the two symlinks in
`docs/public/`; `DocsLayout.astro` picks unminified assets when `dist/` was
built for development and renders a "run npm run build" banner when `dist/` is
absent altogether. `docs/static/` holds only docs-site chrome (`docs.css`,
`docs.js`), never framework styles.

The bundle only self-initializes Forms, Chips, Slider, Cards, ExpandingCard,
Dialogs, BottomSheets, and SideSheets. `docs/static/docs.js` calls
`Expressive.AutoInit()` on `DOMContentLoaded` for everything else, and toggles
`<html theme="light|dark">` to exercise the token layer.

`llms.txt` is generated at build time by `docs/src/lib/llms.ts` from the shared
catalogue and `package.json`. Astro publishes `/llms-full.txt`, `/llm.md`,
`/m3-guidelines.md`, `/CHANGELOG.md` and `/SEMANTICS.md` from the repository
sources. Each completed canonical catalogue page then generates a page-equivalent
`.html.md` document. No generated LLM document is tracked; `scripts/verify-site.mjs`
verifies the index, source-backed documents, every counterpart and the discovery
links between them.

### The Astro build

`docs/astro.config.mjs` is the documentation generator (ADR 0003). Every page
lives under `docs/src/pages/`; output goes to a gitignored `_site/`, and
`npm run docs:build` builds and verifies it.

**Astro is what CI checks and what deploys.** `pages.yml` is `npm ci`,
`npm run docs:build`, upload — the same command a contributor runs and the same
directory it writes, published unmodified. Nothing is committed on deploy, so
the workflow holds `contents: read` and cannot race a normal commit on master,
and a page added to the catalogue is on the site with the next push to master.
- **The docs toolchain needs Node >= 22.12, the package still needs >= 20.19.**
  That is astro 7's own `engines`, and it is a *contributor* requirement:
  `package.json`'s `engines` describes what a consumer needs to run the built
  bundle and the `expressive-build` CLI. It rose from 20 to 20.19 only because
  the CLI's `entities` dependency requires it, not for the docs toolchain. There is no `.npmrc`, so `engine-strict` is off
  and `npm ci` on Node 20 warns rather than failing — every `docs:*` script
  then dies on a version error instead. CI's matrix comment carries the same
  note, because a docs step added to the Node 20 leg is how this gets
  rediscovered.
- **`npm run docs:build` builds the framework first, and has to.** The two
  `dist` symlinks dangle on a clean checkout, and Vite's public-dir copy
  `stat`s every entry, so the build dies with `ENOENT` *before* emitting a
  page — the `buildMissing` banner cannot help, because there is nothing to put
  it on. (It still fires under `astro dev`, which serves `public/` lazily and
  just 404s the asset.) `docs:dev` builds first for the same reason, which is
  also what ADR 0003 asks for.
- **`build.format: 'file'` is what keeps the flat `.html` URLs.** Astro's
  default would publish `/buttons.html` as `/buttons/`, and those URLs are in
  search results.
- **`compressHTML: false`, and it is load-bearing.** The pages are
  hand-authored HTML, and the compressor deletes the newline between a word and
  the `<code>` after it — which is a rendered space, not formatting.
  ``The\n<code>min</code> means`` came out as `Themin means` on the Getting
  Started page.
- **A page's own demo script is `<script is:inline>`.** Astro otherwise bundles
  it and hoists it to `<head>` as a module, which moves it out of `<main>` --
  changing the authored execution order. Nothing fails at build time, so
  `tests/docs-astro.test.js` fails a bare one instead. Panes is the first page
  with a real script; the component pages are full of them.
- **`docs/public/` holds three symlinks**, and they are the whole of what keeps
  the site's established asset URLs: `static` to `docs/static`, and
  `dist/css` / `dist/js` to the framework build. Vite's public-dir copy `stat`s
  each entry, so a symlinked directory is followed and lands in `_site/` as real
  files; the dev server serves through them too, which is why `npm run watch`
  shows up on a browser reload.

  **`dist` is two symlinks rather than one, deliberately.** Linking the whole of
  `dist/` published `dist/types/**` as well — 180 KB of `.d.ts` on a website —
  because a symlinked tree is followed entire. `dist/css` and `dist/js` are what
  the site has ever published, and since the deploy stopped assembling anything
  by hand these two links are the only thing that puts them there. The cost is
  that `.gitignore`'s `dist/` now swallows the real `docs/public/dist/`
  directory before git looks inside it, so that one path is re-included by name.
- **`import.meta.url` inside a component points at the emitted chunk**, not at
  the source file, so it cannot address the repository. The repo root is
  stamped in as `__REPO_ROOT__` by `astro.config.mjs`, which is not bundled.
  `DocsLayout.astro` checks for `dist/` through it and imports `package.json`
  for the version.
- **The landing page is canonical at the site root.** The catalogue gives it
  the route `/` and keeps `/getting-started.html` as a compatibility alias.
  `docs/src/lib/catalogue.ts` is the only place the site looks a page up by id:
  both accessors throw on an unknown one, so a mistyped link fails the build
  instead of publishing a 404.
- **A page declares its sections once.** `defineSections()` returns them keyed
  by id and in order: the page passes them to `<DocsLayout sections={S}>`, whose
  `<PageBody>` builds the table of contents from them, and each
  `<Section {...S.download}>` is spread from the same object, so a heading and
  its entry cannot drift. `Section` throws on a missing id, because a mistyped
  key spreads *nothing* rather than failing.
- **`<Code code={`…`} />` takes the sample as an explicit template literal**, so
  its whitespace is the author's. It guesses the language from the source and
  hands the sample to Astro's `<Code>`, which highlights it with Shiki at build
  time; the css-variables theme takes its colors from `docs.css`.
  `check={false}` plus a `reason` opts one sample out, and
  `tests/semantics.test.js` reads it from the `docs/src` surface.
- **Every page with sections goes through `<PageBody>`.** It renders the
  table of contents before the `docs-page-content` column, so keyboard and
  screen reader users meet it first. `docs.css` places it in a sticky column
  from Large (1200px) and leaves it a closed accordion under the page header
  below that; `docs.js` opens it from Large up. `wide` gives pages with wide
  demos (Panes, Layout templates) the full width of the page. The FAB page used
  to write its own scaffold without `docs-page-content`; it moved to
  `<PageBody>` with the shell redesign, and `tests/docs-astro.test.js` now
  fails any page that declares sections but writes its own table of contents.
- **The shell follows the window classes.** The app bar spans the top. From
  Expanded (840px) a collapsed rail holds the catalogue groups, and each opens
  its pages in a `.navigation-rail-panel` (`DocsNavigation.astro`), with the
  optional `section` subheadings from `nav.ts` as `<details>` dropdowns. Below
  Large the app bar's menu button opens the whole catalogue as a modal
  start-edge side sheet. `<main>` and the footer are offset by
  `--docs-rail-width`, which only the media queries in `docs.css` set.
- **A page needing its own `<head>` content puts `slot="head"` on the element.**
  `DocsLayout` renders the named slot last in the head. Fonts no longer go
  there: `DocsLayout` loads the compiled sheet,
  which already ships `@font-face`.
- **The legacy routes are one dynamic page.** `src/pages/[alias].astro` renders
  a redirect for each entry of `aliases()`, so a canonical target is stated
  once, not once per redirect. `/index.html` is not an alias:
  `build.format: 'file'` writes the root document there, so a redirect would
  point the root at itself.

  **All three redirect mechanisms are load-bearing and their order is the
  point.** `<link rel="canonical">` keeps the alias out of the index as a
  second copy of its target. The script moves the reader *and* carries the
  query string and fragment, which is why it is first; the `<meta refresh>` can
  carry neither and is the fallback for scripting-off, which is why it is
  second. `location.replace`, never `assign` -- an alias in history means Back
  from the target bounces forward again.
- **The five source-backed LLM documents are build-time `?raw` imports, not
  `node:fs` reads.**
  `llms.txt` is generated by `docs/src/lib/llms.ts` from the catalogue and
  `package.json`; the five endpoints read `llm.md`, `m3-guidelines.md`,
  `CHANGELOG.md` and `SEMANTICS.md` through Vite (the full document imports the
  first two). `?raw` rather than `readFileSync` because the root `tsconfig.json`
  sets `types: []` -- deliberately, so the framework's own source cannot reach
  for Node globals -- and a `node:fs` import in a `.ts` endpoint fails
  `typecheck` where the same import in `DocsLayout.astro` does not, since tsc
  never reads `.astro`. `docs/src/env.d.ts` pulls in the `*?raw` declaration.

  `/llms-full.txt` is the two documents joined at build time, in the order
  `llms.txt` lists them. There is no third file and no source-of-truth list to
  keep in step -- the endpoint's two imports *are* the list.
- **Page-level Markdown is an adapter over completed HTML, not another authored
  surface.** `scripts/generate-markdown-pages.mjs` runs after Astro and before
  verification. It selects the title, summary and content column, removes
  browser-only decoration, restores section headings from the page's own table
  of contents, preserves GFM tables and fenced samples, and rewrites links to
  other canonical pages to their `.html.md` counterparts. The landing page publishes as
  `/index.html.md`; every other counterpart appends `.md` to the established
  `.html` route. `DocsLayout` advertises `/llms.txt` with `rel="describedby"`
  and supplies the page-specific `rel="alternate" type="text/markdown"` link.
- **The three modules Node loads unbuilt carry `.ts` on their own imports**:
  `data/nav.ts`, `lib/catalogue.ts`, `lib/llms.ts`. `tests/*.test.js` and
  `scripts/verify-site.mjs` reach them through Node's type stripping, which
  does no extensionless resolution the way a bundler does, so an extensionless
  import anywhere in that graph fails at load. Everything else in `docs/src` —
  every `.astro` page — stays extensionless, because only Vite ever resolves
  it. `allowImportingTsExtensions` in `tsconfig.json` is what lets TypeScript
  read the extension; it is safe only because nothing emits from there.
- **`npm run docs:verify` is the seam the source-level tests cannot reach, and
  `docs:build` runs it.** Chained rather than left to the deploy: a check
  nothing invokes is documentation, not a seam, and a page that publishes at
  the wrong URL or links at a file the build never wrote is invisible from the
  source. `scripts/verify-site.mjs` enumerates what the site owes from the catalogue
  and checks `_site/` against it: every canonical route and alias published and
  nonempty, every redirect declaring its canonical target, the `/dist` and
  `/static` compatibility assets, `CNAME`, the six source/index LLM documents,
  every page-level Markdown counterpart and discovery relation, every absolute
  link inside `llms.txt` -- which the page walk never sees, and which is fetched
  by machines that cannot ask what happened on a 404 -- every root-absolute
  `href`/`src` on every page, and every `semantics.json` rule against each page
  as a whole document. `<code>` blocks are cut out whole
  first, and for a reason worth stating: the docs quote example markup like
  `href="/library"`, which describes a reader's project rather than this site.
- **Every page declares its own URL canonical, and the landing page is why.**
  A static host serves the root document at `/index.html` as well as `/`, and
  no redirect can separate them -- making the root canonical in the *links*
  leaves the second URL reachable and independently indexable. Only a canonical
  link disowns it. `DocsLayout.astro` emits one from `Astro.url.pathname`,
  **normalised**: that property is `/index.html` for the index route under
  `build.format: 'file'`, so used as given it would declare the very URL being
  disowned. Both the test and the verifier pin the normalisation, because the
  wrong output looks entirely correct.
- **`docs/public/CNAME` is the custom-domain declaration, and no `base` is
  configured.** The site publishes at the domain root, so every root-absolute
  URL the pages already use resolves as written -- which is what let the deploy
  stop rewriting them for the project-subpath address. Supporting that address
  is explicitly not a requirement.

`tests/docs-astro.test.js` holds the pages to the catalogue — that each
publishes at the route the catalogue gives it, that its declared and rendered
sections agree, and that the chrome keeps the class hooks and accessible names
it is found by. It also holds the compatibility surfaces: that every legacy
route the catalogue records still redirects, that a redirect keeps all three
mechanisms, and that `llms.txt` links every catalogue page once, under its own
group, at its published Markdown route. Everything that needs a finished document — that
a page publishes at all, that its links resolve, that it satisfies the
document-level semantics rules — is `scripts/verify-site.mjs`'s, and
`npm run docs:build` chains it.

**The composed-page checks ask what a fragment cannot answer.** `<main>`
nesting, a dialog's name, and two landmarks
on a page sharing one — the check that found 31 landmarks called "Main" — now
run in `scripts/verify-site.mjs` over `_site/`, out of the same engine
`semantics.test.js` uses (`scripts/semantics-rules.mjs`). That engine lives
under `scripts/` because a test file cannot be imported without running its
tests. `npm run docs:build` chains the verifier, so the questions are asked on
every build rather than against a committed snapshot of a previous one.

That closes the gap `npm run test:visual` cannot: a structural divergence that
*renders* shows up as a moved page, but one that renders nothing — a landmark
losing its name or two sharing one — moves no pixel. The two are complementary.

**`docs/src/data/nav.ts` is the only page inventory** (`adr/0003`): every
canonical page's id, group, label, title, description, published route and
legacy aliases, in one file. The pages, the navigation, search, the redirects,
`llms.txt` and the verifier all read it, so adding a page is one edit plus one
`.astro` file.

**The six legacy routes are redirect stubs.** `[alias].astro` publishes a
canonical-tagged redirect at each compatibility path rather than duplicating
the target page.

The catalogue is typechecked — `tsconfig.json` includes `docs/src`, while
`tsconfig.build.json` keeps its own `include` so nothing from the site reaches
`dist/types`. The tests and `scripts/verify-site.mjs` import the `.ts` files
directly and rely on Node's type stripping, so keep them to erasable syntax: no
enums, no namespaces, no parameter properties. Node 20 cannot strip types, which costs nothing only because
`ci.yml` already skips `test:run` there for jsdom's sake — if that skip is ever
lifted, this import needs a build step.

## Agent skills

### Issue tracker

GitHub Issues on `BaezFJ/ExpressiveCSS`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Use the canonical triage roles documented in the existing label reference. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `CONTEXT.md` at the repo root, ADRs in `adr/` — **not** `docs/adr/`, because `docs/` is the Astro site. See `docs/agents/domain.md`.

### npm distribution

The framework tarball ships `skills/`. `expressive-skills` links each top-level skill into
`.agents/skills` and `.claude/skills` through `node_modules/@expressivecss/expressive`,
not through its own real path, so pnpm store moves and `npm update` reach the links. It
keeps the skills as siblings because the root skill links `../expressivecss-extras`. Bundled
scripts run through those links, so their entry-point checks compare real paths.

### Skill token budget

Every component guide is read on the build path, so each one carries only what changes the
markup: relationship, documented support, web adaptation and build-relevant known boundaries.
Audit provenance lives in the guide's capability roadmap section: upstream review scope, date
and note, Google specification and guideline links, the support review source, and the full
known-boundary list. Sentences that only report verification coverage ("checked in a
browser", "remain unverified") are filtered out of guides by `buildBoundaries` in the
generator. A boundary written in that style that also carries a build rule needs its own
sentence, or the filter drops it from the guide. The root skill runs the version resolver in
the same parallel turn as the must-read guides, opens a named component's guide directly, and
searches the decision index instead of reading the whole table. The basic-button
reading-path test records the byte budget.

## Menu reversal and filled select labels

Menu owns delayed transition completion, entry styling and deferred document
handlers. Opening, closing and destroying cancel superseded work together.
Focus can synchronously invoke application handlers that replace that lifecycle,
so check generation again after initial-item focus and set closed ARIA before
returning focus to a trigger that could reopen it. FormSelect and Autocomplete
share this Menu implementation; keep their callback semantics intact.

An open menu is a manual popover in the top layer, so it needs no clipping
ancestor walk and its bounds are the viewport. Menu keeps its own outside
click and Escape handling: an auto popover would close an Autocomplete list
when its input is clicked, close any other open popover, and leave the top
layer before the exit fade, since Firefox and WebKit lack `overlay`.
Firefox anchors a top-layer element to its anchor's box before transforms,
so a trigger under a transformed ancestor, such as a `.toolbar.fixed`
centred with `translateX(-50%)`, gets the measured placement, which
re-places on scroll. Anchored tooltips appended to the body have the same
Firefox offset and no such fallback yet.

Lightbox shows its overlay, image and caption as manual popovers, in that
order, so each stacks above the one before. The image gets `popover` only
while open, because the UA hides a closed `[popover]`, which would hide the
thumbnail. In the top layer it is absolutely positioned in the document, so
it scrolls with the page while it zooms back to its placeholder. It is not a
modal `<dialog>`: Tab closes it rather than being trapped.

Filled enhanced selects always float their associated label. A real label row
lets translations wrap and text grow without colliding with the value. Keep
leading-icon padding on that row and paint only the label/control, not supporting
text. Native and outlined selects are outside this layout change. Browser tests
check label/value geometry, not just page overflow.

## Chart base sharing size experiment

On 2026-10-26, Phase 58 evaluated a private write-once base for all twelve `chart()` callers, including radial. Identical layout, caption, cursor, tooltip, labels, legend and swatch rules used shared selectors. Chart-specific token declarations and reads stayed separate. Table and sparkline selectors kept each chart's root and descendant class paired. A custom chart name retained its own base rules.

With Node 24.22.1, locked Dart Sass 1.105.2 and native `gzipSync` defaults, full minified CSS measured 90,098 gzip bytes before and 89,243 after, including the same source-map trailer. The saving was 855 bytes. The existing budget test removes that trailer; its corresponding measurements were 90,045 and 89,197 bytes, a saving of 848. This candidate did not reach Phase 58's confirmed 1,024-byte threshold.

The experiment's production Sass changes were restored. A fresh compile matched the baseline CSS byte-for-byte, so this phase ships no CSS change and does not lower the budget. The baseline build and existing selective-build suite passed. An isolated assertion probe compiled all twelve standalone chart selections, a custom name, empty selection, inert abstracts and default/full equality on the baseline and candidate. Candidate browser and visual compatibility checks did not run after the size decision. The result does not establish a limit on every possible chart refactor.

Full contributor verification built and typechecked successfully, then reported six failures, two cancellations and six skips on unchanged production source. All eight affected checks passed in a sequential-file rerun of 18 selected tests with no skips. Generated-data checks and the docs build and verification passed separately. The original full run remains recorded as failed.

See [the Phase 58 validation record](../specs/2026/10/26/chart-base-rules/validation.md) for source identities and evidence. The roadmap completion state remains unchanged.
