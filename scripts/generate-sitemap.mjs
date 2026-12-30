#!/usr/bin/env node

const SITE_URL = 'https://pintpoint.co.uk';
const TODAY = new Date().toISOString().slice(0, 10);
const PAGE_SIZE = 1000;

const supabaseUrl = process.env.PINTPOINT_SUPABASE_URL;
const serviceRoleKey = process.env.PINTPOINT_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing PINTPOINT_SUPABASE_URL or PINTPOINT_SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

import { readdirSync as _readdirSync } from 'node:fs';
import * as _fs from 'node:fs';

// The archive. page-N.html used to be listed here, but every post now lives on
// /blog/archive.html and those pages redirect to it, so listing them would be
// asking Google to crawl four redirects. The scan stays in case one is ever a
// real page again; it only lists files that are not redirect stubs.
function paginationUrls() {
  const readdirSync = _readdirSync;
  const { readFileSync } = _fs;
  const dir = new URL('../blog/', import.meta.url);
  const live = readdirSync(dir)
    .filter((f) => /^page-\d+\.html$/.test(f))
    .filter((f) => !readFileSync(new URL(f, dir), 'utf8').includes('http-equiv="refresh"'))
    .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]))
    .map((f) => ({ loc: `/blog/${f}`, lastmod: TODAY, changefreq: 'weekly', priority: '0.5' }));
  return [{ loc: '/blog/archive.html', lastmod: TODAY, changefreq: 'weekly', priority: '0.7' }, ...live];
}

const staticUrls = [
  { loc: '/', lastmod: TODAY, changefreq: 'weekly', priority: '1.0' },
  { loc: '/llms.txt', lastmod: TODAY, changefreq: 'weekly', priority: '0.9' },
  { loc: '/llms-full.txt', lastmod: TODAY, changefreq: 'weekly', priority: '0.85' },
  { loc: '/ai/counts.json', lastmod: TODAY, changefreq: 'daily', priority: '0.5' },
  { loc: '/download', lastmod: TODAY, changefreq: 'weekly', priority: '0.95' },
  { loc: '/pubs/', lastmod: TODAY, changefreq: 'weekly', priority: '0.95' },
  { loc: '/collections/', lastmod: TODAY, changefreq: 'weekly', priority: '0.9' },
  { loc: '/features.html', lastmod: '2026-04-13', changefreq: 'monthly', priority: '0.8' },
  { loc: '/screenshots.html', lastmod: '2026-04-13', changefreq: 'monthly', priority: '0.8' },
  { loc: '/ghost.html', lastmod: '2026-04-13', changefreq: 'monthly', priority: '0.7' },
  { loc: '/fpi.html', lastmod: '2026-04-13', changefreq: 'monthly', priority: '0.7' },
  { loc: '/vs-untappd.html', lastmod: TODAY, changefreq: 'monthly', priority: '0.9' },
  { loc: '/vs-real-ale-finder.html', lastmod: TODAY, changefreq: 'monthly', priority: '0.9' },
  { loc: '/how-to-find-beer-near-you.html', lastmod: TODAY, changefreq: 'monthly', priority: '0.95' },
  // Rebuilt nightly from real sightings, so it genuinely changes daily —
  // unlike most of this list, the daily changefreq here is honest.
  { loc: '/oktoberfest-beers-pouring-now.html', lastmod: TODAY, changefreq: 'daily', priority: '0.8' },
  { loc: '/blog/', lastmod: TODAY, changefreq: 'weekly', priority: '0.9' },
  // Paginated archive pages are appended below by scanning blog/ — hardcoding
  // page-2..4 meant a fifth page (added 23 Sept when the archive passed 40
  // posts) would have been silently missing from the sitemap.
  ...paginationUrls(),
  { loc: '/firkin/', lastmod: TODAY, changefreq: 'monthly', priority: '0.95' },
  { loc: '/privacy-policy.html', lastmod: TODAY, changefreq: 'yearly', priority: '0.3' },
  { loc: '/about-pintpoint.html', lastmod: TODAY, changefreq: 'monthly', priority: '0.8' },
  { loc: '/faq.html', lastmod: TODAY, changefreq: 'monthly', priority: '0.7' },
];

// Letters Unicode NFD will not take apart, as extensions.unaccent maps them.
const UNACCENT_SINGLETONS = {
  '\u00f8': 'o', '\u00d8': 'O', '\u00e6': 'ae', '\u00c6': 'AE', '\u0153': 'oe', '\u0152': 'OE',
  '\u00df': 'ss', '\u0142': 'l', '\u0141': 'L', '\u0111': 'd', '\u00d0': 'D', '\u00f0': 'd',
  '\u00fe': 'th', '\u00de': 'TH',
};

function slugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u00f8\u00d8\u00e6\u00c6\u0153\u0152\u00df\u0142\u0141\u0111\u00d0\u00f0\u00fe\u00de]/g, (c) => UNACCENT_SINGLETONS[c] ?? c)
    .toLowerCase()
    .replace(/['\u2018\u2019\u02bc]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function cleanCityForSlug(value) {
  return String(value || '')
    .replace(/\s+[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/i, '')
    .replace(/,\s*(UK|USA|GB|US)\s*$/i, '')
    .trim();
}

/**
 * The /pubs/ URL for a venue: its STORED web_slug, and only a construction
 * when it hasn't got one.
 *
 * This script used to build the slug every time and never read the column,
 * which is the same fault crawl-page had until 2026-12-01. Two ways it hurt.
 * The trigger disambiguates two pubs of the same name in the same town as
 * red-lion-london and red-lion-london-3; building the slug collapses them,
 * which is where "skipped N duplicate canonical venue slug(s)" came from, and
 * every skip is a real page left out of the sitemap. And the construction
 * disagreed with the database about apostrophes and accents, so the sitemap
 * advertised URLs that only worked because the resolver was lenient.
 */
function canonicalSlug(venue) {
  const stored = String(venue?.web_slug ?? '').trim();
  if (stored) return stored;
  const name = slugify(venue.name);
  const city = slugify(cleanCityForSlug(venue.city));
  return city ? `${name}-${city}` : name;
}

function isoDate(value) {
  if (!value) return TODAY;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return TODAY;
  return date.toISOString().slice(0, 10);
}

function xmlEscape(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// A single dropped TLS connection used to cost the whole nightly run: on
// 2026-09-14 fetchVenues died mid-paging on ECONNRESET and the job exited
// before writing anything, so the sitemap silently stayed a day stale.
// Retry what is transient — a thrown network error, a 429, a 5xx — but
// never a 4xx, which is a real answer (bad key, bad query) that will not
// improve on the third attempt. Paging is ordered by id.asc with an
// explicit offset, so re-issuing one page is safe: no gaps, no dupes.
const FETCH_ATTEMPTS = 3;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function supabaseFetch(endpoint, extraHeaders = {}) {
  const headers = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    ...extraHeaders,
  };
  let lastError;
  for (let attempt = 1; attempt <= FETCH_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(endpoint, { headers });
      if (response.status !== 429 && response.status < 500) return response;
      lastError = new Error(`HTTP ${response.status}`);
    } catch (err) {
      lastError = err;
    }
    if (attempt < FETCH_ATTEMPTS) {
      const backoff = 1000 * attempt + Math.floor(Math.random() * 500);
      console.warn(`[retry] ${endpoint.pathname} attempt ${attempt}/${FETCH_ATTEMPTS}: ${lastError.message} — retrying in ${backoff}ms`);
      await sleep(backoff);
    }
  }
  throw new Error(`${endpoint.pathname} failed after ${FETCH_ATTEMPTS} attempts: ${lastError.message}`);
}

// Auto-scan /crawls/*.html — Hall-of-Fame crawl pages live as flat
// HTML files in the repo. Each file becomes a sitemap entry with its
// real mtime as lastmod. Saves having to manually update this script
// every time a new crawl ships.
async function listCrawlPages() {
  const { readdir, stat } = await import('node:fs/promises');
  const crawlsDir = new URL('../crawls/', import.meta.url);
  let entries;
  try {
    entries = await readdir(crawlsDir);
  } catch (e) {
    console.warn(`[crawls] readdir failed (${e.code}); skipping crawl-page section`);
    return [];
  }
  const out = [];
  for (const file of entries) {
    if (!file.endsWith('.html')) continue;
    if (file === 'index.html') continue; // would be /crawls/ already
    let mtime = TODAY;
    try {
      const s = await stat(new URL(file, crawlsDir));
      mtime = s.mtime.toISOString().slice(0, 10);
    } catch { /* fall through to TODAY */ }
    out.push({
      loc: `/crawls/${file}`,
      lastmod: mtime,
      changefreq: 'monthly',
      priority: '0.8',
    });
  }
  return out;
}

// Auto-scan /blog/*.html — PINtPRESS posts are flat HTML files in the repo.
// This used to be a hand-maintained list in staticUrls, which silently fell
// two months behind and left 32 of 46 posts out of the sitemap entirely.
// lastmod comes from the post's own JSON-LD dateModified, so a correction
// to a published piece moves its lastmod without anyone remembering to.
const BLOG_PRIORITY = {
  // Live during the Oktoberfest season and edited most days — it took eight
  // additions on 22-23 September alone. The default 'monthly' told crawlers
  // not to come back, on the one page where "come back" is the whole point.
  // Drop this to 'monthly' once the season is over (after 7 November, when
  // the Alexandra Palace note's date has passed).
  'uk-oktoberfest-events-2026.html': ['daily', '0.95'],
  'beer-recommendation-systems-what-most-get-wrong.html': ['monthly', '0.85'],
  'chelmsford-beer-mile-guide.html': ['monthly', '0.9'],
  'san-diego-ipa-capital-love-letter.html': ['monthly', '0.9'],
  'richmond-ted-lasso-pub-trail.html': ['monthly', '0.9'],
  'hops-what-each-one-tastes-like.html': ['monthly', '0.95'],
  'melbourne-bar-culture-love-letter.html': ['monthly', '0.9'],
  'london-craft-beer-love-letter.html': ['monthly', '0.9'],
  '12-years-of-bosko.html': ['monthly', '0.85'],
  'blackhorse-beer-mile-4th-birthday.html': ['weekly', '0.95'],
  'radio-city-7-deadly-sins.html': ['weekly', '0.95'],
  'the-whippet-ec2-liverpool-street-opens.html': ['weekly', '0.95'],
  'the-sparkler-question.html': ['monthly', '0.85'],
  'mild-half-to-half-a-percent.html': ['monthly', '0.85'],
};

async function listBlogPages() {
  const { readdir, readFile } = await import('node:fs/promises');
  const blogDir = new URL('../blog/', import.meta.url);
  let entries;
  try {
    // ONE LEVEL DOWN, NOT JUST THE TOP. This used to be a flat readdir, which
    // silently excluded every post living in a subdirectory of /blog/. The
    // seventeen World Cup stadium guides under blog/world-cup-venues/ were
    // invisible to the sitemap from the day they shipped: all of them carry
    // robots index,follow and their own canonical, and the only route to any
    // of them was a link from one post. A flat read cannot report that as a
    // problem, because nothing is missing from what it looked at.
    //
    // blog/drafts/ stays out: the repo is public and those pages are noindex
    // at the edge, so listing them would be asking Google to crawl exactly
    // what the edge is telling it to ignore.
    const dirents = await readdir(blogDir, { withFileTypes: true });
    entries = [];
    for (const d of dirents) {
      if (d.isFile()) { entries.push(d.name); continue; }
      if (!d.isDirectory() || d.name === 'drafts') continue;
      const sub = await readdir(new URL(`${d.name}/`, blogDir));
      for (const f of sub) if (f.endsWith('.html')) entries.push(`${d.name}/${f}`);
    }
  } catch (e) {
    console.warn(`[blog] readdir failed (${e.code}); skipping blog-post section`);
    return [];
  }
  const out = [];
  for (const file of entries.sort()) {
    if (!file.endsWith('.html')) continue;
    if (file === 'index.html') continue; // already covered by /blog/
    if (file === 'older.html') continue; // archive index, linked from /blog/

    const fileUrl = new URL(file, blogDir);
    let html = '';
    try {
      html = await readFile(fileUrl, 'utf8');
    } catch (e) {
      console.warn(`[blog] ${file}: read failed (${e.code}); skipping`);
      continue;
    }
    // Never submit a page that asks not to be indexed.
    if (/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(html)) {
      console.warn(`[blog] ${file}: noindex; skipping`);
      continue;
    }

    let lastmod = null;
    const modified = html.match(/"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2})/);
    const published = html.match(/"datePublished"\s*:\s*"(\d{4}-\d{2}-\d{2})/);
    lastmod = (modified && modified[1]) || (published && published[1]) || null;
    if (!lastmod) {
      // No JSON-LD dates on the post. mtime is checkout time in CI, so it
      // would report "changed today" every single night; omit lastmod
      // instead and say which post needs its schema block.
      console.warn(`[blog] ${file}: no JSON-LD date — lastmod omitted (post needs a BlogPosting schema block)`);
    }

    const [changefreq, priority] = BLOG_PRIORITY[file] || ['monthly', '0.85'];
    // A subdirectory's index.html is served at the directory URL, and that is
    // what its own canonical points at. Submit the canonical form, not the
    // file, or the sitemap and the page disagree about the page's address.
    const loc = file.endsWith('/index.html')
      ? `/blog/${file.slice(0, -'index.html'.length)}`
      : `/blog/${file}`;
    out.push({ loc, lastmod, changefreq, priority });
  }
  return out;
}

async function fetchVenues() {
  const venues = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const endpoint = new URL('/rest/v1/venues', supabaseUrl);
    endpoint.searchParams.set('select', 'id,name,city,web_slug,country_code,country_name,untappd_id,untappd_type,untappd_category,created_at,updated_at,last_scraped_at');
    endpoint.searchParams.set('deleted_at', 'is.null');
    endpoint.searchParams.set('closed_down', 'eq.false');
    endpoint.searchParams.set('order', 'id.asc');
    endpoint.searchParams.set('limit', String(PAGE_SIZE));
    endpoint.searchParams.set('offset', String(offset));

    const response = await supabaseFetch(endpoint);

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Supabase venues fetch failed: HTTP ${response.status} ${body.slice(0, 500)}`);
    }

    const page = await response.json();
    venues.push(...page);
    if (page.length < PAGE_SIZE) return venues;
  }
}

// Curated ghost venues = those with substantive human-touched content.
// Matches the noindex gate in the venue-page edge function exactly:
// historical_note ≥ 200 chars, OR a historical photo, OR a final pour.
// Auto-imported thin ghosts stay out of the sitemap until someone
// upgrades them.
async function fetchCuratedGhosts() {
  const ghosts = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const endpoint = new URL('/rest/v1/venues', supabaseUrl);
    endpoint.searchParams.set('select', 'id,name,city,web_slug,country_code,country_name,updated_at,historical_note,historical_photos,last_pour_beer,last_pour_date');
    endpoint.searchParams.set('deleted_at', 'is.null');
    endpoint.searchParams.set('closed_down', 'eq.true');
    endpoint.searchParams.set('order', 'id.asc');
    endpoint.searchParams.set('limit', String(PAGE_SIZE));
    endpoint.searchParams.set('offset', String(offset));

    const response = await supabaseFetch(endpoint);

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Supabase ghosts fetch failed: HTTP ${response.status} ${body.slice(0, 500)}`);
    }

    const page = await response.json();
    const curated = page.filter((v) => {
      const noteLen = (v.historical_note || '').trim().length;
      const hasHist = Array.isArray(v.historical_photos) && v.historical_photos.some(p => p && p.url);
      const hasFinalPour = !!(v.last_pour_beer && v.last_pour_date);
      return noteLen >= 200 || hasHist || hasFinalPour;
    });
    ghosts.push(...curated);
    if (page.length < PAGE_SIZE) return ghosts;
  }
}

