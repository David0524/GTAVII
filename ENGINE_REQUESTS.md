# ENGINE_REQUESTS (vehicles stream, branch `claude/youthful-newton-py223e`)

Format per ENGINE_RESPONSES.md: `## From vehicles: N. Title` with what, why and fallback.
Status as of the engine merge at a24eda4. Already answered by the engine, so **not** requested:
- **Rapier ownership and fixed 60 Hz stepping:** `src/physics/Physics.ts`. Vehicles plug into
  the `fixed(h)` callback, which runs before `world.step()`.
- **City colliders that follow the terrain:** E6 and the Phase 2 trimesh chunks. Wheels raycast
  any non-sensor collider, and chassis contacts feed damage. No event queue is needed.

## From vehicles: 1. Vehicle input context (driving actions)
- **What:** a vehicle context in `src/input/Input.ts`:
  - analog `throttle` 0..1 and `brake` 0..1 (gamepad triggers; W/S on keyboard);
  - `steer` −1..1 (left stick; A/D);
  - buttons `handbrake`, `horn`, `headlights`, `exitVehicle`, `lookBehind`;
  - touch: stick plus BRAKE and HAND buttons.
- **Why:** `Vehicle.setInput({ throttle, brake, steer, handbrake })` needs analog values. The
  on-foot `move` vector loses trigger analog.
- **Fallback:** the test lot maps `move.y` to throttle/brake, `move.x` to steer and `jump` to
  handbrake. Keyboard braking is binary, so it always locks the wheels.

## From vehicles: 2. Reflection environment (`scene.environment`)
- **What:** a PMREM environment for the city, built from the sky plus a dark street band, and
  updated when the time of day changes.
- **Why:** chrome, clearcoat paint and glass look dead without reflections.
- **Fallback:** the test lot builds its own (`streetEnvironment()` in
  `src/vehicles/testlot/TestLot.ts`). The engine can copy it.

## From vehicles: 3. Driving camera and enter/exit hand-off
- **What:** a chase camera owned by the engine, plus enter and exit: player to seat and back.
- **Why:** the vehicle side already provides what this needs:
  - `vehicle.seatPose('driver' | 'passenger')`
  - `vehicle.object`
  - `vehicle.speed`
  - the asset extents in `vehicle.asset.lod0` (`minZ`, `maxZ`, `height`), for framing.
- **Fallback:** the test lot's chase, hood and orbit cameras.

## From vehicles: 4. Engine-sound data for the audio stream (tracking only)
- **What:** nothing for the engine to build. This records that `Vehicle` now exposes `rpm`,
  `load` (0..1) and `gear` (−1 = reverse) for the audio workstream, alongside the `skid` event
  (per-wheel slip in m/s, locked/spinning) and the `impact` event (Δv, zone).
- **Fallback:** n/a.

## From vehicles: 5. Bloom and post for lamp emissives (nice to have)
- **What:** bloom, the film grade and grain from STYLE_GUIDE §1, applied to the vehicles.
- **Why:** brake, beacon and roof lights use emissive intensity 2–6 and are meant to glow.
  Vehicles look too clean without the grade.
- **Fallback:** none needed; it just looks flatter.

## From vehicles: 6. Tyre-mark decals (nice to have)
- **What:** an engine decal system fed by the `skid` event, or adopt `src/vehicles/SkidMarks.ts`
  (one draw call, 3,000-quad ring buffer).
- **Fallback:** add `SkidMarks.mesh` to the scene and call `skidMarks.add(e)` on each skid
  event.

## From vehicles: 7. New shared vehicle classes in `src/shared/traffic.ts`
- **What:** add `ambulance`, `fire_engine`, `ladder_truck`, `mail_truck`, `ice_cream`,
  `motorcycle`, `police_motorcycle` and `bicycle` to `VEHICLE_CLASSES`.
- **Why:** these are the user's roster additions (FEATURE_AUDIT, all confirmed by the user).
  The sim needs them to spawn emergency responses, mail rounds, the summer soft-serve route and
  messengers.
- **Fallback:** `resolve()` already accepts the first five through `PROPOSED_CLASS_MODELS` in
  `src/vehicles/registry.ts`. Two-wheelers aren't in the traffic renderer yet; the sim can spawn
  them with `factory.spawnBike()`.

