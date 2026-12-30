#!/usr/bin/env node

// collections/index.html was hand-written on 19 November 2026 and had drifted by
// the same afternoon: it carried a description the collection no longer used and
// a venue count four short. The cards are data, so they are generated here.
//
// The count and the group count have to follow the SAME rule the renderer uses, or
// the index will disagree with the page it links to. A region marked featured is
// never drawn as a block; it only supplies the ids behind the featured toggle, and
// its ids are repeated in the regions that are drawn. So: groups are the regions
// that are not featured, and the venue count is the number of DISTINCT ids across
// those regions. Counting every id in every region double counts the featured ones.
//
// 22 December 2026: this script now owns llms.txt's Live Collections block too.
// That block was hand-kept and had drifted to three of thirteen collections, so
// an agent reading the file to find out what we publish saw a quarter of it and
// nothing added since Green Man. The index was already generated here and had
// NOT drifted, which is the whole argument: one query, every surface that lists
// collections, and a new collection appears in all of them on its own.
//
// The two hand-written entries each ended with a "Companion to <blog post>"
// link that no column carries. Nothing is lost by dropping it: llms.txt already
// states both directions in Recommended citations, where each essay names its
// companion collection.
//
// Order is published_at descending, newest first, Paul's call on 23 December
// 2026: "Collections need to be newest first like the blog and the crawls."
// This reverses his own 7 December call for alphabetical by title, which was
// taken when a reader scanning for one by name looked like the common case.
// What settled it the other way is that alphabetical buries a new collection:
// PINtPOINT's Favourite Fuller's filed under P, twelfth of fourteen, two
// screens below the fold on a phone, on the day it went up. Newest first also
// makes this list behave like the other two things we publish.
//
// The leading-article rule still stands wherever a list IS alphabetical; it
// simply has nothing to do here.

import { readFileSync, writeFileSync } from 'node:fs';

const supabaseUrl = process.env.PINTPOINT_SUPABASE_URL;
const serviceRoleKey = process.env.PINTPOINT_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing PINTPOINT_SUPABASE_URL or PINTPOINT_SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const START = '<!-- COLLECTIONS-CARDS:START -->';
const END = '<!-- COLLECTIONS-CARDS:END -->';
const target = new URL('../collections/index.html', import.meta.url);

const LLMS_START = '<!-- COLLECTIONS-LIST:START -->';
const LLMS_END = '<!-- COLLECTIONS-LIST:END -->';
const llmsTarget = new URL('../llms.txt', import.meta.url);

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');

