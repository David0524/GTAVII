# PROGRESS: Tenderloin '74 engine & city

## Design pillar: "small map, very interactive" (user)
Density per block beats area. Most shopfronts are enterable, most roofs reachable, and every
block has something to do. The playable area is the dense story core: mid-block 21st/22nd to
43rd/44th Sts, and 9th/10th to Madison/Park Aves, about 2.3 km². A full-detail 200 m buffer
and low-detail shells keep Times Square, the rail yards and the skyline visible beyond the
edge.

Source of truth across sessions. Read this first; update it last.

## Status
| Phase | State |
|---|---|
| 1. Scaffold, data pipeline, untextured city, Flatiron spawn | **Done** (see critique below), plus landscape mobile support (added on request) |
| 2. Walkable player, camera, collision (+ local saves, period UI) | **Done** (critique below) |
| UI pass (title, HUD, pause, map, settings) | **Done**, shots in `shots/phase2/ui/`; **handed to the UI and cinematics stream** at the freeze commit |
| 3. Rendering pipeline + facade generation **+ full day/night lighting cycle** (moved from Phase 6, per TIME.md) | **In progress.** Done: procedural facades (3a), clock + solar sun + streetlights (3b), post stack + grade + exposure + shadows (3c), ground materials. Next: props (water towers, fire escapes, awnings, AC units, call boxes), lane paint, manholes and steam, hero landmarks, AO, environment map, TAA, full four-times-of-day shot set vs refs A–D |
| 4. Vehicles & driving | — |
| 5. Traffic, pedestrians, audio | — |
| 6. Weather variety, polish, optimisation (day/night moved to Phase 3) | — |
| 7. Hook APIs + docs for the narrative team | Contract drafted in NARRATIVE_BRIEF.md; implementation pending |

## Architecture
```
tools/pipeline/   fetch.ts (raw downloads) -> build.ts (chunks); era1974.ts = all period corrections; clip.ts = Clipper wrapper
tools/shots/      capture.ts: headless Playwright rig, fixed viewpoints, frame-time report -> shots/<phase>/
public/data/      world.json (manifest, spawn, heroes, stats), streets.json (centrelines + 1974 one-ways),
                  skyline.bin (instanced distant towers + WTC), chunks/<i>_<j>.bin (T74C binary, 200 m chunks)
src/shared/       geo.ts (grid-aligned world frame, projection), chunkFormat.ts (binary reader/writer, used by both sides)
src/engine/       renderer.ts (WebGPU -> WebGL2 fallback), quality.ts (presets)
src/world/        World.ts (streaming, LOD, worker pool), chunkWorker.ts, meshBuilder.ts (extrusion/earcut/curbs),
                  Skyline.ts, Atmosphere.ts (sky, sun by true compass bearing, haze)
src/input/        Input.ts: device-agnostic actions (keyboard/mouse and touch both write here)
src/camera/       FlyCamera.ts (Phase 1 debug cam; becomes photo-mode base)
src/ui/           DebugHud.ts, Minimap.ts (from real streets), TouchControls.ts (landscape mobile)
```
Planned for later phases: `src/player/` (Rapier character), `src/vehicles/`, `src/sim/` (traffic/peds),
`src/audio/`, `src/render/` (TSL post stack, facade materials), `src/hooks/` (mission/trigger/spawn/interior/
archetype/save APIs), `content/` (owned by the narrative team).

## Decisions (and why)
- **The world is aligned to the Manhattan grid** (rotated 29.11° from true north, re-measured
  every build). Avenues run along Z and streets along X. This makes chunks, lanes, the minimap and
  stand-in slicing trivial. The sun uses true compass bearings via `TRUE_NORTH`.
- **Chunks store semantic data, not meshes.** They hold footprints with height/year/use/style,
  ground polygons and POIs, and meshes are built in a worker at load. Phase 3 facade generation
  can then change without rebuilding data. The whole city is 307 KiB (88 chunks).
- **Ground model:** everything that isn't roadway is raised sidewalk (0.15 m), and roads are
  buffered centrelines cut out of it. Curbs fall out of the polygon edges, and sidewalks
  automatically meet the real building lines.
- **Clipper (integer) instead of polygon-clipping.** The latter threw robustness errors on real
  data.
- **OSM `building:part` replaces the NYC footprint for towers** when the parts cover at least
  30% of it, which gives real setbacks (e.g. Empire State, 11 tiers plus mast). A podium is
  kept up to the lowest part base.
- **Real terrain** (user decision): a height field from footprint `ground_elevation`,
  exposed only through `src/shared/terrain.ts` `heightAt()`, so all streams agree.
- **Three.js 0.187.0 and Rapier 0.21.0, pinned exactly.** WebGPU is used when `navigator.gpu`
  exists; `?webgl=1` forces WebGL2.
- **Mobile:** landscape only, with a floating left stick, a right-thumb look area and big buttons
  on the right edge. Portrait shows a rotate prompt. Fullscreen plus orientation lock where
  supported (not iOS). Phones default to the Low preset with DPR capped at 1.5. All gameplay
  reads `Input` actions, so later controllers get touch for free.

## Phase 2 (player, camera, collision, saves): engineering calls
- **Physics:** Rapier (WASM) with a fixed 60 Hz step and render interpolation.
  - City collision is static trimeshes built from each chunk's LOD0 render geometry, so
    collision always matches what you see. They're created and destroyed within 320 m of the
    player.
  - Trade-off: no convex decomposition, so the trimeshes are fine for kinematic characters
    but dynamic props will need simplified colliders (Phase 4/5).
- **Player:** a Rapier kinematic character controller on a 1.84 m capsule.
  - Walk, run and sprint at 1.5, 3.4 and 6.0 m/s; partial stick walks; sprint is held.
  - Autostep 0.4 m (curbs and stoops), snap to ground on the hills, jump apex about 1.1 m.
  - Jumping at a ledge 0.45–1.9 m high climbs it instead (raycast detection plus a timed
    vault).
  - The player waits on the spot until colliders exist under it, so it never falls through
    streaming ground.
- **Body:** a `StandInBody` implementing the characters stream's `setLocomotion` contract
  structurally. It gets swapped for their `Character` on merge.
- **Party:** three narrative leads with per-lead position, money, inventory and wardrobe
  (N5). The switch UI and presentation come in Phase 7.
- **Cameras:**
  - over-the-shoulder orbit with a collision spring arm (pulls in instantly, eases out) and
    wheel zoom;
  - photo/free camera on P, R3 or the CAM button;
  - the screenshot rig uses `?cam=` (photo mode); `?at=x,z,deg` starts on foot elsewhere.
- **Controls:** Standard (default), Classic and Left-handed presets.
- **Verified headless** at a fixed 60 Hz:
  - a 3 s walk covers 9.7 m; jump apex 1.0 m;
  - walking into the Empire State Building stops at its wall;
  - climbs 1.2 and 1.8 m ledges, refuses 2.6 m, auto-steps 0.3 m.
- **Local saves** (user decision: local profiles now):
  - versioned schema and migrations, with a fixture per version (`tests/save-fixtures/`,
    `npm test`);
  - IndexedDB, with the blob put and pointer flip in one atomic, durable transaction;
  - `navigator.storage.persist()` requested;
  - profiles per device, 6 manual slots, a 3-deep autosave ring every 90 s, plus an
    autosave on visibility-hidden and pagehide;
  - checksummed (SHA-256) export and import;
  - an iOS "not installed" eviction note;
  - settings stay per device.
  - **Accounts and cloud sync are PENDING the user's go-ahead.** The `SaveStore` interface
    is ready for a cloud backend.
  - Verified in a real browser: save, reload, resume at the same spot; export and import;
    tamper rejected; the autosave ring rotates.
- **Known:**
  - The bundle is 5.2 MB because rapier3d-compat inlines its WASM. Move to the non-compat
    build with a separate `.wasm` file for caching (perf pass).
  - Save labels need the street name, so they're blank when the minimap is off.

## Pipeline v2 (expanded bounds and terrain data)
- **City:** 182 chunks covering the new playable bounds (`src/shared/bounds.ts`) plus a 200 m
  buffer.
- **Terrain is ON:** real relief, −11 to +12 m around the spawn, from 5 m grid data.
  - The user said "Real hills", relayed through the oversight session.
  - Ground is tessellated by longest-edge bisection to 10 m or less; buildings sit on the
    lowest ground beneath them; a coarse terrain base runs under everything.
  - Triangle count is about 360k in the High-preset spawn view.
  - Colliders follow the terrain in Phase 2.
- **Period fix:** OSM parts can no longer re-attach to stand-ins (1,249 rejected).
- **Rule 2c:** start-vs-completion year ambiguity is now resolved in favour of the city's
  completion year.

## Period accuracy (done after Phase 1, on request)
Every building is now dated from three sources (PLUTO, footprint, OSM), with ordered conflict
rules, height-for-era sanity checks and reviewed manual rulings. Lots with no footprint get
1974 treatments, modern OSM parts are dropped, and the skyline is dated the same way (the Pan
Am Building has been added). The method, results and the list of 46 flagged rows are in
`docs/PERIOD_AUDIT.md`, and `docs/period_audit.csv` has one row per building.
Remaining limits: rooftop additions on old buildings (only 1107 Broadway is corrected), and
stand-ins that are period-typical rather than the exact lost building.

## Phase 2 critique (screenshots: `shots/phase2/`, render set via WebGL2/SwiftShader; UI set in `shots/phase2/ui/`)
**What works:**
- **Movement.** You can walk the real streets on the real hills, and the collision tests pass:
  - you stop at walls;
  - curbs and stoops are auto-stepped;
  - ledges of 1.2 and 1.8 m are climbed, and 2.6 m is refused.
- **Camera.** The over-the-shoulder camera keeps buildings out of the line to the player.
- **Saves.** They survive reloads, export and import with a checksum, and rotate through
  the autosave ring.
- **The UI reads as period and premium:**
  - the poster title with its marquee;
  - the amber clock radio;
  - the Fraunces location reveal, using real 1974 district names, at the real intersection;
  - the folding 1974 street map that ends at the paper's edge;
  - full controller, keyboard and touch navigation, with a landscape phone layout.

**What doesn't (honestly):**
- **The player is a capsule.** That's correct per scope, but it makes every on-foot shot read
  as a prototype. Fixing it means merging the characters stream.
- **No turn-in-place or animation blending,** so heading snaps feel floaty at low speed.
- **Camera control is basic.** There's no auto-recentre behind the player while moving and no
  separate on-foot/vehicle sensitivity yet (both are on the settings roadmap).
- **Some viewpoints are poor.** The on-foot Herald Square shot faced a wall because of the rig's
  heading choice; the rig is fixed for next time.
- **Ground geometry is heavy:** about 360k triangles in the High-preset spawn view. That's fine
  on desktop, but it needs Phase 3 LOD for phones.
- **The bundle is 5.2 MB** because the Rapier WASM is inlined.
- **Parking lots z-fought with the sidewalk on slopes** (speckling in shot 11). Fixed after the
  capture by raising lots to 4 cm.
- **The west edge (Hudson) still reads as fog over a void,** and the rail cut isn't modelled.
  This is boundary Layers 0 and 1, scheduled.
- **No real-GPU numbers yet.** Every frame time here is software rendering, so the user's
  phone or Vercel tests with COPY PERF REPORT are the first real data.

## Phase 1 critique (screenshots: `shots/phase1/`, WebGL2 via SwiftShader)
What works:
- The streets follow the real grid. The Flatiron's wedge reads correctly from Madison Square,
  and the Empire State Building has its real setbacks and mast.
- Madison Square Park and Bryant Park show up as green; the one-way arrows on the minimap match
  the 1974 table.
- The dusk sky, haze and warm low sun on west-facing walls already suggest the mood.
- The WTC twins appear on the downtown horizon.

What doesn't (expected for untextured, but noted honestly):
- Flat-shaded boxes have no window rhythm, cornices, roof clutter or materials. That's Phase 3.
- Shadow sides were near-black; the fill light has been raised. There are no shadows, AO or post
  yet.
- **The buffer edge reads as a wall then void.** Beyond the region, only towers over 60 m exist,
  so they float on a dark plane. Fix: extend low-detail footprint shells for about 1 km around
  the region (data already fetched in skyline.geojson if the height filter is lowered).
- No East or Hudson River and no distant boroughs, so the horizon is a flat plane.
- Three of the eight viewpoints initially placed the camera at a wall. The rig now snaps them
  to street centrelines.
- Small road artefacts: square-ended buffers at dead ends, and intersections without corner
  radii.

## Performance (honest)
- These numbers come from SwiftShader **software** rendering in a headless container (no GPU).
  At 1600×900 on the WebGL2 path, frames take about 100 ms. That's the CPU rasteriser, not the
  engine. The scene is cheap: 25–104 draw calls and 12k–120k triangles per view, and parsing
  plus meshing all 88 chunks takes about 860 ms in total across workers.
- WebGPU under headless SwiftShader fails `createBuffer(mappedAtCreation)` above about 39 KB.
  That's a SwiftShader/Dawn limit. **The WebGPU path is still unverified on real hardware**, and
  the first real-GPU run should confirm it.
- Real targets (60 fps High at 1080p, 30 fps Medium on a laptop) can't be measured here. I'll
  report real numbers once someone runs `npm run shots` on a GPU machine. The rig records them
  in `shots/<phase>/report.json`.

