# What each step of the visual work costs

**OPEN again (12-30-2026).** The game stays on its own engine, for Steam (docs/PLAN.md on claude/awesome-keller-i9tmmu). All figures: software rendering, WebGL2, compare builds only.

## Corrections: figures of mine that were wrong, void or are in doubt
| what I said | what holds |
|---|---|
| Low, main thread +51% against 9.4 (12-24) | only for a walk that jumps metres a frame; at a player's speed the typical frame equals 9.4 |
| Vehicles, dense Fifth on Low +13% / +8% (12-24) | from one visit; eight visits gave +3.1% |
| 029681ec6 "22 to 39% cheaper" standing (12-24) | never sent as a finding: different cars and people in view |
| The Corwin on Low +22%, +29%, +11.5% | **void**: fronts drawn double, one camera inside a room |
| Fifth step on Low passes (+2.0%, -8.6%, -1.4%), all of 7e2461348 on Low | **void**: 47 fronts still on their way |
| Broadway W 37th "does not count", "a fault of the game" (12-30) | it counts: a smaller set of fronts waits there on purpose |
| HDR look without baked light is free on Low | small but not free: about +3% standing, +4.6% walking on c96fa64fc |
| High crashes while walking | the test machine's memory with two pages, not the game |
| **Baked light on High 2.5 ms main thread, +10 to 11% frame** | **OPEN**: not checked whether it was still blending in, which costs extra; to be measured again on KIT |
| Vehicles fc837f1c5 against KIT on High, first run (12-31): -0.3% frame, -1.3% main | **void**: the KIT session had no interiors at all. Run again with rooms on both sides, see below |
| KIT on High, main thread +1.0% (12-30), then +4.4% (12-31) | **NO RESULT, closed.** Each came from one start a side. PERF, four starts a side at three places, day and night: the starts go both ways, KIT lower in four of six (docs/perf/kit-main-thread.md on claude/perf-74) |
| Every main thread figure on High from one start a side, vehicles' -0.6% too | the ranges given hold only what varies within a start. Small differences (a few ms) are not shown by them. From now on: three or more fresh starts, tools/timing/starts.ts |
| **Every comparison of game builds up to 12-30**, High and Low, on this page and in the raw readings | **UNCONFIRMED** on one point: nobody checked that the rooms had loaded in each session. Rooms ready before the street sim were lost for the whole session, in about 2 starts of 7 by sim's count with the title skipped, as this timer does. If that rate held here, about half the comparisons had a side without rooms. Worked out, not counted. Sim's fix is fd8cf0e7c; from 12-31 the timer checks it and both sides carry the fix |
| Own engine's lamps, main thread about +5 ms | **OPEN**: repeats differ too much; needs both states in one page |

## THE TOTAL: KIT 9d09e5531 against 9.4 (2dc7a0e1) on High, 12-31, four fresh starts a side
Each as it ships: 9.4 plain, the KIT with `look=hdr&gi=1`. WebGL2, software rendering, 960x540, clear, standing, one visit a place, day and night in each start. Mended timer.
Rooms the same on both sides in every start (0, 5, 4). Of 48 blocks 2 had one shader still linking. Each start counts as one reading; in brackets the lowest and the highest start.

| | frame | main thread | cars within 60 m, 9.4 > KIT | people | draws |
|---|---|---|---|---|---|
| **all places** | **+63.5%** (62.8 to 64.9) | **+58%** (50 to 67) | | | |
| W 23rd, day | +68% (65 to 69), 1837 -> 3089 ms | +103% (96 to 109), 20 -> 40 ms | 61 > 24 | 273 > 209 | 498 > 454 |
| W 23rd, night | +56% (54 to 65) | +39% (21 to 46) | 31 > 17 | 218 > 149 | 510 > 400 |
| Fifth, day | +47% (42 to 51), 1673 -> 2455 ms | +40% (32 to 49) | 55 > 31 | 233 > 206 | 667 > 494 |
| Fifth, night | +57% (45 to 60) | +38% (29 to 43) | 37 > 32 | 162 > 112 | 648 > 513 |
| Times Square, day | +87% (78 to 96), 1054 -> 1979 ms | +92% (85 to 99) | **0 > 24** | **4 > 101** | 341 > 308 |
| Times Square, night | +77% (69 to 94) | +75% (60 to 86) | **0 > 25** | **4 > 61** | 352 > 280 |

| | frame typical | longest of 96 | main typical | 99th percentile | longest | over 50 ms |
|---|---|---|---|---|---|---|
| 9.4 | 1667 ms | 2248 | 22.4 ms | 40 | 87 | 0.3% |
| KIT | 2504 ms | 3604 | 34.5 ms | 68 | 119 | 3.4% |

