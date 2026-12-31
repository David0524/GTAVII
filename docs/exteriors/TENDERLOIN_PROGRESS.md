# The Tenderloin's fronts: progress

## Board 1, the Corwin's block (Dec 24): `shots/exteriors/tenderloin/corwin_block.jpg`

Shot in the running game on High, in a local build: engine 654e2fa9, `exteriors_heroes.patch`, this branch's exteriors, and one line in `slice.ts` that
opens the lobby bay (interiors has been asked for it). The sim runs; only the HUD is hidden.

**Built:** Hotel Corwin (after 1261 Broadway, which really stands there), 1250 Broadway, the old Grand Hotel and the loft beside it, 24 more
row-kit fronts on W 31st, Broadway and Sixth, painted signs with narrative's names.

**Checked:** no gaps at any detail level in the named buildings, one of 6 cm² in a row front (954, Ultra only). On KIT 1: `exteriorsClosed` and
`drawnKeys` pass, and so do `heroCut` and `heroSigns` in an engine tree with the fronts patch (111 of 111). WebGPU: 3 pictures, no errors, no lost device.
The board was shot before KIT 1; two views shot again since look the same.

**For the merge:** `npx tsx tools/interiors/shopsOff.ts 3975` (interiors' tool), in the same merge that brings these fronts in, not before. Shared-file
changes for the first chat are in `docs/patches/kit_from_tenderloin.patch`, against KIT 1.

**Still wrong**
1. Weight: 207k to 213k exteriors triangles in the two views shot on KIT 1, with this block and Madison Square in (289k to 296k on the board, which also had Herald Square); 183k to 188k shadow casters against a target of 3k. See the plan.
2. Interiors' generated shopfronts stand inside my shop windows, so doors and frames show twice. They have the bay table.
3. The Corwin's smooth stone is lumpy up close; the texture is shared with the other areas.
4. The Grand's front reads too even: its pavilions need more depth, and its two flat signs (IMPORTERS, TRANSIENT · WEEKLY) crowd the shop signs below.
5. The neon doesn't blink. The glow material has no per-sign flicker; the light inside Teddy's room does blink.
6. The street is too clean for the place: no hand trucks, crates or bales yet.
7. Far buildings on Sixth and north on Broadway are still the game's plain blocks.
8. Collision and the far view keep the old shapes of 1250 Broadway and the Grand (`ENGINE_REQUEST_MASSING_TENDERLOIN.md`).
9. Ultra hasn't been looked at. No golden-hour picture on WebGPU.

## Board 2, the opening walk (Dec 24): `shots/exteriors/tenderloin/opening_walk.jpg`

**Built:** Gilsey House, Hotel Breslin, the Johnston and Baudouine buildings, and the row fronts from W 27th to W 31st with the ends of the side
streets: 58 row buildings and 7 named ones in this area so far.

**Checked:** kit tests pass (closed 2, warm-up 1), no ray gets through the round corners. Hero tests passed 184 of 184 before the last small change to
the round corners' windows. WebGPU: 2 pictures, no errors, no lost device.

**Still wrong**
1. Weight on High: 298k to 336k exteriors triangles in these views, without Herald Square in the build; 270k to 305k shadow casters. The loader changes are the first chat's.
2. Gilsey House is simplified: single wide windows where the real ones are in three parts, and no paired columns.
3. The Johnston's dome and the Baudouine's temple can hardly be seen from the sidewalk below them.
4. Shut roll-down gates look blue and blotchy in the shade (shared material).
5. The Corwin's three notes still stand: lumpy stone, the Grand's front, no blinking neon.
6. No hand trucks, crates or bales. No Ultra picture.

## Board 3, the whole district (Dec 24): `shots/exteriors/tenderloin/board3.jpg`

**Built:** all fronts of W 27th to W 33rd between Fifth and Seventh except Fifth Avenue's own (exteriors 6). On KIT 1.2.
- Gilsey House after its 1970s photograph (LP-1039): paired columns, three-part windows. It stays very dark because the photograph shows it so.
- Three setback towers of the 1920s in place of 39 stacked blocks; building 4043, which touches no street, in brick.
- Behind the Corwin's door stands its own lobby. Hotel, church and union-hall doors show an entrance hall, never shelves (`tests/tenderloinDoors.test.ts`).
- Narrative's painted ads: Kodger Color, Unanimous Cigars, Fumbels. Steel freight doors on 23 and more fronts, with loading bays for sim.
- Faults found and closed: the game's old wall showing through 43 filler walls, slits of sky at corners, wall ads buried in the brick.

**Weight on High:** 143k to 248k exteriors triangles a view (limit 300k), casters 37k to 41k (limit 3k as first written; KIT 1.2's light casters). One picture
read 426k, the same view 220k and 222k in other runs: probably the old and new merged set together for a moment, not proven.

**Checked:** hero tests 662, closed 3, doors 1, draw keys 1, old walls 1, all passing. `tests/heraldClosed.test.ts` fails here because Herald Square is not switched on in this
branch. WebGPU: 2 pictures, no errors, no lost device. They need `buildbudget=0` on this machine: with the budget on, 148 of 149 fronts were still waiting after three
minutes and 21 frames, and the picture shows the old blocks. How long that takes on a real graphics card has not been measured.

**Still wrong**
1. Eye level is still thin for the first 300 meters. Added after the board: bells and mail slots beside entrance halls, pasted bills on blank walls and some piers
   (`eyeLevel.ts`, 58k triangles for the whole district). Missing: a newsstand (asked of streets) and fuller wholesalers' windows (rattan, wigs, notions; interiors'
   goods). Streets' cartons and flowers are not in this build.
2. The three towers and most row fronts are the kit's grammar over measured outlines, not portraits; no photographs of them have been looked at.
3. Fifth Avenue's old generic blocks stand in the views east until exteriors 6's fronts are merged.
4. A plain brown box stands on the W 28th St sidewalk (`w28`); it is not a front, its owner is not known yet.
5. 58 of 313 heights disagree with the laser survey; 21 are listed for engine.
6. Ultra and rain: see board 4.

## Board 4, rain and Ultra (Dec 24): `shots/exteriors/tenderloin/board4_rain_ultra.jpg`

On KIT 1.3. High 154k to 228k exteriors triangles, casters 16k to 19k (limit 18k: the Corwin's door in the rain is 1k over). Ultra 222k and 251k (limit 325k), casters 16k and
20k. The 426k read on board 3 was the counter: it had both merged sets for a moment (seen again at exactly double, then steady).

**Still wrong:** the first 300 meters need fuller shop windows, handwritten signs, dirt at the wall's foot and raised doors with real steps. Rain and Ultra have only been seen in
WebGL2. Not in `claude/integration-74` yet, so the game's own pictures of Broadway still show the old blocks.

## Board 5, ground floors (Dec 24): `shots/exteriors/tenderloin/board5_shops.jpg`

`shops.ts` dresses every shop by its bay: ten shop paints, six pier paints or bare stone and brick, four kinds of awning, shut and half-shut gates, whitewashed windows; `eyeLevel.ts`
draws wholesalers' boards of plain trades over ghosts of older ones, bells, mail slots and pasted bills. Windows follow the board. Views 149k to 258k triangles, casters 14k to 23k:
W 28th from Sixth (`w28b`) is over the 18k limit, cause not looked into yet.

**Still wrong:** goods are interiors' existing sets, so wigs, buttons and bolts of cloth show the nearest kind; no raised doors with steps; no dirt at the wall's foot beyond the kit's.


## Fronts after the building research (Dec 24)

`described.ts` puts what the 1980s tax photographs show over the row kit's guess for about 200 buildings between Fifth and Seventh, W 27th to W 33rd: storeys, bays, window form, wall, crown, fire
escapes. The outline and height were already right there. All of it is **confidence C**: research's written description of one photograph about ten years after 1974, which I have not compared with the game picture by picture.
Ground floors are not taken over. Lots where another building stood are listed for engine in `ENGINE_REQUEST_MASSING_TENDERLOIN.md` and keep their old fronts until the map changes.
Not taken over yet: St. Francis church, its monastery and school, the police station and the fire station (they need builders of their own); 319 Seventh and other towers only have wall and bays right.

## Dec 25: the map of 1974, odd buildings, windows

**On the switch.** `map.ts` names the map in one number: 946 (engine 9.4.6, in use) or 950 (engine's third batch, 0c21c139f). It must change in the same commit as the city data; `map946.ts` and `map950.ts` hold the differences.

| Built | Id | Source | Confidence |
|---|---|---|---|
| Parking lot, Broadway at W 31st | 990002 | building research | C |
| High Line at the end of W 30th | 990001 | outline from the laser survey | C |
| Governor Clinton with its real setbacks | 2525 | laser survey, landmark-type descriptions | B |
| 340 Eighth: frame at full height, stone halfway | 3054 | research; how far it stood in summer 1974 is a guess | D |
| 835 Sixth and the garage at 325 W 35th | 920053, 4042 | building research | C |
| St. Francis: church, school, friary | 762, 500, 2680 | photograph in the Penn area statement of 2022, laser survey | B |
| Station house, 134-138 W 30th | 3737 | the same statement's photograph and text | B |
| Painted firms down 16 loft side walls | `stacks.ts` | narrative's `signs_walls.json` | C (walls chosen by address) |

**Windows** (`windowLife.ts`, kit): each house keeps its window habits; frames, shades, drapes, plants and machines differ by floor and tenant. Gold lettering on loft windows has 32 firms instead of 8
(`upperletters.py`, same texture size); the trades beside the new names are mine, for narrative to change.

**Boards** (`shots/exteriors/tenderloin/`), WebGL2, High, noon; the first four pictures and St. Francis on the 9.4.7 trial tree, the other two on this branch:
- `board6_w30_lot.jpg`: station house, the High Line's end over Tenth, the lot twice.
- `board7_odd_houses.jpg`: St. Francis (the first of its two pictures shows colors since corrected), 1158-1160 Broadway from the street and from W 27th.

**After photographs, later the same day.** Corwin compared twice, second picture fits. Breslin (LP-2097), Grand (LP-1041) and Martingale (LP-1983) rebuilt in part after one comparison each; Gilsey (LP-1039) only darkened.
1158-1160 Broadway has its brick and enamel front of 1959 (`strips1158.ts`; material sure, spacing guessed). Ten houses between Broadway and Fifth on W 27th to W 29th, drawn by nobody until now, stand.

**Still wrong**
1. The lot has no cars, and the wall behind it is black where the old house's baked shadow still lies; it goes when light is baked on the new map.
2. 3452 stands 46.7 m high where research has a light three-story corner house; 554 is one front where two houses stood.
3. (done: `board9_portraits.jpg`)
4. The lot's booth, the school's steps and other parts drawn by their own builders have no collision.

**Dec 25 evening to Dec 30.** 282 Seventh is an open frame, 300 Seventh a finished stone block with taped panes, both behind sheds (`frame340.ts`, confidence D). W 28th: the forward bay of No. 47 (B) and the bay window of
No. 43 (C) in `bays28.ts`; 44-50 in pale gray-tan brick with its side walls. 24 wall colors after the research. Boards: `board8_merged.jpg` (the merged tree on the map of 1974; the last picture is Low),
`board9_portraits.jpg` (Breslin, Grand, Gilsey, Martingale; before the merge).

**Still wrong:** W 29th at Fifth draws 351k exteriors triangles on High, 51k over the limit; Sixth at W 31st 311k. WebGPU has only been seen at the Breslin.

**Dec 30, night.** Broadway, west side, W 29th to W 30th: three houses after building research 1's reading of the tax photographs (`nw29.ts`, confidence C) in place of one long front of three storeys with a slab behind it.
The outline is still the map's, with a bend in W 30th that the record doesn't have. The Grand has columns and pediments on its lower floors, the Breslin a duller red, hotels about a third of their rooms lit after dark.
Fronts hidden by the block in between draw their far version (`../sight.ts`, a small change in `ExteriorHeroes.ts`): by count 66k triangles less on W 29th at Fifth, 0 to 15k elsewhere.
The two houses at Greeley Square's south end are gone from the rows. Boards, WebGL2: `board10_evening.jpg` (four hotels at 8:35 pm), `board11_bway29_west.jpg` (taken before the Kodger ad moved up 5 m and one shop bay was split).

**Dec 31.** Blocks 778 and 779 (W 28th to W 30th, Seventh to Eighth): 34 houses after building research 2 (`block778.ts`, `fronts778.ts`, `described.ts`), nine fur lofts with setbacks whose depth is mine, the synagogue and
the fire patrol house (`caps.ts`, not seen in the game yet). Martingale: two square roofs with stone gables. 1162, 1212, 1263, 1265 and 1271 Broadway after research 1's second reading. Board: `board12_fur_blocks.jpg`.
Wrong until the map changes: 4060, 4062, 4063 and 3948 stand where the 1980s photographs show parking lots or smaller houses.

**Dec 31, morning.** The Varelas loft is 2821, the Greeley Arcade Building, 127-133 W 30th (`loft2821.ts`): five bays instead of six and steps only beside the middle, because interiors' door and penthouse stand there. The cream corner at W 30th
and Seventh. Corner film (`tools/exteriors/walkpop.ts`): no hidden front shows or pops on two walks and one drive. Seventh at W 30th 341k -> 293k on High. Board: `board13_varelas_night.jpg`.
Open: car parks on 778/779 wait for engine's map; 112 W 28th and the corner of Sixth and W 28th likewise; frame time of the sight lines; the Martingale's roof over W 32nd not seen in a picture.