## From vehicles: 8. Save sections for owned vehicles
- **What:** a save section holding an array of `VehicleSave`, from `vehicle.serialize()`, and
  `TwoWheelerSave`, from `bike.serialize()`. On load, pass them to `factory.restore()` and
  `factory.restoreBike()`.
- **Why:** the user wants to buy and own cars. A save covers model, variant, trim, condition,
  mileage, damage, components, upgrades, respray, plate, trunk contents, fuel, engine state,
  locks and keys, and the exact pose. The round trip is verified exact in `shots/vehicles/report.json`
  (`systems.saveRoundTrip`), and a car is about 1.3 KB of JSON.
- **Fallback:** gameplay can keep the JSON in its own section.

## From vehicles: 9. Rider hand-off and moving platforms
- **What:**
  1. `TwoWheeler` emits `crash` with `riderPosition` and `riderVelocity` (the pre-impact
     velocity). The characters stream should spawn the ragdoll from it.
  2. Subway cars are kinematic bodies (`kinematicPositionBased`), so the player controller needs
     moving-platform support to ride them (inherit the platform's velocity).
- **Fallback:**
  1. The test lot just logs the crash.
  2. Characters can parent to `train.cars[i].group` while seated.

## From vehicles: 10. Subway track data
- **What:** the sim or interiors stream supplies the track centreline per line
  (`train.setTrack(points)` at rail-top height) and drives `train.setState({ s, doorsOpen, lights })`.
- **Fallback:** the test lot's `mode=subway` runs a straight demo track with a dwell and run cycle.

## From vehicles: 11. Naming note: `vehicle.applyHit(hit)`, not `vehicle.damage(hit)`
- **What:** the brief's contract already defines `readonly damage: number` on `Vehicle`, so the
  gameplay hit entry point is `applyHit({ point, normal, impulse, type: 'bullet' | 'impact' | 'fire', source })`.
  It returns `{ component }`.
- **Related:**
  - `impact` events now carry `vehicleId`, `otherVehicleId`, `attackerId`, `attackerDriverId`
    (set `vehicle.driverId`) and `closingSpeed`.
  - `component`, `engine` and `theft` events are new.
- **Fallback:** n/a. Please relay this to the gameplay stream.

## From vehicles: 12. Analog pedal axes for touch and pad (TOUCH_CONTROLS.md)
- **What:** `Input` exposes analog `throttle` and `brake` 0..1 from the UI's touch pedals (thumb
  position on the pedal) and from pad triggers, plus `steer` −1..1. Settings keys go in the UI's
  settings store: `steerAssist` (on for touch), `steerAssistStrength` (0.6), `autoAccelerate`
  (off) and `autoCruise` (m/s).
- **Why:** the user chose analog gas and brake pedals as the touch default. `DriverAssist`
  (`src/vehicles/assist.ts`) shapes them: pedal curves, steering smoothing, a speed-sensitive
  ratio, counter-steer by yaw stabilisation with a throttle lift, and auto-accelerate with a
  cruise governor.
- **Fallback:** the test lot maps `move.y` to throttle and brake. `?assist=1` turns the assist
  on, and `?auto=1` turns on auto-accelerate.
- **Usage:** `vehicle.setInput(assist.apply(rawPedals, vehicle, dt))` each fixed step. Call
  `vehicle.setParked(true)` when the driver gets out with the engine running; the automatic
  creeps otherwise.

## From vehicles: 13. Post-merge checks: KTX2 textures, wet mask, cabin light
- **KTX2:** pass the renderer to `createVehicleFactory({ quality, renderer })` and `await factory.ready` before the first
  car. On High or Ultra, `compressedTexturesInUse()` should then be `true`: three packs from
  `public/vehicles/ktx2/{rubber,leather,surface}`, loaded through your `loadTexture` (found with
  `import.meta.glob('/src/render/Textures.ts')`).
- **Why:** this branch has no transcoder (`public/basis/`), so that path has never run here. Without it, the JPEG maps
  are used and nothing breaks, but High doesn't get 2K.
- **Wet roads:** `setRoadWetness(w)` from the weather, and `setWetMask((x, z) => 0..1)` from your puddle or wetness map.
  With both, lamp reflections show only on wet asphalt.
