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

const DEMO = `{% from "expressive.html.jinja" import dialog, bottom_sheet, side_sheet, menu, tabs, text_field, select, checkbox, radio_group, switch, icon_button, navigation_bar, navigation_rail, accordion %}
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
{{ select("plain", "Plain", options=[{"value": "a", "label": "A"}], placeholder="Choose", select_attrs={"class": "browser-default"}) }}`;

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
});
