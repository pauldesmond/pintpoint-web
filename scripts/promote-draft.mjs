#!/usr/bin/env node
/**
 * promote-draft.mjs
 *
 * Takes a finished draft out of blog/drafts/ and makes it a published page.
 *
 * WHY THIS EXISTS, and why it is a script rather than a checklist. Promotion
 * is eleven edits to one file, every one of them boring, and the cost of
 * missing one is not a wonky margin: a left-behind noindex or a canonical
 * still pointing at blog/drafts/ tells Google not to index the piece at all,
 * and nothing on the page looks wrong while that happens. On 28 November 2026
 * the Golden Hind was promoted by hand and went out carrying
 * src="../../js/pageview.js", which resolves under blog/drafts/ and 404s from
 * blog/. Paul's own check-promoted-page.py caught it, but that only runs
 * inside publish-blog.sh, which is after the fact. This runs before.
 *
 * THE ASSERTION IS THE POINT. Our pieces link to each other, and a draft is
 * written as though its siblings are already live. Promote one on its own and
 * every link to a piece that has not published yet is a 404 on a page Google
 * is being invited to index that morning. The December run is five pieces on
 * five days with links held back on purpose, so this refuses to promote a page
 * carrying a link to a /blog/ file that does not exist yet, names each one,
 * and stops. There is no --force. Strip the block, promote, add the link back
 * on the day its destination lands.
 *
 * WHAT IT WILL NOT GUESS. Card alt text and an X headline are words somebody
 * has to write, so it asks for them rather than inventing them, and it will
 * not promote a page whose og:image is missing from blog/images/.
 *
 * WHAT IT DOES NOT DO. The feed item, the archive entry, the tiles and the
 * /r/ redirect are still yours. It prints what is left, in order, at the end.
 *
 *   node scripts/promote-draft.mjs <slug> [options]
 *
 *     --date 2026-12-01   publication date (default: today)
 *     --alt "..."         og:image:alt, if the draft has not got one
 *     --x-title "..."     twitter:title, the headline X draws on the card
 *     --dry-run           say what would change, write nothing
 */
import { readFileSync, writeFileSync, existsSync, rmSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://pintpoint.co.uk';
const FB_APP_ID = '1892965231402903';

/* ---------------------------------------------------------------- arguments */

const argv = process.argv.slice(2);
const DRY = argv.includes('--dry-run');
const opt = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? null : argv[i + 1];
};

/* The slug is the one bare word. Walk the list rather than taking the first
   non-flag, or `--date 2026-12-01 xmas` promotes a piece called 2026-12-01. */
const TAKES_A_VALUE = new Set(['date', 'alt', 'x-title']);
const bare = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) { if (TAKES_A_VALUE.has(argv[i].slice(2))) i++; continue; }
  bare.push(argv[i]);
}
const slug = bare[0];

if (!slug) {
  console.error('Usage: node scripts/promote-draft.mjs <slug> [--date YYYY-MM-DD] [--alt "..."] [--x-title "..."] [--dry-run]');
  process.exit(2);
}

const src = join(ROOT, 'blog', 'drafts', `${slug}.html`);
const dest = join(ROOT, 'blog', `${slug}.html`);
if (!existsSync(src)) { console.error(`✗ no draft at blog/drafts/${slug}.html`); process.exit(2); }
if (existsSync(dest)) { console.error(`✗ blog/${slug}.html already exists. This piece is already promoted.`); process.exit(2); }

const date = new Date(`${opt('date') ?? new Date().toISOString().slice(0, 10)}T12:00:00Z`);
if (Number.isNaN(date.getTime())) { console.error(`✗ --date is not a date`); process.exit(2); }
const iso = date.toISOString().slice(0, 10);
/* "Sunday 29 November 2026". en-GB puts a comma after the weekday and the
   house byline has never carried one, so it comes out. */
const human = date.toLocaleDateString('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
}).replace(',', '');

let html = readFileSync(src, 'utf8');
const problems = [];

