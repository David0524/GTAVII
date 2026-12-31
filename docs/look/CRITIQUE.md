# Look critique

Referee's list of what still gives the picture away. The target is the street in 1974 as someone standing there sees it.
Light and materials are judged against modern photographs and measured values; period pictures only settle what was there.

**Build judged:** `claude/integration-74` at 20190963, 24 December 2026. High, WebGL2, `?look=hdr&gi=1`, 24 fixed spots
(`tools/look/spots.ts`), sky pinned cloudless. WebGPU High was compared at one spot so far (W 23rd St, noon): same light and
materials, no GPU errors. **Not judged yet:** Ultra, the other WebGPU spots, anything in motion.

**Rain by day with the patch** (left the build, right the trial, same rain and wetness): the light is right and the street stays wet.
The dotted reflections in the road (fault 13) are still there.

![rain before and after](trial_rain_before_after.jpg)

In the first set, the two rain spots were taken at whatever wetness the street had reached, so those pictures can't be compared with later ones;
the script now sets rain and wetness directly.

Two of my own spots were wrong in this set and don't count as evidence: `herald_noon` stood inside a building, and the
people placed for `face_sun` and `face_shade` stood in profile. The script is corrected; `face_shade` has been retaken in the trial.

**Seen** is the number of the 24 pictures where I see the fault, counted by eye. Costs are reasoned from the code: this machine has no
graphics card, so nothing here is a measured frame time.

## Status on the newer build e6944e2c (24 spots, High, WebGL2)

| # | Fault | Status |
|---|---|---|
| 1 | Daylight too dark, shade near black | **fixed** for streets; tree shade still too dark, gold at 19:15 still weak |
| 2 | People read as dolls | open; new faces and hair exist outside the build |
| 3 | Gray veil over near walls | **fixed**, with the sky wedge (14) |
| 4 | Shop glass hides the shop | open; KIT 1.2 is in a later build, not judged yet |
| 5 | Woven sidewalk | open here; **gone** in 867c1bf6 |
| 6 | Vehicles look molded | open; truck cabs close up are better |
| 7 | Rooms are boxes | open |
| 8 | Crowd knots, empty blocks | open here; simulation has a fix for the police |
| 9 | One rust pattern | open; KIT 1.2 not judged yet |
| 10 | Park black at night | a little better (night lift), still open |
| 12 | Steam plug | open |
| 13 | Dotted reflections in the wet road | open |
| 15 | Hard edge of lamp light on wet asphalt | not seen in this set |
| new | Sun shines through the buildings on W 23rd | **worse**: new in 867c1bf6, not in this build |

The list below was written for the first build, 20190963.

## The list

| # | Fault | Seen | Owner | Smallest fix | Cost per frame |
|---|---|---|---|---|---|
| 1 | Daylight far too dark; open shade near black | 15 | engine, with baked light | switch on the levels the bake was tuned for, plus the shade lift | none, and a few instructions |
| 2 | People read as dolls: smooth faces, skin-tight cloth, one-piece hair | 10 | characters (faces, hair, clothes) | cloth with its own thickness and drape; hair broken up at the edges | none if baked into maps; hair cards cost overdraw |
| 3 | Gray veil over near walls | 7 | engine (glow), weather (haze) | keep the sky out of the glow (`daylook`), then re-judge the haze | slightly cheaper |
| 4 | Shop glass: blurred, strong reflections that hide the shop | 7 | exteriors | lower the head-on reflection to about 8%, sharpen the street strip | none |
| 5 | Sidewalk like woven cloth, every slab the same | 13 | streets | already rebuilt on `claude/streets-74`; take it in | not judged |
| 6 | Vehicles: flat paint, opaque dark glass, simple shapes | 10 | vehicles | sharper reflections with a sky-to-street horizon; see-through glass on traffic | none to small |
| 7 | Rooms made of boxes, empty, oversized brick | 2 of 2 | interiors | right brick size and red; edges on tables; people and clutter | small, inside rooms only |
| 8 | Bodies in unnatural knots, twins side by side; blocks nearly empty | 4 | crowd, simulation | no two alike within 10 m; spread the waiting group | none |
| 9 | One rust pattern stamped on every street object | 3 | exteriors | chips at edges and bases only, by object | none |
| 10 | Park at night is black | 1 | streets (lamps), vegetation | park lamps in the lamp field | none: the field costs the same for any number of lamps |