## Planned: playable boundary (user requirement: no invisible walls; design in docs/briefs/BOUNDARIES.md)
| Layer | What | When |
|---|---|---|
| 0 | Expand the modelled city and set playable bounds mid-block: 10th–11th Aves west, 47th–48th Sts north. Use the real 1974 barriers: Penn Central rail cut, Lincoln Tunnel trench. The shared API `src/shared/bounds.ts` (`edgeDistance`, `inwardDirection`, `EDGE`) is published now. | Pipeline v2 (next, together with terrain if confirmed) |
| 1 | Low-detail shells about 1.5 km beyond the edge, Hudson and East Rivers, New Jersey, Queens and Brooklyn silhouettes | Pipeline v2 plus Phase 3 |
| 2 | Period blockers with real colliders: film shoot, utility trench with steam stack, water-main break, police barricade, block party | Phase 2 colliders, then Phase 5 dressing |
| 3 | Gridlock and crowd ramp near the edge (sim stream, via `edgeDistance`) | Phase 5 |
| 4 | "The reel runs out": grain, weave and light leak build up, then a leader countdown and a reel-change cut back to a safe pose facing inward. Shares its presentation with the character switch. | Phase 3 post stack, Phase 6 polish |
| Map | The pause map is a 1974 folding street map that ends at the paper's edge | UI pass |

## Known issues / TODO
- [x] Terrain decided: real relief (shipped in pipeline v2).
- [ ] Research the 46 flagged rows in docs/PERIOD_AUDIT.md (rooftop additions, 206 W 36th St undated towers).
- [ ] Low-detail shells for the buffer ring; rivers and distant boroughs on the horizon.
- [ ] Hero landmarks are still extrusions (hand models are Phase 3). Macy's is tagged; Penn
      Station has no building outline because it's underground.
- [ ] OSM multipolygon `building:part` relations are ignored (only ways are used).
- [ ] Side-street one-way directions are assumed unchanged since 1974.
- [ ] The Ninth/Lexington/Third Ave conversion dates are unverified.
- [ ] Check the WebGPU path on a real GPU (desktop Chrome, Safari 26, Android Chrome).
- [ ] Occlusion culling isn't implemented. Chunk frustum culling plus distance LOD is enough at
      current triangle counts; revisit in Phase 3.

## Next (Phase 2)
Rapier character controller (walk, run, jump, ledge climb) with colliders generated per chunk
from the same footprint data. Orbit and chase camera. Touch buttons swap to JUMP/USE/SPRINT.
Spawn on foot at the Flatiron.

## Phase 3 look target (the bar Phase 3 shots are judged against)
**The goal:** a frame grab from the game should sit next to these 1973 photographs and read as
the same city, filmed on the same stock, with a 2031 open-world game's density of detail.

**Reference frames** (`references/img/`, public-domain DOCUMERICA; credits in
`references/catalog.json`):

| # | Frame | What it pins down |
|---|---|---|
| A | `documerica_554297` (42nd St west of Seventh, Aug 1973) | Low warm sun on west faces, marquee panels with chasing bulbs, scaffolding, long sedans, rose-brown cast |
| B | `documerica_554293` (Sixth Ave & 32nd St) | Street-level clutter: neon script, blade signs, box trucks, police scooter, soot on cornices, the cab's yellow |
| C | `documerica_549867` (Garment District canyon) | A dark street floor under a bright sky slot, haze, handcarts, trucks double-parked, depth falling into warm grey |
| D | `documerica_549869` (Herald Square traffic) | Saturation budget: only taxi yellow and truck red sing, everything else muted; chrome highlights; dense traffic |

**Grade targets** (STYLE_GUIDE §1, measured from 87 photos, all daytime, so these bands apply to
**noon and golden-hour** shots; dusk and night are judged by the night criteria below and by eye). Phase 3 shots are measured with
the same script (`tools/refs/lookmetrics.py`, to be added in Phase 3). Each shot's numbers must
land in these bands:
- **Tones:** shadow average near `#2e171d` (warm maroon, within ±12 per channel); midtone
  average in the brown-rose family `#794d44` (±20); highlight average near cream `#d1b59e`
  (±20).
- **Luma:** p2 ≤ 20, p50 between 50 and 80 (low-key), p98 between 200 and 235 (nothing
  clipped to white).
- **Saturation:** at least 70% of saturated pixels in red-orange-yellow (hue 0–60° plus
  330–360°). Saturated blue/green 10% or less (dusk sky excepted, in a sky-masked variant).

**Night criteria** (no PD night references yet, so these are taken from STYLE_GUIDE §8):
- Luma p50 between 12 and 40.
- Lit sources hold colour: sodium stays orange and windows stay warm, never white-clipped.
- At least two distinct light colours in frame: sodium and mercury, or warm windows and TV-blue.

**Measurement:** `python3 tools/refs/lookmetrics.py shots/...png` prints each band with PASS or FAIL.

**What "done" looks like:**
- **Facades:**
  - Every building's walls show its era and use. Tenements get brick with stoops and fire
    escapes, cast-iron lofts their columns and big windows, masonry lofts their piers and
    spandrels, prewar offices their limestone base, and setback towers their crowns.
  - Window rhythm comes from real height and floors, and window rooms come from the
    interiors tier-C shader.
  - Roofs carry water towers, bulkheads and parapets. AC units are in roughly one window in
    six.
  - Ground floors have storefronts with awnings, roll-down gates and period signage (invented
    names).
  - Heroes (Flatiron, Empire State, Met Life, Penn/MSG, the Herald Square store, Hotel
    Chelsea) are hand-modelled and recognisable in silhouette at 1 km.
- **Ground:** asphalt patches and seams, faded lane paint and crosswalks, manholes with steam,
  granite curbs with chipped edges, sidewalk slab joints, gratings, and a wet variant with
  screen-space reflections.
- **Wear:** soot streaks under every ledge, darker ground floors, curbside litter and bagged
  trash, graffiti (act-keyed), potholes, cracked curbs, scaffolding sheds.
- **Lighting:**
  - Dusk: a low sun with cascaded shadows, warm on west faces.
  - Night: sodium on the avenues and mercury on side streets, neon blooming into haze, lit
    windows (incandescent, TV-blue, fluorescent).
  - An environment map so chrome and glass read.
- **Post:** filmic tonemap, split-tone, hue-selective saturation, halation, grain, a light
  vignette, TAA, GTAO, bloom. Each is toggleable per preset.
- **Budget:** a High preset hitting 60 fps at 1080p on a mid-range GPU, and Medium hitting
  30 fps on a laptop. Proven on the user's devices with COPY PERF REPORT, not in this
  container.

**Times of day:** every look check runs at **noon, golden hour (about 7:30 PM), dusk
(8:14 PM, the spawn) and night (about 11 PM)**.
- **Noon:** hard, high sun; deep canyon shadows; haze-bleached sky slots (frame C).
- **Golden hour:** warm low sun on west faces (frame A).
- **Night is a showcase:**
  - sodium on the avenues against mercury blue-green on the side streets;
  - neon bleeding into haze;
  - windows lit on per-building schedules (incandescent, TV-blue, office fluorescent);
  - headlights, grating glow, and wet-street reflections when it rains.

**Shot list for judging:** the Phase 2 rig viewpoints, re-shot at all four times. Four of them
go side by side with frames A–D at matching angles: 42nd St & 7th, Sixth Ave & 32nd, a Garment
District side street, and Herald Square.

### Phase 3 remaining plan (realism levers, measured one at a time on the look target)
Source: `docs/research/GRAPHICS_REFERENCES.md` (user-approved). Its finding is that real scanned
assets plus code beat code alone. Each lever ships only if lookmetrics and the A–D comparison
improve, with no frame-time regression on the Low preset.
1. [x] Road paint (1974 markings).
2. [~] Sky PMREM environment (`?env=1`, opt-in until measured).
3. [ ] Per-building AO baked at generation: vertex AO for street-level darkening, under-cornice
   and canyon occlusion. Nearly free at runtime.
4. [ ] CC0 photoscans (Poly Haven, ambientCG) layered under the procedural facades and ground,
   with KTX2 and budgets per `docs/briefs/ART_ASSETS.md`.
5. [ ] A `LightProbeGrid` per chunk for warm canyon bounce. Check the WebGL2 fallback.
6. [ ] Instanced grime and poster decals; these double as the future sign slots.
7. [ ] Aerial-perspective fog and faked light shafts at golden hour.
8. [ ] Impostors and dithered LOD for distant blocks, with meshopt.
9. [ ] Desktop-only tier: GTAO, SSR on wet roads, TRAA.
10. [ ] Street furniture and call-box POIs with colliders, manholes and steam.
Not a fit: Gaussian splats, and SSGI or volumetrics on phones.

## Playtest P0: "all the characters are small floating heads" (2026-12-03)
- **Cause:** WebGPU allows 8 vertex buffers per pipeline, and three binds each BufferAttribute as its own. Character
  bodies (11 attributes), crowd LODs (11 + 4 instanced) and richer garments (up to 10) failed pipeline validation and
  weren't drawn; heads (7) were. WebGL2 has no such limit, and every smoke shot ran WebGL2, so nothing caught it.
- **Proof:** a 13-buffer mesh on Dawn WebGPU (headless, SwiftShader) gives "Invalid CommandBuffer" and no pixels; packed,
  it draws.
- **Fix:** `src/render/vertexBuffers.ts`, engine-wide on both backends. Before a geometry's first draw, if it binds more
  than 8 buffers, its static Float32 per-vertex attributes are interleaved into one buffer. Integer (skinIndex),
  instanced and already interleaved attributes are untouched, and names and values are unchanged, so shaders don't
  change. It wraps `renderer.renderObject`, because the post pipeline nulls the render-object hook during its scene
  pass. Street scene: 41 geometries packed. `?vbguard=0` turns it off.
- **Guard against a repeat:** `tools/dev/wireSmoke.ts` now fails if any visible mesh binds more than 8 vertex buffers,
  and prints each nearby character's head-to-feet height in metres and on-screen pixels. `WEBGPU=1` runs the smoke on
  the WebGPU backend, but headless Chromium on SwiftShader loses the device when images upload (shared-image backing),
  so full WebGPU frames still need a real GPU. Unit tests: `tests/vertexBuffers.test.ts`.
- **Shot:** `docs/shots/heads-fix-street.jpg` (WebGL2, guard on; the guard-off frame is identical in look).
  Characters: the holes in the back of trousers and shirts are there with and without the guard; reported to characters.

## Playtest P0: "pretty laggy on my computer" (2026-12-03)
- **What a desktop was drawing** (High, Madison Sq street, measured headless):
  - 2.8 M triangles and 578 draws per frame, at devicePixelRatio up to 2 (on a 1440p Retina window that's 5K pixels);
  - 3 shadow cascades (the near one re-rendered every frame);
  - bloom plus halation (two bloom chains);
  - the crowd at 570k triangles, every one casting shadows.
- **CPU breakdown:** new `FrameProfile` (`__T74.prof.top()`, and the first line of the `?hud=1` perf report) times each
  main-loop section. Headless SwiftShader inflates everything, and the GPU emulation lands in "render submit", so only
  the ranking means anything. After render submit come player+physics+gameplay, then traffic (half of it vehicles' car-light
  pool update), then sim. Real desktop numbers need the user's `?hud=1&bench=1` report.
- **Ordered auto-quality** (`src/engine/AutoQuality.ts`, on by default, `?autoq=0` off, `?autoq=<n>` pins a level). Levels:
  1. effects cadence (far cascades refresh every 90 frames, not 30; the sky probe every 6 deg);
  2. shadow distance 60% and no crowd shadows;
  3. shadow distance 40%;
  4. bloom and halation off (PostFX rebuilds its graph);
  5–8. render resolution 90 → 60% (desktop; touch keeps AdaptiveResolution).
  - Judged in 2 s windows against 60 Hz (desktop) or 30 Hz (phone): down after two slow windows, up after five
    comfortable ones, never back to a level left within 30 s.
  - The level it lands on is remembered per preset, backend and screen size, and the next session starts there.
- **Verified headless:** at about 0.4 fps it walks all 8 steps (shadows 600 → 240 m, glow rebuild, crowd shadows off,
  DPR 1 → 0.6) without errors, and the frame still renders (shot in the session log).
- **Not yet done:** a real-GPU before/after (frame ms, top costs). It needs the user's machine, via the `?hud=1` report:
  its first lines now show the CPU breakdown and the auto-quality level and history.

## Look work vs GTA VI (docs/briefs/RENDER_TARGET_GTA6.md)

### Step 2a: cascaded sun shadows with cached far cascades (2026-12-03)
- **Before:** one 2k shadow map, 160 m across, following the player (`?csm=0`). Nothing beyond about 80 m cast a
  shadow, so the long late-day shadows of towers across cross streets and the park were missing.
- **After:** `src/render/CachedCSM.ts`. High and Ultra get 3 cascades to 600 m (practical splits, about 0–100, 100–215
  and 215–600 m); Medium gets 2 to 320 m; Low has no shadows.
  - The near cascade is fitted to the frustum every frame.
  - Far cascades are camera-centred squares, so turning the camera never invalidates them. They re-render only on a
    move of a quarter of their half-width, a sun turn over about 0.15°, `invalidate()`, or age (30 or 60 frames,
    staggered so they never render in the same frame).
  - Standing still: about 1.05 cascade renders per frame, against 3 for stock CSM (`?csmcache=0`). Walking adds a far
    refresh about every 25–50 m.
- **Shots:** `docs/shots/csm-before.jpg` and `csm-after.jpg` (Madison Sq, 17:30, crane height). After: the park and
  the bases of the far towers fall into the shadows of the blocks to the west; the near street is unchanged.
- **Verified:** the luminance diff against stock CSM is within a few levels in the mid-distance bands. The bottom-right
  difference is traffic.
- **Bug found and fixed:** a cascade cached on the first frame held an empty, not-yet-streamed city behind a still
  camera. The age refresh fixes it.
- **vs GTA VI:** this is row 1 (soft cascaded sun shadows) in part.
  - Done: cascades and caching.
  - Missing: PCSS-style contact-hard, distance-soft penumbrae (we use fixed PCF soft); contact shadows; coloured-glass
    tinting.
  - Cost: not measurable in headless swiftshader. To be measured on desktop WebGPU and the phone with the perf overlay
    before the next step's numbers.

### Step 2b: photographed sky keyframes over the physical sky (2026-12-03)
- **Before:** three's analytic (Preetham) SkyMesh plus an additive twilight dome (`?sky=analytic`). At noon its exposed
  brightness bloomed the whole frame cream-white: the towers barely separated from the sky.
- **After:** `src/render/HdriSky.ts`, `src/world/skyModel.ts`, bake `tools/textures/hdri.py`, keyframes `content/sky.json`.
  - 14 CC0 Poly Haven "pure sky" HDRIs: 10 clear (night, dawn, sunrise, morning, mid-morning, noon, late afternoon,
    sunset, two dusks) and 4 overcast (rain uses these). Baked: sun disc, aureole and lens rays inside 14 deg filled
    radially from the surrounding sky, upper hemisphere, 2048x512 8-bit, about 30-85 KB each, 640 KB for all.
  - Runtime: the two keyframes of the current weather nearest the real sun elevation (morning and evening kept apart)
    cross-fade on a sphere over the SkyMesh. Each is rotated so its photographed sun sits at our sun's azimuth, and
    scaled to the analytic sky's cosine-weighted mean (CPU port of the SkyMesh's Preetham model), soft-limited once
    exposed so noon doesn't bloom white. Chroma is lifted 1.3x against the film grade, and our own sun disc is drawn on top.
  - By day the photograph is shown alone. At twilight and night, 45% of the analytic sky (its violet dusk, the twilight
    dome) shows through it.
  - The haze takes the photographed horizon's hue (not its level). Under `?env=`, the PMREM IBL captures the same
    sphere and re-captures when the keyframe pair changes.
  - Memory: at most 4 keyframes resident (the pair plus the next either way), 4 MiB each.