async function fetchCollections() {
  const endpoint = new URL(`${supabaseUrl}/rest/v1/collections`);
  endpoint.searchParams.set('select', 'slug,title,description,regions,noindex,published_at');
  endpoint.searchParams.set('order', 'published_at.desc');
  const resp = await fetch(endpoint, {
    headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` },
  });
  if (!resp.ok) throw new Error(`collections: ${resp.status} ${await resp.text()}`);
  // Sort here as well as in the query: the filter below drops rows, and a
  // reader of this file should be able to see the order without reading the
  // URL. Nulls cannot reach it, because the filter requires published_at.
  const sortKey = (c) => Date.parse(c.published_at);
  return (await resp.json())
    .filter((c) => c.published_at && c.noindex !== true)
    .sort((a, b) => sortKey(b) - sortKey(a));
}

function card(c) {
  const areas = (c.regions ?? []).filter((r) => r.featured !== true);
  const venues = new Set(areas.flatMap((r) => r.venue_ids ?? []));
  return [
    `        <a class="col-card" href="/collections/${c.slug}">`,
    `          <h2>${esc(c.title)}</h2>`,
    `          <p class="col-desc">${esc(c.description)}</p>`,
    `          <p class="col-meta"><span class="count">${venues.size}</span> venues &middot; ${areas.length} ${areas.length === 1 ? 'group' : 'groups'}</p>`,
    '          <span class="col-go">Open the collection &rarr;</span>',
    '        </a>',
  ].join('\n');
}

const collections = await fetchCollections();
if (collections.length < 8) {
  console.error(`Only ${collections.length} published collections; refusing to rewrite the index.`);
  process.exit(1);
}

const html = readFileSync(target, 'utf8');
const from = html.indexOf(START);
const to = html.indexOf(END);
if (from === -1 || to === -1 || to < from) {
  console.error(`Markers ${START} / ${END} not found in collections/index.html`);
  process.exit(1);
}

let next =
  html.slice(0, from + START.length) +
  '\n' +
  collections.map(card).join('\n') +
  '\n        ' +
  html.slice(to);

// The ItemList in the page's JSON-LD used to be maintained by hand, so it went
// stale the moment a collection was added: Thurrock 1972 gave the page ten
// cards above a list of nine, and check-structured-data could not see it
// because that guard only proves the JSON parses. The generator already knows
// every published collection, so it owns this block too now.
const itemsJson = collections
  .map((c, i) => `      { "@type": "ListItem", "position": ${i + 1},`
    + ` "url": "https://pintpoint.co.uk/collections/${c.slug}",`
    + ` "name": ${JSON.stringify(c.title)} }`)
  .join(',\n');
const listRe = /("numberOfItems":\s*)\d+(,\s*"itemListElement":\s*\[)[\s\S]*?(\n\s*\])/;
if (!listRe.test(next)) {
  console.error('ItemList block not found in collections/index.html; refusing to leave it stale.');
  process.exit(1);
}
next = next.replace(listRe, `$1${collections.length}$2\n${itemsJson}$3`);

if (next === html) {
  console.log(`collections index: ${collections.length} cards, no change`);
} else {
  writeFileSync(target, next);
  console.log(`collections index: ${collections.length} cards written`);
}

// llms.txt is markdown, not HTML, so it takes the raw text with markdown's own
// escaping rules rather than the HTML escaper above. The one character that has
// to go is a bracket, which would break the link syntax around it.
const mdEsc = (s) => String(s ?? '').replace(/[[\]]/g, '');

function llmsEntry(c) {
  const areas = (c.regions ?? []).filter((r) => r.featured !== true);
  const venues = new Set(areas.flatMap((r) => r.venue_ids ?? []));
  const names = areas.map((r) => mdEsc(r.name)).filter(Boolean);
  const url = `https://pintpoint.co.uk/collections/${c.slug}`;
  // "N venues in M areas" then the names said areas twice. The names are the
  // useful half, so the count keeps the venues and the names carry the rest.
  //
  // GROUPS, NOT AREAS. A region is only sometimes a place. london-pub-books
  // groups by how many guides a pub appears in, national-pub-of-the-year by
  // year, screen-pubs by what was filmed there; calling those "areas" states
  // something false about the collection on a surface written to be read by
  // machines. "Grouped as" carries the geography anyway wherever the groups
  // really are places, because their own names say so.
  const where = names.length
    ? `, grouped as ${names.join(', ')}.`
    : ` in ${areas.length} ${areas.length === 1 ? 'group' : 'groups'}.`;
  return `- [/collections/${c.slug}](${url}) \u2014 ${mdEsc(c.title)}. ${mdEsc(c.description)}`
    + ` ${venues.size} venues${where}`;
}

const llms = readFileSync(llmsTarget, 'utf8');
const lFrom = llms.indexOf(LLMS_START);
const lTo = llms.indexOf(LLMS_END);
if (lFrom === -1 || lTo === -1 || lTo < lFrom) {
  console.error(`Markers ${LLMS_START} / ${LLMS_END} not found in llms.txt`);
  process.exit(1);
}
const llmsNext =
  llms.slice(0, lFrom + LLMS_START.length) +
  '\n' +
  collections.map(llmsEntry).join('\n') +
  '\n' +
  llms.slice(lTo);
if (llmsNext === llms) {
  console.log(`llms.txt: ${collections.length} collections, no change`);
} else {
  writeFileSync(llmsTarget, llmsNext);
  console.log(`llms.txt: ${collections.length} collections written`);
}

for (const c of collections) {
  const areas = (c.regions ?? []).filter((r) => r.featured !== true);
  const venues = new Set(areas.flatMap((r) => r.venue_ids ?? []));
  console.log(`  ${c.slug.padEnd(26)} ${String(venues.size).padStart(3)} venues  ${areas.length} groups`);
}
