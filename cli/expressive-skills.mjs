#!/usr/bin/env node
import { existsSync, lstatSync, mkdirSync, readdirSync, symlinkSync, unlinkSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const usage = `Usage: expressive-skills [options]

  --dir <path>   Link into this skills folder. Repeat for several agents
                 (default: .agents/skills and .claude/skills).
  --help         Show this help.

Links every ExpressiveCSS skill from node_modules/@expressivecss/expressive/skills
into each folder. The links point at the installed package, so npm install and
npm update keep the skills at the framework's version. Run it from your project root.`;

const { values } = parseArgs({ options: { dir: { type: 'string', multiple: true }, help: { type: 'boolean', short: 'h' } } });
if (values.help) {
  console.log(usage);
  process.exit(0);
}

// Link through node_modules rather than this file's real path: pnpm and npx resolve that to a versioned store.
let skills = null;
for (let dir = process.cwd(); !skills; dir = dirname(dir)) {
  const candidate = join(dir, 'node_modules/@expressivecss/expressive/skills');
  if (existsSync(candidate)) skills = candidate;
  else if (dirname(dir) === dir) break;
}
if (!skills) {
  console.error('Install @expressivecss/expressive in this project first: npm install @expressivecss/expressive');
  process.exit(1);
}

const names = readdirSync(skills, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name);
for (const folder of (values.dir ?? ['.agents/skills', '.claude/skills']).map(dir => resolve(dir))) {
  mkdirSync(folder, { recursive: true });
  for (const name of names) {
    const link = join(folder, name);
    const target = join(skills, name);
    let existing = null;
    try { existing = lstatSync(link); } catch {}
    if (existing && !existing.isSymbolicLink()) {
      // A copied skill may hold local edits, so never delete it.
      console.error(`Skipped ${relative(process.cwd(), link)}: it is not a link. Remove it to let npm manage this skill.`);
      process.exitCode = 1;
      continue;
    }
    if (existing) unlinkSync(link);
    // Windows junctions need an absolute target; relative links survive moving the project.
    symlinkSync(process.platform === 'win32' ? target : relative(folder, target), link, 'junction');
    console.log(`Linked ${relative(process.cwd(), link)}`);
  }
}