- **Shot:** `docs/shots/sky-hdri-sweep.jpg` (left analytic, right HDRI; 12:30, 17:30, 20:40, 23:00, High).
  - Noon is the clear win: the towers read against a soft sky, with the aureole at frame right.
  - Dusk and night are close to before, a little greyer.
  - **Critique:** 17:30 reads greyer than the analytic blue, and the overcast set is not yet checked in a shot. Visible
    seams between keyframes are not checked in motion (time-lapse). The night photograph's low lamp glow on the
    horizon remains.
- **vs GTA VI:** this is row "physical sky + HDRI blend per time/weather", in part. Missing: volumetric clouds (desktop)
  and cloud motion. The skies are static photographs, rotated with the sun only.

## Real-device findings and the integration checklist (2026-11-26)
- **First iPhone report:** iOS 27, Chrome for iOS (WebKit). WebGPU works. Preset Low, DPR 1.13 on
  a DPR-3 screen, 392k triangles, pinned at 30 Hz.
  - Shipped responses: a richer perf report (interval, JS and GPU per frame, lock diagnosis, load
    phases), adaptive DPR on touch, and a props draw distance (Low 180 m).
  - Waiting on the user's next report from 3f61d34.
- **Fixed real-device bugs:**
  - half-canvas after rotation (b83317d, then fd1f496);
  - slow load (adb6373; title-ready 137 s → 9.6 s headless);
  - window lights changing while turning (3f61d34; measured by `tools/tests/windows.ts`).
- **Headless limits (honest):** SwiftShader WebGPU loses its device on larger frames, so WebGPU
  coverage, look and timing need a real GPU. Headless frames cost about 1.5 s, so the load and
  frame budgets are proxies.
- **Integration checklist** (each merge, on the merged result): every stream's tests,
  `test:viewport`, `test:load`, the windows sweep, the brands check, integrated shots, frame time,
  and a regression note here. **After the UI and gameplay merges:** the touch-only combined run on
  a phone-emulated viewport, with screenshots (on foot → fight with lock-on and auto-fire → steal
  a car → drive with the analog pedals → park).

