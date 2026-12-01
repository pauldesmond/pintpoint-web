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
- Hogarth's companion link to Purl ahoy!, replaced by Dickens.
- Every `<b>Next</b>` label, now `<b>Companion</b>`.

## The companion blocks as they now stand

Each one is a reason to read the other piece, not a position in a
sequence.

| piece | companions |
|---|---|
| Father Christmas | Dickens (the Fezziwigs), Winter is not Christmas |
| Dickens | Hogarth (Gin Lane and its companion print), Purl ahoy! |
| Hogarth | Old Tom (Bradstreet's painted cat), Dickens (Gin Lane) |
| Old Tom | Purl ahoy! |
| Golden Hind | The Return Crossing |

Dickens and Hogarth link each other both ways, agreed 29 November: the
Gin Lane quotation gives the pairing a reason to go in both
directions, and Purl ahoy! already has a good home in Dickens. Old Tom
and Golden Hind carry one companion each. That is a slot each, not a
fault.

## Dates and held links

Dates stand. Every companion link whose destination is not yet live is
**held out of the published file and added the morning the destination
lands**. A held link is a 404 whatever the label on it says. The drafts
carry the finished article, blocks and all, so the reading copies read
right; the stripping happens at promote.

| date | publish | strip before promoting | add that morning |
|---|---|---|---|
| Tue 1 Dec | Father Christmas | its Dickens block (the Fezziwigs) | nothing |
| Wed 2 Dec | Dickens | its Hogarth block | Father Christmas → Dickens; the crawl paragraph below |
| Thu 3 Dec | Hogarth | its Old Tom block | Dickens → Hogarth |
| Fri 4 Dec | Old Tom | nothing | Hogarth → Old Tom |

**Golden Hind went out early, on Sunday 29 November.** Paul: "let's just
push this one now, I won't worry about the socials, that gives us space
before we start on the Christmassy set." It held no forward links and
nothing held one to it, so it could go on its own. No social post.

Hogarth's own Dickens block needs no holding, because Dickens is live
the day before it.

**Bradstreet is only in that companion blurb.** It is not a sentence in
the Hogarth body, so holding the Old Tom block holds Captain Dudley
Bradstreet and the painted cat with it, from 3 to 4 December. One day,
and worth knowing rather than discovering.

**This belongs in the promote script, not on a checklist.** Before it
moves a file, `scripts/promote-draft.mjs` should refuse to continue if
any companion link in the page points at a `/blog/*.html` that is not
in `blog/`. That is the whole of the rule above, enforced, and it also
catches the next piece that is written with a forward link in it.

## Golden Hind and Crossing the Pond, agreed 29 November

Paul: Golden Hind really is a prologue to Crossing the Pond. All five
essays there are commercial traffic from 1975 on and Jeffrey House
carried most of it. Golden Hind is the one where what crosses is
knowledge and nothing is being sold.

**It is not all earlier, and the blurb must not say so.** Paul, 29
November, striking out "before any of this was a trade": the series
starts in 1975 and Dave Line's last book is 1980, so the book came
after the trade had started. Only McAuliffe's 1966 kit is before it.
The blurb therefore puts the facts in order and claims no precedence.
"Founded" rather than "opened" because the piece has New Albion founded
in 1976 and brewing by 1977.

**It is not called a prologue and it is not an essay.** Paul: five
essays is cleaner, do it silently, and keep it separate at the bottom
so it is not competing with House. So the hub keeps "Five essays" in
the subtitle, all four metas and the JSON-LD description, the House
credit line stays exactly as it is, and the block sits **below** that
credit, last on the page.

**Not a companion block.** `check-editorial-layout` rule 3 reads
`companion`, `sibling`, `series-links`, `read-next`, `part`,
`essay-card`, `arc-cell` and `path-persona`, and requires anything
linked from one to link back. This is a sideways pointer rather than a
companion set, and Golden Hind is deliberately not a member, so it uses
a class the rule does not read and Golden Hind gains no link to the
hub. A reader still gets there in one hop: Golden Hind's companion is
The Return Crossing, which carries the "Companion essays in Crossing
the Pond" line like the other four.

**Done on 29 November**, when the piece went out early. In
`blog/the-crossings.html`, after the `<p class="credit no-end">` line:

```html
    <div class="also">
      <b>You may also be interested in</b>
      <p><a href="/blog/the-golden-hind-a-boots-kit-and-a-plastic-dustbin.html">The Golden Hind, a Boots Kit and a Plastic Dustbin</a><br />Jack McAuliffe learned to brew in Scotland on a kit from a Glasgow chemist, and founded New Albion in Sonoma in 1976. In 1980 Dave Line&rsquo;s last book taught Americans to brew British-style with Cascade, and a little over a decade later the hop crossed the other way.</p>
    </div>
```

Cascade never grew in Britain, so nothing here says the hop came home.
"Crossed the other way" is the form to use. Paul, 29 November, on a
section heading in Golden Hind that read "The hop goes home".

And add `.also` to the three selector lists that already carry
`.companion` in `blog/pintpress-feature.css`, rather than a page-local
style block: the shared rule, the `> b:first-child` label rule and the
`p` rule. One stylesheet edit, reusable, and it keeps the look
identical to a companion block.

`sync-date-modified.mjs` took the hub's `dateModified` from git.

The Return Crossing also gained Golden Hind as a **companion block of its
own**, separate from the `series-links` list of the five. That list is the
series and Golden Hind is not in it; a companion block satisfies rule 3's
symmetry without claiming membership.

## Rule 3 on the day Father Christmas publishes

`blog/winter-is-not-christmas.html` is live and does **not** link back to
Father Christmas. The moment Father Christmas goes into `blog/` carrying
Winter in its companion block, `check-editorial-layout` rule 3 fails, because
a companion set has to link itself both ways. Nothing catches this today: the
draft sits in `blog/drafts/`, which the guard does not scan.

So on 1 December, in the same commit as the promote, add a third entry to
Winter's existing companion block (`blog/winter-is-not-christmas.html`, the
`<div class="companion">` at the foot):

```html
      <p><a href="/blog/a-cask-christened-father-christmas.html">A Cask Christened Father Christmas</a><br />On Christmas Eve 1858 a Wrexham landlady named a cask and tapped it. What Christmas ale was, before it was a label.</p>
```

The same trap waits for Dickens, Hogarth and Old Tom wherever their companion
blocks point at a live page that does not point back. Check each one against
the guard before promoting, not after.

