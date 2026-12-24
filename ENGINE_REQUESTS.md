# ENGINE_REQUESTS

Requests from workstreams to the engine session. Answers go in `ENGINE_RESPONSES.md` on the
engine branch. Format: `## From <team>: N. Title` with what, why and the fallback we use until it ships.

## From audio: 1. Wire the AudioSystem into the game loop
- **What:** in `src/main.ts` (engine-owned), construct `new AudioSystem({ quality: quality.name })`
  from `src/audio/index.ts`; after `world.load()`, call `audio.load({ streets })` (it reads the chunk
  files itself unless you pass parsed `ChunkData[]` as `chunks`); every frame call
  `audio.update(dt, { position, forward, up, velocity })` from the camera (velocity = camera
  position delta / dt, used for Doppler). `unlock()` arms itself on the first user gesture, but please
  also call it from your own "tap to start"/first-input handler. Pause menu: `audio.suspend()` /
  `audio.resume()`. Backgrounding, bfcache and iOS interruptions are handled inside.
- **Why:** the brief's integration contract; the engine owns `main.ts`.
- **Fallback:** the `?audio=1` test scene (one guarded line in `main.ts`, already on my branch).

## From audio: 2. Audio settings keys in `src/settings/Settings.ts`
- **What:** add `volMaster`, `volAmbience`, `volSfx`, `volDialogue`, `volRadio`, `volUi` (0..1,
  default 1; the engine applies a squared taper internally), `loudnessProfile: 'mobile' | 'homeTheatre'`
  (default `'mobile'`; -16 vs -23 LUFS), `audioIgnoreSilentSwitch: boolean` (default `false`; iOS only:
  when true the game plays even with the ring/silent switch on), and `radioSubtitles: boolean`
  (default `false`). Map them to `setBusVolume(bus, v)`, `setLoudnessProfile(p)`,
  `setIgnoreSilentSwitch(on)` via `settings.subscribe`.
- **Why:** user volumes per bus are in the brief; loudness profile and silent-switch behaviour are
  user choices, not mine.
- **Fallback:** all buses at 1, mobile profile, silent switch respected.

## From audio: 3. World state feeds
- **What:** call `setClock(minutes, date)` from the world clock (N1), `setWeather(w)` from weather,
  `setPower(area, state)` from N2, and `setInterior(kind | null)` on interior enter/exit (the
  narrative `kind`s: diner, sro, bar, precinct, loft, cinema, shop; plus subway, stairwell).
  For the Interiors stream's `inside(x, y, z) -> { kind, roomVolume }`: call
  `setInterior(kind, { blend, roomVolume })` every frame near a door, where `blend` goes 0 → 1 as the
  player passes through the doorway (street sound filtered through the door, then fading; room
  tone and reverb fade in); `rooftop` is treated as open air (no muffling).
  `setPower` takes `'all'`, a district id (`garment`, `fur`, `flower`, `eighth`, `deuce`, `herald`)
  or `'x,z,radius'`. If you'd rather pass your N2 area object (`{ blocks }`, `{ at, radius }`,
  `{ district }`) I'll accept it as-is; tell me which.
- **Why:** ambience, AC units, neon and signal relays, subway service and the city hum all follow
  these.
- **Fallback:** the clock stays at 17:30 on 1974-06-21, clear weather, power on, outdoors.

## From audio: 4. Lightning is audio-led: please flash the sky on `audio.on('lightning')`
- **What:** in rain the audio system schedules thunder and first emits
  `'lightning' { distance, delay, near }`; thunder arrives `delay` seconds later (distance/343).
  Please flash the sky/clouds on that event (visual equivalent, per the never-audio-only rule).
  If you would rather own lightning, call `audio.play('thunder', at, { near })` instead and I'll
  turn the internal scheduler off.
- **Fallback:** thunder without a flash (ambience only, carries no information).

## From audio: 5. Subtitle channels in the UI
- **What:** `audio.dialogue.on('subtitle', e)` gives `{ id, speaker, text, duration, channel, overheard?, at? }`
  with `channel` = `scene | ambient | radio | phone`; `audio.dialogue.on('subtitleEnd', e)` gives
  `{ id, cut, text? }` where `cut: true` means the overheard line was cut as the player walked away
  (render the trailing "…", N3). `audio.on('radioSubtitle', e)` carries DJ/news lines for the car
  radio (behind `radioSubtitles`). `dialogue.play()` resolves only after the line has been on screen
  for its reading time (~15 chars/s, never under 1.2 s).
- **Why:** N3 and the narrative rule that nothing is audio-only.
- **Fallback:** the test scene draws its own subtitles.

## From audio: 6. Content paths for dialogue and radio
- **What:** I fetch dialogue from `${BASE_URL}content/dialogue/<script>.json` (the narrative format)
  and will read station definitions from `${BASE_URL}content/radio/stations.json` (schema in
  `src/audio/radio/stations.ts`). Please serve `content/` at that path (copy to `public/` at build
  time), or tell me to take scripts through `audio.dialogue.registerScript(json)` from your loader.
- **Fallback:** a missing line plays as `[missing line script/id]` (subtitle shows it), and the four
  PLACEHOLDER stations run.

## From audio: 7. Forward to vehicles: rpm, load and event payloads
- **What:** `attachVehicle({ id, rpm, load, position, speed?, velocity?, on? }, profile)`: please
  have `Vehicle` expose `rpm` (engine rev/min) and `load` (0..1 throttle-ish) getters, and give
  `skid` events `{ intensity 0..1, speed m/s, position: [x,y,z] }` and `impact` events
  `{ impulse N·s, speed m/s, position }`. Profiles: `v8_big`, `v8_small`, `i6_worn`, `i4_compact`,
  `diesel_bus`, `diesel_truck`, `v8_truck` (or pass a vehicle class and I map it).
