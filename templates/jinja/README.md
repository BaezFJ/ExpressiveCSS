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

The docblock above each macro lists the shape of `items`, `options` and
`actions`.

There is no autocomplete macro. Its suggestions can only be set from script,
so write a text field with the class and pass `data` in `Autocomplete.init()`:
`text_field("city", "City", input_attrs={"class": "autocomplete"})`.
Snackbars are built by script too (`new Expressive.Snackbar()`), so they have
no macro either.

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
