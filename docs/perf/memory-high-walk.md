# High's memory over a longer walk: KIT ec4861d42 (12-30)

`tools/perf/memwalk.ts`: one page on High, camera at 2.5 m/s from Madison Square up Fifth to W 34th and over to the Corwin (842 m), back, and the same again: 3.4 km in 24 minutes.
Draws dropped, uploads kept. At each end garbage was collected and the fronts were complete. No page errors. Software rendering, 960x540.

## Level, or growing?

| MB, after garbage collection | start | far end 1 | home 1 | far end 2 | home 2 |
|---|---|---|---|---|---|
| page + drawing process | 6114 | 6717 | 7016 | 7376 | 7034 |
| page | 2695 | 2823 | 3079 | 3327 | 2888 |
| drawing process | 3419 | 3894 | 3937 | 4049 | 4146 |
| JS heap | 145 | 182 | 185 | 199 | 224 |
| arrays in the page | 1337 | 1495 | 1423 | 1924 | 1452 |
| GL buffers | 729 | 910 | 783 | 764 | 799 |
| GL textures, count | 214 | 258 | 263 | 264 | 280 |

It rises by 0.9 GB on the first round, while streets load for the first time, and then stays about level: 7016 and 7034 MB at home. **No large leak.** Two things still creep on the second round:
the drawing process (+209 MB, with 17 textures more) and the JS heap (+39 MB). Two rounds cannot tell whether that stops; a run of four rounds follows.
The highest reading was 8.2 GB, on the second way back at 205 m. The peaks (0.5 GB of arrays more, for 15 to 30 s) fit a new merged set of fronts standing beside the old one.

## The five largest parts (home 2)

| | part | MB | where |
|---|---|---|---|
| 1 | what the software renderer adds: compressed textures unpacked, compiled shaders, its own copies | about 2700 | drawing process; the remainder, not measured by itself. A graphics card does not have most of it |
| 2 | **the modelled fronts' geometry** | **877 in the page** + about 411 of GL buffers | 466 as each building's own arrays, 411 as the merged set, kept after it is uploaded |
| 3 | textures, in their real formats | 570 | GL; the largest: material arrays 1024x1024x21 (84), people's heads 512x512 uncompressed (49) |
| 4 | JS heaps | 473 | page 237, workers 236 |
| 5 | all other GL buffers | about 390 | vehicles, vegetation, furniture, people, chunks |

What the game itself puts on a graphics card is thus about 1.5 GB: buffers 799, textures 570, render targets 93 (at 960x540; these grow with the window).
In the page after the fronts: vehicles' arrays about 185 MB, people's about 100 MB.

## What to do about the largest

1. **Let go of the merged set's vertex arrays once they are uploaded**, as `World.releaseUploaded` does for the chunks. `src/world/ExteriorHeroes.ts`, `mergedSet`: the arrays stay held twice over, by the
   geometry's attributes and by `parts` (`MergedHeroes.arrays`). Only the index is rewritten later. Expected: about 360 MB less in the page (411 less the index, 12% in the largest mesh). Not tried.
2. **Smaller vertices**: normal and colour are 3 floats each (`meshes()`: 44 bytes a vertex). As 4 bytes each: 28, a third less in the page, on the card and in every upload. Not tried.

**Item 1 is done by engine** (12-31): `docs/patches/front_memory_nextkit.patch`, bcdedf20c on the engine branch, for the next KIT step. Engine's own measurement with `memwalk.ts` (High, one round), arrays in the page
before and after: start 1501 / 1170, far end 1438 / 1084, home 1359 / 1037 MB, so 322 MB less at home. Not repeated by me. Each building's own arrays stay; the next merge is made from them.

## Four rounds (12-31)

The same walk four times over: 6.7 km, 50 minutes, KIT ec4861d42, interiors up, no page errors. MB at home, after garbage collection:

| | start | home 1 | home 2 | home 3 | home 4 |
|---|---|---|---|---|---|
| page + drawing process | 6462 | 7565 | 7811 | 7901 | 8083 |
| page | 2839 | 3156 | 3191 | 3225 | 3365 |
| drawing process | 3623 | 4409 | 4620 | 4676 | 4718 |
| JS heap | 164 | 207 | 230 | 240 | 260 |
| arrays in the page | 1351 | 1462 | 1451 | 1444 | 1495 |
| GL textures, count | 229 | 315 | 349 | 362 | 354 |

- **Textures and the drawing process level off**: +211, +56, +42 MB a round; no more textures after round 3.
- **The JS heap does not**: +23, +10, +20 MB a round of 1.7 km, about 1 MB for every 100 m walked. Small, but no end to it is in sight. What holds it is not known yet.
- In all about 0.5 GB more after three further rounds. Not a danger in an hour of play here; a session of several hours would need a look.

## Again on KIT 9d09e5531, three rounds (12-31)

At home after garbage collection, MB: page + drawing process 8486, 8807, 8796 (start 6647); JS heap 206, 228, 237 (start 152); arrays 1567, 1567, 1562. Level after the second round but for the JS heap, whose growth
shrinks: +22, then +9. About 0.9 GB more than ec4861d42 at the same point: GL textures by our count of 4 bytes a texel 2453 to 2529 MB against 2100 to 2247.
The second heap snapshot ended the page for lack of memory on this 16 GB machine; what grows is still open.
