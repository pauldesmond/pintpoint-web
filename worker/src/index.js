/**
 * pintpoint-pubs — Cloudflare Worker
 *
 * Serves dynamic venue pages at /pubs/<slug> by proxying to the
 * `venue-page` Supabase edge function, and canonicalises /about
 * to /about-pintpoint.html so the conventional /about path resolves
 * for AI crawlers without creating a duplicate-content page.
 *
 * - /pubs/             → pass through to origin (static index.html for now)
 * - /pubs/index.html   → pass through to origin
 * - /pubs/<slug>       → render via Supabase edge function
 * - /pubs/<slug>.html  → redirect to /pubs/<slug> (canonical, clean URL)
 * - /photos/<file>     → venue photo proxied from Supabase Storage (long edge TTL)
 * - /blog/<slug>       → 301 redirect to /blog/<slug>.html (canonical w/ extension)
 * - /blog/<slug>/      → 301 redirect to /blog/<slug>.html
 * - /blog/<slug>.html  → pass through to origin
 * - /blog/...other...  → pass through (drafts, images, the index)
 * - /about, /about/    → 301 redirect to /about-pintpoint.html
 * - /about/<anything>  → 301 redirect to /about-pintpoint.html
 * - /netfax/starter-pack*.json → origin JSON, plus X-Robots-Tag: noindex
 * - everything else    → pass through to origin
 */

const SUPABASE_FN = 'https://rvokskoevmcekkgiglpa.supabase.co/functions/v1/venue-page';
const CRAWL_FN = 'https://rvokskoevmcekkgiglpa.supabase.co/functions/v1/crawl-page';
const BEER_FN = 'https://rvokskoevmcekkgiglpa.supabase.co/functions/v1/beer-page';

// Beer slugs minted with an HTML entity still in the name, 26 Oct – 1 Dec 2026.
// add-beer-from-url scraped Untappd's page without decoding entities, so a
// straight apostrophe arrived as `&#039;` and slugify's `&` → "and" rule turned
// "Scrooge's Revenge" into "scroogeand-039-s-revenge". The function was fixed and
// redeployed on 1 December and the five rows were rewritten to their canonical
// slugs the same day; these 301s exist only for anything that linked or crawled
// the old form in that window. The slug no longer resolves in the database, so
// without the map the old URL is a hard 404. Delete once the logs show no hits.
const LEGACY_BEER_SLUGS = {
  'mauldons-scroogeand-039-s-revenge': 'mauldons-scrooges-revenge',
  'cairngorm-brewery-co-santaand-039-s-sledgehammer': 'cairngorm-brewery-co-santas-sledgehammer',
  'westerham-brewery-company-ltd-fortnumand-039-s-christmas-ale': 'westerham-brewery-company-ltd-fortnums-christmas-ale',
  'court-avenue-brewing-company-fezziwigand-039-s-fruitcake-ale': 'court-avenue-brewing-company-fezziwigs-fruitcake-ale',
  'saltrock-brewing-fezziwigand-039-s-festive-ale': 'saltrock-brewing-fezziwigs-festive-ale',
};

