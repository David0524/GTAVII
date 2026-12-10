# Before/after: baseline 6dc224ab against engine 3b5f0aa0 and d1510c26

Perf stream, 2026-12-10. Same harness, seed and fixed route. The builds are unminified with source maps, on WebGL2/SwiftShader, so read the relative change, not the ms.

- **Low** is measured on `d1510c26`, engine's newest (3b5f0aa0 plus trimesh-after-teleport, the memory P0 and the gunplay-fx provider).
- **High** is measured on `3b5f0aa0`.

## Owner fixes landed since the baseline

| owner | commit(s) | what | verdict |
|---|---|---|---|
| gameplay | 86d00fb9, 0f3c2f82 | aimTargets cache and cull; allocation-free ray | **done.** aimTargets 18–27% → 0.0% of on-foot JS; gameplay allocation ≈ 2.9 GB → 157 MB per route (target ≤ 300) |
| UI | b38e9f0c | minimap tile cache | **done.** MiniMap gone from long tasks (was 61 ms) |
| engine | 15b0877c, 1d1c34ac, 6452ad0d, d1510c26 | warm-up framework, sliced trimesh, checkSize, places cache, chunk arrays, collider shapes | **partly.** See below |
| characters | 7be6d87a, f072a92d, c0293bb4, bb5df8b1, a66c3eba, 20f4bd5b | warm-up incl. crowd stand-ins, sliced anim parse, crowd finish in worker, spawnAsync | **partly.** See below |
| interiors | 08e25639 | single Ultra material, lightmap arrays | **install fixed. First-draw link and Low memory open** |
| vehicles | — | — | **open: the worst hitch** |
| sim | 222bf354 | High pool 650 | **regression in High crowd CPU** |

## Low (iPhone proxy): 6dc224ab → d1510c26

### 6dc224ab → d1510c26 · low · webgl2

| phase | worst loop CPU ms | worst× (worst/p50) | p95 loop CPU ms | hitches | long tasks | shader links n | shader link ms | GC worst ms | heap max MB |
|---|---|---|---|---|---|---|---|---|---|
| boot | 2757 → 3083.9 ✗ | 12.8 → 38.8 ✗ | 2757 → 3083.9 ✗ | 3 → 3 | 10 → 23 ✗ | 43 → 38 ✓ | 4050.2 → 2636.7 ✓ | 53 → 400.8 ✗ | 288.6 → 455.5 ✗ |
| intro | 1272.6 → 1632.1 ✗ | 126 → 136 ✗ | 32 → 43.7 ✗ | 20 → 25 ✗ | 13 → 24 ✗ | 3 → 8 ✗ | 64.7 → 1377.3 ✗ | 18.3 → 36.8 ✗ | 477.8 → 684.3 ✗ |
| dialogue | 135.2 → 123.5 ✓ | 5.2 → 5.9 ✗ | 49.8 → 33.3 ✓ | 1 → 1 | 5 → 2 ✓ | 0 → 0 | 0 → 0 | 13.5 → 11.4 ✓ | 332.9 → 383 ✗ |
| walk | 90.4 → 49.3 ✓ | 3.2 → 2.5 ✓ | 47.5 → 30.5 ✓ | 1 → 0 ✓ | 5 → 2 ✓ | 0 → 1 ✗ | 0 → 2.9 ✗ | 4.9 → 2 ✓ | 353.9 → 395.3 ✗ |
| diner | 1455.7 → 1781.6 ✗ | 59.2 → 58.2 ✓ | 45.8 → 78.4 ✗ | 1 → 3 ✗ | 8 → 12 ✗ | 8 → 9 ✗ | 1242.3 → 1627.1 ✗ | 11.1 → 21.5 ✗ | 371.3 → 484.4 ✗ |
| corwin | 264.2 → 307.4 ✗ | 10.3 → 9.7 ✓ | 95.9 → 95.4 ✓ | 4 → 3 ✓ | 10 → 12 ✗ | 7 → 7 | 33.2 → 53.2 ✗ | 27.3 → 11.9 ✓ | 412.4 → 785.9 ✗ |
| car-enter | 5699.4 → 8789.8 ✗ | 135.4 → 173.7 ✗ | 186.4 → 176 ✓ | 2 → 2 | 7 → 10 ✗ | 30 → 35 ✗ | 5254.4 → 8157.8 ✗ | 29.5 → 31.8 ✗ | 480.5 → 834.6 ✗ |
| drive | 340.7 → 3033.1 ✗ | 17.1 → 86.7 ✗ | 39 → 65.1 ✗ | 2 → 2 | 5 → 13 ✗ | 5 → 32 ✗ | 142.4 → 5112.2 ✗ | 14.9 → 24.9 ✗ | 621.6 → 630.7 ✗ |
| crowd | 283.4 → 66.4 ✓ | 8.7 → 2.6 ✓ | 100.9 → 43.2 ✓ | 4 → 0 ✓ | 14 → 4 ✓ | 6 → 0 ✓ | 66.2 → 0 ✓ | 28.5 → 29.2 ✗ | 662.1 → 633.9 ✓ |

