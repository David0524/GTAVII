# What each step of the visual work costs

WebGL2, software rendering (no graphics card): these numbers compare builds, they are not frame rates. Tool: `tools/timing/pair.ts`, builds alternating on one machine, same camera poses. "Range" is a 95% range from resampling the frames; it does not cover differences between runs.
Frame time here is nearly all pixels, so main thread is always given beside it. Limit on Low: +5% frame time a step.

## Low

| Step | Commit against | Frame | Range | Main thread | Range | Over 5%? |
|---|---|---|---|---|---|---|
| 029681ec6: W 33rd, baked light format, room light, 9.4.2, clear air | 029681ec6 / a462222ca | +0.6% | -2.9 to 2.8 | -8.6% | -15.1 to 2.3 | no |
| **Everything since 9.4** | 029681ec6 / 2dc7a0e1 | **+32.2%** | 24.9 to 37.8 | **+51.4%** (about 15 -> 25 ms) | 33.1 to 70.6 | |
| Weather (merge also holds vegetation and lamp work) | 8191bb40 / 077727c1 | +12.3% | 10.9 to 14.9 | +23.5% (10.3 -> 12.4 ms) | 19.0 to 27.3 | yes |
| Weather, repeat | 8191bb40 / 077727c1 | +13.4% | 11.4 to 16.5 | about +27% | | yes |
| **Vehicles, new code** (823abc670's src/vehicles in a70061cd) | - / fb39ee99 | +6.7% | 4.7 to 8.5 | +3.8% | -11.7 to 10.7 | yes |
| - same, ?vehbranch=0 | | +9.3% | 6.1 to 13.2 | -3.7% | -8.6 to 7.7 | |
| - same, ?vehmerge=0 | | +10.5% | 7.0 to 14.9 | +14.1% | 8.5 to 27.1 | |
| Vehicles, run 1 | a70061cd / fb39ee99 | +8.5% | 4.5 to 17.5 | -13.2% | -15.8 to -5.4 | yes, not yet split |
| Vehicles, run 2 | a70061cd / fb39ee99 | +11.9% | 8.5 to 16.0 | -5.2% | -14.2 to 4.7 | yes |
| Vehicles + haze on car shadows, run 1 | 3cc15850 / fb39ee99 | +11.1% | 5.1 to 19.8 | -14.8% | -17.6 to -10.0 | yes |
| Vehicles + haze on car shadows, run 2 | 3cc15850 / fb39ee99 | +14.1% | 7.8 to 21.9 | -13.0% | -17.1 to -3.1 | yes |

Vehicles: the cost sits on some stretches of the route (block ratios 1.02 to 1.4) and is near nothing on others. The haze change cannot be told apart from noise.
Vehicle switches turned OFF on 3cc15850, change in frame time: ?vehmerge=0 +1.0% (-1.9 to 3.9), ?vehinst=0 +0.9% (-2.0 to 4.1), ?vehfar=0 +1.9% (-1.1 to 4.3). None of them holds the cost. On the main thread merging saves (+20.8% without it, 10.3 to 35.4) and so do the new buffers (+10.3%, 0.1 to 23.7).
Weather split (8191bb40, switch on against off): cloud shadow +3.9% (3.0 to 4.9), haze +2.1% (0.9 to 3.8), steam and wind together nothing measurable (-1.9 to 2.2). All four together +7.4% (5.1 to 8.9).
With all four off the step still costs +6.6% (3.7 to 8.7) over 077727c1. That part is not switchable: vegetation, street lamps, wet street, eye adaptation are the candidates. Not separated yet.

Vehicles' new code against fb39ee99, standing at W 23rd, Herald Square and Fifth (5 to 22 cars within 60 m): frame +4.4% (3.3 to 5.6), main thread -18.7% (-21.5 to -15.2). Densest view (Fifth, about 20 cars): +13% by day, +8% by night. One visit a side.

Standing views of 029681ec6 (W 23rd, Herald Square, Fifth; one visit a side): equal to a462222ca where the same things were in view, never slower. Three of the six views read 22 to 39% cheaper but the street life differed (288 draws against 233), so that is not a finding. Standing, main thread is about equal to 9.4 (12.3 against 13.3 ms): the +51% appears while moving.

## Is the tool right?
Low, fb39ee99 against itself, 120 frames: frame -0.2% (-0.9 to 1.3), main +1.8% (-1.3 to 4.4). 10 ms added to the main thread reads +10.2 ms. Extra pixel work reads +10.9% on frame, +1.9% on main.
High, walking the route with 48 frames: FAILED. The same build differed by -11.8% on main thread (-20.1 to -6.8) and 10 ms of added load did not show: the walk is so fast that streets load and shaders build all the time. No High number from that mode is used. `--stations` stands still at fixed spots after a warm-up; its proof is still to come.
`split.ts` repeats frame time within 1% but main thread only within 8%: not used.

## Not measured
High and Medium, the ten worst frames, every step not in the table, WebGPU, a real graphics card.
