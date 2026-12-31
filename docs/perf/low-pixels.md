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

## High's ground: withdrawn (12-25)
The first try took anisotropic filtering off seven of the ground's eleven reads (noise, cracks, spots): -10.7% (-12.5 to -8.2) on the old shader, but cracks 5-20 m ahead got fainter. On weather's corrected shader (8eccc60ca), 4 spots, day and night:
- only the noise unfiltered (4 of 11 reads), cracks sharp: **+0.3%** (-2.4 to 1.8). No saving
- noise and cracks at anisotropy 2: -3.4% (-5.7 to -2.0). Pictures not judged; software exaggerates anisotropy
No patch recommended. timing: weather's fix saves 16.5% on High at (-56,-42) and 1.2% at (17,-52).

## Weather on Low (12-25, walk, 120 frames)
| build, switch | frame | range |
|---|---|---|
| 029681ec6 + Low ground, over 9.4 | +9.0% | 6.6 to 12.2 |
| 8eccc60ca, over 9.4 | +8.3% | 5.1 to 11.7 |
| 34c194d6b: cloud shadow and steam off | -0.9% | -3.8 to 2.5 |
| 34c194d6b: haze off | **-4.6%** | -8.1 to -2.5 |
| 34c194d6b: 9.4 instead | -7.7% | -11.1 to -5.2 |
| 34c194d6b in rain, over 9.4 in rain | **+13.2%** | 9.6 to 16.4 (night +16.2) |
| 34c194d6b dry, over 9.4 in rain | +6.5% | 4.2 to 10.7 |

The main thread on this walk (+15 to +51% over 9.4) is measured with something loading in nearly every frame; at walking speed timing finds a typical frame about equal.

## The Corwin (12-25)
Cameras (-256,-661, yaw 54.9) and (-270,-640, yaw 16.7), Low, day and night, three rounds, over 029681ec6:

| build | frame | range | draws | triangles |
|---|---|---|---|---|
| 3b9be57c5, Tenderloin fronts only | +22.4% | 15.6 to 30.1 | +7% | +10% |
| 5ce7563fb, everything after too | +21.9% | 16.6 to 31.2 | +7% | +12% |

The fronts bring all of it. They are merged, about two meshes a material. By material (`pixparts.ts`, the same build read twice, day and night, so four readings): walls (stone, brick, far wall) 51 to 103 ms, mean 75, of about 88 for all new fronts; glass, shop glass and shopfronts each about 20 or less, inside the noise. Low also builds 132 shadow casters (`ext_caster`) it never draws.
A wall pixel computes 21 hashes of weathering (painted shopfronts 29), three or four texture reads and four street lamps, on every tier. Being timed one by one.

## Default look
Since integration 7e2461348 the HDR look with baked light is the default on Medium, High and Ultra. To compare with older builds there: `?look=film&gi=0`. Low keeps the film look.

## The Tenderloin walls, ingredient by ingredient (12-25)

Integration 7e2461348 with measuring switches (`?xcut=`), Low, WebGL2 in software, the two Corwin cameras, 13:00 and 22:30, `pair.ts`
interleaved, three rounds. Frame time against the same build uncut; range of the rounds in brackets.

| left out | frame | day | night |
|---|---|---|---|
| weathering (21 hashes a pixel) | -5.5% (-7.2 to -4.5) | -9.0% | -4.8% |
| ORM map and the far average read | -11.9% (-14.4 to -9.8) | -3.0% | -15.3% |
| normal map | -3.3% (-4.4 to +0.5) | +3.6% | -4.9% |
| the four street lamps | -0.8% (-2.3 to +0.2) | -3.1% | +0.3% |
| all of them | -17.3% (-18.5 to -14.1) | -17.8% | -11.4% |
| for comparison: 029681ec6, before the fronts | -13.3% (-26.1 to -10.0) | -14.8% | -11.9% |

