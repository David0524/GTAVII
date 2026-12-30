# Rain and haze: what they cost (12-30)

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
Rain against dry, and haze against three's plain fog (`air=0`): the first runs died for lack of memory; repeated one camera at a time, figures follow.