### 1. Daylight is far too dark, and open shade is nearly black

![open shade](crops/02_open_shade.jpg) ![people in shade](crops/01_shade_faces.jpg)

- Same concrete, same hour: 19.5% of full brightness in sun, 1.0% in open shade. That is 20 to 1 on screen.
- Median brightness at noon on W 23rd St is 5%. Two sunny New York street photographs measure 19% and 20%.
- A dark-skinned face in shade has no visible features at all.
- **Cause:** the bake was tuned with `sun=1.5&daylook=1&adapt=2`, and the baked-light chat's noon board adds `exp=1.6`. The
  integration build uses none of them. The HDR look's contrast step (`src/render/look.ts`, power 1.2) darkens shade further.
- **Tried:** those four switches, plus the baked-light chat's shadow lift built as a real shader step
  ([patch](patches/shade-lift.patch)). Left is the build, right is the trial. Traffic and passers-by differ between runs.

![before and after](trial_light_before_after.jpg)

| | median now | median trial | spread now | spread trial |
|---|---|---|---|---|
| W 23rd St, noon | 5.2% | 13.6% | 8.5 stops | 5.5 stops |
| taxi in open shade | 1.3% | 7.6% | 12.2 | 8.2 |
| sidewalk in open shade | 0.9% | 7.6% | 11.0 | 6.9 |
| park under the trees | 3.1% | 11.7% | 8.8 | 5.1 |

**Decided by oversight, 24 December:** the levels become part of `?look=hdr`, with the lift starting at 0.7. The patch does that
without extra switches. The table above was taken with a lift of 1.0 and `exp=1.6` at every hour. The patch now uses the
baked-light chat's better rule from their f80a5fa3 instead: exposure x1.8 at high sun only, and a brighter view under full cloud.
Use only the newest version of the patch: the one in 62bfe0d3 failed the type check, and the ones in 7f489f30 and ce8b3560
brighten every hour, and noon twice once f80a5fa3 is merged.

Nothing clips. The lift may now be slightly too strong in the park, where shadows lose depth: try 0.6 to 0.8 (`?shadelift=`).
It fades out at night. Golden hour, rain, rooms, WebGPU and Low have not been checked with it.

### 2. People read as dolls

![person](crops/06_people.jpg)

Shirts follow the body like paint, including the chest and shoulder blades, with no folds, hems or thickness. Hair is a smooth
shell with a hard edge and one broad shine. The one passer-by seen from the front so far has a face like a photograph stretched over
a smooth head: painted brows, dull eyes, a dotted hairline.

![face in open shade](crops/15_face.jpg)

 This matters most, after light, because people are close and in most pictures.
**Cause:** garments are fitted to the skin surface; hair is a solid cap with strands painted on. Three chats are on it.

### 3. A gray veil over near walls

![golden hour](crops/03_gray_veil.jpg)

The Flatiron, about 60 m away, turned flat gray at 19:15. **Cause, now shown in pictures:** mostly the bright sky feeding the glow,
which then spreads over every wall beside it (`src/render/PostFX.ts`). With `daylook` on, which the patch does, the veil is
largely gone, and so is the bright wedge across the sky (fault 14). Left is the build, right the trial at lift 0.7.

![golden hour before and after](trial_golden_before_after.jpg)

**Still open: there is too little gold.** Sunlit concrete at 19:15 measures 1.27 red to blue on screen, shade 0.97. I first blamed the
HDR look's tone curve. **That was wrong:** a curve that passes the light through faithfully gives the same, 1.25 and 0.98. An
unmodified Khronos Neutral gave 1.38, but only because it subtracts from dark tones, which boosts color. So the gold is missing
before the tone curve, in the light, the haze or the ground's own color. The tone curve stays as it is.