What a wall pixel works out is therefore enough to explain the gap. Texture reads weigh more in software than on a graphics chip, so in counts:
an ext_brick pixel makes 17 reads (15X's table), 9 of them the lamp list, which adds up to exactly zero by day (15X ships that fix).

Being tested, not proven: the weathering drawn once into a tiling 1024 x 256 texture (1 read for 20 hashes, 2 for 28 on enamel; every tier);
the far average read once a corner instead of once a pixel (every tier); on Low, plain masonry takes its set's average ORM (one read less).

## Correction: every Corwin figure above is withdrawn (12-25, 14:50 UTC)

This covers the +22% of the Tenderloin fronts, the split by material and the table by ingredient. Two faults, found when the before/after
pictures did not match:

1. **The fronts were not in.** `__T74.whenIdle()` does not wait for them. Sides that should have drawn the same scene differed by up to 42 draws and
   about 80,000 triangles. For part of the time the new fronts were drawn on top of the plain building, so both were paid for.
2. **The second camera, (-270,-640, yaw 16.7), stands inside a room.**

The first is also a fault of the game (seen on integration 7e2461348). `ExteriorHeroes.mergedSet` puts the new set's meshes in the scene while
it is still being put together; `userData.whole` is set only afterwards, in `buildMerged`. If a frame is drawn in between, `buildBudget`'s `isReady` puts the parts in `okNow` with no
root to hold them, and from then on returns early: the root's state is never looked at, `shown(root)` stays false, and only the limit of 600 frames
changes the sets over. Until then the new fronts and the plain shell are drawn through each other (doubled windows).
Low, test settings, frames the big set waited: 2 with the fix, still waiting after about 290 without it; an earlier run waited to the limit.

`tools/perf/frontsready.ts` holds the check every picture or timing of a front must wait for from now on.

The game's fault was found and fixed separately the same day (`builds.hold()`), and is in integration 9bcaf1b92; no patch from here is needed.

## Valid figures for the fronts and the wall patch on Low (12-25, 19:15 UTC)

Integration 9bcaf1b92 plus the wall patch, every front in at each camera (`frontsready.ts`), cameras (-256,-661, yaw 54.9) and (-245,-661, yaw 75),
13:00 and 22:30, `pair.ts` interleaved, three rounds, software rendering. Against the same build with the old walls:

| side | frame | day | night | draws |
|---|---|---|---|---|
| weathering from the texture, average read once a corner | -1.8% (-2.4 to -0.7) | -2.2% | -1.0% (-2.1 to +0.5) | same |
| and the average ORM (Low only) | -2.1% (-3.1 to -0.5) | -2.8% | -0.3% (-2.8 to +4.7) | same |
| no fronts at all (`?heroes=0`) | -2.1% (-2.9 to -0.4) | -1.3% | -2.7% | -3.8% |

The fronts cost about 2% of the frame on Low, and about 2 ms (14%) on the main thread. The average ORM adds nothing measurable: dropped.
High, the same cameras: -3.0% (-4.3 to -0.8), but not settled: 15 cars against 19, and one camera slower. A run with the wall filling the picture follows.

## The wall patch is dropped (12-30)

High, the Corwin's side-street wall filling the picture (limestone and brick, from 10 m and 1.5 m, 13:00 and 22:30), three rounds, old walls against the
patch: frame -0.1% (-0.7 to +0.5), main thread -0.7% (-3.6 to +0.8). Where its effect should be largest there is none. On Low it gave 1.8%. Not worth a new texture
and a changed place for every soot patch on every wall. The close-ups on Low show no loss of sharpness; they were not put before the look critic, as nothing ships.
The patch stays in `patches/` for the new renderer: the four masks are portable, the noise in the shader is not. 21 hashes a pixel are cheap; don't chase them again.

**12-31:** the frame figures in the last two sections come from `pair.ts` while it still read the first frame of every block as the main thread alone (see rain-haze.md). Their raw readings
are not kept, so they were not worked out again. The rain runs moved by at most about 2 points for the same reason.