/* ------------------------------------------- assertion 1: no link to a 404 */

/* Every /blog/*.html this page points at has to exist already. This is the
   one that earns the script. A held companion link is invisible on the page
   and fatal on the day. */
const livePages = new Set(readdirSync(join(ROOT, 'blog')).filter(f => f.endsWith('.html')));
const linked = [...html.matchAll(/href="\/blog\/([^"#?]+\.html)"/g)].map(m => m[1]);
const dangling = [...new Set(linked)].filter(f => f !== `${slug}.html` && !livePages.has(f));
if (dangling.length) {
  console.error(`\n✗ ${slug} links to ${dangling.length} page(s) that are not published yet:\n`);
  for (const f of dangling) {
    // Name the block it sits in, so it can be found without grepping.
    const at = html.indexOf(`/blog/${f}`);
    const before = html.slice(Math.max(0, at - 700), at);
    const block = [...before.matchAll(/class="([a-z- ]*(?:companion|series-links|also|read-next|sibling)[a-z- ]*)"/g)].pop();
    console.error(`   /blog/${f}`);
    console.error(`      in: ${block ? `<div class="${block[1]}">` : 'the body of the piece'}`);
  }
  console.error(`\n   Each one is a 404 the morning this goes out, on a page we are asking`);
  console.error(`   Google to index. Strip the block, promote, and put the link back on the`);
  console.error(`   day its destination lands. blog/drafts/_december-release.md holds the`);
  console.error(`   schedule and the exact markup for each.\n`);
  process.exit(1);
}

/* ------------------------------------- assertion 2: the things nobody can guess */

const grab = (re) => html.match(re)?.[1] ?? null;
const title = grab(/<meta property="og:title" content="([^"]*)"/) ?? grab(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.replace(/<[^>]+>/g, '');
const description = grab(/<meta name="description" content="([^"]*)"/);
const ogImage = grab(/<meta property="og:image" content="([^"]*)"/);

if (!title) problems.push('no og:title and no <h1> to fall back on');
if (!description) problems.push('no <meta name="description">');
if (!ogImage) problems.push('no og:image, and we never publish a piece without a card');

let cardFile = null;
if (ogImage) {
  cardFile = ogImage.split('/blog/').pop().split('?')[0];
  if (!existsSync(join(ROOT, 'blog', cardFile))) problems.push(`og:image points at blog/${cardFile}, which is not in the repo`);
}

const altGiven = opt('alt') ?? grab(/<meta property="og:image:alt" content="([^"]*)"/);
if (!altGiven) problems.push('no og:image:alt. Pass --alt "..." : a screen reader reads it and it is words only you can write');

/* A NAMED ENTITY IN THE SHARE META PASTES AS ITSELF. The head's og: and
   twitter: tags are read by scrapers, not by a browser's HTML parser, and
   Telegram at least does not decode &rsquo;, so a link to Calvert's Best
   pasted into a chat as "Calvert&rsquo;s Best" on 30 November 2026. The
   characters belong there unescaped: 31 files were swept that day. Only the
   four that HTML syntax needs may stay, and &amp; is the one that really
   occurs. Prose in the body is untouched by this: there the entities are read
   by a parser and are correct. */
const BAD_ENTITY = /&(?!amp;|lt;|gt;|quot;)[a-z]+;|&#\d+;/i;
for (const m of html.matchAll(/<meta\s+(?:property|name)="((?:og:|twitter:)[a-z:]+|description)"\s+content="([^"]*)"/g)) {
  const hit = m[2].match(BAD_ENTITY);
  if (hit) problems.push(`${m[1]} carries ${hit[0]}, which a link preview shows as itself.\n     Put the character in unescaped. Everything but &amp;, &lt;, &gt; and &quot; belongs as the character.`);
}

/* The canonical is taken from the draft and only has blog/drafts/ removed, so
   a draft whose canonical names a different slug would publish pointing at
   another page, which hands our ranking to it and looks like nothing at all on
   the page. Check it says what this file is about to be called. */
