# Chelsea: W 21st to W 27th, Sixth Avenue to the map's west edge (exteriors 7)

Branch `claude/exteriors-chelsea-74`, folder `src/world/exteriors/chelsea/`.

## Border (agreed in writing, 12-24)
| With | Line |
|---|---|
| exteriors 1 | Every house with a front on Sixth Avenue, both sides, W 21st to W 27th, with its side street fronts, is mine, and everything west. East of those houses is theirs up to z -351, 2395 (40 W 23rd) and 3905 (35 W 23rd) included. A wall at the seam belongs to the taller house. 732, 736 and 776 Sixth came to me; 56 W 23rd stays theirs unless it has a front on Sixth. |
| exteriors 3 | W 27th: north side theirs. South side west of Sixth mine, except 554, 3277, 3452, 2772 and 520, which they have built. |
| oversight | La Perla de Cantón, W 25th and Eighth, is mine: right after the Hotel Chelsea. |

## Order
1. W 23rd, Sixth to Eighth: blocks 772 and 798 (south), 799 and 773 (north). Records: mine, reviewed by building research 2. Hotel Chelsea first, then La Perla (block 774).
2. Seventh and Eighth Avenue corners (research 2 makes the records). 3. Sixth Avenue. 4. Side streets. 5. Ninth Avenue and the rim.

## Story places (narrative, 12-24)
| Place | Where | Needs |
|---|---|---|
| Hotel Chelsea | 222 W 23rd | real front, not entered |
| La Perla de Cantón | 288 Eighth Avenue (game 1933), east side, four houses south of W 25th; agreed with narrative 12-24. The NW corner is Penn South | 5 m wide, open window at counter height, five stools on the sidewalk, small red and green neon, no door. Send narrative and Food the middle stool's place and facing |
| Bodega La Esquina, Botánica San Lázaro, a DRUGS front | 286 to 304 Eighth Avenue | signs only |
| Penn South | W 26th and Eighth; W 27th south side, Eighth to Ninth | two homes entered; balconies, no fire escapes (narrative told 12-25) |
| The Daily Ticker | NE corner W 26th and Seventh | door on the street, entered |
| PRINTING / ICE · COAL | W 27th and Seventh / W 25th and Seventh | signs |
| Thom's Shoe Polish wall | W 25th and Sixth | bare side wall over an open lot |
| Lazlo's studio | W 22nd and Sixth | five flights, card at the buzzer |
| Penny Lantern Diner, funeral home | W 23rd and Ninth | signs |
| Doorman building | W 24th and Ninth | lobby door |
| Galloway Auto Exchange | SE corner W 25th and Ninth | used-car lot |
| Pennington General Hospital | W 26th and Ninth | entered; which lot? tell narrative |
| W 23rd and Eighth | corner | keep clear: food cart, subway stairs |
| Laundromat (card CHECK YOUR BAG BEFORE YOU LEAVE!!), bus stop | W 22nd and Ninth; W 23rd and Ninth | moved from Tenth Avenue, which is no longer used |

