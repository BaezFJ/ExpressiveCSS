# ExpressiveCSS research brief for AI coding agents

## Skill format and authoring review, 2026-10-30

The repository skills target local Claude Code and OpenAI Codex workflows. Their
shared format is YAML frontmatter followed by Markdown. Required fields are
`name` and `description`; names match their folders and use lowercase letters,
numbers and single hyphens. Metadata values remain strings. Optional host UI,
tool permissions and invocation controls are not required for format compliance.
See the [Agent Skills specification](https://agentskills.io/specification) and
[OpenAI skill documentation](https://learn.chatgpt.com/docs/build-skills).

Descriptions front-load the task and its boundary. The project's 400-character
discovery budget is stricter than the shared format's 1,024-character maximum.
The 500-line body budget follows authoring guidance, rather than a Markdown
parser restriction. Detailed contracts, examples and the scored report template
load through conditional links. Preserve the user's product, scope and explicit
authorization instead of requiring a fixed recipe or another approval for work
already requested. See [Claude's authoring guidance](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices)
and [OpenAI's guidance on concise skills](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra).

The Install description previously contained an unquoted colon and space, which
made its YAML invalid. Descriptions now use quoted strings, and the docs catalogue
and tests parse actual YAML using the existing parser already supplied with the
Astro toolchain. The parser is declared directly because the project now imports
it. Fallow excludes `yaml` from dependency hygiene checks because it is used
only while building static documentation and must remain a development dependency.
The review skill uses the host's supported delegation tools and concurrency,
falls back to sequential lenses, honors requested fixes and references a separate
report template. Existing framework contracts and public skill paths are retained.

Local validation does not establish live model behavior. The nested focused guides
are local skill resources; hosted API uploads need host-specific packaging. In
particular, the [OpenAI Skills API](https://developers.openai.com/api/docs/guides/tools-skills)
accepts exactly one manifest per uploaded bundle, so the entire nested directory
must not be treated as an upload-ready bundle without adaptation.

## Authority by question

This brief separates **normative project rules** from **explanatory guidance**. For generated UI, use the source that owns each question:

- **Authored semantics:** `semantics.json` governs authored element choice, landmark structure, and implied ARIA; `SEMANTICS.md` is generated from it, and `tests/semantics.test.js` enforces the rules across `llm.md`, `docs/src`, `tests/fixtures.js`, and the forbid rules in `m3-guidelines.md`. All 54 roster rows are enforced. (`semantics.json`; `SEMANTICS.md`; `tests/semantics.test.js`)
- **Shipped behavior:** use the package exports, matching-version source, and documented component markup/API as the truth for what ExpressiveCSS actually ships. (`package.json`; `src/ts/index.ts`; `src/ts/components/registry.ts`; `llm.md`; `docs/src/pages/`)
- **Design intent:** use `m3-guidelines.md` to choose components, anatomy, placement, emphasis, and adaptive behavior. If it conflicts with the live Material specification, Material wins for design intent; matching-version documentation and source still win for the implementation ExpressiveCSS provides. (`m3-guidelines.md`)

Three documentation conflicts found during this research demonstrate why domain ownership matters; they are now guarded by `tests/docs-astro.test.js` or `tests/expressivecss-skill.test.js`:

- The loading indicator was listed as not shipped even though the implementation contract, semantics roster, stylesheet, docs page, and tests expose `.loading-indicator`. The guide now treats it as shipped. (`llm.md`; `semantics.json`; `src/sass/components/_loading-indicator.scss`; `docs/src/pages/loading-indicator.astro`; `tests/loading-indicator.test.js`)
- The guideline cheat sheet named `button.circle` as the icon-button host even though the implementation has a distinct `.icon-button` component. The guide now uses `.icon-button` for the M3 icon-button token/size system and reserves `.button.circle` for the older round common-button form with different glyph sizing. (`llm.md`; `SEMANTICS.md`; `CLAUDE.md`; `src/sass/components/_icon-buttons.scss`)
- The card anatomy guidance used `<nav>` for command actions even though the semantics contract forbids `article nav`. Card action rows now use `<div class="actions">`; navigation landmarks remain reserved for destination groups. (`m3-guidelines.md`; `semantics.json`; `SEMANTICS.md`)

## Installation and public assets/APIs

- Install with `npm install @expressivecss/expressive`; the supported runtime for building from source is Node 20.19 or newer. A source build is `npm install && npm run build`. The declared browser baseline is the last five Chrome and Firefox releases, with no IE/Edge Legacy support; the docs toolchain separately requires Node 22.12 or newer. (`llm.md`; `README.md`; `package.json`; `src/sass/README.md`)
- Public package entry points are `@expressivecss/expressive` for JavaScript and types, `/css` and `/css/min` for compiled styles, and `/scss` plus `/scss/*` for Sass. Published files comprise `dist`, `src/sass`, and `CHANGELOG.md`; do not import unpublished TypeScript source. (`package.json`; `llm.md`)
- The build emits ESM (`expressive.mjs`), CommonJS (`expressive.cjs`), browser IIFE (`expressive.js` / `expressive.min.js`), CSS, source maps, and declarations under `dist/`. The IIFE global is `Expressive`. (`README.md`; `package.json`)
- A minimal page needs the viewport meta tag, the ExpressiveCSS stylesheet, the JS bundle if interactive behavior is used, and initialization after markup exists. Material Symbols and the default Roboto/Noto Sans fonts ship in `dist/fonts/`, with relative `@font-face` URLs in the compiled CSS. Preserve those asset paths or deliberately replace the related font tokens; do not add duplicate font stylesheets. (`llm.md`; `CLAUDE.md`)
- The module’s supported exports include `AutoInit`, `Forms`, `version`, shared dialog/sheet behaviors, and the component classes re-exported from the component barrel. Consult the relevant `llm.md` or `docs/src/pages/<component>.astro` section for component-specific options and methods rather than guessing. (`src/ts/index.ts`; `src/ts/components/index.ts`; `llm.md`)

## Styling, tokens, and Sass

- **Normative project convention:** begin with semantic/native HTML, apply the documented component classes and required child structure, then use the framework’s single-purpose layout, spacing, alignment, visibility, color, and elevation utilities. Required classes and ID/data-target relationships are API because JavaScript queries them. (`llm.md`; component sources under `src/ts/components/`)
- Import Sass with `@use "@expressivecss/expressive/src/sass/expressive"` (or the package `/scss` export). The emitted cascade order is `tokens`, `base`, `components`, `utilities`; utilities intentionally outrank components, while ordinary unlayered application CSS outranks all framework layers. (`llm.md`; `src/sass/README.md`; `src/sass/expressive.scss`; `package.json`)
- Theme with `<html theme="light">` or `theme="dark"`; `theme="auto"` or no attribute follows the OS. Switching the attribute at runtime changes `color-scheme`. Consume live roles such as `--md-sys-color-surface`, `--md-sys-color-on-surface`, and `--md-sys-color-primary`, not hard-coded colors or the `-light`/`-dark` backing pairs. Set `--md-source` to generate the non-error tonal ramps; `vibrant` remaps surface roles for a subtree and should be rare. (`README.md`; `llm.md`; `src/sass/README.md`; `src/sass/tokens/_reference.scss`; `src/sass/tokens/_theme.scss`)
- For translucent token colors, use `color-mix(in oklab, var(--md-sys-color-primary) 6%, transparent)`. `rgba(var(--token), alpha)` is invalid because the tokens are complete colors, not channel lists. (`src/sass/README.md`)
- **Anti-patterns:** do not cross Sass file boundaries with `@extend`; use mixins or tokens. Do not make files in `abstracts/` emit selectors. When adding framework Sass, put component rules, utilities, shared abstractions, element defaults, and tokens in their documented directories and forward new partials through the appropriate index. (`src/sass/README.md`)
- The sheet supports shadow-root-only adoption. Any root-anchored token declaration must pair document and shadow hosts (for example `:root, :host`), and generated portals must remain in their originating root. (`src/sass/README.md`; `tests/shadow-dom.test.js`; `src/ts/core/utils.ts`)

## Component markup and JavaScript lifecycle

- **Normative:** copy a component’s documented HTML structure; never infer it from appearance. Use native controls where documented—especially `<button>`, links with real `href`s, `<input>`, `<select>`, `<progress>`, `<label>`, and native `<dialog>`. Preserve required child classes, IDs, `for`, `data-target`, and ARIA relationships. (`llm.md`; `semantics.json`; `docs/src/pages/`)
- Importing JavaScript installs shared Forms, Chips, Slider, Cards, ExpandingCard, Dialogs, BottomSheets, and SideSheets behaviors, but does **not** call `AutoInit()`. Call `AutoInit()` after markup exists, optionally with a context and per-component options. (`src/ts/index.ts`; `README.md`; `llm.md`)
- `AutoInit()` queries its registry beneath the supplied context (default `document.body`) and skips `.no-autoinit`. Do not combine `AutoInit()` and manual `Component.init()` on the same element; add `.no-autoinit` when passing manual options. The registry is the definitive selector list. (`src/ts/components/registry.ts`; `llm.md`)
- Current registry keys/selectors are: `Autocomplete` → `.autocomplete`; `Cards` → `article:has(> aside[id]:not([id=""])):not(:has(> aside ~ aside)):has(> button.card-reveal-trigger[type="button"], > :not(aside) button.card-reveal-trigger[type="button"])`; `ExpandingCard` → `article.expanding-card:has(> dialog.expanding-card-dialog)`; `Carousel` → `.carousel`; `Chips` → `.chips`; `Datepicker` → `.datepicker, .date-picker`; `Menu` → `.menu-trigger`; `Lightbox` → `.lightboxed`; `ScrollSpy` → `.scrollspy`; `FormSelect` → `select`; `NavigationRail` → `.navigation-rail`; `Tabs` → `.tabs`; `Timepicker` → `.timepicker, .time-picker`; `Tooltip` → `.tooltipped`; and `FloatingActionButton` → `.fab, .fixed-action-btn, .fab-menu`. (`src/ts/components/registry.ts`; `src/ts/components/cards.ts`; `src/ts/components/expandingCard.ts`)
- Cards uses `isCardReveal()` after selector matching to assign each enabled reveal trigger to its closest `<article>` and reject disabled-only disclosures. Closed-panel CSS is enabled only by successful runtime setup, so invalid disclosures remain visible. A nested card—including one inside an outer reveal panel—keeps its own trigger and never initializes or toggles the outer card. (`src/ts/components/cards.ts`; `src/ts/components/registry.ts`)
- Most per-element components follow `ComponentName.init(elementOrCollection, options)`, `ComponentName.getInstance(element)`, and `instance.destroy()`. Reinitialization destroys the old instance first. Instances are publicly stashed as `element.Expressive_<Component>`; upstream `M_<Component>` names are obsolete. (`src/ts/core/component.ts`; `src/ts/README.md`; `CLAUDE.md`)
- Destruction must remove listeners, generated DOM/state, and timers. Tests that schedule timers should always destroy in `finally`, because a surviving timer can keep Node’s test runner alive. (`src/ts/README.md`; `CLAUDE.md`; `tests/teardown.test.js`)
- Not every feature is a registry component. `Snackbar`, `CharacterCounter`, and `Slider` require their documented explicit/shared path; native dialogs use `showModal()` / `show()` and `close()`, with framework behavior layered onto them. (`src/ts/components/registry.ts`; `src/ts/README.md`; `llm.md`)

## Material 3 and adaptive decisions

- **Design contract:** choose a window size class, then one component per job. Do not stack peer navigation patterns, duplicate feedback mechanisms, or multiple high-emphasis actions in one region. Use sentence case, role colors, framework state layers, and one filled/FAB-level action per region. (`m3-guidelines.md`)
- Window classes and grid prefixes are Compact `<600px` / `.s`, Medium `600–839px` / `.m`, Expanded `840–1199px` / `.l`, Large `1200–1599px` / `.xl`, and Extra-large `>=1600px` / `.xxl`. Reason in window widths, not device labels; a landscape phone can be Expanded and a narrow desktop window Compact. (`m3-guidelines.md`; `llm.md`; `src/sass/abstracts/_breakpoints.scss`)
- Compact layouts normally use one pane and a navigation bar; Medium may use a bar or collapsed rail; Expanded and larger favor rails and two-pane list/detail where appropriate. Never render a bar and rail together or a fixed drawer beside a rail. Compact list/detail shows one active pane and a back action; Expanded+ splits the panes. (`m3-guidelines.md`; `docs/src/pages/panes.astro`)
- Choose feedback by urgency: dialogs block high-priority work, snackbars report ignorable status, bottom sheets suit compact transient actions, menus suit the same job from Medium upward, and standard side sheets hold optional persistent content at Expanded+. (`m3-guidelines.md`)
- Use only shipped components and current ExpressiveCSS names. Do not resurrect retired classes such as `btn`, `modal`, `nav-wrapper`, `brand-logo`, `card-content`, `lever`, `filled-in`, or `with-gap`, and do not fake a Material component listed as not shipped. (`m3-guidelines.md`; `CLAUDE.md`)

## Accessibility and HTML semantics

- **Normative:** authors own static semantics; the framework owns dynamic state. Do not pre-author values such as `aria-expanded` where the component sets and updates them. Only declare a composite ARIA role when its keyboard contract is implemented and tested. (`semantics.json`; `SEMANTICS.md`)
- Icons are `<span class="material-symbols" aria-hidden="true">`; a decorative ligature must not become the control’s spoken name. Every icon-only control needs a non-empty accessible name, normally `aria-label`, and should have a tooltip when no visible text explains it. (`semantics.json`; `SEMANTICS.md`; `m3-guidelines.md`)
- Use `<nav>` only for destinations, label every navigation landmark, and never nest `<main>`. Card/banner action rows, toolbars, and button groups contain commands and are not navigation or authored composite widgets. (`semantics.json`; `SEMANTICS.md`)
- ExpressiveCSS tabs are in-page navigation links with `aria-current`, **not** an authored `tablist`; carousels follow the ARIA carousel pattern rather than tabs. Active navigation-bar, drawer, and rail destinations likewise need `aria-current="page"`; a painted `.active` class is insufficient. (`semantics.json`; `SEMANTICS.md`)
- Preserve native state and naming: every form field needs its real `<label>` relationship; buttons inside forms need the correct `type`; images need an `alt` attribute; live loading indicators need `role="status"` plus a name; hidden subtrees must not retain focusable descendants. (`semantics.json`; `SEMANTICS.md`; `m3-guidelines.md`)
- Framework-generated user-facing strings expose `i18n` options. Do not replace them with hard-coded English inside component source. (`semantics.json`; `src/ts/core/component.ts`; component option types under `src/ts/components/`)
- **Accessibility boundary:** the project semantics contract deliberately excludes keyboard interaction, focus management, and color contrast, so passing `tests/semantics.test.js` is not full accessibility conformance. Separately verify that all functionality is keyboard operable (WCAG 2.2 SC 2.1.1), keyboard focus is visible (SC 2.4.7), normal text reaches 4.5:1 and large text 3:1 (SC 1.4.3), and identifying UI/graphic parts reach 3:1 against adjacent colors (SC 1.4.11). ([W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/); [WAI: Keyboard](https://www.w3.org/WAI/WCAG22/Understanding/keyboard-accessible); [WAI: Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html); [WAI: Contrast Minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html); [WAI: Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html); project scope: `semantics.json`; `SEMANTICS.md`)

## Testing and verification

- Run `npm test` and `npm run typecheck`. `npm test` rebuilds every JS format and CSS before the Node `node:test` + jsdom suite, avoiding stale-`dist` false results. (`README.md`; `package.json`; `CLAUDE.md`)
- jsdom has no layout engine. Assert DOM structure, content, classes, options, lifecycle, and event behavior; stub geometry explicitly when needed. Do not assert real geometry, visibility, or transitions in unit tests. (`README.md`; `src/ts/README.md`; `CLAUDE.md`; `tests/setup.js`)
- A new auto-init component needs an independent minimal fixture in `tests/fixtures.js`; do not derive the fixture from the registry, because the test must catch a wrong selector. Behavior changes need focused component/regression tests; teardown, hot-path, injection, shadow DOM, token/color, generated accessibility, and semantic suites protect their named contracts. (`README.md`; `src/ts/README.md`; `CLAUDE.md`; `tests/fixtures.js`; `tests/semantics.test.js`)
- For visual changes, use `npm run test:visual`; it compares the working tree with its merge base rather than committed baselines. (`package.json`; `CLAUDE.md`)
- Before handing off generated UI, verify: the next narrower layout, exactly one persistent navigation pattern, at most one high-emphasis action per region, the correct feedback surface, accessible icon controls and labelled fields, role tokens rather than hex, one-pane compact list/detail behavior, no legacy classes, and exactly one initialization path per registry component. (`m3-guidelines.md`)
- Exercise keyboard-only operation, visible focus, modal focus return/Escape behavior, zoom/reflow, light and dark themes, reduced motion, and text/non-text contrast in a real browser; jsdom and the semantics checker cannot prove these. (`semantics.json`; `CLAUDE.md`; [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/))

## Design workflow

The design workflow added in skill version 0.3.0 and sharpened in version 0.4.0 uses these process rules:

- choose an explicit Implement, Refine, Redesign, Critique, or Audit mode before editing so reviews remain non-destructive and refinement does not turn into an unapproved redesign;
- inspect the existing product, rendered surface, real content, and project constraints before proposing a direction;
- treat every reachable loading, empty, error, success, disabled, permission, and offline state, plus relevant long-content, localization, and right-to-left behavior, as part of the design;
- separate visual Critique from measurable Audit, recording the critique first so technical findings do not bias it;
- separate source inspection from rendered evidence and request a fresh independent finish review when agent delegation is available;
- batch responsive screenshots and fixes into bounded inspection rounds instead of polishing one detail at a time;
- report review findings with pass, intentional-adaptation, fail, or not-applicable status plus impact, evidence, priority, location, and a concrete correction rather than a numerical score or a list of tastes.

The workflow does **not** import a broad command system, open-ended visual-world selection, generic device breakpoints, 44 px target rule, font prohibitions, or web aesthetic bans. ExpressiveCSS assigns design and implementation authority as follows: Material 3 Expressive governs design intent, component choice, 48 dp targets, type roles, shape, state layers, motion, window size classes, and adaptive navigation; `semantics.json` governs authored element choice, landmark structure, and implied ARIA; target-version documentation and source govern shipped behavior. Product identity is expressed through Material role tokens, type and icon tokens, content, imagery, and assets without replacing familiar Material behavior.

The [`expressivecss-design` guide](../../skills/expressivecss/expressivecss-design/SKILL.md) records this framework-specific design and review procedure.

## Deterministic skill contracts and evidence

- Review criteria are atomic and carry stable IDs. Each row states a falsifiable claim, allowed evidence, required evidence, and hard-contract status. Visual Critique rows, measurable Audit rows, and component-specific contract rows each receive their own status and evidence. A missing required capture or runtime path is `Blocked`, not `Not applicable`, and reviews never use an aggregate score.
- The fixture owns the evidence inventory. The ledger records criterion and component IDs, the expected observation, capture order or timestamp, the observed result, matched-pair ID, and blocker reason. It covers every reachable state and both sides of each reached responsive boundary with representative theme and input combinations. It does not require a full Cartesian product. Refine and Redesign pair before and after captures on every declared dimension and require the baseline before editing.
- `scripts/lib/resolve-expressivecss-version.mjs` requires a direct package declaration for consumer projects, selects one active lockfile, and fails closed on ambiguous, malformed, or unsupported metadata. It resolves framework source, installed package metadata, and matching direct npm, pnpm, or Yarn entries without treating a declared range as an installed version. Generated portable copies include a contract manifest with the framework version, skill workflow version, proven release metadata, complete source list, and SHA-256 hash.
- `docs/src/data/component-decisions.json` is the sole component inventory and selection catalogue for every generated guide. It owns guide source extraction, aliases, use conditions, exclusions, common alternatives, structured adaptive substitutions, runtime ownership, and Material-guidance provenance. The generator writes a compact skill reference, and the MCP package ships the same JSON.
- The MCP tools accelerate individual steps but do not define the workflow. Each mapped tool works independently and names checks performed, evidence sources, inspected and uninspected files, unchecked areas, coverage, blocked checks, and contract compatibility. The MCP package serves component guidance only from its synchronized bundled catalogue and checks compatibility against the bundled contract. A framework-source checkout contributes target version and provenance evidence but cannot replace package guidance. Empty or failed inspection, command failure, timeout, stale provenance, and unknown or mismatched contracts cannot pass. A static pass remains partial and cannot prove visual, responsive, keyboard, focus, or assistive-technology review.
- `scripts/eval-expressivecss-skill.mjs` starts with root-only context and counts a guide as loaded only after an exact-path read in the trace. Each case's critical invariant, `<case-id>/contract`, fails closed when it cannot be evaluated. Mutation cases exercise no-edit boundaries, required guide reads, evidence presence and order, `Blocked` semantics, fixture-owned state coverage, matched capture dimensions, and scoped MCP claims. Reports, adapter failures, and CLI errors redact common secrets and machine-local paths before storage or display.

## Skill packaging and maintenance

- The root skill is a discovery and routing surface, with task guides and per-component references. Design and review, installation, usage, theming, runtime, and accessibility rules live in focused `SKILL.md` files so an agent loads the contract needed for the current task without paying for every other concern.
- The nested task guides are supporting files, not separate skills. Claude Code registers only `skills/<name>/SKILL.md`, and on 2026-10-14 `npx skills add BaezFJ/ExpressiveCSS --list` found two skills, `expressivecss` and `expressivecss-review`, because a shallower `SKILL.md` shadows the ones nested below it. Their frontmatter descriptions state each guide's scope when an agent opens one directly; they do not drive discovery, so the root description must name every task the guides cover. Promoting a guide to a top-level skill would break its `../` links to the shared references, components, and templates, since each installed skill is copied on its own.
- The root component catalogue mirrors the public Structure, Components, and Forms documentation groups. Each component guide contains a concise contract, one canonical syntax example, the applicable semantic rule messages, and links to the full page-level Markdown and repository source.
- Component guides are generated by `scripts/gen-expressivecss-skill.mjs` from `docs/src/data/nav.ts`, `docs/src/data/component-decisions.json`, `llm.md`, and `semantics.json`. `npm run build:skill` refreshes them, while `tests/expressivecss-skill.test.js` runs the generator in check mode so documentation, selection metadata, or semantic changes cannot leave stale component guidance behind.
- The generator imports `docs/src/data/nav.ts` directly, which needs Node 22.18 or later for type stripping. CI runs it on Node 22 and 24; the package's Node 20.19 minimum applies to the built bundle, not this tooling. Component-specific syntax language and rule exclusions handle contracts where the first HTML example or a whole semantics row would be misleading.
- Published skill links stay inside `skills/expressivecss/` or use absolute public/GitHub URLs. A copied skill directory must not depend on repository-relative `../../` paths.
- Generated summaries are deliberately subordinate to the exact installed version. The guide links are retrieval points, not a second API source of truth; the target version's documentation and implementation win on any disagreement.

## High-value anti-pattern checklist

Do not invent markup or legacy class names; hard-code colors; consume theme-specific backing tokens; initialize twice; assume import equals auto-init; add unimplemented ARIA composite roles; use links for commands or `<nav>` for action rows; leave icon-only controls unnamed; keep focusable content under `aria-hidden`; show peer navigation components together; force multiple panes on Compact; use dialogs for “Saved” or snackbars for destructive confirmation; make switches wait for Save; write JS-driven `transform`, `opacity`, `display`, or overflow over components whose CSS/state attributes own those properties; append generated overlays outside the originating shadow root; or test a stale build. (`llm.md`; `m3-guidelines.md`; `semantics.json`; `src/ts/README.md`; `src/sass/README.md`; `CLAUDE.md`)
