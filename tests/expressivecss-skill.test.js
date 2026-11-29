import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { compile } from 'sass';
import * as publicApi from '../dist/js/modular.mjs';
import { PAGES, isExtrasPage } from '../docs/src/data/nav.ts';
import { readSkillMetadata } from '../docs/src/lib/skill-metadata.ts';

const skillUrl = new URL('../skills/expressivecss/SKILL.md', import.meta.url);
const skillDirectory = new URL('../skills/expressivecss/', import.meta.url);
const componentsDirectory = new URL('./components/', skillDirectory);
const extrasSkillDirectory = new URL('../skills/expressivecss-extras/', import.meta.url);
const extrasComponentsDirectory = new URL('./components/', extrasSkillDirectory);
// A component guide lives in whichever skill owns its package.
const guideUrlFor = (name) => new URL(name, existsSync(new URL(name, componentsDirectory)) ? componentsDirectory : extrasComponentsDirectory);
const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const research = readFileSync(new URL('../docs/agents/expressivecss-skill-research.md', import.meta.url), 'utf8');
const changelog = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
const m3Guidelines = readFileSync(new URL('../m3-guidelines.md', import.meta.url), 'utf8');
const skill = readFileSync(skillUrl, 'utf8');
const bodyStart = skill.indexOf('\n---\n', 4);
const frontmatter = skill.slice(4, bodyStart);
const body = skill.slice(bodyStart + 5);

const supportGuides = [
  'expressivecss-install/SKILL.md',
  'expressivecss-design/SKILL.md',
  'expressivecss-usage/SKILL.md',
  'expressivecss-theming/SKILL.md',
  'expressivecss-runtime/SKILL.md',
  'expressivecss-accessibility/SKILL.md',
  'expressivecss-layout/SKILL.md',
  'expressivecss-dashboard/SKILL.md',
];

const decisionIndex = readFileSync(new URL('references/component-decisions.md', skillDirectory), 'utf8');
const usageGuideUrl = new URL('expressivecss-usage/SKILL.md', skillDirectory);
const gridReferenceUrl = new URL('expressivecss-usage/references/grid.md', skillDirectory);
const helpersReferenceUrl = new URL('expressivecss-usage/references/helpers.md', skillDirectory);
const usageFoundationReferenceUrls = Object.fromEntries(['media', 'table', 'transitions']
  .map((name) => [name, new URL(`expressivecss-usage/references/${name}.md`, skillDirectory)]));
const themingGuideUrl = new URL('expressivecss-theming/SKILL.md', skillDirectory);
const foundationReferenceUrls = Object.fromEntries(['color', 'themes', 'elevation', 'icons', 'typography', 'shape', 'motion', 'state-layers']
  .map((name) => [name, new URL(`expressivecss-theming/references/${name}.md`, skillDirectory)]));
const compiledCss = compile(fileURLToPath(new URL('../src/sass/expressive.scss', import.meta.url)), {
  loadPaths: [fileURLToPath(new URL('../src/sass/', import.meta.url))],
  silenceDeprecations: ['if-function'],
}).css;
const gridSass = readFileSync(new URL('../src/sass/base/_grid.scss', import.meta.url), 'utf8');
const spacingSass = readFileSync(new URL('../src/sass/utilities/_spacing.scss', import.meta.url), 'utf8');
const visibilitySass = readFileSync(new URL('../src/sass/utilities/_visibility.scss', import.meta.url), 'utf8');
const elevationSass = readFileSync(new URL('../src/sass/abstracts/_elevation.scss', import.meta.url), 'utf8');
const breakpointsSass = readFileSync(new URL('../src/sass/abstracts/_breakpoints.scss', import.meta.url), 'utf8');
const variablesSass = readFileSync(new URL('../src/sass/abstracts/_variables.scss', import.meta.url), 'utf8');
const referenceSass = readFileSync(new URL('../src/sass/tokens/_reference.scss', import.meta.url), 'utf8');
const themeSass = readFileSync(new URL('../src/sass/tokens/_theme.scss', import.meta.url), 'utf8');
const vibrantSass = readFileSync(new URL('../src/sass/tokens/_vibrant.scss', import.meta.url), 'utf8');
const globalSass = readFileSync(new URL('../src/sass/base/_global.scss', import.meta.url), 'utf8');
const helpersSass = readFileSync(new URL('../src/sass/utilities/_helpers.scss', import.meta.url), 'utf8');
const transitionsSass = readFileSync(new URL('../src/sass/components/_transitions.scss', import.meta.url), 'utf8');
const stateSass = readFileSync(new URL('../src/sass/tokens/_state.scss', import.meta.url), 'utf8');
const baseTypographySass = readFileSync(new URL('../src/sass/base/_typography.scss', import.meta.url), 'utf8');
const colorsSass = readFileSync(new URL('../src/sass/utilities/_colors.scss', import.meta.url), 'utf8');
const scrimSass = readFileSync(new URL('../src/sass/components/_scrim.scss', import.meta.url), 'utf8');
const iconSass = readFileSync(new URL('../src/sass/components/_icons-material-design.scss', import.meta.url), 'utf8');
const iconsDocs = readFileSync(new URL('../docs/src/pages/icons.astro', import.meta.url), 'utf8');
const typescaleSass = readFileSync(new URL('../src/sass/utilities/_typescale.scss', import.meta.url), 'utf8');
const componentEntries = [...decisionIndex.matchAll(/^\| \[([^\]]+)\]\(\.\.\/components\/([a-z-]+\.md)\) \|/gm)]
  .map((match) => ({ label: match[1], name: match[2] }));
const componentLinks = componentEntries.map(({ name }) => name);
const componentFiles = readdirSync(componentsDirectory)
  .filter((name) => name.endsWith('.md'))
  .sort();
const extrasComponentFiles = readdirSync(extrasComponentsDirectory)
  .filter((name) => name.endsWith('.md'))
  .sort();
const retiredClasses = new Set([
  'btn',
  'modal',
  'nav-wrapper',
  'brand-logo',
  'card-content',
  'lever',
  'filled-in',
  'materialize-textarea',
  'input-field',
]);

