# Scorecard

**Build: `claude/integration-74` at 4043e00dc plus `patches/light.patch`**, `?look=hdr&gi=1`, High, WebGL2, all 24 spots, 24 December 2026.
Before: e6944e2c, same spots. The bar and the six checks are in `docs/briefs/PHOTOREAL_STANDARD.md` on `claude/awesome-keller-i9tmmu`.

**By spot, out of 24: 0 pass, 18 partly, 6 fail, 0 not judged** (before: 0, 13, 11, 0).
**By kind of thing, out of 20: 0 pass, 12 partly, 7 fail, 1 not judged** (before: 0, 8, 11, 1).
The two counts differ because one picture shows many kinds of things.

- Closest to a pass: shops_night, shops_noon, park_noon. What fails: people, rooms, traffic cars, the horse.
- Checks 5 (motion) and 6 (budget) are not judged for any kind, so no kind can pass yet. The movement chat's step sheet looks right in stills; it is not in this build.
- WebGPU: one frame, street_noon, on the build before this one. Ultra, Medium and Low: not looked at.
- **partly**: right path, named faults open. **fail**: would be spotted at once as computer-made.

Pictures: [spots 1 to 12](spots_4043e00dc_1.jpg), [spots 13 to 24](spots_4043e00dc_2.jpg), [the five worst giveaways](worst_five.jpg).

## By spot

| Spot | Verdict | Why |
|---|---|---|
| street_noon | **partly** | light, sky, sidewalk right; one front repeated, plain cloth |
| shops_noon | **partly** | closest to a pass by day: ground, trash can, goods behind the glass; window walls stamped out |
| wall_close | **partly** | goods can be seen now; open doors stand in front of the glass, in no opening |
| ground_close | **partly** | sidewalk, curb, truck cab good; the man in front has a slab of beard and a plaster suit |
| taxi_shade | **partly** | shade right; taxi paint like cardboard, bus windows blind |
| props_close | **partly** | rust confetti gone, mailbox good; all magazines show the same black egg |
| face_shade | **fail** | eyes without light, face like putty, puffed sleeves |
| park_noon | **partly** | close to a pass: trunks, leaves, paving; crowns still a little cut-out |
| diner_day | **fail** | a hall with bare walls, two guests, nothing on the tables |
| herald_noon | **partly** | street good; car glass is a flat gray sheet |
| avenue_noon | **partly** | depth and trees good; people in one tight knot, single-color clothes |
| rain_night | **partly** | dark and wet, windows good; lamp streak like chalk, plain cars |
| shops_night | **partly** | the best of the set: neon, sidewalk, depth; cars and one walker plain |
| park_night | **partly** | no longer black, lit city behind; one lamp lights almost nothing |
| bar_night | **fail** | bricks too large, gray runner, blank white tables and bottles |
| truck_golden | **partly** | light like life; tail lamps are flat red bars |
| flatiron_golden | **partly** | sky and distance good; the big wall is one stamp repeated |
| face_sun | **fail** | hair in torn patches, blouse and trousers as painted shells |
| pair | **fail** | dark face black in shade, both dressed in single-piece shells |
| car_sun | **partly** | the sedan holds; crossing walkers stiff in cloth |
| horse | **fail** | gray body like frosted glass, black strip of a tail |
| crowd | **partly** | sidewalk and light good, two women believable at 6 m; a door stands loose before the window, bus windows flat |
| street_rain | **partly** | wet road convincing, clouds hold; clothes without folds |
| dusk | **partly** | sky and windows good; a blank beige panel fills a car window |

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
| Movement | **?** | ? | ? | ? | ? | none | no film yet, four are asked for | footage list by the movement chat |

## Newer work seen only outside this build

- Faces of the leads (board F4): Nick and Carl direction passes, Teddy back. Hair (board H2b): four of six direction passes, Ostrow and Mayhew back.
- Integration 867c1bf6: the new ground removes the woven sidewalk, but the sun shines through the buildings on W 23rd
  ([picture](crops/16_sun_through_buildings.jpg)).

Period references in the repository (`references/catalog.json`, 286 pictures) settle what was there, never how it looks. Nothing in it is
tagged for clothes, hair, trees, animals or trucks.