const canonical = grab(/<link rel="canonical" href="([^"]*)"/);
const wanted = `${SITE}/blog/${slug}.html`;
if (!canonical) problems.push('no canonical');
else if (canonical.replace('/blog/drafts/', '/blog/') !== wanted) {
  problems.push(`canonical is ${canonical}\n     but this promotes to ${wanted}.\n     One of the two is wrong, and a canonical pointing at the wrong page is invisible.`);
}

/* NO DASHES OUT THE DOOR.

   This script used to DECODE &mdash; into a real em-dash on its way to the
   JSON-LD, which meant a draft written with dashes published with dashes and
   the only thing the dash rule caught was the entity, not the character.

   Paul, 21 December 2026, choosing the strict half on purpose: refusing is
   safer than replacing. An auto-replace has to guess whether a dash wanted to
   be a comma, a colon, a full stop or a rewritten sentence, and it guesses in
   somebody else's prose. Refusing hands it back to whoever wrote it.

   Raw characters AND entities, because they are the same character to a
   reader and only one of them is greppable by eye. Numeric forms included:
   &#8212; is an em-dash that no search for "mdash" will ever find.

   The context is printed rather than just the count. Some of these will be a
   year range, 2012–2024, where an en-dash is correct typography and a hyphen
   would be a downgrade; the line is shown so that call is made by a person
   looking at it rather than by this script. */
