# Street behaviour: real-world reference numbers against the sim

Target scene: Manhattan, summer 1974. Sources fetched 24 Dec 2026. Facts only are cited; no text or footage is copied. Assume every linked page and paper is copyrighted unless stated (US federal reports are generally public domain; not checked item by item).

Code lines are from the working tree at HEAD 42c21ccf0, which had uncommitted edits to peds.ts, state.ts, archetypes.ts and others, so line numbers may move. Files are under `src/sim/` unless a path is given. The sim was read, not run.

How a source was checked:
- **[opened]**: the source text itself was read.
- **[secondary]**: relies on another page or a search-result summary; verify before treating as firm.
- **[calc]**: our arithmetic.

Most numbers are post-1974. Few period figures could be opened.

Source keys:
- **DCP06**: NYC Dept. of City Planning, *Pedestrian Level of Service Study, Phase I*, 2006: [ch. 5](https://www.nyc.gov/assets/planning/download/pdf/plans/transportation/td_pedloschapterfive.pdf), [ch. 2](https://www.nyc.gov/assets/planning/download/pdf/plans/transportation/td_pedloschaptertwo.pdf). City publication. Ch. 5 sample: 8,978 walkers, Lower Manhattan, 2004, mostly midday.
- **K96**: Knoblauch, Pietrucha, Nitzburg, *Field Studies of Pedestrian Walking Speed and Start-Up Time*, 1996, [FHWA report](https://rosap.ntl.bts.gov/view/dot/68163/dot_68163_DS1.pdf). US crosswalks, not NYC-specific.

## Walking

| Topic | Real number | Source | Licence / usage | Sim now | Verdict |
|---|---|---|---|---|---|
| Free walking speed, NYC | Mean 4.27 ft/s (1.30 m/s), median 4.26. Men 4.42, women 4.10 ft/s. Unimpeded 4.34, impeded 3.96 (1.21 m/s). Standard deviation not found | DCP06 ch. 5 [opened] | City report; facts only | Commuter 1.55, shopper 1.25, walker 1.3, loiterer 1.0 m/s (archetypes.ts:36, 41, 91), each x 0.78-1.22 (peds.ts:267) | Free speed is a little fast for commuters (suggest 1.45). Realised speed is slow, next row |
| Realised sidewalk speed at rush hour | NYC mean 1.30 m/s; impeded 1.21 m/s | DCP06 ch. 5 [opened] | same | 1.03 m/s at 17:30 with 500 people, 1.04 before that change (docs/SIM_PROGRESS.md:2575, project's own measurement, not re-run) | **Differs**: about 15-20% slow. Aim 1.2-1.3 |
| Speed, US elsewhere | Crossing means: under 65, 4.95 ft/s (1.51 m/s); 65 and over, 4.11 (1.25 m/s). 15th percentile 4.09 / 3.19 ft/s | K96 table 7 [opened] | US federal report | Same as above; crosswalk speed x 1.15 (peds.ts:1684) | Matches. NYC sidewalk figure is lower than this crossing figure |
| Speed by age and purpose | Median: age 14-65, 4.29 ft/s; under 14, 3.64; over 65, 3.63 (1.11 m/s). Work trip 4.41; tourist 3.79 | DCP06 ch. 5 [opened] | City report | No age term; only the random x 0.78-1.22 (peds.ts:267). Commuter is faster than shopper (archetypes.ts:36, 41) | Purpose matches. Age **differs**: suggest x 0.85 for elderly looks |
| Speed in groups | Alone 5.04 ft/s, with others 4.66 (-8%). DCP: median falls as group grows | K96 table 7 [opened]; DCP06 [opened] | as above | Pair takes the slower speed, leader capped at 0.95 x (peds.ts:632) | Matches |
| Share in pairs or groups | 66.5% alone, 25% pairs, 5.9% threes, 2.6% four or more. In groups: morning 16%, midday 42%, afternoon 33% | DCP06 ch. 5 [opened] | City report | Group chance per spawn 0.16 at 16:30-18:00, 0.40 at 18:00-23:30, 0.36 at lunch (peds.ts:622-624); groups are 2 or 3 | About matches at 17:30 (at most about 30% of people [calc]). No groups of 4+ |
| Sidewalk flow and level of service | HCM average flow, walkways: A up to 5 ped/min/ft, C 7-10, E 15-23. Platoon criteria are one level or more stricter (Pushkarev & Zupan basis) | DCP06 ch. 2 [opened], quoting HCM and Pushkarev & Zupan 1975 | HCM is copyrighted | Density 0.45 people per metre of sidewalk band at full (peds.ts:315), scaled by pool/400 (peds.ts:538). Pool 240 low, 500 high (../main.ts:120) | Not comparable without a measured flow from the sim |
| Flow and density by time of day | Midtown PM peak about 1,697 ped/h per sidewalk segment (modern model). Pushkarev & Zupan 1975 hourly profile: not found | MIT News 2026, [link](https://news.mit.edu/2026/new-model-maps-foot-traffic-new-york-city-0206) [secondary] | copyrighted | 1.0 at 6:30-9:30 and 16:30-19:30, 0.85 all midday (state.ts:292-294) | No trustworthy 1974 curve. The flat midday with no lunch bump is suspect, unverified |
| Distance from walls, kerb, furniture | HCM deducts obstacle width plus a 1-1.5 ft (0.3-0.45 m) buffer | DCP06 ch. 2 [opened]. DCP notes the cited Pushkarev & Zupan volume does not show how the buffer was derived | HCM copyrighted | 0.25 m body clearance round large furniture (peds.ts:125) | Slightly tight: 0.3 |
| Spacing between walkers | No trustworthy centre-to-centre figure found | not found | - | 0.62 m minimum, 0.5 for companions, 0.8 waiting (peds.ts:56); companions abreast 0.78 m (peds.ts:640) | Cannot judge |
| Passing side | Right-hand lane formation is more common in continental Europe, left in Japan and Korea. No US measurement found | [arXiv 1212.6855](https://arxiv.org/pdf/1212.6855) and related [secondary] | research preprint | Keeps right, overtakes on the left (peds.ts:280-282, 1735) | Matches convention |
| Where people stop to talk | In the thick of the flow, not out of the way. No shares or distances | Whyte, *City: Rediscovering the Center*, 1988, via [CS Monitor 1989](https://csmonitor.com/1989/0412/pwhyte.html) [secondary; page refused to load] | copyrighted | Walkers move to the building line (linger.ts:25-28, 113); a talk happens only when a waiting person is met there. Walking pairs never stop to talk | **Differs**: put most chats on the walking band, near corners and entrances |
| How long people stop to talk | not found | - | - | 6-15 s (linger.ts:47) | Cannot judge; looks short |
| Share standing against walking | not found | - | - | Target 10% lingering at 16:30-18:30, 15% 18:30-23:00 (linger.ts:25-28), plus queues and waiting | Cannot judge |
| Looking up, joining a crowd | 1 person looking up: 42% of passers-by look, 4% stop. 15 people: 86% look, 40% stop. 1,424 passers-by, NYC, winter 1968 | Milgram, Bickman, Berkowitz, 1969, JPSP 13:79, [PDF](https://typeset.io/pdf/note-on-the-drawing-power-of-crowds-of-different-size-5bjijezzg7.pdf) [opened] | APA copyright | Scripted tourist groups look up (scenarios.ts:82). No contagion to passers-by found by search | **Differs**: add head-turn and a small chance to stop |
| Looking at shop windows | No trustworthy share or duration found | not found | - | 4-11 s; chance 0.05-0.08 per pass; commuters excluded 16:30-18:00 (peds.ts:1173-1185) | Cannot judge |
| Rain: walking speed | Under 65: dry 4.82, drizzle 4.98, rain 5.24 ft/s (+9%) | K96 table 7 [opened] | US federal | Without umbrella up to x 1.25, some jog; 2 in 5 have none (peds.ts:260-262) | About matches |
| Rain: number of people | Rain reduces counts; percentage not found | UC Berkeley ITS, Alameda County study, [link](https://escholarship.org/uc/item/3zn9f4cr) [secondary] | copyrighted | People x 0.6 (peds.ts:532, 653) | Direction matches; size unverified |

## Crossing and queuing

| Topic | Real number | Source | Licence / usage | Sim now | Verdict |
|---|---|---|---|---|---|
| Walking speed for signal timing | 3.5 ft/s (1.07 m/s) now; 4.0 ft/s (1.22 m/s) in older MUTCD editions | MUTCD via [NYSAMPO sheet](https://www.nymtc.org/portals/0/pdf/Transportation%20Safety/NYSAMPO%20TrafficSignalTimingFactSheet_2012.pdf) and search summaries [secondary] | US federal standard | Walk timed at 1.3 m/s (network.ts:159, 187) | **Differs**: 1.22 would suit 1974 |
| Start-up after Walk | Mean 1.93 s, 85th percentile 3.06 s (under 65); 2.48 / 3.76 s (older) | K96 table 10 [opened] | US federal | Each person 0-2.5 s after Walk (peds.ts:1326) | Matches, slightly quick |
| Crossing against the light | About 11% of 21,760 crossers at 5 busy Manhattan intersections (2,319 on Don't Walk) [calc from the abstract]. 1970s figure not found | Basch et al., 2015, *J Community Health* 40:789, [abstract](https://pubmed.ncbi.nlm.nih.gov/25702052/) [opened] | journal abstract, copyrighted | While red and clear, chance per second = jaywalk x 0.12 (peds.ts:1330), about 0.05 for commuters; midblock jaywalk x 0.015 (peds.ts:1669). An old run had 135 jaywalks to 1,407 crossings (docs/SIM_PROGRESS.md:320) | About matches on that old run (which includes midblock). Re-measure at 17:30 |
| Accepted gap | 85th percentile accepted gap 5.3-9.4 s, longer on wider streets (7 US states) | Brewer, Fitzpatrick et al., 2006, TRR 1982 [secondary: search summary of [record](https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_proquest_miscellaneous_29961996)] | copyrighted | At the kerb: nothing moving within 35 m (peds.ts:734), about 2.8-3.7 s at sim speeds [calc]. Midblock: 45 m (peds.ts:760-763), about 3.6-4.7 s [calc] | **Differs**: shorter than observed. Suggest at least 5 s, less for the bold |
| Waiting position, early step-off | No trustworthy number found | not found | - | Waits back from the corner (peds.ts:67); some step to the kerb lip after 7-15 s (peds.ts:1295); nobody stands in the roadway before Walk | Cannot judge by number. Check period footage for people waiting off the kerb |
| Queue spacing | About 20 in (0.5 m) per person in a dense standing queue | Fruin, 1970/71, [NIST record](https://firedoc.nist.gov/article/S3gzXYQBWEcjUZEYLg2A) [secondary] | copyrighted | 0.85 m at vendor carts, first 1.3 m from the vendor (vendors.ts:431-432) | A loose street queue can be wider than a packed one; 0.6-0.8 m is a judgement, not a measurement |
| Queue service time | No trustworthy figure for street carts | not found | - | Hot dog 7-12 s, coffee 4-7 s, news 3-6 s (vendors.ts:59-66) | Cannot judge |
| Line cutting | 129 NYC queues; objections rose with two intruders. Exact rates not opened | Milgram et al., 1986, JPSP 51:683, via [summary](https://www.spring.org.uk/2008/09/do-you-challenge-queue-jumpers-and-line.php) [secondary] | copyrighted | No line cutting | Flavour only |

## Driving

| Topic | Real number | Source | Licence / usage | Sim now | Verdict |
|---|---|---|---|---|---|
| Saturation flow | 1,900 cars/h/lane (about 1.9 s headway) | HCM default, via [McTrans](https://mctrans.ce.ufl.edu/calibrating-driver-behavior-at-signalized-intersections/) [secondary, opened] | HCM copyrighted | A rough replay of the car-following formula (traffic.ts:339-340, 623) gives about 1,670 private, 1,980 cab [calc, not the game loop] | Matches |
| Car-following time gap | Implied by the 1.9 s headway, which includes car length. A separate observed city time gap: not found | as above | - | Desired gap 1.14 s for a typical private car, 0.9 cab, 1.6 bus (traffic.ts:339) | Matches through headway |
| Standstill gap | No verified measurement. The IDM example value is 2 m | [IDM, Wikipedia](https://en.wikipedia.org/wiki/Intelligent_driver_model) [secondary; a model parameter, not an observation] | CC BY-SA | 2.0 m, cab 1.5 (traffic.ts:340) | Matches the model default |
| Start-up at green | Start-up lost time 2.0 s per phase, over the first few cars | HCM via McTrans [secondary, opened] | copyrighted | No reaction delay in the car-following formula (traffic.ts:620-625); replay still loses about 2 s through acceleration [calc] | Total matches. First car moves the instant it turns green: **differs** visually. Per-car response time not found |
| Comfortable and hard braking | Design: comfortable 3.4 m/s², emergency 4.5 m/s². Naturalistic non-emergency average about 2.4 m/s² | FHWA table and a remote-driving paper, search summaries [secondary] | US federal / preprint | Comfortable 2.4 (traffic.ts:340), limit 8 (traffic.ts:46) | Matches |
| Lane-change duration | About 5-6 s (commonly cited from Toledo & Zohar 2007); 3-7 s across studies | search summary [secondary], e.g. [SWOV record](https://swov.nl/nl/publicatie/extended-lane-changing-model-capture-lane-change-duration) | copyrighted | 3 s at 9 m/s and up, longer when slow (traffic.ts:1211) | **Differs** at speed: use 4-5 s |
| Lane-change frequency | About 0.5 per vehicle-km on freeways (Knoop). Urban arterial: not found | [TU Delft record](https://repository.tudelft.nl/record/uuid:d679711f-9fca-4e55-a9b6-03a5f2ef896b) [secondary] | copyrighted | Considered every 0.5 s when blocked and 8 m can be gained (traffic.ts:896, 1290); none within 12 m of the line (traffic.ts:865) | Cannot judge |
| Double parking, how long | NYC figure not found | not found | - | Timed stop 25-80 s, 10-22 s on narrow lanes (traffic.ts:938); near the camera, deliveries of 2-4 trips (deliveries.ts:200) | Cannot judge; real deliveries likely run longer (unverified) |
| Midtown travel speed | 7.1 mph average in 1971 | Sam Schwartz in [Streetsblog, 2024](https://empire.streetsblog.org/midtown-traffic-slower-than-ever-after-hochuls-congestion-pricing-betrayal) [secondary, opened] | copyrighted | Free speed 12.5 m/s (28 mph) avenues, 9.5 m/s (21 mph) streets (../../tools/pipeline/lanes.ts:226), x about 0.85-1.2 per driver (traffic.ts:338). Average trip speed not measured | **Probably differs**: cruising looks fast for 17:30 Midtown. Suggest about 9 / 7 m/s at rush hour and measure the average |
| Cabs as share of traffic | 1970s Midtown share not found. About 11,772 medallion cabs citywide (Lindsay era) | [NYC TLC clippings page](https://www.nyc.gov/html/media/totweb/taxioftomorrow_history_links_time4.html) [secondary] | city page | Spawn weights: car 1, cab 0.8, truck 0.45, bus 0.35 (archetypes.ts:83-87), so cabs about 30-42% depending on block [calc, not observed] | Cannot judge; plausible |
| Cab pick-up and drop-off time | not found | not found | - | Pick-up 5-9 s, drop-off 4-7 s (traffic.ts:974); bus 10-18 s (traffic.ts:972) | Cannot judge |
| Horn use | No rate found. Law: long blasts banned in 1936; noise code revised 1972 | [City Journal](https://www.city-journal.org/article/quiet-please), [Fordham Urb. L.J.](https://ir.lawnet.fordham.edu/ulj/vol1/iss3/4) [secondary] | copyrighted | Impatience honks: about 1 per 10 s, bursts of 2, within 120 m (traffic.ts:903-912, 1170); after 1.8 s stuck on green (traffic.ts:1283) | Cannot judge by number. Deliberately restrained |
| Rain: driving | not searched in depth; not found | - | - | Speed x 0.82 at ordinary rain (traffic.ts:1185), cars x 0.85 (traffic.ts:226) | Cannot judge |

## Period footage (for watching behaviour only)

Listed from catalogue metadata; none was viewed. No rights statement does not mean public domain.

| Item | Year | Stated rights | Note |
|---|---|---|---|
| [Trip to New York City, Super 8 amateur film](https://archive.org/details/trip-to-new-york-city-1976-super-8-mm-amateur-film-world-trade-center-manhattan-gg-30905) | 1976 | none stated on the item | Description mentions Broadway and Chinatown ground footage |
| [Cup & Elliott, Timelaps New York Street](https://archive.org/details/gcrc-timelapsstreet_202609) | 1976 | CC BY-NC-ND 4.0 | 54 s, black and white time-lapse |
| [The Wreck of the New York Subways, Newsreel #47](https://archive.org/details/201359_Subways) (Prelinger collection) | c. 1970 | no licence field on the item | Subway fare protest; limited street behaviour |
| [US Bicentennial celebration in lower Manhattan #1](https://archive.org/details/XFR_2013-07-18_2B_05) | 1976 | none stated | Holiday crowds, not an ordinary weekday |
| [NYC Municipal Archives, WNYC-TV moving images](https://a860-collectionguides.nyc.gov/repositories/2/resources/71) ([finding aid PDF](https://nyc.gov/assets/records/pdf/featured-collections/wnyc-tv-moving-image-collection-1949-1996.pdf)) | 1949-1979 film | permission and use fee to publish; credit the Municipal Archives [secondary] | Includes b-roll; guide page refused our fetch |

## Measured in the sim (24 Dec 2026)

17:30 at W 23rd and at 42nd & Seventh, seeds 1974 and 7, the game's own people. This replaces the estimates above where they differ.

| Topic | Real | Ours | |
|---|---|---|---|
| Walking pace on the sidewalk | 1.30 m/s, 1.21 impeded | 1.07-1.10 at W 23rd, 0.96-0.97 at 42nd | slow |
| Traffic, average speed with stops | 7.1 mph (Midtown trips, 1971) | about 2.8 mph of the cars on the street | **far too slow**; the guess above that ours is too fast is wrong |
| Rolling cars | not found | mean 14 mph, 90th percentile 20 | |
| Cars past the line per lane and hour of green | about 1,900 | 50-690 | the reason: the first in line is held by the crossing beyond, by walkers, or by other turning cars |

## When something happens in the street (24 Dec 2026)

Numbers read from search summaries and abstracts, not yet from the full papers. Only facts are used; nothing is copied.

| Topic | Real | Ours |
|---|---|---|
| Startle at a loud bang | blink after 20-40 ms, head after 60-120 ms, legs after 145-395 ms ([overview](https://en.wikipedia.org/wiki/Startle_response), CC BY-SA) | everyone who hears it flinches at once, 0.35-0.75 s |
| What people do at a shot | no study with seconds from real footage found; so the mix of running, ducking and freezing is **our judgment** | by temper |
| Bystanders at a fight or assault | at least one steps in in about 9 of 10 cases, 219 conflicts on security cameras in three countries; more bystanders, more help ([Philpot and others, 2019](https://ore.exeter.ac.uk/repository/handle/10871/37604), abstract, all rights with the publisher) | they stare, step away and shout; one steps in and talks when somebody steady enough is near |

## What to change first

1. Rush-hour walking pace: realised 1.03 m/s against NYC 1.2-1.3; ease the corner and crowd slow-downs.
2. Traffic throughput: more cars across on each green (see above). Not slower cruising.
3. People stopping to talk in the walking stream, including walking pairs, not only at the wall.
4. Jaywalkers' accepted gap: about 3-4 s now, 5 s or more observed.
5. First car at green: add a short driver reaction instead of moving instantly.
6. Lane changes at speed: 3 s to 4-5 s.
7. Passers-by glancing up (and a few stopping) when others look up.
8. Slower elderly walkers (about 1.1 m/s); Walk timing at 1.22 m/s.
