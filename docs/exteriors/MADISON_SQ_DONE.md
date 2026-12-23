# Madison Square: the finish line

Done means every line below is true **in one engine build, on High and Ultra**, and then the eight views are shot for the user.
Kept by exteriors. Last judged 2026-12-23 from a survey on High (`tools/exteriors/survey.ts`, `?look=hdr`, 1280x720, WebGL2 on
SwiftShader, engine 1ac82792 plus exteriors' unmerged patches). Nothing here has been judged on WebGPU, and Ultra was not in this survey.

States: **done** = seen in-game and passed by oversight · **seen** = seen in-game, not passed yet · **open**

## The three weakest things today

1. **Shade is too dark.** At noon the fronts that face north (the W 23rd row, 186 Fifth) sink to near-black and lose their
   brick and paint; there is no light bounced off the sunlit side of the street. Everything else on the block is judged through
   this. Baked lighting, then a second look at my paint values.
2. **There is no wet street.** `weather=rain` at 18:00 gives a grey sky over a bone-dry road: no rain, puddles or reflections.
   One of the eight views can't be shot at all.
3. **Behind the first row the city is still generic shells.** Flat walls with black rectangles for windows close every long
   view, and the biggest unfinished thing on the block itself (2814 / 2815, E 23rd St) is a stand-in building on what was an empty lot.

## Building fronts and shops

| Item | State | Owner |
|---|---|---|
| Flatiron, 186 Fifth, 200 Fifth, 1107 Broadway, 12 W 23rd | seen | exteriors |
| The other 29 fronts, from the row kit (`shots/exteriors/survey/rows_noon.jpg`) | seen, needs engine's merge of `docs/patches` | exteriors, engine |
| 2814 / 2815: the 1966 fire site, an empty lot in 1974 | open: oversight to decide, then engine (shell, collision) and interiors (units) | oversight |
| Live shops at 200 Fifth (beauty, pawn, bodega) | passed, on two conditions: the bodega's black surround, and a re-shoot on `?look=hdr` | exteriors, interiors |
| Rooms behind the new fronts | open: Nos. 14 to 22 W 23rd first (`docs/exteriors/row_bays.json`) | interiors |
| White and black slivers under 200 Fifth's shopfronts on 23rd St | open: first fix failed, tracing the mesh | exteriors |
| No blank sign panels | done: all 6,582 planned signs are lettered | exteriors |
| No white speckle | seen: gone from the piers, a few bright dots left on two sills | exteriors |
| No pavement in shops | seen | engine |
| Shop light on the sidewalk: falls off, follows the bays, mullion shadows | open: a hard-edged strip today; ask baked lighting first | baked lighting, exteriors |
| A mid-distance version of the new fronts for Ultra | open | exteriors, engine |

## Light and sky

| Item | State | Owner |
|---|---|---|
| Baked lighting (bounce, contact shadows) | open | baked lighting |
| Neutral HDR look as the default | open: behind `?look=hdr` | engine |
| Night: neon, lit windows, street lamps | seen: strong at the shops; street lamps still barely touch the fronts (request 11b) | engine |
| Rain, wet asphalt, reflections | open | engine |

## Park, people, traffic, street

| Item | State | Owner |
|---|---|---|
| Plane trees | seen: trunks and leaves hold up close | vegetation |
| Lawn | seen: too saturated a green beside everything else, and it ends in a hard edge at the path | vegetation |
| People at every distance | seen: good mid-distance; they cross in one packed column while some sidewalks stand empty | characters, crowd |
| Cars, trucks, the taxi | seen: vans and box trucks are plain white boxes; no close taxi shot yet | vehicles |
| Newsstand, meters, mailbox, hydrant, phones | seen | exteriors |
| Trash with variety: cans, boxes, tied newspapers | open | exteriors |
| Subway stairs | seen | exteriors |
| PERF's desktop gate, on this block, with everything above in | open | PERF |

## The eight views

Every camera stands on a sidewalk, a crossing or a path. The sim runs; nothing is hidden or moved but the HUD.

| View | Where (x, z) | Ready? |
|---|---|---|
| Flatiron prow at golden hour | 8, -62, 19:20 | nearly |
| 23rd St shops at night with neon | -90, -41.8, 21:50 | nearly: the light strip on the sidewalk |
| Wet street after rain | -22, -33, 18:00 rain | no: no wet street exists |
| Under the plane trees at noon | 62, -92, 12:00 | nearly: the lawn |
| A doorway looking out | not placed | no |
| A taxi at the curb | -58, -20.5 | no: no taxi came; needs a spot by a taxi stand |
| A busy sidewalk at eye level | -27, 48 (Fifth Ave north) works better than -52, -42.5 | nearly |
| A wide skyline | -16, -135, 19:20 | nearly |
