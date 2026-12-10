# 9.3 candidate: engine 1df99393

Perf stream, 2026-12-10. Same harness, seed and fixed route, WebGL2/SwiftShader. Relative numbers only. Tool for the opening: `tools/perf/opening.ts`.

## Oversight's 9.3 gates

| gate | Low | High |
|---|---|---|
| reaches play | yes | **yes**: 282 s / 346 s in SwiftShader (8cee19a2 timed out; f0202f49 did not reach play) |
| no frame over 2 s in the opening (after `ui:cutscene`) | **0** (worst 119 ms) | **0** (worst 344 ms, over the first 60 s of the cutscene: 82 frames) |
| shader links after `ui:cutscene` | **0 ms** (15.9 s behind the card) | **0 ms** (107–116 s behind the card) |
| Low live after GC < 600 MB | **528.7 MB** | — (High: 891–1157 MB; provisional allowance 1000) |

## Opening details

## 1df99393 · low
- reached play: yes
- marks (s from page start): castReady:lead-drawn 24.8 s · castReady:ready 57.6 s · ui:cutscene 58.2 s · ui:play 103.8 s · ui:play − lead-drawn 79.0 s
- warm marks: warm-title 41 classes @ 6.7 s · warm-arrival 193 classes @ 57.3 s · castReady:arrival-warm @ 57.6 s
- intro shader links: behind the card 15915 ms · after ui:cutscene 0 ms
- opening (after ui:cutscene): 193 frames · loop CPU p50 11.8 · worst 119 ms (10.1× median) · frames > 2 s: 0 · worst rAF interval 500 ms
- heap live after GC at end of route: 528.7 MB

## 1df99393 · high
- reached play: yes
- marks (s from page start): castReady:lead-drawn 113.1 s · castReady:ready 283.2 s · ui:cutscene 285.3 s · ui:play 346.1 s · ui:play − lead-drawn 233.0 s
- warm marks: warm-title 41 classes @ 13.6 s · warm-arrival 205 classes @ 281.1 s · castReady:arrival-warm @ 283.2 s
- intro shader links: behind the card 115661 ms · after ui:cutscene 0 ms
- opening (after ui:cutscene): 82 frames · loop CPU p50 18.5 · worst 344 ms (18.6× median) · frames > 2 s: 0 · worst rAF interval 1700 ms
- heap live after GC at end of route: 891.1 MB

## 1df99393 · high
- reached play: yes
- marks (s from page start): castReady:lead-drawn 106.9 s · castReady:ready 272.4 s · ui:cutscene 274.3 s · ui:play 282.2 s · ui:play − lead-drawn 175.2 s
- warm marks: warm-title 41 classes @ 13.6 s · warm-arrival 204 classes @ 270.1 s · castReady:arrival-warm @ 272.4 s
- intro shader links: behind the card 107584 ms · after ui:cutscene 0 ms
- opening (after ui:cutscene): 10 frames · loop CPU p50 57.2 · worst 403 ms (7.1× median) · frames > 2 s: 0 · worst rAF interval 1817 ms
- heap live after GC at end of route: 1157.1 MB

**Caveat:** in the `1df99393-high` run the old harness capped the cutscene at 90 s counted from New game. With the card up for 274 s, it skipped the cutscene after about 8 s. `1df99393-high-opening` is the re-run with the cap counted from `ui:cutscene` (60 s of real cutscene).

On High the card waits a long time in SwiftShader. lead-drawn → ready is 166–170 s, almost all of it the single arrival warm frame (204–205 classes, 183 links). On hardware links are far faster, but it is still one frozen frame, so engine was asked to slice it across frames.

## In play against the baseline

### Low (6dc224ab → 1df99393)

### 6dc224ab → 1df99393 · low · webgl2

