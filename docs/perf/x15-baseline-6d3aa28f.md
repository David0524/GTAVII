# 15× program: baseline, breakdown, plan and budgets (6d3aa28f)

**Read this first.**
- This container has no GPU. Every number is from Chromium with SwiftShader, at 640×360.
- "GPU" here means the GPU process's CPU time: SwiftShader rasterizes on the CPU. It is a proxy for GPU cost, not GPU ms, and its mix of vertex, fragment and CPU work differs from real hardware.
- The 15× multiplier has to be signed off on real hardware: desktop and iPhone `?bench=1&hud=1&gpu=1` at the same views (oversight is asking the user).
- What transfers from here: relative cost between builds and between systems, draw and pass counts, triangles, heap, long tasks and download size.

Method:
- `tools/perf/x15.ts`, one tier per run.
- Fixed, seeded views with the clock frozen:
  - Madison Sq. start at 13:00 / 20:00 / 23:00;
  - a drive at throttle;
  - the densest Herald Sq. crowd cell;
  - the 184 5th Ave diner.
- Per view, 8 s windows recording:
  - CPU ms per frame for every Chromium thread, grouped (from /proc);
  - GL draws and framebuffer binds (render passes) per frame;
  - renderer.info triangles;
  - JS heap and GC pauses;
  - GL texture and buffer bytes.
- Per run: first-playable time and boot bytes.
- Breakdown: one boot per tier with one system switched off (`?shadows=0`, `?post=0`, `?sound=0`, `?sim=0`, `?pbr=0`, `?props=0`, `?heroes=0`, `?lampspots=0`), compared at the night view.
- Tables: `tools/perf/x15report.ts`, full output in runs/x15-6d3a/report-generated.md.

**Limit found while running it:**
- An 8 s window holds about 23 frames on Low but only 2–4 on High and Ultra, where SwiftShader frames take 2–5 s. High and Ultra per-frame numbers therefore swing by up to 2×.
- Their boot variants also ran hours after the tier baselines, across two container restarts.
- So for High and Ultra only the large effects (sim off, shadows off) are reliable. The breakdown below is ranked from Low and Medium.
- The engine's own `?bench=1` subtractive bench timed out on every tier except Low: its windows are game-time based, which takes about an hour per tier at these frame times.

## 1. Baseline (6d3aa28f)

