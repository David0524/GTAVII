# Top 5 hitch sources: before/after (6dc224ab → engine f0202f49)

Perf stream, 2026-12-10. Same harness, seed and fixed route, WebGL2/SwiftShader. Relative numbers only.

- **Low** is the full route.
- **High** at f0202f49 did not reach play: see the regression below.
- **Ultra** is the interiors phases, on a local merge of f0202f49 with interiors `8c47f143`.

## The five, in play

| # | owner | source (baseline evidence) | baseline 6dc224ab (Low) | f0202f49 (Low) | status |
|---|---|---|---|---|---|
| 1 | vehicles | player car compiles on first draw (car-enter / drive) | car-enter: 30 links, 5254 ms; worst 5699 ms (135× median). drive: 5 links | car-enter: **0 links**; worst **371 ms** (11×). drive: **0 links** | **fixed**: shared car shaders + warm-up provider (e2f369a4) |
| 2 | interiors | shared interior material compiles on first interior draw | diner: 8 links, 1242 ms; worst 1456 ms (59×) | diner: **0 links**; worst **187 ms** (8.5×). corwin: 0 links | **fixed** (7a11eedc). Ultra: 0 interior links; worker build 287–420 ms avg (was 2.1 s) |
| 3 | gameplay | aimTargets rays, ~4× per frame | 18–27% of on-foot JS; crowd worst 283 ms, 4 hitches | **0.0%**; crowd worst **98 ms**, 1 hitch | **fixed** (86d00fb9, 0f3c2f82) |
| 4 | characters | crowd / cast / shadow shaders on first sight; anim and cast builds on the main thread | High intro: 49 links, 13.9 s; AnimLibrary 396 ms task, crowd onmessage 198 ms | anim / crowd tasks **gone**; cast spawns staged (spawnAsync v2); crowd phase 0 links | **mostly fixed.** On Ultra/High the crowd's instanced material still links (3.5 s) when the warm pass misses it |
| 5 | engine | world / dressing first sight; trimesh on the main thread; per-frame layout read | High intro: lod1 1.58 s, props 0.74 s, …; Physics.build 110 ms; checkSize 17 ms | warm-up framework; checkSize **gone**; trimesh pump sliced | **fixed in play, but a new intro regression (below)** |

## Low route: 6dc224ab → f0202f49

### 6dc224ab → f0202f49 · low · webgl2

| phase | worst loop CPU ms | worst× (worst/p50) | p95 loop CPU ms | hitches | long tasks | shader links n | shader link ms | GC worst ms | heap max MB | draw calls p50 |
|---|---|---|---|---|---|---|---|---|---|---|
| boot | 2757 → 2266.1 ✓ | 12.8 → 43.6 ✗ | 2757 → 1518.6 ✓ | 3 → 5 ✗ | 10 → 14 ✗ | 43 → 47 ✗ | 4050.2 → 6107.6 ✗ | 53 → 19.9 ✓ | 288.6 → 360.2 ✗ | – → 79 ✗ |
| intro | 1272.6 → 12144.9 ✗ | 126 → 867.5 ✗ | 32 → 71.7 ✗ | 20 → 25 ✗ | 13 → 24 ✗ | 3 → 63 ✗ | 64.7 → 16639.1 ✗ | 18.3 → 96.3 ✗ | 477.8 → 736.2 ✗ | – → 173 ✗ |
| dialogue | 135.2 → 53.7 ✓ | 5.2 → 2.7 ✓ | 49.8 → 43.1 ✓ | 1 → 0 ✓ | 5 → 4 ✓ | 0 → 0 | 0 → 0 | 13.5 → 20.8 ✗ | 332.9 → 523.4 ✗ | – → 263 ✗ |
| walk | 90.4 → 48 ✓ | 3.2 → 2.2 ✓ | 47.5 → 30.9 ✓ | 1 → 0 ✓ | 5 → 2 ✓ | 0 → 1 ✗ | 0 → 3.2 ✗ | 4.9 → 1.6 ✓ | 353.9 → 510.1 ✗ | – → 269 ✗ |
| diner | 1455.7 → 187.1 ✓ | 59.2 → 8.5 ✓ | 45.8 → 48.3 ✗ | 1 → 2 ✗ | 8 → 6 ✓ | 8 → 0 ✓ | 1242.3 → 0 ✓ | 11.1 → 15.5 ✗ | 371.3 → 644.6 ✗ | – → 303 ✗ |
| corwin | 264.2 → 133 ✓ | 10.3 → 4.7 ✓ | 95.9 → 59.9 ✓ | 4 → 1 ✓ | 10 → 10 | 7 → 0 ✓ | 33.2 → 0 ✓ | 27.3 → 21.5 ✓ | 412.4 → 945.6 ✗ | – → 297 ✗ |
| car-enter | 5699.4 → 370.7 ✓ | 135.4 → 11.2 ✓ | 186.4 → 223.7 ✗ | 2 → 2 | 7 → 8 ✗ | 30 → 0 ✓ | 5254.4 → 0 ✓ | 29.5 → 20.3 ✓ | 480.5 → 1031.6 ✗ | – → 317 ✗ |
| drive | 340.7 → 479.6 ✗ | 17.1 → 16.3 ✓ | 39 → 53.7 ✗ | 2 → 2 | 5 → 8 ✗ | 5 → 0 ✓ | 142.4 → 0 ✓ | 14.9 → 31 ✗ | 621.6 → 1224.7 ✗ | – → 366 ✗ |
| crowd | 283.4 → 98.2 ✓ | 8.7 → 3.2 ✓ | 100.9 → 50.7 ✓ | 4 → 1 ✓ | 14 → 5 ✓ | 6 → 0 ✓ | 66.2 → 0 ✓ | 28.5 → 27 ✓ | 662.1 → 1236.4 ✗ | – → 403 ✗ |

