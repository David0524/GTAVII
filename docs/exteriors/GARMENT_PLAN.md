# The Garment District, W 35th to W 40th, Sixth to Ninth: the plan

Fifth exteriors chat, 2026-12-24. Branch `claude/exteriors-garment-74`, on KIT 1. Nothing is built yet and no game picture has been taken.

**Borders, agreed with chats 2 and 4 on Dec 24.** South: the W 35th St roadway (z = -993); its south side, the back of Mercy's included, is the second chat's. North: the W 40th St
roadway (z = -1386); its north side is the fourth chat's. East and west: both sides of Sixth and of Ninth. The side streets from Fifth to Sixth are the fourth chat's.

**How it was ranked.** 330 eye points on sidewalks and crossings, 2D rays, weighted by hand toward the missions (`tools/exteriors/garment_walks.json`,
run through the second chat's `herald_rank.ts`). Shares are of all wall seen from those points, and the weights are a judgment. Heaviest: Seventh Avenue and W 37th
between Seventh and Eighth (Feld's loft and the rack push to W 35th in "Surcharge"), then Eighth (Delphine's walk in "The Club", the Hotel Arden).

## What to build, in order

| # | Fronts (game id) | Share | What it needs |
|---|---|---|---|
| 1 | Garment Center Capitol, both sides of W 37th at Seventh (1896, 1190) | 7.4% | Named pair, 1921; W 37th loading bays |
| 2 | Eighth Avenue corners at W 37th and W 38th (3817, 3131, 1829) | 6.9% | Setback lofts; the gun shop's corner is probably 1829 |
| 3 | Story fronts: Iron Gate Chop House (309), Hotel Arden (586), Feld's loft (294), beauty shop (2377) | 3.6% | Signs, doors, one real entrance each |
| 4 | 1411 Broadway (4220 to 4222) and 1407 Broadway (4607 to 4620) | 5.5% | Postwar towers on low bases, the new things on the street |
| 5 | 530 Seventh (2634), Navarre Building (5007, 5012), old savings bank (2277) | 4.2% | Tall stepped tops; the bank's columns |

**Row kit:** the 110 highest-ranked of my buildings, these included, make 75% of the wall; about 225 make 90%. The rest stays engine's shell.
The kit's own rule sorts the 199 I tried into 69 lofts, 61 towers, 30 low shops, 24 tenements and 15 slabs.

**The setback loft** is the one new type, sent to the first chat as a patch. Of my fronts, 78 are 60 m or taller, half of all the wall. Measured walls give the
type its rules: often 60 to 70 m sheer on the avenue and about 45 m on the side streets, then steps to the top.

## Errors in the map

- **The tall lofts have no setbacks.** The game draws each as one straight block up to its highest roof. Survey against game, at the street wall:
  498 Seventh 62 m, not 101; 530 Seventh 61 to 64 m, not 120; 550 Seventh 66 m, not 94; 1385 Broadway 63 m, not 95. My fronts can draw the steps and cut the shell,
  as Met Life's do. Engine then needs the same outlines for collision, far view and shadows; I will send a file in the second chat's format.
- **Navarre Building:** its tower is 136 m in the game, about 144 m in the survey.
- **Feld's loft:** the map pin for a 9th-floor loft stands at 232 W 37th (2652), a 16 m building. No. 240 next door (294) is 49 m. I suggest that one.
- **Beauty shop:** the place list says north side of W 37th, but the scene "The Vote" is staged on the south side, by 520 Eighth. Someone must choose.
- **Built after 1974:** about 70 sites here and just outside have a newer building today. The game already has older stand-ins on them, but those are invented.

**How sure.** Heights: 110 highest-ranked compared with the USGS laser survey, which is recent, not 1974; three had no data. Dates: nearly all rest on city tax
records alone. A second source agrees for the Capitol pair and 530 Seventh. The National Register form for this district isn't digitized,
and the city's landmark reports would not download, so I will check each named building's date before I build it.

## Weight, estimated from the kit's present types (199 buildings, no named ones, setbacks or neighbors)

| View | High, all | High, skipping faces turned away | Ultra, same |
|---|---|---|---|
| Seventh and 38th | 426k | 288k | 298k |
| Seventh and 37th | 415k | 285k | 301k |
| Eighth and 36th | 381k | 260k | 271k |
| Broadway and 37th | 365k | 233k | 245k |
| W 37th, mid-block | 375k | 225k | 232k |
| Ninth and 38th | 257k | 157k | 165k |

- **Seventh Avenue leaves almost nothing for neighbors under 300k.** It needs the third chat's skip for faces turned away, the fourth chat's switch-off
  for fronts blocks away, and a cheaper window above the first setback. I aim for 220k of mine in any view.
- Draws: the fronts use 25 materials at High, one draw each once merged; the limit is 35. Shadow casters: one plain stand-in per building, not measured yet.

## Order

1. Seventh Avenue, W 36th to W 38th, with the setback loft. First boards.
2. W 37th to Eighth: Feld's loft, loading bays, freight doors. Then Eighth, W 35th to W 40th, with the Arden.
3. Broadway and Seventh up to W 40th. 4. The side streets. 5. Ninth: tenements, food shops, garages. Sixth last.

## What I need

- **First chat:** a heading for `garment/` in `areas.ts`, and the setback patch taken when it comes. **Engine:** `exteriors_heroes.patch`, then the outlines.
- **Narrative:** about 60 names. **Interiors:** which doors open, and the two story questions above. **Sim:** I send loading bays once W 37th is laid out.

## Where it stands, December 24, evening

- Built: every visible building from W 35th to W 40th, both sides of Sixth to both sides of Ninth, the nine towers included. Exteriors 4 has 601, 611, 612 and 613 Eighth Avenue. Board 4: `shots/exteriors/garment/board4.jpg`.
- Weight at High on board 4: 76k to 286k front triangles, 14k to 18k shadow casters. By estimate one of 640 eye points is over 300k (306k, W 37th at Seventh).
- Measured in the game at Ultra, 10:00: Seventh Avenue 313k, W 37th 284k front triangles (limit 325k), 14k to 15k casters. Only these two views were measured.
- Freight halls are worn (scuffs, tallies, oil, paper, a chair); the chair has no man yet. 41 plain shops carry narrative's names. Board 5: `shots/exteriors/garment/board5.jpg` (High, WebGL2).
- Shops on a slope stand on their own pavement (`baySeat` in facade.ts; W 37th at 1190 hung 1.1 m in the air). Left: 1772 on W 35th (4 m storey), its uphill shops sink up to 0.75 m.
- `docs/patches/hero_signs_all_fronts.patch`: 279 shop names now dropped find their slot (for the owner of heroSigns.ts).
- Open: double-parked trucks unloading (sim), racks patch and collision (engine).
- 1411 Broadway's front is a guess (docs/refs/exteriors.md); its plaza is not built, shops stand there.
- Street goods: `garment/rackView.ts` draws `sim.racks()`; `docs/patches/garment_racks.patch` holds the lines for main.ts (made against integration f2c46a194).
- Regenerate after a merge of interiors' index: `npx tsx tools/exteriors/bayfloors.ts`. After a change of fronts: `garment_bays.ts` and `garment_doors.ts` (and tell streets and sim).
- Towers: `tools/exteriors/garment_towers.py`, then `garment_rows.ts`.