// Beer slugs minted before slugify learned about curly apostrophes.
// The class held the straight 0x27 twice, so U+2019 fell through to the
// catch-all and became a hyphen: Bell’s Brewery slugged as bell-s-brewery.
// 177 rows were stored that way and were rewritten to canonical on
// 1 December 2026. One more, Aurellia’s Golden Age, keeps its legacy slug
// because the canonical one is already held by a second Untappd listing of
// the same beer, so it is deliberately absent from this map.
// TRANSITIONAL, with the matching fallback in beer-page's resolver: delete
// both once the logs show these are no longer requested.
const LEGACY_APOSTROPHE_BEER_SLUGS = {
  '4t-s-brewery-ltd-hop-monster': '4ts-brewery-ltd-hop-monster',
  '903-brewers-dragon-s-blood': '903-brewers-dragons-blood',
  'adnams-ain-t-nothin-but-blues-craft-lager': 'adnams-aint-nothin-but-blues-craft-lager',
  'anagram-brewery-don-t-forget-to-disco': 'anagram-brewery-dont-forget-to-disco',
  'angry-chair-brewing-super-rad-2025-dave-s-barleywine': 'angry-chair-brewing-super-rad-2025-daves-barleywine',
  'aurellia-s-bottle-shop-and-brewhouse-lagerhaus-oktoberfest': 'aurellias-bottle-shop-and-brewhouse-lagerhaus-oktoberfest',
  'aurellia-s-bottle-shop-and-brewhouse-oktoberfest': 'aurellias-bottle-shop-and-brewhouse-oktoberfest',
  'aurellia-s-bottle-shop-and-brewhouse-texas-fog': 'aurellias-bottle-shop-and-brewhouse-texas-fog',
  'azvex-brewing-company-moore-s-law': 'azvex-brewing-company-moores-law',
  'baa-baa-brewhouse-shepherd-s-delight': 'baa-baa-brewhouse-shepherds-delight',
  'baileson-brewing-co-jake-don-t-play': 'baileson-brewing-co-jake-dont-play',
  'balfour-winery-jake-s-lager': 'balfour-winery-jakes-lager',
  'bam-brasserie-fish-moi-l-ipa': 'bam-brasserie-fish-moi-lipa',
  'barneys-beer-stone-s-throw': 'barneys-beer-stones-throw',
  'barsham-brewery-pilgrim-s-pale-ale': 'barsham-brewery-pilgrims-pale-ale',
  'batemans-brewery-st-george-s-glory': 'batemans-brewery-st-georges-glory',
  'beer-d-brewing-company-kittens-and-canoes': 'beerd-brewing-company-kittens-and-canoes',
  'bell-s-brewery-bells-two-hearted-2026': 'bells-brewery-bells-two-hearted-2026',
  'bell-s-brewery-christmas-ale': 'bells-brewery-christmas-ale',
  'bell-s-brewery-cold-hearted-ipa': 'bells-brewery-cold-hearted-ipa',
  'bell-s-brewery-flyover-light-lager': 'bells-brewery-flyover-light-lager',
  'bell-s-brewery-hopslam-ale-2026': 'bells-brewery-hopslam-ale-2026',
  'bell-s-brewery-lager-for-the-lakes': 'bells-brewery-lager-for-the-lakes',
  'bell-s-brewery-oberon-2026': 'bells-brewery-oberon-2026',
  'bell-s-brewery-octoberfest-beer': 'bells-brewery-octoberfest-beer',
  'bert-s-brewing-axe-and-needle-collab-w-lumberbeard': 'berts-brewing-axe-and-needle-collab-w-lumberbeard',
  'bert-s-brewing-bell-bottom-boogie-guava': 'berts-brewing-bell-bottom-boogie-guava',
  'bert-s-brewing-blushing-bandit': 'berts-brewing-blushing-bandit',
  'bert-s-brewing-burnin-embers': 'berts-brewing-burnin-embers',
  'bert-s-brewing-czech-style-dark-lager-collab-w-prost-brewing-co': 'berts-brewing-czech-style-dark-lager-collab-w-prost-brewing-co',
  'bert-s-brewing-dark-mexican-style-lager': 'berts-brewing-dark-mexican-style-lager',
  'bert-s-brewing-greetings-from-garden-city': 'berts-brewing-greetings-from-garden-city',
  'bert-s-brewing-here-there-and-everywhere': 'berts-brewing-here-there-and-everywhere',
  'bert-s-brewing-japanese-lager': 'berts-brewing-japanese-lager',
  'bert-s-brewing-oktoberfest': 'berts-brewing-oktoberfest',
  'bert-s-brewing-pacific-coast-hopway': 'berts-brewing-pacific-coast-hopway',
  'bert-s-brewing-pure-imagination': 'berts-brewing-pure-imagination',
  'bert-s-brewing-rag-top': 'berts-brewing-rag-top',
  'bert-s-brewing-st-berts': 'berts-brewing-st-berts',
  'big-dog-s-brewing-company-twisted-tail-peach-and-tangerine': 'big-dogs-brewing-company-twisted-tail-peach-and-tangerine',
  'big-time-brewing-company-dillan-s-daily-ipa': 'big-time-brewing-company-dillans-daily-ipa',
  'big-trip-in-a-world-full-of-donald-s-be-a-dolly': 'big-trip-in-a-world-full-of-donalds-be-a-dolly',
  'bill-s-brewing-co-electric-squeeze': 'bills-brewing-co-electric-squeeze',
  'bill-s-brewing-co-honey-drip-brown-ale': 'bills-brewing-co-honey-drip-brown-ale',
  'bj-s-restaurant-and-brewhouse-hard-root-beer': 'bjs-restaurant-and-brewhouse-hard-root-beer',
  'black-iris-brewery-i-m-the-hoperator': 'black-iris-brewery-im-the-hoperator',
  'blake-s-hard-cider-co-american-apple': 'blakes-hard-cider-co-american-apple',
  'blake-s-hard-cider-co-blue-raspberry': 'blakes-hard-cider-co-blue-raspberry',
  'blandy-s-madeira-malmsey-5-years-old': 'blandys-madeira-malmsey-5-years-old',
  'blasty-bough-brewing-company-mrs-fezziwig-s-imperial-amber': 'blasty-bough-brewing-company-mrs-fezziwigs-imperial-amber',
  'blue-owl-brewing-bob-s-cold-one': 'blue-owl-brewing-bobs-cold-one',
  'boerenerf-lambic-ado-2024-bottle': 'boerenerf-lambicado-2024-bottle',
  'boomtown-brewery-tropic-like-it-s-hot': 'boomtown-brewery-tropic-like-its-hot',
  'boundary-brewing-don-t-smile': 'boundary-brewing-dont-smile',
  'brasserie-castelain-ch-ti-triple': 'brasserie-castelain-chti-triple',
  'brau-brothers-brewing-company-moo-joos-s-more': 'brau-brothers-brewing-company-moo-joos-smore',
  'brentwood-brewing-company-santa-s-sack': 'brentwood-brewing-company-santas-sack',
  'brewhouse-and-kitchen-cardiff-nation-s-favourite-tropical-ipa': 'brewhouse-and-kitchen-cardiff-nations-favourite-tropical-ipa',
  'brewhouse-and-kitchen-portsmouth-henry-s-rock-ipa': 'brewhouse-and-kitchen-portsmouth-henrys-rock-ipa',
  'brewmaster-by-dundalk-bay-brewery-and-distillery-aunty-lena-s': 'brewmaster-by-dundalk-bay-brewery-and-distillery-aunty-lenas',
  'brick-by-brick-raudon-plyt-alaus-dirbtuv-s-bocmano-sai-bosun-s-moustache': 'brick-by-brick-raudon-plyt-alaus-dirbtuv-s-bocmano-sai-bosuns-moustache',
  'brouwerij-kees-kees-barrel-project-2026-barley-wine-aged-in-jack-daniel-s-barrels': 'brouwerij-kees-kees-barrel-project-2026-barley-wine-aged-in-jack-daniels-barrels',
  'camba-bavaria-murphie-s-red': 'camba-bavaria-murphies-red',
  'camba-bavaria-murphie-s-red-limited-edition-februar-2026': 'camba-bavaria-murphies-red-limited-edition-februar-2026',
  'cassels-brewing-co-winston-s-good-boy-lager': 'cassels-brewing-co-winstons-good-boy-lager',
  'cellarmaker-brewing-company-it-s-a-dry-wheat': 'cellarmaker-brewing-company-its-a-dry-wheat',
  'crich-brew-co-let-s-cola-borate-nitro': 'crich-brew-co-lets-cola-borate-nitro',
  'czig-meister-brewing-company-lawman-s-sweet-justice': 'czig-meister-brewing-company-lawmans-sweet-justice',
  'dartmoor-brewery-wistman-s-cider': 'dartmoor-brewery-wistmans-cider',
  'dee-ciders-richard-s-dry': 'dee-ciders-richards-dry',
  'delphic-brewing-company-it-s-a-pub-not-a-post-office': 'delphic-brewing-company-its-a-pub-not-a-post-office',
  'devil-s-purse-brewing-co-surfmans-check-esb': 'devils-purse-brewing-co-surfmans-check-esb',
  'dion-st-paul-slager': 'dion-st-paulslager',
  'drake-s-brewing-company-amber': 'drakes-brewing-company-amber',
  'eagle-brewery-young-s-mixed': 'eagle-brewery-youngs-mixed',
  'el-rancho-brewing-company-pedro-s-pilsner': 'el-rancho-brewing-company-pedros-pilsner',
  'elgood-s-brewery-mocha-porter': 'elgoods-brewery-mocha-porter',
  'elgood-s-brewery-new-world-session': 'elgoods-brewery-new-world-session',
  'elgood-s-brewery-poltergeist': 'elgoods-brewery-poltergeist',
  'elgood-s-brewery-two-dogs-subliminal-citra': 'elgoods-brewery-two-dogs-subliminal-citra',
  'evil-twin-brewing-nyc-i-see-you-re-drinking-west-coast-ipa-is-that-cause-you-think-you-re-old-cause-you-re-not-you-could-be-drinking-hazies-if-you-wanted-to': 'evil-twin-brewing-nyc-i-see-youre-drinking-west-coast-ipa-is-that-cause-you-think-youre-old-cause-youre-not-you-could-be-drinking-hazies-if-you-wanted-to',
  'evil-twin-brewing-nyc-it-took-me-like-three-weeks-to-finish-the-dry-hopping-on-this-ipa-it-s-probably-the-best-ipa-i-ve-ever-done': 'evil-twin-brewing-nyc-it-took-me-like-three-weeks-to-finish-the-dry-hopping-on-this-ipa-its-probably-the-best-ipa-ive-ever-done',
  'evolution-craft-brewing-company-mcgillin-s-holiday-ale': 'evolution-craft-brewing-company-mcgillins-holiday-ale',
  'fat-head-s-brewery-head-hunter': 'fat-heads-brewery-head-hunter',
  'fidens-brewing-co-lily-with-egger-s-lily': 'fidens-brewing-co-lily-with-eggers-lily',
  'fidens-brewing-co-lily-with-egger-s-lily-with-peach-and-mango': 'fidens-brewing-co-lily-with-eggers-lily-with-peach-and-mango',
  'firebrick-brewery-winder-s-ale': 'firebrick-brewery-winders-ale',
  'fj-derholmarnas-bryggeri-it-s-a-bird': 'fj-derholmarnas-bryggeri-its-a-bird',
  'foothills-brewing-people-s-porter': 'foothills-brewing-peoples-porter',
  'fullers-griffin-brewery-fuller-s-and-friends-rebirth': 'fullers-griffin-brewery-fullers-and-friends-rebirth',
  'goldies-bar-goldie-s-lager': 'goldies-bar-goldies-lager',
  'good-word-brewing-and-public-house-if-there-s-life-on-mars-they-re-hiding': 'good-word-brewing-and-public-house-if-theres-life-on-mars-theyre-hiding',
  'goose-island-beer-co-bourbon-county-brand-angel-s-envy-2-year-cask-finish-stout-2023': 'goose-island-beer-co-bourbon-county-brand-angels-envy-2-year-cask-finish-stout-2023',
  'granite-brewery-ronnie-s-lager': 'granite-brewery-ronnies-lager',
  'great-heights-brewing-company-waxie-s-dargle': 'great-heights-brewing-company-waxies-dargle',
  'hill-farmstead-brewery-works-of-love-monk-s-cafe': 'hill-farmstead-brewery-works-of-love-monks-cafe',
  'horus-aged-ales-exquisite-blend-three-roman-s-shoes-are-in-focus': 'horus-aged-ales-exquisite-blend-three-romans-shoes-are-in-focus',
  'howling-hops-franklin-s-porter': 'howling-hops-franklins-porter',
  'humblebee-meadery-it-s-business-time': 'humblebee-meadery-its-business-time',
  'inverness-brewing-there-s-always-one': 'inverness-brewing-theres-always-one',
  'jack-daniel-s-beverage-co-old-no-7': 'jack-daniels-beverage-co-old-no-7',
  'jack-s-abby-craft-lagers-modern-ipa': 'jacks-abby-craft-lagers-modern-ipa',
  'jack-s-abby-craft-lagers-munich-fest-bier': 'jacks-abby-craft-lagers-munich-fest-bier',
  'jack-s-abby-craft-lagers-shipping-out-of-boston': 'jacks-abby-craft-lagers-shipping-out-of-boston',
  'jackie-o-s-brewery-endolith-2023': 'jackie-os-brewery-endolith-2023',
  'jackie-o-s-brewery-firefly-amber': 'jackie-os-brewery-firefly-amber',
  'jackie-o-s-brewery-mystic-mama': 'jackie-os-brewery-mystic-mama',
  'jackie-o-s-brewery-unglaciated': 'jackie-os-brewery-unglaciated',
  'john-smith-s-magnet': 'john-smiths-magnet',
  'kindred-spirit-brewing-original-paul-s-porter-o-p-p': 'kindred-spirit-brewing-original-pauls-porter-o-p-p',
  'la-bi-re-des-hauts-de-li-zey-l-immortel': 'la-bi-re-des-hauts-de-li-zey-limmortel',
  'la-velo-brewery-de-bruyne-s-fav': 'la-velo-brewery-de-bruynes-fav',
  'lady-luck-brewery-dracula-s-western-movie': 'lady-luck-brewery-draculas-western-movie',
  'lakewood-brewing-co-stub-s-texas-pils': 'lakewood-brewing-co-stubs-texas-pils',
  'lawson-s-finest-liquids-hopzilla': 'lawsons-finest-liquids-hopzilla',
  'lawson-s-finest-liquids-scrag-mountain-pils': 'lawsons-finest-liquids-scrag-mountain-pils',
  'lawson-s-finest-liquids-sip-of-sunshine': 'lawsons-finest-liquids-sip-of-sunshine',
  'lo-c-raison-l-intense-cidre-pur-jus': 'lo-c-raison-lintense-cidre-pur-jus',
  'los-angeles-ale-works-i-can-t-believe-it-s-not-lager': 'los-angeles-ale-works-i-cant-believe-its-not-lager',
  'los-angeles-ale-works-peach-n-on-a-party': 'los-angeles-ale-works-peachn-on-a-party',
  'lost-cause-brewing-co-it-s-a-shoe-cake': 'lost-cause-brewing-co-its-a-shoe-cake',
  'marshall-wharf-brewing-co-d-wiesn': 'marshall-wharf-brewing-co-dwiesn',
  'max-lager-s-wood-fired-grill-and-brewery-atomic-dragon': 'max-lagers-wood-fired-grill-and-brewery-atomic-dragon',
  'max-lager-s-wood-fired-grill-and-brewery-indominus': 'max-lagers-wood-fired-grill-and-brewery-indominus',
  'max-lager-s-wood-fired-grill-and-brewery-max-black-dark-czech-lager': 'max-lagers-wood-fired-grill-and-brewery-max-black-dark-czech-lager',
  'max-lager-s-wood-fired-grill-and-brewery-max-red': 'max-lagers-wood-fired-grill-and-brewery-max-red',
  'max-lager-s-wood-fired-grill-and-brewery-proclivity-pilsner': 'max-lagers-wood-fired-grill-and-brewery-proclivity-pilsner',
  'max-lager-s-wood-fired-grill-and-brewery-resurgens-rye-strong-ale': 'max-lagers-wood-fired-grill-and-brewery-resurgens-rye-strong-ale',
  'max-lager-s-wood-fired-grill-and-brewery-terminus-hazy': 'max-lagers-wood-fired-grill-and-brewery-terminus-hazy',
  'meantime-brewing-company-choc-o-clock': 'meantime-brewing-company-choc-oclock',
  'monkish-brewing-co-still-tipa-in': 'monkish-brewing-co-still-tipain',
  'moogbrew-wigmore-s-wake-up': 'moogbrew-wigmores-wake-up',
  'mother-earth-brewing-company-project-x-odin-s-ally': 'mother-earth-brewing-company-project-x-odins-ally',
  'nocterra-brewing-co-carfagna-s-bocce-beer': 'nocterra-brewing-co-carfagnas-bocce-beer',
  'nofo-brew-co-cowboy-s-payday': 'nofo-brew-co-cowboys-payday',
  'o-fallon-brewery-pumpkin-beer': 'ofallon-brewery-pumpkin-beer',
  'oharas-brewery-o-hara-s-irish-stout-nitro': 'oharas-brewery-oharas-irish-stout-nitro',
  'oiver-s-vintage-fine-cider-i-stoke-red-season-2024': 'oivers-vintage-fine-cider-i-stoke-red-season-2024',
  'omnipollo-steve-s-axe': 'omnipollo-steves-axe',
  'paradise-creek-brewery-webb-s-slough-brew': 'paradise-creek-brewery-webbs-slough-brew',
  'plan-b-brewery-wave-s-tales-henry-every': 'plan-b-brewery-waves-tales-henry-every',
  'pryes-brewing-company-kieran-s-house-pilsner': 'pryes-brewing-company-kierans-house-pilsner',
  'samuel-smith-alcohol-free-sam-s-brown-ale': 'samuel-smith-alcohol-free-sams-brown-ale',
  'schell-s-brewery-1919-draft-root-beer': 'schells-brewery-1919-draft-root-beer',
  'schell-s-brewery-lake-escape': 'schells-brewery-lake-escape',
  'schell-s-brewery-lyons-lager': 'schells-brewery-lyons-lager',
  'schell-s-brewery-oktoberfest': 'schells-brewery-oktoberfest',
  'schramm-s-mead-red-agnes-batch-6': 'schramms-mead-red-agnes-batch-6',
  'sea-legs-brewing-co-mind-s-eye': 'sea-legs-brewing-co-minds-eye',
  'seek-beer-co-bock-s-festbier': 'seek-beer-co-bocks-festbier',
  'shoe-tree-brewing-company-rancho-s-rye-ipa': 'shoe-tree-brewing-company-ranchos-rye-ipa',
  'short-s-brewing-company-locals-light': 'shorts-brewing-company-locals-light',
  'signature-brew-pilot-radio-graham-s-60': 'signature-brew-pilot-radio-grahams-60',
  'silhill-brewery-villan-s-super-star': 'silhill-brewery-villans-super-star',
  'singhbr-u-g-stopftes-pils': 'singhbr-u-gstopftes-pils',
  'soapbox-brewing-co-lucky-s-japanese-style-rice-lager': 'soapbox-brewing-co-luckys-japanese-style-rice-lager',
  'soapbox-brewing-co-lucky-s-lager': 'soapbox-brewing-co-luckys-lager',
  'st-peter-s-brewery-co-organic-pale-ale': 'st-peters-brewery-co-organic-pale-ale',
  'sting-cider-ltd-tuck-s-tipple': 'sting-cider-ltd-tucks-tipple',
  'sundbytunet-o-connor-s-red-ale': 'sundbytunet-oconnors-red-ale',
  'taproom-beer-company-dragon-s-bramble': 'taproom-beer-company-dragons-bramble',
  'tartarus-beers-dracula-s-daughter': 'tartarus-beers-draculas-daughter',
  'the-chiltern-brewery-three-hundreds-300-s-dark-old-ale': 'the-chiltern-brewery-three-hundreds-300s-dark-old-ale',
  'the-lost-abbey-devotion-monk-s-caf': 'the-lost-abbey-devotion-monks-caf',
  'three-brothers-brewing-co-terry-s-tropical-adventure': 'three-brothers-brewing-co-terrys-tropical-adventure',
  'three-tigers-brewing-company-wies-n-oktoberfest': 'three-tigers-brewing-company-wiesn-oktoberfest',
  'thur-bryghus-hops-don-t-lie': 'thur-bryghus-hops-dont-lie',
  'tortugo-brewing-company-annie-s-hard-shell-tzer-mango': 'tortugo-brewing-company-annies-hard-shell-tzer-mango',
  'tring-brewery-co-tinkerer-s-tipple': 'tring-brewery-co-tinkerers-tipple',
  'truth-hurts-brewing-jen-and-berry-s': 'truth-hurts-brewing-jen-and-berrys',
  'twisted-wheel-brew-co-i-m-sorry-did-i-roll-my-eyes-out-loud': 'twisted-wheel-brew-co-im-sorry-did-i-roll-my-eyes-out-loud',
  'varvar-brew-d-rye-2026': 'varvar-brew-drye-2026',
  'velka-morava-proper-grail-26': 'velka-morava-proper-grail26',
  'wantsum-brewery-indy-s-golden-ale': 'wantsum-brewery-indys-golden-ale',
  'we-are-wolf-brewing-it-s-proper-pale': 'we-are-wolf-brewing-its-proper-pale',
  'wiper-and-true-third-time-s-a-charm': 'wiper-and-true-third-times-a-charm',
  'witch-s-hat-brewing-co-after-x-mas-x-mas-ale-2016': 'witchs-hat-brewing-co-after-x-mas-x-mas-ale-2016',
};
const OG_BEER_FN = 'https://rvokskoevmcekkgiglpa.supabase.co/functions/v1/og-beer';
const OG_VENUE_FN = 'https://rvokskoevmcekkgiglpa.supabase.co/functions/v1/og-venue';
const COLLECTIONS_FN = 'https://rvokskoevmcekkgiglpa.supabase.co/functions/v1/collections-page';
const ABOUT_CANONICAL = 'https://pintpoint.co.uk/about-pintpoint.html';

