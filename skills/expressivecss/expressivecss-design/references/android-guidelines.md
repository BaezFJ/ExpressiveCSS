# Android Material guidelines for ExpressiveCSS

Read this when a brief, mockup or review cites Android or Material Design rules (dp sizes, Compose components, Roboto, bottom navigation, navigation drawer) and you need the ExpressiveCSS markup, token or guide that does the same job. It adapts the community summary [android-guidelines.md](https://github.com/awesome-skills/mobile-app-design/blob/main/references/android-guidelines.md) from `awesome-skills/mobile-app-design` (MIT license, reviewed 2026-12-03). That summary mixes Material 2 and Material 3 values; each section below says where its figure was replaced.

Precedence does not change: the [design rules](../../references/design-rules.md) and the live Material specification own design intent, the selected [component guide](../../components/) owns what ExpressiveCSS ships, and the [Accessibility guide](../../expressivecss-accessibility/SKILL.md) owns WCAG checks. Android APIs (Compose, Views, `RecyclerView`, `MaterialTheme`) are not ExpressiveCSS APIs. Read dp and sp as CSS pixels and rem, and measure the rendered result before claiming a size matches.

## Contents

- Principles
- Navigation
- Components
- Typography
- Color and contrast
- Layout and spacing
- Motion
- Accessibility
- Performance
- Tools and verification

## Principles

| Android summary | In ExpressiveCSS |
| --- | --- |
| Surfaces and shadows show hierarchy; elevation shows importance | Use tonal surface roles (`.surface-container-*`) first and the component's own elevation. Add a `.z-depth-*` helper only to a custom surface; see [elevation](../../expressivecss-theming/references/elevation.md). |
| Bold, graphic, intentional: Roboto, grids, vibrant color | Material type role classes, the 12-track `.row` grid, and the `--md-source` seed. Use `vibrant` for one focal subtree, not the page. |
| Motion gives meaning, at 60fps | Component-owned motion and the `--md-sys-motion-*` tokens. See [Motion](#motion). |

## Navigation

| Android pattern | ExpressiveCSS component | Changes from the summary |
| --- | --- | --- |
| Bottom navigation, 3–5 equal destinations | [Navigation bar](../../components/navigation-bar.md): `nav.navigation-bar`, current item marked `aria-current="page"` | The 64dp flexible bar. Compact and Medium only. Fewer than three destinations use [tabs](../../components/tabs.md). |
| Navigation drawer, 5+ destinations | [Navigation rail](../../components/navigation-rail.md) with `expanded`, or `expanded modal` | Material replaced the drawer with the expanded rail. ExpressiveCSS has no drawer component, so do not build one. Medium and wider windows use the rail; Compact uses a modal expanded rail behind a menu button. |
| Top app bar: small, medium, large; pin, enter-always, collapse on scroll | [App bar](../../components/app-bar.md): `<header><nav>`, plus `medium`, `large`, `hide-on-scroll` or `transparent` | Small is 64dp, not 56dp. Medium is 112dp (136dp with a subtitle) and large is 120dp (152dp with a subtitle). `AppBar` collapses them on scroll. Keep 1–2 actions in the bar and put more in a [toolbar](../../components/toolbars.md), not an overflow of 3 or more. |

Pick navigation by window width, not by device: the [layout guide](../../expressivecss-layout/SKILL.md#breakpoints) maps Compact, Medium, Expanded, Large and Extra-large to the grid prefixes.

## Components

| Android guidance | ExpressiveCSS | Changes from the summary |
| --- | --- | --- |
| FAB: one per screen, primary constructive action, 16dp from the edges | [FAB](../../components/fab.md); `fab-menu` for related labelled actions | The 40dp mini FAB and the sizeless extended FAB are removed (rules `fab-no-small-variant` and `extended-fab-requires-size`). Use `circle extra` for 56dp, or the medium and large sizes. Extended FABs need `extend small`, `extend medium` or `extend large`. Use container color roles, not surface colors. |
| Cards: elevated, filled, outlined | [Cards](../../components/cards.md): `<article>`, with `filled` or `outlined` | Elevated rests at level 1; filled and outlined rest at level 0. All use 12dp corners. The 8dp hover and 24dp maximum elevations are not Material 3 values, so leave hover elevation to the component. Group with spacing before adding cards. |
| Buttons: filled, outlined, text; 36–40dp tall in a 48dp target | [Buttons](../../components/buttons.md): `filled`, `tonal`, `outlined`, `elevated`, `text`, sized `xsmall` to `xlarge` | The size scale is 32, 40, 56, 96 and 136dp. One high-emphasis action per region; rank the rest as tonal, outlined, text or icon. Labels are verbs. |
| Icon buttons: 48dp target | [Icon buttons](../../components/icon-buttons.md): `.icon-button` with an `aria-label` | Do not combine it with `button`. The hidden icon leaves `aria-label` as the only name. |
| Bottom sheets: standard or modal; collapsed, half-expanded, expanded, hidden | [Bottom sheet](../../components/bottom-sheet.md): `dialog.bottom-sheet`, `showModal()` for modal and `show()` for standard | An `.expandable` sheet has only a partial and a full height; there is no peek or half-expanded state. Use bottom sheets on Compact and Medium, and a [side sheet](../../components/side-sheet.md) on wider windows. |
| Chips: assist, filter, input, suggestion | [Chips](../../components/chips.md): `.chip`, where the root element picks the type; `outlined` for a border | ExpressiveCSS adds a non-interactive display chip. |
| Dialogs: alert, simple, confirmation, full-screen; 1–2 actions | [Dialogs](../../components/dialogs.md): `<dialog>`, with `dialog.max` for full-screen | The headline states the decision, and the confirming button repeats its verb. Never "OK" or "Yes". |
| Snackbars: auto-dismiss in 4–10 s, lower-left on desktop, action text in all caps | [Snackbar](../../components/snackbar.md): `.snackbar` with a `<p>` and an optional trailing `<button>` | A snackbar with an action stays until dismissed, and finite timers pause on focus and hover. From Medium up it is centered 24dp from the bottom, not lower-left. The action is `label-large` in sentence case, not all caps. It holds two lines at most and one action. |

## Typography

ExpressiveCSS ships the Material 3 type scale as role classes. Use the role, not a raw size. The full table, with letter spacing and tokens, is in [typography](../../expressivecss-theming/references/typography.md).

| Role | Size at a 16px root | Weight | Changes from the summary |
| --- | --- | --- | --- |
| `.display-large` / `-medium` / `-small` | 57 / 45 / 36px | 400 | None |
| `.headline-large` / `-medium` / `-small` | 32 / 28 / 24px | 400 | None |
| `.title-large` | 22px | 400 | The summary says Medium (500). Material 3 and ExpressiveCSS use 400. |
| `.title-medium` / `-small` | 16 / 14px | 500 | None |
| `.body-large` / `-medium` / `-small` | 16 / 14 / 12px | 400 | None |
| `.label-large` / `-medium` / `-small` | 14 / 12 / 11px | 500 | None |

- Roboto is not required. ExpressiveCSS defaults to a Roboto and Noto Sans stack; replace it through the brand and plain typeface tokens, not one-off `font-family` rules.
- Line height comes from each role's token. Do not apply the summary's 1.5× body and 1.2× headline ratios.
- Keep prose to about 40–75 characters per line. Start-align text with logical properties so it mirrors in right-to-left layouts, and avoid justified text.
- A role class changes appearance only. Heading rank still comes from the element.

## Color and contrast

| Android summary | In ExpressiveCSS |
| --- | --- |
| Dynamic color roles: primary, secondary, tertiary, error, surface, outline, each with an `on-*` pair | Set the brand seed with `--md-source`. Use `.<role>` with `.<role>-text` in markup, or `var(--md-sys-color-<role>)` in component CSS, and pair every fill with its `on-*` role. See [color](../../expressivecss-theming/references/color.md). |
| Hard-coded light and dark `ColorScheme` hex values (`0xFF6750A4`…) | Do not copy hex values. The framework derives both schemes from the seed. Never consume the `-light` or `-dark` backing tokens. |
| Text opacity 87% / 60% / 38% on light, 100% / 70% / 50% on dark | These are Material 2 values. Use `on-surface` for primary text and `on-surface-variant` for secondary text. Disabled styling belongs to the component, so do not add opacity to text yourself. |
| Contrast: 4.5:1 small text, 3:1 large text (24sp+), 3:1 UI elements | WCAG 1.4.3 needs 4.5:1, or 3:1 for large text: at least 24px regular or 18.66px bold. The summary's "24sp+" leaves out the bold case. WCAG 1.4.11 needs 3:1 for component boundaries, focus indicators and meaningful graphics. Measure both schemes. |

## Layout and spacing

| Android summary | In ExpressiveCSS |
| --- | --- |
| 4, 8 and 12 columns on mobile, tablet and desktop | A `.row` always has 12 tracks. Map Material columns onto them as described in [grids and spacing](../../expressivecss-layout/references/grids-and-spacing.md#grids): on Compact, `.s3` is one Material column. |
| Margins 16dp mobile and 24dp tablet and up; gutters the same | Pane margins are 16px on Compact and 24px from Medium (`--md-comp-pane-margin`), and panes sit 24px apart (`--md-comp-pane-gap`). `.container` sets its own widths, so do not add page margins on top. |
| 8dp grid; spacing scale of 4, 8, 16, 24 and 32dp | Spacing helpers `.m*`, `.p*` and `.gap-*` take steps 1–6: 4, 8, 12, 16, 24 and 48px. There is no 32px step; use 24px or 48px. Use the logical `.ms-*`, `.me-*`, `.ps-*` and `.pe-*` so spacing mirrors in right-to-left layouts. |
| Breakpoints named mobile, tablet and desktop | Breakpoints are Compact (under 600px), Medium (600px), Expanded (840px), Large (1200px) and Extra-large (1600px). Grid prefixes are `s`, `m`, `l`, `xl` and `xxl`. Choose by window or container width, never by device name. |
| Touch target 48 × 48dp, with 8dp between targets | Keep every interactive target at least 48 × 48 CSS px, even when the glyph is smaller. |

## Motion

The summary's easing curves are Material 2 values. Use the ExpressiveCSS tokens instead. See [motion](../../expressivecss-theming/references/motion.md).

| Android summary | ExpressiveCSS token |
| --- | --- |
| Short 100–200ms, medium 200–300ms, long 300–500ms | `--md-sys-motion-duration-short1` to `-long4`, 50ms to 600ms in 50ms steps |
| Standard `cubic-bezier(0.4, 0, 0.2, 1)` | `--md-sys-motion-easing-standard`, which is `cubic-bezier(0.2, 0, 0, 1)` |
| Emphasized, for important entrances | `--md-sys-motion-easing-emphasized`, or `-emphasized-decelerate` when entering |
| Deceleration and acceleration curves | `--md-sys-motion-easing-standard-decelerate` and `-standard-accelerate`, plus the emphasized pair |
| Expressive, physics-based motion | Spring tokens `--md-sys-motion-spring-{fast,default,slow}-{spatial,effects}`, each paired with its own `-duration`. Set `motion="expressive"` on the root or a subtree. |
| Container transform, shared axis, fade through, fade | No transition-pattern utilities ship. Keep the component's own motion. Use `.scale-transition` only for a generic scale, and write any other app-owned transition against the tokens. |

Under `prefers-reduced-motion: reduce`, every duration token is `0s`. App-owned motion must still finish its state change and cleanup when it does not run.

## Accessibility

| Android guidance | Web equivalent |
| --- | --- |
| TalkBack `contentDescription` and `Role.Button` | A native `<button>` or `<a href>` with visible text, or `aria-label` for icon-only controls. Prefer native elements to ARIA roles. Announce dynamic changes through a live region or a component that already announces them. |
| Dense targets of 36 × 36dp | Do not use them. Material asks for 48 × 48 CSS px even in dense views. WCAG 2.2 SC 2.5.8 sets a lower floor of 24px, with exceptions; see [web checks](../../expressivecss-accessibility/references/web-checks.md). |
| Test with large text and TalkBack | Test 200% text resizing, reflow at 320 CSS px, a screen reader, keyboard-only operation, forced colors and reduced motion. |
| Accessibility Scanner and Theme Builder contrast checker | Run the bundled `contrast.mjs`, `touch-targets.mjs` and `a11y-audit.mjs` scripts from the [audit checklist](../../expressivecss-accessibility/references/audit-checklist.md), then work through its manual items. |

## Performance

Overdraw, `ConstraintLayout`, `RecyclerView` pools and the Coil and Glide image loaders are native Android concerns, so leave them out. For a reported slowdown, follow [performance](./performance.md). For images, use the [media reference](../../expressivecss-usage/references/media.md): responsive sources, explicit dimensions, lazy loading below the fold, and visible loading and error states.

## Tools and verification

| Android tool | Web equivalent |
| --- | --- |
| Layout Inspector and Compose Preview | Browser DevTools on the real route, at each reached breakpoint |
| Espresso and layout validation | The project's own tests and the optional [consumer runner](../../references/consumer-verification.md) |
| Material Theme Builder | `--md-source` and the [Theming guide](../../expressivecss-theming/SKILL.md) |
| Figma Material 3 kit | Design reference only. Build from the component guides and the [templates](../../assets/templates/). |

Before you finish, run `npx --package @expressivecss/mcp-server expressivecss-lint <files>` over the markup you changed, or the `rules_enforcer` MCP tool. Report as `Blocked` any check you could not run.
