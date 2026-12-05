# Canonical layouts

Read this when choosing a starting layout for a screen, or when building or reviewing a feed, list-detail, or supporting pane layout. Material's [canonical layout examples](https://m3.material.io/foundations/layout/canonical-examples/overview), last reviewed 2026-11-27, set the design intent. The [panes guide](../../components/panes.md) and the selected component guides define what ExpressiveCSS ships.

## Contents

- Pick an example
- Feed
- List-detail
- Supporting pane, including order, cart and checkout panes
- Custom and layered layouts
- Review checklist

## Pick an example

Canonical layouts show how to fill the scaffold's bar, rail and pane regions for common screens. Each one has a configuration for compact, medium and expanded windows. Start from the closest one and change it, instead of designing the screen from nothing. Material ships them as code for Jetpack Compose and Android Views; on the web, the ExpressiveCSS templates and examples below are the code starting points.

| Example | Use it when | ExpressiveCSS starting point |
| --- | --- | --- |
| Feed | People browse many comparable items, such as news, photos or social posts | Cards in a `.row` grid; the [dashboard guide](../../expressivecss-dashboard/SKILL.md) for metric cards |
| List-detail | Items in a list each open a detail view: inbox and email, files and folder, artist and album, settings and category | `.panes.list-detail`; the [list-detail template](../../assets/templates/layout-list-detail.html) and [example](../../assets/examples/list-detail.html) |
| Supporting pane | Secondary content only makes sense next to the primary content: comments on a document, lessons beside a course, related items beside a video | `.panes.supporting`, or grid spans when the supporting pane must stack |
| Order, cart or checkout | People pick items from a catalog and build a total that ends in Pay, Checkout or Submit: a point-of-sale register, shopping cart, quote builder | `.panes.supporting` with a pinned order footer and a count toggle below 840px; see [Order, cart and checkout panes](#order-cart-and-checkout-panes) |

A parent and its children make a list-detail layout, not a supporting pane. If the secondary content would still make sense on its own page, it is probably a detail view.

## Feed

A feed arranges cards or list items in a grid so people can scan a lot of content quickly. Grids go from one column to many, so a feed works at almost any width.

- Compact: stack items vertically, each filling the pane width.
- Medium: split items across columns. Items can have different widths.
- Expanded, large and extra-large: add columns, and let column width grow.

Use size and position to show relationships: a larger card for the lead story, smaller cards grouped beside it. Reading order follows position, so the source order should match the visual order at every width. Items reflow when the window changes, for example on rotation or entering multi-window mode, so keep the reading order the same as the layout reflows.

In ExpressiveCSS, a feed is a `.row` with one card or list item per column, following the card collection pattern in the [grid reference](../../expressivecss-usage/references/grid.md):

```html
<div class="row g-4">
  <article class="s12 m6 l4 xxl3">…</article>
  <article class="s12 m12 l8 xxl6">Lead story</article>
</div>
```

A wider span such as `.l8` makes a featured card. Horizontal [cards](../../components/cards.md) stack below 600px. Do not reorder cards with CSS to change their visual order; reorder the source instead.

## List-detail

List-detail shows an explorable list beside the selected item's detail. It always has two panes. Depending on the breakpoint they appear together or one at a time.

| Breakpoint | Visible panes |
| --- | --- |
| Compact (0 to 599) | 1 |
| Medium (600 to 839) | 1 (recommended) or 2 |
| Expanded (840+) | 2 |
| Large (1200 to 1599) | 2 |
| Extra-large (1600+) | 2 |

Material pictures compact as a phone in portrait, a closed foldable or a tablet in split screen; medium as an open foldable or a tablet in portrait; and expanded as a phone or tablet in landscape. Use these only to picture who reaches each width; the window width decides the layout.

- Compact: one pane, either the list or the detail.
- Medium: one pane for dense content or deep focus. Two panes help when people browse a collection and switch items often; use a navigation bar or modal rail to leave room for both.
- Expanded and wider: two panes.

ExpressiveCSS `.panes.list-detail` has a 360px list pane and a flexible detail pane. Below 840px it shows one pane: the first by default, or the pane with `active`. The application moves `active` when someone opens an item or goes back. At 840px and up every pane shows and `active` is ignored. A two-pane medium layout therefore needs its own grid layout. The thresholds follow the nearest container with `container-type: inline-size`, so a list-detail inside a narrow column collapses even on a wide window.

### Behavior in one pane and in two

- Back button: only in the single-pane detail view, and return focus to the selected list item when it is used. Hide it under the same condition that shows both panes. The panes collapse by the width of the nearest ancestor with `container-type: inline-size`, or the viewport when there is none. The template's container spans the whole window, so its `.hide-on-expanded-and-up` matches. When the container is narrower than the window, for example beside a navigation rail, hide Back with an `@container (width >= 840px)` rule against that container instead. A viewport helper there hides Back while only one pane shows, leaving no way back to the list.
- Selected state: only in the two-pane list. Mark it with `aria-current` on the item's link, as the template does.
- Visual focus: in two panes, use explicit or implicit grouping so the eye goes to the detail. Separated panes (`.panes.separated`) give each pane its own rounded surface, and the default puts a divider line between the panes; Material counts both as explicit grouping. Implicit grouping relies on space alone.

### When the layout changes

The window can change while someone is using the page: rotating, unfolding, resizing, or entering multi-window mode.

- No item selected: one pane shows the list. Two panes show the list and an empty or placeholder detail, such as an [empty state](../../../expressivecss-extras/components/empty-state.md). For multi-select, keep showing the most recently used pane when the layout drops to one pane.
- Item selected, one pane to two: show both, with the selected item's detail visible.
- Item selected, two panes to one: usually show the detail, with its header and back button. If selection does not navigate, as in multi-select, show the list with the item still selected. If the single-pane layout was showing the list before, return to the list.
- On a foldable, the same rules apply: opening it with no selection shows the list and an empty detail, opening it with a selection shows that item's detail, and closing it with a selection shows the detail in the single pane.

Save state between detail views. Keep read and unread status, and keep each detail view's scroll position when people move to another item and back. ExpressiveCSS does not store this; the application does.

## Supporting pane

A supporting pane layout has a focus pane with the main content, about two thirds of the space, and a supporting pane for the rest. Use it for productivity tools, document editing with comments, and media browsing.

| Breakpoint | Supporting pane placement | Supporting pane width |
| --- | --- | --- |
| Compact or medium | Below the focus pane | Flexible |
| Expanded and wider | Leading or trailing side | Fixed, 360px |

- Compact: put the supporting pane below the focus pane. A [bottom sheet](../../components/bottom-sheet.md) can hold supporting content and keep attention on the focus pane.
- Medium: put the supporting pane below the focus pane.
- Expanded: put the supporting pane on the leading or trailing side of the focus pane.

`.panes.supporting` puts a flexible primary pane first and a fixed 360px supporting pane after it; `start` puts the supporting pane first. Below 840px it shows one pane at a time instead of stacking, so supporting content is hidden unless the application switches `active`. When the supporting content must stay visible below the focus pane, which is Material's guidance, build the layout with grid spans:

```html
<div class="row">
  <section class="s12 l8" aria-labelledby="doc-title">…</section>
  <aside class="s12 l4" aria-labelledby="comments-title">…</aside>
</div>
```

This stacks on compact and medium and becomes an 8/4 split, close to two thirds, from 840px. Keep the focus content first in the source so it is read first.

The 8/4 split is flexible, while Material fixes the supporting pane at 360px from expanded, which `.panes.supporting` matches but without stacking. When both matter, keep the same markup and add a small grid rule from 840px in the application stylesheet:

```css
@media (min-width: 840px) {
  .doc-layout { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 24px; }
}
```

Put the class on a wrapper that holds the `<section>` and `<aside>` without `.row` or spans; below 840px they stack in source order.

### Order, cart and checkout panes

Use this variant when the supporting pane holds the outcome of the task: a running total, an order ticket, a cart, an invoice, or the action that completes the task, such as Pay, Checkout or Submit. Point-of-sale registers, shopping carts and quote builders all have this shape: people pick items from a catalog in the focus pane and build the result in the supporting pane. Here the total and the completing action must be reachable at every width, so build it as follows instead of stacking:

1. **Layout.** Use `.panes.supporting` and make the order the `supporting-pane`. Set `--md-comp-pane-supporting-width` on the container when the order needs more than 360px.
2. **Pinned footer.** Give the order pane the [pane anatomy](../../components/panes.md): a direct `header`, a direct `section` for the lines, and a direct `footer` that holds the totals and the completing action. Only the `section` scrolls. Do not let the whole pane scroll, because a long order then pushes Pay out of view.
3. **Below 840px.** The panes show one at a time. Add a control that stays visible with the catalog, such as a button in the app bar or the catalog pane header that shows the item count ("Ticket (3)"). It moves `active` to the order pane, and a Back button in the order pane header moves it back. Move focus along with `active`. Do not stack the order below a long catalog: the person would scroll past every item to reach the total.
4. **Catalog items.** When people pick items repeatedly, make each whole item one target: a `.list` of `<button>` rows, where the name and supporting text come first and the price is the trailing `.meta`. Do not use a card with a small separate Add button. A directly actionable card needs a link (`a.primary-action[href]`), and adding an item is a command, not navigation.

```html
<main class="panes supporting">
  <section class="primary-pane" aria-labelledby="menu-title">
    <header>
      <h2 id="menu-title">Menu</h2>
      <button type="button" id="show-order" class="tonal hide-on-expanded-and-up">Ticket (0)</button>
    </header>
    <ul class="list" aria-label="Starters">
      <li><button type="button" data-add="burrata">Burrata<p>Heirloom tomato, basil oil</p><span class="meta">$14.00</span></button></li>
    </ul>
  </section>
  <section class="supporting-pane" aria-labelledby="order-title">
    <header>
      <button type="button" id="back-to-menu" class="hide-on-expanded-and-up" aria-label="Back to menu"><span class="material-symbols" aria-hidden="true">arrow_back</span></button>
      <h2 id="order-title">Order #1047</h2>
    </header>
    <section><ul class="list">…</ul></section>
    <footer>…totals… <button type="button">Pay $0.00</button></footer>
  </section>
</main>
```

`.hide-on-expanded-and-up` hides the toggle and the Back button from 840px, where both panes show; see the [helpers reference](../../expressivecss-usage/references/helpers.md). In the review, add enough lines to overflow the order at 1280×800 and confirm the completing action stays visible. At 390px, confirm the count control reaches the order in one tap.

## Custom and layered layouts

Build custom layouts on top of a canonical layout or by combining scaffold regions; the [scaffold reference](../../expressivecss-design/references/scaffold.md) covers the regions and adaptations.

To focus people on one task, layer a pane above the content. Material calls this the levitate strategy. Examples are reviewing a shopping basket, responding to comments, or creating a calendar event. In ExpressiveCSS, a layered pane is a [side sheet](../../components/side-sheet.md), [bottom sheet](../../components/bottom-sheet.md) or [dialog](../../components/dialogs.md). Choose modal or standard from the task, and follow that component's focus, dismissal and background rules.

## Review checklist

- The screen starts from the canonical layout that matches its content relationship: a feed, a parent-child list-detail, or primary content with supporting content.
- Feed items keep the same source and visual order at every width.
- List-detail shows a back button only in one pane and a selected state only in two, and focus returns to the selected item after going back.
- Crossing 840px with and without a selected item shows the views described above, and read state and scroll position survive.
- Supporting content stays reachable on compact and medium, either stacked below the focus pane or in a bottom sheet, and sits beside the focus pane from expanded, ideally at a fixed 360px.
- A layered pane follows its component's focus and dismissal contract.