- **Cabin light:** `setGroundLightLevel(night)` (already your time-of-day hook) now also dims the cabin fill. When probes
  land, call `setCabinDaylight(0)` and let the probes light interiors.
- **Fallback:** everything works without these calls, with the visual cost described above.

## From vehicles: 14. Traffic hand-off: promote a hit traffic car to physics (`TrafficHandoff`)
- **What:** `new TrafficHandoff(world, scene, factory, { renderer: trafficRenderer })` from `src/vehicles`. When a traffic car takes a damaging hit, it spawns a full `Vehicle` with the same model, variant, paint and wear, the instance's pose and speed, and the id `traffic:<simId>`. Then it applies the hit. The driver brakes to a stop and turns the hazards on.
- **Hits (gameplay):**
  - `handoff.tyreShot({ vehicleId: 'traffic:<simId>', wheel, source }, sim.vehicles)` (wheel 0 FL, 1 FR, 2 RL, 3 RR).
  - `handoff.hit('traffic:<simId>', hit, sim.vehicles)` for glass, engine, fire or any `Hit`.
  - `handoff.contact(simId, impulse, point, sim.vehicles, source)` for collisions. Below an impulse/mass of 1.6 m/s nothing happens.
- **Each frame (engine glue):**
  - `renderer.setInstances(handoff.filter(sim.vehicles), cam)`, so a promoted car isn't drawn twice.
  - `vehicle.update(dt)` for each `handoff.live` entry, with your other cars.
  - `for (const d of handoff.update(dt, camera)) sim.resumeVehicle(d)`.
- **Sim:** skip agents where `handoff.isPromoted(id)`, or listen to `onPromote`. A `DemotedVehicle` comes back once the car has been far (90 m), unseen and stopped for 4 s. It holds `{ simId, vclass, variant, x, y, z, yaw, speed, save, wrecked }`. Resume the agent from that pose, or park or despawn it if `wrecked`. Keep `save` if you want the damage to persist when it's promoted again (`promote(view, save)`).
- **Player takes the car:** `handoff.keep(simId)` stops the hand-off from driving or demoting it. Once the sim has despawned the agent, `handoff.forget(simId)` hands the Vehicle over to gameplay.
- **Cap:** at most 8 cars are promoted at once (`maxLive`). Past that, the farthest is demoted early and returned by the next `update()`.
- **Known gap:** the proxy's cargo box doesn't carry the box-truck livery yet, so the lettering appears when a truck is promoted.

## From vehicles: 15. Vehicle reflection environment (one call at startup, one per time-of-day change)
- **Why:** car paint (clearcoat), glass, chrome and lamp lenses now reflect their own static street-canyon panorama instead of `scene.environment`. Cars always have a sky and a city to reflect on every tier, Low included.
- **Startup:** `setVehicleEnvironment(vehicleEnvironmentTexture(renderer))`, both exported from `src/vehicles`. It takes one PMREM pass of a 1024×512 canvas, so it's cheap.
- **Time of day:** `setVehicleEnvironmentIntensity(k)` with k from 1 (day) to about 0.12 (night). The test lot uses `lerp(1, 0.12, night)`.
- **If not called:** materials fall back to `scene.environment`, which works but reads flatter.
- **Later:** when the city has real reflection probes, pass a probe's PMREM texture to `setVehicleEnvironment` instead.

## From vehicles: 16. Two shared traffic classes: `pickup` and `panel_van`
- **Ask:** add `'pickup'` and `'panel_van'` to `VEHICLE_CLASSES` in `src/shared/traffic.ts`. Oversight asked for 8–10 distinct silhouettes on a 1974 Midtown street, and the roster now has an Ostrander Hauler 10 pickup and an Ostrander Bandbox 20 panel van.
- **Until then:** they ride existing classes. `box_truck` resolves to the Hauler 25% of the time and `step_van` resolves to the Bandbox 40% of the time.
- **Already wired:** `PROPOSED_CLASS_MODELS` in `src/vehicles/registry.ts` maps `pickup` and `panel_van`. Once the classes are in the contract, move those entries into `CLASS_MODELS` and drop the stand-in weights.
- **Sim:** spawn weights are the sim's call. Pickups are suggested around 3% and vans around 5% of Midtown traffic.

