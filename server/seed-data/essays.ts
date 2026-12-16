import type { SeedArticle } from './contributors.ts';

const DESK_IMG = '/src/assets/images/auth_editorial_desk_1797423080998.jpg';
const ARCHIVE_IMG = '/src/assets/images/editorial_botanical_archive_1797420119709.jpg';
const LIBRARY_IMG = '/src/assets/images/editorial_architecture_light_1797420119059.jpg';

export const ESSAYS_ARTICLES: SeedArticle[] = [
  {
    title: 'The Herbarium Method: Organizing Personal Knowledge Without Algorithmic Feeds',
    subtitle: 'Pressed botanical sheets from the 1920s remain immediately legible a century later because every specimen follows one transparent filing grammar.',
    category: 'Essays',
    tags: ['archives', 'botany', 'writing', 'knowledge'],
    authorEmail: 'sora@folioandink.org',
    coverImage: ARCHIVE_IMG,
    coverAlt: 'Linen-bound archival herbarium folios with pressed botanical specimens and handwritten ink taxonomy cards.',
    coverCaption: 'A 1928 specimen folio indexed by locality, altitude, and collection date.',
    coverCredit: 'Folio & Ink Natural History Desk',
    isFeatured: true,
    createdAt: '2026-12-02T09:10:00.000Z',
    body: `Open a linen-bound herbarium cabinet from 1928 and you can locate a single alpine sedge within thirty seconds. No search bar, no opaque ranking score, no broken proprietary format—just consistent taxonomy, clear ink labels, and careful cross-referencing.

We often confuse capture speed with understanding. Saving five hundred links a month feels productive until you realize none of them have been read twice or synthesized into your own words.

## Three Rules from Archival Notebooks

1. Date every observation and record where it came from.
2. Summarize ideas in plain prose rather than copying fragments verbatim.
3. Revisit older shelves once a season to connect patterns across years.

Whether you keep paper folios or a personal digital journal, longevity favors simple schemas and deliberate writing.`,
  },
  {
    title: 'In Praise of the Second Draft: Why Thinking Needs Friction',
    subtitle: 'First drafts map what we already assume; revision is where an argument discovers its actual spine.',
    category: 'Essays',
    tags: ['writing', 'editing', 'craft', 'attention'],
    authorEmail: 'clara@folioandink.org',
    coverImage: DESK_IMG,
    coverAlt: 'Sunlit wooden writing desk with an open linen-bound notebook, fountain pen, and morning coffee.',
    coverCaption: 'Morning pages set beside marginal notes during a structural edit.',
    coverCredit: 'Clara Vance / Editorial Desk',
    isFeatured: true,
    createdAt: '2026-11-28T08:15:00.000Z',
    body: `Software encourages effortless accumulation. Sentences glide onto blank screens without ink resistance, encouraging writers to treat fluency as proof of clarity. Yet fluency on a first pass often masks thin reasoning.

When you print an essay on heavy cotton paper and sit down with a red pencil, structural seams reveal themselves immediately. Paragraphs that sounded brisk on a luminous monitor suddenly feel repetitive. Transitions wobble because the middle section was answering a different question than the opening promised.

> Revision is not cosmetic polishing; it is the act of finding out what you meant to say before you began speaking.

## Cutting What Sounds Clever

Every writer keeps a few favorite sentences that secretly belong to another essay. Removing them hurts for five minutes, and then the surrounding argument breathes for the next five years. Good editing respects the reader's time enough to leave out everything ornamental.`,
  },
  {
    title: 'The Quiet Economics of Slow Reading',
    subtitle: 'What happens to civic conversation when attention is measured in quarters and decades instead of scroll depth.',
    category: 'Essays',
    tags: ['reading', 'attention', 'publishing', 'civic-life'],
    authorEmail: 'arthur@folioandink.org',
    coverImage: LIBRARY_IMG,
    coverAlt: 'Daylight reading hall with long oak study tables and high clerestory windows.',
    coverCaption: 'Afternoon stillness inside a municipal reference reading room.',
    coverCredit: 'Folio & Ink Archive',
    isFeatured: false,
    createdAt: '2026-11-11T10:30:00.000Z',
    body: `An essay that takes twenty minutes to read makes an unusual demand in an era built on ninety-second summaries. It asks the reader to temporarily suspend the habit of skimming for conclusions and inhabit someone else's chain of reasoning step by step.

Long-form writing rarely goes viral in an afternoon, yet a single well-argued piece can circulate quietly through classrooms, studios, and dinner tables for twenty years. That slow metabolism is not a weakness of print culture; it is its primary defense against intellectual amnesia.

## Depth as Hospitality

When a publication gives an idea four thousand words, it grants readers permission to think slowly alongside the author. Nuance stops looking like hesitation and starts functioning as accuracy.`,
  },
  {
    title: 'Commonplace Books and the Architecture of Memory',
    subtitle: 'Before browser bookmarks, readers built portable libraries by transcribing passages into indexed notebooks.',
    category: 'Essays',
    tags: ['notebooks', 'memory', 'history', 'reading'],
    authorEmail: 'arthur@folioandink.org',
    coverImage: ARCHIVE_IMG,
    coverAlt: 'Open archival folio notebooks stacked neatly beside handwritten index slips.',
    coverCaption: 'Handwritten thematic headings from a nineteenth-century commonplace index.',
    coverCredit: 'Arthur Pendelton',
    isFeatured: false,
    createdAt: '2026-10-22T09:00:00.000Z',
    body: `John Locke spent years perfecting a two-page indexing method for commonplace notebooks so any quote copied during winter reading could be retrieved years later by first letter and first vowel. He treated personal memory as something externalized onto sturdy rag paper.

Transcribing a paragraph by hand forces a brief pause that digital copy-paste erases. Your wrist feels the cadence of a sentence; your eye catches a quiet metaphor tucked inside a clause. Even a modest three-line quotation becomes part of your working vocabulary once you copy it slowly.

## Building an Index That Outlives Platforms

Platforms sunset, accounts lock, and bookmark folders bloat past usefulness. A simple chronological notebook paired with a back-of-book topic index asks for nothing beyond ink and consistency.`,
  },
  {
    title: 'Letters Without Urgency: Recovering the Long Correspondence',
    subtitle: 'Why asynchronous correspondence once produced deeper friendships than instant messaging ever manages.',
    category: 'Essays',
    tags: ['letters', 'friendship', 'time', 'prose'],
    authorEmail: 'clara@folioandink.org',
    coverImage: DESK_IMG,
    coverAlt: 'Wooden writing desk with fountain pen, folded stationery, and warm morning sunlight.',
    coverCaption: 'Stationery laid out for weekend correspondence.',
    coverCredit: 'Studio Commission',
    isFeatured: false,
    createdAt: '2026-10-04T14:20:00.000Z',
    body: `Instant replies train us to write in fragments. We send half-formed thoughts, react with single words, and mistake frequency of contact for intimacy. A letter written once a month operates on a completely different clock.

Knowing your correspondent will not read your page for three days removes the urge to perform cleverness in real time. You describe how the light changed across the harbor in late September, what book disappointed you, and why a small neighborhood bakery closed.

> Waiting for a reply turns silence from an awkward gap into a shared room where both people can think.`,
  },
  {
    title: 'Against the Tyranny of Hot Takes',
    subtitle: 'Some events take six months to understand, and saying "I do not know yet" should count as journalistic integrity.',
    category: 'Essays',
    tags: ['journalism', 'criticism', 'ethics', 'public-sphere'],
    authorEmail: 'nadine@folioandink.org',
    coverImage: DESK_IMG,
    coverAlt: 'Editorial writing table with notebooks and reference volumes in quiet daylight.',
    coverCaption: 'Research notes compiled prior to an autumn quarterly issue.',
    coverCredit: 'Folio & Ink Editorial',
    isFeatured: false,
    createdAt: '2026-09-19T11:40:00.000Z',
    body: `Commentary cycles reward whichever voice speaks loudest within forty minutes of breaking news. Accuracy, historical context, and humility rarely survive that race.

A magazine organized around quarterly or monthly rhythms enjoys a priceless luxury: it can arrive late on purpose. Arriving late allows a writer to read primary documents, talk to practitioners who were actually in the room, and admit where early consensus missed the real story.`,
  },
  {
    title: 'Walking at Four Kilometers an Hour',
    subtitle: 'Every city reveals a different map when you trade expressways for worn stone sidewalks and footbridges.',
    category: 'Essays',
    tags: ['walking', 'cities', 'observation', 'essays'],
    authorEmail: 'henrik@folioandink.org',
    coverImage: LIBRARY_IMG,
    coverAlt: 'Quiet sunlit civic hall connecting pedestrian colonnades to a public library entrance.',
    coverCaption: 'Midday light across an interior municipal passageway.',
    coverCredit: 'Henrik Lindqvist',
    isFeatured: false,
    createdAt: '2026-09-02T08:05:00.000Z',
    body: `At sixty miles an hour, topography compresses into wallpaper. At four kilometers an hour, a slight three-percent grade tells you where an ancient creek bed once ran beneath pavement, and subtle shifts in brick mortar mark the boundary between two municipal eras.

Walking is the original research method for urbanists and essayists alike. No satellite map captures the smell of roasting barley near a side alley or the way morning commuters naturally carve diagonal shortcuts across public lawns.`,
  },
  {
    title: 'On Keeping a Weather Diary',
    subtitle: 'Recording barometric pressure, cloud height, and wind direction sharpens your eye for everything else.',
    category: 'Essays',
    tags: ['weather', 'journals', 'seasons', 'observation'],
    authorEmail: 'sora@folioandink.org',
    coverImage: ARCHIVE_IMG,
    coverAlt: 'Botanical and field ledger sheets bound in cloth with ink margin annotations.',
    coverCaption: 'Seasonal field ledger recording coastal fog and barometric shifts.',
    coverCredit: 'Sora Takahashi',
    isFeatured: false,
    createdAt: '2026-08-18T16:00:00.000Z',
    body: `Most of us treat weather as small talk, something to mention while waiting for an elevator. Keep a two-sentence daily weather log for a single year and the sky stops looking repetitive.

You begin to distinguish high mares'-tails cirrus from low stratus decks before checking a forecast. You notice how early October frost arrives three days after the first clear northwest wind, and how silence settles over a street right before heavy snow.`,
  },
  {
    title: 'The Dignity of Maintenance Work',
    subtitle: 'Our culture celebrates ribbon-cuttings and launches, while the real intelligence lives in keeping things running.',
    category: 'Essays',
    tags: ['maintenance', 'work', 'infrastructure', 'craft'],
    authorEmail: 'mateo@folioandink.org',
    coverImage: LIBRARY_IMG,
    coverAlt: 'Well-preserved wooden library tables and clean concrete piers maintained over decades.',
    coverCaption: 'Municipal woodwork refinished every decade to sustain heavy daily use.',
    coverCredit: 'Folio & Ink Archive',
    isFeatured: false,
    createdAt: '2026-08-03T10:15:00.000Z',
    body: `Architectural magazines photograph buildings on the morning they open, before fingerprints smudge the brass or rain stains the limestone. Software launches similarly celebrate day one while ignoring year five.

Yet the true measure of any civic institution or technical system lies in how gracefully it endures routine repair. Maintainers read subtle warning signs—a hairline crack, a sluggish database query, a sticky hinge—and intervene quietly before failure makes headlines.`,
  },
  {
    title: 'Why Small Magazines Outlive Big Platforms',
    subtitle: 'Editorial focus, modest overhead, and loyal readers still beat venture-backed scale.',
    category: 'Essays',
    tags: ['magazines', 'publishing', 'independent', 'media'],
    authorEmail: 'clara@folioandink.org',
    coverImage: DESK_IMG,
    coverAlt: 'Sunlit editorial workspace with open notebook, pen, and printed proofs.',
    coverCaption: 'Proofing layouts for a small-circulation quarterly journal.',
    coverCredit: 'Folio & Ink Studio',
    isFeatured: false,
    createdAt: '2026-07-20T09:45:00.000Z',
    body: `Every decade, commentators predict the death of small journals, and every decade a fresh cohort of editors launches modest publications out of spare bedrooms and shared print shops. They survive precisely because they never chase ten million indifferent clicks.

A magazine supported by five thousand attentive subscribers can afford patience, rigor, and strange obsessions that mass-market algorithms sand down.`,
  },
  {
    title: 'Silence as a Shared Resource',
    subtitle: 'Acoustic overcrowding in public life erodes our ability to hear our own thoughts—and each other.',
    category: 'Essays',
    tags: ['silence', 'acoustics', 'cities', 'reflection'],
    authorEmail: 'arthur@folioandink.org',
    coverImage: LIBRARY_IMG,
    coverAlt: 'Expansive timber and concrete public library interior bathed in soft natural light.',
    coverCaption: 'Acoustic stillness inside a high-ceilinged reading room.',
    coverCredit: 'Folio & Ink Architectural Archive',
    isFeatured: false,
    createdAt: '2026-07-04T12:00:00.000Z',
    body: `Clean air and clean water are recognized civic commons; quietness rarely receives the same legal care. Cafés blast algorithmic playlists, transit screens loop advertisements, and open-plan offices turn simple thinking into an endurance test.

Protecting quiet rooms—libraries, parks, unamplified courtyards—is not nostalgia. It is basic cognitive hygiene for a democratic public.`,
  },
  {
    title: 'The Art of Asking One Good Question',
    subtitle: 'An interview succeeds or fails long before the recorder turns on, in the patience of preparation.',
    category: 'Essays',
    tags: ['interviews', 'journalism', 'listening', 'craft'],
    authorEmail: 'nadine@folioandink.org',
    coverImage: DESK_IMG,
    coverAlt: 'Notebook and fountain pen prepared on a sunlit oak table before an interview.',
    coverCaption: 'Handwritten interview prompts annotated in pencil.',
    coverCredit: 'Nadine Okafor',
    isFeatured: false,
    createdAt: '2026-06-18T15:30:00.000Z',
    body: `Amateur interviewers carry twenty rigid questions and rush from one to the next like a checklist. Seasoned interviewers bring three honest questions and listen closely enough to ask the fourth one that wasn't on paper.

Often the most revealing answer arrives three seconds after you stop talking and resist the urge to fill an awkward pause.`,
  },
  {
    title: 'Mapmaking Before Satellites: What Hand-Drawn Contours Reveal',
    subtitle: 'Surveyors once walked every ridge line with brass theodolites, translating terrain into patient ink lines.',
    category: 'Essays',
    tags: ['cartography', 'maps', 'geography', 'history'],
    authorEmail: 'samuel@folioandink.org',
    coverImage: ARCHIVE_IMG,
    coverAlt: 'Archival linen-bound folios with botanical and topographic field markings.',
    coverCaption: 'Field survey folios archived in acid-free linen bindings.',
    coverCredit: 'Samuel Adeyemi',
    isFeatured: false,
    createdAt: '2026-06-02T09:10:00.000Z',
    body: `A satellite orthophoto shows every rooftop with clinical uniformity. A nineteenth-century topographic sheet reveals what the cartographer felt compelled to emphasize: where a spring stayed wet through August, which footpath climbed safely above scree, and how valley fog lingered until noon.

Every map is a condensed essay about what its maker believed mattered on the ground.`,
  },
  {
    title: 'Learning to Read Unfinished Spaces',
    subtitle: 'Why half-built studios, botanical gardens in winter, and blank notebooks teach us more than polished showrooms.',
    category: 'Essays',
    tags: ['studios', 'process', 'winter', 'essays'],
    authorEmail: 'meiling@folioandink.org',
    coverImage: ARCHIVE_IMG,
    coverAlt: 'Pressed winter specimens and linen archival sheets spread across a studio desk.',
    coverCaption: 'Dormant winter botanical specimens cataloged for comparative study.',
    coverCredit: 'Mei-Ling Zhou',
    isFeatured: false,
    createdAt: '2026-05-14T11:25:00.000Z',
    body: `In January, a botanical garden strips away floral theater and shows you structure: the dark branching architecture of hornbeam, the spacing between stone beds, the drainage channels carved into limestone paths.

Stepping into a workshop between projects offers a similar clarity. You see the jigs, scraps, and false starts that polished exhibitions politely sweep under the bench.`,
  },
  {
    title: 'Notes on Reading Out Loud',
    subtitle: 'The ear catches bloated syntax and false cadence faster than the silent eye ever will.',
    category: 'Essays',
    tags: ['prose', 'voice', 'writing', 'editing'],
    authorEmail: 'clara@folioandink.org',
    coverImage: DESK_IMG,
    coverAlt: 'Open manuscript notebook and pen on a quiet sunlit wooden desk.',
    coverCaption: 'Final proof pass read aloud prior to typesetting.',
    coverCredit: 'Folio & Ink Editorial',
    isFeatured: false,
    createdAt: '2026-04-28T08:50:00.000Z',
    body: `Silent reading lets the eye hop across clumsy prepositional piles without noticing the stumble. Read the same paragraph aloud at normal speaking pace and you immediately run out of breath halfway through an overstuffed sentence.

Spoken rhythm isn't just for poetry or speeches; clear expository prose relies on alternating sentence lengths and clean stresses at the end of clauses.`,
  },
  {
    title: 'Borrowed Books and Pencil Margins',
    subtitle: 'Tracing the quiet conversation left behind by strangers in used paperbacks.',
    category: 'Essays',
    tags: ['books', 'marginalia', 'libraries', 'reading'],
    authorEmail: 'arthur@folioandink.org',
    coverImage: LIBRARY_IMG,
    coverAlt: 'Quiet sunlit reading room where readers study borrowed reference volumes.',
    coverCaption: 'Public stacks holding annotated editions from past decades.',
    coverCredit: 'Arthur Pendelton',
    isFeatured: false,
    createdAt: '2026-04-09T13:15:00.000Z',
    body: `Pick up a secondhand paperback and turn straight to page eighty-four. Often a previous reader's light graphite underline marks the exact sentence where the author's argument turned sharp—or a faint question mark records polite skepticism from 1987.

Marginalia turns solitary reading into a slow, anonymous seminar stretching across generations.`,
  },
  {
    title: 'The Patience of Slow Institutions',
    subtitle: 'Universities, municipal archives, and seed banks measure failure and success across centuries.',
    category: 'Essays',
    tags: ['institutions', 'stewardship', 'archives', 'time'],
    authorEmail: 'samuel@folioandink.org',
    coverImage: ARCHIVE_IMG,
    coverAlt: 'Archival folios and botanical sheets preserved in dry library cabinets.',
    coverCaption: 'Long-term specimen cataloging inside a regional seed and herbarium vault.',
    coverCredit: 'Folio & Ink Archive',
    isFeatured: false,
    createdAt: '2026-03-22T10:00:00.000Z',
    body: `Quarterly earnings reports reward decisions that pay off in ninety days and penalize investments whose fruit ripens in forty years. Seed banks, botanical gardens, and public archives invert that math completely.

An oak arboretum planted in 1910 delivers its fullest canopy to people the original planners never met. Building for strangers in the distant future remains one of civilization's quietest virtues.`,
  },
  {
    title: 'What Workshop Stools Teach Us About Ergonomics',
    subtitle: 'Before padded task chairs, cabinetmakers and watchmakers designed seating around reach, posture, and light.',
    category: 'Essays',
    tags: ['craft', 'workshops', 'tools', 'ergonomics'],
    authorEmail: 'julian@folioandink.org',
    coverImage: DESK_IMG,
    coverAlt: 'Wooden work desk bathed in natural window light with ink tools.',
    coverCaption: 'Traditional studio posture tuned for natural sidelight.',
    coverCredit: 'Julian Mercer',
    isFeatured: false,
    createdAt: '2026-03-04T14:40:00.000Z',
    body: `Walk into an old bindery or drafting room and notice the height of the benches relative to north-facing windows. Nothing looks plush, yet craftspeople spent eight comfortable hours standing, leaning, or perched on three-legged ash stools that followed every subtle shift of weight.

Comfort in physical work rarely comes from sinking into foam; it comes from unobstructed movement and tools placed within natural arm span.`,
  },
  {
    title: 'Why Every Neighborhood Needs a Hardware Store',
    subtitle: 'Small hardware shops double as informal engineering libraries staffed by people who remember odd screw threads.',
    category: 'Essays',
    tags: ['neighborhoods', 'repair', 'community', 'tools'],
    authorEmail: 'mateo@folioandink.org',
    coverImage: LIBRARY_IMG,
    coverAlt: 'Daylight civic interior uniting shared neighborhood resources under one roof.',
    coverCaption: 'Shared community space anchored by durable timber and concrete fixtures.',
    coverCredit: 'Folio & Ink Civic Desk',
    isFeatured: false,
    createdAt: '2026-02-15T09:20:00.000Z',
    body: `An online marketplace can ship a stainless bolt overnight, yet it cannot look at the stripped brass hinge in your palm and immediately pull a wooden drawer labeled "1950s casement latches."

Neighborhood hardware counters hold decades of local building memory—knowing which streets suffer damp basements, which radiators hiss in January, and which adhesive actually holds porcelain.`,
  },
  {
    title: 'Translation as Close Reading',
    subtitle: 'Every translated sentence forces a hundred small choices about tone, cadence, and cultural echo.',
    category: 'Essays',
    tags: ['translation', 'literature', 'language', 'reading'],
    authorEmail: 'meiling@folioandink.org',
    coverImage: DESK_IMG,
    coverAlt: 'Open linen notebook and pen set beside reference dictionaries on a sunlit oak desk.',
    coverCaption: 'Parallel lexicon notes drafted during a literary translation.',
    coverCredit: 'Mei-Ling Zhou',
    isFeatured: false,
    createdAt: '2026-01-29T16:10:00.000Z',
    body: `To translate even a short essay well is to disassemble a clock and rebuild it using gears milled from another timber. No word maps cleanly one-to-one; what feels crisp in Japanese or Spanish turns stiff if copied literally into English.

Translators are the most attentive readers a writer ever meets, noticing every ambiguity the original author quietly skimmed past.`,
  },
  {
    title: 'The Case for Keeping Old Manuals',
    subtitle: 'Vintage repair booklets explain how machines actually work instead of hiding behind sealed plastic.',
    category: 'Essays',
    tags: ['manuals', 'repair', 'history', 'literacy'],
    authorEmail: 'priya@folioandink.org',
    coverImage: ARCHIVE_IMG,
    coverAlt: 'Bound archival volumes and illustrated instruction folios laid flat for inspection.',
    coverCaption: 'Cross-section diagrams preserved inside twentieth-century technical folios.',
    coverCredit: 'Priya Ramanathan',
    isFeatured: false,
    createdAt: '2025-12-19T11:00:00.000Z',
    body: `Pick up a sewing machine manual from 1962 and the first thirty pages read like a clear mechanical primer: how tension discs balance top and bobbin thread, where a drop of light oil belongs every season, and how to diagnose a skipped stitch by ear.

Modern devices ship with a single slip reading "Do not open." Recovering repair literacy starts with manuals written to empower owners rather than intimidate them.`,
  },
];
