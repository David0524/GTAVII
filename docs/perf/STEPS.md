# What each step of the visual work costs

WebGL2, software rendering (no graphics card): these numbers compare builds, they are not frame rates. Tool: `tools/timing/pair.ts`, builds alternating on one machine, same camera poses. All frame figures are typical frames (medians). "Range" is a 95% range from resampling the frames; it does not cover differences between runs. The same build against itself has differed by up to 2.5%, so steps under about 3% are not certain.
Frame time here is nearly all pixels, so main thread is always given beside it. Limit on Low: +5% frame time a step; goal: within 5% of 9.4.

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

Densest view (Fifth, about 20 cars): +13% by day, +8% by night, one visit a side.

## Is the tool right?
- **Low**, same build twice, 120 frames: frame -0.2% (-0.9 to 1.3), main +1.8% (-1.3 to 4.4). 10 ms added reads +10.2 ms. Extra pixel work reads +10.9% on frame, +1.9% on main.
- **High**, standing still after a warm-up (`--stations=4 --warm=60 --reps=2`): frame +0.6% (-0.7 to 4.0), main +1.8% (-0.7 to 4.8). 10 ms added reads +10.4 ms; frame +9.5%. Passed.
- **High, walking**: failed (same build -11.8% on main thread); not used.
- **Real-speed walk on Low**: same build twice, frame +2.5% (1.5 to 4.6), main +0.9% (-4.0 to 3.3).
- `split.ts` repeats frame time within 1% but main thread only within 8%: not used.

## Not measured
Medium, High beyond the proof, the ten worst frames with their causes, WebGPU, a real graphics card.
