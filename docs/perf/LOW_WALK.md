# Low, walk: what integration 029681ec6 added to the main thread since 9.4 (first list, 12-24)

9.4 is 2dc7a0e1. The timing chat's own walk (`tools/timing/pair.ts`, WebGL2, 13:00 and 22:30, clock stopped but people and traffic running, draws dropped), all versions in one run, taking turns. **M** measured, **E** estimated from code. Software machine: compare versions, don't read frame rates.

**The walk moves several metres a frame.** Streets, shops and cars arrive all the time, so costs of things arriving count for more here than when a player walks. Standing still was not measured.

## Whole main thread, no profiler (M, 480 frames each)
| | 9.4 | 029681ec6 | with the bus fix | with 15X's patches (switches off, no bus fix) |
|---|---|---|---|---|
| typical frame, day, ms | 16.9 | 23.5 | 23.7 | 21.9 |
| typical frame, night, ms | 14.5 | 19.2 | 18.6 | 16.9 |
| average of all frames, ms | 18.5 | 32.9 | 28.1 | 34.1 |
| frames over 100 ms | 3 | 11 | 8 | 16 |
| worst frame, ms | 128 | 512 | 174 | 501 |

The timing chat measured +51%; here the typical frame is +33% by day and +26% by night.

## What grew, sorted
Steady costs are medians from the CPU profile, which makes everything slower: use the order, not the sum.

| | cost a frame | owner | fix |
|---|---|---|---|
| **1. Freezes when a bus comes near.** Each passenger behind the glass is blurred over the full 2048-pixel picture, 26-43 times | 120-205 ms a bus (M); about a third of the growth of the average | vehicles | **patch ready** (docs/patches/low-walk/): blur only round each passenger, about 165 -> 17 ms (M). Largest colour change 2 of 255 (M) |
| **2. Shop cards** painted a few ms at a time while a shop still has some to draw (`stepCards`, 3 ms budget), and copied to their sheet | 2.3-2.8 + 0.4 (M) | interiors | paint them in a worker (E). A smaller budget also works, but shelves fill later |
| **3. Weather** update, new | 0.7 (M) | weather | not looked at yet |
| 4. Simulation: **not a cause, a follow-on** | 1.1 -> 1.7 (M) | nobody | its code did not get slower (sim's own measurement: 0.47 -> 0.40 ms). It runs one step per 1/60 s of real time, so frames that take 1.4 times as long run about 1.4 times the steps. It shrinks again when the rest does |
| 5. Joined signs of other near trucks (`signSheet.ts`) | about 11-15 ms a truck (M) | vehicles | keep the painted side per livery (E) |

- **Drawing took the same time (14.7 against 14.9 ms, M) with a quarter fewer draws, because new work moved in** (M, own time inside drawing, profiled): texture uploads 0 -> 1.3 ms, and linking new shaders (`getProgramParameter`, `getUniformBlockIndex`, `shaderSource`) about 0 -> 1.0 ms. The draws themselves did not get dearer. Which textures and shaders: not traced; the shop cards' sheets are the first suspect for the uploads.
- **Not the cause on this walk:** crowd (0.44 -> 0.41 ms, M). Streaming, room light and signs in the street are below 0.4 ms each in this list.
- The steady items above explain about 4 to 5 of the 5 to 7 ms the typical frame grew.

## What 15X's patches win back here
- **Switches off:** typical frame 23.5 -> 21.9 ms by day and 19.2 -> 16.9 by night in this run. An earlier run with the profiler on showed no clear gain. The average is not better: it is set by the freezes, which the patches don't touch. Not a settled gain.
- **Replay on (`?recorded=1`):** no gain on this walk (23.4 against 22.5 ms by day, 22.6 against 21.3 by night, one profiled run). Refresh work halves (8.5 -> 4.0 ms), but the total does not follow. The profile shows why, in part: the replay's own walk over every object of the city costs about as much as it saves when only about 190 are drawn (E from function times: about 4 ms saved, about 3 ms added). High draws about three times as many. Its pictures have not been checked on Low.
- The patches needed conflicts resolved on this base, and two of their own tests don't pass there yet, so that version is for measuring only.

## Next
Standing still and at walking speed; which textures and shaders arrive; item 3 by function; a cheaper walk for the replay (whole street blocks that didn't change skipped at once).