### 4. Shop glass hides the shop

![reflection](crops/04_glass_reflection.jpg) ![cut](crops/04b_glass_cut.jpg)

Soft brown blocks with dots for windows, and a jagged line where the reflected roofline cuts through the shop's brick wall.
Real plate glass reflects about 8% straight on, and what it reflects is sharp. **Cause:** `src/world/exteriors/nodes.ts:134`
lets a bright reflection cover about a third of the pane straight on and three quarters at an angle, using a pre-blurred strip.

### 5. The sidewalk looks woven

![sidewalk](crops/05_sidewalk.jpg)

**Cause:** the concrete texture is 1.5 m wide and so are the slabs, so every slab is the same picture
(`public/textures/materials/index.json`, `src/render/GroundMaterial.ts`). The streets chat has replaced this material; I have not
judged theirs in a build.

### 6. Vehicles look molded

![car](crops/08_car.jpg)

The car's rear window is an opaque gray sheet, the bumper one smooth tube, and the paint has no reflected horizon. A photograph
of a 1970 sedan shows sharp sky, curb and tree lines along the whole flank. The light blue sedan close up is clearly better than the traffic.

### 7. Rooms are boxes

![bar](crops/07_empty_room.jpg) ![diner](crops/07b_diner.jpg)

The bar's bricks are about three times too large and glow red. Tables are thick slabs, the bottles a row of pale bars. The diner
is one repeated tile, with one person in it. A real diner by day shows metal trim, menus, plates, coats and people.

### 8. The crowd knots together

![police](crops/06b_twins_police.jpg)

Two or three police in the same pale blue shirt stand in one group at a newsstand, in half-crouched poses, while W 23rd St at 13:00
shows a handful of people on a whole block.

### 9. One rust pattern on everything

![rust](crops/10_rust_stamp.jpg)

Mailbox, newsstand and trash can carry the same hard-edged chips spread evenly like confetti. Real paint fails at edges, seams
and feet. **Cause:** one noise threshold for every object (`src/world/exteriors/nodes.ts:597-611`).

### 10. The park at night is black

![park](crops/12_park_night.jpg)

59% of the picture is pure black, and the lawn has no detail at all. Someone standing there would see paths and trunks.

## The five worst giveaways (4043e00dc with the light patch, 25 December 2026)

![five worst](worst_five.jpg)

(The column of photographs was taken out on 31 December; they are named in `refs.json`: 08a, 01a, 06b, 01a, 13a.)

Ranked by how often they are in view and how fast they are spotted. With the light right, these are what is left. On the right of each row: a real photograph of the same kind of thing, not the same corner.

1. **People up close** (face_sun, ground_close, pair, face_shade). Blouse and trousers are one shell with a line for the belt; no fold at elbow, waist or knee, no seam, no hem. Hair lies on in torn patches, a beard is a slab. *Owner: characters and crowd (clothes), hair (their new hair for the leads, on passers-by). First step: three garments with real folds and thickness at collar, cuff and hem, worn by most people, before any new variety. Cost: fold detail in the normal map is free; more hair is not.*
2. **One shop front, repeated** (street_noon, avenue_noon, shops_noon, face_shade, crowd). The same dark green frame, the same gray striped piers, block after block. In life no two neighbors share a frame: wood, aluminum, tile, porcelain panels, painted brick, roll-down gates. Open doors stand in front of the glass instead of in a recess. *Owner: exteriors. First step: six frame materials and four pier types dealt per shop, never the same twice in a row; doors set back 60 to 90 cm. Cost: nothing if they share the existing texture arrays.*
3. **Vehicles** (herald_noon, truck_golden, dusk, taxi_shade). Glass is a flat gray sheet without seats behind it or street in it; tail lamps are flat red bars; paint shows no line of the street along the side. One car at dusk has a blank beige panel for a window. *Owner: vehicles. First step: glass and paint, on every car, before new models. Cost: a reflection from the map the cars already carry.*
4. **Walls above the shops** (flatiron_golden, shops_noon, dusk). One window stamped out by the hundred, same height of blind, no depth of the reveal in shade, no stain under a sill, no air conditioner out of line. *Owner: exteriors (KIT 1.4 glass and wear). First step: blinds, open sashes and dirt varied per window; reveals that read in shade. Cost: per-window variation from a hash is nearly free.*
5. **Rooms** (diner_day, bar_night). Too large, too clean, too empty: bare walls to the ceiling, two guests, blank white tables, bricks too big. *Owner: interiors. First step: lower the ceiling and halve the width of the diner, then fill the walls and the counter. Cost: smaller rooms are cheaper.*

