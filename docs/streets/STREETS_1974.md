# The street plan, summer 1974 against the map

24 December 2026, streets chat. The map's streets come from today's OpenStreetMap (`tools/pipeline/build.ts`); widths and avenue directions were
already set back to 1974 (`tools/pipeline/era1974.ts`). This table lists where today still shows. Nothing here is built yet.

How it was checked: every street from 21st to 45th, Tenth to Lexington, was tested block by block for missing roadway in `public/data/streets.json`,
and the squares were drawn from the game's own ground (`tools/streets/plan.ts`, drawings in `plan/`). Sources were read by three helpers. **No dated
1974 plan or aerial photo was found**, so most of the 1974 column rests on a dated change that came later: what was removed in 2009 stood in 1974.

- **documented**: a source states it. **inferred**: a later plan or date shows it. **believed**: no source found.
- Size: **S** under an hour of work, **M** a few hours, **L** a day with several chats involved. Every row also needs `lanes.bin`, the affected
  chunks, furniture, dressing and noise rebuilt, and sim's tests run.

## Must change (inside the playable area)

| # | Place | In the game now (today) | Summer 1974 | Source | Certainty | Size |
|---|---|---|---|---|---|---|
| 1 | **W 33rd St, Seventh to Eighth** ([drawing](plan/garden.png)) | no roadway for the whole block (274 m), all sidewalk | an ordinary street, one-way west, curb to curb as the blocks either side (10.4 m) | closed as a trial in July 2015, Plaza33 finished 2024: [Streetsblog 2015](https://nyc.streetsblog.org/2015/08/11/eyes-on-the-street-33rd-street-plaza-comes-to-life), [2024](https://nyc.streetsblog.org/2024/06/26/33rd-street-by-penn-station-completes-decad-long-transformation-into-plaza33) | open: inferred, strong. Westbound: believed, see "Directions" | **M** |
| 2 | **Broadway through Herald Square, W 35th to W 33rd** ([drawing](plan/herald.png)) | roadway stops at 35th and starts again above 33rd; about 165 m missing, sidewalk instead | Broadway ran straight through and crossed Sixth at 34th, one-way south | closed 2009; a photo from 2008 shows it open: [DOT workshop 2019, slide 11](https://www.nyc.gov/html/dot/downloads/pdf/herald-greeley-workshop-jan2019.pdf); one-way since 1957: [Wikipedia, citing the Times](https://en.wikipedia.org/wiki/Broadway_(Manhattan)) | open and direction: inferred, strong. Lanes and the triangles' curbs in 1974: not found | **L** |
| 3 | **Broadway across Fifth, W 25th to E 23rd** ([drawing](plan/madison.png)) | Broadway curls into Fifth above 24th and leaves it again on a short link: the 2008 layout | the two avenues crossed on open asphalt between 24th and 23rd; Worth Square was an island between them, 25th to about 24th; W 25th crossed both | DOT's measured plan of the state before 2008: [slide 17](https://www.nyc.gov/html/dot/downloads/pdf/madisonsq-ppt.pdf) (3 March 2008) | inferred; islands documented for 1979, see below. Leave out the hatching, bollards and bike lane | **L** |
| 4 | **Pershing Square: Park Ave's side roads, 41st to 42nd** ([drawing](plan/gct.png)) | park and paths on both sides of the viaduct | both open to cars; west side south, east side north | plazas 2013 and 2019: [DOT, February 2025](https://www.nyc.gov/html/dot/downloads/pdf/park-ave-40-st-41-st-feb2025.pdf); closing the west side was first proposed in 1987: [Wikipedia](https://en.wikipedia.org/wiki/Pershing_Square,_Manhattan) | open: inferred, strong. Directions: believed | **M** |
| 5 | **Vanderbilt Ave, 42nd to 43rd** (same drawing) | no roadway, five planters | open | closed September 2016; one northbound lane in 2015: [One Vanderbilt FEIS, 2015](https://www.nyc.gov/assets/planning/download/pdf/applicants/env-review/vanderbilt/10_feis.pdf) | open: inferred. Direction in 1974 not found; northbound proposed | **M** |
| 6 | **W 27th St at Seventh, FIT** ([drawing](plan/fit.png)) | a building stands across the roadway just west of Seventh | open street, no building over it | the buildings that bridge it were finished in 1977: [NYC Urbanism](https://www.nycurbanism.com/brutalnyc/2017/1/22/fashion-institute-of-technology) | inferred. Building site or older houses in 1974: not found | **M**, exteriors 3 |

## Smaller or uncertain

| # | Place | In the game now | Summer 1974 | Source | Certainty | Size |
|---|---|---|---|---|---|---|
| 7 | Broadway's width | 15 m | about 60 ft (18.3 m), 20 ft sidewalks, on a typical midtown block | [City Planning and DOT, June 2000, p. 10](https://www.nyc.gov/assets/planning/download/pdf/plans/transportation/mmp1_full.pdf) | figure of 2000; below 34th St not confirmed | **L** if done everywhere; best only where rows 2 and 3 are rebuilt |
| 8 | 34th St's width | 18 m | 52 ft (15.8 m), Third to Ninth | [DOT, January 2012](https://www.nyc.gov/html/brt/downloads/pdf/201201_brt_34th_project-analysis-report.pdf) | figure of 2012 | **L**, little to see |
| 9 | Seventh Ave's width | 20 m | about 60 ft (18.3 m) in 2000; 1974 not found | as row 7 | believed | leave |
| 10 | Broadway beside Worth Square and south of 23rd | kinks at the later sidewalk extensions | straight; wide beside the Flatiron, a small divider at 23rd | as row 3 | inferred | with row 3 |
| 11 | Taxi road through Penn Plaza, 31st to 33rd, between the Garden and Two Penn | sidewalk | there, taxis only, under the bridge between the two buildings | see "Still open" | documented; opening date not found | **M**, after row 1 |
| 12 | **Port Authority Bus Terminal, W 41st west of Eighth** | building 3842 covers both blocks from W 40th to 42nd and stands on 1,161 m2 of W 41st | the south building only, 40th to 41st, and W 41st open between; the north wing came in 1979. What stood at 42nd and Eighth: not found | [Wikipedia](https://en.wikipedia.org/wiki/Port_Authority_Bus_Terminal) | documented; open street inferred | **M**, engine (outline) and exteriors 4 |
| 13 | W 27th Drive, Ninth to Tenth | a drive through the Chelsea houses | not found | none | believed harmless | leave |

Buildings that stand on roadway, whole map (24 December): the terminal (row 12), the school at W 27th (row 6; building 896, 61 m2), the tower over Park Avenue at
46th (it does stand over the street) and a dozen overlaps under 130 m2, mostly at the tunnel ramps.

## Checked and right

- **Times Square** ([drawing](plan/times.png)): Broadway and Seventh both have roadway from 45th to 39th. The 2009 plazas are not in the game.
- **W 27th, Eighth to Ninth**: closed by Penn South, 1960 to 1962. **W 32nd, Seventh to Ninth**, **W 41st, Fifth to Sixth**, **E 24th and E 25th at the
  park**, **E 43rd and E 44th at the terminal**: no street there in 1974 either (believed, from what stood there).
- **Bike lanes**: none in the game. The first in Manhattan's core date from the late 1970s
  ([Streetsblog](https://nyc.streetsblog.org/2014/07/21/watch-the-nyc-bike-network-grow-and-evolve-over-120-years)).
- **Bus lanes**: none in the game. 42nd St had a rush-hour lane from 1969 ([Wikipedia](https://en.wikipedia.org/wiki/Bus_lanes_in_New_York_City));
  whether it still ran in 1974 was not found.
- **Sidewalk extensions**: widths are uniform, so none of the later ones (Eighth Ave 2017 on, 34th St after 2011) are in.
- **Madison Avenue mall**: never built. A two-week trial in April 1971, rejected in 1973.

## Directions

Every avenue in the game runs the way it did in 1974: Tenth, Eighth, Sixth, Madison and Third north; Ninth, Seventh, Fifth, Lexington and Broadway south;
Park Avenue and Park Avenue South both ways. Dates from Wikipedia with its references to the Times (not read by us); the
[Manhattan bus guide of 1974](https://www.nycsubway.org/img/maps/bus-1974man4.jpg) agrees. Buses ran both ways on 23rd, 34th and 42nd, as in the game.

| Street | In the game | Summer 1974 | Certainty |
|---|---|---|---|
| **W 33rd, Seventh to Eighth** | none | west: the odd-numbered rule, and the blocks either side run west in the map | believed; no 1974 source found |
| **E 41st, Fifth to Lexington** | **east**, as today | the one street that breaks "odd west, even east"; when that began was not found | unknown, leave |
| Vanderbilt, 43rd to 45th | both ways | both ways in 2014 (FEIS above) | believed |
| Third, below 24th | north | both ways | documented; outside the playable area |
| Park Avenue Tunnel | not driven | both ways, one lane each; northbound only since 2008 | documented |
| the other side streets, 21st to 47th | odd west, even east | the same | documented by bus route for a few, else believed |

## Still open

- Lanes and curb width of W 33rd in 1974; the curbs of the Herald and Greeley Square triangles; the direction of Vanderbilt and E 41st.
- The taxi road through Penn Plaza: made for two-way traffic, later northbound only (no date), closed to taxis after September 2001
  ([City Planning, 2013](https://www.nyc.gov/assets/planning/download/pdf/about/cpc/130139.pdf)). Its opening date and width were not found.
- What stood at W 27th and Seventh in 1974.
- Corner ramps: no source describes midtown's corners in 1974; none is believed. The federal rule asking for them came in 1979.
- Where to look next: the city's 1970s aerials and tax photos, the 1980 Broadway Plaza study, dated photos with one-way signs.

## Missions near rows 1 to 6 (found by address in `content/`; the mission chats and gameplay have been asked, answers not in yet)

| Row | Missions | Side work |
|---|---|---|
| 1 W 33rd | contact_sheet, independence_day, shoebox, the_club | chop_list, club_ious, ev_no_radio, fight_door, garden_runaway, lost_tourists, platform_dip, three_am_phone, wanted_1971 |
| 2 Herald Square | hack, lunch_counter, shoebox, surcharge, the_march | lost_tourists, permit_fight, purse_snatch, weather_prophet |
| 3 Madison Square | dusk_on_broadway, labor_day; opening scene m01 and scene m32_prow | none found |
| 4, 5 Grand Central | none found by address | none found |

The Garden's things that stand in the W 33rd roadway today and would move with row 1: the marquee's sawhorses, two ticket booths, two baskets and the
litter and stains round them (`src/world/streets/places.ts`).

## Order (oversight, 24 December)

1 (pilot), 3, then 4 and 5 together, 2, 6. E 41st stays as it is. Each is one joint patch: ground, lanes, signals, walkways, furniture, a drive and a walk
through it by the bot, and the missions that pass there.

`tools/streets/plan1974.ts <name>` lays a street back into the finished chunks (ground, center line, paint, crosswalks); without `--write` it only reports.

- **W 33rd** ([drawing](plan/w33_74.png)): **laid** (2401b7de8), 2,642 m2 of roadway, no building touched; the sim rebuilds its lanes on top.
- **Madison Square** ([drawing](plan/mad74.png)): laid 24 December, lanes by sim to follow. Its curbs are traced from the city's aerial photo of 1996, put over the map by its coordinates
  (Worth Square's lawn falls on the map's to 1 m; photo tiles: `Ortho_1996_Mosaic`, tiles.arcgis.com, city of New York; looked at, not used in the game).

  | Seen | Where, when |
  |---|---|
  | two raised islands above 23rd: a wedge, about 12 m wide at 23rd and 45 m long, and a sliver about 4 m wide | [photograph of 1979](https://npgallery.nps.gov/NRHP/GetAsset/NHLS/79001603_photos), aerial of 1996, DOT plan of 2008 |
  | lamp or signal pole and a diamond marker on each island's north nose, a signal on the sliver | 1979 |
  | Worth Square an island from 25th to just above 24th, monument in a lawn, bare paving south of it | 1996 |
  | no lane along the park: the park's west curb is Fifth's east curb, bending to Broadway below 25th, about 4 m of sidewalk along the park | 1996, 2008 |
  | striped asphalt (chevrons), ladder crosswalks at 24th | 1996 |

  Guessed: that both islands stood in 1974 already (likely since the one-way changes of 1963 to 1966); the curbs of 1996 for those of 1974; plain two-line
  crosswalks and simple closing lines at the noses in place of 1996's chevrons and ladder bars. Nothing seen of a policeman's stand; the aerial of 1951 is too
  blurred to show islands. Not settled: the bend in Broadway south of 23rd.
- **Broadway, W 27th to W 32nd** ([drawing](plan/broadway74.png)): laid 24 December, lanes by sim to follow. Today's center line bends up to 3 m from side to side; the crossings
  and the house fronts lie on one straight line. INFERRED: the bends come from the traffic plans of 2009 and after, and in 1974 the curbs ran straight.
- **Herald Square, W 35th to W 33rd** ([drawing](plan/herald74.png)): plan, not laid. After the aerial of 1996: Broadway passes west of the park, crosses W 34th, then Sixth about 30 m
  south of it, and runs along the slanted house front to W 33rd; the park ended near z -951, 30 m north of 34th. SEEN in 1996, GUESSED the same in 1974.
- **Broadway, W 35th to W 42nd** ([drawing](plan/broadway35.png)): plan, not laid. Wherever the aerial of 1996 shows the curbs, the roadway runs midway between the house fronts, about 17.5 m
  wide with its parking lanes; today's line strays up to 5 m from there and is 15 m wide. SEEN 1996, GUESSED 1974.
- **Broadway, W 27th to W 32nd, second pass** (patch `broadway27`): plan, not laid. The same aerial: 13.4 m (44 feet) wide and a meter further east than laid now; the west sidewalk, 2.5 m today,
  becomes about 4 m.
- **Times Square's east side, 44th to 45th** ([drawing](plan/timessq74.png)): plan, not laid. Today's center line runs Broadway into the houses, with no
  sidewalk from z -1756 to -1786. The city's aerial of 1996 shows the curb leaning west, cars along it: x -590.5 at z -1740, -594 at -1755, -598.5 at -1787, and
  about 8 m of sidewalk. GUESSED: the same in 1974.
- **Pershing Square and Vanderbilt** ([drawing](plan/pershing74.png)): laid 24 December, lanes by sim to follow. After the same aerial of 1996: Park Avenue's side roads run on beside the
  viaduct from 41st to 42nd, about 10 m wide each, in line with the block to the south; Vanderbilt runs from 42nd to 43rd, about 10 m, cars parked along it.
  Today's beds, paths, 3 trees, 14 benches, 5 lamps and 37 railing pieces there go. Guessed: that this was so in 1974; directions (west side south, east side north,
  Vanderbilt north, as in 2014).