// Curated Collections live at /collections/<slug>, rendered by an edge
// function rather than held as files, so nothing in the repo knows they
// exist. Until 19 November 2026 none of the eight was in the sitemap at
// all: crawlable, allowed by robots.txt, carrying no noindex, and reachable
// only from a blog post. Four of them were reachable from nothing.
async function fetchCollections() {
  const endpoint = new URL('/rest/v1/collections', supabaseUrl);
  endpoint.searchParams.set('select', 'slug,updated_at,published_at,noindex');
  endpoint.searchParams.set('order', 'published_at.desc');
  const response = await supabaseFetch(endpoint);
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Supabase collections fetch failed: HTTP ${response.status} ${body.slice(0, 500)}`);
  }
  const rows = await response.json();
  return rows.filter((c) => c.slug && !c.noindex && c.published_at);
}

// Shared and curated crawls both render at /crawl/<id> from preset_crawls,
// and until now the sitemap held neither. The Santa crawl went out on
// 18 December 2026 as an indexable page nobody had told Google about: 13
// views in its life, 2 of them from search, for an event on the 24th.
//
// `featured` is the opt-in, and it is not a new flag. It already decides
// whether a crawl is in the Hall of Fame and whether it survives the 30-day
// expiry on a user share, so it already means "ours, and kept". A crawl a
// stranger builds in the app is written featured = false by
// create_user_crawl_share and is therefore private by default: it keeps its
// link, and it stays out of the index.
//
// Paul, 23 December 2026: "private by default, included only when marked
// featured/curated."
//
// A featured crawl that ALSO has a flat /crawls/<id>.html page is left out.
// Five do (dickens-london, ex-firkin-london, firkin-doghead, firkin-revival,
// ripper-whitechapel), and crawl-page self-canonicalises, so submitting both
// would be two URLs for one crawl. The flat page is the one we keep.
async function fetchFeaturedCrawls() {
  const endpoint = new URL('/rest/v1/preset_crawls', supabaseUrl);
  endpoint.searchParams.set('select', 'id,updated_at,created_at');
  endpoint.searchParams.set('featured', 'is.true');
  endpoint.searchParams.set('deleted_at', 'is.null');
  endpoint.searchParams.set('order', 'created_at.desc');
  const response = await supabaseFetch(endpoint);
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Supabase preset_crawls fetch failed: HTTP ${response.status} ${body.slice(0, 500)}`);
  }
  const rows = await response.json();
  return rows.filter((c) => typeof c.id === 'string' && /^[a-z0-9-]+$/.test(c.id));
}

// Sitemap inclusion = "has live tap data right now". A venue qualifies
// if it has at least MIN_LIVE_BEERS confirmed tap_list rows whose
// last_seen is within TAP_FRESHNESS_DAYS. Beats the old
// last_scraped_at heuristic: a venue can be freshly scraped and still
// empty, and a venue with live taps but a slightly stale scrape timestamp
// shouldn't be penalised. Stricter signal = stronger SEO quality.
const TAP_FRESHNESS_DAYS = 30;
const MIN_LIVE_BEERS = 3;

