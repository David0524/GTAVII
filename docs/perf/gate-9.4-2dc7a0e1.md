# 9.4 gate: 2dc7a0e1

Compared with local 9.3.4 (ea523d31). WebGL2, SwiftShader, New Game, dialogue + walk, no profiler, no per-draw logging. Runs interleaved, one machine, 12-23 and 12-24. Tool: `tools/perf/gate.py`. Frame times here are software drawing and only compare builds with each other.

**Status: no verdict yet.** Open: the main-thread cost without GPU work (below), Medium, Ultra, Low, late objects, the 30-minute memory run. Whatever they show, **2dc7a0e1 can't ship without the sprint-freeze fix** (`learn()`, p0-sprint-freeze.md).

## High: three runs per build

| | 9.3.4 | 2dc7a0e1 | means | gate |
|---|---|---|---|---|
| play median frame, ms | 1033 / 1050 / 1183 | 1033 / 1017 / 1050 | -5% | pass |
| play loop CPU median, ms | 40.5 / 47.2 / 65.2 | 45.6 / 38.8 / 43.5 | -16% | pass (runs vary a lot) |
| - dialogue | 49.2 / 50.4 / 68.8 | 44.2 / 38.0 / 41.7 | -26% | |
| - walk | 33.6 / 41.9 / 53.0 | 48.6 / 40.7 / 54.9 | +12% | the +45% of the first pair did not hold |
| draws, dialogue | 589 / 593 / 584 | 643 / 644 / 648 | +9.6% | pass (664) |
| draws, walk | 609 / 609 / 586 | 639 / 636 / 642 | +6.3% | pass (685) |
| card worst frame, s | 4.7 / 5.1 / 9.4 | 5.2 / 3.9 / 4.1 | -31% | pass (5.5) |
| dialogue worst frame, s | 1.7 / 1.7 / 1.6 | 3.7 / 3.4 / 3.2 | +105% | **worse in every run**, cause below |
| walk worst frame, s | 1.4 / 1.4 / 2.0 | 1.3 / 1.3 / 1.4 | -18% | pass |
| links in play | 37 / 39 / 68 | 4 / 11 / 14 | -80% | **over 5 in two runs**, cause below |
| textures + RTs, MB | 597 / 596 / 564 | 681 / 689 / 692 | +17% | pass (+25%) |
| GPU process, MB | 1967 / 1983 / 2118 | 2586 / 2617 / 2621 | +29% | explained below |
| page process, MB | 1661 / 1692 / 1502 | 1532 / 1469 / 1509 | -7% | |
| New Game to play, s | 166 / 165 / 177 | 133 / 120 / 118 | -27% | |
| GL and console errors | 0 | 0 | | pass |

### The 3.2-3.7 s frame at the start of the dialogue: Carl Mayhew's shaders
- In all three runs it is the frame after five programs are sent to link, all of them the live Mayhew's: skin, hair, hair cap, and the two shadow versions. They go out between 1.0 s before the dialogue phase starts and 1.0 s after it (engine's own `links.stats.recent`).
- His materials are first built 1-2 s before the phase starts, when the opening scene hands over to play. So the warm pass did not cover him.
- The main loop takes only 44-57 ms of that frame. The rest is waiting for the software renderer to build the programs. A real driver builds them in the background, so the visible effect there should be Mayhew appearing late rather than a frozen frame. That is an expectation, not a measurement.
- Fix: build his five programs behind the card.

### Links in play: Mayhew's five, then two per new pedestrian
- After Mayhew, almost every link is a pair: one near pedestrian's skin and its shadow (`MeshSSSNodeMaterial` and `ShadowMaterial` on `character:ped:<id>`). Runs 1-3 had 2, 3 and 5 such pairs, plus one extra shadow link in run 2. One pedestrian linked twice in run 3.
- So pedestrians do not share one program. Why is not known yet; a run that keeps the shader text (`run.ts --linktext`) is queued.
- The count therefore grows with the length of the walk and the people met. It is not a fixed cost.

### GPU process +29%: unpacked textures, which only happens in software
- Compressed textures went from 23 to 97-98: 82 MB to 211-216 MB as sent. SwiftShader appears to unpack them to four bytes a pixel: 458 MB to 1,111-1,132 MB, or about +665 MB.
- Taking unpacked textures, other textures and buffers off the process leaves 791 / 811 / 981 MB on 9.3.4 and 699 / 712 / 715 MB on 2dc7a0e1, so nothing else grew.
- On a real graphics card the growth to expect is about 130 MB of textures.

### CPU profiles (two per build)
- **Walk:** script time 39.9 / 46.7 -> 40.1 / 92.0 ms a frame. Run 1 shows no growth. Run 2's extra is shader source being built during play (`build`, `getDataFromNode`, `generate`, `analyze`) and garbage collection (0.3 / 1.6 -> 1.1 / 8.8 ms). Builds that 9.3.4 did in one frame are now spread over many.
- **Dialogue:** three's own work 21-24 ms on both builds, GL calls 25 / 30 -> 7 ms.
- `render:buildBudget.ts` in the tool's output is three's normal render time under a new name (engine wraps the call), not a new cost.

### Open: main thread without GPU work
`budget.ts --draws` drops the GPU work and times only the main thread. One run per build, not interleaved:

| | 9.3.4 | 2dc7a0e1 |
|---|---|---|
| start 14:00, loop ms | 20.6 | 41.2 |
| start 22:00, loop ms | 17.9 | 41.5 |
| Herald Sq 14:00, loop ms | 12.5 | 30.6 |

That is about twice 9.3.4, and it contradicts the table at the top. It may be the machine during that one run. Two more interleaved pairs on WebGL2 and two on WebGPU are running. No verdict before them.

### Texture memory over a long roam (gate added by oversight, 12-24)
15X reported 437 -> 1,104 MB over a 30-minute roam through seven places; not checked here yet. Test: `tools/perf/texroam.ts`, seven places and back to the first, 30 minutes, every live texture listed once a minute with the scene branch that uses it, or as "held" when nothing in the scene does. Pass: after coming back, no more than 10% above the first visit, and never above 700 MB on High.