**Label note.** Winter's block carries one `<b>Companion</b>` for two entries.
Father Christmas now carries `<b>Companions</b>` for its two, on Paul's
instruction of 29 November. If the plural is the house form from now on, the
older pages want a sweep; if not, this page is the odd one out. Not settled.

## On the day the Dickens essay publishes

**This paragraph is now the crawl's ONLY link to the essay**, settled 30
November. No block, no CSS.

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

## The Red Lion, Parliament Street, 30 November 2026

Three links came in: the London Remembers page for the Dickens bust,
the pub's own history page, and a Layers of London record by Damian
King, pasted in because Layers serves us zero characters.

**What is sourced.** King's three checkable facts stand, and Matz,
*Dickensian Inns & Taverns*, 1922, chapter nine, pages 150 to 151,
corroborates them independently: the house was "the Red Lion at 48
Parliament Street, and is situated at the corner of Derby Street", the
one Dickens entered "was demolished in 1899", and the replacement
"keeps its red lion rampant as a sign, and has a bust of the novelist,
standing within a niche in the front of the building as a hall-mark of
its Dickensian association". The crawl stop now carries that last
clause attributed to Matz, so the bust is sourced rather than asserted.

**No founding date is printed anywhere.** The pub's page says a
medieval tavern on the site "known in 1434 as the Hopping Hall", its
own plaque says 1435, and King says the pub was established around
1749. All three are unsourced and two of them are the same page
disagreeing with itself. Matz gives no founding date. The Dickens
interest is 1824, so nothing is lost by printing none.

**King's "widely regretted in the press" is left out.** Matz does not
say it, the paste ended on a cut-off asterisk, and we have no
newspaper archive. If anyone checks the 1899 press it can go in
attributed to him.

**What the secondary pages get wrong.** The pub quotes the landlady as
"admiring as well as compassionate", which is the *Copperfield*
wording, while telling the reader it is the life; the fragment has
"half admiring and half compassionate, but all womanly and good". The
pub also says Dickens "became a regular visitor", where the fragment
describes one evening, on an errand for his father, walking back to the
borough over Westminster Bridge. London Remembers has it inverted,
putting David Copperfield at Parliament Street, an address only
Dickens's own account gives.

**The crawl stop had inherited an elision from Matz.** Matz quotes the
*Copperfield* money-back wording and then says the incident "actually
occurred to Dickens himself... in his own words, recorded in Forster's
*Life*", without noting that the money back is not in Forster. Our stop
said the same. It now reads "His own version is plainer: the ale has no
name, it costs twopence, and he gets the kiss but not his money back."

## The Red Lion in the catalogue, settled 30 November 2026

The catalogue held 48 Parliament Street twice. `v969`, seeded March,
Untappd 85149, rating 4.2, clean scrape 26 November, no place id. And a
second row created 28 November by `dickens-crawl-2026-11`, Untappd
20428, with a Places photo and a Google place id, almost certainly
added because `v969` had no place id for the add path to match on. A
live case for the place id uniqueness job.

**`v969` survives**, on evidence rather than seniority. Both Untappd
venues are real and live, so Untappd carries the duplicate too, but
20428's page shows one check-in, id 267068, from around 2011, while
85149 shows nine with ids around 1.618 billion. The regulars use 85149.

What was done: `v969` took the place id, `chain_slug` `fullers`, which
neither row had although the pub is a Fuller's house, and
`former_web_slugs` `["red-lion-whitehall-london"]`. The 28 November row
was retired the way the table does it, `web_slug` nulled and
`deleted_at` set, with the reasoning in `deleted_reason`, and its place
id moved rather than left on a dead row. The crawl link was repointed
from `/pubs/red-lion-whitehall-london` to `/pubs/red-lion-london-3`.

**`former_web_slugs` works, tested on the live site.** A grep found no
consumer in `pintpoint-web` or in the app, so this was first written up
as set in readiness rather than confidence. That was wrong, and the
test settles it: `/pubs/red-lion-whitehall-london` returns a 301 to
`/pubs/red-lion-london-3`. Something outside both repositories reads
the column, so the retired slug redirects and old shares of the crawl
link survive. Verify this one by outcome, not by grep.

**One thing left open.** The retired row's Places photo at
`photos/05ced52b-1ff3-47c6-9682-fbc27d3aca05.jpg` is now orphaned,
while `v969` keeps a `legacy` photo. Both resolve, so the no-photo rule
is satisfied either way, but swapping the Places photo onto `v969` is a
visible change nobody asked for and is Paul's call.

## The Nag's Head is in the catalogue, 30 November 2026

The Father Christmas piece closes on the pub in the present tense, and
the pub was not in the catalogue. Added as `nags-head-wrexham`, Untappd
2246860, Mount Street, enriched on insert with a place id, a scrape and
a photo on the `photos/pending/` path, which is the normal state for a
user submission. The piece now links it on the pub's name in the closing
section, its only venue link. The link checker counts 546 and all
resolve.

Two things not done. `chain_slug` is left null: the piece says Marston's
run it, and there is no `marstons` value anywhere in the vocabulary, so
tagging it would mint a new chain term. And the catalogue name is "Nags
Head" from Untappd while the piece writes "Nag's Head" throughout, which
is the historic form and should stay; the link text does not have to
match the row.

## The run was reordered, 30 November 2026

Paul: clear the non-Christmas pieces today, then the Christmas three
tomorrow with the socials, as the annual holiday special. The one-a-day
rule is deliberately set aside for it and is not a precedent.

| date | publish | held until the next day |
|---|---|---|
| Mon 30 Nov | Old Tom, then Calvert's | Calvert's two links to Dickens |
| Tue 1 Dec | Father Christmas, Dickens, The Melancholy Tavern | nothing |

Old Tom went first because Calvert's links it, and the Tavern goes last
tomorrow because it links both Dickens and Father Christmas. Old Tom
itself held nothing: its only forward links were to Bass Pale Ale and
Purl, both already live.

**The reorder created a held link the old plan did not have.** The note
above says Hogarth's Dickens block "needs no holding, because Dickens is
live the day before it". That is now backwards, so **two** things were
stripped from Calvert's and both go back tomorrow once Dickens is live.

The whole second companion block, which sat after the Old Tom one:

```html
    <div class="companion">
      <b>Companion</b>
      <p><a href="/blog/what-the-dickens-did-he-drink-and-where.html">What the Dickens Did He Drink, and Where?</a><br />Dickens wrote, in a letter John Forster printed in his <em>Life</em>, that Hogarth went down Gin Lane once and never went back. Five London pubs now claim Dickens himself, and even the two best cases are thin.</p>
    </div>
```

