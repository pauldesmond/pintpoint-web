#!/usr/bin/env node
// Stamp the current year into the site's footer copyright.
//
// The footer year used to be typed into every page, which meant 40 files went
// stale at midnight on 1 January and nobody noticed until somebody looked. This
// takes it from the build instead: run it and the year is right.
//
// THE BLOG IS DELIBERATELY EXCLUDED. A post is dated writing, and a piece
// published in 2026 carrying 2026 in its footer is not wrong. Rewriting the
// 115 of them would also mean purging the whole blog to change one character.
//
// Pages outside git are left alone too. wc.html is in .git/info/exclude and
// ci.html is uncommitted; both are parked deliberately, and a script that
// quietly edits a parked file is a nasty surprise.
//
//   node scripts/sync-copyright-year.mjs           # write
//   node scripts/sync-copyright-year.mjs --check   # report only, exit 1 if stale

import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const YEAR = String(new Date().getFullYear());
const checkOnly = process.argv.includes('--check');

// Tracked files only, so parked pages cannot be touched by accident.
const tracked = execFileSync('git', ['ls-files', '*.html'], { encoding: 'utf8' })
  .split('\n')
  .filter((f) => f && !f.startsWith('blog/'));

// Matches both the entity and the literal sign, and captures the year so a
// page already on the right year is left byte-identical.
const RE = /(&copy;|\u00a9)(\s*)(\d{4})(\s+PINtPOINT)/g;

let changed = [];
let stale = [];
for (const file of tracked) {
  const before = readFileSync(file, 'utf8');
  let sawStale = false;
  const after = before.replace(RE, (m, sign, sp, year, tail) => {
    if (year === YEAR) return m;
    sawStale = true;
    return `${sign}${sp}${YEAR}${tail}`;
  });
  if (!sawStale) continue;
  stale.push(file);
  if (!checkOnly) {
    writeFileSync(file, after);
    changed.push(file);
  }
}

if (checkOnly) {
  if (stale.length) {
    console.error(`${stale.length} page(s) still show a year other than ${YEAR}:`);
    for (const f of stale) console.error(`  ${f}`);
    process.exit(1);
  }
  console.log(`All tracked non-blog pages show ${YEAR}.`);
} else {
  console.log(`Stamped ${YEAR} into ${changed.length} page(s).`);
  for (const f of changed) console.log(`  ${f}`);
}