- **Fallback:** I estimate rpm/load from speed through a 3-speed automatic model (the same one used
  for AI traffic), and impacts from a default impulse.

## From audio: 8. Forward to sim: event payloads
- **What:** I consume `honk { vehicleId, x, y, z, duration? }`, `collision { x, y, z, impulse?, a?, b? }`,
  `nearMiss { x, y, z, a? }`, `hail { x, y, z, pedId? }`. Optional, nice to have:
  `signal { x, z, group, phase }` on phase changes (relay clicks in the controller cabinets) and the
  `busStop` state on buses (door hiss) — the latter already matches the contract's `state`.
- **Fallback:** fields are parsed defensively; relay clicks run on my own 90 s cycle per signal POI.

## From audio: 9. Forward to characters: footstep event shape
- **What:** animation `footstep` events as `{ position: [x,y,z], surface?, intensity 0..1, run?, who }`
  (`who: 'player'` or the character id) — passed to `audio.footstep(e)`. Surface is optional:
  I derive grating/asphalt/concrete/park/interior from the world when it's absent. For lip-sync,
  I can publish per-line syllable timings from the placeholder voice (and amplitude envelopes once
  real voice files exist) if that helps; say which.
- **Fallback:** procedural steps for the nearest pedestrians from their sim speed; none for the
  player until the event exists.

## From audio: 10. Data bug: modern OSM part heights on 1974 stand-ins (Eighth Ave, 40th–42nd)
- **What:** chunk buildings with `flags = StandIn | OsmPart` carry modern tower heights on
  period stand-ins: ids 3171–3174 (year 1883, 8 floors, 227–319 m) at about (-835, -1450), the east
  side of Eighth Ave at W 40th–41st, which is the 2007 tower's parts; and 4258/4259 (1932, 2 floors,
  157–168 m) and 4262 (1904, 4 floors, 183 m) around W 42nd. Probably the OSM `building:part`
  replacement runs after the post-1974 stand-in substitution, so parts of a removed tower survive.
- **Why:** visible skyline anachronism; for audio, the canyon measurement there sees 230–320 m
  walls, so Eighth Ave at 41st gets far too much reflection energy.
- **Fallback:** none on my side (I use the chunk data as-is). Found by the canyon ray debug view
  in `?audio=1`.

## From audio: 11. Build step for rendered speech (user approved build-time rendering, 2026-11-26)
- **What:** in the deploy build, run `npm run audio:voices:build` before `vite build`, with the
  narrative `content/` present at `public/content` (copy it in first).
  - No system packages: eSpeak NG is the npm WASM build and ffmpeg is `ffmpeg-static`, both
    devDependencies, GPL-3.0, build-time only, never bundled (verified against the production bundle).
  - **Cache:** renders are keyed by hash(speaker|emotion|text|voice) in `node_modules/.cache/t74-voices/`,
    which Vercel's build cache restores between builds, so a typical build only renders changed lines;
    the step then copies the current lines into `public/audio/voice/` (ignored by git).
  - **Never fails the build** (`--soft`): if content is missing, the WASM or ffmpeg can't load, or a line
    fails, it logs a warning and exits 0; anything not rendered plays the placeholder voice.
  - Measured (4 cores, CPU-only): cold cache 223 s; warm cache after a fresh checkout 1 s; missing
    content exits 0 with a warning.
    Deployed output 38 MB (Opus + AAC), fetched per line on demand.
- **Why:** keeps ~35 MB per narrative revision out of git, keeps GPL code out of the shipped game, and
  keeps preview deploys fast across branches.
- **Fallback:** without renders, lines play the formant placeholder voice with correct subtitle timing.

## From audio: 12. Street vendors: just bind the sim (updated after sim fb337dc)
- **What:** nothing vendor-specific for most vendors. `audio.bindSim(sim)` (request 1) now also listens to the
  sim's vendor events and reads `sim.vendorViews`:
  - lifecycle and position: vendorSpawned, vendorOpened, vendorGone, and pushed carts from the views;
  - calls: vendorCall, vendorShout, monteScatter;
  - sales: vendorServed, vendorAct serve;
  - knock-overs: vendorAct right_cart, which is the sim's answer to the `cartOverturned` notice;
  - reactions: vendorCower, vendorFled, vendorRecovered.
- Also from the bound sim: pedBumped, pedGotUp, litter (sidewalk reactions); nothing to wire.
- **Two optional extras:**
  - Physics: when a cart tips, call `audio.vendor` handles' `knockOver(impulse)` for impulse-scaled crashes. A duplicate within 2 s of the sim's report is ignored.
  - Ice-cream truck: the sim doesn't own it. Use `const h = audio.vendor(id, 'ice_cream_truck', at)` with `h.move(at, speed)` and `h.remove()`.
- **Why:** audio can't see vendors otherwise. Cost: ≤3 looping voices near the listener; `vendor_corner` scene
  update p95 0.8 ms on High.
- **Fallback:** without a bound sim, no vendor audio (nothing breaks).

