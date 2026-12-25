# Baked light for the whole map: loading by block

Status 2026-12-24: steps 1 to 3 are built and tested on Madison, the only baked block. Step 4 is a design.

## What players must get
- Nothing waits for a big file before play. No visible jump when detail arrives, at a block's edge, or in a fast car.
- Nearly the same cost per pixel as today: 4 reads of one 3D texture instead of 3 (7 in the band where street and wall grids cross).
- A missing or failed block falls back to coarser light, never to black.

## Files
| file | holds | size |
|---|---|---|
| `<block>.bin` | street 1 m, walls 4 m | Madison 3.61 MB (measured) |
| `<block>.low.bin` | the same, averaged to 4 m / 8 m | Madison 0.25 MB (measured) |
| `city.bin` | the whole map, coarse | not baked yet; size unknown |

## One moving window, not one texture per block
The GPU holds ONE fine volume of fixed size that follows the player, and later one small volume for the whole map.
- The worker keeps the unpacked blocks near the player and fills the window from the finest data it has at each point
  (`spread()` in relight.ts already does this for coarse data).
- The shader sees one box with a movable origin (a per-frame uniform in place of today's constant). It never knows about
  blocks, so a block's border needs no blending and costs nothing.
- At the window's edge the light fades to the coarse city volume; today it fades to the old analytic fill.

Why not a texture per block: each pixel would have to choose, and at a border read two; and blocks differ in size.

## When the player moves: one texture that wraps round
(First plan: a second texture and a switch. Dropped: three does not rebind a plain material's textures while its mesh stands
still, the trap that kept the far skyline on noon light; and it needs twice the memory.)
- A probe's place in the texture depends only on its place in the WORLD: index modulo the window's size, in x and z. When the
  window moves 32 m, everything still inside it stays where it is; only the strip that came in is written, over the strip
  that left. Nothing in view changes.
- Hardware filtering across the wrap needs one extra column and row: a copy of the first after the last.
- While a strip is going up, the box the shader trusts (a per-frame uniform) is the overlap of old and new; it grows when
  the strip is complete. The usual fade at the box's edge covers it.
- All blocks must share one lattice: street probes at n + 0.5 m, wall probes at 4n + 2 m, so block edges fall on multiples of
  4 m. Madison's already do.
- Window size: 256 x 256 m on the street is about 10 MB, one texture. To be checked: 128 m of detail around the player must
  be enough.
- Blocks load when their box is within ~150 m, and are dropped beyond ~300 m.

## Four boxes (window.ts)
| box | cell | size | used up to | filled from |
|---|---|---|---|---|
| near: street | 1 m | 256 m | 88 m | `<block>.bin` |
| far: street | 4 m | 512 m | 216 m | `<block>.low.bin` |
| walls | 4 m | 336 m | 128 m | `<block>.bin`, else the low file |
| high: walls | 8 m | 512 m | 216 m | `<block>.low.bin` |

One texture, 257 x 45 x 451, 20 MB (Madison alone took 21.7). "Used up to" counts from the CAMERA, with a soft fade: fades that hung
on the boxes jumped with their 32 m steps (seen on buildings 170 m off). It stays inside what a box holds for sure while a move is
made at 50 km/h. A pixel reads the ground row and one box (4 reads), two boxes only where they cross.

## The ground is not flat
Street level runs from -11 m to +12 m over the map, by up to 10 m inside one 200 m chunk (measured from terrain.bin).
Madison's fixed range, -4 to 9 m, fits only because Madison is flat.
- Probes stand at a height above the GROUND: column (x, z) starts at the terrain's height there, rounded to 1/8 m. Neighbouring
  columns shear against each other and the lookup shears the same way, so filtering stays right.
- The shader needs that height. It goes into a spare row of the same 3D texture, 8 bits over 32 m: one more read (4 instead
  of 3), no new texture slot (garments and car paint are near the limit).
- The street / wall crossover (6.6 to 7.9 m) then also counts from the ground.
- This changes where the bake puts its probes, so it must be in BEFORE the final Madison bake.

## Memory
Measured in Node on Madison (1.68 million probes, about 1.03 million of them reachable):
| | worker memory |
|---|---|
| before: every probe, every hour | 93 MB of records, plus the 113 MB inflated body while loading |
| now (`unpack.ts`) | **37 MB**, compressed file included |

Only reachable probes are kept, and of the sun's six hours only the two in use. Each layer is its own deflate section in the
file, so the next hour is unpacked from the compressed bytes when the clock gets there: 0.5 to 1.3 s in the worker, on this
machine and busy with a bake. The output is byte for byte what it was. Not counted: the mixed volume and its spare on the
main thread, 2 x 21.7 MB for Madison today.

## Steps
1. Boot from the coarse file, blend to the fine one. **Built** (`BakedLight.loadFine`, `?gifine=0` shows the coarse light).
2. a. Probes above the ground, in the bake tool and the shader; then the final Madison bake.
   b. Movable window over one block: wrapped addressing, strips, the trusted box as a uniform. Test: walk and drive across Madison, compare
   pictures before and after a step; they must not differ.
3. Several blocks: a list of blocks with their boxes, load and drop by distance. Then Hotel Corwin.
4. `city.bin`, and the fade to it in place of the analytic fill.

## Checks made (Madison, WebGL2, software rendering)
- Camera still, boxes moved 32 to 64 m under it, night and day: road, walls and distant buildings unchanged (0 at night, 1 of 255 by day);
  only clouds and flickering windows differ.
- 250 m along Fifth at 50 km/h, 21:50, a picture every quarter second (`shots/gi/drive.jpg`): 7 moves; the near box always reached at
  least 100 m ahead, 88 are used. A fill took 0.3 to 0.6 s in the worker. Uploads were given 15 frames' worth per picture.
- Coarse to full light at night in six steps (`shots/gi/blend_night.jpg`): about 1 of 255 a step on the pavement.
- Two halves of Madison as two blocks give the whole one byte for byte (unit test). Not yet driven across: there is no second block.
- Not measured: the main-thread cost of an upload at a real frame rate.

## Checks before it counts as done
- Pictures either side of a window step (the wrap seam included) and of a block border: no visible difference.
- Longest main-thread stall from an upload (today 14 slices a frame).
- Worker memory with two blocks loaded.
- A car at top speed: the window must keep ahead of it, else the coarse light shows, which has to look acceptable.

## Tried and dropped: smoothing the light before coding (2026-12-24)
An edge-preserving average over 27 neighbours made Madison 22 to 29% smaller. Two bakes of one block with different random seeds showed that it takes out detail,
not noise: on the street the sky layer is 0.2% from an independent bake as it is and 1.7% after smoothing, shop light 4% against 82%. What compresses badly is real.

## Blocks baked, and how to switch one on
A block's light fits the buildings it was baked with, so a block is listed in `public/data/gi/blocks.json` only in a build that has those buildings. Its files can
lie in the folder before that: what is not listed is never fetched.

2026-12-25: madison, corwin, w23 and w28 are baked on integration 82b801d8c and listed. The two Times Square files are older (12-24, sunlit walls a fifth too dim in what they throw back) and
need 42nd's buildings. Engine 9.4.6 changes houses in every block: bake again after it is merged, `npx tsx tools/gi/rebake.mts --since <the commit before it>`.

| block | entry for blocks.json | baked with | full / coarse |
|---|---|---|---|
| corwin | `{"id":"corwin","box":[-440,-808,-120,-552]}` | same tree | 1.87 / 0.17 MB |
| w23 | `{"id":"w23","box":[-440,-284,-136,80]}` | same tree | 2.34 / 0.23 MB |
| times42 | `{"id":"times42","box":[-712,-1676,-424,-1328]}` | same tree | 2.50 / 0.22 MB |
| timesnorth | `{"id":"timesnorth","box":[-720,-1868,-488,-1676]}` | same tree | 1.25 / 0.12 MB |
| w28 | `{"id":"w28","box":[-440,-552,-136,-284]}` | same tree | 2.19 / 0.20 MB |
| madison | `{"id":"madison","box":[-136,-284,184,80]}` | integration 82b801d8c, 12-25 | 3.18 / 0.25 MB |
| corwin | `{"id":"corwin","box":[-440,-808,-120,-552]}` | integration 82b801d8c, 12-25 | 1.87 / 0.17 MB |
| w23 | `{"id":"w23","box":[-440,-284,-136,80]}` | integration 82b801d8c, 12-25 | 2.34 / 0.23 MB |
| w28 | `{"id":"w28","box":[-440,-552,-136,-284]}` | integration 82b801d8c, 12-25 | 2.24 / 0.21 MB |

## What a probe says (T74GI5, 2026-12-24)
E(n) = a + b·n + c (n.y² - 1/3) + d (n.x² - n.z²). The first two terms alone left everything that looks up in a street 30 to 34% too dark, pavement, road, shoulders,
car roofs, and some walls up to twice too bright: a street's sky is a bright strip overhead, open at the ends. c and d fill two free corners of the texture: same reads per
pixel, same memory. The bake fits the six axes. `tools/gi/ballTruth.mts` compares the shipped file with a path trace that shares nothing with the bake but the scene:

The texture keeps one c for three colours. Undersides paid for that: at 18:20 their red/blue was 1.0 to 1.5 where the trace says 0.9 to 1.0. `pack` now puts that
error on the brighter of the two faces: undersides 0.9 to 1.1, faces looking up off by 0.01 to 0.04. No new bake needed.

2026-12-25: at 14 random street points of the Herald block at noon the bake was 7% darker than the trace, its sun bounce 12%, though the trace shares its scene. A surface cell of a
wall also held the shell behind the kit, backs of cornices, floors: nobody sees them, no sun reaches them, and averaged in they made sunlit walls throw back 21% too little. Cells now
take their points and colour from what rays from the street hit (bake.mts 2b; `--check` measures it: walls -0.7%). Same points after: -1.0% on average, each within 2%. Blocks baked before
have the old error, and with it brownstone tenements that threw back twice too much. The table is from before.

| 12:00, light on a face, volume against path trace | up | down | four sides |
|---|---|---|---|
| shade on Broadway (-10, 0) | -3% (was -30%) | -3% | -4 to +2% (was -10 to +78%) |
| sunny side of 23rd (-40, -20) | +1% (was -33%) | -9% | -0 to +2%, the darkest +26% (was +107%) |
| Fifth (-30, -80) | -3% (was -34%) | -7% | -9 to +1% |
| under the park's trees (57, -88) | +21% | +4% | +6 to +34% (the bake and the trace each scatter leaves at random) |