And a link in the body prose, which is easy to miss because it is one
word. The sentence now reads "Nearly a century later Dickens told John
Forster", and the word Dickens has to be wrapped again:

```html
<a href="/blog/what-the-dickens-did-he-drink-and-where.html">Dickens</a>
```

**`publish-blog.sh` aborted silently and was fixed.** Publishing Old Tom
it stopped dead after printing "Guards passed", with exit 1, nothing
committed and no reason given. Step 5a reads `twitter:title` with a
grep pipeline; the page has none, so grep exits 1, `pipefail` carries it
out of the pipeline and `set -e` kills the script. It is the same trap
the comment on the date greps forty lines below already describes, and
`|| true` on both assignments fixes it the same way. Thirty-four of the
seventy-five published pages carry no `twitter:title`, so this was
firing on most first publishes.

## The Burton closure, read off the company statement, 30 November 2026

The Father Christmas piece ends on the Albion Brewery, so what it says
about the closure has to match the primary source. That source is
Carlsberg Britvic's own newsroom statement of **8 October 2026**, and it
is thinner than the press coverage:

- It is a **proposal**, not a decision: "it is proposing to close
  Marston's Brewery in Burton upon Trent, together with its primary
  logistics operation based at that site, in summer 2027", and the
  brewery and logistics "are expected to continue to operate during the
  transition period, while the company works through the detail of the
  consultation".
- **It gives no jobs figure at all.** The ~310 figure is trade press, not
  the company. The Morning Advertiser of 6 November has "approximately
  310 jobs at risk". The piece therefore says "about three hundred and
  ten jobs reported at risk", with "reported" doing the attribution.
- The only brands it names are the retained ones: "Certain priority ale
  brands, including Hobgoblin, McEwan's and Brooklyn, will remain in the
  company's multi-beverage portfolio, with the company actively seeking
  new homes for other cask and regional ale brands."
- **Draught Bass, Pedigree and Young's are not named anywhere in it.**
  Note the word "including" in that sentence: the retained list is not
  exhaustive, so it cannot be used to say any particular beer is being
  sold. Do not write that Winter Warmer is up for sale.
- Paul Davies, CEO, on the brands being let go: "smaller ale brands are
  much loved by select consumers, and we will do everything we can to
  ensure they thrive under more specialist or local ownership in the
  future." So the company's own framing is new ownership, not contract
  brewing. An earlier draft of the sentence said "The cask brands may be
  contracted out", which is not what the statement says, and has been
  replaced with "The company says it is seeking new homes for its other
  cask and regional ale brands."

**A councillor's claim, deliberately not used.** Philip White, a
Conservative councillor, has been quoted saying Pedigree and Bass "will
no longer be brewed in Burton". The company has not confirmed it. If that
ever goes in, it is attributed to him and not stated.

**The page to watch is `blog/bass-pale-ale.html`.** It says twice that
Draught Bass "is contract-brewed in Burton in a plant Carlsberg owns", at
"the former Marston's brewery, now under Carlsberg ownership". That is
still true today and needs no correction yet, but it is the central fact
on a published page and the closure would make it history. Nobody,
including the company, has said what happens to Bass.

## Rule 3 on 1 December, all of it, in one place

Three pieces publish and every companion set has to close both ways in
the same commit as its promote. Checking after is how 30 November went:
Old Tom and Calvert's each went out with a one-way link and the guard
caught it afterwards.

**Proved by simulation, 30 November, not by reading the files.** The live
`blog/` and `crawls/` were copied to a scratch directory, the three drafts
dropped in with the noindex stripped the way `promote-draft` strips it, and
the guard run at each stage. Neither grep nor `--dry-run` tells you this: a
draft in `blog/drafts/` is invisible to the guard, and a noindex page is
exempt as a source, so every obligation below is dormant until the file
moves. The counts are what the guard printed.

### Step 1, Father Christmas

**Strip** its own Dickens entry. `promote-draft` refuses the page otherwise,
because Dickens is not live yet.

**Add, same commit:** the Father Christmas entry to
`blog/winter-is-not-christmas.html`'s companion block. Markup is in "Rule 3
on the day Father Christmas publishes" above. It was added once on a working
branch and lost when that branch was thrown away; the instruction survived,
the edit did not.

Guard: **eleven** without the Winter entry, **ten** with it.

### Step 2, the Dickens essay

**Nothing to strip.** Both companion targets are live, and so are its prose
links to Father Christmas and the crawl, once step 1 has published.

**Add, same commit, two entries, not one.**

1. Calvert's gets its whole second companion block back, and the one-word
   prose link with it. Both are in "The run was reordered" above.

2. **`blog/hot-beer.html` needs a Dickens entry, and nobody had written that
   down.** The essay's second companion block points at Purl ahoy!; Purl
   ahoy! points at Old Tom and Winter and not back. Add to its
   `<div class="companion">`:

```html
      <p><a href="/blog/what-the-dickens-did-he-drink-and-where.html">What the Dickens Did He Drink, and Where?</a><br />Dickens put purl in <em>Our Mutual Friend</em> and a mighty bowl of wassail in <em>Pickwick</em>. What he drank himself is barely recorded, and the five London pubs that claim him rest on thinner ground than that.</p>
```

Guard: **twelve** with neither, **ten** with both.

**The Father Christmas gap here is real, and the guard will not mention it.**
Step 1 strips Father Christmas's Dickens entry, so the obvious question on the
night is whether step 2 puts it back. Rule 3 does not ask for it: the essay
links Father Christmas from an ordinary paragraph, the Dingley Dell sentence,
and rule 3 reads only links inside a block whose class it knows. The
simulation named no failure for Father Christmas when the essay landed.

So it is an editorial call, with one trap in it. **Restoring that entry on its
own takes the guard to eleven**, because it would then point at a page whose
block does not point back. Two coherent choices:

- **Leave it out.** Ten throughout. A reader of Father Christmas is offered
  Winter, and after step 3 the Tavern, and reaches Dickens through the Tavern.
- **Restore it as a pair** in step 2's commit: Father Christmas's Dickens
  entry back, and a new Father Christmas entry in the essay's block.
  Recommended, because this is the Christmas pairing and the Fezziwig entry is
  already written. The essay's half:

```html
      <p><a href="/blog/a-cask-christened-father-christmas.html">A Cask Christened Father Christmas</a><br />Dingley Dell&rsquo;s mighty bowl of wassail is served on Christmas Eve, which is also the night a Wrexham landlady advertised for the tapping of a cask she had named.</p>
```

Not settled. Decide before the commit, not during it.