## Penn South (12-25)
Nine towers in `chelsea/penn.ts` (109, 2093, 1137, 2541, 3181, 551, 3180, 802, 1047), outlines and heights from the city's survey, the rest from the city's 1980s photographs of
[block 747](https://80snyc.bdon.org/photos/1/00747/0001.jpg), [749](https://80snyc.bdon.org/photos/1/00749/0001.jpg) and [751](https://80snyc.bdon.org/photos/1/00751/0001.jpg): brown brick, a pale line at every floor, balconies at the corners of the arms.
Assumed, not seen: which wall of an arm carries the balconies, the narrow windows between the wide ones, the lift houses. Not made: doors, the cinema (3171) and the low shops. 1648 and 2015 (W 28th to W 29th) are the same design but lie outside my area.

## Eighth Avenue's names (narrative, 12-25)
286 Last & Tongue, 288 La Perla, 290 Botánica San Lázaro, 292 Bottom Shelf Liquors (neon), 294 Bodega La Esquina, 300 DRUGS, 302 Two Slice Sal's, 304 Second Key Locksmith. No name of 1974 is known for these houses.
Bays for interiors: `chelsea_bays.json` (tools/exteriors/chelsea/bays.ts).

## Sixth Avenue at W 23rd (12-25)
`sixth.ts`: 1924, 3766, 2041, 3045, 1977, 1039, 1722. The McCreery corner (3862, east side, W 22nd to W 23rd): research 1 has two outlines in masses/824.json; that it still stood in summer 1974 is likely, not proven; no picture is clear enough, so it will be plain and marked as guessed.

## Eighth and Ninth, W 27th to W 30th, and W 23rd at Eighth (12-30)
`parcel.ts` is the parcel post building (4864). `avenues30.ts` after building research 2's sheet EIGHTH_NINTH_27_31.md: 383 to 393, 362 to 402 Eighth, 332 to 340 Ninth; `penn.ts` has the two towers 1648 and 2015 too. `w23eighth.ts`: 236 to 254 and 258 Eighth, 237 and 249 Eighth,
167, 148 and 119 W 23rd. Exteriors 2 keeps its 19 fronts between W 30th and W 31st, exteriors 3 the building site 340 Eighth (3054), exteriors 5 the houses 502 to 517 Ninth.
Not drawn yet: the church at W 28th and Ninth (4849 to 4852, the engine's own shape with its spire stands), 334 Ninth (1810, one floor since engine 2aa7139ba).

`w23rest.ts`: the rest of W 23rd, 312 to 368 and 130 to 134 on the south side, 165 to 115 on the north, with the church. Not drawn: 137-153 (its building opened in 1980; 1917 / 920173 should leave the map), the plain houses without a record,
and those too high on the map (LOWER_IN for 136-140; 124-128, 322-324, 336, 350-352, 204). 252 Seventh (the Veterans Administration, 5669 and 5663) is a guess but for outline, height and use: two photo sets of 1973 at NYU are still to be seen.

## Side streets (12-30)
`side.ts` builds 765 houses from one table, `side_houses.json`: W 20th to W 26th (the south side of W 20th without records), block 753 (W 29th north side, W 30th south side), W 23rd west of Ninth, and Seventh, Eighth, Ninth and Tenth Avenue (79, `ave`: shop at the foot, corner houses with their side street wall). `tools/exteriors/chelsea/side.py` and `../sidestreets/faces.ts` write
it from building research 2's records and the city data. Each row says what the record leaves open (`guess`). Three kinds: 588 from a record (B 125, C 461, D with a description 2); among them 17 whose height on the map does not fit the record, drawn with the record's wall on the map's height
(`storeys` in `guess`, list in chelsea_side_left.txt); and 177 without any usable record, a typical front of their height by research 1's TYPICAL_FRONTS.md (`guess: ["all"]`, conf D, `address` only the street). `s` in a row: bare side walls over lower neighbors, taken from the map alone. Not in it (`not` in tools/exteriors/sidestreets/chelsea.json): lots and houses that were not there in 1974, churches, the seminary, houses that wait for a new map.
The stoops stand up to 1.9 m on the walk. `stoops.ts` gives them to the physics (landing, ramp, cheek walls) and to the sim's walkers (circles); tests/stoops.test.ts walks the player up and down. To write the table again: `git fetch`, then the two commands at the head of `side.py`; do it after every new map.

## London Terrace (12-31)
`terrace.ts`, record 721 (B), sources at its head. 71 pieces of the map (`terrace_rings.json`, written by `tools/exteriors/chelsea/terrace.ts`), in eight groups. The plain arcade stands at the avenue ends and round their corners only; the five middle buildings on W 23rd have
a striped entrance part four floors high. Guessed: that windows stand in pairs, the bay the entrance is in, the porches on W 24th, all shops and awnings, the garden sides. Left out: the planted strip and low fence on W 23rd. Walls two pieces share are drawn by one or neither, and a piece on a lower roof
starts there: `solid` in the spec says between which heights the gap check has to find a closed wall (also in masses.ts and ninth22.ts).

## 163 to 169 W 23rd (12-31)
`w23n165.ts`, after Edmund V. Gillon's picture of 1973 (No. 56 on https://seeoldnyc.com/manhattan-1973-edmund-gillon/): the best evidence of the whole area, straight on. The map's house 1950 is No. 167, with the pointed roof. Colors partly guessed (the picture is black and white).

## Big buildings in many pieces (12-30)
`masses.ts`, outlines `mass_rings.json`: 275 Seventh (801, B), 233 W 24th (774/19, C), 360 W 22nd (745/2, C), Chelsea Houses, Elliott Houses, Chelsea Addition and the school at 281 Ninth (723, 724, C), the upper part of 252 Seventh (guess, D). One style a building; window widths, doors and ground floors are guessed.
Still old boxes on purpose: 160 (401-409 W 22nd), 1023 (342-350 Ninth), 2811, 2409 with 2408 (gas station), 323, 334, 595, 596, 1083, 1917, 2056, 3915, 3919 (lots in 1974 or not there): the map should drop or change them. Not drawn yet: the seminary's Gothic ranges (438, 4078, 1712: the map has the chapel tower's height over all of them), 896 and 3991, the church 1120 (city: 1975).

## Ninth Avenue at W 21st and two churches (12-30)
`ninth22.ts`: 183 to 189 Ninth (719, B; https://80snyc.bdon.org/photos/1/00719/0038.jpg, 0040, 0041), the seminary library 175 Ninth (718, B; …/00718/0001.jpg), the church 315 W 22nd (746, C; …/00746/0028.jpg), the chapel house 348 W 26th (749, C; …/00749/0069.jpg). The boarded shop of 189 is of the 1980s and is drawn open.

## The brick church at Ninth and W 28th (12-31)
`apostles.ts`: 298 Ninth (record 751, B for the shape, https://80snyc.bdon.org/photos/1/00751/0076.jpg) and the lone house 360 W 28th (C, 0075.jpg). Windows, brackets, doors and the spire's green metal are guessed. St. Peter's on the south side of W 20th (4853 to 4856) has no record yet and is not drawn.

## Names (12-30)
`names.ts` hangs narrative's boards from content/signs_chelsea.json (its copy here is narrative's file, change it there): by game id, wall and first bay. A house in that file carries no stock board.
Without names: 228 to 240 Seventh, 695, 711, 725 and 727 Sixth, the low row 6379, most of Eighth and Ninth from W 27th.

## Hotel Chelsea (12-30)
Canopy (dark and white stripes, scallops, poles in clusters) and porch columns (pale on dark pedestals) follow a black and white photograph of November 1983, https://www.flickr.com/photos/paulwrightuk/7865651030: the nearest evidence so far, nine years late.
The canopy's dark color is a guess. The sign's light on the brick are additive quads; no lamps are added (baked light may bake the sign itself; then they go).

## Switches
One switch: `parts.ts` BATCH3, off until the city data this branch holds is engine's map of December 30 with "Chelsea: ten houses give way…" (a8c5f39fe on claude/tenderloin-74-engine-qi54lt) or later. To turn it on, after that map is in:
1. set BATCH3 to true; 2. copy the table made for that map (tools/exteriors/chelsea/next/README.md), or write it again; 3. write `docs/exteriors/chelsea_bays.json` again (`tools/exteriors/chelsea/bays.ts`); 4. run areaOwners, heroShellLeft, heroCut, heroInstall, exteriorsClosed.
Tried on that data on 12-31: every Chelsea front passes; what failed there were tl fronts of exteriors 3 (3466, 3467, 3878, 3879, 3978 to 3980, 4059, 366), whose houses that map also changes.
It turns on `map66.ts` (204, 254, 265 to 269, 322-324, 336, 350-352 W 23rd, 229-233 and 232 to 236 Seventh, 139 to 145 W 22nd), St. Columba's church and school, 1629 with 6379, the Penny Lantern (5617), the cinema (3171), 397 to 401 Eighth with 302 W 30th, 352 Ninth,
the low row at 258-278 Eighth, 136-140 W 23rd, and gives 250-252 and 256-262 W 23rd and the seminary library their new ids.
- `pending.ts` MASSES_IN: on. The Penny Lantern's menu has its place in DINER_MENU (`ninth.ts`).

## Already seen in the 1980s photographs (not evidence for 1974 by itself)
- 142-146 W 23rd (798/66): a parking lot between bare walls; the game has a two-storey stand-in.
- 108-110 W 24th (799/46): a parking lot; the game has a one-storey stand-in.
- 229-233 Seventh (799/3): a seven-storey concrete or metal grid of the 1950s or 60s; the game has an 11-storey loft.
- 254-262 W 23rd (772/74, 75): a brick house and a long gray four-storey row; the game has a one-storey stand-in and a cast-iron loft.
