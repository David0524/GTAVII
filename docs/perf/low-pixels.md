# Low: where the pixel cost since 9.4 went

029681ec6 (integration) against 2dc7a0e1 (9.4), WebGL2, software drawing, 960x540. Compares builds and parts; says nothing about frame rates.

## By part of the picture
`tools/perf/pixparts.ts`: both builds side by side, one part of the scene at a time drawn with a flat material of the same shape; what disappears from the GPU process's CPU time is that part's shading. 13:00, five spots of timing's walk, two rounds, 6 frames each. ms a frame:

| part | 9.4 | 029681ec6 | growth | share of 9.4's frame | growth by spot |
|---|---|---|---|---|---|
| whole frame | 558 | 662 | +104 | +19% | |
| ground (street, sidewalk, curbs, decals) | 56 | 176 | +119 | +21% | 122, 220, 72, -65, 249 |
| sky | -1 | 62 | +63 | +11% | -45, 148, 19, 48, 143 |
| parks | 89 | 129 | +40 | +7% | -78, 73, 101, 45, 58 |
| city | 86 | 116 | +30 | +5% | -69, 39, 55, 35, 91 |
| vehicles | 29 | 52 | +23 | +4% | -113, 88, 115, -48, 74 |
| crowd, furniture, other | | | about 0 | | |

A single reading swings by about 100 ms, so only the ground is certain. The sky's growth did not hold up: see below.

## By switch, on 029681ec6
timing's `pair.ts`, Low, its walk, day and night, 120 frames, change in frame time when switched off: `?cloudshade=0` -2.3% (-4.5 to 0.6), `?wet=0` -1.3% (-2.5 to 1.7, dry day), `?air=0` -1.1% (-2.6 to 0.2). None is clear of zero. Baked light and contact shade are off on Low.

## The ground, ingredient by ingredient (12-24, 23:00)
A measuring copy of 029681ec6 with a switch per ingredient, `pair.ts`, Low, 120 frames. Change in frame time when left out:

| left out | frame | range | what it gives the eye on Low |
|---|---|---|---|
| everything below | -10.9% | -15.1 to -8.6 | |
| anisotropic filtering (2 -> 1) | -4.6% | -7.3 to -3.0 | sharper grain at flat angles, some meters ahead |
| cracks, spots, oil drops, finest noise (4 reads) | -2.0% | -4.7 to 0 | cracks age the road; the rest is hard to see |
| second photograph | -1.0% | -3.3 to 0.6 | less repetition in the grain |
| relief normal | -0.6% | -1.3 to 0.7 | |
| water, lamp glint, highlights (dry street) | +0.1% | -1.5 to 1.1 | |
| anisotropy + finest noise + second photograph | -7.1% | -9.1 to -6.1 | |

The sky: `?clouds=clear` -2.5% (-3.5 to -0.6), nearly all at night (day -0.6%, -2.9 to 5.8). It does not explain the sky's growth in the table at the top.

## Low version of the ground: patch for streets
[patches/low-ground-on-a183fbb6d.patch](patches/low-ground-on-a183fbb6d.patch), on claude/streets-74 at a183fbb6d; applies to 029681ec6 as well. Seven reads instead of eleven, no anisotropic filtering, only on Low; `?groundlite=0|1` to compare. Kept: street map (curb distance, lanes, joints), large tones, one photograph with its relief, cracks, painted lines, wetness. Gone: finest noise, second photograph, second and third look at the spots.

Same build, off -> on, Low, 120 frames: **frame -10.2%** (-13.2 to -6.8), day -5.9%, night -13.5%. 9.4 on the same scale: -12.9%. (Timed before the gum spots were toned down by one constant.) 17 street tests pass.

Pictures, before left, after right, 13:00: [avenue](img/low-ground-avenue.jpg), [sidewalk](img/low-ground-sidewalk.jpg), [street](img/low-ground-street.jpg), [from above](img/low-ground-above.jpg). Mean colour is equal within 0.1 of 255. Not looked at: rain, night.

## The full build against 9.4 (12-24, 23:30)
Low, walk, 120 frames, one run, frame time over 2dc7a0e1:

| | frame | range | main thread |
|---|---|---|---|
| 029681ec6 | +21.8% | 17.4 to 28.6 | +51% |
| with the Low ground | **+10.3%** | 7.3 to 16.0 | +48% |
| with the Low ground, `?wet=0&cloudshade=0&air=0&steam=0` | **+3.8%** | 1.4 to 5.8 | +39% |

timing had +32% for the first line. The goal is +5%.

## The sky is cleared, the cloud shadow is not (12-25)
029681ec6 with the Low ground, change when left out (the machine was not quite idle in this run):

| left out | frame | range |
|---|---|---|
| clouds at the sun, lightning, haze tint in the sky | -0.6% | -2.8 to 2.1 |
| clouds at the sun alone | -0.3% | -3.4 to 1.4 |
| `?cloudshade=0&steam=0` | -4.5% | -8.9 to -1.6 |

A cheaper cloud shadow for Low is asked of weather, target 1%.