// Venue photos live in the public Supabase Storage bucket. Serving them
// to the web straight from storage.supabase.co bills Storage egress on
// every fetch with no edge cache in front — the 28 Aug 2026 spike
// (114 MB Storage in one day) was bots crawling venue pages and pulling
// each embedded photo from the bucket. /photos/<file> proxies the bucket
// through this Worker so repeat fetches hit the colo cache instead.
// Photos are effectively immutable once uploaded (enrichment replaces
// the file under a NEW name), so the TTL is long.
// A cache key is the URL, and a URL carries whatever a sharer pasted. A link
// posted on X arrives as ?s=20&t=<id>, a newsletter link as ?utm_source=...,
// a Facebook one as ?fbclid=... None of those change a single byte of the
// response, but each one is a different cache key, so each is a full miss:
// a fresh render billed to us, and on the two map routes a billed Google
// Static Maps call with it. The photos route already stripped the query for
// exactly this reason; nothing else did.
//
// This is a deny-list rather than an allow-list on purpose. An allow-list
// (keep only the params we read) caches better, but the day someone adds a
// route parameter and forgets to list it, two different responses silently
// share one key and the wrong page gets served. A deny-list fails the other
// way: an unknown tracking parameter costs a cache miss, which is only money.
const TRACKING_PARAMS = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id',
  'gclid', 'gbraid', 'wbraid', 'fbclid', 'msclkid', 'twclid', 'yclid', 'ttclid',
  'igshid', 'mc_cid', 'mc_eid', 'ref_src', 'ref_url', '_branch_match_id',
  's', 't', // X's share links: ?s=20&t=<share id>
]);

// The query parameters this worker actually reads. Anything named here is
// kept even if it collides with a tracking name above, so adding a route
// parameter can never quietly make two responses share a cache key. Keep it
// in step with url.searchParams.get() calls below.
const MEANINGFUL_PARAMS = new Set(['trading', 'gone', 'year', 'area']);

// Build the cache key: drop tracking parameters, keep the rest, and sort
// them, so ?year=1962&area=3 and ?area=3&year=1962 are one entry rather
// than two renders of the same map.
function cacheKeyFor(request) {
  const u = new URL(request.url);
  if (!u.search) return new Request(u.toString(), { method: 'GET' });
  const keep = [...u.searchParams.entries()]
    .filter(([k]) => MEANINGFUL_PARAMS.has(k) || !TRACKING_PARAMS.has(k))
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  u.search = '';
  for (const [k, v] of keep) u.searchParams.append(k, v);
  return new Request(u.toString(), { method: 'GET' });
}

const STORAGE_PHOTOS = 'https://rvokskoevmcekkgiglpa.supabase.co/storage/v1/object/public/venue-photos/';
const PHOTO_CACHE_CONTROL = 'public, max-age=604800, s-maxage=2592000, immutable';

// Bump this to invalidate the Worker's edge cache (e.g. after changing
// the edge function's rendering or slug-resolution logic).
const CACHE_VERSION = 'v16'; // v16 2026-11-18: venue pages now show tap history from the database, so every v15 render is the pre-fix one

// Per-route cache version — bump ONLY the routes whose rendering / data
// changed, so we don't cold-rehydrate the whole fleet (photos in particular
// — see [[feedback_no_cache_key_bumps_under_egress_pressure]]). Falls
// back to CACHE_VERSION when a route hasn't declared its own.
const COLLECTIONS_CACHE_VERSION = 'v74'; // v74 2026-12-29: the generic "The site today" line comes off ghost cards. It is a claim about the photograph and it was printed whatever the photograph held: 149 cards across nine published collections carried it, and on the books page alone six of those pictures are undated older photographs of the pub itself, lit and trading, with the line underneath telling the reader this is what stands there now. The successor and Demolished lines stay, because those are facts about the site rather than captions of the frame; every other ghost card falls back to its closure, "Closed 2022", or "Closed" where the year is unsourced. Renderer change with no row change, so none of the nine affected collections can clear itself. // v73 2026-12-24: the Open in Google Maps link is built from the venues the page plots instead of searching the collection's own title. The old href was /maps/search/<title>/@<centre>,10z: the centre was honest, the search was not, and on Fuller's Graveyard it answered with burial grounds. No Google URL plots an arbitrary set of points and 30 of that collection's pubs are demolished, so the link now opens the ground the collection covers, centred on the pubs and zoomed to their spread. Renderer change with no row change, and the href appears twice on every collection page. // v72 2026-12-24: three collection-card renderer fixes. A Then-only card now prints its sourced closing year, which it dropped even when closed_down_set_by passed the gate, so Whistle & Flute, Bison & Bird and Cock & Bull showed no year here while their venue pages did. A Now photo now prints now_credit, so Bolton credits Ewan Munro as the seven Then-photo cards already did, as plain text rather than a nested anchor that would have closed the card's own link early. And fullers-graveyard joins INTRO_REVIEWED so its intro renders. Renderer change with no row change, which is what this constant is for: no collection can clear itself. Output moves on any collection holding a Then-only ghost with a sourced year or a Now photo with a credit. // v71 2026-12-24: three display-only fixes on the collections page. london-historic-breweries prints its stored brewery names without the "Brewery: " prefix, the ghost-pin legend renders only when a collection actually has lost pubs, and a region with a blank name no longer emits an empty <h2> and its hairline. Renderer change with no row change, so no collection can clear itself: six published collections have zero lost pubs and lose the legend, and london-historic-breweries is the only one with a blank region name. PR #45. // v70 2026-12-24: the postscript box takes the page's own link rule, teal and underlined, visited and unvisited alike. Its links had no colour rule at all and fell through to the user agent defaults, which measure 2.01:1 unvisited and 1.72:1 visited against the card ground where AA wants 4.5:1. Renderer change with no row change, which is what this constant is for, and the seven collections carrying a postscript cannot clear themselves. // v69 2026-12-23: the Screenshots link comes out of the collection page's own navigation. The site-wide sweep earlier today changed 146 static HTML files and reported the link gone; it was not, because collections-page and venue-page render their own navigation in TypeScript and no .html grep could see them. Output changes on every collection page. // v68 2026-12-23: a closing year prints only when closed_down_set_by names who decided it. Paul ruled on 17 December that an unsourced year shows nothing, and the display half was never built on any surface, so collection pages were publishing years from rows whose own evidence field says the label is not evidence of closure. Renderer change and the output moves for every collection holding a closed pub on an unsourced year, which no row update would clear, so the key has to move. // v67 2026-12-23: a collection may write one line per card saying why that pub is in it, as a notes map in the regions JSON keyed on venue id. Collection-specific on purpose: "nearest held pub to the old Star Brewery site" is true inside London's Historic Breweries and nowhere else, so it cannot live on the venue, where it would become a claim on the pub page and the share card too. Renderer change, so the version moves; but the OUTPUT changes for exactly one collection, because every other row has no notes and an empty map renders what it rendered before. The one row that gains them also gains a new updated_at, which is the other half of the key, so the page clears itself. // v66 2026-12-15: a collection counts its source's entries only when it declares a source total. Keying on book_1973_entry alone meant any collection holding a venue that happens to be in the 1973 guide counted only those venues: Davy's Wine Bars read '2 still trading, 0 lost' over thirty members, and would have labelled the other twenty-eight 'Since the book' for a book it never cites. The 1973 collection declares 183 and is unchanged at 65 and 118. Changes the bytes of any collection page in the list layout. // v65 2026-12-15: seventeen comments were shipping inside the renderer's own template, one of them a working note naming a person, quoting them and disclosing a disability on every collection page. All seventeen moved into the TypeScript. The render is byte-identical apart from the comments, which was the argument for holding the version, and it is the wrong argument here: the cached copy differs in exactly the respect that made the fix worth making, so holding it would have left the name served until somebody purged every page by hand. NOTE: v62 was this same class of bug, found in an HTML comment, fixed on 14 December. The CSS comments were missed that day. A sweep for this is not one file and one syntax. // v64 2026-12-14: edinburgh-pubs-for-a-pint added to the renderer's INTRO_REVIEWED allowlist, so a collection that had an intro stored and rendering nowhere now prints it. Renderer change, no row change, which is exactly what this constant is for. // v63 2026-12-14: the same move, made this time on the branch the LIVE renderer is actually deployed from. v62 was bumped against the move on hotfix/tap-loader-source, which is NOT what serves collection pages, so the v62 key cached the old markup and the key has to move again to clear it. // v62 2026-12-14: a working note that had shipped as an HTML comment inside the renderer's template literal, naming a person, moved out into a TypeScript comment. Changes the bytes of every collection page. // v61 2026-12-09: the renderer's escaping moved into one shared module, so an apostrophe in a pub name now prints as an entity and the structured data is escaped against a closing script tag. Changes the bytes of every collection page. // v60 2026-12-08: renderer changes on 7 and 8 December (former-names suppression, Gow's) shipped without a bump and needed hand purges — this constant is the 'remember to bump' kind, and a test now holds it to the renderer. v59 2026-12-05: POI labels off on the collection map. v58 2026-12-05: count-free map alt text, book entry numbers on cards, one status per card, closing invitation. v27 2026-12-04: map alt text counts what is actually pinned and says 'pubs and bars'. v26 2026-11-19: the key now carries the row's own updated_at, so this constant is only for renderer changes
// /crawl/<id>/map.png. Bump this when a crawl's STOPS change, not just when
// the renderer does: the cache key cannot carry the row's own version without
// a database read on every request, which is the cost this whole file exists
// to avoid. v1 2026-12-02: first cut, and the Ripper crawl went 6 stops to 9.
const CRAWL_MAP_VERSION = 'v2'; // v2 2026-12-05: POI labels off