**The streets are not equal.** Times Square is an empty street in 9.4. At W 23rd and Fifth the KIT is dearer with FEWER cars and people, so there the crowd is not the reason. The same with empty streets (`sim=0`) follows.
Triangles went down (3.18 -> 2.66 M in the middle) and draws too, so the cost sits in what a pixel costs, not in how much is sent; that is a reading of these numbers, not a measurement.
Not measured: Low, rain, walking, a real graphics card. The older +35% (044040817) had one start, other places and no check of rooms: do not take the difference as growth.

## A fault in my timer: the first frame of every block (found 12-31)
The renderer is made to finish before a block starts, and a frame's time holds the drawing of the frame before it. So the first frame of each block showed the main thread alone:
about 30 ms on High instead of 2000 to 3000. That was a quarter of the frame readings on High standing, 7 to 17% on Low. They pulled the middle, mostly towards no difference.
Mended in pair.ts, and checked by PERF against an outside clock on Low and High: time per frame agrees within 2%, one block with a very long frame 6.5%. **Every frame figure further down this page that was given before 12-31, 08:57 UTC is the old one**; all 104 comparisons, old and corrected, are in timing-runs/first-frame.txt.
Half of them move by 0.6 points or less. Main thread figures are not touched. Void and unconfirmed runs stay so (rooms). Those that matter most:

| High | frame as given | corrected |
|---|---|---|
| **044040817 against 9.4, the look we ship** | +21.6% | **+34.9%** (20.9 to 57.2) |
| 044040817 against 9.4, film look | +14.2% | +26.9% (11.8 to 41.4) |
| 5ce7563fb against 9.4 | +14.9% | +23.3% (9.8 to 51.4) |
| baked light on against off, 5b1ace231 | +10.0% | +14.2% (8.5 to 17.3) |
| baked light on against off, 15b9e197f | +11.2% | +11.5% (9.6 to 11.9) |
| c96fa64fc against 9bcaf1b92, clear | -16.7% | -17.7% (-19.0 to -15.8) |
| the same in rain | -21.4% | -21.4% (-24.3 to -19.8) |
| 9bcaf1b92 against 044040817 | -14.1% | -10.9% (-20.3 to 1.6) |

## First readings on High (12-31): one start a side, enough to join, not a verdict
Rule (oversight, 12-31): a step joins if frame and main thread are both under +5% in one start; the verdict comes per KIT with three fresh starts.
Base: d4fec54a6, the integration commit both branches grew from; rooms fix on both sides; `look=hdr&gi=1`, clear, standing. First frames of blocks left out.

| step | place | frame | main thread | draws | triangles | joins |
|---|---|---|---|---|---|---|
| vegetation 99fe83c69, 18:00 | both, 8 visits | **+1.4 to +3.8%** | **+4.9%** | +1.3% | +6.2% | **yes, just** |
| | park (88, -160) | visits 1.02 0.97 1.05 1.05 | +6.6%, 27.2 -> 29.0 ms | 374 -> 379 | 2.76 -> 3.03 M | |
| | Fifth, W 23rd | visits 1.06 0.92 1.17 0.97 | +3.2%, 31.3 -> 32.3 ms | 432 -> 438 | 2.63 -> 2.66 M | |
| streets' new road 62455bb7c, day and night | both, 12 visits | **+2.8 to +4.3%** | **+0.1 to +0.4%**, 34.0 -> 34.0 ms | +1.3% | +0.9% | **yes** |
| | (17, -52), W 23rd | -0.1 to +1.5%, visits 1.04 1.00 1.03, night 1.03 0.89 0.95 | | 449 -> 459 | about equal | |
| | (-14.6, -24.6), Fifth | **+4 to +6%**, visits 1.10 1.02 1.06, night 1.06 1.06 1.06 | | 520 -> 527 | about equal | |

A frame figure with two numbers was worked out in two or three ways from the same readings (frame by frame, visit by visit, places pooled); the width between them is part of what is not known.
Streets: rooms the same on both sides; cars 33 -> 40 at Fifth by day, 26 -> 35 at W 23rd by day, so part of the cost there may be cars; at night cars were equal and Fifth still +6%.
Vegetation: cars and people about equal (8 and 9 cars, 46 and 42 people in the park; 29 and 28, 113 and 119 at W 23rd). No room is near either place. Scene complete in all blocks.
Not measured: rain, Low, a walk, against KIT; vegetation also not at night.

## High with the same rooms on both sides (12-31)
Every side carries sim's fix for lost rooms (fd8cf0e7c), added on the test machine. `look=hdr&gi=1`, clear, day and night, standing, one start a side.
Software rendering: compare, never read as a frame rate. Ranges are 95%.

