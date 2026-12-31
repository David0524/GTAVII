# Is KIT dearer on the main thread than c96fa64fc? No difference found (12-31)

TIMING read +4.4% (1.8 to 6.7; about 1.2 ms) for KIT ec4861d42 on High, from one start a side. `tools/perf/cpudiff.ts`: every side on fresh pages with rooms checked, draws dropped, CPU profile of 15 s
standing at each place. Below: the typical frame callback in ms, the middle of all starts, and each start.

**ec4861d42, the build TIMING measured, four starts a side**

| place | c96fa64fc | ec4861d42 |
|---|---|---|
| Times Square (-621,-1708) day | 38.2 (23.5, 47.0, 29.5, 53.9) | 37.9 (31.1, 29.3, 66.0, 44.6) |
| Times Square night * | 24.6 (22.2, 24.1, 25.2, 27.7) | 28.6 (24.2, 29.1, 28.1, 31.7) |
| Sixth/W 30th (-334.4,-562.5) day | 45.1 (45.8, 44.5, 43.6, 48.1) | 38.7 (33.9, 34.5, 46.4, 42.9) |
| Sixth/W 30th night | 37.0 (32.8, 35.3, 38.7, 40.8) | 40.0 (33.0, 39.5, 40.6, 42.2) |
| Sixth (-334,-640), same doors open, day | 43.9 (45.6, 42.2, 38.3, 45.6) | 41.6 (38.1, 36.0, 49.6, 45.0) |
| Sixth (-334,-640) night | 38.6 (30.6, 37.7, 40.9, 39.5) | 34.4 (30.7, 35.1, 33.7, 44.1) |

\* fronts were not complete after 4 minutes in some of these visits, on both sides.

**390ed320a, the KIT after it, three starts a side:** Times Square 24.3 -> 23.0 by day, 24.2 -> 21.4 at night; W 23rd 41.7 -> 38.6 and 37.5 -> 38.3; Sixth/W 30th 35.1 -> 33.2 and 31.4 -> 34.5.

**No result: the starts go both ways, and KIT is the lower one in eight of these twelve comparisons.** One build differs by 5 to 30 ms from start to start (cars and people near differ, 28 against 46 cars at Times Square),
so 1.2 ms cannot be seen here in either direction. No function stands out as new or dearer. The street vendors' carts were not there at any place. The search is over unless a KIT goes over the 5% limit with three starts.

# The mended timer against an outside clock (12-31)

`tools/timing/pair.ts` at 659d5cb81, each block of 8 recorded frames against the wall clock of the process that runs the browser, from before the unrecorded frame until the renderer had finished.

| | blocks | wall time not in the recorded frames, in frames |
|---|---|---|
| Low | 16 | 14 between 1.80 and 2.08, 2 at 1.02 |
| High | 8 | 5 between 1.95 and 2.00, 3 between 0.95 and 1.01 |

**The timer is right.** Always one or two whole frames are missing, never a part: the drawing still under way at the end, and, when the game drew once more before the page noticed, that frame too.
The first recorded frame now equals the others (within 8%). Wall time divided by the frames really drawn gives the recorded frame time to within 2%, except in one block with a very long frame (6.5%).