// Google's own POI labels compete with our pins: Dishoom, Osteria Angelina and
// Duck & Waffle were all captioned on a map whose whole subject is other pubs.
// Labels only, not the features, so locality names (BARBICAN, BLACKFRIARS),
// street names, the river and the tube roundels survive and still orient it.
// ONE definition, shared by the collection map and the crawl map: two copies of
// a style string is two things to change and one to forget.
const POI_LABELS_OFF = 'style=feature:poi%7Celement:labels%7Cvisibility:off';

// HOW A COLLECTION PAGE GETS CLEARED, AND WHY THIS EXISTS.
//
// The page is edge-cached for a day and the key used to be the constant
// above and nothing else. That welded two unrelated things together: "the
// renderer changed" and "somebody edited a collection" both came out as
// "deploy the worker". In the 36 hours to 19 November 2026 this file took
// eight deploys and five of them were a bump and nothing else. Paul, that
// morning: "why do we have to wrangler each change? we never used to do
// this and we had to do it 10 times in 24 hours?"
//
// So the key is now `<constant>-<row updated_at>`. An edit moves updated_at,
// which moves the key, which clears that one page inside the minute below
// and touches no other. The constant stays for the case it was actually for:
// a change to the renderer, which no row's timestamp knows about.
//
// WHICH DEPENDED ON SOMETHING THAT WAS NOT TRUE WHEN THIS SHIPPED, and now is.
// There was no trigger on public.collections, so updated_at did NOT move on its
// own: an UPDATE setting the title to its own value left it where it had been
// through three earlier edits. Every writer had to set updated_at itself, and
// one that forgot left its edit behind a day of cache with nothing to show that
// anything was wrong, which is what happened across a run of edits to
// thurrock-1972 on 4 December 2026.
//
// collections_set_updated_at (before update, for each row) was applied on
// 4 December 2026 and a no-op write now moves the timestamp by itself. A page
// clears about a minute after an edit: the TTL below, not a purge. Writers no
// longer need to set updated_at, and one that still does is harmless, since the
// trigger overwrites it with now() and every caller was already passing now().
//
// Note the knock-on: collections-page keys its static map image on the same
// timestamp, so each edit also costs one Static Map render.
//
// The lookup is nine slugs and nine timestamps, edge-cached for a minute, so
// the steady-state cost is at most one small PostgREST read a minute across
// the whole zone rather than one per page view. If it fails the map comes
// back empty, the key falls back to the constant alone, and the page serves
// exactly as it did before: degraded to the old behaviour, never broken.
const COLLECTION_VERSIONS_TTL = 60;
const COLLECTION_VERSIONS_KEY = 'https://pintpoint.co.uk/__internal/collection-versions';

