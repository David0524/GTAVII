# Scorecard

## Newest set: exteriors 1's build d07ce9d4f (on integration c96fa64fc) plus headlight-pools and low-contact

High, WebGL2, all 24 spots, taken 25 December, judged 30 December 2026. **By spot: 0 pass, 18 partly, 6 fail, 0 not judged.** No verdict changed; the six fails are the same: face_shade, face_sun, pair (faces, hair, clothes), diner_day, bar_night, horse.
Pictures: [1](spots_d07ce9d4f_1.jpg), [2](spots_d07ce9d4f_2.jpg). What moved inside "partly":

- **Better.** The Flatiron has its bays, tall arches and deep cornice. Shop fronts have different colors, frames and bases, so the row under 200 Fifth no longer looks stamped (street_noon, taxi_shade, props_close). 1107 Broadway is pale, with its footbridge. New York Life
  has its pyramid. The newsstand has real-looking covers. The loose door in wall_close now stands in a wall of glass, but the neon in the window is still a squiggle.
- **Still wrong, houses first.** (1) The south side of W 23rd is brown brick with fire escapes where the records say light painted fronts. (2) 186 and 200 Fifth not yet from the records in this build (they are in dad6779a6, judged separately). (3) The Flatiron is one neutral gray (82, 82, 82) in shade: the record says
  limestone below and buff brick and terracotta above, so it should be warmer than the sky's light around it. (4) W 28th still raw brown and red.
- **Then light and surface.** (5) People in the diner are black cutouts in a bright white room (diner_day): they do not get the room's light. (6) Seated guests sink into the stools; crowd's fix is on claude/crowd-74 and in no joined build yet. (7) Shop paint in full blue and red without wear or fading
  (avenue_noon, shops_noon). (8) Limestone joints are as dark at noon as in shade: a drawn grid (street_noon, props_close). (9) Sidewalk slabs in sun nearly all one white with evenly scattered dots.

**Rooms on crowd's branch, 36cc40aeb (30 December):** [before above, now below](rooms_seats.jpg). Guests sit on the stools, forearm on the counter; people take the room's light; both rooms are lower, furnished and used (coats, plant, bottles with labels, menus). diner_day and bar_night go from fail to
**partly** there. Seats: closed, once this branch is joined. Left: the wall over the booths is one bare yellow plane, white-tiled part too even; a guest's sweater without seams; bar tables empty.

**Is noon flat because of the tone curve? No (30 December).** Raised the contrast of two finished noon pictures by 15 and 30%: a touch crisper, not less flat. What is missing is in the surfaces: asphalt without anything between half a meter and three meters in size, glass without the street in it. No global change.

**Movement (30 December):** from "not judged" to partly, see the table below. Judged as rows of still frames; rhythm not judged.

## The set before

**Build: `claude/integration-74` at 044040817 plus `patches/low-cloud`, `dark-values`, `medium-shadows` and `headlight-pools`**, High, WebGL2, all 24 spots, 25 December 2026.
Before: 4043e00dc plus the light patch, 24 December. The bar and the six checks are in `docs/briefs/PHOTOREAL_STANDARD.md` on `claude/awesome-keller-i9tmmu`.
Photographs beside each view, with lists: `docs/research/buildings/LOOK_PHOTOS.md` on `claude/building-research-74-west`.

**By spot, out of 24: 0 pass, 18 partly, 6 fail, 0 not judged** (before: 0, 18, 6, 0). No spot changed its verdict. What got better is inside "partly": things stand on the ground, dark places are readable, cars no longer bleach under cloud.
**By kind of thing, out of 20: 0 pass, 12 partly, 7 fail, 1 not judged** (before: 0, 12, 7, 1).

- **Nearest to a pass: Fifth and W 23rd from the crossing, dusk and night** (`jam_dusk`, `jam_night`; found on 25 December, not one of the 24). Three worst giveaways: the empty white corner shop (interiors),
  the flat arched window and the row of identical fronts (exteriors 1), headlamps weaker than a shop sign (vehicles). Of the 24: shops_night, then shops_noon and park_noon.
