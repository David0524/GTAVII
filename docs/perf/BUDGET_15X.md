# The budget: what a frame costs today, and what "15 times lighter" asks of each part

Integration c96fa64fc, 12-31. Four standing places (W 23rd, over Madison Square, east of the square, Fifth), 13:00 and 22:30, averaged. **M** measured here, **E** estimate, **?** no way known yet.

**How to read it.** No graphics card in this container. Picture: WebGL2 drawn in software, 960x540. Main thread: WebGPU, graphics work dropped, 480x270. Use the shares, not the milliseconds. **Every share under "picture" depends on a real card** and may look different there; the main thread's do much less.

## The answer first
- **The goal is start / 15.** High is heavier than at the start (frame 1.10 to 1.12x, main thread 1.35 to 1.6x in two runs, `FIFTEEN_X.md`), so from today it takes about **17 times** on the picture and **20 to 24 times** on the main thread.
- **Everything we know how to do, all of it working, gives about 4 to 5 times on each of the two (E).** The rest of the way to 15 has no known method that keeps the quality.
- **The two largest steps are not "make cars cheaper" or "make houses cheaper".** They are: light only what is seen, and light fewer pixels per frame.

## Picture, High
Share of today's frame if only visible pixels were lit, plus what goes into hidden ones. The column adds up to 100, so nothing is missing.