## From audio: 13. Forward gunfire from gameplay (combat)
- **Update (2026-12-02):** no per-shot calls are needed any more. `audio.bindGameplay(gameplay)` (request 14) also listens to gameplay's `shot`, `impact` and `hit`. Per-weapon sounds come from gameplay's weapon ids. Bullet cracks, whizzes, casings and interior/exterior handling all run inside audio; pass `indoors` on `shot` if gameplay knows the shooter is inside.
- **What:** the gameplay/combat code calls audio directly. One call per round:
  - `audio.gunshot([x, y, z], tier)` at the muzzle. `tier` is 'cheap' | 'service' | 'magnum' | 'shotgun' | 'auto'. Pass `{ indoors: true }` when the shooter is inside.
  - `audio.bulletPass(muzzle, hitPoint)` for each round's flight.
  - `audio.bulletImpact(hitPoint, material)`, where material is 'brick' | 'concrete' | 'metal' | 'car' | 'wood' | 'glass' | 'dirt'.
  - `audio.gunFoley('pump' | 'dry' | 'reload', at)` on those animations.
- **Why:** audio can't see weapons. Travel time, canyon echoes, the HDR duck and the whiz test all run inside audio.
- **Also, for sim:** forward the same shots to `sim.emit({ type: 'gunfire', x, z })` as today. Vendors and peds react through the sim, and audio voices those reactions from the sim's events.
- **Cost:** a shot is 1 voice plus up to 8 echoes (High) or 4 (Low). Measured on the `shootout_8th` scene: p95 0.6 ms on High, voice cap held.
- **Fallback:** no calls means no gunfire audio.

