# 9.4 gate: 2dc7a0e1

Compared with local 9.3.4 (ea523d31). WebGL2, SwiftShader, New Game, dialogue + walk, no profiler, no per-draw logging. Runs interleaved, one machine, 12-23 and 12-24. Tool: `tools/perf/gate.py`. Frame times here are software drawing and only compare builds with each other.

**Status: High does not pass.** The main thread takes 46-70% longer than 9.3.4 when GPU work is left out (limit +10%); see "Main thread without GPU work". The loop CPU rows in the first table hide it: 9.3.4 spent 25-30 ms a frame there in GL calls, against 7 ms on 9.4. The sprint-freeze fix is in be4d3a18 (9.4.1).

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

### Main thread without GPU work: 46-70% slower (fails)
**Clean figures, 12-24, no timing hooks on** (`budget.ts --loop`, WebGL2, High, two interleaved pairs, five rounds per view), loop medians in ms:

| | 9.3.4 | 2dc7a0e1 | means |
|---|---|---|---|
| start 14:00 | 26.1 / 27.3 | 45.5 / 45.0 | 26.7 -> 45.3, +70% |
| start 22:00 | 27.8 / 28.8 | 41.7 / 45.4 | 28.3 -> 43.6, +54% |
| Herald Sq 14:00 | 19.8 / 22.2 | 30.5 / 30.6 | 21.0 -> 30.6, +46% |

The render section makes up nearly all of it (14:00: 16.9 / 18.2 -> 33.2 / 33.9 ms).

