# VEHICLES_PROGRESS: Tenderloin '74 vehicles workstream

This file is the source of truth for the vehicles workstream: read it first, update it last.
Brief: `docs/briefs/VEHICLES_BRIEF.md`. Branch: `claude/youthful-newton-py223e`, based on
`claude/tenderloin-74-engine-qi54lt`.

## Session 7: the horse body (oversight queue: after crash amortisation, wheel detach, rollover)
Code: `src/vehicles/horse/` (`rig.ts`, `sdf.ts`, `body.ts`, `hair.ts`, `coat.ts`, `gait.ts`, `tack.ts`,
`Horse.ts`, `HorseViews.ts`, `horseWorker.ts`). Tests: `tests/vehicles_horse.test.ts`. Shots: `--only horse`.

- **Sources scouted first (CC0), then not shipped.**
  - Quaternius *Ultimate Animated Animals*: CC0. The Google Drive download was over its quota, so I
    could not fetch it.
  - Quaternius *Farm Animals* (OpenGameArt): CC0, licence file read. Its horse is 690 flat-shaded
    triangles with walk, run, idle, jump and death clips. It has no trot, graze, eat or led gait,
    and it sits far below the vehicles' look.
  - OpenGameArt "Rigged Horse": CC0, a Blender file only. "Horse lowpoly": CC-BY, so excluded.
  - Poly Haven has only a horse-head carving and a statue. Poly Pizza was blocked (Cloudflare).
  - Instead, the horse is generated like the cars, so there is no third-party licence. All of this
    is logged in `docs/licenses/ASSETS.md`.
- **Body.** About 70 ellipsoids and round cones are laid on a 39-bone skeleton and blended with a
  smooth minimum.
  - Meshed by surface nets on a narrow band, with vertices projected onto the surface and normals
    from the field.
  - Skin weights come from the primitives each vertex sits near. The trunk is weighted along the
    spine by z.
  - Two builds: `light` (riding and police type, about 1.6 m at the withers) and `draft` (carriage
    type: 5% taller, wider, thicker legs, bigger hooves, fetlock feathering).
  - LODs 0–3 run 73k / 39k / 18k / 6.7k triangles (light build, mane and tail included). Phone
    quality uses LOD3 beyond the hero distance.
  - Meshing costs 70–800 ms of CPU, so `HorseViews` builds in a worker (`horseWorker.ts`). A
    horse shows once its first LOD is ready, and higher LODs swap in when they arrive.
- **Small parts and hair.**
  - Cupped ears and almond eyes (clear-coated) are separate, so they survive coarse cells.
  - Mane (full, or pulled short on police horses), forelock, a fanned tail and a draft horse's
    feathering are skinned ribbons with a generated strand alpha map.
- **Coats.** Bay, dark bay, chestnut, black, dapple grey (cellular dapples), flea-bitten grey and
  piebald.
  - Face markings: star, stripe, blaze or snip. Socks per leg, with pale hooves under white.
  - Bays and greys get black points; the topline is darker and the belly lighter.
  - Seeded per horse. The police pool is bays, browns, chestnut and black.
- **Surface.** Physical material with sheen on High/Ultra. A triplanar coat-grain bump and
  gloss variation is sampled in rest space and fades with distance.
  - The grain is ours, encoded with the engine's `tools/textures/ktx2.ts` as
    `public/vehicles/ktx2/coat.{512,1024}.ktx2` (UASTC data).
  - `preloadHorseTextures(renderer, quality)` loads it through `src/render/Textures.ts`. Without
    the loader, a 256² runtime copy is used.
- **Gaits** are procedural, with no clips (`gait.ts`).
  - Footfall tables and speeds:

    | Gait | Beat | Speed |
    |---|---|---|
    | Walk | 4-beat lateral | about 1.4 m/s |
    | Trot | diagonal pairs | about 3.2 m/s |
    | Canter | 3-beat | 5–6.5 m/s |
    | Gallop | transverse 4-beat | 7+ m/s |

  - Gaits are blended by speed, and `bolt` skips the trot.
  - Hooves follow stance and swing arcs: the fetlock sinks under load, the hoof breaks over at
    the toe and folds in swing.
  - Legs are solved by a swinging scapula, humerus or femur plus two-bone IK: the knee bends
    forward, the hock back.
  - The trunk bobs (twice per stride at walk and trot) and rocks at the canter and gallop.
  - The spine and neck bend into turns. The head nods with the forelegs.
  - Tested: planted hooves slip less than 2 mm a frame in every gait, and the IK reaches within
    5 mm.
