# Material 3 component guidelines for LLMs

This file is the **design contract** for generating UI with ExpressiveCSS.

ExpressiveCSS implements [Material Design 3](https://m3.material.io/) (including the 2025 **M3 Expressive** updates) on the web. Read this file to decide *which* component to use, *how* it is structured, *where* it sits, and *how* it adapts. Read [`llm.md`](llm.md) for markup, class names, tokens, and JavaScript APIs.

Canonical source: [m3.material.io](https://m3.material.io/). Where this file and the live spec disagree, the spec wins for design intent; [`llm.md`](llm.md) wins for what this framework actually ships.

---

## How to use this file

1. Pick a **window size class** for the layout you are generating. Adaptive rules below are load-bearing, not optional polish.
2. Use the **component chooser** to pick one component per job. Do not stack two components that do the same job (navigation bar + rail, dialog + snackbar for the same event, FAB + filled button for the same action).
3. Open the matching **component** section for anatomy, placement, behavior, and the ExpressiveCSS mapping.
4. Emit the **documented HTML**. Do not invent retired class names (`navbar`, `nav-wrapper`, `brand-logo`, `btn`, `card-content`, `modal-header`, `lever`, `filled-in`, `with-gap`).
5. If a Material 3 component is listed under **Not shipped**, do not fake it with a look-alike. Use the documented substitute, or say it is not available.

---

## Hard rules

These are the mistakes generated Material UIs make most often. Treat them as invariants.

- **One high-emphasis action per region.** A screen may have many buttons. Only one should be filled, a FAB, or an extended FAB.
- **Sentence case** on buttons, chips, tabs, and snackbar actions. Capitalize the first word and proper nouns only. Never `SAVE`, `Save Changes`, or `OK`.
- **Material target recommendation:** aim for a 48×48 dp interaction area even when the glyph is smaller. Measure the web hit area in CSS pixels and check the selected component contract. This design recommendation is distinct from [WCAG 2.2 AA SC 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), which requires 24×24 CSS pixels or a documented spacing, equivalent-control, inline, user-agent-control, or essential exception. CSS pixels are independent of device pixel ratio.
- **Color roles, never hex.** Use `primary`, `on-surface`, `error`, and the other `--md-sys-color-*` roles. Do not hard-code `#6750A4`.
- **Native HTML first.** `<button>`, `<a class="button">`, `<dialog>`, `<input>`, `<select>`, `<progress>`, `<label>`.
- **A visual icon is not an accessible name.** Icon-only controls need `aria-label` (and a tooltip if the control has no visible text).
- **Do not mix peer navigation components.** Never show a navigation bar and a navigation rail at the same time. Never pin two rails as persistent side columns.
- **Keep compact overflow navigation outside the app bar’s `<nav>`.** The trigger may live in the bar; its full-screen dialog must not.
- **Do not nest tabs in the app bar.** Tabs are their own bar under the app bar, or inside a pane.
- **Dialogs are high priority. Snackbars are low priority.** Do not use a dialog to say “Saved.” Do not use a snackbar to confirm a destructive action.
- **Switches take effect immediately.** If the user still has to press Save, use checkboxes.
- **Chips come in sets.** A single chip on a screen is almost always a button that was given the wrong component.
- **Selected navigation icons fill.** Outlined at rest, filled (`--md-icon-fill: 1`) when `aria-current="page"` / `aria-selected="true"`. The framework does this for nav destinations; do not fight it with a different icon name.
- **Do not initialize twice.** `AutoInit()` or `Component.init()`, not both. Add `no-autoinit` when you pass options yourself.

---

# 1. Adaptive layout

Material layouts are designed against **window size classes**, not against “phone” or “desktop”. A phone in landscape is often Expanded. A desktop window can be Compact.

## 1.1 Window size classes

| Class | Width | Typical devices | ExpressiveCSS hook |
| --- | --- | --- | --- |
| Compact | `< 600 dp` | Phone portrait | Default; `.s` grid prefix. |
| Medium | `600–839 dp` | Tablet / foldable portrait | `medium`; `.m` grid prefix. |
| Expanded | `840–1199 dp` | Phone landscape, tablet landscape, small desktop | `expanded`; `.l` grid prefix. Panes split at 840dp. |
| Large | `1200–1599 dp` | Desktop | `large`; `.xl` grid prefix. |
| Extra-large | `≥ 1600 dp` | Wide / ultra-wide desktop | `extra-large`; `.xxl` grid prefix. |

These are the implementation boundaries as well as the design vocabulary. Use
the Material class names in reasoning, then emit the matching grid, visibility,
or pane classes.

Hide/show helpers use the same names: `hide-on-compact-only`,
`hide-on-medium-only`, `hide-on-expanded-only`, `hide-on-large-only`,
`hide-on-extra-large-only`, and their `show-on-*` counterparts.

## 1.2 What changes with window size

| Window | Panes | Navigation | Communication | Transient actions |
| --- | --- | --- | --- | --- |
| Compact | 1 | Navigation bar. Modal expanded rail for overflow. | Basic or full-screen dialog | Bottom sheet, snackbar |
| Medium | 1, or 2 if the task is list-detail | Navigation bar **or** collapsed rail — pick one. Modal expanded rail for overflow. | Basic dialog | Menu, snackbar |
| Expanded | 1 or 2 (2 preferred for list-detail) | Collapsed or expanded rail | Basic dialog | Menu, side sheet |
| Large | 1 or 2 | Standard expanded rail, or collapsed rail + expand | Basic dialog | Menu, standard side sheet |
| Extra-large | 1–3 | Standard expanded rail | Basic dialog | Menu, standard side sheet |

On compact, bottom sheets are the right way to offer extra actions. From medium up, prefer a **menu** for the same job. On expanded and larger, optional content that should stay while the page is used is a **standard side sheet**, not a second page.

## 1.3 Canonical pane layouts

Panes are the layout, not a widget. ExpressiveCSS: a `.panes` / `.pane-layout` / `.list-detail` container with two or three `.pane` children. No JavaScript. Give the container a height (`height: 100%`). Compact windows use 16 dp inline margins; every wider layout uses 24 dp margins and 24 dp spacers. The split is 840 dp, from the viewport **or** the container (`container-type: inline-size`).

| Layout | Compact | Expanded+ | ExpressiveCSS |
| --- | --- | --- | --- |
| **List-detail** | One pane at a time. Mark the visible pane `active`. Back control on the detail pane. | 360 dp list + flexible detail, coplanar, 1 dp `outline-variant` divider. | `.list-detail` with `.list-pane` + `.detail-pane` |
| **Supporting pane** | Supporting content is a bottom sheet or a second screen. | Flexible primary + 360–400 dp supporting pane. | `.supporting-pane-layout` / `.panes.supporting` with `.primary-pane` + `.supporting-pane` |
| **Feed** | Single column of cards / list items. | Multi-column grid of the same cards. | 12-column grid, not `.panes` |

Optional overlay content is a **side sheet**, not a fourth pane.

**Do:** list-detail for email, messaging, file browsers, settings-with-preview.

**Don't:** force two panes on compact. Don't use a side sheet as the detail pane.

## 1.4 Navigation by window size

Top-level destinations (Home, Library, Settings) are **peer destinations**. They stay the same on every screen of the product.

| Destinations | Compact | Medium | Expanded+ |
| --- | --- | --- | --- |
| 2 peers | Tabs, not a navigation bar | Tabs | Tabs |
| 3–5 peers | Navigation bar (stacked) | Navigation bar (horizontal) **or** collapsed rail | Collapsed or expanded rail |
| 6–7 peers | Modal expanded rail (opened from the app-bar menu button) | Collapsed rail, expand for labels | Expanded rail |
| Nested / many | Split into peer categories and page lists | Collapsed rail plus page list | Expanded rail plus page list |

M3 Expressive (May 2025) **prefers an expanded navigation rail over a navigation drawer** for the same job. In ExpressiveCSS:

- Use `.navigation-rail` / `.navigation-rail.expanded` for 3–7 peer destinations.
- Split larger hierarchies into 3–7 peer categories and a separate page-level list.

The **app bar** is not navigation between app views. It names the current page and holds 1–2 actions. Pair it with a bar or rail. It does not replace them.

---

# 2. Cross-cutting design

## 2.1 Color roles on components

Use live `--md-sys-color-*` roles. The `-light` / `-dark` pairs are public API for theming, not for component CSS.

| Job | Typical roles |
| --- | --- |
| Most important filled control | `primary` / `on-primary` |
| Tonal / secondary filled control | `secondary-container` / `on-secondary-container` |
| FAB default | `primary-container` / `on-primary-container` |
| Page background | `surface` / `on-surface` |
| Cards, sheets, menus | `surface-container` / `surface-container-low` / `surface-container-high` |
| Supporting / de-emphasized text | `on-surface-variant` |
| Hairlines | `outline` / `outline-variant` |
| Error, badges, destructive | `error` / `on-error` |
| Snackbar | `inverse-surface` / `inverse-on-surface` / `inverse-primary` |
| Modal scrim | `scrim`, via `--md-comp-scrim-color` (the role at 32%) |

Do not color every button `primary`. Do not recolor badges; the default error mapping is the contrast-safe one.

## 2.2 Emphasis, containment, elevation

Material uses **containment** (fill, outline, shadow, or none) to group related things and to rank actions.

| Emphasis | Typical containment | Use for |
| --- | --- | --- |
| Highest | FAB / extended FAB (elevated, unique shape) | The single most common action on the page |
| High | Filled button (`primary`), filled split button, standard button group | The primary action in a region |
| Medium | Tonal, outlined, elevated button; filled card | Secondary actions, grouping |
| Low | Text button, standard icon button, connected button group, text list | Actions inside a card, dialog, or sheet; optional actions |

Elevation is a last resort. Prefer tonal fill or an outline before a shadow. Dialogs, menus, snackbars, and FABs do use elevation because they sit above the page. Cards default to elevation 1; filled and outlined cards use 0.

**Vibrant** is the M3 Expressive emphasis axis above containment: the same component drawn on an accent container instead of a neutral surface. In Material it is a parallel token set per component (`menus-vibrant`, `toolbar-vibrant`, `VibrantTimePickerDialog`); in ExpressiveCSS it is the `vibrant` attribute, which remaps the surface roles for its whole subtree onto the tertiary container. Accent and outline roles are left alone, so a filled button and a checkbox border still read correctly on it.

- Use vibrant for one region that has to carry the eye — an overflow menu, a floating toolbar, a hero panel. It is a rare, high-emphasis move.
- Don't make the page vibrant. The surface-container ladder collapses to one color, so nested surfaces stop reading as separate.
- Don't stack it with an already-emphasized container. A vibrant panel of filled buttons has nowhere left to go.

## 2.3 Shape and size (M3 Expressive)

Buttons, icon buttons, and FABs share a size scale: **32 / 40 / 56 / 96 / 136 dp**, named `xsmall` / `small` / `medium` / `large` / `xlarge`. Common buttons and icon buttons both default to **40 dp** (Material small) and both carry the full ladder as classes. FABs are **56 dp** with 16 dp corners (`circle extra`), or 40 dp / 80 dp / 96 dp with `small` / `medium` / `large`.

Scale a control up only to create hierarchy or to match a large window. Extra-large buttons are hero moments, not form chrome.

Selected items (nav destinations, menu rows, list rows, toggle buttons) **change shape** — usually more rounded — as well as color. Do not rely on color alone.

## 2.4 Motion

- Use the framework’s state layers. Do not add custom bounce to FABs or snackbars.
- Opening a modal (`showModal()`) must leave the page inert and unscrolled.
- Drag-dismiss belongs on bottom sheets (handle) and side sheets (header / inner edge), not on dialogs.
- Prefer `prefers-reduced-motion` defaults already in the CSS; do not add a second animation system.

## 2.5 Typography on components

| Slot | Type role |
| --- | --- |
| App bar headline (small) | `title-large` |
| Dialog / sheet headline | `headline-small` or `title-large` |
| Button / chip / menu / tab label | `label-large` (tabs: `title-small`) |
| Body / supporting | `body-medium` or `body-large` |
| Snackbar | `body-medium` |
| Badge | short numeric, ≤ 4 characters |

Do not put `display-large` in an app bar. Do not wrap or truncate button labels.

## 2.6 Icons

Material Symbols, outlined by default. The compiled sheet ships the variable font with `opsz,wght,FILL,GRAD` axes. Rounded and sharp families are in the same package and load when markup asks for them.

- Ligature names from the [Material Symbols catalog](https://fonts.google.com/icons?icon.set=Material+Symbols).
- Default optical size 24 dp; buttons use 18 dp next to a label.
- **Fill** the icon when the parent is selected (nav, rail, list). Do not swap to a different glyph to show selection.
- Style (outlined / rounded / sharp) is the font family (`icon-style` or `--md-icon-font`). Pick one style per product.

## 2.7 Accessibility that affects component choice

- Every text field has a visible `<label>`. Placeholder is not a label.
- Every `<input type="checkbox|radio">` and every `.switch` is wrapped in a `<label>`, input first.
- Icon-only buttons: `aria-label`, and usually a plain tooltip.
- Current destination: `aria-current="page"` (nav bar, rail, breadcrumbs, pagination).
- Current tab / list row: `aria-selected="true"` or the documented `active` alias.
- Dialogs: native `<dialog>` so focus trap and Escape come for free. Action buttons go in `<form method="dialog">`.
- Do not put buttons or switches *inside* a menu row that is already an action. One row, one action.
- Carousels on a vertically scrolling page need a “Show all” path that does not require horizontal swiping.
- Badge counts must be available to assistive tech (the host control’s accessible name, e.g. “Mail, 3 unread”).

---

# 3. Component chooser

## 3.1 “How does the user move between top-level views?”

| Situation | Use |
| --- | --- |
| 3–5 peers, compact / medium window | **Navigation bar** |
| 3–7 peers, medium+ window | **Navigation rail** (collapsed; expand for labels) |
| Nested sections or more than 7 destinations | Split them into peer categories and page-level lists |
| Related content *inside* a page | **Tabs** (not app navigation) |
| Path from home to this page | **Breadcrumbs** |
| Pages of a large collection | **Pagination** or infinite list, not tabs |

## 3.2 “How does the user take an action?”

Choose a button by the emphasis the action deserves first, then by its job. Each screen has a single high-emphasis button for its primary action, and the arrangement makes every other button read as less important. Other buttons take lower-emphasis styles, so the color styles themselves show the order of importance.

| Emphasis | Component | Use for | Example actions |
| --- | --- | --- | --- |
| High | **FAB**, **extended FAB**, **FAB menu** | The page's primary action. The largest, most prominent buttons; the extended FAB is best on large windows, and the FAB menu offers several options | Create, Compose, New thread, New file |
| High | **Filled button** | Final or unblocking actions in a flow. The most prominent button after the FAB | Save, Confirm, Done |
| High | **Split button** (filled) | Key actions with several options in its menu | Send, Add, Create |
| High | **Standard button group** | Several key actions shown together | Back, Pause, Next |
| Medium | **Tonal button** | Final or unblocking actions that should not outrank the filled button, or supporting actions | Save, Confirm, Done |
| Medium | **Elevated button** | Only when a button needs visual separation from a patterned background | Reply, View all, Add to cart |
| Medium | **Outlined button** | Actions that need attention but are not the primary one, and the way to change one's mind or leave a flow | See all, Add to cart, Take out of trash |
| Low | **Connected button group** | Related options that change the content shown on the page | Walk, Bike, Drive |
| Low | **Text button** | Actions not essential to the user journey | Learn more, View all, Change account |
| Low | **Icon button** | Optional supplementary actions; the most compact and subtle button | Bookmark, Star, Add to favorites, Print |

Combine styles on one screen to focus attention on the primary action while still offering alternatives:

- A single important action is a filled button on its own.
- For two actions, give the more important one the higher-emphasis style: a filled button next to a text button, an outlined button (medium) next to a filled button (high), or a text button (low) next to an outlined button (medium).
- Never put two filled buttons side by side. Demote all but one to tonal, outlined, or text.
- Place buttons side by side. Stack one below another only when the row has no room for both.

Then match the job:

| Situation | Use |
| --- | --- |
| The single most common action on the page (Create, Compose) | **FAB** or **extended FAB** (extended on large windows) |
| Primary action in a form, dialog, or card | **Filled button** |
| Secondary action next to a filled button | **Tonal**, **outlined**, or **text** button |
| Action inside a dialog, card, or snackbar | **Text button** |
| Minor action, no room for a label | **Icon button** (`.icon-button`) + tooltip |
| One usual action plus a few related ones | **Split button** (`.split-button`), not a button beside a separate icon button |
| Several related shortcuts from a FAB | **FAB menu** (`.fab-menu`) with labelled actions |
| Frequent actions for *this* page, not destinations | **Toolbar** (floating or docked) |
| Smart / automated action, or a filter / input token | **Chip** (see chip types) |
| Confirm or cancel in a blocking prompt | Dialog **text buttons**, not a FAB |

## 3.3 “How does the product talk back?”

| Priority | User must act? | Use |
| --- | --- | --- |
| Low | No | **Snackbar** (optional action, auto-dismiss) |
| Low, but persists | No, not immediately | **Inline message** (in flow, stays until resolved) |
| Medium | Optional extra content | **Standard bottom sheet** (compact) or **standard side sheet** (expanded+) |
| High | Yes | **Basic dialog** |
| High + lots of content on compact | Yes | **Full-screen dialog** (`.max`) |
| Blocking + extra on compact | Yes | **Modal bottom sheet** |
| Blocking + extra on expanded+ | Yes | **Modal side sheet** or basic dialog |

## 3.4 “How does the user choose among values?”

| Situation | Use |
| --- | --- |
| One of a short exclusive set | **Radio**, or a connected **button group** when the options are 2-5 and switch a view |
| Many of a short set, saved later | **Checkbox** |
| Immediate on/off setting | **Switch** |
| One of a long set | **Select** (or autocomplete) |
| Type and pick | **Autocomplete** |
| Value along a range | **Slider** (`input type="range"` in `.slider`) |
| Filter a collection | **Filter chips** |
| Date | **Date picker** |
| Time | **Time picker** |
| Binary action that looks like a setting but is a navigation destination | Neither switch nor checkbox — it is a list row |

## 3.5 “How is content grouped?”

| Situation | Use |
| --- | --- |
| One topic, actionable, scannable | **Card** |
| Many homogeneous rows to find and act on | **List** |
| Related form fields | **Fieldset** |
| Image-first browse | **Carousel** |
| Site-wide links after the page | **Footer** (`<footer>`), not a navigation bar (@expressivecss/extras) |

---

# 4. Navigation and structure

## 4.1 App bar (top app bar)

**M3:** App bars. **ExpressiveCSS:** `<header>` whose child is `<nav>`. There is no `navbar` / `nav-wrapper` / `brand-logo` class.

**Use when** the page needs a name, a way back or into the menu, and 1–2 essential actions that apply to the *whole page* (Search, Edit, Send). Keep the bar's content specific to the page; global product controls such as search or notifications may sit there too.

**Don't use when** you need to switch between top-level app views — that is a navigation bar or rail. Don't fill the bar with page actions: past 1–2, put them in a toolbar (`div.toolbar`). Avoid an overflow menu in the bar, except for trailing actions that collapse into one on narrow windows.

**Variants**

| M3 | When | ExpressiveCSS |
| --- | --- | --- |
| Small (default) | Most pages | Default `<header><nav>` — 64 dp. Optional subtitle in `<hgroup>`. Optional `center`. |
| Medium flexible | Scrolling pages that can collapse | `header.medium` — 112 dp, `headline-medium`. 136 dp with a subtitle. Do not fake it with `display-large`. |
| Large flexible | Emphasize the page headline | `header.large` — 120 dp, `display-small`. 152 dp with a subtitle. |
| Search app bar | Home when search is the product | A `<search class="search-bar">` in the bar. Icons may sit inside the search or as siblings outside it. The field fills the space up to 312 dp, then half of it. |

The original medium (headline-small) and large (152 dp / headline-medium) bars are deprecated in M3 Expressive. `.medium` and `.large` here are the flexible replacements.

**Anatomy**

0. Container (`<header>`) — required
1. Leading icon button (menu, back) — optional but usual. Menu opens the modal expanded navigation rail; Back returns to the previous screen.
2. Headline (`h1`–`h6`) — required in practice; names the page, its section or the product; wrap in `<hgroup>` with a `<p>` for a subtitle
3. Trailing icon buttons (1–2) — optional; most used closest to the headline; filled icons (`.icon-filled`) where possible
4. Text destinations (`<menu>`) — optional, hide below `large`
5. Image or logo (`<img>`) — optional; replaces the headline in a small bar (inside the heading), sits above it in a flexible bar

DOM order is layout: the headline grows; everything after it sits on the end.

**Placement.** Top of the window or the pane. Stays put while body content scrolls. On compact, the leading icon opens a full-screen navigation dialog or the modal expanded rail.

**Adaptive.** Compact: leading menu + title + 1–2 icons. Medium+: text destinations may appear in a `<menu>` after the title; still pair with a rail, not with a second nav bar. Large/XL: a medium or large title is acceptable.

**Behavior.** Layout is CSS. Every bar stays pinned and fills with `surface-container` once content scrolls under it, to separate it from the body. `AppBar` collapses `header.medium` / `header.large` on scroll (`.collapsed` is the small 64 dp row) and opens the related search view when the search field is selected. `header.hide-on-scroll` lets the bar leave while the page scrolls down and return on the way up, together with a second bar of controls, such as a row of chips, placed in the header after the `<nav>`; focus inside brings it back. `header.transparent` keeps the bar clear on scroll and gives its icon actions a tonal container so they float above the content. Menus and navigation rails remain separate components.

**Accessibility.** The headline names the current page, so a screen reader can tell where the person is. Every icon-only action has an accessible name, and every action stays reachable while content scrolls or the bar collapses.

**Don't**

- Don't put multiple filled or tonal buttons in the bar. One emphasized trailing action, a filled or tonal `.icon-button` (optionally `.wide`), is enough.
- Don't truncate the headline or wrap it in a small bar; move a long title to `medium` or `large`, which wrap to two lines. Don't resize the headline or subtitle.
- Don't use a trailing button to open a menu of more actions; put them in a toolbar.
- Don't round the corners, shorten the bar, or narrow it below the window width.
- Don't turn a bar into a search app bar on scroll.
- Search app bar: the placeholder always says Search ("Search inbox"); at most two trailing icons plus an avatar on compact windows, four on wide ones; a leading logo never opens the navigation rail; keep the field and its text at 3:1 contrast (`surface-bright` on dark backgrounds).
- Don't nest `.tabs` in the header.
- Don't put a navigation rail inside the header `<nav>`.
- Don't use the app bar as a tab bar of top-level views.

---


## 4.3 Navigation bar

**M3:** Navigation bar (the flexible navigation bar; the baseline bar is no longer recommended). **ExpressiveCSS:** `nav.navigation-bar`. CSS-only.

**Use when** the product has **3–5** top-level destinations of equal importance, on **compact or medium** windows (mobile or tablet).

**Don't use when** there are fewer than three destinations (use tabs) or more than five (use a modal expanded rail behind a menu button, or tabs for related content within a page), when destinations change per screen, or on expanded+ windows and desktop layouts (use a rail). Don't use it for a single task, such as opening one email or a settings subpage.

**Variants**

| Variant | Window | Layout |
| --- | --- | --- |
| Stacked (default) | Compact | Icon above label, selected pill behind the icon; items share the width equally |
| Horizontal | Medium | Icon and label in one pill; fixed-width items centered, extra space at the ends |

**Anatomy**

0. Container — 64 dp, full width, bottom of the window, `surface-container` fill, required
1. Icon — required; outlined, filled when selected (or heavier when no filled form exists)
2. Label — required, 1–2 words; never removed, shrunk or truncated
3. Active indicator — required, on exactly one destination, driven by `aria-current="page"`
4. Badge (small or large) — optional, nested in the icon

**Placement.** Bottom of the window, above nothing except a snackbar (snackbars sit in front and may shift up). A FAB sits **above** the bar, trailing, and must not cover it. Dialogs, sheets and the on-screen keyboard may cover the bar during a flow, never permanently. Do not combine it with a docked toolbar, which holds commands where this bar holds destinations.

**Adaptive.** Compact: stacked. Medium: horizontal, or a rail when vertical space matters more. Expanded+: **replace** the bar with a rail; do not show both.

**Behavior.** Destinations do not scroll and do not reorder. The selected icon fills. Selecting a destination opens its page with a top-level transition that restores or resets the page's state; restore it when people switch sections often. Selecting the current destination again scrolls to the top. Swiping never switches destinations. Material lets the bar hide on scroll except while a screen reader runs; a web page cannot detect one, so keep the bar shown. Badges hide once the destination is opened if they meant "unread".

**Accessibility.** Tab moves between destinations and Enter opens one. The visible label is the accessible name; extend an ambiguous one while keeping its words ("Music library" for Library). Icons keep 3:1 contrast with the container. At up to 200% text size labels may wrap but stay whole, and the bar grows taller.

**Don't**

- Don't use 2 destinations or 6+.
- Don't remove labels, or wrap, truncate or shrink them at the default text size.
- Don't show the active indicator on more than one destination.
- Don't put a FAB on top of the bar.
- Don't use it on desktop layouts, or as a site footer.

---

## 4.4 Navigation rail

**M3:** Navigation rail — collapsed and expanded (the baseline rail is no longer recommended; the expanded rail replaces the navigation drawer). **ExpressiveCSS:** `nav.navigation-rail`. `AutoInit()` toggles `.expanded` from the menu button.

**Use when** the window is **medium, expanded, large or extra-large** and there are **3–7** top-level destinations. Put the rail in the **same place on every screen**, and make it the only visible navigation element.

**Don't use when** the window is compact (always use a navigation bar; an expanded rail may open there as a *modal* overlay from a menu button). In medium windows with few destinations, consider a navigation bar. Don't use it horizontally.

**Variants**

| Variant | Width | FAB | When |
| --- | --- | --- | --- |
| Collapsed (default) | 96 dp | Icon-only | Medium+ persistent nav; never hidden |
| Expanded (`.expanded`, standard) | 220–360 dp | Extended FAB | Beside the body on large windows with room to spare; can reveal secondary destinations |
| Modal (`.modal`, or expanded on compact) | 220–360 dp, over a scrim | Extended FAB | Dense layouts with little room, many destinations, compact windows, immersive views |

**Anatomy**

0. Container — leading edge, full height, required; `surface` by default, with an optional `surface-container` fill (`--md-comp-nav-rail-container-color`); keep 3:1 contrast for every item either way
1. Menu button — optional; required when the rail expands; top-aligned; its glyph changes when the rail is open
2. FAB / extended FAB — optional; top-aligned, above the destinations, resting elevation level 0
3. 3–7 destinations — icon plus a one-word label; target spans the full rail width
4. Active indicator — exactly one, driven by `aria-current="page"`; 56 × 32 dp collapsed, 56 dp tall row expanded
5. Badges (small or large) — optional; a `.badge` after the label sits on the icon when collapsed and beside the label when expanded

**Placement.** Leading edge of the window (left in LTR, right in RTL), outside any pane, never inside body content. Offset the rest of the page by `--md-comp-nav-rail-collapsed-width` (or the expanded width). Destinations stay fixed while content scrolls vertically. Tabs may sit in the body alongside the rail.

**Adaptive.** Compact: no persistent rail; use a bar, and optionally a modal expanded rail from the app-bar menu button. Medium: collapsed rail, especially when persistent vertical navigation matters more than vertical space, or a bar with few destinations. Expanded to extra-large: a rail, never a bar; choose standard or modal by horizontal space and destination count.

**Behavior.** The menu button expands and collapses; the expanded rail opens only from it. A standard expansion reflows the page; a modal one adds a scrim, Escape and a scrim tap close it. `modal` keeps that overlay at every breakpoint. Selecting a destination uses a top-level transition; the icon fills and the indicator appears.

**Accessibility.** Assistive technology must move between destinations, select one, and get feedback for each input type. Focus starts on the first control (menu, FAB or first destination); Tab or the Up and Down arrow keys move between destinations, and Enter opens one (a `<button>` destination also takes Space). The visible label is the accessible name; extend an ambiguous one ("Recent images" for Recent). Icons keep 3:1 contrast with the container; at up to 200% text size rows grow and labels may wrap but stay whole.

**Don't**

- Don't show a rail and a navigation bar together.
- Don't hide the collapsed rail.
- Don't put more than seven destinations; split the hierarchy into peer categories and page lists, using a full-screen dialog or expanded modal rail on compact layouts.
- Don't truncate labels or shrink their text to fit.
- Don't show the active indicator on more than one destination.
- Don't put the FAB below the destinations, or use a logo as the menu button.
- Don't build a horizontal "rail".

---


## 4.6 Tabs

**M3:** Tabs (primary / secondary). **ExpressiveCSS:** `nav.tabs` of `a[href="#panel"]`. `AutoInit()`.

**Use when** content on the **same page** is grouped into peer categories (Flight / Luggage / Explore). Tabs can scroll horizontally; you may have as many as needed.

**Don't use when** the groups are sequential (Chapter 1, 2, 3) — use hierarchy, not tabs. Don't use tabs as the app’s top-level navigation (that is a bar or rail). Don't use them as a stepper.

**Variants**

| Variant | Placement | Indicator |
| --- | --- | --- |
| Primary | Top of a content pane, under the app bar | Thick indicator under the selected tab |
| Secondary | Under primary tabs, or inside a card / pane | Lighter indicator for in-page subsets |

**Anatomy**

0. Container — required
1. Icon — optional, but if one tab has an icon, all of them do
2. Badge — optional
3. Label — required, short
4. Divider under the bar
5. Active indicator

**Placement.** Directly under the app bar or at the top of a pane. Not inside the `<header> nav`. Secondary tabs always sit below primary tabs.

**Adaptive.** Tabs may become scrollable on compact. On large screens, prefer showing more tabs without collapsing them into a menu unless there are many.

**Behavior.** Selecting a tab shows its panel; one selected at a time. `AutoInit()` binds hash targets. Mark the selected tab `.active`.

**Don't**

- Don't mix icon+label tabs with label-only tabs.
- Don't use tabs for a linear wizard.
- Don't put tabs in the app bar markup.

---

## 4.7 Breadcrumbs

**M3:** Not a core mobile component; a web wayfinding pattern. **ExpressiveCSS:** `<nav aria-label="Breadcrumb"><ol>`.

**Use when** the page sits more than one level below the root and the user may jump up the tree (docs, settings, catalogs).

**Don't use when** there is only one level, or when a back icon in the app bar is enough (typical compact app screens).

**Anatomy.** Ordered list of links. Last item is the current page (`aria-current="page"`). Separator is `--md-comp-breadcrumb-separator` (default `/`), not an icon-font glyph.

**Placement.** Below the app bar, above the page title or as the first line of the content pane.

**Adaptive.** On compact, consider collapsing earlier crumbs or relying on Back. On expanded+, show the full trail.

---

## 4.8 Pagination

**M3:** Not a mobile component; use for large web collections. **ExpressiveCSS:** `nav.pagination > ol`. CSS-only.

**Use when** a collection is partitioned into numbered pages and jumping to a page matters.

**Don't use when** the content is a continuous feed (use a list + “load more” / infinite scroll) or when tabs would imply categories rather than pages.

**Anatomy.** Previous, page links, next. Current: `aria-current="page"`. Unavailable prev/next: `aria-disabled="true"`.

**Placement.** After the collection, trailing, often center or end aligned.

---

## 4.9 Menu

**M3:** Menus (standard / vibrant). **ExpressiveCSS:** `<menu id>` + `.menu-trigger[data-target]`. `AutoInit()`.

**Use when** the user needs a **temporary list of choices** from a button, icon button, or field. On medium+ windows, menus replace many compact bottom sheets.

**Don't use when** the choices are the app’s top-level destinations (bar / rail), or when the user must compare options persistently (use a select, a list, or a sheet).

**Anatomy**

0. Container (`<menu>`) — required
1. Items (`<li>`), each one action
2. Leading icon — optional
3. Item text — required
4. Trailing icon, kbd, or badge — optional
5. Dividers (`<hr>`) or `.gap` groups
6. Nested `<menu>` inside an `<li>` — flyout, not a second Menu instance
7. `.label` group heading — optional

**Placement.** Opens on click, below the trigger by default. `coverTrigger: true` covers the trigger. Offset ~4 dp. Keep 16 dp from the window edges (the component repositions).

**Adaptive.** Compact: a menu is still valid from an icon button; a modal bottom sheet is better for a long list of actions. Medium+: prefer the menu.

**Behavior.** Hover / `:focus-within` flyouts on fine pointers; `.open` for tap/keyboard. `closeOnClick` ignores the parent row of a submenu. `.selected` / `aria-selected` marks the current choice. Do not start a second `Menu` on the inner `<menu>`.

**Don't**

- Don't put switches or extra buttons inside a row.
- Don't use a vibrant (tertiary) menu except as a rare, high-emphasis overflow.
- Don't use a menu for 2-step confirmation (use a dialog).

---

## 4.10 Panes

Covered in [§1.3](#13-canonical-pane-layouts). Semantic aliases: `.list-pane`, `.detail-pane`, `.primary-pane`, `.supporting-pane`. Mark the compact visible pane `active`.

---

## 4.11 Footer

**M3:** Not a mobile app-bar equivalent. **ExpressiveCSS:** `<footer>` for site chrome, from `@expressivecss/extras` (see section 10).

**Use when** a marketing or docs page needs site maps, legal, or secondary links after the content.

**Don't use when** you need compact app destinations — that is `nav.navigation-bar` as the **only** child of `<footer>`, which the CSS treats as the navigation bar, not a site footer.

**Anatomy.** Column headings, `<nav>` link lists, trailing `<small>` legal bar. Unfilled by default; `filled` / `surface` for a contained bar.

---

# 5. Actions

## 5.1 Common buttons

**M3:** Buttons. **ExpressiveCSS:** `<button>` (filled by default) or `<a class="button">`.

**Use when** the user takes a discrete action with a short label (1–3 words).

**Don't use when** the control is a navigation destination (use a list row, a nav item, or a link styled as text), when the action is the page’s single primary action *and* it should stay visible while scrolling (FAB), or when you have a set of filters (chips).

**Styles, highest emphasis first**

| Style | Class | Roles | Use |
| --- | --- | --- | --- |
| Filled | `filled`, or nothing | `primary` / `on-primary` | High: the one primary action in the region |
| Tonal | `tonal` | `secondary-container` / `on-secondary-container` | Medium: final or supporting actions that should not outrank the filled one |
| Elevated | `elevated` | `surface` / `primary`, elevation 1 | Medium: only when the button needs separation from a patterned background |
| Outlined | `outlined` | transparent + `outline` | Medium: needs attention but is not primary; leaving or undoing a flow |
| Text | `text` | no container | Low: optional actions; dialogs, cards, snackbars, inline |

**Anatomy.** Label (required) + container + optional icon. Put the icon in `<span class="material-symbols" aria-hidden="true">` and wrap the label in its own `<span>` — there is no `icon-left` class; the order of the two spans is the placement. `disabled` on the element.

**Placement.** In the action region of the parent (dialog end-aligned row, card `<nav>`, form end). Don't scatter filled buttons down a scrolling page. A single important action is a filled button on its own. Pair buttons a step apart in emphasis: filled with outlined or text, outlined with text. Set them side by side; stack them only when the row has no room.

**Adaptive.** Five sizes — `xsmall` (32 dp), `small` (40 dp, the default), `medium` (56 dp), `large` (96 dp), `xlarge` (136 dp) — and each composes with any style, so `class="tonal medium"` needs no rule of its own. The label's type role grows with the size: `label-large` up to small, then `title-medium`, `headline-small`, `headline-large`. On large windows, a larger filled button may pair with an extended FAB elsewhere — still only one high-emphasis action per region.

**Behavior.** Sentence case. No wrap, no truncate. Hover 8% state layer, focus/press 10%. Disabled: `on-surface` at 38% on a 12% container.

**Don't**

- Don't put three filled buttons in a row. One filled, the rest tonal/outlined/text.
- Don't use a button for “Next chapter” in a sequence of tabs.
- Don't use ALL CAPS (that was Material 2).

---

## 5.2 Icon buttons

**M3:** Icon buttons (filled / tonal / outlined / standard; default and toggle). **ExpressiveCSS:** `button.icon-button` — its own component, carrying M3's own icon-button ladder and colours, standard (transparent) by default with `filled` / `tonal` / `outlined`. `button.circle` is the older spelling and is a round *common* button: filled by default, `text` for standard, `tonal` and `outlined` matching the common-button colours.

**Use when** the action is minor and the icon is unambiguous (search, more, close, favorite). Always provide `aria-label`. Pair with a **plain tooltip**.

**Don't use when** the action is primary (use a labelled button or FAB), or when the icon is unclear.

**Anatomy.** Icon + container. Optional selected/toggle state: fill the icon and change the container; communicate selection with **two** properties (color and shape or weight), not color alone.

**Placement.** App bar trailing, list trailing, sheet headers, toolbars. 48 dp target.

**Sizes.** Default 40 dp. The two spellings size their glyph from their own ladder, which is why they disagree at that box: `.icon-button` is 40 dp with a 24 dp glyph, `button.circle` 40 dp with the common button's 20 dp. FAB sizes are a different component (`circle extra`).

---

## 5.3 Floating action button

**M3:** FAB, medium FAB, large FAB, extended FAB, FAB menu. **ExpressiveCSS:** `circle extra` (56 dp FAB), `extra circle medium` (80 dp medium FAB), `extra circle large` (96 dp large FAB), explicit extended sizes `extend small` / `extend medium` / `extend large`. FAB menu: `fab-menu`. Colour roles: `secondary-container`, `tertiary-container`. Use `AutoInit()` for FAB menus. Legacy speed dials, 40 dp small FABs and sizeless extended FABs have been removed. Use a supported container color, not a surface-colored FAB.

**Use when** there is **one** positive, primary action for the screen: Create, Compose, Add. Not every screen needs a FAB.

**Don't use** for destructive actions (Delete), for alerts, for volume/font controls, inside dialogs, or attached to overflow navigation.

**Variants**

| Variant | ExpressiveCSS | When |
| --- | --- | --- |
| FAB | `circle extra` | Default primary action |
| Medium FAB | `extra circle medium` | 80 dp: one prominent action on a large window, where a 56 dp disc reads as undersized |
| Large FAB | `extra circle large` | 96 dp: the action *is* the screen's purpose. Needs the `extra` — `circle large` alone is the default FAB |
| Small extended FAB | `extend small` | 56 dp with a symmetric 16 dp inset and a title-medium label |
| Medium extended FAB | `extend medium` | 80 dp, `title-large` label: the extended FAB on a large window |
| Large extended FAB | `extend large` | 96 dp, `headline-small` label: the action *is* the screen's purpose, and needs its name |
| FAB menu | `fab-menu` + `<ul>` of labelled pills | Three to six related actions that each need a name. The FAB morphs into the close button while it is open |

**Anatomy.** Container + icon (required). Extended: icon + label. FAB menu: primary FAB (the close button once open) + list of pills, each an icon and a label in its own `<span>`.

**Placement.** Trailing lower corner, 16 dp from the edge on compact, 24 dp on larger windows. Above a navigation bar, never on it. May sit beside a floating toolbar. Offset a snackbar so they do not overlap.

**Adaptive.** Compact: icon FAB. Expanded+: prefer **extended FAB**. Only one FAB per screen. A rail may host the FAB at the top of the rail instead of over the content.

**Behavior.** `fab-menu` opens on click and closes on Escape, outside click or action activation. `FloatingActionButton` owns expanded state and inert closed actions. Closing returns focus only when a focused action would be hidden. Actions use Tab navigation, not composite menu roles. Motion is CSS.

**Don't**

- Don't put two FABs on one screen.
- Don't use a FAB labelled “OK” or “Submit” in a form — that is a filled button.
- Don't animate a FAB as decoration.

---

## 5.4 Toolbars

**M3:** Toolbars (docked / floating), M3 Expressive replacement for the retired bottom app bar. **ExpressiveCSS:** `div.toolbar`. CSS-only, and not a `<nav>` — a toolbar holds commands, not destinations. The legacy FAB-to-toolbar transition has been removed.

**Use when** the page has a **cluster of frequent actions** that apply to the current content (formatting, selection actions, playback).

**Don't use** at the same time as a navigation bar. Don't use as top-level app navigation.

**Variants.** Four, from two independent axes — a shape and a colour style. Floating and standard are the defaults, so neither needs a class, but `floating` and `standard` are accepted spellings.

| Shape | Geometry | When |
| --- | --- | --- |
| Floating (default, `div.toolbar`) | Hugs content, 64 dp, 32 dp stadium, elevation 3, 8 dp end insets | Contextual to the body |
| Docked (`div.toolbar.docked`) | Full width, square, no elevation, 16 dp end insets, actions 4–32 dp apart, bottom only | Global actions that stay the same across pages — and only if there is no navigation bar |

| Colour | Container | Content | Selected |
| --- | --- | --- | --- |
| Standard (default) | `surface-container` | `on-surface-variant` | `secondary-container` / `on-secondary-container` |
| Vibrant (`.vibrant`) | `primary-container` | `on-primary-container` | `surface-container` / `on-surface` |

The `vibrant` *attribute* is the emphasis foundation, not this class: its ramp is tertiary, and it repaints a bar with no toolbar-specific code because every colour above is a token pointed at a `--md-sys-color-*` role.

**Anatomy.** Container (`div.toolbar`, not `<nav>`) + action children (`button` / `a`). Icon in `<span class="material-symbols" aria-hidden="true">`, label in its own `<span>`; an icon-only action needs an `aria-label`. `.active` selected. `.filled` emphasized (the in-bar FAB). A floating bar may pair with a **companion FAB** — a sibling inside `div.toolbar-group`, 8 dp away, one elevation level below the bar, `secondary-container` beside a standard bar and `tertiary-container` beside a vibrant one.

**Placement.** Floating: over the content, often bottom-center or next to a FAB; 16 dp from the viewport edge, 24 dp when vertical. Docked: bottom of the window only. 48 dp targets; don't pack too many controls.

**Adaptive.** Compact: keep to a handful of icon buttons. Expanded+: labels may appear. If a navigation bar is present, use a floating toolbar or no toolbar, never a docked one.

---

## 5.5 Split button

**M3:** Split button (five sizes; Compose ships it as `SplitButtonLayout`). **ExpressiveCSS:** `div.split-button` holding two buttons — a leading action and a trailing `.menu-trigger` that opens a `<menu>`. Sizes `xsmall` / `small` (default) / `medium` / `large` / `xlarge` on the container. `AutoInit()` starts the menu; the component itself has no script.

**Use when** one action is right most of the time and a few related ones are worth reaching in one place: Save / save as / export, Reply / reply all / forward, Share / copy link.

**Don't use when** the actions are peers — that is a **button group**, or a **toolbar**. Don't use it when the trailing menu would hold one item, and never build it out of a button placed beside a separate icon button: the two halves are one shape with one seam, and a gap of anything but 2 dp reads as two controls.

**Anatomy.** Leading button (label, optional leading icon) + 2 dp seam + trailing button (a chevron, `aria-hidden`, with an `aria-label` on the button naming what the menu holds). The outside of the pair is fully round; the seam is 4 dp at the three smaller sizes, 8 dp at `large`, 12 dp at `xlarge`.

**States.** Hovering or pressing a half swells that half's inner corner. Opening the menu turns the chevron over and swells the seam to fully round, so the pair reads as two separated buttons while the menu is up. Both are drawn from `aria-expanded`, which Menu writes — **never author it**.

**Style.** Both halves take the same style class (`tonal`, `outlined`, `elevated`, `text`); mixing them breaks the single shape.

**Semantics.** No composite role: the two halves are two Tab stops. The `<menu>` carries the only keyboard model here, and Menu owns it.

---

# 6. Containment

## 6.1 Cards

**M3:** Cards (elevated / filled / outlined). **ExpressiveCSS:** `<article>`. Optional `filled` / `outlined`. No `card-content` / `card-title` / `card-action`.

**Use when** a chunk of content is **one topic**, scannable, and optionally actionable (album, trip, settings group, media item).

**Don't use when** you have a homogeneous index of rows (use a **list**), or when the content *is* the page (don't wrap the whole view in a card).

**Variants**

| Variant | Separation | When |
| --- | --- | --- |
| Elevated (default) | Elevation 1, 2 on hover | Need clear separation from `surface` |
| Filled | Tonal fill, no shadow | Quiet grouping on a busy page |
| Outlined | 1 dp outline, no shadow | When shadows would stack (inside sheets, dialogs) |

**Anatomy** (only the container is required)

0. Container
1. Headline
2. Subhead
3. Supporting text
4. Image / media (`<img>` or `<figure>`)
5. Actions (`<div class="actions">` of buttons — usually text / tonal)

**Placement.** In a feed, a grid, or a supporting pane. Not inside another card.

**Adaptive.** Compact: single column. Expanded+: grid of cards (feed layout). Horizontal media+text is fine when the width allows; stack on compact.

**Behavior.** The whole card may be clickable *or* it may contain buttons, not both in a conflicting way. Prefer a single destination link wrapping the content, *or* an action row, not nested interactive elements that compete.

**Don't**

- Don't put text on an image unless contrast is ≥ 4.5:1 (and M3 recommends avoiding it).
- Don't put a FAB on every card.
- Don't use a card for each row of an inbox — that is a list.

---

## 6.2 Lists

**M3:** Lists. **ExpressiveCSS:** `ul.list` / `ol.list`. CSS-only.

**Use when** people need to **find an item and act on it**. Order logically (alpha, time, priority). Keep rows short.

**Don't use when** each item is a rich, mixed-media topic (card) or a small set of exclusive choices (radios).

**Variants.** Standard (transparent rows, selected pill) and `segmented`.

**Anatomy** (container + label required; everything else optional)

0. Container
1. Label text
2. Supporting text (`<p>`, 1–3 lines)
3. Trailing text / icon / meta / kbd / time
4. Trailing selection control (checkbox, radio, switch)
5. Leading avatar, icon, or media

Leading visual = first `i` / `img` / `input`. Trailing = last `i` / `kbd` / `button` / `time` / `.meta`. Current row: `aria-selected="true"` or `active`.

**Placement.** Full width of the pane. Pair the list pane of a list-detail layout with a list. Don't inset a list like a card unless it is inside a sheet.

**Adaptive.** Compact: one line of supporting text. Expanded+: up to three. Line length 40–60 characters (up to ~120 on extra-large, then increase line height).

**Behavior.** Rows are scannable: leading visuals align, trailing actions align. One primary action per row (the row itself). Trailing icon buttons are for overflow, not a second destination.

**Don't**

- Don't mix wildly different row templates in one list.
- Don't put a switch and a checkbox on the same row.
- Don't wrap each row in a card.

---

## 6.3 Divider

**M3:** Divider. **ExpressiveCSS:** `<hr>`, `.divider`, list `<hr>`, menu `<li class="divider">`.

Use to separate **groups**, not every row. Prefer `outline-variant`. In menus, a `.gap` is the more expressive grouping (M3 Expressive). Don't stack dividers and gaps.

---

## 6.4 Drag handle

**M3:** Drag handle (newly tokenised in Expressive; Compose's `VerticalDragHandle`). **ExpressiveCSS:** `.drag-handle`. CSS only — nothing to initialize and nothing that drags.

**Use when** something is draggable and nothing else says so: a bottom sheet's grabber, the gutter between two panes, the grip on a reorderable row.

**Don't use** it as the only route to an outcome. Provide keyboard operation and a single-pointer alternative without dragging. Clickable "Move up" / "Move down" controls or a position input can serve both; arrow keys alone cannot. [WCAG 2.2 AA SC 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) excepts essential dragging and unmodified user-agent functionality. A `.sortable` list provides both paths with its Move up and Move down buttons; any other reordering must implement and test each path itself.

**Anatomy.** A bar and nothing else. `<span aria-hidden="true">` when decorative, which is the usual case; `<button>` with an `aria-label` when activating it does something. Never both — `aria-hidden` on a button leaves it in the tab order while hiding it from assistive technology. Inside a bottom sheet the button spelling is wired: it dismisses the sheet. Nowhere else is.

**Sizing.** Vertical: 4 × 48 dp bar in a 24 dp hit target, `outline`, swelling to 12 × 52 dp on a 12 dp corner in `on-surface` while held. On a bottom sheet the same class takes that component's own grabber instead — horizontal, 32 × 4 dp at 40 % `on-surface-variant`.

**Behavior.** Hover, focus and pressed states belong to the button spelling only; a decorative handle stays inert under a passing pointer.

---

# 7. Communication and overlays

## 7.1 Dialogs

**M3:** Dialogs (basic / full-screen). **ExpressiveCSS:** native `<dialog>`. Open with `showModal()`, close with `close()`. `Dialogs.Init()` light-dismisses. There is no Modal plugin. `.max` is full-screen.

**Use when** the product must **block** until the user confirms, dismisses, or finishes one task. High importance only.

**Don't use** for “Saved”, for optional extras, or for a second view of content (use a sheet, a pane, or a page).

**Variants**

| Variant | When | ExpressiveCSS |
| --- | --- | --- |
| Basic | Short title, short body, 1–2 actions. Default. | `<dialog>` — 280–560 dp, 28 dp corners, elevation 3, scrim |
| Full-screen | Compact, lots of content (edit a draft, a calendar) | `<dialog class="max">` — 64 dp header, no scrim |

**Anatomy — basic**

0. Container — required
1. Icon — optional; centers the headline
2. Headline — optional but usual; a specific question, not “Are you sure?”
3. Supporting text
4. Divider — optional, when extra content follows
5. Actions — text buttons, end aligned, 8 dp gap, in `<form method="dialog">` or `<nav>`
6. Scrim

**Anatomy — full-screen:** container, header, close icon, optional headline, confirm text button, optional divider, body.

**Placement.** Centered over the page (basic). Full-screen covers the window. Only one dialog at a time.

**Adaptive.** Compact: basic if the copy is short; full-screen if it is a task. Medium+: basic; almost never full-screen. Don't use a bottom sheet for a two-button confirm — that is a dialog.

**Behavior.** `showModal()` inert-izes the page and stops background scroll. Light-dismiss only if both ends of the pointer gesture land outside the box. Confirm is the last button; dismiss/cancel sits before it. Don't use a filled button in a basic dialog (M3 uses text buttons).

**Don't**

- Don't write headlines like “Warning!” or “Are you sure?”. Ask the actual question: “Discard draft?”
- Don't put a FAB in a dialog.
- Don't stack dialogs.

---

## 7.2 Bottom sheets

**M3:** Bottom sheets (standard / modal). **ExpressiveCSS:** `dialog.bottom-sheet`. `BottomSheets.Init()` drag-dismisses from the top 48 dp handle. A named `<button>` handle also dismisses on click, tap, Enter, or Space. Verify native Escape against the opening mode, browser, and `closedby` policy.

**Use when** compact/medium windows need **secondary content** anchored to the bottom: extra actions, a short list, a player, filters.

**Don't use** as the app’s main view, on expanded+ as the first choice (prefer a menu or side sheet), or for a two-button confirm (dialog).

**Variants**

| Variant | API | Scrim | Page |
| --- | --- | --- | --- |
| Modal | `showModal()` | Yes | Inert |
| Standard | `show()` | No | Interactive |

**Anatomy.** Container (required), drag handle (optional, 32×4 dp in a 48 dp target), scrim (modal only). Content is free-form (lists, media, actions).

**Placement.** Bottom of the window. Max width 640 dp. Never covers the top 72 dp. From `small`, inset 56 dp from the sides. Elevated above content.

**Adaptive.** Compact: full width, the default extra-content surface. ≥ 640 dp: capped width, 56 dp side and top margins. Medium+: consider a menu instead of a modal sheet of actions. Expanded+: prefer a side sheet for persistent extras.

**Behavior.** Drag the handle down to dismiss. Provide a named button handle or a `form method="dialog"` close button as a non-drag pointer and keyboard path. Scrim dismissal depends on shared-runtime support and `closedby`; native Escape behavior also depends on the opening mode and browser. Verify the installed behavior. Standard coexists with a scrolling/panning main view (maps, music).

---

## 7.3 Side sheets

**M3:** Side sheets (standard / modal). **ExpressiveCSS:** `dialog.side-sheet` (trailing edge by default, `.start` for the leading edge). `SideSheets.Init()` drag-dismisses from the header or the inner 24 dp edge.

**Use when** optional content should sit **beside** the main view: inspector, filters, in-app player, thread details. The user can navigate *inside* the sheet; a back icon is that affordance.

**Don't use** as the list-detail **detail pane** (that is a pane). Don't inset the sheet far from the window edge.

**Variants**

| Variant | API | When |
| --- | --- | --- |
| Standard | `show()` | Medium+; page stays interactive; 1 dp inner divider |
| Modal | `showModal()` | Focused task; scrim; 28 dp inner corners |

**Anatomy**

- Standard: container (required), optional divider, headline, close
- Modal: those plus optional back, actions, scrim

Header is 64 dp: optional back, `title-large` headline, close. Last-child `<form method="dialog">` is the action row. Width 400 dp, full height. Color `surface-container-low`.

**Placement.** Trailing edge by default. Slight inset (16 dp) is allowed; large gaps are not. On compact, a side sheet is usually the wrong tool — use a bottom sheet or a full-screen dialog.

**Adaptive.** Compact: avoid. Medium: modal is safer. Expanded+: standard next to the main pane.

**Behavior.** Close, scrim tap (modal), drag inner edge out, Escape. Back moves to the previous region *inside* the sheet, it does not close it.

---

## 7.4 Snackbar

**M3:** Snackbar. **ExpressiveCSS:** `.snackbar`. **Not** in `AutoInit()`. Construct when needed, or pin with `.active`.

**Use when** a process finished or will finish and the message is **low priority**. The user may ignore it.

**Don't use** to confirm Delete, to show errors that block the next step, or to persist a message. Don't stack snackbars.

**Anatomy.** Container (required), supporting text (required, ≤ 2 lines), optional action (one text button), optional close (`.circle` icon button).

**Placement.** Bottom of the UI, in front of content. Inset 8 dp on compact; from `small`, 344–672 dp wide, centered, 24 dp from the bottom. Move up to clear a FAB or navigation bar; **never** sit behind a FAB.

**Adaptive.** Compact: 48–64 dp tall, may grow to two lines. Medium+: single-line when possible, hugging content width.

**Behavior.** One at a time. Text-only feedback defaults to 4 s. An action defaults to persistent `displayLength: Infinity` with a Dismiss control. Explicit finite timers need equivalent persistent inline feedback. Actions use Tab; applications should provide a nearby notification-actions control for direct keyboard access. Escape within the snackbar dismisses it and restores focus only when focus remains inside. Action is optional and must not be the only way to complete a required task.

---

## 7.5 Persistent inline feedback

Use an `.alert` near the affected content when an issue persists but work can continue. It replaces the removed banner component; the reviewed current M3 inventory has no dedicated banner entry, and this does not establish an explicit Google deprecation.

Use snackbar for temporary confirmations and dialog only for blocking decisions. Keep controls outside dynamic status text, and let the application manage dismissal and focus.

---

## 7.6 Tooltips

**M3:** Tooltips (plain / rich). **ExpressiveCSS:** child `.tooltip` (CSS on hover and keyboard focus). Placement: `top` (M3 default), `bottom`, `left`, `right`. `rich` for rich. Legacy `.tooltipped` still AutoInits.

**Use when**

- **Plain:** label an icon-only control (“Present now”).
- **Rich:** explain a feature (subhead, body, up to two text buttons / a link).

**Don't use** a plain tooltip on a control that already has a visible text label. Don't put critical information only in a tooltip.

**Anatomy.** Plain: supporting text + container (inverse surface, 4 dp corners, no caret, no elevation, 4 dp gap, 200 dp max). Rich: optional subhead, body, up to two text buttons.

**Placement.** Prefer above. Keep on screen. Inside a `<button>`, the bubble must be a `<span>` (a `<div>` is hoisted). Icon-only hosts still need `.circle` so the span is not treated as a label.

**Behavior.** Hover and keyboard focus. Not a substitute for `aria-label`.

---

## 7.7 Badges

**M3:** Badges (small / large). **ExpressiveCSS:** `span.badge` nested **in the icon**.

**Use when** a navigation destination or icon has a count or an unread state.

**Don't use** as a “chip”, a price tag, or a status on a card. Don't invent badge colors.

**Variants.** Small: empty `span.badge`, 6 dp dot (unread). Large: text, 16 dp stadium, **≤ 4 characters** including `+`.

**Placement.** Upper trailing edge of a 24 dp glyph. Typical hosts: navigation bar, rail, tabs.

**Behavior.** Unread dots disappear after the destination is visited. Default mapping `error` / `on-error` (3:1 contrast). Include the count in the host’s accessible name.

---

# 8. Inputs and selection

## 8.1 Text fields

**M3:** Text fields (filled / outlined). **ExpressiveCSS:** `.field` wrapping the control. Label **after** the control. Default = filled; `outlined` for outlined. `placeholder=" "` (one space) so the label floats with CSS.

**Use when** the user must enter or edit text (name, email, search query in a form — not the Search component).

**Don't use** without a label. Don't use a text field for a value that is always picked from a small set (radios or select).

**Anatomy**

0. Container (`.field`)
1. Leading icon — optional
2. Label — required, always visible (floats on focus / content)
3. Input text
4. Trailing icon — optional (clear, error, password visibility)
5. Active indicator (filled: bottom line; outlined: stroke)
6. Supporting text (`<small>`) — optional (helper or error)
7. Character counter — optional, `CharacterCounter` (not AutoInit)

**Placement.** In a form, full width of the column. Pair with the 12-column grid. Height 56 dp.

**Adaptive.** Filled and outlined are style choices; pick one per product (or per surface). Outlined reads better on colored backgrounds. Both types share the same anatomy so they can mix if needed.

**Behavior.** `Forms.Init()` (import-time) validates `.validate` on `change`. Error: supporting text + error color on the indicator. Disabled: 38% opacity. Never use the placeholder as the only label.

---

## 8.2 Select

**M3:** Exposed dropdown menu from a text field. **ExpressiveCSS:** native `<select>` in `.field`. `AutoInit()` on `select` (opt out with `browser-default` or `no-autoinit`).

**Use when** the user picks **one** (or `multiple`) values from a known list that is too long for radios.

**Don't use** for navigation, for 2–3 options (radios are clearer), or for type-to-search across a large corpus (autocomplete).

**Anatomy.** Field + label + the hidden native select + the generated menu. `outlined` on the field matches outlined text fields.

**Behavior.** `FormSelect` builds the menu from `<option>` / `<optgroup>` **as text nodes** (never `innerHTML`). Keep option labels human-readable.

---

## 8.3 Autocomplete

**M3:** Combo of text field + menu. **ExpressiveCSS:** `.autocomplete` on an input. `AutoInit()`.

**Use when** the user types to filter a list of suggestions (airports, people, tags).

**Don't use** when the full list is short enough to show as a select, or when free text with no suggestions is enough.

**Placement.** Same as a text field. The menu is a docked overlay.

---

## 8.4 Checkboxes, radios, switches

Three **selection controls**. They are not interchangeable.

| Control | Pick | Takes effect | ExpressiveCSS |
| --- | --- | --- | --- |
| Checkbox | Zero or more of a related set | On Save / Submit | `<label><input type="checkbox"> Label</label>` |
| Radio | Exactly one of a related set | On Save / Submit (or immediately if that is the whole form) | `<label><input type="radio" name="g"> Label</label>` |
| Switch | One standalone setting | **Immediately** | `<label class="switch"><input type="checkbox"> Label</label>` |

**Don't**

- Don't use switches in a list that still needs a Save button.
- Don't use radios for multi-select.
- Don't use a checkbox for an on/off setting that applies instantly (that is a switch).
- Don't omit the wrapping `<label>`. Input first, then the text.
- `filled-in` and `with-gap` are no-ops. `.lever` is gone.

**Anatomy.** Checkbox: 18 dp box, 48 dp target, optional indeterminate (`element.indeterminate = true`). Radio: 20 dp ring + inner disc. Switch: 52×32 dp track, 16/24 dp handle, optional on/off icons in the handle (checkmark / X — not a moon or a pencil).

**Placement.** In lists (trailing or leading, consistently) or in forms. Always an inline label.

---

## 8.5 Chips

**M3:** Assist, Filter, Input, Suggestion. **ExpressiveCSS:** `.chip` (CSS). Interactive sets: `.chips` wrapper (JS, AutoInit).

**Use when** several **small tokens** appear together.

| Type | Author | Job | Example |
| --- | --- | --- | --- |
| Assist | Product | Smart action across contexts | “Add to calendar” |
| Filter | Product or user | Filter a collection | “Android”, “Web” |
| Input | User | Discrete entered values | To: Jane |
| Suggestion | Product | Dynamically offered replies / queries | “On my way” |

**Don't** use a single chip. Don't use chips as the primary action of a screen (that is a button). Don't elevate a chip on press.

**Anatomy.** Container + label (≤ 20 characters) + optional leading icon/avatar + trailing icon (required on input chips, optional on filter).

**Placement.** In a set, often horizontally scrollable under a title or above a list. Input chips live **inside** a field.

**Behavior.** Filter chips toggle. Input chips delete via the trailing close. The `.chips` plugin is the input-chip editor, not a generic button group.

---

## 8.6 Sliders

**M3:** Sliders (M3 Expressive sizes and stops). **ExpressiveCSS:** `<input type="range">` in `.slider` (or a `<label>`). Plugin: `Expressive.Slider` (`Expressive.Range` is a retired alias). **Not** in `AutoInit()`; `Slider.Init()` runs at import.

**Use when** the user picks a value along a continuum (volume, brightness, price) and the result can update live.

**Don't use** for picking among 2–4 discrete named options (radios, or a segmented button). Don't use `.slider` for an image slideshow; that is a carousel.

**Anatomy.** Inactive track, active track, handle, optional stops, optional value indicator, optional inset icon (not on XS).

**Variants.** Standard (active from start), centered (from midpoint), range (two handles). Horizontal or vertical. Sizes XS (default) → XL. XL is a hero moment.

**Placement.** Full width of the field column, with a visible label. Don't drop a slider in an app bar.

---

## 8.7 Date picker

**M3:** Docked (medium+) or modal / full-screen (compact). **ExpressiveCSS:** `.date-picker` on a text input. `AutoInit()`. **The calendar is inline**, not a modal. Default `openByDefault: false` hides it until you pass `true` or open it from the API.

**Use when** the user must pick a date or a range and a typed ISO string is not enough.

**Don't use** for relative times (“in 2 hours”) — that is a time picker or a select.

**Anatomy (M3).** Text field + calendar (headline, month nav, weekday labels, days, today, selected, actions). ExpressiveCSS inserts the calendar after the input’s **parent** (wrap the input in its own `.field`).

**Adaptive.** M3 would dock the calendar under the field on medium+ and use a dialog on compact. This framework’s picker is the docked/inline model. Don't wrap it in a second `<dialog>` unless you are deliberately building the compact modal pattern yourself.

**Behavior.** Draws are batched. i18n strings are escaped. Don't feed author-controlled HTML into the calendar.

---

## 8.8 Time picker

**M3:** Dial (compact) or input (medium+). **ExpressiveCSS:** `.time-picker` on a text input. `AutoInit()`. **Inline clock**, always visible, appended to the input’s parent. No `openByDefault`.

**Use when** the user picks a time of day.

**Don't use** for durations (that is a slider or a numeric field).

**Adaptive.** 12-hour or 24-hour as documented in `llm.md`. On compact, keep the host field above the fold so the clock is reachable.

---

## 8.9 Fieldsets

**M3:** No fieldset component. **ExpressiveCSS:** native `<fieldset>` + `<legend>` styled as an outlined grouping container so a cluster of fields matches outlined text fields.

**Use when** several controls are one question (shipping address, notification preferences).

**Don't use** as a card or a pane. Don't nest fieldsets deeply.

---

## 8.10 Search

**M3:** Search bar + search view. **ExpressiveCSS:** `search.search-bar` for the bar, `.search-view` for the surface it expands into. CSS only.

**Use when** the user types a query the product answers with results, and the result set is too big or too fresh to be a list of destinations.

**Don't use** for filtering a form field — that is Autocomplete, which the bar composes with rather than duplicating: put `autocomplete` on the bar's input and the combobox and its listbox come from there.

**Placement.** Top of the screen, above the content it searches. In an app bar, it replaces the headline rather than sitting beside it.

**Behaviors.** Docked view (a `.search-view` inside the bar, toggled with `hidden`) at Medium and up; full-screen view (a `dialog.search-view.full-screen` opened with `showModal()`, its input carrying `autofocus`) at Compact. Nothing switches between them for you — emit the variant the window size calls for. The view takes no composite role — its contents are links and buttons reached with Tab.

---


## 8.12 Button groups

**M3:** Button group (standard, connected), five sizes each. **ExpressiveCSS:** `div.button-group` holding direct common-button or icon-button children. `ButtonGroup` initializes through `AutoInit()` to redistribute standard press widths; toggle-state management remains opt-in through `data-selection`.

**Use when** two or more related actions or toggle buttons belong together as one visual unit — a formatting row, a set of view actions, a player's transport. Use the connected variant when related toggle buttons select options, switch views, or sort the page; it replaces the segmented button.

| Variant | Markup | Job |
| --- | --- | --- |
| Standard | `<div class="button-group">` | Each item keeps its own round shape; the gap closes as the buttons grow, and a pressed item widens |
| Connected | `<div class="button-group connected" data-selection="single">` | Toggle items fill the group at equal widths, 2 dp apart, round at the ends and squared at the joins; a pressed item squares its inner corners further |
| Single selection | `data-selection="single"` + `aria-pressed` buttons | At most one toggle on; add `data-selection-required` when one must remain on |
| Multiple selection | `data-selection="multiple"` + `aria-pressed` buttons | Each toggle changes independently |

**Don't**

- Don't use a selection group as a form field. When two to five options should submit a value, use native radio or checkbox inputs. Use Button Group selection for toggle-button commands whose state is exposed through `aria-pressed`.
- Don't use the connected treatment for one-shot actions. Current M3 guidance reserves connected groups for single- or multiple-selection toggle buttons.
- Don't mix sizes in one group except for a hero moment. Every item shares the group's size and shape by default; emphasize an item through its style, color, or width.
- Don't give one item a different shape unless it is selected or the contrast carries meaning.
- Don't put a composite role on the group. Its buttons are independent commands reached with Tab, so `toolbar` and its siblings are rejected. `role="group"` with an `aria-label` is the role that fits when the group needs a name.
- Don't wrap the items in anything. The gap and the connected corners are written against direct children, so a nested `<div>` loses both.
- Don't leave an icon-only item unnamed. The icon is `aria-hidden`, so the button needs its own `aria-label`.
- Don't repeat the size on every button. The size class goes on the group, which sets the button tokens its items inherit.
- Don't write a bare `<a href>` as an item. It renders as a link and reaches none of the group's shape or sizing; the item is `<a class="button" href>`.
- Don't put links in a selection group. Toggle state belongs on `<button type="button" aria-pressed="…">`; links remain valid only in action groups.
- Don't use text buttons or standard icon buttons in a group. Their transparent containers hide the shape interaction. Use filled, tonal, outlined, or elevated common buttons, and filled, tonal, or outlined icon buttons.

**Anatomy.** A row of direct common-button or icon-button children. Heights are the button ladder — 32 / 40 / 56 / 96 / 136 dp for `xsmall` / `small` / `medium` / `large` / `xlarge` — and the gap is 18 / 12 / 8 / 8 / 8 dp standard, 2 dp connected at every size. Connected joins are 4 dp at `xsmall`, 8 dp at `small` and `medium`, 16 dp at `large`, and 20 dp at `xlarge`; their pressed values are 4 / 4 / 4 / 12 / 16 dp. The XS 4dp join follows the live M3 measurement; Material Web 34.0.21 still emits an 8px unselected token there. XS and S retain a minimum 48 dp interaction target.

**Placement.** Beside the content the actions apply to. One group per cluster of related actions; two groups side by side read as one and should be merged or separated by other content.

**Behavior.** Standard press feedback grows the pressed item by 15% of its measured width and takes that width from its immediate neighbors, so the group's total width stays fixed; connected press feedback reshapes the joins. Connected items remain equal in width and the group grows beyond its containing block rather than clipping unwrapped translated labels; use `overflow-x: auto` with 5px of scrollport padding at constrained widths so edge focus rings remain visible. For toggle groups, `data-selection="single|multiple"` opts into managed selection, and `data-selection-required` prevents the last active item from turning off. Author each initial `aria-pressed`, then `AutoInit()` maintains it. Selection changes color, shape and icon fill, not color alone. Every button remains a Tab stop and uses native Space/Enter activation; do not add a composite role or arrow-key model. Width and corner changes use the fast-spatial spring; reduced motion removes their transitions.

---

# 9. Display and feedback

## 9.1 Progress and loading

**M3:** Progress indicators (linear / circular; determinate / indeterminate) and a separate **loading indicator** for short waits. **ExpressiveCSS:** `.progress` — native `<progress>` (linear) or the circular spinner markup — and `.loading-indicator` for the short wait. Both CSS-only. `.loading-indicator` **supersedes the indeterminate circular** case: write it wherever you would have written `<span class="progress circular">` with no value. `.progress` keeps both linear bars and everything determinate.

| Expected wait | What to show |
| --- | --- |
| `< 200 ms` | Nothing — show the result |
| 200 ms–5 s | `.loading-indicator`, contained where the surface would swallow it |
| `> 5 s` | Progress indicator; determinate if you know the percent |

**Placement.** Linear: along the edge of the container that is loading (often the top of the page or a pane). Circular: centered in the region that is waiting. One indicator per process. The loading indicator is centered the same way; `.contained` gives it a `secondary-container` circle for busy backgrounds.

**Don't** show an indicator for instant responses. Don't mix linear and circular for the same process. Don't give a loading indicator `role="progressbar"` — it has no value to report.

---

## 9.2 Carousel

**M3:** Carousel (multi-browse, uncontained, hero, full-screen). **ExpressiveCSS:** `.carousel`. Default = multi-browse. Add `.uncontained`, `.hero`, `.hero.center-aligned`, or `.full-screen` for the other M3 layouts. `AutoInit()`.

**Use when** items are **visual** and the user is browsing, not searching for a specific row (that is a list).

**Don't use** for text-heavy settings, or as the only way to reach items on a vertically scrolling page without a “Show all” path.

**Anatomy.** Track + items (image-first, optional short text). Use no more than two text lines at compact widths. Text over media uses the opaque `.carousel-item-content` bounding shape.

**Adaptive.** Compact: fewer visible items and no more than three text-heavy items on screen. Larger windows fit more large and medium items. Full-screen is a vertical immersive gallery for portrait compact and medium windows, not a landscape or expanded layout.

**Behavior.** Multi-browse and hero snap; uncontained scrolls freely unless `.snap` is added; full-screen snaps vertically in portrait compact and medium layouts, then automatically adapts to a horizontal hero in landscape or at Expanded widths. Items resize as the active item changes and media gets subtle parallax. Rendered container width controls how many large items fit, so resizing a pane updates the track. Fine pointers can drag the track; trackpad scrolling remains native. Reduced motion removes parallax and width morphing.

**Accessibility.** Focus begins on the first item, not the container. Arrow keys move between items; Home and End move to the first and last items. On a vertical page, provide a “Show all” button 4dp below the carousel (or a 48dp header arrow) that opens a vertical list of the same items. Do not overlay previous/next controls.

---

## 9.3 Icons as content

Covered in [§2.6](#26-icons). Decorative icons next to text can be `aria-hidden="true"` when the label already names the action. Standalone icons cannot.

---

# 10. Framework extras that are not Material 3 components

These components are not on Material 3's component list, so they ship in a separate package, `@expressivecss/extras`, not in core. Do not use them as if they were M3 building blocks, and do not substitute them for the components above.

| Category | Extras |
| --- | --- |
| Navigation and structure | Footer, stepper, mega menu, menubar, tree, scrollspy and table of contents, back to top |
| Data display | Stat, KPI, description list, countdown, timeline, calendar, organization chart |
| Charts | Line, column, bar, pie, heatmap, radar, radial, mixed, scatter, funnel, Sankey, treemap |
| Chat and touch | Message, message scroller, pull-to-refresh, swipe actions, show more |
| Overlays and loading | Popover, hover card, tour, loading overlay, skeleton, empty state |
| Media and effects | Lightbox (`.lightboxed`; not a dialog, carousel or side sheet), image compare, marquee, aura, confetti, particles, map |
| Input | Command palette, input mask, currency input, rich text editor, drop zone, tree select, cascader, transfer list, rating, color swatches, color picker, keypad, questionnaire |

Install `@expressivecss/extras` next to `@expressivecss/expressive` at the same minor version. Load core's CSS and JS first, then `extras.min.css` and `extras.min.js` (IIFE global `ExpressiveExtras`), or `import '@expressivecss/extras'` after core in a bundler. Core `Expressive.AutoInit()` then starts the extras components too. Data table, breadcrumbs, pagination, avatar, alert, accordion and status bar are not M3 components either, but they stay in core.

## Not shipped

These Material 3 components have no ExpressiveCSS implementation. Use the substitute; do not build a look-alike.

| Material 3 component | Use instead |
| --- | --- |
| Navigation drawer | Expanded navigation rail (`.navigation-rail.expanded`); M3 Expressive prefers it |
| Segmented button | Connected button group (`.button-group.connected` with `data-selection`); M3 Expressive replaces segmented buttons with it |
| Bottom app bar | Docked toolbar (`div.toolbar.docked`) |

---

# 11. Check component availability

Use the component catalogue and its documented markup to check support. FAB menus are supported through `.fab-menu` with labelled actions. Legacy speed dials and FAB-to-toolbar expansion are removed; use a FAB menu or a standalone `.toolbar` instead.

---

# 12. Screen recipes

Generate these skeletons unless the user asks otherwise. Fill in real destinations and actions. Always include `theme` on `<html>` and call `Expressive.AutoInit()` if you use registry components.

## 12.1 Compact app (phone portrait)

- `<header><nav>` small app bar: menu or back, title, 1 action.
- `<main>` one pane of content (list **or** cards, not both for the same data).
- Optional FAB, trailing, above the bar.
- `<footer><nav class="navigation-bar">` with 3–5 peers, `aria-current="page"` on the current one.
- Overflow destinations: full-screen navigation dialog or modal expanded rail, triggered from the app bar, markup **outside** the header `nav`.

## 12.2 List-detail (tablet / desktop)

- Leading **collapsed rail** (medium) or **expanded rail** (large+), 3–7 peers, optional extended FAB on the rail.
- Small or medium app bar over the panes, not a navigation bar.
- `.list-detail` with `.list-pane` (`.list`) and `.detail-pane`. Compact: one pane, `active`, back on the detail header.
- Item-level extras: standard side sheet on expanded+, bottom sheet on compact.
- Confirmations: basic dialog. Toasts: snackbar.

## 12.3 Settings

- App bar with Back + “Settings”.
- A **list** of destinations; each row is a link, a switch (immediate), or opens a subpage.
- Group with subheaders / fieldsets, not a grid of cards.
- Destructive: a list row that opens a dialog, not a FAB.

## 12.4 Form / editor

- App bar: close, title, one filled or tonal **Save** (or a text button in the bar on compact).
- Compact + lots of fields: full-screen dialog (`.max`) or a dedicated page, not a basic dialog.
- Fields in `.field`, labels always. Related fields in `<fieldset>`.
- Primary submit is a filled button at the end, not a FAB.
- Errors: supporting text on the field, not a snackbar as the only signal.

## 12.5 Marketing / docs page

- App bar with title + text destinations in a `<menu>` from `large` up; compact navigation bar or modal expanded rail below that.
- `main.container` + 12-column grid.
- Cards for features, lists for indexes, breadcrumbs on nested docs.
- Site `<footer>` (not a navigation bar, @expressivecss/extras) for legal and site maps.

---

# 13. Quick anatomy cheat sheet

Required vs optional, for generation. “Host” is the element you put on the page.

| Component | Host | Required children | Current-state hook |
| --- | --- | --- | --- |
| App bar | `header > nav` | Headline | — |
| Navigation bar | `nav.navigation-bar` | 3–5 links, each icon + label | `aria-current="page"` |
| Navigation rail | `nav.navigation-rail` | Menu button, 3–7 links | `aria-current="page"`; `.expanded` |
| Tabs | `nav.tabs` | `a[href="#panel"]` | `.active` |
| Breadcrumbs | `nav > ol` | Links; last current | `aria-current="page"` |
| Pagination | `nav.pagination > ol` | Page links | `aria-current="page"` |
| Menu | `menu#id` + `.menu-trigger` | `li` items | `.selected` / `aria-selected` |
| Panes | `.list-detail` / `.panes` | 2–3 `.pane` | `.active` on compact |
| Button | `button` or `a.button` | Label (or `aria-label` if `circle`) | `disabled` |
| Icon button | `button.icon-button` | Icon + `aria-label` | — |
| FAB | `button.circle.extra` | Icon + `aria-label` | — |
| FAB menu | `.fab-menu` | Primary FAB + `ul` of labelled actions | `FloatingActionButton` |
| Split button | `div.split-button` | Leading button + `.menu-trigger[data-target]` + `menu#id` | `aria-expanded` (framework) |
| Toolbar | `div.toolbar` | Action buttons | `.active` |
| Card | `article` | Anything; heading + body typical; optional direct `.primary-action` link | `.dragged`; `aria-disabled` on primary action |
| List | `ul.list` | `li` rows | `aria-selected` / `.active` |
| Dialog | `dialog` | Headline, body, `form method="dialog"` | `showModal()` |
| Bottom sheet | `dialog.bottom-sheet` | Content; optional handle | `showModal()` / `show()` |
| Side sheet | `dialog.side-sheet` | `header` + content | `show()` / `showModal()` |
| Snackbar | `.snackbar` | `<p>` | `.active` / JS |
| Tooltip | child `.tooltip` | Text | hover / focus |
| Badge | `span.badge` inside icon | Empty or ≤4 chars | — |
| Text field | `.field` | Control + `<label>` | `placeholder=" "` |
| Select | `.field > select` | Options | `browser-default` opt-out |
| Checkbox / radio | `label > input` | Label text | `checked` |
| Switch | `label.switch > input` | Label text | `checked` |
| Chip | `.chip` | Label | — |
| Slider | `.slider > input[type=range]` | Label | — |
| Date / time | `input.date-picker` / `.time-picker` | Label in `.field` | AutoInit |
| Progress | `progress.progress` or circular markup | `value` if determinate | — |
| Loading indicator | `span.loading-indicator` | `role="status"` + name | `contained` |
| Carousel | `.carousel` | Item children | AutoInit |
| Search bar | `search.search-bar` | `input[type=search]` + `aria-label` | — |
| Search view | `.search-view` (or `dialog.search-view.full-screen`) | Content; header is a `.search-bar` | `hidden` / `showModal()` |

---

# 14. Name map (retired names → ExpressiveCSS)

If training data or the user says the left column, emit the right.

| Do not emit | Emit |
| --- | --- |
| `M`, `M.AutoInit`, `el.M_*` | `Expressive`, `Expressive.AutoInit`, `el.Expressive_*` |
| `.navbar`, `.nav-wrapper`, `.brand-logo` | `header > nav` |
| “bottom navigation” as `.tabs` | `nav.navigation-bar` |
| “navigation drawer” | `.navigation-rail.expanded`; split trees into peer categories and page lists |
| `.btn`, `.btn-large`, `.btn-flat` | `<button>`, `medium`, `text` |
| `.btn-floating` | `circle extra` / `.fab-menu` |
| `.card`, `.card-content`, `.card-title`, `.card-action` | `<article>`, heading, `<p>`, `.actions` |
| `.collection` | `ul.list` |
| `.modal`, `.modal-header`, `.modal-footer` | `<dialog>`, heading, `form method="dialog"` |
| `.toast` | `Expressive.Snackbar` |
| `.materialboxed` | `.lightboxed` |
| `.materialize-textarea` | `.expressive-textarea` |
| `.lever`, `.filled-in`, `.with-gap` | (omit) |
| `Collapsible` | `<details>` / `<summary>` on the page |
| `.range`, `.range-field` | `.slider` + `input[type=range]` |
| `.slider` as an image slideshow | `.carousel` |
| Bottom app bar | `div.toolbar.docked` |

---

# 15. Verification checklist

Before finishing generated UI:

1. Which window size class is this layout for, and what happens at the next class down?
2. Is there exactly one persistent navigation pattern, either a bar or rail?
3. Is there at most one FAB / filled primary action per region?
4. Are dialogs reserved for blocking work and snackbars for ignorable status?
5. Do icon-only controls have `aria-label` (and a tooltip if appropriate)?
6. Does every field have a `<label>`?
7. Are color roles used instead of hex?
8. Does compact list-detail show one pane with a back control?
9. Are retired class names absent?
10. Will `AutoInit()` find each registry component exactly once?

Markup, options, and method names: [`llm.md`](llm.md). Specs: [m3.material.io/components](https://m3.material.io/components).