async function collectionVersions(env, ctx) {
  const cache = caches.default;
  const key = new Request(COLLECTION_VERSIONS_KEY, { method: 'GET' });
  const hit = await cache.match(key);
  if (hit) {
    try { return await hit.json(); } catch { /* fall through and re-read */ }
  }
  try {
    const postgrest = 'https://rvokskoevmcekkgiglpa.supabase.co/rest/v1';
    const resp = await fetch(`${postgrest}/collections?select=slug,updated_at`, {
      headers: { 'apikey': env.SUPABASE_SERVICE_ROLE_KEY, 'Authorization': `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
    });
    if (!resp.ok) return {};
    const rows = await resp.json();
    const map = {};
    for (const r of rows) {
      if (!r?.slug) continue;
      map[r.slug] = String(r.updated_at ?? '').replace(/[^0-9]/g, '').slice(0, 14) || '0';
    }
    ctx.waitUntil(cache.put(key, new Response(JSON.stringify(map), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': `public, max-age=${COLLECTION_VERSIONS_TTL}`,
      },
    })));
    return map;
  } catch {
    return {};
  }
}

// Fallback Cache-Control if the upstream edge function doesn't set one.
// In practice the edge function sets a per-page-type value (short for
// live tap lists, long for ghosts etc.) — this is belt-and-braces.
// s-maxage 3600 → 86400 on 2026-08-17 (crawler-tax fix): tap data moves
// at daily cron cadence, so a 1h edge TTL bought freshness nobody used
// while every bot recrawl cycle longer than 1h re-invoked Supabase.
const DEFAULT_CACHE_CONTROL = 'public, max-age=600, s-maxage=86400, stale-while-revalidate=86400';

// Crawler-tax fix (2026-08-17): 404s and 301s were never edge-cached, so
// every bot revisit of a junk sitemap URL or legacy bare slug re-invoked
// the edge function (multi-second render + PostgREST reads) to recompute
// the same answer. Cache them in the colo like any other response.
// 404s get a shorter TTL than 301s: a 404 can turn into a 200 when a
// venue/beer is added, a permanent redirect basically never changes.
const NOT_FOUND_CACHE_CONTROL = 'public, max-age=300, s-maxage=3600';
const REDIRECT_CACHE_CONTROL = 'public, max-age=3600, s-maxage=86400';

// Build a cacheable 404, store it against the request's cache key, and
// return it. `label` keeps the per-route body text ("Venue not found").
function cacheable404(ctx, cache, cacheKey, label, version) {
  const resp = new Response(label, {
    status: 404,
    // Callers that validate a stored copy by version (the collections branch)
    // must be able to validate their 404s too, or every miss re-asks upstream
    // and the negative cache does nothing.
    headers: version
      ? { 'Cache-Control': NOT_FOUND_CACHE_CONTROL, 'X-Cache-Version': version }
      : { 'Cache-Control': NOT_FOUND_CACHE_CONTROL },
  });
  ctx.waitUntil(cache.put(cacheKey, resp.clone()));
  return resp;
}

// Build a cacheable 301, store it, and return it.
function cacheable301(ctx, cache, cacheKey, location, version) {
  const resp = new Response(null, {
    status: 301,
    headers: version
      ? { 'Location': location, 'Cache-Control': REDIRECT_CACHE_CONTROL, 'X-Cache-Version': version }
      : { 'Location': location, 'Cache-Control': REDIRECT_CACHE_CONTROL },
  });
  ctx.waitUntil(cache.put(cacheKey, resp.clone()));
  return resp;
}

// A share card costs a Supabase render of about 170 KB, and it exists to be
// drawn under a link somebody posts. On 27-28 December 2026 image crawlers
// took 182 of the 204 MB of cards served in a day, nearly all of them new
// renders, which was most of the Functions egress on the bill.
//
// So a crawler gets the site's static card unless the real one is already
// cached. Anything that calls itself a bot counts as a crawler EXCEPT the ones
// named here: link previews, and the search engines that send readers. A new
// crawler is therefore cheap by default. A new preview service needs adding.
const STATIC_SHARE_CARD = 'https://pintpoint.co.uk/share-card.jpg';
// (?<!cu): Cubot is an Android phone maker, not a crawler.
const CRAWLER_UA = /(?<!cu)bot(?![a-z])|crawl|spider|slurp|scrap/i;
const REAL_CARD_UA = /facebookexternalhit|facebot|twitterbot|whatsapp|slackbot|slack-imgproxy|discordbot|telegrambot|linkedinbot|pinterest|redditbot|skypeuripreview|bluesky|cardyb|mastodon|iframely|embedly|googlebot|bingbot|applebot|duckduckbot/i;

function getsStaticShareCard(request) {
  const ua = request.headers.get('User-Agent') || '';
  return CRAWLER_UA.test(ua) && !REAL_CARD_UA.test(ua);
}

// Shared proxy for the OG share-image routes (/og/venue/, /og/beer/). Both
// render a PNG card via an edge function with identical cache/validate/proxy
// logic — only the path prefix and upstream fn differ. Kept as one function
// so a fix (e.g. the untappd_id-class invariants the edge fns share) can't be
// applied to one route and forgotten on the other.
async function serveOgImage(request, ctx, prefix, fnUrl) {
  let slug = new URL(request.url).pathname.slice(prefix.length);
  if (slug.endsWith('.png')) slug = slug.slice(0, -4);
  if (!slug || !/^[a-z0-9-]+$/i.test(slug)) {
    return new Response('Bad request', { status: 400 });
  }
  // THE KEY IS THE BARE URL, and the version rides on the stored response.
  //
  // It used to be the URL plus `?_cv=<version>`. Nothing was ever written at
  // the address a person types into "Purge by URL", so every hand purge of a
  // share card silently missed and the old picture sat behind s-maxage for a
  // day. Paul, 8 December 2026: "My purge of that exact URL didn't clear it
  // either, so check whether the worker adds anything to the cache key, the
  // way the photo CDN appends _cv=v1." It does, and this was it.
  //
  // Same fix the collections route took on 4 December, for the same reason
  // and in the same words: a bare-URL key is what a dashboard purge removes,
  // and a stored copy whose version no longer matches is ignored and
  // re-fetched, so a renderer bump still clears every card by itself.
  const cacheKey = cacheKeyFor(request);
  const ogCache = caches.default;
  const cached = await ogCache.match(cacheKey);
  if (cached && cached.headers.get('X-Cache-Version') === CACHE_VERSION) return cached;

  if (getsStaticShareCard(request)) {
    return new Response(null, {
      status: 302,
      headers: { 'Location': STATIC_SHARE_CARD, 'Cache-Control': 'private, no-store', 'X-Rendered-By': 'pintpoint-og-worker' },
    });
  }

  const upstream = new URL(fnUrl);
  upstream.searchParams.set('slug', slug);
  const resp = await fetch(upstream.toString(), { method: 'GET' });
  if (resp.status === 404) {
    // Was no-store — every bot revisit of a stale og URL re-invoked the
    // PNG renderer. Cache the miss (crawler-tax fix 2026-08-17).
    // The version goes with it. Now that the key is the bare URL and a
    // stored copy is validated by header, a 404 written without one fails
    // that check on every lookup and re-asks the renderer each time — the
    // crawler tax this negative cache exists to stop, reintroduced by the
    // fix above. cacheable404 warns about exactly this.
    return cacheable404(ctx, ogCache, cacheKey, 'Not found', CACHE_VERSION);
  }
  if (!resp.ok) return new Response('Upstream error', { status: 502 });
  const buf = await resp.arrayBuffer();
  const out = new Response(buf, {
    status: 200,
    headers: {
      // Forward the renderer's real type instead of hardcoding PNG: the
      // og functions are moving to JPEG output (2026-09-11 — the 827 KB
      // PNG cards were 92% of a directory crawler's egress). URLs keep
      // their .png shape; unfurlers honor the header, and changing the
      // URL would orphan every og link already crawled.
      'Content-Type': resp.headers.get('Content-Type') || 'image/png',
      'Cache-Control': resp.headers.get('Cache-Control') || 'public, max-age=600, s-maxage=86400',
      'X-Rendered-By': 'pintpoint-og-worker',
      // Carried so the bare-URL key above can still tell a current card from
      // one rendered before the last bump.
      'X-Cache-Version': CACHE_VERSION,
    },
  });
  ctx.waitUntil(ogCache.put(cacheKey, out.clone()));
  return out;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;

    // Netfax starter packs are feed lists the app downloads itself.
    // Fetch the origin JSON and return that body and status unchanged;
    // only the robots header is added. Requires the matching route in
    // wrangler.toml — this worker is not otherwise invoked for /netfax/.
    if (/^\/netfax\/starter-pack.*\.json$/.test(pathname)) {
      const upstream = await fetch(request);
      const headers = new Headers(upstream.headers);
      headers.set('X-Robots-Tag', 'noindex');
      return new Response(upstream.body, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers,
      });
    }

    // Canonicalise /about, /about/, and any /about/* path to the real
    // About page. GitHub Pages used to serve /about/index.html as a
    // meta-refresh with a 200 status, which reads to audit tools as a
    // duplicate page rather than a redirect. A true 301 from the edge
    // is the correct fix.
    if (pathname === '/about' || pathname === '/about/' || pathname.startsWith('/about/')) {
      return new Response(null, {
        status: 301,
        headers: {
          'Location': ABOUT_CANONICAL,
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }

    // /blog/<slug> (bare) → 301 → /blog/<slug>.html
    // GitHub Pages serves both forms with HTTP 200, which Bing flags as
    // duplicate content per Webmaster Guideline #6. Canonical tags + sitemap
    // already use .html as the canonical form; this enforces it at the edge.
    // Pass through: /blog/, /blog/index.html, /blog/<slug>.html, /blog/<dir>/...
    if (pathname.startsWith('/blog/')) {
      const tail = pathname.slice('/blog/'.length);
      // Unpublished drafts + working notes live under /blog/drafts/.
      // - HTML drafts: pass through to origin so the rendered post can be
      //   previewed at the live URL with real CSS/webfonts. Inject
      //   X-Robots-Tag: noindex,nofollow at the edge so search engines won't
      //   pick them up even if a draft's <meta> robots happens to be missing.
      // - Everything else under drafts/ (markdown notes, generator scripts,
      //   archive sub-dirs etc): hard-404 — robots.txt is advisory and we
      //   don't want working notes reachable by path-guessing.
      //
      // The bare directory used to 404 here too, to stop the draft list being
      // browsable. It is served now: /blog/drafts/* sits behind Cloudflare
      // Access, so the request only reaches this worker once the visitor has
      // authenticated, and the 404 was costing us the contents page rather
      // than hiding anything. Falls through to the .html branch below, which
      // Pages answers with index.html and which stamps noindex.
      if (tail === 'drafts' || tail === 'drafts/' || tail.startsWith('drafts/')) {
        if (tail.endsWith('.html') || tail === 'drafts' || tail === 'drafts/') {
          const upstream = await fetch(request);
          const headers = new Headers(upstream.headers);
          headers.set('X-Robots-Tag', 'noindex, nofollow');
          return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers });
        }
        // Bare draft slug (e.g. /blog/drafts/ghosts-of-baddow-brewery) or
        // trailing-slash form → 301 to the .html canonical. Same canonical-
        // ising logic as /blog/<slug>, applied here so a clean URL can be
        // shared with an external subject (brewery, venue) for preview
        // without exposing the .html suffix.
        const draftTail = tail.slice('drafts/'.length);
        const draftSlug = draftTail.endsWith('/') ? draftTail.slice(0, -1) : draftTail;
        if (/^[a-z0-9-]+$/.test(draftSlug)) {
          const canonical = new URL(url);
          canonical.pathname = `/blog/drafts/${draftSlug}.html`;
          return new Response(null, {
            status: 301,
            headers: {
              'Location': canonical.toString(),
              'Cache-Control': 'public, max-age=3600',
              'X-Robots-Tag': 'noindex, nofollow',
            },
          });
        }
        return new Response('Not found', { status: 404 });
      }
      // Bare single-segment slug (a-z 0-9 hyphens, no extension, no slash) → redirect
      if (/^[a-z0-9-]+$/.test(tail)) {
        const canonical = new URL(url);
        canonical.pathname = `/blog/${tail}.html`;
        return new Response(null, {
          status: 301,
          headers: {
            'Location': canonical.toString(),
            'Cache-Control': 'public, max-age=3600',
          },
        });
      }
      // Trailing slash on slug → strip + redirect (e.g. /blog/foo/ → /blog/foo.html)
      if (/^[a-z0-9-]+\/$/.test(tail)) {
        const slug = tail.slice(0, -1);
        const canonical = new URL(url);
        canonical.pathname = `/blog/${slug}.html`;
        return new Response(null, {
          status: 301,
          headers: {
            'Location': canonical.toString(),
            'Cache-Control': 'public, max-age=3600',
          },
        });
      }
      // Truncated .htm → 301 to .html. X / Twitter sometimes clips link
      // detection one char short of `.html`, so the canonical link in a
      // tweet preview can land as /blog/<slug>.htm and 404 on GH Pages.
      // Catch any /blog/<slug>.htm (where slug is the standard charset)
      // and forward to the .html canonical.
      if (/^[a-z0-9-]+\.htm$/.test(tail)) {
        const canonical = new URL(url);
        canonical.pathname = `/blog/${tail}l`;
        return new Response(null, {
          status: 301,
          headers: {
            'Location': canonical.toString(),
            'Cache-Control': 'public, max-age=3600',
          },
        });
      }
      // Everything else (.html files, drafts, images, the index) → origin
      return fetch(request);
    }

    // /photos/<file> → venue photo proxied from Supabase Storage with a
    // long edge TTL (see STORAGE_PHOTOS above). Accepts an optional
    // single "pending/" prefix — user submissions land there before
    // review and some venue.photo values point at it.
    if (pathname.startsWith('/photos/')) {
      const file = pathname.slice('/photos/'.length);
      // Allow the four canonical subfolders alongside top-level files.
      // pending/    → user-submitted photos awaiting admin approval
      // historical/ → ghost-venue archive photos ("Then" side of Then/Now)
      // streetview/ → cron-cached Street View fallbacks
      // discover/   → discover-places Google-photo mirror (1,116 objects;
      //               was missing here while the cdn Worker served it —
      //               the PR rork-pintpoint#15 review's asymmetry find)
      // Anything else must be a bare filename at bucket root.
      if (!/^(?:(?:pending|historical|streetview|discover)\/)?[A-Za-z0-9][A-Za-z0-9._-]*$/.test(file)) {
        return new Response('Bad request', { status: 400 });
      }
      // Bare-URL key, version on the stored response — see serveOgImage.
      // `?_cv=<version>` as part of the key meant nothing was ever written
      // at the address "Purge by URL" takes, so every hand purge of this
      // route silently missed.
      // The search string is still dropped: a photo is its path, and any
      // query on it is somebody's cache-buster, not a different object.
      const photoCacheUrl = new URL(request.url);
      photoCacheUrl.search = '';
      const photoCacheKey = new Request(photoCacheUrl.toString(), { method: 'GET' });
      const photoCache = caches.default;
      const cachedPhoto = await photoCache.match(photoCacheKey);
      if (cachedPhoto && cachedPhoto.headers.get('X-Cache-Version') === CACHE_VERSION) return cachedPhoto;

      const photoResp = await fetch(STORAGE_PHOTOS + file, { method: 'GET' });
      if (photoResp.status === 400 || photoResp.status === 404) {
        return cacheable404(ctx, photoCache, photoCacheKey, 'Not found', CACHE_VERSION);
      }
      if (!photoResp.ok) return new Response('Upstream error', { status: 502 });
      // MIME allow-list: the venue-photos bucket accepts user submissions
      // under pending/, so a submitter can put an SVG or HTML in there. If
      // we reflect that Storage Content-Type onto the apex origin, that
      // file executes as script in pintpoint.co.uk's origin (stored XSS).
      // Only serve raster image types, and always assert the fixed type
      // with nosniff so the browser cannot second-guess it.
      const upstreamType = (photoResp.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
      const ALLOWED_IMAGE_TYPES = { 'image/jpeg': 1, 'image/png': 1, 'image/webp': 1, 'image/gif': 1 };
      if (!ALLOWED_IMAGE_TYPES[upstreamType]) {
        return cacheable404(ctx, photoCache, photoCacheKey, 'Not an image', CACHE_VERSION);
      }
      const photoBuf = await photoResp.arrayBuffer();
      const photoOut = new Response(photoBuf, {
        status: 200,
        headers: {
          'Content-Type': upstreamType,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': PHOTO_CACHE_CONTROL,
          'X-Rendered-By': 'pintpoint-photo-worker',
          'X-Cache-Version': CACHE_VERSION,
        },
      });
      ctx.waitUntil(photoCache.put(photoCacheKey, photoOut.clone()));
      return photoOut;
    }

    // OG share-image routes — both proxy a PNG card from an edge function
    // (Satori + resvg-wasm server-side render). Shared logic in serveOgImage.
    if (pathname.startsWith('/og/venue/')) {
      return serveOgImage(request, ctx, '/og/venue/', OG_VENUE_FN);
    }
    if (pathname.startsWith('/og/beer/')) {
      return serveOgImage(request, ctx, '/og/beer/', OG_BEER_FN);
    }

    // /beers/<slug> → proxy to the beer-page edge function.
    // Mirrors the /pubs/<slug> + /crawl/<slug> pattern: canonical URL
    // shape is /beers/<slug> with no trailing slash and no .html, so
    // redirect any drift to the canonical form before proxying.
    if (pathname.startsWith('/beers/')) {
      let slug = pathname.slice('/beers/'.length);
      if (slug.endsWith('/')) slug = slug.slice(0, -1);
      if (slug.endsWith('.html')) {
        const canonical = new URL(url);
        canonical.pathname = `/beers/${slug.slice(0, -5)}`;
        return Response.redirect(canonical.toString(), 301);
      }
      if (!slug || !/^[a-z0-9-]+$/i.test(slug)) {
        return new Response('Beer not found', { status: 404 });
      }
      // A slug this site minted and has since rewritten — 301 to canonical
      // before the cache lookup, so the redirect costs no upstream fetch.
      const lower = slug.toLowerCase();
      const legacyBeerTarget = LEGACY_BEER_SLUGS[lower] ?? LEGACY_APOSTROPHE_BEER_SLUGS[lower];
      if (legacyBeerTarget) {
        const canonical = new URL(url);
        canonical.pathname = `/beers/${legacyBeerTarget}`;
        return Response.redirect(canonical.toString(), 301);
      }

      // Bare-URL key, version on the stored response — see serveOgImage.
      // `?_cv=<version>` as part of the key meant nothing was ever written
      // at the address "Purge by URL" takes, so every hand purge of this
      // route silently missed.
      const beerCacheKey = cacheKeyFor(request);
      const beerCache = caches.default;
      const cachedBeer = await beerCache.match(beerCacheKey);
      if (cachedBeer && cachedBeer.headers.get('X-Cache-Version') === CACHE_VERSION) return cachedBeer;

      const beerUpstream = new URL(BEER_FN);
      beerUpstream.searchParams.set('slug', slug);
      const beerResp = await fetch(beerUpstream.toString(), {
        method: 'GET',
        headers: { 'Accept': 'text/html' },
        cf: { cacheEverything: false },
      });
      if (beerResp.status === 404) return cacheable404(ctx, beerCache, beerCacheKey, 'Beer not found', CACHE_VERSION);
      if (!beerResp.ok) return new Response('Upstream error', { status: 502 });
      const beerBody = await beerResp.text();
      const beerCC = beerResp.headers.get('Cache-Control') || DEFAULT_CACHE_CONTROL;
      const resp = new Response(beerBody, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': beerCC,
          'X-Rendered-By': 'pintpoint-beers-worker',
          'X-Cache-Version': CACHE_VERSION,
        },
      });
      ctx.waitUntil(beerCache.put(beerCacheKey, resp.clone()));
      return resp;
    }

    // /collections/<slug>/map.png → server-side Static Map proxy.
    // Google Static Maps needs a key, which we DON'T want in the HTML
    // (referrer-restricted keys still cost Google API $, and any client-
    // visible key can be scraped). The Worker calls the API with a secret
    // key (env.GOOGLE_STATIC_MAPS_KEY) and edge-caches the PNG. Same
    // pattern as /photos/*.
    if (pathname.startsWith('/collections/') && pathname.endsWith('/map.png')) {
      const slug = pathname.slice('/collections/'.length, -'/map.png'.length);
      if (!/^[a-z0-9-]+$/i.test(slug)) return new Response('Bad request', { status: 400 });
      // ?trading=1 renders the same collection with only the venues still
      // open. The page's Still trading switch swaps the <img> between the two
      // URLs, which is how a static map follows a client-side filter. The
      // cache key is the full URL, so the two renders cache independently.
      const tradingOnly = url.searchParams.get('trading') === '1';
      // ?gone=1 is the mirror of ?trading=1, for the third position of the
      // All / Still trading / Gone control. Without it that control could
      // filter the cards and leave the map showing every pin, which is the
      // disagreement the comment above exists to prevent.
      const goneOnly = url.searchParams.get('gone') === '1';
      // ?year=1949 narrows to the pubs one of the collection's books named,
      // read from map_sections.years rather than from the line printed under
      // each pub: that line is written for a reader and may be reworded, and
      // a filter that parses it would break silently when somebody does.
      // Validated against the stored labels, so an invented year draws the
      // whole collection rather than an empty map.
      const yearParam = url.searchParams.get('year') || '';
      // ?area=N narrows the map to one of the collection's regions, so an
      // opened area can show its own pins instead of all ten areas at once.
      // Out of range or not a number means the whole collection.
      const areaParam = Number(url.searchParams.get('area'));
      const areaOnly = Number.isInteger(areaParam) && areaParam > 0 ? areaParam : 0;
      // Bare-URL key, version on the stored response — see serveOgImage.
      // The ?area= parameter stays in the key, because it genuinely selects a
      // different picture; only the synthetic ?_cv= is gone, and with it the
      // reason a hand purge of this map could never land.
      const mapCacheKey = cacheKeyFor(request);
      const mapCache = caches.default;
      const cached = await mapCache.match(mapCacheKey);
      if (cached && cached.headers.get('X-Cache-Version') === COLLECTIONS_CACHE_VERSION) return cached;

      // Pull venue coords for the collection from the DB via PostgREST
      // (service-role read). Same origin as edge functions.
      const postgrest = 'https://rvokskoevmcekkgiglpa.supabase.co/rest/v1';
      const colResp = await fetch(`${postgrest}/collections?slug=eq.${encodeURIComponent(slug)}&select=regions,map_sections&limit=1`, {
        headers: { 'apikey': env.SUPABASE_SERVICE_ROLE_KEY, 'Authorization': `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
      });
      if (colResp.status === 404) return cacheable404(ctx, mapCache, mapCacheKey, 'Map unavailable', COLLECTIONS_CACHE_VERSION);
      // A collection that does not exist comes back as 200 and an empty
      // array, and is caught by the !col?.regions test below. Anything else
      // non-OK is an upstream failure, so say so instead of printing a
      // gravestone over it for an hour.
      if (!colResp.ok) return new Response('Upstream error', { status: 502 });
      const cols = await colResp.json();
      const col = cols?.[0];
      if (!col?.regions) return cacheable404(ctx, mapCache, mapCacheKey, 'Collection not found', COLLECTIONS_CACHE_VERSION);
      const allRegions = col.regions || [];
      const yearEntry = yearParam && Array.isArray(col.map_sections?.years)
        ? col.map_sections.years.find((y) => y && y.label === yearParam)
        : null;
      const yearIds = yearEntry && Array.isArray(yearEntry.venue_ids)
        ? new Set(yearEntry.venue_ids) : null;
      const chosen = areaOnly > 0 && areaOnly <= allRegions.length
        ? [allRegions[areaOnly - 1]]
        : allRegions;
      const ids = chosen.flatMap((r) => r.venue_ids || []);
      if (ids.length === 0) return cacheable404(ctx, mapCache, mapCacheKey, 'No venues', COLLECTIONS_CACHE_VERSION);
      const inList = ids.map((s) => `"${s}"`).join(',');
      const vResp = await fetch(`${postgrest}/venues?id=in.(${encodeURIComponent(inList)})&select=id,latitude,longitude,map_pin,closed_down`, {
        headers: { 'apikey': env.SUPABASE_SERVICE_ROLE_KEY, 'Authorization': `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
      });
      if (vResp.status === 404) return cacheable404(ctx, mapCache, mapCacheKey, 'Venues fetch failed', COLLECTIONS_CACHE_VERSION);
      if (!vResp.ok) return new Response('Upstream error', { status: 502 });
      const venues = await vResp.json();
      // map_pin = false means the coordinates are a placeholder (a street
      // midpoint, where the source gives no house number). Listed on the page,
      // never placed on the map.
      const pins = venues.filter((v) => v.latitude != null && v.longitude != null && v.map_pin === true
        && (!tradingOnly || v.closed_down !== true)
        && (!goneOnly || v.closed_down === true)
        && (!yearIds || yearIds.has(v.id)));
      if (pins.length === 0) return cacheable404(ctx, mapCache, mapCacheKey, 'No pins', COLLECTIONS_CACHE_VERSION);

      // BANDED PINS, and why this is opt-in.
      //
      // Every collection map drew one purple until 28 December 2026. A
      // collection that wants its pins banded says so in map_sections.bands,
      // an array of { color, label } read positionally against regions: band
      // 0 styles region 0 and so on. A collection without it takes the old
      // single purple, which is why the other ten maps are untouched by this.
      //
      // The label is not decoration. Three hues alone would put the whole
      // legend on colour, which this file's own header says never to do, and
      // which the person who reads these maps cannot see. Static Maps gives
      // one character per marker, so each band carries its initial and the
      // colour is the second signal rather than the only one.
      //
      // Grouping is also what makes the map fit. One style per pin costs 43
      // characters and caps a map at 186; declaring the style once per band
      // and appending coordinates costs 20 each and lifts that to about 438
      // against the 8,192-character URL limit. Five decimal places rather
      // than six is worth 2 characters a pin and is 1.1m on the ground,
      // invisible at 800x400.
      // Bands are matched against allRegions, never against `chosen`.
      // `chosen` is already narrowed by ?area=N, so testing its length would
      // turn banding off on exactly the view that drills into one band, and
      // the gold fifteen would come back purple and unlabelled with nothing
      // reporting it. Caught in review before this shipped.
      //
      // A BAND MAY ALSO NAME ITS OWN PINS, and then the list is free.
      // Matching bands to regions positionally tied the map's colours to the
      // list's shape: three colours meant three regions, and nothing else.
      // A collection that groups its list by how many guides a pub appears in
      // has five groups and still wants three colours, because "which group
      // does this pub belong in" and "what colour is its pin" are different
      // questions about the same pub. So a band carrying venue_ids colours
      // exactly those pins and the regions are left alone. Without venue_ids
      // the positional rule stands, so every other collection is untouched.
      const rawBands = Array.isArray(col.map_sections?.bands) ? col.map_sections.bands : null;
      const bandsOwnPins = !!rawBands && rawBands.length > 0
        && rawBands.every((b) => Array.isArray(b.venue_ids));
      const bands = rawBands && (bandsOwnPins || rawBands.length === allRegions.length)
        ? rawBands : null;
      const coord = (v) => `${Number(v.latitude).toFixed(5)},${Number(v.longitude).toFixed(5)}`;
      const MAX_URL = 8000; // 8,192 with headroom for the key and encoding
      let omitted = 0;
      let fallback = '';
      let markers;
      if (bands) {
        // A venue can sit in more than one region, so first region wins and
        // the pin is drawn once. Gold is region 0 by construction, which is
        // what makes "gold beats purple" fall out rather than need a rule.
        const bandOf = new Map();
        const bandSource = bandsOwnPins ? bands : allRegions;
        bandSource.forEach((r, i) => (r.venue_ids || []).forEach((id) => {
          if (!bandOf.has(id)) bandOf.set(id, i);
        }));
        // THE FIRST BAND IS DRAWN FULL SIZE, THE REST A STEP SMALLER.
        //
        // On the combined view the fifteen six-book pins, the point of the
        // map, were buried under two hundred others. Reordering the URL does
        // not fix it: Static Maps paints by latitude, not URL order, so
        // building the markers back to front changed nothing on the rendered
        // image. Measured, not assumed.
        //
        // So the later bands shrink instead. `mid` is the only size below the
        // default that still draws a label -- `small` and `tiny` silently drop
        // it, which would leave teal and purple separated by colour alone.
        // They keep their letters, and the first band stands out by size as
        // well as by hue.
        //
        // Only when more than one band is on screen. A per-band view is not
        // competing with anything, so it draws full size.
        const build = (keep) => keep
          .map(({ band, group }, i) => {
            const size = keep.length > 1 && i > 0 ? 'size:mid|' : '';
            return `${size}color:0x${band.color}|label:${band.label}|${group.map(coord).join('|')}`;
          })
          .join('&markers=');
        let groups = bands
          .map((band, i) => ({ band, group: pins.filter((v) => bandOf.get(v.id) === i) }))
          .filter((g) => g.group.length > 0);
        markers = build(groups);
        if (markers.length > MAX_URL) {
          // Over budget, so draw the first band whole rather than truncate a
          // list silently. The page's caption carries what is not shown; a
          // static image cannot say so itself.
          omitted = groups.slice(1).reduce((n, g) => n + g.group.length, 0);
          fallback = 'first-band-only';
          groups = groups.slice(0, 1);
          markers = build(groups);
        }
      } else {
        markers = pins.map((v) => `color:0x9B59B6|${coord(v)}`).join('&markers=');
      }
      // A FIXED FRAME, when the collection asks for one.
      //
      // Static Maps auto-fits to the markers, which is right for a collection
      // whose pins sit together and wrong for one that spans a city. Three
      // pubs at Enfield, Barnet and Hounslow are enough to pull a London map
      // out to Luton and Chelmsford, and the middle, where almost every pin
      // is, collapses into an unreadable clump. A collection that knows its
      // own shape sets map_sections.frame and the outliers fall off the edge
      // instead, which the list and the per-band views still carry.
      const frame = bands && col.map_sections?.frame;
      const framing = frame?.center && frame?.zoom
        ? `&center=${encodeURIComponent(frame.center)}&zoom=${encodeURIComponent(String(frame.zoom))}`
        : '';
      const staticUrl = `https://maps.googleapis.com/maps/api/staticmap?size=800x400&scale=2&maptype=roadmap${framing}&${POI_LABELS_OFF}&markers=${markers}&key=${env.GOOGLE_STATIC_MAPS_KEY}`;
      const gResp = await fetch(staticUrl);
      // Google refusing us is never a missing page. A quota or key problem
      // cached as a 404 hides the real fault and keeps hiding it.
      if (!gResp.ok) return new Response('Upstream error', { status: 502 });
      const buf = await gResp.arrayBuffer();
      const out = new Response(buf, {
        status: 200,
        headers: {
          'Content-Type': 'image/png',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'public, max-age=604800, s-maxage=2592000, immutable',
          'X-Rendered-By': 'pintpoint-collection-map-worker',
          'X-Cache-Version': COLLECTIONS_CACHE_VERSION,
          // Observability for the fallback above: a map that quietly dropped
          // two thirds of its pins should be visible from a HEAD request.
          ...(fallback ? { 'X-Map-Fallback': fallback, 'X-Pins-Omitted': String(omitted) } : {}),
        },
      });
      ctx.waitUntil(mapCache.put(mapCacheKey, out.clone()));
      return out;
    }

    // /collections/<slug> → proxy to the collections-page edge function.
    // Curated Collections are editorial themed pub sets — long-arc reference
    // maps distinct from crawls (route/session) and watchlists (personal).
    // /r/<slug> — unlisted preview of a collection that is not published yet.
    //
    // Collections had no equivalent of /blog/drafts/: collections-page filters
    // `published_at IS NOT NULL`, so a draft 404s on its real URL and nobody,
    // including whoever has to approve it, could look at it. The only way to
    // see one was to publish it, which is the move we specifically don't make.
    //
    // Unlisted, not private — same bargain as the blog's drafts. Anyone who
    // guesses a slug can read it, so it carries X-Robots-Tag noindex,nofollow
    // and is never cached at the edge: a draft changes every few minutes while
    // it is being worked on, and a stale preview is worse than a slow one.
    if (pathname.startsWith('/r/')) {
      const rSlug = pathname.slice('/r/'.length).replace(/\/$/, '');
      // /r/ ALREADY HOSTS 16 static short-link pages (/r/xmas/, /r/esb/, ...)
      // served from the origin, and they were getting real traffic when this
      // branch was added. So this must never answer for a path that is not a
      // collection: anything the collections function does not know falls
      // through to the origin exactly as it did before.
      if (!rSlug || !/^[a-z0-9-]+$/i.test(rSlug)) {
        return fetch(request);
      }
      const rUpstream = new URL(COLLECTIONS_FN);
      rUpstream.searchParams.set('slug', rSlug);
      rUpstream.searchParams.set('preview', '1');
      const rResp = await fetch(rUpstream.toString(), {
        method: 'GET',
        headers: { 'Accept': 'text/html' },
        cf: { cacheEverything: false },
      });
      // Not a collection -> it is one of the static /r/ pages. Fall through.
      if (rResp.status === 404) return fetch(request);
      if (!rResp.ok) return fetch(request);
      // The preview is for a collection that is NOT published yet, as the
      // comment above says. Once it is published the two URLs serve the same
      // page, and the draft one is the wrong one to be reading or linking: it
      // is uncached, so it is slower, and it carries whatever the row says
      // right now rather than what the edge is serving everyone else. The
      // renderer tells us which state this is; send the reader to the real URL.
      if (rResp.headers.get('X-Collection-Published') === '1') {
        const live = new URL(url);
        live.pathname = `/collections/${rSlug}`;
        return Response.redirect(live.toString(), 301);
      }
      return new Response(await rResp.text(), {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow',
          'X-Rendered-By': 'pintpoint-collections-preview',
        },
      });
    }

    if (pathname.startsWith('/collections/')) {
      let slug = pathname.slice('/collections/'.length);
      if (slug.endsWith('/')) slug = slug.slice(0, -1);
      if (slug.endsWith('.html')) {
        const canonical = new URL(url);
        canonical.pathname = `/collections/${slug.slice(0, -5)}`;
        return Response.redirect(canonical.toString(), 301);
      }
      // An empty slug is the index of every collection, which is a static
      // file on Pages (collections/index.html). This worker used to answer it
      // with its own 404, so the collections had no listing anywhere on the
      // site and nothing but four blog posts linked to any of them.
      if (!slug) return fetch(request);
      if (!/^[a-z0-9-]+$/i.test(slug)) {
        return new Response('Collection not found', { status: 404 });
      }
      // Key on the renderer version AND the row's own updated_at, so an
      // editorial edit clears this page by itself. See collectionVersions.
      const colVersions = await collectionVersions(env, ctx);
      const colRowVersion = colVersions[slug] ?? '0';
      const colWantVersion = `${COLLECTIONS_CACHE_VERSION}-${colRowVersion}`;
      // THE KEY IS THE BARE URL, and the version rides on the stored response.
      //
      // It used to be the URL plus `?_cv=<version>`. That self-invalidated on an
      // editorial edit, which worked, but it also made the page impossible to
      // purge by hand: "Purge by URL" in the dashboard takes
      // /collections/<slug>, and no such key was ever written. Every manual
      // purge silently missed, and the page sat behind s-maxage for a day.
      //
      // Keeping the version in a header gets both. A bare-URL key is what a
      // dashboard purge removes, and a stored copy whose version no longer
      // matches is ignored and re-fetched, so an editorial edit still clears
      // the page by itself.
      //
      // NOT keyed on member venues' updated_at, though a stale pin is what sent
      // us looking. That column moves for reasons the page never shows (tap
      // lists, sightings, enrichment): on 4 Dec 2026 every one of the ten
      // collections had a member touched that day and 13 venues had moved
      // within the hour, so keying on it would leave these pages effectively
      // uncacheable.
      //
      // A venue edit no longer needs a hand purge. Since 5 Dec 2026 a database
      // trigger (venues_touch_collections) moves the collection row's own
      // updated_at when a column this page RENDERS changes, which moves
      // colRowVersion above and clears the page by itself. The trigger is gated
      // on that column list precisely so the churn described above, 248 of the
      // 665 venues in a collection touched in a day, does not reach this key.
      const colCacheKey = cacheKeyFor(request);
      const colCache = caches.default;
      const cachedCol = await colCache.match(colCacheKey);
      if (cachedCol && cachedCol.headers.get('X-Cache-Version') === colWantVersion) return cachedCol;

      const colUpstream = new URL(COLLECTIONS_FN);
      colUpstream.searchParams.set('slug', slug);
      const colResp2 = await fetch(colUpstream.toString(), {
        method: 'GET',
        headers: { 'Accept': 'text/html' },
        cf: { cacheEverything: false },
      });
      if (colResp2.status === 404) return cacheable404(ctx, colCache, colCacheKey, 'Collection not found', colWantVersion);
      if (!colResp2.ok) return new Response('Upstream error', { status: 502 });
      const colBody = await colResp2.text();
      const colCC = colResp2.headers.get('Cache-Control') || DEFAULT_CACHE_CONTROL;
      const resp = new Response(colBody, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': colCC,
          'X-Cache-Version': colWantVersion,
          'X-Rendered-By': 'pintpoint-collections-worker',
        },
      });
      ctx.waitUntil(colCache.put(colCacheKey, resp.clone()));
      return resp;
    }

    // /crawl/<id>/map.png → server-side Static Map proxy, same shape and the
    // same secret key as the collections one above. MUST stay above the
    // /crawl/ proxy below or that will swallow it.
    //
    // Drawn differently from a collection's, on purpose. A collection is a set
    // and gets loose markers; a crawl is an ORDER, so this draws the path
    // through the stops in position order and numbers them where it can.
    // Google's Static Maps takes a single character for a marker label, from
    // A-Z0-9, so numbering works up to nine stops and anything longer gets the
    // line alone rather than a confusing run of digits into letters.
    //
    // One colour for every marker, deliberately. Order is carried by the
    // numbers and the line, never by hue.
    if (pathname.startsWith('/crawl/') && pathname.endsWith('/map.png')) {
      const crawlId = pathname.slice('/crawl/'.length, -'/map.png'.length);
      if (!/^[a-z0-9-]+$/i.test(crawlId)) return new Response('Bad request', { status: 400 });
      // Bare-URL key, version on the stored response — see serveOgImage.
      const cmKey = cacheKeyFor(request);
      const cmCache = caches.default;
      const hit = await cmCache.match(cmKey);
      if (hit && hit.headers.get('X-Cache-Version') === CRAWL_MAP_VERSION) return hit;

      const postgrest = 'https://rvokskoevmcekkgiglpa.supabase.co/rest/v1';
      const sResp = await fetch(
        `${postgrest}/preset_crawl_stops?crawl_id=eq.${encodeURIComponent(crawlId)}` +
        '&select=position,venues(latitude,longitude,map_pin)&order=position.asc&limit=100',
        { headers: { 'apikey': env.SUPABASE_SERVICE_ROLE_KEY, 'Authorization': `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } },
      );
      if (sResp.status === 404) return cacheable404(ctx, cmCache, cmKey, 'Map unavailable', CRAWL_MAP_VERSION);
      // An empty crawl is caught by the pts.length test below.
      if (!sResp.ok) return new Response('Upstream error', { status: 502 });
      const rows = await sResp.json();
      const pts = (rows || [])
        .map((r) => r.venues)
        .filter((v) => v && v.latitude != null && v.longitude != null && v.map_pin === true)
        .map((v) => `${v.latitude},${v.longitude}`);
      if (pts.length === 0) return cacheable404(ctx, cmCache, cmKey, 'No pins', CRAWL_MAP_VERSION);

      const LINE = '0x9B59B6';
      const path = `path=color:${LINE}CC|weight:4|${pts.join('|')}`;
      const markers = pts.length <= 9
        ? pts.map((p, i) => `markers=color:${LINE}|label:${i + 1}|${p}`).join('&')
        : `markers=color:${LINE}|size:small|${pts.join('|')}`;
      // Same reason as the collection map: a crawl map that captions other
      // people's restaurants is advertising them over the route it exists to
      // draw. Labels only, so street names and the roundels still orient it.
      const staticUrl =
        `https://maps.googleapis.com/maps/api/staticmap?size=800x400&scale=2&maptype=roadmap` +
        `&${POI_LABELS_OFF}&${path}&${markers}&key=${env.GOOGLE_STATIC_MAPS_KEY}`;
      const gResp = await fetch(staticUrl);
      if (!gResp.ok) return new Response('Upstream error', { status: 502 });
      const out = new Response(await gResp.arrayBuffer(), {
        status: 200,
        headers: {
          'Content-Type': 'image/png',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'public, max-age=604800, s-maxage=2592000, immutable',
          'X-Rendered-By': 'pintpoint-crawl-map-worker',
          'X-Cache-Version': CRAWL_MAP_VERSION,
        },
      });
      ctx.waitUntil(cmCache.put(cmKey, out.clone()));
      return out;
    }

    // /crawl/<slug> → proxy to the crawl-page edge function
    if (pathname.startsWith('/crawl/')) {
      let slug = pathname.slice('/crawl/'.length);
      if (slug.endsWith('/')) slug = slug.slice(0, -1);
      if (slug.endsWith('.html')) {
        const canonical = new URL(url);
        canonical.pathname = `/crawl/${slug.slice(0, -5)}`;
        return Response.redirect(canonical.toString(), 301);
      }
      if (!slug || !/^[a-z0-9-]+$/i.test(slug)) {
        return new Response('Crawl not found', { status: 404 });
      }

      // Bare-URL key, version on the stored response — see serveOgImage.
      // `?_cv=<version>` as part of the key meant nothing was ever written
      // at the address "Purge by URL" takes, so every hand purge of this
      // route silently missed.
      const crawlCacheKey = cacheKeyFor(request);
      const crawlCache = caches.default;
      const cached = await crawlCache.match(crawlCacheKey);
      if (cached && cached.headers.get('X-Cache-Version') === CACHE_VERSION) return cached;

      const crawlUpstream = new URL(CRAWL_FN);
      crawlUpstream.searchParams.set('slug', slug);
      const crawlResp = await fetch(crawlUpstream.toString(), {
        method: 'GET',
        headers: { 'Accept': 'text/html' },
        cf: { cacheEverything: false },
      });
      if (crawlResp.status === 404) return cacheable404(ctx, crawlCache, crawlCacheKey, 'Crawl not found', CACHE_VERSION);
      if (!crawlResp.ok) return new Response('Upstream error', { status: 502 });
      const crawlBody = await crawlResp.text();
      const crawlCC = crawlResp.headers.get('Cache-Control') || DEFAULT_CACHE_CONTROL;
      const resp = new Response(crawlBody, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': crawlCC,
          'X-Rendered-By': 'pintpoint-crawl-worker',
          'X-Cache-Version': CACHE_VERSION,
        },
      });
      ctx.waitUntil(crawlCache.put(crawlCacheKey, resp.clone()));
      return resp;
    }

    if (!pathname.startsWith('/pubs/')) {
      return fetch(request);
    }

    // Root index and explicit /pubs/index.html → origin
    if (pathname === '/pubs/' || pathname === '/pubs/index.html') {
      return fetch(request);
    }

    // Strip trailing slash, strip .html — the canonical URL shape is /pubs/<slug>
    let slug = pathname.slice('/pubs/'.length);
    if (slug.endsWith('/')) slug = slug.slice(0, -1);
    if (slug.endsWith('.html')) {
      const canonical = new URL(url);
      canonical.pathname = `/pubs/${slug.slice(0, -5)}`;
      return Response.redirect(canonical.toString(), 301);
    }

    // Renames — old slug → new slug 301s, so external links (blog posts,
    // tweets, OG cards) keep working when a venue's name changes. Keep
    // this map small; permanent.
    const PUB_SLUG_REDIRECTS = {
      'the-whippet-ec2-london': 'the-whippet-london', // 15 May 2026: dropped EC2 suffix
    };
    if (PUB_SLUG_REDIRECTS[slug]) {
      const canonical = new URL(url);
      canonical.pathname = `/pubs/${PUB_SLUG_REDIRECTS[slug]}`;
      return new Response(null, {
        status: 301,
        headers: {
          'Location': canonical.toString(),
          'Cache-Control': 'public, max-age=86400',
        },
      });
    }

    // Slug must be a single path segment with safe characters
    if (!slug || !/^[a-z0-9-]+$/i.test(slug)) {
      return fetch(request);
    }

    // Bare URL as the key, version on the stored response — the same shape as
    // the collections branch above, and for the same reason: a key carrying
    // `?_cv=` cannot be reached by Purge by URL, which takes /pubs/<slug>. A
    // corrected pin or a rewritten note had no way to be cleared by hand and
    // simply waited out s-maxage, a day.
    //
    // EVERY stored response in this branch must carry the header — the 200
    // below, and the 301 and 404 helpers. One that does not is ignored on
    // read and re-fetched every time, which would turn a cached page into a
    // database hit on each request.
    const cacheKey = cacheKeyFor(request);
    const cache = caches.default;

    let response = await cache.match(cacheKey);
    if (response && response.headers.get('X-Cache-Version') === CACHE_VERSION) {
      return response;
    }

    const upstream = new URL(SUPABASE_FN);
    upstream.searchParams.set('slug', slug);

    const upstreamResp = await fetch(upstream.toString(), {
      method: 'GET',
      headers: { 'Accept': 'text/html' },
      redirect: 'manual',
      cf: { cacheEverything: false },
    });

    // Edge function returns 301 when a legacy bare-name slug resolves
    // unambiguously to a canonical name+city slug. Pass it through so the
    // browser visits the canonical URL (and so Google consolidates signals).
    // Cached since 2026-08-17 — recomputing a permanent redirect cost a
    // multi-second render + PostgREST reads on every bot revisit.
    if (upstreamResp.status === 301 || upstreamResp.status === 302) {
      const location = upstreamResp.headers.get('Location');
      if (location) {
        return cacheable301(ctx, cache, cacheKey, location, CACHE_VERSION);
      }
    }

    if (upstreamResp.status === 404) {
      return cacheable404(ctx, cache, cacheKey, 'Venue not found', CACHE_VERSION);
    }

    if (!upstreamResp.ok) {
      return new Response('Upstream error', { status: 502 });
    }

    const body = await upstreamResp.text();
    // Respect the upstream Cache-Control when the edge function sets one —
    // different page types deserve different TTLs (live tap lists 10min,
    // ghost pages 24h, coming-soon 1h, disambiguation 24h).
    const upstreamCacheControl = upstreamResp.headers.get('Cache-Control') || DEFAULT_CACHE_CONTROL;
    response = new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': upstreamCacheControl,
        'X-Cache-Version': CACHE_VERSION,
        'X-Rendered-By': 'pintpoint-pubs-worker',
      },
    });

    ctx.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  },
};