**Already waiting outside this build, so nobody repairs an old version** (checked against 4043e00dc on 25 December):

| Giveaway | Waiting | Then |
|---|---|---|
| 1 People | crowd fb542c46b (heads and casting). The leads' new hair (H3, 6065973e6) is in the build, but only on leads | clothes with folds: nothing seen yet |
| 2 Fronts, doors | KIT 1.4 on `claude/exteriors-madison-sq` (glass, doors, signs, wear) | judge frame variety there |
| 3 Vehicles | 78153b1f7 on `claude/youthful-newton-py223e` (paint and glass reflections) | judge herald_noon, taxi_shade, truck_golden again |
| 4 Upper walls | KIT 1.4 | same views |
| 5 Rooms | not known; interiors asked | |

## What the three closest still need for a first pass

All three also need what no picture can show: a film from the same spot, and a frame time inside the budget. Without those nothing passes.

**shops_night** (W 23rd St, 22:30)
1. Pier and frame beside the pawnshop are the same as at every shop on the street. *Exteriors: frame variety.*
2. Floors above the shops, left side: every window the same size, a few evenly lit, no lamp, plant or person behind any. *Exteriors.*
3. The taxi in front: windshield without depth, door without a line of light. *Vehicles 78153b1f7.*
4. The walker at 12 m: shirt without folds. *Crowd, characters.*
5. Dark spots on the sidewalk scattered as evenly as a print. *Streets: fewer, in groups, more at doors and curbs.*

**shops_noon** (same place, 13:00)
1. The glass mirrors soft blank blocks, not a street: no windows in the houses opposite, no car passing. *Exteriors, KIT 1.4.*
2. The far row: one window stamped out, one red base under every shop. *Exteriors.*
3. The wall meets the sidewalk without any dirt or shade in the corner. *Exteriors and streets.*
4. Three vehicles on W 23rd St at one o'clock. *Simulation: midday traffic and a few more people on the near sidewalk.*
5. The same dark spots. *Streets.*

**park_noon** (Madison Square, 13:00)
1. Nobody in the park: benches empty, no one on the path at lunch time. *Crowd, simulation.*
2. Leaves hang in clumps of one size with a cut-out edge against the sky. *Vegetation.*
3. The big trunk on the right goes into the ground like a post; bark at its foot is stretched. *Vegetation: root flare, bark scale.*
4. The Flatiron behind the trees is a flat grid. *Exteriors, KIT 1.4.*
5. Paving far down the path turns into waves. *Streets or vegetation, whoever owns the path.*

Next in line: street life (tight knots of people beside empty sidewalk), identical magazine covers at the newsstand, the horse, dark spots on the sidewalk too evenly scattered.

Photographs on the board: 755 Sixth Avenue (Janine and Jim Eden, CC BY 2.0), 1972 Ford LTD (Greg Gjerdingen, CC BY 2.0), Crosswalk with Empanadas truck (Billie Grace Ward, CC BY 2.0), Court Square Diner (David Wilson, CC BY 2.0); links in `refs.json`.

## Why a clear day looked dusty (2026-12-24)

The owner asked. Hotel McAlpin and W 23rd St at 17:00, High, WebGL2, one frozen view, one switch at a time. Values are 0 to 255.

