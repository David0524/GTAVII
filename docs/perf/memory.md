# Memory: Low tier (iPhone proxy) at engine 6dc224ab

Perf stream, 2026-12-10. Oversight's P0: the Low JS heap peaked at 662 MB on the fixed route. That's an iPhone jetsam risk, against a budget of ≤ 400 MB (see BUDGETS.md, Memory).

## Method

- **Runs:** `npx tsx tools/perf/run.ts --quality=low --heap`, twice on the same `6dc224ab` build (unminified, so constructor names are the source class names). Raw outputs: `docs/perf/runs/6dc224ab-low-heap*/`.
- **End of route (after crowd), after a forced GC:** `performance.memory`, plus a heap snapshot of the main isolate.
- **Snapshot attribution (`tools/perf/heap.ts`):** it builds the dominator tree, then charges every byte to the nearest dominating owner. An owner is a class declared in `src/` (mapped to its file and stream), or a named three.js scene subtree. ArrayBuffers that are still unclaimed are grouped by their retainer path.
- **Allocation sampling (`tools/perf/alloc.ts`):** the CDP sampling heap profiler, including objects already collected by minor and major GC. It runs from the first play phase to the end of the route (dialogue → crowd), and is grouped by the nearest `src/` frame.
- **Not measured:** worker isolates (chunk, interiors, crowd build, bake and hero workers). `performance.memory` doesn't exist in workers, and Playwright can't attach CDP to them. On the phone they count toward the same tab.

## The numbers

| | run 1 | run 2 |
|---|---|---|
| `performance.memory` used, peak during play (crowd) | 662 MB | — |
| `performance.memory` used, end of route after forced GC | 356 MB | 445 MB |
| CDP `JSHeapUsedSize` (V8 heap only, no ArrayBuffer stores) | 83 MB | 86 MB |
| snapshot reachable / of which ArrayBuffer backing stores | 411 / 300 MB | 498 / 383 MB |
| allocated during play (sampled, incl. collected) | — | **5.6 GB** in ~4 min of route |

Two conclusions:

1. **What stays alive is mostly ArrayBuffer stores** (geometry, morph targets, textures held on the CPU, physics WASM memory). The V8 heap itself is about 85 MB.
2. **About half of the 662 MB peak is garbage waiting for GC.** The peak is driven by allocation churn: 5.6 GB in one route.

Both have to come down to reach 400 MB.

## Top 5 memory sources, with owners

| # | owner | what | retained after GC | churn during play | evidence (file:function) |
|---|---|---|---|---|---|
| 1 | **gameplay** | `BoxWorld.ray` → `slabs` allocates arrays and closures per box per ray; called from `aimTargets` ~4× a frame | ~1 MB | **2.57 GB `slabs`** + 116 MB `ray` + 54 MB `aimTargets` + 81 MB `pos`/`yaw` (`index.ts:1116`) + 41 MB `nearestDoor` (`:395`): **51% of all allocation** | `src/gameplay/core/boxworld.ts:57`, `:21`; `src/gameplay/index.ts:2834` |
| 2 | **engine** | world chunk geometry kept on the CPU after upload; Rapier WASM memory; JS copies of trimesh arrays; interleaved vertex-buffer copies; mission place resolution every frame | **≈ 95–110 MB**: `scene · world/chunk#` 28–39 MB; Rapier `WebAssembly.Memory` 35–39 MB; trimesh `vertices`/`indices` under `Physics.colliders` 5–9 MB; `RenderObject.vertexBuffers` interleaved copies 11–16 MB; Storefronts 2.5, World 2.1 | **770 MB `places.cross`** (`MissionRuntime.update` → `where` → `resolve` → `intersection`, every frame); 250 MB `PostFX.render`; 166 MB `Physics.update` | `src/mission/places.ts:72`, `src/mission/MissionRuntime.ts:193/237`; `src/render/PostFX.ts:169`; `src/physics/Physics.ts:49/87`; `src/render/vertexBuffers.ts` |
| 3 | **vehicles** | damage-morph targets (4 zones × position + normal) baked into every traffic and parked car, plus the morph textures three builds from them | **≈ 37–40 MB**: `BufferGeometry.morphAttributes` position 15–18 MB + normal 15–17 MB (≈ 1100 attributes); morph `DataArrayTexture`s ~4 MB; `vehicle-traffic` 2.5 MB | 150 MB: `splitAtPlanes` 87, `tri` 28, `zoneDisplacement` 18, `make` 18 | `src/vehicles/gen/morphs.ts:57` (`addDamageMorphs`, via `assets.ts:94`), `gen/builder.ts:336/385/466` |
| 4 | **sim** | `AgentGrid` as JS objects; per-step temporaries | **17.5 MB**: `AgentGrid` 12.0, `Network` 2.8, `Simulation` 1.5, `Memory` 0.9 | 245 MB: `peds.walk` 104, `traffic.lookAhead` 62, `stepVehicles` 28, `step` 26, `network.add` 21 | `src/sim/network.ts:137`, `src/sim/peds.ts:836`, `src/sim/traffic.ts:586/1039` |
| 5 | **interiors** | surface texture arrays kept on the CPU after upload; Ultra lightmap arrays in 08e25639 | **≈ 15–20 MB at Low**: `albedoArray` + normal array 2 × 5.0 MB, other `DataArrayTexture` data ~4 MB, `Interiors` 6 MB; **+40 MB `lightmapMB` on Ultra** after 08e25639 | 62 MB: `streamRank` 40 (`locate.ts:38`), `update` 23 | `src/interiors/runtime/material.ts`, `surfaceTextures.ts`; `src/interiors/runtime/locate.ts:38` |

Next in line (not requested yet):

- characters: retained 11–13 MB (AnimLibrary 7.1, Character 2.4–4.6, BodyModel 1.0); churn `CrowdRenderer.setAgents` 47 MB, `BodyModel.evaluate` 24 MB.
- audio: 6.6–10.4 MB (AcousticGeometry 4.2, AssetBank 0.8–2.6, EngineGrains 2.0).
- UI: `RouteGraph` 1.0 MB.

**Unresolved:** 58–73 MB in about 1,000–1,400 small ArrayBuffers (mostly under 20 KB), plus 20 MB of Float32Arrays. They are held only through chains of native typed-array nodes, and their owner couldn't be found from the snapshot. Possibly Blink-side copies (WebGL or WebAudio). Next step: an allocation-timeline snapshot diff of one stream-in.

## Targets sent (Low, fixed route, `--heap`)

- **Retained after GC ≤ 300 MB** in snapshot terms (from 411–498). Per owner: engine ≤ 45 MB, vehicles ≤ 8 MB, sim ≤ 6 MB, interiors ≤ 8 MB.
- **Sampled allocation during play ≤ 1.5 GB per route** (from 5.6 GB). Per owner: gameplay ≤ 300 MB, engine `places` + `PostFX` + `Physics` ≤ 100 MB.
- **Gate:** the Low heap peak allowance is 720 MB today. It ratchets toward 400 MB as these land.
