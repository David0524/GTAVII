# 9.4 gate: f4bbefd1

f4bbefd1 is 83fe5015 plus 7 commits (no HDR). Compared with local 9.3.4 (ea523d31). WebGL2, SwiftShader, New Game, dialogue + walk, no profiler, no per-draw logging. Runs interleaved, 9.4 first in each pair, one machine, 12-23.

## High: does not pass yet (three runs per build)

| | 9.3.4 | f4bbefd1 | means | gate |
|---|---|---|---|---|
| play median frame, ms | 1067 / 950 / 1050 | 1483 / 1150 / 1133 | +23% | **undecided** |
| play loop CPU median, ms | 48.1 / 33.8 / 51.8 | 58.2 / 44.8 / 42.4 | +8.7% | pass, walk worse |
| - dialogue | 56.9 / 42.5 / 57.5 | 52.7 / 44.4 / 42.2 | -11% | |
| - walk | 36.8 / 30.2 / 37.5 | 60.9 / 45.9 / 44.5 | +45% | |
| draws, dialogue | 578 / 585 / 587 | 686 / 663 / 664 | +15% | pass (oversight's people allowance) |
| draws, walk | 597 / 601 / 592 | 689 / 644 / 654 | +11% | pass (same) |
| card worst frame, s | 4.7 / 4.9 / 5.5 | 7.5 / 6.8 / 6.4 | +37% | **fail**: every new run is above every old one |
| worst frame in play, s | 2.1 / 1.4 / 2.7 | 9.1 / 3.4 / 3.1 | | **fail as a hitch** |
| links in play (NG_EMU, one run) | - | 1 | | pass (at most 5) |
| textures + RTs, MB | 591 / 593 / 594 | 709 / 698 / 708 | +19% | pass |
| GPU process, MB | 1981 / 1962 / 2008 | 2851 / 2781 / 2793 | +42% | needs an explanation |
| page process, MB | 1657 / 1644 / 1658 | 1511 / 1511 / 1523 | -8% | |
| New Game to play, s | 164 / 172 / 163 | 165 / 153 / 148 | -7% | |

- **Frame time is undecided** because the first 9.4 run is much slower than the other two. Medians of the three runs differ by +9.5%, means by +23%, means without the first pair by +14%. Two more pairs are queued.
- **The 9.1 s frame is the player's own car.** 33 s into the walk, `vehicle:bancroft` is drawn for the first time: 23 material builds in that frame, starting with chrome, rubber, underbody and paint. The frames on either side took 2.3 and 2.5 s. Main-loop CPU was 0.8 s of the 9.1; the rest is a blocking wait, most likely the shader programs being built. Engine saw 12.8 s at the same point in one of four runs.
- No 9.3.4 run recorded that car at all, including the 30-minute soak. It showed up in the slowest 9.4 run, whose walk lasted longest (41 s against about 26), so the other two may simply have ended too soon.
- **A new 3.1-3.4 s frame 3 s after play starts** in the other two 9.4 runs: the first near pedestrians, their hair (`hairMH`), skin and shadow versions.
- **The card's worst frames** draw no new objects. They are warm-up slices with 2 to 4 programs each, 6.1-7.5 s; 9.3.4 took 4.3-5.5 s for slices with 2. Which programs is not yet known.
- The boot-lights change did not make shaders larger: the same materials link at 1.003 times the 9.3.4 length (median of 13), and now once instead of two or three times.
- In the NG_EMU run one play frame took 17.4 s (a pedestrian's shadow program). That shim misreports when links finish, so its frame times are not used.

## Medium: does not pass (two interleaved runs per build)

| | 9.3.4 | f4bbefd1 | means | gate |
|---|---|---|---|---|
| play median frame, ms | 750 / 717 | 717 / 733 | -1.1% | pass |
| play loop CPU median, ms | 30.6 / 31.3 | 32.0 / 33.4 | +5.6% | pass |
| - walk | 29.2 / 31.2 | 41.3 / 34.6 | +26% | worse, in both runs |
| draws, dialogue / walk | 587, 567 / 586, 576 | 601, 608 / 651, 608 | +5% / +8% | pass (665, 9.4 only) |
| card worst frame, s | 5.1 / 4.4 | 6.1 / 6.4 | +31% | **fail** |
| worst frame in play, s | 1.3 / 1.0 | **8.1** / 1.0 | | **fail** in one run |
| links in play | 8 / 1 | 19 / 3 | | **fail** in one run (at most 5; 9.3.4 also went over once) |
| textures + RTs, MB | 318 / 307 | 350 / 354 | +13% | pass |
| GPU process, MB | 1362 / 1372 | 1745 / 1674 | +25% | at the limit |
| New Game to play, s | 145 / 143 | 118 / 118 | -18% | |

**The multi-second frames in play are full-detail cars seen for the first time, and not only the Bancroft.** In the bad Medium run `vehicle:tiverton` was built 7 s into the walk (77 material builds up to the end of the run). Its programs then linked one or two at a time and three separate walk frames took 7.7, 8.1 and 7.8 s, with only 40-90 ms of main-loop CPU each. All of the builds in that stretch of the walk were the car's, but the links carry no label, so the match is by time. Across the 9 gate runs without the NG_EMU shim, the two that built a full-detail car in play (Bancroft on High, Tiverton on Medium) had worst frames of 9.6 and 8.1 s; the other seven stayed at 3.4 s or less. The warm-up already shows many car models (`warmPlan`, src/vehicles/index.ts at 6037f1df) but the full close-up version of only two (`HERO_WARM = ['butterfly', 'bancroft_cab']`). Why these two cars were still built in play is not established: the close-up version, the worn paint in the material names, or the plan being cut short are the candidates.

## WebGPU profile: 9.3.4, High, one run
- Of about 400 ms of JS per frame, **295 ms is inside the browser's `writeBuffer`**. The page makes about 1,580 writes a frame (4.9 MB) and 28 submits. The likely reading is that the main thread waits for SwiftShader's slow GPU process to empty the command queue, so **the total is not evidence of desktop lag**.
- The number of writes is real: about 2.6 per draw. On a real machine each costs far less, but it scales with draws, so merging draws helps here too.
- The game's own resources do not grow during play: live buffers 221 -> 241 MB, textures 599 -> 605 MB, about one new bind group a frame. The GPU process growth in the long run is therefore not explained by game resources that are created and never destroyed. It may be the browser or SwiftShader.