## From vehicles: 17. Impact severity on the existing `impact` event
- **Hook:** keep listening to `vehicle.on('impact', (e: ImpactEvent) => ...)`. The event now carries `severity: 1 | 2 | 3`, and `impactSeverity(dv)` is exported from `src/vehicles` for anyone who needs the same steps.
- **Steps (speed change of the blow, m/s):** 1 = dents and scuffs (2–5), 2 = crumple, cracked glass, sagging bumper, hood sprung (5–10), 3 = shattered glass, bumper off, hood bent open (over 10).
- **Timing:** one event per blow. It goes out when the blow peaks (the first quiet physics step), so `speedChange` and `severity` cover the whole hit. A blow past step 3 goes out at once.
- **Source:** vehicles keep sampling their own Rapier contacts; the engine doesn't need to forward collision events. When the city's colliders are swapped in, nothing changes as long as they're in the same Rapier world.
- **Open question:** a per-vehicle emitter today. If the engine wants a global bus, re-emit from `VehicleFactory` (one line per spawn); say if you want that.

## From vehicles: 18. Solid street-lamp posts (and other street furniture)
- **Problem:** lamp posts from `StreetLights.ts` are visual only, so cars drive through them. (Checked in the real build: rays at bumper height around four lamps near the spawn hit nothing.) Hydrants, mailboxes and sign posts are probably the same.
- **Ask:** a fixed collider per post in the vehicles' Rapier world: a cylinder with radius 0.12 and half-height 4 at the pole base (head − arm × `HEAD_OUT`, `y` = kerb top), in the `G.WORLD` group. Rapier handles thousands of fixed cylinders cheaply. If memory is a concern, stream them with the chunk colliders.
- **What vehicles do with it:** a thin cylinder or cuboid is read as a pole (`obstacleShape`), so the car takes a narrow V bite at the contact. Board: `shots/vehicles/damage_nits_dusk.jpg`, which used a stand-in collider at a real lamp base.
- **Later (optional):** knock-down posts (a dynamic body above about 12 m/s, as GTA does). Say if you want vehicles to own that.

## From vehicles: 19. FYI: city trimesh crashes now register
- Rapier compat 0.21 reads back zero contact impulses on trimesh pairs, so crashes into the city's collision dealt no damage. `VehiclePhysics.sampleContacts` now falls back to the velocity lost against the contact normal, for wall-like normals only. Test: `tests/vehicles_trimesh.test.ts`. Nothing is needed from the engine.

## From vehicles: 20. Register the vehicles warm-up provider (one line)
- **Ask:** after `carLights = new CarLightPool(...)` in the vehicles block of `main.ts`, add
  `registerWarmup('vehicles', (g) => vf.warmup(g, { scene, shadows: false }));`
- **What it does:** `vf.warmup` builds one car per model (metallic and flat paint, cab glass or not, the bikes, one car with every damage look) into the warm group. It switches on every LOD level, effect sprite, shard pool and decal mesh, and names materials by slot and structure, so `warmClasses` gives about 80 classes that match the distinct programs.
  - It adds the scene's shared fire light (a `PointLight` at intensity 0) before your frames draw. A burning car used to add its own light mid-game, which relinked every material in view.
  - Its dispose pins every pipeline linked since it started, your two warm frames included. three releases a pipeline when its last render object goes, and a geometry swap (hero promotion, dent copy) disposes before it recreates, so unpinned pipelines relinked on the spot.
  - After pinning, it frees the warm room in full: every car's geometries, materials and render objects, and the damage morphs of every asset that no live car holds (`releaseAsset`). The pinned pipelines keep the programs, so new cars still link 0. On the test lot at Low, the heap after the warm-up went from 58.2 MB to 35.7 MB.
- **Register it before the title warm pass runs**, or the cars are only covered from the arrival pass. Building the cars takes about 2 s of main-thread time (model generation the game would do later anyway).
- **Measured** (test lot, WebGL swiftshader, High): after the warm-up, new cars of any model, hero promotion, dents, bullet hits and a crash link 0 programs. Before, it was 23–82 per new car.

## From vehicles: 21. Instanced LOD1 for nearby parked/traffic cars (after U1)
- Accepted earlier as an item after U1: draw LOD1 cars as instances with per-car paint as an instance attribute (as the traffic renderer does at LOD1/LOD2 today), so a street of parked cars costs one draw per model rather than one per car. Vehicles will supply the instanced material when engine schedules it.

