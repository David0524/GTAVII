# NARRATIVE_PROGRESS: Tenderloin '74 narrative team

## District life, stranger's reading, daily change (24 Dec)
- `content/window_cards.json` (`narrative/tools/window_cards.py`): 272 hand-lettered shop window cards in 50 trades, no two alike, for exteriors' window sheet; prices of things the game does not sell are estimates.
- `content/district_life.json` (`narrative/tools/district_life.py`): who is on the street in six districts at 7, 12, 18, 22 and 2, on a weekday, a Saturday and a Sunday. Sources carry single facts only; **every number is an estimate**. Since 24 Dec also `rooms`: the 11 kinds of indoor places the crowd left empty (barber shop, Penn Station, Grand Central, the Fifth Avenue tower, the Pennsylvania), 14 rows.
- 60 overheard talks, ten per district (`narrative/tools/build_district_talks.py`). New key `days` in a trigger's `when`; a build that does not read it plays the talk any day.
- `content/barks/daily_change.json` (`narrative/tools/build_daily_change.py`): 27 kinds of shop and vendor, two lines each for morning, sold out, rain, blackout. No code reads it yet, no voices yet.
- `narrative/STRANGER_READ_M3_M14.md`: where M3 to M14 are unclear to a newcomer, or have two talks in a row, with the shortest fix. Bot records exist for M3, M13 and M14 only. Written in: M5's shorter tail, M12 o3b, Earl's line in M13. `narrative/STRANGER_READ_M15_M32.md`: the same for M15 to M32 and the side jobs (records for M17 and M18 only). Written in from it: why Delphine and Nick come to the march (M28), and a last word for nine side jobs.

## Credits, closing page, proofread (24 Dec)
- `content/talk_eyes.json` (`narrative/tools/talk_eyes.py`): whom each of the 1,720 spoken lines is said to, for the talk camera. A new talk with three or more people fails the check until its listeners are written.
- `tests/credits-cover.test.ts`: fails when a shipped file or an imported library has no credit row. Add the row in `narrative/tools/credits.py`.
- `narrative/MAP_DATA_OFFER.md`: draft page offering the changed map data. Not published; the owner decides.
- `content/credits.json` (built by `narrative/tools/credits.py`): the credits, the closing page and the list of license texts the screen must open. `narrative/CREDITS_AUDIT.md`: eleven items to settle, with owners. `credits.py --scan` lists any shipped folder on any fetched branch that no credit covers.
- Proofread: US spelling now also checked in item, seller, window, sign and lesson-key fields; names and post-1974 words checked by hand-made lists, not by a test.

Source of truth for the narrative team. Read it first at the start of every session and
update it last. The brief is `NARRATIVE_BRIEF.md`, and engine status is in `PROGRESS.md`.

## Handover notes (24 Dec 2026)
- **Never merge these commits alone:** 9bf4b4b34 and bdbde4435 (errors in Tar Beach, fixed in fd86391ec).
- **M23's chase** (through the passage to Penn's platform) is bdbde4435, taken back out until missions 3 has seen its runtime part (5d52a1f4e) work in the game. To bring it back: revert the commit "M23: the quiet passage again".
- **Written, not playing yet:** content/room_talk.json (gameplay), content/next_day.json and the new kinds in ui/news_templates.json (engine, UI, gameplay), content/ui/lessons.json (UI, gameplay). What is missing for each: narrative/FIRST_HOUR.md and each file's _note.
- **New builders and checks:** side_steps.py, room_talk.py, city_answers.py, lessons.py, then build_first_hour.py. All but the last take --check.

## Status
| Phase | State |
|---|---|
| N1. Story bible | **Approved; combat rework pending (step 2)** (after reviews 1–3) → `narrative/N1_STORY_BIBLE.md` |
| N2. Cast | **Done** (with appearance sheets; no review objections) → `narrative/N2_CAST.md` (generated from `content/cast/*.json`) |
| N3. Story structure | **Done** → `narrative/N3_STRUCTURE.md` (32-mission chain, branches, endings, relationships, act-by-act world) |
| N4. Mission specs and side activities | **Done.** All 32 missions in `content/missions/`; 20 side activities in `content/activities.json`; M1 fully playable. Validator: 0 errors (104 warnings = dialogue scripts due in N5). |
| N5. Dialogue and barks | **Done.** 155 dialogue scripts (about 790 lines: all 32 missions + 44 side-activity scenes), 57 NPC archetypes, 21 bark pools (477 lines; 12 core pools with 31+ each), plus 78 edge barks. Validator: 0 errors, 0 warnings. |
| N6. Ambient world and business registry | **Done.** 44-name registry (`content/BUSINESS_NAMES.md`, 4 names rejected after search); 15 weekly front pages (with ending variants); 4 radio stations (22 invented songs, 27 DJ lines); 8 tags, 13 slogans, 14 posters; 6 overheard grate scenes; 12 dressed interiors (4 per act). |
| N7. Integration | **Static pre-pass done** (`narrative/N7_PREPASS.md`, `narrative/tools/reach.py`): 32/32 reachable, 0 issues; the clock-policy need was filed as ENGINE_REQUESTS 10. **Blocked:** the engine schema checker and headless play-through wait on engine Phase 7 hooks. |

## Files
```
NARRATIVE_PROGRESS.md      this file (status, decisions, open questions, SOURCES, critiques)
narrative/N1_STORY_BIBLE.md  premise, loglines, pillars, PC, social geography, acts, timeline
narrative/N2_CAST.md       GENERATED cast sheets; edit content/cast/*.json and re-run the tool
narrative/tools/cast.py    validates the cast (line length, 24h schedules, ids, edges, places) and renders N2_CAST.md
content/cast/*.json        cast source of truth: leads, principals, secondary
content/boundaries.json    map-edge blockers, invented film shoot and agencies, edge barks (with the oversight BOUNDARIES design)
narrative/N3_STRUCTURE.md  acts, chapters, 32-mission chain, branches A/B, endings, relationship rules, world changes by act
narrative/tools/content.py validates missions, dialogue, triggers, spawns, interiors and flags; renders content/FLAGS.md
narrative/tools/build_act1_missions.py  authoring source for Act 1 mission JSON (edit here, re-run)
content/missions/, content/dialogue/, content/triggers/, content/spawns.json, content/interiors.json, content/flags.json (+ FLAGS.md)
content/activities.json    20 side activities (pool rows keyed by placeholder), built by narrative/tools/build_activities.py
narrative/tools/build_act23_missions.py  authoring source for M10–M32 mission JSON
content/npc_archetypes/    53 archetypes (contract shape), built by narrative/tools/build_archetypes.py
content/barks/             21 bark pools, built by narrative/tools/build_barks.py
narrative/tools/dlg_act1.py, dlg_act2.py, dlg_act3.py, dlg_activities.py  authoring sources for all dialogue (edit there, re-run, validate)
content/businesses.json, BUSINESS_NAMES.md, newspapers.json  (narrative/tools/build_world.py)
content/radio.json, street_text.json, interior_dressing.json, amb_grate_* dialogue and triggers  (narrative/tools/build_world_b.py)
content/places.json        narrative place ids (loc.*) pinned to real intersections and block faces
ENGINE_REQUESTS.md         capabilities needed beyond the draft hook contract, with fallbacks
content/                   (from N4 on) machine-readable missions, triggers, dialogue, etc.
```
`src/` and `tools/` are engine-owned, and the narrative team doesn't touch them.

## Branch note
`NARRATIVE_BRIEF.md` and the engine's Phase 1 were committed on
`claude/tenderloin-74-engine-qi54lt`, not on `main`. The narrative branch
(`claude/sharp-maxwell-jnb6hr`) was fast-forwarded onto it so it carries the engine docs
and `public/data/world.json`.

## Review log
**26 Nov 2026, N1 review 1.** The reviewer said:
- Teddy stays the lead.
- **Three totally different playable leads**, in the spirit of rotating-lead open-world
  games, converging for key missions and **introduced one at a time through the first
  half**.
- **Sensitive subjects are fine. Prostitution should be present in the world.**

Applied in the bible:
- Delphine Moore (§3b) and a third lead (§3c) added.
- A 32-mission rotation table (§6.0): Delphine arrives in M6, the third lead in M15, all three are
  playable by M17, and there are 10 joint missions.
- Sensitive-subject handling rules rewritten (§7).
- ENGINE_REQUESTS #5 (switching leads).

**26 Nov 2026, N1 review 2.** The reviewer said: *"Cut Ezra. Make him a rich business man."*
Applied:
- Ezra Lomax was removed completely (including the gay double-life storyline and the
  photo-blackmail thread).
- The third lead is now **Nikos "Nick" Varelas**, 51, a self-made Kastorian fur magnate who
  is cash-poor, pays everyone, and is the buyer of record of the Corwin (bible §3c).
- Augie Lomax stays as the trucking boss, with no son.
- Missions 15–32 were re-pointed to Nick: his vaults fail on the first brownout, he meets
  Delphine over a lease, and the three-lead vault job becomes his insurance scheme.
- A name check found no notable real "Nikos/Nick Varelas" in the fur trade. Real fur houses
  at 143 and 210 W 29th St are noted, and those addresses are off-limits for invented
  businesses.

**26 Nov 2026, N1 review 3.** The reviewer said: *"All your calls. Begin N2."*
- **Branch A approved:** in M12, Teddy wears Calloway's wire or burns it.
- **Branch B approved:** in M29, who gets the ledger (the prosecutor, the tenants and the
  press, or Teddy keeps it).
- No third branch: two is enough, and the brief allows two or three.

**26 Nov 2026, coordination.** The user confirmed they set up the **oversight session**
(`session_01H4ZSJ99NBvPVUNdV2re88V`) and told me to follow its suggestion. (Its own
correction: it relays the user's decisions word for word and coordinates the streams.
Content calls stay with the user and each stream, and format and contract calls stay with
the engine.) and that the map is being expanded
(talk to the oversight session for details). Requests taken from it:
- **Appearance sheets** for the Characters workstream. They're now an `appearance` block on
  all 3 leads and 12 principals: build, height, skin tone and hex, hair and hex, face,
  posture, gait, mannerisms, and wardrobe per act. Validated by `cast.py`.
- **Boundary content** for `docs/briefs/BOUNDARIES.md` (layer 2). Now in
  `content/boundaries.json`:
  - the invented film shoot NIGHT RATE (Kettle & Crane Pictures);
  - the invented utility Hudson Union Steam & Power, plus three invented city bodies;
  - 12 blockers with act and time rules;
  - 78 barks (32 of them for the barricade cop).

  Placements are provisional until the bounds are confirmed.
- **Edge rule:** no mission, tail or chase within one block of an edge. ENGINE_REQUESTS #6
  lists the story locations that need the expanded bounds.
- Name checks: "Night Rate" (no 1970s film by that title), Hudson Union (no such utility),
  and Kettle & Crane (chosen after "Lamplight" and "Halyard" turned out to be real
  production companies). The Audio workstream will consume N5 barks and N6 radio content.

