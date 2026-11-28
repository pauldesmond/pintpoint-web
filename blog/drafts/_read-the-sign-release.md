# Read the sign: release note

Working note, not served. Holds the things that were sitting in HTML
comments on pages that ship.

## Schedule, agreed 28 November 2026

| date | piece | file |
|---|---|---|
| Tue 1 Dec | A Cask Christened Father Christmas | `a-cask-christened-father-christmas.html` |
| Wed 2 Dec | What the Dickens Did He Drink, and Where? | `what-the-dickens-did-he-drink-and-where.html` |
| Thu 3 Dec | Calvert's Best, in Hogarth's Beer Street | `calverts-best-in-hogarths-beer-street.html` |
| Fri 4 Dec | Old Tom: Strong Ale, Sweet Gin and a Cat | `old-tom-strong-ale-sweet-gin-and-a-cat.html` |
| Mon 7 Dec | The Golden Hind, a Boots Kit and a Plastic Dustbin | `the-golden-hind-a-boots-kit-and-a-plastic-dustbin.html` |

Order is set by the links, not by taste. All five link to Father
Christmas, so it leads. After that each day's piece carries exactly one
forward link that is dead overnight and live the next morning. Dickens
and Hogarth link to each other, so one of them has a dead link for a
day whatever the order.

Share cards stay `twitter:card=summary`. Paul, 28 Nov: the square card
is fine for an X post, it is an attraction to encourage clicks. The
1200x628 cards are not a gate and may never be made.

## On 2 December, when the Dickens essay publishes

`crawls/dickens-london.html` is `index,follow` and had its link to the
essay held back rather than ship a 404 to a crawler. Restore this
paragraph in the crawl that day:

```html
<p>The long version of all this, with the quotations and what was cut
for want of a source, is in our essay <a href="/blog/what-the-dickens-did-he-drink-and-where.html">What the Dickens Did He Drink, and Where?</a>.</p>
```

## Addresses on the Dickens crawl

Street and area, no postcodes. The Lamb and Flag went up as 3 Rose
Street and is 33, which our own catalogue row also had wrong and which
is now corrected there too. Google and the pubs themselves also
disagree on the postcodes for the two court addresses: Places returns
EC3V 9AE for Castle Court and EC4A 2BP for the Cheshire Cheese, against
the 9DL and 2BU the pubs publish. A walker needs the street; the
postcode is a fight not worth having on that page.

## Per piece, at promote

Robots to `index,follow`. Strip `/drafts` from the canonical. Add
`og:url` and the BlogPosting JSON-LD; none of the five has either yet.
Favicon from `../../favicon.png` to `/favicon.png`, the only relative
path in the files. Take off the `DRAFT &middot; not published` label
and the whole `draft-note` box. Item into `blog/feed.xml` and a visible
`li` into `blog/index.html`, both by hand. `git mv` out of drafts and
delete the draft in the same change, then rebuild the drafts index.

## The hub

`blog/drafts/read-the-sign.html`, previewed at `/r/run/`. Built on the
shape of `blog/the-crossings.html`: lede, five spans, nothing else.

It publishes on 1 December with the first piece, because both social
posts point at it and the second one has nothing else to point at.

**No card yet.** It carries no `og:image` and no `twitter:card`, rather
than pointing at nothing. If a square card is made it goes in at
`blog/images/read-the-sign.jpg`, 1254 square, with `twitter:card`
`summary` like the other five.

**Each morning, swap one entry from pending to live.** The entry is

```html
<h3><span class="when">One &middot;</span> <span class="pending">TITLE</span></h3>
<span class="when-live">Tuesday 1 December</span>
```

and becomes

```html
<h3><span class="when">One &middot;</span> <a href="/blog/SLUG.html">TITLE</a></h3>
```

Delete the `when-live` line with it. That is one edit on each of 1, 2,
3, 4 and 7 December, and it is what makes the page worth returning to
rather than four dead links on day one.

**Social, agreed 28 November.** Two posts, not five. Tuesday 1
December announces the run and points at the hub. Monday 7 December
says it is complete, points at the hub again and names the pieces most
likely to land cold. Days two, three and four publish quietly to the
site and the feed. Paul: posting every day would annoy the people who
already follow us, and they are served by the feed in any case.