- What fails is the same six: faces and clothes close up (3 spots), two rooms, the horse. New faces, clothes and rooms exist but are not in this build.
- Checks 5 (motion) and 6 (budget) are not judged for any kind, so no kind can pass yet.
- Also looked at, a few pictures each: Low (cloud, sun, dusk, rain, night) and Medium (cloud, noon, 19:10). WebGPU: one frame on an earlier build. Ultra: not looked at.
- **partly**: right path, named faults open. **fail**: would be spotted at once as computer-made.

Pictures: [spots 1 to 12](spots_044040817_1.jpg), [spots 13 to 24](spots_044040817_2.jpg).

## By spot

| Spot | Verdict | Why |
|---|---|---|
| street_noon | **partly** | light, road, sidewalk right; one front repeated; a bald head with hollow glasses close by |
| shops_noon | **partly** | trash can and shop bases now stand on the ground; one empty window wall repeated, glass too clean |
| wall_close | **partly** | neon in the windows is a squiggle, a loose door stands before the glass |
| ground_close | **partly** | sidewalk, curb, shadow under trucks good; red truck cab plain, twice the same beside each other |
| taxi_shade | **partly** | shade and ground right; taxi paint still like cardboard, no street in it |
| props_close | **partly** | mailbox good, people cast shadows; every magazine shows the same oval |
| face_shade | **fail** | eyes without light, putty skin, puffed sleeves, suit without seams |
| park_noon | **partly** | close: trunks, paving, light spots; leaves are one middle green, none lit from behind |
| diner_day | **fail** | a high bare hall, lit evenly; guests sat too low (fixed by crowd, not in this build) |
| herald_noon | **partly** | varied fronts at last, fire escapes good; windshields flat gray, brass knobs float beside a door |
| avenue_noon | **partly** | depth and trees good; people in one knot, shirts all in one plain color |
| rain_night | **partly** | wet road and dark street convincing; a green-white glow on a bus, lamp streak like chalk |
| shops_night | **partly** | neon, sidewalk light, depth; all shops open in the same warm white |
| park_night | **partly** | dark as it should be and readable since the lift; foreground empty |
| bar_night | **fail** | blank white tables and bottles, gray runner, bricks too large, lamps too dim |
| truck_golden | **partly** | the best light of the set; near car a plain model with flat red tail lamps, sunlit wall without joints |
| flatiron_golden | **partly** | sky and distance good; the long wall is still one stamp |
| face_sun | **fail** | hair in patches, dots lie flat on a shell, trousers and blouse in one |
| pair | **fail** | both dressed in shells; faces readable in shade now, still without shine |
| car_sun | **partly** | sedan stands on its shadow, holds at 4 m; paint without a clear reflection |
| horse | **fail** | gray body with a glow at the rim, black strip of a tail |
| crowd | **partly** | spacing better, light good; door stands open into nothing, same shirt cut on all |
| street_rain | **partly** | wet road, haze and clouds good; no umbrellas, dry clothes |
| dusk | **partly** | sky and windows good; near taxi roof lit like a lamp shade, car interiors blank |

## By kind of thing