const DASHES = /(\u2014|\u2013|&mdash;|&ndash;|&#8212;|&#8211;|&#x2014;|&#x2013;)/gi;
{
  const hits = [];
  html.split('\n').forEach((line, i) => {
    const found = line.match(DASHES);
    if (!found) return;
    const at = line.search(DASHES);
    hits.push(`line ${i + 1}: ...${line.slice(Math.max(0, at - 45), at + 45).trim()}...`);
  });
  if (hits.length) {
    problems.push(`${hits.length} line(s) still carry an em or en dash. Rewrite them, do not swap the character:`);
    for (const h of hits.slice(0, 12)) problems.push(`     ${h}`);
    if (hits.length > 12) problems.push(`     ...and ${hits.length - 12} more`);
  }
}

if (problems.length) {
  console.error(`\n✗ ${slug} is not ready to promote:\n`);
  for (const p of problems) console.error(`   ${p}`);
  console.error('');
  process.exit(1);
}

/* --------------------------------------------------------- the eleven edits */

const changes = [];
const edit = (label, fn) => {
  const before = html;
  html = fn(html);
  if (html !== before) changes.push(label);
  else changes.push(`${label}  (nothing to do)`);
};

// 1. A promoted page must never carry noindex. This is the one that silently
//    costs us the piece.
edit('robots noindex removed', h => h.replace(/\s*<meta name="robots"[^>]*noindex[^>]*>/i, ''));

// 2. The draft sits two levels down, the page does not.
edit('favicon path', h => h.replace(/(<link rel="icon"[^>]*href=")\.\.\/\.\.\/(favicon\.png")/, '$1/$2'));

// 3. A canonical still pointing into blog/drafts/ tells Google the real page
//    lives behind Cloudflare Access. It is never the only one: the Harp draft
//    (23 December 2026) carried the same URL four times, in the canonical, in
//    og:url, and in the JSON-LD's url and mainEntityOfPage, and this step only
//    knew about the first. The script got as far as the leftovers check and
//    refused, correctly, which is the whole reason that check runs after.
//    Four of the nine drafts carry the shape, so rewrite every one of them.
//
//    Only this slug's own URL moves. A link to ANOTHER draft is a link to a
//    page behind Access, and de-drafting it would quietly invent a /blog/ URL
//    that does not exist; the leftovers check below is meant to stop it, and
//    stripping it is a decision for whoever is publishing.
edit('self URLs de-drafted', h =>
  h.split(`${SITE}/blog/drafts/${slug}.html`).join(`${SITE}/blog/${slug}.html`));

// 4. og:url, which the drafts never carry because a draft has no public url.
edit('og:url added', h => /og:url/.test(h) ? h : h.replace(
  /(<meta property="og:type"[^>]*>\n)/,
  `$1  <meta property="og:url" content="${SITE}/blog/${slug}.html" />\n`));

// 5. The card's own metadata. Width and height are read off the file rather
//    than trusted, because a card that is not square breaks the X crop.
edit('card metadata', h => {
  if (/og:image:width/.test(h)) return h;
  const { w, h: hh } = imageSize(join(ROOT, 'blog', cardFile)) ?? {};
  const alt = altGiven.replace(/"/g, '&quot;');
  const lines = [
    w && hh ? `  <meta property="og:image:width" content="${w}" />` : null,
    w && hh ? `  <meta property="og:image:height" content="${hh}" />` : null,
    `  <meta property="og:image:type" content="image/${cardFile.endsWith('.png') ? 'png' : 'jpeg'}" />`,
    /og:image:alt/.test(h) ? null : `  <meta property="og:image:alt" content="${alt}" />`,
    /fb:app_id/.test(h) ? null : `  <meta property="fb:app_id" content="${FB_APP_ID}" />`,
  ].filter(Boolean).join('\n');
  return h.replace(/(<meta property="og:image" content="[^"]*"[^>]*>\n)/, `$1${lines}\n`);
});

// 6. The X headline, if one was given. Optional: X falls back to og:title.
const xTitle = opt('x-title');
edit('twitter:title', h => {
  if (!xTitle || /twitter:title/.test(h)) return h;
  return h.replace(/(<meta name="twitter:card"[^>]*>\n)/,
    `$1  <meta name="twitter:title" content="${xTitle.replace(/"/g, '&quot;')}" />\n` +
    `  <meta name="twitter:description" content="${description.replace(/"/g, '&quot;')}" />\n`);
});

// 6b. THE BYLINE LINE, which nothing rewrote until now.
//     A draft reads  <span class="category">Draft</span>December 2026 &middot; Pub
//     history &middot; Not for publication. Promotion left every word of that
//     in place, so a published piece went on telling its readers it was not
//     for publication. Found on a live page two hours after it went out, by
//     somebody reading it rather than by anything here.
//     Keep the subject words the draft chose, swap the kind, put the real
//     date in front, and drop the disclaimer.
edit('byline line', h => h.replace(
  /(<p class="meta">.*?<span class="category">)Draft(<\/span>)([^<]*)(<\/p>)/s,
  (_m, head, close, tail, end) => {
    const parts = tail.split('&middot;').map(x => x.trim()).filter(Boolean);
    parts.shift();                                     // the draft's "Month Year"
    const kept = parts.filter(x => !/not for publication/i.test(x));
    return head + 'Essay' + close + [human, ...kept].join(' &middot; ') + end;
  }));

// 7. The draft-note styles go with the block they style.
edit('draft-note CSS', h => h
  .replace(/\s*\/\* Draft only[\s\S]*?\*\/\s*/, '\n')
  .replace(/\s*\.draft-note[^{]*\{[^}]*\}/g, ''));

// 8. BlogPosting, which is what puts the piece in search results as an
//    article rather than a page. check-structured-data.mjs parses it after.
edit('BlogPosting JSON-LD', h => /"@type": "BlogPosting"/.test(h) ? h : h.replace(/(\n<\/head>)/,
`
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": ${JSON.stringify(decode(title))},
    "description": ${JSON.stringify(decode(description))},
    "author": {
      "@id": "${SITE}/#organization"
    },
    "publisher": {
      "@id": "${SITE}/#organization"
    },
    "datePublished": "${iso}",
    "dateModified": "${iso}",
    "image": "${ogImage}",
    "url": "${SITE}/blog/${slug}.html",
    "mainEntityOfPage": "${SITE}/blog/${slug}.html"
  }
  </script>$1`));

// 9. The byline stops saying DRAFT and starts saying when it went out.
edit('meta line dated', h => h.replace(
  /(<p class="meta">[\s\S]*?)DRAFT &middot; not published &middot; /,
  `$1${human} &middot; `));

// 10. The amber working-notes box. Everything in it is ours.
edit('draft-note box removed', h => h.replace(/\s*<div class="draft-note">[\s\S]*?<\/div>\s*\n/, '\n\n    '));

// 11. The path that went out wrong on 28 November.
edit('pageview.js path', h => h.replace(/src="\.\.\/\.\.\/js\/pageview\.js"/, 'src="/js/pageview.js"'));

/* ------------------------------------------------------- after, not before */

const leftovers = [];
if (/noindex/i.test(html)) leftovers.push('the word noindex is still in the file');
if (/\/blog\/drafts\//.test(html)) leftovers.push('a blog/drafts/ URL is still in the file');
if (/\.\.\/\.\./.test(html)) leftovers.push('a ../../ path is still in the file');
if (/DRAFT &middot;/.test(html)) leftovers.push('the DRAFT byline is still in the file');
if (/class="draft-note"/.test(html)) leftovers.push('the draft-note block is still in the file');
if (leftovers.length) {
  console.error(`\n✗ ${slug} came out of the transform still carrying draft furniture:\n`);
  for (const l of leftovers) console.error(`   ${l}`);
  console.error(`\n   Nothing written. The draft's markup is not the shape this script knows,`);
  console.error(`   so fix it by hand and tell me what was different.\n`);
  process.exit(1);
}

/* -------------------------------------------------------------------- write */

console.log(`\n${DRY ? 'Would promote' : 'Promoting'} ${slug}  →  /blog/${slug}.html`);
console.log(`   dated ${human}\n`);
for (const c of changes) console.log(`   ${c}`);

if (DRY) { console.log('\n--dry-run: nothing written.\n'); process.exit(0); }

writeFileSync(dest, html);
rmSync(src);
console.log(`\n   written blog/${slug}.html`);
console.log(`   deleted blog/drafts/${slug}.html`);

/* ------------------------------------------------- what is still yours to do */

const readingCopy = readdirSync(join(ROOT, 'r'), { withFileTypes: true })
  .filter(d => d.isDirectory())
  .find(d => {
    const f = join(ROOT, 'r', d.name, 'index.html');
    return existsSync(f) && readFileSync(f, 'utf8').includes(`${slug}.html`);
  });

console.log(`\nStill to do, in this order:\n`);
console.log(`   1. blog/feed.xml      add the <item>, and move <lastBuildDate>`);
console.log(`   2. _data/blog-archive.json   add the entry at the top`);
console.log(`   3. node scripts/build-blog-tiles.mjs   cuts the three tile sizes`);
console.log(`   4. node scripts/generate-blog-pages.mjs   index, archive, page-N`);
if (readingCopy) {
  console.log(`   5. /r/${readingCopy.name}/   is a reading copy of this piece. Turn it into a`);
  console.log(`      redirect the way /r/ace/ went, and take it out of RELEASED in`);
  console.log(`      scripts/build-reading-copies.mjs`);
}
console.log(`   ${readingCopy ? 6 : 5}. ./scripts/publish-blog.sh   runs the guards, commits, waits for Pages`);
console.log(`\n   Links held for a later day go back in on the day they land, not now.\n`);

/* --------------------------------------------------------------- utilities */

/** Width and height of a jpeg or png, without a library. Same reader as
 *  generate-blog-pages.mjs, which needs it for the shelf. */
function imageSize(file) {
  const b = readFileSync(file);
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) {
    return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  }
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    }
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

/** JSON-LD is not HTML, so the entities have to come out of it. */
function decode(s) {
  return s.replace(/&rsquo;/g, '’').replace(/&lsquo;/g, '‘')
    .replace(/&ldquo;/g, '“').replace(/&rdquo;/g, '”')
    .replace(/&middot;/g, '·').replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"').replace(/&mdash;/g, '—').replace(/&ndash;/g, '–');
}
