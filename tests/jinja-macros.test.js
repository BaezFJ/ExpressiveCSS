// Renders every macro in templates/jinja with real Jinja2, autoescape on and
// off, and runs the markup through the semantics.json rules.
//
// Needs a Python with jinja2 (python3, or uv's uvx). -P keeps the working
// directory off sys.path; -I would also drop the user site, where CI's
// `pip install --user` puts jinja2. Without one the test is
// reported as skipped locally, and fails in CI, which installs jinja2.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { enforcedRules, violations } from '../scripts/semantics-rules.mjs';

const dir = fileURLToPath(new URL('../templates/jinja/', import.meta.url));
const data = JSON.parse(readFileSync(new URL('../semantics.json', import.meta.url), 'utf8'));

const RENDER = `
import json, sys, jinja2
source = sys.stdin.read()
print(json.dumps([
    jinja2.Environment(loader=jinja2.FileSystemLoader(sys.argv[1]), autoescape=auto).from_string(source).render()
    for auto in (True, False)
]))
`;

const python = [['python3', []], ['uvx', ['--with', 'jinja2', 'python']]].find(
  ([cmd, pre]) => spawnSync(cmd, [...pre, '-P', '-c', 'import jinja2'], { timeout: 60_000 }).status === 0
);

const DEMO = `{% from "expressive.html.jinja" import dialog, bottom_sheet, side_sheet, menu, tabs, text_field, select, checkbox, radio_group, switch, icon_button, navigation_bar, navigation_rail, accordion, button, breadcrumbs, card, alert, list, pagination, chip, filter_chip, slider, progress, search_bar, avatar, button_group, split_button, fab_menu, range_slider, data_table, loading_indicator, empty_state, stepper, timeline, stats, description_list, textarea, app_bar, toolbar, footer, rating, rating_display, drop_zone, tree, popover, back_to_top, carousel, image_compare, show_more, hover_card_trigger, hover_card, kpi, countdown, menubar, table_of_contents, avatar_group, card_reveal, marquee, loading_overlay, calendar, color_swatches, mega_menu, status_bar, transfer_list, skeleton, fieldset, message, message_scroller, keypad, questionnaire, color_picker, cascader, tour, org_chart, badge_icon, drag_handle, panes, pane, pull_to_refresh, command_palette, rich_text_editor, map, chart, search_view, copy_button, scroll_area, sortable_list, tooltip, tooltip_button, rich_tooltip, keyboard, lightbox_image, scaffold, badge, aura, confetti, particles, scrollspy_section, calendar_week %}
{{ checkbox("Red", name="colour", value="red", checked=true) }}
{{ radio_group("Size", "size", [{"value": 1, "label": "Small"}, {"value": 12, "label": "Large", "disabled": true}], selected=12, inline=true) }}
{{ switch("Wi-Fi", name="wifi", checked=true) }}
{{ icon_button("add", "Add", attrs={"class": "tonal large"}) }}
{{ icon_button("inbox", "Inbox", href="/inbox") }}
{{ navigation_bar([{"label": "Home", "href": "/", "icon": "home", "current": true}, {"label": "Browse", "href": "/browse", "icon": "explore"}, {"label": "Library", "href": "/library", "icon": "library_music", "aria_label": "Music library"}], horizontal=true) }}
{{ navigation_rail([{"label": "Home", "href": "/", "icon": "home", "current": true}, {"label": "Inbox", "href": "/inbox", "icon": "inbox", "badge": 3, "aria_label": "Inbox, 3 unread"}], label="Sections", fab={"label": "Compose", "icon": "edit", "href": "/compose"}, expanded=true) }}
{{ accordion([{"summary": "Plan?", "content": "Yes <now>.", "open": true}, {"summary": "Privacy", "icon": "lock", "content": "<ul><li>One</li></ul>" | safe}], name="faq") }}
{% call dialog("d1", "Use <location>?", actions=[{"label": "Disagree", "value": "no", "variant": "text"}, {"label": "Agree", "value": "yes"}]) %}<p>Body</p>{% endcall %}
{{ dialog("d2", "Full", full_screen=true, attrs={"class": "x", "closedby": "none"}) }}
{{ bottom_sheet("b1", "Filters", expandable=true, actions=[{"label": "Done", "variant": "text"}]) }}
{{ bottom_sheet("b2", "Open file") }}
{% call side_sheet("s1", "Headline", start=true) %}…{% endcall %}
{{ menu("m1", "Drop me", items=[{"label": "One"}, {"divider": true}, {"label": "Cloud", "icon": "cloud", "disabled": true}]) }}
{{ tabs("Travel", [{"label": "Flight", "href": "#flight", "icon": "flight"}, {"label": "Hotel", "href": "#hotel", "active": true}]) }}
{{ tabs("Trip", [{"label": "Flight", "panel": "flight", "active": true}, {"label": "Hotel", "panel": "hotel"}], tablist=true, secondary=true) }}
{{ text_field("email", "Email", name="email", type="email", help="We never share it", prefix="mail", input_attrs={"required": true, "autocomplete": "email"}) }}
{{ text_field("co", "Company", label_above=true, outlined=true) }}
{{ select("fruit", "Fruit", options=[{"value": 1, "label": "One"}, {"value": 12, "label": "Twelve"}], selected=12, placeholder="Choose") }}
{{ select("many", "Many", options=[{"value": "a", "label": "A"}, {"value": "b", "label": "B"}], selected=["b"], multiple=true, help="Pick any") }}
{{ select("plain", "Plain", options=[{"value": "a", "label": "A"}], placeholder="Choose", select_attrs={"class": "browser-default"}) }}
{{ button("Create", icon="add") }}
{{ button("Send", trailing_icon="send", type="submit", attrs={"class": "tonal medium"}) }}
{{ button("Add", icon="add", icon_only=true, attrs={"class": "circle extra"}) }}
{{ button("Gone", href="/gone", disabled=true) }}
{{ breadcrumbs([{"label": "Home", "href": "/"}, {"label": "Data & <more>", "href": "/data"}]) }}
{% call card("Weekend", subhead="Three days", text="Trails.", image="m.jpg", actions=[{"label": "Share", "variant": "text"}, {"label": "View", "href": "/trip", "variant": "tonal"}], attrs={"class": "outlined"}) %}<p>Extra</p>{% endcall %}
{{ card("Reservation", text="Open it.", href="/r/42", actions=[{"label": "Ignored"}], level=2) }}
{{ alert("Trial ends soon.", icon="info") }}
{% call alert("Card declined.", title="Payment failed", icon="error", critical=true, dismiss_label="Dismiss") %}{{ button("Retry", attrs={"class": "text"}) }}{% endcall %}
{{ list([{"label": "Inbox", "icon": "inbox", "meta": "3"}, {"label": "Starred", "selected": true, "supporting": "Important"}, {"label": "Sent", "href": "/sent", "icon": "send", "selected": true, "trailing": "chevron_right"}], label="Folders", segmented=true) }}
{{ pagination(1, 5) }}
{{ pagination(7, 20, url="/items?p={page}&sort=new", attrs={"class": "nowrap"}) }}
{{ chip("Info", attrs={"class": "outlined"}) }}
{{ chip("Jane", image="jane.jpg") }}
{{ chip("Add to calendar", icon="event", action=true) }}
{{ chip("Tag", remove_label="Remove Tag") }}
{{ filter_chip("f-flights", "Flights", name="kind", value="flights", checked=true) }}
{{ slider("Volume", name="vol", value=0, icon="volume_up", attrs={"class": "m"}) }}
{{ progress("Upload", value=70) }}
{{ progress("Loading", circular=true, attrs={"class": "small"}) }}
{{ progress("Sync", value=3, max=4, circular=true) }}
{% call search_bar("Search recipes") %}{{ icon_button("tune", "Filters") }}{% endcall %}
{{ avatar("Ada Lovelace", src="ada.jpg") }}
{{ avatar("Grace Hopper", initials="GH", attrs={"class": "small"}) }}
{{ avatar("Guest", decorative=true) }}
{{ button_group("Text formatting", [{"label": "Bold", "icon": "format_bold", "pressed": true}, {"label": "Italic", "icon": "format_italic"}], selection="multiple") }}
{{ button_group("Text alignment", [{"label": "Align left", "icon": "format_align_left", "icon_only": true, "pressed": true}, {"label": "Align center", "icon": "format_align_center", "icon_only": true}], selection="single", required=true, connected=true) }}
{{ button_group("Text style", [{"label": "One"}, {"label": "Docs", "href": "/docs"}], variant="outlined", attrs={"class": "medium"}) }}
{{ split_button("save-menu", "Save", [{"label": "Save a copy"}, {"label": "Save as template"}], "More save options") }}
{{ split_button("reply-menu", "Reply", [{"label": "Reply all"}], "More reply options", variant="tonal", type="submit", attrs={"class": "medium"}) }}
{{ fab_menu("Create", [{"label": "Compose", "icon": "mode_edit"}, {"label": "Photo", "icon": "image", "href": "/photo"}], attrs={"class": "secondary-container"}) }}
{{ range_slider("Minimum price", "Maximum price", start=0, end=75, start_name="lo", end_name="hi", step=5) }}
{{ data_table("Orders", [{"key": "customer", "label": "Customer", "sortable": true, "sort": "ascending"}, {"key": "status", "label": "Status"}, {"key": "total", "label": "Total", "numeric": true, "sortable": true}], [{"id": 1, "customer": "Alvin <A>", "status": "Shipped", "total": "$87.00", "selected": true}, {"id": 2, "customer": "Shannon", "status": "Pending", "total": "$9.99"}], sort=true, select_name="order", attrs={"class": "dense"}) }}
{{ loading_indicator("Loading photos", contained=true) }}
{% call empty_state("No messages yet", text="Messages show up here.", icon="inbox") %}{{ button("New message", attrs={"class": "filled"}) }}{% endcall %}
{{ stepper([{"label": "Cart", "href": "/cart", "complete": true}, {"label": "Shipping", "supporting": "Address", "current": true}, {"label": "Payment", "invalid": true}, {"label": "Review"}]) }}
{{ stepper([{"label": "Profile", "current": true, "content": "Add a photo."}], vertical=true) }}
{{ timeline([{"title": "Order placed", "time": "9:12 AM", "datetime": "2026-10-06T09:12", "text": "Two items."}, {"title": "Ada commented", "icon": "chat"}]) }}
{{ stats([{"label": "Revenue", "value": "$48.2k", "change": "+12% from last month", "trend": "up"}, {"label": "Churn", "value": "3.1%", "change": "+0.4 points", "trend": "up", "negative": true}]) }}
{{ description_list([{"label": "Status", "value": "Shipped"}, {"label": "Phones", "value": ["555-1234", "555-9876"]}]) }}
{{ textarea("bio", "Bio", name="bio", value="Hi <there>", help="Short", textarea_attrs={"required": true}) }}
{{ app_bar("Inbox", leading={"icon": "menu", "label": "Menu"}, actions=[{"icon": "search", "label": "Search"}, {"icon": "settings", "label": "Settings", "href": "/settings"}]) }}
{{ app_bar("Docs", subtitle="v1", destinations=[{"label": "Sass", "href": "/sass"}, {"label": "JS", "href": "/js", "active": true}], label="Docs", attrs={"class": "medium center"}) }}
{{ toolbar([{"label": "Undo", "icon": "undo", "icon_only": true}, {"label": "Bold", "icon": "format_bold", "icon_only": true, "active": true}, {"label": "Edit", "icon": "edit"}, {"label": "Help", "href": "/help", "disabled": true}], attrs={"class": "docked"}) }}
{{ footer([{"title": "Product", "text": "About us."}, {"title": "Links", "links": [{"label": "About", "href": "/about"}]}], notice="© 2026 Acme", links=[{"label": "Privacy", "href": "/privacy"}]) }}
{{ rating("Rate this recipe", "score", value="3", required=true) }}
{{ rating_display("Rated 4.5 out of 5", 4.5) }}
{{ rating_display("Rated 7 out of 10", 7, max=10) }}
{{ drop_zone("Drop files here or browse", name="docs", hint="PDF or PNG files", accept=".pdf,.png", multiple=true, error="", input_attrs={"data-validate-types": true}) }}
{{ tree([{"label": "src", "open": true, "children": [{"label": "index.ts", "href": "/src/index.ts", "current": true}, {"label": "components", "children": [{"label": "menu.ts", "href": "/m"}]}]}, {"label": "notes"}], label="Files") }}
{% call popover("storage-help", "About storage", title="Storage", text="Trash counts.", icon="info") %}{{ button("Empty trash", attrs={"class": "text"}) }}{% endcall %}
{{ popover("p2", "Details", text="More.", attrs={"class": "top"}) }}
{{ back_to_top() }}
{{ select("place", "Place", options=[{"value": "europe", "label": "Europe", "disabled": true}, {"value": "paris", "label": "Paris", "parent": "europe"}], selected="paris", select_attrs={"data-tree": true}) }}
{{ carousel("Featured landscapes", [{"image": "lake.jpg", "alt": "Mountain lake", "href": "/lake", "text": "Mountain lake"}, {"image": "forest.jpg", "alt": "Forest path"}], attrs={"class": "hero"}) }}
{{ image_compare("Compare before and after", "before.jpg", "Before: faded", "after.jpg", "After: restored", width=800, height=500) }}
{{ show_more("A long <description>.", lines=2, less_label="Show fewer") }}
<p>Written by {{ hover_card_trigger("ada-card", "Ada Lovelace", "/people/ada") }}.</p>
{% call hover_card("ada-card", title="Ada Lovelace", text="Mathematician.") %}<p><a href="/people/ada/articles">All articles</a></p>{% endcall %}
{% call kpi("Revenue", "$48,200", change="+12.5%", trend="up", icon="payments", footer="Compared with $42,800", attrs={"class": "outlined"}) %}<progress class="progress" value="70" max="100" aria-label="Goal"></progress>{% endcall %}
{{ kpi("Churn", "3.1%", change="+0.4 points", trend="up", negative=true, text="Higher than usual.") }}
<p role="timer">{{ countdown(9, digits=2) }}:{{ countdown(1200) }}</p>
{{ menubar("Editor", [{"id": "file-menu", "label": "File", "items": [{"label": "New"}]}, {"id": "edit-menu", "label": "Edit", "items": [{"label": "Undo"}]}]) }}
{{ table_of_contents([{"id": "intro", "label": "Introduction"}, {"id": "setup", "label": "Setup"}]) }}
{{ avatar_group([{"name": "Ada Lovelace", "src": "ada.jpg"}, {"name": "Grace Hopper", "initials": "GH"}], more=3) }}
{% call card_reveal("ana-contact", "Ana Russo", "ana.jpg", "Toggle contact details", image_alt="Portrait of Ana Russo", subhead="Sibling", attrs={"class": "filled"}) %}<p>Call (650) 555-1234</p>{% endcall %}
{{ marquee("Customers", [{"image": "launchpad.svg", "alt": "Launchpad"}, {"image": "greenleaf.svg", "alt": "Greenleaf", "href": "/customers/greenleaf"}], attrs={"class": "fade"}) }}
{% call loading_overlay("Saving", tag="form", attrs={"method": "post"}) %}{{ text_field("oname", "Name") }}{% endcall %}
{{ loading_overlay(busy=true, tag="script") }}
{{ calendar("October 2026", [{"label": "Sun", "name": "Sunday"}, {"label": "Mon", "name": "Monday"}], [[{"date": "2026-09-27", "label": 27, "outside": true}, {"date": "2026-10-15", "label": 15, "today": true, "events": [{"label": "Standup", "href": "/events/standup"}, {"label": "Lunch"}]}]]) }}
{{ color_swatches("Label color", "label-color", [{"value": "#6750a4", "label": "Purple"}, {"value": "#386a20", "label": "Green"}], selected="#386a20", custom_name="label-color-custom", custom_value="#ff8800") }}
{{ mega_menu([{"label": "Home", "href": "/", "current": true}, {"label": "Products", "id": "products", "sections": [{"title": "Build", "links": [{"label": "Editor", "href": "/editor", "description": "Write and preview"}]}]}], label="Site") }}
{{ status_bar([{"icon": "terminal", "label": "Remote: SSH devbox", "action": true}, {"icon": "fork_right", "text": "master", "label": "Branch master, switch branch", "action": true}, {"icon": "error", "text": "0", "label": "0 errors", "href": "#problems"}, {"text": "Ln 42, Col 7", "status": true}, {"text": "UTF-8", "low": true}, {"icon": "notifications", "label": "Notifications", "action": true, "end": true}], label="Editor status") }}
{{ transfer_list("toppings", [{"value": "olives", "label": "Olives"}, {"value": "peppers", "label": "Peppers", "disabled": true}], chosen=[{"value": "mushrooms", "label": "Mushrooms"}], available_label="Available toppings", chosen_label="Chosen toppings") }}
{{ skeleton(lines=2, avatar=true, label="Loading messages") }}
{{ list([{"label": "Weekly report", "icon": "mail", "actions": [{"icon": "archive", "label": "Archive Weekly report"}, {"icon": "delete", "label": "Delete Weekly report"}]}, {"label": "Plain"}], label="Mail") }}
{% call fieldset("Name", help="As on your ID.") %}{{ text_field("first", "First name") }}{% endcall %}
{% call message_scroller("Conversation") %}{{ message("Deploying <now>.", end=true, footer="Delivered", attrs={"data-scroll-anchor": true}) }}{{ message("On a Friday.", header="Oliver", avatar={"src": "oliver.jpg", "name": "Oliver"}) }}{% endcall %}
<div class="message-group">{{ message("Checked.", avatar={"spacer": true}) }}{{ message("Moved.", avatar={"initials": "OL", "name": "Oliver"}, outlined=true) }}</div>
{% call message("Drop a link.", end=true) %}{{ icon_button("refresh", "Retry", attrs={"class": "xsmall"}) }}{% endcall %}
{{ keypad("pin", label="PIN keypad") }}
{{ questionnaire("Product survey", [{"legend": "Next?", "description": "Pick one.", "type": "radio", "name": "direction", "required": true, "options": [{"value": "search", "label": "Search", "description": "Fast"}, {"value": "sharing", "label": "Sharing"}], "error": "Choose an answer."}, {"legend": "Where?", "type": "checkbox", "name": "platforms", "required": true, "options": [{"value": "web", "label": "Web"}]}, {"legend": "Anything else?", "label": "Notes", "type": "textarea", "name": "notes", "id": "qnotes"}], attrs={"data-summary": true}) }}
{{ color_picker("Accent color", name="accent", value="#6750a4") }}
{{ cascader("place", "Place", "place", [{"value": "us", "label": "United States", "children": [{"value": "sf", "label": "San Francisco", "selected": true}]}, {"value": "cn", "label": "Canada"}], required=true) }}
{{ tour("welcome", [{"target": "search-button", "title": "Search everything", "text": "Find files."}], close_label="End tour") }}
{{ org_chart("Company staff", [{"name": "Marisol Okafor", "role": "CIO", "src": "marisol.jpg", "reports": [{"name": "Ingrid Halvorsen", "role": "R&D", "initials": "IH"}, {"name": "Kai Moreau", "href": "/people/kai"}]}]) }}
{{ badge_icon("mail", "Mail, 3 unread", count=3) }}
{{ badge_icon("mail", "Mail, unread") }}
{{ drag_handle() }}
{% call panes("list-detail", attrs={"class": "separated"}) %}{% call pane("list", title="Inbox") %}{{ list([{"label": "Brunch", "href": "/inbox/brunch"}]) }}{% endcall %}
{{ drag_handle("Resize list") }}
{% call pane("detail", active=true, attrs={"class": "outlined"}) %}<section><p>Detail.</p></section>{% endcall %}{% endcall %}
{% call pull_to_refresh(attrs={"style": "height: 24rem; overflow-y: auto"}) %}<ul class="list"><li>Inbox</li></ul>{% endcall %}
{{ command_palette("commands", "Commands", [{"heading": "Files"}, {"label": "New <file>", "icon": "note_add", "keywords": "create add", "shortcut": "Ctrl N", "attrs": {"id": "new-file"}}, {"label": "Settings", "icon": "settings", "href": "/settings"}, {"label": "Print", "href": "/print", "disabled": true}]) }}
{{ rich_text_editor("body", "Release notes", value="<p>Starting & content</p>", textarea_attrs={"required": true}) }}
{{ map("stores", "Chicago stores", [{"lng_lat": [-87.6278, 41.8820], "label": "Loop store", "text": "Loop", "popup": {"title": "Loop store", "text": "Open until 9 p.m."}}, {"lng_lat": "-87.62,41.88", "label": "Drop-off point", "draggable": true}], controls=["zoom", "locate"], labels={"locate": "Find me"}) }}
{{ chart("line", "Monthly revenue", ["Month", "Revenue", {"text": "Target", "class": "dashed"}], [["Jan", "$4,400", "$5,200"], ["Feb", {"text": "4.4k", "value": 4400}, none], ["Mar", 0, 5100]], attrs={"class": "fade axis", "data-min": 0}) }}
{{ chart("pie", "Lead sources", ["Source", "Leads"], [["Referrals & friends", 558]], footer=["Total leads", "1,240"], attrs={"class": "donut"}) }}
{{ chart("heatmap", "Revenue by rep", ["Rep", {"text": "January", "label": "Jan"}], [[{"text": "Priya Raman", "label": "Priya"}, {"text": "$45K", "value": 45000}]]) }}
{% call search_view("search-full", "Search fruit") %}{{ list([{"label": "Apricot", "href": "/apricot", "icon": "history"}]) }}{% endcall %}
<input id="api-key2" value="sk-123" readonly aria-label="API key">
{{ copy_button("Copy API key", source="api-key2") }}
{{ copy_button("Copy link", text="https://example.com/share/42", icon_only=false, message="Link copied") }}
{% call scroll_area("Release channels", custom=true, attrs={"style": "height: 18rem"}) %}<p>Stable</p>{% endcall %}
{{ sortable_list(["Blue in Green", {"label": "So <What>", "attrs": {"data-id": "7"}}], "Playlist") }}
{{ tooltip_button("add", "Add", "Add to <album>", "tip-add") }}
{{ tooltip_button("arrow_downward", "Below", "Below", "tip-below", position="bottom", attrs={"class": "tonal"}) }}
<a href="/help" aria-describedby="tip-help">Help{{ tooltip("tip-help", "Opens the guide", position="right") }}</a>
{{ rich_tooltip("Why this is saved", "Saved offline", "Stored on the device.", actions=[{"label": "Got it"}], position="bottom") }}
{{ textarea("kbmessage", "Message", textarea_attrs={"inputmode": "none"}) }}
{{ keyboard("kbmessage", rows=["ab", "cd"], enter_label="New line") }}
{{ lightbox_image("images/sample-2.jpg", "A path through trees", caption="A path through trees in a park", width=250) }}
{% call scaffold("Mail", [{"label": "Inbox", "href": "/inbox", "icon": "inbox", "current": true}, {"label": "Starred", "href": "/starred", "icon": "star"}], main_id="app-main", rail_id="app-rail", bar=true) %}<p>Pane</p>{% endcall %}
<ul class="list"><li>Inbox{{ badge(3) }}</li><li>Updates{{ badge() }}</li></ul>
{% call aura("rainbow") %}{{ button("Upgrade", attrs={"class": "filled"}) }}{% endcall %}
<div style="position: relative; height: 320px"><h2>Launch</h2>{{ confetti(attrs={"class": "no-autoinit"}) }}{{ particles() }}</div>
{% call scrollspy_section("structure", tag="script") %}<h2>Structure</h2>{% endcall %}
{{ pagination(10, 20, edges=true, label="Results pages") }}
{{ pagination(2, 4, edges=true, window=1, label="Short pages") }}
{{ calendar_week("October 14 to 15, 2026", [{"name": "Wednesday", "label": "Wed", "date": "2026-10-14", "day": 14}, {"name": "Thursday", "label": "Thu", "date": "2026-10-15", "day": 15, "today": true}], [{"time": "14:00", "label": "2 PM", "events": [[], [{"label": "Planning <Q4>", "href": "/events/planning", "time": "2:30 to 4:30 PM", "start": 0.5, "duration": 2}]]}, {"time": "15:00", "label": "3 PM"}]) }}
{{ calendar_week("Thursday, October 15", [{"name": "Thursday", "label": "Thu", "date": "2026-10-15", "day": 15}], [{"time": "09:00", "label": "9 AM", "events": [[{"label": "Standup", "duration": "1; color: red"}]]}]) }}`;