| phase | worst loop CPU ms | worst× (worst/p50) | p95 loop CPU ms | hitches | long tasks | shader links n | shader link ms | GC worst ms | heap max MB | draw calls p50 |
|---|---|---|---|---|---|---|---|---|---|---|
| boot | 2757 → 1700.1 ✓ | 12.8 → 28.8 ✗ | 2757 → 1094.3 ✓ | 3 → 3 | 10 → 12 ✗ | 43 → 37 ✓ | 4050.2 → 1897.8 ✓ | 53 → 16.4 ✓ | 288.6 → 304.4 ✗ | – → 79 ✗ |
| intro | 1272.6 → 12669.7 ✗ | 126 → 1005.5 ✗ | 32 → 78.7 ✗ | 20 → 27 ✗ | 13 → 25 ✗ | 3 → 71 ✗ | 64.7 → 15914.7 ✗ | 18.3 → 105.1 ✗ | 477.8 → 819.3 ✗ | – → 202 ✗ |
| dialogue | 135.2 → 42.8 ✓ | 5.2 → 2.5 ✓ | 49.8 → 31.4 ✓ | 1 → 0 ✓ | 5 → 1 ✓ | 0 → 0 | 0 → 0 | 13.5 → 10.9 ✓ | 332.9 → 494.1 ✗ | – → 264 ✗ |
| walk | 90.4 → 56.7 ✓ | 3.2 → 2.7 ✓ | 47.5 → 33.5 ✓ | 1 → 0 ✓ | 5 → 3 ✓ | 0 → 1 ✗ | 0 → 4.5 ✗ | 4.9 → 13.9 ✗ | 353.9 → 453.4 ✗ | – → 281 ✗ |
| diner | 1455.7 → 63.4 ✓ | 59.2 → 2.1 ✓ | 45.8 → 53 ✗ | 1 → 0 ✓ | 8 → 9 ✗ | 8 → 0 ✓ | 1242.3 → 0 ✓ | 11.1 → 9.7 ✓ | 371.3 → 480.9 ✗ | – → 287 ✗ |
| corwin | 264.2 → 208.3 ✓ | 10.3 → 8.5 ✓ | 95.9 → 51 ✓ | 4 → 2 ✓ | 10 → 6 ✓ | 7 → 0 ✓ | 33.2 → 0 ✓ | 27.3 → 18.5 ✓ | 412.4 → 602.6 ✗ | – → 296 ✗ |
| car-enter | 5699.4 → 437.7 ✓ | 135.4 → 12.2 ✓ | 186.4 → 310.3 ✗ | 2 → 3 ✗ | 7 → 9 ✗ | 30 → 0 ✓ | 5254.4 → 0 ✓ | 29.5 → 25.1 ✓ | 480.5 → 608.9 ✗ | – → 329 ✗ |
| drive | 340.7 → 384.9 ✗ | 17.1 → 13.5 ✓ | 39 → 45.8 ✗ | 2 → 2 | 5 → 6 ✗ | 5 → 0 ✓ | 142.4 → 0 ✓ | 14.9 → 23.7 ✗ | 621.6 → 650.1 ✗ | – → 334 ✗ |
| crowd | 283.4 → 37.6 ✓ | 8.7 → 1.7 ✓ | 100.9 → 32.3 ✓ | 4 → 0 ✓ | 14 → 1 ✓ | 6 → 0 ✓ | 66.2 → 0 ✓ | 28.5 → 4.5 ✓ | 662.1 → 687 ✗ | – → 359 ✗ |

### High (6dc224ab → 1df99393)

### 6dc224ab → 1df99393 · high · webgl2

