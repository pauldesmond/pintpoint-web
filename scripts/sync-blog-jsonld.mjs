#!/usr/bin/env node
/**
 * sync-blog-jsonld — keep each Blog page's `blogPost` array equal to the posts
 * that page actually links.
 *
 * Why this exists. publish-blog.sh used to carry, in its header comment, an
 * instruction that the HUMAN should add the JSON-LD entry by hand before
 * running it. The visible list is edited by a script; the structured data was
 * edited by memory. On 30 December 2026 the two were five months apart:
 * /blog/ listed 34 links and declared 11 posts, newest 5 August.
 *
 * It was worse on the archive pages, which had plainly been copied from the
 * index at some point and never touched again. archive.html linked 75 posts
 * and declared the same 11. page-2, page-3 and page-4 each link 15 posts and
 * each declared that identical 11 — so their structured data described posts
 * that are not on those pages at all, which is wrong rather than merely stale.
 *
 * None of it was caught, because check-structured-data.mjs ran JSON.parse and
 * reported "All parse." A check that reads the syntax and never the contents
 * passes green over exactly this. So the comparison lives here and that script
 * calls it.
 *
 * What counts as a post. A linked page earns an entry if, and only if, its own
 * JSON-LD declares a BlogPosting. That rule needs no list to maintain: the
 * series hubs declare CollectionPage, the archive and pagination pages declare
 * Blog, and all of them drop out without being named. A new post is included
 * the moment it is linked, because its own page already carries the headline,
 * date and description this array needs. Nothing is transcribed twice.
 *
 * Usage: node scripts/sync-blog-jsonld.mjs [--check] [rootDir]
 *   --check  report and exit 1 on any difference, write nothing.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const SITE = 'https://pintpoint.co.uk';
const PAGES = ['index.html', 'archive.html', 'page-2.html', 'page-3.html', 'page-4.html'];
const LD = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;

function parseBlocks(html) {
  const out = [];
  for (const m of html.matchAll(LD)) {
    try { out.push({ raw: m[1], json: JSON.parse(m[1]), start: m.index, end: m.index + m[0].length }); }
    catch { /* a block that does not parse is check-structured-data's business, not ours */ }
  }
  return out;
}

/** The posts a page links, in the order it links them. */
function linkedPosts(html) {
  const seen = new Set();
  const files = [];
  for (const m of html.matchAll(/href="(?:\/blog\/)?([a-z0-9][a-z0-9-]*\.html)"/g)) {
    const f = m[1];
    if (PAGES.includes(f) || seen.has(f)) continue;
    seen.add(f);
    files.push(f);
  }
  return files;
}

/** A post's own BlogPosting, or null when the page is not a post. */
function postingFor(blogDir, file) {
  const p = path.join(blogDir, file);
  if (!existsSync(p)) return null;
  for (const b of parseBlocks(readFileSync(p, 'utf8'))) {
    const d = b.json;
    if (d['@type'] !== 'BlogPosting') continue;
    if (!d.headline || !d.datePublished) return null;
    return {
      '@type': 'BlogPosting',
      headline: d.headline,
      url: `${SITE}/blog/${file}`,
      datePublished: String(d.datePublished).slice(0, 10),
      ...(d.description ? { description: d.description } : {}),
    };
  }
  return null;
}

/** Newest first, and a stable tiebreak so the file does not churn. */
function ordered(posts) {
  return posts.slice().sort((a, b) =>
    a.datePublished === b.datePublished
      ? a.url.localeCompare(b.url)
      : b.datePublished.localeCompare(a.datePublished));
}

function render(posts, indent) {
  const pad = ' '.repeat(indent);
  const inner = ' '.repeat(indent + 2);
  const body = posts.map((p) => {
    const lines = Object.entries(p).map(([k, v]) => `${inner}  ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
    return `${inner}{\n${lines.join(',\n')}\n${inner}}`;
  }).join(',\n');
  return posts.length ? `[\n${body}\n${pad}]` : '[]';
}

export function auditPage(blogDir, file) {
  const p = path.join(blogDir, file);
  if (!existsSync(p)) return null;
  const html = readFileSync(p, 'utf8');
  const block = parseBlocks(html).find((b) => b.json['@type'] === 'Blog');
  if (!block) return null;
  const want = ordered(linkedPosts(html).map((f) => postingFor(blogDir, f)).filter(Boolean));
  const have = block.json.blogPost || [];
  const sameUrls = have.length === want.length
    && have.every((h, i) => h.url === want[i].url && h.datePublished === want[i].datePublished);
  return { file, path: p, html, block, want, have, inSync: sameUrls };
}

export function auditAll(root = '.') {
  const blogDir = path.join(root, 'blog');
  return PAGES.map((f) => auditPage(blogDir, f)).filter(Boolean);
}

export function syncAll(root = '.') {
  const drifted = auditAll(root).filter((a) => !a.inSync);
  for (const a of drifted) writeBack(a);
  return drifted.map((a) => `${a.file} ${a.have.length}->${a.want.length}`);
}

function writeBack(a) {
  // Re-serialise only the blogPost value, leaving the rest of the block's own
  // formatting alone. Rewriting the whole object would reflow every line and
  // bury a one-post change in a hundred-line diff.
  const m = /^([ \t]*)"blogPost":\s*\[[\s\S]*?\n\1\]/m.exec(a.block.raw);
  let nextRaw;
  if (m) {
    nextRaw = a.block.raw.replace(m[0], `${m[1]}"blogPost": ${render(a.want, m[1].length)}`);
  } else {
    const obj = { ...a.block.json, blogPost: a.want };
    nextRaw = `\n${JSON.stringify(obj, null, 2)}\n  `;
  }
  const next = a.html.slice(0, a.block.start)
    + `<script type="application/ld+json">${nextRaw}</script>`
    + a.html.slice(a.block.end);
  writeFileSync(a.path, next);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const CHECK = process.argv.includes('--check');
  const root = process.argv.slice(2).find((x) => !x.startsWith('--')) || '.';
  const audits = auditAll(root);
  let drifted = 0;
  for (const a of audits) {
    if (a.inSync) { console.log(`  ok    /blog/${a.file}  ${a.have.length} posts`); continue; }
    drifted++;
    console.log(`  DRIFT /blog/${a.file}  declares ${a.have.length}, links ${a.want.length}`);
    if (!CHECK) writeBack(a);
  }
  if (!drifted) { console.log('blogPost arrays match the posts each page links.'); process.exit(0); }
  if (CHECK) {
    console.log(`\n${drifted} page(s) out of sync. Run: node scripts/sync-blog-jsonld.mjs`);
    process.exit(1);
  }
  console.log(`\nSynced ${drifted} page(s).`);
}
