# Jinja macros

Server-side macros that render ExpressiveCSS markup for Flask, FastAPI,
Django (with the Jinja backend) or any other Jinja2 app. They write the markup
[llm.md](../../llm.md) documents, so the bundle auto-initializes the result
like hand-written HTML.

## Install

Copy the file into your app. You own the copy, so edit it as you like:

```bash
cp node_modules/@expressivecss/expressive/templates/jinja/expressive.html.jinja templates/
```

Then import the macros you need:

```jinja
{% from "expressive.html.jinja" import dialog, menu, text_field, navigation_rail %}
```

## Macros

| Macro | Renders | Body (`{% call %}`) |
| --- | --- | --- |
| `dialog(id, title, actions, full_screen, attrs)` | `<dialog>` named by its headline, plus an optional `form[method=dialog]` action row | supporting content |
| `bottom_sheet(id, title, actions, expandable, handle_label, attrs)` | `dialog.bottom-sheet`; `expandable` adds the height handle | sheet content |
| `side_sheet(id, title, actions, start, close_label, attrs)` | `dialog.side-sheet` with a header close button | sheet content |
| `menu(id, trigger, items, trigger_attrs, attrs)` | `.menu-trigger` button and its `<menu>` | extra `<li>` rows |
| `tabs(label, items, tablist, secondary, attrs)` | link tabs in a named `<nav>`, or a `role="tablist"` strip | none |
| `text_field(id, label, name, type, value, help, prefix, suffix, outlined, label_above, placeholder, input_attrs, attrs)` | `.field` with input, floating label and linked supporting text | none |
| `select(id, label, options, name, selected, placeholder, multiple, outlined, help, select_attrs, attrs)` | `.field` with a `<select>` that FormSelect enhances | extra `<option>`/`<optgroup>` |
| `checkbox(label, name, value, checked, disabled, input_attrs, attrs)` | `<label>` wrapping a checkbox | none |
| `radio_group(legend, name, options, selected, inline, attrs)` | `<fieldset>` and `<legend>` around the radios | none |
| `switch(label, name, checked, disabled, input_attrs, attrs)` | `label.switch` | none |
| `icon_button(icon, label, href, attrs)` | `.icon-button`, a link when `href` is set; styles and sizes go in `attrs.class` | none |
| `navigation_bar(items, label, horizontal, fixed, attrs)` | `nav.navigation-bar` of destinations | none |
| `navigation_rail(items, label, menu_label, fab, expanded, modal, attrs)` | `nav.navigation-rail` with menu button, optional FAB and badged destinations | none |
| `accordion(items, name, attrs)` | `.accordion` of `<details>`; a shared `name` makes it exclusive | none |
| `button(label, icon, trailing_icon, href, type, icon_only, disabled, attrs)` | common button, or `a.button` when `href` is set; FABs too, with `circle extra` or `extend small` in `attrs.class` | none |
| `breadcrumbs(items, label, attrs)` | named `<nav>` with an `<ol>`; the last item is the current page | none |
| `card(title, subhead, text, image, image_alt, href, actions, level, attrs)` | `<article>` card; `href` makes it one `a.primary-action` link | extra content |
| `alert(message, title, icon, critical, dismiss_label, level, attrs)` | `.alert` with an optional close button | `.alert-actions` buttons |
| `list(items, segmented, label, attrs, actions_label)` | `ul.list` of rows; rows with `href` are links, and rows with `actions` get swipe actions (extras) | extra `<li>` rows |
| `pagination(current, total, url, window, label, prev_label, next_label, attrs, edges)` | `nav.pagination`: previous, the pages around `current`, next; `url` has `{page}` where the number goes, and `edges` keeps the first and last pages in reach | none |
| `chip(label, icon, image, action, remove_label, attrs)` | display chip, assist chip (`action`) or input chip (`remove_label`) | none |
| `filter_chip(id, label, name, value, checked, disabled, icon, input_attrs, attrs)` | `input.chip-input` and its `label.chip` | none |
| `slider(label, name, value, min, max, step, icon, disabled, input_attrs, attrs)` | `.slider` around a named range input | none |
| `progress(label, value, max, circular, attrs)` | native `<progress>` bar or circular spinner; no `value` is indeterminate | none |
| `search_bar(label, name, value, icon, landmark, input_attrs, attrs)` | `search.search-bar`; wrap it in a `<form>` to submit | trailing buttons or a docked `.search-view` |
| `avatar(name, src, initials, icon, decorative, attrs)` | `.avatar` image, initials or icon | none |
| `button_group(label, items, variant, selection, required, connected, attrs)` | named `.button-group`; with `selection`, toggle buttons with `aria-pressed` | none |
| `split_button(id, label, items, menu_label, variant, href, type, attrs)` | `.split-button`: the main action, a `.menu-trigger` and its `<menu>` | none |
| `fab_menu(label, items, icon, close_icon, attrs)` | `.fab-menu`: a FAB and its list of labelled actions | none |
| `range_slider(start_label, end_label, start, end, start_name, end_name, min, max, step, disabled, attrs)` | `.slider` with two range inputs | none |
| `data_table(caption, columns, rows, sort, select_name, select_all_label, select_label, attrs)` | `.data-table` around a `<table>`: sortable headers, numeric columns, optional row checkboxes | none |
| `loading_indicator(label, contained, attrs)` | `.loading-indicator` with `role="status"` | none |
| `empty_state(title, text, icon, image, level, attrs)` | `.empty-state` (extras) | `.empty-state-actions` buttons |
| `stepper(steps, vertical, attrs)` | `ol.stepper` with complete, invalid and current steps (extras) | none |
| `timeline(items, level, attrs)` | `ol.timeline` of events (extras) | none |
| `stats(items, attrs)` | `dl.stats` tiles with optional changes (extras) | none |
| `description_list(items, attrs)` | `dl.description-list` of label and value pairs (extras) | none |
| `textarea(id, label, name, value, help, outlined, textarea_attrs, attrs)` | `.field` with a `textarea.expressive-textarea` that grows with its content | none |
| `app_bar(title, leading, actions, destinations, subtitle, label, level, attrs)` | top app bar: a `<header>` and named `<nav>` with icon actions, title or `<hgroup>`, and text destinations | none |
| `toolbar(items, attrs)` | `.toolbar` of commands; `active` marks the selected one | none |
| `footer(columns, notice, links, id, level, attrs)` | `<footer>` of link columns and sections, and a `<small>` bottom bar (extras) | none |
| `rating(legend, name, value, max, required, star_label, stars_label, attrs)` | `fieldset.rating` of star radios (extras) | none |
| `rating_display(label, value, max, attrs)` | `.rating` stars showing a score, halves included (extras) | none |
| `drop_zone(prompt, name, hint, icon, accept, multiple, required, error, input_attrs, attrs)` | `.drop-zone` around a file input, with the file list and an optional error status (extras) | none |
| `tree(items, label, attrs)` | `ul.tree` of nested `<details>` and links, in a named `<nav>` when `label` is set (extras) | none |
| `popover(id, label, title, text, icon, level, trigger_attrs, attrs)` | a `popovertarget` button and its `.popover` panel (extras) | `.popover-actions` buttons |
| `back_to_top(href, label, icon, attrs)` | `a.back-to-top` FAB link (extras) | none |
| `carousel(label, items, attrs)` | named `.carousel` of image items, linked when an item has `href` | none |
| `image_compare(label, before, before_alt, after, after_alt, value, width, height, attrs)` | `.image-compare`: two images and the named range that moves the divider (extras) | none |
| `show_more(text, label, lines, less_label, attrs)` | `.show-more`: clamped text and the button that opens it (extras) | none |
| `hover_card_trigger(id, label, href, attrs)` | the `a.hover-card-trigger` link, inline in a paragraph (extras) | none |
| `hover_card(id, title, text, level, attrs)` | the `.popover[popover=hint]` card the trigger shows; render it outside the paragraph (extras) | more content |
| `kpi(label, value, change, trend, negative, icon, text, footer, attrs)` | `article.kpi`: a figure, trend chip, supporting text and footer (extras) | a sparkline or progress bar |
| `countdown(value, digits, attrs)` | `.countdown` number, 0-999, padded to `digits` (extras) | none |
| `menubar(label, menus, attrs)` | `.menubar` of menu triggers and their `<menu>`s (extras) | none |
| `table_of_contents(items, label, attrs)` | named `<nav>` with the `.table-of-contents` list Scrollspy highlights (extras) | none |
| `avatar_group(people, more, more_label, size, attrs)` | `.avatar-group` of avatars and a count of the rest | none |
| `card_reveal(id, title, image, trigger_label, image_alt, subhead, level, attrs)` | card with a button over the media that opens an `<aside>` of details | the details |
| `marquee(label, items, attrs)` | `.marquee` with its list and the hidden copy, links out of the tab order (extras) | none |
| `loading_overlay(label, busy, tag, attrs)` | `.loading-overlay` region and its indicator; the page toggles `aria-busy` (extras) | the region's content |
| `calendar(caption, weekdays, weeks, attrs)` | `table.calendar` month of days and events; the page computes the weeks (extras) | none |
| `calendar_week(caption, days, hours, attrs)` | `table.calendar.week` hourly grid, or `.day` for one day, with events placed by start and duration (extras) | none |
| `color_swatches(legend, name, colors, selected, custom_name, custom_label, custom_value, attrs)` | `fieldset.color-swatches` of color radios, plus an optional color input (extras) | none |
| `mega_menu(items, label, level, attrs)` | `nav.mega-menu` of links and popover panels of grouped links (extras) | none |
| `status_bar(items, label, attrs)` | `footer.status-bar`, or a named region when `label` is set, of buttons, links and text | none |
| `transfer_list(name, available, chosen, available_label, chosen_label, add_label, add_all_label, remove_label, remove_all_label, attrs)` | `.transfer-list`: two checkbox lists and the four move buttons (extras) | none |
| `skeleton(lines, avatar, label, attrs)` | a busy row of `.skeleton` shapes and its hidden status (extras) | none |
| `fieldset(legend, help, disabled, attrs)` | `<fieldset>` and `<legend>` around related fields, with optional supporting text | the fields |
| `message(text, header, footer, end, avatar, outlined, attrs)` | `.message`: a bubble with optional avatar, sender header and footer (extras) | footer actions |
| `message_scroller(label, button_label, log, attrs)` | `.message-scroller`: a named, focusable log viewport and its jump-to-latest button (extras) | the messages |
| `keypad(controls, label, delete_label, attrs)` | `.keypad` of digit keys and Backspace for the field named by `controls` (extras) | none |
| `questionnaire(label, questions, back_label, skip_label, next_label, submit_label, attrs)` | `form.questionnaire`: one fieldset per radio, checkbox, text or textarea question, and the navigation buttons (extras) | none |
| `color_picker(label, name, value, attrs)` | `.color-picker` group around a native color input (extras) | none |
| `cascader(id, label, name, options, required, input_attrs, attrs)` | `.field.cascader` with its nested `ul.cascader-options` (extras) | none |
| `tour(id, steps, back_label, next_label, done_label, close_label, level, attrs)` | `.tour` card: one section per step and the step buttons; start it with `data-tour-start` (extras) | none |
| `org_chart(label, people, attrs)` | `ul.org-chart` of nested people cards; people with reports fold in a `<details>` (extras) | none |
| `badge_icon(icon, label, count, attrs)` | Icon as an image with a `.badge`; the label carries the count, and no count draws the small dot | none |
| `drag_handle(label, attrs)` | `.drag-handle`: a named button with a label, decoration without | none |
| `panes(layout, attrs)` | `.panes` layout: list-detail, supporting, equal or three-pane | `pane()` calls, with `drag_handle()` between two panes to resize them |
| `pane(kind, title, level, active, attrs)` | One `.list-pane`, `.detail-pane` (and so on) with an optional header bar | the pane body |
| `pull_to_refresh(label, refresh_label, attrs)` | `.pull-to-refresh` with its loading indicator and refresh button (extras) | the content |
| `command_palette(id, label, commands, search_label, placeholder, empty_text, attrs)` | `dialog.command-palette` of grouped link and button commands with shortcuts (extras) | none |
| `rich_text_editor(id, label, name, value, buttons, textarea_attrs, attrs)` | Label and `.rich-text-editor`: a docked formatting toolbar over the textarea; start it with `RichTextEditor.init()` (extras) | none |
| `map(id, label, markers, controls, labels, attrs)` | `.map` region with marker buttons, their popups and the controls; start it with `MapView.init()` (extras) | none |
| `chart(kind, caption, columns, rows, footer, attrs)` | `figure.{kind}-chart` with its caption and data table, for any of the twelve chart types (extras) | none |
| `search_view(id, label, name, value, back_label, landmark, input_attrs, attrs)` | Full-screen `dialog.search-view` with a back button and an autofocused search bar | results, such as a list |
| `copy_button(label, text, source, icon, icon_only, message, error, attrs)` | Icon or text button that copies `data-copy` text or the `data-copy-for` element's value | none |
| `scroll_area(label, custom, attrs)` | Named, focusable `.scroll-area` region | the content |
| `sortable_list(items, label, up_label, down_label, attrs)` | `ul.list.sortable` rows with a drag handle and Move up and Move down buttons | none |
| `tooltip(id, text, position, attrs)` | `span.tooltip` to put inside the control it describes; point the control's `aria-describedby` at it | none |
| `tooltip_button(icon, label, tip, id, position, attrs)` | Round `button.circle` icon button with a plain tooltip, as the tooltip docs write it | none |
| `rich_tooltip(label, title, text, actions, position, variant, level, attrs)` | Trigger button beside a `.tooltip.rich` with a title, text and actions | none |
| `keyboard(controls, label, rows, numbers, shift_label, delete_label, space_label, enter_label, attrs)` | `.keyboard` of digit and letter rows with Shift, Backspace, Space and Enter for the field named by `controls` (extras) | none |
| `lightbox_image(src, alt, caption, width, height, attrs)` | `img.lightboxed` as a focusable button, with an optional caption (extras) | none |
| `scaffold(title, items, label, menu_label, skip_label, main_id, rail_id, bar, tall_rail, level, attrs)` | `.scaffold` app shell: skip link, app bar whose menu button opens the rail, the rail, `<main>` and an optional navigation bar | the pane's content |
| `badge(text, attrs)` | `span.badge` in the flow, such as a list row's count | none |
| `aura(variant, attrs)` | `.aura` light around one element (extras) | the element |
| `confetti(attrs)` | `canvas.confetti`, hidden from assistive technology (extras) | none |
| `particles(attrs)` | `canvas.particles`, hidden from assistive technology (extras) | none |
| `scrollspy_section(id, tag, attrs)` | `.scrollspy` section that `table_of_contents` highlights (extras) | the content |