## Workstreams and integration cadence
| Stream | Branch | Brief | Owns |
|---|---|---|---|
| Engine (this session, integration owner) | `claude/tenderloin-74-engine-qi54lt` | this file | rendering, city and pipeline, player and cameras (incl. the camera director), physics, saves (core plus the section registry), mission runtime (Phase 7), integration, shared contracts in `src/shared/` |
| Narrative | `claude/sharp-maxwell-jnb6hr` | NARRATIVE_BRIEF.md | `narrative/`, `content/`, side quests |
| Sim (traffic and pedestrian AI) | `claude/nice-sagan-2jh4m2` | docs/briefs/SIM_BRIEF.md | `src/sim/`, the lane pipeline |
| Vehicles | `claude/youthful-newton-py223e` | docs/briefs/VEHICLES_BRIEF.md | `src/vehicles/` |
| Characters | `claude/characters-74` | docs/briefs/CHARACTERS_BRIEF.md | `src/characters/` |
| Audio | (oversight branch brief) | docs/briefs/AUDIO_BRIEF.md | `src/audio/` |
| Interiors | `claude/interiors-tenderloin` | docs/briefs/INTERIORS_BRIEF.md | `src/interiors/` (tiers A/B; tier C window shader inside the engine's Phase 3 facade material) |
| Gameplay systems | (new) | docs/briefs/GAMEPLAY_BRIEF.md, ECONOMY.md, CORE_SYSTEMS.md | combat, police, items, money, economy, its own save sections |
| UI, map and cinematics | `claude/ui-cinematics` | docs/briefs/UI_CINEMATICS_BRIEF.md | **all of `src/ui/` and `src/settings/` after the freeze commit**, plus the cutscene system (`src/cinematics/`) |
| Oversight | `claude/awesome-keller-i9tmmu` | — | cross-stream checks, briefs, the user's decisions |

**Session directory** (for direct coordination with send_message; contracts still go through
ENGINE_REQUESTS and ENGINE_RESPONSES, and the oversight session is copied on contract changes):

| Stream | Session |
|---|---|
| Engine | `session_01H4ZSJ5agLRKP5qS2okvyAK` |
| Narrative | `session_01H4ZSJ7VbJSVZUhFqooiSvX` |
| Sim | `session_01H4ZSJ7ZFKbq3mXVPBgLaXc` |
| Vehicles | `session_01H4ZSJ51q9zJhE3T3n4Hw3M` |
| Audio | `session_01H4ZSJ6zQP5er585qGhpRft` |
| Characters | `session_01H4ZSJ9HHC3JhC3uZj5pVfG` |
| Gameplay | `session_01H4ZSJ7ih6pW16fwcDhuHtD` |
| Interiors | `session_01H4ZSJ8LAo9NuN9usWP4Dn3` |
| UI & cinematics | `session_01H4ZSJ9Htu5DPCDMJHKesiQ` |
| Oversight | `session_01H4ZSJ99NBvPVUNdV2re88V` |

**Helper models (user: use Sonnet/Haiku helpers only where it makes sense, to save usage):**
- **When:** delegate only well-scoped, verifiable, low-judgement work to a helper subagent
  (Agent tool, `model: 'haiku'` or `'sonnet'`).
- **Haiku:**
  - code and file searches;
  - running tests, screenshot rigs and the period audit, then reporting numbers;
  - fetching and summarising a web page;
  - mechanical renames;
  - validating content JSON against a schema.
- **Sonnet:**
  - bounded implementation from a precise spec with tests (a parser, converter, validator or
    data script);
  - research sweeps with sources;
  - fixtures;
  - first-draft docs you then edit.
- **Keep on the main model:**
  - architecture and shared contracts (`src/shared`, save sections, ENGINE_REQUESTS and
    RESPONSES);
  - shaders and look judgement;
  - period-accuracy and licensing calls;
  - anything touching another stream's contract;
  - user-facing decisions;
  - **reviewing every helper result before it's committed** (run the tests, spot-check).
- **Don't:**
  - delegate what takes a couple of tool calls;
  - run helpers in parallel unless the work is truly independent;
  - commit helper output to a contract unreviewed.

**Master feature checklist:** [docs/briefs/FEATURE_AUDIT.md](docs/briefs/FEATURE_AUDIT.md), with an owner for every line.

**`package.json`:** scripts are kept alphabetical. Streams add only their own `<stream>:*`
scripts, never reorder existing lines, and the engine resolves conflicts at merge.

**Merge rules (into the engine branch):**
1. **When merges happen:** at each stream's "done means" milestone, and otherwise
   **twice a week** (Monday and Thursday) for content-only streams such as narrative.
   An early merge happens on request when another stream needs the code.
2. **Gate before merging:**
   - `npm run typecheck` and `npm run build` pass on the merged result;
   - the stream's own headless tests pass;
   - no edits to engine-owned files beyond the one allowed guarded line in `src/main.ts`;
   - no real brands or trademarks (the oversight session's scan).
3. **How:** a merge commit (no squash, no rebase of other streams' history). Conflicts in
   shared files are resolved by the engine, and the stream is notified.
4. **Shared contracts** (`src/shared/*`) change only through ENGINE_REQUESTS.md and
   ENGINE_RESPONSES.md. After a change, every stream is told to merge the engine branch.
5. **Downstream:** streams merge the engine branch into theirs at least weekly and whenever a
   shared contract changes.

## Narrative team
`NARRATIVE_BRIEF.md` is the prompt and brief for the story/characters/missions team, including
the draft hook contract the engine will implement in Phase 7.

## 2026-12-03 — merge batch, one verified deploy
Merged narrative, sim (horses), vehicles, characters (skin SSS, disarm), interiors, gameplay and UI into the engine branch.
- Conflicts: .gitignore (union); three dialogue files where UI held an older read-only copy. Kept narrative's newer continuity pass.
- Verified locally: tsc clean, `npm test` 153 pass / 0 fail, production build, WebGL2 wire smoke.
  - Smoke: 62 cars, 247 peds, 258 draws, no page errors.
  - Vertex-buffer guard packed 33 geometries; none over 8 buffers.
  - Measured bodies are 1.51 m head to feet.
- Shot: docs/shots/merge-batch-street.jpg. The crowd stands at full height on both kerbs and the E prompt glyphs come from bindKeyGlyphs.
- Honest critique of the shot:
  - Facades still read flat and boxy at street level (look steps 3–5 are still to come).
  - The trees are low-poly blobs.
  - The far pavement is one flat slab.
- Still open:
  - Real-GPU before/after perf numbers need a `?hud=1&bench=1` report from a desktop.
  - The Vercel `ignoreCommand` (build only `[deploy]` commits) needs the user's approval; until then every push builds.

## 2026-12-03 — merge batch 2 (characters, vehicles, interiors, UI, audio, narrative)
- Merged without conflicts. tsc is clean, the build passes and the WebGL2 smoke is clean (60 cars, 253 peds, 263 draws; no over-budget meshes; stature 1.75 m).
- `npm test`: 166 pass, 1 fail. `tests/cineCast.test.ts` reports that `side_screening.layout.json` casts `char.albertine_cho`. Narrative keeps her sheet in `content/cast_side.json` (in a `{characters:[...]}` service-tier format), but the cast loaders (`src/cinematics/content.ts`, `src/characters/cast.ts`) and the test read only `content/cast/*.json`.
  - The failure is real: at runtime Cho would spawn as a random ped in the screening cut.
  - The fix is narrative's (move the sheet into content/cast) or cine's (read cast_side). It has been reported, and the engine doesn't edit either.
- Shot: docs/shots/merge-batch-2-street.jpg.
  - Honest critique: the facades are still blank brick and stucco grids with no storefronts, and the corner plaza reads as a flat slab. The facade pass is next after itemThumb and the street renames.
- Deploy is still blocked: vercel.json carries `"ignoreCommand": "exit 0"` (from the UI merge), which needs the user to remove it.
- **itemThumb shipped:** `host.itemThumb(id, angle)` renders the street's itemModel as a transparent 512 px webp, and `host.carThumb` is wired too.
  - Shot: docs/shots/item-thumbs-webgl2.jpg.
  - Critique: the revolvers' grip is a plain block (weaponMesh is shared with hands). The pretzel is a ring, not a knot. Headless WebGPU readback fails for every thumbnail renderer, including vehicles', so WebGPU is unverified until a real-GPU run.
- **1974 street names shipped (narrative's table, applied in the pipeline):**
  - 7 segments are now unnamed, and the 17 Lincoln Tunnel Expressway segments are now Lincoln Tunnel Approach. Geometry is identical.
  - Shot: docs/shots/street-names-1974-10th-w27.jpg, the new corner sign.
  - Critique: the warehouse at left is a blank dark box, and the street tree's crown hangs over the sign. Both go in the facade and tree passes.

## 2026-12-03 — merge batch 3 + first-hour fixes
- **Merged:**
  - narrative 71141a2b: content/cast/side.json, which fixes the Cho cast gap;
  - characters a21ff2cc (foot IK step cap) and 46896f24;
  - interiors 1ebecd93 and 17a35087 (theatre seats);
  - vehicles b3e8a88e and d29c359f.
  - The one conflict was narrative's cast_side.json; I took narrative's newer side.
  - **`npm test`: 173 pass, 0 fail.**
- **New game now starts M1** (gameplay's first-hour bot): `newGame()` sets the clock from dusk_on_broadway's requirements (1974-06-21, 20:15, clear). A non-empty `?time=` still wins.
- **The play camera no longer starts at the sky** (pitched 43° up, the clamp): every placement levels the pitch and drops look piled up in menus. Mouse look also skips the first event after a pointer lock and any single event over 300 px (Chromium's jump on lock).
- **The lead knelt at the new-game spawn:**
  - Cause: characters' foot locks kept both planted feet at the old spawn 120 m away after the teleport, so the IK folded the legs up to the pelvis (feet 0.95 m off the pavement).
  - Fix: an engine shim releases the locks on every placement. Measured: sole −0.331 on pavement at −0.342, body 1.78 m.
  - The proper fix (a reset, or detecting a root jump) has been asked of characters. It's probably also behind Teddy floating in M32.
- **Wired for UI 08213f80:** `host.voiceDuration` (audio's voice manifest) and `host.voiceLine` (spoken at the listener, no subtitle).
- Shot: docs/shots/newgame-m1-dusk.jpg.
  - Critique: the street-lamp pool is a flat orange disc, and dusk facades go nearly black with few lit windows. The facade pass addresses the second.

## 2026-12-03 — facade pass, part 1: storefront signs, cornices, window points
- **Storefront signs** (src/world/storefrontText.ts plans them, src/world/Storefronts.ts renders them):
  - One fascia board for each of 6,575 shop units in the interiors index, sitting above the storefront glass and inside the unit's frontage.
  - Wording is 1974 trade words per interior kind (LUNCHEONETTE, DELICATESSEN, WINES & LIQUORS, SHOE REPAIR · SHINE…), sometimes with a generic proprietor's name (SAL'S, KAPLAN). No brands.
  - Three builds:
    - painted boards with a keyline (3,504);
    - neon letters on a dark backing that glow at night (1,338);
    - lightboxes whose panel glows (1,733).
  - Rendering: one InstancedMesh (+1 draw), culled to 120/200/300 m by tier. The single-channel atlas has 190 texts and keeps letter proportions on any board.
  - `?signs=0` turns them off for A/B. Tests: tests/storefrontSigns.test.ts covers no blank boards, placement above the glass, proud of the wall, and generic wording.
- **Cornices** (src/world/props.ts):
  - tenements and lofts: pressed-metal crown, frieze and brackets (brackets in the short-radius detail layer);
  - pre-war offices: a stone crown;
  - taxpayers: a coping;
  - ends run past each wall so corners close.
- **`world.windowsNear(x, z, r)`** for sim: open windows (AC-filled ones excluded) on residential street facades, floors 2–5.
  - Each point is at the sill, from the shader's own grid (built in the chunk worker), with yaw facing out.
  - Exposed as `__T74.windowsNear`, and passed to `sim.setWindowSource` if sim adds it.
  - Markers land on every sill (docs/shots/facade-window-points.jpg).
- Shots: docs/shots/facade-signs-cornices-day.jpg, facade-signs-night.jpg, facade-window-points.jpg.
- Low street view: 264 draws (263 before).
- Honest critique:
  - No projecting blade signs yet; bars and hotels want vertical neon.
  - Awnings are still random lengths, not tied to the shop units.
  - Window glass is still flat: depth comes next, in the facade shader.
  - Lightbox letters bloom a little at night.
- **Window depth** (FacadeMaterial):
  - Upper windows sit in a parallax recess, about 18 cm for masonry, 12 cm for deco and 6 cm for post-war. You see the shaded soffit over the head, the jambs on the far side and the sill from above.
  - A lighter stone sill runs under each window. Lit glass is cut by the reveal.
  - No geometry; it fades out with the distance LOD.
  - Before/after: docs/shots/facade-window-depth-before-after.jpg. Street view: docs/shots/facade-pass-street-day.jpg.
  - Critique: on shadowed dark brick the effect is close to invisible, because glass, reveal and wall are all near black. It reads on lit and light facades.

## 2026-12-03 — merge batch 4 + gameplay tickets
- **Merged:** audio 0486db79, vehicles 5dd45e7d, interiors 821f385d, characters e1bae97d.
  - Characters now reset foot locks on a root jump, so the engine's placement shim is removed.
- **New game spawns on the prow sidewalk** (world.json spawn). Measured: player (−2.15, 0.16, −19.4), standing.
- **E taps shorter than a frame now register:** useButton gets held-or-pressed.
- **Unarmed, the fire button punches:** Mouse0 drives the same tap (light) and 0.35 s hold (heavy) as V, and fire isn't sent to combat.
- **Gameplay time scale** (slow-mo) now drives physics, driving, body, sim, crowd and horses.
- **Horses render:** HorseViews is wired to `sim.wildlife`, with `audio.bindHorse` per horse. Pigeons and rats still aren't drawn.
- Shot: docs/shots/newgame-sidewalk-spawn.jpg.
  - Critique: the street-lamp pool is still a flat orange disc. That's next, as the streetlight pass.

## 2026-12-03 — merge batch 4b
- **Merged:**
  - characters 335e4712: seated clips keep the hips over the root (the theatre busts P0).
  - vehicles 927213d5 + 065da897: street cars up close (dirt, chrome, glass, sidewalls, LOD1).
- **`host.setTimeScale`** (UI's weapon wheel): routed to gameplay's named `setTimeScale(s, 'weaponWheel')` / `clearTimeScale`. Live since batch 4c.
- `audio.bindHorse` is called for each HorseView as it's created.
- 180/180 tests pass. Smoke: new-game spawn on the sidewalk, no errors.

## 2026-12-03 — merge batch 4c
- **Merged** gameplay 7142b3db (named time scales) and UI 72a0a5e4 (readout and weapon wheel).
- **The weapon wheel now slows the world.** Probe: host.setTimeScale(0.25) gives g.timeScale() 0.25, and setTimeScale(1) restores 1.
- 182/182 tests pass, the build is clean, and the smoke run has no errors.

## 2026-12-03 — M32 s6c check (UI's request)
- **The thing at (−5.5, −24.5) is the cutscene's own "sedan" prop.** It was rendering as Bancroft variant 0, which is harvest gold and read as a cab at dusk.
  - Fix: a plain `sedan` prop with no variant now takes the model's darkest paint (Bancroft v13, maroon). Shot: docs/shots/m32-s6c-dark-sedan.jpg.
- **Still open, in UI's layout data:** Delphine's mark (−4.4, −22.6) is inside the sedan's rear, so she shows through the trunk. Reported to UI with a clear mark.

## 2026-12-03 — streetlight pass (oversight's order, item 2)
- **The additive orange disc is gone.** The 2,108 fixtures are now a *lamp field*: src/world/lampField.ts builds an 8 m grid listing each cell's four strongest lamps, and src/render/lampLight.ts sums them per fragment.
  - The ground, facade and prop materials get `albedo · E / π`.
  - The model is a cobra-head distribution: 0.06 + 0.94·cos³θ from the nadir, soft cut-off at the housing, more throw over the roadway than back at the wall, inverse-square, with a windowed 20 m reach.
  - Light lands on what it hits (asphalt, curb faces, sidewalk, storefronts, lower facades), with a tight hotspot under each head.
  - Cost is constant (9 texel fetches per fragment) whatever the lamp count. Grid 3.4 MB.
- **Fixtures:**
  - Octagonal tapered pole and collar, davit arm, teardrop cobra-head housing.
  - Emissive refractor bowl (blooms).
  - Camera-facing glare billboard, so far lamps read as points down the avenue.
  - Three draw calls, as before.
- **The 1974 mix is mercury vapour (blue-green white) almost everywhere.** Sodium only on whole avenues already converted (35% of avenues by name, 2% of fixtures).
- Shots:
  - docs/shots/streetlights-newgame-before-after.jpg
  - docs/shots/streetlights-avenue-before-after.jpg
- **Critique (honest):**
  - People and cars aren't lit by the lamps. There are no real lights; they keep IBL and headlights. A small real-spot budget for the nearest lamps, excluded from world materials, is the next step.
  - Diffuse only: no specular, so no wet-street lamp glints yet. That's needed for rain.
  - The truck's headlight ground pool (vehicles' decal) is a hard-edged rectangle. Reported to vehicles.
  - GPU cost of the 9 fetches is unmeasured on a real GPU. Headless timing isn't representative.

## 2026-12-03 — merge batch 5 + M1 start fix
- **Merged:**
  - vehicles 3a32c64a (reflections and wear)
  - interiors 348259e2, f44a9a81, 7f2163b6, 02446355 (the pigeon roof)
  - UI fed7c98d and 8dea5b77 (touch controls, the wheel, the Pocketbook contract)
  - narrative b59f49ed
  - audio 4b3a5071 (voice banks)
  - gameplay 2cb4c6d3 (the pocket notebook)
- **Wired:**
  - Vehicle reflection environment at startup, with intensity going from 1 by day to 0.12 at night.
  - `audio.preloadDialogue` with every `dlg.*` a mission names, as it begins.
  - `audio.preloadBarks` for the prow's pools (optional until audio f2e41f7f).
  - `host.notebook(lead)` and `host.missionState`.
  - gameplay `storyEvent` for missionOpen, missionDone, sideFound and placeFound, plus `bindPlaces` through the mission runtime's resolver.
  - NAMING.md §2: ruling R1.
- **M1 never started from a new game** (gameplay's bot).
  - Cause: `loc.flatiron_prow` ("Broadway & 5th Ave & E 23rd St") resolved on its first two streets only. Broadway × 5th cross at 25th St, 127 m from the sidewalk spawn, so the 40 m auto-start never fired.
  - Fix: three-street places now take every pair's crossing and average the closest two, which gives (3.5, −31.4) at the prow.
  - Verified through the real title flow (Enter, cutscene skipped): M1 goes active at objective 0. Test: tests/placesThreeStreets.test.ts.
- 190/190 tests pass.

## 2026-12-09 — streetlights round 2 (oversight's review of the lamp pass)
- **1. No cell edges, proven.**
  - Top-down at 21:40 over Broadway / 5th / 23rd, lamp field off vs on: the lamps land as soft round pools with dark gaps, and nothing follows the 8 m grid.
  - Every hard-edged shape in the frame is a vehicle headlight cone, and they are there with the field off too.
  - The "rectangle" beside the player in the new-game view is the same at lamp intensity 0, so it is vehicles' truck headlight pool (already reported to them).
  - Shots: docs/shots/streetlights-r2-topdown-field-off-on.jpg, docs/shots/streetlights-r2-truck-pool-proof.jpg.
- **2. Wider pools.**
  - The distribution goes from 0.06 + 0.94·cos³θ to 0.05 + 0.95·cos²θ, so the ovals reach about 1.4× further before falling off, with gaps still between lamps. The CPU ranking (`lampWeight`) matches.
  - Shot: docs/shots/streetlights-r2-topdown-r1-vs-r2.jpg.
- **3. Real lamp spots** (src/render/lampSpots.ts).
  - Budget: low 0, medium 4, high 6, ultra 8 SpotLights, no shadows, on the lamps nearest the camera (re-picked 4×/s). `?lampspots=N` overrides.
  - Each spot copies its field lamp: head, tint, nadir intensity, 20 m reach, dusk switch-on, cone tipped 1.2 m out along the arm.
  - No double light: each slot's lamp is crossfaded out of the field (uniform id/fade lists, 2× vec4) by exactly what its spot fades in. A slot only takes a new lamp once it is dark, so nothing pops.
  - The light count is fixed; unused slots sit at intensity 0 and never toggle `visible`, so there are no recompiles.
  - Verified A/B (8 spots at fade 1 vs none, same camera): the street keeps the same brightness, and the bus roof under the lamp now catches it. Shot: docs/shots/streetlights-r2-spots-off-on.jpg.
  - Tests: tests/lampSpots.test.ts (nearest pick, crossfade order). 192/192 pass.
- **Bench:** `?bench=lamps` runs only baseline, "no street lights", "no lamp field (shader)" (a uniform-gated branch, so the fetches really go) and "no lamp spots". The plain `?bench=1` gets the two new cases too.
- **Also fixed:** `MissionRuntime.status(id)` threw on an id the build doesn't have (`m.requires` of undefined, seen once in a smoke run via the UI's `missionState`). It now reports `locked`.
- **Critique (honest):**
  - The pools read neutral-warm white, not cool mercury. The night grade warms them, so the tint needs to go bluer or the grade needs to spare the lamps. Next on this item.
  - The spot's pool is broader and softer than the field's (smoothstep cone vs cos²), so the hottest core under a head flattens a little when a spot takes over. It's visible only in an A/B.
  - Still diffuse only. Wet specular comes with item 4 (road and sidewalk surface).

## 2026-12-09 — merge batch 6 + M1 Mayhew hand-off
- **Merged:**
  - audio b06289b0 (room beds, US-spelling fixes)
  - UI ba4467cc (title veil, map, settings)
  - sim 82897f9f (conga-line fix, WBND lanes, placeAtWindow, DISTRICTS keys, crowd-pose masks)
  - narrative dba0a6eb (DISTRICTS content, window staging)
  - characters 697310cf (sit-back, faces v3, neck weld, bags, prefetch fix)
  - vehicles fd2a6eb4 (radial headlight pool, Broadside rename, new silhouettes)
  - interiors 03a36d10 (Arden/Herald art, stair kit, 0 floating items on 14 heroes)
  - One conflict, content/ui/pocketbook.json (UI vs narrative). Took narrative's, a strict superset (+giver/at per story job).
- **Mayhew missing from M1's opening** (gameplay's first-hour bot):
  - An `auto` start never placed its `who`. Now the auto start's character walks with the player from begin() until the first escort/follow.
  - Fixed in MissionRuntime (`companionFor`/`setCompanion`): the same character is carried into the escort, not respawned, so there's no pop.
  - The companion now spawns at the follow slot itself (1.6 m off the right shoulder), not at a fixed world offset that could be behind the camera.
  - Test: tests/missionCompanion.test.ts (M1 data: present from begin(), one spawn through the hand-off).

## 2026-12-09 — batch 6b + three P0s
- **Merged (6b):** characters 216af6e4 (hair v2, head-card null load, faces v3, neck drop), UI 54847338 (incl. 073c03c6), interiors db81bd5e (openDoor). Sim stays at 82897f9f as oversight listed. One conflict, docs/licenses/ASSETS.md: kept both sides.
- **P0 weapons in host.inventory()** (UI's real-game pass): weapon items now carry `equipped` (the active lead's live pc.weapon, else the stored one), `ammo` {loaded, spare} for guns that take ammo, and state 'visible' when drawn ('hidden' otherwise; the contract has no 'drawn').
- **P0 the Corwin door** (gameplay's M1 blocker). Measured in the live game with Rapier rays:
  - The pipeline's decorative door for the building (a brass_double, 0.92 m off the hero door) still drew a closed leaf and jambs over the real opening; its jamb sat across the walking line. With facade cuts on, a decorative door within 2.5 m of an interiors unit door is now dropped (`unitDoorNear`).
  - Wired `bindDoors({ open: id => interiors.openDoor(id) })`, so E "Go in" opens it.
  - Verified: from the threshold the body walks in and `inside()` = the Corwin lobby. From 1.5 m out it reaches the door line; with a 15° camera yaw the walk drifts into interiors' left jamb, which narrows the 1.6 m opening by ~0.18 m (reported to interiors).
  - My first probes teleported the body under the pavement (stale y while inactive) and read a false "0.82 m riser". The sill is level with the sidewalk here. The guard I added for real raised sills stays: a door opening whose sill is > 0.12 m above the sidewalk now gets steps from props.ts's door builder, whose risers are capped at 0.3 m (the controller autosteps 0.4). Not exercised at the Corwin.
- **P0 aim camera inside the spawn pillar (iPhone black screen):** the arm root (head + shoulder offset, widest when aiming) was clamped by one ray from the head; at a pillar corner the ray missed, the root started inside, and the lens went in with it. The camera's own 0.22 m ball is now swept from the head out to the shoulder, so the root is never inside geometry. Not reproduced on device here; UI's re-film confirms.

## 2026-12-09: batch 6c, sleeping and waiting move the world clock (progression blocker), Mayhew keeps pace
- **Merged:**
  - NPC cc75afb4: corner milling, people cross on the Walk. Their pose census 82897f9f was already in.
  - Vehicles 825b2012: three damage severities, plus `severity` on the impact event.
  - Interiors a967ac98: the Corwin clerk partition clears the doorway; narrative copy fixes.
- **Gameplay 24, time skips:**
  - Before: after M1, nothing advanced the world clock, so M2's window was about 43 real minutes away.
  - Now gameplay's sleep and wait skips reach `worldClock` (`bindSkips`).
  - Interiors' bed and wait markers show "Sleep" or "Wait" on the use key, which opens UI's existing sleep menu.
  - Beds count only at the lead's home. Teddy's 9F is a cell of the Corwin lobby build, so his home counts as "Corwin, within 4 m of his bed".
  - The engine now tells gameplay when a mission is active, so a job can't be slept through.
  - Checked live: the lobby sofa wait moved 20:00 → 22:00. Teddy's bed slept 22:00 on 21 June → 07:00 on 22 June, with both clocks in step.
- **Mayhew's follow:**
  - Before: he walked at most 1.6 m/s until 6 m behind, so any faster player left him 4–5 m back. His slot also swung around the player on a look-around.
  - Now he matches the player's pace plus a catch-up term, and the slot only turns while the player moves.
- **Critique:**
  - The fade is a plain engine overlay; UI may want to own a styled one. There's no shot of it.
  - I haven't verified M2 unlocking at 21:00 on 22 June end to end through M1. That needs gameplay's bot.
  - 9F's audio room tone keys on the cell id `interior.corwin_9f`, but the build names the cell `room_9F`, so that tone probably never plays. Reported to interiors.
  - Vehicles 16 (pickup and panel van) waits for sim's and vehicles' map entries.

## 2026-12-09: mercury streetlights read mercury
- Measured on the ground under the pools at 22:00 (top-down, High): the old tint (0.66, 0.90, 0.84) landed at B/R 0.76–0.81 and G/R 0.90–0.92, cream white. The warm night grade (rose mids, cream highlights) and the warm pavement ate the blue-green.
- The tint is now pre-cooled to (0.49, 0.93, 0.98), the same luminance as before: about 0.85 in the formula. The pools measure B/R 0.92–0.99 and G/R 1.02–1.06, blue-green white, with shop windows and sodium still warm next to them. The field, the lamp heads and the real spots share the constant.
- Shot: docs/shots/streetlights-mercury-before-after.jpg.
- Critique: this is tuned against today's grade, so if the night grade changes the tint has to be measured again. Better long term would be to grade the lamps' own contribution separately, but that would need the lamp light kept in its own buffer through the post chain, and pre-cooling the tint is enough for now.

## 2026-12-09: close-quarters camera tilt (indoors, a wall behind); homes from interiors' `unit`
- **Problem** (gameplay pass 9): indoors the arm pulls in to about 1 m, and at the default −3° pitch the frame stops at the lead's hips.
- **Fix:** `closePitchBias(arm, userPitch, vfov)` in ThirdPersonCamera.
  - It tilts the camera down just enough that a point 1.6 m below the head sits inside the lower 85% of the frame half, and never more than 20°.
  - It's measured from last frame's arm and eased at 30°/s.
  - It drops out while aiming, climbing or on a ladder, and adds nothing when the player already looks lower. On the street arm (5.6 m) it's 0.
- **Corwin lobby, same spot:** before, a 0.85 m arm at −3° stopped at the hips. After, a 1.1 m arm at −15° shows the floor around him and his legs to about the knees. Shot: docs/shots/camera-close-quarters-before-after.jpg.
- **Tests:** a new close-quarters test. The ease-out acceptance test now settles 60 frames before measuring instead of 10, because the tilt eases in over about 0.7 s; its spec (0.25 s hold, then 2.5 m/s) is unchanged and passes.
- **Homes:** merged interiors' head (`inside().unit`: the child unit such as interior.corwin_9f, plus Velvet Moon and Corwin phone-tier trims). The home check keys on `unit` now; the 4 m-from-bed workaround is gone. Re-checked live: Sleep at Teddy's bed, 22:00 on 21 June → 07:00 on 22 June.
- **Critique:**
  - At a 1 m arm the feet still don't fit. That would take about 30° of tilt, which reads as looking at the floor, so the cap stays at 20°.
  - Backed right against a wall or sofa, the arm reaches its 0.6 m minimum and the lens sits at the back of the head (seen in a probe). That's a separate, pre-existing case. GTA fades the player out there, and this camera has `FADE_ARM`, but nothing in the engine fades the body yet. It's next on the camera list.

## 2026-12-09: frame-loop isolation (the iPhone black screen); gameplay 0a130eeb and ac8ad65d merged
- **Cause, found by UI:**
  - The iPhone "black screen" wasn't the camera. One police report without `clothes` made gameplay's `describeText` throw inside `gp.update`.
  - That throw ended the engine's frame callback before the render, every frame, while UI's HUD (its own DOM loop) kept drawing.
- **Gameplay 0a130eeb (merged, with ac8ad65d's weapon names):** descriptions are validated field by field, and `Gameplay.update()` contains its own frame errors.
- **Engine side, `FrameGuard`** (src/engine/FrameGuard.ts):
  - Every other stream's per-frame step in the loop runs through `guard.run(name, fn)`. A throw is caught and logged once per 5 s per system with a running count. The frame then carries on to the next system and to the render.
  - Guarded steps:
    - gameplay update, context and use;
    - sim, traffic and parked cars;
    - signals, crowd, cutscene actors and hold;
    - vehicles, the player body and companions;
    - interiors, missions, combatants, gun FX and ground items;
    - audio, UI, lamp spots and the render itself.
  - `__T74.frameGuard.errors` keeps the last error per system.
- **Proof:**
  - tests/frameGuard.test.ts: a system throwing "d.clothes is not iterable" every frame for 600 frames. The later systems and the render still run all 600 frames, with 2 log lines.
  - Live: the built game with the gameplay glue's `update` replaced by that same throw. The city renders and the loop keeps going, with no render errors. Shot: docs/shots/frameguard-gameplay-throwing-every-frame.jpg.
- **Critique:**
  - The engine's own core (physics step, player controller, camera, world streaming, atmosphere) is not wrapped. A throw there still skips the frame's render. Those are this stream's code and should fail loudly in development.
  - A guarded system that throws every frame is silent to the player. The report button should list `frameGuard.errors`; that's next to wire.

## 2026-12-09: batch 8, memory cut (615 → 291 MB at minute 1 on Low), leaks, M2 floor check, lunge, occupancy
- **Memory, measured** with tools/dev/heapSnap.ts (a V8 heap snapshot over CDP at minute N on Low, plus retainer paths and a dominator tree):
  - Live JS objects were 75 MB. Typed-array backing stores were 546 MB. `performance.memory` (what the first-hour bot reads) counts both; CDP's JSHeapUsedSize, which the soak used, does not. That's why the soak said 80 MB while the bot said 631.
  - About 370 MB was chunk vertex arrays: colour, normal, position, facade, index, uv and wallAO.
  - Cause: on Low, lod1Radius is 1,600 m, so most of the map is resident. Every resident chunk held its lod0 meshes, but only chunks within 350 m ever draw them. Only 702 of 5,174 chunk attributes had ever been uploaded.
- **Fix (World):**
  - A chunk keeps lod0 and its physics parts only within max(lod0Radius, collider radius 320 m) + 75 m. Past +150 m it drops back to the lod1 shell.
  - A shell is re-requested from the worker, nearest first, 75 m before it needs lod0.
  - Drawn chunk meshes also hand back the CPU copies three.js keeps after upload. Positions and indices stay, because physics rebuilds colliders from them.
  - **Result: 615 → 291 MB at minute 1 on Low.** Backing stores went 546 → 227 MB, and streaming the Corwin interiors in adds 4 MB. Street-level and 180 m overview shots are unchanged.
- **Geometry leaks (CYCLE soak):**
  - GroundItems now dispose their item primitives. The shared contact shadow and gun geometry are skipped.
  - Characters' hand props and holster, and vehicles' badge, scuffs, door decals, CB coil and plates, were each fixed by their own stream.
  - Baseline soak before the fixes: geometries plateaued at 555, with a fit of +1.5/min.
- **M2 floor check:** `enter_interior` now matches the room the player is in (hero id, tagged child unit, cell). Before, it accepted any interior within 60 m, so "11th floor" completed on 9F. Untagged generic units keep the 60 m rule.
- **Melee lunge:** gameplay's `notice {kind:'lunge'}` steps the body along its yaw over 0.2 s through the character controller, so walls still stop it.
- **Report button:** lists FrameGuard errors per system.
- **Occupancy:** sim's hero interior occupancy is wired. There were 7 occupants in the Corwin lobby, live.
- **Critique:**
  - A teleport into a shell chunk lands before its colliders exist. The player stands on terrain until the upgrade arrives (one worker parse). Spawn still waits for colliders.
  - The 9F camera report (neither head nor feet in frame) is still open. I'm waiting on gameplay's position rows.
  - Further memory cuts are possible (Uint16 indices, dropping vertex colour on Low, a smaller collider radius) and are proposed to oversight, not done.

## 2026-12-09: batch 9, leak attributed, trigger files live, tight-room and handoff camera, Carry on, merges

**Memory (the batch 8 CYCLE climb, ~4.6 MB/min `performance.memory`).** Not geometry. `soak GEOTRACK=1` hooks three's
own geometry registry: every geometry counted after minute 1 is live in the scene, none orphaned; fullChunks flat
at 29. A heap diff (`heapSnap --base=2`, CYCLE, minute 2 → 9) puts the growth in ArrayBuffer backing stores, the
largest named holder being audio's `voiceLib.bankCache` (7.3 MB of Int16 PCM per bank, no cap). With `&sound=0` the
same 12-minute CYCLE soak is flat from minute 5 to 12 (345–350 MB, ±4). Audio owns the cap (oversight asked for an LRU
byte budget); the 20-minute gate (≤ 1 MB/min) is re-run when it lands. Honest: the snapshot could not name the owner
of ~23 MB of element-held buffers; without sound they don't grow, so they are most likely audio's decoded buffers.

**Request 25 (narrative's trigger files).** `src/engine/RandomEventGlue.ts`: content/triggers loads at boot into
gameplay's RandomEvents; a firing starts the side piece where it fired (`MissionRuntime.beginTriggered` relocates its
start place) or audio's overhear at the spot; slots are freed on end, on a walk-away (overhear 45 s at 60 m,
encounter 300 m before its first objective) or when the encounter can't begin. Live: 32/32 loaded; the Penn grate
overhear fired and its two lines subtitled; a cart-fire encounter began and was dropped on the walk-away.
Critique: that encounter fired 0.2 s into a new game and took the mission slot (raised with gameplay: a new-game grace).

**Camera.** Tight rooms (gl6): swing towards room when the straight arm is under 1.8 m (turns the real yaw, look
input cancels), pivot drops under low ceilings, level arm under them. Handoff (UI board 15): for 1 s after any snap
a post over one frame edge within 2.5 m turns the camera 0.35 rad away. In interiors' new 1.5 m walk-up corridor
the lead is framed head to feet with a 2.2–2.7 m arm (shots/engine/batch9_walkup_corridor_camera.jpg). 16 camera
tests, 27 µs/frame.

**Also.** Request 26 (Carry on leaves the job: gameplay's CarryOnGuard in MissionRuntime, tested); street-name blades
read right from both sides (shots/engine/batch9_street_blade_both_sides.jpg); merges: audio ca1d2909 (Kokoro behind
?voice=kokoro), UI 095c8763 (shop doors and carts; the 14 m door reach is wide until interiors place doors), gameplay
head, interiors 4e643776. 9F bed: not reproducible on current code (inside → room_9F, atHome true); the bot now logs it.

## 2026-12-10: street bounce (W 22nd St 15:00 shade read near-black)
- Cause, measured by turning terms off one at a time (`cam=-740,1.7,48,-90,2`, high, 1974-06-21 15:00, linear luminance, median of the shaded north facade): base 0.0016; canyon AO off 0.0016; hemisphere off 0.0012; hemisphere ×3 0.0031. The shaded wall got almost nothing from the directionless hemisphere fill (dark sooty tenement brick × vertical × canyon AO, then the ACES toe), and nothing at all modelled the light thrown back by the sunlit facade and pavement across the street, which is the main light on a shaded city wall.
- Fix: `Atmosphere.bounce`, a shadowless DirectionalLight from the anti-sun azimuth, slightly from below, warm, at `bounceK` 0.45 × the sun (× (0.55 + 0.45 cos el)). Faces toward the sun get nothing from it. 0 under moonlight; eased to 0 indoors (`bounceScale`, driven by the interior state). `?bounce=0` for A/B.
- After: shaded facade 0.0016 → 0.0045 (15:00), 0.0024 (12:30), 0.0037 (18:45); shaded road 0.015 → 0.021; sunlit facade, sunlit walk and sky unchanged (0.090/0.124/0.396). Brick courses and windows on the shade side now read. Shot: `shots/engine/batch9_w22_1500_bounce_before_after.jpg`.
- Critique: still darker than a photograph of the block: about 20:1 against the pale sunlit facade, part of which is honest albedo (sooty brick against pale stone). The ACES toe at day exposure 0.6 is the rest; I left the tone curve alone, because it is a global look decision. One more lit-material light: expect a small per-pixel cost, not yet timed on the iPhone.

## 2026-12-10: batch 9b (request 28 runner, Mayhew, seed, cast gate, M1 opening framing)
- Merged UI 92eb85e1 (phone, shop counters, cast-gate veil), gameplay 621eb221 (movers keep their floor, new-game grace, phone host, seed), interiors 96a3dd62 (inside() best cell, streaming rank, keyed counters).
- Request 28 (batch 9 gate): gameplay's 5ed04b4e cherry-picked with narrative's 7a183638/b1f00592. runDialogue honours line goto and `!`/`&&` ifs; witness chases always resolve. Hooks for 21b5a0c9 (missionWitness) wait for that push; until then the 40 s timeout counts as called.
- MissionRuntime.fail() releases the companion (Mayhew walked on after the fail card); test fails without the fix.
- Request 27: ?seed= (default 1974) into sim and gameplay, __T74.seed. Not done: ?fixedStep (a frame-loop change; asked separately).
- host.castReady(): lead's real body + cast heads. __T74.standInSeen, and wireSmoke FAILs if the stand-in capsule is drawn in play.
- M1 opening: a building corner over the left 22% of the first frame. Two causes. (1) The framing check's 1 s window ran out under the opening cutscene; it is re-armed when play begins. (2) The rig framed against director.gameplay, which had three's default 50° at aspect 1, so its edge probes aimed ~25° inside the real frame edge. The gameplay camera now takes the real lens on resize, and the probe sits at 0.75 of the screen half-width. Shot: shots/engine/batch9_m1_opening_corner_before_after.jpg.
- Found, not fixed: the rig's sprint FOV offset is written to director.gameplay, but the director copies only position/rotation, so the sprint FOV never reaches the screen.
- Tests 254: 249 pass, 0 fail, 5 neck-seam TODOs.

## 2026-12-10 (03:40): batch 9 gates
- Memory gate, audio 2b15c590 (16 MB bankCache LRU): 20-min CYCLE soak, sound on, WebGL2 Low headless.
  - pmMB by minute 0–20: 288 344 335 354 373 385 371 379 380 388 392 372 372 393 396 397 400 377 379 377 388.
  - heapMB: 72 76 80 85 83 79 77 78 78 85 81 78 78 87 79 79 79 81 85 80 80.
  - Fit after the 5-min warmup: 0.48 MB/min (pm) and 0.16 MB/min (heap), against the ≤1 MB/min gate. PASS.
  - Geometries 382 → 511, all in the first minutes of hopping (new chunks), flat after.
- Interiors 7a71fa27 (floor colliders): 9F walk check, four legs out and back from the bed. Lowest y 37.16 on a floor at 37.1; no fall.
- Request 29: witnessBegin/witnessOutcome → gameplay missionWitness / missionWitnessOutcome.
  - The witness is the nearest live sim ped within 60 m of `from`. The sim has no scripted spawn API yet, so it isn't Lefkowitz's cast body.
  - He walks to the nearest call box (gameplay routes when no box id is given).
- Mayhew release: he walks away from the lead and is removed once > 25 m off and out of frame (30 s cap). No collision on that walk.
- castReady also waits for the crowd's street templates and an empty near ring (characters 29652644, merged with the characters head).
- Tests 255: 253 pass, 0 fail, 2 TODO.

## U1 step 1: TRAA + GTAO on Ultra (2026-12-10)
- Ultra post graph (src/render/PostFX.ts): GTAO at half resolution, temporally filtered, fed into indirect light only via `builtinAOContext`; scene pass MRT (output + velocity) into TRAA; FXAA dropped on Ultra. Ultra pixelRatio 1.5 → 1, since the supersampling only stood in for AA.
- Gate: `quality=ultra` on the WebGPU backend only (plan section 2). `?ultrapost=1` forces it on WebGL2 for testing; Low/Medium/High never enter the branch.
- Headless WebGPU (SwiftShader) in this container now renders near-black even with `post=0` (17 popErrorScope device errors, luma 11.6 vs 36 on WebGL), so the WebGPU path could not be verified here; WebGL2 + `ultrapost=1` builds and renders with no page errors.
- Shot: shots/engine/u1_step1_traa_gtao_dusk_before_after.jpg (top: old Ultra, bottom: TRAA+GTAO). Edges cleaner (posts, bus); frame slightly softer; GTAO barely visible at dusk because it only touches indirect light.
- Honest gaps: per-pass ms needs real-GPU timestamp queries (SwiftShader numbers mean nothing); skinned velocity ghosting unchecked; tier benchmark/ladder, filmic toe+LUT and 4×4096 cascades still to come.
- Fixes along the way: `__T74.postfx` exposed; the stand-in capsule smoke check no longer fires in photo-camera (`cam=`) runs, which skip the cast gate by design.
- Tests: 258, 256 pass, 0 fail, 2 TODO.
- U1 step 2: Ultra sun shadows are 4 cascades at 4096 to 800 m (plan row 7; High stays 3×2048 to 600 m). Verified live at Madison Sq 17:30 (4 lights, 4096 maps). AutoQuality's shadow-distance rung still scales maxFar (it read 320 m under SwiftShader). Still to do: PCSS-soft near cascade, and a ladder rung for 4 to 3 and 4096 to 2048 (plan section 6, rung 6).
- Bench overlay (b9e9f03e, 25e7fc6c, this commit): `?bench=1` (full A/B) or `?bench=ultra` (baseline, no GTAO, no TRAA, baseline again) turns on timestamp queries, labels each render call (scene, normals pre-pass, shadows, AO, TRAA, Bloom...) for per-pass GPU ms, and ends with a results panel (full perf report, tier line, per-pass table) with a Copy button. Verified headless (WebGL, SwiftShader): panel, tier line, adapter and all four cases present, 0 page errors; the per-pass table is empty there because SwiftShader's WebGL has no timer queries. Real numbers need the user's desktop.
- Interiors' Ultra material is precompiled at startup on Ultra (1-triangle stand-in, compileAsync); verified it resolves without errors.
- Merged: audio d12f0124 (horn deferral, 9.1 gate), gameplay 443857e6, interiors 08e25639 + 99783920, narrative c422ac6e, UI 7bafbf3b. Tests 258: 256 pass, 0 fail, 2 TODO.

### 2026-12-10 engine: request 9 (props lit by the irradiance volume), sprint FOV, audio 32aab3a4
- **Interiors request 9.** Engine side is done: `src/render/irradianceVolume.ts`.
  - Lit props sample their cell's baked volume as a uniform environment: E = πL diffuse, L specular. They see no sun, hemi, lamp field or sky env, and they follow power, lampDay, flicker and the window light.
  - `lightPropsByVolume(cellMesh, vol)` is the one-call consumer. The swap in `models.ts` is interiors'.
  - Headless WebGL check is exact to the volume: (0.40, 0.25, 0.10) lamp side, 0.6 × 0.5 window side, 0 with lamps off. The sun has no effect.
  - Honest gap: not yet seen in a real interior. That waits on interiors' swap.
- **Sprint FOV fixed** (found 2026-12-0x, above). The director copied only the pose. It now also copies the gameplay lens, so the rig's sprint kick and aim zoom reach the screen. A hand-back from cinematics blends to the live gameplay lens rather than the one at acquire. `tests/cameraDirector.test.ts` covers it.
- **Merged audio 32aab3a4** (voice bank reloads halved). The 20-min CYCLE soak is running.

## U1 step 3: tier selection, title benchmark, Ultra ladder (2026-12-10)
- **Tier selection** (`src/engine/tier.ts`, plan section 2). `?quality=` wins, then Settings > Picture quality (the engine now reads `qualityPreset` at boot), then Automatic:
  - touch: Low;
  - desktop: High, unless every Ultra hard gate passes. The gates: WebGPU, not touch, not a software adapter (SwiftShader/llvmpipe passed every other gate), maxTextureDimension2D ≥ 8192, maxStorageBufferBindingSize ≥ 256 MB, maxColorAttachments ≥ 4, timestamp-query, deviceMemory ≥ 8 where reported.
  - Gates passed: a cached verdict for this adapter + build decides. With none, it starts Ultra and benchmarks on the title: GPU timestamps every 2nd settled title frame, 60 samples, median normalised to 1080p by pixel count. ≤ 11 ms keeps Ultra; 11–14 ms keeps Ultra at 0.77 render scale (plain resolution for now: no temporal upscaler yet); worse steps the live frame to the "High passes" rung and the next start is High. Leaving the title early aborts it (nothing cached). `?tierbench=1` re-runs it.
- **Ultra ladder** (AutoQuality, plan section 6): Ultra puts its own rungs in front: GTAO lite (12 → 6 samples, a uniform), shadow maps 4096 → 2048 (resized in place; mapSize is a uniform and the targets follow it), then High passes (GTAO off, TRAA → FXAA). The shared ladder follows (cadence, shadow distance, bloom, resolution). The cascade count is compiled into every lit shader, so 4 → 3 can't happen in play: a session that last landed at or past the maps rung starts with 3 × 2048. Ultra's remembered levels moved to their own key (`|u1`), since the indices shifted. Rungs for render scale, volumetrics, night shadow lights and SSR join when those passes exist.
- Report: the tier line now says why the tier was picked, the benchmark result and the rung. New `__T74.tier`: name, why, adapter facts, benchmark, rung, per-pass GPU ms. `__T74.quality` stays the tier-name string because harnesses compare it.
- **Verified headless.**
  - WebGL: auto → High, "no WebGPU".
  - SwiftShader WebGPU: auto → High, "software adapter".
  - WebGL `quality=ultra&ultrapost=1`: the High-passes rung switches GTAO off and TRAA to FXAA, and resizes the 4 cascade maps to 2048, with no page errors.
  - **Not verified.** The benchmark itself never finished here: title frames under SwiftShader take seconds, and 18 frames counted in 150 s. The thresholds need the user's GPU.
- Fixed along the way: `CachedCSM.invalidate()` threw on its sparse cache (cascade 0 is never cached). It had no callers yet; the ladder is the first.
- **Warm passes are sliced** (9.3, oversight + PERF: the High arrival pass drew 205 classes in one frame, which on hardware is a frozen card for seconds). Each pass draws its class representatives a few per frame, sized to about 12 ms of CPU per frame (the slice doubles under 12 ms and halves over 24 ms, starting at 4, capped at 64). Then one frame draws all of them, cheap once linked, to catch variants made on second sight. The load mark now reads `warm-<tag> N classes in M slices`. Low title: 41 classes in 4 slices.

## 9.4.2 (2026-12-24)
- **Near people stopped changing places all the time** (crowd's step 1b, 3d05a4610). Only the ten nearest had full bodies, with no margin, and a group about 6 m away swapped the tenth place about once a second. Two minutes with a still player, High, WebGL2, same build: bodies started 131 to 41, shader graphs built 149 to 60. Main-thread script about 60 to 51 ms a frame (medians 59.7 before; 50.8 and 52.1 with it).
- **Unused shader graphs are kept** for the next user (`src/render/keepShaders.ts`, the last 96, `?keepshaders=0`). 48 of the 60 left are still repeats: each person gets a new material with its own nodes. That needs shared materials in characters.
- **One mesh per car** (vehicles 353bc314 through integration's a70061cd): cars upload only what changed.
- **The near street is drawn before the card lifts** (loading 0e402316, `?nearhold=0`), 5 s at most.
- Playtest: the gun and bandages can be used from the wheel and Pockets; he arrives upstairs as the elevator ride ends; he wakes on a sidewalk. Engine added: the elevator stays dark until the floor upstairs is there, 3 s at most.
- The build budget's check per draw has a short cut (`?budgetfast=0`). It was not what made 9.4 slow.
- Tests: 631, 629 pass, 0 fail, 2 TODO. New Game into play on WebGL2 High: 0 errors, nobody missing.
- **Open:** 9.4 is still slower than 9.3.4 on High (about 51 against 40 ms here). (New Game on WebGPU High: into play in about 6 minutes here, 0 errors; run after the push.)

## 9.4.3 (2026-12-24)
- **Area power for M15 and M18** (`src/world/PowerGrid.ts`): `host.power(zone, 'off' | 'dim' | 'on', seconds?)`, zones `m15`, `m18` or a rectangle. Street and park lamps, windows, shop fronts, signs, traffic signals, rooms and the hum go after a second of flicker; headlights, fires and the moon stay. The eyes open by up to a stop and a half over about 15 s. Saved and restored (save section `power`, older saves have the lights on). By hand: `__T74.power.set('m18', 'off')`. Two zones at most at once.
  - Seen on WebGL2, High and Low, Seventh Avenue at 22:30 and a hotel lobby. On WebGPU it compiles and draws without errors, but nobody has looked at a settled dark picture there.
  - **Open:** the hero buildings of exteriors stay lit until they multiply their lights by `ctx.power`. Lit skylines far away and baked lamp light don't know about it either.
- **Cars no longer blink out as they come near.** The detailed double took a passing car's place after a set number of frames, whether or not the build budget had let it be built: a shadow without a car until its turn came, 20 frames and more here. It now waits until it has been drawn whole (`staged` in buildBudget.ts). A checker had reported cars missing on 9.4.2 and engine put it down to the checker: that was wrong.
- **Two patches of the 15x series** (4ea8d3b67): shop plugs upload only when they change (0001), seven savings in game logic (0004, fitted to the crowd's new near ring). 0002 waits for its pictures, 0003 (replay, off by default) for 0002.
- Tests: 652, 650 pass, 0 fail, 2 TODO.

## 9.4.4 (2026-12-24): the light step, behind `?look=hdr`
- **Day:** sun half as strong again, exposure at high sun 1.8 times as wide, deep shade lifted before the tone curve (0.7, knee 0.03), contrast 1.1, saturation 1.25. **Bloom 0.05**, only what the eye itself scatters. Mercury lamps in their true color.
- The film's passes (grade, grain, vignette, halation) are not built at all in this look. Glow is one chain for bloom and halation (`src/render/glow.ts`).
- Switches for boards: `?noon= ?lift= ?sun= ?contrast=`.
- Pictures: `shots/hdr_light_day.jpg` (13:00, High, WebGL2; film left, HDR right). Honest: the film look at 1 PM reads as dusk; the HDR one as day. Fronts in full shade under a dark cornice are still near black.
- **Film stays the default** until the look critic picks. **Open:** no good night picture (a bus stood in front of the camera), WebGPU not looked at, eye adaptation and the critic's `true-color.patch` need the baked light and weather's haze from the integration branch.
- Tests: 656, 654 pass, 0 fail, 2 TODO.

## 9.4.5 (2026-12-24)
- **The city has an end** (`src/engine/cityEdge.ts`, `?edge=0` off). Until now a car driven north fell for ever past the last street, and a man on foot sank and was put back over and over. At the line on the map the lead says it is not his part of town; 45 m on (`EDGE.RESET`) the picture cuts and he stands just inside, facing back. A car comes along, whole, engine running, on the nearest lane that does not lead out again. The line itself is still `PLAYABLE_CORE` in `shared/bounds.ts`, one number a side.
- **A net under cars**, anywhere: more than 5 m under the street, the player's car goes back to where it last stood well; a job's car too; any other is removed.
- **The start** (loading, 93721177d): about 25 MB before first control; the gate waits for new fronts that still show their plain shell; a jump across town is black till the street is drawn. The cars no longer fetch six maps twice.
- **The newspaper** on the pause menu is narrative's page for the week, with yesterday's number, the one bets are paid by. Its slip takes a bet. "Drop it" works; a gun can be picked up again, without its rounds and in a new condition (gameplay's rule for guns on the ground).
- **Plain stoops** no longer stand in front of new fronts.
- **Open:** the things that visibly close the streets (barricades, a trench, the film shoot) are still to be built by exteriors and streets. The three lines he says are engine's; narrative may replace them (`EDGE_WORDS`), and nobody speaks them yet. Businesses, the car lot, tickets and home upgrades still answer "Not in the game yet".
- **Checked:** 734 tests, 732 pass, 0 fail, 2 known TODO; type check and build. In the browser (Low, WebGL2) the edge on all four sides on foot and at 45 m/s by car, and a car dropped 9 m through the street. North and south with traffic, west and east by car without it (with it the car, driven blind, met another and the driver died first). **Not looked at yet:** WebGPU, High, New Game on this build, and the newspaper, the bet and Drop it on the screen.

## 9.4.9 (2026-12-25): Ultra on WebGPU near shops; fronts without a house; one camera

- **Black picture on Ultra, fixed** (`src/render/shaderOutputs.ts`). When a tile unloads, three built the shader of every mesh that never had one, only to list what to release. Those builds run outside any pass and had one output for the main pass's two targets, but were kept under its key. Now nothing is built only to be thrown away, and every new shader is compared with its pass: `__T74.shaderOutputs.wrong` must stay empty. Measured on integration's tree (7e2461348 plus this), WebGPU Ultra, 13:00: shops, Broadway at W 29th and the Flatiron, 0 errors each; at the shops 670 errors and a black picture before.
- **A front whose house has left the city data stays out**, with one line in the log (`src/world/goneFronts.ts`, list written by `houseIds.ts` with `data:shapes` and `data:graft`). On integration's fronts: none left out with its own city data, 35 parts with 9.4.7's, all Tenderloin's.
- **What 9.4.7 changed, by area:** `tools/pipeline/massing/CHANGES_9.4.7.md`; for the next batch `npx tsx tools/pipeline/massing/diff.ts <before> <after>`.
- **One camera on foot:** mission play's look over a car that hides him (`src/camera/overCars.ts`), together with the arm that stops short of buses.
- **Tests:** 770, 768 pass, 0 fail, 2 known TODO. **Not checked:** the fix on Low, Medium and High in integration's tree, night, rain; frame time.

## 9.5.1 (2026-12-25): the street vendors' carts, no empty picture on a resize, a fairer wait for the street

- **Carts:** hot dog, pretzel, ices, nut and coffee carts, newsstands, flower and fruit stands, shoeshine boxes and peddlers' cases stand on the street (`src/engine/vendorCarts.ts` runs vehicles' `VendorProps`; `?carts=0` off). Before, their owners sold from thin air. They exist near the player only (High 110 m), one new one a frame, never over ground that isn't solid yet. Hit by a car or a man running, a cart spills its goods.
  - **Not right yet:** a cart knocked over on foot spills but stays upright (vehicles owns the tipping). A hot dog cart costs 21 draws, a flower stand up to 9. The keeper of a newsstand stands in front of it, not inside. The hot dog cart's steam is a thick white column.
- **Empty picture:** setting a canvas's size empties it, and the browser's size observer reports after the drawing and before the picture is shown. All size changes now wait for the start of the next frame, and such a frame is always drawn, also behind a pause. This fits playtest's one empty picture on High; that it was the cause is not proven.
- **The wait for the near street** never gives up before 12 pictures (60 s at the very most). For 60 pictures after giving up, builds get half of each picture's time instead of 15 %.
- **Openings in the ground** past a chunk's edge count for a room's floor laid across it (interiors' patch, Grand Central's ticket offices).

## Next map batch (from 2026-12-30)

- Greeley Square's south end: the two brick houses 3821 and 3875 are gone; an open subway stair stands at (-311.3, -757.6) as in a slide of 1965 (research 1, grade C). `src/world/subwayStairs.ts` is now the one list of stairs for the holes in the ground, the base under them, the colliders, the kept-clear circles and the city data. The stair's thin roof comes with exteriors 2's 416ec6c19; without it a plain stair is drawn.
- 410 Eighth Avenue (1454): 15.7 m, four floors with two tall ones (research 2, an estimate from a photograph of the 1980s; was 12.2 m).
- Heights corrected after research 1 and 2: 18 W 23rd 20.6 m, 41 E 21st 26.4, 220 W 28th 46.6, 295 Fifth 70.7, 180 Madison as measured, 485 Seventh 54, 214 W 39th 49.7 (map's, open). They had been lowered by owners' figures in filings that were wrong, or although the city measured before the storey was added. `asked.json` "hold" now works for single heights too.
- Broadway, west side, W 29th to W 30th (mission 1's way): three houses of 3, 9 and 4 floors instead of one invented block; borders good to 3 m. 4-6 W 40th (900123) new, its size an estimate; the Knox Building's outline runs into it.
- By the photographs (research 2, exteriors 5 and 7): gone are 453 and 351 (W 37th, parking lots), 1083 (142-146 W 23rd, parking lot, grade C), 920173 (137-153 W 23rd, opened 1980), 1023 and 2811 (Ninth at W 30th and W 31st, houses of later years) and 160 (401-409 W 22nd, 1999). What the ground looked like in summer 1974 is a guess for the last five. Lower: 521, 1122, 3424, 1975, 3548. Two houses each in place of 156 (3 and 5 W 36th) and 248 (66 to 70 W 38th), heights by their floors.
- Refused pipelines, shown in the full game (High, WebGPU, `tools/dev/refusedInGame.ts`, shots/refused_pipeline_van.png): a coffee van's signs broken on purpose; its lit hatch is black in the second picture and back in the third ("built anew for 2 objects"). Rows above and below differ in the third picture because fronts finished loading in between.
- Merged fronts' vertices leave the page once uploaded: 322 to 354 MB less in arrays (docs/patches/front_memory_nextkit.md; a patch for integration, this branch still has groups per building).
- Chelsea, by research 2's records and exteriors 7: gone are 2409/920166 and 2408 (gas station at Seventh and W 26th), and 323, 3919, 334, 3915, 595, 596, 2056 and 4014, parking lots in photographs of the 1980s (grade C; whether already in summer 1974 is not shown). Two lofts (920107, 920108) in place of 240. 4015 is three row houses, the lot beside them open. Heights by the floors: 187, 2149, 4016, 4037. Left as they are: 4013 (no record), 438 (the seminary's range is about 14 m, only its tower high; the tower's place is not known here).
- New: 940064, the small white store on the northwest corner of Fifth and W 37th (photograph of about 1940; standing in 1974, size and year assumed; exteriors 6).
- Greeley Square's south end is paved round the newsstand and the stair (`PAVED` in build.ts), the bench before the counter is gone.
- `graft.ts` now merges a tile house by house (houses with their shadows, doors, walls); only the same house changed on both sides stops it. Before, a house gone in the public sources and one taken out by us in the same tile did.
- `graft.ts` merges wall shadows also when the other tree has houses of its own in the tile.
- A modelled front and the plain house it replaces are no longer drawn in the same picture (look critic). `tools/dev/swapWatch.ts` counts it in the running game (join tree, Low, WebGL2, five jumps): before 148 times in 5 pictures, after none, and no part once drawn went missing. Known rest: a front over two blocks, one of them outside the full-detail radius (350 m on Low) or still loading, has its plain part standing behind it.
- Not looked at in the game yet: the new stair and the changed houses.

## 9.5.2 (2026-12-30): a trip across town on High and Ultra; shop boards with the rooms' names
- **Trip** (W 23rd, Greeley Square, Broadway & 38th, Times Square & 44th, back) on the joined game, WebGPU: High at noon, Ultra at noon, Ultra at 22:30 in rain. All 15 stops settled, 0 graphics errors, nothing lost. Pictures: `shots/v095/board_*.jpg`. A software card, so it proves no frame times.
- **Memory** stays level from stop to stop (page 3.0 to 5.2 GB, graphics process up to 8.6 GB on Ultra, on the software card). The High run the kernel killed earlier had the tests running beside it.
- **New game:** near fronts at control 16 of 16 on Ultra (1 of 15 on c96fa64fc) and 16 of 16 on High; the first picture seen has 6 of 6 on both.
- **Open:** on High at New game WebGPU refused `veh-shared-signs` (a buffer where the layout has a sampler): lettering and plates of near cars not drawn there. Once in one run; not on Ultra, not on the trips. Dry ground under an awning in rain has too hard an edge.
- **Map:** 511 to 517 Ninth three floors, 11.5 m (were 22 and 15 m); outlines not proven, still one per pair.
- **Map, twelve more by their photographs** (exteriors 5 and 7, heights estimated): 319 W 35th 17.5 m (was 76), 333 W 38th, 592 Eighth, 314 to 318 W 36th, 502-504 Ninth (one story), 258-278 Eighth (8.2 m, was up to 50), 204 and 350-352 W 23rd.
- **Mended:** 9.5.1 had lost the three houses beside the Kress store on Fifth and put the 122 m tower of today back: the combined list was built from research's newer file, where they have other numbers. A test now holds every house taken on request.
- **Shop boards** take the name from interiors' `shopfronts.json` when it is there.

## 9.5.1 (2026-12-30): records of the last days; every frame has a picture
- **Empty picture in play:** auto-quality's "no glow" step rebuilt the post passes in play and they waited in the link queue. A full-screen pass never waits now, and the glow switches without a rebuild (loading's fix, 8c61db540). Proof: loading 8 starts on High, 0 empty frames; here on the joined game 6 more, 0 empty (`tools/load/emptyFrame.ts`).
- **A link counts as given up** only after 15 s and 40 pictures: slow machines gave up fronts that were still linking.
- **Map:** 439 Seventh, 738 Eighth, 523-529 Eighth (fills its front now), 412 Eighth (5 floors) and 334 Ninth (1 floor) by the records, the last two estimated. 2815 (E 22nd St), 3461 and 3462 are gone: open ground in 1974. 2814 stays. New wall colors where the records changed.
- **Not taken:** 1023 and 2811 on Ninth, empty in the 1980s but unproven for 1974; new numbers for the houses beside the Kress store, which exteriors draw under the old ones.
- **`tools/pipeline/massing/keepMine.ts`:** the public map sources drift, so a build today moves 20 tiles nobody touched. This keeps only one's own change. `data:graft` now joins a tile's houses one by one when both sides changed some.
- **Checked:** 779 tests, 777 pass, 0 fail, 2 known TODO. **Not looked at:** the changed houses in the game.

## 9.5.0 (2026-12-25): real walls, third batch of houses

- **1,502 recorded houses wear their real walls** (`src/shared/wallKinds.ts`, `tools/pipeline/massing/walls.ts`): 505 tan, 272 brown and 177 red brick, 204 pale and 159 gray stone, 92 with ribbon windows, 61 glass curtain walls, 32 white or gray brick; 208 with a pale stone base. From research's list of wall families, only its sure ones. Before, a plain house took its color from its style alone. `npm run data:walls` fills any tree's tiles.
- **Third batch of shapes:** list in `tools/pipeline/massing/CHANGES_BATCH3.md`. 268 stays although it was an open yard: a story room (the carriers' garage) is in it.
- **Looked at** on integration's tree (044040817), High, WebGL2, 13:00, six places before and after. The glass tower was too black there; its panes mirror about a fifth now, **not yet looked at again**. WebGPU, night and frame time not checked.
- **Tests:** 774, 772 pass, 0 fail, 2 known TODO.

## 9.4.8 (2026-12-25): what one owns; fronts with their own collision; first view past the pillar

- **Owning things works.** Businesses, home improvements, the two car dealers, one's cars, summonses, the pound and the record page show gameplay's real books (`src/engine/OwnersBook.ts`). Dealers: Galloway at W 25th and Ninth, Park Lane Motors at Madison and E 39th, 9 to 21 h, on foot, "Go in".
- **A bought car has a body:** it waits at the curb by the dealer, stays where it is left, and carries the plate from the papers. In the pound or a garage it is off the street.
- **Tills are paid out** at the week's end. Before, a business filled its till and nobody ever got the money.
- **Fronts' collision** (`src/world/frontSolids.ts`): the Post Office steps and columns, the arcade under 1411 Broadway, flagpoles, the lot on W 37th. Each counts only when its front is in the build, so none does here yet; they start with the Herald and Garment fronts.
- **First view of the game** (playtest): with a post at the edge and no room to turn, the camera comes nearer.
- **Shared frame values** (15X): clock, sun, night, wind and blackout are written once per pass instead of into every object's buffer. The skin's eye and catch lights stay as they were: they are set while a pass is drawn and would have come a picture late.
- **Checked:** 759 tests, 757 pass, 0 fail, 2 known TODO. New Game on High through the opening into play, WebGL2 and WebGPU, 0 graphics errors. A car bought, driven, left and found again in the running game (Low, WebGL2): `shots/9.4.8/`.
- **Open:** private sellers in the paper (no way to call them yet), the limousine (no body), the weekly trouble as a choice (gameplay settles it by itself), achievements (none written), last weeks' takings (not recorded). Frame time not measured.

## 9.4.7 (2026-12-25): second batch of 1974 houses, the lens stays out of buses, the buildings go into any tree

- **Houses:** the newest research (both streams) and what the exteriors chats asked for (`tools/pipeline/massing/asked.json`). Since 9.4.4 in all: 92 gone, 185 new, 60 redrawn, 38 with a new height; 118 groups wait. Holy Innocents on W 37th is a 25 m church again: 9.4.6 had it at 8 m, a mistake in the research file. All changed ids: `tools/pipeline/massing/CHANGES.md`.
- **Waiting for a yes:** 416, 3845, 3846 (exteriors 4), 61, 2598 (exteriors 2): their fronts stand on these.
- **`npm run data:graft -- <commit>`** puts only the buildings into a tree where others changed the same city files. Tried on integration: 34 tiles, no part changed twice.
- **Camera on foot:** traffic and parked cars are drawn without a collider, so the lens stood inside buses and vans. They are boxes for the arm now (`src/engine/lensCars.ts`), and it begins to come in 0.7 s before a moving one is there. Ordinary cars pass under it. `?lenscars=0`: as before.
- **Checked:** 749 tests, 747 pass, 0 fail, 2 known TODO. Collision and far version against the new height at every changed house (764 tops, within 0.5 m). Camera in the running game, Low, WebGL2, beside large vehicles: inside one in 286 of 480 samples before, in 0 of 480 after. Eight places from the sidewalk: `shots/9.4.7/`.
- **New Game** on High into play, WebGL2 and WebGPU: 0 graphics errors. **Not checked:** frame time, the open plaza beside the Garden.
- **Open:** fronts drawn on houses that are gone are not skipped; their owners regenerate them (Tenderloin, Herald).

## 9.4.6 (2026-12-25)
- **The buildings of 1974.** What the two research chats found goes into the city in one step: `npx tsx tools/pipeline/massing/research.ts [madison|chelsea|all]`, then `npm run data:shapes` (city data, rooms, room cuts). 117 new houses, 59 redrawn, 54 gone, 28 lower. Every changed id, and every group that waits and why, is in `tools/pipeline/massing/CHANGES.md`. New research: copy its files into `massing/research/east|west` and run both commands.
- **Exteriors' own shapes** for Herald Square, 42nd Street, the Garment District and the Tenderloin come with it. W 41st Street is open past the bus terminal, with the low row on Eighth Avenue; the Royal Cafeteria moved with its corner.
- **What it refuses:** half a group, an uncertain height or outline, a house exteriors have shaped, one with a story room, one that would stand on a place of the story. `tests/cityShapes.test.ts` checks the result: no lane, sidewalk path, door or story place in a wall, no house in another.
- **Waiting on others:** the Hotel Pennsylvania's shape (4138; interiors' heraldFronts.ts has the ballroom's new door) and 132 W 28th St (920024: mission 10's last scene is played on its lot).
- **Rooms:** 101 generated rooms are gone with their houses and 81 whose door lost its wall. New houses have a closed door and no rooms yet; interiors can index them.
- `PowerGrid.cuts()`: the zones without full power, for baked light.
- **Checked:** 741 tests, 739 pass, 0 fail, 2 known TODO; type check; build. New Game on High, WebGL2, through the opening into play, no errors (built before `cuts()` was added, which nothing calls yet). Six places looked at from the air, before and after: `shots/9.4.6/`. **Not looked at:** the new houses from the sidewalk, WebGPU, frame time.

### 31 Dec: rooms behind plain shop glass, bare lots, a frame error at the start
- **Shop glass** (`src/render/PlugMaterial.ts`): until a shop's real room was streamed in (about 30 m), its display window was a flat dark card, by day a brown veil. Above Low it now shows interiors' stocked shop room by the unit's kind, the same one exteriors use; the scene's sky reflection is kept off the pane. Doors, alcoves and Low as before. Time per picture (High, software card, W 37th St): panes on against off 1425 / 1412 ms in the last of three pairs, inside the scatter. Critique: the display in the glass (boxes, cans) isn't in the real room that takes over at 30 m, so a watchful eye sees the goods go; the doors are still blank dark leaves.
- **Bare lots**: where a house was taken out because the place was a parking lot, a gas station's ground or empty, the ground was paved like sidewalk. `"lot": true` in `asked.json` lays the lot surface (18 houses, 10 tiles). `graft.ts` merges ground polygon by polygon. Critique: the lots are empty, with no cars, fence or attendant's hut.
- **Looked at in the game** (Medium, noon): W 37th, W 36th, W 23rd, W 26th at Seventh, W 21st, Ninth at 22nd and 30th, Fifth and W 37th, Greeley Square with its stair, Broadway at 29th, W 40th: houses stand right, no holes or overlaps seen.
- **Frame error at the start**: mission points went to traffic before it had loaded ("reading keepClear"); now waits for it.
- Tool: `tools/dev/lookAt.ts` (pictures of places by plan coordinates, day or night, WebGL2 or WebGPU). Pictures: `shots/shop_rooms_lots.png`.
- **WebGPU** (High): the first version drew fine dots over the goods. The pane's seed came interpolated, its last bits differ from pixel to pixel, and `shopRoomNode`'s hashes turn that into noise; a flat varying cures it (`shots/shop_rooms_webgpu.png`, before above, after below). Exteriors' shops take their seed from an interpolated vertex color and may have the same fault: told them, not checked. The two backends pick different goods for the same pane (their sin() differs), which harms nothing.

### 31 Dec: map step, research 2's newest houses west of Sixth
- **Gone:** 3948, 4060, 4062-4066, 3810. **New:** 920023, 920042, 920043, 920230-920232, 920234, 920235. **Redrawn:** 1599 (convent, 19 m, with a low building 940065 of 3.7 m), 2742 (parking deck, 21.3 m, out to the sidewalk). Research files can carry `carParks`: what they replace goes, and the ground stays as a bare lot.
- **Doors:** a door is only put where the spot before it is open. 8 other doors that faced a wall moved, 14 went.
- **Held:** 920233 (134 W 28th) stands on two places of M10's film; it waits until that film has moved. The gate line and steps of the church on W 30th are not built.
- **Checked:** full suite 818 tests, 816 pass, 0 fail, 2 known TODO; nine views at noon on Medium: no holes, no overlaps. **Not seen clearly:** the car parks themselves and the convent (cars or the angle in the way).
- Start-up: loading's one line of programs, most wanted first (9cf7b26df), is joined with the cure for refused pipelines (4d2b88b05).

### 31 Dec: a street without power stays darker than a lit one (M15)
- **Cause:** the exposure opened by up to 1.5 stops when the lamps went out. Gone here (`PowerGrid.adapted` with it). In integration's tree the same line goes; `adapted` stays there, because it holds the baked light's night eye back (docs/patches/m15_exposure_nextkit.patch, made on e7e3ecf63).
- **Measured** at 4 AM, Eighth Avenue and W 30th, WebGL2, brightness of the picture 0 to 255, lamps on / out, on e7e3ecf63 with the patch: Low 47.9 / 35.4, Medium 44.6 / 34.5, High 46.0 / 36.6; exposure the same in each pair. Picture: shots/blackout_exposure.png (Low, Medium, High from the top).
- **Before,** on mission play 2's tree (67ff602c2): 56.0 / 46.9, 70.4 / 66.6, 90.0 / 83.3: hardly darker, the look of an overcast day.
- **Tool:** tools/dev/powerStreets.ts takes the pair on each setting and fails when the dark one is brighter. Test in tests/powerGrid.test.ts.
- **Not looked at:** the faces in M15's dock film (mission play 2 has the scene), WebGPU, Ultra.