| pair | place | visits a side | frame | main thread | cars | people | rooms |
|---|---|---|---|---|---|---|---|
| vehicles fc837f1c5 / KIT ec4861d42 | both | 6 | **-5.1%** (-8.6 to -1.8) | **-0.6%** (-2.2 to 1.3) | 34, 36 | 231, 236 | same |
| | W 23rd | 3 day + 3 night | -1.8% (-8.7 to 0.9) | +1.7% (-1.0 to 4.3) | 34, 33 | 250, 244 | same |
| | Fifth | 3 + 3 | -7.1% (-9.9 to -3.6) | -2.1% (-4.4 to 0.4) | 35, 36 | 225, 230 | same |
| KIT / c96fa64fc | both | 6 | **-3.1%** (-4.7 to -1.3) | **+4.4%** (1.8 to 6.7) | 21, 20 | 126, 123 | same |
| | W 23rd | 3 + 3 | -4.5% (-6.4 to -1.6) | +2.7% (0.5 to 4.9) | 19, 21 | 171, 170 | same |
| | Times Square | 3 + 3 | -2.2% (-4.0 to 0.5) | **+6.7%** (3.5 to 11.6) | 22, 20 | 76, 82 | same |
| KIT / c96fa64fc | Sixth, W 30th | 8 | -13.9% (-18.5 to -11.5) | +9.0% (7.0 to 11.8) | 23, 24 | 184, 180 | **4 against 0** |

| frame, ms | typical | longest of 36 | main typical | main p99 | main longest |
|---|---|---|---|---|---|
| KIT, beside vehicles | 2437 | 3548 | 27.8 | 77 | 96 |
| vehicles | 2417 | 3291 | 28.2 | 81 | 114 |
| c96fa64fc | 2383 | 3148 | 26.7 | 92 | 118 |
| KIT, beside c96fa64fc | 2233 | 3171 | 27.1 | 91 | 269 |

**One start a side, so the main thread columns prove nothing at this size** (PERF, 12-31), KIT's +4.4% and vehicles' -0.6% alike; averaged another way the same vehicles readings give +2.1%. The ranges cover only what varies within a start. A few blocks had shaders still linking; without them the frame figures are -5.1% and -3.4%.
**Sixth is not a like-for-like pair.** KIT closed the doors of b3499's four shops there in 6bd05904b ("120 closed where a house of 1974 stands in front or no room is behind"), so no rooms load.
Its frame figure includes four rooms fewer to draw; its main thread is dearer although there is less to do.
Not measured: against 9.4, equal streets (`sim=0`), Low, rain.

## Own engine, step 1: street lamps with shadows (12-30), 6e3f6b37c, ?lamps=old against ?lamps=new
WebGPU on own engine's faster software card, High, look we ship, 22:30, clear, **480x270**, standing at Fifth and W 23rd (-14.6, -24.6, yaw 82). One page at a time (8 GB each), each from a fresh start, 8 pictures and 80 main-thread frames a run, scene complete in every run (rooms behind windows not checked).
| run | frame, ms | drawing process, CPU ms a frame | main thread, ms | cars, people | draws |
|---|---|---|---|---|---|
| old, 1st | 6815 | 28882 | 14.8 | 34, 188 | 602 |
| old, 2nd | 6468 | 26748 | 16.2 | 29, 164 | 594 |
| new, 1st | 7514 | 31471 | 17.8 | 33, 194 | 709 |
| new, 2nd | 7637 | 32914 | 22.6 | 33, 194 | 709 |
| new, 10 ms added | 7474 | 30469 | 32.4 | 32, 187 | 709 |

**Frame: about +14%** (every new run above every old one, +10 to +18%). **Main thread: more, size open**: +1.6 to +7.8 ms, middle about +5 ms. Draws about +110.
**The proof is only half passed.** Frame repeats within 2 to 5%. Main thread does not: the same side gave 17.8 and 22.6 ms, and the added 10 ms read as 9.8 to 14.6. So the direction is safe, the main-thread figure is not one to decide on. 2 maps of people and cars were drawn in every frame, in the 16 timed pictures one house map was drawn again.

## Newest: KIT ec4861d42 against c96fa64fc (12-30), clear, day and night
Cars and people within 60 m were about equal on both sides, so this step can be judged by itself.
| | frame | main thread | cars, people |
|---|---|---|---|
| **High, look we ship**, W 23rd and Times Square, four visits each | **-0.4%** (-2.5 to 1.3) | **+1.0%** (-2.5 to 5.3) | 19 -> 19, 107 -> 104 |
| - W 23rd (17, -52) | -3.8% (-7.9 to -0.4) | +2.8% (-2.1 to 7.4), 35.3 -> 35.8 ms | |
| - Times Square (-588, -1728) | +1.0% (-0.1 to 6.5) | +0.1% (-4.1 to 4.4) | |
| High, Sixth at W 30th, two visits | -11.5% (-15.0 to -9.0) | **+5.0%** (2.2 to 12.9), 29.3 -> 31.3 ms: repeat | 23 -> 23, 123 -> 118 |
| High, Broadway at W 27th, two visits: **does not count**, baked light incomplete on both builds | (+10.9%) | (-9.1%) | |
| **Low, both ?look=hdr&gi=0**, standing at those four places, six visits each | **-2.2%** (-4.3 to -0.8) | -3.0% (-4.6 to -1.5) | |
| Low, walk at 1.5 m/s | -1.6% (-10.9 to 0.8) | -1.6% (-4.9 to 2.5) | |
| Low, walk, KIT in its look against c96fa64fc in film: what a player gets | +2.1% (-2.9 to 4.9) | -3.9% (-11.2 to 0.6) | |
| **Low, walk, KIT against 9.4** | **+6.7%** (3.3 to 18.1) | -0.5% (-15.9 to 15.4) | |