- **States** (the sim's views):
  - stand: a hind leg cocked on its toe now and then, looking about, ear flicks, fly-swatting tail.
  - graze: the neck pivots at its base until the muzzle reaches the grass, with a foreleg forward
    and steps now and then.
  - eat: muzzle at hand height (`handY`) while chewing.
  - led: head low and turned.
  - bolt: head up, ears pinned, tail up.
- **Tack** is built on the body surface and skinned to the same bones (`tack.ts`).
  - Bridle: crownpiece, browband (white on police horses), cheekpieces, noseband, throatlatch,
    snaffle rings.
  - `police`: saddle with pommel and cantle on a navy pad with white piping, girth, breastplate,
    stirrup leathers and irons, a rolled raincoat behind the cantle.
  - `carriage`: padded collar with brass hames and knobs, harness saddle with terrets and shaft
    tugs, bellyband, breeching and hip straps, crupper, blinkers, a red plume.
  - `halter`: a plain headcollar with a chin ring.
  - Reins, driving lines, traces and the lead rope are live sagging straps:
    - `h.reinsTo` is the rider's or driver's hands. Unset, police reins drape over the neck to the
      pommel.
    - `h.leadTo` is the leader's hand.
- **Anchors** (`h.anchors()`, world space):
  - `saddle` (seat matrix), `stirrupL/R`, `bitL/R`, `chin` (lead).
  - Carriage: `tugL/R` (shaft tugs), `terretL/R`, `traceL/R` (singletree hitch).
  - Characters seat the mounted officer on `saddle` with feet at the stirrups. A hansom carriage
    hooks its shafts to the tugs and its singletree to the traces.
- **Sim hook-up:**
  - `new HorseViews(scene, { quality, tackOf, leadHand }).sync(wildlifeViews, dt, cameraPos)`
    takes `species: 'horse'` views from sim's `spawnHorse` / `horseLure` / `horseLead`
    (`claude/nice-sagan-2jh4m2`).
  - It eases each pose toward the view and picks the LOD by distance (9 / 22 / 50 m, hidden past
    160 m).
  - Seeds the coat from `variant` and id. Loose horses default to a halter.
  - The shots drive it with a grazing and a trotting view, plus a pigeon view it ignores.
- **Costs** (headless): pose update for four horses is about 0.22 ms a frame. LOD3 meshing is
  70–180 ms (in the worker in the game). Tack is 20–45 ms once per horse.
- **Shots:** `horse_body.jpg` (side, three-quarters, head), `horse_tack.jpg` (police, carriage,
  halter), `horse_gaits.jpg` (all eight states mid-stride), `horse_coats.jpg`, `horse_lods.jpg`,
  `horse_views.jpg`.
  - **Before:** there was no horse. Sim's mounted officer rendered as a ped with a `horse` prop.

- **Duchess** (narrative, side.garden_runaway): `DUCHESS` options. `new Horse({ ...DUCHESS })`, or `tackOf: () => 'show'` in HorseViews.
  - A lean chestnut show mare (#8B4513), mane and tail a shade lighter, white blaze, sock on the near hind.
  - Plaited mane (button knots on the off side, one on the forelock).
  - Red show halter with a blank brass nameplate on the near cheek, and about 1 m of snapped lead rope with a frayed
    end. It swings with the gait when nobody holds it and becomes a short lead in a hand when `h.leadTo` is set.
  - New states for gameplay's beats: `look` (head up, looking back over the shoulder; the sign of `look` picks the side) and
    `soothe` (head lowered, ears forward). Nosing at planters and a fruit stand is `eat` with `handY`.
  - HorseViews also accepts gameplay's names: soothed, lookBack, nose, herded.
  - Shot: `horse_duchess.jpg`.
- Tack loops are now laid from inside the body outward, so a strap can't snag on the shoulder or neck behind it.

### vs GTA V / VI / RDR2 (horse)
- **GTA V** has no rideable or street horses; its animals are clip-driven quadrupeds. Ours is
  past that for a city horse: real gaits by speed, tack variants and live reins.
- **RDR2** is the bar: hand-modelled, muscle-simulated horses with fur shells, mane physics,
  dirt and sweat, and hundreds of mocap clips. Ours is behind on:
  - Muscle definition: the field is smooth, with no veins or tendons.
  - Coat depth: there are no fur shells, only a grain bump and sheen.
  - Mane and tail motion: they're skinned, with no simulation.
  - Mocap subtlety in transitions.
- **GTA VI** (trailers) shows animals at RDR2-like fidelity in a modern city. To get closer:
  - Muscle and vein normal detail baked from the field.
  - Fur shells on High/Ultra.
  - Mane and tail springs.
  - Sweat and dirt masks like the cars' wear.
  - A carriage to put behind the carriage horse.

### Next for the horse
- [x] Hansom carriage (vehicle-side) on the tug and trace anchors. Rider seating with characters.
- [ ] Mane and tail spring dynamics (parked for polish). [x] Sweat and lather after a bolt. [x] Hoof footfall events for audio
      (footfall events from `gait.ts`).
- [x] Terrain-following hooves on slopes and kerbs.

## Session 6: item 0, base model fidelity (oversight review of visual_dents)
- **Hero LOD0** for the player car and the near ring (`updateHeroRing`, `HERO_RING`): low/phone
  = player only, medium +1, high/ultra +3 within 30 m, with hysteresis at 38 m. At most one
  promotion per frame.
  - `generate(..., { hero: true })`: every surface grid is refined by a chord-scaled
    Catmull-Rom spline in both directions (`GeoBuilder.sub`, `densify()`). Short spans keep
    short tangents, so crisp character lines stay crisp and nothing overshoots.
  - **Wheels:** 48 segments. The tyre is real geometry: rounded shoulders, two circumferential
    grooves, 24 staggered tread blocks, a moulded bead ring and a blank raised lettering band.
    Full covers have a 24-flute ring, a domed cap and a medallion; hubcaps get lug nuts.
    Whitewalls are proud of the sidewall.
  - **Panel gaps as geometry:** hood shut lines (both fender edges and the cowl), a deck-lid
    rectangle on notchbacks, and door seams following the body (10 points).
  - **Details:** door handles with a pull cup and lock barrel; invented relief badges (bevelled
    chrome crest with a chevron on the hood and deck, three-bar fender emblems); a 3-spoke
    steering wheel; a gauge cluster with chrome bezels, faces, ticks and needles; a centre
    stack; a cabin shell (door cards, armrests, floor, transmission hump, firewall).
  - `Vehicle.setHero(on)` swaps body, hood and wheel geometry and **replays the dents** (now
    logged in body space).
- **Budgets (triangles)** from the "hero frame" cost measurement:

  | LOD | Use | Triangles |
  | --- | --- | --- |
  | Hero | player + near ring | cars 39–41k, trucks 29–37k, bus 43k |
  | LOD0 | standard | 6–9k |
  | LOD1 | | 1.5–2.7k |
  | LOD2 | box | — |

  - Hero generation: 65–205 ms per model (Node). First swap in the browser: 0.4–1.7 s under
    SwiftShader, including the upload.
  - **That is a hitch.** Plan: generate hero meshes in a worker or idle time at spawn
    (`factory.preload`).
  - In view, a hero car adds about 20–28k triangles to the frame.
  - Phone: the player's car only, so +40k triangles on an iPhone 17 Pro tier — affordable
    (scenes there run around 1–2M). Not benchmarked on a device: this container has no GPU.
- **Glass:** cracks now radiate from the impact point, in the pane's own plane (per-pane `hit`
  uniform).
  - Laminated windscreen and back light: a spider web (about 17 spokes, rings, a crushed core).
  - Tempered side glass: dice cracking that spreads from the hit.
  - Bumped so the cracks catch light. Restored saves crack from the pane centre.
  - "Refraction" is only the bump and highlight: the glass has no screen-space refraction.
- **Dents near the arches are clamped.** There is no deformation inside the arch opening plus a
  6 cm lip, with full deformation 20 cm beyond it. No tearing, and the wheel stays outside.
  Shot: `hero_dent_arch.jpg`.
- **MOVEMENT.md anchors:** `vehicle.movementAnchors()` returns, in world space:
  - **doors** (per seat): stand point and yaw, handle, hinge, seat pose, carjack stand point,
    throw direction, locked flag;
  - **surfaces** (hood, roof, deck, cargo tops) as oriented boxes with their top height and
    kind: `vault` (0.5–1.2 m), `climb` (1.2–2.2 m) or `none`.
  - Example: the sedan's hood is 0.82 m (vault), its roof 1.36 m (climb) and its deck 0.87 m
    (vault). Bus and box-truck roofs are `none`.
- **Rig:** `renderer.info` was never reset with the loop paused, so triangle and draw counts
  from `renderOnce()` were running totals. `renderOnce()` now resets it. **Earlier traffic
  draw and triangle numbers in this file may be inflated.**
- **Shots:**
  - `hero_vs_standard.jpg`
  - `hero_details.jpg`
  - `hero_glass.jpg`
  - `hero_dent_arch.jpg`
  - `hero_classes_vs_period.jpg`: big sedan vs DOCUMERICA 549851, taxi vs 549869, box truck vs
    554299, bus vs 549921, wheel and hubcap vs 555907 (shape only).

- **Shape pass 1** (`ModelSpec.shape`): the side is no longer a slab. Two new loft rows give:
  - a rocker tuck (sill width 0.86–0.89);
  - a convex lower side (`round`);
  - tumblehome toward the belt (0.965–0.976);
  - a fender-top peak over the front fender;
  - a rear-quarter hip swell over the rear wheel (1–2%, strongest on the Tiverton coupe).
  - Set on the Bancroft family (sedan, patrol, cab, wagon), the Tiverton, the Ferris and the
    Fareway.
  - Cost: standard LOD0 is now 8.5–9.6k triangles for cars (about 20% over the ≈8k guide);
    LOD1 is 1.6–2.0k.
  - Against 549851 the big sedan now reads as curved sheet metal. The taxi still has a tall,
    upright greenhouse and flatter arches than the 549869 cab: shape pass 2.
- **Queued after item 0 (oversight, user decision):** street-vendor carts as physics props
  (docs/briefs/STREET_VENDORS.md, fbaf7d2): hot-dog with umbrella, pretzel/knish, ices, nut
  roaster, fruit, flower, shoeshine stand, and a coffee van. They push, tip over and spill
  goods, with invented branding and the same LOD chain as the cars.

- **Licence plates are period-correct now.** Checked against Wikipedia's New York plate table
  (the 1973–80 base row):
  - embossed dark-blue serial on reflective orange;
  - a border line, with "NEW YORK" centred at the bottom;
  - **no slogan.** "THE EMPIRE STATE" was a 1951–54 and 2001–10 slogan, and it is removed;
  - a bordered sticker spot at the bottom right that New York never used (revalidation was a
    windshield decal).
  - Serials follow the base: `123-ABC` / `12-ABC`, numbers 51–999.
  - Commercial vehicles use the same base: their 1974 legend isn't verified, so nothing invented.
- **No generation hitch.** Hero meshes are built in a Web Worker (`heroWorker.ts`): 46–153 ms
  per model off the main thread, then handed back as transferred buffers.
  - `setHero(true)` only swaps once the mesh is ready; until then it requests it and returns
    false. `vehicle.prefetchHero()` is called at spawn for the player. With no Worker, generation
    falls back to an idle callback.
  - The swap itself is cheap on the CPU (a steady hero frame is 1.5 ms CPU, the same as standard).
  - Under SwiftShader the first draw after a swap takes 0.3–1 s. That is the software GPU
    uploading the new buffers and the morph texture, which a real GPU does in milliseconds.
    Not measurable here.
  - Plan: warm the upload when the worker delivers (engine: `renderer.compileAsync` or an
    off-screen draw).

- **$0 / free assets (FREE_ASSETS.md):** four CC0 ambientCG materials, logged in
  `docs/licenses/ASSETS.md` with the licence-page quote.
  - Rubber004 → tyres; Leather026 → vinyl roofs and seats; Metal009 (roughness) → chrome wear;
    SurfaceImperfections003 → rain-run dirt streaks on paint and road film on glass, scaled by
    the car's dirt.
  - Six greyscale 512² JPEGs, 396 KB in total, sampled triplanar in body space.
  - Off on low (phone) quality: about 3 samples × 2 maps per material on desktop.
  - The generator stays: no real car designs.

- **Bus shape pass (CT-40, against DOCUMERICA 549921):** rounded front corners in plan
  (cornerF 0.5), a deeply bowed (0.24 m) and raked "fishbowl" windscreen, a slightly sloped lower
  front, and a gentle side tuck.
  - The front and centre doors are now real two-leaf glazed doors: aluminium frames, upper and
    lower glass with a mid-rail, a rubber centre seal, a recessed opening and a step well,
    reaching the side-window line.
  - LOD0 is 10.1k triangles.
  - Still short of the photo: a flatter lower front, no chrome bumper band, no wipers or mirror
    arms.
- **Vendor props, ids from Sim** (fb337dc): cart_hot_dog, cart_pretzel, cart_ices, cart_nuts,
  cart_coffee, stand_fruit, stand_flowers, stand_news, stand_shoeshine, peddler_case, monte_box.
  - Positions come from `sim.vendorViews`; a hit sends gameplay `cartHit`.
  - The engine side is docs/requests/sim.md item 13.

- **Interior rework:**
  - **Layout.** The cabin is now laid out from the driver's H-point. Seats moved back to about
    0.95 m behind the windshield base (they were 0.4–0.6 m), so `seatPose` changed for the
    Bancroft family, the Tiverton, the Ferris and the Fareway. The steering wheel sits 0.42 m
    ahead of the hip, the dash face 0.6 m ahead, the seat back just behind, and the rear bench
    one row (0.95 m) back.
  - **The painted belt deck over the cabin is gone.** It hid the seats and dash from outside the
    glass.
  - **Hero cabin:** dash with a padded lip and a glovebox line; gauges on the dash face; a radio
    and heater panel; pedals and a column shift; pleated bench tops; door cards with armrests,
    pulls and window cranks; floor and transmission hump; firewall; rear-view mirror.
  - Shot: `hero_interior.jpg` (over the shoulder, and through the side glass).
- **Vendor-cart notes from Sim** (63099eb):
  - `cart_coffee` is a pushcart (0.8 × 1.4, urn and roll tray). A van would be a separate
    `van_coffee` id, parked in the kerb lane.
  - Righting: Sim emits `cartRighted {id}` 6–10 s after `cartOverturned`; that's the cue for
    `props.right(id)`. The cart then goes to `leaving` (kinematic).
  - Sim uses the footprints above for pedestrian avoidance (kiosk 1.15 m, monte box 0.3 m).

- **Street-vendor props (STREET_VENDORS.md, Sim's ids):** `src/vehicles/props/`, via
  `factory.createVendorProps(world, scene)`.
  - **API:** `sync(sim.vendorViews)` before the step; `update(dt)` after it; `on('cartHit' |
    'tipped' | 'spill')`; `right(id)` (on Sim's `cartRighted`); `shove(id, from, impulse, byId)`
    for characters; `anchors(id)` for the vendor stand point, three queue points and the push
    handle, with facing yaws.
  - **Props:** cart_hot_dog (striped umbrella, steam table, condiment bottles, spoked wheel,
    steam), cart_pretzel (glass display case), cart_ices (tubs, syrup bottles, umbrella),
    cart_nuts (brass roaster drum, chimney, coal glow, steam), cart_coffee (a pushcart per Sim:
    two urns, a roll case, steam), stand_fruit (three tiers of crates, awning), stand_flowers
    (stepped bench of buckets, awning), stand_news (fixed kiosk, magazine racks, paper stacks),
    stand_shoeshine (raised chair on a drawer box, footrests), peddler_case (attaché on a stand),
    monte_box.
  - **Branding:** invented brand panels from `VENDOR_BRANDS`, picked by `variant`, for Narrative
    to edit.
  - **Rendering:** the car materials (grime, CC0 textures), FadeLOD LOD0/LOD1/culled, and a
    contact shadow.
  - **Physics:**
    - Rapier bodies, kinematic while `arriving`/`leaving` and dynamic otherwise; a hit locks a
      cart out of Sim's control until `right()` or a new push cycle.
    - Vehicle contacts above 1 m/s emit `cartHit {id, prop, by: driverId, byVehicle, speed}`.
    - The car's momentum is handed over (the kinematic case).
    - Hits over 10 mph roll the cart over sideways, across its narrow base. Pitching it end over
      end was absorbed by the ground contact.
    - Hits over 3 m/s spill goods as small dynamic bodies (franks, cans, pretzels, cups, cones,
      rolls, fruit, bunches, papers, tins, watches, cards, bottles), instanced per kind,
      240 live at most, each lasting 60 s.
  - **Test:** a 21 mph sidewalk hit on the hot-dog cart gave `cartHit`, a 13-item spill and
    `tipped`. Shot: `vendors.jpg`. Test lot: `&mode=vendors`.
  - **Not done yet:** `van_coffee`; instancing of parked carts (each cart is about 6 draws);
    vendor-cart lights at night.

- **Bus details:**
  - A chrome front bumper with a deeper wrap.
  - Chrome bands across the headlamp line and under the windscreen.
  - Transit-style mirrors on long chrome arms from the front corners, reaching out and forward
    to a head at about 2.2 m.
- **Windscreen wipers on every vehicle** (LOD0): two arms parked along the base, with rubber
  blades and pivots. Bus and truck arms are longer.
- LOD0 triangles: bus 10.3k, cars 8.4–9.5k.

- **Oversight review fixes (vendors.jpg, hero_interior.jpg):**
  - **The "broken greenhouse" had two real causes.**
    - The Tiverton coupe's rear bench back stuck up through the sloping back light. Seat backs
      and headrests are now clamped under the glasshouse at their z, with 7 cm of clearance.
    - The pillar and sail panels were one-sided, so from the seats the C-pillars looked missing.
      Cars with cabins now get an inner skin on every opaque glasshouse panel.
    - The "skylight" was the coupe's opera window on its steeply leaning sail panel: correct.
    - `hero_interior.jpg` now has four angles: over the shoulder, through the glass, inside
      looking up and out, and inside looking out the side.
  - **Brands from Narrative:** `props/brands.ts` reads `content/vendors.json` at build time
    (`import.meta.glob`; once the narrative branch merges, its file wins), with a fallback that
    uses the same names. Cart panels carry the brand name and cart line. Umbrellas use the
    brand's stripe colours ("yellow and red", "red, white and green", …). Stands get generic,
    unbranded signs. `VENDOR_BRANDS` was removed.
  - **Stands detail pass:**
    - fruit: slatted crates on a stepped rack, fruit heaps, a chalkboard, an awning;
    - flowers: a slatted step bench, rolled-rim buckets, paper cones with bunches;
    - news: panelled body, roof cornice, raised shutter on props, three slanted magazine racks,
      stacked papers, side posters;
    - shoeshine: drawers with brass pulls, an upholstered chair with arms, chrome sole plates
      with heel stops, polish tins.
    - Poly Haven GLB props wait for the engine's shared loader.
  - **Night:** the hot-dog and nut carts have a bare bulb (emissive) and a warm glow on the
    sidewalk, scaled by `setGroundLightLevel`, off when closed or tipped.
  - **For Sim:** a shoved cart that stays upright and settles more than 0.25 m away emits
    `cartMoved {id, prop, x, z, yaw}`, which feeds `sim.vendorCartMoved`.

- **UI thumbnails (for workstream 9):** `renderThumbnail(renderer, modelId, paint | null, 'side' |
  'three-quarter', { width = 640, height = 280, variant, quality })` returns a Promise of an
  ImageBitmap; `renderThumbnailBlob(...)` returns a WebP Blob. Both are in `src/vehicles/thumbnail.ts`
  and exported from `src/vehicles/index.ts`.
  - Renders the real LOD0 mesh off-screen with the game's renderer (WebGPU or WebGL backend):
    transparent background, neutral three-point light plus a small studio environment, framed
    to the bounding box. Pixels are read back asynchronously.
  - Cached per model / paint / angle / size.
  - 3–5 s each under SwiftShader (software); expect tens of ms on a GPU. WebP is 5–11 KB.
  - Shot: `ui_thumbnails.jpg` (on a checkerboard).

- **Detachable parts:**
  - **Separate meshes:** LOD0 bumpers are their own meshes, with the damage morphs; they stay
    merged at LOD1. The hood already was separate.
  - **Damage progression:** a bumper sags with its zone's damage from 0.5 (one end drops, the bar
    twists). It comes off at zone damage 0.82 or a hit of severity 0.55. The hood flies off at
    front damage 0.9 or a hit of severity 0.7.
  - `vehicle.detachPart('hood' | 'bumperF' | 'bumperR', push?, source?)` turns a part into a
    physics debris body that keeps its dents and paint. Debris collides with the world and props
    only (PROJECTILE membership), so wheels roll over it rather than perching on it. The plate
    leaves with its bumper.
  - Emits `component {kind: 'part', detail}`.
  - Persisted in `components.detached` (optional in old saves; a restore hides the parts without
    debris). `repair()` reattaches them. The hero swap updates the bumpers too.
  - The 30 mph wall test now loses the front bumper and the hood.
- **Engine bay:** passenger cars get a V8 under the hood: block, heads, valve covers in the
  accent colour, exhaust manifolds, a chrome air cleaner, radiator, fan, hose, battery, bay floor
  and fender walls. You see it once the hood is off.
- **Glass shards:** when a pane shatters, chips burst out of it and fall. Tempered side glass
  gives 70 cubes, a laminated windscreen 18 chips. They are ballistic (no physics bodies), bounce
  once, settle on the ground under the car and fade after 25 s. One InstancedMesh per scene, up to
  600 chips.
- Shot: `damage_parts.jpg`. Rig section `parts`.

- **1974 paint mix (engine review: the parked rows skewed white).**
  - Civilian palettes are rebalanced toward earth tones, greens (avocado, forest), golds and
    harvest yellow, maroons, dark blues and beige, with no silver.
  - Share of white or cream per class (1000 variants): sedan 6.8%, hardtop 10.0%, compact 9.4%,
    wagon 10.6%.
  - Taxis, police and fleet liveries are unchanged. Still deterministic per variant.
- **Traffic vinyl roofs:** TrafficRenderer batches for models with vinyl roofs carry the vinyl
  panel as their own instanced part, coloured per instance (the variant's vinyl colour, or the
  body paint when that car has none). Vinyl share: hardtops 90%, sedans 42%, compacts 9%.

- **Traffic fade-in and fade-out (engine request):** TrafficRenderer dithers a car in over
  `fadeTime` (0.4 s) when its key first appears, and out where it was last seen when it leaves.
  - The key is the sim view's `id` when present, else class + variant.
  - It is a screen-door mask (interleaved gradient noise against a per-instance `instFade`
    attribute) on every traffic material, including the contact shadow, so cars stay in the
    opaque pass.
  - The first `setInstances` call shows everything solid. `dt` per call is capped at 0.25 s, so a
    hitch can't skip the fade.
  - Ground light pools appear once a car is more than half faded in.

- **Doors (LOD0 passenger cars).**
  - **Cutting them out:** doors are cut out of the generated body along their shut-line seams
    (seams are now loft stations, so the cut is clean) by `extractRegions()`. Below the belt a
    door takes the skin, handle, lock, shut lines and door card; above it, the door's side glass.
  - **Count:** sedans, cabs and wagons have 2 per side, the Tiverton coupe 1. Trucks and buses
    keep their cab doors in the body.
  - **Hinges:** front-hinged on a pivot at the front seam, opening to about 70°. Damage morphs,
    the hero swap, worker transfer and thumbnails all include doors.
  - **API for the engine's enter / exit / carjack animations:**
    - `setDoor(seat, 0..1)` (animated);
    - `doorOpen(seat)`;
    - `closeAllDoors()`;
    - `movementAnchors().doors[].doorOpen`.
  - **Damage:** side-zone damage over 0.55 unlatches the doors on that side. They then swing:
    braking throws them open, cornering throws the outer door open, and airflow at speed blows
    them shut, with a bang off the frame and the stop. Zone damage over 0.88, or a hit of
    severity 0.6 or more, tears one off as debris (`door<i>`). Saved in `components.detached`;
    `repair()` puts it back.
  - Shot: `doors.jpg`. Rig section `doors`.

- **Taxi glasshouse, pass 2 (Bancroft family: sedan, cab, patrol).**
  - The windshield is raked further (run 0.86 m, was 0.67), and so is the back light (0.72 m,
    was 0.5).
  - The roof is 2 cm lower and narrower, with more crown and bow.
  - The cab no longer reads tall and upright.
  - Caveat: the cab in 549869 is itself a fairly upright type, so this pass follows the sedan-based
    cabs in 554331 instead.
- **Hero triangle count:** hero sedans are now about 44k triangles (41k before), because the door
  seams became loft stations.

- **Steering wheel for hand IK (engine request).** `vehicle.steeringWheelPose()` returns, in world
  space: `centre`, `axis` (the column, pointing at the driver), `up`, `radius`, `turn` (rim angle,
  the road-wheel angle × 14) and `leftGrip` / `rightGrip` (10 and 2 o'clock, turned with the rim).
  - In passenger cars the modelled rim and spokes are now their own part, cut out of the body,
    and they rotate by the same `turn`, so the hands stay on the rim.
  - Trucks and buses use a flatter, bus-style layout placed from their seat (their wheel isn't
    modelled separately yet).
  - At full lock the rim turns 8.4 rad (about 1.3 turns).

- **Trunk (deck) lid on notchback cars.** It is cut out of the body like the doors. Its seams
  are now real stations: the earlier ±4 mm offsets were dropped by the station filter, which cut
  through whole cells as a sawtooth; now ±6 mm, for the doors too. It has a dark inner skin and is
  hinged at its front edge.
  - `setTrunkLid(0..1)` (about 65°) and `trunkLidOpen()`, for trunk access.
  - Rear damage over 0.6 springs the latch and the lid bounces. It tears off at rear damage 0.92
    or a hit of severity 0.75 (`trunk`).
  - Wagons and trucks have no lid.
- **Fender-benders (sim `fenderBender {a, b}`):** `vehicle.fenderBender(zone | worldPoint,
  otherId?)` gives a shallow local dent (12 mm) plus three canvas scuff streaks (grey scratches,
  a dark rubber smear) on the struck panel.
  - At most 24 per car; `repair()` clears them.
  - Emits `component {kind: 'part', detail: 'scuff:<zone>:<other>'}`.
- Shot: `doors.jpg` (now six panels: trunk open, scuffs).

- **Truck cab doors:** box truck, refuse truck, ambulance, pumper, ladder and ice-cream truck
  (`TRUCK_CAB`).
  - **Doors:** one cab door per side, from behind the front arch (or the windshield base) to the
    end of the side glass, at least 0.7 m long. They get a dark inner skin and the same
    `setDoor` / `doorOpen` / damage / detach behaviour as the cars.
  - **Cab interior:** floor, back wall, inner side walls, headliner, bench, dash with a gauge pod,
    column, and a flat bus-style 3-spoke wheel (r 0.24, tilt 0.75). The wheel is cut out and turns,
    matching `steeringWheelPose()` for trucks. Cab glass is now see-through.
  - The bus (folding doors), the walk-in step van and the mail van (sliding doors) keep their
    own doors.

- **Coffee van `van_coffee`** (STREET_VENDORS.md; sim parks it in the kerb lane, vendor at the
  side hatch). Registry: `coffee_van` / `van_coffee` → `van_coffee` (proposed classes).
  - **Body:** the soft-serve truck's chassis with a shorter box (wheelbase 3.0 m, box to 5.3 m),
    3.2 t, cream with an orange belt stripe. It shares the cab doors and interior.
  - **Livery:** Narrative's `brand.sunrise_cart`, "Sunrise Coffee & Roll" (orange, a half-sun
    mark, cart prices).
    - It is a new `coffee` decal, picked by the new spec field `livery`.
  - **Roof sign:** a steaming paper cup on a saucer (`cupSign`), an original shape with no logo.
  - **Hatch:** an urn, cups and a tray of rolls on the counter.
  - **Both vendor trucks:** the serving hatch now sits lower on the kerb side (+x), with a smaller
    lettering band above it. Before, the hatch covered the price line; the street side keeps the
    big lettering.
  - Shot: `coffee.jpg` (van_coffee vs scoop, kerb side and front three-quarter).

- **Story props (Narrative's `content/foreshadow.json`, vehicle-owned) and side-quest physics props
  (`narrative/SIDE_AUDIT.md`).** Shot: `foreshadow.jpg`; numbers are in `report.json` under `foreshadow`.
  - **Cart dressing:** `VendorView.dress` (`VendorDressing`).
    - `half: 'front' | 'rear'`: one cart cut in two. The geometry is clipped at the cut (triangles
      split, not dropped), and the cut face gets a bolted plywood plate. The front half gets
      improvised legs and the rear half a salvaged small wheel. Each half has its own collider,
      mass and goods.
    - `sewnWith: <variant>`: two brands' umbrellas sewn together, half and half, with a seam rib.
    - `umbrellaText`: valance lettering. Umbrellas now always show the brand's umbrella text from
      Narrative's vendors.json; this field overrides it, e.g. 'DOMINICK & CYRUS'.
    - `apron2`: a second apron on the push handle.
    - `dented`: heavy grime.
    - `bodyVariant`: the two halves share one paint.
    - Covers Whose Corner (before and after) and Vito Again.
  - **Stake-bed truck `stakebed`:** the B-60 chassis with a plank flatbed, stake sides, a headboard
    and a tailgate. There's a new cargo kind `flatbed`, with deck, side and headboard colliders.
    Proposed class `flatbed`.
  - **`StreetProps`** (`factory.createStreetProps(world, scene)`, `src/vehicles/props/streetProps.ts`):
    - `piano` (230 kg; `tarp: true` gives a lashed canvas tarp):
      - `spawnOnDeck` puts it on the stake bed. It rides on friction plus the stake sides and
        shifted 0.09 m over a 4 s drive and stop.
      - `hoist(id, top, haul, length)` hangs it from a block and tackle with four falls, slings and
        a hauling line. `setHoistLength` lifts it.
      - `snapRope` drops it. A fall from 6 m gives `smashed` at 10.4 m/s, with case boards and keys
        as debris.
    - `garment_rack`:
      - Four ball casters with min-combine friction, so locked casters grip and unlocked ones roll.
      - `brokenLock` leaves one caster free (with a hanging red tab).
      - `tie(id, pole, len)` ties it with string; `cut(id)` fires `loose`. On the 8% hill it runs
        5.8 m in 4 s and reaches 2.9 m/s.
      - `hit` events fire on people and cars.
    - `bundle`: the Ticker's bulldog edition with two wire ties. `dropBundles(truck, n)` throws
      them off the tail at the truck's speed, and `landed` fires per bundle.
    - `rope_coil` (`frayed: true`): dressing for the tailgate.
  - **Test lot:** `addPole(x, z, h)` and `addFacade(x, z, w, h)` (brick wall with windows and a hoist beam).
  - **Not done:** the stairwell piano carry. It needs the characters' carry animation; the piano
    body is ready to be carried.

- **Wear layer, VISUAL_BAR gap** (`Variant.wear`, seeded; `wear.jpg`, `wear_before_after.jpg` with the
  same seeds factory-clean vs worn, `wear_before_after_lineup.jpg`).
  - **Paint shader:**
    - Sun fade: up-facing panels go pale and chalky, the clearcoat goes rough and patchy.
    - Rust: a band just outside each wheel-arch lip, plus the rockers, on side-facing surfaces
      only. It breaks up with noise, has a stain halo and raised bubbles, and kills the clearcoat.
    - Arch and sill positions are per-car uniforms, so all cars share one shader.
  - **Road grime:** stronger on taxis and trucks. The existing low-body mask and the CC0 grime
    streaks scale with it.
  - **Whitewalls:** a per-car material that picks up brown road dirt low on the band.
  - **Mismatched panel:** a replacement door, hood or trunk lid in primer (grey or red oxide) or
    another palette colour. `respray()` cures it.
  - **Dings:** 0 to 3 small seeded dents on the sides. `repair()` removes them.
  - **By class (100 seeds each):**
    - Cabs: age 0.68, rust 0.58, 26% mismatched, 2.2 dings.
    - Box trucks: age 0.71, rust 0.56, 2.2 dings.
    - Private sedans: age about 0.3, rust 0.2 to 0.25, 9 to 19% mismatched.
    - Patrol cars: kept up (age 0.28, rust 0.13, no mismatch).
  - **Switch:** `setWearEnabled(false)` (test lot: `V.setWear(false)`) gives factory-clean cars for
    comparisons. Thumbnails stay showroom-clean.
  - **Not covered:** the traffic proxies (instanced, far away) have no wear.
- **Inner panels:**
  - Torn-off and open doors now have a door-card inner skin and painted edge thickness.
  - The body is split along the door seams before the doors are cut out (`splitAtPlanes`). Long
    interior triangles no longer get dragged out as black wedges; that bug was also visible in
    the old doors.jpg.
  - The trunk lid's underside is painted, with thickness.
- **Serving hatches:** lit painted interiors (decals `hatchIce` / `hatchCoffee`): a warm back wall
  with a recess, a bare bulb, shelves of stock, the urn or soft-serve machine and a price card.
  Always lit; 3D goods stay on the counter.
- **Wear follow-ups (oversight review):**
  - **Cargo boxes and step-van bodies:**
    - Vertical rain streaks, strongest near the top and fading down.
    - Soot and diesel film along the top edge, and grimy corner posts.
    - Box bounds are per-car uniforms. Cars get only faint streaks.
  - **Fade varies by panel:** roof and hood weight 0.88 against 0.12 for upright panels, plus a
    low-frequency term so neighbouring panels differ.
  - **Traffic proxies:** a per-instance `instWear` (dirt, rust, age) from the same seeded variant
    tints the instanced paint: grime darkens and warms the lower body, rust browns the rocker band
    and fade lightens the tops. Distant cars now match the near ones.
  - **Collision scuffs accumulate:**
    - Every side or end contact (impulse above 0.035 m/s per step, at most one mark per 0.1 s)
      lays 1 to 3 streaks along the sliding direction, stretched by speed.
    - The panel comes from the contact normal, so a corner rubbing a wall marks the side.
      Streaks are kept off the wheel openings and the rounded ends.
    - A 3.6 s scrape along the crash wall leaves 17 streaks. The ring buffer holds 64 until
      `repair()`.
- **Garage mod slots** (`src/vehicles/mods.ts`; gameplay economy). 12 slots, one mod each, priced in 1974
  dollars ($50 to $1,200 brackets).
  - **Performance mods:**

    | Mod | Effect |
    |---|---|
    | Rebuilt V8 | +18% torque, +5% redline, engine wear reset |
    | Police engine | +30% torque, +10% redline |
    | Four-barrel carb | +12% torque |
    | Heavy-duty suspension | springs +20%, shocks +40%, sway bar +80% |
    | Police brakes | +30% braking force |
    | Radial tyres | +10% grip |

  - **Cosmetic and utility mods:** tinted glass (darker side and rear glass), hidden compartment
    (`vehicle.stash`), CB radio (whip antenna), vinyl roof, slotted mag wheels (new generic wheel
    style `mag`, slightly quicker response), whitewall swap, and plate swap (new seeded plate).
  - **API:**
    - `installMod(id)` puts a mod in its slot, replacing whatever was there; `removeMod(slot)` takes it out.
    - `description()` returns what a witness reports: model, colour words, mismatched panel, vinyl
      roof, wheels, whitewalls, tint, CB, plate and damage. Each cosmetic mod or a plate swap changes a field.
    - Geometry mods (roof, wheels, whitewalls) show when the car is rebuilt from its save:
      `factory.restore` applies `moddedVariant`.
  - **Measured (bancroft #5):**

    | | Stock | Fully modded |
    |---|---|---|
    | 0–60 mph | 12.5 s | 10.1 s |
    | 60–0 mph | 55.4 m | 50.2 m |

    Shot: `mods.jpg`.
- **Handling pass and bench** (`tools/bench/handling.ts`: headless Rapier with `VehiclePhysics`, no rendering, all 18
  models in about 5 s; `tests/vehicles_handling.test.ts` guards one model per class). Classes and 1974 target ranges
  are in `src/vehicles/handlingClasses.ts`. Results are in `docs/vehicles_handling_bench.json`; shot: `handling_roll.jpg`
  (rear view, steady 40 m circle at about 0.45 g).
  - **Fixes:**
    - Trucks were too stiff in roll (about 4°/g), so the truck default anti-roll went from 0.4 to 0.2.
    - Box trucks and vans now roll 5 to 8°/g; the bus rolls 4.7°/g.
    - Bench bug: holding a firm brake at a standstill selects reverse (by design). The bench settles on the handbrake instead.
  - **Classes:**
    - Land yacht: soft (9.7°/g roll, 4° brake dive), 0.68 g, with a 14% yaw overshoot on the Bancroft (float).
    - Fleet cab: 6°/g roll.
    - Police package: 3.6°/g roll, 0.76 g, 0–60 in 10.1 s.
    - Compact: slow (13.9 s to 60) but light.
    - Vans and heavy trucks: 0.5–0.65 g and never reach 60 mph in a quarter mile.
  - **vs GTA V:** GTA V's cars grip about 1 g and do 0–60 in roughly 6–9 s. Ours are deliberately period-soft and slow
    (brief: "soft 1970s handling"). The weight transfer (roll, dive, squat) is physical and reads on screen like GTA V's
    exaggerated body motion.

| Model | Class | 0–60 mph (s) | ¼ mile | 60–0 (m) | Dive / squat (°) | Skidpad (g) | Roll (°/g) | Yaw 90% (s) / overshoot |
|---|---|---|---|---|---|---|---|---|
| bancroft | landYacht | 11.8 | 18.7 s @ 75 mph | 55.4 | 4 / 1.9 | 0.68 | 9.7 | 0.28 / 14% |
| bancroft_patrol | policePackage | 10.1 | 17.8 s @ 79 mph | 53.5 | 2.4 / 0.9 | 0.76 | 3.6 | 0.44 / 2% |
| bancroft_cab | fleetSedan | 12 | 18.8 s @ 75 mph | 55.1 | 2.8 / 0.8 | 0.71 | 6.1 | 0.42 / 1% |
| tiverton | landYacht | 11.2 | 18.5 s @ 77 mph | 55.5 | 4 / 2.1 | 0.67 | 9.6 | 0.38 / 4% |
| ferris | compact | 13.9 | 19.9 s @ 64 mph | 55 | 2.6 / 1.1 | 0.71 | 5.8 | 0.34 / 2% |
| homestead | landYacht | 12.7 | 19.2 s @ 73 mph | 55 | 3.9 / 2.1 | 0.69 | 9.6 | 0.33 / 5% |
| fareway | fleetSedan | 12.6 | 19.1 s @ 73 mph | 55 | 2.6 / 0.9 | 0.7 | 6.3 | 0.39 / 2% |
| ct40 | heavy | — | 29.1 s @ 44 mph | 48.3 | 0.4 / 0.3 | 0.5 | 4.7 | 0.55 / 2% |
| b60 | van | 33.6 | 23.2 s @ 54 mph | 56.9 | 0.9 / 0.5 | 0.62 | 5 | 0.51 / 0% |
| walkin | van | 31.5 | 22.3 s @ 57 mph | 52.7 | 1.6 / 0.9 | 0.63 | 5.6 | 0.38 / 1% |
| b80 | heavy | — | 26.2 s @ 47 mph | 56.1 | 1.2 / 1 | 0.56 | 5.9 | 0.57 / 0% |
| medic | van | 26.1 | 21.9 s @ 58 mph | 53.4 | 2.4 / 1.4 | 0.6 | 7.9 | 0.37 / 1% |
| pumper | heavy | — | 26.1 s @ 48 mph | 60 | 1 / 0.7 | 0.57 | 5.4 | 0.49 / 0% |
| ladder | heavy | — | 27.5 s @ 45 mph | 58 | 0.7 / 0.5 | 0.54 | 5.8 | 0.52 / 1% |
| courier | van | 31.3 | 22.2 s @ 56 mph | 60.8 | 2.6 / 1.5 | 0.62 | 6.9 | 0.32 / 1% |
| scoop | van | — | 23.6 s @ 54 mph | 53.7 | 2.3 / 1.2 | 0.58 | 7 | 0.39 / 1% |
| van_coffee | van | — | 22.7 s @ 55 mph | 57 | 2.7 / 1.6 | 0.6 | 7.1 | 0.37 / 2% |
| stakebed | van | 23.6 | 21.8 s @ 59 mph | 56.3 | 1 / 0.5 | 0.65 | 5 | 0.49 / 0% |
- **Handling presets (user: GTA feel on a phone):**
  - `arcade` is the default. It scales grip (tyres and brakes) and torque per class; springs, dampers and anti-roll
    are untouched, so the float, lean and dive stay.
  - `authentic` keeps the period numbers.
  - API (exported for gameplay's tuning panel): `setHandlingPreset('arcade' | 'authentic')`,
    `setClassScale(class, { grip, torque })`, `classScales()`. Cars retune on their next step.
  - Arcade results (`docs/vehicles_handling_bench_arcade.json`):

    | Class | 0–60 | Skidpad |
    |---|---|---|
    | Land yacht | 8.0–8.2 s | 0.80–0.82 g |
    | Cab | 7.7–8 s | 0.83 g |
    | Police | about 7 s | 0.92 g |
    | Compact | about 9 s | 0.82 g |
    | Trucks | 12–31 s | 0.62–0.75 g |

    Land yachts still lean more than twice as much as the police car (9.7 against 3.7°/g). Tests cover both presets.

    | Model | 0–60 mph (s) | ¼ mile | 60–0 (m) | Skidpad (g) | Roll (°/g) |
    |---|---|---|---|---|---|
    | bancroft | 8 | 16.4 s @ 86 mph | 47.2 | 0.81 | 9.7 |
    | bancroft_patrol | 7.4 | 15.7 s @ 96 mph | 44.4 | 0.92 | 3.7 |
    | bancroft_cab | 8 | 16.3 s @ 89 mph | 46.3 | 0.83 | 6.1 |
    | tiverton | 8.2 | 16.5 s @ 88 mph | 47.2 | 0.8 | 9.7 |
    | ferris | 8.9 | 17.3 s @ 82 mph | 47.1 | 0.82 | 5.9 |
    | homestead | 8 | 16.4 s @ 85 mph | 46.9 | 0.82 | 9.7 |
    | fareway | 7.7 | 16.2 s @ 88 mph | 46.1 | 0.83 | 6.4 |
    | ct40 | — | 24.6 s @ 52 mph | 45.9 | 0.65 | 4.6 |
    | b60 | 15 | 19.7 s @ 66 mph | 51.3 | 0.72 | 5.1 |
    | walkin | 12.6 | 18.7 s @ 68 mph | 47.8 | 0.75 | 5.7 |
    | b80 | 28.1 | 22.7 s @ 56 mph | 58.2 | 0.64 | 5.9 |
    | medic | 11.6 | 18.4 s @ 70 mph | 49.2 | 0.73 | 7.9 |
    | pumper | 25.4 | 22.4 s @ 57 mph | 57.6 | 0.65 | 5.4 |
    | ladder | 31.6 | 23.6 s @ 54 mph | 62.9 | 0.62 | 5.8 |
    | courier | 12.4 | 18.7 s @ 69 mph | 54.3 | 0.75 | 6.9 |
    | scoop | 15.6 | 19.7 s @ 64 mph | 50.4 | 0.7 | 7.1 |
    | van_coffee | 13.5 | 19 s @ 67 mph | 52.6 | 0.72 | 7.1 |
    | stakebed | 11.9 | 18.6 s @ 70 mph | 50.8 | 0.72 | 5.1 |
- **Re-badge from brands.json** (`src/vehicles/brands.ts` reads `content/brands.json`, with a fallback copy of the entries we use):
  - **Cabs:** Checkmate Cab. A black chess-knight roundel (original drawing) on both front doors and no checkerboard
    band. The Fareway is now the Checkmate Gambit.
  - **Makers:** trucks and the bus are badged Ostrander.
  - **Fleet liveries** are drawn only from brands.json:
    - With bespoke art: Mercy's (red slab caps and an eight-point starburst), Confused Edison (a blue lightbulb with
      a question mark), The Daily Ticker, Cola-Coma and Shuffler Beer (renamed from Shafter: narrative 9a22b2ed).
    - With generic lettering: Seventh Avenue Carriers' Association, Moretti & Sons, Zissis Cold Storage, Kaplowitz
      Hangers, Pinsky Bros., Dorfman Dye Works, Komodo Color and Western Reunion.
    - Taglines are original.
  - **New gas tanker** `tanker` (proposed class `tanker`): an elliptical barrel with domed heads, catwalk, rails,
    manhole lids, ladder and hose boxes. Moribund Oil (a tired, wingless horse) or Ex-Oh Gas (oval sign) by seed.
  - **Still outside brands.json:** the Calder motorcycles and Wexford bicycles. Narrative has been asked to register
    names for them.
- **Lights that light (VISUAL_BAR):**
  - **Beacons:** emergency beacons borrow real lights from `CarLightPool`: a narrow red SpotLight that turns with the
    beacon (about 78 rpm) and sweeps the street and walls, plus a soft point fill.
    - Budget: 0 on low, 1 on medium, 2 on high, 3 on ultra. The nearest beacons get them.
    - They also show by day at 30%.
  - **Wet roads:** `setRoadWetness(w)` turns on reflection streaks. Each lit lamp facing the viewer leaves a long,
    soft streak on the asphalt toward the camera: warm-white headlamps, dim-red tail lamps, bright-red brake lamps.
    - Strength = wetness × night. Length grows with wetness (4 to 13 m).
    - Shared materials, so one colour update per frame.
  - **Shot:** `night_beacons_wet.jpg`.
  - **Engine:** when the clustered lights land, the pool's spot and point lights become cluster entries. The
    `LightCandidate` fields (head, rear, beacon) already describe each light.
- **Static scenery car** (`factory.createStaticCar`) for interiors' lift: wheels on, hanging or off (bare drums),
  hood open, seeded wear, plates and lettering, no physics. Shot: `static_lift.jpg`.
- **Close-up tier (ultra quality; "raise the hero-car tier"):**
  - **Textures:** 2048² CC0 maps replace the 512² ones (tyres, vinyl and seat grain, chrome wear, grime).
  - **Flake:** a generated 2048² metallic-flake map, sampled unfiltered so it glitters rather than averaging out.
  - **Meshes:** denser hero meshes (`heroSub` 2: about 93k against 55k triangles, 64-segment wheels, built in the
    worker in about 240 ms). `setHeroDensity`, `textureTier()`.
  - **Shot:** `closeup_tiers.jpg`, high against ultra.
  - **Still to do:** interior geometry. The seats and dash are still boxy; the 2k maps sharpen the grain but not the
    shapes. Modelled bench seats, a dash with gauges and a door card are the next close-up step.
- **Makers from narrative** (brands.json @ 25a4fae6):
  - Chrysalis on the Tiverton, plus the new **Chrysalis Butterfly** sedan: badge-engineered off the Bancroft body, as
    period makers did, with a vertical-bar grille, dual rectangular lamps and its own palette. It takes 35% of the
    sedan class.
  - **Interstellar Harvester** on the medium and heavy trucks (B-60, stake bed, tanker, B-80, pumper, ladder).
    Ostrander keeps the bus and light vans.
  - **Harlan-Davies** on the Patrol 650, **Trumpet** on the Calder Twin 650, **Swindle** on the Wexford bicycle and trike.
  - Livery taglines now come from brands.json's `livery` field (house copy). The earlier Shafter line, which echoed a
    real slogan, is gone.
- **Vehicle combat hooks (gameplay):**
  - The `carContact` event (`CarContactEvent`) is emitted by the car that was hit, at most once per 0.6 s, for any
    car-car contact including a glancing PIT. Fields: `{attacker, target, contact: 'rear_quarter' | 'rear' | 'side' |
    'front', closing, angleDeg, targetSpeed}` → `g.carCollision`.
  - Contact sampling now tracks the strongest vehicle contact separately from the ground and walls.
  - Closing speeds use each car's velocity going into the step (`preVel`). Before, ram blame read velocities the
    solver had already evened out.
  - Test: a patrol car clips a sedan's right rear quarter, giving `rear_quarter`, 5.6 m/s closing, 10°, target at
    8.7 m/s: a PIT by gameplay's thresholds.
  - `vehicle.engineHit(damage, shooter)` takes gameplay's `engineHit` notice: radiator first (steam), then the
    engine, which dies at zero.
- **Oversight fixes (review of night_beacons_wet and closeup_tiers):**
  - **Wet streaks are no longer uniform bars.**
    - Shading: low-frequency dry patches cut them into segments, a shimmer scrolls with time, and a ripple runs
      along the length.
    - Shape: the width grows with distance and with a rougher (less wet) surface.
    - Engine hook: `setWetMask((x, z) => wetness)`. With it, there is no streak where the lamp sits on a dry spot,
      and each streak stops where the road dries. `setStreakWetBias()` tunes the procedural patches.
    - The test lot's `setPuddles()` stands in for the engine's mask.
  - **Wheel-arch chrome:** 40 samples and 8-sided tube on hero meshes (18 and 5 on LOD0); it was 8 samples and
    3 sides, which showed facets.
- **KTX2 (engine pipeline, docs/TEXTURES.md):**
  - **Packing:** the six CC0 greyscale maps are packed two per texture (`rubber`, `leather`, `surface`) and encoded
    with the engine's encoder into 512, 1K and 2K tiers in `public/vehicles/ktx2/` (17.9 MB on disk).
  - **Memory:** about 5.3 MiB per pack on the GPU at 2K, so about 16 MiB for all three. The old path used 16 MiB per
    map as uncompressed RGBA.
  - **Loading:** `createVehicleFactory({ quality, renderer })` preloads them in `ready` through the engine's
    `loadTexture`, found with `import.meta.glob`, so this branch builds without it. High and Ultra get 2K and
    Medium 1K. Without the loader, the JPEG maps are used as before.
  - **Flake map:** now one channel (R8), 4 MB instead of 16.
  - **Not yet verified:** the KTX2 runtime path can't run on this branch (no loader or transcoder here). It needs a
    check after the merge with the engine branch.
- **Cabin for close-ups and the in-car camera** (hero mesh, about +7k triangles: 61.7k hero, 99.9k close-up tier):
  - **Seats:** tuck-and-roll bench seats. Each place has overlapping, sunk rolls on the cushion (11) and the back,
    with piping along the cushion's front edge and chrome side trims on the back.
  - **Column:** a ball knob on the column shifter, and a P R N D 2 1 quadrant with a red pointer on the column.
  - **Dash:** round chrome-ringed vents at both ends, an ashtray and a lighter. The three-spoke wheel and the dials
    with needles were already there.
  - **Door cards:** a chrome belt strip, pleated vinyl inserts, carpeted kick panels and map-pocket lips. They are
    cut out with the doors and open with them.
  - **Headliner:** lengthwise seams, a dome light, two padded sun visors, and a rear-view mirror on a stalk with a
    silvered face and a day/night tab.
  - **Bug fix:** the door cut now also splits at the glass-top height and the cabin-width line, which removes a
    sawtooth along the top of the side glass.
  - **Shot:** `cabin.jpg` (driver eye, through the open door, from the back seat, from the passenger seat). I couldn't
    frame the mirror and visors in a clean shot; they are in the mesh.
- **Cabin review fixes:**
  - **Fill light:** a cabin fill on the interior and seat materials (emissive = albedo × fill, brighter toward window
    height). `setGroundLightLevel` fades it at night, and `setCabinDaylight(0)` turns it off when the probes land.
  - **Interior colours:** a seeded period vinyl colour per car (`Variant.interior`).
    - Private cars: oxblood, tan, saddle, dark green, blue, black, parchment; 40% are matched to the paint.
    - Cabs: black or tan. Police: grey or blue. Trucks: plain greys and browns.
    - Dash, door cards and carpet take a darker shade of the seat colour.
  - **Seat backs** (what rear passengers see): vertical pleats in two panels, top piping, and a grab strap with chrome
    ends.
  - **Steering wheel:** a rounder rim (14 × 64 segments), a chrome horn ring, and a round horn pad with a chrome edge.
    The maker's emblem (initial and name, from the model's brand) is on a decal that turns with the wheel.
  - **Dash:** a padded crash-pad roll and a cluster hood in the interior colour, a slotted defroster grille at the
    windshield base, and a chrome-edged woodgrain strip on the passenger side.
  - **Bug fix:** lettering painted on a door (cab roundel, fare card) now rides on the door when it opens. It used to
    stay where the closed door was.
  - **Shots:** `cabin.jpg` and `cabin_colours.jpg`.
- **Crash damage, benched** (`crash` section of the shots tool, run on the phone tier and on high; `crash_bench.jpg`,
  `report.json` under `crash`). Same car (Bancroft #2), fresh for each case.
  - **New: roof crush.** A hit on the roof pushes the roof and pillars straight down around the contact, stopping at
    the belt line. Screens crack, and a deep crush bursts the side glass. It runs on every tier, while other local
    dents are skipped on phones, where the zone morphs carry the crumple. `vehicle.roofCrushed` reports the depth.
  - **Bug fixed: doors dropped after a repair.** `repair()` reset every part holder to the origin, but doors and the deck
    lid hang on hinge pivots, so after a repair they sat half a metre underground. Only the bumpers' sag holders are
    reset now, and the bench checks it (`doorsHome: true`).
  - **Bug fixed: flames after a repair.** `repair()` now also puts out the smoke and fire particles at once.
  - **Results:**

    | Scenario | Result (high) | Step max, low (ms) | Step max, high (ms) |
    |---|---|---|---|
    | front15 | dented, damage 0.19, zones F0.37 R0 L0.05 Rt0.05, headlamps out, glass front:cracked, pull 0.005 | 1.4 | 2.5 |
    | front30 | battered, damage 0.45, zones F0.9 R0 L0.12 Rt0.12, off: bumperF/hood, headlamps out, glass front:cracked, pull 0.042 | 2.1 | 8 |
    | front45 | burning, damage 1, zones F1 R0 L0.28 Rt0.28, off: bumperF/hood, headlamps out, glass front:shattered, pull 0.049 | 4.4 | 5.3 |
    | tbone | dented, damage 0.23, zones F0.06 R0.06 L0.46 Rt0, glass left:cracked | 4.4 | 2.5 |
    | rear | dented, damage 0.28, zones F0 R0.55 L0.07 Rt0.07, off: bumperR, tail lamps out, glass rear:cracked | 1.3 | 6.3 |
    | rollover | dented, damage 0.16, zones F0.04 R0.04 L0 Rt0.31, roof 0.32 m, glass front:cracked/rear:cracked/left:shattered/right:shattered | 3.8 | 5.9 |
    | fire | burning, damage 1, zones F1 R0 L0.37 Rt0.37, off: bumperF/hood, headlamps out, glass front:shattered, pull 0.049 | 1 | 2.5 |

    `repair()` restores stage, damage, zones, glass, lamps, detached parts, roof crush, engine and pull to new, with the
    doors on their hinges.
  - **Per-impact cost** (`stepMs`, the car's own update on the impact step; headless SwiftShader host CPU, so read it as
    relative; it varies run to run, and the previous run gave 0.4 to 1.4 ms on the phone tier):
    - This run, phone tier (morphs plus the roof crush): 1.0 to 4.4 ms on the impact step.
    - This run, high tier (morphs plus local dents): 2.5 to 8 ms.
    - On a phone CPU, expect two to three times the phone-tier figures: about 3 to 13 ms once, on the step of the
      impact.
    - Next step if needed: spread the dent and normal recompute over two or three frames, and recompute normals only
      on the moved triangles.
- **Crash damage, round 2 (oversight):**
  - **Amortised deformation:**
    - Collision dents (and roof crushes) are jobs of three steps, one per car update: copy the mesh if needed, move
      the vertices, re-light around them.
    - `partialNormals` recomputes normals only for the moved vertices and their one-ring neighbours (cached
      vertex-to-triangle adjacency). A test checks it matches a full recompute to 1e-4.
    - At most `DEFORM_SLOTS` cars deform at once (1 on low, 2 on medium, 3 on high and ultra); the rest queue.
    - A hero-mesh swap replays its dents through the same queue instead of all at once.
    - Dents now also reach the doors and the deck lid (their dented copies follow repair and hero swaps).
  - **Wheels come off** on a heavy blow (severity above 0.55) that lands out at the body side, near a wheel. The
    location is used, not the zone label.
    - The wheel leaves as a spinning debris body with a cylinder collider.
    - Its physics wheel is marked `missing`, so the corner drops onto the hub and drags.
    - A new `spark` emitter showers from the hub while the car moves.
    - The car pulls to that side (0.09 front, 0.04 rear). `repair()` refits it.
  - **Fuller rollover:** besides the straight-down roof crush, both A-pillar tops bow in, the roof rail and the door
    tops on the struck side buckle, the screens crack and the side glass bursts.
  - **Bench:**
    - New cases: `wheeloff` (a sedan at 47 mph into the front wheel: wheel off, pull −0.125, sparks) and `pileup`
      (35 mph into five parked cars).
    - Each case now removes the cars earlier cases spawned. A leftover car under a new spawn had launched it.
  - **Cost** (car update on the step, headless host CPU; noisy run to run):
    - Phone tier max per case: {'front15': 1.6, 'front30': 1.1, 'front45': 0.7, 'tbone': 0.5, 'wheeloff': 1.3, 'rear': 0.4, 'rollover': 2.3, 'pileup': 2.4, 'fire': 0.4}.
    - High: {'front15': 1.2, 'front30': 1.5, 'front45': 0.9, 'tbone': 7.2, 'wheeloff': 2.3, 'rear': 0.7, 'rollover': 1.9, 'pileup': 2.9, 'fire': 0.7}.
    - Pile-up: peak frame across all six cars 1.5 ms on low, 2.7 ms on high, with 3 cars deforming at once (the cap)
      and 3 dents queued. Every struck car was deformed by the end.
    - Before amortisation the same cases peaked at up to 4.4 ms on low and 10 ms on high. Single outliers (one 7 to
      9 ms step in some runs) appear on the T-bone; they look like collector or JIT pauses on the host, not deformation.
- **Hoist rope sag:** the hauling line bellies out between the block and the men's hands, and the
  rack's string hangs slack until it is pulled taut.
  - Shot: `doors.jpg` (two truck panels).
  - Known: the cars' rear doors are short (0.4 m) because the door may not cross the rear arch.
    Real rear doors wrap around the arch cut-out.

### vs GTA V / VI / RDR2 (vehicles)
- **What the references do:**
  - GTA V player cars are high-poly hero meshes with full interiors and working gauges.
  - Damage is vertex deformation everywhere. Doors, hoods and bumpers hang and fall off.
    Windows shatter into falling shards. Tyres burst and leave rims that spark.
  - Paint carries dirt layers. The cars sit in the world's reflections.
  - GTA VI (trailers) adds wet surfaces, ray-traced reflections and dense, varied traffic.
  - RDR2's wagons model visible mechanics and accumulate mud.
- **Where we match:** round wheels with tread and sidewall geometry, wheel covers and
  whitewalls; local dents that hold at the arches; radial safety-glass cracks; contact
  shadows; headlights that light the road; wet paint with beads; no LOD pops; dirt grime; burn
  stages; a nearest-cars LOD policy like GTA's.
- **Where we fall short:**
  1. **Sheet-metal shape.** Next to the period photos our bodies read boxy and flat-sided. The
     real cars have tumblehome, fender peaks, swept quarters, deep bumpers and heavy chrome
     sections. This is the spec and loft design, not polygon count: hero smoothing can't add
     curvature the spec doesn't describe.
  2. **Interior.** A cramped layout (seat, wheel and dash spacing are wrong) and boxy forms.
  3. **No detachable parts** (hood, door, bumper) and no glass shards.
  4. **No real world reflections:** an env map only, until the engine's probes or SSR land.
  5. **No tyre lettering, no rim sparks.**
- **Plan, in order:**
  1. A shape pass per class against the period photos: tumblehome profile, fender-peak and
     belt crease, quarter sweep, bumper sections.
  2. An interior rework: proper H-point layout, sculpted dash and door cards.
  3. Detachable bumper, hood and doors with hinge physics.
  4. Glass shard particles.
  5. Wire paint, chrome and glass to the engine probes when they exist.

## Session 5b: visual bar 6, 7, 8 (surface detail, wet paint, LOD crossfade) + a shading bug
- **The vertical shading bands on every car's sides were a real bug, now fixed:**
  - Loft stations are unevenly spaced (1 cm next to 40 cm around the arches and lamps).
  - Area-weighted vertex normals made each belt-line vertex lean toward whichever neighbour
    was wider. Normals alternated station to station, which read as stripes in the reflections.
  - `angleWeightedNormals()` (gen/builder.ts) now builds the normals for every generated mesh and
    after every dent. Side rows also keep a fixed order at every station: they used to drop rows
    at the arches, which twisted the quads.
  - Visible in `visual_detail.jpg` (bottom right) and the new turntables.
- **6, normal detail.** TSL bump maps, faded out with distance so they don't shimmer:
  - paint: orange peel, plus metallic flake on metallic variants;
  - chrome: pitting in the roughness and the bump;
  - grilles: egg-crate bars;
  - vinyl roofs: pebbled grain;
  - tyres: a new `tyre` material on the wheels (`mats.wheelArray`), with tread blocks and grooves
    on the crown and fine rings and dust on the sidewall.
  - Wheels now have 18 segments at LOD0 (was 14). LOD1 wheels have 10 segments, a cover disc
    and whitewalls, so LOD1 reads like LOD0.
- **7, wet paint.** `setWetness(w)` now darkens the paint and the dirt, sharpens the clearcoat
  (roughness 0.12 → 0.03) and raises water beads, which are stronger on upward faces and absent on
  dirt. The glass already had rain streaks. Shot: `visual_wet.jpg`.
- **8, no LOD pops.** `FadeLOD` (src/vehicles/fadeLod.ts) replaces THREE.LOD for bodies and wheels.
  - 10% hysteresis band.
  - 0.35 s screen-space dither crossfade: a per-object `lodFade` uniform read by a `maskNode` in
    every vehicle material. The outgoing and incoming levels show complementary pixels, so there
    are no holes.
  - Camera cuts (more than 0.25 s since the last update, or a jump of 2 levels) switch instantly.
  - Only the view camera drives it. Engine: call `setVehicleViewCamera(camera)`. Without it,
    shadow-pass cameras flipped the levels, which hid whole cars in the first try.
  - Off on low quality, where an always-on discard costs early-z on tiled phone GPUs; that path
    keeps the hysteresis only. Shot: `visual_lod_fade.jpg`.
- **Budgets (triangles):**
  - LOD0: 6.1k (courier) to 8.8k (Bancroft), CT-40 bus 9.1k. The rounder wheels cost 480 per car.
    Bancroft and the bus are now about 10% over the ≈8k target.
  - LOD1: 1.5–2.0k for cars, 2.7k for the bus. Whitewalls and wheel covers are back, so LOD1
    matches LOD0 through the fade.

**Critique, honest:**
- Tyre tread reads only in grazing light. In shadow under the arch it is black on black, as in
  life.
- The egg-crate bump is subtle next to the modelled vertical bars on the Tiverton grille.
- Metallic flake needs a sunny close-up to show. SwiftShader shots under-sell all three.
- LOD1 still has opaque glass (no cabin) and no side trim strip, so the dissolve is visible as a
  glass-darkness change at 40 m.
- Traffic instances switch LOD1→box at 160 m with no fade. A per-instance dither would need an
  instance attribute: next.

## Session 5: visual bar (VISUAL_BAR.md): contact shadows, lights that light, local dents
Gap list sent to oversight: 1 reflections (partial), 2 damage deformation (partial), 3 interiors
(done, basic), 4 lights cast light (missing), 5 contact shadows (missing), 6 normal detail
(partial), 7 wetness (partial), 8 LOD pops (at risk), 9 parked cars (sim/engine). This session
closes **5, 4 and 2**. 6, 7 and 8 are next.

- **Contact shadows (5)** are in `src/vehicles/lighting.ts`:
  - Each model bakes a footprint texture once: a soft rounded rectangle under the body plus a
    tight dark patch under every tyre (dual rears count wider).
  - The quad lies on the plane through the wheel contacts (mean point and normal), turned to the
    heading. It fades with height when airborne and when the car rolls over.
  - Every simulated car and bike gets one, and every traffic instance (one instanced quad per
    model batch). Cost: one transparent draw per car, or per model for traffic.
  - Shot: `visual_contact_shadows.jpg` (off/on).
- **Lights that cast light (4):**
  - `CarLightPool` is a fixed pool of SpotLights (headlights) and PointLights (brake/tail glow).
    Unused lights sit at intensity 0, so the light count and the shaders never change.
  - `updateCarLights(pool, cars, camera, extraCandidates)` hands the lights to the player first,
    then to the nearest cars with lamps on, traffic included via
    `traffic.lightCandidates()`.
  - Budget (`LIGHT_BUDGET`): low (phone) 1 spot and 1 glow; medium 3/2; high 6/4; ultra 8/6. The
    first spot casts a 512² shadow on high and ultra only.
  - Every other car with lamps on draws cheap **additive ground pools**: a low-beam wedge, and a
    brake or tail glow. Cars that hold a real light skip their pools.
  - `setGroundLightLevel(night)` sets the time of day and scales the pools and the real lights.
    The scene's sun is not physically scaled, so at noon the car lights are off (they would
    otherwise paint visible pools on sunlit concrete). **The engine's time of day should call it.**
  - Test lot: `&night=1` or `__VEH.setNight(f)`.
  - Shots: `visual_night_lights.jpg` (chase view with the real beam vs emissive only, oncoming
    beam, brake glow) and `visual_night_traffic.jpg` (150 cars).
- **Local dents (2):** `vehicle.dent(worldPoint, metres, radius)`.
  - It works on a copy-on-write clone of the shared body (and hood) geometry, on top of the four
    zone morphs. The crater falls off smoothly and has crumple noise, pushing toward the body
    core with the vertical damped, so cars crumple rather than flatten.
  - Wall and car contacts queue dents along the impact episode, applied at most every 80 ms, not
    on low quality. `applyHit({type:'impact'})` dents at the hit point. `repair()` restores the
    shared geometry.
  - Cost: **3.4 ms per dent** on the CPU (5.2k vertices, mostly computeVertexNormals). Rate-limited
    so it can't run every frame; on phones it is off. Next: renormalise only the touched faces.
  - Shot: `visual_dents.jpg`.
- **Fixed a shot-rig bug:** the crumple close-up launched the car 6 m short of the wall, so earlier
  close-ups showed an undamaged car. `damage_crumple_closeup.jpg` now shows the real crumple.

**Critique, honest:**
- The headlight beam is a single spot per car, aimed as a low beam (hitting the road about 9–14 m
  out). It reads well head-on, but the chase view only shows a short pool. No volumetric haze and
  no lens flare yet; that belongs to the engine's post stack.
- At night the test lot has no street lights, so the frames are darker than any real 1974 street;
  the city's lamps will carry the ambient.
- The traffic ground pools are flat additive decals: they don't wrap kerbs or light walls.
  Acceptable past about 45 m, where they are used.
- Frame-time cost of 6–8 forward lights can't be measured here (SwiftShader). The budget table is
  the guard. On phones: one spot and one glow.

## Session 4: after the usage reset (engine-independent gaps)
- **Merged** the engine at adb6373. The engine accepted request 7, so the registry now resolves
  every shared class: the emergency vehicles, mail, ice cream, motorcycle, police motorcycle
  and bicycle (messenger 80%, carrier trike 20%).
- **The traffic renderer instances two-wheelers:** frame, steering assembly and wheels merged
  at LOD1; the police bike's beacon follows the Siren bit.
- **Interiors visible through the glass** (passenger cars, LOD0):
  - bench seats with headrests, upholstered in a period colour chosen by the variant;
  - a dash with a padded top, a steering wheel and column, a parcel shelf and a headliner.
  - Per-pane glass is tinted and see-through at opacity 0.58. Cracked glass goes milky and
    shattered glass opens. LOD1/LOD2 keep opaque glass because they have no cabin.
- **Wheels:**
  - full covers with a rolled lip, a concentric groove and a domed centre cap;
  - wider period whitewalls.
  - A lathe winding bug had made dished truck hubs render hollow from outside. Wheel lathes now
    take an explicit inboard point. High-sill vehicles get a back disc.
- **Brightwork on trucks and emergency vehicles:** black window surrounds, door shut lines and
  handles. Subway windows get rubber gaskets.
- **Rapier:** the engine's `src/shared/rapier.ts` has **not landed yet**. All vehicles imports go
  through `src/vehicles/rapier.ts`, so the switch is a one-line change.
- **Budget:** the sedan's LOD0 is now about 8.3k triangles (whitewalls, covers, cabin), 4% over
  the ≈8k target. Every other model is within 5.2–7.9k.

## Session 3c: touch driving (user decision: analog gas and brake pedals by default)
- **Physics:**
  - Torque-converter **idle creep**: 2.3 mph with no pedals; any brake holds the car.
  - **Park** via `setParked()`.
  - **Reverse needs a firm brake** (over 0.6) held at a standstill for 0.5 s, so a light thumb
    hold at a red light just holds.
  - Assist counter-steer goes through `steerExtra` (radians) and bypasses the speed-sensitive
    reduction.
- **`DriverAssist`** (`src/vehicles/assist.ts`, pure, 4 Node tests): pedal response curves,
  steering smoothing, a speed-sensitive ratio, yaw-stabilisation counter-steer with a throttle
  lift, and auto-accelerate with a cruise governor. Touch defaults: assist on at 0.6,
  auto-accelerate off.
- **Measured (Bancroft, scripted thumb inputs):**
  - A 20% thumb on the gas gives 3.3 mph and 30% gives 6.3 mph (fine creeping).
  - A gentle stop from 30 mph at 45% brake takes 4.2 s and 89 ft with no lock-up. Holding there
    5 s doesn't select reverse; a firm hold does.
  - Full lock in parking: 4.9 m radius.
- **Wet tail-out slides** (handbrake and full lock, then hands off), heading change after 2.5 s:

  | case | assist off | assist on |
  |---|---|---|
  | Bancroft at 40 mph | 63° (still rotating) | 17° (stopped rotating) |
  | Tiverton at 45 mph | 69° | 31° (stopped rotating) |
  | Bancroft at 50 mph | 81° | 62° |
  | Ferris at 40 mph | 87° | 63° |

  The harsh cases are reduced, not saved: the assist is deliberately light. Its strength is a
  setting.
- **Honest:** a first version measured slip at the centre of mass and fought ordinary cornering
  (a feedback loop). It was replaced by yaw-rate stabilisation, which only acts on rotation
  beyond what the steering asks for.

## Session 3b: look pass against the references (oversight review of the lineup)
**Fresh comparison:** `shots/vehicles/lineup_vs_references.jpg`. Each render is now framed like
its photo: the Tiverton as in 549851, the Bancroft cab as in 554331, the CT-40 as in 549921.

**Checked before changing anything:**
- **Dimensions were already period-correct.** The Bancroft is 5.75 m overall, 2.0 m wide, with
  a 1.62 m track and 1.39 m height, against 1973–74 full-size cars at roughly 5.6–5.8 m, 2.0 m
  and 1.37–1.40 m. The "short and upright" read came mostly from wide-angle framing and from
  missing brightwork. So the only proportion change is the sedan roof, 3 cm lower with a
  slightly longer roof line.
- **The PMREM street environment was already on in the test lot.** It was too low-contrast to
  read in chrome, so it has been retuned.

**Changed:**
- **Brightwork:** chrome window surrounds and belt mouldings (black trim on police cars),
  chrome wheel-lip mouldings, door shut lines, and door handles on every passenger car.
- **Arches:** clean vertical cut-outs with no inward tuck, which removes the dark smudge over
  the wheels.
- **Materials:** glossier clearcoat (0.75, roughness 0.12), finer vinyl grain, and an
  environment with a bright sky band and a mid-tone street, so hubcaps and bumpers read as
  chrome.
- **Budget:** LOD0 stays within the brief at 6.5–8.0k triangles per car. The trim tubes were
  coarsened to fit.

**Follow-up polish (oversight's second review):**
- Arches have 8 stations per side instead of 6; the flat runs have fewer.
- A crisp upper character line just below the belt catches a highlight, and there is one
  fewer crown point.
- Round headlamps are dome lenses over a chrome reflector, in a glassy material instead of
  flat white.
- Fareway taxi: a lower nose, a low wide egg-crate grille level with the lamps, and a thin
  wrap-around chrome bumper, as on the cabs in 554331.
- LOD0 is now 6.7–8.0k per car, with the bus at 8.4k.

**Still short of the photos (honest):**
- **No film grade or grain yet.** That's the engine post stack, and it's the biggest remaining
  difference in mood. The references are warm and low-contrast; our renders are clean and grey.
- **Shoulder highlights are weak.** The photographed cars show a strong reflected highlight
  along the fender crease. Our body sides are close to flat, so the highlight is weak. Next:
  a sharper upper character line with a slight tumblehome.
- **Taxi front (Fareway):** addressed in the follow-up. The Bancroft cab keeps the sedan front.
- **Missing details:** no interiors or people, and the glass is opaque, so nobody visible
  behind the windscreen as in 549851. Hood creases and the long hood centre crease seen on the
  cab in 554331 are also missing.
- **The test-lot set is bare** next to dense period streets. That's the city's job, not the
  vehicles'.

## Session 3: the user's "Yes all of it" (2026-11-26)
The user confirmed the scope relayed by the oversight session: condition and breakdowns, the
damage API, theft, ownership, and the new roster. Everything below is built and measured, and the
numbers are in `shots/vehicles/report.json`.

### What was built
- **Trim tiers × condition** (`src/vehicles/state.ts`, pure and Node-tested).
  - Tiers: economy, standard, luxury, police (heavy-duty package) and commercial.
  - Condition comes from the variant seed: mileage, shocks, tyres, alignment pull, brakes, tired
    engine, radiator, battery.
  - Period upgrades: radial tyres, heavy-duty suspension, a four-barrel carburettor, the
    police-package engine.
  - Garage actions: `install()` / `uninstall()`, `service()`, `respray()`, `setTrim()`. These
    retune the physics live.
- **Police out-run the average civilian car:** police reach 0–60 in 9.0–9.2 s with a 107–112 mph
  top speed. Civilian Bancrofts take 11.9–19.3 s and top out at 76–89 mph, depending on trim and
  wear.
- **1974 failure modes** (`EngineSystems`): coolant temperature with steam and power loss, vapour
  lock after a hot stop, a flooded carburettor (clear it by flooring the throttle), a weak battery
  with push starts, misfires and backfires, brake fade, and fuel (about 13 mpg cruising, with a
  sputter then stall when empty).
  - Each mode can be forced (`forceFailure()`) or suppressed (`failureRate = 0`) by missions.
  - Calibration, in August stop-and-go traffic: a healthy car sits at 88–98 °C, a worn radiator
    boils over after about 8 minutes (cruising cools it), and a holed radiator boils over in about
    3 minutes.
- **The damage API** is `applyHit({ point, normal, impulse, type, source })`. The contract
  already uses `damage` for the damage number, so the method can't share the name.
  - It resolves glass per pane (cracked, then shattered), tyres (flat: the car runs on the rim
    and pulls), radiator (starts the overheating clock), engine (power, smoke), fuel tank (leak,
    rare fire) and lamps, and leaves bullet holes.
  - A bent front pulls. Flat front tyre: 4.4 m drift over 3 s hands-off at 40 mph.
  - Rams credit the attacker: `impact` events carry `attackerId`, `attackerDriverId`,
    `otherVehicleId` and `closingSpeed`. A test ram credited the right vehicle and driver.
- **Weather:** rain on oily asphalt is worst in the first minutes. Braking from 40 mph: 86 ft
  dry, 148 ft in early rain, 119 ft later in the rain, 93 ft on radials.
- **Theft and ownership:**
  - locks, keys left in, slim jim, window smash (a loud event), hot-wire, and ignition with auto
    crank;
  - `entryPoints()` for doors, windows, dash, trunk and hood;
  - rear seats plus `windowPose()` for drive-bys;
  - visible, swappable plates;
  - a trunk with capacity and metadata;
  - `serialize()` → JSON → `factory.restore()` reproduces the car exactly (0 diffs, about
    1.3 KB, identical physics).
- **Roster:**
  - the `bancroft_cab` sedan taxi;
  - an ambulance, a cab-forward pumper, a rear-mount aerial ladder truck, a right-hand-drive mail
    van and a soft-serve truck;
  - the Calder 650 and Patrol motorcycles, the Wexford messenger bicycle and the carrier trike;
  - the Pell Type 7 subway car with 1970s graffiti, interior and sliding doors.
- **Two-wheelers:** the body is held upright and the lean is visual (42° at the limit). Too much
  steering or a hard hit causes a lowside, highside or impact crash. A `crash` event hands the
  rider to the characters stream with their pre-impact velocity.
  - Top speeds: Calder 650 93 mph (0–30 in 1.6 s), messenger bicycle 17 mph, trike 14 mph.
- **Subway:** a rail-driven train with kinematic cars and sliding door colliders. The sim drives
  `setState({ s, doorsOpen })`. A 4-car update costs 0.008 ms.

### Budgets (headless SwiftShader; CPU numbers are valid)
- Car update plus world step: about 0.03 ms. Bike update: about 0.003 ms.
- Traffic, 150 instances: 0.08 ms. Draw calls are up to about 5 per model per LOD, because of
  the new head and sign lamp parts.

### Honest critique
- **Physics:**
  - Two-wheelers don't simulate balance. That's deliberate for phones, but they can't do
    wheelies or stoppies and won't fall at a standstill.
  - The trike doesn't lean or tip.
  - Subway cars aren't in the traffic renderer, and two-wheelers aren't either.
- **Subway interior:**
  - The interior is lit, but the window glass is opaque, so you can't see out from inside (fine
    in tunnels, wrong in stations).
  - Graffiti tags are syllable-generated placeholders until the narrative stream supplies its tag
    set.
- **Damage:**
  - Bullet holes are flat discs.
  - Glass shatters to a dark opening rather than falling out.
  - A fuel-tank fire is a probability, not a simulated leak and ignition.
- **Ladder truck:** a rear-mount aerial, not NYC's iconic tractor-drawn tiller.
- **Plates:** 1974 New York plate colours still need checking.
- **Shots:** the systems sheet's theft frame shows the unsmashed side.
- **Not done:** an in-car radio (the user said not now).

## Session 2: engine merge and integration (2026-11-26)
- **Merged** `claude/tenderloin-74-engine-qi54lt` at a24eda4 with a merge commit. The only
  conflict was package.json; the test lot was ported to `Input.poll(dt)`.
- **Traffic contract:** `createTrafficRenderer().setInstances(readonly TrafficInstance[])` now
  follows `src/shared/traffic.ts`.
  - `resolve(vclass, variant)` lives in `src/vehicles/registry.ts`. Every class resolves, and
    the variant seed picks the model (taxi: 70% Bancroft cab, 30% Fareway) and the paint.
  - Light bits drive emissive instanced parts: head, brake, reverse and tail running lamps;
    hazard and indicators blink amber on the tail lamps; the taxi roof light; the police
    beacon (Siren). Each model now has up to 5 instanced draws per LOD.
- **Style guide applied:**
  - taxi yellow `#e3a92a`, plus the STYLE_GUIDE car tokens (brown, maroon, cream, avocado,
    harvest gold, ageing white) and truck red in the palettes;
  - 1973 rate-card text;
  - a new `bancroft_cab` model, because period cabs were mostly ordinary full-size sedans.
- **Hills in the test lot:** a 12 m crowned street (2.5% crown) west of the grid, with an 8%
  climb to a 6 m crest, a 12% descent, and a 5% cross-fall parking section. Measured with the
  `hill` API on `window.__VEH`:

  | test | Bancroft | B-60 box truck |
  |---|---|---|
  | Climb to crest at 0.7 throttle | 10.9 s, 40 mph at the crest | 12.6 s, 28 mph |
  | Parked on 12%, handbrake on | 0.08 m settle, then holds | 0.08 m |
  | 5% cross-fall, handbrake on | 0.05 m drift, 1° lean | 0.03 m drift |
  | 35 mph panic stop down 12% | 74 ft | 82 ft |

  **Known behaviour:** holding the foot brake at a standstill engages reverse, which is the
  game convention, so on a hill the car backs up. Park with the handbrake. Released on 12%,
  the car rolls back slowly (1.5 mph after 3 s), because engine braking at idle is generous.
  That's acceptable but not tuned.
- **Audio hooks:** `Vehicle.rpm`, `Vehicle.load` (0..1) and `Vehicle.gear` (−1 = reverse).
- **Engine requests** moved to the root `ENGINE_REQUESTS.md` (`## From vehicles: N.` format).
  Items the engine already answered were dropped; `docs/ENGINE_REQUESTS.md` was deleted.
- **Relayed by the oversight session, not yet started, waiting for the user to confirm scope:**
  - bullet damage API, and an attacker id on impacts;
  - trim tier × condition physics, period failure modes (overheating, vapour lock, flooding,
    weak battery), damage that changes handling;
  - theft entry points, trunks and plates;
  - maintenance upgrades;
  - roster additions: motorcycles, bicycles, ambulance, fire engine and ladder truck, mail
    truck, ice-cream truck, graffiti subway cars;
  - two-wheeler physics.

## Status (session 1)
| Area | State |
|---|---|
| Procedural generator (`src/vehicles/gen/`) | **Done, v1.** One loft generator builds every body: sedans, coupe, wagon, taxi, bus, trucks |
| Roster (10 models, all invented) | **Done.** Registry in `docs/VEHICLE_REGISTRY.md` |
| LODs | LOD0 5.6–7.6k tris (bus 9.0k). LOD1 1.1–1.5k (bus 2.1k). LOD2 is a 72-tri box. **Both are over the brief's targets for the bus, and LOD1 is over ~1k for most models** |
| Materials (TSL node) | Clearcoat paint with a dirt mask, chrome, glass with rain streaks and cracking, rubber, vinyl, woodgrain, emissive lamps. **Rain streaks are implemented but not yet checked visually** |
| Physics | **Done, v1.** Custom raycast suspension on a Rapier body, bias-ply tyre curve, lock-up and wheelspin, 3-speed automatic, weight transfer emerges from soft springs |
| Skid events, tyre marks | **Done**, with an optional `SkidMarks` helper |
| Collision → damage | **Done.** Contact-impulse sensing into 4 morph zones, then stages intact → dented → battered → smoking → burning → destroyed |
| Damage visuals | Bent panels (morph targets), popped hood, cracked glass, broken lamps, steam/smoke, fire with light, burnt shell. **Detaching wheels not done** (stretch goal) |
| Traffic instancing | **Done.** 3 instanced draws per model per LOD, with per-instance paint and brake state |
| Test scene `?vehicles=1` | **Done.** Lot, grid of 20 m blocks with 0.15 m curbs, crash wall, posts, ramp, parked cars |
| Shots and measurements | **Done** with `npm run build && npm run shots:vehicles` → `shots/vehicles/` |

## Architecture
```
src/vehicles/
  index.ts          createVehicleFactory() — the integration contract (spawn, traffic renderer, preload)
  models.ts         the 10 ModelSpecs (shape + physics parameters)
  assets.ts         variantOf(spec, n) (paint/vinyl/wheels/grime) and the geometry cache per trim
  Vehicle.ts        contract object: setInput/update/seatPose/on/dispose + damage, lights, fx
  physics.ts        VehiclePhysics: raycast wheels, tyres, transmission, contact-impulse sampling
  traffic.ts        TrafficRenderer: instanced visual proxies
  effects.ts        world-space smoke/fire sprite emitters
  SkidMarks.ts      optional tyre-mark ring buffer fed by 'skid' events
  gen/builder.ts    GeoBuilder: indexed triangles per material slot, grids with auto winding, sweeps, lathes
  gen/spec.ts       ModelSpec / PhysicsSpec types
  gen/body.ts       generate(): loft body + greenhouse + cargo + grille/lamps/bumpers/trim/extras + wheels + colliders
  gen/morphs.ts     4 damage morph targets (front/rear/left/right), baked with normals
  gen/materials.ts  per-vehicle MaterialSet (TSL), shared trim materials
  gen/decals.ts     canvas lettering (rate card, POLICE, roof sign, destination sign, fleet names)
  testlot/TestLot.ts  ?vehicles=1 scene, chase cam, HUD, window.__VEH automation API
tools/shots/vehicles.ts  screenshot + metrics rig
```
- **How the generator works.** The body is a loft of cross-sections along the length:
  - Plan width has rounded corners. The bottom profile rises over the wheel arches (or stays
    at hub height for fender skirts). The top profile gives hood, cowl and deck heights.
  - Each section has crisp creases at the shoulder.
  - The greenhouse is a (u, v) patch. u runs from A to C pillar and v from belt to roof. Bands
    along u become glass, pillar, opera window, door opening or blank panel.
  - Windshield and backlight are bowed patches, and the roof is crowned.
  - Trucks add cargo modules (box, or packer with hopper). Everything goes into one indexed
    geometry with one group per material slot, so one car is one mesh with up to about 16 draws.
- **Variants.** `variant` is a seed. It picks paint from the model's period palette, metallic,
  vinyl roof and colour, whitewalls, wheel covers and grime. Geometry is cached per trim
  combination, so 100 variants of a model share a few geometries.
- **Damage.** Rapier contact impulses on the chassis colliders (read each step through
  `contactPairsWith`, so no engine event queue is needed) are turned into Δv.
  - Δv over 1.6 m/s accumulates severity, which is assigned to a zone by the local contact point.
  - Severity drives the morph influences and the total damage.
  - Thresholds: 0.35 battered (lamps break when their zone is over 0.35, hood pops when front
    is over 0.45, glass cracks when total is over 0.4). 0.65 smoking, with power cut. 0.95
    burning, which becomes destroyed after 10 s.

## Decisions (and why)
- **Custom raycast suspension instead of Rapier's `DynamicRayCastVehicleController`.** The
  brief allowed either. The custom version gives control over the bias-ply slip curve, brake
  lock-up (no ABS in 1974), the wheelspin state, the skid metric, and three rays per wheel so
  0.15 m curbs ride up smoothly instead of snagging. It costs about 0.02 ms per vehicle per
  step.
- **Tyre forces.** Longitudinal force acts at the contact patch, giving full dive and squat
  with no anti-dive geometry, as in the period. Lateral force acts 0.1 m above it, standing in
  for a low roll centre.
- **Brakes are strong enough to lock** at full pedal (0.95 g capacity, 68% front). A keyboard
  panic stop skids, as a 1974 car without ABS would. Partial analog brake does not lock.
- **Holding brake at a standstill engages reverse.** Negative throttle also works. This is
  documented in `index.ts`.
- **Impact sensing reads contact impulses** rather than requiring an EventQueue, so the engine
  can step the world however it likes.
- **Traffic proxies use LOD1 and LOD2 geometry split three ways**: paint (instance colour),
  fixed parts (vertex colour), and tail lamps (instance colour carries brake state). That
  makes 3 draws per model per LOD.
- **Name clearance:** four candidate names matched real historic makers and were replaced
  (see the registry).

## Measurements (honest: headless Chromium in a container, WebGL2 via SwiftShader software rendering)
Physics and CPU timings come from the browser's JS engine and mean something. Frame times do
**not** (software rasteriser), so none are quoted. Everything is in `shots/vehicles/report.json`.

**Physics cost** per vehicle per 60 Hz step: `update()` 0.015–0.020 ms, and `update()` +
`world.step()` (one car on the lot) 0.026–0.031 ms. The budget is under 0.5 ms.

**Traffic `setInstances()` CPU:**
- 150 instances: 0.06 ms average, 0.2 ms p95. Budget is 1.5 ms on High.
- 40 instances: 0.03 ms. Mobile Low budget.

**Driving numbers** (flat asphalt, full throttle/brake, scripted; from `metrics` in the rig):

| model | 0–30 mph | 0–60 mph | top mph | 60–0 ft | dive° | squat° | roll° @ lat g |
|---|---|---|---|---|---|---|---|
| Bancroft sedan | 4.2 s | 11.9 s | 91 | 185 | 3.0 | 1.8 | 6.4 @ 0.77 |
| Bancroft Patrol | 3.9 | 10.2 | 100 | 178 | 1.8 | 0.9 | 2.8 @ 0.87 |
| Tiverton coupe | 4.3 | 11.3 | 96 | 185 | 2.9 | 1.7 | 6.3 @ 0.74 |
| Ferris compact | 4.1 | 18.0 | 68 | 182 | 2.2 | 1.2 | 4.2 @ 0.81 |
| Homestead wagon | 4.5 | 12.8 | 87 | 185 | 3.0 | 2.0 | 6.3 @ 0.74 |
| Fareway taxi | 4.3 | 12.6 | 86 | 182 | 2.1 | 1.3 | 4.3 @ 0.76 |
| CT-40 bus | 11.6 | — | 49 | 220 | 0.4 | 0.3 | 1.9 @ 0.51 |
| B-60 box truck | 5.6 | 33.8 | 63 | 186 | 0.9 | 0.5 | 2.4 @ 0.63 |
| Walk-In step van | 5.2 | 31.5 | 62 | 174 | 1.5 | 0.9 | 2.9 @ 0.72 |
| B-80 refuse truck | 7.9 | — | 53 | 209 | 1.2 | 0.9 | 2.7 @ 0.62 |

Period road tests of 1973–74 full-size cars generally quote 0–60 in about 10–12 s and 60–0 in
about 160–190 ft. These numbers sit in that range by design, not by citation; treat them as
tuning targets.

**30 mph wall impact** (Bancroft, 13.41 m/s into the static crash wall): one impact event,
Δv 13.3 m/s, zone front. Result: front zone 0.88, total damage 0.44, stage "battered". The
hood pops, headlamps break, glass cracks, and the radiator steams. Two more hits take it to
smoking and then burning.

## Shots (`shots/vehicles/`)
- `turntable_<id>.jpg`: four views per model. `turntable_all.jpg` is the roster contact sheet,
  and `variants_bancroft.jpg` shows 8 variants.
- `lineup_street.jpg` and `lineup_vs_references.jpg`: every model parked on the block street,
  next to DOCUMERICA photos 549851, 554331 and 549921.
- `drive_skids.jpg`: wheelspin launch, locked-wheel panic stop, handbrake turn, power-on tail
  slide, nose dive (side view) and body roll (front view), with tyre marks.
- `damage_stages.jpg`: intact, then the 30 mph wall hit, side hit, smoking, burning and burnt
  out. `damage_crumple_closeup.jpg` shows a taxi after a 30 mph hit.
- `traffic_150.jpg`: 150 instanced proxies on the block grid.

## Critique: against the references
**What reads right:**
- Proportions: long hoods and decks, low belts, thin pillars, big chrome bumpers, and 5-mph
  bumpers on the newest cars.
- Next to DOCUMERICA 549851 and 554331, the Bancroft and Fareway silhouettes, with their
  wheel-to-body ratio and greenhouse share, sit comfortably among the photographed sedans and
  cabs.
- The yellow-cab mass (yellow body, roof sign, rate card) gives the right "sea of taxis" read
  from above (`traffic_150.jpg`).
- The bus has a roller destination sign, split flat windshield, posts and livery band.
  Compared with photo 549921 it reads as a 1970s city transit bus without being that bus.
- Trucks: the ribbed aluminium box, packer body and walk-in van all read at street distance.

**What doesn't (yet):**
- **Too clean and too CG.** The references are grainy, warm, low-contrast 35mm. Paint has a
  dirt mask, but there is no film grade, grain or halation yet (engine post stack). Grime is
  noise, not streaks or rust.
- **Body surfaces are slab-like.** Missing pieces:
  - Door seams, door handles and wheel-arch lips.
  - Side-glass chrome frames on sedans; the drip rails are there.
  - Hood ornaments are skipped on purpose.

  Fender tops are flat where real cars had a crowned fender line.
- **Glass is opaque dark.** There is no interior, so you can't see seats or people as you can
  in 549851. Interiors would need a cheap interior card.
- **Damage is zone-level.** All the glass cracks together, a side hit dents the whole flank
  rather than one door, and the burnt shell keeps bright chrome and intact tyres.
- **Triangle budget.** LOD1 is about 1.2–1.5k, over the "≈1k" target. The bus is 9k at LOD0
  and 2.1k at LOD1. The next step is to fold small parts into the body loft at LOD1.
- **Traffic proxies** don't spin their wheels, show no indicators, and share one second colour
  per model.
- **Turn signals:** only hazards exist, because left and right indicator lamps share one
  material.
- **WebGPU path untested.** Every shot is WebGL2 on SwiftShader.

## Critique: against the originality rule
- **No real names, badges, crests or fleet names.** Four candidate names that matched historic
  makers were swapped out (see the registry).
- **The taxi** deliberately avoids Checker cues: no rounded '50s fenders, no checker band, a
  1970s sedan body.
- **The bus** avoids the GM "fishbowl" cues: flat split windshield, no curved one-piece glass,
  no upper-rear louvres. The livery is invented.
- **Risk to watch:** the Bancroft and Homestead use the generic 1970s Detroit full-size
  template. That's the brief's intent, but anyone tuning front ends should keep grille and lamp
  combinations generic. Don't tune toward a specific photo's car.

## Known issues / TODO (next session)
- [ ] Get LOD1 to about 1k: merge lamp and grille boxes into the loft cap and use 6-segment
      wheels. Bus LOD0 to 8k.
- [ ] Door seams and handles as normal-only detail, plus side-glass frames, fender crowns and
      arch lips.
- [ ] Per-window glass damage, and separate left and right indicator materials.
- [ ] Detachable wheels (stretch), and burnt-shell tyres and chrome.
- [ ] Cheap interiors (seat and dash silhouettes, a driver on a card) behind lighter glass.
- [ ] Check rain streaks visually once the engine has weather. The uniform is `setWetness()`.
- [ ] Verify the WebGPU backend on real hardware, and measure real frame cost of 150 proxies.
- [ ] Swap the test lot for the city's colliders (engine), and tune curb behaviour on real
      geometry.
- [ ] Engine asks are in the root `ENGINE_REQUESTS.md`; check `ENGINE_RESPONSES.md` each session.

## How to run
- `npm run dev`, then open `/?vehicles=1`. Optional parameters: `&model=<id>&variant=<n>`,
  `&mode=turntable|lineup|traffic`, `&quality=low|…|ultra`, `&webgl=1`.
- Keys: WASD/arrows drive, Space handbrake, F next model, V next variant, H lights, B beacon,
  C camera, R reset, 1–4 dent a zone, 5 runs the 30 mph crash test.
- Touch: the stick drives, plus BRAKE, HAND, NEXT and CAM buttons.
- `npm run build && npm run shots:vehicles [-- --only turntable,lineup,drive,damage,traffic,metrics] [--models a,b]`

### Flat tyres on static cars (engine ask, for UI's cutscenes)
- `createStaticCar(..., { flat: [0, 1] })`: wheel indices (0 front-left, 1 front-right, then rear axles the same way; `extents.wheels` lists them with x/z/side/front).
- A flat wheel is a per-car copy of the wheel mesh: below the hub the tyre is pressed up toward the rim (most at the contact patch, ~72% of the sidewall) and the sidewalls bulge; the rim keeps its shape. The body pitches and rolls by the hub drop at each flat corner, so the rim sits a squashed sidewall off the road. Ignored when `wheels` is 'hanging' or 'off'.
- m10: `createStaticCar(scene, 'b60', pose, { onGround: true, flat: [0, 1] })`; m32: the sedan with `flat: [n]`.
- Shot: shots/vehicles/static_flats.jpg (`--only flats`).

### Traffic → physics hand-off (engine ask 2)
- `src/vehicles/handoff.ts`, `TrafficHandoff`: a damaging hit on a traffic instance (`tyreShot`, `hit`, `contact` over 1.6 m/s Δv) spawns a full Vehicle with the same model, variant and wear, keeping the instance's pose and speed. The hit is applied, and the renderer cuts the proxy at once (`TrafficRenderer.cut`), so there's no double image. The shaken driver brakes, then holds the handbrake (a held brake at rest would select reverse), with the hazards on.
- Demoted when far (90 m), unseen (in view only within 220 m) and stopped for 4 s. `DemotedVehicle` carries the pose, a save and `wrecked`. Capped at 8 live. `keep` and `forget` cover a car gameplay takes over.
- The test lot (`mode=traffic`) runs it. Shot: shots/vehicles/traffic_handoff.jpg (`--only handoff`): a box truck's front-right tyre shot, then promoted and stopped; a 1500 N·s bump ignored; a 26000 N·s ram promotes and batters a sedan; both demote 4 s after the camera leaves.
- vs GTA V / VI: the same idea as GTA's ambient-to-mission vehicle promotion. The swap is invisible except for the box-truck livery, which proxies lack (to do).

### Horse anatomy pass (oversight review: "a soft clay toy")
- **Carves:** the SDF now has subtractive primitives (`Prim.sub`, smooth subtraction after the union). They are never the nearest part and never skinned. Used for the nostrils, the mouth slit, the hollow above the eye, the channel between the jaw bones, the groove behind the triceps, the chest midline and the cannon grooves between bone and tendon.
- **Head:** rebuilt in a frame along the face, at the same angle and muzzle point, so the graze and eat reach is unchanged:
  - a broad, flat forehead and a tapering nasal bone;
  - a deep jowl with round, flat cheek plates and a hard lower jaw line;
  - a bony orbit standing proud, and the facial crest;
  - flared, comma-shaped nostrils carved into raised rims;
  - an upper lip rolling over the lower, and a small chin.
- **Eyes:** a larger almond eyeball seated on the orbit. A dark iris with a wide horizontal pupil and a sliver of white at the back corner, set in clearcoat for the wet highlight. Upper and lower lids in the coat.
- **Ears:** leaf-shaped and broader (widest a third of the way up), with tips curling in.
- **Forelock:** now laid along the face surface.
- **Body:** withers, a slanting shoulder-blade plate and the point of the shoulder, the triceps mass, pectoral swells with the groove between them, the accessory carpal bone at the back of the knee, cannon grooves, and ergots.
- **Coat:** per-vertex hair-flow tangents: back along the barrel, down and back on the neck, down the face and the legs, back under the belly. Physical anisotropy 0.7 stretches the highlight across the lie of the hair; sheen is kept.
- **Quaternius pack:** retried from quaternius.com. Its files are on Google Drive, which still answers "Quota exceeded". Their horse is low-poly and flat-shaded anyway, so it wouldn't be a better close-up base.
- **Shots:** shots/vehicles/horse_anatomy.jpg (`--only anatomy [--seed n]`) and the refreshed horse_*.jpg boards.
- **vs RDR2:** RDR2's horses are scanned meshes with groomed fur and muscle deformation; we aren't there. The head now reads as a horse up close (jaw, cheek, orbit, nostrils, wet eye). The rest of the gap is fine muscle striation and the coat's short-hair texture at under 1 m.

### Brand renames and US spelling (narrative 09a2da85, oversight)
- brand.delacorte now displays as **Valmonde**; brand.shafter as **Shuffler Beer**. The ids are unchanged. Vehicles has no Mercer/Halvorsen strings.
- Readable strings were linted against narrative's usspell WORDS. Fixed: mod labels and effects ("radial tires", "roof color", "aluminum wheels", "factory tires"), the witness color word "gray", and the test-lot HUD ("vapor lock").
- Identifiers are left as they are, because other workstreams read them: the component kind `'tyre'`, the mod slot `'tyres'`, `radialTyres`, the failure `'vapourLock'` and the coat id `'grey'`. Any UI showing one should map it to display text.

### Horse review 2 (oversight: forelock, mane/tail, head, proportion, coat, a free base, RDR2 board)
- **Hair shading:** mane, forelock and tail use the characters workstream's Marschner-lite hair material (R, TT and TRT lobes plus self-shadow), vendored as `src/vehicles/horse/hairShading.ts`. Switch the import once characters merges. Every card vertex carries `hairT` (strand direction) and `hairD` (depth in the volume), so the highlight runs across the strands and the under layers sit in shadow. Roots are darkened. Low quality keeps the standard material.
- **Cards:** strands are tapered, twisted ribbons, not flat strips.
  - Mane: 64 clumps of 2–3 cards. Each card is projected onto the neck surface from the crest, so it lies on the neck and falls over it instead of standing off like a brush. An under layer gives it body.
  - Forelock: 8–36 fine cards in two parted bunches, laid on the face in the head frame (no more dark bar across the forehead).
  - Tail: 26 clumps around the dock axis, with belly and spread.
- **Head:** a fuller muzzle that starts further back (this removes the notch at the cheek), a lower lip and chin, a mouth line, a softer facial crest and a proper orbit. The eye sits deeper, with thicker upper and thinner lower lids.
- **Proportion:** a shorter, deeper trunk and a slimmer neck and throat latch. The carves that left pits on the quarters were removed (flank, semitendinosus, stifle), and the cannon grooves are softened.
- **Coat:** the short-hair grain is now sampled along the hair flow, not triplanar, so it lies with the coat. Broad value variation, and socks with soft ragged edges. Dust on the lower legs. A per-vertex `coatFx` (sweat, dust) drives the roughness: sweat darkens and glosses the neck, the girth, under the saddle and between the hind legs, more for working horses (carriage, police).
- **A free horse base:** none usable.
  - Quaternius: still "Quota exceeded" on Google Drive.
  - Sketchfab CC-BY candidates were reviewed by thumbnail and page. Downloads need an API token, which the user declined, so nothing was downloaded. Of the candidates:
    - one looked like a resale of a commercial model;
    - one was text-to-3D output (940k vertices, messy);
    - two low-poly "realistic" horses wouldn't beat ours up close.
  - We stay procedural.
- **Shots:** `horse_anatomy.jpg` has two new cells (the mane over the crest from the off side, and the tail from behind). `horse_vs_rdr2.jpg` is new. The shot page is portrait (aspect 0.64), and the sheet keeps a centered crop, so these cells set a true horizontal fov (`camH`).
- **vs RDR2:** the board uses RDR2's own camera distances: the stable or brushing close-up (about 2 m), the mount or inspect side view, leading on foot, and walking past a hitched horse. Their images aren't ours to use, so this is a description.
  - At 4 m and more, Duchess holds up: the silhouette, proportions, tack and tail read right.
  - At about 2 m the gap shows:
    - RDR2 has scanned meshes with groomed fur, so the coat breaks up at the hairline and the muzzle has whiskers and soft skin. Ours is a smooth shaded surface with a grain.
    - RDR2's mane has thousands of strands. Ours has about 200 cards.
    - RDR2's muscle deforms with the gait. Ours is skinned bones only.
  - Next on this axis: muzzle skin and whiskers, a fur-shell pass for the near LOD, and mane and tail springs.

### Horse silhouette pass (oversight on the vs RDR2 board: "still a clay toy at 4 m")
- **Mane visible:**
  - Duchess's plaits were cast from the off side at a slant, so they landed low on the neck and were hidden. They now sit on top of the crest as 15 larger knobs, and the top line reads from either side.
  - Full manes showed grey slabs from the near side: the hair material kept the stock physical model's sky reflection on cards seen edge-on. That's off now (`specularIntensity = 0`; the hair lobes carry the highlight). Card backs get a weaker cuticle highlight, and coverage holds up with distance.
- **Head:** the face is about 20% longer below the eyes (`headStretch` in rig.ts, shared by body, tack, gait and coat so the bit, noseband, chin ring and grazing reach stay in register). The nasal bone and muzzle taper. The blaze narrows, has a ragged edge and stops above the nostrils. The muzzle keeps its dark skin with a pink snip between the nostrils.
- **Neck:** wider at the shoulder, narrow and deep at the throatlatch, with an arched crest on the top line.
- **Legs:** flat cannon bone with a separate flexor tendon behind it, bigger knees, hocks and fetlocks, smaller hooves, and a coronet band of hair above the hoof wall.
- **Body:** the belly line is higher and the barrel a little shorter, so the legs no longer look short.
- **Shots:** `horse_vs_rdr2.jpg` adds two side views at about 4 m on the same camera, Duchess and a full-maned working horse. It's the side-view check against a Standardbred photo; the photo isn't ours to include. All horse boards are refreshed.
- **Left for polish:** fur shells, whiskers, muzzle skin detail, and mane and tail springs.

### Mounted officer: the real Horse with characters' rider
- Characters' `rider.setRide(() => horse.anchors())`, with `horse.reinsTo = rider.riderHands()` each frame. It was tested on our Horse with police tack, in a throwaway local merge with claude/characters-74 (d5237f4b) that wasn't pushed. Board: `shots/vehicles/mounted_officer.jpg` (walk 1.5 m/s and trot 3.3 m/s, near side and front three-quarter).
- No change was needed on our side. `anchors()` already gives the saddle seat as a Matrix4 (it rides with the spine), `stirrupL/R`, and `bitL/R`. Stirrups are in the horse's own handedness: near (left) = -x local, as the horse faces -z. Their rider takes forward from the seat toward the bit rings, so our -z facing is fine.
- Found on the characters side: the hand targets use `right = (fwd.z, 0, -fwd.x)`, which is the rider's left, so the forearms cross and each hand holds the other rein. The reins then run short and are hard to see. Characters has been told.

### Park carriage (the Central Park South "hansom") — first board
- **`src/vehicles/carriage/Carriage.ts`:** an original open four-wheeler of the kind that worked the park in the 1970s. The proportions are generic to the type; no maker's design is copied. Everything is generated, with no downloaded assets.
  - **Body:** a boat-shaped body on elliptic springs, with a low footwell and side panels sweeping up to the seat's arm. Brass moldings along the panels.
  - **Passenger seat:** a seat for two with a button-tufted cushion and back, under a folding leather calash hood with four bows, closed side quarters and brass landau irons. `hood: 'down'` folds it behind the seat.
  - **Driver's box:** raised on iron legs, with a cushioned seat and a brass rail. In front of it are a curved leather dash in an iron frame, a footboard on stays, and a whip in a brass socket.
  - **Lamps:** a square carriage lamp each side of the box, with glass sides, brass corners, top and chimney.
  - **Steps:** iron step plates hung from the body.
  - **Wheels:** wooden, with dished spokes (14 rear, 12 front), felloes, iron tires and banded hubs with brass caps. Fenders over the front wheels.
  - **Turntable:** a fifth wheel with a perch to the rear axle. Shafts with brass tips and tug stops, a cross bar, and a singletree.
  - **Liveries:** deep green with primrose wheels; black with carmine wheels; claret with black wheels and blue cloth; a white wedding carriage.
- **Hitching:** `carriage.hitch(horse)` takes a Horse with `tack: 'carriage'`.
  - The shafts are built to meet that horse's own shaft tugs and ride in them.
  - The traces run from the hames to the singletree's ends through the new `horse.traceTo`.
  - The reins run from the bit through the terrets to the driver's hands on the box (`horse.reinsTo`).
- **Kinematics:** the tugs hold the shafts, so the front axle turns with the horse, and the turntable sits a fixed distance behind the tugs, clear of the hind legs at a trot. The body pivots on the fifth wheel and its rear axle trails at the wheelbase, like a trailer.
  - The shafts pitch about their couplings as the horse's back rises and falls.
  - Each axle's wheels roll by the distance that axle moved along its own heading.
  - The body heaves a few millimeters on its springs, faster at a trot.
  - Rapier collision and a runaway are next.
- **`carriage.anchors()`:** the driver's seat and two passenger seats (Matrix4), the steps and the reins point, for characters (a driver, fares boarding).
- **Test lot:** `__VEH.addCarriage(horseEntry, { livery })`. It's updated after its horse each frame and follows the hill's height.
- **Tests:** `tests/vehicles_carriage.test.ts` covers hitch placement, trace and rein hookup, wheel roll against distance, and a quarter turn (the wheelbase is kept, the body lags the horse and the front axle turns). 35 tests pass.
- **Shots:**
  - `shots/vehicles/hansom.jpg` has eight cells: standing (near side, front and rear three-quarter), the harness, the driver's box, a rear wheel, at a walk, and trotting through a turn in the second livery.
  - `shots/vehicles/hansom_vs_rdr2.jpg` holds four of those frames.
- **vs RDR2:**
  - RDR2's carriages (the Saint Denis hire carriages, the buggies, the coaches) have scanned-material wood and leather, worn paint, mud on the wheels, and a fully simulated harness and pole at gameplay distance.
  - Ours reads as a period park carriage at the rank and at a walk, with all the parts in the right places and moving: rolling wheels, a turning front axle, and shafts in the tugs.
  - Where we fall short: clean, untextured paint and wood (no wear, grain or road dirt yet); the leather is flat; the harness straps are plain bands with no buckles or stitching; and nobody is on the box yet.

### Horse coat material pass and harness clearance (oversight on hansom_vs_rdr2: "smooth, uniform orange plastic")
- **Grain visible at 3–6 m:** the hair-flow strokes are now sampled at two scales, the fine one (about 4 cm, fading out by about 8 m) and a coarse one (10–15 cm strokes: whorls, brushed and rubbed patches, carried to about 16 m). Both go into the normal, and the coarse one also changes the color by ±12%, so the coat breaks up the way hair catches light.
- **Not plastic:** roughness is 0.6–0.72 (damp sweat 0.34, dust matte). Specular intensity is down to 0.35. The luster is a soft, neutral sheen (0.6), and anisotropy is 0.55 along the hair. A warm sheen had turned black coats gray.
- **Color variation:**
  - The topline is about 25% darker and the belly and flank underside about 30% lighter.
  - Lower legs run darker on coats without black points.
  - The face and ears below the poll are darker.
  - Faint dapples on bays and chestnuts over the barrel and quarters.
  - Chestnut is a deeper red-brown (Duchess too).
- **Muscle shading:** a per-vertex cavity term from the body's own distance field (`computeBody` → `ao`: how open the space is 3.5 and 8 cm out along the normal) darkens the grooves between muscle groups, behind the elbow, the flank fold and the throat by up to 38%.
- **Hair color fix:** the material already multiplies `colorNode` by the vertex colors, and the hair cards did it a second time, so every mane and tail color was squared (a chestnut mane rendered near black-red). Manes and tails now show their real color. The body's grain modulation is written the same way.
- **Traces:** they used to run straight from the hames to the singletree, across the barrel and through the thigh. They now run along the side: through a carrier just behind the shaft tug, then outside the widest part of the quarters with room for the stifle's swing, then back to the singletree (`traceWaypoints` in tack.ts; the waypoints are carried by the spine and pelvis bones).
- **Shafts:** a near-straight centerline that flares out just behind the tug and keeps the tug's height past the quarters (`shaftCenterline`, shared with the test).
- **Clearance test** (`tests/vehicles_carriage.test.ts`): it skins the body on the CPU through 3 s of walk and trot, every 6 frames. The shafts clear by at least 6.8 cm (at the barrel behind the tug at a trot) and the traces by at least 3.4 cm, from 15 cm behind the tug back to the carriage. The breeching and the hip strap lie on the surface; they're built by casting onto the body.
- All horse and hansom boards are refreshed.

### Carriage wear, buckles, runaway and the driver's feet (oversight item 3)
- **Wear and grain:** all procedural, in TSL (`weather()` in `src/vehicles/carriage/Carriage.ts`), in each mesh's own frame. Because the wheel's frame is its hub, the mud turns with the rim.
  - **Paint:** patchy road dust rising from the sills to about 1 m, roughening the varnish as it goes; polish swirls in the clearcoat roughness; a faint orange-peel bump close up.
  - **Wheels:** mud thickening toward the felloe and tyre, which also takes the clearcoat off there; grime round the hub.
  - **Wood** (shafts, footboard, whip): grain stretched along the length with a broader figure, and the varnish varied.
  - **Leather** (hood, dash, fenders): Worley creases in the bump and roughness; rubbed-lighter, glossier raised areas.
  - **Cloth:** faded pile. **Iron:** dull, with rust blooms (lower metalness). **Brass:** tarnished brown-green, polished in patches.
- **Buckles:** brass frame, bar and tongue, standing proud of the leather and skinned to the bone under them, in `tack.ts`:
  - bellyband to the shaft tugs
  - breeching
  - hip straps
  - the trace tugs below the hames
  - the crupper's back strap
- **Runaway** (`src/vehicles/carriage/runaway.ts`):
  - Two kinematic Rapier boxes follow the animation every step: the horse's barrel and the cab above the wheels. They shove dynamic bodies (parked cars) and other vehicles collide with them.
  - After each world step, `impact()` asks the physics world (a shape query) what else overlaps either box, ignoring the ground and kerbs.
  - A hit spooks the horse for 5–8 s: `state: 'bolt'` at up to 9 m/s.
    - For the first 1.5 s it swerves hard (up to about 0.8 rad/s) away from the side it was hit on, then drifts.
    - It eases to a trot and hands control back. There's a 1.5 s cooldown between impacts.
  - The query box is 6 cm bigger than the collider. The solver pushes a car just clear of the kinematic box every step, so an exact-size query misses the contact.
  - Horse and cab matrices are refreshed before syncing; headless simulation doesn't render, so they would otherwise be stale.
  - The test lot wires it into `addCarriage` and moves each horse at its gait's actual speed, so the bolt accelerates instead of jumping.
- **Driver anchor:** `anchors()` adds `driverFootL` and `driverFootR` on the footboard, about 0.5 m below and 0.54 m ahead of the hip point, for foot IK. The seat matches characters' `setSeat(anchors().driver, { hip: true })` (verified against their seat frame).
- **Tests:** a new runaway test covers open ground (no impact), backing into a 1.2 t car (impact), the bolt input, the cooldown, the hand-back, and where the driver's feet sit. 37 tests pass.
- **Shots:** `shots/vehicles/hansom_wear_runaway.jpg` has six cells: wheel mud, paint and leather wear, buckles, the impact, the bolt, and the bolt head-on. `hansom.jpg` and `hansom_vs_rdr2.jpg` are refreshed.
- **vs RDR2:** wear now reads at 2–5 m (muddy rims, dusty sills, creased leather, tarnished brass), so the clean-model look is gone.
  - RDR2 still has scanned wood and leather, with stitching and edge wear that follows the geometry; ours is noise in object space, so the dirt doesn't know about edges and cavities.
  - Their runaway also tips and breaks the vehicle; ours spooks and bolts but the cab stays kinematic. A dynamic cab that can tip is listed for later.
- **vs GTA V / VI:** they have no horse-drawn vehicles. Their car dirt is a layered mask with edge wear, which ours lacks.

### Hansom fixes from oversight's review of `hansom_wear_runaway`
- **Cab into the quarters (the "spooked" frame):**
  - **Fifth-wheel lock:** `FIFTH_WHEEL_LOCK` = 0.65 rad (about 37°). Past it, the body is dragged round with the shafts (the rear wheels scrub) instead of swinging into the horse.
  - **The cause:** the swerve could turn the horse on a 2 m radius from a walk. A horse in shafts can't turn that tight, so the bolt's turn rate is now capped at speed / 4.5 m.
- **Horse sinking into the sedan (the "impact" frame):**
  - **The cause:** the horse's collider was only the barrel, so the chest, legs and head went into the car before anything touched.
  - **Colliders now:** three boxes measured from the body mesh (trunk from chest to buttocks; the legs' sweep; neck and head). The cab has two (cab, and the driver's box with the dash).
  - **On impact:** the horse stops dead for 0.45 s with its head up, then wheels away. It shoves the car only as far as it was moving, and the kinematic pushes it away before they overlap.
  - **Step order:** the horse moves, then the carriage, then the colliders are set. The next `world.step()` resolves contacts before anything is rendered, and impacts are read from that step.
- **Clearance test:** real body vertices (the hind half) against the driver's box and dash in the body frame.
  - **Forced jackknife** (the horse spun at 1.4 rad/s, nearly standing): the angle stops at 37.2°, with 6.3 cm to spare.
  - **Full bolt**, hit on either side (stop, swerve, run, run out): 19.8 cm.
  - The test asserts at least 5 cm. 38 tests pass.
- **Stitching:** two rows of thread 4 mm in from each edge of every strap, with 5 mm stitches.
  - A per-vertex stitch coordinate (across the strap, and meters along it) is built for every one-division sheet in `tack.ts`, and a mask in the leather material draws the thread.
  - It fades out past about 6 m.
- **Buckles:** they sat half-sunk in the leather and now stand 2.6 cm proud.
- **Boards:** `hansom_wear_runaway.jpg` now has eight cells, adding the stitching close-up and a top-down view of the swerve. `hansom.jpg` and `hansom_vs_rdr2.jpg` are refreshed.
- **Listed for the polish pass:**
  - wear masks for edges and cavities (dirt gathered in corners, worn paint on edges)
  - fur shells (4–6 on High, LOD0 only)
  - a dynamic cab that can tip

### Horse on uneven ground (slopes and kerbs)
- **`Horse.heightAt(x, z)`** (world): when it's set, the root stands on the ground under the horse, and the gait samples the ground relative to the root (`GaitInput.ground`, in model space).
- **Trunk:** pitched by the slope from the hind to the fore hooves and raised with the hind ones. The pitch is smoothed (about 7/s), so a kerb under one pair of feet is stepped onto, not popped.
- **Hooves:** a stance hoof lands on the ground at its own point. A swinging hoof clears the higher of the ground under it and the ground 12 cm ahead, so it lifts over a kerb's edge instead of dragging through it.
- **Test lot:** `groundAt` covers the hill road and the blocks' raised sidewalks (15 cm kerbs). Horses and carriages use it, and it's exposed on the API.
- **Tests** (`tests/vehicles_horse.test.ts`):
  - On an 8% slope at stand, walk and trot: planted hooves sit on the slope, nothing goes below it, the trunk pitch matches atan(0.08), and the IK reaches within 6 mm.
  - Standing with the fore feet on a 15 cm kerb.
  - Walking up onto a kerb with no hoof more than 5 mm into it.
  - 39 tests pass.
- **Board:** `shots/vehicles/horse_ground.jpg` (standing and walking uphill on the 8% hill road, standing at a kerb, stepping up it).
- **vs RDR2:** RDR2's horses do full terrain IK with per-hoof normals (hoof pitch matches the surface), shoulder and hip height adjustment, and stride changes on stairs and steep grades.
  - Ours matches the height and the trunk pitch.
  - Not done yet: the hoof doesn't tilt to the surface normal (fine on roads and kerbs, wrong on rough ground); no stride or gait change on steep grades; no stairs.
- **vs GTA V/VI:** GTA V has no rideable horses (only animals on terrain), so there's nothing to compare.

### Oversight notes on the runaway board: haze, coat, gallop; and hoof footfall events
- **White haze in the impact cell:** one of the lot's parked cars, seen through its glass right beside the camera.
  - The board's search loop re-runs the scenario at increasing times. Each earlier run's bolting horse had shoved the parked row from z = 52 to z = 36, and nothing reset it between runs.
  - `__VEH.resetParked()` now puts them back; the board calls it every run.
  - It wasn't a particle, but two real faults turned up while looking:
    - **Crash-damage impulses:** a kinematic horse or cab pushes with unbounded force, so the car's crash model could read a shove as a collision. `markSoftCollider` in `physics.ts` now leaves those contacts out of the car's crash-damage impulses. The horse still pushes the car; it just doesn't damage it.
    - **Stale parked cars:** parked cars weren't reset between test runs (the `resetParked()` fix above).
- **Coat up close:**
  - **Hair grain:** a third, finer layer of hair grain (strokes about 1 cm along the lie, strongest within about 3.5 m), and a stronger fine layer.
  - **Sweat:** `horse.sweat` (0–1) rises in a bolt or gallop (to 1 in about 25 s) and dries off over minutes. Where sweat shows (neck, shoulder, girth, flanks, under the saddle, between the hind legs), the coat darkens up to 35%, turns glossy (roughness 0.3) and loses grain as the hair lies flat.
  - **Lather:** above sweat 0.55, off-white foam whips up where the harness and legs rub (the neck under the reins, the girth, between the hind legs, under the breeching).
  - **Board:** `shots/vehicles/horse_coat_gallop.jpg`.
  - **vs RDR2:** the hot coat now reads as RDR2's does after a hard ride. The fresh coat is better but still smoother than RDR2's at arm's length; fur shells remain for polish.
- **Gallop hind legs:** the "tucked and stiff" look came from two things.
  - The hind femur was set by a heuristic that let the stifle drop to 0.76 m in stance and the hock fold to about 100° under load.
  - At lift-off it jumped between two solutions, so the hock snapped from 104° to 166°.
  - **Fix:** the femur is now solved so the hock follows a profile over the stride: about 150° at landing, slightly loaded mid-stance, opening to about 165° at push-off, folding to about 95° in the swing (less at slower gaits). It's a 1-D search kept near the last frame's angle, so it never snaps.
  - The canter and gallop also set the hind stride 5–8 cm further back for a longer push-off. All gait tests (planted feet, IK reach) still pass.
- **Hoof footfall events (for audio):** `horse.on('footfall', cb)` gets a `HorseFootfallEvent` for each touchdown:
  - `leg`, `hind`
  - `surface`, from `horse.surfaceAt(x, z)`: `'asphalt' | 'concrete' | 'cobbles' | 'dirt' | 'grass' | 'wood' | 'metal'`, default `'asphalt'`. The test lot maps sidewalks to concrete.
  - `speed` (m/s) and the dominant `gait`
  - `intensity` (0..1)
  - `position` (world)
  - A test checks one touchdown per hoof per stride and the walk's four-beat order. 40 tests pass.

### Street cars up close: sedans and the yellow cab (oversight item 3)
Cars are on screen far more than the hansom, so this pass brings the sedans (`bancroft` and its variants) and the cabs (`bancroft_cab`, `fareway`) up to the hansom's close-up level. Everything is per car (shared shaders driven by per-car uniforms from the new `src/vehicles/wearShape.ts`: arch lips, rocker line, door shut lines, belt, windscreen base, tyre radii). Parked static cars use the same data. Board: `shots/vehicles/streetcars_closeup.jpg` (`--only streetcars`).
- **Dirt and wear (paint):**
  - **Arch spray:** a radial fan of dried mud thrown onto each arch lip, heaviest behind the wheel (the car faces -z) and fading up the fender, broken into streaks by angle-stretched noise.
  - **Rocker splash:** along the rockers.
  - **Shut-line grime:** packed into the door shut lines below the belt, more toward the sill.
  - All scale with the car's `dirt` and sit on top of the existing sun fade, rust and rain streaks. Roughness rises where it's dirty; water beads avoid it.
- **Panel seams:**
  - **Door edges:** the door thickness wall was painted and lit with the skin's normals, so a stair-stepped bright sawtooth showed at the rear door's back edge up close. It's now dark weatherstrip rubber, and the shut gap reads as a gap. The deck lid got the same change.
  - **Seam lines:** the hood and deck shut lines (hero) and the door seams (LOD0) were already geometry.
- **Wheel arches:** the arch liners were boxes whose bottom face sat at hub height inside the tyre, so up close a flat black slab cut across the top of every tyre. They're now an arched shell just inside the lip plus a back wall. Nothing crosses the tyre, and you still can't see through the body.
- **Chrome:** per car now.
  - **Dirt:** water spots and smudged road film follow `dirt`, heaviest low on the bumpers.
  - **Age:** old cars get rust freckles in the plating (pitting colour, roughness and a little bump).
  - The polish swirl and fine pitting stay as before.
- **Glass:**
  - **Wiped arcs:** two arcs on the windscreen from the parked wiper pivots (same positions as the wiper geometry). Each has a crescent of packed grime at the end of the stroke, and the corners and top centre stay dirty.
  - **Edge grime:** every pane gets a grime band along its bottom edge (the belt seal).
  - **Film:** stronger, and it now raises opacity on see-through glass, so dirty glass reads as dirty instead of only in reflections.
  - **Reflections:** the env map is unchanged (glass stays physically based: dark, clear-coated, Fresnel).
- **Tyre sidewall:** per car, from the tyre radii.
  - **Lettering:** a moulded, raised band in the black ring outside the whitewall. It uses generic period wording only (size code G78-15, BELTED, TUBELESS, ply construction, max load), with no brand. It's a canvas strip wrapped twice around and faded out beyond about 7 m.
  - **Wear:** kerb scuffs on the shoulder, and road dust in the moulding rings that follows `dirt`.
  - The hero tyres already had real tread and bead geometry.
- **LOD1:** the swap at 40 m (high) used to pop.
  - **Fixed:**
    - LOD1 had no decals: the cab lost its roundel, number and fare card, and liveried trucks went plain. It now shares the decal meshes.
    - Round headlamps were square boxes; they're now 8-sided lenses.
    - The side moulding, rocker strip and wheel lips were LOD0 only; they're now coarse strips at LOD1.
  - **Cost:**

    | Model | LOD1 body before | LOD1 body after | LOD1 total (body + wheels) |
    | --- | --- | --- | --- |
    | bancroft | 1.33k | 1.81k | 2.37k |
    | bancroft_cab | 1.35k | 1.49k | 1.97k |
    | fareway | 1.21k | 1.31k | 1.79k |

  - Shut lines and handles stay LOD0 only, since they're sub-pixel at 40 m.
- **vs GTA V/VI/RDR2:**
  - **GTA V:** its cars' close-up dirt is a two-layer dirt map (overall plus a lower-body gradient) with a damage/scratch layer.
    - Ours now has the lower-body gradient plus arch fans and shut-line grime that GTA V doesn't do per panel.
    - We still lack scratches and swirl marks from use (only polish swirl on chrome).
  - **GTA VI** (trailer footage): wet and dirty layering with tyre-thrown spray patterns and visible tyre sidewall branding, plus glass with wiper arcs on dirty cars.
    - We match the wiper arcs and the spray fans in kind.
    - We miss screen-space wet reflections, puddle splash decals and brake-dust staining on wheels.
  - **RDR2** (closest to the hansom in the same lot): material breakup at arm's length is denser.
    - Its wood and leather wear sits in edges and cavities.
    - Ours is now similar on the cars' arches, rockers and shut lines, but has no curvature (edge-wear) mask yet.
  - **Still to do (car TODO):**
    - edge and cavity wear masks (paint rubbed off on edges)
    - wear on scratches and door handles
    - brake dust on hubcaps
    - wipers on the rear window of wagons
    - per-window glass tint variation
- **Before/after at eye level (oversight ask):** `shots/vehicles/streetcars_before_after_day.jpg` and `..._dusk.jpg`.
  - **Setup:** camera 1.65 m high, 2 m off the car, front and rear quarters, sedan and yellow cab. Before is f4080147, after is 927213d5. Same variant, dirt 0.5, hero ring on; dusk is `setNight(0.55)` with headlamps on.
  - **Most visible at this range:** door shut lines that read as gaps, darker dusty tyres with lettering, the arched liners, dirtier rockers and arch lips, and the wiper arcs.
  - **Subtler:** chrome spots and the dirty glass edge. Both are stronger at the 0.5–1 m close-up range (`streetcars_closeup.jpg`).
  - **Open question:** the weatherstripped rear door edge is a fairly wide dark band at a steep angle (its 4.5 cm wall is seen side-on). If it reads too heavy, the next step is a darkened-paint shut-face material instead of rubber.

### Oversight review of the street cars: reflections, deck and seat, grille and lamps, wear
Board: `shots/vehicles/streetcars_reflections_wear.jpg` (`--only streetcars2`).
- **Paint and glass reflections** ("the biggest GTA tell"):
  - **The reflection map:** car materials reflect a vehicle environment (`gen/reflectEnv.ts`), not the scene's hazy sky. It's a procedural HDR street canyon:
    - facades on both sides up to about 38°, with window grids, cornices and fire escapes
    - a sky strip down the street, with a hot zenith band that gives the long highlight on the roof and the shoulder crease
    - asphalt and sidewalks below
  - **Scope:** it's set on paint, glass, chrome and lamp lenses (`setVehicleEnvironment`) and scaled by the time of day (`setVehicleEnvironmentIntensity`). Engine ask 15 covers the startup call.
  - **HDR balance:** only the narrow zenith band is hot (about 4×); the sky as a whole is 1.25×. A uniformly bright HDR sky also floods the diffuse fill and washed the paint out.
  - **Clearcoat:** now on every car. Clean lacquer is sharper (roughness 0.05). Dirt, spray, rubbed edges and scratches kill it locally, on top of age and rust as before.
  - **Low tier:** no clearcoat layer, so the base is glossier (roughness 0.3) and carries the same reflection.
  - **Glass:** reflects the street through Fresnel, so the facades show in the windscreen and side glass at a glance.
- **Sedan rear deck ("reads hollow"):** the deck lid's 3 cm edge wall was painted and lit with the skin's normals, so it read as a raised border round a tray.
  - **Fix:** door and deck-lid edges now use a `shut` slot: the car's own paint darkened to 32% (follows resprays). The thin dark rubber line is the existing shut-line tube. This also replaces the earlier wide rubber band on the doors.
- **White object at the B-pillar:** the front bench back was a full-width box whose top reached 33 cm above the belt. The side glass leans in there, so its upper corners pressed flat against the glass.
  - **Fix:** the back (and its chrome side trims) now tapers at the top to stay at least 12 cm inside the glass.
- **Cab grille and lamps:**
  - **Grille:** egg-crate grilles at LOD0 are a real lattice. Dark blades 5 cm deep over a black back plate make each cell a self-shading recess, inside a deeper, proud chrome surround. LOD1 keeps the flat textured grille.
  - **Round sealed beams (LOD0):**
    - a rolled chrome bezel
    - a parabolic chrome reflector with the bulb at its focus
    - a domed glass lens with tall block prisms (9 × 22 mm), see-through up close (opacity 0.42 within 4 m) and opaque beyond 14 m
- **Wear:**
  - **Edges:** creases, panel edges, the fender peak and the roof edge rub through to grey primer and then dull steel on worn cars. A screen-space curvature mask decides where, scaled by age.
  - **Scratches:** thin wandering scratches through the clear on the sides, in patches. Even new cars get a few.
  - **Handle scuffs:** fingernail scuffs round the door handles, which sit 16 cm ahead of each shut line except the first; shut lines are now sorted front to back.
  - **Brake dust:** wheel covers and steel wheels get their own per-car materials, darkening brown-black toward the rim and in the recesses by dirt and age.
- **Not done:** cavity wear (no AO or curvature sign is available in the shader, but shut-line and arch grime cover the main cavities). The `CHECKMATE` knight roundel is our own drawing; it's a chess knight in a ring, not a checker band. Tests: 40 pass.
- **vs GTA V/VI/RDR2:**
  - **GTA V** cars reflect a dynamic cube map plus screen-space reflections, so they show the actual street. Ours is a static panorama: it reads as a city and a sky but doesn't match the surroundings.
  - **GTA VI** (trailers) adds ray-traced or very high-resolution reflections and wet reflections. We have neither.
  - **Next lever:** a real-time probe from the city (engine) passed to `setVehicleEnvironment`.

### Oversight round 2, step 1: LOD0 body smoothing (silhouette at 2 m)
Board: `shots/vehicles/body_smoothing_before_after.jpg` (before left, after right).
- **Crease-aware normals:** `GeoBuilder.crease` welds normals across separate grids where same-slot vertices meet at less than 42°. The shoulder, the end rolls and the end faces shade as one panel; real corners stay crisp.
- **Rolled ends:** the last 18 mm of the body curls into the nose and tail faces as a quarter circle, so the hood front, deck rear and fender ends catch a highlight line.
- **Fender caps:**
  - The plan-view corners are sampled at eight stations, so they read round instead of in four facets.
  - The end faces are rows straight across instead of a fan from the centre, whose slivers to the shoulder shaded as crumpled facets.
- **Bumpers (LOD0):** a rolled section (full face bowed 14–20 mm, rolled lips top and bottom) swept along a smooth plan. The plan runs straight along the side, round an elliptical corner, then bows slightly across the face. The ends are rounded off, not cut flat.
  - Chrome bumpers on cars get guards: chrome uprights with a black rubber face strip.
  - 5 mph bumpers get rounded rubber impact guards.
  - Plates moved clear of the new face.
- **Front details:** `GeoBuilder.rbox`, a box with rolled edges, is used for the grille surround (now one rolled frame), lamp housings, rectangular lamp bezels and parking lamps.
- **Station filter fix:** door and deck-lid seam stations are now protected. A dense corner station used to knock one out, leaving slivers hanging in the deck-lid gap.
- **Cost:** about 16 more stations per LOD0 body. LOD1 is unchanged.

### Oversight round 2, step 2: flush lids, the fender over the wheel, three new silhouettes
Boards: `shots/vehicles/flush_lid_fender_before_after.jpg`, `roster_pickup_hauler.jpg`, `roster_van_bandbox.jpg`, `roster_formal_promenade.jpg`.
- **Flush deck lid:**
  - **Cause:** the lid cut took every triangle whose centre fell in the lid rectangle. That included the shut-line tubes along the cut and part of the parcel shelf, and their open ends grew the lid's 3 cm rim walls and an offset inner copy. The result read as a raised lip and a step all round the lid.
  - **Fix:** the lid now takes only its own panels (and the badge on it). The shut line is drawn on the real cut at 0.95 of the half-width (it used to sit at 0.9, giving a second edge).
  - **Hood:** it was already its own grid on the top rows, with its line on the cut, so it needed no change.
- **Fender top over the wheel:** the side section was profiled per station from the arch height. Over a tall arch, the crease-to-shoulder curve was squeezed into a few centimetres, and its key heights could cross, folding the profile back on itself. Every station now uses the same section; the arch only cuts the skin off below its lip.
- **Three new silhouettes:** classes `pickup` and `van`, both truck-cab doored.
  - **Valmonde Promenade formal sedan:** upright prow grille, long hood, formal backlight, opera windows, long deck, rear skirts.
  - **Ostrander Hauler 10 Broadside pickup:** the loft runs the full length and is open on top over the bed (`ModelSpec.bed`), with inner walls, a ribbed floor, wheel tubs, the bulkhead and the tailgate's inner face.
  - **Ostrander Bandbox 20 panel van:** short nose, doors behind the front wheels, rear double doors.
  - **Truck cab interior** now fits raked glass: the headliner sits under the roof only (it poked out like a visor), the dash stays behind the windshield, and the back wall stops at the belt behind a rear window.
  - **Traffic:** the new models ride `sedan`, `box_truck` and `step_van` until engine request 16 adds the `pickup` and `panel_van` classes.
- **Roster:** 14 distinct silhouettes plus 10 variants on shared bodies.
- **Names:** two working names were real vehicles and were renamed: Sovereign (Daimler) and Porter (Mazda, Hyundai). Narrative's scan has been asked for.
- **Tests:** 40 pass.

### Oversight round 2, step 3: cavity wear
Board: `shots/vehicles/cavity_wear_before_after.jpg` (Bancroft, age 0.55, dirt 0.6).
- **What:** grime packed into the recesses a car actually collects it in, plus a soft occlusion there on every car. Covered:
  - the lamp panel and valance behind the bumpers
  - under the grille
  - the deck-to-backlight valley
  - mirror and handle bases
  - moulding steps
- **How (`gen/cavity.ts`):**
  - The LOD0 body, hood, doors, deck lid and bumpers are voxelized at about 3 cm and box-blurred over ±6 cm into an R8 3D texture, once per model and shared by every car of that model. Cabin slots are left out.
  - The paint samples it about 11 cm out along the normal, so it measures only what sits in front of the panel. An open panel reads 0. The structure behind a panel never counts (trunk floor, inner skins, door cards). A symmetric field read the whole deck lid as a cavity because of the layer under it.
- **Look:** the grime amount scales with dirt and age. It raises roughness and kills the clearcoat locally (through the existing grime mask) and is broken up with noise. The occlusion is up to 30% on clean cars too.
- **Cost:**
  - **Build:** 130–160 ms of CPU per model, time-sliced in chunks of 4 ms or less across macrotasks, so a spawn burst doesn't hitch.
  - **Memory:** about 0.6–1.2 MB of GPU texture per model.
  - **Shader:** one 3D texture fetch per paint fragment.
  - **Tiers:** medium and up. Low, static cars and thumbnails stay off (a neutral placeholder plus an off flag).
- **Debug:** `__VEH.setCavityDebug(true)` paints the mask (red = recess, blue = open).

### Oversight polish notes on round 2
Board: `shots/vehicles/polish_rust_wheels_pool.jpg`.
- **Hauler wheels:** every non-truck class used a car rim ratio of 0.62, which put the pickup on an 18.6" rim with a thin sidewall. Pickups and vans now use 0.53 (16" light-truck rims, `rimRatio()` in body.ts, shared with the tyre-lettering shader).
  - Hauler: tyre 0.78 m, 23 cm wide; arch gap cut from 7 to 4.5 cm.
  - Bandbox: tyre 0.76 m; arch gap cut from 6 to 4.5 cm.
- **Rust shape:** the old rust was an even ring at every arch, the same on every car. It now varies per car (`WearOptions.seed` = variant seed):
  - one side is heavier (the gutter side)
  - each arch rots in uneven bites, starting from the bottom-rear where the spray hits
  - a patchy band runs along the lower doors and quarters, above the rocker
  - the stain halo is fainter and breaks up
- **Promenade hood:** confirmed to be one panel. With the hood hidden there's only the engine bay below. The lighter read is that panel's own sun fade and sky reflection on its flat top.
- **Headlight ground pool:** now radial. Light falls off with distance from the lamps inside a soft cone, two hot spots merge about 4 m out, and a soft shoulder replaces the clipped plateau (peak 0.87). The quad-edge window stays as a safety net.
- **Name:** "Fleetside" (Chevrolet's bed name) is replaced by "Broadside", per narrative's scan. Promenade and Bandbox passed.

### Cavity wear v2: deck valley (oversight re-check of ed7f7242)
Board: `shots/vehicles/cavity_wear_v2_deck.jpg`.
- **Cause of the deck stripe:** two problems combined.
  - The one-sided field counted the raked backlight about 10 cm in front of the lid, so grime sat out on the open lid.
  - The deck lid's 3 cm inner skin was generated 3 cm *above* the lid instead of below it. `withInnerSkin` moves the skin along `dir`, and the lid passed "up". It was back-facing, so invisible, but the field saw it.
- **Fixes:**
  - The lid now passes "down". Door skins have the same offset issue (the card sits outside the outer skin). They're left alone for now because the armrest and pull are placed for that position. That's logged as a follow-up.
  - The field is now two channels at about 2 cm. The recess channel (R, sampled in front of the panel) leaves glass out: bumpers, the grille surround and lamp bezels still count, raked glass no longer does. The joint channel (G, ±1 cell, glass included) rises only within a few cm of where two surfaces meet: pillar bases, cowl corner, door shut lines, moulding steps.
  - Only outward-facing triangles are voxelized, judged against a centre line at the body's mean vertex height (the bounding box is skewed by the aerial).
- **Cost:** fields are built for hero cars only (the hero ring), about 0.4–0.7 s per model time-sliced in steps of 4 ms or less. At most 6 models are kept (2–5 MB each, RG8); the least recently requested is dropped.
- **Tests:** 40 pass.

### Round 3 (1): night read
Board: `shots/vehicles/night_read.jpg`. It uses the engine's PostFX (bloom, halation, grade) on the test lot: `?post=1` or `__VEH.setPost(true)`.
- **New material slots** `gauge`, `needle` and `dome`, appended to `SLOTS`, so existing indices are unchanged. Before this, the dial needles used the `reverse` slot and the shift pointer used `taillamp`, so they lit up when reversing and braking.
- **Dash:** dial faces glow soft green-white and needles orange, with the headlamp switch on and the engine running. This covers the passenger cluster and the truck-cab pod.
- **Dome lamp:**
  - **Lens:** the existing headliner lens is now the `dome` slot, emissive when any door is open or with `setLights({ dome: true })`.
  - **Light:** a pooled warm PointLight. `CarLightPool` has a `domes` budget: 0 on low, 1 on medium, 2 on high and ultra. The nearest cars with the dome on get it.
- **Reverse:** reversing is now a light candidate on its own, and the pooled rear glow turns white for it. Brake and tail stay red.
- **Taxi roof sign:** already lit with the lamps (decal emissive); it now blooms under post.
- **Test lot:** the engine PostFX is wired into `draw()` (loop, `renderOnce`, `capture`).

### Round 3 (2): damage at three severity steps
Board: `shots/vehicles/damage_severity.jpg`. These are real crashes into the test-lot wall (`__VEH.crashTest(speed)`) at 5.2, 10 and 14 m/s, giving dv of 4.7, 9.8 and 14.0.
- **Steps (`impactSeverity(dv)`, exported):**
  - **1 (dv 2–5):** local dents at the contact and scuffs.
  - **2 (5–10):** nose crumple, windshield cracked (radial from the strike), bumper hanging off one end, hood latch sprung.
  - **3 (over 10):** front crushed, glass shattered out, bumper torn off as a debris body, hood buckled and bent open, steam.
- **Event:** `impact` now carries `severity`. It's sent once per blow, when the blow peaks (the first quiet physics step), so `speedChange` covers the whole hit; a blow past step 3 goes out at once. The engine hook is ENGINE_REQUESTS #17.
- **Tuning:**
  - Glass shatters at sev over 0.7. The bumper starts to sag from 30% zone damage (a visible one-end drop) and detaches at sev over 0.68.
  - The hood is ajar at step 2 and bent open about 17° at step 3. It only tears off at sev over 1.3, or on a second big hit to an already wrecked front.
- **Fix:** the hood had no underside, so once open it vanished when seen from the front. It now gets a painted inner skin (`withInnerSkin`, 3 cm down).
- **Tests:** 40 pass.

### Night-read fixes (oversight on b4978fa2)
Board: `shots/vehicles/night_fixes.jpg`.
- **Headlight pool:**
  - **Cause:** the pooled headlight and beacon SpotLights had a finite cutoff distance (55 m and 45 m), and in the node renderer that left them lighting nothing. They now use distance 0 (inverse-square only).
  - **Spot position:** it sits 40 cm ahead of the bumper, so the nose doesn't shadow it.
  - **Decal pool:** it stays on under a real headlight too. It gives the wide, flat low-beam footprint that a round cone can't.
- **Dials:** one canvas face (`dialFace()`: dark face, 260° of ticks, 0–120 numerals, MPH) is both the colour map and the emissive map, so only the markings glow. The modelled trim ticks are gone. The player's car also gets a faint green cluster spill, using a spare dome-pool light (`dashIntensity` 0.04).
- **Roof sign:** the housing is in the body colour with a chrome cap, not a bare white box. Lit signs now light whenever the engine runs, not only with the headlamps.
- **Door inner skin** (folded in from round 3 (3)):
  - The skin used to copy the whole door (card, armrest and pull included) and push it 4.5 cm outward. That made a ghost layer outside the shell.
  - It now skins only the outer panel, 3 cm inward, with the `shut` rim closing the edge. The card, armrest and pull stay where the cabin put them.

### Round 3 (3): interior detail at driver-cam distance
Board: `shots/vehicles/interior_pass.jpg`.
- **Cab:** a fare meter on a stalk at the dash top, with its window lit by the panel lights and a flag arm on top. A chrome-framed partition with a clear panel, a steel lower panel above the seat back and a money tray. The partition uses the plain `glass` slot, so it doesn't craze with the back window.
- **All hero passenger cars:** door lock knobs at the sill top, moving with the doors, and lap-belt buckles on the benches.
- **Door inner skin:** see the night-read fixes above (inward, outer panel only, rim-closed).
- **Not done yet:** vinyl grain and wear on the seats, a scuffed kick panel, and fare digits on the meter (it reuses the dial face).

## Interior pass 2 (oversight round 3 follow-up)

Board: `shots/vehicles/interior_pass2.jpg`

- **Taxi meter:** has its own `meter` material slot, with a canvas face. FARE "1.15" shows in red seven-segment digits and EXTRAS ".00" in amber, with a RATE 1 label. The face lights when the engine is running, and the flag arm is up when the cab is vacant.
- **Cabin ambient fill:** the fill now lifts dark interior albedos toward a warm grey, so the cab's rear no longer drops to black. The partition's lower panel uses the interior colour, so the fill reaches it.
- **Seat vinyl:** large-scale sheen variation sits over the fine grain. Hero cabins get a wear mask on the driver's side (outboard cushion and back bolsters, plus the seat spot): dark vinyl fades pale and turns shinier, while light vinyl greys with grime. Hard-used cars (cabs, police) also get fine cracking. Strength scales with age and use (`CabinWear`).
- **Floor and kick panels:** shoe scuffs (light streaks, dark smudges) on the lowest 12 to 30 cm of the interior surfaces, and a smooth pale heel patch worn into the mat under the driver's heel.
- **Bancroft bench:** each passenger's panel sags about 1.2 cm, with the cushion box and rolls bent together. Welted piping runs down the panel edges on the cushion and the back, and across the top of the back panel.
- **Known gaps:** no baked crease normals on the seats. The fill is a flat emissive floor, not GI. The kick-panel scuffs are subtle from the driver cam.

### Interior pass 2b (oversight notes on pass 2)

Board: `shots/vehicles/interior_pass2b.jpg`

- **Lap belts:** a webbing strap comes out of the seat crease and lies forward over the cushion. It ends in a dark latch with a 5 × 2.5 cm tongue plate in a new `satin` slot (dull brushed metal, roughness 0.42), replacing the flat chrome tiles.
- **Tuck-and-roll seats:** the rolls are flattened cylinders (crown height 55% of the half-width), so neighbouring rolls meet in tight seams. The rolls carry their shading in uv: uv.x gives crown versus seam, and uv.y = 2 + closeness to the seat-to-back crease. The seat material uses it to darken and roughen the seams, and to shadow the rolls next to the crease. The sheen breakup now runs at two scales.
- **Cabin fill:** raised (interior 0.42, seats 0.36). Very dark trims now lean further toward a warm grey, so the cab's rear partition, money tray and bench back read by day.
- **Still to do:** crease wrinkle normals, a night practical in the cab's rear, and a dim headliner.

### Interior pass 2c (oversight notes on 2b)

Board: `shots/vehicles/interior_pass2c.jpg`. The first three frames are from the real game build (engine b3528045 with this branch's vehicles), at 21:40 at Madison Square.

- **Buckles:** a rounded latch housing (RoundedBoxGeometry) with a black press button and the tongue slot. The satin tongue is 5 × 2.5 cm, with a cut-out window and a 15° bend. The webbing's root is buried 4 cm down in the seat-to-back crease, so it rises out of the seam and lies over the roll crowns.
- **Plain vinyl:** the bolsters, centre strip and front lip carry the same seam and crease shading as the rolls (uv-encoded, darkening at the welted panel edges and the crease). Seat albedo is capped at 0.75 sRGB, so cream holds its detail in sun.
- **Cab rear:**
  - The partition has bright metal edges on its lower panel, and the money tray has a raised lip.
  - The rear face of the front bench uses wide, flattened pleats with seam AO.
  - At night, when the player's cab has its engine on, a dim practical (0.22 of the dome lamp, 45 cm behind the dome point) lights the compartment. It takes a dome slot: on Medium, that slot also serves the dash spill.
  - The blurred blocks in the partition glass are the real view through the partition and windshield.
- **Column:** a turned lathe column (flared boot, ribbed collar, shroud stopping short of the hub). A turn-signal stalk with a black tip, and a tapered shift lever with a larger knob.

### Damage follow-ups (oversight notes on round 3 damage)

Board: `shots/vehicles/damage_followups.jpg` (wall 10 m/s, wall 14 m/s, street pole 10 m/s; the obstacle is in frame).

- **Debris:** impacts of step 2 and up throw a burst of glass and lens shards from the contact point. Lamp hits throw more and larger pieces (60 on a step-3 lamp hit, 14 on a step-2 hit, 30 or 6 elsewhere). The shards settle on the road and stay for about 45 s. Low quality skips the burst.
- **Paint chips:** the body shader reads up to 8 dent slots per car (`DENT_SLOTS`; position, radius and amount). It chips paint to primer or bare metal along each dent's rim, and inside the dent where the crumple folds sharply. The chips use a Worley mask, so they come out as flakes rather than a ring. Dents close together share a slot. Repair clears the slots.
- **Obstacle-shaped dents:** `obstacleShape(collider)` sorts what the car hit into a pole, a flat surface or other.
  - **Pole** (a thin cuboid or capsule/cylinder): a narrow channel about the pole's width, pushed in along the travel direction. It is 1.35× deeper than a plain dent and folds the bumper and grille into a V. Only about a third of the broad zone crumple is applied (`poleRelief`), so the V is the main read.
  - **Flat** (a wall or a large box): a wide dent with a flat floor along the surface's normal, so the nose flattens.
- **Bumpers** can now take local dents (they are cloned on the first dent and restored on repair).
- **Scuffs:** paint streak cards now come only from scrapes (low dv, long contact), not crashes. This fixes streaks that stuck out of crumpled corners.
- **Still behind GTA:** no torn sheet metal or exposed inner structure. The crumple is a vertex morph plus local displacement, not a soft-body sim.

### Vendor art hookup (Narrative's cart panels and umbrella gores)

- **Where the art goes:** `art/vendors/vendor_<brand>_cart.png` (1536×512) and `art/vendors/vendor_<brand>_umbrella.png` (768×1024, one gore). These are the `file` names in Narrative's prompt queue. They are found at build time (`props/vendorArt.ts`), so carts with no art keep the canvas panel and the stripe canopy. No requests fail at runtime.
- **Cart panel:** the painted panel replaces the canvas texture once it has loaded. A half cart shows the matching half of the panel.
- **Umbrella:** a gore mesh 4 mm above the stripe canopy, with one material per gore. Its UVs map the art's triangle: apex (0.5, 1), rim from u 1 to u 0, so the lettering reads left to right from outside.
  - Plain umbrella: the brand's gore on all 8.
  - Sewn umbrella: this brand on gores 0–3, the other brand on 4–7.
  - With `vendor_brothers_umbrella.png`: Narrative's layout instead (brothers on the even gores, Big Cyrus on 1 and 3, Dominick on 5 and 7).
  - The valance lettering stays in code.
- Checked in the test lot with placeholder PNGs (not committed): the panels and gores are unmirrored, and the brothers layout alternates. Test: `tests/vehicles_vendorart.test.ts`.

### Seat crease wrinkles and belt webbing

Board: `shots/vehicles/interior_wrinkles_webbing.jpg`

- **Crease wrinkles:** on hero seats, the vinyl bunches into soft folds along the seat-to-back crease. The folds run across the crease, about 3 cm apart, in noise-driven clusters. They are deepest at the crease (they use the uv crease value the rolls already carry) and 2.2× deeper in the driver's worn spot. They are a bump (up to 6 mm) with light AO in the valleys, with no extra geometry, and fade out beyond 4 m.
- **Webbing:** lap belts have their own `webbing` slot (appended after `satin`). The colour is the seat colour pulled 68% toward a period tan, so the belt separates from cream and from black vinyl. Up close it shows a 1 mm twill (from uv) with darker woven selvedges, which fade out beyond 1.2 m to avoid aliasing. It is matte, and the cabin fill reaches it. The strap is now 2.5 mm thick.
- **Still behind:** no stitch-level detail, and the strap lies flat instead of sagging over the roll crowns.

### Damage nits (oversight notes on the follow-ups)

Board: `shots/vehicles/damage_nits_dusk.jpg`. The top row is from the real game build at dusk (19:35).

- **Chips:** only a narrow band at each dent's rim fold (f 0.06–0.34) and on the sharpest crumple ridges (screen curvature above 35). The flakes are 5–20 mm (Worley cells about 7 cm across, about half of them gated out), so flat panels stay clean.
- **Debris mix:** impacts shed clear and green-edged glass crumbs, amber and red lens bits (40% on lamp hits), and chrome trim slivers (a separate metal instanced mesh, at most 80). Sizes skew small (3–8 mm, with a few up to 20 mm). A third of the pieces drop and clump under the contact; the rest scatter. Shattered panes stay all glass.
- **Pole V:** the dent snaps to the pole's axis on its car-facing surface. Measured offset from the pole line: 1.5 cm. The gap seen in the earlier board was the camera angle: the undented nose rests against the pole.
- **City collision:** crashes into the city trimesh registered no damage, because Rapier compat 0.21 reports zero impulse on trimesh pairs. `sampleContacts` now falls back to the velocity lost against wall-like contact normals. City trimesh faces dent like a wall. Kerbs still don't count as crashes. Test: `tests/vehicles_trimesh.test.ts`.
- **Engine request 18:** lamp posts have no collision, so cars pass through them.

### Ultra car materials (oversight: the Ultra tier)

Board: `shots/vehicles/ultra_vs_high_dusk_wet.jpg`. It shows the Bancroft sedan at dusk under a sodium street lamp on the test lot (wet, plus one dry close-up), High against Ultra. The plan for engine (memory, LOD ladder, hero count for the Madison Square slice) is in `docs/plans/ultra_vehicles.md`.

Everything here is gated on `quality === 'ultra'`. High, Medium and Low are unchanged, so the iPhone tiers don't move. It needs no new texture files: everything is procedural or comes from the existing CC0 2K maps.

- **Paint:** a layered finish.
  - Orange peel is now in the clearcoat normal, at two scales: an 8 mm peel and a finer spray texture. The water beads sit on the lacquer.
  - The base coat of metallic colours gets flake facets: per-fleck normal tilt that glints under a point light, faded out by 2.5 m.
  - Up-facing panels gather a light dry dust veil with age and dirt. It greys the colour a little, dulls the clearcoat, and washes off in the wet.
- **Chrome:** the base colour is chromium's measured reflectance (linear F0 0.549 / 0.556 / 0.554), not an sRGB grey. Buffing arcs run along the bumpers in the roughness.
- **Glass:** a period green tint, and dried water-spot rings on dirty cars. The rings are hidden when the glass is wet.
- **Tyres:** an aged tyre blooms with a brown-grey antiozonant haze on the upper sidewall, patchy and away from the lettering. It also crazes with fine ozone cracks in the flex zone above the rim.
- **Headlamp lens:** a fake of refraction. The reflector facets sit 25 mm behind the lens and are sampled with view-direction parallax, bent by the prism slope, so the lens sparkles where the facets and the prisms line up. The rim turns mirror-like at grazing angles (Fresnel).
- **Test lot:** `addStreetLamp(x, z, intensity)` adds an 8.4 m cobra-head lamp with a shadowed sodium spot, for night boards.
- **Still to do:** the same board in the real game at W 22nd needs the engine's WebGPU Ultra path. This container only renders the WebGL2 fallback, on SwiftShader.

### Headlamp lens fix (oversight: flat white discs on both tiers)

Board: `shots/vehicles/headlamp_lens_fix.jpg` (fender close-up and front at dusk, lit and unlit, High against Ultra).

- **Before:** the lens was a near-white surface at 92% opacity with a flat emissive. Lit, it read as a blown white disc; unlit, as white paint.
- **Unlit:** silvered glass at 55% opacity up close, so the chrome bowl and bulb show through under block prisms. It goes to 90% far away, where LOD1 has no bowl.
- **Lit:** the emission is weighted to the centre (from the dome's normal), so it falls off to the rim, and the prism crests modulate it by ×0.7–1.3.
- **Smashed lamp:** goes dull and opaque.
- Applies to every physical tier (Low is unchanged). Ultra keeps its parallax and Fresnel on top.

### Street fill and variety audit (oversight: real game, W 22nd and Herald Sq)

Board: `shots/vehicles/street_fill_variety.jpg`. Real game build at 15:00, High, WebGL2 on SwiftShader. Measured with the engine head 6dc224ab plus this branch.

**Fill.** Sim owns the parked cars: kerb slots every 6.3 m, hydrant/bus-stop/corner gaps and alternate-side rules, drawn through the vehicles traffic renderer. Parked cars line both kerbs, and traffic runs in the gaps.
- **Gap found:** W 22nd between 5th and 6th Ave has no parked slots at all (0 of 235 slots within 300 m). The street is bare there, while W 22nd west of 6th is full. That is in sim's kerb data (lane kerb-room flags), so it goes to sim through oversight.
- **Cost (draw calls and triangles that vehicles add, measured by toggling the renderer groups):**

  | View | Before | After the merge below |
  | --- | --- | --- |
  | W 22nd west of 6th | 219 calls, 222k triangles | **160 calls**, 219k triangles |
  | Herald Sq | 235 calls, 358k triangles | **176 calls**, 345k triangles |

  The triangle counts vary a little between runs (traffic moves).
- **Draw-call merge (`traffic.ts`):** each model batch was 5–7 instanced meshes (paint, fixed, tail, head, sign, vinyl, shadow).
  - The paint and vinyl now share one mesh, and the tail, head and sign lamps share another. A per-vertex `part` picks the per-instance colour attribute (`instPaint`/`instVinyl`, `instTail`/`instHead`/`instSign`).
  - So a batch is 4 meshes: body, fixed, lamps and shadow. That is −25 to −27% vehicle draw calls with no visual change.
  - Lamps no longer cast shadows.

**Variety.**
- **Herald Sq traffic over 60 s of sim time** (117 distinct vehicles within 90 m):
  - 12 models.
  - At palette level: 34 colours and 62 model+colour combinations.
  - Per-car shades are new: `variantOf` now drifts each private or trade car's palette colour by up to ±6% lightness, ±10% saturation and ±1.5% hue (fade, respray and dealer batches). It is hashed apart from the rng stream, so every other choice is unchanged.
  - With them: 105 distinct looks. The remaining exact repeats (12) are fleet liveries (8 buses, ice-cream vans, mail trucks), which stay exact on purpose.
  - Models seen: Bancroft 27, Butterfly 18, Tiverton 15, Ferris 11, Homestead 9, CT40 8, Promenade 7, Bandbox 6, Scoop 5, B60 5, Courier 4, Walk-in 2.
- **Parked neighbours:**
  - Herald Sq: 5 identical adjacent pairs (same model and palette colour) out of 359.
  - W 22nd: 5 out of 179.
  - Fix: `src/vehicles/variety.ts`. `lookKey(vclass, variant)` gives model + palette colour. `distinctVariant(vclass, variant, neighbours)` steps the hashed variant until it differs from the cars next to it (deterministic, a few `resolve` calls). It is exported from the vehicles index for sim's slot builder.
  - Replayed offline on the captured slots: 5 slots re-drawn, then 0 identical neighbours on both streets. Test: `tests/vehicles_variety.test.ts`.
  - Fleet liveries (a cab rank) keep their colour when no other look is reachable.
- **Asks to sim (via oversight):**
  - kerb slots on W 22nd from 5th to 6th;
  - call `distinctVariant` in `ParkedCars.build`;
  - the remaining fill items: double-parked delivery trucks on commercial blocks, and a cab stand at the hotels.
