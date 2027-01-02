#!/usr/bin/env node
// build-book-guide-page.mjs — turn a book-guide draft into a blog page.
//
//   node scripts/build-book-guide-page.mjs <draft.txt> [--date YYYY-MM-DD]
//
// The London pub-guide series runs to one page per book, and they are all the
// same shape: a description of the guide, "What became of them", then "Still
// trading" and "Closed". Writing each by hand is how two of them end up with
// different furniture, so the shape lives here instead.
//
// A draft is plain text:
//
//   Suggested headline: ...
//   SEO title: ...
//   Meta description: ...
//   URL slug: ...
//   ---
//   <headline repeated>
//   <paragraphs, with "Still trading" and "Closed" on their own lines>
//   ---
//   Sources and notes (not for publication)   <- everything here is dropped
//
// These pages carry NO ART, deliberately: they are reference pages for search
// and for machines, not features. So there is no og:image and no image in the
// JSON-LD, and nothing here generates a share card.
import { readFileSync, writeFileSync } from 'node:fs';

// The footer year comes from the run, never the source: a typed year goes
// stale at midnight on 1 January and nothing complains.
const COPYRIGHT_YEAR = String(new Date().getFullYear());

const [, , draftPath, ...rest] = process.argv;
if (!draftPath) { console.error('usage: build-book-guide-page.mjs <draft.txt> [--date YYYY-MM-DD] [--modified YYYY-MM-DD]'); process.exit(1); }
const dateArg = rest.includes('--date') ? rest[rest.indexOf('--date') + 1] : null;
const DATE = dateArg || new Date().toISOString().slice(0, 10);
// A page published once and corrected later has two dates, and until now this
// script could only write one. That is why the 1968 page was hand-patched
// three times rather than rebuilt: rebuilding would have reset dateModified
// to the publication date and quietly unsaid the corrections. --modified
// defaults to --date, so a first build is unchanged.
const modifiedArg = rest.includes('--modified') ? rest[rest.indexOf('--modified') + 1] : null;
const MODIFIED = modifiedArg || DATE;
for (const [flag, value] of [['--date', DATE], ['--modified', MODIFIED]]) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error(`${flag} must be YYYY-MM-DD, got "${value}"`);
}
if (MODIFIED < DATE) throw new Error('--modified cannot be earlier than --date');
const LONG = new Date(`${DATE}T12:00:00Z`).toLocaleDateString('en-GB',
  { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const raw = readFileSync(draftPath, 'utf8');
const field = (name) => {
  const m = raw.match(new RegExp(`^${name}:\\s*(.+)$`, 'm'));
  if (!m) throw new Error(`draft is missing the "${name}:" line`);
  return m[1].trim();
};
const seoTitle = field('SEO title');
const metaDesc = field('Meta description');
const slug = field('URL slug');
const headline = field('Suggested headline');

// Body: between the first --- and the sources block, which never ships.
const afterHeader = raw.split(/\n---\n/)[1];
if (!afterHeader) throw new Error('draft has no --- separator before the body');
const body = afterHeader.split(/\nSources and notes/)[0];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// House typography. Apostrophes and quotes become entities; the series carries
// no em-dashes, and one appearing is a mistake worth failing on rather than
// silently publishing.
const typo = (s) => s
  .replace(/(\w)'(\w)/g, '$1&rsquo;$2')
  .replace(/'/g, '&rsquo;')
  .replace(/"([^"]*)"/g, '&ldquo;$1&rdquo;');
if (/[—–]/.test(body)) throw new Error('the draft contains an em- or en-dash');

// [text](url) survives escaping by being lifted out first. Internal links go
// root-relative, which is what every other page here uses.
function inline(text) {
  const parts = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    parts.push(typo(esc(text.slice(last, m.index))));
    const href = m[2].replace(/^https:\/\/pintpoint\.co\.uk/, '');
    parts.push(`<a href="${esc(href)}">${typo(esc(m[1]))}</a>`);
    last = m.index + m[0].length;
  }
  parts.push(typo(esc(text.slice(last))));
  return parts.join('');
}

const blocks = body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
// The first block repeats the headline; the page has an <h1> for that.
if (blocks[0].replace(/\s+/g, ' ') === headline.replace(/\s+/g, ' ')) blocks.shift();

const HEADINGS = new Set(['What became of them', 'Still trading', 'Closed']);
const out = [];
let lede = null;
for (const b of blocks) {
  if (HEADINGS.has(b)) { out.push(`    <h2>${inline(b)}</h2>`); continue; }
  if (lede === null) { lede = inline(b); out.push(`    <p class="lede">${lede}</p>`); continue; }
  out.push(`    <p>${inline(b)}</p>`);
}
if (!lede) throw new Error('draft has no body paragraphs');

const url = `https://pintpoint.co.uk/blog/${slug}.html`;
const page = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${typo(esc(seoTitle))} | PINtPRESS</title>
  <meta name="description" content="${typo(esc(metaDesc))}" />
  <meta name="robots" content="index, follow" />
  <link rel="icon" type="image/png" href="/favicon.png" />
  <link rel="canonical" href="${url}" />
  <link rel="alternate" type="application/rss+xml" title="PINtPRESS" href="https://pintpoint.co.uk/blog/feed.xml" />
  <meta property="og:type" content="article" />
  <meta property="og:url" content="${url}" />
  <meta property="og:title" content="${typo(esc(seoTitle))}" />
  <meta property="og:description" content="${typo(esc(metaDesc))}" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="${typo(esc(seoTitle))}" />
  <meta name="twitter:description" content="${typo(esc(metaDesc))}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&amp;family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400;1,8..60,600&amp;display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/blog/pintpress-feature.css" />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": ${JSON.stringify(headline)},
    "description": ${JSON.stringify(metaDesc)},
    "author": {
      "@id": "https://pintpoint.co.uk/#organization"
    },
    "publisher": {
      "@id": "https://pintpoint.co.uk/#organization"
    },
    "datePublished": "${DATE}",
    "dateModified": "${MODIFIED}",
    "url": "${url}",
    "mainEntityOfPage": "${url}"
  }
  </script>
</head>
<body>
  <nav aria-label="Primary">
    <a href="https://pintpoint.co.uk/index.html" class="logo">PINt<span>POINT</span></a>
    <div>
      <a href="https://pintpoint.co.uk/about-pintpoint.html">About</a>
      <a href="https://pintpoint.co.uk/features.html">Features</a>
      <a href="https://pintpoint.co.uk/pubs/">Venues</a>
      <a href="https://pintpoint.co.uk/blog/">Blog</a>
      <a href="https://pintpoint.co.uk/collections/">Collections</a>
    </div>
  </nav>

  <article class="content">
    <p class="meta"><span class="imprint">PINtPRESS</span><span class="category">Guide</span>${LONG} &middot; Pub history</p>

    <h1>${typo(esc(headline))}</h1>

${out.join('\n\n')}
  </article>

  <footer>
    <p class="imprint-note">PINtPRESS is the editorial imprint of PINtPOINT.</p>
    <div class="links">
      <a href="https://pintpoint.co.uk/index.html">Home</a>
      <a href="https://pintpoint.co.uk/features.html">Features</a>
      <a href="https://pintpoint.co.uk/pubs/">Venues</a>
      <a href="https://pintpoint.co.uk/blog/">Blog</a>
      <a href="https://pintpoint.co.uk/collections/">Collections</a>
    </div>
    <p>&copy; ${COPYRIGHT_YEAR} PINtPOINT</p>
  </footer>
  <script defer src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon='{"token": "6971c676a791477aa5c33ef62298efc0"}'></script>
  <script defer src="/js/pageview.js"></script>
</body>
</html>
`;
const target = new URL(`../blog/${slug}.html`, import.meta.url);
writeFileSync(target, page);
console.log(`wrote blog/${slug}.html  (${out.length} blocks, ${page.length} bytes)`);