### Step 3, The Melancholy Tavern

**Nothing to strip:** both its targets are live by then.

**Nothing currently links to the Tavern at all**, so it fails rule 3 twice on
landing unless both of these go in the same commit.

To the Dickens essay's `<div class="companion">`, Paul's wording of 30
November, because Ball Court is the natural hook and the essay already covers
the George & Vulture in the next alley:

```html
      <p><a href="/blog/the-melancholy-tavern.html">The Melancholy Tavern</a><br />Simpson&rsquo;s in Ball Court is a few yards from the George &amp; Vulture, and is the usual candidate for Scrooge&rsquo;s melancholy tavern. The case for it is thinner than the walk suggests.</p>
```

And to Father Christmas's:

```html
      <p><a href="/blog/the-melancholy-tavern.html">The Melancholy Tavern</a><br />Dickens names the beer at Fezziwig&rsquo;s and the bowl Scrooge offers Bob, and never the tavern where Scrooge takes his dinner.</p>
```

Guard: **twelve** with neither, **ten** with both.

Not rule 3, same commit: the crawl's `.also` block gains its Tavern entry,
which is in "The layout guard now scans crawls/ too" below.

### Standing

**The label is singular.** `<b>Companion</b>`, whatever the entry count.
Twenty-five pages in `blog/` and `crawls/` carry a `.companion` block;
thirteen use the bare label and every one of them is singular, the rest
carrying older wordings (`Companion essays:`, `Companion pieces:`, `The
Unholy Trinity`). `<b>Companions</b>` now appears nowhere in `blog/` or
`crawls/`. Father Christmas and the Tavern both drifted back to the plural
when that working branch went, and are set right again.

**Run the guard before each promote, not after.**

```
node scripts/check-editorial-layout.mjs | grep -c "rule 3"
```

Ten is the standing number of pre-existing failures. Eleven means the piece
about to go out has a one-way link in it.

## Per piece, at promote

**Written, 29 November 2026.** `scripts/promote-draft.mjs` does the
page itself:

```
node scripts/promote-draft.mjs <slug> --date 2026-12-01 --alt "PINtPRESS card: ..."
```

It strips the noindex, de-drafts the canonical, fixes the favicon and
the `js/pageview.js` path, adds `og:url`, the card's width, height,
type and `fb:app_id`, writes the BlogPosting block, dates the byline,
takes out the `draft-note` box and its CSS, moves the file and deletes
the draft. `--dry-run` shows the lot without writing. Paul's own
`check-promoted-page.py` passes on its output.

**It refuses, and there is no --force.** It stops if the page links to
a `/blog/*.html` that is not live yet, naming each link and the block
it sits in; if the canonical names a different slug from the one being
promoted, which would publish the piece pointing at another page; if
the card file is missing; or if there is no `og:image:alt`, which is
words only a person can write, so pass `--alt`. It also re-reads its
own output and stops if any draft furniture survived, rather than
trusting that its own regexes matched.

Still by hand after it: the `blog/feed.xml` item, the
`_data/blog-archive.json` entry, the tiles, `generate-blog-pages.mjs`,
any `/r/` reading copy turned into a redirect, then `publish-blog.sh`.
The script prints that list in order when it finishes.

## Social, agreed 29 November

Two posts.

1. **Tuesday 1 December.** Father Christmas, on its own, for the
   season.
2. **Once Dickens and Hogarth are both live**, so Thursday 3 December
   at the earliest. One post for the pair, with a direct link to each.
   Gin Lane and Beer Street is the thing to say, and it is a different
   thing from the first post.

Old Tom and Golden Hind get no launch post. They can have their own
outings later if there is a reason to bring them up.

Days two, three, four and the 7th publish quietly to the site and the
feed. Paul, 28 November: posting every day would annoy the people who
already follow us, and they are served by the feed in any case.

## Cards

Share cards stay `twitter:card=summary`. Paul, 28 November: the square
card is fine for an X post, it is an attraction to encourage clicks.
The 1200x628 cards are not a gate and may never be made. The hub card
is no longer needed at all.

## The Melancholy Tavern, drafted 30 November 2026

Teed off the Carol and wends to the drink, as asked. **The film peg was cut on
30 November** and nothing in the piece is time-bound any more, so it no longer
has to run while *Ebenezer* is in cinemas. Retitled The Melancholy Tavern the
same day; the reading copy stays at `/r/bishop/` because that URL was shared
under the old title.

**Not a new front end on the Dickens crawl.** That essay is 2,517 words, has
been reviewed and keeps its own lede. This is a second piece at 2,309 words,
and it links across rather than replacing anything. Order and whether the two
go out together is still open.

**Rule 3 when this publishes.** The companion block points at
`blog/what-the-dickens-did-he-drink-and-where.html` and at
`blog/a-cask-christened-father-christmas.html`. Father Christmas already
carries a Dickens entry and will need a third for this one; the Dickens essay
needs one too, or `check-editorial-layout` rule 3 fails the moment this lands
in `blog/`. Add to the Dickens essay's `<div class="companion">`:

```html
      <p><a href="/blog/the-melancholy-tavern.html">The Melancholy Tavern</a><br />The Carol names seven places and the walking tours point at a dozen. The Royal Exchange they all stop at opened ten months after the book.</p>
```

and to Father Christmas's:

```html
      <p><a href="/blog/the-melancholy-tavern.html">The Melancholy Tavern</a><br />Negus, a pot of porter and plenty of beer at Fezziwig&rsquo;s, and a jug of gin and lemons on the Cratchits&rsquo; hob.</p>
```

**The one open fact.** Old and New London says Moxhay *began* the Hall of
Commerce in 1830 and also that he opened the news-room two years before the
Exchange was finished, which cannot both hold against an October 1844 opening.
The piece rests on the opening, not the start, but the 1830 wants settling.

**No adaptation count anywhere in it.** A number needs a defined set and a
named source. The 1971 Richard Williams version is the one with a citable
distinction if we ever want a line of film history, but nothing goes in on
memory.

**The Copperfield paragraph went in, 30 November.** Placed after the
Fezziwig paragraph, on Paul's wording, as the essay's best evidence: in
the novel the beer has a name and the house has no address, in the
fragment the house has an address and the beer has no name. The two
quotations and the four differences are documented in the piece's own
draft note, including why a shorter quotation welding Dickens's dash
into a comma was rejected.

