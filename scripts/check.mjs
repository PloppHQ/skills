// Checks the skills in skills/: the SKILL.md frontmatter (Agent Skills spec, https://agentskills.io/specification),
// that every file SKILL.md names exists, and that every example bundle passes `plopp validate` with no warnings.
// Usage: node scripts/check.mjs   (the CLI is `plopp` on PATH, or the path in PLOPP_CLI)
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cli = process.env.PLOPP_CLI || 'plopp';
const problems = [];
const fail = (msg) => problems.push(msg);

const skillsDir = join(root, 'skills');
const skills = existsSync(skillsDir) ? readdirSync(skillsDir).filter((n) => statSync(join(skillsDir, n)).isDirectory()) : [];
if (!skills.includes('plopp')) fail('skills/plopp/ is missing');

for (const name of skills) {
  const dir = join(skillsDir, name);
  const file = join(dir, 'SKILL.md');
  if (!existsSync(file)) { fail(`${name}: no SKILL.md`); continue; }
  const text = readFileSync(file, 'utf8');
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) { fail(`${name}: SKILL.md has no YAML frontmatter`); continue; }
  const field = (k) => (m[1].match(new RegExp(`^${k}:\\s*(.*)$`, 'm')) || [])[1]?.trim();
  const n = field('name');
  const d = field('description');
  if (n !== name) fail(`${name}: name is "${n}", must match the folder`);
  if (!n || n.length > 64 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(n)) fail(`${name}: name must be 1-64 of a-z, 0-9 and single hyphens`);
  if (!d || d.length > 1024) fail(`${name}: description must be 1-1024 characters (is ${d ? d.length : 0})`);
  // Every `references/...` path in SKILL.md must exist.
  for (const [, rel] of text.matchAll(/`(references\/[^`\s]+)`/g)) {
    if (!existsSync(join(dir, rel))) fail(`${name}: SKILL.md names ${rel}, which does not exist`);
  }
  // Every example bundle must validate with no errors and no warnings.
  const ex = join(dir, 'references', 'examples');
  const bundles = existsSync(ex) ? readdirSync(ex).filter((b) => b.endsWith('.plppx')) : [];
  if (name === 'plopp' && bundles.length < 2) fail('plopp: references/examples/ needs two example bundles');
  for (const b of bundles) {
    let out;
    try {
      out = execFileSync(cli, ['validate', join(ex, b), '--json'], { encoding: 'utf8' });
    } catch (e) {
      out = e.stdout || '';
      if (!out) { fail(`${name}/${b}: could not run ${cli} (${e.message})`); continue; }
    }
    const r = JSON.parse(out);
    if (!r.ok || r.warnings.length) fail(`${name}/${b}: plopp validate: ${JSON.stringify({ errors: r.errors, warnings: r.warnings })}`);
  }
}

if (problems.length) {
  console.error(problems.map((p) => `FAIL ${p}`).join('\n'));
  process.exit(1);
}
console.log(`ok: ${skills.length} skill(s)`);
