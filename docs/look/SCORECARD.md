# Scorecard

Build: `claude/integration-74` at 20190963, High, WebGL2, 24 December 2026. The bar and the six checks are in
`docs/briefs/PHOTOREAL_STANDARD.md` on `claude/awesome-keller-i9tmmu`. Pictures are named after the spots in `tools/look/spots.ts`.

**Nothing passes yet.** Checks 5 (motion) and 6 (budget) are not judged for any kind: no film has been made, and this machine
can't measure frame time. A kind can't pass until they are.

- **1 real pictures:** yes for everything listed with a picture; WebGPU compared at one spot only, Ultra not at all.
- **yes / partly / fail / ?** (not judged). "Modern photo" says whether I have a comparable one to judge light and material.

| Kind | 2 four lights | 3 distances | 4 beside a photo | Verdict | Picture | Modern photo | Where it differs |
|---|---|---|---|---|---|---|---|
| Light | fail | partly | fail | **fail** | taxi_shade | yes | shade 20 times darker than sun on screen; median 5% against 19 to 20% |
| Weather, haze | partly | partly | ? | **fail** | flatiron_golden, street_rain | night rain only | gray veil at golden hour; dotted wet reflections |
| Buildings | partly | partly | partly | **partly** | street_noon | yes | right shapes and variety; flat upper walls, blank windows |
| Street, sidewalk | fail | partly | fail | **fail** | street_noon | no close-up | woven look, identical slabs; replacement not judged |
| Trees, park | fail | partly | ? | **partly** | park_noon, park_night | no | good trunks and shadows; large dark leaves; black at night |
| Faces | fail | fail | fail | **fail** | face_shade (trial) | yes, two portraits | one passer-by from the front: smooth head, painted brows, dull eyes; no features in shade before the light fix |
| Clothes | fail | fail | fail | **fail** | ground_close, pair | yes | skin-tight, no folds or thickness |
| Hair | partly | fail | fail | **fail** | face_sun, props_close | yes | one-piece shell, hard edge |
| Crowd | partly | fail | fail | **fail** | props_close, crowd | yes | twins, knots, thin streets |
| Taxi | partly | partly | ? | **partly** | taxi_shade | no taxi | convincing shape; flat paint, dull chrome |
| Parked and ordinary cars | partly | partly | partly | **partly** | car_sun | yes | sedan close up holds; no sharp reflections |
| Traffic cars | partly | fail | fail | **fail** | truck_golden | yes | opaque glass, molded body |
| Trucks | partly | fail | ? | **fail** | street_noon | no | box cab |
| Shop windows | partly | fail | fail | **fail** | street_noon, shops_noon | yes | blurred reflections hide the goods; best at night |
| Rooms | ? | ? | fail | **fail** | bar_night, diner_day | yes | boxes, wrong brick size, empty; each room seen in one light only |
| Props | partly | fail | ? | **fail** | props_close | no | the same rust everywhere |
| Signs | partly | partly | partly | **partly** | street_noon, shops_night | yes | believable neon and lettering; too clean and even |
| Animals | ? | ? | ? | **fail** | horse | no | the horse has a good outline, seen only from behind in shade; no other animal is drawn |
| Effects (steam) | partly | partly | ? | **fail** | street_noon | no | solid plug at the base |
| Movement | ? | ? | ? | **?** | none | no | needs film |

Period references in the repository (`references/catalog.json`, 286 pictures) cover streets, shops, rooms and cars for content.
Nothing in it is tagged for clothes, hair, trees, animals or trucks.
