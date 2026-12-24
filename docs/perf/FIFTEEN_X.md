# 15x on desktop High: where a frame goes, what is in hand, how far that gets us

Shared by PERF (measures, claude/perf-74) and 15X (builds, claude/fifteen-x-74). Draft 1, 12-24. **M** measured, **E** estimated, **U** unknown.

**Read first.** This container has no graphics card. Milliseconds are from its own processor: use shares and before/after, not desktop frame times. The 15x itself can only be signed off on real machines. Starting point: 6d3aa28f. Today: 6037f1df. High, WebGPU unless stated. Details: after-9.4.md, webgpu.md, spike-bundles.md.

## Short answer
**The savings we know of do not add up to 15x on any of the three budgets.**

| budget | start -> today | with everything below | 15x? |
|---|---|---|---|
| main thread | about 1.0x (M: 18.9 -> 19.1 ms) | about 2.5-3x (E) | no |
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
| 4. replayed draws, `?recorded=1` (15X; replaces the static patch, and may make step 2 unnecessary on WebGPU) | 5.2 | **M** 19.5 -> 14.3, 8 interleaved pairs, before 9.4 and without the new cars; picture proof under way (RECORDED_DRAWS.md) |
| 5. sim in a worker | up to 1.3 | **E** |
| 6. halation skipped in the HDR look (28 -> 16 passes) | 0.1-0.3 | passes **M**, ms **E** |
| 7. window plugs, 318 KB a frame | U | upload **M**, ms **U** |
| **sum** | **about 11-13 of 19.1** | leaves 6-8 ms: **2.5-3x** |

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

## The three steps that bring most, after what is already built
1. **Merge the city's draws.** Up to 5 ms of 19, both backends.
2. **Draw in a worker,** or build draw lists on the card. The only known way past about 3x on the main thread.
3. **A real-card profile.** Without it the graphics budget is guesswork, and it is **U** whether desktop players are held back by the card or by the main thread.

## Tested and dropped
Render bundles (break shop glass, no culling inside), fixed matrices (no gain), a patch in three for instance tables (vehicles' fix covers it), one shared blur (halation is off in the HDR look).

## 4. The whole bill (15X, 12-24)
High, WebGPU, on foot at 14:00, GPU work dropped. "Now" is with `?recorded=1`, one profile run at 8a791a8a (medians per section, so they don't add up exactly). **M** measured, **E** estimate from reading code or profiles, **U** unknown.

### Main thread
| part | now, ms | possible, ms | how | risk to the picture or play |
|---|---|---|---|---|
| draw preparation | 10.0 M (14.7 without) | 5-6 E | vehicles' new cars; people replayed; dynamic data sent only when changed, once audited | none if the exact picture test holds |
| matrices, inside the above | 1.0 M | 0.5 E | bones only where the pose changed | none |
| sim | 1.3 M | about 1.0 E | the grid lookup (`cellsNearQ`, about a quarter of it, M in one profile); sim owns it | none if the visiting order stays the same |
| crowd logic and bodies | 1.3 M | 0.8 E | far people's choices at 10 Hz; building new people in slices | low; walking and near bodies stay every frame |
| player, physics, gameplay | 0.8 M | 0.6 E | distance checks first (merged, not timed) | none intended |
| input and UI | 0.5 M | 0.3 E | no repeated layout reads (merged, not timed) | none intended; needs a look in a browser |
| audio | 0.4 M | 0.3 E | already throttled | low |
| traffic, parked cars, missions, interiors, sky | 0.9 M | 0.5 E | parked cars rebuilt only on change; mission checks at 10 Hz | low to medium: a missed trigger leaves a stale car |
| **whole loop** | **14.3 M** | **about 8-9 E** | | |

From the 18.9 ms where the goal was set (another build and run, so only roughly comparable), 8-9 ms is **about 2x**; 3x needs draw preparation near 3 ms, which I have not shown to be possible. 15x (1.3 ms) is out of reach on one thread. Drawing in a worker would let logic and drawing overlap, so the longer of the two sets the pace; it does not cut the total work.

### Graphics card: no real card has been measured
| part | now | possible | how | risk to quality |
|---|---|---|---|---|
| passes a frame | 28 M | 16 M | halation skipped in the HDR look (decided) | none; its strength is 0 there |
| bloom | 12 of those 16 M | fewer or smaller levels, U | trial with pictures | low to medium: glow shape |
| shadows | 5-12% of software graphics work on High, 32% on Ultra (M, PERF) | U | static maps cached, moving things in a map of their own | medium: stepping edges, stale shadows |
| triangles | 3.9-4.1 M M | about 3 M E | merged cars, merged fronts, simpler lamp posts far off | low, switching must not pop |
| pixels: overdraw and resolution | U | possibly the largest | render smaller, rebuild with a temporal upscaler | highest: shimmer and softness; only with pictures in motion |

### Sim in a worker: decided against, 12-24 (sim, oversight, 15X)
It would save an estimated 0.6-1.1 ms and touches every place gameplay asks the sim something. Taking a car, hits, knock-downs and boarding a cab need an answer in the same frame. Decided from the last snapshot, the worker would keep driving a car the player has just taken for a frame or two, and might give it a fare, a ticket or a tow; each case would need its own undo and test. Copying results out is only 0.13 of 1.58 ms (M, one profile), so there is little to win there either. Don't start it again without a new reason; if it is wanted, sim builds it.

### Drawing in a worker: written option, no trial now
**Trigger:** draw preparation is still above half the frame on real desktops after the steps above, and a real-card profile shows the main thread, not the card, holding the frame back. **Cost:** every system that writes the scene needs a message layer, and input reaches the screen about one frame later (E).