| phase | worst loop CPU ms | worst× (worst/p50) | p95 loop CPU ms | hitches | long tasks | shader links n | shader link ms | GC worst ms | heap max MB | draw calls p50 |
|---|---|---|---|---|---|---|---|---|---|---|
| boot | 4189.2 → 3138.2 ✓ | 6.1 → 85.3 ✗ | 4189.2 → 1526.9 ✓ | 2 → 5 ✗ | 11 → 14 ✗ | 63 → 47 ✓ | 6994.4 → 4056.7 ✓ | 40.3 → 25 ✓ | 544.9 → 684.2 ✗ | – → 168 ✗ |
| intro | 8982.9 → 113656.1 ✗ | 304.5 → 1987 ✗ | 174.5 → 2048.9 ✗ | 12 → 7 ✓ | 38 → 65 ✗ | 49 → 183 ✗ | 13911.8 → 107583.7 ✗ | 39 → 51.9 ✗ | 1054.7 → 1155.7 ✗ | – → 508 ✗ |
| dialogue | 178.6 → 76.8 ✓ | 3.5 → 2 ✓ | 113.7 → 55.7 ✓ | 1 → 0 ✓ | 14 → 4 ✓ | 0 → 0 | 0 → 0 | 3.7 → 2.9 ✓ | 907.1 → 1060.5 ✗ | – → 541 ✗ |
| walk | 93.7 → 124.5 ✗ | 2.1 → 3 ✗ | 72.2 → 71.2 ✓ | 0 → 1 ✗ | 11 → 8 ✓ | 0 → 1 ✗ | 0 → 3.3 ✗ | 3.2 → 3.4 ✗ | 912.3 → 1069.7 ✗ | – → 583 ✗ |
| diner | 1965.2 → 192.4 ✓ | 44.2 → 4 ✓ | 103.6 → 151.6 ✗ | 1 → 2 ✗ | 30 → 17 ✓ | 7 → 7 | 1580.3 → 124.6 ✓ | 17.8 → 17.2 ✓ | 1028.8 → 1231.7 ✗ | – → 483 ✗ |
| corwin | 952.9 → 427.8 ✓ | 15.5 → 9.4 ✓ | 552.2 → 175.9 ✓ | 3 → 3 | 19 → 13 ✓ | 11 → 2 ✓ | 654.8 → 34.8 ✓ | 46.5 → 20.6 ✓ | 1072.2 → 1454.6 ✗ | – → 485 ✗ |
| car-enter | 66942.1 → 2213.8 ✓ | 284.4 → 7 ✓ | 66942.1 → 2213.8 ✓ | 1 → 3 ✗ | 8 → 9 ✗ | 89 → 5 ✓ | 64585.3 → 76.7 ✓ | 22.9 → 60.8 ✗ | 1059 → 1498.4 ✗ | – → 1058 ✗ |
| drive | 11609.6 → 234.6 ✓ | 223.3 → 3.6 ✓ | 3413.9 → 159.2 ✓ | 2 → 1 ✓ | 17 → 29 ✗ | 25 → 1 ✓ | 10870.6 → 6.3 ✓ | 31.4 → 55.2 ✗ | 1266.7 → 1437.1 ✗ | – → 645 ✗ |
| crowd | 71.9 → 75.1 ✗ | 1.6 → 1.4 ✓ | 59.8 → 75 ✗ | 0 → 0 | 9 → 18 ✗ | 0 → 0 | 0 → 0 | 2.8 → 6.1 ✗ | 1079.9 → 1295.9 ✗ | – → 633 ✗ |

## Gate (`npm run perf` budgets)

- **Low:** every frame-time check passes. It fails only the in-play heap peak (819 MB, allowed 720). Live after GC (529 MB) passes.
- **High fails:**
  - car-enter hitches 3 (allowed 2): three's node building for new car material instances, plus the lazy morph bake on the main thread (sent to vehicles);
  - drive and crowd long tasks: sim's pool of 650 (open with sim);
  - walk worst× 3.0 (borderline);
  - heap: peak 1498 MB (allowed 1350), live after GC 1157 MB (allowed 1000, provisional, first measurement).

## Open items

- **High render-submit rise (from 5067736e) at the same draw count:** waits for the user's real-GPU `?bench=1` run.
- **Retention:** 5294 RenderObjects of objects removed from the scene hold 55.6 MB of geometry: vehicles ~40 MB, engine chunk meshes 6.6 MB, characters 1.8 MB.
- **Sim pool 650 (High):** long tasks in drive and crowd.

## Follow-up: High memory by owner, and a local merge with vehicles 3e3c5303 and characters bd53577b

**High live after GC on 1df99393: 1123–1157 MB.** Snapshot in `runs/1df99393-high-heap/heap.md`. Owners:

- **Vehicles, about 200 MB:**
  - damage morph attributes: 73 MB;
  - 7336 RenderObjects of cars removed from the scene (including Shadow Map variants): 94 MB of geometry;
  - a suspended `cavitySteps` / `blur3` generator (`src/vehicles/gen/cavity.ts:32/80`) holding two 24.7 MB grids: 49 MB.
- **Characters, about 140 MB:**
  - `hairNear` (LOD 0 strand hair, High only): 74.4 MB;
  - KTX2 `CompressedTexture.mipmaps` CPU copies under the c/n/r map objects: about 29 MB;
  - BodyModel 6.6, AnimLibrary 7.1, HeadLibrary 1.2, crowd 4.7 MB.
- **Engine, about 58 MB:** Rapier WASM memory 31, Physics 10, world chunks 11, World and Storefronts 5.
- **Sim:** 18 MB.
- **Unresolved native typed-array chains:** about 212 MB.

**Local merge** of engine 1df99393 with vehicles 3e3c5303 (dispose-on-despawn, refcounted morphs) and characters bd53577b (crowd warm flags). Unpushed; the conflicts were only in PauseMenu and the licences.

