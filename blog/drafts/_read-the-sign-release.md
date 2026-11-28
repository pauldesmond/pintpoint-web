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