The HDR look without baked light on Low is not quite free: on c96fa64fc +4.6% on the walk (3.9 to 5.9) and about +3% standing. On 9bcaf1b92 I had measured +1.8% (-0.3 to 2.9).
At W 23rd on High one block a side had the baked light still blending in.

## Newest: the streets step c96fa64fc against 9bcaf1b92 (run 12-25, read 12-30), with the check of the fronts
**Low** (film look):
| | frame | main thread |
|---|---|---|
| walk at 1.5 m/s round Madison Square, clear, fronts complete in all blocks | **-8.0%** (-9.4 to -1.8) | -4.5% (-14.5 to -0.2) |
| standing, clear: Broadway W 37th -17.8% (-24.6 to -6.3), Times Square +2.5% (-1.2 to 5.3), Greeley Square -3.7% (-9.4 to -1.1) | -3.1% (-6.9 to -1.0) | Broadway -6.7%, Greeley -11.4%, **Times Square +14.8%** (7.2 to 18.8): 16 cars near instead of none |
| standing, rain: Broadway -1.4% (-8.2 to 8.8), Times Square +1.3% (-1.2 to 3.1), Greeley Square -5.3% (-7.9 to -0.6) | -1.3% (-3.9 to 2.1) | Broadway +3.4% (-0.8 to 10.3), Greeley -6.0%, **Times Square +11.4%** (5.9 to 15.2): 15 cars instead of none |
| **c96fa64fc against 9.4**, same walk, clear | **+10.2%** (6.9 to 15.6) | -3.0% (-13.0 to 22.6), 99th percentile 17.3 against 13.3 ms |
| 9bcaf1b92 against 9.4, same walk, clear | +16.6% (14.4 to 20.3) | -2.9% (-8.9 to 43.8) |

Passes on Low (limit +5%). One walk of 48 poses; on 12-25 the same walk, weather not fixed, gave 9bcaf1b92 +27.3% against 9.4, so runs differ by more than their ranges say.
Broadway at W 37th counts after all: the set of fronts that "waited" there is a smaller one that waits on purpose after fronts have left, and held nothing back (engine, 12-30; my records show no front pending or missing). The check knows that case now.
**High** (12-30, look we ship, clear, standing, four visits a place, fronts complete in all 16 blocks; baked light not checked):
| | frame | main thread | cars within 60 m |
|---|---|---|---|
| both places | **-16.7%** (-18.5 to -10.1) | **+1.7%** (-1.1 to 6.3) | |
| W 23rd (17, -52) | -11.8% (-17.4 to -6.5) | -3.0% (-6.7 to -1.1), 36.8 -> 35.1 ms | 38 -> 19 |
| Times Square (-588, -1728) | -18.2% (-19.0 to -11.6) | **+10.8%** (7.3 to 15.0), 14.8 -> 16.3 ms | 0 -> 17 |

**High in rain** (look we ship, two visits a place, day and night; fronts complete; baked light not yet blended in for one block a side, both at W 23rd by day):
| | frame | main thread | cars | people |
|---|---|---|---|---|
| both places | **-21.4%** (-25.1 to -19.1) | +8.4% (-13.3 to 18.4) | | |
| W 23rd (17, -52) | -25.5% (-29.4 to -23.9) | -15.5% (-20.4 to -13.3), 37.0 -> 31.0 ms | 34 -> 17 | 199 -> 99 |
| Times Square (-588, -1728) | -18.4% (-20.8 to 13.7) | **+23.6%** (17.9 to 29.0), 15.1 -> 19.1 ms | 0 -> 18 | 9 -> 64 |

The step gives Times Square its traffic lanes and redraws those at Madison Square, so the two builds do not show the same traffic: the main thread at Times Square pays for cars that were not there before, and part of the gain at W 23rd is fewer cars.

## The High walk's crash: the test machine's memory (12-30)
High, WebGL2, look we ship, real-time walk of 2.5 minutes round Madison Square by day, memory read every 3 to 5 s:
| | most for the page | most for the drawing process | most together | ended |
|---|---|---|---|---|
| c96fa64fc alone | 3.6 GB | 3.6 GB | 7.0 GB | fine |
| 9bcaf1b92 alone | 4.2 GB | 3.7 GB | 7.7 GB | fine |
| two pages of c96fa64fc | 4.0 GB | 3.6 GB | 13.3 GB | killed by the system for lack of memory (kernel log, oom-kill, 3.96 GB page) |