Total CPU ms per frame, all threads (the 15× metric's proxy), at the steady night view and in play:

| tier | night: frame p50 ms / total CPU ms per frame | GPU proxy share | draws / passes / triangles per frame (night) | crowd · drive · diner total ms |
|---|---|---|---|---|
| Ultra | 4283 / **4795** | 64% | 2499 / 76 / 22.4 M | 3622 · 3600 · – |
| High | 2100 / **2495** | 69% | 1277 / 59 / 11.0 M | 2108 · 2403 · 2080 |
| Medium | 1183 / **1581** | 66% | 980 / 33 / 6.5 M | 1645 · 2786 · 1510 |
| Low (iPhone tier) | 350 / **440** | 66% | 444 / 5 / 2.0 M | 342 · 383 · 352 |

| tier | idle CPU (% of one core, all processes, standing still) | first playable | boot download | heap after GC | GL textures / buffers (SwiftShader bytes) |
|---|---|---|---|---|---|
| Ultra | 118% | 118 s | 134 MB / 665 requests | – | 2265 / 260 MB |
| High | 145% | 66 s | 131 MB / 642 | 868 MB | 1836 / 191 MB |
| Medium | 222% | 44 s | 93 MB / 642 | 704 MB | 981 / 174 MB |
| Low | 145% | 31 s | 29 MB / 467 | 303 MB | 166 / 121 MB |

- Full download (dist, no source maps): **394 MB**, of which KTX2 227 MB, bin 44 MB, WebP 37 MB, JPEG 36 MB, JS 20 MB.
- The **audio threads take 30–55% of one core at every tier, standing still included.** That's a fixed cost per second, not per frame.
- The renderer's main thread (the game loop) is only 20–110 ms of the per-frame total. The GPU proxy dominates on every tier.

## 2. Breakdown (ranked; Low and Medium boot variants at the night view)

Saving in total CPU ms per frame when the system is switched off; frame p50 in brackets.

| rank | system (owner) | Low | Medium | High (large effects only) | note |
|---|---|---|---|---|---|
| 1 | **actors: crowd + traffic + parked + sim** (`?sim=0`; characters, vehicles, sim) | **−41%** (350 → 233) | **−54%** (1183 → 667) | −66% (2100 → 750) | Upper bound: it removes their drawing as well as the sim. The sim's own CPU is small (FrameProfile 'sim' 2.6–7 ms; sim's own headless figure is 0.19–0.42 ms per frame). Most of this is drawing peds and cars. |
| 2 | **shadows** (`?shadows=0`; engine) | 0 (no shadows on Low) | **−38%** (1183 → 817) | −22% total, p50 2100 → 1267 | CSM cascades: High uses 59 passes per frame, Ultra 76 (Low uses 5). |
| 3 | **audio** (`?sound=0`; audio) | **−21%** | **−18%** | (unreliable) | About 0.3–0.55 of a core continuously; in-loop 'audio' section 1.7–10.6 ms. |
| 4 | **PBR facades** (`?pbr=0`; engine) | −11% | −7% | (unreliable) | Facade material, 6 extra array fetches per wall pixel. |
| 5 | **street-lamp spot lights** (`?lampspots=0`; engine) | −7% | −5% | – | |
| 6 | **hero buildings** (`?heroes=0`; exteriors) | −5% | −7% | – | |
| 7 | **props** (`?props=0`; engine and exteriors) | 0 | −6% | – | |
| – | post stack (`?post=0`; engine) | +4% (noise) | 0 | (unreliable) | Within noise on Low and Medium. On High/Ultra the GTAO/TRAA cost needs real-GPU timestamps. |
| – | UI/HUD (UI) | – | – | – | input+ui is about 0.8–0.9 ms per frame. UI's own rig: DOM mutations 360 → 70 per second after 94d9e7af. |

Game-loop sections (FrameProfile, ms per frame, day view): render submit dominates (Low 10.8, High 81.9, Medium 253.7, Ultra 291.4). Then audio 1.7–10.6, sim 2.6–7.4, crowd/bodies 1.0–7.4. Everything else is under 3 ms.

## 3. Levers that keep quality, ranked by expected saving