| part | today (M) | goal for 15x (its share / 17) | owner | way | known? |
|---|---|---|---|---|---|
| **pixels lit, then covered** | **27%** | 0 | own engine (WebGPU), 15X (WebGL2) | shape first, light after. Leaves done as a trial: -7 to -9% at the park, 0 elsewhere | yes, principle proven; own cost of the pass open |
| trees and parks | 17% (3 on Fifth, 26 to 38 at the square) | 1.0% | vegetation | fewer leaf layers, cheaper leaf light; their own cap of 2.5 M triangles | part |
| cars | 11% | 0.6% | vehicles, then own engine step 6 | cheaper paint with the same look | **?** |
| detailed fronts | 10% | 0.6% | exteriors, then own engine step 5 | drawn from the card's own list | part |
| people | 10% | 0.6% | crowd, characters, then own engine step 6 | fewer skin and cloth reads at distance | **?** |
| ground and curbs | 9% | 0.5% | streets, weather | wet and dry kept apart, repeated reads gone (weather's 8eccc60ca) | part |
| plain houses | 4% | 0.2% | engine | baked far walls | part |
| lamps and street furniture | 3% | 0.2% | streets | | small |
| sky, far city, the rest | 3% | 0.2% | weather, engine | | small |
| glow and other full-screen passes | 6% | 0.3% | engine, look critic | fewer or smaller passes | **?** |

Across all parts:
- **About two thirds of the frame is lighting pixels, one third is shapes and set-up (E from M):** half the resolution each way makes the frame 50% shorter.
- **Shadow maps' own draws: 4%.** Leaving them out is not a lever for the picture.
- **Noise: at most 3%** (`NOISE.md`). Closed.

### How far the known steps carry the picture (E, one on top of the other)
| step | frame left | risk to quality |
|---|---|---|
| today | 100 | |
| only visible pixels lit (ceiling, the pass itself not counted) | 73 | none, same picture |
| half the pixels each way, the rest rebuilt from the frames before (the rebuilding itself not counted) | about 43 | **real:** wires, leaves, letters in motion. Must be judged by the look critic, moving |
| shapes and set-up three times cheaper (card's own list, step 5) | about 21 | none if done right |
| **sum** | **about 4 to 5 times** | |
| still missing to 1/17 | 3 to 4 times more | **?** Light per visible pixel would have to cost a quarter. Light worked out once and kept (patches, own engine step 4) could be a way; nobody has shown it |

## Main thread, High
Leaving parts out one at a time counts some work twice (they add up to 35 ms where all together are 31), so the shares are scaled to add up to 100.

| part | 13:00 / 22:30, ms (M) | share | goal, ms | owner | way | known? |
|---|---|---|---|---|---|---|
| plain houses (150 draws) | 3.0 / 3.4 | 12% | 0.14 | engine, own engine step 5 | replay (`?recorded=1`: works, off; pictures on the newest build still missing), later the card's list | yes |
| trees and parks (35) | 3.7 / 2.2 | 11% | 0.13 | vegetation | already few draws; the rest is per-frame lists | part |
| detailed fronts (47 to 66) | 2.5 / 2.7 | 10% | 0.11 | 15X, exteriors | one shadow batch for all houses: **next task** | yes |
| people (57 to 76) | 3.2 / 1.7 | 9% | 0.10 | crowd, own engine step 6 | poses on the card, one draw per kind | yes, not built |
| cars (84 to 101) | 2.6 / 2.3 | 9% | 0.10 | vehicles, 15X | fewer passes per car kind, still buffers | part |
| lamps and street furniture | 2.0 / 1.5 | 7% | 0.08 | streets | as for the fronts | yes |
| sky, far city, the rest | 1.4 / 1.5 | 6% | 0.07 | engine | replay | yes |
| ground and curbs | 1.3 / 0.3 | 3% | 0.03 | streets | replay | yes |
| **game logic:** simulation, crowd, streaming, traffic, input, sky values | about 3 | 14% | 0.16 | sim, gameplay, crowd, engine | to a worker (the sim has a worker version, `sim/remote.ts`, not used by the game; the sim itself is 0.5 to 1.4 of the 3 ms), or less often | part |
| scene walk, passes, light set-up | about 4 | 19% | 0.21 | own engine | gone when three.js leaves (step 7) | yes, far off |
| **whole** | **23.9 / 21.3** | 100% | **1.1** | | | |

- **Where "4 to 5 times" comes from (E):** the card's own list brings all drawing to about 2 ms, the logic stays at 3: 22.6 -> 5 ms. With the simulation in a worker as well, a little better.
- **Even if drawing cost nothing at all, the game's own logic (about 3 ms) is 2 to 3 times over the whole goal.** So 15x on the main thread needs both: the card's own list for the drawing, and logic moved off the main thread.
- Single values wander by about 1 ms between rounds; the order of the middle rows is not certain.

## Ultra
Main thread 45.0 / 43.3 ms, 1.9 times High, with twice the draws (991 / 1,054) and 6.5 to 7.0 M triangles (M):

| part | ms, 13:00 / 22:30 |
|---|---|
| plain houses (**345 draws**, High 150) | 9.6 / 6.5 |
| people | 6.6 / 5.7 |
| cars | 4.6 / 6.5 |
| trees and parks | 6.1 / 3.1 |
| detailed fronts | 1.5 / 6.5 (too uneven to rank) |
| lamps and street furniture | 3.1 / 2.8 |
| sky, far city, the rest | 2.8 / 3.8 |
| ground and curbs | 1.7 / 2.0 |
| not in these draws | 7.5 / 5.9 |

- **Ultra draws the whole scene twice** (a first pass for depth and normals that carries the lighting code along). Making that pass light-free is the obvious first step, and it is the same work as "shape first" (own engine, 15X).

**Picture, Ultra (M; W 23rd and over Madison Square only, so trees weigh more than in High's table):** the frame is about 1.15 to 1.3 times High's there. Lit, then covered 28%, trees and parks 22 (13 on W 23rd, 31 to 38 at the square), cars 12, people 10, detailed fronts 10, ground 9, plain houses 5, the rest 3, lamps and furniture 3. (Adds up to 102: rounding and noise.) Drawn on WebGL2; whether Ultra's own extra passes all run there was not checked. Goal: the same as High's, a seventeenth or less.

## What should come first
1. **Shape first, light after** (own engine on WebGPU, 15X's simple form on WebGL2). Largest known step without touching the picture. On Ultra it replaces a pass that exists already.
2. **Fewer pixels, rebuilt from earlier frames** (own engine): larger than anything in houses, cars or people. It has to be tried early, because the look critic may say no, and then the plan loses its second pillar.
3. **Houses, cars, people from the card's list** (own engine steps 5 and 6) before bounced light (step 4): steps 5 and 6 carry most of the main thread. Bounced light makes pixels dearer unless it replaces light we work out today. **This is my advice to own engine and oversight, for the frame only; what the picture needs first is the look critic's call.**
4. **Fronts' shadows in one batch, replay on, logic off the main thread:** the main thread's part that doesn't wait for the new renderer.

## What only a real graphics card can settle
- Whether two thirds of the time is really pixels there, or shapes. That decides between steps 2 and 3 above.
- What the hidden pixels cost: cards sort some of it out themselves.
- The share of the full-screen passes and of leaves.

## Limits of the numbers
- Standing still, dry, no driving, no interiors, one build.
- Main thread on WebGPU at 480x270; the 1.35 to 1.6x against the start is from WebGL2; the goals in the table use 1.35.
- The parts' shares come from leaving one part out at a time. For the picture they were taken with the finished depth kept, so that nothing behind a missing part gets lit instead.
- "Known" means that a way is known, not that it is built.

Tools: `tools/perf/budget.js`, `hiddenParts.js`, `overdraw.js`.