The steady phases (dialogue, walk, crowd) are all better than the baseline: worst frame 135 → 54, 90 → 48, 283 → 98 ms. No shader links remain in any play phase.

## New regression: the arrival warm-up now runs during the opening cutscene

Introduced by `6323910e` (castReady no longer waits for the crowd).

- **Low intro:** 63 links, 16.6 s. Of that, 15.85 s falls after `ui:cutscene` (14.2 s). Two visible frames of 12.0 s and 12.1 s at 28.6 s and 44.7 s. `warm-arrival 154 classes` lands at 44.9 s, about 30 s after the card lifted.
- **High intro:** 182 links, 131 s. One frame took 131.8 s of loop CPU, and the run never reached play within 240 s.
- **Ultra (`?title=0`):** `warm-late` passes at 182, 198 and 233 s draw the warm set during play (`warmup/character:char.teddy_arce` ... in the diner phase).
- Sent to engine: the warm passes must finish behind the card or veil.

## Memory (Low; the P0)

| | 6dc224ab | 5067736e | f0202f49 |
|---|---|---|---|
| live after GC, end of route | 356–445 MB | 535 MB | 634–679 MB |
| play peak | 662 MB | 1026 MB | 1236 MB |
| engine `world/chunk#` | 28–39 MB | 84 MB | **27.6 MB** (engine's fix landed) |
| characters `hairNear` (LOD 0 strand hair) | — | 49 MB | 49 MB |
| vehicle morph attributes | 35 MB | 43 MB | **90.5 MB** |
| unresolved native typed-array chains | 58–73 MB | 76 MB | 112 MB |

Vehicle morphs doubled because of the warm-up:

- ~27 MB is in vehicles' asset cache (`cache$3`: each model's lod0 body, doors, bumpers and hood with baked morphs).
- ~40 MB is held by three's RenderObject / NodeBuilderState caches of warm-up meshes that were removed but not disposed.

Churn per route: engine 680, sim 430, characters 400, gameplay 137, audio 114, interiors 106, vehicles 94 MB. Vehicles' builder-churn cut is visible (206 → 94).

## Gate at f0202f49

- **Low fails three checks:**
  - heap peak 1236 MB (allowed 720);
  - heap after GC 679 MB (allowed 600);
  - diner worst× 8.5 (allowed 6, ratcheted at 5067736e; the worst diner frame is 187 ms with no shader links, a ped and physics frame).
  - All other phases pass.
- **High:** did not complete (the intro regression).