**The Swan and the Lion is held for a Copperfield piece.** Four pages
earlier in the same chapter, the novel's "called the Lion, or the Lion
and something else that I have forgotten" is the fragment's "the Swan,
if I remember right, or the Swan and something else that I have
forgotten". Describe that case as the name changing and the forgetting
kept. It is **not** an address being removed: the drink, bread and
cheese and a glass of beer, is identical in both versions. Two cases in
one chapter open that essay; both in the Carol piece would turn its
argument into a list.

## Cross-page linking, reviewed 30 November 2026

Three pages were read together: the crawl at `crawls/dickens-london.html`
(live, `index,follow`), the essay draft, and The Melancholy Tavern draft. The
facts agreed. The linking did not, and most of it **cannot be fixed yet
because the targets are not published**.

Done on 30 November, because the target was already live:

- The Melancholy Tavern now links the crawl, on the George & Vulture sentence.

**Superseded.** The date is wrong, the essay publishes on 1 December, and
the block is wrong too: settled later the same day as an `.also` block in the
crawl's own tokens, not a companion one. Markup and CSS are in "The layout
guard now scans crawls/ too" below. The block beneath is kept only to show
what was replaced; do not paste it.

**Held until the essay publishes (Wed 2 Dec).** Add a companion block at the
foot of `crawls/dickens-london.html`, in the same commit as the crawl's
restored essay paragraph:

```html
    <div class="companion">
      <b>Companions</b>
      <p><a href="/blog/what-the-dickens-did-he-drink-and-where.html">What the Dickens Did He Drink, and Where?</a><br />The long version of this walk, with the quotations and what was cut for want of a source.</p>
    </div>
```

**Held until The Melancholy Tavern publishes.** Two more, both in the same
commit as that promote:

1. A second entry in the crawl's block, which is the `.also` block below,
   not a companion one:

```html
      <p><a href="/blog/the-melancholy-tavern.html">The Melancholy Tavern</a><br />Dickens never names the tavern where Scrooge eats, and the City has been pointing at one for a century and a half.</p>
```

2. The essay's own companion block gains the Tavern. Paul, 30 November: Ball
   Court is the natural hook, because the essay already covers the George &
   Vulture in the next alley. This is the entry the step 3 ledger
   above uses; paste it from there.

```html
      <p><a href="/blog/the-melancholy-tavern.html">The Melancholy Tavern</a><br />Simpson&rsquo;s in Ball Court is a few yards from the George &amp; Vulture, and is the usual candidate for Scrooge&rsquo;s melancholy tavern. The case for it is thinner than the walk suggests.</p>
```

**Optional, offered and not taken yet.** A line under the crawl's George &
Vulture stop saying Simpson's is a few yards away in Ball Court and is the
usual candidate for Scrooge's tavern, linking the Tavern piece. It sends the
walk there without adding a stop. Also held until that piece is live.

**Note on the guard, superseded the same day.** It said the guard does not
scan `crawls/`. It does now, by default, and the next section is the fix. What
still holds: rule 3 reads only a block whose class it knows, so an `.also`
block on the crawl creates no obligation either way, and the essays must link
back because a reader needs the route, not because a guard will say so.

Consistency fixes made the same day across all three pages: the pubs are now
spelled as their own signs and our catalogue have them, **George & Vulture**
and **Lamb & Flag**, everywhere; Matz wrote two books, so the essay says
"books"; the essay's Pickwick line no longer has the Nag's Head tapping the
cask, because the advert proves only the advertising and Pickwick (1836-37)
predates Wrexham (1858); the Tavern's George & Vulture line now says "a named
connection rather than a guessed one", so it cannot be read as a claim that
Dickens drank there; and the crawl has lost "The walk no longer starts at the
George and Vulture", which described an edit rather than the walk.

## The layout guard now scans crawls/ too, 30 November 2026

`check-editorial-layout.mjs` defaulted to `blog` and skipped subdirectories, so
rule 3 never saw a crawl. Its own line, "outside this directory", was silently
excusing every link between the two. It now defaults to `blog crawls`, takes
any number of directories, and refuses a directory that does not exist rather
than scanning nothing and reporting success. Failure count is unchanged at ten,
and no crawl page is implicated.

**Proved rather than assumed.** A companion block was put on the Dickens crawl
pointing at `blog/hot-beer.html`, a published page that does not link back. The
guard went from ten failures to eleven and named it. Reverted; the crawl file is
byte-identical to HEAD.

**What that means for Wednesday, and it is not cosmetic.** Rule 3 counts only
links inside a block whose class it reads, and it only checks a target it can
see. Two consequences:

1. While the essay sits in `blog/drafts/`, the guard cannot see it, so a crawl
   block pointing at it raises nothing. The moment the essay moves into `blog/`,
   the link becomes checkable.
2. **The essay links the crawl from an ordinary paragraph, not from a companion
   block**, so that link does not count for reciprocity. The essay's two
   companion blocks hold Hogarth and Purl ahoy! and nothing else.

So on Wednesday, adding the crawl's companion block **will fail rule 3** unless
the same commit also gives the essay a companion entry pointing back.

**SUPERSEDED the same evening: no block on the crawl at all.** Paul, after the
final read: restoring the held paragraph and adding the block both point at the
essay, so pick one, and the paragraph does more work. So on 1 December the
crawl gets the restored paragraph and nothing else. **Do not add the `.also`
block or its CSS**, and the Tavern entry planned for that block is dropped too,
because the Tavern already links the crawl from its George & Vulture sentence.
Everything below is kept only to show what was decided and then dropped.

**Superseded. Was: use an `also` block on the crawl, not a companion one.**
Paul: the crawl is a sideways pointer, the same relationship Golden Hind has
with the Crossing the Pond hub, and the essay already links the crawl in prose,
where it does more work than a third card would. Rule 3 does not read `also`,
so no reciprocity is required and none is faked.

**But the crawl cannot borrow the blog's `also` styling, which neither of us
spotted until it was checked.** `crawls/dickens-london.html` does not load
`pintpress-feature.css` at all. It is a self-contained dark page, `--bg
#0d1117` with white text and its own 37-rule style block and its own component
vocabulary: `.stop`, `.warn`, `.open-app`, `.stops`. A `.companion` or `.also`
block dropped in would render as bare unstyled text, and the blog's paper-and-
amber treatment would look alien on it even if it did load. So the rule has to
be written in the crawl's own tokens. Add to its `<style>` block, modelled on
`.warn` but using `--muted` for the label because this is not a warning:

```css
    .also { margin: 36px 0 0; padding: 20px 22px; background: var(--card);
      border: 1px solid var(--border); border-radius: 12px; }
    .also b { display: block; font-size: 0.72rem; font-weight: 800;
      letter-spacing: 2px; text-transform: uppercase; color: var(--muted);
      margin-bottom: 10px; }
    .also p:last-child { margin-bottom: 0; }
```