| lever | targets | expected saving (from the breakdown) | owner |
|---|---|---|---|
| **Actor LOD**: crowd impostors or vertex-animation textures beyond ~30 m, animation LOD (reduced update rate for distant peds), instanced traffic LOD1/LOD2, parked cars as merged static batches | rank 1 (41–54%) | up to ~2× on its own (~half of the actor cost) | characters, vehicles |
| **Baked GI plus cached static shadows**: static-world shadows baked or cached, cascades cut to 2 on High/Medium, SSGI/AO removed where the bake covers it | rank 2 (38% on Medium, about 40% p50 on High) | 1.3–1.6× on Medium and High | engine |
| **Render passes and draw calls**: 59–76 passes → ≤ 15; 1000–2500 draws → ≤ 400 via merged static chunks, HLOD for buildings past LOD1, GPU frustum and occlusion culling | the GPU proxy (66–69%) | 1.5–2× on High and Ultra | engine, exteriors |
| **Audio**: suspend the worklet when nothing plays, lower rates for distant ambience, process in larger blocks | rank 3 (18–21% of CPU) | 1.2× CPU, plus idle power | audio |
| **Render on demand** when the camera and world are still (menus, photo, pause) | idle CPU 118–222% | idle power only | engine, UI |
| **Shader variant pruning and cheaper BRDFs** where they look identical (e.g. vehicles' `?vehphys=std`/`fake`: link 17 → 8 s) | first-sight cost, fragment cost | hitches; small steady-state gain | vehicles, characters, engine |
| **Half-resolution effects with good upsampling** (bloom, AO, volumetrics) | post passes on High/Ultra | needs real-GPU timestamps | engine |
| **KTX2 everywhere, mips sized per tier, meshopt geometry** | download (394 MB), texture memory (9.4: Low ×2.3) | memory and download, not ms | exteriors, interiors, characters, vehicles |
| **Zero per-frame allocations** (sim boxed doubles 64 KB per frame, vehicles' per-frame arrays) | GC (20–500 ms per 8 s window) | hitches | sim, vehicles, engine |

## 4. Phased plan (multipliers are estimates from SwiftShader shares; real-GPU figures replace them)

| phase | contents | expected total-frame multiplier (cumulative) |
|---|---|---|
| 1 | actor LOD (impostors/VAT, anim LOD, traffic and parked batching) + cached static shadows with 2 cascades + audio suspend | **~3×** |
| 2 | baked GI replacing real-time GI/AO; HLOD and merged static chunks (draws ≤ 400, passes ≤ 15); GPU culling; render on demand | **~6×** |
| 3 | half-res effects with upsampling where indistinguishable; shader variant pruning; per-tier texture and mesh budgets (KTX2, meshopt); zero per-frame allocations | **~10–15×** |

Every lever lands with an A/B board at fixed cameras: `tools/perf/abshots.ts` plus `abboard.py`. The pass bar is mean ΔE00 < 1, p99 16 px block < 5, and no block above the A-vs-A noise floor + 5. abshots waits for `links.pending() == 0` before each shot (async-links heads skip unlinked draws).

## 5. Budgets: 1/15 of the baseline, per stream

Units are the SwiftShader proxy (total CPU ms per frame at the night view). Each stream's share follows its measured weight in the breakdown.

| tier | baseline | 15× target |
|---|---|---|
| Ultra | 4795 | 320 |
| High | 2495 | 166 |
| Medium | 1581 | 105 |
| Low | 440 | 29 |

| stream | share of the target | Low budget | High budget | top three levers |
|---|---|---|---|---|
| engine (world render, shadows, GI, post, passes) | 40% | 12 | 66 | cached/baked shadows with 2 cascades; HLOD and merged chunks (passes ≤ 15, draws ≤ 400); render on demand |
| characters (crowd, cast, skinning) | 18% | 5 | 30 | crowd impostors/VAT beyond 30 m; animation LOD; zero-alloc skinning updates |
| vehicles (traffic, parked, heroes) | 12% | 3.5 | 20 | traffic LOD instancing; parked cars as static batches; Standard/fake-lacquer on Medium (`?vehphys`) |
| exteriors (heroes, props, signs) | 8% | 2.3 | 13 | hero LOD/HLOD; KTX2 atlases (b490613f); props merged per chunk |
| vegetation | 5% | 1.5 | 8 | impostor clusters on Low (their table: +1% Low / +5% High net); proxy shadows; canopy LOD |
| audio | 5% | 1.5 | 8 | suspend when silent; ambience rate LOD; larger blocks |
| sim | 4% | 1.2 | 7 | run in the worker (main thread 0.42 → 0.025 ms); zero allocations; off-screen tick LOD |
| interiors | 4% | 1.2 | 7 | build off the main thread; capped atlases (c91354de); portal culling |
| UI | 2% | 0.6 | 3 | minimap 15 Hz (done); static cine grain on phones; no layout reads per frame |
| gameplay | 2% | 0.6 | 3 | no per-frame allocations; event-driven checks |

Memory budgets (secondary):
- Low JS heap after GC ≤ 300 MB.
- Low texture GPU bytes ≤ live + 25% (about 97 MB estimated compressed).
- High heap after GC ≤ 750 MB.
- Download ≤ 200 MB for the first playable area.

## 6. Automated gate

- `npm run perf` (tools/perf/check.ts) already fails on new long tasks and on a worst frame over budget on the fixed route.
- Planned additions, all with the same rule (fail on more than 10% over the last accepted head on the same rig, two runs each):
  - x15 total CPU per frame at the night view;
  - passes and draws per frame;
  - Low texture count and estimated bytes;
  - heap after GC.
EOF
echo done