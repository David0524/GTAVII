# Rain and haze: what they cost (12-30)

> **Corrected 12-31.** The timer read the first frame of every block as the main thread alone (about 30 ms instead of 2400 on High; found by timing, fixed in `tools/timing/pair.ts` from 12-31 on).
> All runs below were worked out again from the raw readings without those frames. The tables further down still show the first figures; these are the right ones. No conclusion changes.
>
> | | first | corrected |
> |---|---|---|
> | Low: dry against rain | -4.4%, day -7.3, night -2.3 | -3.9% (-5.8 to -2.1), day -7.3, night -2.1 |
> | Low: without haze, in rain | -0.8%, day -2.0 | -0.6% (-1.8 to +0.7), day -2.0 |
> | Low: c96fa64fc against 04f0c8734 in rain | +4.5% | +5.2% (+3.7 to +7.8) |
> | High: the same two builds | +0.4% | +0.4% (-0.6 to +1.8) |
> | High, dry against rain, (-29,-42) | -6.6%, day -9.1 | -6.6% (-9.9 to -2.9), day -8.0 |
> | High, dry against rain, (-29,-100) | -5.8%, day -16.4 | -8.1% (-14.5 to -1.6), day -16.8 |
> | High: plain fog against haze, two cameras | +0.1%, +1.3% | +0.5% (-5.1 to +1.7), +1.2% (-0.2 to +2.4) |
> | High by day: without wet surfaces | -12.2% | -12.5% (-13.0 to -11.0) |
> | High by day: without the smear | -10.8% | **-11.1%** (-12.8 to -9.1) |
> | High by day: without water on walls | +0.8% | +1.0% (+0.1 to +2.2) |
> | High by day: without falling drops, wet street | -2.5% | -2.5% (-4.0 to -1.0) |
> | the half-size smear 7bf2b9e56: without it | -3.6% | **-2.7%** (-6.8 to 0.0), day -1.3, night -3.3 |
> | 7bf2b9e56 against c0366acf5 | -4.0% | -5.1% (-10.2 to -2.3) |

Weather's tip 04f0c8734 (the cheaper haze of e1079456d, plus the fix for fronts drawn over plain houses, which e1079456d lacks), against itself with one
thing switched off, and against integration c96fa64fc. Cameras (-29,-42, yaw -98) and (-29,-100, yaw 0), Madison Square; 13:00 and 22:30; `tools/timing/pair.ts`,
interleaved, three rounds; every front complete in every block. Rain pinned: `weather=rain&rain=0.7&wetness=1`. Software rendering: compares builds, says nothing about frame rates.
Range in brackets: 95% bootstrap of the median ratio.

## Low (960x540, 32 frames a side)

| what | frame | day | night |
|---|---|---|---|
| rain, against dry | +4.6% (+2.9 to +6.6) | +7.9% | +2.4% (-0.5 to +3.8) |
| haze, in rain (against `haze=0`) | +0.8% (0 to +1.7) | +2.0% (+0.4 to +4.2) | 0% (-2.1 to +1.3) |
| this tip against c96fa64fc, both in rain | -4.3% (-6.5 to -3.2) | -2.2% (-4.7 to +0.3) | -5.8% (-9.0 to -4.1) |

Targets: haze at most 1.5%: met over day and night together, by day alone just over. Rain at night at most +10%: met.
The dry side had about four cars more in view (22 against 18), so rain is if anything a little dearer than shown. Main thread: no difference beyond the spread.

## High

This tip against c96fa64fc, both in rain, 24 frames a side: frame +0.4% (-0.6 to +1.9), main thread -0.1% (-2.9 to +2.5). No difference; the cheaper haze is a gain on Low only.
One camera a run (two at once died for lack of memory), 16 frames a side, three rounds:

| what | camera | frame | day | night |
|---|---|---|---|---|
| rain, against dry | (-29,-42) | +7.1% (+3.0 to +11.7) | +10.0% (+5.4 to +15.9) | +0.7% (-7.7 to +10.3) |
| rain, against dry | (-29,-100) | +6.2% (+0.9 to +16.0) | +19.6% (+16.0 to +24.8) | -0.9% (-4.0 to +0.8) |
| haze, against three's plain fog (`air=0`), in rain | (-29,-42) | -0.1% (-1.6 to +5.8) | +5.8% (-3.5 to +8.5) | -0.8% (-2.9 to +3.1) |
| haze, against three's plain fog, in rain | (-29,-100) | -1.3% (-2.6 to +0.1) | -3.0% (-4.5 to -1.4) | +0.4% (-1.3 to +4.4) |

- Haze on High costs no more than plain fog, as far as this can tell.
- Rain on High costs nothing measurable at night, but 10 to 20% of the frame by day. What makes the day dear is not split yet. The cars in view differ (27 in rain against 31 dry at
  the first camera, 17.5 against 14 at the second), in opposite directions, so they don't explain it. Second camera: in one rain block of six a shader link was still pending afterwards; no front was missing.

## What makes rain dear by day on High (12-30, evening)

Camera (-29,-100, yaw 0), 13:00, 16 frames a side, four rounds a run, each against full rain (`rain=0.7&wetness=1`):

| without | frame |
|---|---|
| falling drops (`rain=0`, street wet) | -2.5% (-4.3 to -1.1) |
| **the wet surfaces** (`wetness=0`, rain falling) | **-12.2%** (-12.8 to -10.3) |
| both | -21.7% (-25.2 to -16.3) |
| the reflections' trace (its target at 0.02 instead of 0.5) | no gain: +1.4% (-2.8 to +2.4) |

Then each half of the wet surfaces by itself (scratch switches in the shader, same camera and method; interiors up on both sides, checked):

| without | frame |
|---|---|
| **the full-size smear of the reflections** (`WetReflections.resolve`) | **-10.8%** (-12.3 to -7.8) |
| the water on walls (`wetSurfaces.ts`, `wallWater`) | none: +0.8% (-0.6 to +2.2) |
| the falling drops, on a dry street (`rain=0.7` against 0, both `wetness=0`) | -8.2% (-11.7 to -5.2), with 6% fewer triangles on that side |

**The smear is nearly all of what the wet surfaces cost.** It takes 19 samples between mips for every wet pixel at the picture's full size (`TAPS = 9`, both ways), while the trace it reads is half size.
"Both off" and the last row include something that is not rain: the side without rain drew 6 to 9% fewer triangles. The runs before 22:05 did not record whether the interiors had come up.
Software makes texture samples dearer than a graphics card does, so the share on real hardware is likely smaller. Not measured at night, where rain showed no cost.

Request to weather: the smear at half size (or far fewer samples), full size only for the last blend. Target: at most 4% of the frame at this camera, pictures as good by day and night.

## The smear at half size: weather's 7bf2b9e56 (12-31)

Same camera, rain=0.7, wetness=1, High, 16 frames a side, three rounds, interiors up on all sides.

| | frame | day | night |
|---|---|---|---|
| what the smear still costs (7bf2b9e56 with and without it) | 3.6% (1.1 to 8.3) | 2.4% (-0.4 to 12.9) | 3.9% (0.2 to 8.8) |
| 7bf2b9e56 against c0366acf5, the commit before | -4.0% (-6.4 to -1.3) | -4.3% (-11.0 to -0.3) | -3.7% (-7.6 to -1.2) |

**Target of 4% met** (it was 10.8% by day), though the range is wide.
