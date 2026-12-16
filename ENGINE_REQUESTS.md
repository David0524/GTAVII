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

## From audio: 16. Pass the interior id with the kind
- **What:**
  - In main.ts's interior hand-off, call `audioGlue.interior(kind, roomVolume, interiorId)`.
  - In AudioGlue, pass it on as `audio.setInterior(kind, { roomVolume, id: interiorId })`. `interiorId` is the `inside()` result's `interiorId` (content/interiors.json ids for heroes).
- **Why:** heroes all have kind `hero`. With the id, the Arden bar, the Varelas vault, the concourses, the Teletrack and the rest each get their own room tone and reverb.
- **Fallback:** without the id, a hero plays as a generic interior.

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

## From audio: 25. Preload the route voice when a fare boards
- **What:** when a fare boards, or the route voice changes, call `audio.preloadRoute(voice, passengerCastId?)` with the same `voice` and passenger cast id that `audio.routeCall` (request 23) will get.
- **Why:** a call waits at most 0.8 s for its voice fragments, then plays the placeholder voice. A voice whose bank isn't resident yet missed that window on its first call; route-check B had one placeholder call out of five. With the preload, all five are stitched and audible.
- **Fallback:** without it, a voice's first call can be the placeholder; the later calls are stitched.