// Build a Map<venue_id, liveBeerCount> by paginating tap_list and
// counting client-side. PostgREST doesn't offer a simple group-by-count
// over REST, so we pull the rows we need and aggregate here — still
// fast because we project only venue_id.
async function fetchLiveTapCountsByVenue() {
  const cutoff = new Date(Date.now() - TAP_FRESHNESS_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const counts = new Map();
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const endpoint = new URL('/rest/v1/tap_list', supabaseUrl);
    endpoint.searchParams.set('select', 'venue_id');
    endpoint.searchParams.set('confirmed', 'eq.true');
    endpoint.searchParams.set('last_seen', `gte.${cutoff}`);
    endpoint.searchParams.set('venue_id', 'not.is.null');
    endpoint.searchParams.set('order', 'venue_id.asc');
    endpoint.searchParams.set('limit', String(PAGE_SIZE));
    endpoint.searchParams.set('offset', String(offset));

    const response = await supabaseFetch(endpoint);

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Supabase tap_list fetch failed: HTTP ${response.status} ${body.slice(0, 500)}`);
    }

    const page = await response.json();
    for (const row of page) {
      if (row.venue_id == null) continue;
      counts.set(row.venue_id, (counts.get(row.venue_id) ?? 0) + 1);
    }
    if (page.length < PAGE_SIZE) return counts;
  }
}

// Exact row count for a table via PostgREST's count=exact header. Used to
// keep the AI-discovery layer's headline figures (venues, beers) honest:
// these drifted badly when hand-maintained (beers read "3,000+" against a
// real 17k catalogue), so the nightly build now writes them from source.
async function fetchExactCount(table, filters = {}) {
  const endpoint = new URL(`/rest/v1/${table}`, supabaseUrl);
  endpoint.searchParams.set('select', 'id');
  for (const [k, v] of Object.entries(filters)) endpoint.searchParams.set(k, v);
  const response = await supabaseFetch(endpoint, { Prefer: 'count=exact', Range: '0-0' });
  if (!response.ok && response.status !== 206) {
    const body = await response.text();
    throw new Error(`Supabase ${table} count failed: HTTP ${response.status} ${body.slice(0, 300)}`);
  }
  // content-range: "0-0/1776"
  const cr = response.headers.get('content-range') || '';
  const total = Number(cr.split('/')[1]);
  if (!Number.isFinite(total)) throw new Error(`Could not parse ${table} count from content-range "${cr}"`);
  return total;
}

function renderUrl({ loc, lastmod, changefreq, priority }) {
  return [
    '  <url>',
    `    <loc>${xmlEscape(loc.startsWith('http') ? loc : `${SITE_URL}${loc}`)}</loc>`,
    ...(lastmod ? [`    <lastmod>${xmlEscape(lastmod)}</lastmod>`] : []),
    `    <changefreq>${xmlEscape(changefreq)}</changefreq>`,
    `    <priority>${xmlEscape(priority)}</priority>`,
    '  </url>',
  ].join('\n');
}

const [venues, liveTapCounts, curatedGhosts, crawlPages, blogPages, beerCount, collections, featuredCrawls] = await Promise.all([
  fetchVenues(),
  fetchLiveTapCountsByVenue(),
  fetchCuratedGhosts(),
  listCrawlPages(),
  listBlogPages(),
  fetchExactCount('beers'),
  fetchCollections(),
  fetchFeaturedCrawls(),
]);
const totalVenues = venues.length;

// Machine-readable headline figures, regenerated nightly from source so the
// AI-discovery layer (llms.txt, ai/*.json) can be reconciled against ground
// truth instead of drifting. venues_live, countries and beers are all
// counted here. countries was hand-maintained until 28 November 2026, when
// /pubs/ needed it: that page was quoting the 23 countries it has pages for
// as though it were our coverage, against a real 82.
//   The prose IS now auto-rewritten from these numbers — see
//   rewriteHeadlineStats() below. The note that used to live here said to wire
//   that up "when the gap is material". It became material: the pages read
//   "1,776+ venues across 49 countries" against a real 5,842 and 61, and
//   "17,611+ beers" against 23,380 actually appearing on tap lists. Hand-
//   maintained figures do not get maintained.
await import('node:fs/promises').then(({ writeFile }) => writeFile(
  new URL('../ai/counts.json', import.meta.url),
  JSON.stringify({
    venues_live: totalVenues,
    countries: new Set(venues.map((v) => v.country_code).filter(Boolean)).size,
    beers: beerCount,
    generated_at: TODAY,
    source: 'nightly Supabase count via scripts/generate-sitemap.mjs',
  }, null, 2) + '\n',
));
const indexableVenues = venues.filter(v => (liveTapCounts.get(v.id) ?? 0) >= MIN_LIVE_BEERS);
const venueUrls = indexableVenues
  .map((venue) => {
    const slug = canonicalSlug(venue);
    if (!slug) return null;
    return {
      loc: `/pubs/${slug}`,
      lastmod: isoDate(venue.updated_at || venue.last_scraped_at),
      changefreq: 'weekly',
      priority: '0.6',
    };
  })
  .filter(Boolean);

const ghostUrls = curatedGhosts
  .map((venue) => {
    const slug = canonicalSlug(venue);
    if (!slug) return null;
    return {
      loc: `/pubs/${slug}`,
      lastmod: isoDate(venue.updated_at),
      changefreq: 'monthly', // ghost pages rarely change once curated
      priority: '0.5',
    };
  })
  .filter(Boolean);

// The venue list the sitemap just decided on, written out for
// generate-pubs-index.mjs. /pubs/ used to show twenty venues drawn from a
// pool of about fifty-eight while the sitemap carried eleven hundred, and the
// obvious fix — have the index recompute "which venues are worth linking" —
// would have put the same rule in two scripts to drift apart. So the rule
// stays here, where the sitemap already applies it, and the index reads the
// answer. The nightly workflow runs this script first.
const indexableVenueFile = [
  ...indexableVenues.map((v) => ({ venue: v, kind: 'live' })),
  ...curatedGhosts.map((v) => ({ venue: v, kind: 'ghost' })),
]
  .map(({ venue, kind }) => {
    const slug = canonicalSlug(venue);
    if (!slug) return null;
    return {
      slug,
      name: venue.name ?? '',
      city: cleanCityForSlug(venue.city) || '',
      country_code: venue.country_code ?? '',
      country_name: venue.country_name ?? '',
      kind,
    };
  })
  .filter(Boolean);

await import('node:fs/promises').then(({ writeFile }) => writeFile(
  new URL('../_data/indexable-venues.json', import.meta.url),
  JSON.stringify({ generated_at: TODAY, count: indexableVenueFile.length, venues: indexableVenueFile }, null, 1) + '\n',
));
console.log(`[sitemap] wrote _data/indexable-venues.json with ${indexableVenueFile.length} venue(s) for the /pubs/ index.`);

const collectionUrls = collections.map((c) => ({
  loc: `/collections/${c.slug}`,
  lastmod: isoDate(c.updated_at || c.published_at),
  changefreq: 'monthly',
  priority: '0.8',
}));

// The flat pages are the canonical copy wherever both exist, so read the
// set that listCrawlPages actually produced rather than hard-coding the five.
const flatCrawlIds = new Set(
  crawlPages.map((u) => u.loc.replace(/^\/crawls\//, '').replace(/\.html$/, '')),
);
const sharedCrawlUrls = featuredCrawls
  .filter((c) => !flatCrawlIds.has(c.id))
  .map((c) => ({
    loc: `/crawl/${c.id}`,
    lastmod: isoDate(c.updated_at || c.created_at),
    changefreq: 'monthly',
    priority: '0.7',
  }));

const seen = new Set();
const urls = [...staticUrls, ...crawlPages, ...sharedCrawlUrls, ...blogPages, ...collectionUrls, ...venueUrls, ...ghostUrls].filter((url) => {
  const loc = url.loc.startsWith('http') ? url.loc : `${SITE_URL}${url.loc}`;
  if (seen.has(loc)) return false;
  seen.add(loc);
  return true;
});
const uniqueVenueUrlCount = urls.filter((url) => url.loc.startsWith('/pubs/') && url.loc !== '/pubs/').length;

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map(renderUrl),
  '</urlset>',
  '',
].join('\n');

await import('node:fs/promises').then(({ writeFile }) => writeFile(new URL('../sitemap.xml', import.meta.url), sitemap));

console.log(`Generated sitemap.xml with ${staticUrls.length} static URL(s), ${crawlPages.length} crawl-page URL(s), ${sharedCrawlUrls.length} featured /crawl/ URL(s), ${blogPages.length} blog-post URL(s), ${collectionUrls.length} collection URL(s), ${venueUrls.length} live-venue URL(s), and ${ghostUrls.length} curated ghost URL(s).`);
console.log(`Excluded ${totalVenues - indexableVenues.length} live venue(s) with fewer than ${MIN_LIVE_BEERS} live taps in the last ${TAP_FRESHNESS_DAYS} days (of ${totalVenues} total).`);
const venueUrlInputTotal = venueUrls.length + ghostUrls.length;
if (uniqueVenueUrlCount !== venueUrlInputTotal) {
  console.log(`Skipped ${venueUrlInputTotal - uniqueVenueUrlCount} duplicate canonical venue slug(s).`);
}

// Continent for an ISO-3166 alpha-2 code. Only the codes we actually hold are
// listed; anything else falls into Other and is counted in the totals but not
// shown as a region row, so an unmapped country can never silently vanish.
const REGION_BY_CC = {
  Europe: 'GB IE FR DE ES IT PT BE NL DK SE NO FI PL AT CZ HU CH GR HR RS SI SK RO BG EE LV LT IS LU MT CY UA ME BA MK AL MD TR RU',
  'North America': 'US CA MX CR PA GT CU DO JM PR',
  Oceania: 'AU NZ FJ',
  Asia: 'JP SG TH VN MY ID PH KR CN HK TW IN AE IL LK KH NP',
  'South America': 'BR AR CL CO PE UY EC BO PY VE',
  Africa: 'ZA KE NG MA EG TZ NA',
};
const CC_TO_REGION = Object.fromEntries(
  Object.entries(REGION_BY_CC).flatMap(([region, codes]) => codes.split(' ').map((cc) => [cc, region])),
);

// Distinct beer names across ALL tap-list rows, not just the fresh ones the
// sitemap uses. The claim on the page is "beers matched to tap lists" — the
// matching work done, cumulative — so it must not be filtered to what is
// pouring this month (23,380 against 7,754; filtering would quietly understate
// by two thirds). One paged pass carrying venue_id as well, so the per-region
// breakdown comes out of the same bytes rather than a second trip.
async function collectCatalogueStats() {
  const regionOf = new Map();
  const countries = new Set();
  const regions = {};
  for (const v of venues) {
    const cc = v.country_code;
    if (!cc) continue;             // unclassified: counted nowhere, never guessed
    countries.add(cc);
    const region = CC_TO_REGION[cc] ?? 'Other';
    regionOf.set(v.id, region);
    regions[region] ??= { venues: 0, beers: 0 };
    regions[region].venues++;
  }

  const allBeers = new Set();
  const beersByRegion = new Map();
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const endpoint = new URL('/rest/v1/tap_list', supabaseUrl);
    endpoint.searchParams.set('select', 'beer_name,venue_id');
    endpoint.searchParams.set('beer_name', 'not.is.null');
    endpoint.searchParams.set('order', 'id.asc');
    endpoint.searchParams.set('limit', String(PAGE_SIZE));
    endpoint.searchParams.set('offset', String(offset));
    const response = await supabaseFetch(endpoint);
    if (!response.ok) return null;
    const page = await response.json();
    for (const row of page) {
      if (!row.beer_name) continue;
      allBeers.add(row.beer_name);
      const region = regionOf.get(row.venue_id);
      if (!region) continue;
      if (!beersByRegion.has(region)) beersByRegion.set(region, new Set());
      beersByRegion.get(region).add(row.beer_name);
    }
    if (page.length < PAGE_SIZE) break;
  }
  for (const [region, set] of beersByRegion) {
    if (regions[region]) regions[region].beers = set.size;
  }

  // WHAT "LIVE TAP LISTS ACROSS N VENUES" MEANS. Not the venues we happen to
  // hold fresh rows for — the app auto-refreshes the tap list on mount for any
  // venue carrying a usable Untappd VENUE identity (see the mount effect in
  // useVenueTapListRefresh.ts), so it fetches on demand when someone opens it.
  // Counting the cache instead of the mechanism published 800+ on 2026-10-02
  // against a real 5,829, and understated the app by a factor of seven.
  // A brewery-typed untappd_id is excluded: refresh needs a venue identity, or
  // it reads a stranger's feed.
  const refreshable = venues.filter((v) =>
    v.untappd_id && v.untappd_id !== 0 && (v.untappd_type ?? 'venue') === 'venue').length;

  // Ghosts are counted separately because fetchVenues() filters
  // closed_down=eq.false — the ghost catalogue is, by definition, everything
  // that query throws away. A head request, so it costs one row of egress.
  const ghosts = await fetchExactCount('venues', {
    closed_down: 'eq.true',
    deleted_at: 'is.null',
  });
  // The London subset, because several pages say "closed LONDON pubs" and
  // the total would overstate that claim. 703 of 767 on 2026-10-03 — still
  // overwhelmingly London, but no longer only London, so the two numbers
  // have to be separate or one of the two sentences is wrong.
  const ghostsLondon = await fetchExactCount('venues', {
    closed_down: 'eq.true',
    deleted_at: 'is.null',
    city: 'ilike.*london*',
  });

  return {
    venues: venues.length,
    countries: countries.size,
    venuesWithTaps: refreshable,
    beersOnTap: allBeers.size,
    beersCatalogue: beerCount,
    ghosts,
    ghostsLondon,
    regions,
  };
}

// ── Headline stats: rewritten into the prose, not just counts.json ─────
//
// Every figure on the home page and the comparison page is wrapped in an
// element carrying `data-stat="…"`. This rewrites each one from the live
// catalogue, so the marketing numbers cannot drift from the database again.
//
// They had drifted badly: "1,776+ venues across 49 countries" and
// "17,611+ beers" sat on the home page against a real 5,842 / 61 / 23,380 —
// the catalogue had more than tripled and nothing said so.
//
// TWO DIFFERENT "VENUES" NUMBERS, DELIBERATELY KEPT APART:
//   venues            every live venue we hold — the coverage claim
//   venues-with-taps  those that can produce a tap list on demand, which is
//                     what "live tap lists across N venues" means on
//                     compare.html. See the `refreshable` note below: it is
//                     the app's own canRefresh test, NOT a count of stored
//                     rows.
// The gap between the two is small — 3 venues on 2026-11-03 — because almost
// every live venue carries a usable Untappd venue identity. This comment used
// to say the gap was about 2,500, from the era when the figure counted the
// cache; that number misled a review and a session on 2026-11-03 before
// anyone checked it against the code below.
//
// "beers" is distinct beer names appearing on tap lists, NOT the beers table
// (which is ~49k and counts every beer we know of, poured or not). The page
// says "beers matched to tap lists", so it has to be the smaller, true one.
async function rewriteHeadlineStats() {
  const { readFile, writeFile } = await import('node:fs/promises');

  const round = (n) => {
    if (n < 100) return `${Math.floor(n / 10) * 10}+`;
    if (n < 1000) return `${Math.floor(n / 100) * 100}+`;
    return `${(Math.floor(n / 100) * 100).toLocaleString('en-GB')}+`;
  };

  const stats = await collectCatalogueStats();
  if (!stats) {
    console.warn('[sitemap] headline stats skipped — could not read catalogue counts');
    return;
  }

  const values = {
    venues: round(stats.venues),
    countries: String(stats.countries),
    beers: round(stats.beersOnTap),
    'venues-with-taps': round(stats.venuesWithTaps),
    // Deliberately exact rather than round()ed. "767 pubs that called last
    // orders for good" reads as a counted thing; "700+" reads as an estimate,
    // and this is the one figure on the page where the precision is the point.
    ghosts: stats.ghosts.toLocaleString('en-GB'),
    'countries-venues': `${stats.countries} countries, ${round(stats.venues)} venues`,
    footer: `${round(stats.beersOnTap)} Beers · ${round(stats.venues)} Venues · ${stats.countries} Countries`,
  };
  for (const [region, slug] of [['Europe','europe'],['North America','north-america'],['Oceania','oceania'],['Asia','asia']]) {
    const r = stats.regions[region];
    if (r) values[`region-${slug}`] = `${round(r.venues)} venues · ${round(r.beers)} beers`;
  }

  // A site-wide sweep for the same claim written in prose. The data-stat
  // anchors below cover the home and comparison pages; these phrasings appear
  // on another ten, plus the AI-facing JSON. They are formulaic enough to match
  // safely — every pattern is anchored on the words venues / countries / beers,
  // so a bare number elsewhere is never touched.
  //
  // blog/ IS DELIBERATELY EXCLUDED. A published piece said what was true the
  // day it went out; quietly editing its body later rewrites the record rather
  // than updating a claim. Product pages are a live claim and should track the
  // database. Editorial is not.
  {
    const { readdir } = await import('node:fs/promises');
    const root = new URL('../', import.meta.url);
    const v = round(stats.venues);
    const c = String(stats.countries);
    const b = round(stats.beersOnTap);
    const patterns = [
      [/[\d,]+\+ venues across \d+ countries/g, `${v} venues across ${c} countries`],
      [/[\d,]+\+ venues in \d+ countries/g, `${v} venues in ${c} countries`],
      [/\d+ countries, [\d,]+\+ venues/g, `${c} countries, ${v} venues`],
      [/[\d,]+\+ beers matched to tap lists/g, `${b} beers matched to tap lists`],
      [/[\d,]+\+ Beers · [\d,]+\+ Venues · \d+ Countries/g, `${b} Beers · ${v} Venues · ${c} Countries`],
      [/tracks [\d,]+\+ venues/g, `tracks ${v} venues`],
      [/tap lists (from|for) [\d,]+\+ venues/g, (_m, w) => `tap lists ${w} ${v} venues`],
      [/venues across \d+ countries/g, `venues across ${c} countries`],
      [/"venue_count_tracked": "[\d,]+\+"/g, `"venue_count_tracked": "${v}"`],
      [/"countries": \d+/g, `"countries": ${c}`],
      // Bare "N countries" in prose and meta descriptions. Safe because every
      // occurrence on this site is the coverage claim; the sweep never touches
      // blog/, where a number might be about something else entirely.
      [/\b\d+ countries\b/g, `${c} countries`],
      [/[\d,]+\+ live pub and taproom pages/g, `${v} live pub and taproom pages`],
      // Ghosts. Added 2026-10-03: an external review found "500+" on six
      // pages against a real 767 — the home page already carried the right
      // figure via its data-stat marker, so the site contradicted itself.
      // London and total are separate patterns on purpose; using one number
      // for both sentences makes whichever it isn't untrue.
      [/[\d,]+\+ closed and demolished London pubs/g, `${round(stats.ghostsLondon)} closed and demolished London pubs`],
      [/[\d,]+\+ closed London pubs/g, `${round(stats.ghostsLondon)} closed London pubs`],
      [/[\d,]+\+ closed pubs/g, `${round(stats.ghosts)} closed pubs`],
      [/[\d,]+\+ closed, demolished and historic UK pubs/g, `${round(stats.ghosts)} closed, demolished and historic UK pubs`],
      // "mostly London" / "primarily focused on London" sit next to these two,
      // so they take the TOTAL, not the London subset. Found by enumerating
      // every variant on the site rather than fixing the ones I happened to
      // grep first — two had already slipped through on the first pass.
      [/[\d,]+\+ closed and demolished venues/g, `${round(stats.ghosts)} closed and demolished venues`],
      [/[\d,]+\+ closed and demolished pubs/g, `${round(stats.ghosts)} closed and demolished pubs`],
      // Catalogue size. llms.txt said 45,000+ against a real 49,900+. This is
      // the CATALOGUE, a different number from "beers matched to tap lists"
      // (23,883) — both are true and they must not be collapsed into one.
      // ANCHORED to the sentence, not to "N+ beers" on its own. The loose
      // version would have rewritten the four regional cells — Europe
      // 17,300+, North America 5,200+, Oceania 1,100+, Asia 500+ — to the
      // global catalogue figure. Caught before running it.
      [/across (\d+) countries and [\d,]+\+ beers/g,
        (_m, cc) => `across ${cc} countries and ${round(stats.beersCatalogue)} beers`],
      [/[\d,]+\+ pages, structurally similar/g, `${v} pages, structurally similar`],
      [/[\d,]+\+ roster\./g, `${v} roster.`],
      [/Live tap lists across [\d,]+\+ venues/g, `Live tap lists across ${round(stats.venuesWithTaps)} venues`],
      // "over 1,776 venues" — no plus sign, so the patterns above miss it.
      // It has to round DOWN, or the sentence is false by construction: the
      // exact live count written after the word "over" claims more venues
      // than we hold. It published "over 7,069" against a real 7,070.
      [/over [\d,]+ venues/g,
        `over ${(Math.floor(stats.venues / 100) * 100).toLocaleString('en-GB')} venues`],
    ];
    const files = [];
    for (const name of await readdir(root)) {
      if (name.endsWith('.html') || name === 'llms.txt') files.push(name);
    }
    for (const name of await readdir(new URL('ai/', root))) {
      if (name.endsWith('.json') && name !== 'counts.json') files.push(`ai/${name}`);
    }
    files.push('pubs/index.html');
    let touched = 0;
    for (const name of files) {
      const url = new URL(name, root);
      let text;
      try { text = await readFile(url, 'utf8'); } catch { continue; }
      const before = text;
      for (const [re, to] of patterns) text = text.replace(re, to);
      if (text !== before) { await writeFile(url, text); touched++; }
    }
    if (touched) console.log(`[sitemap] headline stats: prose refreshed in ${touched} file(s)`);
  }

  for (const file of ['../index.html', '../compare.html']) {
    const url = new URL(file, import.meta.url);
    let html = await readFile(url, 'utf8');
    let changed = 0;
    for (const [key, value] of Object.entries(values)) {
      // Replaces only the text inside the anchored element, never the markup.
      const re = new RegExp(`(data-stat="${key}"[^>]*>)([^<]*)(<)`, 'g');
      html = html.replace(re, (whole, open, current, close) => {
        if (current === value) return whole;
        changed++;
        return `${open}${value}${close}`;
      });
    }
    if (changed) {
      await writeFile(url, html);
      console.log(`[sitemap] headline stats: ${changed} figure(s) refreshed in ${file.replace('../','')}`);
    }
  }
}


// ---------------------------------------------------------------------------
// FEATURED VENUE CHIPS on the home page.
//
// These were 18 venues hand-typed into index.html in a literal array. Paul,
// 2026-10-02: "why is the website still referring to Boilermaker House
// Melbourne / Radio City Social Chelmsford / Capitan Amargo Granada / Mad
// Island CAPITOL Palma this never seems to change much". It never changed
// because nothing fed it — the page shuffled a frozen list.
//
// TWO OF THE EIGHTEEN WERE 404s, and the reason is the thing to avoid here.
// The chip renders a city label AND builds the href out of that same label,
// so a hand-written city silently becomes a hand-written URL:
//
//   mad-island-capitol-palma      -> 404   (stored city is "Comunitat
//                                           Autonoma de les Illes Balears";
//                                           "Palma" appears nowhere)
//   the-local-taphouse-melbourne  -> 404   (stored city is "St Kilda")
//
// Both were plausible-looking guesses by a human who knew where the pub is.
// The venue-page resolver is tolerant about slug FORM (it accepts both
// `brauart-d-sseldorf-d-sseldorf` and other shapes via its ILIKE cascade), but
// it cannot rescue a city the venue does not have. So: href comes from the
// data, and the display label is allowed to differ from it.
//
// Costs no extra egress — `venues` and `liveTapCounts` are already fetched
// above for the sitemap.
function collectFeaturedVenues() {
  const MAX_CITY_LABEL = 20;
  const MAX_NAME_LABEL = 26;

  // ONE VENUE PER COUNTRY, NEWEST FIRST. Paul, 2026-10-02: "we should pick the
  // latest venue from 4 different countries to show the international nature
  // of the app, understandably UK is likely always to be in the top 4".
  //
  // So the row is the four countries whose newest qualifying venue is newest.
  // GB usually takes a slot on merit, because GB is where most venues land —
  // it is not pinned, and on a quiet UK day it drops out, which is honest.
  //
  // Capping the POOL at one per country is what makes the guarantee hold: the
  // page renders the pool in order, so "4 chips" and "4 countries" are the
  // same statement and cannot drift apart.
  //
  // Recency, not tap volume. An earlier version ranked by cached tap count,
  // which buried every new venue and reproduced the frozen list it replaced.
  const DRINKING_PRIMARY = /^(pub|bar|beer bar|gastropub|brewery|brewpub|taproom|tap room|irish pub|beer garden|beer hall|micropub|craft beer bar)$/i;
  // A drinking PRIMARY category is not enough on its own. "Baby Dolls, Dallas"
  // is categorised "Bar, Nightclub, Entertainment Service" — a strip club,
  // primary-typed as a bar, which on 2026-10-02 won the US slot on this row
  // and would have gone out as a PINtPOINT recommendation. Read the WHOLE
  // category list and refuse these outright, whatever leads it.
  // (Sibling of the Goldwood-class slip in the non-pub category audit.)
  const OFF_BRAND_ANY = /\b(nightclub|night club|entertainment service|adult|strip|gentlemen'?s club|casino|hookah|shisha|smoking lounge)\b/i;
  const LOOKS_LIKE_STREET = /\b(st|rd|road|street|lane|ln|ave|avenue|way|drive|dr)\b/i;

  // DISPLAY LABEL ONLY — never feeds the slug. cleanCityForSlug strips a full
  // UK postcode ("London W8 4RT") but not a bare outward code, so the city
  // column yields chips reading "Greater London W8". The href still comes from
  // canonicalSlug(venue) and is verified below, so label and slug are free to
  // differ; that separation is why the two hand-typed 404s cannot recur.
  const cityLabel = (c) => c.replace(/\s+[A-Z]{1,2}\d[A-Z\d]?$/, '').trim();

  // Untappd names often carry a pipe-delimited tail that is listing metadata,
  // not the pub's name: "Semeli Bar | Mykonos", "The Gloucester Old Spot |
  // Family Friendly Pub | Bristol, UK". Rendered next to the city column that
  // reads "Semeli Bar | Mykonos / Mikonos". Keep only the first segment.
  //
  // Pipe only. A hyphen is load-bearing in real pub names, so stripping on
  // ' - ' would start editing names rather than tidying a separator — and
  // [[feedback_dont_rewrite_what_untappd_recorded]] applies: the DB row keeps
  // Untappd's string, this is a display label, and the slug is still built
  // from the full recorded name so the link resolves.
  const nameLabel = (n) => String(n || '').split('|')[0].trim();

  const candidates = venues
    // Needs a VENUE-typed Untappd identity: the pub page refreshes its tap
    // list from Untappd on demand, so a venue with no cached rows still
    // renders — but a brewery id reads a stranger's feed.
    .filter((v) => v.untappd_id && v.untappd_id !== 0 && (v.untappd_type ?? 'venue') === 'venue')
    // And needs tap data that is actually LIVE, by the same measure the
    // sitemap uses to decide a venue is worth indexing. The chip row is the
    // newest venues we hold, and "newest" is about when we added it, not
    // when anyone last drank there. On 2026-11-19 that put The Store,
    // Croydon on the home page hours after it was added: ten beers in its
    // tap history, newest check-in 25 December 2025, and Google, the
    // operator's own site and that eleven-month silence all pointing the
    // same way. The page verifier below could not catch it, because it
    // tests the rendered beer count and history counts.
    .filter((v) => (liveTapCounts.get(v.id) ?? 0) >= MIN_LIVE_BEERS)
    .filter((v) => v.country_code)
    .map((v) => ({ venue: v, city: cleanCityForSlug(v.city) }))
    .map((c) => ({ ...c, label: cityLabel(c.city) }))
    .filter((c) => c.city && c.label && c.label.length <= MAX_CITY_LABEL)
    .filter((c) => !LOOKS_LIKE_STREET.test(c.label))
    .map((c) => ({ ...c, nameText: nameLabel(c.venue.name) }))
    .filter((c) => c.nameText && c.nameText.length <= MAX_NAME_LABEL)
    // Drop a name that just repeats its own city ("Head of Steam Birmingham"
    // in Birmingham renders as "Head of Steam Birmingham / Birmingham").
    .filter((c) => !new RegExp(`\\b${c.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b\\s*$`, 'i').test(c.nameText))
    // Primary category only, same reading as the app's venueTypeEligibility.
    // "Beer Store" primary is excluded: shop stock is not a tap list.
    .filter((c) => {
      const cats = String(c.venue.untappd_category ?? '');
      const primary = cats.split(',')[0].trim();
      return DRINKING_PRIMARY.test(primary) && !OFF_BRAND_ANY.test(cats);
    })
    .sort((a, b) => String(b.venue.created_at ?? '').localeCompare(String(a.venue.created_at ?? '')));

  // DEPTH PER COUNTRY, not one shot per country. The first version took a
  // single newest venue for each country BEFORE verification, so when that
  // venue failed the page check the whole country was lost — it had no second
  // candidate to fall back on. On 2026-10-02 that silently dropped GB from the
  // row: the newest GB venue was Fountain Tap, its page had no beers, and
  // Britain — where most of our venues are — went unrepresented while Monaco
  // made it. Carry a few per country and let the verifier choose.
  const PER_COUNTRY_DEPTH = 4;
  const perCountry = new Map();
  const picked = [];
  for (const c of candidates) {
    const cc = c.venue.country_code;
    const used = perCountry.get(cc) ?? 0;
    if (used >= PER_COUNTRY_DEPTH) continue;
    perCountry.set(cc, used + 1);
    picked.push({
      name: c.nameText,
      city: c.label,
      slug: canonicalSlug(c.venue),
      cc,
      added: String(c.venue.created_at ?? '').slice(0, 10),
    });
    if (picked.length >= 60) break;   // walk depth for the verify step below
  }
  return picked;
}

// Verify by OUTCOME, not status code. HTTP 200 is not enough: a venue added
// today can resolve, render, and show no beer at all — autonomous-society-dallas
// did exactly that on 2026-10-02, 200 with no tap-list header. A chip that
// lands on an empty pub page is the failure this row is supposed to avoid.
//
// So the test is the rendered page: it must carry the tap-list header AND a
// non-zero beer count. Stops as soon as FOUR countries have passed.
//
// DELIBERATELY NO CACHE-BUSTER on this fetch. The edge caches 404s as well as
// 200s, so a venue whose URL recently changed can be live in the database and
// still serving a cached 404 to visitors. On 2026-10-02 the Mykonos city fix
// did exactly that: semeli-bar-mykonos-mykonos answered 200 to a cache-busted
// curl and 404 to this verifier, and the verifier was right — a visitor
// clicking that chip would have got the 404. Fetching the same URL a reader
// fetches is the point of the check; adding ?cb= would test a URL no visitor
// uses and publish a chip that is broken for everyone else.
const TAP_HEADER = /(\d+)\s+beers? in recent tap history/i;
async function verifyFeaturedVenues(list, want = 4) {
  const good = [];
  const countriesTaken = new Set();
  for (const v of list) {
    if (good.length >= want) break;
    // One per country is enforced HERE, after the page check, so a country's
    // second-newest venue can stand in when its newest fails.
    if (countriesTaken.has(v.cc)) continue;
    try {
      const res = await fetch(`https://pintpoint.co.uk/pubs/${v.slug}`);
      if (!res.ok) {
        console.warn(`[sitemap] featured chip dropped (HTTP ${res.status}): ${v.slug}`);
        continue;
      }
      const m = TAP_HEADER.exec(await res.text());
      const beers = m ? Number(m[1]) : 0;
      if (!beers) {
        console.warn(`[sitemap] featured chip dropped (page has no beers): ${v.slug}`);
        continue;
      }
      countriesTaken.add(v.cc);
      good.push({ ...v, beers });
    } catch {
      console.warn(`[sitemap] featured chip dropped (fetch failed): ${v.slug}`);
    }
  }
  return good;
}