and the block itself before `<footer>`, with the second entry added on the day
The Melancholy Tavern lands:

```html
    <div class="also">
      <b>You may also be interested in</b>
      <p><a href="/blog/what-the-dickens-did-he-drink-and-where.html">What the Dickens Did He Drink, and Where?</a><br />The long version of this walk, with the quotations and what was cut for want of a source.</p>
    </div>
```

**Keep the essay's crawl link, which is prose and therefore unguarded.** It is
the sentence beginning "If you want to walk them", near the foot of the essay.
Nothing checks it: rule 3 reads only blocks whose class it knows, so if that
sentence is ever cut the crawl loses its route back and no guard will say a
word. Paul, 30 November, on accepting that trade: keep it.



## Two trims to the Calvert's factbox, done 30 November 2026

Raised the afternoon the piece went out as not urgent, then called for the
same evening. Both done.

1. The last sentence lost "so this piece does not claim to settle it",
   which was the piece talking about itself. It now ends "The plate gives
   us four letters and a plank", which already does that work.
2. The heading lost its signpost: "What the catalogue says, and why it
   matters" is now "What the catalogue says".

Worth keeping in mind for the next factbox: the same two habits, a label
that explains why the box is there and a closing sentence that stands back
from the argument, are easy to write and read as hedging.

## Share meta carries characters, not entity names, 30 November 2026

