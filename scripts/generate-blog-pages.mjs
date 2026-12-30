#!/usr/bin/env node
/**
 * generate-blog-pages.mjs
 *
 * Paginates the PINtPRESS archive: 10 posts a page, newest first.
 *   blog/index.html   page 1: the shelf of covers, then cards
 *   blog/page-2.html  page 2 … page-N.html
 *
 * WHY THIS EXISTS. blog/index.html and blog/older.html were hand-maintained
 * (see feedback_blog_archive_dual_maintenance) and had drifted: 29 cards on
 * one, 13 on the other, with humphrey-smith-obituary and norman-balon-obituary
 * listed on BOTH. Two lists kept by hand will always diverge; one generated
 * list cannot.
 *
 * SOURCE OF TRUTH is the existing cards, not feed.xml. feed.xml omits
 * quiet-published posts (feedback_feed_is_not_the_full_url_list), and the
 * cards carry hand-written excerpts worth keeping. First run reads whatever
 * index.html + older.html hold; after that, page 1..N are the corpus.
 *
 * Usage: node scripts/generate-blog-pages.mjs [--dry-run]
 */
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { syncAll } from './sync-blog-jsonld.mjs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BLOG = join(ROOT, 'blog');
const PER_PAGE = 15;   // cards on every page after the front one
const FIRST_PAGE = 9;  // the front page carries the covers too, so it holds fewer cards
const DRY = process.argv.includes('--dry-run');

const MONTHS = ['January','February','March','April','May','June','July','August',
                'September','October','November','December'];

const CORPUS = join(ROOT, '_data', 'blog-archive.json');

// Every post lives on one page now. The index keeps the covers and the most
// recent cards; the archive holds the lot, with the four kinds as buttons.
const ARCHIVE = 'archive.html';
const KINDS = [['essay', 'Essays'], ['note', 'Notes'], ['guide', 'Guides'], ['postcard', 'Postcards']];

function kindOf(card) {
  const m = card.html.match(/post-date ([a-z]+)/);
  return m ? m[1] : '';
}

const FILTER_CSS = `
    .archive-head { font-family: var(--sans); font-size: .78rem; letter-spacing: .1em;
      margin: 0 0 26px; color: var(--muted); }
    /* No text-transform on the brand: PINtPRESS keeps its small t. */
    .archive-head a { color: var(--ink); font-weight: 700; text-decoration: none; }
    .archive-head span { text-transform: uppercase; }
    .archive-head a:hover { text-decoration: underline; }
    .archive-head span::before { content: '\\00b7'; margin: 0 7px; color: var(--rule); }
    .content .kinds { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 34px; padding: 0; list-style: none; }
    .kinds button { font-family: var(--sans); font-size: .76rem; letter-spacing: .06em; text-transform: uppercase;
      background: none; border: 1px solid var(--rule); color: var(--muted); padding: 8px 14px; border-radius: 999px;
      cursor: pointer; }
    .kinds button:hover, .kinds button:focus-visible { border-color: var(--amber-ink); color: var(--ink); outline: none; }
    .kinds button[aria-pressed="true"] { background: var(--ink); border-color: var(--ink); color: var(--paper);
      font-weight: 700; }
    .kinds button[aria-pressed="true"] .count { color: var(--amber); }
    .kinds .count { font-weight: 400; color: var(--amber-ink); margin-left: 6px; }
    .post-list li[hidden] { display: none; }
    .list-pager { margin: 34px 0 10px; }
    .list-pager a, .list-pager span { border-radius: 999px; }
`;

