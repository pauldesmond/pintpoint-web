# Build notes for hand-authored pages

Notes that used to sit in HTML comments inside the pages themselves, where
every reader got them in view-source. A note written to the next editor
belongs with the tooling, not in the thing a reader fetches.

Moved here 2026-12-14. First to `scripts/`, which was wrong: GitHub Pages
serves this repo from the branch root, so `scripts/` is published and
`pintpoint.co.uk/scripts/page-build-notes.md` answered 200 with this text in
it. `robots.txt` only asks search engines not to index a path; it does not
stop anybody opening it. A dot-directory is not published by Pages, which is
why `.geo-audit/` has never been reachable, so that is where these live.

## blog/beer-world-cup-xi-fixtures.html, knockout bracket panel

A mirrored 9-column poster on desktop; a single-side left-to-right ladder
with horizontal scroll on mobile. Slots carry `data-round` and `data-side`,
and CSS grid maps them to columns.

**Content stays left-to-right inside every slot. Only the column ORDER is
mirrored, never the glyphs.** That is the rule the markup is built around and
the one to preserve through any later edit of the bracket.

The panel was generated from the R32 data by a `render-bracket.mjs` that lived
in a scratchpad and is not in this repo, so an edit to the bracket is a hand
edit to the markup now.

## blog/drafts/established-1779.html

DRAFT, 19 November 2026. Replaces blog/drafts/brakspear-crazy-bear.html, which
was the trade story written out longhand. Crazy Bear is now the last section,
which is where it belongs.

THE PEG: the Brakspear board AGREED the 915p-a-share sale to JT Davies on 21
NOVEMBER 2006, so the twentieth anniversary of the agreement is Saturday 21
November 2026. The sale itself went unconditional on 15 January 2007, so the
anniversary belongs to the board's decision and nothing in the piece says the
company was bought twenty years ago.

NOTHING LEFT TO RESOLVE AGAINST THE COLLECTION NOTE. Both apparent conflicts
were checked on 19 November and the note is right on both: 2007 is when the
acquisition completed, and the beer went from Witney to Burton with no stop in
between.

COVER ART. Paul's existing lockup reads "Brakspear's GBP 3.35m Crazy Bear deal /
Two hotels. Two very different futures." That was cut for the old framing and no
longer fits the headline. The og:image and twitter:image below point at
/blog/images/established-1779.jpg and -x.jpg, which DO NOT EXIST YET.

WHAT THE 19 NOVEMBER EDIT CHANGED, so nothing creeps back.
  - The Wolverhampton leg is OUT and it was wrong. Wikipedia has the beer at
    Banks's between Witney and Burton; the Oxford Drinker piece that seemed to
    support it was written in September 2023 and says Wolverhampton "is set to
    take over", which is a plan, not a record. CAMRA's own September 2026 piece,
    the one the collection note already cites, says plainly: "Since the closure
    of the Wychwood in 2023, Brakspear beers have been brewed in Burton on Trent
    by Carlsberg Britvic." The collection note was right and this draft was
    wrong. Do not put Wolverhampton back without something better than Wikipedia.
  - "A company that does not own the name" was BACKWARDS and is cut. W.H.
    Brakspear & Sons kept the brands and licensed the brewing out, per Bailey
    and Wikipedia both.
  - "Sixty miles" from Henley to Tongham is cut. It is about 22 miles in a
    straight line.
  - The Davies sale: the board agreed on 21 November 2006 and the offer was
    declared unconditional on 15 January 2007, which is why our collection note
    says 2007. Both dates are now in the piece and they no longer disagree.
  - Bailey is cited to his own blog, November 2014. The post says it was written
    for Boak and Bailey's Beery Long Reads; their site search does not find it,
    so that claim is not made here.
  - The two Cross Keys are real and checked: Hayward's brewery was at the Cross
    Keys in Bell Street, Henley, and Grace's Guide has Robert Brakspear coming
    from the Cross Keys at Witney. The piece now says they are different pubs.
  - The Crazy Bear plans carry the Morning Advertiser's own hedges: "subject to
    planning permission", "could" join the tenanted side, "has not ruled out"
    running it, and the spa is being considered rather than built.
  - No venue count in the close. The collection is going from 40 to about 113
    this week and a number in the text would be stale by Friday.

NO NUMBER IN THE CLOSE, ON PURPOSE. It reads "most of those pubs have a page
here" because the collection moved from 40 to 113 on 19 November and will move
again. The real figure lives on the collection page, which counts itself.

ONE LINK TO OPEN BEFORE IT RUNS. Every source here was read in full except the
Express and Star report that Banks's stopped brewing. That site answers our
fetcher with a 403, which is a bot challenge rather than a dead page, so the
claim rests on its headline and dateline alone and nothing else in the piece
depends on it. Open it in a browser and confirm before publishing, or cut the
clause. The New York Times link for Mortimer's 1986 verdict also 403s; that one
is quoted at second hand through Jackson, who is quoting it, and the piece says
so.

PUBLISH DAY:
  1. Export the cover, write a real og:image:alt.
  2. Strip noindex, move the canonical off /blog/drafts/, add the feed.xml item
     and the blog/index.html entry, run scripts/publish-blog.sh.
  3. STRIP THIS COMMENT.
  4. RE-CHECK: the Stadhampton letting, the Beaconsfield planning application,
     whether the Chequers at Marlow has shut yet, and the collection count, which
     went from thirty-nine to forty on 19 November and will move again if the
     estate pass happens first.
  5. NO COMPANION YET. If the Gray's companion essay lands first, these two are
     natural siblings, both being brewers who stopped brewing and kept the pubs,
     and then both get a block.