One page alone rises while the streets load and then stays level; no sign of a leak in 2.5 minutes, which says nothing about hours. The two crashes with five places on 12-25 were not logged; the same cause is likely. In software the drawing process holds what would sit on a graphics card.
So High walks are timed one page at a time.

## State of every figure at the end
| Figure | State |
|---|---|
| High, 044040817 against 9.4, look we ship: frame +21.6% (16.8 to 40.8), main thread +36% (33 to 44); film look +14.2% / +24.2% | Best total for High. Fronts seen complete at the two W 23rd views, not looked at in the park, on Fifth, or in 9.4 |
| High, W 23rd (17, -52): the vehicles are the largest cost, their merged shader about 0.5 s of 3.3 s in software | Stands (029681ec6, 044040817). The repeat on 9bcaf1b92 was cut off without a reading |
| High, 029681ec6 at W 23rd +43.8%; not anisotropy, not the ground shader at (17, -52) | Stands |
| High, baked light on against off: +10.0% / 2.6 ms (5b1ace231), +11.2% / 2.5 ms (15b9e197f); HDR look alone nothing measurable | One build against itself; fronts not looked at |
| Low, 9bcaf1b92: HDR look with baked light +21.5%, without +1.8% (-0.3 to 2.9) | One build against itself, has the fix for the fronts; fronts not looked at |
| Low, walk against 9.4: 044040817 +25.5% and +20.5% | Stands, 9.4's own fronts not looked at |
| Low, walk against 9.4: 9bcaf1b92 +27.3%, 5b1ace231 +15.4%, dcde3ebf5 +45.9%; houses step; edge streets | Unconfirmed |
| Low, 7e2461348, and with it the Fifth step on Low | **VOID** |
| The Corwin on Low (+22%, +29%, +11.5%; PERF's +22.4%) | **VOID** |
| Low, vehicles' newest 5e32dfb48 +2.0% (0.2 to 5.4); weather's merge +12.3% / +13.4%; the merge list of 12-24 | Fronts not looked at. These trees hold the older, smaller sets of fronts |
| Low, main thread +51% against 9.4 | True for the fast walk only; at a player's speed the typical frame equals 9.4 |

**Never measured:** a real graphics card, WebGPU, Medium, Ultra, High while walking, c96fa64fc (the frozen build), which steps brought High's +24 / +36% main thread, what in baked light costs the 2.5 ms, overdraw (the count in parts.ts does not work), rain.

Raw readings of every run: `docs/perf/timing-runs/raw.tar.gz` (hide.py and an.py there made the tables). Tools: `tools/timing/pair.ts`, `tools/timing/parts.ts`.

## What to keep for measuring in Unreal
1. Prove the tool first: the same build twice, and a known extra load that must show.
2. Take turns between builds on one machine; never compare runs from different sessions.
3. Give the range and the worst frames beside the typical frame.
4. Check that the scene is complete before AND after the clock runs, and that both sides draw the same things. That check came too late here and cost several results.
5. Stand where the step changed something, and visit each place several times: who happens to drive past changes a frame by 30%.
6. Walk at a player's speed. A camera that jumps measures loading.


WebGL2, software rendering (no graphics card): these numbers compare builds, they are not frame rates. Tool: `tools/timing/pair.ts`, builds alternating on one machine, same camera poses. All frame figures are typical frames (medians). "Range" is a 95% range from resampling the frames; it does not cover differences between runs. The same build against itself has differed by up to 2.5%, so steps under about 3% are not certain.
Frame time here is nearly all pixels, so main thread is always given beside it. Limit on Low: +5% frame time a step; goal: within 5% of 9.4.

**Defaults changed with 7e2461348 (12-25):** HDR look and baked light are on by default on Medium, High and Ultra. Runs on newer builds name ?look and ?gi on both sides; every figure for High below that does not say otherwise is today's film look without baked light, from older builds.

## Which figures stand: the modelled fronts (12-25, 19:00 UTC)
`whenIdle()` does not wait for the modelled fronts, and builds before 9bcaf1b92 could draw a new set over the plain houses for up to 600 frames (PERF). I ran the old way again and wrote down the fronts' state before and after each timed block:

| | fronts | so |
|---|---|---|
| High, W 23rd, 029681ec6 and 044040817 | complete in 8 of 8 blocks (60 s warm-up) | **stands** |
| Low, walk, 029681ec6 and 044040817 | complete in 8 of 8; only programs linking and streets loading, as on any walk | **stands** |
| Low, walk, **7e2461348** | a set waiting with 47 fronts on their way in **4 of 4** | **VOID**: every Low figure with 7e2461348, so the Fifth step on Low (+2.0%, -8.6%, -1.4%) and 7e2461348 against 9.4 |
| Low, the Corwin (5ce7563fb, 029681ec6) | not checked by me; PERF found double drawing there, and the camera (-270, -640) stands inside a room | **VOID**: +22%, +29%, +11.5% |
| All else (9.4, 5ce7563fb, dcde3ebf5, 5b1ace231, 9bcaf1b92, High's park and Fifth views, the four places of the houses step) | not checked | unconfirmed; High had the same warm-up |

From now on the timer waits for complete fronts by PERF's shared rule and counts the blocks where they were not.

## Where we stand against 9.4 (12-25)
| | frame | main thread |
|---|---|---|
| **High, 044040817, the look we ship** (hdr, baked light), standing | **+21.6%** (16.8 to 40.8) | **+36%** (33 to 44), 20.3 -> 28.4 ms |
| High, 044040817, film look, no bake | +14.2% (9.2 to 33.4) | +24.2% (19.8 to 29.2) |
| **Low, 9bcaf1b92**, film look, walk at 1.5 m/s | **+27.3%** (24.1 to 32.7) | -10.6% (-23.3 to 26.2) |
| Low, 044040817, walk (two runs) | +25.5% (22.8 to 28.4), +20.5% (18.6 to 24.6) | no more than 9.4 |

High by view, shipping look: W 23rd (17, -52) +122% (114 to 127), W 23rd (-56, -42) +54% (38 to 58), park (48, -103) +15% (8 to 21), Fifth (-26, -70) +13% (3 to 18).

### Newest steps
| Step | Low, frame | High, shipping look |
|---|---|---|
| Fifth 044040817 against 7e2461348 | walk +2.0% (-3.0 to 4.0); W 29th -8.6% (-11.0 to -3.8); W 33rd -1.4% (-4.5 to 0.9) | running |
| Houses of 1974 9bcaf1b92 against 044040817 (fronts still off at three of the four places) | walk +3.6% (1.7 to 7.0); Sixth W 30th +8.7%, Sixth W 28th -5.6%, Broadway W 27th -4.4%, Madison E 33rd -9.1% | frame -14.1% (-20.5 to -2.5), main -6.2% (-9.4 to -1.9) |

### Baked light and the look
| | frame | main thread |
|---|---|---|
| High, 15b9e197f (fewer driver questions), gi=1 against gi=0 | +11.2% (9.1 to 11.9) | +9.4% (6.9 to 12.7), 2.5 ms |
| Low, 9bcaf1b92, look=hdr with bake against film | +21.5% (19.7 to 24.4) | +24.8% (20.9 to 29.5) |
| Low, 9bcaf1b92, look=hdr&gi=0 against film | +1.8% (-0.3 to 2.9) | -1.4% (-4.4 to 1.5) |

15X's still tables (?stilltables, 044040817, Low walk): main thread -7.2% (-10.0 to 14.4), not proved.

## Low, walk, largest first

| Step | Commit | Frame, against the step before | Main thread, against the step before | Frame, against 9.4 | Main thread, against 9.4 |
|---|---|---|---|---|---|
| Weather's merge (also vegetation, lamps) | 8191bb40 | **+11.9%** (9.8 to 15.0) | +20.5% (17.0 to 27.1) | +14.2% | +23.3% |
| Vehicles + haze on car shadows | 3cc15850 | **+11.1%** (5.1 to 19.8), **+14.1%** (7.8 to 21.9) | -14.8%, -13.0% | +24.7% | +18.2% |
| Exteriors | 077727c1 | +2.2% (0.6 to 3.4) | +1.1% (-5.7 to 5.8) | +2.2% | +1.1% |
| Baked light, off by default | 42235099 | +2.1% (0.8 to 3.8) | +7.1% (1.4 to 13.9) | +15.5% | +22.5% |
| Mission set 4 | 810772a2e | +2.0% (0.3 to 5.0) | -1.1% (-7.1 to 3.8) | +30.4% | +33.3% |
| Vegetation | 7e27deac | +1.2% (-0.2 to 4.0) | +0.1% (-4.7 to 4.6) | +15.2%, +15.4% | +26.7%, +20.3% |
| Characters | fb39ee99 | +0.8% (-0.8 to 1.9) | -5.3% (-12.0 to 0.6) | +17.4% | +23.5% |
| Baked light 7ad39ef6 | 31b9d9223 | +0.8% (-0.6 to 2.3) | +5.6% (-0.2 to 8.9) | +23.2% | +30.5% |
| W 33rd, baked light format, room light, 9.4.2, clear air | 029681ec6 | +0.6% (-2.9 to 2.8) | -8.6% (-15.1 to 2.3) | **+32.2%** (24.9 to 37.8) | +51.4% (33.1 to 70.6) |
| Light step | b19252a19 | -0.4% (-3.4 to 1.4) | -8.4% (-14.1 to -0.4) | +21.8% | +22.2% |
| KIT 1.1 + streets | 867c1bf6a | -6.2% (-13.1 to -0.9) | +15.5% (3.7 to 23.9) | +22.1%, +27.1% | +33.6%, +19.5% |
| f73a34fe0, 84154f935, 40c9295a5, 890d7c3a3, a462222ca | | not measured yet | | a462222ca +28.0% (22.0 to 36.7) | a462222ca +57.8% |

This walk moves metres a frame, so loading counts too much in its main-thread figures.

## 5ce7563fb (Tenderloin fronts, hair, faces, streets) and KIT 1.4, 12-25
| Low | against 029681ec6 | against 9.4 |
|---|---|---|
| 5ce7563fb, walk at 1.5 m/s round Madison Square (two runs pooled) | +0.9% (-1.4 to 3.4), main thread +6.3% (2.4 to 10.0) | +30.4% (26.3 to 34.1) |
| 5ce7563fb, **standing at the Hotel Corwin** | **+22.0%** (16.6 to 27.6) | **+29.0%** (21.4 to 36.1), main thread +8.8% (3.0 to 12.0) |
| 029681ec6, standing at the Corwin | | +11.5% (1.8 to 16.8) |
| KIT 1.4 (9722a303b merged onto 029681ec6), same walk | +1.1% (-1.3 to 4.8), main thread +0.8% (-6.6 to 2.3) | +31.7% (28.8 to 34.7) |

PERF, same tool and cameras: all of the Corwin's +22% came with the Tenderloin fronts (3b9be57c5 alone +22.4%).
The walk does not pass through the Tenderloin: only the Corwin views show that step's cost.
Main thread on that walk: typical / 99th / longest: 9.4 15.4 / 23.7 / 51 ms; 029681ec6 15.9 / 38.0 / 885; 5ce7563fb 16.9 / 35.7 / 927; KIT 1.4 15.9 / 35.4 / 889. The bus patch is in none of them.

## Low, 12-25: light step, edge streets, vehicles' newest
| | frame | main thread |
|---|---|---|
| 5b1ace231 against 9.4, walk at 1.5 m/s | **+15.4%** (10.4 to 19.3) | +6.8% (-11.5 to 24.6), longest 119 ms |
| dcde3ebf5 against 9.4, same run | +45.9% (42.4 to 52.1) | +13.7% (-2.3 to 34.6), longest 526 ms |
| 5b1ace231 against dcde3ebf5 | -17.5% (-21.7 to -13.3) | -8.7% (-14.6 to 1.5) |
| PERF's cheaper ground, on against ?groundlite=0 | -18.8% (-20.5 to -15.6) | |
| Edge streets on against ?fringe=0 (dcde3ebf5): east (215, -31) | +1.6% (0.6 to 3.7) | |
| - west (-1270, -31) | +8.8% (1.0 to 13.6) | |
| Vehicles 5e32dfb48 in the step tree against fb39ee99, walk | **+2.0%** (0.2 to 5.4) | -19.3% (-29.5 to -15.6) |
| - two moving cars in full detail, on against ?movpromo=0 | +5.6% (2.0 to 8.8) | |

One walk of 48 or 72 poses each. In the edge pictures it is not clear how much of the new streets is in view.

## High, standing, warmed up: first figures
**5ce7563fb against 9.4: frame +14.9% (8.5 to 31.3), main thread +6.3% (2.5 to 10.0), 33.1 -> 36.0 ms.** Draws -16%, triangles -24%. The middle hides two groups; each spot was visited four times (day and night twice):
| spot (x, z) | frame | 9.4 -> new |
|---|---|---|
| W 23rd (17, -52) | **+78.6%** (58.5 to 106.6) | 2110 -> 3823 ms |
| W 23rd (-56, -42) | **+41.8%** (24.1 to 59.2) | 1899 -> 2677 ms |
| park's south end (48, -103) | +7.0% (5.7 to 9.8) | 2630 -> 2833 ms |
| Fifth (-26, -70) | +3.0% (-6.4 to 9.9) | 2488 -> 2564 ms |

**The W 23rd cost is older than the Tenderloin step:** 029681ec6 against 9.4 at those two spots: frame +43.8% (39.9 to 62.9), main thread +11.7% (5.3 to 15.2), CPU time of the drawing process +65%, draws -10%, triangles -16%. So it is pixel work.
Two causes ruled out at (17, -52), and one found for (-56, -42):
- **Not anisotropic filtering** (dear in software only): held at 1 on both sides the gap stays, +69.4% (47.6 to 79.8), against +63.7% (42.0 to 70.1) with normal filtering.
- **Ground shader's repeated texture reads** (weather's fix, 8eccc60ca against 7ce60eca6): -16.5% (-19.7 to -10.1) at (-56, -42), nothing at (17, -52), -1.2% (-3.4 to 1.1). Both views together -5.3% (-13.0 to -2.2).
The figures above are in today's look without baked light on both sides.

- **Cause at (17, -52): the vehicles.** 029681ec6 against 9.4, one part left out at a time, by day, 3 rounds; frame ms that disappear, 9.4 -> new: vehicles about 0 -> 1056, new fronts 41 -> 133, parks 806 -> 862, sky 80 -> 131, all others no growth. The frame grew 2041 -> 3723 ms; about 0.5 s is not explained by single parts.
- **Which part of the vehicles** (029681ec6 / 044040817, frame 3401 / 3323 ms, noon, 3 rounds, ms that disappear): all vehicles 892 / 752; merged cars left out 536 / 316; **merged cars painted flat, shape kept 503 / 491, so it is their shader per pixel**; car shadows 85 / 246 (scatters); near cars in full detail roughly 350 to 450 by difference (the direct reading, 721 / 713, also caught unnamed meshes of other systems). Parts do not add up exactly: hiding one uncovers what is behind.
- fb39ee99, the step just before vehicles, against 9.4: both views +4.3% (0.7 to 9.4), (17, -52) +7.1% (-1.7 to 22.2), (-56, -42) +2.8% (1.1 to 9.4); main thread +20.5% (17.7 to 28.2).

**The look we ship, on 5b1ace231**, park's south end (48, -103) and W 23rd (17, -52), day and night:
| | frame | main thread | park | W 23rd |
|---|---|---|---|---|
| ?look=hdr&gi=0 against today's look | day -1.6% (-3.8 to 0.2), night +0.2% (-3.8 to 6.9) | +2.1% (-0.7 to 5.6) | -0.2% (-1.6 to 1.2) | -3.5% (-7.8 to 6.2) |
| ?look=hdr&gi=1 against ?look=hdr&gi=0 | **+10.0%** (7.1 to 15.4) | **+10.5%** (7.0 to 12.9), +2.6 ms | +7.6% (5.7 to 14.7) | +13.4% (8.5 to 17.3) |

Street furniture in full within 12 m (5ce7563fb, default against ?nearprops=0), Seventh / W 28th and Fifth / W 23rd: frame -0.8% (-1.9 to 1.9), main thread -0.8% (-2.6 to 1.7): no measurable cost.

### At a player's speed (1.5 m/s), main thread, 6 stretches day and night
| | typical | 99th percentile | longest | frame time against 9.4 |
|---|---|---|---|---|
| 9.4 | 11.2 ms | 17.4 | 41 | |
| 029681ec6, in the run twice | 10.9 / 11.1 | 22.0 / 20.7 | 489 / 536 | +31.2% (26.7 to 34.0), +34.3% (31.4 to 40.3) |
| 029681ec6 + 15X's bus patch | 10.8 | 19.6 | 111 | +31.7% (28.5 to 33.5) |

So the typical main-thread frame equals 9.4 and only the worst frames grew. The longest ones are one or two events a build.

## Splits
**Weather** (8191bb40, on against off): cloud shadow +3.9% (3.0 to 4.9), haze +2.1% (0.9 to 3.8), steam and wind nothing measurable (-1.9 to 2.2); all four +7.4% (5.1 to 8.9). With all four off the merge still costs +6.6% (3.7 to 8.7): vegetation, lamps and wet street, not separated yet.

**Vehicles** (3cc15850, switch off): ?vehmerge=0 +1.0% (-1.9 to 3.9), ?vehinst=0 +0.9% (-2.0 to 4.1), ?vehfar=0 +1.9% (-1.1 to 4.3): none holds the cost. Merging saves main thread (+20.8% without it, 10.3 to 35.4).

**Vehicles' new code** (src/vehicles of 823abc670 in a70061cd) against fb39ee99:
| | walk | standing at W 23rd, Herald Square, Fifth |
|---|---|---|
| default | +6.7% (4.7 to 8.5) | +4.4% (3.3 to 5.6), main thread -18.7% |
| ?vehbranch=0 | +9.3% (6.1 to 13.2) | +5.4% (4.3 to 6.8) |
| ?vehmerge=0 | +10.5% (7.0 to 14.9) | +3.6% (2.8 to 4.6), main thread +0.9% |

Dense Fifth again with eight visits a side, 28 cars near: old merge a70061cd +3.2% (2.5 to 4.7), new code +3.1% (1.9 to 4.8), main thread -17.4%. This replaces the earlier +13% and +8% from one visit.

## Is the tool right?
- **Low**, same build twice, 120 frames: frame -0.2% (-0.9 to 1.3), main +1.8% (-1.3 to 4.4). 10 ms added reads +10.2 ms. Extra pixel work reads +10.9% on frame, +1.9% on main.
- **High**, standing still after a warm-up (`--stations=4 --warm=60 --reps=2`): frame +0.6% (-0.7 to 4.0), main +1.8% (-0.7 to 4.8). 10 ms added reads +10.4 ms; frame +9.5%. Passed.
- **High, walking**: failed (same build -11.8% on main thread); not used.
- **Real-speed walk on Low**: same build twice, frame +2.5% (1.5 to 4.6), main +0.9% (-4.0 to 3.3).
- `split.ts` repeats frame time within 1% but main thread only within 8%: not used.

## Not measured
Medium, High while walking, which part of the visual work costs +42 to +79% on W 23rd on High, which part costs +22% at the Corwin, the ten worst frames with their causes, WebGPU, a real graphics card.