async function rewriteFeaturedVenues() {
  const { readFile, writeFile } = await import('node:fs/promises');
  const url = new URL('../index.html', import.meta.url);

  const candidates = collectFeaturedVenues();
  if (candidates.length < 4) {
    console.warn(`[sitemap] featured venues skipped — only ${candidates.length} candidates`);
    return;
  }
  const list = await verifyFeaturedVenues(candidates, 4);
  // Leave yesterday's row standing rather than publish a short one. Four
  // countries is the claim the row makes; three would quietly weaken it.
  if (list.length < 4) {
    console.warn(`[sitemap] featured venues skipped — only ${list.length} of 4 verified`);
    return;
  }

  const html = await readFile(url, 'utf8');
  const START = '/* FEATURED-VENUES:START */';
  const END = '/* FEATURED-VENUES:END */';
  const from = html.indexOf(START);
  const to = html.indexOf(END);
  if (from === -1 || to === -1 || to < from) {
    console.warn('[sitemap] featured venues skipped — markers not found in index.html');
    return;
  }

  const body = list
    .map((v) => `        {name:${JSON.stringify(v.name)},city:${JSON.stringify(v.city)},slug:${JSON.stringify(v.slug)}},`
      + `  // ${v.cc} · added ${v.added} · ${v.beers} beers`)
    .join('\n');
  const next = `${START}\n${body}\n        ${END}`;
  const updated = html.slice(0, from) + next + html.slice(to + END.length);
  if (updated === html) {
    console.log('[sitemap] featured venues unchanged');
    return;
  }
  await writeFile(url, updated);
  console.log(`[sitemap] featured venues: ${list.map((v) => `${v.name} (${v.cc})`).join(', ')}`);
}

// Last: the helpers above are `const`, so this cannot run before they exist.
await rewriteHeadlineStats();
await rewriteFeaturedVenues();