| Switched | McAlpin: darkest 1% / 5% | McAlpin: brightest 1% | W 23rd: darkest 1% / 5% | W 23rd: brightest 1% |
|---|---|---|---|---|
| nothing (haze about 2.8e-4 a meter) | 37 / 56 | 189 | 20 / 38 | 229 |
| haze at 1.2e-4 | 32 / 53 | 189 | 14 / 28 | 229 |
| 1.2e-4, no shade lift | 20 / 45 | 189 | 6 / 17 | 229 |
| 1.2e-4, no bloom | not run | not run | 14 / 28 | 229 |
| 1.2e-4, hue kept | 33 / 53 | 191 | 15 / 29 | 229 |
| 1.2e-4, real white | 32 / 55 | 206 | 14 / 28 | 255 |
| 1.2e-4, no soot | not run | not run | 14 / 29 | 229 |

Six clear-day street photographs: darkest 5% at 0 to 23 (one at 50), brightest 1% at 242 to 252. Their makers may have edited them: a range, not a target.
The exposure switch did nothing in this test (cause not checked), so there is no number for it. The McAlpin's block has no baked light; Madison Square has.

- **Far veil: the haze.** Weather halved it again (5b12e1c91).
- **Near veil: the tone curve.** It bleaches whatever is bright (calculated: stone lit 1 : 0.73 : 0.45 leaves it 1 : 0.83 : 0.64) and ended a sunlit white sheet at 222.
- **Milky blacks: the shade lift** raised black along with shade.
- Bloom and soot: next to nothing.

Cure: `patches/light.patch` (against 029681ec6, also applies to 4043e00dc), released 2026-12-24. `true-color-postfx.patch` and `evening-sun.patch` are its two halves. Before and after: `dust_mcalpin_1700.jpg`, `evening_1910.jpg`, `lift_choice.jpg`.
Numbers: hue kept 0.8; white 0.10 from 0.6 to 0.9 of the screen, off under full cloud (0.15 burned out a rain sky); shade lift 0.5 by day, 0.7 at night; no extra lift at dusk (1.0 and 1.4 only flattened the street); extra contrast and color from 0.2 to 0.5 of the screen by day, everywhere at night; low sun 0.075 / 0.25 (aerosol depth 0.2).
Seen before release, High: noon, 17:00, 19:10, 20:15, 20:28, 20:44, neon, park at night, rain by day, skin in sun and in shade (WebGL2); noon on WebGPU. Not seen: rain at night, a diner, Low, Medium, Ultra.
Cost: a few instructions in the pass that already runs, HDR look only; no pass, no texture. Not measured on a graphics card.

## Daytime light numbers, settled

Measured on integration 867c1bf6, 13:00, clear, `?look=hdr&gi=1`, High, WebGL2, one frozen street, the same pixels in every picture.
Values are brightness of 255 on screen. Lift is the shade lift, adaptation the most the eye may open in sunshine.

| | target | lift 0.7, +1 stop (before) | **lift 0.7, +0.3** | lift 0.35, +0.3 | lift 0, +0.3 |
|---|---|---|---|---|---|
| sunlit asphalt, W 23rd | 110-140 | 140 | **129** | 129 | 129 |
| sunlit asphalt, Broadway | 110-140 | 125 | **125** | 124 | 124 |
| sunlit sidewalk, Fifth / Broadway / W 31st / 23rd | 180-200 | 180 / 176 / 179 / 204 | **180 / 176 / 179 / 196** | same | same |
| sidewalk in shade, W 23rd | 50-70 | 70 | **63** | 59 | 55 |
| paving under trees, park | 50-70 | 34 | **32** | 27 | 21 |

**The set: shade lift 0.7 (knee 0.03) day and night, adaptation at most +0.3 stops in sunshine, noon exposure x1.8 at high sun, sun 1.5.**
Patch for the adaptation: [day-adaptation.patch](patches/day-adaptation.patch). It leaves cloud at the old 1.6 stops; that was not measured.
Shade under trees is still about half as bright as it should be. That is missing in the baked light, not in the lift. My Fifth Avenue view had no
measurable patch of sunlit asphalt, so the 162 reported there by the streets chat is explained but not re-measured.

