#!/usr/bin/env node
/**
 * Point the three Android download surfaces at a new APK, in one step.
 *
 * Android is sideload-only, so these three files ARE the release: there is no
 * Play Console to be the source of truth. They have to agree, and the one that
 * matters most is latest-version.json, because the app reads it to decide
 * whether to nudge the user. Bumping the version there while the apk_url still
 * points at the old build tells every Android user an update exists and then
 * hands them the build they already have.
 *
 * Surfaces:
 *   latest-version.json      latest_version, latest_version_code, apk_url,
 *                            released_at, notes
 *   get/android/index.html   meta refresh, fallback <a>, and the JS target
 *   download.html            #apk-version, #apk-released, #apk-size
 *
 * Size is decimal MB (bytes / 1e6), NOT MiB. The page said 153 MB once when it
 * meant MiB, and the correction read as the download having grown 8 MB.
 *
 * Reads Content-Length with a HEAD request. It never downloads the APK.
 *
 * The version code is what the app actually compares. decideUpdate in
 * services/sideloadUpdateDecision.ts prefers the build numbers over the
 * version strings whenever both are known, so an APK shipped under the code
 * the last one used is offered to nobody, however the page reads. This script
 * wrote every other field and left that one behind until 18 December 2026, a
 * silent no-op of exactly the kind the version string hides. It is required
 * now, and it must climb.
 *
 *   node scripts/release-android-apk.mjs <apk-url> --version 1.16.0 \
 *     --version-code 198 --notes "..." [--date YYYY-MM-DD] [--apply]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');
const flag = (n) => { const i = argv.indexOf(`--${n}`); return i === -1 ? null : argv[i + 1]; };
const url = argv.find((a) => a.startsWith('http'));

const die = (m) => { console.error(`\n  ${m}\n`); process.exit(1); };

if (!url) die('Give the EAS artifact URL. See `eas build:list --platform android`.');
if (!/^https:\/\/expo\.dev\/artifacts\/eas\/[A-Za-z0-9_-]+\.apk$/.test(url))
  die(`That does not look like an EAS APK artifact URL:\n  ${url}`);

const version = flag('version');
if (!version) die('Pass --version (the marketing version, e.g. 1.16.0).');
if (!/^\d+\.\d+\.\d+$/.test(version)) die(`--version should be x.y.z, got ${version}`);

const versionCode = flag('version-code');
if (!versionCode) die('Pass --version-code: expo/app.json android.versionCode of this build.');
if (!/^\d+$/.test(versionCode)) die(`--version-code should be a whole number, got ${versionCode}`);

const notes = flag('notes');
if (!notes) die('Pass --notes: one short sentence, shown in the in-app update nudge.');
if (notes.length > 120) die(`--notes is ${notes.length} chars; keep it under 120.`);

const date = flag('date') ?? new Date().toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) die(`--date should be YYYY-MM-DD, got ${date}`);

// ---- size, from the artifact itself -----------------------------------------
const head = await fetch(url, { method: 'HEAD', redirect: 'follow' }).catch((e) => die(`HEAD failed: ${e.message}`));
if (!head.ok) die(`HEAD ${url}\n  returned ${head.status}. Is the artifact still live?`);
const bytes = Number(head.headers.get('content-length'));
if (!Number.isFinite(bytes) || bytes <= 0) die('No usable Content-Length on the artifact; cannot state a size.');
// A PINtPOINT APK has run 150-170 MB. Anything far outside that is the wrong file.
if (bytes < 50e6 || bytes > 400e6) die(`Content-Length is ${bytes} bytes, which is outside the plausible range for this APK.`);
const sizeMB = `${Math.round(bytes / 1e6)} MB`;

const human = new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// ---- edits -------------------------------------------------------------------
const edits = [];
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

// 1. latest-version.json — the file the app reads.
{
  const p = 'latest-version.json';
  const j = JSON.parse(read(p));
  const before = { ...j };
  const code = Number(versionCode);
  if (Number.isFinite(before.latest_version_code) && code <= before.latest_version_code)
    die(`--version-code ${code} is not above the ${before.latest_version_code} already published.\n` +
        `  A phone compares the codes, so it would be offered no update at all.`);
  j.latest_version = version;
  j.latest_version_code = code;
  j.apk_url = url;
  j.released_at = date;
  j.notes = notes;
  for (const k of ['latest_version', 'latest_version_code', 'apk_url', 'released_at', 'notes'])
    if (before[k] !== j[k]) edits.push([p, k, before[k], j[k]]);
  edits.push([p, '__write', null, JSON.stringify(j, null, 2) + '\n']);
}

// 2 and 3. Swap every occurrence of whatever URL is there now.
for (const p of ['get/android/index.html', 'download.html']) {
  let s = read(p);
  const found = [...new Set(s.match(/https:\/\/expo\.dev\/artifacts\/eas\/[A-Za-z0-9_-]+\.apk/g) ?? [])];
  if (found.length > 1) die(`${p} already references ${found.length} different APKs; resolve that by hand first.`);
  if (found.length === 1 && found[0] !== url) {
    const n = (s.match(new RegExp(found[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
    s = s.split(found[0]).join(url);
    edits.push([p, `apk url ×${n}`, found[0].slice(-22), url.slice(-22)]);
  }
  if (p === 'download.html') {
    const spans = [['apk-version', `Version ${version}`], ['apk-released', `Released ${human}`], ['apk-size', sizeMB]];
    for (const [id, want] of spans) {
      const re = new RegExp(`(<span id="${id}">)([^<]*)(</span>)`);
      const m = s.match(re);
      if (!m) die(`${p} has no <span id="${id}">; the page shape changed.`);
      if (m[2] !== want) { edits.push([p, id, m[2], want]); s = s.replace(re, `$1${want}$3`); }
    }
    // House rule: no working notes in markup that ships.
    const note = s.match(/\n *<!-- Redirect target updated to[\s\S]*?-->/);
    if (note) { s = s.replace(note[0], ''); edits.push([p, 'working-note comment', `${note[0].trim().length} chars`, 'removed']); }
  }
  edits.push([p, '__write', null, s]);
}

// ---- report ------------------------------------------------------------------
console.log(`\n  APK    ${url}`);
console.log(`  size   ${bytes.toLocaleString()} bytes -> ${sizeMB} (decimal MB)`);
console.log(`  ship   ${version}, ${human}\n`);
let file = null;
for (const [p, k, from, to] of edits) {
  if (k === '__write') continue;
  if (p !== file) { console.log(`  ${p}`); file = p; }
  console.log(`    ${k}:  ${from ?? '(unset)'}  ->  ${to}`);
}
if (!edits.some(([, k]) => k !== '__write')) { console.log('  Nothing to change: all three surfaces already name this APK.\n'); process.exit(0); }

if (!APPLY) { console.log('\n  Dry run. Add --apply to write.\n'); process.exit(0); }
for (const [p, k, , to] of edits) if (k === '__write') writeFileSync(join(ROOT, p), to);

// ---- verify what we wrote, rather than trusting it ---------------------------
const bad = [];
for (const p of ['latest-version.json', 'get/android/index.html', 'download.html']) {
  const s = read(p);
  for (const stale of new Set(s.match(/https:\/\/expo\.dev\/artifacts\/eas\/[A-Za-z0-9_-]+\.apk/g) ?? []))
    if (stale !== url) bad.push(`${p} still references ${stale}`);
}
const lv = JSON.parse(read('latest-version.json'));
if (lv.apk_url !== url) bad.push('latest-version.json apk_url did not take');
if (lv.latest_version !== version) bad.push('latest-version.json latest_version did not take');
if (!read('download.html').includes(`<span id="apk-version">Version ${version}</span>`)) bad.push('download.html version span did not take');
if (bad.length) { console.error('\n  WROTE, BUT:\n' + bad.map((b) => `    ${b}`).join('\n') + '\n'); process.exit(1); }
console.log(`\n  Written and verified. All three surfaces name ${url.slice(-22)}.\n`);