A pasted link to Calvert's Best showed its title as `Calvert&rsquo;s
Best`. The `og:` and `twitter:` tags are read by link-preview scrapers
rather than by a browser's HTML parser, and at least one of them does not
decode a named entity, so the name shows where the apostrophe should be.

Thirty-one files carried one in a share title, description or image alt:
twenty-one blog pages, six crawls and four drafts. All now carry the
character. Only `&amp;`, `&lt;`, `&gt;` and `&quot;` are left as names,
because HTML syntax needs them, and `&amp;` is the one that actually
occurs. **Article bodies were not touched**: inside the page the entities
go through a parser and are correct, and the `&mdash;` in a `<title>`
stays, which is the standing exception to the no-em-dash rule.

`promote-draft.mjs` now refuses a draft whose share meta carries one, and
names the tag and the entity. Tomorrow's three are clean, so it will not
fire on them. The gap it does not close is a hand edit to a page that is
already live, which nothing checks.

## Golden Hind, reviewed and one line fixed, 30 November 2026

**Done.** The Big Book factbox claimed more than it showed. It ended "So he
remembered buying it, and the print record holds no copy before 1974", but
the only source for the book being in that Boots is Acitelli, and the B&B
check the same afternoon established there is nothing from McAuliffe himself
on record saying it. B&B's "has frequently cited" is their own summary inside
a quotation from their BEER article, with no quote behind it. So the box now
reads, on Paul's wording, "Acitelli has him picking up Dave Line's The Big
Book of Brewing in that same Boots, and concedes the problem in his own
footnote: Amateur Winemaker published it in 1974, and McAuliffe left Scotland
in 1968", and ends on the dates. The label is "The Big Book of Brewing"
rather than "The book he remembered buying", which carried the same claim.

**Also done, the same evening, on Paul's word.** Signpost and commentary
lines, each of which said what the facts on either side of it had already
said:

- "That is not an invented history. That is the actual one, picked up whole."
- "That is the whole apparatus."
- "And the reason that kit was on a Scottish shelf at all is a British budget
  three years earlier."
- "What followed is the reason there was anything on that shelf in Glasgow."
- "The dustbin is the detail that gives him away."
- "So he was not improvising."
- "Which brings the traffic round."

All seven went. Four were cut whole, three were cut from the head of a
paragraph so that it opens on the fact, which is the dustbin model.

**Three judgement calls inside those cuts, worth knowing about.**

1. "So he was not improvising" could not simply go, because the sentence
   after it begins "He was doing what a British beginner in 1966 was told
   to do", and the nearest preceding subject is Bravery's pocket guide, not
   McAuliffe. Cutting the signpost would have pointed the pronoun at the
   wrong man. It now reads "McAuliffe was doing what a British beginner...".
2. "That is the whole apparatus" was cut and the list after it kept, so the
   paragraph is now just "A kit off a shelf, a bin, a coal fire and a
   tasting panel of sailors." That list is itself a recap of the paragraph
   above it, where all four things already happen, so it may want to go too.
   Left standing because the cut asked for was the sentence.
3. "And the reason that kit was on a Scottish shelf at all is a British
   budget three years earlier" was the paragraph immediately before the
   heading "Why the kit was there to buy", so the heading now does the
   bridging the sentence was doing. Whole paragraph cut.

**Two things the cuts exposed, both then fixed on Paul's word.**

- With the heading at that point now "Sonoma", the back half of that section
  is Dave Line's book rather than Sonoma, and the bridge into it was "Which
  brings the traffic round", which is gone. The Line material may want a
  heading of its own. It has one now, "Beer Kits and Brewing", so three of
  the five headings name the concrete thing.
- "H. E. Bravery" opened two paragraphs three apart in full form. The second
  is a second mention and now reads "Bravery's pocket guide of 1965". The
  signpost had been hiding it.

**And the recap list went too.** Paul: it only repeats the paragraph above
it, so that paragraph ends on the sailors' verdict. So the whole of what was
"That is the whole apparatus. A kit off a shelf, a bin, a coal fire and a
tasting panel of sailors." is gone, in two passes, which is the pattern worth
noticing: the signpost and the recap it introduced were one fault, not two.

Two headings are abstract where the piece has something concrete to name:
"What the name already meant" wants to be "Nova Albion", and "The Brit Book
of Brewing" wants to be "Sonoma".

One hyphen: "his five year old son" should be "five-year-old" **unless Line
printed it unhyphenated**, in which case it stays as he had it. That is a
check against the 1980 text, not a style call.


## The hub, A Dickensian Christmas, built 30 November 2026

Paul made the card and asked for the hub built now with the real addresses,
accepting that three of the four links are 404 until tomorrow's pieces land.

**Built live but held off the index.** `blog/a-dickensian-christmas.html`
exists and is pushed, carrying `noindex, nofollow`. That is the-crossings
pattern exactly: a held hub pointing at pieces whose footers must not point
back yet, and it is also why the layout guard still reads ten, because rule 3
exempts a noindex page as a source. It is NOT in `blog/feed.xml` or
`sitemap.xml` yet, which is the difference between a held page and a live one.

**The reciprocity is already done**, tonight, so tomorrow needs none of it.
All four targets carry a hub entry in their companion blocks: `hot-beer.html`
live, and the three drafts, which means each of tomorrow's three lands already
pointing back. The hub links them as `part` blocks, which the guard reads.

**Tomorrow, after the Tavern and not before:**

1. Remove the `<meta name="robots" content="noindex, nofollow" />` line.
2. `node scripts/generate-sitemap.mjs` and add the feed entry, matching how
   the-crossings sits in both.
3. Run the layout guard. It should still say ten: the hub stops being exempt
   as a source, and all four back-links are already in place.

**What is in it, and what is not.** Father Christmas, the Dickens essay, the
Tavern and Purl ahoy!, in that order, plus the Dickens crawl in an `also`
block, which the guard does not read and which therefore creates no
obligation. Winter is not Christmas and The first Friday of Christmas are
left out: they are Christmas but not Dickensian, and the card says
Dickensian. If the hub is ever widened to the whole season it wants a
different name and two more entries.

## Two generated files, before or during the run, 30 November 2026

`generate-sitemap.mjs` was run to add the Oktoberfest hub and rewrote more than
the hub. `sitemap.xml` went from 1361 URLs to 1339 and was committed without
the diff being read, which is the mistake; the sitemap stays as it is, because
the same logic runs again in the publish chain and would drop the same pages
anyway. `_data/indexable-venues.json` and `ai/counts.json` are **left modified
and uncommitted**.

**The numbers reconcile, so nobody needs to work them out again.** Twenty four
venues out, the hub and `horse-and-groom-chelmsford` in, 1361 to 1339. One of
the twenty four had two entries in the indexable file, so that file lost 24
entries while unique slugs fell by 23 and the duplicate count went from 43 to
42. `venues_live` 8121 to 8126 and `beers` 63677 to 63690 are a normal
catalogue refresh. No surviving venue had a single field changed.

**The thing to decide first thing.** Tomorrow's run regenerates both files and
will fold tonight's changes into its own commit. So either commit the two
files before the run, or let the run take them and read its diff the same way.
Either is fine. Doing neither means tonight's drift arrives inside a publish
commit unexamined.

**Where the divergence investigation starts.** The indexable file carries
duplicate slugs and always has: 1315 entries for 1251 unique before, 1291 for
1228 after. A list that double counts forty odd venues is the first place to
look at a count that drifts away from the catalogue.

**And the habit that would have caught it.** After running generate-sitemap,
the first thing to check is the line count, not whether the thing you added is
in there.

## The hub takes the big tile, 1 December

Paul, 30 November: the hub should be on the shelf at /blog/ and should be the
big one, with Christmas, Dickens and the Tavern joining Hogarth on the four
mid-size.

**That layout falls out on its own, because the shelf has no sizes.** Tier in
`generate-blog-pages.mjs` is position and nothing else: index 0 is `t1`, 1 to 4
are `t2`, the rest `t3`. Cards are sorted newest first. So once the hub is the
newest card, the shelf reads hub, then the Tavern, Dickens, Father Christmas
and Calvert's, then everything else. Old Tom goes to `t3`. That is the cost and
it is the right one.

**Why it is not there already.** The shelf is built from cards, and the hub has
never been one. Crossing the Pond is the same: absent rather than excluded,
which is why neither hub appears. Nothing needs changing in the script.

**The trap, and it will look like a bug.** Four things carry 1 December: the
hub and the three pieces. `collectCards` sorts on `iso` alone, and equal dates
keep the order they were read, which is the order they sit in
`_data/blog-archive.json`. **So the hub has to be the first of those four in
that file**, or one of the pieces takes the big tile and which one is luck.

**Sequence, at the END of the day and not the start.** The hub cannot go on the
front page before the three are live, or the largest tile on the site points at
a page whose links are 404.

1. Publish the three, in order, with everything in the rule 3 ledger above.
2. Remove the hub's `noindex, nofollow` line.
3. `node scripts/generate-sitemap.mjs`, and add the feed entry, the way
   the-crossings sits in both. **Read the diff:** that script moved 693 lines
   last time it was run for one URL.
4. Put the hub's card into `_data/blog-archive.json` as the first of the four
   1 December entries:

```json
{"href":"a-dickensian-christmas.html","iso":"2026-12-01","html":"<li>\n        <a href=\"a-dickensian-christmas.html\" class=\"post\">\n          <div class=\"post-date essay\">1 December 2026 &middot; Series</div>\n          <div class=\"post-title\">A Dickensian Christmas</div>\n          <div class=\"post-excerpt\">Three pieces on what Dickens&rsquo;s London drank at Christmas, and one Wrexham cask that got a name of its own.</div>\n          <div class=\"post-read\">Read the series &rarr;</div>\n        </a>\n      </li>"}
```

5. `node scripts/build-blog-tiles.mjs` so the hub's cover has its 960, 480 and
   240 cuts, then `node scripts/generate-blog-pages.mjs`.
6. Check the shelf: the first tile should be `t1` and the hub. If a piece has
   it instead, the tie went the wrong way and the fix is the order of those
   four lines in the corpus, not the script.

## What the run actually did, 1 December 2026

Four commits, in this order. The guard read ten before the first and ten
after every one of them, which is the whole point of running it between
steps rather than at the end.

**`ed1122ad`, the two data files on their own.** `_data/indexable-venues.json`
and `ai/counts.json`, so the publish diffs hold only publishing. This is the
choice the previous section left open; the alternative was letting the run
swallow them.

**`c9b5566a`, Father Christmas.** Its Dickens entry stripped, the Father
Christmas entry added to Winter is not Christmas, `/r/xmas/` turned into a
redirect and dropped from `RELEASED`.

**`da246bd5`, the Dickens essay.** Calvert's second companion block and its
one-word prose link restored, `hot-beer.html` given its Dickens entry, the
crawl's held paragraph put back, and the Christmas pair restored: Father
Christmas's Dickens entry back and a Father Christmas entry added to the
essay. The pair was the open editorial call in the step 2 ledger and it was
taken. Guard stayed at ten because both halves went in together, which is the
thing that section warned about.

**`33ad1866`, The Melancholy Tavern.** The two Tavern entries added to the
essay and to Father Christmas in the same commit, as the step 3 ledger
required. No `.also` block on the crawl and no CSS, per the supersession.

**`eb666044`, the hub.** `noindex, nofollow` removed, sitemap regenerated,
feed item added, and the card put in as the first of the four 1 December
entries in `_data/blog-archive.json`. The shelf came out hub on `t1`, then
the Tavern, the essay, Father Christmas and Calvert's on `t2`, Old Tom to
`t3`. The tie went the right way because of the file order and nothing else.

**One stale number, found and fixed before the first promote.** All three
pieces carried a hub blurb reading "Four pieces on what Dickens's London
drank at Christmas". It was written when Purl ahoy! was a `part` block, and
the hub has carried three parts since Purl moved to `also`. All three now
read "Three pieces", matching the hub's own subtitle. Nothing checks a blurb
against the page it describes.

**The sitemap diff, read this time.** 1342 to 1341. In: the hub, and
`blog/page-4.html`, which came back because the archive now spans another
page. The rest is ordinary catalogue churn, six venue pages in and eight out,
none of it caused by the run. This is the check the previous section asked
for: compare the URL sets, not the line count, and not whether the new page
is in there.

**A live index test run against the edge mid-publish will say noindex.** The
hub was inspected at 00:16 and reported "'noindex' detected in 'robots' meta
tag", about a minute before the removal reached the edge. The served page
carries none now. Nothing was wrong; the test was simply earlier than the
cache. Worth knowing before it looks like a bug next time.

## The read-through, 1 December 2026

**One tic, five times, across all three pieces.** A phrase rating a source,
then a colon, then the quote. "Puts the case against it plainly" and "puts
the commercial logic of it plainly" in Father Christmas, fifty lines apart
and about two different men. "Is careful about it" and "is precise about the
standing of that identification" in the Dickens essay. "Has it flatly" in the
Tavern. None of them survived. A good quotation does not need a notice in
front of it saying so, and a quotation that needs one is not carrying its
weight.

**Two in the same family.** A quotation introduced as "a sentence that has
aged extremely well", and a claim restated after a colon when it reads as one
sentence without it.

**What a number implies.** "Twelve British brewing manuals, from Child in
1802 to Southby in 1885" reads as a census, and twelve is nowhere near every
British brewing manual of those years. It is now "We searched twelve", here
and in the hub blurb, which is true whether twelve was a defined set or a
dozen we could get hold of. The draft was already cleansed, so the list
itself is gone; if the set mattered it needed recording at the time.

**A flag withdrawn on reading the markup.** The Dickens essay closes "There
is no need to invent stories about these places to justify the reverence",
which looks like a sermon until you find Matz's own blockquote four screens
above it: "there is no need to invent stories about it to justify their
reverence". It is his words handed back, and "Matz had it in 1921" points
straight at them. Check what a line is echoing before calling it filler.

## Quoting from the secondary source, 1 December 2026

**Four quotations had drifted, and three of them drifted the same way.**
Matz and the transcriptions flatten Dickens's and Forster's dashes into
commas, and a parenthesis set in dashes is not the same sentence once it is
sitting in commas inside our quotation marks. The Carol has "Bob, turning up
his cuffs--as if, poor fellow, they were capable of being made more
shabby--compounded some hot mixture"; Forster has "a public-house in
Parliament Street,--which is still there, though altered,--at the corner".
Both were on the page as continuous commas. The fix in each case is to quote
only the continuous fragment and put the parenthesis in our own words.

The fourth is plainer: *Little Dorrit* has "if he goes into the George and
writes a letter" in the middle of Maggy's run-on, lower case and unquoted,
and we had printed Matz's version, capitalised, with 'George' in quotes and
a full stop. Quoting a novel from a book about the novel is how that happens.

**Check what the book actually ends on.** Three descriptions said *A
Christmas Carol* "ends on a bowl of smoking bishop". It ends on "God bless
Us, Every One!". The bishop is its last drink, which is the available claim
and the stronger one anyway.

**Two numbers went because nothing outside this site carries them.** Cardiff
1909 and Colchester 1922, both in the workhouse section, both unsourced. A
search returns only our own page for either. With both gone the "sixty years"
spanning them had nothing to stand on, so the paragraph went too. If the
Colchester Gazette for late December 1922 turns up the vote on Findmypast,
it can go back with its reference.

## The workhouse paragraph, rebuilt 1 December 2026

Cardiff 1909 and Colchester 1922 were cut because nothing outside this site
carried them. What replaced them, and where each piece of it actually came
from, so nobody has to walk this again:

**Colchester, 1856.** One meat dinner a week and half a pint of beer a day
added to the diet of the aged and infirm. VCH Essex ix, *the Borough of
Colchester* (1994), 'Parish government and poor relief', pp. 279-284. Its
note 71 on that passage cites the *Essex Journal* xxvi pt 2, pp. 34 and 36,
NOT the guardians' minutes; the minute books are cited for the section as a
whole. So the claim we can make is that the VCH has it. The same page gives
Colchester's Christmas as plum pudding, with no beer in the list.

**Halifax, 1891.** Verified first hand against the scan, not a transcription:
*Truth* vol. 30 (Jul-Dec 1891), p. 1158, on the Internet Archive as
`truth3018unse`; the running heads around the item read Dec. 3, 1891. The
exact wording is "the inmates of the Workhouse are to be deprived of their
customary allowance of beer this Christmas", after "an appeal by the Ladies'
Temperance Society". Worth noting that the blog we found it through had it as
"denied their customary supply" - deprived/denied, allowance/supply. The same
drift as the Dickens quotations, in a source we were about to cite.

**Skipton, 1891.** *Yorkshire Post and Leeds Intelligencer*, 7 December 1891,
p. 8, BNA article BL/0000687/18911207/195; the same report in the *Lancaster
Gazette*, 9 December 1891, p. 2, BL/0000488/18911209/005. Read as free BNA
search snippets only, no page image, so the piece says "reported". T.
Parkinson moved that the guardians "most respectfully decline to receive any
gifts of intoxicating drinks"; W. Crabtree's amendment to accept them carried
11 to 10. The blog's version had the motion as the master refusing offers,
had it "thrown out", and had Peden carrying it as a publican. Peden only
seconded, and the 1891 report does not give his trade. His trade comes from
two other papers: the *Craven Herald* of 4 October 1889, which calls him landlord
of the Black Horse Hotel, and the *Burnley Express* of 1 April 1893, which lists
"William N. Peden, innkeeper". So the sentence on the page carries one fact from
the 1891 report and one from those two, and the page does not pretend the Yorkshire
Post supplied the Black Horse.

**The trail started at** In Their Own Write (intheirownwriteblog.wordpress.com),
Christmas category, which is not cited on the page because every point is now
cited to its own paper.