## From audio: 14. Police dispatch: bind gameplay's emitter, and use audio's place names
- **What:**
  - Call `audio.bindGameplay(gameplay)` once. Audio listens to `radio`, `police`, `copKilled` and `reportFiled`, and runs the scanner itself.
  - Set `policeSys.placeName = (x, z) => audio.placeName(x, z)` ("West 31st and 8th", from the map's real intersections).
  - Show `audio.on('dispatch', e)` as subtitles. The payload is `{text, speaker: 'Central' | 'Car N', duration, urgent}`.
- **Why:**
  - Dispatch is stitched from build-time voice fragments.
  - Radio text that uses audio's place names stays inside the rendered vocabulary.
  - Anything outside the vocabulary is garbled on air, but stays readable in the subtitle.
- **Build:** nothing new. The fragments render in `npm run audio:voices:build` (request 11). The deploy grows from 31 to 50 MB of fetched-on-demand speech, about 3,600 fragments.
- **Heat:** audio reads the tier from `reportFiled.severity`. If gameplay adds an explicit `heat` event `{tier}`, call `audio.setHeat(tier)`.
- **Fallback:**
  - Without the binding, no scanner plays.
  - Without renders, every word garbles, but the subtitles still work.

## From audio: 15. Side-quest state for foreshadowing
- **What:** gameplay (or whoever tracks side quests) calls `audio.questState(questId, state)`:
  - `'discovered'` when the player first meets the quest;
  - `'after'` when it resolves.
  - Quest ids are as in content/foreshadow.json (`mission.side_*`).
- **Why:** audio plays narrative's overheard foreshadowing near each quest's place before discovery, and the after-lines once it resolves.
- **Fallback:** without calls, every quest counts as 'before'. The lines keep playing (with 5-minute cooldowns) even after the player has met the quest.



## From interiors: 12. Below-grade interiors: subway stations, the 33rd St passage, cellars
The subway (Herald Square mezzanine and platforms, the old 33rd Street passage, the Penn Station IND platform), the Arden boiler-room cellar and the Corwin elevator pit (M19) all sit below street level. Interiors can build the geometry and colliders down to about −12 m, but the world ground and terrain colliders at street level block the way down.
Needed from the engine:
1. **Ground cut-outs:** a list of polygons (world x/z) where the street or sidewalk ground mesh and its collider are removed. Interiors would publish them per chunk beside the traversal files (`public/data/interiors/below/<i>_<j>.json`). Typical cases: subway stairwells (about 1.6 × 4 m, with a railing kerb), sidewalk cellar doors, building basements (inside footprints, which have no ground collider today).
2. **Subway stair entrances:** the engine owns the street-level stair kiosk and railings (exterior geometry, the green globe lamps); interiors own everything below the first landing.
3. **Rendering below grade:** the sky and sun are off when the camera is in a below-grade cell. Interiors already flag such cells; a flag `underground: true` on CellOut is proposed.
Until this lands, below-grade interiors are built and testable in the `?interiors=1` gallery but not reachable in the game. The Arden boiler room was moved to grade for this reason.

## From interiors: 13. Light records for the PBR/probe foundation (addendum to request 9, 2026-12-02)
Oversight asked that interiors use the engine's probe and lightmap path, not a parallel one. Until request 9 lands, interiors keep baking into vertex light. The records are already in the shape the foundation will consume, so the switch is a consumer change, not a data change:
- `BuiltInterior.lights[]` (`LightOut`): per-cell x, y, z, colour, intensity, kind and flicker.
- **New kind `shade`:** an enamel or steel shade over a bulb. It is a downward spot, full intensity within about 23°, cut off at about 45°, with a 3% spill outside. It is used by `pendant()` and `workLight()`.
  - These are the natural candidates for the "2 shadowed per cell" budget.
  - `tube` is a 1.2 m linear fluorescent, `neon` is omnidirectional with little reach, and `bulb` is a bare or opal source that throws more down than up.
  - Window portals (`PortalOut` with b = -1) carry the glazed opening for sun and sky.
- **New `BuiltInterior.haze`:** smoke or dust density per metre of view distance (the Arden bar is 0.02). The interiors material fogs toward a lamp-lit warm grey. Please carry it as a per-interior volumetric or fog parameter in the PBR path.
- **Asks:** confirm `shade` as a spot type in the light importer, and say whether interiors should tag the two shadowed lights per cell explicitly (proposed: `LightOut.shadow?: true`), or whether the engine picks them by intensity and kind.

## From audio: 18 (filed as 16; renumbered, gameplay's 16 is the one-wallet fix). Pass the interior id with the kind
- **What:**
  - In main.ts's interior hand-off, call `audioGlue.interior(kind, roomVolume, interiorId)`.
  - In AudioGlue, pass it on as `audio.setInterior(kind, { roomVolume, id: interiorId })`. `interiorId` is the `inside()` result's `interiorId` (content/interiors.json ids for heroes).
- **Why:** heroes all have kind `hero`. With the id, the Arden bar, the Varelas vault, the concourses, the Teletrack and the rest each get their own room tone and reverb.
- **Fallback:** without the id, a hero plays as a generic interior.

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

## From audio: 17. Call audio.prewarm(listener) on the loading screen
- **What:** after `audio.load()` resolves, and while the loading screen or title is up, call `audio.prewarm({ position, forward, up, velocity })` once with the spawn camera.
- **Why:** it builds every bed and voice graph and loads the HRTF database before play. Otherwise the first three frames in play cost 6–15 ms each.
- **Fallback:** without it, those frames spike once at the start of play.


## From audio: 18. Skid surface and gear changes on vehicle events
- **What:** on the vehicle passed to `audio.attachVehicle(...)` (request 7):
  - give `skid` events a `surface`: `'asphalt' | 'wet' | 'steel' | 'cobble'` (steel = bridge grating or road plates; cobble = Belgian-block streets);
  - emit `shift { gear }` when a manual box (trucks, buses) changes gear.
- **Why:**
  - Tyres squeal differently on each surface (vehicle-check E measures the four as distinct).
  - Trucks and buses clunk and hiss on each shift. Without the event, audio guesses a shift from a sharp rpm drop under load, which works for scripted rpm but can mistake a hard brake for a shift.
- **Fallback:**
  - Without `surface`, skids are 'wet' when the weather has wet the road, otherwise 'asphalt'.
  - Without `shift`, the rpm-drop guess stays on. One `shift` event switches it off for that vehicle.

## From audio: 19. Driver's seat, pedals and indicator
- **What:**
  - When the camera is in the driver's seat (or close behind it, in first person), call `audio.setCabin(vehicleId, { windows })`, where `windows` runs from 0 (shut) to 1 (down). When the player gets out or the camera leaves the car, call `audio.setCabin(null)`.
  - On the object passed to `attachVehicle`, add three optional getters:
    - `brake()`: the pedal, 0..1;
    - `indicator()`: -1 left, 0 off, 1 right;
    - `surface()`: the same values as the skid surface in request 18.
  - Call `audio.prepareVehicle(classOrProfile)` on the loading screen for the player's car, and again when the player walks up to a car. It loads that class's recorded engine, about 0.03–0.26 MB to download and 0.4–3 MB decoded.
- **Why:**
  - **Cabin:** the player's engine is heard through the firewall and floor, and the street is muffled by the body and glass. The cabin layer adds drivetrain whine, trim rattles, the dash clock and the flasher. vehicle-check G–K measures all of these.
  - **Brake and indicator:** the brake squeal and the flasher need these inputs.
  - **Preloading:** the recorded layer joins the synthesis as soon as it has loaded.
- **Fallbacks:**
  - Without `setCabin`, everything is heard from outside.
  - Without `brake()`, braking is estimated from deceleration while the throttle is shut.
  - Without `indicator()`, the flasher is silent.
  - Without `surface()`, rattles assume asphalt.
  - Without `prepareVehicle`, the recording loads on attach, and the engine stays synthesis-only until the download and decode finish (not measured on devices yet).

## From audio: 20. Speak witness lines and shop greetings through audio.say
- **What:** play these two kinds of line with `audio.say(speaker, text, position, { subtitle: true })`. The text must be exactly the content's text, because renders are found by speaker and text.
  - **Witness lines:** when a witness beat fires (`objectives[].witness.lines[key]` holds `[speaker, text]`), pass that speaker and text.
  - **Shop greetings:** when the player enters a shop, use speaker `<shop id>.keeper` (for example `shop.royal_cafeteria.keeper`) and the shop's `greeting`.
- **Why:** these lines are rendered (dusk_on_broadway's six witness lines, the 11 greetings), but the generic bark path doesn't look renders up.
- **Fallback:** a line without a render plays in the formant placeholder voice, with its subtitle.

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

## From audio: 21. Weather, lightning and hydrants
- **What:**
  - **Weather:** call `audio.setWeather('rain', intensity)` with an intensity from 0.2 (drizzle) to 1 (downpour). It used to be all-or-nothing.
  - **Lightning:** flash the sky on `audio.on('lightning', { distance, delay, near })`. Audio already emits it, and the thunder arrives `delay` seconds later (distance / 343). A scripted storm can call `audio.thunder(distanceMetres)`.
  - **Hydrants:** when the player opens or shuts one (or a script does), call `audio.hydrant(x, z, open)`.
- **Why:**
  - Rain level, its texture (patter to roar), the downspouts and the splashes all follow the intensity.
  - The thunder delay is measured against distance (weather-check E).
  - Summer side-street hydrants run on their own schedule; these calls add or stop game-driven ones.
- **Fallback:**
  - `setWeather('rain')` with no intensity is a downpour, as before.
  - Without a listener for `lightning`, there's thunder with no flash.
  - Without `hydrant` calls, only the scheduled summer hydrants run.

## From audio: 22. Sound-source props: the tin bird
- **What:** when the interiors prop marker "one tin bird still chirping (sound source)" is placed (the clothing-shop window on E 31st St, unit b379u1, the tin_birds stranger's tell), call `const stop = audio.tinBird('prop.tin_bird', windowPosition)`. When the tin_birds stranger is done and the window empties, call `stop()`.
- **Why:** narrative wants the wind-up chirp every 3–6 s, quiet, audible within about 6 m. props-check measures this: in its band, 8 dB over the 3 a.m. street at 6 m, under it by 15 m. Audio has no prop positions of its own.
- **Fallback:** without the call the window is silent, and the stranger still works.

## From audio: 23. Forward route call-outs to audio
- **What:** the HUD already commits `'audio:route_call', { voice, text }` (GameHud.ts). Forward it to `audio.routeCall(voice, text, passengerCastId)`. `passengerCastId` is the companion's cast id (for example `char.odessa_pruitt`, `npc.cab_fare_night_worker`), when there is one.
- **Why:** the call is spoken in the passenger's own voice, stitched from build-time fragments, with the line as subtitle. route-check covers all 1,105 context × speaker × template × street combinations; Nick's double-slot line is included.
- **Fallback:** without the passenger id, each context's default voice is used: a businessman fare, the cab driver, Rose for the cardiac fare. Without the forwarding, the HUD shows the turn and nobody speaks.

## From audio: 24. Umbrella open/closed
- **What:** when the player opens or closes an umbrella, call `audio.setUmbrella(open: boolean)`. Indoors needs nothing; audio already mutes it there.
- **Why:** rain on the canopy over the head comes from a CC0 field recording, about 3 dB under the rain bed around it. With recordings off, the rain synthesis's canvas surface stands in. Measured by tools/audio/realism-check.ts E.
- **Fallback:** without the call, no umbrella layer plays. Everything else in the rain is unchanged.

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

## From exteriors: 1. Hero-block hook (Ultra only)
- **What:** at `quality === 'ultra'`, for the building ids in `src/world/exteriors/buildings.ts` (`HERO_BUILDINGS[*].gameId`), call `buildHeroBuilding(spec, sidewalkY)` from `src/world/exteriors/facade.ts` in the chunk worker. It returns one MeshArrays-like buffer per material key (position, normal, uv in metres, colour = grime/lit flag, index). Then drop that building's shell triangles, plugs, spill and procedural `detail` from the chunk. Keep physics on the shell footprint. Materials come from `src/world/exteriors/materials.ts`; see `tools/exteriors/inject.ts` for the reference node setup.
- **Why:** U3 hero facades (docs/plans/exteriors_slice.md §6). The board injector can collapse shell triangles but not the released `detail` arrays.
- **Fallback:** board-only runtime injection (`tools/exteriors/inject.ts`). Nothing ships.

## From exteriors: 2. Lamp field on exteriors materials
- **What:** expose `applyLampLight` (or `lampIrradiance`) on `__T74`, or apply it in the hook.
- **Fallback:** the injector multiplies its albedo by `world.propMat.emissiveNode` (vertexColor · E / π). It works, but it relies on the prop material's node.

## From exteriors: 3. Wet term, puddle mask, soot/streak masks
- **What:** a wetness/puddle input on the ground sets for SSR, plus world-space soot streaks under sills and cornices in the facade layer.
- **Fallback:** vertex grime baked by the kit.

## From exteriors: 4. Texel-density streamer for `public/textures/exteriors/`
- **What:** load 2K only within about 10 m and 1K beyond; never at High/Medium/Low. Budget ≤ 160 MB GPU (plan §4).
- **Fallback:** 2K albedo plus 1K normal/ORM, loaded only by the board injector.

## From exteriors: 5. Board capture on real WebGPU
- **What:** headless WebGPU on SwiftShader renders near-black here. Can engine provide a GPU runner, or confirm that WebGL2 + `ultrapost=1` is the accepted proxy for boards?

## From vegetation: 1. A tree-renderer hook in `src/world/Parks.ts`
- **What:** Parks keeps its benches, lamps and rails. For trees, in `Parks.load()`, try
  `const { TreeField } = await import('../vegetation/TreeField')`, then
  `this.trees = new TreeField(quality, data.trees, { time: parkUniforms.time, wind: parkUniforms.wind })`,
  `await this.trees.load(base)` and `root.add(this.trees.root)`. Skip the trunk/canopy InstancedMeshes when that
  succeeds; keep them as the fallback (also behind `?veg=0`). In `Parks.update(dt, cam)`, call
  `this.trees.update(dt, cam, camera)` every frame (it rate-limits its own re-sort and needs the camera for impostor
  view selection). `stats` gains `trees.stats` (draws, tris, instances per LOD).
- **Also, optional:** pipeline `build.ts` street trees: kind 3 (pin oak) for about 20% of the non-plane street trees.
  Kinds would be 0 London plane, 1 American elm, 2 honey locust, 3 pin oak. Field 5 stays as it is.
- **Why:** the vegetation stream replaces the blob trees with procedural period trees (LOD mesh plus octahedral impostors),
  without editing engine-owned files.
- **Fallback:** a `?veg=1` test path inside `src/vegetation/`. The blobs stay in the game until the hook lands.

## From vegetation: 2. ART_SOURCES entries
- **What:** add the vegetation rows from `docs/CREDITS.md` § Vegetation to `docs/ART_SOURCES.md`: ambientCG LeafSet002/010/014/016
  and Bark001/004/006/009, all CC0, fetched 2026-12-10 at 2K-JPG. Changes: leaves cut from the sheets and composed into
  2×2 cluster atlases, then graded; bark graded and resized. Everything is encoded to KTX2 under `public/vegetation/tex/`.
  The masters are rebuilt by `tools/vegetation/masters.py`.
- **Fallback:** the sources are already logged in CREDITS.md.

## From vegetation: 3. Park furniture from exteriors' kit (oversight queue item 4)
- **What:** park benches, lamps and hoop fences from exteriors' kit (`src/world/exteriors/props.ts`, exteriors 3065bcb2),
  placed by vegetation from parks.json (benches, lamps, rails). Please:
  (a) In `Parks.load`, skip `buildBenches`, `buildLamps` and `buildRails` when `this.trees?.dressesPark` is true (TreeField
      sets it once the kit loaded). Parks keeps them as the fallback.
  (b) Add the 157 park lamps to the lamp field / LampSpots registry at y ≈ 3.4 (incandescent, warm), so the dusk pools
      exist. If you prefer, TreeField can hand the list over: `trees.parkLamps: {x, y, z}[]`.
- **Why:** oversight wants period benches, acorn lamps and hoop fences in the park, and exteriors owns the kit.
  Lamp light is engine-owned.
- **Fallback:** today's Parks furniture stays.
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

## From exteriors: 6. Stacked LiDAR part 4915 extruded from the ground (200 Fifth)
- **What:** building 4915 (chunk -1_-1, x -62.5..-46.4, z -87.3..-64.0, h 65.7 m) has `minHeight 0`. It is a rooftop mass that sits on 4914 (h 61), but it is extruded from street level, so its walls with windows stand inside 4914's volume: about 14 m behind the Fifth Ave front, through interiors' Toy Center lobby. 4916 beside it already has `minHeight 61`. Fix: clamp 4915 `minHeight` to 61 in the pipeline. More generally, clamp any part that lies inside a taller-footprint sibling to the host's roof.
- **Fallback:** none on the exteriors side. A cut rect would also delete the above-roof part.

## From exteriors: 7. Instance the prop kits in StreetFurniture, and cut a hole for the subway stairs
- **What (a):** `src/world/exteriors/props.ts` exports `PROP_BUILDERS[type](kit, lod, seed)` for every furniture.json type: hydrant, meter, callbox, payphone, busstop, mailbox, trash, newsstand. Each builder writes into a pure-data Kit in a local frame (+z front, y up from the kerb top). Proposal: build each type once per LOD (Ultra 0, High/Medium 1, Low 2) and instance it in place of the primitive merges. Materials: 'paint' (new `kind: 'paint'`, colour × grime in the vertex colour), 'propsigns' (png atlas), 'wire', 'kiosk', 'papers', 'iron'. Per-instance cost: meter 450 / 230 / 20 tris, hydrant ≈1.4k / 900 / 300, callbox ≈1.1k / 800 / 300. The meter seed picks the VIOLATION dial (every sixth); a per-instance index is enough.
- **What (b):** the 23rd St BMT stairs (`SLICE_SUBWAYS`: x, z, yaw) need a 1.7 × 4.6 m hole in the sidewalk so the stair well can go down. Until then the kit draws a dark well plate with step lines.
- **Fallback:** the board injector builds the slice's props as one merged kit and hides the engine instances in the slice bbox.

## From audio: 25. Preload the route voice when a fare boards
- **What:** when a fare boards, or the route voice changes, call `audio.preloadRoute(voice, passengerCastId?)` with the same `voice` and passenger cast id that `audio.routeCall` (request 23) will get.
- **Why:** a call waits at most 0.8 s for its voice fragments, then plays the placeholder voice. A voice whose bank isn't resident yet missed that window on its first call; route-check B had one placeholder call out of five. With the preload, all five are stitched and audible.
- **Fallback:** without it, a voice's first call can be the placeholder; the later calls are stitched.

## From audio: 26. A camera's click, and landlords who speak
- **Camera:** when a character takes a picture on screen, call `audio.camera('slr', [x, y, z])` (Rita's 35 mm: mirror, shutter, film wound on) or `audio.camera('instant', at)`. Gameplay's `notice` kinds `evidencePhoto` and `photoNothing` already play the instant camera; nothing to do for those. The missions that need the call are Rita's: M05 Contact Sheet, M13 Contact Prints, M08.
- **Landlords:** gameplay's `bark` with `bark: 'landlord'` carries `speaker` and `text`, and nothing speaks it. Call `audio.say(e.speaker, e.text, <listener position>, { subtitle: false })`. All 24 lines are rendered under exactly that speaker string.
- **Fallback:** without these, the photos are silent and the landlord is a caption.

## From audio: 27. The stall guard needs the audio update every frame
- **What:** keep calling `audio.update()` every frame while the game is live (main.ts does), and `audio.suspend()` when a menu holds it (AudioGlue does).
- **Why:** if a second passes with no update, the audio thread takes it as a freeze and fades to silence. It fades back as soon as updates return. A new game mode that skips the call would go quiet after a second.
- **Kill switch:** `audio.setStallGuard(false)`.

## From audio: 28. Tell audio when the listener is under an awning
**On claude/audio-hooks-74 (wired, waiting for review).** The ray would never have hit: awnings aren't in the static colliders. It reads three points of weather's rain-shelter map instead (`RainShelter.canopyTops`), three times a second, only while it rains and the player is on foot outdoors. Lower than 4 m counts as canvas.

- **What:** a few times a second (4 Hz is enough; audio eases it), only while it rains and the player is outdoors on foot:
  `audio.setCover(hit === null ? 0 : 1, kind)`, where `hit = physics.ray(cam.x, cam.y + 0.3, cam.z, 0, 1, 0, 9, player.collider)`. Use the camera position, since that is the listener.
- **`kind`:** `'canvas'` for an awning (rain drums on it overhead), `'solid'` for a marquee, scaffold or bridge (only quieter). If the ray can't tell them apart, pass `'canvas'` for a hit under 4 m and `'solid'` above.
- **Please check:** that awnings are in the static colliders on every tier. If they aren't, the ray never hits and nothing changes.
- **Until it is wired:** nobody hears an awning overhead, and the street rain stays at its open level. Nothing breaks.
- **Also needed:** `audio.followWeather(weather)`, already on claude/weather-74.

## From audio: 29. Steam vents and crowd umbrellas
**Steam and storm: on claude/audio-hooks-74 (wired, waiting for review)**, in `src/engine/AudioGlue.ts`, with weather's strikes (`followStorm`) and gusts (`followWind`). Crowd umbrellas are still open: walkers don't open any yet.

- **Steam, once claude/weather-74 is in:** one line after `audio.load()` resolves, next to `followWeather`:
  `audio.setSteamVents(STEAM_VENTS, steamAmount)` (both from `src/world/steamVents.ts`). Until then audio plays steam at places with no plume.
- **Umbrellas, once the crowd has them:** `audio.umbrella(open, [x, y, z])` when a walker near the player opens or shuts one (within about 15 m is enough), and `audio.setUmbrella(open)` for the player's own.

## From audio: 30. More from the player's car in `attachAudio`
**Brake: on claude/audio-hooks-74 (wired, waiting for review).** No turn signals exist on the cars yet. Road surface: asked streets for a lookup.

- **What:** in main.ts's `attachAudio`, beside `rpm`, `load` and `speed`, also pass (each optional, each already understood by audio):
  - `brake: () => <pedal 0..1>`: brake squeal follows the pedal instead of a guess from the car slowing;
  - `indicator: () => -1 | 0 | 1`: the turn-signal flasher clicks;
  - `surface: () => 'asphalt' | 'wet' | 'steel' | 'cobble'`: what the wheels are on, if anything knows. Skids and trim rattles already use it; tyre roar by surface comes once it exists.
- **Nothing to do for crashes:** `on` already passes every vehicle event through, and audio now listens to `impact`, `component`, `engine` and `theft`. If anything else plays a crash or glass sound for the player's car, drop it so it isn't heard twice.

## From audio: 31. Doors: one call when a door moves
**Asked interiors for `onDoor` directly**; main.ts on claude/audio-hooks-74 already listens if it exists. Car doors when the player gets in and out are wired there.

- **What:** `audio.door('open' | 'close' | 'locked', [x, y, z], { material, old, bell, hard })`, the position at the middle of the leaf.
- **Where:** in `Interiors.update` (interiors' file), where each door's `target` and `open` are worked out: `'open'` when `target` goes 0 to 1; `'close'` when `open` comes back under about 0.02; `'locked'` when the player comes within reach of a locked door (once per approach). A callback like `onBuilt` that main.ts passes to audio would do.
- **`material`:** `'glass'` for a glazed street door (`DoorOut.glazed && street`), `'metal'` for lofts, basements and fire doors, otherwise `'wood'`. `old: true` for the Corwin, the Arden and tenements; `bell: true` for small shops' street doors.
- **Cars:** nothing to call. `attachAudio` passes `doorOpen: (seat) => v.doorOpen(seat)` (on claude/audio-hooks-74), and audio hears every door that swings, front and rear, however it is moved. Getting in without a swinging door stays silent.
- **Footsteps:** nothing needed. `setGround` can go on saying `'concrete'`; audio takes that as "unknown" and looks the surface up.

## From audio: 32. Road surface and manhole covers, once claude/streets-74 is in
- **What:** in `src/engine/AudioGlue.ts`, after `audio.load()` resolves, two calls (streets 7e2555b64 and 2e4d149b7; neither file imports three.js):
  - `loadRoadNoise(base + 'data/roadnoise.bin').then(() => audio.setRoadBlocks(blockShowing))` from `src/world/streets/surface.ts`: tyres drum on the Belgian block one sees, for the player's car and the nearest traffic.
  - `audio.setManholes(coversNear)` from `src/world/streets/covers.ts`: loose covers clank where there is one.
- **Until then:** asphalt everywhere, and covers clank at places audio made up, where nobody sees one.

## From audio: 33. Pigeons and umbrellas, for whoever draws them
- **Pigeons taking off:** `audio.flock([x, y, z], count, startled)` once, as they leave the ground. `startled`: a shot, a horn or someone running through them. From the first call on, audio stops making up wing beats of its own.
- **Open umbrellas in the crowd:** `audio.followUmbrellas((x, z, r) => [{ x, y, z }, ...])`, the open ones within r metres (canopy height). Rain patters on the nearest as it passes. `audio.umbrella(open, at)` when one opens or shuts nearby.
- **Until then:** silent, and nothing breaks.

## From audio: 34. Theatre fronts and the flower market
- **Nothing needed for racks, hand trucks and pigeons:** audio reads sim's `racks()` and `flockStartle` through `bindSim`.
- **Theatre fronts (exteriors, 42nd Street and Times Square):** `audio.setMarquees([{ x, y, z, chase }], (minutes) => lit)`: one entry a front, `y` over the ground, `chase` where the bulbs run. From the same list the light bake uses.
- **Flower market (streets):** `audio.setMarket({ rows: [[-592, -438.2, -345, -438.2], [-592, -421.9, -345, -421.9]], open: marketOpen })`, with `marketOpen` from `src/world/streets/flowerKit.ts`. It is only heard where people stand at the stalls.
- **Where:** `src/engine/AudioGlue.ts`, after `audio.load()` resolves. Before that: silent, nothing breaks.

## From vehicles: 26. Kerb placement for long vehicles (buses, box trucks): `placeRole` takes a car slot
- **Bug (oversight, gameplay-visible):** `Driving.placeRole('board', 'bus', x, z, 'ct40')` near Madison Sq took the nearest parked-car slot (a ~5 m slot on Broadway's diagonal kerb). The 12.2 m CT-40 then sat across the kerb and over the sidewalk (board shots/vehicles/bus_madison_sq.jpg, 15:00 row). Box trucks (6.5–8 m) do the same in tight rows.
- **Ask**, in `src/engine/Driving.ts` (engine's file; vehicles doesn't touch it):
  - When the model is longer than a car (`factory` model spec `L > 6`), place it in a kerb-aligned slot with clearance, not a car slot:
    - Preferred: a **bus stop** (a stop sign plus kerb) from the sim's street furniture, if the sim has one within the search radius.
    - Otherwise: a run of consecutive parked slots on the same lane and side whose combined length is ≥ `L + 1 m`. Take them all (`takenParked`), and centre the vehicle on the run.
  - Pose: yaw along the lane tangent at the run's centre (not the first slot's yaw). Lateral offset from the kerb line = `W / 2 + 0.25 m`, so the kerb-side tyres sit in the gutter, not on the kerb.
  - If no run fits within 60 m, return null (the mission can fall back), rather than a car slot.
- **What vehicles can supply:** each model's `L` and `W` (and wheelbase) are in `src/vehicles/models.ts` `MODELS`. If it helps, I'll add `factory.dims(modelId) → { L, W, wheelbase }` on my branch. Tell me and I'll push it.

## From exteriors: 8. Seat Storefronts signs on hero fronts in `heroSignSlots`
In board 5d (`shots/exteriors/storefronts_close.jpg`, f8325055), engine's KAPLAN BEAUTY PARLOR board straddles a cast-iron pier on 200 Fifth's 23rd St front. The pier hides the middle, so it reads "KAPLAN BE | TY PARLOR". `src/world/exteriors/facade.ts` exports `heroSignSlots(spec, oy)`, but nothing calls it. It returns one slot per shop bay: centre x/y/z, yaw, and the clear width and height between piers. Request: inside a hero footprint, place Storefronts boards at those slots and fit the text to `width`, instead of the generic street-front plan. Bays that already carry one of my painted fascia boards (3 of 4) can take the engine sign or skip it; either is fine.

## From exteriors: 9. Rooftop clutter from the kit (low priority; oversight, after vegetation's 230 m far board)
`roofset(k, lod, seed, w, d, floors)` lives in `src/world/exteriors/props.ts` (17f4f29b). It takes a kit frame at the roof-deck centre (y = deck, +z = street side) and draws:
- tar and gravel patches
- a parapet with coping
- a stair bulkhead
- a water tank on roofs of 5+ floors
- chimneys and vents
- a roof garden, 1 roof in 7

The parts are also in PROP_BUILDERS: watertank, roofbulkhead, chimney, roofvent. Everything uses the one 'roofkit' material, so a chunk merges to one draw per LOD.

Average triangles per 20 × 15 m roof:

| Tier | Triangles |
|---|---|
| Ultra | 1107 |
| High | 752 |
| Low | 249 |

Request: in the props.ts roof pass, replace the box bulkhead and cylinder water tower with `roofset` — Low for the far ring, High near the heroes if the budget allows.

## From exteriors: 10. Let photo mode go below the terrain (board 6c, from the subway landing)
`FlyCamera` clamps the camera to `heightAt + 0.4` (src/camera/FlyCamera.ts:37), so a `?cam=` inside the BMT stair well (landing, y ≈ −1.06 m) pops up to street level. Request: skip the clamp in photo mode when `?camfree=1` is set, or inside a `setSubwayCut` rect.

## From exteriors: 11. Street-lamp light on heroes: use the normal-mapped normal, and shadow it near the camera (oversight: facades read flat at night)
Hero materials receive `lampE = world.propMat.emissiveNode` and add `albedo · lampE` to their emissive. As I read `src/render/lampLight.ts`, `lampIrradiance(normal = normalWorld)` is called once, for propMat, with the default `normalWorld`. That is the geometric normal, so the brick and brownstone normal maps (normalScale 1.2 on brick) never modulate the lamp term. It is also unshadowed, so cornices, lintels and sills cast nothing onto the wall below. At 20:50 and 23:00, boards 1b and 5d (6073bfa0) show walk-up walls lit evenly, with no relief catching the lamps.

The reveals, sills, lintels and courses are real geometry at LOD0/1 already: `opening()` and `surround()` in facade.ts, with reveal depths of 0.1–0.25 m.

Request:
- (a) Give `ExtCtx` a function, for example `lampAt(normal)`, that returns `lampIrradiance(normal)`, so each hero material can pass its perturbed normal. The texel fetches stay the same; it only adds the normal-map read per call site.
- (b) For the 1–2 lamps that already hold a real SpotLight (`lampSpots.ts`), let that spot cast shadows onto the hero meshes at High and Ultra. That gives the cornices and sills under the nearest lamp their shadow.

Measure first: if (a) costs too much on mobile, gate it to Ultra.