**26 Nov 2026, standing instruction** (the user's words, relayed by oversight): *"Yes, keep
each chat pushing to its next milestone."* Work continuously through N2 → boundaries → N3 →
N4 (opener and Act 1 chain first, for the engine's vertical slice). Commit and push at each
step. Stop to ask the user only about scope cuts, sensitive-subject changes, or real people
and licences. Creative calls are mine ("All your calls") and get logged here.

**Engine responses (ENGINE_RESPONSES.md on the engine branch):** requests 1–5 were all
ACCEPTED. The bounds are final (E4): west mid-block 10th–11th, north 47th–48th, east
Lexington–3rd, south 18th–19th. Missions keep 60 m inside the edge. The Dyer Ave tunnel
trench is now playable terrain. Terrain relief (E1) is proposed, so missions mustn't depend
on flat ground. Answers to the engine's asks (lead spawns, clock range) are filed in
ENGINE_REQUESTS.

## Current proposal
- **Leads:** Teddy Arce (ex-cop, night clerk: *access*), Delphine Moore (former presser,
  works the Eighth Ave strip and banks the women's savings club: *reading people, photo
  evidence, on foot*), Nick Varelas (fur magnate, buyer of record of the Corwin: *money
  and leverage, night driving, rich interiors*).
- **Premise:** a post-Knapp syndicate rebuilds the payoff "pad" as legal-looking
  paperwork. Each lead is one moving part of it: Teddy collects, Delphine's club gets
  taxed, Nick pays.
- **Dramatic question:** Can you protect your block when every kind of protection is for
  sale, without becoming the one who sells it?
- **Pillars:** P1 Follow the money · P2 The grid is the game · P3 Everybody's on a shift
  · P4 Owed, not owned · P5 The city is running out.
- **Acts:** 1 "Dusk" (M1–9, 21 Jun–4 Jul) · 2 "Heat" (M10–21, to 7 Aug) · 3 "Resignation"
  (M22–32, to Labor Day) · Epilogue "October".

## Still awaiting the reviewer
1. N2 cast review (see the self-critique below).
2. ENGINE_REQUESTS #1 (calendar) and #5 (switching leads) are needed for the structure
   as designed. Both have fallbacks.

## Decisions made (narrative-side)
- **Calendar:** 21 Jun 1974 (Friday, solstice) to 2 Sep 1974 (Labor Day), plus an
  epilogue on 1 Oct 1974. Weekdays checked against the 1974 calendar.
- **No real person is named, even as background.** The mayor, the President, union
  leaders and commission members are referred to only by office. The 1974 WTC
  high-wire walk is left out.
- **Real brands are referred to generically** until N6 assigns cleared invented names:
  "the Herald Square department store", "the power company", "the city's tabloids".
- **The period nickname for the Eighth Avenue strip is not used.** It evoked runaway
  minors, which our content rules keep entirely out of the game.
- **In-world brownouts are invented.** Research found no documented summer-1974
  Manhattan brownouts. What it did find was the utility's own projection of negative
  reserve margins for Aug–Sep 1974 [S15]. The game's brownouts are framed as plausible
  invention, not history.
- **The 1975 crisis events are foreshadowing only.** Fear City, mass layoffs and the
  sanitation strike [S18] don't happen in 1974.
- **Three-lead rules:** each lead gets a solo mission before any joint one; joint missions carry the act turns; no ending requires one lead to kill another.
- **Crews are defined by trade, not ethnicity.** The trucking combine, the plainclothes
  unit, the SRO syndicate and the arcade operators are all mixed. Every community in the
  district has legitimate, sympathetic principal or secondary characters (enforced in N2).

## Open questions / research to do in N2–N3
- `flag.act3_started` (used by `content/boundaries.json`) must go into `content/FLAGS.md` when
  that file is created in N3/N4.
- Which 1974 side-street one-ways the engine assumes (DATA_SOURCES says OSM today). This
  matters for the street-race and tail missions, so I'll check with the engine team.
- Whether there was a 1974 Hotel Pennsylvania convention calendar (a texture detail, low
  priority).
- Detailed 1974 Garment District trucking practices (sources are thin, [S4]). I want
  oral histories before writing the Carriers' Association missions.
- Radio landscape in 1974 (AM Top 40 vs FM soul/salsa formats). The sources found so far
  [S19] cover genres, not station formats. All stations will be invented anyway.

---

## SOURCES
Each period claim that drives a story beat is listed here. Secondary sources are flagged.

- **[S1] Knapp Commission:** founded 1970; preliminary report Aug 1972, final Dec 1972;
  "grass-eaters" (passive, opportunistic) vs "meat-eaters" (actively seeking gambling
  and drug payoffs); recommended commander accountability and Internal Affairs field
  offices. Sources: [Wikipedia, Knapp Commission](https://en.wikipedia.org/wiki/Knapp_Commission);
  [EBSCO Research Starters](https://www.ebsco.com/research-starters/politics-and-government/knapp-commission);
  [John Jay College, NYPD oversight](https://lib.jjay.cuny.edu/nypd/oversight).
  *Drives:* Teddy's backstory, the post-pad vacuum, Mayhew.
- **[S2] Office of the Special Prosecutor:** created by executive orders on 19 Sep 1972,
  acting on the Knapp recommendation, with jurisdiction over corruption in the NYC
  criminal justice system (dissolved 1990; sources conflict on the exact year).
  Sources: [NY State Archives finding aid](https://findingaids.nysed.gov/do/873f53b7-f26e-5111-9921-e1c53a9e8a80);
  [NY Law Journal retrospective](https://law.com/newyorklawjournal/2019/10/29/remembering-the-tumultuous-years-under-special-prosecutor-maurice-nadjari).
  *Drives:* Calloway, Branch A. (The real official who led the office is **not** depicted.)
- **[S3] Fiscal crisis:** heavy short-term borrowing; by 30 June 1974 almost all FY73–74
  appropriations were spent; from Oct 1974 a plan to close a roughly $1.5B gap; cash ran
  out in spring 1975. Sources: [SEC chronology (1977)](https://www.sechistorical.org/collection/papers/1970/1977_0826_SECNewYorkBChronology.pdf);
  [Wikipedia, 1975 NYC fiscal crisis](https://en.wikipedia.org/wiki/1975_New_York_City_fiscal_crisis).
  *Drives:* P5, the epilogue, newspapers.
- **[S4] Garment District:** streets used as freight arteries, congested with trucks;
  racks pushed by hand through the street; long manufacturing decline. Sources:
  [Skyscraper Museum, Urban Fabric](https://old.skyscraper.org/EXHIBITIONS/URBAN_FABRIC/nw16.php);
  [Wikipedia, Garment District](https://en.wikipedia.org/wiki/Garment_District,_Manhattan);
  [Gotham Center, Garment Industry History Project](https://www.gothamcenter.org/garment-industry-history-project).
  *Thin on 1970s trucking specifics. More research is needed before N4.*
- **[S5] Garment workforce:** Puerto Rican women's low-wage labour kept the industry
  going into the 1960s; Dominican women followed; about 25,000 Chinese garment workers
  in NYC by 1980, more than 80% women. Sources:
  [ILWCH, "Sweatshops Here and There"](https://cambridge.org/core/journals/international-labor-and-working-class-history/article/sweatshops-here-and-there-the-garment-industry-latinas-and-labor-migrations/C0ABF034E31C445068355742C81016A5);
  [Labor Arts, "We Are One"](https://www.laborarts.org/?p=241194).
  *Drives:* Carmen Arce, the loft-shop subplot.
- **[S6] SRO decline and J-51:** the J-51 tax incentive (from 1955) encouraged converting
  SRO units; critics said owners used it to remove SRO tenants, including through
  harassment. Sources: [Supportive Housing Network of NY, history](https://shnny.org/learn-more/what-is-supportive-housing/history-of-supportive-housing/);
  [Fordham Urban Law Journal](https://ir.lawnet.fordham.edu/ulj/);
  [Sullivan & Burke, "SRO Housing in NYC: Origins and Dimensions of a Crisis"](https://queerspace.commons.gc.cuny.edu/files/2020/05/SINGLE-ROOM-OCCUPANCY-HOUSING-IN-NEW-YORK-CITY_-THE-ORIGINS-AND-DIMENSIONS-OF-A-CRISIS.pdf).
  *Drives:* the Lisle syndicate, the Corwin plot.
- **[S7] Welfare hotels near Herald Square:** a Broadway hotel near 32nd St was renting
  to the city for emergency housing from the early 1970s (sources say 1970 or 1973).
  Sources: [Hospitality Net, hotel history](https://www.hospitalitynet.org/opinion/4112153/nobody-asked-me-but-no-270-hotel-history-hotel-martinique-1910).
  *Drives:* the welfare-hotel belt. The real hotel isn't used. The Corwin is invented.
- **[S8] 42nd Street and Eighth Avenue:** the Deuce's grindhouses and 1970s low point;
  sex businesses on Eighth Ave; later cleanup through eminent domain. Sources:
  [Untapped Cities](https://untappedcities.com/2019/08/21/10-seedy-remnants-of-gritty-old-times-square-you-can-still-see-today/);
  [Criterion, Times Square on film](https://www.criterion.com/current/posts/8549-how-the-movies-captured-times-square-s-grimy-golden-age);
  [CUNY dissertation on the Deuce](https://academicworks.cuny.edu/gc_etds/6066).
  *Popular-history sources. Verify against the CUNY dissertation before N6.*
- **[S9] Penn South:** an ILGWU-sponsored limited-equity co-op between Eighth and Ninth
  Aves, W 23rd–29th, occupied from May 1962. Sources: [Wikipedia, Penn South](https://en.wikipedia.org/wiki/Penn_South);
  [Cornell ILR, ILGWU](https://ilgwu.ilr.cornell.edu/announcements/16.html).
  *Drives:* Carmen's home.
- **[S10] Early Korean presence:** in the 1970s–80s Korean wholesalers clustered between
  24th and 34th Sts, Fifth to Sixth; a Korean restaurant opened in midtown in 1972; the
  32nd St strip proper grew later (late 1970s–80s; sources disagree). Sources:
  [Wikipedia, Koreatown Manhattan](https://en.wikipedia.org/wiki/Koreatown,_Manhattan);
  [Macaulay CUNY, Koreatown: Evolution](https://eportfolios.macaulay.cuny.edu/seminars/gardner07/articles/e/v/o/Koreatown%7E_Evolution_b853.html).
  *Drives:* a small, early Korean presence only. There's no "Koreatown" in 1974.
- **[S11] Flower District:** wholesalers on W 28th St since the late 1870s; about 60 shops
  at the 1970s peak; trade begins around 5 a.m. Sources:
  [NYC Historic Floral District](https://thursd.com/articles/james-francois-pijuan-nyc-historic-floral-district);
  [Medium, NYC Flower District](https://medium.com/nyc-flower-district/deforestation-in-manhattans-midtown-jungle-6d95ba7221a1).
  *The shop count is approximate.*
- **[S12] Fur District:** 27th–30th Sts, Sixth to Eighth; Kastorian Greek furriers
  replaced the aging Jewish furriers after the Greek Civil War; 800 manufacturers in
  1979. Sources: [6sqft, NYC fur trade](https://www.6sqft.com/from-beavers-to-banned-the-history-of-new-york-citys-fur-trade/);
  [Wikipedia, Fur industry in Kastoria](https://en.wikipedia.org/wiki/Fur_industry_in_Kastoria).
  *Summer cold storage of customers' coats is common furrier practice; I still need a
  period source before the vault mission (N4).*
- **[S13] Bryant Park:** by the early 1970s largely taken over by drug dealers and avoided
  by office workers; restored 1988–92. Sources:
  [Bryant Park Corp., history](https://bryantpark.org/blog/history-of-bryant-park-modern-times);
  [APA Great Places](https://planning.org/greatplaces/spaces/2010/bryantpark.htm).
- **[S14] State drug laws:** signed 8 May 1973, effective 1 Sep 1973, with mandatory
  minimums (for example 15-to-life for possession of 4 oz of narcotics). Sources:
  [Wikipedia, Rockefeller Drug Laws](https://en.wikipedia.org/wiki/Rockefeller_Drug_Laws);
  [NPR (2013)](https://www.npr.org/2013/02/14/171822608/the-drug-laws-that-changed-how-we-punish).
  *Drives:* informant pressure on small dealers.
- **[S15] Power utility in 1974:** the 1974 fuel bill was about $800M against $300M in
  1973; the second-quarter dividend was omitted on 23 Apr 1974, the first omission in
  roughly 90 years; the utility asked customers to conserve; June 1974 filings projected
  negative reserve margins for Aug (−475 MW) and Sep (−68 MW) 1974. Sources:
  [Time, "Shock from Con Ed"](https://content.time.com/time/magazine/article/0,9171,943685,00.html);
  [Richmond Fed Economic Review 1974](https://www.richmondfed.org/-/media/RichmondFedOrg/publications/research/economic_review/1974/pdf/er600401.pdf);
  [NRC docket](https://www.nrc.gov/docs/ML0936/ML093630665.pdf).
  *No documented 1974 Manhattan brownouts were found, so the game's brownouts are invented.*
- **[S16] Presidential resignation:** televised address on the evening of Thu 8 Aug 1974,
  effective Fri 9 Aug 1974. This is common knowledge; I'll add a citation in N3.
- **[S17] Subway in 1974:** 35¢ fare (raised in 1972); deferred maintenance; graffiti
  rising, with more than 1,400 transit arrests in 1973 and more than 2,000 in 1974.
  Sources: [nycsubway.org, the TA in the 1970s](https://nycsubway.org/wiki/The_New_York_Transit_Authority_in_the_1970s);
  [DPLA / EPA DOCUMERICA photo caption](https://dp.la/item/1ff217eafe098d99c2b54830c0d3395b).
- **[S18] 1975 events (out of scope for 1974):** the police cuts and the "Fear City"
  pamphlet (June 1975), the 1975 sanitation strike, and the vacancy freeze and merit
  halts under the new administration. Sources:
  [NYRB review of *Drop Dead City*](https://www.nybooks.com/articles/2025/06/26/the-vanishing-mr-beame-drop-dead-city/);
  [Macaulay CUNY seminar page](https://eportfolios.macaulay.cuny.edu/seminars/napoli09/index-54799.html).
- **[S20] Runaway shops:** garment work fled New York for the South, and later the
  Caribbean and beyond, in the postwar decades; relocation deepened racial segregation of
  the jobs. Sources: [Battle, "On the Auction Block", ILWCH (2022)](https://doi.org/10.1017/s0147547922000059);
  [Freeman, *Working-Class New York*, ch. 9](https://rodriguez21lpol301.commons.gc.cuny.edu/wp-content/blogs.dir/17962/files/2021/10/Working-Class-New-York-Joshua-Freeman-Chap-9.pdf).
  *Drives:* Delphine's backstory.
- **[S21] (Unused since review 2, when Ezra was cut; kept for reference.) Policing of gay New Yorkers around 1974:** entrapment for cruising was curtailed
  in the late 1960s; bar raids continued after Stonewall (for example the 1970 Snake Pit
  raid); serious harassment had become less common by the early 1970s. Sources:
  [NCJRS abstract, police harassment 1960–1980](https://ojp.gov/ncjrs/virtual-library/abstracts/police-harassment-homosexual-women-and-men-new-york-city-1960-1980);
  [OutHistory, Gay Bars and Antigay Policing](https://outhistory.org/exhibits/show/docsw/docsw1);
  [Gay City News, Corruption before and after Stonewall](https://gaycitynews.com/corruption-before-after-stonewall/).
  *Drives:* Ezra's threat is private blackmail and exposure, not routine arrest. Raid
  frequency for 1971–75 is still unverified, so no raid is set in 1974 without a source.
- **[S19] Music in 1974:** disco emerging from New York and Philadelphia club culture in
  1974; salsa at a creative peak after the early-1970s club and stadium concerts.
  Sources: [Carnegie Hall, salsa's New York history](https://carnegiehall.org/Explore/Articles/2024/12/20/Salsas-New-York-History);
  [Carnegie Hall timeline, disco](https://timeline.carnegiehall.org/genres/disco).
  *Genre texture only. All songs, artists and stations in the game are invented.*

---

## Phase N1 self-critique

**Against the pillars**
- P1 (Follow the money) is the backbone of the premise. The risk is that it becomes
  abstract ("ledgers") and stops being tactile. N3 has to make each collection a
  person handing over something they need.
- P2 (The grid) is served by the walk up Broadway and the trade-by-block geography. I
  haven't yet designed a mission that really *depends* on 1974 one-ways; that work is in
  N3/N4. The engine's side-street directions are also assumed rather than verified.
- P3 (Shifts) is strong in the geography table. Schedules come in N2.
- P4 (Owed) has stated themes but no defined relationship mechanics yet (which numbers
  move, and what thresholds do). That's needed in N3.
- P5 (Running out) is well grounded for money and power. Rooms (SROs) are strong.
  "Running out of time" needs to be shown through act-by-act world changes.

**Against the content rules**
- All characters, crews, the hotel and the precinct are invented. Real institutions
  appear only by office. No real individual is named, but I left the real Special
  Prosecutor's name in a SOURCES URL slug, which is fine for research notes and must
  never reach `content/`.
- Real brands: the bible refers generically to the department store and the utility.
  No invented brand has been cleared yet. The Corwin, the Seventh Avenue Carriers'
  Association and the other names are **provisional** until the N6 search.
- Risk of stereotype: the trucking combine and the arcade operators are archetypes with
  long ethnic-coding traditions in crime fiction. The fix is in N2: make leaders and
  members cross-community, and give every community at least one dignified principal.
- Sex work and the drug trade are handled through people with goals. The beats that need
  sign-off are listed rather than assumed.

**Against the mobile rules**
- The core loop (walk, drive, deliver, tail, talk, photograph) needs no precise aim. The
  premise deliberately makes Teddy a non-gunman.
- The opening walk-and-talk is long. On a phone it needs checkpoints (Flatiron → 28th St
  → 34th St) and must never require keeping pace exactly with an NPC.
- Brownout nights reduce visibility, so objectives need lit landmarks and strong HUD text
  on dark blocks to stay readable on a small screen.

**Weakest part:** the antagonist Lisle risks being a "suit in an office" who can't appear
in an open world. N2 should give him a daily route (lunch at a fixed counter, a walk to
the courthouse buses, a car with a driver) so the player can tail and photograph him.

**N1 outcome:** approved after three reviews. Teddy is the lead, with three converging
leads; the third lead was changed to Nick Varelas; both branches were approved.

---

## Phase N2 self-critique

**What was delivered:** 3 leads, 12 principals and 26 secondary characters (41 in total).
Each has an id, age and birth year, origin, occupation, want, need, secret, speech pattern
with three subtitle-safe sample lines, home and haunts at real intersections, a 24-hour
weekday schedule, relationship edges (156, weighted −3 to +3), an act arc, a wardrobe and
silhouette brief with a palette, and mission appearances. `narrative/tools/cast.py`
enforces the brief's mechanical constraints. I tested it by injecting five faults and it
caught all five.

**Against the pillars**
- P1 (Follow the money): every principal is placed on the payment graph as a payer,
  collector, banker or ledger-keeper. Three people now hold independent copies of the
  evidence (Kearney's Christmas list, Marjorie's carbons, Wurtz's locker). That gives N3
  several routes to the ledger and stops Branch B from being a single point of failure.
- P2 (The grid): every haunt and schedule entry is a real intersection or a pinned block
  face. **Gap:** `content/places.json` puts invented businesses on real block faces without
  checking what stands there in the engine's footprints. N4 must check each one against
  `world.json`, and must avoid live businesses at real addresses (I've noted the real fur
  houses at 143 and 210 W 29th St).
- P3 (Shifts): every character has a working day. The three leads' hours barely overlap
  (Nick by day, Teddy at night, Delphine late night), which suits switching. The cost is
  that joint missions must be set at the edges of shifts (dawn, dusk, brownout nights).
  M9, M18 and M32 already are.
- P4 (Owed): the edges seed the save-state `relationships`. **Missing:** what moves the
  weights, and the thresholds that change outcomes. That belongs in N3.
- P5 (Running out): Feld's runaway shop, Nick's double pledge, Calloway's funding deadline
  and Augie's illness all run on clocks.

**Against the content rules**
- All 41 characters are invented. A web check of the principal names found no notable
  real namesakes. While drafting I renamed three secondaries whose original names belonged
  to real public figures. Secondary names weren't web-searched one by one; they're common
  name combinations with no fame attached. **Risk accepted:** re-check before ship.
- Representation audit: every community in the district has sympathetic principals or
  secondaries in legitimate trades: Puerto Rican (Carmen, Navarro, Inez), Black American
  (Odessa, Calloway, Marcus, Delroy), Greek (Yiannis, Eleni), Korean (both Baeks), Chinese
  (Mei-lin), Italian (Moretti, a legitimate florist who refuses the pad, not a mobster),
  Jewish (Ostrow, Feld) and Irish (Kearney). Corrupt figures are spread across
  backgrounds. One fix was made in this phase: Claudette was changed from a hotel-bar
  worker to a chambermaid, so the sex-work cast isn't drawn mostly from one group and the
  club reads as a working women's bank. **N5/N6 must** keep the ambient sex-worker
  archetypes mixed in background.
- Sex work: Delphine, Tina and Rita (retired) are written with goals, humour and money
  sense. The pimp, Lonnie, has a motive (debt) and is deliberately unglamorous. Nothing
  sexual appears in any sample line or schedule.
- Minors: Inez's children are referenced only. They have no ages on file, and a rule keeps
  them off the map during M26. Dwayne is 19.
- Drugs: Ricky is a person under the 1973 laws, not a mechanic. There's no use gameplay.
- Real institutions only by office: the Special Prosecutor's office, the ILGWU (Carmen's
  union), the furriers' union, the Public Library. The department store and the newspaper
  stay generic until N6.

**Against the mobile rules**
- Every sample line is 90 characters or fewer (enforced), and none depends on audio.
  Objective-text limits (40 characters) apply in N4.
- Schedules give the NPC system fixed, findable positions (for example Lisle at
  12:40 at the luncheonette), so tails and meets can rely on map knowledge rather than
  fast reflexes.

**Weak spots to fix in N3**
- Ruth Calloway and Nora Finch both want the ledger, and their roles overlap. N3 should
  give them opposed constraints, so Branch B is a real choice between two flawed outlets.
- Nick has few warm relationships (Eleni +2, Yiannis +1). That's on purpose, but his
  playable arc needs at least one non-transactional bond. Candidate: Odessa, after M30.
- Mayhew has the richest backstory but appears in only 10 missions. The 1971 secret needs
  mid-game seeding (Act 2), not just the M25 payoff.

**N2 outcome:** carried on under the standing instruction. Appearance sheets were added at
the Characters stream's request.

---

## Phase N3 notes
The self-critique is in `narrative/N3_STRUCTURE.md` §9. Creative calls made under "All your
calls":
- Branch B has four outcomes, including **B4 "Ashes"**, a complete bleak ending for players
  who closed both doors.
- Lead resolutions (Tina, the Corwin's fate, the lease) are labelled as resolutions, not
  extra branches.
- The Corwin can be given for $1 to an invented non-profit (the West Midtown Housing
  Council). This is Nick's non-transactional bond with Odessa.
- Calloway and Finch now have opposed constraints: a live witness and a September deadline,
  against two corroborations and an editor's conflict.
- The open order for M23–M25 gives Act 3 some player freedom.

## Phase N4 progress
- **Act 1 (M1–M9)** is specced to the contract, plus the extensions in ENGINE_REQUESTS 8.
  Every objective's text is 40 characters or fewer, names a real place and was validated.
- **M1 is playable end to end** once the engine hooks exist: 7 dialogue scripts, an
  overheard trigger, spawns (including `spawn.player_start` at the prow, matching
  `world.json`), and interior markers for the Corwin.
- **Validator results:** 0 errors. 25 warnings, all for dialogue scripts scheduled for N5.
  The validator caught one real mobile-rule break (M4 had too few checkpoints for its
  length), which is now fixed.

---

## Phase N4 self-critique
**What was delivered:**
- **32 story missions** to the contract (plus the extensions in ENGINE_REQUESTS 8): giver,
  requirements (flags, act, time window, weather, date range), start trigger, objectives,
  fail states, checkpoints, rewards, flags, relationship changes, dialogue references,
  locations by intersection or place id, NPCs, archetypes, vehicles, and a mobile note.
- **20 side activities** (ENGINE_REQUESTS 9).
- **M1 is fully playable:** dialogue, trigger, spawns and interiors.
- **Validator:** 0 errors. It checks every objective's text (40 characters or fewer, and
  activities after substitution); checkpoint density (at least one per 5 minutes, and 3+ for
  missions over 12 minutes); references (characters, places, interiors, flags, scripts,
  triggers, unlocks); two pillars per mission; and the mobile notes.

**Against the pillars**
- P2 is weakest in the Act 3 dialogue missions (N3 §9). I added a movement leg to each: M22
  has the Times Square radio crowd and the drive to the Pennsylvania; M24 has a cross-town
  drive; M29 has the hand-over trip. They're still the least "grid" missions.
- P1 is everywhere, and literal in M9 (Delphine follows her own money) and in the
  Collections activity.
- P4 has real mechanics now: relationship gates fire in M18 (Yiannis's count), M24
  (Villalba), M26 (Manny, Gus), M30 (council) and M32 (Delroy's cab).

**Against the content rules**
- Hollis's death (M19) is off screen, and the camera rule is written into the spec.
- M26 can't end in a fire (failing restarts it), and the children are explicitly elsewhere.
- Sex work is context only (the club rounds, Walk Her Home). Photo Jobs subjects are petty
  fraudsters, never intimate targets.
- The numbers game and the drug trade are non-functional: no odds, recipes or instructions.
- The real presidential resignation is radio background with an invented narration, and no
  person is named.
- The ice-cream activity caps truck speed near children.
- All names stay provisional until the N6 search.

**Against the mobile rules**
- No objective needs precise aim (photos auto-frame).
- Every chase is an `evade` solved by two-door buildings or one-ways.
- Switch points sit only at calm beats.
- Branch choices are untimed and have a confirm step.
- Long missions (M18, M32) have five checkpoints.
- Every objective text names a real place.

**Risks and gaps**
- Act 3 leans on several contract extensions (`if`, `optional`/`onComplete`,
  `missionsDone`). Each has a fallback, but if the engine refuses them, M21, M29 and M27
  become variant missions (more files, the same story).
- The 104 dialogue scripts referenced (about 900–1,200 lines) are the bulk of N5.
- Ambient NPC archetypes (`npc.*`) are referenced but not yet defined. They're due in N5,
  with the barks.

---

## Phase N5 self-critique
**What was delivered:**
- **155 dialogue scripts, about 790 subtitle lines.** That covers every script referenced by
  the 32 missions and the 20 activities.
- **Branch A** (M12) and **Branch B** (M29) have confirm steps. Branch B shows locked options
  greyed out, with a stated reason ("Needs a witness who'll testify").
- **The four endings** are keyed by flags in M29 and M32. The lead resolutions are in M23,
  M27, M30 and M31.
- **57 archetypes in the contract shape**, and **477 barks**: 12 core pools, each with 31+
  lines across greet, idle, complain, rain, heat, horn, collision, player_running,
  player_vehicle, brownout and night.

**Against the pillars**
- P1: the envelopes speak: Baek's receipt for "nothing", Earl's "a tax with legs", Nick's
  "that's payroll".
- P2: directions are given the way New Yorkers give them (Delroy's "Sixth goes up, Seventh
  comes down"), and objective and bark text names real corners.
- P3: people are introduced by their shifts (Feld's loft, the 5 a.m. florist, Odessa's 30
  years in the hotel laundry).
- P4: relationship changes sit in about 60 choices.
- P5: the scarcity lines (heat, power, rooms, money) recur in barks in every pool.

**Against the content rules**
- **Real names:** in-game text no longer says "Knapp". The Commission is named after a real
  person, so lines now say "the Commission". The research docs keep the historical name.
  The President, the mayor and union leaders are never named. The resignation is invented
  radio narration.
- **Real brands:** a scan of all dialogue and barks found none. The only real proper nouns
  are public institutions and places (Bellevue as a hospital, Penn Station, the Hotel
  Pennsylvania, the White House in the radio line).
- **No slurs.** Period prejudice is implied (Kallis's condescension, the rental agent's
  "established tenants", Wurtz's "To Koreans. Clever."), and the writing doesn't endorse it.
  The characters it targets get the last word.
- **Sex work:** context and solidarity only. The strip pool's barks are about feet, rent,
  cops and friends.
- **Minors:** they appear only as ambient children (camp, hydrant, ice-cream customers), and
  the content rules are written into the archetypes.
- **Death:** Hollis's death is off screen, and the camera rule is in the dialogue context.
- **Arson:** prevented, with no fire.

**Against the mobile rules**
- Every line is 90 characters or fewer. Choices are at most 4, each 40 characters or fewer,
  and none is timed (enforced).
- Inner monologue uses `emotion: "inner"` and should render in italics.
- No information is carried only by audio: radio and payphone lines are subtitled and
  marked "(Radio)" or "(Payphone)".

**Risks and gaps**
- **Accent and dialect:** I avoided phonetic spelling. Some characters use simplified syntax
  (Mr. Baek's short sentences, Yiannis's bluntness), which reads as character but could slide
  toward caricature. **Recommendation:** a sensitivity read by Korean-American,
  Greek-American, Puerto Rican and Black American readers before voice casting. This is
  flagged for the user, not decided by me.
- **Dialogue extensions** (line-level `requires`, `ifRelationship` and `setRelationships`;
  choice `confirm` and `disabledText`) are filed in ENGINE_REQUESTS 8. The fallbacks are
  documented.
- **Thin spots:** the Read the Room puzzles rely on the engine showing per-NPC "tell" lines,
  which aren't written yet. N6 will add them as interior ambient text.

---

## Phase N6 self-critique
**What was delivered:**
- **The business registry**, with signage text, era notes and the collision check for each
  name.
- **Weekly front pages** in two invented mastheads. Weeks 1–10 echo story progress with real
  background (sourced). Week 11 has four variants, one per ending. The epilogue page
  carries the real $1.5B budget-gap headline.
- **Radio:** four invented stations (deliberately no call letters or frequencies, since every
  real NYC dial position belongs to a real station), 22 invented songs, and DJ patter keyed to
  brownouts, 8 Aug and the march.
- **Street text:** graffiti (invented writers' tags; well-known real 1970s tags avoided),
  slogans by act and flag, and 14 posters (invented films and boxers).
- **Overheard talk:** six subway-grate scenes on the ambient channel.
- **Interiors:** twelve dressed interiors (four per act), including the Read the Room "tells"
  that N5 flagged as missing.

**Name checks, honestly:**
- **Rejected after searching:** Fun-O-Rama (a real arcade), Fifth Avenue Trust (a real
  historic bank), Clarion (a fictional paper in an existing franchise), and Lamplight and
  Halyard (real production companies).
- **18 ambient names were checked with multi-name queries.** The search engine may ignore OR
  syntax, so they're marked "batch-checked (weak)". **Before ship:** re-check each name on
  its own and run a USPTO trademark search on the story names.
- **Not searched (low risk):** descriptive or generic names (Lisle & Associates,
  luncheonettes and the like).
- **Song titles** aren't trademarks, but they mustn't be real songs. I chose unusual titles
  without checking them one by one, so they need a quick check before the Audio stream
  records them.

**Against the content rules**
- No real people: the President, the mayor and the comptroller appear only by office.
  "Knapp" no longer appears in-game.
- No real brands: the department store, the utility and the bank are all invented
  replacements.
- The grindhouse titles were reviewed, and one that leaned on an ethnic place name was
  replaced.
- Children appear only in a hydrant reference and the Korean-class poster.

**Against the pillars**
- The papers and the radio make P5 audible and readable every week.
- The tenant slogans turn P5 around in Act 3.
- Signage and sign prices (85¢ tuna, 30¢ pie, 15¢ paper) carry P1's texture.

**Gap:** the brief asks for neon and sign text per business. This exists for the registry,
but the engine still has to map shopfronts to real facades (a Phase 3 facade-generation
dependency).

---

## Direction changes (26 Nov 2026, relayed by the oversight session with the user's words verbatim)
These messages arrived while N5 and N6 were being written (they crossed). Recorded verbatim:
- **Landmark names (26 Nov 2026):** the user's words, verbatim: "Rename but that's a silly rename.
  They should be kinda similar to the actual name. Look how GTA does it". The user picked the
  oversight session's set: Macy's → Lacy's; MetLife Tower → Metropolitan Lifeline Tower; New York
  Life Building → New York Lifelong Building; Madison Square Garden → Penn Square Garden; Hotel
  Pennsylvania → Hotel Pennsylvanian; Empire State Building → Empire Estate Building; World
  Trade Center → World Trading Towers. The registry is `content/landmarks.json`, in the UI's shape;
  `real` is for dev matching only. All content was replaced and the validators are clean. Options and
  the reasoning are in `narrative/LANDMARK_NAMES.md`. **Before ship: USPTO clearance of these 7 names.**
- **Hotel Chelsea (26 Nov 2026):** the user chose "Hotel Kelsey (Recommended)" over Hotel Chelmsford
  (via oversight). Added to `content/landmarks.json` as `lm.hotel_chelsea`. **Before ship: USPTO clearance (now 8 names).**
- **N2 review:** "All good". N2 approved.
- **Combat:** "Full open world and missions like a GTA game". Police: "Witnesses + call boxes +
  bribes (Recommended)". The Gameplay chat owns the systems
  (`docs/briefs/GAMEPLAY_BRIEF.md` on `claude/awesome-keller-i9tmmu`).
- **Side quests:** "We need side quests too. These can be the most creative and fun. Missions
  can be what you mentioned but also stuff like driving around with NPC and collecting cash
  from multiple places. That's just an example, don't use that exactly. Remember many
  buildings should be able to be entered."
- **Map size:** "The original thought was small map, very interactive." Bounds per engine E8:
  mid-block 21st–22nd St to 43rd–44th St, and Madison–Park to mid-block 9th–10th Ave.
- **Economy:** "Make sure there's a way for players to make money aside from missions."
  (`docs/briefs/ECONOMY.md`)
- **Core systems:** chases, arrests, death, inventory, car theft and gun quality
  (`docs/briefs/CORE_SYSTEMS.md`).
- **Feature audit:** "Don't forget the minimap… populate with new icons/tags throughout as you
  discover more stuff. Not all at once. Really try to consider everything that GTA does.
  Definitely should be some pigeons and rats. Don't forget cutscenes… There's gotta be subway
  stations, right?? Maybe a mission in the subways." (`docs/briefs/FEATURE_AUDIT.md`)
- **Homes and cars:** "The characters should all have their own home. Apartments should match
  the characters. Should be able to buy/own cars too." (`docs/briefs/HOMES_AND_CARS.md`)

**Impact on work already done:**
- N5 dialogue and N6 world text were written before these arrived. Where the missions change
  in the combat rework, the dialogue and newspapers will be revised in the same pass.
- The validators make stale references show up immediately.

**Agreed order (oversight):**
1. Bounds
2. Combat rework of N1, N3 and N4 (and revise the N5 dialogue it touches)
3. Police, bribe, item, economy, homes and cars content
4. N4b side content (40–60 pieces, ranked, top 5 for the slice)
5. Cutscene scripts, starting with M1
6. Revise N6 for the reworked story

### Step 1: bounds (done)
- `content/boundaries.json` is re-keyed to the E8 edges: 20 blockers, prioritising the 1974
  outbound one-ways. The Lincoln Tunnel trench forms the west edge, and the rail yards and
  the dead highway are horizon only.
- Every content location north of 43rd St, west of 9th Ave or east of Madison was moved
  inside, at least 60 m from an edge:
  - M15's ice house is now W 37th St & 9th Ave, and M18's garage W 39th St & 9th Ave.
  - M22's radio crowd is now at 42nd St & 7th Ave.
  - Activity rows moved to Madison Ave and W 40th–42nd St.
- Validators: 0 errors and 0 warnings; 32/32 missions reachable.

---

## N7 pre-pass notes
- **Reachability:** all 32 missions are reachable from M1 via unlocks, and every required flag
  is set by an earlier mission.
- **Dates:** every mission's dates fit inside its act. 26 of 32 missions use
  single-day windows, which needs the clock policy in ENGINE_REQUESTS 10 so the story never
  soft-locks.
- **Endings:** all four are reachable. B3 and B4 are always open. B2 has 3 of 4
  corroborations guaranteed and needs the optional M27 photo. B1 needs the wire or Nick's flip.
- **Pacing:** Act 1 1.9 h, Act 2 2.8 h, Act 3 2.7 h. By lead: Teddy 4.0 h, Delphine 1.7 h,
  Nick 1.8 h. That fits Teddy as the lead. Delphine and Nick get more time through their side
  activities.
- **Next, once the engine ships Phase 7 hooks:** run the engine schema checker over
  `content/`, play every mission headless, and report broken references, unreachable
  triggers and pacing problems. This is the brief's full N7.

### Step 2: combat rework (in progress)
- **N1:** the leads' gameplay identities are revised. Teddy is the ex-cop with the revolver and
  non-lethal options. Delphine is the fastest, best in melee, and uses her camera as
  leverage. Nick is a poor shot who's hard to drop, the best driver, and buys and hires his
  way. The stats are proposed to the Gameplay chat (ENGINE_REQUESTS 11).
- **Act 1 (M1–M9):** every mission now has an action beat, starting in M1 with the stick-up at
  the night desk.
  - M2: a brawl with the movers.
  - M3: a chase after the fare runner.
  - M4: a brawl with the Carriers' men (only if Teddy stepped in).
  - M5: escaping Lisle's driver.
  - M6: Delphine's razor tutorial.
  - M7: Mayhew returns the revolver, then a firefight at the bar's back door.
  - M8: Lonnie in the stairwell.
  - M9: a street firefight on Eighth Ave.
  - Durations rose by 2–3 minutes and checkpoints were re-spaced.
  - New: 5 archetypes, 7 dialogue scripts, and 1 flag.
- **Acts 2–3 (M10–M32):** every mission now has an action beat. Highlights:
  - M14: a fur-vault stick-up.
  - M15: looters at the ice truck.
  - M18: a firefight over the hijacked truck.
  - M25: protecting Mayhew from Lisle's clean-up men.
  - M27: surviving Wurtz's unit at the lockers.
  - M28: a non-lethal fight to defend the march.
  - M32: a fight through the Penn concourse.

  Cops and story characters are non-lethal targets.
- **M23 is now the subway mission, "Below Thirty-Fourth":** the token booth, the real
  half-abandoned 33rd Street passage, rats, a platform fight as a train arrives, and one stop
  on the local.
- **Subway stations:** `content/subway.json` lists the stations in bounds. Herald Square and
  the passage are verified; the others are marked `to_verify`.
- **Rats and pigeons** are added as ambient archetypes (the user's request).
- **Validators:** 0 errors; 32/32 reachable.
- **Still open in step 2:** the lead stats need agreement from the Gameplay chat (sent;
  awaiting a reply).
- **Day/night (TIME.md):** the user said, verbatim, "Include day/night cycle. Some missions
  may make sense to be day only or night only. So time will change when you start the
  mission. You can sleep in your bed to turn night to day."
  - All 32 windows were reviewed. 14 day, 13 night, 4 dusk and 1 dawn, each justified by
    the story or setting.
  - M11 and M17 were loosened. Every mission now carries a `timeOfDay` label for the UI cards.
  - Clock request #10 matches TIME.md's hold/jump rule.
  - `barks.sleep` has 26 lines: waking by lead, a bad night in the heat, a brownout night, the
    SRO clerk renting a room ($4.50 a night, $22 a week) and "can't sleep now".
- **Cop lethality:** held pending the user's answer (the oversight session is asking). Only
  the authored mission targets are `lethal: false` today. Free-roam police are Gameplay's.
- **Next:** step 3 (police and precincts, items and guns, economy, homes and cars).

### Step 3: police, items, economy, homes and cars (first pass done)
- See ENGINE_REQUESTS 13 for the file list.
- **Precincts:** three invented precincts with corruptibility tied to story flags (the pad
  becomes the mechanic). Honest officers: Kearney, Greer, Navarro and Fisk (IA).
- **Guns and items:** an invented gun registry by tier, plus items, shops at 1974 prices, crews
  and economy givers.
- **Homes:** Teddy keeps Corwin 9F (the bible's choice). Delphine moves to a Penn South co-op
  (dignified; near Carmen). Nick moves to a Madison Ave doorman building.
- **Cars:** a used lot, a showroom, classifieds, an insurer and a garage.
- **Barks:** police radio with description templates, combat, surrender, ambulance, and
  bail-out for all six lead pairs.
- **Name checks:** gun makers and some shop and car names are batch-checked (weak). They need
  individual and USPTO checks before ship.
- **Validators:** 0 errors; 32/32 reachable.
- **Next:** step 4, N4b side content (40–60 pieces).

### Step 4: N4b side content (first pass done)
- `narrative/N4B_SIDE_CONTENT.md` is a ranked catalogue of 52 pieces: 6 stranger arcs,
  15 systemic jobs, 11 street encounters, 9 lead lines, 4 map ties and 7 collectibles with a
  story payoff. The 20 original activities are upgraded, not duplicated.
- **Top 5 slice candidates**, with full specs and dialogue:
  1. The Pigeon Commodore (a rooftop arc)
  2. Night Rate: Stunt Driver (the film shoot at the map edge)
  3. The Night Desk at the Ticker (Delphine races the police radio)
  4. Hack: Call Your Turns (no-GPS fares)
  5. Hollis's Postcards (a collectible with a memorial payoff)
- **Subway pieces:** Behind the Passage Gate, Last Train Home, RIZO 147.
- **Pigeons:** the Commodore's arc and the Leg Bands collectible. Rats are in the passage
  pieces.
- **Not used:** the user's own example (driving with an NPC collecting cash).
- **Remaining:** 47 pieces need full specs and dialogue (N4b part 2).
- **Next:** step 5 (the M1 cutscene script, with the UI & cinematics chat), then step 6
  (revise N6).

### Steps 5–6: cutscenes, discovery and the N6 revision (first pass done)
- **Cutscenes:** `content/cutscenes/m01_opening.json` and `m01_offer.json` are timelines with
  shot lists (lens, move, framing, blocking, beats, dialogue refs, audio, light and film
  cues). The format is proposed to the UI & cinematics chat.
- **Map discovery:** `content/places.json` now has a `discovery` field on every place
  (always, walk past, NPC tip, overheard, newspaper ad, business card, or mission). 17 of 37
  places stay hidden until introduced.
- **N6 revised for combat:** every weekly front page carries the action story of its week, plus
  an economy block: the daily number, invented race and fight results, 1974 prices and
  classifieds pointers. Mission refs are kept out of the printed text.
- **Remaining across the pivot:**
  - full specs and dialogue for N4b part 2 (47 pieces);
  - cutscene scripts for M2–M32;
  - combat-era barks for radio DJs and signage, if needed;
  - the lead stats agreement (Gameplay);
  - the cop-lethality decision (user);
  - the name re-checks before ship.

### Decision: cop lethality (26 Nov, user verbatim via oversight)
"Fully lethal everywhere", then "No you can kill cops during missions. That's normal. Consider
how GTA handles these things".
- **Applied:** `lethal: false` is removed everywhere. Every mission now has an `essential`
  list (the characters its later steps need, with "<Name> died" as the fail reason), the
  standard fails (wasted, busted, essential died), and `requireNoHeat` gates where the player
  must lose the police first.
- **Consequence content:** `barks.cop_killed` (radio, Teddy's guilt versus his non-lethal
  pride, Delphine, Nick, the street) and the precinct's memory (bribes refused, patrols
  doubled, Kearney and Navarro −2, headline templates).
- **Docs updated:** ENGINE_REQUESTS 12b and N3 §2b.

### User instructions (26 Nov, verbatim via oversight)
- "Sorry, don't do radio stations right now. Continue everyone else." `content/radio.json` is
  frozen as it is: no new stations, patter, songs or ads. News bulletins and police dispatch
  continue.
- "Make sure everyone knows they can use Sonnet/Haiku helpers. Only if it makes sense though.
  Want to do this right." Policy:
  - **Haiku:** validator sweeps, stale-reference sweeps, first-pass name searches.
  - **Sonnet:** filling JSON specs from my outlines.
  - **Kept on my own model:** story, voice, dialogue, sensitive subjects and every final pass.
  - Every helper output is validated (`content.py` now checks `content/side/*.json`) and
    reviewed before commit.

### N4b part 2: specs (helper-filled, reviewed) and stats accepted
- **47 side specs** in `content/side/*.json`, filled by a Sonnet helper from my outlines. I
  reviewed them: validator clean, 32/32 reachable, and sampled specs read well.
  - The water-tank piece was reframed away from pirate radio, per the user's no-stations
    instruction.
  - Stand-in archetypes were used where no better one exists.
- **Follow-ups (mine):**
  - Write the side dialogue (`dlg.side_*`, 89 scripts).
  - Add the recurring side givers as characters: Mrs. Cho, the weather prophet, RIZO 147,
    Marty the fence, the projectionist, the piano brothers, the promoter, the barber.
  - Register the invented `item.*` ids the specs use (telegram, film reel, money order and
    others).
  - The interiors wish-list goes to the Interiors chat: cinemas, pool hall, Teletrack, the
    Garden's doors, barbershop, taxi bureau, an office tower lobby and machine room, the
    Pennsylvania ballroom, and walk-up stairwells and roofs.
- **Lead stats ACCEPTED by Gameplay** (ENGINE_REQUESTS 11, provisional). Payroll was amended
  (35% cheaper bribes, +0.3 to acceptance rolls, auto below heat 2; honest cops are never
  buyable).
- **Precincts** now carry structured `bounds` for Gameplay.
- **Cutscenes** for M9, M15, M18, M22, M25 and M32 are written (by me).

### Backlog: image-prompt packs (later, not now)
The user said, verbatim: "graphics should really be true to life. I can handle a ton of
ChatGPT image prompts if necessary for signs, branding, etc".
- **When:** once the engine defines sign slots.
- **What:** prompt packs in `assets/prompts/<pack>.md`, about 20 per batch, in the table
  format of `docs/briefs/ART_ASSETS.md`, built from the registries (businesses, street text,
  newspapers, posters, invented films).
- **Rules:** each prompt must be 1974-true, contain no real brands, logos or people, use the
  exact registry text (or "no text"), state the size and aspect, and be flat and frontal.
- **First pack:** the vertical-slice storefronts plus the Deuce marquees.

### N4b part 2: side dialogue done
- **89 side-quest scripts** (149 lines) in `narrative/tools/dlg_side.py`, written by me.
- **10 recurring side givers** in `content/cast_side.json`: Mrs. Cho, the weather prophet,
  RIZO 147 (adult, 20), Marty the fence, the projectionist, the Tibor brothers, the Velvet
  Moon's owner, the fight promoter, the barber, and Krause of the hardware store.
- **Validators:** 0 errors, 0 warnings.
- **Still open:**
  - register the invented `item.*` ids used by the side specs;
  - the Interiors wish-list (sent);
  - image-prompt packs (backlog).

### Cutscene file ownership (agreed with UI & cinematics, 26 Nov)
- **Mine:** `content/cutscenes/<id>.json`, the script layer (shots, framing, beats, dialogue
  refs, notes).
- **UI chat's:** `content/cutscenes/layout/<id>.layout.json` (camera keys, blocking, timing
  overrides).
- **Rule:** once a scene has a layout, its shot ids (s1, s2, ...) are frozen. Adding shots is
  fine; renaming or removing one orphans its layout and fails their test.
- M1's opening s5 and s6 durations now match the layout (5.6 s and 13.4 s).

### Period fix (from the UI chat's research)
- There was no legal daily number in 1974; New York's started in 1980. The numbers game used
  the last three digits of the racetrack handle printed in the papers.
- `newspapers.json` now carries `trackHandle` and `streetNumber` instead of `dailyNumber`.
  The economy and side text were corrected to match.
- The State Lottery did exist in 1974, so Earl's line "State's got a lottery" stands.

## Resume after the usage-limit pause (26 Nov 2026)
- **Cutscenes:** 7 new key scenes: M6 payout table (Delphine's introduction), M7 yes, M12 lunch counter
  (Branch A), M17 two bankers (the midpoint), M20 meeting, M29 choice (Branch B), M30 lobby chair. That
  makes 13 scripts. Branch outcome shots carry `showIf: {choice, option}`, proposed to the UI chat.
- **Image prompts:** the single master queue is `assets/prompts/ALL_PROMPTS.md` plus `prompts.json`, with a browser-agent runbook. It replaced the separate packs, per the user: "Keep all the image prompts in one place. I'll run them all at once later. I used Claude for Chrome to run through ChatGPT image gen". It started as two packs (20
  each), generated by `narrative/tools/build_prompt_packs.py` from `businesses.json`. Slot sizes are
  provisional until the engine defines sign slots. Four Deuce cinemas were added to the registry (The
  Cormorant, The Gilded Lyre, The Pharaoh, The Comet), each exact-name searched and cleared.

- **Cutscene branches:** the UI accepted `showIf {choice, option}` (UI commit cd3cd9d) and merged all 7 new scripts. Branch shot ids (s5a…, s6a…, s4a–s4d) freeze once a scene is laid out, the same rule as other shot ids.
- **Mission pay (26 Nov 2026):** the user's words, verbatim: "Yes, but in GTA VI you can really rack up money. Like 10s of
  thousands". The table is in `narrative/tools/pay.py`, applied through `conventions.apply`. It writes rewards.money (the total),
  moneyByLead, moneyIf (branch adjustments keyed by flag) and payNote (where the money comes from in the fiction).
  - Base story totals: Teddy $24,950, Delphine $28,850, Nick $52,500. Branch B adds $0–$35k for Teddy, and the Corwin's fate adds
    −$10k to +$40k for Nick.
  - Heists: Cold Storage pays $33.5k across the three leads; the finale pays $6k each.
  - Exceptions: M1, M19, M25 and M28 pay $0; Brownout costs Nick $6k.
  - Gameplay may tune the figures from its economy simulation.
- **Chase and traversal pass (27 Nov 2026, per MOVEMENT.md):** `narrative/tools/traversal.py` adds `traversal` beats to chase and evade objectives:
  - Story missions:
    - **M8**, the Arden fire escape to the W 38th St roofs and an air-shaft jump;
    - **M9**, a cab hood, a newsstand and the sidewalk shed down into Penn Station;
    - **M23**, the turnstile vault (pay the token or risk heat) and the 33rd St passage obstacles.
  - Side quests:
    - **purse snatch**, a hot-dog cart, a bus and a stoop;
    - **tar beach**, a plank bridge, a water tank, a pigeon-coop gap and a rusted drop ladder;
    - **skip board**, cellar doors and chain-link lot fences.
  - New pool `barks.traversal`: 19 lead lines.
  - ENGINE_REQUESTS 15 lists 28 `tv.*` markup points.
  - Mobile: one button, no timing, soft-fail jumps, and a rubber-banded quarry.
- **Name sweep (27 Nov 2026, oversight):**
  - "Checker cab" became "Fareway cab (Garrity)", the vehicles chat's invented taxi model.
  - Two clashes with the vehicles registry's makes were renamed: Ostrander Opticians became **Ludwick Opticians**, and Ignatz "The Commodore" Halloran became **Hallisey** (id `char.ignatz_hallisey`).
  - No other real vehicle, consumer or brand names were found in player-facing content.
  - **Open:** the vehicles chat rejected "Brannock" as a make because the Brannock Device is a well-known trademark. Our principal cop is Jimmy Brannock, so this is flagged to oversight for the user to decide (it's a surname, not a product use).

### vs GTA V / VI / RDR2: chases and traversal
- **What the references do:**
  - GTA V's on-foot chases are short and pinned to the street. The quarry follows a scripted path through alleys and over low walls, the player loses only if the gap grows too large, and the chase usually ends in a tackle, a melee hit or a cutscene.
  - RDR2 puts most chases on horseback. Its on-foot chases end with a tackle or a lasso, and crowds and townsfolk react loudly.
  - GTA VI's public footage shows denser crowds and more vaulting and climbing woven into the street.
  - All three keep failure soft: lose the target and you get a quick retry, never instant death from a missed jump.
- **Where we match:**
  - Authored routes through period fixtures: fire escapes, air-shaft gaps, sidewalk sheds, turnstiles, chain-link lots.
  - A rubber-banded quarry, with soft failure on missed jumps and a mid-route checkpoint.
  - Crowd-push beats.
  - Story-specific stakes: Brannock is too heavy for the gap, and the turnstile is a fare-or-heat risk choice.
  - Lead-voiced barks during the climb.
- **Where we fall short:**
  - No tackle or takedown verb to end a foot chase. Today a chase hands off to a combat objective.
  - Every chase is authored; there are no systemic random-event chases yet.
  - Six routes in total, all short.
  - No bystander chatter specific to a chase.
- **Plan:**
  1. Ask Gameplay for a tackle or grab finisher on `chase`.
  2. Turn the purse-snatch route into a systemic random encounter that picks its beats from nearby `tv.*` markup.
  3. Add a rooftop chase to M26 Fire Watch (Prentiss's torch man).
  4. Add a `barks.chase_bystander` pool ("Hey! My cart!").
- **Brannock:** the user's words, verbatim: "Keep Jimmy Brannock". "Brannock" is added to the pre-ship trademark check list (the Brannock Device).
- **Chase pass 2:**
  - **M26**: new o8c, a rooftop chase after the firebug (a dry-cleaner's fire escape, a skylight, a roof gap with a leaking gas can, a setback ladder, a billboard catwalk), finished with a tackle.
  - **`barks.chase_bystander`**: 18 lines (carts, car hoods, windows, roofs, subway, lots, newsstands).
  - **Systemic purse-snatch**: an encounter trigger, `trigger.enc_purse_snatch` (ENGINE_REQUESTS 16).
- **Content rule (27 Nov 2026, user via oversight): no child characters anywhere.** None spawn, none appear on screen, none are customers.
  - **Fixed:**
    - the ice-cream truck activity: customers are now adults (office workers, garment workers on break, park regulars, cabbies);
    - the beat-cop "Kid, get off the mailbox" line now says "Pal…";
    - the window bark "Ma! Ma!" now says "Ethel! Ethel!";
    - the tourist's "Kids, say thank you" now says "Harold…";
    - Hydrant War: adults opened the hydrant;
    - Old Beat: "a kid's bike" became "a stolen bike";
    - "the park boy" became "the park dealer";
    - M8's fire-escape window "a baby" became "a card game";
    - Inez's schedule and arc: her children are offscreen only;
    - the boundaries note.
  - Offscreen mentions in dialogue ("I got four kids") stay, as words only.
  - **Validator:** `content.py` now errors on any child entity id, any `ageRange` under 18, and on-screen child cues in text across archetypes, missions, dialogue, barks, triggers, spawns, side specs and activities.
- **When radio un-pauses:** sweep `content/radio.json` for the no-child rule. One DJ line, "Hydrant's open on Twenty-Seventh. Kids are happy. Turn it up for the kids.", is words only and was left alone because radio is frozen (oversight, 27 Nov).
- **Landmark signage (27 Nov 2026, user report via oversight):**
  - Signage copy for every landmark in view is in `content/landmarks.json` → `signage`:
    - Lacy's: rooftop letters, the banner "A WHOLE CITY BLOCK OF EVERYTHING", the canopy, and a red lace-rosette emblem (never a star);
    - the Penn Square Garden marquee and a drum-and-laurel emblem;
    - the Hotel Pennsylvanian rooftop neon, the Hotel Kelsey vertical neon, the Empire Estate entrance letters, and the Lifeline and Lifelong entrances.
  - New landmarks: the airline tower (pending the user's pick: Pan Amity / Pan Global / Pan Atlantica) and the Amalgamated Chemical Tower (Times Square, with its news zipper).
  - 12 sign and emblem prompts were added to the queue (61 entries; still NOT YET RUNNABLE). The airline's rooftop-letter prompt follows the pick.
  - Pre-ship USPTO additions: the airline name, Amalgamated, and the Lacy's banner line.
- **Airline (user pick via oversight, 27 Nov):** **Pan Amity** ("Pan Amity World Airways"; the Pan Amity Building). Rooftop-letter prompt queued; added to the pre-ship USPTO list.
- **Signage hints:** each lit landmark sign now carries `animate` hints (bulb chase timing, neon flicker, news-zipper speed) and a night/day state. The image queue now holds day/night twins for the lit signs: 67 entries, still NOT YET RUNNABLE.
- **Grand Central (27 Nov 2026, user decision via oversight: the map extends east, and the terminal is enterable):**
  - **Interiors:** the Main Concourse, the whispering arches, and the lower level with the shuttle and Lexington links.
  - **M24 set piece:** Calloway meets Nick under the clock. She won't be seen with him, so the deal crosses the whispering arches from opposite corners, faces to the tile, with commuters streaming between them. It has a new o1b and a new opening line.
  - **Side quest "The Whispering Corner":** information-booth clerk Walter Feeney and his Thursday voice, Ida Lorne, a retired switchboard operator with a broken ankle. The player says good night for her. It's a kindness quest.
  - **Pickpocket:** a Grand Central concourse variant (evening rush) of the platform pickpocket, with routes through a redcap cart, the ramp and the shuttle turnstiles.
  - **barks.grand_central:** 17 lines (commuters, redcaps, the clerk). New archetypes npc.gc_redcap and npc.gc_commuter, adults only.
  - **The photo display** is the **Halcyon Color Window** ("HALCYON COLOR · CAPTURE THE CITY"). An exact-name search found nothing; Lumachrome was rejected (too close to LomoChrome). The real brand and the "-rama" suffix are never used. Two prompts were queued (69 entries in total).
  - **Pending:** the boundaries.json update once the engine posts the new PLAYABLE numbers.
  - Pre-ship USPTO list additions: Halcyon Color.
- **Street vendors (27 Nov 2026, user decision via oversight):** `narrative/tools/build_vendors.py` writes `content/vendors.json`, which has three parts:
  - 6 invented brands with umbrella and cart copy:
    - Big Cyrus Franks (cleared; Ferraro's was rejected as a real frank maker);
    - Dominick's Red Hots;
    - Peppy's Pretzels (cleared);
    - Mama Lucchese Italian Ices (cleared);
    - Hot Nuts Harry;
    - Sunrise Coffee & Roll.
  - Menus and price boards in 1974 money for 10 vendor types (frank 35¢, pretzel 25¢, ice 25¢, coffee 20¢, cigarettes 60¢, shine 50¢, "gold" watch $10).
  - 11 vendor placements and hours, including the monte crew.
  - **Barks:** `barks.vendor_calls`, 31 lines.
  - **Archetype:** npc.cart_vendor, adults only.
  - **Side quests:**
    - The Sidewalk Wire (vendor tipsters);
    - Ten a Week (an Eighth Ave cart protection racket);
    - Whose Corner Is It? (a permit fight).
  - The existing Three-Card Monte covers the monte crew.
  - **Period fix:** the famous heart slogan is 1977 and real, so souvenir pennants read "NEW YORK · SEE IT TO BELIEVE IT".
  - **Image prompts:** 13 umbrella, cart, price-board and pennant prompts (82 in the queue; NOT YET RUNNABLE).
  - **Pre-ship:** USPTO checks on the 6 brands and the pennant line. Dominick's and Hot Nuts Harry are weak (unsearched).
- **Discovery notifications (27 Nov 2026, user feedback via oversight):** discoveries are silent by default. A toast ("Added to map · <name>") appears only for story contacts, mission givers, side quests and strangers, and properties or cars for sale.
  - `places.json` → `discovery.notify`: toast for Galloway's lot, Abend's bail bonds, Earl's shine, the bail lawyer and Calloway's luncheonette; everything else silent. Landmarks and mission-revealed places are silent, because the mission already announces them.
  - Side specs get `discoveryNotify: toast` (systemic encounters are silent). Car sellers get toast.
  - "Penciled in" appears nowhere in narrative content.
- **Police radio (27 Nov 2026):** 46 lines in total, now including heat tiers 1–5, foot and car pursuits, responding, ack, all-clear and shift lines, plus more brownout lines. Every line is tagged `voice` (dispatcher or car), and an `audio` block gives the radio filter, voice notes and slot vocabularies for the audio chat's build-time voices.
- **Grand Central tenants:** 8 tenants, all invented, for the interiors plan:
  - The Concourse Oyster Room: open until 31 Jul, then dark with a REOPENING sign. This mirrors the real restaurant's 1974 closing and reopening; sources disagree on the dates.
  - Trackside News, Gate Thirty Shine, Eastbound Cigar & Pipe, Last Train Liquors, Atlas Wire Telegrams, The Commuter's Counter and Platform Flowers.

  The names are generic and descriptive, not searched (weak), and listed for the pre-ship check.
- **Teddy's room, 9F (oversight ruling, 27 Nov):** it faces the street. The 9th floor has no airshaft rooms, and the city view plays better. homes.json and interiors.json now describe one window on W 31st St, with the Corwin's broken red neon blinking through it. Any airshaft view in a scene uses a hallway window instead. The M8 "air shaft" roof gap is unrelated (it's between the W 38th St roofs) and stays.
- **NPC memory barks (27 Nov 2026, sim 39af2cb via oversight):** `narrative/tools/memory_barks.py` adds `greet_known`, `antagonize` and `fear` to all 18 archetype pools (111 lines), tagged `recall`: helped, robbed, violence, or untagged for a familiar face. Each archetype has its own voice: the cop with his pension, the wholesaler's "mostly insured", the SRO tenant's hot plate. Adults only.
- **E17 names (27 Nov):** Grand Central Terminal ("Grand Central" for short); **Chrysalis Building** (the Lexington & 42nd Art Deco tower; oversight's pick); Pershing Square stays real; Pan Amity Building. **Pre-ship USPTO list:** Chrysalis Building.
- **"Insulted" memory (2 Dec 2026, oversight):** all 18 archetype pools get a cold `greet_known` line and a provoking `antagonize` line (36 lines) for NPCs who remember being mouthed off at. They're tagged `recall: insulted`, alias `antagonized`, so gameplay's existing value matches. Road rage and fender-bender pools were already delivered on 27 Nov. Pre-ship USPTO list still includes Pan Amity and Chrysalis Building.
- **Grudge escalation (2 Dec 2026, oversight):** every archetype pool has a ladder of lines keyed by a `grudge` field (0–3):
  - 0: `forgiven` (warm-up);
  - 1: the cold `greet_known` (recall insulted);
  - 2: the provoking `antagonize` (recall insulted);
  - 3: `last_straw`, which leads to a shove.

  36 new lines; sim wires the level.
- **Vendor side quests as stranger stories (2 Dec 2026):** each quest now has a twist and a "vs" note:
  - **The Sidewalk Wire:** Peppy's favour leads to Sully, a retired beat cop on a Bryant Park bench whom the carts feed. His word is what makes every vendor trust you.
  - **Ten a Week:** the collector is Vito, Mama Lucchese's son-in-law, paying off Lonnie's crew. Tell her, pay his $200, or make him work the cart.
  - **Whose Corner Is It?:** Cyrus and Dominick are estranged brothers fighting over their late father's corner. Find Pop's 1951 permit with both names on it, and they end up sharing one umbrella, "DOMINICK & CYRUS" (prompt queued).
- **Four Pianos (oversight taste call, 2 Dec):** the movers are now a father and son, János (63) and Laci Tibor, so the game has only one brother story (Cyrus and Dominick).
- **Foreshadowing cross-check (2 Dec):** `narrative/tools/build_foreshadow.py` writes `content/foreshadow.json`. Every side quest (0 uncovered) has at least one sign, prop or overheard line placed before the player meets it, each with an owner (engine, interiors, vehicles, sim or audio). There's also `barks.foreshadow`, 25 overheard lines keyed by quest. Six big arcs also get `state: after` entries for once the quest resolves (Commodore, Marquee Letters, Whose Corner, the Water-Tank love story, Mrs. Cho, the 3 A.M. Phone).
- **Mission variety pass applied (2 Dec 2026, oversight "go"):** `narrative/tools/variety.py` is called from `conventions.apply`; to revert it, remove that one line. The changes:
  - M7 is a comedy dinner (firefight cut).
  - M10 is a dawn truck race (melee cut).
  - M18 gets a brownout getaway (starting heat 2, dark signals).
  - M19 is a shaft climb with no combat (new interior.corwin_elevator_shaft).
  - M25 is quiet (firefight cut).
  - M30 is a quiet resolution (defend cut).
  - M15 (disguise) and M20 (stealth) are written as `gatedVariant`s; the current versions stay live until gameplay ships those verbs.
  - Combat goes from 28 to 23 of 32 missions. There's a before/after table in MISSION_VARIETY.md.
- **Aspirational goods and home ladder (2 Dec 2026, for Gameplay's economy pass):** `narrative/tools/build_luxury.py` writes `content/luxury.json`.
  - **18 goods** at $110–$1,400 (1974 prices). Each has a seller in the world and a perk or story hook:
    - Abramowitz & Son bespoke suits (search cleared);
    - Halvorsen watches (search cleared);
    - a pawned pinkie ring with a story;
    - a hi-fi and a colour TV;
    - a mink for someone else (cheaper from Nick's own vault);
    - a dinner at the Iron Gate, and more.
  - **Home ladder:** two step-ups per lead, each with address, rent or price, stash size, garage and a moving-in beat:
    - Teddy: Corwin 11C (Hollis's floor), then a Chelsea floor-through (Carmen and Kearney write his references);
    - Delphine: a Penn South two-bedroom (the co-op board interview), then the loft over her shop;
    - Nick: a Murray Hill townhouse (Eleni chooses), then a hideaway studio at the Hotel Kelsey.
  - Pre-ship USPTO: Abramowitz & Son, Halvorsen.
- **Naming rule (2 Dec 2026, user via oversight; docs/briefs/NAMING.md):** places keep their real names and brands get GTA-style ~75% parodies.
  - Restored: Empire State Building, Madison Square Garden, Hotel Pennsylvania, Hotel Chelsea, World Trade Center (Twin Towers). The swap ran across 66 files; radio.json is frozen and still says "Hudson Union" (flagged to audio and oversight).
  - Brands revised closer to the real names: Checkmate Cab (was Garrity Fareway), Confused Edison (was Hudson Union), Kodiak Color (was Halcyon), Western Onion (was Atlas Wire). The Daily Ticker's slogan is now "New York's Picture-Taking Paper".
  - New **content/brands.json** (narrative/tools/build_brands.py): 30 entries. Each has real → parody, a joke, an art note and a similarity rating of 0.7–0.8; originals are marked. 14 ambient brands are available (Cola-Coma, Pep-Up, Marlbrawl, Ghoul, Shafter, Rhinegilt, Nadine's Infamous, Hoarder & Hart, Chock Full o' Nerves, New York Tomes, Gambles, Chaste Manhattan, Moribund Oil, Ex-Oh).
  - **Flag:** the Manhattan Evening Dispatch rates 0.55. Proposed "The Evening Toast"; oversight to decide.
  - **Pre-ship USPTO list:** every parody in brands.json.
- **Brand pass 2 (2 Dec 2026, oversight):**
  - Removed every one-letter swap: Lacy's → **Mercy's** (the red sale-tag starburst replaces the lace rosette), Kodiak → **Komodo Color**, Western Onion → **Western Reunion**, Chaste → **Choose Manhattan Bank**. Ids are unchanged (biz.baxter_lowe, biz.kodiak, biz.gc_atlas_wire, loc.lacys).
  - The Manhattan Evening Dispatch stays, marked `original`.
  - brands.json now lists all 99 names, including the originals generated from businesses, shops, vendors, gun makers and luxury sellers. Each entry carries the gameplay `ids` it names.
  - New content/ui/loading.json (build_loading.py): 20 loading lines and 23 character tips; lead tips are gated with `afterMet`.
  - Pre-ship USPTO list: Mercy's, Komodo Color, Western Reunion, Choose Manhattan Bank.
- **Pacing pass (2 Dec 2026, gameplay's mission audit db7e9d7)**, in narrative/tools/pacing.py, applied last in conventions:
  - `midCheckpoint {atProgress, at}` on 23 long objectives, plus extra objective-start checkpoints.
  - Losable chases: hack o6b gets `loseDistanceM` and target_lost. margin_call o4b and partners_meeting o5b are inverted shake-a-tails with breakDistanceM/caughtDistanceM and a `caught` fail.
  - five_am: losing the race sets flag.five_am_race_lost, which gates a new o2d brawl. This is the brawl the mission's note promised.
  - independence_day o6: `onSpotted`, with one grace spot, then a `spotted` fail.
  - avoidSpottedM on contact_sheet o3/o6/o7, contact_prints o3/o6 and carbon_copy o7.
  - Variety: Act 1 hack o4 becomes a cab race; Act 2 tax_day's arcade melee becomes a getaway with the club's money; Act 3 the_address o6b's crowd melee becomes a getaway in Delroy's cab.
  - Curve: contact_sheet o8 now has a generous tail (60 m break, 180 s fallback).
- **Vehicle makers (2 Dec 2026, vehicles chat):** added Harlan-Davies Motor Co. (Harley-Davidson, 0.75), Trumpet Motorcycles (Triumph, 0.7), Swindle Cycle Co. (Schwinn, 0.7) and Interstellar Harvester (International Harvester, 0.7). `livery` house copy is set on 13 brands. Pre-ship USPTO: all four.
- **Dialogue-craft pass (2 Dec 2026, oversight), commit 5182edf4.** 24 line edits in dlg_act1–3, plus two rule renumbers in the systems and barks builders.
  - **Blind voice test** (Sonnet helper; 45 lead lines, names hidden, guessed from the voice bible alone): before 34/45 (Teddy 14/15, Delphine 8/15, Nick 12/15); after 39/45 (13/15, 11/15, 15/15).
  - The after-test reuses the same 45 lines, so it favours the lines that were rewritten.
  - Delphine is still the weakest. Without "Rule", her lines read as Teddy's.
  - **Fixes:**
    - Delphine: counting and "honey/sugar" texture.
    - Nick: money-as-weather and proverbs.
    - Teddy: Spanish when tender or furious (Hollis, Gus, Carmen).
    - Rule numbering made unique: six, eleven and twenty were each used twice.
    - Three exposition lines cut to subtext.
    - New callbacks: "cash, not coffee"; "park on Thirty-Fifth"; the radio in the '71 car.

## Dialogue craft — pass 2 (Delphine non-rule lines + Nick follow-up)
- 12 Delphine lines rewritten so they stop leaning on her Rule lines: her voice now comes through care disguised as audit ("Two dollars short, and powder on your cheek in July. Who did that, honey?").
- **Fresh blind test** on 45 lines that were never sampled before: 35/45 overall. Delphine 12/15 (8/15 before this pass), Teddy 14/15, Nick 9/15.
- The first retest (39/45) reused the same sample, and that flattered Nick at 15/15. On fresh lines Nick reads generic.
- 9 follow-up lines target his misses (Greek idiom, money/weather metaphors, debt), plus Teddy's one miss.
- These follow-up lines have **not** been blind-tested yet.
- 20 line ids changed in this pass; audio re-render list was sent.
- **Third fresh blind test (Nick-focused).** Sample: 15 unused Nick lines plus 15 unused decoys.
  - Nick 14/15, Teddy 7/8, Delphine 6/7: 27/30 overall.
  - Nick clears the 12/15 bar, so no wider pass is needed.
  - Caveat: the tester guessed Nick exactly 15 times, so the Nick-heavy mix may have nudged them.
  - Nick's miss: "Nobody told me there were people in it. Now somebody has." (m30_odessa l_end).

## First-hour onboarding (gameplay audit, docs/gameplay_onboarding_audit.md)
New post-pass narrative/tools/onboarding.py, hooked after pacing in conventions.apply.

**Mission 1 changes:**
- **o7b, new: the witness beat is now played.**
  - The beat: Lefkowitz runs for the Broadway call box. The player can catch him, intimidate him, pay him, or let him call.
  - If he calls: heat 1, a precinct report goes in, and a radio car collects the stick-up man. The engine's 'Lose the police' gate before o8 then teaches heat.
  - If he's stopped: no report.
  - dlg.m01_stickup_after branches on flag.m01_witness_called / flag.m01_witness_stopped.
- **o4:** no longer requires heat to be clear.
- **o6 (and M2 o7):** the objective now reads "Use the desk to wait for 11 p.m."

**Other missions:**
- Combat archetypes added to M1, M2 and M4's archetype lists.
- M4's mobile note no longer promises a "held button" for racks.

**`teach: [verb]` on the objectives that introduce a verb:**
- M1: talk, move/look/alt_talk, wait, melee/heavy/disarm, witness/sprint/heat
- M3: enter_car, drive
- M4: follow
- M5: crouch, photo
- M9 o8b: lock_on, cover

content.py validates teach verbs and witness flags/lines.

**Combat stats:** every combat archetype now has a `combat` block {weapon, hp, nerve, surrender, style}, written by build_archetypes.

**Shops:** shops.json now carries `keeper` + `greeting` for all 11 shops.

**Not done:** the optional 60-second drive in M1/M2. M1's walk up Broadway is the story's opening beat, and Teddy has no car until Delroy's cab in M3. Driving stays at about 0:28.

## Shooting scripts: key scenes beyond M3 (oversight, 2 Dec)
The shooting layer is cutOn, performance (face/eyes/body/lipSync) and pre-broken subtitles, at RDR2 tempo (a 0.6–1.2 s hold after each line, one breath shot per scene). Scenes covered:
- **Act 1 closer:** m09_concourse.
- **Act 2 opener:** **m10_five_am** (new).
- **Midpoint:** m17_two_bankers.
- **Act 2 closer:** **m21_page_nine** (new).
- **Act 3 opener:** m22_the_address.
- **Finale:** m30_lobby_chair, **m31_the_vote** (new), m32_prow.

**Fixes:**
- **m09:** the choice had no branch shots; added s5a/s5b. The choice hold is now framed on Teddy's face at 85 mm, per UI's CINE_LANGUAGE. The dolly became a zoom.
- **m01_offer:** the three-way choice had no branch shots; added s5a/b/c.
- **m32:** the crane lens is now 35 mm, inside the wide range.

**Subtitles:** a line over 84 characters now becomes two cards: lines 1–2, then 3–4. This applies to m09 l2 and m21 l1.

**Checks:** a local check ran on all 13 shooting-layer scenes. Lens ranges, minimum shot lengths, cranes only first or last, no dollies, and every choice option covered: the 8 key scenes are clean. Leftovers in UI's earlier M1–M3 set are flagged to UI.

## No-children fix: side.baby_cab → side.cardiac_fare (oversight check, 2 Dec)
"Pennington, Fast" had a fare in labour, and the player named the newborn. That broke the user's no-children rule, and the validator missed it.

**The rework:**
- Rose flags the cab: her husband Artie, a print-shop foreman, is having a heart attack and insists it's indigestion.
- She calls the turns to Pennington General.
- Dr. Osei: "He'll live."
- The choice is now how she words the thank-you in the epilogue paper: the hack number, "a friend from Ninth Avenue", or nothing.

**Renamed and removed:**
- New ids: mission.side_cardiac_fare, dlg.side_cardiac_fare_1/_2.
- route_calls context "labour" → "emergency".
- Old files removed.
- An M10 shot direction that compared a potted palm to a baby is reworded.

**Validator:** content.py's child-text check now also flags newborn/infant/in labour/giving birth/birth notice/the baby/swaddle. It catches the old file.

## No-children sweep 2 (oversight, 2 Dec)
- **activities.json:** the club design note's "a sick child" became "a sick mother".
- **13 voiced lines** that referred to children off-screen now name adult relations instead (mother, family, mortgage). The audio re-render list was sent.
- **Inez Rivera (cast):** placed with her elderly mother, no longer with two children. M19 and M26 lines match.
- **Hanyang House sign:** "KOREAN CLASSES" with no "for children".
- **Validator:** now also errors on "kids", "my kid('s)", toddler, stroller and playground. "Kid" as an address to an adult (Mayhew to Teddy) stays.
- **radio.json:** stays frozen. Its "Turn it up for the kids" line is on the un-pause checklist above, and radio.json isn't scanned.

## 3 Dec 2026: horse quest and side-content density pass (oversight milestone)

**Horse quest (side.garden_runaway).** Rebuilt around a real horse. Duchess (npc.show_horse) and the groom (npc.show_groom) replace the stand-in pedestrian the quest used to follow. The flow:
- the groom's panic;
- optional sugar from a lunch counter;
- find her among the garment racks at 37th & 7th;
- herd her south down Seventh Ave (new objective type `herd`, which falls back to `escort`);
- soothe her (a `calm` block on a wait);
- lead her by the halter to the Garden ramp.

About 12 minutes, $40, no heat, and none of it can fail. Gameplay is asked to confirm `herd`/`calm` and who builds the horse rig.

**Density.** `narrative/tools/density.py` maps every find (side starts, encounter triggers, activities, collectibles) onto the block grid, which is 22 streets × 7 avenue blocks, 154 cells. Each cell counts the finds within a two-minute walk, taken as 200 m on the grid (Manhattan distance at about 1.65 m/s, the default on-foot pace in GTA V and RDR2). Output: `narrative/DENSITY.md`.
- Before: 63 of 154 cells were gaps. They covered the whole south edge (22nd–26th St), Madison Ave from 22nd to 43rd, 6th–5th between 36th and 40th, and the 10th Ave fringe.
- 15 small strangers (`narrative/tools/build_strangers.py`), placed on the corners a greedy cover picked. Each takes 2–5 minutes, is adults only, original and ignorable, discovers silently, and has a trigger volume:
  - Mirror on the Next Bench (Madison Square Park)
  - You've Been Served
  - Tin Birds on Thirty-First
  - Overdue Since 1898 (the library)
  - Lights for Hire
  - Ghost Sign (the wall stays repainted)
  - Hat in the Wind
  - Four Minutes to the Showing
  - Caption Wanted (with a choice)
  - Side of Beef
  - Freight on the High Line
  - Nobody at the Wheel
  - Mind the Door (with a choice and a consequence)
  - Wrong Bag
  - Ring Down the Grate
- Hollis's 20 postcards were specified as hidden but never given locations. They now have spots (`content/collectibles/hollis_postcards.json`): 9 close the single-block gaps the strangers leave, and each card carries a port, a year and one line in Hollis's voice. The last card answers "shipmate".
- After: 0 gaps; 112 finds.

**Honest limits.**
- The geometry is approximate (80 m blocks, a straight-line Broadway), so the engine's real map could open a cell or two.
- The strangers are one-offs, like GTA V's random events, so blocks thin out as the player clears them. Only the systemic encounters (purse snatch, coop thief, platform dip) repeat. Postcards are one-offs too.
- New fields that need gameplay to say yes: `herd`, `calm`, `collect`, `watch`, `overheard`, `softTimerS`, `pickup`, chase `finish: "talk"`.

**vs GTA/RDR2.** Midtown in GTA V has a random event or stranger every few blocks. RDR2 relies more on authored strangers and points of interest than on sheer density. With 15 strangers, 26 encounter volumes and 20 collectibles over 154 blocks, we are closer to the RDR2 model. What we still lack is GTA V's repeating random events (getaway drivers, muggings, drunk couples). Systemic repeatables for the new corners would be the next step.

## 3 Dec 2026 (later): secondary appearance sheets, m32 ending shots, repeatable street events

- **Appearance for all 26 secondary cast** (characters were blocked on this). The block matches the principals': build, height, skin, hair, face, posture, gait and mannerisms. Each sheet is consistent with the character's age, origin, job and 1974 grooming. The text is worded so characters' keyword reader picks the right hair style and facial hair; I checked all 26 against a Python port of that reader. Delroy now renders with a short greying Afro and a moustache, and no glasses. cast.py now requires these sheets for secondary cast.
- **m32 s6 → s6a–s6d.** Each shot plays only when its ending flag is set (`showIf` on `flag.ledger_to_prosecutor`, `flag.ledger_to_press`, `flag.ledger_kept` or `flag.ledger_burned`), and each has its own performance. **m21** is staged on the front-desk counter, matching UI's blocking. The logline now calls Bernard a court stenographer, as his cast sheet does.
- **Six repeatable street events** (`narrative/tools/build_events.py`), GTA V random-event style. All adults, no fail, ignorable, 4–5 spots each, cooldowns of 2–4 hours, plus a proposed group cap (one live at a time, 6 minutes between any two):
  - Snatch and Pedal: a bicycle bag snatch.
  - No Radio: a car-radio thief, from the era of NO RADIO signs in car windows.
  - In the Doorway: a mugging in progress; melee, or scare them off.
  - Cart on Fire: a hot-dog cart fire.
  - Stoop Opera: a shouting match on a stoop over a lottery ticket, played for comedy, with a choice.
  - Light Fingers: spot a pickpocket's tell, tail him, catch his partner.

  Returning or keeping the stolen goods feeds the witness and heat system, the same way the purse snatch already does.
- **Density, honest version.** There are 0 gaps while the one-off content is still available. Once every one-off is done, the repeatable encounter volumes still cover 112 of 154 blocks. Activities such as cab fares also repeat, but the tool doesn't count them in that figure.

## Writing-quality pass 1 (3 Dec): M1–M3 + the 6 random events
Referenced against GTA V and RDR2 dialogue: short, specific, subtext over exposition, and a recognisable voice for each lead.
- **Lead tics** are now written into content/cast/leads.json:
  - Teddy: "For the record," at most once per scene.
  - Delphine: numbered rules.
  - Nick: "In Kastoria we say...".
- **Memorable line per mission:**
  - M1: "You never stopped, kid. You just stopped getting paid."
  - M2: "Lonely men don't buy cigars for the whole counter."
  - M3: "Sixth goes up, Seventh comes down, Broadway does what it wants."
- **Changed voiced lines (15)**, for audio to re-render:
  - dlg.m01_prow: l1, l2, l3, l4, l5
  - dlg.m01_offer: l1, l2, l4
  - dlg.m01_lobby: l5
  - dlg.m01_stickup_after: l2, l2s
  - dlg.m02_carmen_phone: l1
  - dlg.m03_delroy: l7
  - dlg.m03_runner_caught: l3
  - dlg.ev_cart_fire_after: l1
- **Left as is:** the random-event barks and the remaining M2/M3 lines already read as 1974 street talk. Delroy's one-way rules stay, because they're the no-GPS tutorial.

## Writing-quality pass 2 (3 Dec): M4–M6 plus the subtext fix in M2
- **Subtext in M2:**
  - Bernard: "Like a sofa. Nobody asks the sofa."
  - Prentiss never says "move", only "Florida". Odessa answers him: "It's where they send you to die."
- **Tic caps now enforced** by content.py, from content/cast/leads.json speech.tic:
  - The limits are per scene, per act (mission scripts) and across side and activity scripts.
  - Teddy: 1 per scene, 6 per act, 4 in side content.
  - Delphine: 1 per scene, 7 per act, 8 in side content.
  - Nick: 1 per scene, 5 per act, 4 in side content.
  - Current use: Teddy 5 in act 1; Delphine 7 / 5 / 3 by act and 7 in side content; Nick 3 in act 2.
  - m11_tina had two Delphine rules in one scene; one was cut.
- **Changed voiced lines (11)**, for audio to re-render:
  - dlg.m02_notice: l5
  - dlg.m02_prentiss: l4, l5
  - dlg.m04_baek_envelope: l_in
  - dlg.m04_augie: l1
  - dlg.m04_brawl_after: l3
  - dlg.m05_recognition: l3
  - dlg.m06_payout_table: l3
  - dlg.m06_the_tax: l_read2
  - dlg.m06_marcus_stairs: l3
  - dlg.m11_tina: l2

## Writing-quality pass 3 (3 Dec): M7–M9 (end of act 1)
- **Changed voiced lines (5)**, none of them in a cutscene:
  - dlg.m07_carmen: l2
  - dlg.m07_kearney: l3
  - dlg.m08_rita: l6, l7
  - dlg.m09_envelope: l2
- **Tic budget for act 1, now full:**
  - Teddy: 5 of 6.
  - Delphine: 7 of 7. That includes "Rule three." as a callback in M8.
- **Cutscene lines changed in passes 1 and 2, for UI to re-time:**
  - cut m01 (prow): dlg.m01_prow l1–l5
  - cut m01 (offer): dlg.m01_offer l1, l2, l4
  - dlg.m03_delroy: l7
  - dlg.m02_prentiss: l4, l5
  - dlg.m06_payout_table: l3

## Writing-quality pass 4 (3 Dec): M10–M12, plus a US-spelling sweep
- **M10–M12 were already at the bar.** One line changed: dlg.m10_count l3 now reads "Wurtz asked about you. By name. Lieutenants don't usually know names."
- **US spelling across all dialogue and bark text.** 1974 New York subtitles shouldn't read British. Changes:
  - tyre → tire
  - theatre → theater
  - favour / favourite → favor / favorite
  - colour → color
  - neighbour → neighbor
  - apologise → apologize
- 15 lines changed spelling only. They're pronounced the same, so no re-render is needed.
- The m10_moretti cutscene subtitles changed: l4, l_slide and l_end now say "tires".

## Writing-quality pass 5 (3 Dec): M13–M15
- **Changed voiced lines (3)**, none of them in a cutscene:
  - dlg.m13_earl: l1. It repeated m09_earl l4 word for word.
  - dlg.m14_yiannis: l2. "Persian lamb".
  - dlg.m14_mayhew: l4. Teddy now speaks to Carl, not about him, while Carl is sitting there.
- **Exact-duplicate sweep:** the remaining duplicates are intentional:
  - shared activity templates (one recording reused)
  - branch variants (m21_copy and m21_steal)
  - Nick's signature line returning as a callback in m28

## Writing-quality pass 6 (3 Dec): M16–M18
- **Changed voiced line (1):** dlg.m16_lisle l6 now reads "Marjorie looked away. That's new." It foreshadows Marjorie turning.
- **Wider US-spelling sweep (subtitles only, no re-render):** 7 more lines:
  - rumour(s) → rumor(s): m16_whitlock l4 and l5, plus the sleep bark
  - grey → gray: m05_recognition l1, m20_washroom l_mar, side_three_am_phone_1 l1, plus the police_radio bark
- Scene directions (context) keep British spelling; players never see them.

## Writing-quality pass 7 (3 Dec): M19–M21
- **Changed voiced lines (2)**, none of them in a cutscene:
  - dlg.m19_heat l1. Odessa no longer says "six to fourteen" in military time.
  - dlg.m20_eleni_call l2. "Of course it is" didn't answer Nick's line.
- **Left alone:** Hollis's death and wake (M19) are the emotional core and already land. So does the M21 heist build-up.

## Writing-quality pass 8 (3 Dec): M22–M24
- **Changed voiced lines (4)**, none of them in a cutscene:
  - dlg.m22_crowd l5. It echoed Bernard's "If a President can..." line from the same mission.
  - dlg.m22_lobby_deals l3. Nora now names her paper: "the Dispatch".
  - dlg.m23_marcus l4. It pays off his M6 "I hope you never do."
  - dlg.m23_token_booth l2.

## Writing-quality pass 9 (3 Dec): M25–M27
- **Changed voiced line (1):** dlg.m27_wurtz_club l_nothing. Delphine's M27 line called back to her M8 line "I don't even own a radio", which pass 3 replaced with "I can't work a toaster". The callback now matches.
- **Left alone:** M25's car scene ("I waited in this car once and said nothing. Not twice.") and Prentiss's exit in M26 ("…Can I call you Teddy? No. Okay.") are the payoffs this pass protects.

## Writing-quality pass 10 (3 Dec): M28–M30
- **Changed voiced lines (2)**, none of them in a cutscene:
  - dlg.m28_operators l2. A continuity fix: Carmen's line assumed Teddy gave back Delphine's fifty in M9, which is a player choice. It now works in both branches.
  - dlg.m29_handover l1d. "1911 boiler" doubled Gus's reply in the next line.

## Writing-quality pass 11 (3 Dec): M31–M32, final
- **Changed voiced lines (3):**
  - dlg.m32_prow l3 (cutscene). The closing callback now matches the rewritten M1 opening: "the dogs know me by name".
  - dlg.m31_lease l_shop (cutscene). It had two rules in one scene; it now reads "Seven years of fives, and it fits in my hand."
  - dlg.m22_crowd l4. Delphine's act 3 rules were over the cap; it now reads "Sunday nights. The club. Oh, Tina."
- **Tic check fixed:**
  - Delphine's pattern stopped at "rule twelve" and missed rules 13–19.
  - Each bucket now counts distinct lines, so a reused activity-template line counts once, like its one recording.
  - After the cuts, act 3 has 7 of 7.
- **Cutscenes rebuilt** (build_cutscenes.py + shooting.py), so subtitles and shot durations follow all the changed lines from passes 1–11. Changed cutscenes:
  - m01_opening, m01_offer
  - m02_crullers, m03_the_rules
  - m06_payout_table, m10_five_am
  - m31_the_vote, m32_prow

### Totals for passes 1–11
- 48 voiced lines rewritten across 32 missions and the 6 random events.
- 22 subtitle-only US-spelling fixes.
- 1 branch-continuity bug fixed (M28).
- 2 callbacks kept in step with rewritten lines (M27, M32).
- Lead tic caps enforced.

## Continuity check and US-spelling lint (3 Dec)
- **narrative/tools/continuity.py**, also run by content.py. It checks the script against the cast sheets:
  - every "N years" claim (dialogue, barks, cast samples) against the speaker's age, as an error if it would start before 16
  - the same speaker giving different numbers for the same thing
  - unknown "Mr./Mrs./Sergeant..." names
  - The report is written to narrative/CONTINUITY.md.
- **Fixed:**
  - Rita (44): "thirty years on this avenue" in M22 would start at 14. It's now 20 years on the avenue (M22) and 10 years behind the bar (M8).
  - Marcus (52): "forty years" of luggage is now thirty, in M6 and his cast sample.
  - The stoop husband (45): "thirty years married" is now twenty.
  - Odessa's postcard line quoted "Marseille, 1947", but the Marseille card is 1921. It now quotes the real card.
- **narrative/tools/usspell.py**, also run by content.py. It checks every player-facing string in content/:
  - text, names, titles, signs, newspapers, loading tips, brands and landmarks
  - plus the prompt queue's exact text
  - WORDS is the shared British→US list. radio.json is frozen and only reported.
- **13 more fixes from the lint:**
  - Tyre iron → Tire iron; licence → license (permit_fight, the Hack License Bureau)
  - Old Beat Favours → Favors; rumour → rumor (M26 objective)
  - parlour → parlor (OTB); cooling centre → center (newspaper)
- build_side.py now keeps the hollis_postcards collectibles pointer.
- Queued int.fs_pigeon_commodore_before and _after. That completes every interiors foreshadow plate.

**Voiced lines changed (5):**
- dlg.m08_rita l7
- dlg.m22_crowd l5
- dlg.m06_marcus_stairs l5
- dlg.ev_stoop_opera l_b
- dlg.side_postcards l1

## 3 Dec: side-content and bark pass

Oversight asked for barks that don't repeat within about 10 minutes of normal play, with a flavor for each neighborhood.

**Measuring.** New narrative/tools/barksim.py simulates bark draws. Its rules mirror the engine: memory.ts rolls each ped once within 3.5 m (8% greet, 25% player_running when sprinting, 45 s cooldown); crowdReactions.ts handles collisions and the 4 s audio gap; archetypes.ts sets spawn weights. It runs 1,500 ten-minute walks per neighborhood, day and night, and writes the report to narrative/BARKSIM.md. `--check` fails if any pool repeats more than 5% of the time within 10 minutes under a shuffle-bag.

**Before:** greet, player_running and collision had 1–4 lines per pool. With today's uniform pick, the most-heard contexts repeated a line within 10 minutes 30–95% of the time (Deuce at night, player_running: 2 lines, 95%).

**After (shuffle-bag):** 0 pool·contexts repeat more than 5% (worst: Deuce at night, player_running, 5%).

**Uniform pick still repeats.** Under the engine's current uniform pick, the busiest context still repeats 50–75% of the time. Birthday odds mean no sane pool size fixes that: 12 draws from a pool would need about 700 lines. A no-repeat shuffle-bag in barkFrom is requested from engine and audio.

**Spawn-area fix (build_archetypes.py).** The engine's AreaResolver knows only district names and "Ave & St" intersections. Prose areas such as "Garment District (W 35th–40th, …)" resolved to "anywhere", so every crowd archetype spawned everywhere. Each prose area now maps to resolvable keys, and the prose moves to `where`.
- Subway riders and rain walkers now surface at station mouths.
- Holiday strollers stay in the squares.
- "Hell's Kitchen" and "Broadway Wholesale" are asked of engine as district keys. Until then they use intersections.

**Neighborhood flavor.**
- New pools barks.hells_kitchen (64 lines) and barks.chelsea (64), both core.
- New archetypes: npc.hk_tenant and npc.hk_market (9th Ave), npc.chelsea_resident and npc.chelsea_stoop.
- Share of heard lines from the neighborhood's own pool:

  | Neighborhood | Day | Night |
  |---|---|---|
  | Garment District (garment pool) | 32% | 22% Deuce |
  | Deuce (Deuce pool) | 20% | 36% |
  | Hell's Kitchen (Hell's Kitchen pool) | 21% | 12% |
  | Chelsea (Chelsea pool) | 28% | 26% |

  Before the fix, the Garment District by day heard mostly commuter and office voices, and Hell's Kitchen and Chelsea had no pool of their own.

**Growth.** 309 new lines (narrative/BARK_PASS.md). Greet, player_running and collision grew in garment, deuce, commuter, office, shopper, sro, strip, service, neighbor, park and wholesaler. Source: narrative/tools/bark_grow.py.
- New lines are lead-neutral: no "pal", "mister" or "he" for the player.
- 7 older lines that assumed a male player were rewritten.

**Dead contexts.** The idle, rain, heat, brownout and night contexts are never emitted by the sim today, so those lines go unheard. Asked of sim.

**Ambient top-up (sim fa968fd8).** Sim now plays idle, rain, heat, night and brownout lines, one every 1.5–3 minutes. barksim.py models them now. Night was short in the Deuce, neighbor, park and shopper pools. Heat needed depth, since a 90°F day swaps idle for heat from 10:00 to 20:00.
- 85 lines added.
- Every ambient pool now has at least 4 night, 4 heat and 3 rain lines.
- Under a shuffle-bag, 0 of 73 pool·contexts repeat more than 5% within 10 minutes.
