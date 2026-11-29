# December release note

Working note, not served. Holds what would otherwise sit in HTML
comments on pages that ship.

## The run was dropped, 29 November 2026

Paul: the names angle was stretched to fit after the pieces were
written. It describes Father Christmas and Old Tom, and it does not
explain why someone who enjoyed the Dickens piece should read about New
Albion next. So: five standalone pieces, no hub, no numbered sequence,
no compulsory Next links, and each piece ends on its own best line.

Removed that day:

- `blog/drafts/read-the-sign.html` and its reading copy at `/r/run/`,
  deleted, and `run` taken out of the map in
  `scripts/build-reading-copies.mjs`.
- The standfirst line "One of Read the sign, five stories about what a
  name can tell you" from Dickens, Hogarth, Old Tom and Golden Hind.
- The five-piece summary factbox at the foot of Father Christmas.
- Golden Hind's closing `<h2>Read the sign</h2>` and the sentence
  beginning "A name can tell you less than the sign claims". The
  heading is now "Name, logo and history", which is McAuliffe's own
  phrase from the lede of that piece.
- Old Tom's forward link to Golden Hind, whose whole rationale was the
  names thread: "Old Tom took a name that was already doing other
  work. So did New Albion."
- Golden Hind's "Back to the start" link to Father Christmas.
- Every `<b>Next</b>` label, now `<b>Companion</b>`.

## The links that stay, and why

Kept because each one is a reason to read the other piece, not a
position in a sequence.

- **Dickens and Hogarth, both ways.** Dickens told Forster that
  Hogarth went down Gin Lane once and went back no more, and the
  Hogarth essay goes from that print to its companion, Beer Street.
  Dickens carries this in a companion block. Hogarth carries it
  **inline only**, at the Gin Lane quotation. Open question for Paul:
  whether Hogarth should also link Dickens in a companion block, which
  is what his own layout rule 3 expects.
- **Dickens to Purl ahoy!** Purl, dog's nose and port negus were real
  drinks before they were a line in *Our Mutual Friend*.
- **Hogarth to Old Tom.** Bradstreet's painted cat, four years after
  the prints, and the name the retellings hang on it.
- **Father Christmas to Dickens.** The Fezziwigs dance on cake, negus,
  mince-pies and plenty of beer. Kept as a related read at Paul's
  word; the clause "is the next piece" is gone.
- **Old Tom to Purl ahoy!** and **Golden Hind to The Return
  Crossing.** Both unchanged.

Old Tom and Golden Hind now carry one companion each. That is a slot
each, not a fault.

## Order is still constrained, even without a run

A companion link to a piece that has not published is a 404 whatever
the label on it says. Father Christmas leads on **Tuesday 1 December**
for the season, and it links Dickens, so Dickens follows it.

Dickens and Hogarth link each other, so one of the two has a dead link
for a day in any order. Recommended: publish Dickens with its Hogarth
companion block **held out of the file**, and add the block the
morning Hogarth lands. Same mechanism as the crawl paragraph below,
one edit, and no dead link is ever served.

Old Tom and Golden Hind link nothing unpublished and can go on any
day.

Dates past Dickens are open. The one-a-day rule still applies.

## On the day the Dickens essay publishes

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

## Cards and social

Share cards stay `twitter:card=summary`. Paul, 28 November: the square
card is fine for an X post, it is an attraction to encourage clicks.
The 1200x628 cards are not a gate and may never be made. The hub card
is no longer needed at all, which closes the one gap that was blocking
anything.

**Social is open again.** The two-post plan belonged to the run and
both posts pointed at the hub. Paul, 28 November: posting every day
would annoy the people who already follow us, and they are served by
the feed in any case. So five standalone pieces do not mean five
posts, and the cadence needs his word.
