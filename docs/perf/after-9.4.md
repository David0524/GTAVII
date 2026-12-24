# To measure after the 9.4 gate

## Priority (user, 12-23, relayed by oversight)
- **Desktop first:** High and Ultra are the main targets and are measured first, in the 9.4 gate and in the 15x work. Then Medium.
- **Low must keep working:** it loads, plays, does not crash and does not run away on memory. Its current limits are warnings to oversight, not release blocks. No more detailed Low studies.
- The 9.4 gate so far has no Ultra run. The 9.3.4 baseline is below.

### Ultra baseline, 9.3.4 (local ea523d31, WebGL2, SwiftShader, New Game, dialogue + walk, two runs)
| | run 1 | run 2 | +10% limit on the mean |
|---|---|---|---|
| play median frame, ms | 1083 | 1067 | 1182 |
| main-loop CPU median, ms | 36.9 | 38.5 | 41.5 |
| draws, median | 658 | 659 | 724 |
| card worst frame, s | 4.8 | 4.4 | within run-to-run spread |

No console errors in either run.

Working list. Figures here are the owners' own unless marked PERF; nothing below has been re-measured by PERF yet.

## 9.4 gate decisions (oversight, 12-23)
- **Draw limits, 9.4 only:** Medium 665, Low 415 (a warning only). High keeps 664 at play start and 685 in the walk, plus up to 30 for near people. CPU, frame, link and memory gates are unchanged: a CPU fail is a fail even if draws pass.
- **Facades:** only "no neon or light patches in the shadow casters" is for 9.4. The main-pass cut (Medium 35, Low 10), warming per tier and values as uniforms move to 9.5.
- **vehicle:bancroft:** check on the next head. If the 128 draws repeat, find the cause and send it to vehicles.
- **f4bbefd1 does not ship** (oversight, 12-23). Blockers with engine: the Bancroft's first draw, the first near pedestrians, the card's worst frame. Ultra and Low are skipped on it; find the source of the walk's +45% CPU.
- **No Vercel deploys until the game is final or close to it** (user, relayed by oversight, 12-23). The 9.3.6 play test and further 9.3.5 / 9.3.6 runs are dropped; 9.3.4 stays only as the 9.4 baseline. 9.3.6 exists as docs/releases/9.3.6.patch on claude/awesome-keller-i9tmmu, so the live build keeps the WebGPU clothing bug for now.
- 9.4 stays an internal gate with the same limits. **Next: the 15x target on desktop.** Finish High and Medium on f4bbefd1, explain the walk's CPU, then the bundle and merging spike.
- **Order on the next head:** High, Ultra, Medium, then a short Low check. The bundle spike waits for the gate (spike-bundles.md).

## WebGPU, High (oversight, 12-23)
- Neither PERF's gates nor oversight's New Game test had ever run the game on WebGPU, its first choice on desktop.
- **From 9.4 on,** "loads, reaches play, no errors, no device loss" on WebGPU blocks a release, if the game can run on it in this container at all. Main-loop CPU is information until there is a baseline.
- `run.ts --webgpu` runs it, with wgpuProbe.js recording device losses, uncaptured errors and pipeline creation. 9.3.4 is queued as wgpu-934-high-1 (New Game, dialogue, walk, then 5 minutes of play). 9.4 follows on engine's next head.
- A device loss here may be SwiftShader's and not the game's: if both builds lose the device in the same place, the gate cannot be judged in this container.