| Kind | Verdict | Before | Four lights | Three distances | Beside a photo | Picture | What gives it away now | Modern photo for comparison |
|---|---|---|---|---|---|---|---|---|
| Light | **partly** | partly | yes | yes | partly | street_noon, truck_golden, shops_night | noon, evening, dusk and night hold beside photographs; not seen in motion or on Ultra; dark skin in shade still too dark | yes; none for golden hour or a park at night |
| Weather, haze | **partly** | partly | partly | partly | ? | street_rain, rain_night | clear air at last, rain keeps its clouds; lamp streaks on wet ground look like chalk | night rain only |
| Buildings | **partly** | partly | partly | partly | partly | flatiron_golden, shops_noon | above the shops one window is stamped out by the hundred, no relief in shade | yes |
| Street, sidewalk | **partly** | fail | yes | partly | partly | ground_close, shops_noon | slabs, curb, cracks believable; dark spots too evenly scattered, too little litter and wear at doors | wet only |
| Trees, park | **partly** | partly | partly | yes | partly | park_noon, face_sun | close to a pass by day; leaf edges a little cut-out | yes, spring |
| Faces | **fail** | fail | partly | fail | fail | face_shade, pair | putty skin, eyes without light in shade, dark skin nearly black | two portraits |
| Clothes | **fail** | fail | partly | fail | fail | face_sun, pair, ground_close | shells without folds, seams or layers; blouse and trousers in one piece | yes |
| Hair | **fail** | fail | partly | fail | fail | face_sun, ground_close | torn patches on the head, beard as a slab; leads have better hair already | yes |
| Crowd | **fail** | fail | partly | partly | fail | avenue_noon, street_noon | tight knots beside empty sidewalk, plain single colors | few people only |
| Taxi | **partly** | partly | partly | partly | ? | taxi_shade | paint like cardboard, no reflections along the side | no |
| Parked and ordinary cars | **partly** | partly | partly | partly | partly | car_sun, truck_golden, herald_noon | sedan good; flat gray glass and flat red tail lamps on the others | yes, two |
| Traffic cars | **fail** | fail | partly | fail | fail | herald_noon, dusk | glass without depth, no seams | yes, two |
| Trucks | **partly** | partly | partly | partly | ? | ground_close | cab good, boxes plain | no |
| Shop windows | **partly** | fail | partly | partly | partly | shops_noon, shops_night | goods can be seen by day and night; the frame around them is the same everywhere | yes |
| Rooms | **fail** | fail | ? | fail | fail | diner_day, bar_night | big, clean, empty boxes | yes, two |
| Props | **partly** | fail | partly | partly | ? | shops_noon, props_close | trash can, mailbox, boxes good; the magazines are fake | hydrant only |
| Signs | **partly** | partly | partly | partly | partly | shops_night | neon good; painted signs too clean | yes |
| Animals | **fail** | fail | ? | ? | ? | horse | horse like frosted glass; pigeons are there now, not judged close up | no |
| Effects (steam) | **partly** | fail | partly | partly | ? | street_noon, street_rain | comes from a proper orange pipe now; a little too even | no |
| Movement | **partly** | ? | yes | partly | not done | films in shots/movement on claude/movement-74 (judged from frames, 30 December) | arms held away from the body with hardly any swing, seen from the front; a left hand frozen on the plate; people hold still 2.5 s after a shot. Walks from the side, stops, turns and the sip are good | footage list by the movement chat |

## Two questions that were open

- **Shade under people:** it was there and too weak to see. Reshaped (patches/low-cloud), people now stand on the ground in shade, under cloud, and on Low and Medium in the sun too.
- **Reflections:** shop glass mirrors made-up blocks, the same everywhere; cars mirror the street's walls without windows. Good enough at 20 m, a giveaway at 5 m. The price for real street pictures is in
  `docs/perf/STREET_PANORAMAS.md` (15X): cheap, but only once the light no longer changes. Wet ground passes in still pictures; with a moving camera it is not judged.

## Newer work seen only outside this build

- Faces of the leads (board F4): Nick and Carl direction passes, Teddy back. Hair (board H2b): four of six direction passes, Ostrow and Mayhew back.
- Integration 867c1bf6: the new ground removes the woven sidewalk, but the sun shines through the buildings on W 23rd
  ([picture](crops/16_sun_through_buildings.jpg)).

Period references in the repository (`references/catalog.json`, 286 pictures) settle what was there, never how it looks. Nothing in it is
tagged for clothes, hair, trees, animals or trucks.