| | 1df99393 | merge |
|---|---|---|
| High live after GC | 1123–1157 MB | **894 MB** (budget ≤ 1000) |
| High play-phase heap peak | 1231–1498 MB | **735–1024 MB** (budget ≤ 1350) |
| Low live after GC | 528.7 MB | **335.6 MB** |
| Low detached RenderObjects | 5294 RO / 55.6 MB | **804 RO / 7.7 MB** |
| High car-enter links / hitches | 5 / 3 | **2 / 2** |
| High opening: links after `ui:cutscene`, worst frame | 0 ms, 344 ms | **0 ms, 336 ms** |
| crowd/Mesh links after the card lifts | 0 ms | **0 ms** |

## 9.3 gate, round 2: candidate 09932958 (fallback ea506fa5)

SwiftShader, same route. Since round 1 the harness has a 4 s walk-up before the carjack, and the cutscene cap counts from `ui:cutscene`.

**Interim head 9b065413 (High P0, fixed in ea506fa5).** The arrival warm pass never completed, and its group stayed in the scene. Play draw calls were about 7,500 instead of about 600, and loop CPU p50 was 4–8× in every play phase. Low was unaffected: live after GC 263–265 MB, sim retained 5.3 MB, detached geometry 2.6 MB.

| check | budget | 09932958 | ea506fa5 |
|---|---|---|---|
| High draw calls in play | ~550–650 | 486–622 PASS | 479–704 PASS |
| High opening (after `ui:cutscene`) | no frame > 2 s | worst 348 ms PASS (126 ms of links) | worst 176 ms PASS (0 links) |
| High car-enter links | 0 | 53 / 32.2 s FAIL | 63 / 48.0 s FAIL |
| High live after GC / play peak | ≤ 1000 / ≤ 1350 MB | 639 / 878 PASS | 711 / 946 PASS |
| High `?peds=650` crowd worst× | ≤ 1.5 to keep 650 | 2.82 FAIL, so stay at 500 (500 gives 1.36) | — |
| Medium cast/kit frames (dialogue, walk, crowd) | ≤ 3× | 1.6–2.1×, 0 links PASS | — |
| Medium car-enter links | 0 | 60 / 26.4 s FAIL | — |
| Medium live after GC / peak | (proposed = High) | 562 / 732 PASS | — |
| Low live after GC | < 600 (target 300) | 289 PASS | — |
| Low opening | no frame > 2 s, 0 links | 84 ms, 0 links PASS | — |
| Low drive | no hitches | 53 ms, 0 hitches PASS | — |
| Low walk worst× | ≤ 4 | 5.1 (one 104 ms frame) FAIL (narrow) | — |
| Low car-enter links | 0 | 16 / 1.2 s FAIL | — |
| Low in-play heap peaks | ≤ 400 MB | 392–505 MB in 4 phases FAIL | — |

**Causes:**

- **Car-enter on every tier and both builds: vehicles 8b1ea442.** The warm provider is aborted at the engine's 6 s cap on every run (mark `warm-arrival capped at 6 s: vehicles still working (aborted)`), so cars aren't warmed.
- **High and Medium: the arrival pass outlasts the UI's 300 s castReady ceiling in SwiftShader.** Marks: `held at slice 125|202|267/400: waiting for the veil`, then `dropped … no veil in 60 s`. The undrawn slices link in play. On hardware the pass should finish well inside 300 s; only a real-GPU run can confirm.
- **Sim:** High stays at 500 peds.

**Memory, after GC, 09932958:**

- **Low:** live after GC 272.7 MB, snapshot 320 MB. The in-play peaks of 392–505 MB are churn:
  - engine 696 MB per route: Physics.update 244, PostFX.render 229 (doubled from 114), compactPieces 111;
  - sim 446 MB.
- **High:** live after GC 696.7 MB, snapshot 744 MB. Holders:
  - characters: hairNear 22 MB (was 74), plus the crowd templates' interleaved positions 27.6 MB;
  - about 25 MB of KTX2 mips held through nested `onUpdate` closures (likely characters' mip-drop hook chaining);
  - about 35 MB of KTX2 albedo/normal/orm mips in a cached material library (likely engine PBR);
  - 30.7 MB of `CompressedArrayTexture` mips reachable from RenderObjects (owner unclear).