## High (desktop proxy): 6dc224ab → 3b5f0aa0

### 6dc224ab → 3b5f0aa0 · high · webgl2

| phase | worst loop CPU ms | worst× (worst/p50) | p95 loop CPU ms | hitches | long tasks | shader links n | shader link ms | GC worst ms | heap max MB |
|---|---|---|---|---|---|---|---|---|---|
| boot | 4189.2 → 2768.5 ✓ | 6.1 → 57 ✗ | 4189.2 → 1273.4 ✓ | 2 → 5 ✗ | 11 → 18 ✗ | 63 → 65 ✗ | 6994.4 → 6230 ✓ | 40.3 → 40.9 ✗ | 544.9 → 692.1 ✗ |
| intro | 8982.9 → 8514.3 ✓ | 304.5 → 332.6 ✗ | 174.5 → 181.4 ✗ | 12 → 9 ✓ | 38 → 29 ✓ | 49 → 53 ✗ | 13911.8 → 9923.9 ✓ | 39 → 23.1 ✓ | 1054.7 → 1116.5 ✗ |
| dialogue | 178.6 → 82 ✓ | 3.5 → 1.9 ✓ | 113.7 → 63.5 ✓ | 1 → 0 ✓ | 14 → 10 ✓ | 0 → 0 | 0 → 0 | 3.7 → 7 ✗ | 907.1 → 948 ✗ |
| walk | 93.7 → 73.5 ✓ | 2.1 → 1.9 ✓ | 72.2 → 62.6 ✓ | 0 → 0 | 11 → 9 ✓ | 0 → 1 ✗ | 0 → 2.6 ✗ | 3.2 → 2.7 ✓ | 912.3 → 965.1 ✗ |
| diner | 1965.2 → 1815.1 ✓ | 44.2 → 46.1 ✗ | 103.6 → 177 ✗ | 1 → 4 ✗ | 30 → 12 ✓ | 7 → 9 ✗ | 1580.3 → 1297.1 ✓ | 17.8 → 25.6 ✗ | 1028.8 → 1055.9 ✗ |
| corwin | 952.9 → 560.9 ✓ | 15.5 → 11.9 ✓ | 552.2 → 427 ✓ | 3 → 3 | 19 → 17 ✓ | 11 → 8 ✓ | 654.8 → 289.5 ✓ | 46.5 → 22.3 ✓ | 1072.2 → 1239.1 ✗ |
| car-enter | 66942.1 → 65874.5 ✓ | 284.4 → 379.7 ✗ | 66942.1 → 65874.5 ✓ | 1 → 1 | 8 → 8 | 89 → 87 ✓ | 64585.3 → 63500.4 ✓ | 22.9 → 29.7 ✗ | 1059 → 1305 ✗ |
| drive | 11609.6 → 48863.9 ✗ | 223.3 → 867.9 ✗ | 3413.9 → 29797.7 ✗ | 2 → 3 ✗ | 17 → 17 | 25 → 86 ✗ | 10870.6 → 73439.8 ✗ | 31.4 → 38.2 ✗ | 1266.7 → 1161.5 ✓ |
| crowd | 71.9 → 137.5 ✗ | 1.6 → 3.1 ✗ | 59.8 → 117.2 ✗ | 0 → 1 ✗ | 9 → 12 ✗ | 0 → 1 ✗ | 0 → 5.8 ✗ | 2.8 → 3.9 ✗ | 1079.9 → 1192.9 ✗ |