*Correction history.* These figures were withdrawn for an hour because `budget.ts` had left its own hooks on while timing the loop. Measured with and without them on the same page, the hooks change either build by at most about 4 ms, so the older runs below stand. The profiles that raised the doubt had been taken before the page warmed up (9.3.4's first round: 45.7 ms, then 27). The tool now refuses to time the loop with a hook on.

**Older runs:** `budget.ts --draws` drops the GPU work and times only the main thread. WebGL2, High, three runs per build, the last two pairs interleaved (old, new, new, old). Loop medians, ms:

| | 9.3.4 | 2dc7a0e1 | means |
|---|---|---|---|
| start 14:00 | 20.6 / 28.4 / 28.9 | 41.2 / 55.4 / 44.4 | 26.0 -> 47.0, +81% |
| start 22:00 | 17.9 / 28.8 / 32.4 | 41.5 / 34.9 / 49.8 | 26.4 -> 42.1, +59% |
| Herald Sq 14:00 | 12.5 / 24.8 / 26.9 | 30.6 / 25.6 / 40.8 | 21.4 -> 32.3, +51% |

Every 2dc7a0e1 run is slower than every 9.3.4 run except at Herald Square, where one (25.6) falls inside the 9.3.4 range.

**Causes found so far, from the cost of each draw:**
1. **Traffic cars send their whole position tables with every draw.** The binding step for cars takes 38-44 us a draw against 4-6. About 2.2 MB of tables a frame go up at 22:00: room for 400 cars, about 36 in use. vehicles already fixed this in ae5183510 (measured on 6037f1df: 2-5 ms a frame less, on both backends). **That commit is not in 2dc7a0e1.**
2. **One nearby car in full detail costs 5-10 ms.** `homestead` at the start (all three runs at 22:00), `tiverton` or `walkin` at Herald Square (two of three runs): 58-93 draws plus 49-88 shadow draws for one car. No 9.3.4 run had one in these views. It explains why Herald Square varies so much between runs.
3. Street furniture 0.5 -> 2.3 ms (19 -> 43 draws) and crowd about +1 to +3 ms.

"Parks + trees" looks 5-11 ms dearer in the raw output, but isn't: the shadow pass is charged to whichever object is drawn first, and on 9.3.4 that was the city or the street furniture.

### Where the growth is: bindings, then light uniforms (12-24)
Time per draw step, summed over all draws, start 14:00, two runs per build, ms a frame (timed draw by draw, which inflates it a little):

| step | 9.3.4 | 2dc7a0e1 | growth |
|---|---|---|---|
| bindings (uniform buffers, instance tables) | 4.1 / 4.6 | 13.4 / 14.8 | +9.7 |
| - cars | 0.6 / 0.7 | 5.2 / 5.8 | +4.9 |
| - city | 1.2 / 1.3 | 3.3 / 3.2 | +2.0 |
| - parks and trees | 0.3 / 0.3 | 1.4 / 1.6 | +1.2 |
| nodes (uniform updates) | 3.3 / 3.7 | 7.2 / 7.7 | +4.0 |
| draw call | 2.9 / 3.1 | 5.4 / 5.7 | +2.5 |
| updateBefore (holds the shadow pass) | 5.0 / 5.4 | 6.8 / 7.5 | +2.0 |
| needs refresh? | 0.3 / 0.3 | 1.7 / 4.3 | +2.7 |

At Herald Square, with the same number of draws (about 465), bindings alone go 3.4 -> 9.7 ms, 4.8 of that growth in cars.

**Which node updates were added** (`budget.ts --nodes`, one run per build, 14:00): 36,800 -> 54,200 a frame, on 534 -> 654 refreshed draws.

| updates a frame | 9.3.4 | 2dc7a0e1 | changes |
|---|---|---|---|
| light position from its matrix (two uniforms) | 10,244 | 15,384 | once a render |
| spot light target position | 3,840 | 5,640 | once a render |
| PointLightNode | 3,692 | 5,270 | once a frame |
| SpotLightNode | 4,430 | 5,749 | once a frame |
| texture "is it flipped" uniform | 4,710 | 7,672 | never, for a loaded texture |
| shadow settings (bias, intensity, radius, normal bias, map size, matrix) | 2,186 | 4,211 | rarely |

The first four lines are lights: 60% of all updates in both builds, and 56% of what was added (9,800 of 17,400). They are the same for every draw in the frame, yet three walks them for each draw. Two more things grow the total: 120 more draws, mostly city (159 -> 220), street furniture (10 -> 40, with 73 -> 120 updates each) and parks (6 -> 26).

**When it came in** (`--loop`, one run per build, side by side; loop ms at 14:00 / 22:00 / Herald Sq):

| build | date | loop | draws at 14:00 |
|---|---|---|---|
| 9.3.4 | | 30.5 / 30.4 / 22.0 | 541 |
| 6d3aa28f | 12-17 01:18 | 39.0 / 40.5 / 24.7 | 701 |
| cc603453 | 12-17 10:35 | 50.5 / 50.7 / 33.8 | 841 |
| 83fe5015 | 12-23 11:09 | 42.7 / 43.3 / 33.2 | 836 |
| f4bbefd1 | 12-23 14:38 | 43.0 / 43.1 / 30.4 | 635 |
| 6037f1df | 12-23 17:04 | 39.3 / 43.4 / 28.9 | 643 |
| 2dc7a0e1 | 12-24 01:37 | 39.8 / 39.5 / 31.5 | 642 |

At the start, day and night, nearly all of it was there by 6d3aa28f (+9 and +10 ms); at Herald Square only +3 of +10 ms was, and the rest came by cc603453. 6d3aa28f is the first 13 hours after 9.3.4's base (291 commits: shared car materials, street furniture and park kits, facade detail). The build budget and everything after 6037f1df are cleared.

### Traffic buffers on 9.4.1: 17% less main thread on High (12-24)
vehicles' patch 096f8ade (docs/batch/9.4.1-instances/instances-on-be4d3a18.patch) on be4d3a18, on against `?vehinst=0` in one build, WebGL2, loop ms, GPU work left out:

| | off | on | means |
|---|---|---|---|
| High, start 14:00 | 45.0 / 49.0 | 40.6 / 37.6 | -7.9, -17% |
| High, start 22:00 | 46.1 / 52.1 | 41.9 / 39.4 | -8.5, -17% |
| High, Herald Sq | 30.3 (one run; the other had 175 more draws) | 24.2 / 24.7 | -5.9, -19% |
| Low, start 14:00 | 14.8 | 13.3 | -10% |
| Low, start 22:00 | 18.1 | 15.1 | -17% |
| Low, Herald Sq | 11.7 | 9.4 | -20% |

Sent to the GPU: High 2.9-3.3 -> 1.0 MB a frame, Low 0.9-1.4 -> 0.35 MB. Recommended to engine. Not measured: WebGPU, a real graphics card. Pictures were checked by vehicles on their test lot only.

### Texture memory over a long roam (gate added by oversight, 12-24)
15X reported 437 -> 1,104 MB over a 30-minute roam through seven places; not checked here yet. Test: `tools/perf/texroam.ts`, seven places and back to the first, 30 minutes, every live texture listed once a minute with the scene branch that uses it, or as "held" when nothing in the scene does. Pass: after coming back, no more than 10% above the first visit, and never above 700 MB on High.
