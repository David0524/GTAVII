# Scorecard

**Build: `claude/integration-74` at e6944e2c** (light step with night lift and bloom), `?look=hdr&gi=1`, High, WebGL2, all 24 spots, 24 December 2026.
Before: 20190963, same spots. The bar and the six checks are in `docs/briefs/PHOTOREAL_STANDARD.md` on `claude/awesome-keller-i9tmmu`.

**By spot, out of 24: 0 pass, 13 partly, 11 fail, 0 not judged.** By kind of thing, out of 20: 0 pass, 8 partly, 11 fail, 1 not judged (before: 0, 5, 14, 1).
The two counts differ because one picture shows many kinds of things.

- Checks 5 (motion) and 6 (budget) are not judged for any kind: no film exists, and this machine can't measure frame time. No kind can
  pass until they are. Integration measured Low about 23% slower than 9.4 on the step before this one, so this build is for pictures only.
- WebGPU: the light matched WebGL2 at five spots on the earlier trial. Ultra: not looked at.
- **partly**: right path, named faults open. **fail**: would be spotted at once as computer-made.

Pictures: [spots 1 to 12](spots_e6944e2c_1.jpg), [spots 13 to 24](spots_e6944e2c_2.jpg), [close crops](spots_e6944e2c_close.jpg).

## By spot

| Spot | Verdict | Why |
|---|---|---|
| street_noon | **partly** | light right; woven sidewalk, blurred glass |
| shops_noon | **fail** | shop hidden by its glass, sheet of hair, skin-tight suit |
| wall_close | **fail** | brown blocks over every shop window |
| ground_close | **partly** | truck cab and the man convince; sidewalk does not |
| taxi_shade | **partly** | shade right; paint too even |
| props_close | **fail** | rust confetti, packed crowd, sheet of hair |
| face_shade | **fail** | face and collar |
| park_noon | **partly** | trunks and light good; shade too dark |
| diner_day | **fail** | one tile everywhere, one person |
| herald_noon | **partly** | street and light good; opaque car windows |
| avenue_noon | **partly** | depth good; hair and glass in front |
| rain_night | **partly** | best of the set; lamp glare, plain car fronts |
| shops_night | **partly** | neon and sidewalk good; empty shop |
| park_night | **fail** | black ground |
| bar_night | **fail** | glowing red brick, slab tables |
| truck_golden | **partly** | low sun good, too little gold; molded car |
| flatiron_golden | **partly** | building good; flat walls |
| face_sun | **fail** | helmet hair, plastic skin |
| pair | **fail** | dark face sinks into shade, clothes |
| car_sun | **partly** | the sedan; simple road |
| horse | **fail** | clay coat |
| crowd | **fail** | faces, clothes, crouching woman |
| street_rain | **partly** | wet street good; dotted reflections |
| dusk | **partly** | sky and windows good; molded cars |

## By kind of thing

| Kind | Verdict | Before | Four lights | Three distances | Beside a photo | Picture | What gives it away now | Modern photo for comparison |
|---|---|---|---|---|---|---|---|---|
| Light | **partly** | fail | partly | yes | partly | street_noon, face_shade, park_night | noon now 14 to 20% median, as in photographs; too little gold at 19:15, tree shade half as bright as it should be, park black at night | yes; none for golden hour or a park at night |
| Weather, haze | **partly** | fail | partly | partly | ? | street_rain, rain_night | rain convinces by day and night; dotted window reflections in the wet road | night rain only |
| Buildings | **partly** | partly | partly | partly | partly | herald_noon, avenue_noon | flat upper walls, the same blank windows | yes |
| Street, sidewalk | **fail** | fail | partly | fail | fail | shops_noon | woven, identical slabs. Fixed in later builds (streets' new ground); scored at the next set | wet only |
| Trees, park | **partly** | partly | partly | partly | partly | park_noon | good trunks and light through leaves; crowns still a little cut-out, black at night | yes, spring |
| Faces | **fail** | fail | partly | fail | fail | face_shade, face_sun | smooth heads, dull eyes, orange-brown dark skin. The man in ground_close is the best passer-by so far | two portraits |
| Clothes | **fail** | fail | partly | fail | fail | crowd, ground_close | tight as paint, torn hem and collar edges, no folds | yes |
| Hair | **fail** | fail | partly | fail | fail | face_sun, props_close | helmet of patches; long hair as one flat sheet | yes |
| Crowd | **fail** | fail | partly | partly | fail | props_close, crowd | packed at the newsstand, empty blocks elsewhere, a woman crouched on the sidewalk for no reason | few people only |
| Taxi | **partly** | partly | partly | partly | ? | taxi_shade | paint too even, chrome like dull plastic | no |
| Parked and ordinary cars | **partly** | partly | partly | partly | partly | car_sun | the light blue sedan is the best object in the set; no sharp reflections along the flank | yes, two |
| Traffic cars | **fail** | fail | partly | fail | fail | herald_noon | windows are opaque gray panels, bodies without seams | yes, two |
| Trucks | **partly** | fail | partly | partly | ? | ground_close | cab close up now reads as metal and rubber; box bodies very plain | no |
| Shop windows | **fail** | fail | partly | fail | fail | wall_close, shops_noon | blurred brown blocks lie over the goods; good at night | yes |
| Rooms | **fail** | fail | ? | fail | fail | bar_night, diner_day | glowing red brick three times too large, slab tables, one person; each room in one light only | yes, two |
| Props | **fail** | fail | partly | fail | ? | props_close | the same rust confetti on everything | hydrant only |
| Signs | **partly** | partly | partly | partly | partly | shops_night | neon now has a believable, tight glow; painted signs too clean | yes |
| Animals | **fail** | fail | ? | ? | ? | horse | the horse's coat shines like clay and its tail is a black strip; no other animal is drawn | no |
| Effects (steam) | **fail** | fail | partly | partly | ? | street_noon | starts as a solid plug in the road | no |
| Movement | **?** | ? | ? | ? | ? | none | no film yet, four are asked for | footage list by the movement chat |

## Newer work seen only outside this build

- Faces of the leads (board F4): Nick and Carl direction passes, Teddy back. Hair (board H2b): four of six direction passes, Ostrow and Mayhew back.
- Integration 867c1bf6: the new ground removes the woven sidewalk, but the sun shines through the buildings on W 23rd
  ([picture](crops/16_sun_through_buildings.jpg)).

Period references in the repository (`references/catalog.json`, 286 pictures) settle what was there, never how it looks. Nothing in it is
tagged for clothes, hair, trees, animals or trucks.