test('Jinja macros render markup that passes the semantics rules', { skip: !python && !process.env.CI && 'no Python with jinja2' }, () => {
  assert.ok(python, 'no Python with jinja2: the build job in .github/workflows/ci.yml installs it');
  const [cmd, pre] = python;
  const r = spawnSync(cmd, [...pre, '-P', '-c', RENDER, dir], { input: DEMO, encoding: 'utf8', timeout: 60_000 });
  assert.equal(r.status, 0, r.stderr);
  const [escaped, raw] = JSON.parse(r.stdout);

  // The macros escape their own text, so the environment's setting changes nothing.
  assert.equal(escaped, raw);
  assert.deepEqual(violations(escaped, enforcedRules(data), data.compositeRoles).map((v) => `${v.rule.id}: ${v.tag}`), []);

  assert.match(escaped, /<h2 id="d1-title">Use &lt;location&gt;\?<\/h2>\s*<div><p>Body<\/p><\/div>/);
  assert.match(escaped, /<dialog id="d2" aria-labelledby="d2-title" class="max x" closedby="none">/);
  assert.match(escaped, /<button type="button" disabled><span class="material-symbols" aria-hidden="true">cloud<\/span>/);
  assert.match(escaped, /<option value="1">One<\/option>\s*<option value="12" selected>/, 'selected compares values, not substrings');
  assert.match(escaped, /<option value="" disabled>Choose<\/option>/, 'placeholder is not selected once a value is');
  assert.match(escaped, /<option value="b" selected>B<\/option>/);
  assert.match(escaped, /<option value="" disabled selected>Choose<\/option>\s*<option value="a">A/);
  assert.match(escaped, /<input id="co" type="text">/, 'label-above fields get no blank placeholder');
  assert.match(escaped, /<label>\s*<input type="checkbox" name="colour" value="red" checked>\s*Red\s*<\/label>/);
  assert.match(escaped, /<div class="inline">\s*<label>\s*<input type="radio" name="size" value="1">[\s\S]*value="12" checked disabled>/);
  assert.match(escaped, /<label class="switch">\s*<input type="checkbox" name="wifi" checked>/);
  assert.match(escaped, /<button type="button" aria-label="Add" class="icon-button tonal large">/);
  assert.match(escaped, /<a href="\/inbox" aria-label="Inbox" class="icon-button">/);
  assert.match(escaped, /<nav aria-label="Main" class="navigation-bar horizontal">\s*<a href="\/" aria-current="page">/);
  assert.match(escaped, /<a href="\/library" aria-label="Music library">/);
  assert.match(escaped, /Inbox\s*<span class="badge">3<\/span>/);
  assert.match(escaped, /<details name="faq" open>\s*<summary>\s*Plan\?\s*<\/summary>\s*<p>Yes &lt;now&gt;\.<\/p>/);
  assert.match(escaped, /<div><ul><li>One<\/li><\/ul><\/div>/, 'Markup content passes through unescaped');
  assert.match(escaped, /<button type="button"><span class="material-symbols" aria-hidden="true">add<\/span><span>Create<\/span><\/button>/);
  assert.match(escaped, /<button type="submit" class="tonal medium"><span>Send<\/span><span class="material-symbols"/);
  assert.match(escaped, /<button type="button" aria-label="Add" class="circle extra"><span class="material-symbols" aria-hidden="true">add<\/span><\/button>/);
  assert.match(escaped, /<a aria-disabled="true" class="button"><span>Gone<\/span><\/a>/, 'a disabled link drops its href');
  assert.match(escaped, /<li><a href="\/data" aria-current="page">Data &amp; &lt;more&gt;<\/a><\/li>/);
  assert.match(escaped, /<img src="m.jpg" alt="">\s*<header>\s*<h3>Weekend<\/h3>\s*<p class="subhead">/);
  assert.match(escaped, /<div class="actions">\s*<button type="button" class="text"><span>Share<\/span><\/button>\s*<a href="\/trip" class="button tonal">/);
  assert.match(escaped, /<a class="primary-action" href="\/r\/42">\s*<h2>Reservation<\/h2>\s*<p>Open it.<\/p>\s*<\/a>\s*<\/article>/, 'an actionable card has no action row');
  assert.match(escaped, /<div class="alert critical">[\s\S]*?<div class="alert-actions"><button[^>]*><span>Retry[\s\S]*?aria-label="Dismiss"/);
  assert.match(escaped, /<li class="selected">\s*Starred\s*<p>Important<\/p>/);
  assert.match(escaped, /<li>\s*<a href="\/sent" aria-current="page">/, 'a selected link row is marked with aria-current');
  assert.match(escaped, /<li class="disabled"><span aria-hidden="true">[\s\S]*?<li class="active"><a href="\?page=1" aria-current="page">1<\/a><\/li>/);
  assert.match(escaped, /class="pagination nowrap">\s*<ol>\s*<li><a href="\/items\?p=6&amp;sort=new" aria-label="Previous page">[\s\S]*?>5<\/a>[\s\S]*?>9<\/a><\/li>\s*<li><a href="\/items\?p=8&amp;sort=new" aria-label="Next page">/, 'pages outside the window are left out');
  assert.match(escaped, /<span class="chip">\s*Tag\s*<button type="button" class="close" aria-label="Remove Tag">/);
  assert.match(escaped, /<input type="checkbox" class="chip-input" id="f-flights" name="kind" value="flights" checked>\s*<label for="f-flights" class="chip">/);
  assert.match(escaped, /<input type="range" aria-label="Volume" name="vol" min="0" max="100" value="0">/, 'zero is written, not dropped');
  assert.match(escaped, /<progress aria-label="Upload" value="70" max="100" class="progress"><\/progress>/);
  assert.match(escaped, /<span role="progressbar" aria-label="Sync" aria-valuenow="3" aria-valuemin="0" aria-valuemax="4" style="--md-comp-progress-value: 75.0%"/);
  assert.match(escaped, /<search aria-label="Search" class="search-bar">\s*<span[^>]*>search<\/span>\s*<input type="search" aria-label="Search recipes" placeholder="Search recipes" name="q">/);
  assert.match(escaped, /<span role="img" aria-label="Grace Hopper" class="avatar small">GH<\/span>/);
  assert.match(escaped, /<span aria-hidden="true" class="avatar"><span class="material-symbols"/);
  assert.match(escaped, /data-selection="multiple" class="button-group">\s*<button type="button" class="tonal" aria-pressed="true">[\s\S]*?<button type="button" class="tonal" aria-pressed="false">/, 'every toggle gets an explicit aria-pressed');
  assert.match(escaped, /data-selection="single" data-selection-required class="button-group connected">\s*<button type="button" aria-label="Align left" class="icon-button tonal" aria-pressed="true">/);
  assert.match(escaped, /class="button-group medium">\s*<button type="button" class="outlined"><span>One<\/span><\/button>\s*<a href="\/docs" class="button outlined">/);
  assert.match(escaped, /<div class="split-button">\s*<button type="button" class="button"><span>Save<\/span><\/button>\s*<button type="button" class="button menu-trigger" data-target="save-menu" aria-label="More save options">[\s\S]*?<menu id="save-menu">\s*<li><button type="button">Save a copy<\/button><\/li>/);
  assert.match(escaped, /<button type="submit" class="button tonal"><span>Reply<\/span><\/button>\s*<button type="button" class="button tonal menu-trigger"/, 'both halves share the style');
  assert.match(escaped, /<div class="fab-menu secondary-container">\s*<button type="button" class="button extra circle" aria-label="Create">[\s\S]*?<li><a href="\/photo" class="button">/);
  assert.match(escaped, /<input type="range" aria-label="Minimum price" name="lo" min="0" max="100" step="5" value="0">\s*<input type="range" aria-label="Maximum price" name="hi"/);
  assert.match(escaped, /<div data-sort class="data-table dense">\s*<table>\s*<caption>Orders<\/caption>/);
  assert.match(escaped, /<th scope="col" aria-sort="ascending"><button type="button">Customer<\/button><\/th>\s*<th scope="col">Status<\/th>\s*<th scope="col" class="numeric"><button/);
  assert.match(escaped, /<td><label><input type="checkbox" name="order" value="1" checked aria-label="Select Alvin &lt;A&gt;"><\/label><\/td>\s*<th scope="row">Alvin &lt;A&gt;<\/th>/);
  assert.match(escaped, /<span role="status" aria-label="Loading photos" class="loading-indicator contained"><\/span>/);
  assert.match(escaped, /<div class="empty-state">\s*<span[^>]*>inbox<\/span>\s*<h2>No messages yet<\/h2>[\s\S]*?<div class="empty-state-actions"><button/);
  assert.match(escaped, /<li class="complete"><a href="\/cart">Cart<\/a><\/li>\s*<li aria-current="step">Shipping<small>Address<\/small><\/li>\s*<li class="invalid">Payment<\/li>/);
  assert.match(escaped, /<div class="stepper-content">Add a photo.<\/div>/);
  assert.match(escaped, /<time datetime="2026-10-06T09:12">9:12 AM<\/time>\s*<h3>Order placed<\/h3>/);
  assert.match(escaped, /<dd class="stat-change up negative">\+0.4 points<\/dd>/);
  assert.match(escaped, /<dt>Phones<\/dt>\s*<dd>555-1234<\/dd>\s*<dd>555-9876<\/dd>/, 'a list value gives one dd each');
  assert.match(escaped, /<textarea id="bio" placeholder=" " name="bio" aria-describedby="bio-help" class="expressive-textarea" required>Hi &lt;there&gt;<\/textarea>/);
  assert.match(escaped, /<nav aria-label="Main">\s*<button type="button" aria-label="Menu"><span[^>]*>menu<\/span><\/button>\s*<h2>Inbox<\/h2>\s*<button type="button" aria-label="Search">[\s\S]*?<a href="\/settings" aria-label="Settings">/, 'app bar actions are plain icon-only controls');
  assert.match(escaped, /<header class="medium center">\s*<nav aria-label="Docs">\s*<hgroup>\s*<h2>Docs<\/h2>\s*<p>v1<\/p>\s*<\/hgroup>\s*<menu>[\s\S]*?<a href="\/js" class="active" aria-current="page">JS<\/a>/);
  assert.match(escaped, /<div class="toolbar docked">\s*<button type="button" class="circle" aria-label="Undo">[\s\S]*?class="circle active" aria-label="Bold">[\s\S]*?<button type="button"><span[^>]*>edit<\/span><span>Edit<\/span><\/button>\s*<a aria-disabled="true"><span>Help<\/span><\/a>/, 'a disabled link drops its href');
  assert.match(escaped, /<section>\s*<h2>Product<\/h2>\s*<p>About us.<\/p>\s*<\/section>\s*<nav aria-labelledby="footer-2">\s*<h2 id="footer-2">Links<\/h2>/);
  assert.match(escaped, /<small>\s*<span>© 2026 Acme<\/span>\s*<a href="\/privacy">Privacy<\/a>\s*<\/small>/);
  assert.match(escaped, /<label><span class="visually-hidden">1 star<\/span><input type="radio" name="score" value="1" required><\/label>[\s\S]*?3 stars<\/span><input type="radio" name="score" value="3" checked required>/, 'a string value checks the matching star');
  assert.match(escaped, /<span role="img" aria-label="Rated 4.5 out of 5" style="--md-comp-rating-value: 4.5" class="rating"><\/span>/);
  assert.match(escaped, /style="--md-comp-rating-value: 7.0; --md-comp-rating-max: 10"/);
  assert.match(escaped, /<input type="file" name="docs" multiple accept=".pdf,.png" data-validate-types>\s*<\/label>\s*<p class="supporting-text" data-error="" role="status" aria-live="polite" hidden><\/p>\s*<ul class="drop-zone-files" aria-live="polite"><\/ul>/);
  assert.match(escaped, /<nav aria-label="Files">\s*<ul class="tree">\s*<li>\s*<details open>\s*<summary>src<\/summary>\s*<ul>\s*<li>\s*<a href="\/src\/index.ts" aria-current="page">[\s\S]*?<details>\s*<summary>components<\/summary>\s*<ul>\s*<li>\s*<a href="\/m">menu.ts<\/a>/, 'branches nest');
  assert.match(escaped, /<li>\s*<span>notes<\/span>\s*<\/li>/);
  assert.match(escaped, /<button type="button" popovertarget="storage-help" aria-label="About storage" class="icon-button">[\s\S]*?<div id="storage-help" popover class="popover">\s*<h3>Storage<\/h3>[\s\S]*?<div class="popover-actions"><button/);
  assert.match(escaped, /<button type="button" popovertarget="p2"><span>Details<\/span><\/button>\s*<div id="p2" popover class="popover top">/);
  assert.match(escaped, /<a href="#main" aria-label="Back to top" class="back-to-top button circle extra">/);
  assert.match(escaped, /<select id="place" data-tree>\s*<option value="europe" disabled>Europe<\/option>\s*<option value="paris" data-parent="europe" selected>Paris<\/option>/);
  assert.match(escaped, /<div aria-label="Featured landscapes" class="carousel hero">\s*<a class="carousel-item" href="\/lake">\s*<img src="lake.jpg" alt="Mountain lake">\s*<span class="carousel-item-content">Mountain lake<\/span>\s*<\/a>\s*<div class="carousel-item">\s*<img src="forest.jpg" alt="Forest path">\s*<\/div>/);
  assert.match(escaped, /<img src="after.jpg" alt="After: restored" width="800" height="500">\s*<input type="range" min="0" max="100" value="50" aria-label="Compare before and after">/);
  assert.match(escaped, /<p class="line-clamp-2">A long &lt;description&gt;.<\/p>\s*<button type="button" class="text" data-show-less="Show fewer">Show more<\/button>/);
  assert.match(escaped, /<p>Written by <a href="\/people\/ada" aria-details="ada-card" class="hover-card-trigger">Ada Lovelace<\/a>.<\/p>\s*<div id="ada-card" popover="hint" class="popover">\s*<h3>Ada Lovelace<\/h3>/, 'the trigger stays inline in its paragraph');
  assert.match(escaped, /<dt><span class="kpi-icon material-symbols" aria-hidden="true">payments<\/span>Revenue<\/dt>\s*<dd class="kpi-value">\$48,200<\/dd>\s*<dd class="kpi-trend up">\+12.5%<\/dd>\s*<\/dl>\s*<progress[^>]*><\/progress>\s*<div class="kpi-footer">/);
  assert.match(escaped, /<dd class="kpi-trend up negative">\+0.4 points<\/dd>\s*<\/dl>\s*<p>Higher than usual.<\/p>/);
  assert.match(escaped, /<span style="--md-comp-countdown-value: 9; --md-comp-countdown-digits: 2" class="countdown">09<\/span>:<span style="--md-comp-countdown-value: 999" class="countdown">999<\/span>/, 'digits pad the text and values clamp to 999');
  assert.match(escaped, /<div aria-label="Editor" class="menubar">\s*<button type="button" class="menu-trigger" data-target="file-menu">File<\/button>[\s\S]*?<menu id="edit-menu">\s*<li><button type="button">Undo<\/button><\/li>/, 'menus read the items key, not dict.items');
  assert.match(escaped, /<nav aria-label="On this page">\s*<ul class="section table-of-contents">\s*<li><a href="#intro">Introduction<\/a><\/li>/);
  assert.match(escaped, /<div class="avatar-group">\s*<img src="ada.jpg" alt="Ada Lovelace" class="avatar small">[\s\S]*?<span role="img" aria-label="3 more people" class="avatar small">\+3<\/span>/);
  assert.match(escaped, /<figure>\s*<img src="ana.jpg" alt="Portrait of Ana Russo">\s*<button type="button" class="card-reveal-trigger" aria-label="Toggle contact details" aria-controls="ana-contact"><\/button>\s*<\/figure>\s*<header class="card-reveal-summary">[\s\S]*?<aside id="ana-contact">\s*<p>Call/);
  assert.match(escaped, /<ul class="marquee-content" aria-label="Customers">\s*<li><img src="launchpad.svg" alt="Launchpad"><\/li>\s*<li><a href="\/customers\/greenleaf"><img/);
  assert.match(escaped, /<ul class="marquee-content" aria-hidden="true">\s*<li><img src="launchpad.svg" alt="Launchpad"><\/li>\s*<li><a href="\/customers\/greenleaf" tabindex="-1">/, 'the hidden copy takes its links out of the tab order');
  assert.match(escaped, /<form class="loading-overlay" method="post">\s*<span role="status" aria-label="Saving" class="loading-indicator contained"><\/span>/);
  assert.match(escaped, /<div aria-busy="true" class="loading-overlay">/, 'an unknown tag falls back to div');
  assert.match(escaped, /<th scope="col"><abbr title="Sunday">Sun<\/abbr><\/th>[\s\S]*?<td class="outside">\s*<time datetime="2026-09-27">27<\/time>\s*<\/td>\s*<td aria-current="date">\s*<time datetime="2026-10-15">15<\/time>\s*<ul class="calendar-events">\s*<li><a href="\/events\/standup">Standup<\/a><\/li>\s*<li>Lunch<\/li>/);
  assert.match(escaped, /value="#386a20" style="--md-comp-color-swatch-color: #386a20" checked>[\s\S]*?<input type="color" name="label-color-custom" value="#ff8800">/);
  assert.match(escaped, /<nav aria-label="Site" class="mega-menu">\s*<a href="\/" aria-current="page">Home<\/a>\s*<button type="button" popovertarget="products">Products<\/button>\s*<div id="products" class="mega-menu-panel" popover>\s*<section>\s*<h2>Build<\/h2>\s*<ul>\s*<li><a href="\/editor">Editor<small>Write and preview<\/small><\/a><\/li>/);
  assert.match(escaped, /<div role="region" aria-label="Editor status" class="status-bar">\s*<button type="button" aria-label="Remote: SSH devbox"><span[^>]*>terminal<\/span><\/button>/);
  assert.match(escaped, /<a href="#problems" aria-label="0 errors"><span[^>]*>error<\/span><span>0<\/span><\/a>\s*<span role="status">Ln 42, Col 7<\/span>\s*<span data-priority="low">UTF-8<\/span>\s*<button type="button" class="end" aria-label="Notifications">/);
  assert.match(escaped, /<div data-name="toppings" class="transfer-list">\s*<ul class="list transfer-available" aria-label="Available toppings">[\s\S]*?value="peppers" disabled> Peppers[\s\S]*?data-transfer="remove-all" aria-label="Remove all">[\s\S]*?<ul class="list transfer-chosen" aria-label="Chosen toppings">\s*<li><label><input type="checkbox" value="mushrooms"> Mushrooms/);
  assert.match(escaped, /<p class="visually-hidden" role="status">Loading messages<\/p>\s*<div aria-busy="true" class="flex gap-4">\s*<div class="skeleton circle"><\/div>\s*<div class="flex-1">\s*<div class="skeleton text"><\/div>\s*<div class="skeleton text"><\/div>\s*<\/div>/);
  assert.match(escaped, /<ul aria-label="Mail" class="list swipeable">\s*<li>\s*<span[^>]*>mail<\/span>\s*Weekly report\s*<button type="button" class="icon-button" data-swipe-toggle aria-label="Actions for Weekly report">[\s\S]*?<span class="swipe-actions">\s*<button type="button" class="icon-button" aria-label="Archive Weekly report">/, 'swipe actions make the list swipeable');
  assert.match(escaped, /<ul aria-label="Folders" class="list segmented">/, 'a list without actions is not swipeable');
  assert.match(escaped, /<fieldset>\s*<legend>Name<\/legend>\s*<div class="field">[\s\S]*?<\/div>\s*<small>As on your ID.<\/small>\s*<\/fieldset>/);
  assert.match(escaped, /<div class="message-scroller-viewport" role="log" aria-relevant="additions" aria-label="Conversation" tabindex="0">\s*<div class="message end" data-scroll-anchor>\s*<p class="message-bubble">Deploying &lt;now&gt;.<\/p>\s*<div class="message-footer">Delivered/);
  assert.match(escaped, /<img class="message-avatar" src="oliver.jpg" alt="">\s*<div class="message-header">Oliver<\/div>/, 'the header names the sender, so the image is decorative');
  assert.match(escaped, /<span class="message-avatar"><\/span>\s*<p class="message-bubble">Checked.<\/p>[\s\S]*?<span class="message-avatar" role="img" aria-label="Oliver">OL<\/span>\s*<p class="message-bubble outlined">Moved.<\/p>/);
  assert.match(escaped, /<div class="message-footer">\s*<button type="button" aria-label="Retry" class="icon-button xsmall">/);
  assert.match(escaped, /<div role="group" aria-label="PIN keypad" aria-controls="pin" class="keypad">\s*<button type="button" value="1">1<\/button>[\s\S]*?<button type="button" value="9">9<\/button>\s*<span><\/span>\s*<button type="button" value="0">0<\/button>\s*<button type="button" data-key="Backspace" aria-label="Delete">/);
  assert.match(escaped, /<form aria-label="Product survey" class="questionnaire" data-summary>\s*<fieldset>\s*<legend>Next\?<\/legend>\s*<p>Pick one.<\/p>\s*<label><input type="radio" name="direction" value="search" required>Search<small>Fast<\/small><\/label>/);
  assert.match(escaped, /<fieldset data-required>\s*<legend>Where\?<\/legend>\s*<label><input type="checkbox" name="platforms" value="web">Web<\/label>/, 'a required checkbox question uses data-required, not required');
  assert.match(escaped, /<textarea id="qnotes" placeholder=" " name="notes" class="expressive-textarea"><\/textarea>\s*<label for="qnotes">Notes<\/label>/);
  assert.match(escaped, /<button type="button" value="next">Next<\/button>\s*<button type="submit">Submit<\/button>\s*<\/footer>/);
  assert.match(escaped, /<div role="group" aria-label="Accent color" class="color-picker">\s*<input type="color" name="accent" value="#6750a4" aria-label="Accent color">/);
  assert.match(escaped, /<ul class="cascader-options">\s*<li data-value="us">United States\s*<ul>\s*<li data-value="sf" data-selected>San Francisco<\/li>\s*<\/ul>\s*<\/li>\s*<li data-value="cn">Canada<\/li>/);
  assert.match(escaped, /<div id="welcome" popover="manual" role="dialog" class="tour">\s*<section data-tour-target="search-button">\s*<h2>Search everything<\/h2>[\s\S]*?data-tour-done>Done<\/button>\s*<\/div>\s*<button type="button" class="icon-button" data-tour-close aria-label="End tour">/);
  assert.match(escaped, /<details open>\s*<summary class="org-chart-node">\s*<span class="org-chart-role">CIO<\/span>\s*<img class="avatar large" src="marisol.jpg" alt="">[\s\S]*?<div class="org-chart-node">\s*<span class="org-chart-role">R&amp;D<\/span>[\s\S]*?<a class="org-chart-node" href="\/people\/kai">/);
  assert.match(escaped, /<span role="img" aria-label="Mail, 3 unread" class="material-symbols">mail<span class="badge">3<\/span><\/span>/);
  assert.match(escaped, /aria-label="Mail, unread" class="material-symbols">mail<span class="badge"><\/span>/, 'no count draws the small dot');
  assert.match(escaped, /<span aria-hidden="true" class="drag-handle"><\/span>/, 'a handle without a label is decoration');
  assert.match(escaped, /<div class="panes list-detail separated">\s*<div class="list-pane">\s*<header>\s*<h2>Inbox<\/h2>/);
  assert.match(escaped, /<\/div>\s*<button type="button" aria-label="Resize list" class="drag-handle"><\/button>\s*<div class="detail-pane active outlined">/);
  assert.match(escaped, /<div class="pull-to-refresh" style="height: 24rem; overflow-y: auto">\s*<span role="status" aria-label="Refreshing" class="loading-indicator contained"><\/span>\s*<button type="button" class="text" data-refresh>Refresh<\/button>/);
  assert.match(escaped, /<li class="label">Files<\/li>\s*<li>\s*<button type="button" id="new-file" data-keywords="create add">\s*<span class="material-symbols" aria-hidden="true">note_add<\/span>\s*New &lt;file&gt;\s*<kbd>Ctrl N<\/kbd>/);
  assert.match(escaped, /<button type="button" disabled>\s*Print\s*<\/button>/, 'a disabled command is a disabled button, not a link');
  assert.match(escaped, /data-command="toggleHeading" data-attributes="\{&#34;level&#34;: 2\}" aria-label="Heading">/, 'command arguments are JSON with the quotes escaped');
  assert.match(escaped, /<textarea id="body" name="body" required>&lt;p&gt;Starting &amp; content&lt;\/p&gt;<\/textarea>/);
  assert.match(escaped, /<div id="stores" role="region" aria-label="Chicago stores" class="map">\s*<button type="button" class="map-marker" data-lng-lat="-87.6278,41.882" aria-label="Loop store" aria-controls="stores-1">/);
  assert.match(escaped, /data-lng-lat="-87.62,41.88" data-draggable aria-label="Drop-off point">/);
  assert.match(escaped, /<\/div>\s*<button type="button" class="icon-button" data-action="locate" aria-label="Find me">/, 'labels override the English control names');
  assert.match(escaped, /<figure class="line-chart fade axis" data-min="0">\s*<figcaption>Monthly revenue<\/figcaption>\s*<table>\s*<thead>\s*<tr><th>Month<\/th><th>Revenue<\/th><th class="dashed">Target<\/th><\/tr>/);
  assert.match(escaped, /<tr><th>Feb<\/th><td data-value="4400">4\.4k<\/td><td><\/td><\/tr>\s*<tr><th>Mar<\/th><td>0<\/td><td>5100<\/td><\/tr>/, 'data-value for text, an empty cell for a gap, and 0 kept');
  assert.match(escaped, /<tbody>\s*<tr><th>Referrals &amp; friends<\/th><td>558<\/td><\/tr>\s*<\/tbody>\s*<tfoot>\s*<tr><th>Total leads<\/th><td>1,240<\/td><\/tr>\s*<\/tfoot>/);
  assert.match(escaped, /<th data-label="Jan">January<\/th>[\s\S]*?<tr><th data-label="Priya">Priya Raman<\/th><td data-value="45000">\$45K<\/td><\/tr>/);
  assert.match(escaped, /<dialog id="search-full" aria-label="Search" class="search-view full-screen">\s*<search class="search-bar" aria-label="Search">\s*<form method="dialog">\s*<button type="submit" class="icon-button" aria-label="Back">[\s\S]*?<input type="search" autofocus aria-label="Search fruit" placeholder="Search fruit" name="q">\s*<\/search>\s*<hr>/, 'the input takes autofocus so showModal() lands on it');
  assert.match(escaped, /<button type="button" aria-label="Copy API key" class="icon-button" data-copy-for="api-key2"><span class="material-symbols" aria-hidden="true">content_copy<\/span><\/button>/);
  assert.match(escaped, /<button type="button" class="text" data-copy="https:\/\/example\.com\/share\/42" data-copy-message="Link copied"><span>Copy link<\/span><\/button>/);
  assert.match(escaped, /<div tabindex="0" role="region" aria-label="Release channels" class="scroll-area custom" style="height: 18rem">/);
  assert.match(escaped, /<li data-id="7">\s*<span class="drag-handle" aria-hidden="true"><\/span>\s*<span>So &lt;What&gt;<\/span>\s*<span class="sortable-actions">\s*<button type="button" class="icon-button" data-move="up" aria-label="Move So &lt;What&gt; up">/);
  assert.match(escaped, /<button type="button" aria-label="Add" aria-describedby="tip-add" class="circle">\s*<span class="material-symbols" aria-hidden="true">add<\/span>\s*<span id="tip-add" class="tooltip">Add to &lt;album&gt;<\/span>\s*<\/button>/, 'the tooltip docs put icon-only tooltip buttons on .circle');
  assert.match(escaped, /aria-describedby="tip-below" class="circle tonal">[\s\S]*?<span id="tip-below" class="tooltip bottom">Below<\/span>/);
  assert.match(escaped, /<a href="\/help" aria-describedby="tip-help">Help<span id="tip-help" class="tooltip right">Opens the guide<\/span><\/a>/);
  assert.match(escaped, /<div>\s*<button type="button" class="tonal">Why this is saved<\/button>\s*<div class="tooltip rich bottom">\s*<h3>Saved offline<\/h3>\s*<p>Stored on the device\.<\/p>\s*<div class="actions">\s*<button type="button" class="text">Got it<\/button>/, 'rich tooltip actions sit beside the trigger, not inside it');
  assert.match(escaped, /<div role="group" aria-label="Keyboard" aria-controls="kbmessage" class="keyboard">\s*<div class="numbers"><button type="button" value="1">1<\/button>/);
  assert.match(escaped, /<div><button type="button" value="a">a<\/button><button type="button" value="b">b<\/button>\s*<\/div>\s*<div>\s*<button type="button" data-key="Shift" aria-pressed="false" aria-label="Shift">[\s\S]*?<button type="button" value="d">d<\/button>\s*<button type="button" data-key="Backspace" aria-label="Delete">/, 'Shift and Backspace frame only the last letter row');
  assert.match(escaped, /<button type="button" value=" " aria-label="Space"><\/button>\s*<button type="button" data-key="Enter" aria-label="New line">/);
  assert.match(escaped, /<img tabindex="0" role="button" class="lightboxed" src="images\/sample-2\.jpg" alt="A path through trees" width="250" data-caption="A path through trees in a park">/);
  assert.match(escaped, /<div class="scaffold">\s*<header>\s*<a class="visually-hidden-focusable" href="#app-main">Skip to content<\/a>\s*<div class="bar">\s*<button type="button" aria-label="Main menu" aria-controls="app-rail" aria-expanded="false">/, 'the menu button controls the rail');
  assert.match(escaped, /<nav aria-label="Primary" class="navigation-rail" id="app-rail">\s*<a href="\/inbox" aria-current="page">/, 'the scaffold rail has no menu button of its own');
  assert.match(escaped, /<main id="app-main" tabindex="-1">\s*<p>Pane<\/p>\s*<\/main>\s*<footer>\s*<nav aria-label="Primary" class="navigation-bar">/);
  assert.match(escaped, /<li>Inbox<span class="badge">3<\/span><\/li><li>Updates<span class="badge"><\/span><\/li>/);
  assert.match(escaped, /<div class="aura rainbow">\s*<button type="button" class="filled"><span>Upgrade<\/span><\/button>\s*<\/div>/);
  assert.match(escaped, /<canvas aria-hidden="true" class="confetti no-autoinit"><\/canvas><canvas aria-hidden="true" class="particles"><\/canvas>/);
  assert.match(escaped, /<section id="structure" class="scrollspy">\s*<h2>Structure<\/h2>\s*<\/section>/, 'an unknown tag falls back to section');
  assert.match(escaped, /<li><a href="\?page=1">1<\/a><\/li>\s*<li class="disabled"><span aria-hidden="true">…<\/span><\/li>\s*<li><a href="\?page=8">8<\/a><\/li>[\s\S]*?<li><a href="\?page=12">12<\/a><\/li>\s*<li class="disabled"><span aria-hidden="true">…<\/span><\/li>\s*<li><a href="\?page=20">20<\/a><\/li>/, 'edges link the first and last pages around hidden gap markers');
  assert.match(escaped, /<nav aria-label="Short pages" class="pagination">\s*<ol>\s*<li><a href="\?page=1" aria-label="Previous page">[\s\S]*?<li><a href="\?page=1">1<\/a><\/li>\s*<li class="active">[\s\S]*?<li><a href="\?page=4">4<\/a><\/li>\s*<li><a href="\?page=3" aria-label="Next page">/, 'no gap marker when no page is skipped');
  assert.match(escaped, /<table class="calendar week">\s*<caption>October 14 to 15, 2026<\/caption>\s*<thead>\s*<tr>\s*<td><\/td>\s*<th scope="col"><abbr title="Wednesday">Wed<\/abbr> <time datetime="2026-10-14">14<\/time><\/th>\s*<th scope="col" aria-current="date">/);
  assert.match(escaped, /<th scope="row"><time datetime="14:00">2 PM<\/time><\/th>\s*<td><\/td>\s*<td>\s*<ul class="calendar-events">\s*<li style="--md-comp-calendar-event-start: 0\.5; --md-comp-calendar-event-duration: 2\.0;"><a href="\/events\/planning"><span class="visually-hidden">2:30 to 4:30 PM, <\/span>Planning &lt;Q4&gt;<\/a><\/li>/);
  assert.match(escaped, /<th scope="row"><time datetime="15:00">3 PM<\/time><\/th>\s*<td><\/td>\s*<td><\/td>/, 'an hour without events gets empty cells');
  assert.match(escaped, /<table class="calendar day">[\s\S]*?<li>Standup<\/li>/, 'one day is the day view, and a non-number duration stays out of the style');
});
