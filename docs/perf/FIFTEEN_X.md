# 15x on desktop High: where a frame goes, what is in hand, how far that gets us

Shared by PERF (measures, claude/perf-74) and 15X (builds, claude/fifteen-x-74). Draft 1, 12-24. **M** measured, **E** estimated, **U** unknown.

**Read first.** This container has no graphics card. Milliseconds are from its own processor: use shares and before/after, not desktop frame times. The 15x itself can only be signed off on real machines. Starting point: 6d3aa28f. Today: 6037f1df. High, WebGPU unless stated. Details: after-9.4.md, webgpu.md, spike-bundles.md.

## Short answer
**The savings we know of do not add up to 15x on any of the three budgets.**

| budget | start -> today | with everything below | 15x? |
|---|---|---|---|
| main thread | about 1.0x (M: 18.9 -> 19.1 ms) | about 2-2.7x (E) | no |
| graphics work (software figure) | about 1.7x (M, one unpaired run each: 1,672 -> 986 ms) | U, no real card | U |
| download to first play | 1.06x (M: 131 -> 124 MB) | U | no |

## 1. Main thread, one frame (start, 14:00, on foot, sim and crowd running)
| system | today, ms | |
|---|---|---|
| city draws | 5.1 | M (saved when hidden; 264 draws) |
| car draws | 4.7 | M (140 draws) |
| crowd draws | 2.5 | M (90 draws) |
| street furniture, trees, street lights | 1.1, 0.9, 0.4 | M, each near the noise |
| glow and output passes | about 0.3 | M (time in their draws only; pass set-up not included) |
| rest of drawing: scene walk, sorting, culling, pass set-up | about 1.9 | M (left when everything is hidden) |
| sim | 1.3 | M |
| bodies, crowd logic, fighting | 1.1 | M |
| input and UI | 0.7 | M |
| player, physics, gameplay | 0.7 | M |
| missions, parked cars, traffic, audio, interiors, other | 1.3 | M |
| **whole loop** | **19.1** | M (rounds 31.5, 18.0, 19.1; parts don't add up exactly) |

The shadow pass is inside the draws above: about 15% of the loop, of it about 1 ms static and the rest people and cars.

| step, in expected order | saves, ms | state |
|---|---|---|
| 1. vehicles' new cars (21167d513) | 2.8 | **M** on ae5183510 (5.1 -> 2.3); not merged. The whole loop fell more, not explained |
| 2. merge the city into few draws | up to 5, likely 3-4 | **E**; the ceiling is M. Nobody has started |
| 3. crowd: shared draws and shadow bodies (58416a8b7) | 1-2 | **E**; about 1.8 ms of crowd shadow draws is M |
| 4. skip the refresh of unchanged objects (**15X has it now,** installed from our own code, nothing patched in three) | 1.9 in a still view; **probably less in play** | **M** with a still camera and the sim off. 15X, first trial on foot (High, WebGPU, 1ac8279, four short pairs): about 5% of render time, buffer writes 3,200 -> 1,050 a frame. Waiting for a commit and a switch |
| 5. sim in a worker | up to 1.3 | **E** |
| 6. halation skipped in the HDR look (28 -> 16 passes) | 0.1-0.3 | passes **M**, ms **E** |
| 7. window plugs, 318 KB a frame | U | upload **M**, ms **U** |
| **sum** | **about 10-12 of 19.1** | leaves 7-9 ms: **2-2.7x** |

**Why it stops there:** with nothing in the scene at all, the loop still takes about 6 ms (M: 8.5, 5.6, 6.0). 15x would be 1.3 ms.

**What would go further without touching the picture:** run drawing in its own worker thread, so game logic and draw preparation overlap; draw lists built on the graphics card (culling with indirect draws), so the cost no longer follows the number of objects. Both **U**, both large. A player whose frame is limited by the graphics card gains nothing from this budget.

**Regular spikes, separate from the average (M):** the far shadow maps are redrawn on a timer. High +1-3 ms, Ultra +5-12 ms, about one frame in twenty. Cure: redraw only when something static changed, never two in a frame.

## 2. Graphics card (software figures, so a ranking and counts only)
| | start (6d3aa28f) | today (6037f1df) | |
|---|---|---|---|
| draws, day view | 1,105 | 648 | M |
| triangles | 9.6 M | 3.9 M | M |
| passes | about 30 | 28 | M (59 -> 55 framebuffer switches, two a pass) |
| shadow maps | 3 at 2048 | 3 at 2048 | M; one redrawn a frame, a far one on the timer |
| graphics work, software, ms a frame | 1,672 | 986 | M, single unpaired runs; pairs are queued |

- **Where it goes (M, older 83fe5015, software):** crowd about a quarter, buildings about a fifth, street lights an eighth, trees a twelfth.
- **Shadows:** 5-12% of graphics work on High (M), 32% on Ultra (M, one pair).
- **In hand:** 12 blur passes gone with halation (M). Street lights 1.0 M triangles in 9 draws, and at Ultra 1.73 M by exteriors' count: a simpler post at distance (**E**, most of it). Exteriors' merged fronts and shadow stand-ins, crowd's 3-7% fewer triangles, the Ultra park's 38-52% fewer park triangles (owners' counts).
- **Ultra draws the city about twice as often as High** (548 against 218 draws, M). Why: U. Worth a look before anything else on Ultra.
- **What would give the most is U** until someone runs `?bench=1&hud=1&gpu=1` on a real card. Pixels, not triangles, usually limit a desktop card at 1440p; then resolution scaling with good upsampling is the large lever, and it needs a picture check.

## 3. Memory and download (High)
| | start | today | |
|---|---|---|---|
| download to first play | 131 MB | 124 MB | M |
| JS heap, day view | 743 MB | 747 MB | M, before a collection |
| our textures and buffers | U | about 0.6 GB on a desktop card (BC7) | M by format |

- **In hand:** BC1 for opaque colour textures -65 MB (**E**). The bake adds 3.8 MB of download and 13 MB of texture, the new crowd 6.4 MB of files (owners' figures).
- 15x here would mean about 9 MB to first play. Not reachable with this city; loading less before the first frame is the lever (**U**).

## To measure after the 9.4 gate: 15X's replay of finished draws (claude/fifteen-x-74)
- **Commit:** 15X names the final one before the start; nothing before f0debbc2 (WebGL2 shadows were wrong).
- **Switches:** `?recorded=1` everything (replay, lean refresh, matrix skipping), `?lean=1` only the lean refresh. With neither, two changes stay on (clock and sun in a shared buffer, plug upload removed), so **"before" is engine's head without the branch**. In one page: set `__T74.lean.on` and `__T74.recorded.on` together and leave a few frames. **`__T74.lean.fault` must be null at the end, or the run doesn't count.**
- **15X's own figures (High, WebGPU, five interleaved pairs, an earlier commit):** render 21.4 -> 16.0 ms, loop 29.4 -> 23.4.
- **Plan:** budget.ts pairs on both backends, three views plus a dense street of cars and people. Pictures against two unmodified sets: 13:00, 22:00, rain, shop windows, lamps switching on, streaming on a drive, doors and signs, a car hit and pushed (matrices), interiors entered and left.

## The three steps that bring most, after what is already built
1. **Merge the city's draws.** Up to 5 ms of 19, both backends.
2. **Draw in a worker,** or build draw lists on the card. The only known way past about 2.7x on the main thread.
3. **A real-card profile.** Without it the graphics budget is guesswork, and it is **U** whether desktop players are held back by the card or by the main thread.

## Tested and dropped
Render bundles as one recording per block (break shop glass, no culling inside; 15X, from reading three: bundles run after everything else in the pass, see-through parts included, and it is now trying one recorded command per draw instead), fixed matrices (no gain), a patch in three for instance tables (vehicles' fix covers it), one shared blur (halation is off in the HDR look).