const FILTER_JS = `  <script>
  (function () {
    var KINDNAMES = ['essay', 'note', 'guide', 'postcard'];
    var bar = document.querySelector('.kinds');
    var list = document.querySelector('.post-list');
    if (!bar || !list) return;
    var items = Array.prototype.slice.call(list.querySelectorAll('li'));
    function kind(li) {
      var d = li.querySelector('.post-date');
      if (!d) return '';
      var c = d.className.replace('post-date', '').trim();
      return c.split(' ')[0] || '';
    }
    // Fifteen to a page, and the numbers say where in the history you are:
    // 1 is the newest, the last number is the oldest.
    var PER = 15;
    var pager = document.querySelector('.list-pager');
    var current = '';
    var page = 1;
    function matching(k) {
      return items.filter(function (li) { return !k || kind(li) === k; });
    }
    function drawPager(n) {
      if (!pager) return;
      pager.textContent = '';
      if (n < 2) return;
      function add(label, to, rel) {
        var el = document.createElement(to === page ? 'span' : 'a');
        el.textContent = label;
        if (to === page) { el.className = 'is-here'; el.setAttribute('aria-current', 'page'); }
        else { el.href = '#'; el.dataset.page = to; if (rel) el.setAttribute('rel', rel); }
        pager.appendChild(el);
      }
      if (page > 1) add('\u2190 Newer', page - 1, 'prev');
      for (var i = 1; i <= n; i++) add(String(i), i);
      if (page < n) add('Older \u2192', page + 1, 'next');
    }
    function apply(k, p) {
      current = k;
      var hits = matching(k);
      var n = Math.max(1, Math.ceil(hits.length / PER));
      page = Math.min(Math.max(1, p || 1), n);
      items.forEach(function (li) { li.hidden = true; });
      hits.slice((page - 1) * PER, page * PER).forEach(function (li) { li.hidden = false; });
      Array.prototype.forEach.call(bar.querySelectorAll('button'), function (b) {
        b.setAttribute('aria-pressed', (b.dataset.kind || '') === (k || '') ? 'true' : 'false');
      });
      drawPager(n);
    }
    function sync(push) {
      var u = new URL(window.location.href);
      if (current) u.searchParams.set('kind', current); else u.searchParams.delete('kind');
      if (page > 1) u.searchParams.set('page', page); else u.searchParams.delete('page');
      if (u.href === window.location.href) return;
      if (push) history.pushState({ kind: current, page: page }, '', u);
      else history.replaceState({ kind: current, page: page }, '', u);
    }
    window.addEventListener('popstate', function () {
      var q = new URL(window.location.href).searchParams;
      var k = q.get('kind') || '';
      apply(KINDNAMES.indexOf(k) === -1 ? '' : k, Number(q.get('page')) || 1);
    });
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      apply(b.dataset.kind || '', 1);
      sync(true);
      bar.scrollIntoView({ block: 'start' });
    });
    if (pager) pager.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a || !a.dataset.page) return;
      e.preventDefault();
      apply(current, Number(a.dataset.page));
      sync(true);
      bar.scrollIntoView({ block: 'start' });
    });
    var q = new URL(window.location.href).searchParams;
    var start = q.get('kind') || '';
    apply(KINDNAMES.indexOf(start) === -1 ? '' : start, Number(q.get('page')) || 1);
  })();
  </script>
`;

function filterBar(cards) {
  const counts = {};
  for (const c of cards) counts[kindOf(c)] = (counts[kindOf(c)] || 0) + 1;
  const btn = (k, label, n) =>
    `        <li><button type="button" data-kind="${k}" aria-pressed="${k ? 'false' : 'true'}">${label}<span class="count">${n}</span></button></li>`;
  const rows = [btn('', 'All', cards.length)]
    .concat(KINDS.filter(([k]) => counts[k]).map(([k, label]) => btn(k, label, counts[k])));
  return `    <ul class="kinds" aria-label="Filter by kind">\n${rows.join('\n')}\n    </ul>`;
}

/**
 * The corpus: every post, with the hand-written excerpt card that goes with it.
 *
 * It used to be re-read from the rendered pages on every run, which was fine
 * while every post appeared in a list. It is not fine now that the newest
 * twenty one appear only as covers: they would be absent from the lists, and
 * the next run would quietly forget them. So the list of record lives in
 * _data/blog-archive.json, and the pages are only ever output.
 *
 * The pages are still read, and anything found there that the file does not
 * know about is added, so a hand-added card is never lost either.
 */
/**
 * Posts published quietly: live at their own address, kept off the index, the
 * archive and the feed until they are announced. Absence from the corpus used
 * to be the only thing holding them back, and on 2 November 2026 a corpus
 * repair put ACE on the front page by accident. Name them here instead, and
 * take the line out on the day the piece is announced.
 */
const HELD = new Map([
  // Empty: the ACE piece was announced on 9 November 2026 and takes its
  // place on the shelf like any other post.
]);