The docblock above each macro lists the shape of `items`, `options` and
`actions`.

There is no autocomplete macro. Its suggestions can only be set from script,
so write a text field with the class and pass `data` in `Autocomplete.init()`:
`text_field("city", "City", input_attrs={"class": "autocomplete"})`.
Snackbars are built by script too (`new Expressive.Snackbar()`), so they have
no macro either. A tree select is `select` with
`select_attrs={"data-tree": true}` and a `parent` key on each child option.
Input masks and currency inputs are text fields with a data attribute:
`input_attrs={"data-mask": "(000) 000-0000", "inputmode": "numeric"}` or
`input_attrs={"data-currency": "EUR", "inputmode": "decimal"}`.
Date and time pickers are text fields with a class:
`text_field("due", "Due date", input_attrs={"class": "date-picker"})`, or
`time-picker`. Macros marked (extras) render components from
`@expressivecss/extras`, so load that package too.

- Text arguments are escaped whether autoescape is on or off. To pass HTML,
  wrap it in `markupsafe.Markup`.
- `attrs` dicts add attributes. A `class` key is appended to the component's
  own classes, `true` writes a bare boolean attribute, and `none` or `false`
  leaves the attribute out.
- The macros render markup only. Open dialogs and sheets yourself with
  `showModal()` or `show()`, and load the ExpressiveCSS CSS and JS as usual.

```jinja
<button type="button" onclick="document.getElementById('delete').showModal()">Delete</button>
{% call dialog("delete", "Delete draft?", actions=[
  {"label": "Cancel", "value": "cancel", "variant": "text"},
  {"label": "Delete", "value": "delete"},
]) %}
  <p>The draft is removed for good.</p>
{% endcall %}

{{ tabs("Sections", [
  {"label": "Overview", "href": "/", "icon": "home", "active": true},
  {"label": "Settings", "href": "/settings", "icon": "settings"},
]) }}

{{ text_field("email", "Email", name="email", type="email", help="We never share it",
              input_attrs={"required": true, "autocomplete": "email"}) }}
```

`tests/jinja-macros.test.js` renders every macro with Jinja2 and checks the
output against the `semantics.json` rules. It runs when `python3` has jinja2
installed or `uvx` is available, and is reported as skipped otherwise.