describe('the ExpressiveCSS agent skill', () => {
  test('parses every skill as valid Agent Skills YAML with concise discovery metadata', () => {
    const root = new URL('../skills/', import.meta.url);
    const files = readdirSync(root, { recursive: true }).filter((file) => file.endsWith('/SKILL.md'));
    const names = new Set();
    const allowed = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools']);
    assert.equal(files.length, 14);
    for (const file of files) {
      const source = readFileSync(new URL(file, root), 'utf8');
      const metadata = readSkillMetadata(source);
      assert.match(metadata.name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      assert.ok(metadata.name.length <= 64);
      assert.equal(metadata.name, file.split('/').at(-2));
      assert.ok(!names.has(metadata.name), `duplicate skill ${metadata.name}`);
      names.add(metadata.name);
      assert.ok(metadata.description.length <= 1024, `${file} exceeds the format limit`);
      assert.ok(metadata.description.length <= 400, `${file} exceeds the project's discovery budget`);
      assert.doesNotMatch(metadata.description, /[<>]|\b(?:I|you)\b/);
      assert.ok(source.split('\n---\n', 2)[1].split('\n').length < 500, `${file} needs progressive disclosure`);
      for (const key of Object.keys(metadata)) assert.ok(allowed.has(key), `${file} uses host-specific frontmatter ${key}`);
      for (const value of Object.values(metadata.metadata ?? {})) assert.equal(typeof value, 'string', `${file} metadata must use strings`);
      if (metadata.compatibility !== undefined) assert.ok(typeof metadata.compatibility === 'string' && metadata.compatibility.length <= 500);
    }
  });

  test('metadata parsing supports quoted and folded descriptions and rejects malformed manifests', () => {
    assert.equal(readSkillMetadata('---\nname: sample\ndescription: "Installs packages: CSS and JS."\n---\n# Instructions').description, 'Installs packages: CSS and JS.');
    assert.equal(readSkillMetadata('---\nname: sample\ndescription: >-\n  Reviews components\n  when requested.\n---\n').description, 'Reviews components when requested.');
    for (const source of [
      '---\nname: sample\ndescription: Installs packages: CSS and JS.\n---\n',
      '---\nname: sample\nname: duplicate\ndescription: Reviews components.\n---\n',
      '---\nname: sample\ndescription: [not, a, string]\n---\n',
      '---\nname: sample\ndescription: ""\n---\n',
      '---\nname: sample\ndescription: Missing delimiter.\n',
    ]) assert.throws(() => readSkillMetadata(source));
  });

  test('the DESIGN.md skill links the base skill and keeps its template defaults in step with the framework', () => {
    const root = new URL('../skills/expressivecss-design-md/', import.meta.url);
    const read = (path) => readFileSync(new URL(path, root), 'utf8');
    const [guide, interview, template] = ['SKILL.md', 'references/interview.md', 'references/template.md'].map(read);
    assert.match(guide, /sibling skill at `\.\.\/expressivecss\/` \(call it `<base>`\)/);
    for (const [, target] of guide.matchAll(/\]\((\.\/[^)#\s]+)/g)) assert.ok(existsSync(new URL(target, root)), `missing ${target}`);
    for (const [, path] of `${guide}${interview}${template}`.matchAll(/`<base>\/([^`\s]+)`/g)) {
      assert.ok(existsSync(new URL(path, skillDirectory)), `<base>/${path} does not exist`);
    }
    assert.match(skill, /`DESIGN\.md`[\s\S]*sibling `expressivecss-design-md` skill/, 'root skill does not route to DESIGN.md');

    // The template's YAML records the bundled framework defaults, so it must follow the Sass sources.
    const shape = readFileSync(new URL('../src/sass/tokens/_shape.scss', import.meta.url), 'utf8');
    const corners = [...template.matchAll(/^ {2}(none|extra-small|small|medium|large|extra-large|full): (\S+)$/gm)];
    assert.equal(corners.length, 7);
    for (const [, step, value] of corners) assert.match(shape, new RegExp(`--md-sys-shape-corner-${step}: ${value};`));
    const steps = Object.fromEntries([...spacingSass.match(/\$spacing-values: \(([^)]+)\)/)[1].matchAll(/"(\w+)": ([\w.]+)/g)].map(([, name, value]) => [name, value]));
    const spacing = { xs: steps['1'], sm: steps['2'], md: steps['4'], lg: steps['5'], xl: steps['6'] };
    for (const [name, value] of Object.entries(spacing)) assert.match(template, new RegExp(`^ {2}${name}: ${value}$`, 'm'));
    const panes = readFileSync(new URL('../src/sass/components/_panes.scss', import.meta.url), 'utf8');
    for (const [name, pattern] of [['margin-compact', /--md-comp-pane-margin: (\d+px)/], ['gutter', /--md-comp-pane-gap: (\d+px)/]]) {
      assert.match(template, new RegExp(`^ {2}${name}: ${panes.match(pattern)[1]}$`, 'm'));
    }
    assert.ok(panes.includes('--md-comp-pane-margin: 24px;') && /^ {2}margin-medium: 24px$/m.test(template));
    const typeTable = readFileSync(foundationReferenceUrls.typography, 'utf8');
    const roles = [...template.matchAll(/^ {2}([a-z]+-[a-z]+):\n {4}fontFamily: Roboto\n {4}fontSize: (\S+)\n {4}fontWeight: (\d+)\n {4}lineHeight: (\S+)\n {4}letterSpacing: (\S+)$/gm)];
    assert.ok(roles.length >= 4, 'template lost its typography roles');
    for (const [, role, size, weight, height, tracking] of roles) {
      assert.ok(typeTable.includes(`| \`.${role}\` | \`${size}\` | \`${height}\` | \`${weight}\` | \`${tracking}\` |`), `${role} differs from the type scale`);
    }
  });

  test('the review skill preserves requested fixes and uses portable delegation and references', () => {
    const review = readFileSync(new URL('../skills/expressivecss-review/SKILL.md', import.meta.url), 'utf8');
    assert.match(readSkillMetadata(review).description, /scored or multi-specialist UI/);
    assert.doesNotMatch(review, /Use whenever|run_in_background|Spawn all five in one message|"fixes" in a request means/);
    assert.match(review, /If the user also requests fixes/);
    assert.match(review, /Respect its concurrency limit/);
    const template = new URL('../skills/expressivecss-review/references/report-template.md', import.meta.url);
    assert.ok(review.includes('./references/report-template.md'));
    assert.ok(existsSync(template));
  });

  test('App behavior extraction ignores fenced examples and leaves other sections alone', async () => {
    const { splitAppBehavior } = await import('../scripts/lib/markdown-sections.mjs');
    const fence = '```';
    const decoy = `Intro.\n\n${fence}md\n### App behavior\n# a comment\n---\n${fence}\n\n### App behavior\n\nReal text.\n\n${fence}sh\n# install\n---\n${fence}\n\nMore text.\n\n### Next\n\nAfter.`;
    const split = splitAppBehavior(decoy, 2);
    assert.equal(split.behavior, `#### App behavior\n\nReal text.\n\n${fence}sh\n# install\n---\n${fence}\n\nMore text.\n\n`);
    assert.equal(split.rest, `Intro.\n\n${fence}md\n### App behavior\n# a comment\n---\n${fence}\n\n### Next\n\nAfter.`);
    assert.deepEqual(splitAppBehavior('Text only.\n\n### Other\n\nMore.', 2), { rest: 'Text only.\n\n### Other\n\nMore.', behavior: '' });
    assert.equal(splitAppBehavior('### App behavior\n\nFirst.\n\n---', 2).behavior, '#### App behavior\n\nFirst.\n\n');
    assert.equal(splitAppBehavior('Sheet.\n\n#### App behavior\n\nNested.', 3).behavior, '#### App behavior\n\nNested.\n\n');
    const emoji = splitAppBehavior(`${fence}html\n<button>💾 Save</button>\n${fence}\n\n### App behavior\n\nKeep 💾 the label.\n\n### Next`, 2);
    assert.equal(emoji.behavior, '#### App behavior\n\nKeep 💾 the label.\n\n');
    assert.equal(emoji.rest, `${fence}html\n<button>💾 Save</button>\n${fence}\n\n### Next`);
    assert.deepEqual(splitAppBehavior(`${fence}html\n<button>💾 Save</button>\n${fence}\n\n### App behavior\n\nKeep the label.`, 2),
      { rest: `${fence}html\n<button>💾 Save</button>\n${fence}\n`, behavior: '#### App behavior\n\nKeep the label.\n\n' });
  });

  const appBehaviorOf = (slug) => {
    const guide = readFileSync(new URL(`components/${slug}.md`, skillDirectory), 'utf8');
    const start = guide.indexOf('#### App behavior');
    assert.ok(start > guide.indexOf('#### Syntax') && start < guide.indexOf('#### Rules'), `${slug} App behavior sits between Syntax and Rules`);
    const also = guide.indexOf('#### Also documented');
    if (also >= 0) assert.ok(also > start && !/App behavior/.test(guide.slice(also)), `${slug} Also documented follows App behavior and leaves it out`);
    return { guide, behavior: guide.slice(start, guide.indexOf('\n#### ', start + 1)) };
  };

  test('the snackbar and lists guides carry the Undo App behavior for a removal people can get back', () => {
    const behaviorOf = (slug) => {
      const { guide, behavior } = appBehaviorOf(slug);
      assert.doesNotMatch(guide.slice(guide.indexOf('#### Contract'), guide.indexOf('#### Syntax')), /App behavior|pagehide|event\.detail/);
      return { guide, behavior };
    };
    const { guide: snackbarGuide, behavior: snackbar } = behaviorOf('snackbar');
    assert.match(snackbarGuide, /#### Syntax\n\n```js\nnew Expressive\.Snackbar\(\{ text: 'Photo saved to album' \}\);/);
    for (const phrase of ["action: 'Undo'", 'replace: true', 'onAction', 'completeCallback', 'pagehide', 'keepalive', 'displayLength', "can't be undone"]) {
      assert.ok(snackbar.includes(phrase), `snackbar App behavior lacks ${phrase}`);
    }
    assert.ok(Buffer.byteLength(snackbar) <= 2048, `snackbar App behavior is ${Buffer.byteLength(snackbar)} bytes`);
    const { guide: listsGuide, behavior: lists } = behaviorOf('lists');
    assert.match(listsGuide, /#### Syntax\n\n```html\n<ul class="list">/);
    for (const phrase of ['Undo', 'event.detail', 'focus', 'empty state']) {
      assert.ok(lists.includes(phrase), `lists App behavior lacks ${phrase}`);
    }
    assert.ok(Buffer.byteLength(lists) <= 1024, `lists App behavior is ${Buffer.byteLength(lists)} bytes`);
    const contracts = readFileSync(new URL('references/behavior-contracts.md', skillDirectory), 'utf8');
    assert.doesNotMatch(contracts, /Delete draft\?/);
    assert.match(contracts, /can't be undone/);
  });

  test('the text field and fieldset guides carry the submit flow App behavior', () => {
    const { guide, behavior } = appBehaviorOf('text-fields');
    for (const phrase of ['novalidate', 'validateField', 'aria-invalid', 'focus', 'required', 'autocomplete', 'spellcheck', 'inputmode', 'type="number"', '…', 'placeholder=" "', '`v` flag']) {
      assert.ok(behavior.includes(phrase), `text field App behavior lacks ${phrase}`);
    }
    assert.ok(Buffer.byteLength(behavior) <= 2048, `text field App behavior is ${Buffer.byteLength(behavior)} bytes`);
    const syntax = guide.slice(guide.indexOf('#### Syntax'), guide.indexOf('#### ', guide.indexOf('#### Syntax') + 1));
    assert.match(syntax, /name="/);
    assert.match(syntax, /autocomplete="/);
    assert.match(appBehaviorOf('fieldsets').behavior, /App behavior in the text field guide/);
    for (const input of syntax.match(/<input\b[^>]*>/g) ?? []) assert.match(input, /\bname="/, `${input} lacks name`);
  });

  test('the tabs and data table guides carry the URL state App behavior', () => {
    const { behavior: tabs } = appBehaviorOf('tabs');
    for (const phrase of ['replaceState', 'expressive:change', '.active', 'AutoInit()', 'read the whole URL', 'select(id)']) {
      assert.ok(tabs.includes(phrase), `tabs App behavior lacks ${phrase}`);
    }
    const { behavior: table } = appBehaviorOf('data-table');
    for (const phrase of ['replaceState', 'expressive:filter', 'expressive:sort', 'expressive:page', 'sync(wrapper)', 'showPage', 'read the whole URL', '.textContent']) {
      assert.ok(table.includes(phrase), `data table App behavior lacks ${phrase}`);
    }
    for (const behavior of [tabs, table]) assert.ok(Buffer.byteLength(behavior) <= 2048, `App behavior is ${Buffer.byteLength(behavior)} bytes`);
  });

  test('the buttons guide carries the App behavior subsection for a command that waits on a request', () => {
    const { guide, behavior } = appBehaviorOf('buttons');
    for (const phrase of ['…', 'aria-busy="true"', 'before any `await`', 'finally', '300ms', '500ms', 'native form post']) {
      assert.ok(behavior.includes(phrase), `App behavior lacks ${phrase}`);
    }
    assert.ok(Buffer.byteLength(behavior) <= 1536, `buttons App behavior is ${Buffer.byteLength(behavior)} bytes`);
    assert.doesNotMatch(behavior, /^---$/m);
    assert.doesNotMatch(guide.slice(guide.indexOf('#### Contract'), guide.indexOf('#### Syntax')), /App behavior|aria-disabled/);
    assert.match(guide, /#### Syntax\n\n```html\n<button>Create<\/button>/);
  });

  test('the quality inspector labels finished-app findings and the orchestrator keeps the labels', () => {
    const inspector = readFileSync(new URL('../skills/expressivecss-review/agents/quality-inspector.md', import.meta.url), 'utf8');
    const review = readFileSync(new URL('../skills/expressivecss-review/SKILL.md', import.meta.url), 'utf8');
    for (const area of ['loading', 'destructive', 'url-state', 'submit-flow']) {
      assert.ok(inspector.includes(`\`finished-app:${area}\``), `the inspector lacks finished-app:${area}`);
      assert.ok(review.includes(`\`finished-app:${area}\``), `the severity anchors lack finished-app:${area}`);
    }
    const start = inspector.indexOf('3. **States.**');
    const end = inspector.indexOf('4. **WCAG 2.2.**');
    assert.ok(start >= 0 && end > start, 'the states check moved');
    const states = inspector.slice(start, end);
    assert.doesNotMatch(states, /async actions with no loading indicator/, 'command buttons moved to the finished-app check');
    assert.match(states, /control other than a command button/, 'the states check lost other async controls');
    assert.match(states, /Command buttons that wait on a request belong to check 5/);
    assert.ok(inspector.includes('5. **Finished-app behavior.**'), 'the inspector lacks check 5');
    const scoring = review.slice(review.indexOf('## 5. Score'), review.indexOf('## 6. Write the report'));
    assert.match(scoring, /- Major: a finished-app rubric failure/);
    assert.match(scoring, /- Polish: the finished-app details/);
    assert.match(scoring, /keeps both IDs/);
    assert.match(review, /Keep the `finished-app:<area>` label/);
    assert.match(review, /finished-app rubric applies on a `mismatch`/);
  });

  test('is a portable root skill with a concise discovery trigger', () => {
    assert.ok(skill.startsWith('---\n'));
    assert.ok(bodyStart > 4, 'frontmatter is not closed');
    assert.match(frontmatter, /^name: expressivecss$/m);
    assert.match(frontmatter, /^  author: BaezFJ$/m);
    assert.match(frontmatter, /^  version: "0\.17\.0"$/m);

    const description = readSkillMetadata(skill).description;
    assert.ok(description, 'description is missing');
    assert.ok(description.length <= 400, `description is ${description.length} characters`);
    assert.ok(description.endsWith('.'), 'description is not a sentence');
    for (const scope of ['ExpressiveCSS', '@expressivecss/expressive', 'install', 'theme', 'runtime', 'accessibility', 'contributions']) {
      assert.ok(description.includes(scope), `description omits ${scope}`);
    }
    assert.match(description, /exclude.*without ExpressiveCSS/i);
    assert.doesNotMatch(skill, /\/home\/|[A-Z]:\\Users\\/, 'skill contains a machine-local path');
    assert.doesNotMatch(skill, /\]\(\.\.\//, 'root skill links outside the portable skill directory');
    for (const [, target] of skill.matchAll(/\]\((\.\/[^)#\s]+)/g)) {
      assert.ok(existsSync(new URL(target, skillUrl)), `root skill links to missing ${target}`);
    }
  });

  test('routes each task to a focused guide with valid frontmatter', () => {
    for (const path of supportGuides) {
      assert.ok(body.includes(`](${`./${path}`})`), `${path} is not linked from the root skill`);
      const url = new URL(path, skillDirectory);
      assert.ok(existsSync(url), `${path} does not exist`);
      const guide = readFileSync(url, 'utf8');
      assert.ok(guide.startsWith('---\n'), `${path} has no frontmatter`);
      assert.match(guide, new RegExp(`^name: ${path.split('/')[0]}$`, 'm'));
      const description = readSkillMetadata(guide).description;
      assert.ok(description, `${path} has no description`);
      assert.ok(description.length <= 400, `${path} description is too long`);
      assert.ok(description.endsWith('.'), `${path} description is not a sentence`);
      assert.doesNotMatch(guide, /\/home\/|[A-Z]:\\Users\\/, `${path} contains a machine-local path`);
      assert.doesNotMatch(guide, /\]\(\.\.\/\.\.\//, `${path} links outside the portable skill directory`);
      for (const [, target] of guide.matchAll(/\]\((\.{1,2}\/[^)#\s]+)/g)) {
        assert.ok(existsSync(new URL(target, url)), `${path} links to missing ${target}`);
      }
    }
  });

  test('routes desktop work to a reference that keeps every input working', () => {
    const layout = readFileSync(new URL('expressivecss-layout/SKILL.md', skillDirectory), 'utf8');
    const url = new URL('expressivecss-layout/references/desktop.md', skillDirectory);
    const desktop = readFileSync(url, 'utf8');
    assert.match(body, /\| Page layout, app shell, desktop or breakpoints \| Layout,/);
    assert.ok(layout.includes('](./references/desktop.md)'));
    for (const [, target] of desktop.matchAll(/\]\((\.{1,2}\/[^)#\s]+)/g)) {
      assert.ok(existsSync(new URL(target, url)), `desktop reference links to missing ${target}`);
    }
    assert.match(desktop, /cap and center a single pane[\s\S]*`\.container`/i);
    assert.match(desktop, /navigation bar to a rail at medium[\s\S]*extra-large[\s\S]*`\.navigation-rail\.expanded`/i);
    assert.match(desktop, /replace bottom sheets[\s\S]*context \[menu\][\s\S]*side sheet[\s\S]*`show\(\)`[\s\S]*dialog/i);
    assert.match(desktop, /\| Pull to refresh, or Ctrl\+R \/ Cmd\+R \| A visible Refresh button/);
    assert.match(desktop, /hover must not be the only way/i);
    assert.match(desktop, /never to gate a feature/i);
    assert.match(desktop, /`event\.defaultPrevented`[\s\S]*editable field/);
    assert.match(desktop, /Do not take over browser or assistive technology shortcuts/);
  });

  test('teaches the parts of a layout and adaptive design', () => {
    const layout = readFileSync(new URL('expressivecss-layout/SKILL.md', skillDirectory), 'utf8');
    const url = new URL('expressivecss-layout/references/adaptive-design.md', skillDirectory);
    const adaptive = readFileSync(url, 'utf8');
    assert.ok(layout.includes('](./references/adaptive-design.md)'));
    for (const [, target] of adaptive.matchAll(/\]\((\.{1,2}\/[^)#\s]+)/g)) {
      assert.ok(existsSync(new URL(target, url)), `adaptive design reference links to missing ${target}`);
    }
    for (const part of ['Window', 'Grid', 'Bars', 'Rails', 'Panes', 'Containment', 'Drag handles', 'Rulers']) {
      assert.match(adaptive, new RegExp(`^\\| ${part} \\|`, 'm'), `parts table omits ${part}`);
    }
    assert.match(adaptive, /Every piece of content belongs in a pane/);
    assert.match(adaptive, /Implicit grouping[\s\S]*Explicit grouping/);
    assert.match(adaptive, /\| People \|[\s\S]*\| Devices \|[\s\S]*\| Usage \|/);
    assert.match(adaptive, /Show and hide[\s\S]*Levitate[\s\S]*Reflow/);
    assert.match(adaptive, /\*\*Resizing\.\*\*[\s\S]*\*\*Showing and hiding\.\*\*[\s\S]*\*\*Presentation changes\.\*\*/);
  });

  test('keeps the canonical layouts on Material feed, list-detail and supporting pane guidance', () => {
    const url = new URL('expressivecss-layout/references/canonical-layouts.md', skillDirectory);
    const canonical = readFileSync(url, 'utf8');
    for (const [, target] of canonical.matchAll(/\]\((\.{1,2}\/[^)#\s]+)/g)) {
      assert.ok(existsSync(new URL(target, url)), `canonical layouts reference links to missing ${target}`);
    }
    for (const heading of ['Feed', 'List-detail', 'Supporting pane', 'Custom and layered layouts']) {
      assert.match(canonical, new RegExp(`^## ${heading}$`, 'm'), `canonical layouts reference omits ${heading}`);
    }
    assert.match(canonical, /\| Compact or medium \| Below the focus pane \| Flexible \|/);
    assert.match(canonical, /\| Expanded and wider \| Leading or trailing side \| Fixed, 360px \|/);
    assert.match(canonical, /grid-template-columns: minmax\(0, 1fr\) 360px/);
    assert.match(canonical, /On a foldable, the same rules apply/);
    assert.match(canonical, /Back button: only in the single-pane detail view/);
  });

  test('gives every Material breakpoint its panes, navigation and widths', () => {
    const url = new URL('expressivecss-layout/references/breakpoints.md', skillDirectory);
    const breakpoints = readFileSync(url, 'utf8');
    for (const [, target] of breakpoints.matchAll(/\]\((\.{1,2}\/[^)#\s]+)/g)) {
      assert.ok(existsSync(new URL(target, url)), `breakpoints reference links to missing ${target}`);
    }
    for (const name of ['Compact', 'Medium', 'Expanded', 'Large', 'Extra-large']) {
      assert.match(breakpoints, new RegExp(`^\\| ${name} \\|`, 'm'), `breakpoint table omits ${name}`);
    }
    assert.match(breakpoints, /^## Breakpoint by breakpoint$/m);
    assert.match(breakpoints, /`\.m6` and `\.m6`/);
    assert.match(breakpoints, /navigation bar with two/);
    assert.match(breakpoints, /--md-comp-pane-list-width: 412px/);
    assert.match(breakpoints, /top quarter of the screen is hard to reach/);
    assert.doesNotMatch(breakpoints, /`\.m4` and `\.m8`/);
  });

  test('maps Material grids, spacing, density and dp onto the web', () => {
    const url = new URL('expressivecss-layout/references/grids-and-spacing.md', skillDirectory);
    const grids = readFileSync(url, 'utf8');
    for (const [, target] of grids.matchAll(/\]\((\.{1,2}\/[^)#\s]+)/g)) {
      assert.ok(existsSync(new URL(target, url)), `grids and spacing reference links to missing ${target}`);
    }
    for (const heading of ['Grids', 'Rulers and alignment', 'Spacing', 'Density', 'Pixel density and dp']) {
      assert.match(grids, new RegExp(`^## ${heading}$`, 'm'), `grids and spacing reference omits ${heading}`);
    }
    assert.match(grids, /spacing system adapts to breakpoints and density settings/);
    assert.match(grids, /48 by 48 CSS pixels/);
    assert.match(grids, /Make density opt-in/);
    assert.match(grids, /Read a Material dp value as the same number of CSS pixels/);
  });

  test('keeps the scaffold reference on Material pane adaptation, resizing and focus', () => {
    const url = new URL('expressivecss-design/references/scaffold.md', skillDirectory);
    const scaffold = readFileSync(url, 'utf8');
    for (const [, target] of scaffold.matchAll(/\]\((\.{1,2}\/[^)#\s]+)/g)) {
      assert.ok(existsSync(new URL(target, url)), `scaffold reference links to missing ${target}`);
    }
    for (const presentation of ['Co-planar', 'Floating', 'Docked']) {
      assert.match(scaffold, new RegExp(`^\\| ${presentation} \\|`, 'm'), `presentation table omits ${presentation}`);
    }
    assert.match(scaffold, /\*\*Show and hide\.\*\*[\s\S]*\*\*Levitate\.\*\*[\s\S]*\*\*Reflow\.\*\*/);
    assert.match(scaffold, /360dp and 412dp/);
    assert.match(scaffold, /\*\*Persistent resizing\*\*[\s\S]*\*\*Temporary resizing\*\*/);
    assert.match(scaffold, /### Focus across panes[\s\S]*\*\*Co-planar panes\*\*[\s\S]*\*\*Modal floating panes\*\*[\s\S]*\*\*Non-modal floating panes\*\*[\s\S]*\*\*Docked panes\*\*/);
  });

  test('lets the generated decision index own every component guide exactly once', () => {
    assert.match(decisionIndex, /^<!-- Generated by scripts\/gen-expressivecss-skill\.mjs\. Do not edit\. -->/);
    assert.equal(componentFiles.length, 44);
    assert.deepEqual([...componentLinks].sort(), componentFiles);
    assert.equal(new Set(componentLinks).size, componentLinks.length, 'a component guide is listed more than once');
    assert.doesNotMatch(body, /\]\(\.\/components\/[a-z-]+\.md\)/, 'root skill duplicates the generated inventory');
    assert.match(body, /decision index[\s\S]*owns the complete component inventory/i);
    assert.match(body, /uncertain.*read all plausible candidate guides before choosing/i);

    for (const name of componentFiles) {
      const guideUrl = new URL(name, componentsDirectory);
      const guide = readFileSync(guideUrl, 'utf8');
      assert.match(guide, /^<!-- Generated by scripts\/gen-expressivecss-skill\.mjs\. Do not edit\. -->/);
      const title = guide.match(/^### (.+)$/m)?.[1];
      assert.equal(title, componentEntries.find((entry) => entry.name === name)?.label);
      assert.match(guide, /\[Component documentation\]\(https:\/\/www\.expressivecss\.com\/.+\.html\.md\)/);
      const sourcePath = guide.match(
        /\[Repository source\]\(https:\/\/github\.com\/BaezFJ\/ExpressiveCSS\/blob\/master\/(docs\/src\/pages\/.+\.astro)\)/,
      )?.[1];
      assert.ok(sourcePath, `${name} has no portable repository source link`);
      assert.ok(existsSync(new URL(`../${sourcePath}`, import.meta.url)), `${name} source link is broken`);
      assert.match(guide, /#### Contract/);
      assert.match(guide, /#### Syntax\n\n```(?:html|js)/);
      assert.match(guide, /#### Rules/);
      const syntax = guide.match(/#### Syntax\n\n```(?:html|js)\n([\s\S]+?)\n```/)?.[1];
      assert.ok(syntax, `${name} has no complete syntax example`);
      const syntaxClasses = [...syntax.matchAll(/class=["']([^"']+)["']/g)]
        .flatMap((match) => match[1].split(/\s+/));
      assert.deepEqual(
        syntaxClasses.filter((className) => retiredClasses.has(className)),
        [],
        `${name} must not teach retired classes`,
      );
      assert.doesNotMatch(syntax, /href="#!?"/, `${name} teaches a placeholder link`);
      assert.doesNotMatch(guide, /\]\(\.\.\/\.\.\//, `${name} links outside the portable skill directory`);
      assert.doesNotMatch(guide, /\]\(#[^)]+\)/, `${name} contains a fragment from its source document`);
      assert.doesNotMatch(guide, /\/home\/|[A-Z]:\\Users\\/, `${name} contains a machine-local path`);
    }
  });

  test('keeps generated contracts focused on the selected component', () => {
    const guide = (name) => readFileSync(new URL(name, componentsDirectory), 'utf8');
    assert.match(guide('snackbar.md'), /#### Syntax\n\n```js\nnew Expressive\.Snackbar/);
    assert.doesNotMatch(guide('buttons.md'), /The FAB's actions|aria-expanded/);
    assert.doesNotMatch(guide('date-picker.md'), /A <dialog> takes no name/);
    assert.doesNotMatch(guide('time-picker.md'), /A <dialog> takes no name/);
    assert.doesNotMatch(guide('chips.md'), /^\| Type \|/m);
    assert.doesNotMatch(guide('progress.md'), /\]\(#loading-indicator\)/);
    const appBar = guide('app-bar.md');
    assert.match(appBar, /AppBar/);
    assert.match(appBar, /search-bar/);
    assert.match(appBar, /headline-medium/);
    assert.match(appBar, /display-small/);
    assert.match(appBar, /hgroup/);
    assert.match(appBar, /collaps/);
    assert.match(appBar, /headline that names the page.*1–2 essential actions/s);
    assert.match(appBar, /page actions in a toolbar/);
    assert.match(appBar, /fills with `surface-container`.*actions stay reachable/s);
    assert.match(appBar, /hiding on scroll and a transparent bar/);
    assert.match(appBar, /Known boundary: header\.hide-on-scroll follows the window's scroll/);
    assert.match(appBar, /#### App behavior[\s\S]*Never truncate it[\s\S]*not an overflow menu[\s\S]*contains the word Search[\s\S]*3:1 contrast[\s\S]*leading button first in the DOM/);
    assert.doesNotMatch(appBar.split('#### App behavior')[0], /more_vert/, 'examples still teach an overflow menu');
    const navigationBar = guide('navigation-bar.md');
    assert.match(navigationBar, /fewer than three destinations use tabs; with more than five.*modal expanded navigation rail/s);
    assert.match(navigationBar, /medium window: variant\. Use horizontal items/);
    assert.match(navigationBar, /#### App behavior[\s\S]*1–2 words[\s\S]*Exactly one destination carries `aria-current="page"`[\s\S]*scrolls its page to the top[\s\S]*cannot detect a screen reader, so keep the bar shown[\s\S]*Tab moves between destinations/);
    assert.match(navigationBar, /56dp pill behind the icon, fills the glyph and turns its label bold in `secondary`/);
    assert.doesNotMatch(navigationBar, /Known boundary/);
    const navigationRail = guide('navigation-rail.md');
    assert.match(navigationRail, /compact windows always use a navigation bar/);
    assert.match(navigationRail, /medium window: variant\. Use the collapsed rail, or a navigation bar/);
    assert.match(navigationRail, /turns its label `secondary`.*label-large text on one row 8dp apart/s);
    assert.match(navigationRail, /#### App behavior[\s\S]*never both at once[\s\S]*one-word label[\s\S]*Never truncate labels[\s\S]*Exactly one destination carries `aria-current="page"`[\s\S]*Never hide the collapsed rail[\s\S]*`menu_open`[\s\S]*Tab moves between destinations/);
    assert.match(navigationRail, /`--md-comp-nav-rail-container-color` to `surface-container`/);
    assert.match(navigationRail, /expanded, it moves beside the label/);
    assert.match(navigationRail, /Up and Down arrow keys, which move between destinations/);
    assert.doesNotMatch(navigationRail, /Known boundary/);
  });

  test('keeps the generated Cards guide load-bearing contract complete', () => {
    const cards = readFileSync(new URL('cards.md', componentsDirectory), 'utf8');
    assert.match(cards, /direct [`<]*a\.primary-action/);
    assert.match(cards, /no second (?:link|action|control)/);
    assert.match(cards, /dragged.*picked-up.*16%.*hovered.*pressed/is);
    assert.match(cards, /horizontal.*below 600px/is);
    assert.match(cards, /button\.card-reveal-trigger\[type="button"\]/);
    assert.match(cards, /exactly one identified direct [`<]*aside/);
    assert.match(cards, /rejected.*remain visible/is);
    assert.match(cards, /closest [`<]*article.*outer reveal panel/is);
    assert.match(cards, /aria-controls.*aria-expanded.*inert.*Escape.*focus/is);
  });

  test('keeps card actions out of navigation landmarks', () => {
    assert.doesNotMatch(m3Guidelines, /Actions \(`<nav>` of buttons/);
    assert.match(m3Guidelines, /Actions \(`<div class="actions">` of buttons/);
  });

  test('keeps generated component guides synchronized with their sources', () => {
    assert.equal(
      packageJson.scripts['build:skill'],
      'node scripts/gen-expressivecss-skill.mjs',
    );
    const result = spawnSync(process.execPath, ['scripts/gen-expressivecss-skill.mjs', '--check'], {
      cwd: new URL('..', import.meta.url),
      encoding: 'utf8',
    });
    assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
    assert.match(result.stdout, /44 ExpressiveCSS and 57 ExpressiveCSS extras component guides are current\./);
    const bundled = JSON.parse(readFileSync(new URL('../mcp/expressivecss/component-guides.json', import.meta.url), 'utf8'));
    assert.equal(bundled.guides.length, 101);
  });

  test('assigns authority by question and version', () => {
    for (const url of [
      'https://www.expressivecss.com/m3-guidelines.md',
      'https://www.expressivecss.com/llm.md',
      'https://github.com/BaezFJ/ExpressiveCSS/blob/master/semantics.json',
      'https://www.expressivecss.com/SEMANTICS.md',
      'https://github.com/BaezFJ/ExpressiveCSS/blob/master/docs/agents/expressivecss-skill-research.md',
    ]) {
      assert.ok(skill.includes(`](${url})`), `${url} is not linked`);
    }

    assert.match(body, /## Authority by question/);
    assert.doesNotMatch(body, /Resolve decisions in this order/);
    assert.match(body, /\*\*Design intent:\*\*.*component choice.*adaptive behavior/);
    assert.match(body, /\*\*Shipped contract:\*\*.*elements.*classes.*options.*methods/);
    assert.match(body, /\*\*Authored semantics:\*\*.*semantics\.json/);
    assert.match(body, /\*\*Runtime truth:\*\*.*Sass.*TypeScript.*tests/);
    assert.match(body, /older versions.*installed sources.*matching tag/is);
  });

  test('keeps the load-bearing design, usage, runtime, theme, and accessibility rules', () => {
    const install = readFileSync(new URL('expressivecss-install/SKILL.md', skillDirectory), 'utf8');
    const design = readFileSync(new URL('expressivecss-design/SKILL.md', skillDirectory), 'utf8');
    const usage = readFileSync(new URL('expressivecss-usage/SKILL.md', skillDirectory), 'utf8');
    const runtime = readFileSync(new URL('expressivecss-runtime/SKILL.md', skillDirectory), 'utf8');
    const theming = readFileSync(new URL('expressivecss-theming/SKILL.md', skillDirectory), 'utf8');
    const accessibility = readFileSync(new URL('expressivecss-accessibility/SKILL.md', skillDirectory), 'utf8');

    assert.match(install, /https:\/\/www\.expressivecss\.com\/index\.html\.md/);
    assert.doesNotMatch(install, /getting-started\.html\.md/);
    assert.match(install, /older.*installed version.*node_modules.*matching repository tag/is);
    assert.match(design, /new surface|refinement|redesign/i);
    assert.match(design, /Material 3 Expressive/);
    assert.match(design, /brand.*tokens/i);
    assert.match(design, /Compact.*Medium.*Expanded.*Large.*Extra-large/s);
    assert.match(design, /loading.*empty.*error.*success/s);
    assert.match(design, /48 by 48 dp/);
    assert.doesNotMatch(design, /44(?:×|x| by )44/);
    assert.match(design, /semantics contract.*authored semantics/i);
    assert.match(design, /Roboto.*Noto.*tokens/s);
    assert.doesNotMatch(design, /density/i);
    assert.match(design, /independent.*review/i);
    assert.match(design, /two.*inspection rounds/i);
    assert.doesNotMatch(design, /imitate|clone|pixel-match/i);
    assert.match(research, /source that owns each question/);
    assert.doesNotMatch(research, /use this order/);
    assert.match(research, /`semantics\.json` governs authored element choice/);
    assert.match(research, /does \*\*not\*\* import.*font prohibitions.*aesthetic bans/s);
    assert.match(changelog, /every reachable state/);
    assert.match(usage, /`\.loading-indicator` for a short indeterminate wait/);
    assert.match(usage, /`\.icon-button` for the Material 3 icon-button component/);
    assert.match(usage, /`\.button\.circle` is the older round common-button form/);
    assert.match(runtime, /Never use `AutoInit\(\)` and `Component\.init\(\)` on the same element/);
    assert.match(runtime, /Add `no-autoinit`/);
    assert.match(runtime, /current\?\.destroy\(\)/);
    assert.match(theming, /live `--md-sys-color-\*` tokens/);
    assert.match(theming, /color-mix\(in oklab/);
    assert.match(accessibility, /48 by 48 dp/);
    assert.match(accessibility, /composite roles/);
    assert.doesNotMatch(accessibility, /presence of state attributes/);
    assert.match(accessibility, /explicitly requires? at author time/);
  });

  test('bundles the design rules an agent needs before opening a component guide', () => {
    const rulesUrl = new URL('references/design-rules.md', skillDirectory);
    assert.ok(existsSync(rulesUrl), 'design rules reference is missing');
    const rules = readFileSync(rulesUrl, 'utf8');
    assert.match(rules, /^<!-- Generated by scripts\/gen-expressivecss-skill\.mjs\. Do not edit\. -->/);
    for (const heading of ['## Hard rules', '## 1.2 What changes with window size', '## 1.4 Navigation by window size', '## 3. Component chooser', '### 3.3 “How does the product talk back?”', '## 12. Screen recipes', '## 13. Quick anatomy cheat sheet', '## 14. Name map']) {
      assert.ok(rules.includes(heading), `design rules omit ${heading}`);
    }
    // Every copied bullet and table row still exists in its source, so the file cannot drift.
    for (const line of rules.split('\n').filter((entry) => /^[-|]/.test(entry))) {
      assert.ok(m3Guidelines.includes(line), `design rules line is not in m3-guidelines.md: ${line}`);
    }
    assert.match(rules, /Chips come in sets/);
    assert.match(rules, /\| `\.btn`, `\.btn-large`, `\.btn-flat` \| `<button>`/);
    assert.doesNotMatch(rules, /\]\((?:\.\.\/|llm\.md|#)/, 'design rules link outside the portable skill directory');

    assert.match(body, /\*\*Design intent:\*\* the bundled \[design rules\]\(\.\/references\/design-rules\.md\)/);
    assert.match(body, /When no component is named, pick one with the chooser/);
    const design = readFileSync(new URL('expressivecss-design/SKILL.md', skillDirectory), 'utf8');
    assert.match(design, /\[design rules\]\(\.\.\/references\/design-rules\.md\).*component chooser/);
    assert.match(design, /16px on Compact and 24px from Medium/);
    assert.match(design, /--md-comp-pane-margin/);
    assert.match(design, /Button labels are verbs/);
    const usage = readFileSync(usageGuideUrl, 'utf8');
    assert.match(usage, /name map in the \[design rules\]\(\.\.\/references\/design-rules\.md\)/);
    const install = readFileSync(new URL('expressivecss-install/SKILL.md', skillDirectory), 'utf8');
    assert.match(install, /<!doctype html>\n<html lang="en" theme="auto">/);
    assert.match(install, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
    assert.match(install, /`theme` attribute only works on `<html>`/);
  });

  test('inlines JavaScript component options and methods from llm.md', () => {
    const llm = readFileSync(new URL('../llm.md', import.meta.url), 'utf8');
    const guide = (name) => readFileSync(guideUrlFor(name), 'utf8');
    const tabs = guide('tabs.md');
    assert.match(tabs, /#### Options\n\n\| Name \| Type \| Default \| Description \|/);
    assert.match(tabs, /^\| `swipeable` \| Boolean \| `false` \|/m);
    assert.match(tabs, /#### Methods\n\n- `\.select\(\)`: /);
    assert.match(tabs, /- `\.destroy\(\)`: /);
    assert.match(guide('scrollspy.md'), /- `\.destroy\(\)`: Disconnect the section's observer, restore its original offset style, and update the current link within its group\. Repeated destruction is safe\./);
    assert.doesNotMatch(guide('buttons.md'), /#### Options|#### Methods/);
    // Carousel documents its methods in prose rather than headings; keep them and the pause contract.
    const carousel = guide('carousel.md');
    assert.match(carousel, /#### Methods\n\n`next\(\)` and `prev\(\)`[^\n]*`destroy\(\)`/);
    assert.match(carousel, /pause contract is mandatory/);
    assert.doesNotMatch(carousel, /#### Methods[\s\S]*(```|^> )[\s\S]*#### Rules/m);
    for (const line of tabs.split('\n').filter((entry) => entry.startsWith('| `'))) {
      assert.ok(llm.includes(line), `tabs option row is not in llm.md: ${line}`);
    }
    // Options belong to a component guide or a secondary behavior contract, except Auto Init.
    // Lightbox nests one level deeper.
    const optionCount = [...componentFiles, ...extrasComponentFiles].filter((name) => /#### Options/.test(guide(name))).length;
    const secondary = readFileSync(new URL('references/behavior-contracts.md', skillDirectory), 'utf8');
    const secondaryCount = (secondary.match(/^#{3,4} Options$/gm) ?? []).length;
    assert.match(secondary, /`idleDelay`/);
    assert.match(secondary, /`sections`/);
    assert.equal(optionCount + secondaryCount, (llm.match(/^####? Options$/gm) ?? []).length - 1);
    assert.match(guide('lightbox.md'), /#### Options\n\n\|[\s\S]*#### Methods\n\n- `\.open\(\)`/);
  });

  test('maps every public export and Sass partial through the shared catalogue', () => {
    const coreIndex = readFileSync(new URL('references/api-index.md', skillDirectory), 'utf8');
    const extrasIndex = readFileSync(new URL('references/api-index.md', extrasSkillDirectory), 'utf8');
    const decisions = JSON.parse(readFileSync(new URL('../docs/src/data/component-decisions.json', import.meta.url), 'utf8'));
    assert.match(skill, /\[API index\]\(\.\/references\/api-index\.md\)/);
    // Core's modular entry; extras pages own @expressivecss/extras exports (docs-coverage checks those).
    assert.deepEqual(PAGES.filter((page) => !isExtrasPage(page.id)).flatMap((page) => page.exports ?? []).sort(), Object.keys(publicApi).sort());
    for (const page of PAGES) {
      // Each skill indexes only its own package; the other skill's index must not list the page.
      const [index, other] = isExtrasPage(page.id) ? [extrasIndex, coreIndex] : [coreIndex, extrasIndex];
      for (const name of page.exports ?? []) {
        assert.ok(index.includes(`| \`${name}\` |`), `API index omits ${name}`);
        assert.ok(!other.includes(`| \`${name}\` |`), `the other skill's API index lists ${name}`);
        const component = decisions.components.find((item) => item.guideSource.pageId === page.id);
        if (component) {
          const guide = readFileSync(guideUrlFor(`${component.slug}.md`), 'utf8');
          assert.ok(guide.includes(`\`${name}\``), `${component.slug} omits its export ${name}`);
        }
      }
      for (const style of page.styles ?? []) {
        const route = page.route === '/' ? '/index.html' : page.route;
        assert.ok(index.includes(`| \`${style}\` | [${page.label}](https://www.expressivecss.com${route}.md) |`), `API index omits owner for ${style}`);
      }
    }
  });

  test('bundles shared behaviors and routes secondary component contracts', () => {
    const contracts = readFileSync(new URL('references/behavior-contracts.md', skillDirectory), 'utf8');
    const runtime = readFileSync(new URL('expressivecss-runtime/SKILL.md', skillDirectory), 'utf8');
    for (const name of ['Copy', 'Theme', 'PaneResize', 'ExpandingCard', 'Dialogs']) {
      assert.ok(contracts.includes(`Export: \`${name}\``), `behavior contracts omit ${name}`);
      assert.ok(runtime.includes(name), `Runtime does not route ${name}`);
    }
    for (const name of ['data-copy-for', 'Copy.textFor', 'expressive:copy', 'Copy.Init()', 'data-theme-set', 'Theme.set', 'Theme.get', 'Theme.sync', 'Theme.Init()', 'PaneResize.width', 'PaneResize.setWidth', 'PaneResize.Init()', 'expanding-card-dialog', 'ExpandingCard.Init()', 'Dialogs.confirm', 'Dialogs.i18n']) {
      assert.ok(contracts.includes(name), `behavior contracts omit ${name}`);
    }
    for (const [file, anchor] of [['icon-buttons', 'copy-button'], ['cards', 'expanding-card'], ['panes', 'resizing'], ['dialogs', 'confirm-from-script']]) {
      const guide = readFileSync(new URL(`components/${file}.md`, skillDirectory), 'utf8');
      assert.ok(guide.includes(`../references/behavior-contracts.md#${anchor}`), `${file} omits its secondary contract`);
    }
    assert.match(runtime, /Static panes are CSS-only; resizing panes use a shared behavior/);
    assert.match(runtime, /modular` installs none/);
  });

  test('keeps definitions referenced by option tables and includes documented events', () => {
    for (const [file, name] of [['autocomplete', 'Autocomplete'], ['date-picker', 'Datepicker'], ['time-picker', 'Timepicker']]) {
      const guide = readFileSync(new URL(`components/${file}.md`, skillDirectory), 'utf8');
      assert.match(guide, /#### (?:Option details|Internationalization)/);
      for (const key of Object.keys(publicApi[name].defaults.i18n)) {
        assert.ok(guide.includes(`i18n.${key}`) || guide.includes(`| \`${key}\` |`), `${file} omits referenced i18n.${key}`);
      }
    }
    const scrollspy = readFileSync(new URL('components/scrollspy.md', extrasSkillDirectory), 'utf8');
    assert.match(scrollspy, /##### getActiveElement[\s\S]*function\(id\)/);
    const hover = readFileSync(new URL('components/hover-card.md', extrasSkillDirectory), 'utf8');
    assert.match(hover, /#### Events[\s\S]*expressive:open[\s\S]*expressive:close/);
  });

  test('chart selection and redraw recipes cover the shipped chart family', () => {
    const charts = readFileSync(new URL('expressivecss-charts/SKILL.md', extrasSkillDirectory), 'utf8');
    const recipes = readFileSync(new URL('expressivecss-charts/references/recipes.md', extrasSkillDirectory), 'utf8');
    for (const page of PAGES.filter((page) => page.exports?.some((name) => name.endsWith('Chart')))) {
      assert.ok(charts.includes(`\`${page.route.slice(1, -5)}\``), `chart chooser omits ${page.id}`);
      for (const name of page.exports) assert.ok(charts.includes(`\`${name}\``), `chart guide omits ${name}`);
    }
    assert.match(charts, /labeled axes and scatter\/bubble/);
    assert.match(charts, /data-watch[\s\S]*watch: true/);
    for (const text of [charts, recipes]) {
      assert.match(text, /LineChart\.getInstance\(figure\)\.update\(\)/);
      assert.doesNotMatch(text, /LineChart\.init\(figure\)/);
      assert.doesNotMatch(text, /no (?:chart has a y axis|y axis labels)|All eight/);
    }
    const timepicker = readFileSync(new URL('components/time-picker.md', skillDirectory), 'utf8');
    assert.doesNotMatch(timepicker, /Do not choose this picker expecting a popup|The clock is inline, not a modal/);
    assert.match(timepicker, /defaults to a visible inline[\s\S]*displayPlugin: 'docked'[\s\S]*'modal'/);
    const datepicker = readFileSync(new URL('components/date-picker.md', skillDirectory), 'utf8');
    assert.doesNotMatch(datepicker, /The calendar is inline, not a modal|Do not choose this picker expecting a popup/);
    assert.match(datepicker, /openByDefault: false[\s\S]*displayPlugin: 'docked'[\s\S]*'modal'/);
  });

  test('covers scroll areas, decorative shapes, glass, Sass and stacking references', () => {
    const helpers = readFileSync(helpersReferenceUrl, 'utf8');
    for (const name of ['.scroll-area', '--scroll-area-thumb-color', '--scroll-area-track-color']) {
      assert.ok(helpers.includes(name));
      assert.ok(compiledCss.includes(name));
    }
    const shape = readFileSync(foundationReferenceUrls.shape, 'utf8');
    const shapes = readFileSync(new URL('../src/sass/utilities/_shapes.scss', import.meta.url), 'utf8');
    for (const [, name] of shapes.matchAll(/^  ([\w-]+): \(/gm)) {
      assert.ok(shape.includes(`\`${name}\``), `shape reference omits ${name}`);
      assert.ok(compiledCss.includes(`.shape-${name}`));
    }
    assert.doesNotMatch(shape, /shape (?:scale|catalogue) remain framework gaps/);
    const elevation = readFileSync(foundationReferenceUrls.elevation, 'utf8');
    const stacking = readFileSync(new URL('../src/sass/tokens/_stacking.scss', import.meta.url), 'utf8');
    for (const [, name] of stacking.matchAll(/^  (--expressive-z-[\w-]+):/gm)) assert.ok(elevation.includes(`\`${name}\``), `stacking reference omits ${name}`);
    const theming = readFileSync(themingGuideUrl, 'utf8');
    assert.match(theming, /references\/glass\.md/);
    const glass = readFileSync(new URL('expressivecss-theming/references/glass.md', skillDirectory), 'utf8');
    assert.match(glass, /surface's parent/);
    assert.match(glass, /--expressive-glass-opacity: 72%/);
    const install = readFileSync(new URL('expressivecss-install/SKILL.md', skillDirectory), 'utf8');
    assert.match(install, /sass\.html\.md/);
    assert.match(install, /sass --pkg-importer=node app\.scss app\.css/);
  });

  test('keeps bundled Markdown file references resolvable', () => {
    for (const file of readdirSync(skillDirectory, { recursive: true }).filter((file) => file.endsWith('.md'))) {
      const url = new URL(file, skillDirectory);
      const text = readFileSync(url, 'utf8');
      for (const [, target] of text.matchAll(/\]\((\.{1,2}\/[^)\s#]+)(?:#[^)\s]+)?\)/g)) {
        assert.ok(existsSync(new URL(target, url)), `${file} links to missing ${target}`);
      }
    }
  });

  test('gives agents exact grid and helper-class references', () => {
    const usage = readFileSync(usageGuideUrl, 'utf8');
    assert.ok(existsSync(gridReferenceUrl), 'grid reference is missing');
    assert.ok(existsSync(helpersReferenceUrl), 'helpers reference is missing');
    assert.match(usage, /\[grid reference\]\(\.\/references\/grid\.md\)/i);
    assert.match(usage, /\[helper-class reference\]\(\.\/references\/helpers\.md\)/i);

    const grid = readFileSync(gridReferenceUrl, 'utf8');
    assert.match(grid, /`\.row`[\s\S]*`\.s1`[–-]`\.s12`[\s\S]*`\.xxl1`[–-]`\.xxl12`/);
    assert.match(grid, /Compact[\s\S]*Medium[\s\S]*Expanded[\s\S]*Large[\s\S]*Extra-large/);
    assert.match(grid, /`\.container`[\s\S]*`\.container\.wide`[\s\S]*`\.container\.max`/);
    assert.match(grid, /`\.offset-\{prefix\}\{1\.\.11\}`/);
    assert.match(grid, /`\.g-0`[–-]`\.g-5`/);
    assert.match(grid, /Do not use `push-\*` or `pull-\*`/);
    assert.match(grid, /wider span class[\s\S]*resets[\s\S]*earlier offset/i);

    const gridClasses = ['container', 'row', 'section', ...Array.from({ length: 6 }, (_, i) => `g-${i}`)];
    for (const prefix of ['s', 'm', 'l', 'xl', 'xxl']) {
      for (let i = 1; i <= 12; i += 1) gridClasses.push(`${prefix}${i}`);
      for (let i = 1; i <= 11; i += 1) gridClasses.push(`offset-${prefix}${i}`);
    }
    for (const className of gridClasses) {
      assert.match(compiledCss, new RegExp(`\\.${className}(?![\\w-])`), `compiled CSS omits .${className}`);
    }

    for (const [name, value] of [['medium', '600px'], ['expanded', '840px'], ['large', '1200px'], ['extra-large', '1600px']]) {
      assert.match(breakpointsSass, new RegExp(`"${name}"\\s*:\\s*${value}`));
      assert.ok(grid.includes(value), `grid reference omits ${value}`);
    }
    for (const [className, multiplier] of [['g-0', '0'], ['g-1', '0.25'], ['g-2', '0.5'], ['g-3', '1'], ['g-4', '1.5'], ['g-5', '3']]) {
      assert.match(gridSass, new RegExp(`\\.${className}\\s*\\{\\s*gap:\\s*(?:calc\\()?${multiplier}`));
      assert.ok(grid.includes(`| \`.${className}\` | ${multiplier} |`), `grid reference has the wrong ${className} multiplier`);
    }

    const helpers = readFileSync(helpersReferenceUrl, 'utf8');
    assert.match(helpers, /`\{m\|p\}\{side\?\}-\{value\}`/);
    assert.match(helpers, /`0`, `1`, `2`, `3`, `4`, `5`, `6`, `auto`/);
    assert.match(helpers, /`auto`[^\n]*(?:margin[^\n]*only|only[^\n]*margin)/i);
    assert.match(helpers, /combine a base `\.hide` with one `\.show-on-\*` class/i);
    for (const className of [
      'valign-wrapper', 'left-align', 'right-align', 'center-align', 'center-on-small-only',
      'divider', 'circle', 'truncate',
      'responsive-img', 'responsive-video', 'video-container', 'hoverable', 'browser-default',
    ]) assert.ok(helpers.includes(`\`.${className}\``), `helpers reference omits .${className}`);
    for (const className of ['z-depth-0', 'z-depth-1', 'z-depth-1-half', 'z-depth-2', 'z-depth-3', 'z-depth-4', 'z-depth-5']) {
      assert.ok(helpers.includes(`\`.${className}\``), `helpers reference omits .${className}`);
      assert.match(compiledCss, new RegExp(`\\.${className}(?![\\w-])`), `compiled CSS omits .${className}`);
    }
    assert.match(helpers, /`\.z-depth-0`[\s\S]*`!important`/);
    assert.match(elevationSass, /"0": none[\s\S]*"1-half":[\s\S]*"5":/);
    // Only the .z-depth-0 utility asks for the flag; the components layer
    // must not, or no unlayered consumer rule could set a shadow.
    assert.match(elevationSass, /@if \$important \{\s*box-shadow: \$shadow !important;/);
    assert.match(helpers, /`\.hide-on-med-and-down`[\s\S]*below 840px/i);
    assert.match(helpers, /`\.hide-on-med-and-up`[\s\S]*600px and above/i);
    assert.doesNotMatch(helpers, /`\.hide-on-med-and-(?:down|up)`[^\n]*alias/i);
    assert.match(helpers, /`\.hoverable`[\s\S]*fixed hover shadow/i);

    const spacingClasses = [];
    for (const prefix of ['m', 'p']) {
      for (const side of ['', 't', 'r', 'b', 'l', 'x', 'y', 's', 'e']) {
        for (const value of ['0', '1', '2', '3', '4', '5', '6']) spacingClasses.push(`${prefix}${side}-${value}`);
        if (prefix === 'm') spacingClasses.push(`${prefix}${side}-auto`);
      }
    }
    for (const className of spacingClasses) {
      assert.match(compiledCss, new RegExp(`\\.${className}(?![\\w-])`), `compiled CSS omits .${className}`);
    }
    assert.doesNotMatch(compiledCss, /\.p[trblxyse]?-auto(?![\w-])/);
    assert.doesNotMatch(compiledCss, /padding(?:-[\w-]+)?:\s*auto\b/);
    for (const [prefix, property] of [['ms', 'margin-inline-start'], ['me', 'margin-inline-end'], ['ps', 'padding-inline-start'], ['pe', 'padding-inline-end']]) {
      assert.match(compiledCss, new RegExp(`\\.${prefix}-3\\s*\\{\\s*${property}:\\s*0\\.75rem\\s*!important;?\\s*\\}`));
    }
    for (const [name, value] of [['0', '0'], ['1', '0.25rem'], ['2', '0.5rem'], ['3', '0.75rem'], ['4', '1rem'], ['5', '1.5rem'], ['6', '3rem'], ['auto', 'auto']]) {
      assert.match(spacingSass, new RegExp(`"${name}"\\s*:\\s*${value.replace('.', '\\.')}`));
      assert.ok(helpers.includes(`| \`${name}\` | \`${value}\` |`), `helpers reference has the wrong spacing value for ${name}`);
    }
    const flexClasses = ['flex', 'inline-flex', 'flex-column', 'flex-wrap', 'justify-start', 'justify-center', 'justify-end', 'justify-between', 'align-start', 'align-center', 'align-end', 'align-stretch', 'flex-1', 'flex-none', 'flex-initial', 'shrink-0', 'shrink-1', 'order-first', 'order-last', 'order-none', ...Array.from({ length: 7 }, (_, i) => `gap-${i}`)];
    assert.match(helpers, /## Flex helpers/);
    assert.match(helpers, /`\.gap-0` to `\.gap-6`/);
    for (const className of flexClasses) {
      if (!className.startsWith('gap-')) assert.ok(helpers.includes(`\`.${className}\``), `helpers reference omits .${className}`);
      assert.match(compiledCss, new RegExp(`\\.${className}(?![\\w-])`), `compiled CSS omits .${className}`);
    }
    assert.match(compiledCss, /\.justify-between\s*\{\s*justify-content:\s*space-between;?\s*\}/);
    assert.match(compiledCss, /\.gap-3\s*\{\s*gap:\s*0\.75rem\s*!important;?\s*\}/);
    assert.doesNotMatch(compiledCss, /\.gap-auto/);
    for (const className of ['min-w-0', 'min-h-0', 'overflow-x-auto', 'overflow-y-auto', 'overflow-hidden', 'start-align', 'end-align', 'break-words', 'text-nowrap', 'text-wrap', 'visually-hidden-focusable']) {
      assert.ok(helpers.includes(`\`.${className}\``), `helpers reference omits .${className}`);
      assert.match(compiledCss, new RegExp(`\\.${className}(?![\\w-])`), `compiled CSS omits .${className}`);
    }
    assert.match(compiledCss, /\.visually-hidden-focusable:not\(:focus-within\)/);
    for (const className of [...new Set([...visibilitySass.matchAll(/\.([a-z][\w-]+)|^\s+\("([a-z][\w-]+)",/gm)].map((match) => match[1] ?? match[2]))]) {
      assert.ok(helpers.includes(`\`.${className}\``), `helpers reference omits .${className}`);
      assert.match(compiledCss, new RegExp(`\\.${className}(?![\\w-])`), `compiled CSS omits .${className}`);
    }

    for (const [name, content] of [['grid', grid], ['helpers', helpers]]) {
      assert.doesNotMatch(content, /\/home\/|[A-Z]:\\Users\\/, `${name} reference contains a machine-local path`);
      assert.doesNotMatch(content, /\]\(\.\.\/\.\.\//, `${name} reference links outside the portable skill directory`);
    }
  });

  test('covers the remaining usage foundations with source-checked references', () => {
    const usage = readFileSync(usageGuideUrl, 'utf8');
    const references = {};
    for (const [name, url] of Object.entries(usageFoundationReferenceUrls)) {
      assert.ok(existsSync(url), `${name} foundation reference is missing`);
      assert.match(usage, new RegExp(`\\[${name} reference\\]\\(\\.\\/references\\/${name}\\.md\\)`, 'i'));
      references[name] = readFileSync(url, 'utf8');
      assert.doesNotMatch(references[name], /\/home\/|[A-Z]:\\Users\\/, `${name} reference contains a machine-local path`);
      assert.doesNotMatch(references[name], /\]\(\.\.\/\.\.\//, `${name} reference links outside the portable skill directory`);
    }

    for (const className of ['responsive-img', 'responsive-video', 'video-container', 'circle']) {
      assert.ok(references.media.includes(`\`.${className}\``), `media reference omits .${className}`);
    }
    assert.match(helpersSass, /img\.responsive-img,[\s\S]*video\.responsive-video[\s\S]*max-width:\s*100%[\s\S]*height:\s*auto/);
    assert.match(helpersSass, /\.video-container[\s\S]*aspect-ratio:\s*16 \/ 9[\s\S]*iframe, object, embed[\s\S]*inset:\s*0/);
    assert.match(references.media, /`\.responsive-img` only affects `<img>`[\s\S]*`\.responsive-video` only affects `<video>`/i);
    assert.match(references.media, /`\.video-container`[\s\S]*`16 \/ 9`[\s\S]*`iframe`[\s\S]*`object`[\s\S]*`embed`/i);
    assert.match(references.media, /intrinsic `width` and `height`/i);
    assert.match(references.media, /meaningful `alt`[\s\S]*empty `alt`[\s\S]*captions[\s\S]*`title`/i);

    for (const className of ['striped', 'highlight', 'centered', 'responsive-table']) {
      assert.ok(references.table.includes(`\`.${className}\``), `table reference omits .${className}`);
      assert.match(compiledCss, new RegExp(`\\.${className}(?![\\w-])`), `compiled CSS omits .${className}`);
    }
    assert.match(globalSass, /@include bp-down\("expanded"\)[\s\S]*table\.responsive-table/);
    assert.match(globalSass, /tbody > tr:nth-child\(odd\)\s*\{\s*background-color:\s*var\(--md-sys-color-surface-container-high\)/);
    assert.match(globalSass, /&\.highlight > tbody > tr[\s\S]*&:hover[\s\S]*state-layer\(var\(--md-sys-color-on-surface\), "hover"\)/);
    assert.match(references.table, /`--md-sys-color-surface-container-high`[\s\S]*on-surface hover state layer/i);
    assert.match(globalSass, /&\.centered\s*\{[\s\S]*thead tr th, tbody tr td\s*\{[\s\S]*text-align:\s*center/);
    assert.match(references.table, /`\.centered` \| Centers column headers and body data cells\.[\s\S]*Body row headers[\s\S]*stay start-aligned/i);
    assert.doesNotMatch(references.table, /Centers all header and body cell text/i);
    assert.match(references.table, /below `840px`/i);
    assert.match(references.table, /`<caption>`[\s\S]*scope="col"[\s\S]*do not use a table for page layout/i);
    assert.match(references.table, /keeps the header cells in one fixed column[\s\S]*scrolls the body rows horizontally/i);
    assert.match(references.table, /physical floats, padding, borders, and text alignment[\s\S]*RTL/i);

    for (const className of ['scale-transition', 'scale-out', 'scale-in']) {
      assert.ok(references.transitions.includes(`\`.${className}\``), `transitions reference omits .${className}`);
      assert.match(compiledCss, new RegExp(`\\.${className}(?![\\w-])`), `compiled CSS omits .${className}`);
    }
    assert.match(transitionsSass, /transition:\s*transform var\(--md-sys-motion-duration-medium2\) cubic-bezier\(0\.53, 0\.01, 0\.36, 1\.63\) !important/);
    assert.match(transitionsSass, /&\.scale-out[\s\S]*transform:\s*scale\(0\)[\s\S]*transition:\s*transform var\(--md-sys-motion-duration-short4\) !important/);
    assert.match(transitionsSass, /&\.scale-in[\s\S]*transform:\s*scale\(1\)/);
    assert.match(references.transitions, /`\.scale-out`[\s\S]*does not remove[\s\S]*layout[\s\S]*accessibility tree[\s\S]*tab order/i);
    assert.match(references.transitions, /framework sets.*transition: none !important.*prefers-reduced-motion: reduce/i);
    assert.match(references.transitions, /transition: none !important/);
    assert.match(references.transitions, /wait at least one rendered frame/i);
  });

  test('gives agents source-checked foundation references', () => {
    const theming = readFileSync(themingGuideUrl, 'utf8');
    const references = {};
    for (const [name, url] of Object.entries(foundationReferenceUrls)) {
      assert.ok(existsSync(url), `${name} foundation reference is missing`);
      assert.match(theming, new RegExp(`\\[${name} reference\\]\\(\\.\\/references\\/${name}\\.md\\)`, 'i'));
      references[name] = readFileSync(url, 'utf8');
      assert.doesNotMatch(references[name], /\/home\/|[A-Z]:\\Users\\/, `${name} reference contains a machine-local path`);
    }

    const roleBlock = variablesSass.match(/\$sys-color-roles:\s*\(([\s\S]*?)\)\s*!default;/)?.[1] ?? '';
    const colorRoles = [...roleBlock.matchAll(/"([a-z-]+)"/g)].map((match) => match[1]);
    assert.ok(colorRoles.length > 0, 'could not read color roles from Sass');
    for (const role of colorRoles) {
      assert.ok(references.color.includes(`\`.${role}\``), `color reference omits .${role}`);
      assert.ok(references.color.includes(`\`.${role}-text\``), `color reference omits .${role}-text`);
      assert.match(compiledCss, new RegExp(`\\.${role}(?![\\w-])`), `compiled CSS omits .${role}`);
      assert.match(compiledCss, new RegExp(`\\.${role}-text(?![\\w-])`), `compiled CSS omits .${role}-text`);
    }
    assert.match(references.color, /background class[\s\S]*`-text`[\s\S]*foreground/i);
    assert.match(references.color, /container[\s\S]*matching `on-\*`/i);
    assert.match(references.color, /color-mix\(in oklab/);
    assert.match(references.color, /Do not write `rgba\(var\(--md-sys-color-/);
    const roleNamedColors = colorsSass.match(/\$_role-named:\s*([^;]+);/)?.[1].match(/[a-z][a-z-]+/g) ?? [];
    assert.deepEqual(roleNamedColors, ['primary-container', 'secondary-container', 'tertiary-container']);
    assert.match(colorsSass, /\$_role-named-hosts:\s*":not\(\.extend\):not\(\.fab-menu\)"/);
    assert.match(references.color, /`primary-container`, `secondary-container`, and `tertiary-container`[\s\S]*`.extend`[\s\S]*`.fab-menu`[\s\S]*`-text` forms still apply/);
    assert.doesNotMatch(references.color, /class="[^"]*button[^"]*\b(?:primary|secondary|tertiary|error)(?:-container)?\b/);
    assert.match(scrimSass, /--md-comp-scrim-color:\s*color-mix\(in oklab, var\(--md-sys-color-scrim\) 32%, transparent\)/);
    assert.match(references.color, /`.scrim` is the opaque system role[\s\S]*`--md-comp-scrim-color`/);

    for (const scheme of ['light', 'dark', 'auto']) assert.ok(themeSass.includes(`:root[theme='${scheme}']`));
    assert.match(references.themes, /no `theme` attribute[\s\S]*`theme="auto"`[\s\S]*`theme="light"`[\s\S]*`theme="dark"`/i);
    assert.match(references.themes, /no `Expressive\.theme`/);
    assert.match(referenceSass, /--md-source:/);
    assert.match(references.themes, /`--md-source`[\s\S]*error ramp[\s\S]*does not/i);
    assert.match(vibrantSass, /\[vibrant\],[\s\S]*:host\(\[vibrant\]\)/);
    assert.match(references.themes, /`\[vibrant\]`[\s\S]*focused subtree[\s\S]*not[\s\S]*whole page/i);

    const elevationBlock = elevationSass.match(/\$elevations:\s*\(([\s\S]*?)\)\s*!default;/)?.[1] ?? '';
    const elevationKeys = [...elevationBlock.matchAll(/"([\w-]+)"\s*:/g)].map((match) => match[1]);
    assert.ok(elevationKeys.length > 0, 'could not read elevation levels from Sass');
    for (const level of elevationKeys) {
      assert.ok(references.elevation.includes(`\`.z-depth-${level}\``), `elevation reference omits .z-depth-${level}`);
      assert.match(compiledCss, new RegExp(`\\.z-depth-${level}(?![\\w-])`));
    }
    assert.match(references.elevation, /`\.z-depth-0`[\s\S]*`!important`/);
    assert.match(references.elevation, /`@include z-depth\("2"\)`[\s\S]*not[\s\S]*`@extend/i);
    assert.deepEqual(elevationKeys.filter((level) => !compiledCss.includes(`--md-sys-elevation-level${level}:`)), [], 'an elevation level has no token');
    assert.match(compiledCss, /\.z-depth-2\s*\{\s*box-shadow:\s*var\(--md-sys-elevation-level2\)/);
    assert.match(references.elevation, /`--md-sys-elevation-level0` to `--md-sys-elevation-level5`/);
    assert.match(references.elevation, /fixed shadow can lower an element that already has a higher elevation/);

    for (const className of ['material-symbols', 'material-symbols-outlined', 'material-symbols-rounded', 'material-symbols-sharp', 'icon-filled']) {
      assert.ok(references.icons.includes(`\`.${className}\``), `icons reference omits .${className}`);
      assert.match(compiledCss, new RegExp(`\\.${className}(?![\\w-])`), `compiled CSS omits .${className}`);
    }
    for (const token of ['--md-icon-font', '--md-icon-fill', '--md-icon-weight', '--md-icon-grade', '--md-icon-optical-size']) {
      assert.ok(iconSass.includes(`${token}:`), `icon Sass omits ${token}`);
      assert.ok(references.icons.includes(`\`${token}\``), `icons reference omits ${token}`);
    }
    const normalizedIconReference = references.icons.replaceAll('`', '');
    for (const range of ['0 or 1', '100–700', '−50–200', '20–48']) {
      assert.ok(iconsDocs.includes(range), `icon docs omit ${range}`);
      assert.ok(normalizedIconReference.includes(range), `icons reference omits ${range}`);
    }
    assert.match(references.icons, /convenience presets; they do not restrict per-icon axis values/);
    assert.match(references.icons, /`icon-style="outlined"`[\s\S]*`icon-style="rounded"`[\s\S]*`icon-style="sharp"`/);
    for (const style of ['outlined', 'rounded', 'sharp']) {
      assert.ok(iconSass.includes(`[icon-style="${style}"]`));
      assert.ok(references.icons.includes(`\`icon-style="${style}"\``));
    }
    assert.match(references.icons, /decorative[\s\S]*`aria-hidden="true"`[\s\S]*icon-only[\s\S]*accessible name/i);
    for (const [size, value, optical] of [['tiny', '1rem', '20'], ['small', '2rem', '24'], ['medium', '4rem', '40'], ['large', '6rem', '48']]) {
      assert.match(iconSass, new RegExp(`&\\.${size}[\\s\\S]*?font-size:\\s*${value}`));
      assert.match(iconSass, new RegExp(`&\\.${size}[\\s\\S]*?--md-icon-optical-size:\\s*${optical}`));
      assert.ok(references.icons.includes(`| \`.${size}\` | \`${value}\` | \`${optical}\` |`), `icons reference has the wrong .${size} size`);
    }
    assert.match(iconSass, /&\.left[\s\S]*margin-left:\s*-8px/);
    assert.match(references.icons, /`\.left`[\s\S]*`margin-left: -8px`/);

    const typeRoleBlock = typescaleSass.match(/\$typescale-roles:\s*\(([\s\S]*?)\)\s*;/)?.[1] ?? '';
    const typeRoles = [...typeRoleBlock.matchAll(/"([a-z-]+)"/g)].map((match) => match[1]);
    assert.equal(typeRoles.length, 15);
    for (const role of typeRoles) {
      assert.ok(references.typography.includes(`\`.${role}\``), `typography reference omits .${role}`);
      assert.match(compiledCss, new RegExp(`\\.${role}(?![\\w-])`), `compiled CSS omits .${role}`);
      const metric = (property) => compiledCss.match(new RegExp(`--md-sys-typescale-${role}-${property}:\\s*([^;]+);`))?.[1];
      const values = ['font-size', 'line-height', 'font-weight', 'letter-spacing'].map(metric);
      assert.ok(values.every(Boolean), `compiled CSS omits metrics for ${role}`);
      assert.ok(
        references.typography.includes(`| \`.${role}\` | ${values.map((value) => `\`${value}\``).join(' | ')} |`),
        `typography reference has the wrong metrics for .${role}`,
      );
    }
    for (const className of ['italic', 'bold', 'light', 'thin', 'underline', 'overline', 'upper', 'lower', 'capitalize', 'flow-text']) {
      assert.ok(references.typography.includes(`\`.${className}\``), `typography reference omits .${className}`);
      assert.match(compiledCss, new RegExp(`\\.${className}(?![\\w-])`), `compiled CSS omits .${className}`);
    }
    assert.match(references.typography, /semantic HTML first/i);
    assert.match(references.typography, /type-role loop and text helpers live in `src\/sass\/utilities\/_typescale\.scss`/);
    assert.match(references.typography, /element defaults and `\.flow-text` live in `src\/sass\/base\/_typography\.scss`/);
    assert.match(baseTypographySass, /body(?:,\s*:host)?\s*\{[\s\S]*?@include typescale\("body-medium"\)/);
    assert.match(references.typography, /`body` uses body-medium/);
    const flowTextSize = compiledCss.match(/\.flow-text\s*\{\s*font-size:\s*([^;]+);/)?.[1];
    assert.equal(flowTextSize, 'clamp(1.2rem, 0.912rem + 1.28vw, 1.68rem)');
    assert.ok(references.typography.includes(`\`${flowTextSize}\``));
    assert.match(references.typography, /role utilities consume all except `-font-family-style`/);
    assert.match(typescaleSass, /\.bold\s*\{\s*font-weight:\s*500/);
    assert.match(references.typography, /`\.bold` \| `font-weight: 500`/);
    assert.match(references.typography, /`--md-ref-typeface-brand`[\s\S]*`--md-ref-typeface-plain`[\s\S]*`--md-ref-typeface-fallback`/);
    assert.match(globalSass, /a\s*\{[\s\S]*?text-decoration:\s*none;/);
    assert.match(references.typography, /Links use the primary role and remove text decoration by default/);
    assert.doesNotMatch(references.typography, /`\.(?:large|medium|small)-text`/);

    const stateLayers = references['state-layers'];
    const expectedStateOpacities = { hover: '0.08', focus: '0.1', pressed: '0.1', dragged: '0.16' };
    for (const [state, value] of Object.entries(expectedStateOpacities)) {
      const token = `--md-sys-state-${state}-state-layer-opacity`;
      assert.match(stateSass, new RegExp(`${token}:\\s*${value.replace('.', '\\.')}\\s*;`));
      assert.ok(stateLayers.includes(`\`${token}\``), `state-layer reference omits ${token}`);
      assert.ok(stateLayers.includes(`| \`${token}\` | \`${value}\` |`), `state-layer reference has the wrong ${state} value`);
    }
    assert.match(stateSass, /:root,[\s\S]*:host[\s\S]*--md-sys-state-hover-state-layer-opacity/);
    assert.doesNotMatch(stateSass, /--md-sys-state-(?:selected|disabled)-state-layer-opacity/);
    assert.match(stateLayers, /foundation[\s\S]*no markup of its own/i);
    assert.match(stateLayers, /unitless numbers[\s\S]*`0` through `1`/i);
    assert.match(stateLayers, /overlay[\s\S]*`opacity`[\s\S]*ring[\s\S]*`color-mix\(\)`[\s\S]*`100%`/i);
    assert.match(stateLayers, /does not replace the focus indicator/i);
    assert.match(stateLayers, /selected and disabled[\s\S]*do not have system state-layer opacity tokens/i);
    const matrix = readFileSync(new URL('expressivecss-design/references/review-matrix.md', skillDirectory), 'utf8');
    assert.doesNotMatch(matrix, /framework selected state-layer token|framework disabled state-layer token/i);
  });

  test('keeps expressive foundation examples within implemented contracts', () => {
    const references = Object.fromEntries(['shape', 'motion', 'typography']
      .map((name) => [name, readFileSync(foundationReferenceUrls[name], 'utf8')]));
    for (const [name, reference] of Object.entries(references)) {
      assert.ok(reference.includes(`docs/theming/${name[0].toUpperCase()}${name.slice(1)}.md`), `${name} lacks primary implementation provenance`);
      assert.match(reference, /Reviewed \d{4}-\d{2}-\d{2}/);
      for (const [, example] of reference.matchAll(/```css\n([\s\S]*?)\n```/g)) {
        for (const [, token] of example.matchAll(/(--md-[\w-]+)\s*:/g)) {
          assert.ok(compiledCss.includes(`${token}:`), `${name} example overrides undefined token ${token}`);
          assert.ok(compiledCss.includes(`var(${token}`), `${name} example overrides unused token ${token}`);
        }
      }
    }

    // These gaps describe compiled capabilities, not speculative CSS APIs.
    assert.match(compiledCss, /--md-sys-typescale-emphasized-label-large-font-weight:\s*700/);
    assert.match(compiledCss, /--md-sys-typescale-emphasized-body-large-font-weight:\s*500/);
    assert.match(compiledCss, /\.label-large-emphasized\s*\{[^}]*font-weight:\s*var\(--md-sys-typescale-emphasized-label-large-font-weight\)/);
    assert.match(references.typography, /`\.label-large-emphasized`/);
    assert.match(compiledCss, /--md-comp-filled-button-container-shape:\s*var\(--md-sys-shape-corner-full\)/);
    assert.match(compiledCss, /--md-sys-shape-corner-full:\s*9999px/);
    assert.match(compiledCss, /--md-comp-button-group-motion:\s*var\(--md-sys-motion-spring-fast-spatial\)/);
    assert.match(compiledCss, /border-radius var\(--md-comp-button-group-motion-duration\) var\(--md-comp-button-group-motion\)/);
    assert.match(compiledCss, /--md-sys-motion-duration-short4:\s*200ms/);
    assert.match(references.motion, /`--md-sys-motion-easing-\*` and `--md-sys-motion-duration-\*`/);
    assert.match(references.typography, /bundles Roboto and Noto Sans at `400`, `500` and `700`/);
    assert.match(references.typography, /\.bold` means `500`/);
    const fontFaces = [...compiledCss.matchAll(/@font-face\s*\{([^}]+)\}/g)]
      .map(([, declarations]) => declarations)
      .filter((declarations) => /font-family:\s*["']?(?:Roboto|Noto Sans)["']?\s*;/.test(declarations));
    assert.ok(fontFaces.length >= 4, 'could not inspect bundled text font faces');
    assert.deepEqual([...new Set(fontFaces.map((face) => face.match(/font-weight:\s*([^;]+);/)?.[1]))].sort(), ['400', '500', '700']);

    const expandingCard = readFileSync(new URL('../src/ts/components/expandingCard.ts', import.meta.url), 'utf8');
    assert.doesNotMatch(expandingCard, /setTimeout\(finish/);
    assert.match(references.motion, /actual.*clip.*transition/);
    assert.doesNotMatch(references.motion, /independently uses `500ms`|no built-in preference rule/);
  });

  test('defines explicit design operating modes and edit boundaries', () => {
    const design = readFileSync(new URL('expressivecss-design/SKILL.md', skillDirectory), 'utf8');
    const modeLine = (mode) => design.match(new RegExp(`^- \\*\\*${mode}\\.\\*\\*.+$`, 'm'))?.[0] ?? '';

    for (const mode of ['Implement', 'Refine', 'Redesign', 'Critique', 'Audit']) {
      assert.ok(modeLine(mode), `${mode} mode is missing`);
    }

    assert.match(modeLine('Implement'), /change code.*render.*test.*evidence/i);
    assert.match(modeLine('Refine'), /preserve.*identity.*content.*information architecture/i);
    assert.match(modeLine('Redesign'), /structural changes.*product requirements/i);
    assert.match(modeLine('Critique'), /visual hierarchy.*without editing/i);
    assert.match(modeLine('Audit'), /measurable.*semantics.*runtime.*responsive.*accessibility.*without editing/i);
    assert.match(design, /Choose one operating mode, or run Critique followed by Audit for a combined review/i);
    assert.match(design, /critique before (?:the )?audit/i);
    assert.match(body, /\| Visual Critique \| Design, Usage, Theming, Accessibility \|/);
    assert.match(body, /\| JavaScript-backed Audit \| Design, Usage, Runtime, Accessibility, selected component guides \|/);
    assert.match(design, /Implement, Refine, Redesign, or a review where the user separately requested fixes[\s\S]*fix the first evidence batch/i);
    assert.match(design, /In Critique or Audit alone, stop after reporting/i);
  });

  test('uses an evidence-based Material review matrix without a numeric score', () => {
    const design = readFileSync(new URL('expressivecss-design/SKILL.md', skillDirectory), 'utf8');
    const matrix = readFileSync(new URL('expressivecss-design/references/review-matrix.md', skillDirectory), 'utf8');

    assert.match(design, /\[review matrix\]\(\.\/references\/review-matrix\.md\)/i);
    assert.match(matrix, /Pass[\s\S]*Intentional adaptation[\s\S]*Fail[\s\S]*Not applicable[\s\S]*Blocked/);
    assert.match(matrix, /Criterion ID \| Area \| Scope dimension \| Falsifiable claim and pass threshold \| Allowed evidence \| Required evidence \| Allowed statuses/);
    assert.match(matrix, /Do not calculate a numeric or aggregate score/i);
    assert.match(matrix, /Intentional adaptation[\s\S]*soft design default[\s\S]*recorded reason/i);
    assert.match(matrix, /Not applicable[\s\S]*fixture or brief proves/i);
  });

  test('splits Critique and Audit into atomic evidence rows with honest statuses', () => {
    const matrix = readFileSync(new URL('expressivecss-design/references/review-matrix.md', skillDirectory), 'utf8');
    const critiqueStart = matrix.indexOf('## Critique matrix');
    const auditStart = matrix.indexOf('## Audit matrix');

    assert.ok(critiqueStart >= 0, 'Critique matrix is missing');
    assert.ok(auditStart > critiqueStart, 'Audit must follow Critique');

    const critique = matrix.slice(critiqueStart, auditStart);
    const audit = matrix.slice(auditStart);
    for (const criterion of [
      'Task hierarchy',
      'Emphasis',
      'Containment',
      'Shape',
      'Type',
      'Icon treatment',
      'Motion',
      'State layers',
      'Visual coherence',
      'Adaptive composition',
      'Themes',
      'Content fit',
      'Visible state communication',
    ]) {
      assert.match(critique, new RegExp(`\\| ${criterion} \\|`), `missing atomic Critique row: ${criterion}`);
    }
    for (const criterion of [
      'Host elements',
      'Anatomy',
      'Labels',
      'IDs',
      'Targets',
      'Relationships',
      'Authored semantics',
      'Runtime-owned ARIA',
      'Keyboard behavior',
      'Focus',
      'Announcements',
      'Contrast',
      'Zoom',
      'Reflow',
      'Touch targets',
      'RTL',
      'Reduced motion',
      'Initialization',
      'Teardown',
      'Console state',
      'Target-version conformance',
    ]) {
      assert.match(audit, new RegExp(`\\| ${criterion} \\|`), `missing atomic Audit row: ${criterion}`);
    }

    assert.equal([...critique.matchAll(/^\| C-[A-Z0-9-]+ \| Content fit \|/gm)].length, 2, 'long and localized content need separate rows');
    assert.equal([...audit.matchAll(/^\| A-[A-Z0-9-]+ \| Focus \|/gm)].length, 2, 'focus order and visibility need separate rows');
    assert.equal([...audit.matchAll(/^\| A-[A-Z0-9-]+ \| Contrast \|/gm)].length, 3, 'text and non-text contrast need separate rows');
    assert.equal([...audit.matchAll(/^\| A-[A-Z0-9-]+ \| RTL \|/gm)].length, 2, 'reading and interaction order need separate rows');
    assert.equal([...audit.matchAll(/^\| A-[A-Z0-9-]+ \| Initialization \|/gm)].length, 2, 'ownership and duplicate initialization need separate rows');
    assert.equal([...audit.matchAll(/^\| A-[A-Z0-9-]+ \| Teardown \|/gm)].length, 5, 'teardown obligations need separate rows');
    assert.match(matrix, /\*\*Blocked:\*\* the criterion applies, but a required evidence kind or path could not be collected/i);
    assert.match(matrix, /A missing screenshot blocks a row that requires `rendered-capture`; it does not block a source-proven host-element row\./i);
    assert.match(matrix, /Do not calculate a numeric or aggregate score/i);
  });

  test('requires a concrete review group for every selected component', () => {
    const design = readFileSync(new URL('expressivecss-design/SKILL.md', skillDirectory), 'utf8');
    const matrix = readFileSync(new URL('expressivecss-design/references/review-matrix.md', skillDirectory), 'utf8');
    const componentGroup = matrix.slice(matrix.indexOf('## Component review groups'));

    assert.match(design, /one component group per distinct contract/i);
    assert.match(componentGroup, /one group per selected component/i);
    for (const criterionId of [
      'A-HOST-ELEMENT',
      'A-ANATOMY',
      'A-LABEL',
      'A-ID-UNIQUE',
      'A-TARGET',
      'A-RELATIONSHIP',
      'A-AUTHORED-SEMANTICS',
      'A-RUNTIME-ARIA-SOURCE',
      'A-INIT-OWNER',
      'A-DESTROY-BEFORE-REMOVE',
      'A-CLEAN-LISTENER',
      'A-CLEAN-TIMER',
      'A-CLEAN-OVERLAY',
      'A-CLEAN-GENERATED-NODE',
    ]) {
      assert.ok(componentGroup.includes(`| \`<component-id>@${criterionId}\` |`), `missing component criterion: ${criterionId}`);
    }
    assert.match(componentGroup, /copy or link each applicable generated-guide rule/i);
    assert.match(componentGroup, /family group is allowed only when every member shares the exact contract fact/i);
  });

  test('uses a bounded evidence ledger for states, boundaries, and matched captures', () => {
    const design = readFileSync(new URL('expressivecss-design/SKILL.md', skillDirectory), 'utf8');
    const ledgerUrl = new URL('expressivecss-design/references/evidence-ledger.md', skillDirectory);

    assert.ok(existsSync(ledgerUrl), 'evidence ledger does not exist');
    const ledger = readFileSync(ledgerUrl, 'utf8');
    assert.match(design, /\[evidence ledger\]\(\.\/references\/evidence-ledger\.md\)/i);
    assert.match(ledger, /Fixture-owned coverage inventory/);
    assert.match(ledger, /immediately below and one immediately above/i);
    assert.match(ledger, /representative combinations named by the fixture or brief/i);
    assert.match(ledger, /do not require an undeclared full Cartesian product/i);
    assert.match(ledger, /missing required artifact is `Blocked`/i);
    assert.match(ledger, /screenshots, accessibility-tree captures, source locations, runtime traces, commands, and test output/i);

    assert.match(design, /Refine and Redesign[\s\S]*matched before-and-after/i);
    for (const field of [
      'Route', 'Task point', 'Data fixture ID', 'State', 'Viewport width and height',
      'Device scale factor', 'Color scheme', 'Motion preference', 'Locale', 'Direction',
      'Before artifact', 'After artifact', 'Blocker reason',
    ]) assert.ok(ledger.includes(`| ${field} |`), `missing matched-capture field: ${field}`);
    assert.match(ledger, /intended, framework-required, or regression/i);
    assert.match(ledger, /unavailable baseline.*before editing/is);
  });

  test('defines falsifiable matrix claims with criterion-owned evidence rules', () => {
    const matrix = readFileSync(new URL('expressivecss-design/references/review-matrix.md', skillDirectory), 'utf8');
    const rows = matrix.split('\n')
      .filter((line) => /^\| (?:C|A)-[A-Z0-9-]+ \|/.test(line))
      .map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()));
    const allowedEvidence = new Set([
      'rendered-capture', 'interaction-trace', 'accessibility-tree', 'source', 'computed-style',
      'runtime-inspection', 'test-output', 'contrast-measurement', 'version-resolution',
    ]);

    assert.ok(rows.length >= 30, `expected atomic matrix rows, got ${rows.length}`);
    assert.equal(new Set(rows.map(([id]) => id)).size, rows.length, 'criterion IDs must be unique');
    for (const [id, area, scope, claim, allowed, required, statuses] of rows) {
      assert.match(id, /^(?:C|A)-[A-Z0-9-]+$/);
      assert.ok(area && scope && claim && allowed && required && statuses, `${id} has an empty contract field`);
      assert.doesNotMatch(claim, /^(?:Emphasis|Shape|Themes|Focus|Adaptive composition)$/i, `${id} is only a label`);
      const allowedKinds = allowed.split(', ').map((value) => value.replaceAll('`', ''));
      const requiredKinds = required.split(', ').map((value) => value.replaceAll('`', ''));
      assert.ok(allowedKinds.every((kind) => allowedEvidence.has(kind)), `${id} has an unknown allowed evidence kind`);
      assert.ok(requiredKinds.every((kind) => allowedKinds.includes(kind)), `${id} requires evidence it does not allow`);
      assert.match(statuses, /Pass.*Fail.*Not applicable.*Blocked/);
    }

    const hardContracts = rows.filter(([id]) => id.startsWith('A-'));
    assert.ok(hardContracts.length > 0);
    for (const [id, , , , , , statuses] of hardContracts) {
      assert.doesNotMatch(statuses, /Intentional adaptation/, `${id} lets adaptation waive an Audit contract`);
    }
    assert.match(matrix, /Create one criterion instance per distinct component, route, task point, state, width, scheme, locale, direction, or input path when results can differ\./i);
    assert.match(matrix, /A family group is allowed only when every member shares the exact contract fact under review\./i);
  });

  test('ties ledger records and matched pairs to fixture-owned observations', () => {
    const ledger = readFileSync(new URL('expressivecss-design/references/evidence-ledger.md', skillDirectory), 'utf8');
    for (const heading of ['## Fixture-owned coverage inventory', '## Evidence records', '## Matched capture pairs']) {
      assert.ok(ledger.includes(heading), `missing ${heading}`);
    }
    assert.match(ledger, /\| Inventory ID \| Kind \| Required value \| Applies at \|/);
    assert.match(ledger, /\| Criterion instance ID \| Criterion ID \| Component ID \| Inventory ID \| Expected observation \| Evidence kind \| Artifact \| Sequence \| Timestamp \| Result \| Blocker reason \|/);
    assert.match(ledger, /compare the completed ledger keys to this inventory/i);
    assert.match(ledger, /long content, theme, input path, locale, and direction are dimensions, not states/i);
    assert.match(ledger, /Critique evidence.*smaller sequence number and earlier timestamp than.*Audit evidence/is);
    assert.match(ledger, /\| Pair ID \| First edit sequence and timestamp \| Baseline sequence and timestamp \| Route \| Task point \| Data fixture ID \| State \| Viewport width and height \| Device scale factor \| Color scheme \| Motion preference \| Locale \| Direction \| Before artifact \| After artifact \| Blocker reason \|/);
    assert.match(ledger, /exact string or numeric equality across every declared dimension/i);
    assert.match(ledger, /baseline.*predate the first edit/i);
    assert.match(ledger, /one difference row for every visible difference/i);
    assert.match(ledger, /unavailable baseline.*block.*comparison claims/is);
  });

  test('uses one staged routing truth table with baseline interface guides and conditional features', () => {
    const design = readFileSync(new URL('expressivecss-design/SKILL.md', skillDirectory), 'utf8');
    const routing = body.slice(body.indexOf('## Staged guide routing'), body.indexOf('## Component guides'));
    const expectedRows = [
      ['Setup only', 'Install', 'Design, Usage, Theming, Runtime, Accessibility, component guides'],
      ['CSS-only static markup', 'Usage, Accessibility, selected component guides', 'Install, Design, Theming, Runtime'],
      ['Token-only theming', 'Theming', 'Install, Design, Usage, Runtime, Accessibility, component guides'],
      ['Visual Critique', 'Design, Usage, Theming, Accessibility', 'Install, Runtime'],
      ['CSS-only Audit', 'Design, Usage, Accessibility, selected component guides', 'Install, Theming, Runtime'],
      ['JavaScript-backed Audit', 'Design, Usage, Runtime, Accessibility, selected component guides', 'Install, Theming'],
      ['Manual initialization with markup changes', 'Usage, Runtime, Accessibility, selected component guides', 'Install, Design, Theming'],
      ['Narrow runtime lifecycle repair', 'Runtime, selected component guides', 'Install, Design, Usage, Theming, Accessibility'],
      ['New surface, Refine, or Redesign', 'Design, Usage, Theming, Accessibility, selected component guides', 'Install'],
    ];

    assert.match(routing, /Classify the task.*runtime ownership first/i);
    assert.match(routing, /Classify.*runtime ownership first/is);
    assert.match(routing, /list the ones you opened, not ones you only saw linked/is);
    assert.match(routing, /\| Task classification \| Must read \| Must not read by default \|/);
    for (const [task, load, avoid] of expectedRows) {
      assert.ok(routing.includes(`| ${task} | ${load} | ${avoid} |`), `wrong route for ${task}`);
    }
    assert.match(routing, /Runtime ownership decides Runtime/is);
    assert.match(routing, /Building or reviewing an interface needs Usage and Accessibility/i);
    assert.match(routing, /Visual or token work adds Theming/i);
    assert.match(routing, /decides Runtime: Auto Init.*shared-runtime.*manual need it/is);
    assert.match(routing, /Behavior-bearing variants.*clipboard controls.*resizing panes.*static component is CSS-only/is);
    assert.match(routing, /Setup only.*Install/is);
    assert.doesNotMatch(design, /\| Guide \| Load condition \|/, 'design guide duplicates the routing truth table');
    assert.match(design, /follow the root staged routing truth table/i);
  });

  test('makes all six nested guides safe to load directly', () => {
    // A directly loaded guide carries its scope in the description; the body does not repeat it.
    const boundaries = {
      'expressivecss-design/SKILL.md': {
        use: /new surface or flow, a redesign, visual refinement, responsive adaptation/i,
        avoid: /Not for setup-only, token-only, or narrow lifecycle/i,
      },
      'expressivecss-install/SKILL.md': {
        use: /setup, package changes, version problems, or uncertainty about which contract source/i,
        avoid: /Not for.*markup changes when the project already loads the target version/i,
      },
      'expressivecss-usage/SKILL.md': {
        use: /classes, markup, layout, and component selection/i,
        avoid: /Not for tasks that touch only setup, visual tokens, or lifecycle code/i,
      },
      'expressivecss-theming/SKILL.md': {
        use: /color roles.*typography.*icon styling.*state layers, vibrant regions, and light\/dark schemes/i,
        avoid: /Not for markup repair, setup, or JavaScript lifecycle work.*component contract/i,
      },
      'expressivecss-runtime/SKILL.md': {
        use: /dynamic content.*remounts and teardown.*JavaScript-backed audits/i,
        avoid: /Not for CSS-only audits, static markup without JavaScript behavior, or token changes/i,
      },
      'expressivecss-accessibility/SKILL.md': {
        use: /interface implementation, visual critiques, audits, and contrast or forced-colors work/i,
        avoid: /Not for setup-only work or token and lifecycle changes that leave accessibility behavior unchanged/i,
      },
    };

    for (const [path, patterns] of Object.entries(boundaries)) {
      const guide = readFileSync(new URL(path, skillDirectory), 'utf8');
      const description = readSkillMetadata(guide).description;
      assert.match(description, patterns.use, `${path} use boundary is incomplete`);
      assert.match(description, patterns.avoid, `${path} counter-trigger is incomplete`);
      assert.doesNotMatch(guide, /^## (?:When to use|Do not use when)$/m, `${path} repeats its description in the body`);
    }
  });

  test('keeps root discovery broad and separates skill from framework versions', () => {
    const description = readSkillMetadata(skill).description;
    for (const taskClass of [/install/i, /markup/i, /theme/i, /runtime/i, /accessibility/i, /refine.*review/i, /contributions/i]) {
      assert.match(description, taskClass);
    }
    assert.match(body, /metadata `version`.*workflow/i);
    assert.match(body, /contract manifest.*framework/i);
  });

  test('routes narrow root tasks without implying every guide is mandatory', () => {
    const routingStart = body.indexOf('## Staged guide routing');
    const routingEnd = body.indexOf('## Component guides');
    assert.ok(routingStart >= 0, 'root staged guide routing is missing');
    const routing = body.slice(routingStart, routingEnd);

    assert.match(routing, /Classify the task.*runtime ownership first/i);
    assert.doesNotMatch(body, /## References that you must read/);
    assert.match(routing, /\| Setup only \| Install \|/);
    assert.match(routing, /\| CSS-only static markup \| Usage, Accessibility, selected component guides \|/);
    assert.match(routing, /\| Token-only theming \| Theming \|/);
    assert.match(routing, /\| Visual Critique \| Design, Usage, Theming, Accessibility \|/);
    assert.match(routing, /Combine overlapping routes/i);
  });

  test('uses the generated decision index before opening candidate component guides', () => {
    const decisionIndex = new URL('references/component-decisions.md', skillDirectory);
    assert.ok(existsSync(decisionIndex), 'generated component decision index is missing');
    assert.ok(body.includes('[component decision index](./references/component-decisions.md)'));
    const protocol = body.slice(body.indexOf('## Component discovery protocol'), body.indexOf('## Authority by question'));
    assert.match(protocol, /read the index entry/i);
    assert.match(protocol, /use when.*avoid when.*alternatives.*runtime/is);
    assert.match(protocol, /selected guide.*adaptive decisions/is);
    assert.match(protocol, /uncertain.*read all plausible candidate guides/i);
    assert.match(protocol, /unambiguous component.*only its selected guide/i);
  });

  test('resolves the exact installed framework version before using a contract', () => {
    assert.ok(body.includes('[version resolver](./scripts/resolve-version.mjs)'));
    const authority = body.slice(body.indexOf('## Authority by question'), body.indexOf('## Framework contribution path'));
    assert.match(authority, /node "<skill-directory>\/scripts\/resolve-version\.mjs" --project-root "<project>"/);
    assert.match(authority, /once per task/i);
    assert.match(authority, /Repeat only after dependency evidence changes/i);
    assert.doesNotMatch(authority, /node skills\/expressivecss\//);
    assert.match(authority, /installed package.*lockfile.*manifest range/is);
    assert.match(authority, /`match`.*bundled matching guidance/is);
    assert.match(authority, /bundled match does not verify the public website/i);
    assert.match(authority, /`mismatch`.*matching tag or commit/is);
    assert.match(authority, /`unresolved`.*state that target-version guidance is unavailable/is);
    assert.match(authority, /range is not an installed version/i);
  });

  test('keeps the complete basic-button reading path below its baseline budget', () => {
    const paths = ['SKILL.md', 'references/component-decisions.md', 'expressivecss-usage/SKILL.md', 'expressivecss-accessibility/SKILL.md', 'components/buttons.md'];
    const bytes = paths.reduce((total, path) => total + readFileSync(new URL(path, skillDirectory)).length, 0);
    // 25% under the 40,670-byte baseline is 30,502. The accordion, data table, avatar,
    // skeleton and empty state decision rows were reviewed at 31,654 bytes (+1,357);
    // the popover, stepper and drop zone rows at 32,472 bytes (+818); the tree, stat,
    // timeline, command palette and rating rows at 33,817 bytes (+1,345); the line
    // chart row at 34,191 bytes (+374); the column chart row at 34,647 bytes (+456);
    // the bar chart row at 35,073 bytes (+426); the pie chart row at 35,521 bytes (+448);
    // the heatmap chart row at 35,973 bytes (+452); the radar chart row at
    // 36,418 bytes (+445); the radial chart row at 36,829 bytes (+411); the mixed
    // chart row at 37,266 bytes (+437); the charts guide route at 37,424 bytes (+158); the dashboard guide
    // route at 37,601 bytes (+177); the aura row at 37,921 bytes (+320);
    // the countdown row at 38,284 bytes (+363);
    // the KPI row at 38,601 bytes (+317); the questionnaire row at 39,098 bytes (+497);
    // the message scroller row at 39,414 bytes (+316); the skill best-practices
    // pass at 38,932 bytes (-482); the marquee row at 39,310 bytes (+378);
    // the rich text editor row at 39,600 bytes (+290); the second skill
    // best-practices pass at 39,580 bytes (-20); the confetti row at 39,960 bytes (+380);
    // the particles row at 40,301 bytes (+341);
    // the map row at 40,672 bytes (+371); the 0.10.0 skill version at 40,673 bytes (+1);
    // the keypad and keyboard row at 40,986 bytes (+313); the layout guide route
    // at 41,157 bytes (+171); the layout, dashboard and chart discovery terms
    // at 41,205 bytes (+48); the alert row with the copy button and meter
    // aliases at 41,531 bytes (+326); the description list row with the error
    // summary, splitter and bulk-action aliases at 41,890 bytes (+359); the mega
    // menu, menubar, calendar, tour and image compare rows with the sortable and
    // color aliases at 43,371 bytes (+1,481); the organization chart row at
    // 43,717 bytes (+346); the color swatches row at 44,075 bytes (+358); the
    // color picker row at 44,413 bytes (+338); the button toggle note at
    // 44,443 bytes (+30); the scatter chart row at 44,639 bytes (+196); the
    // pull-to-refresh row at 44,993 bytes (+354); the swipe actions row at
    // 45,320 bytes (+327); the input mask row at 45,695 bytes (+375); the
    // currency input row at 46,065 bytes (+370); the runtime and accessibility
    // discovery terms at 46,124 bytes (+59); the resolver-first routing step at
    // 46,281 bytes (+157); the loading overlay row at 46,646 bytes (+365); the
    // sankey chart row at 46,928 bytes (+282); the funnel chart row at 47,295
    // bytes (+367); the transfer list row at 47,636 bytes (+341); the hover card
    // row at 48,033 bytes (+397); the treemap
    // chart row at 48,433 bytes (+400); the back-to-top row at 48,748 bytes
    // (+315); the show more row at 49,168 bytes (+420); the cascader row at
    // 49,482 bytes (+314); the tree select row at 49,778 bytes (+296); the
    // DESIGN.md product-decision source at 50,075 bytes (+297); the status bar
    // row at 50,469 bytes (+394); the buttons App behavior subsection (loading
    // feedback for a command that waits on a request) at 51,961 bytes (+1,492),
    // after two reviews added the timer, row and size-token wording; the scaffold row
    // merged on top at 52,287 bytes (+326); the token-efficiency pass (parallel
    // resolver and guide reads, the tool budget, audit provenance moved from guides
    // to the capability roadmap, plain alternative slugs) at 52,009 bytes (-278).
    assert.ok(bytes <= 52009, `basic-button reading uses ${bytes} bytes, above the reviewed budget`);
    assert.match(body, /full target-version documentation only for missing contract details, conflicts, or version uncertainty/i);
  });

  test('teaches measured loading and lifecycle performance without imposing a full audit', () => {
    const readGuide = (name) => readFileSync(new URL(`expressivecss-${name}/SKILL.md`, skillDirectory), 'utf8');
    const media = readFileSync(usageFoundationReferenceUrls.media, 'utf8');
    assert.match(readGuide('install'), /duplicate.*font stylesheets/is);
    assert.match(readGuide('runtime'), /Scope initialization to the newly mounted container/i);
    assert.match(readGuide('runtime'), /before and after.*retained.*after teardown/is);
    assert.match(media, /LCP image.*do not lazy-load/i);
    assert.match(media, /loading="lazy".*offscreen/i);
    const performance = readFileSync(new URL('expressivecss-design/references/performance.md', skillDirectory), 'utf8');
    assert.match(readGuide('design'), /\]\(\.\/references\/performance\.md\)/);
    assert.match(performance, /same route.*cache state.*network\/CPU/is);
    assert.match(performance, /ordinary markup work does not require a full audit/i);
    assert.match(performance, /not field Core Web Vitals/i);
    assert.doesNotMatch(research, /fonts are external assets.*not shipped/i);
  });

  test('maps optional MCP tools to bounded workflow steps', () => {
    const section = body.slice(body.indexOf('## Optional MCP acceleration'), body.indexOf('## Framework contribution path'));
    const design = readFileSync(new URL('expressivecss-design/SKILL.md', skillDirectory), 'utf8');
    for (const tool of ['setup_expert', 'rules_enforcer', 'component_syntax_expert', 'quality_inspector']) {
      assert.ok(section.includes(`\`${tool}\``), `${tool} is not routed`);
    }
    assert.match(section, /MCP is optional.*Markdown workflow/is);
    assert.match(section, /pass covers only `checksPerformed`/i);
    assert.match(section, /does not establish browser, visual, or accessibility conformance/i);
    assert.match(section, /contract.*mismatch.*blocks/is);
    assert.match(design, /MCP[\s\S]*`checksPerformed`[\s\S]*`uncheckedAreas`[\s\S]*`Blocked`/i);
    assert.match(design, /MCP[\s\S]*does not replace[\s\S]*browser[\s\S]*accessibility/i);
  });

  test('requires a capability probe, bounded retries, and observed browser evidence', () => {
    const protocol = body.slice(body.indexOf('## Browser evidence'), body.indexOf('## Optional MCP'));
    assert.match(protocol, /probe.*route.*loading the target/i);
    assert.match(protocol, /stop retrying.*until capability changes/i);
    assert.match(protocol, /continue independent source work/i);
    assert.match(protocol, /tool output or captures/i);
    assert.match(protocol, /errors without guessing codes or causes/i);
    assert.match(protocol, /compound command.*does not prove each subcommand passed/i);
  });
});


describe('the ExpressiveCSS extras skill', () => {
  const extrasSkill = readFileSync(new URL('SKILL.md', extrasSkillDirectory), 'utf8');
  const extrasPages = PAGES.filter((page) => isExtrasPage(page.id));
  const decisions = JSON.parse(readFileSync(new URL('../docs/src/data/component-decisions.json', import.meta.url), 'utf8'));
  const extrasSlugs = decisions.components.filter((item) => isExtrasPage(item.guideSource.pageId)).map((item) => item.slug).sort();

  test('owns a guide for every extras page, and core owns none of them', () => {
    assert.ok(extrasPages.length > 0);
    assert.equal(extrasSlugs.length, extrasPages.length, 'every extras page has a decision entry');
    assert.deepEqual(extrasComponentFiles, extrasSlugs.map((slug) => `${slug}.md`).sort());
    for (const slug of extrasSlugs) assert.ok(!existsSync(new URL(`${slug}.md`, componentsDirectory)), `core skill still has ${slug}`);
    const index = readFileSync(new URL('references/component-decisions.md', extrasSkillDirectory), 'utf8');
    const links = [...index.matchAll(/^\| \[[^\]]+\]\(\.\.\/components\/([a-z-]+\.md)\) \|/gm)].map((match) => match[1]);
    assert.deepEqual(links.sort(), extrasComponentFiles);
    for (const name of extrasComponentFiles) {
      const guide = readFileSync(new URL(name, extrasComponentsDirectory), 'utf8');
      assert.match(guide, /^Package: `@expressivecss\/extras`, not core\./m, `${name} does not name its package`);
      assert.ok(existsSync(new URL('../SKILL.md', new URL(name, extrasComponentsDirectory))));
      assert.doesNotMatch(guide, /\]\(\.\.\/\.\.\//, `${name} links outside the portable skill directory`);
    }
  });

  test('routes every extras guide and states install, load order and the core rules', () => {
    const metadata = readSkillMetadata(extrasSkill);
    assert.equal(metadata.name, 'expressivecss-extras');
    for (const term of ['charts', 'KPI', 'command palette', 'rich text editor', 'map', 'tour', 'expressivecss skill']) {
      assert.ok(metadata.description.includes(term), `description omits ${term}`);
    }
    for (const slug of extrasSlugs) assert.ok(extrasSkill.includes(`\`${slug}\``), `routing omits ${slug}`);
    assert.match(extrasSkill, /npm i @expressivecss\/expressive @expressivecss\/extras/);
    assert.match(extrasSkill, /expressive\.min\.css[\s\S]*extras\.min\.css[\s\S]*expressive\.min\.js[\s\S]*extras\.min\.js/);
    assert.match(extrasSkill, /`ExpressiveExtras`/);
    assert.match(extrasSkill, /import \{ LineChart \} from '@expressivecss\/extras'/);
    assert.match(extrasSkill, /load path/);
    assert.match(extrasSkill, /Core `AutoInit\(\)`[^.]*starts[^.]*extras/);
    assert.match(extrasSkill, /Material 3 rules/);
    assert.doesNotMatch(extrasSkill, /\]\(\.\.\//, 'extras skill links outside its portable directory');
    for (const [, target] of extrasSkill.matchAll(/\]\((\.\/[^)#\s]+)/g)) assert.ok(existsSync(new URL(target, extrasSkillDirectory)), `missing ${target}`);
    const charts = readFileSync(new URL('expressivecss-charts/SKILL.md', extrasSkillDirectory), 'utf8');
    assert.doesNotMatch(charts, /\]\(\.\.\/\.\.\//, 'charts guide links outside the portable skill directory');
    for (const [, target] of charts.matchAll(/\]\((\.{1,2}\/[^)#\s]+)/g)) assert.ok(existsSync(new URL(target, new URL('expressivecss-charts/SKILL.md', extrasSkillDirectory))), `charts links to missing ${target}`);
    // The core skill routes non-Material work here instead of listing extras as core.
    assert.match(body, /ship in `@expressivecss\/extras`; route them to the sibling `expressivecss-extras` skill/);
    assert.doesNotMatch(body, /\]\(\.\/expressivecss-charts\//);
  });

  test('bundles extras guides in the MCP package with their package and install note', () => {
    const bundled = JSON.parse(readFileSync(new URL('../mcp/expressivecss/component-guides.json', import.meta.url), 'utf8'));
    for (const entry of bundled.guides) {
      const extras = extrasSlugs.includes(entry.file.replace(/\.md$/u, ''));
      assert.equal(entry.package, extras ? '@expressivecss/extras' : undefined, entry.file);
      if (extras) assert.match(entry.install, /@expressivecss\/extras[\s\S]*after core[\s\S]*ExpressiveExtras/);
      else assert.equal(entry.install, undefined, entry.file);
    }
    assert.equal(bundled.guides.filter((entry) => entry.package).length, extrasSlugs.length);
  });
});


test('distinguishes Material recommendations, web criteria, and observed behavior', () => {
  const accessibility = readFileSync(new URL('expressivecss-accessibility/SKILL.md', skillDirectory), 'utf8');
  const checks = readFileSync(new URL('expressivecss-accessibility/references/web-checks.md', skillDirectory), 'utf8');
  for (const topic of ['target-size-minimum', 'dragging-movements', 'contrast-minimum', 'non-text-contrast', 'css-color-adjust']) assert.ok(checks.includes(topic), `missing primary source for ${topic}`);
  for (const exception of ['Spacing', 'Equivalent', 'Inline', 'User agent', 'Essential']) assert.ok(checks.includes(`**${exception}:**`), `missing target exception ${exception}`);
  assert.match(accessibility, /48 by 48 dp[\s\S]*not WCAG[\s\S]*24 by 24 CSS-pixel/);
  assert.match(checks, /devicePixelRatio/);
  assert.match(checks, /Keyboard access is a[\s\S]*separate requirement/);
  assert.match(checks, /forced-color-adjust: none/);
  assert.match(checks, /Semantic `on-\*` pairings[\s\S]*overrides can still break contrast/);
  assert.match(checks, /4\.5:1[\s\S]*3:1[\s\S]*18pt[\s\S]*14pt/);
  assert.match(body, /contrast or forced-colors investigations[\s\S]*add Accessibility/);
  const theming = readFileSync(new URL('expressivecss-theming/SKILL.md', skillDirectory), 'utf8');
  assert.ok(theming.includes('expressivecss-accessibility/references/web-checks.md'));
  const matrix = readFileSync(new URL('expressivecss-design/references/review-matrix.md', skillDirectory), 'utf8');
  for (const row of ['A-DRAG-POINTER', 'A-FORCED-COLORS']) assert.ok(matrix.includes(row));
});