function collectCards() {
  const seen = new Map();
  if (existsSync(CORPUS)) {
    for (const c of JSON.parse(readFileSync(CORPUS, 'utf8'))) {
      if (HELD.has(c.href)) continue;
      seen.set(c.href, c);
    }
  }
  const sources = ['index.html', 'older.html',
    ...readdirSync(BLOG).filter(f => /^page-\d+\.html$/.test(f))];
  for (const file of sources) {
    const path = join(BLOG, file);
    if (!existsSync(path)) continue;
    const html = readFileSync(path, 'utf8');
    const re = /<li>\s*(<a href="([a-z0-9-]+\.html)" class="post">[\s\S]*?<\/a>)\s*<\/li>/g;
    let m;
    while ((m = re.exec(html))) {
      const [block, , href] = m;
      if (seen.has(href) || HELD.has(href)) continue;
      const dateRaw = (block.match(/<div class="post-date[^"]*">([\s\S]*?)<\/div>/) || [,''])[1]
        .replace(/<[^>]+>/g, '').split('·')[0].replace(/&middot;/g, '').trim();
      const dm = dateRaw.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
      if (!dm) { console.warn(`  ⚠️  ${href}: unparseable date "${dateRaw}" — skipped`); continue; }
      const iso = `${dm[3]}-${String(MONTHS.indexOf(dm[2]) + 1).padStart(2,'0')}-${dm[1].padStart(2,'0')}`;
      seen.set(href, { href, iso, html: m[0] });
    }
  }
  const all = [...seen.values()].sort((a, b) => b.iso.localeCompare(a.iso));
  if (!DRY) writeFileSync(CORPUS, JSON.stringify(all, null, 1) + '\n');
  return all;
}

/**
 * The shelf: covers only, newest first, halving in size as it goes back.
 *
 * Only on page 1, and only for posts whose artwork carries its own masthead
 * and headline, because the point of a cover is that it says what it is. Two
 * posts are held back for that reason and named below; give them a proper
 * card and they join automatically.
 *
 * The cards stay in the list underneath exactly as they were. Nothing is
 * removed from the corpus this script reads back on its next run.
 */
const NO_TITLE_ON_ART = new Set([
  // Empty: both of the pieces that were held back were given proper cards on
  // 19 October 2026. Add an href here if one ever ships without a headline on
  // its artwork, and take it out again when the card is made.
]);

/**
 * Posts whose cover is somebody else's artwork. The shelf is our own covers
 * only, so these are skipped and the next post with a cover takes the slot.
 * Taken out by hand on 24 October 2026 (b2d4d81) and put back by the next
 * regeneration, because the decision lived in the file and not in here.
 */
const NOT_OUR_ART = new Map([
  ['loaded-lager-olympics-1995.html', "the cover is Loaded's own, not ours"],
]);

/**
 * Posts held off the shelf on purpose, for as long as the hold lasts.
 *
 * Not the same thing as the two sets above, which are permanent facts about a
 * cover. This is an editorial call about the front page: a piece that is
 * published, in the feed, in the archive and linked from its siblings, but
 * whose cover is not wanted at the top of /blog/ yet, usually because the
 * piece above it has not had its run. A held post is not dropped, it falls
 * through to the card list on page one with its headline and excerpt, and the
 * tiers below it close up.
 *
 * EMPTY THIS when the hold ends. An entry left here is a cover nobody ever
 * sees.
 */
const HELD_OFF_SHELF = new Map([
  // Empty. The Golden Hind hold was lifted on 30 November 2026, on Paul's word
  // that the piece wants its art on the front page now.
]);
const SHELF_MAX = 21;

/** Width and height of a jpeg or png, without pulling in a library. */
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

/**
 * The cover for a post, preferring a square one.
 *
 * A post's og:image is sometimes the wide 1200x628 cut made for sharing. The
 * shelf frames are square, so a wide cover arrives cropped through the middle
 * and loses whatever sat at its top and bottom. Where a square sibling exists
 * beside it, that is the one the shelf wants.
 */
function coverFor(href) {
  const file = join(BLOG, href);
  if (!existsSync(file)) return null;
  const og = readFileSync(file, 'utf8').match(/og:image" content="([^"]+)/);
  if (!og) return null;
  const img = og[1].split('/blog/').pop().split('?')[0];
  if (!img.startsWith('images/') || !existsSync(join(BLOG, img))) return null;

  const size = imageSize(join(BLOG, img));
  if (size && Math.abs(size.w - size.h) <= 2) return img;
  const square = img.replace(/-x(\.[a-z]+)$/i, '$1');
  if (square !== img && existsSync(join(BLOG, square))) {
    const s2 = imageSize(join(BLOG, square));
    if (s2 && Math.abs(s2.w - s2.h) <= 2) return square;
  }
  return img;
}

/**
 * The small cut of a cover for the size it is about to be drawn at, from
 * blog/images/tiles (see build-blog-tiles.mjs). Falls back to the original so
 * a cover added without running that script still appears.
 */
const TIER_WIDTH = { t1: 960, t2: 480, t3: 240 };
function tileSrc(img, tier) {
  const stem = img.replace(/^images\//, '').replace(/\.[a-z]+$/i, '');
  const small = `images/tiles/${stem}-${TIER_WIDTH[tier]}.jpg`;
  return existsSync(join(BLOG, small)) ? small : img;
}

/** The text of one `<div class="cls">` in a card, tags stripped. */
function cardField(html, cls) {
  const m = html.match(new RegExp(`<div class="${cls}[^"]*">([\\s\\S]*?)</div>`));
  return m ? m[1].replace(/<[^>]+>/g, '').trim() : '';
}

/** Safe inside a double-quoted attribute. The text is already HTML-escaped. */
const attr = (t) => t.replace(/"/g, '&quot;');

function shelfPicks(cards) {
  const picks = [];
  for (const c of cards) {
    if (picks.length >= SHELF_MAX) break;
    if (NO_TITLE_ON_ART.has(c.href) || NOT_OUR_ART.has(c.href) || HELD_OFF_SHELF.has(c.href)) continue;
    const img = coverFor(c.href);
    if (!img || picks.some(p => p.img === img)) continue;
    const title = cardField(c.html, 'post-title');
    // The titles-only view is built client-side from these attributes. Without
    // them every row renders as a bare headline and a "Read" link, which is
    // what the shelf already shows in pictures mode.
    const [when, cat] = cardField(c.html, 'post-date').split(/\s*(?:&middot;|\u00b7)\s*/);
    const excerpt = cardField(c.html, 'post-excerpt');
    picks.push({ href: c.href, img, title, when: when || '', cat: cat || '', excerpt });
  }
  if (!picks.length) return '';
  const tier = i => (i === 0 ? 't1' : i < 5 ? 't2' : 't3');
  return picks;
}

/**
 * The series rail: three hubs, named on page 1 above the covers.
 *
 * They were reachable only by recognising a cover, and one is not guessable
 * at all -- Crossing the Pond lives at the-crossings.html. A hub is the one
 * page meant to be a starting point, so leaving all three to be found by
 * picture was the wrong way round.
 *
 * A div, not a <nav>. pintpress-feature.css styles bare `nav`, `nav::after`
 * and `nav a` as the page masthead -- padding, a double bottom rule and
 * uppercase small links -- so a <nav> here is dressed as a second masthead
 * before any of our own CSS runs. `.pager` already inherits that rule at the
 * foot of the page. role + aria-label keep the semantics without the costume.
 *
 * Hard-coded on purpose: which series are worth pointing at is an editorial
 * call, not everything that declares CollectionPage.
 */
const SERIES = [
  { href: 'the-crossings.html', label: 'Crossing the Pond' },
  { href: 'a-dickensian-christmas.html', label: 'A Dickensian Christmas' },
  { href: 'pick-the-right-pint.html', label: 'Pick the Right Pint' },
];

function seriesHtml() {
  const links = SERIES
    .filter(x => existsSync(join(BLOG, x.href)))
    .map(x => `<a href="${x.href}">${x.label}</a>`)
    .join('\n      ');
  if (!links) return '';
  return `    <div class="series" role="navigation" aria-label="Series">\n      ` +
    `<span class="series-label">Series</span>\n      ${links}\n    </div>\n\n`;
}

function shelfHtml(picks) {
  if (!picks.length) return '';
  const tier = i => (i === 0 ? 't1' : i < 5 ? 't2' : 't3');
  const tiles = picks.map((p, i) => {
    const t = tier(i);
    const w = TIER_WIDTH[t];
    const jpg = tileSrc(p.img, t);
    const webp = jpg.replace(/\.jpg$/, '.webp');
    const source = jpg !== p.img && existsSync(join(BLOG, webp))
      ? `<source type="image/webp" srcset="${webp}" />` : '';
    const img = `<img src="${jpg}" alt="${attr(p.title)}" loading="${i === 0 ? 'eager' : 'lazy'}" ` +
      `decoding="async" width="${w}" height="${w}" />`;
    // data-full is the cover at its own size. The tiles are cut down to 960,
    // 480 and 240 wide, which is enough to recognise a cover and not enough to
    // read one, and the type is half the point of these. Long-pressing a tile
    // loads this instead; nothing fetches it until someone asks.
    const data = ` data-date="${attr(p.when)}" data-cat="${attr(p.cat)}" data-excerpt="${attr(p.excerpt)}"` +
      ` data-full="${attr(p.img)}"`;
    // The lead and the four seconds carry a visible caption; the sixteen
    // smallest stay as pictures. Everything in it is already on the tile as a
    // data- attribute for the images-off view, so there is no second list to
    // keep in step and no headline written twice.
    //
    // Before this, a reader with images on saw nine lines of text above OLDER
    // POSTS -- masthead, four nav links, strapline, the Images toggle -- and
    // not one of them was a date or a headline.
    const frame = source ? `<picture>${source}${img}</picture>` : img;
    const cap = t === 't3' ? '' :
      `<span class="tile-cap">` +
        `<span class="tile-meta">${attr(p.when)} &middot; ${attr(p.cat)}</span>` +
        `<span class="tile-title">${attr(p.title)}</span>` +
        (t === 't1' && p.excerpt ? `<span class="tile-deck">${attr(p.excerpt)}</span>` : '') +
      `</span>`;
    return `        <a class="shelf-tile ${t}" href="${p.href}" title="${attr(p.title)}" aria-label="${attr(p.title)}"${data}>` +
      `<span class="tile-frame">${frame}</span>${cap}</a>`;
  }).join('\n');
  return `    <div class="shelf">\n${tiles}\n    </div>\n\n`;
}

/** A page that used to exist, kept alive and pointed at the archive. */
function stub(file) {
  const tpl = readFileSync(join(BLOG, 'older.html'), 'utf8');
  return tpl
    .replace(/<meta http-equiv="refresh" content="[^"]*"\s*\/?>/, `<meta http-equiv="refresh" content="0; url=./${ARCHIVE}" />`)
    .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="https://pintpoint.co.uk/blog/${file}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="https://pintpoint.co.uk/blog/${ARCHIVE}" />`);
}

const SHELF_CSS = `
    /* Covers shrink as the shelf goes back: one at four columns, four at two,
       the rest at one. Eight columns keeps those spans whole. height:auto
       matters — the img tags carry width/height, and without it the attribute
       height wins and aspect-ratio is ignored. */
    .shelf { display: grid; gap: 10px; grid-template-columns: repeat(8, 1fr); margin: 0 0 40px; }
    .shelf-tile { display: block; border: 1px solid var(--border); border-radius: 12px; overflow: hidden; line-height: 0; }
    .shelf-tile:hover, .shelf-tile:focus-visible { border-color: var(--teal); outline: none; }
    .shelf-tile picture { display: block; }
    .shelf-tile img { display: block; width: 100%; height: auto; aspect-ratio: 1; object-fit: cover; }
    .t1 { grid-column: span 4; grid-row: span 2; }
    .t2 { grid-column: span 2; }
    .t3 { grid-column: span 1; }
    @media (max-width: 620px) {
      .shelf { grid-template-columns: repeat(4, 1fr); }
      .t1 { grid-column: span 4; grid-row: auto; }
    }
`;

/** Numbered pager. Current page is a <span>, never a link to itself. */
function pager(current, total) {
  const url = n => (n === 1 ? './' : `page-${n}.html`);
  const links = [];
  if (current > 1) links.push(`<a href="${url(current - 1)}" rel="prev">&larr; Newer</a>`);
  for (let n = 1; n <= total; n++) {
    links.push(n === current
      ? `<span class="is-here" aria-current="page">${n}</span>`
      : `<a href="${url(n)}">${n}</a>`);
  }
  if (current < total) links.push(`<a href="${url(current + 1)}" rel="next">Older &rarr;</a>`);
  return `    <nav class="pager" aria-label="Archive pages">\n      ${links.join('\n      ')}\n    </nav>`;
}

const PAGER_CSS = `
    .pager { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; justify-content: center; margin: 34px 0 10px; }
    .pager a, .pager span { min-width: 32px; padding: 6px 9px; border-radius: 7px; text-align: center;
      font-size: 0.85rem; font-weight: 700; text-decoration: none; border: 1px solid var(--border); }
    .pager a { color: var(--teal); }
    .pager a:hover { border-color: var(--teal); background: rgba(0,212,170,0.08); }
    .pager .is-here { background: var(--teal); border-color: var(--teal); color: #06231d; }
    /* Newer/Older sit slightly apart from the numbers so the digits read as
       one tight group rather than six evenly-spaced buttons. */
    .pager a[rel="prev"] { margin-right: 10px; }
    .pager a[rel="next"] { margin-left: 10px; }
`;

/**
 * ADDITIVE ONLY. Every selector below is new. Nothing here redefines an
 * existing rule, and nothing in buildPage removes one.
 *
 * The first attempt did the opposite and was a disaster worth recording. It
 * tried to swap the whole shelf block out by matching from its opening
 * comment to the next `\n    }\n`, on the assumption the block was
 * contiguous. In the real file it was not: the shelf's own @media block had
 * drifted to the very end of the stylesheet, 84 lines below the rest, so the
 * match ran straight through .tile-zoom, .post-list, .post-title,
 * .post-excerpt, .view-toggle, .shelf-list and .pager and deleted the lot --
 * on all five pages. The shelf at the top of the page still looked perfect in
 * a screenshot, because everything it broke was below the fold or needed a
 * click.
 *
 * So: append, never splice. The block is delimited so it can be replaced
 * later, and that replacement is bounded by its own markers at both ends.
 */
const RAIL_CSS = `
    /* rail:start -- generated by generate-blog-pages.mjs; edit it there */
    /* The whole tile is one anchor, so caption text inherits the link
       underline unless it is turned off here. */
    .shelf-tile { text-decoration: none; color: inherit; }
    .tile-frame { display: block; }
    /* The caption sits on the paper under the cover, not over the picture.
       line-height is restored because .shelf-tile zeroes it to kill the
       inline-image gap. */
    .tile-cap { display: block; padding: 11px 13px 13px; line-height: 1.3; }
    .tile-meta { display: block; font-family: var(--sans); font-size: .62rem; font-weight: 700;
                 letter-spacing: .12em; text-transform: uppercase; color: var(--muted); margin-bottom: 5px; }
    .tile-title { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
                  font-family: var(--serif); font-weight: 600; color: var(--ink); font-size: 1rem; line-height: 1.25; }
    .tile-deck { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden;
                 margin-top: 7px; font-family: var(--serif); font-size: .9rem; color: var(--ink-soft); line-height: 1.45; }
    .t1 .tile-title { font-size: 1.45rem; }
    .shelf-tile:hover .tile-title { text-decoration: underline; text-decoration-color: var(--amber); text-underline-offset: 3px; }
    .series { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px 18px;
              margin: 0 0 22px; padding-bottom: 14px; border-bottom: 1px solid var(--rule); }
    .series-label { font-family: var(--sans); font-size: .62rem; font-weight: 700; letter-spacing: .12em;
                    text-transform: uppercase; color: var(--muted); }
    /* text-decoration rather than a border-bottom: check-editorial-layout
       rule 2 bans borders standing in for underlines on links. */
    .series a { font-family: var(--serif); font-size: .98rem; color: var(--ink); text-transform: none;
                letter-spacing: 0; text-decoration: underline; text-decoration-color: var(--amber);
                text-underline-offset: 4px; }
    .series a:hover { color: var(--teal); text-decoration-color: var(--teal); }
    @media (max-width: 620px) {
      .t1 .tile-title { font-size: 1.2rem; }
    }
    /* rail:end */
`;

/**
 * Refuse to write a page that lost its own contents.
 *
 * This file is its own template: it reads the page it wrote last time and
 * edits it. A regex that eats too much is therefore not recoverable by
 * rerunning -- the damage becomes the next run's input, and the run after
 * that starts from less again.
 *
 * It checks the STYLESHEET as well as the markup, because the regression that
 * prompted this one deleted eighty-four lines of CSS -- the post-list cards,
 * the images toggle, the press-and-hold zoom -- while leaving every element
 * on the page present and correct. A markup-only check passes straight over
 * that, and so did a screenshot of the top of the page.
 */
const MUST_KEEP_CSS = [
  '.post-list', '.post-date', '.post-title', '.post-excerpt', '.post-read',
  '.list-head', '.shelf {', '.shelf-tile', '.view-toggle', '.shelf-list',
  '.tile-zoom', '.pager {', '.t1 {', '.t2 {', '.t3 {',
];

function assertIntact(file, html, { cards, shelf = false, rail = false }) {
  const bad = [];
  const lis = (html.match(/<li>/g) || []).length;
  if (!/<ul class="post-list">/.test(html)) bad.push('no post-list');
  else if (lis < cards) bad.push(`post-list has ${lis} <li>, expected ${cards}`);
  if (shelf && !/<div class="shelf">/.test(html)) bad.push('no shelf');
  if (rail && !/<div class="series"/.test(html)) bad.push('no series rail');
  if (!/<footer/.test(html)) bad.push('no footer');
  const css = (/<style[^>]*>([\s\S]*?)<\/style>/.exec(html) || [, ''])[1];
  const lost = MUST_KEEP_CSS.filter(sel => !css.includes(sel));
  if (lost.length) bad.push(`stylesheet lost ${lost.join(', ')}`);
  if (bad.length) {
    throw new Error(`refusing to write blog/${file}: ${bad.join('; ')}\n` +
      '  This page is its own template, so writing it would feed the damage\n' +
      '  into the next run. Restore with: git checkout -- blog/');
  }
}

function buildPage(template, cards, current, total, allCards) {
  let html = template;
  const list = cards.map(c => '      ' + c.html.trim()).join('\n');
  html = html.replace(/(<ul class="post-list">)[\s\S]*?(<\/ul>)/, `$1\n${list}\n    $2`);
  // Page 1 opens on the shelf. Strip any previous one first so reruns do not stack.
  html = html.replace(/\n?\s*<div class="series"[\s\S]*?<\/div>\n?/, '\n');
  html = html.replace(/\n?\s*<div class="shelf">[\s\S]*?<\/div>\n\n/, '\n');
  if (current === 1) html = html.replace(/(\n\s*(?:<h2 class="list-head">[\s\S]*?<\/h2>\s*)?<ul class="post-list">)/, `\n${seriesHtml()}${shelfHtml(allCards)}$1`);
  if (!html.includes('.shelf {')) html = html.replace(/(\n  <\/style>)/, `${SHELF_CSS}$1`);
  // replace the old "→ Older posts" link, or any existing pager, with this one
  html = html.replace(/\n\s*<p style="margin-top:24px[^"]*"><a href="older\.html"[\s\S]*?<\/p>/, '');
  html = html.replace(/\n\s*<nav class="pager[^"]*"[\s\S]*?<\/nav>/g, '');
  html = html.replace(/(<ul class="post-list">[\s\S]*?<\/ul>)/, `$1\n\n${pager(current, total)}`);
  if (!html.includes('.pager {')) html = html.replace(/(\n  <\/style>)/, `${PAGER_CSS}$1`);
  // Bounded by its own markers at both ends, so it can only ever replace
  // itself. Appended when absent; never spliced into anyone else's rules.
  if (/\/\* rail:start[\s\S]*?\/\* rail:end \*\//.test(html)) {
    html = html.replace(/\n?\s*\/\* rail:start[\s\S]*?\/\* rail:end \*\/\n/, RAIL_CSS);
  } else {
    html = html.replace(/(\n  <\/style>)/, `${RAIL_CSS}$1`);
  }

  const canonical = current === 1
    ? 'https://pintpoint.co.uk/blog/'
    : `https://pintpoint.co.uk/blog/page-${current}.html`;
  html = html.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${canonical}" />`);
  // Pipe, not an em-dash: the site's title separator was swept to | on
  // 21 December 2026 and this line is the one that would have grown the
  // dashes back on the next nightly run. The strip pattern still accepts the
  // old em-dash form so a page written before the sweep is corrected rather
  // than given a second suffix.
  const suffix = current === 1 ? '' : ` | page ${current}`;
  html = html.replace(/<title>([^<]*?)(?:\s*[—|]\s*page \d+)?<\/title>/, `<title>$1${suffix}</title>`);
  // Taking the shelf out and putting it back left one blank line behind each
  // run, so the file grew by a line a night. Close the gap to the single blank
  // line the strip above expects to find next time.
  html = html.replace(/<\/div>\n{2,}(\s*<h2 class="list-head">)/, '</div>\n\n$1');
  return html;
}

const cards = collectCards();

// A cover and a card for the same post would be the same post twice, so the
// shelf takes its posts out of the lists. The covers still count towards the
// thirty, which is why page one carries fewer cards than the pages after it.
const shelved = shelfPicks(cards);
const shelvedHrefs = new Set(shelved.map(p => p.href));
const listed = cards.filter(c => !shelvedHrefs.has(c.href));
const firstPage = FIRST_PAGE;
let rest = Math.max(1, Math.ceil(Math.max(0, listed.length - firstPage) / PER_PAGE));
// A last page holding two or three posts reads as a mistake, so when the tail
// is short the page before it takes them instead.
const tail = Math.max(0, listed.length - firstPage) - (rest - 1) * PER_PAGE;
if (rest > 1 && tail > 0 && tail < 5) rest -= 1;
const pages = listed.length <= firstPage ? 1 : 1 + rest;
console.log(`${cards.length} posts: ${shelved.length} covers + ${listed.length} cards → ${pages} page(s) of ${PER_PAGE}`);

/** The archive: every post, no covers, the four kinds as buttons on top. */
function buildArchive(template, allCards) {
  let html = template;
  const list = allCards.map(c => '      ' + c.html.trim()).join('\n');
  html = html.replace(/(<ul class="post-list">)[\s\S]*?(<\/ul>)/, `$1\n${list}\n    $2`);
  html = html.replace(/\n?\s*<div class="series"[\s\S]*?<\/div>\n?/, '\n');
  html = html.replace(/\n?\s*<div class="shelf">[\s\S]*?<\/div>\n\n/, '\n');
  html = html.replace(/\n\s*<p class="shelf-switch">[\s\S]*?<\/p>/, '');
  // The masthead belongs on the front page. Anyone opening the archive came
  // for the list, so the header shrinks to one line and the buttons come up.
  html = html.replace(/\n\s*<h1 class="masthead">[\s\S]*?<\/h1>/,
    '\n    <p class="archive-head"><a href="./">PINtPRESS</a> <span>Archive</span></p>');
  html = html.replace(/\n\s*<p class="lede no-drop">[\s\S]*?<\/p>/, '');
  html = html.replace(/\n\s*<nav class="pager[^"]*"[\s\S]*?<\/nav>/g, '');
  html = html.replace(/\n\s*<p class="more-posts">[\s\S]*?<\/p>/, '');
  html = html.replace(/<h2 class="list-head">[\s\S]*?<\/h2>/, 'ARCHIVEHEAD');
  html = html.replace('ARCHIVEHEAD', `<h2 class="list-head">Everything</h2>\n${filterBar(allCards)}`);
  html = html.replace(/\n\s*<button type="button" class="show-more"[\s\S]*?<\/button>/, '');
  html = html.replace(/\n\s*<nav class="pager list-pager"[\s\S]*?<\/nav>/, '');
  html = html.replace(/(<ul class="post-list">[\s\S]*?<\/ul>)/, `$1\n    <nav class="pager list-pager" aria-label="Archive pages"></nav>`);
  if (!html.includes('.kinds {')) html = html.replace(/(\n  <\/style>)/, `${FILTER_CSS}$1`);
  if (!html.includes("querySelector('.kinds')")) html = html.replace(/(\n<\/body>)/, `\n${FILTER_JS}$1`);
  html = html.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="https://pintpoint.co.uk/blog/${ARCHIVE}" />`);
  html = html.replace(/<meta property="og:url" content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="https://pintpoint.co.uk/blog/${ARCHIVE}" />`);
  html = html.replace(/<title>([^<]*?)(?:\s*[—|]\s*page \d+)?<\/title>/, '<title>The PINtPRESS archive</title>');
  return html;
}

const template = readFileSync(join(BLOG, 'index.html'), 'utf8');

// Page one: the covers and the newest cards, then a line through to the rest.
const slice = listed.slice(0, firstPage);
let front = buildPage(template, slice, 1, 1, shelved);
front = front.replace(/\n\s*<nav class="pager[^"]*"[\s\S]*?<\/nav>/g, '');
front = front.replace(/\n\s*<p class="more-posts">[\s\S]*?<\/p>/, '');
const remaining = cards.length - shelved.length - slice.length;
if (remaining > 0) {
  const counts = {};
  for (const c of cards) counts[kindOf(c)] = (counts[kindOf(c)] || 0) + 1;
  const links = KINDS.filter(([k]) => counts[k]).map(([k, label]) =>
    `        <a href="${ARCHIVE}?kind=${k}">${label} <span class="count">${counts[k]}</span></a>`).join('\n');
  const total = remaining + shelved.length + slice.length;
  const more = `\n    <nav class="pager archive-nav" aria-label="The rest of the archive">\n${links}\n` +
    `        <a href="${ARCHIVE}" rel="next" class="go">All ${total} posts <span class="arrow">&rarr;</span></a>\n    </nav>`;
  // The front page is page 1 of the history; the archive serves the rest at the
  // same fifteen a page, so the numbers mean the same thing on both.
  const numbered = pages;
  let nums = '';
  if (numbered > 1) {
    const cells = [];
    for (let i = 1; i <= numbered; i++) {
      cells.push(i === 1
        ? `        <span class="is-here" aria-current="page">1</span>`
        : `        <a href="page-${i}.html">${i}</a>`);
    }
    cells.push(`        <a href="page-2.html" rel="next">Older &rarr;</a>`);
    nums = `\n    <nav class="pager list-pager" aria-label="Archive pages">\n${cells.join('\n')}\n    </nav>`;
  }
  front = front.replace(/(<ul class="post-list">[\s\S]*?<\/ul>)/, `$1\n${more}${nums}`);
}
// The row under the cards: the kinds are side doors, All posts is the way in,
// and the difference is carried by weight rather than by a fifth colour.
const NAV_CSS = `
    .archive-nav { gap: 8px; margin: 34px 0 44px; }
    .archive-nav a { border-radius: 999px; padding: 9px 16px; font-size: .78rem; letter-spacing: .05em;
      text-transform: uppercase; color: var(--ink); border: 1px solid var(--rule); }
    .archive-nav a:hover { border-color: var(--ink); }
    /* .pager styles every span as the you-are-here chip, which would put a box
       round the counts and the arrow. */
    .archive-nav span { min-width: 0; padding: 0; border: 0; background: none; }
    .archive-nav .count { color: var(--amber-ink); font-weight: 400; margin-left: 5px; }
    .archive-nav a.go { background: var(--ink); border-color: var(--ink); color: var(--paper); font-weight: 700; }
    .archive-nav a.go:hover { background: #000; }
    .archive-nav a.go .arrow { color: var(--amber); margin-left: 4px; }
    .list-pager { margin: 0 0 44px; }
    .list-pager a, .list-pager span { border-radius: 999px; }
`;
front = front.replace(/\n\s*\.more-posts \{[^}]*\}/, '');
// Strip any earlier copy first: an inject-if-missing guard meant edits to
// NAV_CSS never reached a page that already had the old block.
front = front.replace(/\n\s*\.archive-nav \{[\s\S]*?\.list-pager a, \.list-pager span[^}]*\}/, '');
front = front.replace(/(\n  <\/style>)/, `${NAV_CSS}$1`);
console.log(`  index.html     ${shelved.length} covers + ${slice.length} cards, ${remaining} more on the archive`);
assertIntact('index.html', front, { cards: slice.length, shelf: true, rail: true });
if (!DRY) writeFileSync(join(BLOG, 'index.html'), front);

// Pages two onwards are real files again, so stepping back is a page, not a
// query string. The archive stays because the kind buttons need one page that
// holds every post.
for (let n = 2; n <= pages; n++) {
  const from = firstPage + (n - 2) * PER_PAGE;
  const part = listed.slice(from, n === pages ? listed.length : from + PER_PAGE);
  const out = buildPage(template, part, n, pages, shelved);
  const span = part.length ? `${part[0].iso} → ${part[part.length - 1].iso}` : '(empty)';
  console.log(`  page-${n}.html     ${part.length} cards  ${span}`);
  assertIntact(`page-${n}.html`, out, { cards: part.length });
  if (!DRY) writeFileSync(join(BLOG, `page-${n}.html`), out);
}

const archive = buildArchive(template, cards);
console.log(`  ${ARCHIVE.padEnd(14)} ${cards.length} cards, ${KINDS.length} kinds`);
if (!DRY) writeFileSync(join(BLOG, ARCHIVE), archive);

// Pages that existed when the archive ran ten to a page are kept alive rather
// than deleted, because they are in the sitemap and may be linked from
// elsewhere. They point at the archive and say so.
const stale = readdirSync(BLOG)
  .filter(f => /^page-(\d+)\.html$/.test(f))
  .filter(f => Number(f.match(/\d+/)[0]) > pages);
for (const file of stale) {
  console.log(`  ${file.padEnd(14)} → redirect to /blog/${ARCHIVE}`);
  if (!DRY) writeFileSync(join(BLOG, file), stub(file));
}
if (DRY) console.log('\nDry run — nothing written.');

// Pages two onward are built from the INDEX template, so they arrive carrying
// index's blogPost array. That is how archive.html, page-2, page-3 and page-4
// all came to declare the same eleven posts while linking seventy-five,
// fifteen, fifteen and fifteen. The generator makes that mess, so it clears
// it up rather than hoping the next script in the chain runs.
if (!DRY) {
  const fixed = syncAll('.');
  if (fixed.length) console.log(`  blogPost arrays rebuilt: ${fixed.join(', ')}`);
}
