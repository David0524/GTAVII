# What each step of the visual work costs

WebGL2, software rendering (no graphics card): these numbers compare builds, they are not frame rates. Tool: `tools/timing/pair.ts`, builds alternating on one machine, same camera poses. "Range" is a 95% range from resampling the frames; it does not cover differences between runs.
Frame time here is nearly all pixels, so main thread is always given beside it. Limit on Low: +5% frame time a step.

## Low

| Step | Commit against | Frame | Range | Main thread | Range | Over 5%? |
|---|---|---|---|---|---|---|
| Weather (merge also holds vegetation and lamp work) | 8191bb40 / 077727c1 | +12.3% | 10.9 to 14.9 | +23.5% (10.3 -> 12.4 ms) | 19.0 to 27.3 | yes |
| Vehicles, run 1 | a70061cd / fb39ee99 | +8.5% | 4.5 to 17.5 | -13.2% | -15.8 to -5.4 | yes, not yet split |
| Vehicles, run 2 | a70061cd / fb39ee99 | +11.9% | 8.5 to 16.0 | -5.2% | -14.2 to 4.7 | yes |
| Vehicles + haze on car shadows, run 1 | 3cc15850 / fb39ee99 | +11.1% | 5.1 to 19.8 | -14.8% | -17.6 to -10.0 | yes |
| Vehicles + haze on car shadows, run 2 | 3cc15850 / fb39ee99 | +14.1% | 7.8 to 21.9 | -13.0% | -17.1 to -3.1 | yes |

Vehicles: the cost sits on some stretches of the route (block ratios 1.02 to 1.4) and is near nothing on others. The haze change cannot be told apart from noise.
Weather split so far (rough): cloud shadow about 5 points, haze about 2, the rest not explained.

## Is the tool right?
Low, fb39ee99 against itself, 120 frames: frame -0.2% (-0.9 to 1.3), main +1.8% (-1.3 to 4.4). 10 ms added to the main thread reads +10.2 ms. Extra pixel work reads +10.9% on frame, +1.9% on main.
`split.ts` repeats frame time within 1% but main thread only within 8%: not used.

## Not measured
High and Medium, the ten worst frames, every step not in the table, WebGPU, a real graphics card.
