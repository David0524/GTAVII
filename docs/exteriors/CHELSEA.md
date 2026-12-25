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

## Switches
- `pending.ts` MASSES_IN: on (engine 9.4.6 is in): 335 Eighth, 201-209 Seventh, 280-284, 306, 320 Eighth, 112-118 W 25th.
- `pennlow.ts` CINEMA_IN: off until engine's third batch (3171's outline without its canopy).
- `ninth.ts` NINTH_IN: off until 5617 is 22 m (engine 9.4.7): the Penny Lantern Diner. Its menu's place: DINER_MENU.
- To do with the third batch: 1629 (yellow brick) with its low front 6379, 920174 and 920175 (St. Columba's church and school).

## Already seen in the 1980s photographs (not evidence for 1974 by itself)
- 142-146 W 23rd (798/66): a parking lot between bare walls; the game has a two-storey stand-in.
- 108-110 W 24th (799/46): a parking lot; the game has a one-storey stand-in.
- 229-233 Seventh (799/3): a seven-storey concrete or metal grid of the 1950s or 60s; the game has an 11-storey loft.
- 254-262 W 23rd (772/74, 75): a brick house and a long gray four-storey row; the game has a one-storey stand-in and a cast-iron loft.
