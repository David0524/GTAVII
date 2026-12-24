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

A single reading swings by about 100 ms, so only the ground is certain; the sky is likely; the rest is inside the noise.

## By switch, on 029681ec6
timing's `pair.ts`, Low, its walk, day and night, 120 frames, change in frame time when switched off: `?cloudshade=0` -2.3% (-4.5 to 0.6), `?wet=0` -1.3% (-2.5 to 1.7, dry day), `?air=0` -1.1% (-2.6 to 0.2). None is clear of zero. Baked light and contact shade are off on Low.