## Commits
- vehicles 42d7f70a2 (idle hero GPU buffers drop; expect heroCache <= ~64 MB / ~400 buffers vs 103 MB / 793) + 771643960 (box truck)
- exteriors b490613f (KTX2 atlases via extAtlas; needs engine line in ExteriorHeroes.material): measure Low atlas bytes (~48 MB -> ~3.1 MB), names ext:*
- interiors c91354de (goodsAtlas/streetStrip 512 wide on Low, named interiors.*; card atlas pages named)
- characters d48852fa6 (garment-kit textures on demand; Mayhew scene 96 -> 16 MB, leads 98.7 -> 29.3 MB compressed)
- vehicles 6fa13d951 (LOD1 r4), edce5d26d (night glass panorama), 0452dce1f (moving-promotion flash)
- characters 316642040 (HeadLibrary LRU really evicts + disposes; on top of d48852fa6; main bc68557fa): confirm HeadLibrary <= 20 heads / buffers at 30-min soak
- interiors b4e1e3bd (intLite branch 1; re-measure diner/Corwin/Penn with ?intLite=0 vs on)
- vehicles a30358b78 (L2 parked skip, ?parkskip=0: interleaved A/B + abboard, GL uploads/bufferSubData) + b1008008a (hero 64 MB byte cap, ?herocap=0)
- sim 3da4e6e2 (lever 2: megamorphic peds -> 1 hidden class; Node High 0.72->0.40, Low 0.355->0.19; re-measure in-game 'sim' section + sim.lastUpdateMs)
- vehicles 71d772c4c (L1a vehmerge; draws 1170->1046 self-measured High; WATCH fragment cost: merged shader evaluates 3 looks/pixel — interleaved ?vehmerge=0 pairs: GL draws, FB binds, total CPU, GPU proxy + abshots --parked board)
- characters: 1d06e1a95 (supersedes 08c8d5b63, whose foot-IK was wrong) vs parent 08c8d5b63~1 - GC count/ms + crowd ms in x15 crowd+walk, interleaved; abboard foot-IK vs ?oldalign. Owner: ~24 KB per ped-frame still allocated walking (from ~62)
- exteriors: 164443c1 (street reflection on clear shop glass; replaces f1836e13) - High interleaved A/B ?clearhold=0 vs ?clearhold=0&glasstrace=0 at a storefront; owner claims +17% close-up in own rig, zero in shipping default and on Low
- vehicles 51e11cf8c (L1b shared ground quads, ?vehdecal=0 off; pick order after 4e9065462: ff5e91614, then 51e11cf8c). Owner: test lot, 120 cars, night draws High 180 -> 107, Low 277 -> 130; frame CPU not measured, WebGPU not checked, adds an R8 mipmapped array texture (check Low memory). Views and switches for this and 71d772c4c: docs/batch/vehicles-15x-ab.md on claude/youthful-newton-py223e. Still allocating per frame: lightCandidates, promote() near list, handoff.filter during a promotion
- characters d9a801636 (claude/characters-74, after 9.4; follows 22ad0e477). Owner's figures, not re-measured: 23% of generated pedestrians are women in skirts, so a full near ring averages 0.7 / 1.4 / 2.3 / 3.2 of them on Low / Medium / High / Ultra (calculated, not counted in a street). Update 0.091 ms per skirted near ped in Node (0.084 before), about 0.2 ms a frame for an average High ring. Allocations in SkirtBones.update removed by reading only: CONFIRM with a heap profile. New build pass that drops skin under cloth, sliced, cost not measured: CHECK build slices and long tasks at New Game and on first near ped
- characters 22ad0e477 (cloth bones, near-ring women in skirts; switches ?oldskirt, ?oldgait). A COST, not a saving. Owner, node: Character.update 0.017 -> 0.080 ms per such ped-frame (4.7x), build +5 ms, crowd template bake +24 ms in the worker, allocates per frame. Measure in x15 crowd: character ms, GC, program count (owner expects no new programs, unchecked). Lever 3a alone is still 1d06e1a95
- interiors three hero shops: A c550588c vs B 80745399 (claude/interiors-tenderloin; build each; 80745399 replaced 1ef6a218 on 12-23 per oversight. The branch head is lighter: check with oversight which one ships before running). Oversight holds them for the post-9.4 delta until this is in. 200 Fifth, `?interiors=1&at=-94.9,-43.5,0`, High and Low, 15:00 and 21:50, units b4914s5 (beauty), s6 (pawn), s8 (bodega) plus one position at the bodega's door (it only shows its distance level from the first spot). Interleaved frame time, draws, textures + RTs. Separate the near card page with ?intNear=0; time its upload on walking up to a shop on Low (SwiftShader proxy only, no hardware here). Owner: 27-30 draws per shop at B
- crowd in-view-first near bodies (claude/crowd-74; tree: 1ac827927 or f4bbefd1 + docs/crowd/step1-stuck-builds-on-1ac827927.patch, then docs/crowd/step1b-in-view-first-on-top-of-step1.patch; owner was still pushing the second on 12-23). Full-detail people go to those in view; bodies that lose their place are kept hidden: up to 5 extra High, 7 Ultra, 2 Medium, 0 Low. High and Ultra, default spawn, body pool complete: (1) page heap, GPU process, textures, default vs ?nearspare=0, after turning around until crowdStats.nearKept is full; (2) worst and p95 frame in the second after crowdStats.nearBuilds rises, on a 180-degree turn and stop (several arrive at once, 5 in the owner's High run); (3) if easy, same with ?nearbydist (old behaviour). Owner's figures, one High run with drawing stopped: crowd CPU facing north 1.5-1.7 ms vs 1.2-1.7 before; no memory or hitch figures
- Ultra triangles at the 200 Fifth shops (exteriors, 12-23; owner's count, not re-measured; which build was not stated). One frame, 2 m from the bodega window, 15:00, WebGL2: 8.83 M triangles, 1,291 draws with shadows. Main pass before culling: world 2.72 M (exteriors' fronts about 690 k of it), **street lights 1.73 M in 140 meshes (engine's)**, street furniture 765 k (+371 k in shadows), traffic 603 k, parks 269 k. To measure on Ultra: (1) street lights off, as the ceiling for a simpler lamp post beyond about 40 m (engine); High's GPU ranking already had lights third, about 125 of 1090 ms; (2) coarser shadow casters for prop kits (exteriors); (3) High fronts beyond about 60 m, owner expects up to -380 k (exteriors, being written). Merged facades on Medium are 30 draws, not 24, and not recounted since the new rows
- audio 6364a2c4c (claude/audio-tenderloin-74): re-measure in the game once engine merges it. Audio thread share of a core at Herald Square rush hour, owner: High 0.51 -> 0.25, Ultra 0.55 -> 0.28, Medium 0.46 -> 0.23, Low 0.37 -> 0.18; budget 0.05. Run tools/audio/cpu-live.ts next to an in-game trace of the audio thread. No dropout claim on this machine
- **new crowd: ready, 58416a8b7** (12-24): baked crowd on by default on High, Ultra and Medium, files in public/characters/crowd (53 people + 6 shadow bodies, 6.4 MB; one person joins per frame after play starts). `?crowdbake=0` old bodies, `?crowdshadow=full` without the shared shadow bodies. Owner, WebGL2, cameras 1/2: Ultra 14:00 719/560 -> 698/540 draws, 5.63/4.42 -> 5.23/4.26 M triangles; High 22:00 626/503 -> 604/481, 4.13/3.30 -> 3.85/3.16 M. Measure hitches while people join. The notes below are from before it was ready
- new crowd, old against new (claude/crowd-74 @ ecedcf6c7, off by default): draws, main thread, GPU proxy. "Crowd in one draw object" has no commit behind it: UNKNOWN until measured. **Wait for the baked pictures in public/characters/crowd (crowd will say): without them the game silently uses the old bodies, with one console warning; check scene userData.crowd.bakedOn before trusting a run.** Switch ?crowdbake=1 (not on Low); add crowdkeep=1 to hold both and flip .bakedOn in one run, but it keeps the old meshes in memory, so measure memory without it. Owner's counts, High, Madison Sq 14:00, two cameras, one run: scene draws 677/535 -> 655/517, crowd colour draws 63/43 -> 52/34, one shadow pass 35/27 -> 23/17, mid triangles 289k/148k -> 259k/131k, crowd CPU no real difference. **Those counts are WebGL2 only,** where the batch is one multi-draw. So about 20 draws fewer there, not one draw. **On WebGPU three issues one command per visible body shape** (owner, High, cameras 1/2, single moments from different runs): colour commands 65/39 -> 58/47, one shadow pass 37/25 -> 48/39 (MORE than before); render objects, which carry most of the main-thread cost, 65/39 -> 15/12 and 37/25 -> 5/4. Count with renderer.info; crowd's own stats show the batch as 1 (add stats.batchShapes - 1 to instDraws and shadowDraws). Coming right after the switch: shadows from about six shared simple bodies; note whether a run is before or after that. To measure: hitches as people come in (owner saw 4 and 17.7 ms at worst), total memory over time, main thread with budget.ts; real GPU time needs a real card
- taxi merge, vehicles f2129c683 (claude/youthful-newton-py223e; board docs/batch/taxi-madison-2.jpg at 464947743). Owner, parking lot, WebGL2, day, ONE shadow map: Ultra at 3 m 108+97 -> 10+1 draws, High at 50 m 37+28 -> 8+1. To measure: real shadow map count, WebGPU, ms
- glow: settled. High draws 28 passes, 24 of them blur, in both looks; with baked lighting's `daylook=1` halation is skipped at strength 0 and it is 16, 12 of them blur. Their 55 and 31 count each pass twice (webgpu.md). "About 12" was oversight's TARGET. **Decided 12-24: the HDR look ships with halation at 0, engine takes the skip, the shared blur is dropped.** Next question: what the 12 bloom passes (bright, five levels blurred twice, composite) cost on the main thread, then a picture check with fewer or smaller levels. The draws inside 24 blur passes took about 0.25-0.3 ms a frame; setting up each pass is not in that figure
- weather, wet streets (claude/weather-74 @ **23d293a6**, replaces 19abad02; never 086073e8 or 27b528f0, the game does not start there). Budget at most 1.5 ms GPU at High when wet, nothing when dry. **The GPU figure needs a real graphics card; none here.** Views: ?quality=high&fresh=1&title=0&seed=1974&autoq=0&look=hdr&cam=-22,1.62,-33,94.5,4.7&time=21:50 plus (1) weather=overcast&wetness=0, (2) weather=overcast&wetness=0.9, (3) weather=rain&wetness=1, (4) weather=rain&wetness=1&wet=0; (3) minus (4) is its cost. Also Ultra on WebGPU. In 66502786 the wet reflection also reads the sky photo where a ray ends in open sky (two more texture reads, wet pixels only). Measurable here: passes, draws, main-thread time, and hitches on a drive in the rain: the city from above is now drawn in kept 64 m tiles, one tile and one map at most every 6 frames (owner, 600 m drive, software count: never more than one a frame, 21 draws on average, 47 at most). New at night when wet, on every tier: a lamp highlight in the ground shader, up to 9 more texture reads per wet pixel, so also Low at 21:50 with weather=rain&wetness=1 against the same with &wet=0. Owner's software count when dry: 28 passes / 422 draws / 2,394,411 triangles, same as engine's build. First cuts if slow: TAPS (19 reads per wet pixel), then STEPS in src/render/WetReflections.ts
- exteriors, merged fronts (patch b2c780194, docs/patches/exteriors_heroes.patch; not merged by engine on 12-23; `?heromerge=0` is full detail). Owner's counts, Madison Sq, WebGL2, 1280x720, 54 fronts instead of 29: their triangles before culling / casters Ultra 333-485k / 262-345k (full detail 878k / 765k), High 293-410k / 225-331k. Whole frame: Ultra 3.5-5.1 M triangles, 618-766 draws; High 2.8-4.3 M, 487-565. **One Ultra frame (Fifth Ave south, noon) had 7.5 M and 1,460 draws where the same view had 3.5 M and 632, unexplained: check whether a frame that redraws every shadow cascade does this, how often, and what it costs (a hitch candidate).** Medium, Low, frame times and the furniture's new 24 m / 70 m steps are unmeasured
- weather, steam and clouds (claude/weather-74 @ **66502786**, named by weather 12-24; also use it for the wet-street runs in place of 23d293a6). Count passes at High, W 23rd from about x -26, z -29, two plumes in view. Steam: one extra half-resolution pass "Street steam", 16 steps, only with a vent within 95 m and in view, ?steam=0 off (Low: quarter resolution, one plume). Cloud shadows: no pass, ?clouds=broken against ?cloudshade=0. Haze: no pass, ?air=0 is the old fog. Budget: one extra pass and about 0.5 ms at 1440p on a mid desktop card for steam and air together. Passes, draws and main-thread time can be measured here; **the GPU times need a real card**
- baked lighting, the bake itself (claude/baked-light-74 @ af370214 or later; final numbers only after it merges with 9.4). **Same daylook on both sides,** because daylook changes the pass count (it skips halation at strength 0): bake `look=hdr&daylook=1&gi=0` against `gi=1`; contact shade `gi=1&contact=0` against `contact=1`. Default on High, Ultra, Medium; Low needs gi=1. Owner: 3.76 MB download, 13.3 MB GPU texture, 3 (at 6.6-7.9 m height 6) reads of one 3D texture per pixel in place of the hemisphere light and one unshadowed sun; after a light change a worker remix of 0.2-0.4 s, then 14 slices uploaded a frame: **check those frames for a hitch** (`__T74.gi.stats`). It may cost MORE per pixel than what it replaces; the savings it hopes for (no GTAO on Ultra, cached city shadows) are not built. The owner asks to hear early if it is slower. Per-pixel cost needs a real card. **Since af370214 it loads in two steps** (0.25 MB, then 3.61 MB, blended in over about 200 frames of slice uploads): wait for `__T74.gi.mix === 1` before timing a steady frame, and time the blend once for main-thread stalls. The final version will read 4 textures a pixel, not 3. **797b0a81: the light follows the player.** Every 32 m or so and at each light change the worker refills (0.3-0.6 s), then 14 slices of 46 KB go up per frame for about 33 frames. Measure on a drive down Fifth at 50 km/h: the longest upload (`__T74.gi.stats.uploadMs`) and the slowest frames; wait for `__T74.gi.settled`, not `mix === 1`, before a steady frame; `__T74.gi.slices` changes the rate live. PERF's budget: at most 0.5 ms of main thread a frame on High while uploading. GPU texture 20 MB
- shadow stand-ins for merged fronts (second exteriors chat, Herald Sq and Penn; the loader side goes through the first). `buildHeroBuilding(..., { shadowProxy: true })` gives one quad per wall plus the cornice; unused today, each front casts its full detail. Owner: Mercy's block, High: 59-83k triangles in 28-29 draws, casters 41-64k per copy. PERF's answer: near cascade detailed, proxy in the others, no extra draws, closed walls and roof; pictures at 12:00, 15:00, 18:30 on both backends with the camera crossing the cascade edge. Today city casters average 312k of 4.4 M triangles a frame at the start and 122k of 2.9 M at Herald Sq, 0.2-0.5 ms of main thread. Measure: shadow triangles, draws, worst frame while walking
- **Asked by oversight, straight after the 9.4 gate, both for the 15x page as measured numbers:**
  1. vehicles **21167d513** (claude/youthful-newton-py223e; replaces 305ef2605, rounder wheel arches at mid distance, 280-790 more triangles a vehicle), a full street, High and Ultra, WebGPU first: main thread, draws, passes. Owner, test lot: a taxi 108 -> 8 colour draws up close, 37 -> 2 at 60 m, shadows 97 -> 2. `?vehone=0&vehinst=0&vehfar=0` is the old way, but compare with engine's own cars too. **Stand within 6 m of a physics car, such as the player's own, to get a full-detail car in view:** the owner counts 7-11 colour and 2 shadow draws per near car, about 100 of each the old way. `?vehmerge=0` splits traffic again, `?parkskip=0` turns off the parked skip. Owner: parked tables go up 0 times a frame standing still, about 4 KB a frame walking. ae5183510 on High is already measured (car-before/after-*)
  2. the park on Ultra, claude/vegetation-74 83bb74aa: `?vegcullold&vegshadowall&veglods=60,150` is the old way. Owner: park triangles -38 to -52% a frame, -71% in the worst frame
- streets (claude/streets-74 @ 5a53bc31) against its base, weather f97fe2aa, High and Ultra. **After the gate, 15X's replay and the merged cars.** `?dress=0` turns curbstones and decals off. Changes: ground one 6-layer texture array and nine reads instead of three arrays and four noises (GPU time needs a real card); **WetMap now rebuilds on dry days too, 0.7 ms slices after every 40 m**; two more draws and up to 25,000 triangles per chunk within 90 m, 9-43 ms a chunk in the worker (owner); poles in three distance steps, far lamps 36 triangles instead of 332 (engine's 1.0 M lamp triangles, see FIFTEEN_X.md); furniture one draw a type beyond 24 m on High, 70 m on Ultra, no shadow draws; roof tanks 183 triangles, not 96. Owner, High, WebGL2, noon, three views: draws of what it owns 85/86/78 -> 65/64/54. Measure: main thread, draws, triangles, load time, slowest frames on a dry drive (WetMap and chunk arrivals). Left over by its count: lamp bowls and glare, about 329,000 triangles

## High/Ultra 15x rerun
- after the 9.4 gate: High/Ultra 15x breakdown with long windows, interleaved base/variant pairs (oversight 12-17)
- x15 --views=night --window=90 ; per tier: base, shadows0, base, post0, base, sound0, base, sim0, base, pbr0, base, lampspots0

## Notes for the 9.4 gate
- 12-23 oversight: judge Low on textures+RTs, limit 94.3 MB (live 75.4 +25%). Rerun Low once on engine's head with vegetation impostor depth freed + 1024x256 Low sky (4496222b kept). Report GPU RSS + what the growth is. Step 2: give spread per build; 9-10 s frames or 28 s links repeating on 9.4 only = FAIL.
- GPU RSS growth Low live->01247ab1 = +192 MB: textures +57 (RGBA8-equiv 76.0->133.4, IF SwiftShader stores ETC2/ASTC decompressed - unverified), buffers +13.5 (131.2->144.7), rest ~120 unattributed; live programs 98->244 (2.5x), likely shader/JIT memory - inference. Tell oversight in the step 2 report.

- High memory climb (gameplay bot fh26, eb95f5dc, 12-17): summed RSS 7.9 GB at 587 s -> 11.1 GB at 1736 s, JS heap only +0.3 GB; no process split. eb95f5dc lacks 9b216243 (character leak fix). Gameplay will repeat it on the next 9.4 head with the split; send them the SHA. In my own runs watch the page process as well as GPU: 9.3.4 soak 1759 -> 2484 MB over 30 min with a flat JS heap; 83fe5015 over 6 min JS heap 508 -> 610 MB, GPU 3451 -> 3597 MB (too short to judge). Gameplay correction, 12-23: screenshots did not cause it (5 viewport captures in all, the last at 726 s; summed RSS 8663 MB at 735 s -> 11117 MB at 1736 s with none in between). The bot's 30 s diagnostics sampling is not ruled out. The repeat logs memory per process.

## Whole instance tables sent at every draw (found by vehicles, 12-23; three's code checked by PERF)
- `nodes/accessors/Instance.js:43-45`: an InstancedMesh whose matrix table fits the uniform-buffer limit goes into a uniform buffer, sized by its CAPACITY, not its live count. `common/Buffer.js` `update()` always returns true, so `Bindings.js` uploads the whole table at every draw that takes a full refresh.
- `common/Attributes.js:162`: an attribute with DynamicDrawUsage is uploaded each time it is checked, whatever its version.
- Vehicles' figures (one run, High, WebGL2): a traffic draw 65-80 us, of it bindings 38 and geometry 13; a city draw 25-28. Their fix, 7cea8c382: 26-30 -> 15-21 us a draw on the test lot. In-game pairs queued here (veh-new, veh-old).
- **Next: who else pays this.** `budget.ts --draws` lists every InstancedMesh with its live count, capacity and KB sent per draw. Parks and trees are the first suspect.

### Result: only cars pay it (6037f1df, High, 12-23; instfix-high-webgl, instfix-high-webgpu)
Trial fix on the unmodified build: a table goes up only when its version changed, and only the slots in use. On foot, GPU work dropped, five interleaved rounds of 90 frames per view, medians.

| | WebGL2 loop, ms | WebGPU loop, ms | sent per frame, KB (WebGPU) |
|---|---|---|---|
| start 14:00 | 30.3 -> 29.1 | 17.3 -> 16.2 | 2,902 -> 835 |
| start 22:00 | 25.9 -> 25.6 | 21.2 -> 19.7 | 3,038 -> 872 |
| Herald Sq 14:00 | 18.6 -> 17.4 | 14.4 -> 12.7 | 2,721 -> 820 |

- **On WebGPU it saves 1.1-1.7 ms (7-12% of the loop);** a car draw goes from 31-44 to 21-23 us, close to a city draw. **On WebGL2 0.3-1.2 ms,** near the noise: a car draw stays at 49-58 us, most of it in bindings, and that part is not explained yet.
- **Every instance table sent per frame is a car's: about 2 MB, 400 slots for at most 29 cars.** Parks, street furniture, street lights and crowd send none. The large "parks + trees" updateBefore time is the shadow pass, which three runs inside the first lit draw that needs it.
- "Only when changed" alone saved nothing (first version, WebGL2). The live-part limit does the work, most likely because traffic marks its tables changed every frame.
- Nothing changed its table without telling three in any view, on either backend.
- **So no shared patch in three is needed if vehicles' own fix (7cea8c382) does the same;** the car pairs will show it.
- Next largest senders, per frame: shop plugs in the city chunks 318 KB in 36 uploads (DynamicDrawUsage `hide`/`pos` in src/world/World.ts, engine), meter shadow casters 59-103 KB (street furniture), storefront signs 36-63 KB. Their time cost is not measured.

### Vehicles' own fix in the real street: ae5183510 on 6037f1df against unmodified 6037f1df (High, 12-23; car-before/after-gpu*, -gl*)
On foot, GPU work dropped, three rounds of 90 frames per view, two interleaved pairs per backend. Each cell: run 1 / run 2, before -> after. Car drawing is timed per draw, which adds some timer cost to both sides.

| | main-thread loop, ms | car colour draws | car colour drawing, ms | car shadow drawing, ms | sent per frame, KB |
|---|---|---|---|---|---|
| WebGPU start 14:00 | 26.8 / 18.3 -> 16.1 / 15.4 | 122 / 119 -> 61 / 64 | 5.2 / 5.1 -> 2.2 / 2.4 | 0.5 / 0.5 -> 0.3 / 0.3 | 2,900 -> 850 |
| WebGPU start 22:00 | 23.7 / 19.6 -> 11.4 / 15.4 | 124 / 113 -> 62 / 51 | 4.6 / 3.5 -> 1.4 / 1.3 | 0.6 / 0.3 -> 0.2 / 0.3 | 2,900 -> 800 |
| WebGPU Herald Sq | 12.5 / 19.1 -> 9.7 / 11.2 | 110 / 218 -> 43 / 43 | 3.8 / 6.4 -> 0.6 / 1.2 | 0.4 / 1.0 -> 0.2 / 0.2 | 2,840 -> 710 |
| WebGL2 start 14:00 | 30.2 / 30.2 -> 17.3 / 21.6 | 119 / 117 -> 60 / 56 | 5.5 / 6.1 -> 1.7 / 1.8 | 0.4 / 0.4 -> 0.2 / 0.3 | 2,850 -> 770 |
| WebGL2 start 22:00 | 26.0 / 22.2 -> 18.8 / 18.9 | 124 / 126 -> 62 / 59 | 5.3 / 6.5 -> 2.2 / 2.4 | 0.4 / 0.5 -> 0.3 / 0.4 | 3,100 -> 830 |
| WebGL2 Herald Sq | 17.9 / 18.7 -> 10.8 / 11.8 | 155 / 116 -> 42 / 42 | 6.7 / 5.2 -> 0.6 / 0.8 | 0.6 / 0.4 -> 0.2 / 0.3 | 2,970 -> 700 |

- **Lower in every pair, both backends.** The firm part is the cars' own drawing: 2 to 5 ms a frame less, on half the draws or fewer.
- **The whole loop falls by more than that (22-38% on the means of the two runs), and the difference is not explained.** Run-to-run spread is large (WebGPU start 14:00 before: 26.8 and 18.3), so the loop percentages are not firm.
- The second WebGPU "before" at Herald Sq had a full-detail car nearby (218 car draws, 131 shadow draws). No "after" run met one.
- 0 GL errors in all eight. No pictures compared here. Night traffic, driving and Ultra are not covered.
- So vehicles' fix does the job of the trial fix and more, and no patch in three is needed for instance tables.

## Double-size frames: the far shadow maps' timed refresh (6037f1df, 12-24; spikes-high WebGL2, spikes-ultra WebGPU, 600 frames a view, standing still, GPU work dropped)
Crowd and exteriors both saw frames with far more draws than the rest. `CachedCSM` re-renders each far cascade at least every 30 x index frames (`maxAgeFrames`), whether anything moved or not.

| | usual frame | spike | how often | main thread, usual -> spike (frame interval, ms) |
|---|---|---|---|---|
| High start 14:00 | 638 draws, 3.9 M triangles | 798-851, 5.0 M | 30 of 600: every 30 frames, a second one right after on every other turn | 22.8 -> 24.5 |
| High Herald Sq | 441, 2.8 M | 565-613, 3.4 M | same | 17.2 -> 18.2 |
| Ultra start 14:00 | 1,287, 9.8 M | 1,739-2,100, 14.3 M | 27 of 600, gaps 15 15 30 30 | 50.9 -> 62.7 |
| Ultra Herald Sq | 911, 6.7 M | 1,202-1,555, 9.1 M | same | 36.9 -> 42.2 |

- At 60 frames a second that is a spike about twice a second. On High it costs 1-3 ms of main thread, on Ultra 5-12 ms, plus 20-50% more triangles for the graphics card. A real card's cost is unknown.
- Ultra refreshes two far cascades in one frame now and then (up to 2,100 draws).
- On slow software frames the sun's turn (about every 1.2 s) and the age limit come up far more often, which fits crowd's "one in seven".
- Candidates: refresh only when something static changed (baked lighting's `invalidate(box)`), never two cascades in one frame, simple casters in the far cascades (exteriors' shadow stand-ins, crowd's shadow bodies).

## Shadows on against off (6037f1df, 13:00, WebGL2, SwiftShader, 60 s windows; sh-*)
| | median frame, ms | GPU process work, ms a frame |
|---|---|---|
| High, two pairs | 1150 -> 983, 1150 -> 1050 | 986 -> 863, 991 -> 937 (-12%, -5%) |
| Ultra, one pair | 2083 -> 1633 (-22%) | 2037 -> 1381 (-32%) |

Software figures, not a real card. High is well under a quarter. Ultra's graphics work is above it, on one pair.

## Where the main thread started: 6d3aa28f, the build the 15x goal was set on (High, WebGPU, base-6d3-webgpu)
Loop 18.9 / 17.2 / 16.9 ms in the three views (start 14:00, 22:00, Herald Sq), against 19.1 / 16.6 / 14.8 on 6037f1df and 15.8 / 13.4 / 10.5 with vehicles' new cars (means of two runs). **So on High the main thread is about where it started, and vehicles' cars are the first clear step down.** Different runs, not interleaved; spread up to a third.


## Page memory on long trips (mission play, M3, 12-24): no leak in the game found so far
a368d8d9, WebGL2, Low, dpr 0.5, SwiftShader. Mission play saw the page process climb by about 2 GB and fall again, twice followed by a standstill, while its bot skipped drawing.
- **Laps of the map (5.6 km, 25 m/s, garbage collected at the same corner), normal drawing:** page 1,008 / 942 / 1,125 MB after laps 1-3, JS heap 77 / 80 / 81, textures 112 each time, peak while moving 1.3-1.5 GB. No climb.
- **The same laps with drawing skipped:** page 994 / 1,146 / 1,154 MB, geometries, textures and programs level, peak 1.2-1.5 GB. JS heap 94 / 112 / 128 MB, +17 a lap: about 1.1 KB for each of 14,700 frames, which is the size of PERF's own frame log. laps.ts now empties the log first; to be confirmed in the next laps.
- **Walking without a stop, drawing skipped:** at most 1.3 GB with the HUD on, its canvases off, the HUD hidden, or the sound off. The HUD is not the cause by itself.
- **Mission play's own finding:** with the page's root element hidden it stays at 1.4-1.6 GB; with the page visible the Compositor thread is the busiest. So the memory sits in showing the page, which here is done in software.
- Open: what allocates it (storymem-m3: its bot, with Chromium's breakdown by allocator); High on both backends (laps-mp-gl, laps-mp-gpu).

### What fills the page: mouse events of a locked, unmoved mouse (12-24)
- **Memory breakdown (mission play's bot, a368d8d9, page at 2.5 GB; storymem-m3):** 704,000 `PointerEvent` and 661,000 of their init objects, 410 of the 418 MB of live browser objects, in a browser-object heap grown to 1.25 GB.
- **On and off (hudmem-mouse-draw, Low, normal drawing, 45 s each):** no mouse on the page 0.9-1.1 GB and no events; after one click, which locks the mouse, 1.4-1.6 GB, 318 raw mouse events a second without any movement, single events carrying up to 97,000 earlier ones; lock given back: no events, and the browser objects fall from 407 to 21 MB.
- **With drawing skipped (hudmem-mouse-skip): the page stopped answering right after the click,** 1.6 -> 3.1 GB in 45 s, the browser process 370 -> 818 MB.
- The probe listens for raw mouse events, which mission play's bot does not, so its figures are higher than the bot's.
- **Settled: it is the test browser, not the game and not players.** `lockprobe.ts`, an empty page with one canvas, mouse clicked and locked, 6 s each:

| browser | events a second when locked | frames a second when locked |
|---|---|---|
| headless shell (Playwright's default, what all our rigs use) | 115,000 | 3 (60 before the click) |
| new headless (`channel: 'chromium'`) | 0 | 60 |
| real window (Xvfb) | 0 | 60 |

- **For every rig:** do not lock the mouse in the headless shell. Either launch with `channel: 'chromium'`, or replace `Element.prototype.requestPointerLock` before the page loads. Any memory or speed figure taken after a click in the headless shell is suspect.
- The endless loop while sprinting (p0-sprint-freeze.md) is separate, and real.
