# Madison Square: the finish line

Done means every line below is true **in one engine build, on High and Ultra**, and then the eight views are shot for the user.
Kept by exteriors. Last judged 2026-12-23 from a survey on High (`tools/exteriors/survey.ts`, `?look=hdr`, 1280x720, WebGL2 on
SwiftShader, engine 1ac82792 plus exteriors' unmerged patches). Nothing here has been judged on WebGPU, and Ultra was not in this survey.

States: **done** = seen in-game and passed by oversight · **seen** = seen in-game, not passed yet · **open**

## The three weakest things today

1. **The block is dim at noon.** With facade paint at real reflectance (passed), sunlit limestone is still mid-grey where it should be near
   white. That is exposure and sky light: engine and baked lighting have it.
2. **There is no wet street** in engine's build: `weather=rain` gives a grey sky over a dry road. The weather chat has started it.
3. **No taxi at the curb yet.** Traffic's cabs now pull in properly on their branch; the picture waits for both branches in one build.

## Building fronts and shops

| Item | State | Owner |
|---|---|---|
| Flatiron, 186 Fifth, 200 Fifth, 1107 Broadway, 12 W 23rd | seen | exteriors |
| The Flatiron's color (`survey/flatiron_color.jpg`): cream terracotta beside its limestone, both red/blue 1.29 on screen | seen | exteriors |
| No sky or sun through a facade | done in the model, tested (`tests/exteriorsClosed.test.ts`); the fix for 9.4 is `docs/patches/facade_gaps_9_4.patch` | engine to merge |
| The other 29 fronts, from the row kit (`survey/row_w23.jpg`, `lofts.jpg`) | design and materials passed; waits for engine's merge (`docs/patches/exteriors_heroes.patch`) | engine |
| 2814: the 1966 fire site as a vacant lot (`survey/lot2814.jpg`) | seen; interiors removes eight old shops whose signs still float there, engine later moves the collision to the fence | interiors, engine |
| Live shops at 200 Fifth (`live/live_shops_hdr.jpg`) | passed; the black surround is gone, rooms switched on in the hand-over | engine to merge |
| Rooms behind the new fronts | open: Nos. 14 to 22 W 23rd first (`docs/exteriors/row_bays.json`) | interiors |
| White and black slivers under 200 Fifth's shopfronts | done: each doorstep sits at its own shop's floor | exteriors |
| No blank sign panels | done: all 6,582 planned signs are lettered | exteriors |
| No white speckle | seen: gone from the piers, a few bright dots left on two sills | exteriors |
| No pavement in shops | seen | engine |
| Shop light on the sidewalk (`survey/shoplight.jpg`) | seen: one soft pool per window, mullion shadows, follows the slope | exteriors |
| Lit windows at night: varied, no glow on the wall (`survey/night_186fifth.jpg`) | seen | exteriors |
| Distance versions of the fronts (`survey/ultra_swap.jpg`) | seen: full detail under 45 m, High's version to 110 m, flat windows beyond; 333 k to 485 k triangles a view on Ultra with 54 fronts, 878 k without | engine to merge |
| The streets behind (`survey/streets_behind.jpg`) | seen: 25 more fronts from the row kit | engine to merge |
| Lot-line walls over the low roofs, with old painted signs (`survey/lot_walls.jpg`) | seen | exteriors |
| Met Life's tower and blocks, 41 Madison (`survey/met_life.jpg`) | seen; the clock's hands don't move (always ten past ten) | exteriors |

## Light and sky

| Item | State | Owner |
|---|---|---|
| Baked lighting (bounce, contact shadows) | open | baked lighting |
| Neutral HDR look as the default | open: behind `?look=hdr` | engine |
| Night: neon, lit windows, street lamps | seen: strong at the shops; street lamps still barely touch the fronts (request 11b) | engine |
| Rain, wet asphalt, reflections | open | weather |

## Park, people, traffic, street

| Item | State | Owner |
|---|---|---|
| Plane trees | seen: trunks and leaves hold up close | vegetation |
| Lawn | seen: too saturated a green beside everything else, and it ends in a hard edge at the path | vegetation |
| People at every distance | seen: good mid-distance; they cross in one packed column while some sidewalks stand empty | characters, crowd |
| Cars, trucks, the taxi | seen: vans and box trucks are plain white boxes; no close taxi shot yet | vehicles |
| Newsstand, meters, mailbox, hydrant, phones | seen | exteriors |
| Trash with variety: cans, bags, boxes, crates, tied newspapers | seen: 343 pieces the game itself places, none within about 4 m of a crossing (the trash on boards before 2026-12-23 was put there by the board tool) | exteriors, engine to merge |
| Subway stairs | seen | exteriors |
| PERF's desktop gate, on this block, with everything above in | open | PERF |

## The eight views

Every camera stands on a sidewalk, a crossing or a path. The sim runs; nothing is hidden or moved but the HUD.

| View | Where (x, z) | Ready? |
|---|---|---|
| Flatiron prow at golden hour | 8, -62, 19:20 | nearly |
| 23rd St shops at night with neon | -90, -41.8, 21:50 | ready to judge |
| Wet street after rain | -22, -33, 18:00 rain | no: no wet street exists |
| Under the plane trees at noon | 62, -92, 12:00 | nearly: the lawn |
| A doorway looking out | -79.0, -13.2, from No. 14 W 23rd's shop, 12:00 | camera placed; waits for the merge |
| A taxi at the curb | -58, -20.5 | no: no taxi came; needs a spot by a taxi stand |
| A busy sidewalk at eye level | -27, 48 (Fifth Ave north) works better than -52, -42.5 | nearly |
| A wide skyline | -16, -135, 19:20 | nearly |