![columns as in the table](day_levels.jpg)

## Second step for the HDR look: night and bloom

Patch: [night-lift-bloom.patch](patches/night-lift-bloom.patch), on top of integration's light step b19252a1.

- **Shade lift also at night** (the baked-light chat's proposal). Pure black falls from 4.5% to 0.8% of the picture in the rainy street and from
  59% to 36% in the park; lamps, neon and the lit sidewalk keep their brightness. Left without, right with. The shop pair and the
  park pair come from different builds, the rain pair differs only in the lift.
- **Bloom 0.05 instead of 0.228.** Rows from the top: 0.228, 0.10, 0.05, none, with traffic frozen. At 0.228 a sign lays a haze over the whole
  front; at 0.05 neon keeps a tight glow; at 0 it looks painted.
- Cost: none. Seen on High, WebGL2 only.

![night lift](trial_night_lift.jpg)
![bloom](bloom.jpg)

## 11 to 20

| # | Fault | Picture | Owner | Smallest fix | Cost |
|---|---|---|---|---|---|
| 11 | Upper walls flat and even; every window the same blank pane | all street spots | exteriors | vary shades, curtains and sash height; sky in the glass | none |
| 12 | Steam starts as a solid rounded plug in the road | [crop](crops/09_steam.jpg) | weather | thin it at the hole, show the manhole | none |
| 13 | Wet road mirrors windows as rows of white dots | [crop](crops/11_wet_mirror.jpg) | weather | stretch and blur the reflection with distance | small |
| 14 | A bright wedge with an edge across the sky. **Gone in the golden-hour trial** | [crop](crops/13_sky_wedge.jpg) | engine | the sky glow; fixed by `daylook` | slightly cheaper |
| 15 | Lamp light on wet asphalt ends in a wavy hard line | [crop](crops/14_lamp_edge.jpg) | streets, weather | soften the edge | none |
| 16 | Leaves too large and dark; crowns read as cut paper | `park_noon` | vegetation | smaller leaf cards, light through leaves | overdraw |
| 17 | Pigeons, dogs, cats and rats are simulated but never drawn | code: only `HorseViews.ts` draws animals | simulation, vehicles | draw pigeons first | one instanced draw |
| 18 | Streets too clean: hardly any litter, no manhole detail, few marks | `street_noon`, `avenue_noon` | streets | litter along curbs | one instanced draw |
| 19 | Floor reflections in the diner break into gray patches | [crop](crops/07b_diner.jpg) | interiors | smooth the reflection | none |
| 20 | Truck cabs are plain boxes; headlights flat white squares | `street_noon`, `rain_night` | vehicles | light the lens unevenly, round the cab | none to small |

## Camera effects still in the build

| Effect | State | Switch | Owner |
|---|---|---|---|
| Film look as a whole | **still the default**: film color, grain, vignette, red glow | `?look=hdr` | engine, user decides |
| Grain, vignette, red glow, film color | off in the HDR look | in `src/render/look.ts` | done |
| Bloom | on at 60% of the film look's; at night it starts at a lower brightness | `postUniforms.bloomStrength` | engine |
| Glare discs on street lamps | on; a small glare is natural to the eye, the size needs judging | `src/world/StreetLights.ts:143` | streets |
| Grain, tints and contrast in cutscenes | on, also with the HDR look | `.cine-grain` in `src/ui/cine-a.css`, `GRADES` in `src/render/PostFX.ts` | cinematics |
| Lens flare, color fringing, motion or background blur | none found in the code | | |

## Yardstick

Photographs and licenses: [refs.json](refs.json). Two are left out for brightness: 10a is visibly processed and 11a has boosted
color. Not covered yet: faces, open shade, concrete close up, wall bases, parks, dusk. Numbers per spot:
[measure_20190963_high.json](measure_20190963_high.json).