**Caveat:** the carjacked model differs per run (Low: sedan, then homestead wagon; High: ferris, then butterfly). So car-enter and drive mostly measure "the car's shaders still compile on first sight", not a precise delta.

## Hitches by source, now

1. **Vehicles: unchanged, and the biggest by far.**
   - Low car-enter: 35 links, 8.2 s. Low drive: 32 more links, 5.1 s.
   - High car-enter: 87 links, 63.5 s in one frame. High drive: 86 links, 73 s.
   - No warm-up provider is registered.
2. **Interiors' first-draw link: unchanged.** Diner 1.30–1.63 s at Low, 1.30 s at High.
3. **Characters:**
   - **Warm-up works for the crowd and for the combatant on Low.** Low intro: crowd 2 × 2.68 s → 0, beat_cop → 17 ms. Low crowd phase: 0 links.
   - **On High two compiles remain:** Teddy's SSS **shadow** variant (2.48 s at play start) and beat_cop's SSS + hair (0.72 + 0.52 s). The warm-up's shadow/representative pass doesn't produce the same program keys as the in-play draws on High.
4. **Engine:**
   - **World warm-up works.** In-cutscene links on the High intro: 7.35 → 1.49 s.
   - **Still linking on High:** chunk lod1 2.12 s and a `Scene/Mesh [MeshBasicNodeMaterial]` at 1.03 s.
   - **New:** `gunplay-fx/fx-decals [MeshBasicNodeMaterial]` links for 1.28 s at Low after d1510c26's provider. The provider's InstancedMesh doesn't match the real decal mesh's key.
   - **Trimesh pump inside long tasks after teleports:** 109 → 65 ms (car-enter), 48 → 27 ms (corwin).
   - **New: a 400 ms major GC at boot** (it was 22–53 ms).
5. **Sim pool 650 (High):** crowd p95 59.8 → 117 ms, worst× 1.6 → 3.1 (the gate allows 3).

## Memory (Low; the gate's P0)

| | 6dc224ab | 3aff1d9a | 3b5f0aa0 | d1510c26 |
|---|---|---|---|---|
| play heap peak (`performance.memory`) | 662 MB | 645 MB | **1003 MB** | 835 MB |
| after-GC used, end of route | 356–445 MB | 505 MB | 620 MB | 570 MB |
| snapshot reachable / ArrayBuffers | 411–498 / 300–383 | 559 / 440 | 664 / 545 | 617 / 498 |
| sampled allocation during play | 5.6 GB | 2.8 GB | — | 2.25 GB |

New holders since the baseline (after GC, `tools/perf/heap.ts`):

- **characters `scene · hairNear` (strand hair on LOD 0 bodies, `src/characters/build/assemble.ts:248`): 49–97 MB.** New. It arrived with interior occupants at LOD 0 (405bbc95).
- **engine `scene · world/chunk#`: 28–39 → 77–81 MB.** Not freed by d1510c26 on this route.
- **interiors `lmLamp` + `lmWin`: 40 MB on every tier** (08e25639).
- Vehicle morph targets: 35–41 MB. Unchanged; the ask is still open.

Churn by stream (d1510c26): engine 784 MB (was ~1.5 GB: places cache), characters 511 MB (was 218), sim 432 MB, gameplay 157 MB, vehicles 124 MB, audio 113 MB, interiors 108 MB.

## Gate

- **d1510c26 Low fails:**
  - heap 835 MB, allowed 720;
  - diner long tasks 12 (allowed 11), drive long tasks 13 (allowed 12);
  - car-enter worst× 174 (allowed 170).
- **3b5f0aa0 High fails:** car-enter, drive, and crowd worst×.
- Allowances are not raised. The heap fail is the new holders above.