## From vehicles: 22. Prepare the car the player is walking up to (`vf.prepare`), and the post pass at the carjack
- **Ask:** while the player is on foot, call `vf.prepare(physics.world, scene, modelId, pose, variant)` once a frame for the car that `tryEnter` would take next: the nearest takeable traffic or parked car within about 10 m, with the same `modelId`, variant and pose as `tryEnter`'s spawn.
  - `factory.spawn` then returns that already-built car instead of making a new one.
  - Code to copy (tested locally in `Driving.ts`): `prepareNext()`, called from `update()` when `!this.car`. It finds the nearest car the same way as `candidate()`, resolves the model, and calls `f.prepare(world, scene, modelId, { x, y: heightAt(x, z) + 0.25, z, yaw }, variant)`.
- **What it does:**
  - The car is built 400 m below its spot with its body disabled. Its meshes are switched on 4 render objects per frame, its spawn-time dents are run, and once the worker has the hero mesh, the car is promoted and staged again.
  - At most 2 cars are prepared at a time. One nobody has asked for in 8 s is freed.
- **Measured** (perf harness, Low, a5fd66a9 + vehicles 59b36e6b, with a local 4 s walk-up before `tryEnter`; the harness itself carjacks in the same tick as the teleport, so a prepared car never gets a frame):

  | Phase | Measure | Without prepare | With prepare |
  | --- | --- | --- | --- |
  | drive | Worst frame | 261 ms | 30 ms |
  | drive | Hitches | 2 | 0 |
  | car-enter | Hitches | 2 | 7 |

  The extra car-enter hitches are the staging frames: `make` 50–120 ms, plus 60–160 ms of node building on swiftshader.
- **The carjack frame itself:** with the car fully staged, that frame still costs about 340 ms.
  - The car is 58 ms of it.
  - 271 ms is one `renderObject` call for the post pass's `RTT` quad. On that frame the canvas, pixel ratio, render-target sizes and quad material versions are unchanged, and the harness already runs with `autoq=0`.
  - Most likely cause: swiftshader defers the scene pass's GPU work. The staged car was never rasterized (it sat 400 m down), and swiftshader compiles fragment routines on first rasterization, so the first draw that samples the scene texture waits for it.
  - If so, this is mostly an artifact of perf's software renderer, not something to change in engine. It needs checking on a hardware GPU.
- **Done:** engine landed `prepareNext` at 8067ff0a.

