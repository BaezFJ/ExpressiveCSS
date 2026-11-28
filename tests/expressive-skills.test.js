import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const cli = (cwd, ...args) => spawnSync(process.execPath, [join(root, 'cli/expressive-skills.mjs'), ...args], { cwd, encoding: 'utf8' });

test('links every packaged skill through node_modules and keeps copied skills', (t) => {
  const app = mkdtempSync(join(tmpdir(), 'expressive-skills-'));
  t.after(() => rmSync(app, { recursive: true, force: true }));
  mkdirSync(join(app, 'node_modules/@expressivecss'), { recursive: true });
  symlinkSync(root, join(app, 'node_modules/@expressivecss/expressive'), 'junction');
  mkdirSync(join(app, '.claude/skills/expressivecss-review'), { recursive: true });
  writeFileSync(join(app, '.claude/skills/expressivecss-review/SKILL.md'), 'local edits');
  mkdirSync(join(app, 'src'));

  const result = cli(join(app, 'src'), '--dir', '../.agents/skills', '--dir', '../.claude/skills');
  assert.equal(result.status, 1, 'a copied skill is reported');
  assert.match(result.stderr, /expressivecss-review: it is not a link/);
  assert.equal(readFileSync(join(app, '.claude/skills/expressivecss-review/SKILL.md'), 'utf8'), 'local edits');

  const skills = readdirSync(join(root, 'skills'));
  assert.ok(skills.includes('expressivecss') && skills.includes('expressivecss-extras'));
  for (const name of skills) {
    const link = join(app, '.agents/skills', name);
    assert.ok(lstatSync(link).isSymbolicLink(), name);
    assert.match(readFileSync(join(link, 'SKILL.md'), 'utf8'), new RegExp(`^---\\nname: ${name}\\n`));
  }
  // Bundled scripts must still run as entry points through the link.
  const resolver = spawnSync(process.execPath, ['.agents/skills/expressivecss/scripts/resolve-version.mjs', '--project-root', app], { cwd: app, encoding: 'utf8' });
  assert.equal(resolver.status, 0, resolver.stderr);
  assert.ok(JSON.parse(resolver.stdout).status, resolver.stdout);
  // Rerunning replaces its own links, so an update never fails on them.
  assert.equal(cli(app, '--dir', '.agents/skills').status, 0);
});

test('refuses to link without an installed framework', (t) => {
  const app = mkdtempSync(join(tmpdir(), 'expressive-skills-'));
  t.after(() => rmSync(app, { recursive: true, force: true }));
  const result = cli(app);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Install @expressivecss\/expressive/);
});