## From vehicles: 23. Parked cars at LOD0, plus an async precompile hook (target 9.4, not 9.3)
- **(a) Merge 8b1ea442 and 50c63106** (with 0911336d already merged, `lod0Near` stays 0 until (b) and PERF's run).
  - 8b1ea442, the warm provider: zero-morph stand-in panels instead of live morph-baked cars; honours `ctx.signal` after every await; the disposer no longer keeps the cars alive. Test lot, Low: provider 1.2 s, 0 links for new cars after it, heap after dispose 22.7 MB (was 35.7).
  - 50c63106, parked promotions: a promoted car is built 400 m down with its own materials hidden and turns on one material per frame (one node build each). Only one car stages at a time; shared materials are never hidden. Parked-class static cars are warmed in both paints.
  - **Measured** (test lot, High, swiftshader, this container's CPU): promotion frames went from 264–344 ms to 10–54 ms, mostly 20–35 ms; 0 links. The worst frame is a single paint material's node build (~40 ms here).
  - The same branch fixes `src/vehicles/thumbnail.ts` (the itemThumb bug, fb6a9888): the renderer is back on its own target before any await, and thumbnails are serialised. Browser check with 5 concurrent thumbnails: target restored at every frame, all 5 images drawn. The old code left the renderer on a disposed thumbnail target, and 538 game frames rendered into thumbnail targets during the readbacks.
- **(b) Async precompile hook for parked promotions, in render/warmup.ts.** One paint node build can't be split from vehicles' side. three's `compileAsync` builds node graphs in 8 ms slices, but it has to run in the real render context (your pass, render target and MRT), or its NodeBuilderState cache key won't match the frame's.
  - Suggested shape: `precompile(object: THREE.Object3D): Promise<void>`, handed to the traffic renderer (`pr.precompile = ...`). It compiles `object` in the game scene's context, and the promotion waits for it before showing the car.
  - Once that's in, the promotion frames should fall to the ~10 ms steady frame. Then turn on `pr.lod0Near` per tier (Low 3, Medium 4, High+ 8) after PERF's walk and drive runs with it on are clean.

## From vehicles: 24. Prepare the two nearest cars within 8 m (Driving.ts, request 22 follow-up)
- **Why car-enter still builds the car on its frame (PERF 01036f2d: 4 hitches, about 50 node setups on the player car).**
  - The setups are the taken car's own render objects. three's node-build cache key has every node's id and the geometry's morph-attribute ids in it. The warm-up therefore can't stand in for a real car: no warmed instance can match a car that wasn't drawn.
  - The one route to 0 setups is drawing that exact car beforehand, which is what `vf.prepare` does (request 22).
- **Two things stopped that, both measured in PERF's harness at d1afd3c7 on Low:**
  1. `prepare()` never built the car. That was vehicles' bug: an already-morphed asset's bake restarted every call. It's fixed in 954b645c, with a test.
  2. `Driving.prepareNext` prepares the single nearest car within `ENTER_R` (3.2 m edge distance). The harness walk-up stands 8 m from the car it picked, and another car was nearer (10.4 m). The picked car was never a candidate.
- **Ask:** in `src/engine/Driving.ts`:
  - prepare the two nearest takeable cars within `PREP_R = 8` (vf.prepare keeps two, and staging is 2 render objects a frame shared between them, 0068167e);
  - keep the 3.2 m `ENTER_R` for entering.
  - Diff (against d1afd3c7):
    - `candidate()` becomes `candidates(r, n)`, nearest first, with `candidate()` = `candidates(ENTER_R, 1)[0]`.
    - `prepareNext` keeps a plan per key, refreshed every 0.25 s, for `candidates(PREP_R, 3)` without `own`, taking the first 2.
  - The full diff is in vehicles' session; I'll paste it on request.
- **Trade-off:** with prepare working, walking past parked cars within range stages them. On swiftshader Low that is about 10 ms of node build per render object the next frame.
  - PERF's walk had 4–6 hitches, up to 180 ms, in my runs with 954b645c, including 0068167e's per-frame budget.
  - Worth considering in prepareNext: only prepare a car the player is heading toward (velocity · direction > 0.5), or one near which the player has stopped.
- **Longer term (after 9.3.1):** shared car material graphs, with per-car values on `onObjectUpdate` uniforms, would make a new car cost 0 node builds except where its morph targets are new.

## From vehicles: 26. Kerb placement for long vehicles (buses, box trucks): `placeRole` takes a car slot
- **Bug (oversight, gameplay-visible):** `Driving.placeRole('board', 'bus', x, z, 'ct40')` near Madison Sq took the nearest parked-car slot (a ~5 m slot on Broadway's diagonal kerb). The 12.2 m CT-40 then sat across the kerb and over the sidewalk (board shots/vehicles/bus_madison_sq.jpg, 15:00 row). Box trucks (6.5–8 m) do the same in tight rows.
- **Ask**, in `src/engine/Driving.ts` (engine's file; vehicles doesn't touch it):
  - When the model is longer than a car (`factory` model spec `L > 6`), place it in a kerb-aligned slot with clearance, not a car slot:
    - Preferred: a **bus stop** (a stop sign plus kerb) from the sim's street furniture, if the sim has one within the search radius.
    - Otherwise: a run of consecutive parked slots on the same lane and side whose combined length is ≥ `L + 1 m`. Take them all (`takenParked`), and centre the vehicle on the run.
  - Pose: yaw along the lane tangent at the run's centre (not the first slot's yaw). Lateral offset from the kerb line = `W / 2 + 0.25 m`, so the kerb-side tyres sit in the gutter, not on the kerb.
  - If no run fits within 60 m, return null (the mission can fall back), rather than a car slot.
- **What vehicles can supply:** each model's `L` and `W` (and wheelbase) are in `src/vehicles/models.ts` `MODELS`. If it helps, I'll add `factory.dims(modelId) → { L, W, wheelbase }` on my branch. Tell me and I'll push it.
