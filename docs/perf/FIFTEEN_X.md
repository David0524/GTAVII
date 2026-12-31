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

## Where we stand, 12-30: start against today (M)
6d3aa28f against integration c96fa64fc as shipped, in turn on one machine, WebGL2 in software, 960x540, four standing places, day and night, 3 rounds; at every place the detailed fronts were checked to be in. In brackets: 95% range. **15x is not near: level on Low, heavier than at the start on High.** The city grew in between (detailed fronts: 4 then, 122 on Low and 226 on High now), so this is not the worth of the savings.

| start -> today | Low | High |
|---|---|---|
| frame (corrected 12-31) | +1.4% (-1.1 to +5.0); second page of the same build -0.9% (-3.0 to +2.6) | **+11.9%** (+4.5 to +17.2); second run **+9.6%** (+7.2 to +25.1) |
| frame, day / night | +0.3% / +7.5% | -1.0% / **+21.8%**; second run +3.8% / +26.9% |
| main thread | 14.3 -> 13.7 ms, -3.4% (-5.2 to -0.3) | 30.3 -> 41.1 ms, **+35%** (+31 to +39) |
| processor time of the drawing process | +0.6% (-2.5 to +11.3) | +7.2% (-1.1 to +40.6) |
| draws | 356 -> 245 | 733 -> 492 |
| triangles | 1.79M -> 0.88M | 5.32M -> 3.06M |
| **"15 times lighter", so far** | **about 1.0x** | **about 0.9x the frame, 0.6 to 0.75x the main thread** |

- **High once more on 12-31, now with a check that the interiors are there** (a start without them is lighter): frame +9.6% (+7.2 to +25.1), day +4%, night +27%; main thread 21.1 -> 31.7 ms, **+58%** (+53 to +66). The frame is confirmed; the main thread lies between 1.35 and 1.6 times the start. A compile check ran for some seconds beside the second run.
- **Correction, 12-31:** the timer read the first frame of every block without its drawing (found by TIMING). High first read +12.6% twice; without those frames it is +11.9% and +9.6%. Low, the noise results and every main thread figure stay as they were (`tools/perf/pairRecalc.cjs`).
- **By day one place makes High's picture heavier:** near (17, -52), W 23rd looking over Madison Square. There the frame grew by 58 to 68% by day and 70% at night. By day the other three places lie between -6 and +10%; at night W 23rd at (-56, -42) grew by 44 to 52% as well, the last two by 8 to 16%. Low shows it too: +30% at night there.
- **The main thread on High is heavier at all four places,** with a third fewer draws: the cost per draw and the work beside the draws grew.
- **Limits:** milliseconds are this machine's, use ratios. Fewer cars stood near today (23 against 40 on High), which flatters today. 16% of the machine was still busy while both High pages were frozen (background workers), 4% on Low. No statement about a real graphics card.
- An older table (12-25, builds without 92ea0336e) said -1.5% on Low, +5.1% and +46% main thread on High. It is replaced by this one.

**Tried and dropped:** sharing the texture flip flags cut the values sent per object from 11,528 to 2,419 on High, but time moved only -1 to -3% there and +1 to +2% on Low. Noise in shaders: at most -5% on Low and -3% on High (`NOISE.md`).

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

## 5. The route to 15x, version 1 (15X, 12-24)
**The target is 15 times lighter with no visible loss.** This page says how far each measure gets and where the sum ends today. **M** measured, **E** my estimate, **U** unknown. Estimates are for planning; none may be quoted as a result.

### Fixed baseline
Build 6d3aa28f, High, Madison Square start, by day. Every later figure is compared with this one.

| column | baseline | target (1/15) | today | factor today |
|---|---|---|---|---|
| main thread, ms a frame (WebGPU, on foot, GPU work dropped) | 18.9 M | 1.3 | about 13.8 with the replay (E: 19.1 M x 0.72 M) | 1.4x |
| graphics work, ms a frame (software renderer, WebGL2, 640x360) | 1,672 M | 111 | 986 M on 6037f1df, one unpaired run each | 1.7x |
| page memory after a collection | 868 MB M | 58 MB | not re-measured on 9.4 | U |
| download to first play | 131 MB M | 9 MB | 124 MB M | 1.06x |

No real graphics card has been measured, so the graphics column can rank measures but not promise frame times.

### What the measurements of 12-24 changed
- **Replay on 9.4 (c63c3cb7): loop 34.7 -> 24.9 ms, -28%,** six interleaved pairs, all lower, on a slower machine state than before; pictures match (RECORDED_DRAWS.md).
- **One more static object costs about 16 us without the replay and about 2 us with it** (M, 0 to 450 added objects, three rounds, noisy). So on WebGPU, merging 300 static objects saves about 0.6 ms (E), not the 3-5 ms this page assumed. On the main thread, merging the city is no longer the big lever; it may still help the graphics card and WebGL2.
- **Where drawing time goes with the replay on** (M, timed per draw, raw ms of a 24.5 ms loop): scene walk, matrices and pass set-up 6.1; crowd 3.7; parks 2.4; parked cars 2.2; detailed fronts 1.8; traffic 1.3; city chunks 1.1 for 213 draws; street furniture 0.8; named people 0.8. Logic is about 6 on top. **What costs is what changes every frame, not what stands still.**

### Main thread (in baseline ms)
| measure | now | after | proven? | risk |
|---|---|---|---|---|
| replay settled draws | 19.1 | 13.8 | M, pictures M in 8 view/backend cases | low; needs long play |
| send only what changed: tree and crowd tables; cars' share is done by vehicles' new cars in the integration build (about 2 MB -> 50 KB a frame, M, different build and scene) | cars, parks, fronts 4.4 | 1.0 | E | low after an audit of every writer |
| people: poses computed on the card, far people posed less often | draws and bodies 3.5 | 1.0 | E | medium: near people must stay every frame |
| scene walk by street tile, fewer passes | 3.4 | 0.8 | E | low |
| static rest (chunks, furniture) | 1.0 | 0.3 | E | low |
| logic: distance checks, 10-20 Hz where unseen, grid lookup | 2.7 | 1.8 | E, part merged, not timed | low to medium |
| **sum** | **13.8** (parts add to about 15) | **about 4.9: 4x** | E | |
| drawing in its own worker, on top | 4.9 | about 2.5 on the main thread, as much again beside it: 7-8x for this thread, no less total work | E, desk study only | high: every scene writer changes; one frame more delay |

### Graphics card (factors on the software figure)
| measure | alone | proven? | risk to the picture |
|---|---|---|---|
| 9.4 work so far | 1.7x | M, unpaired | none reported |
| draw at two thirds of the width and height, rebuild over time | about 1.7x after its own cost | E | highest: shimmer, softness. Only if it can't be told apart in motion |
| halation skipped: 28 -> 16 passes | U, small | passes M | none |
| distant blocks as flat pictures, simpler lamp posts (1.0 M of 4 M triangles, M) | about 1.3x | E | medium: visible switching |
| crowd: cheaper bodies beyond a few metres | about 1.1x (crowd is a quarter, M on an older build) | E | low to medium |
| shadows cached, only movers redrawn | up to 1.1x on High (5-12% M), 1.4x on Ultra (32% M) | E | medium: stepping edges |
| hidden streets skipped by baked sight lines | U; helps vertices more than pixels | U | low if conservative |
| baked light in place of live lights | U; may cost more per pixel than it saves (its owner's warning) | U | it is chosen for looks |
| city culled in compute, indirect draws | near 1x for the main thread now that a static object costs 2 us; for the card U | E | low |
| **combined** (1.7 x 1.7 x 1.3 x 1.1 x 1.1) | **about 4.5x** | E | |

### Memory and download
- **Download: 131 -> 30-40 MB to first play, 3-4x (E),** by loading only the first streets and fetching the rest while playing. Low already starts on 29 MB (M), with smaller textures. The loading chat owns this.
- **Memory: perhaps 1.5-2x (E):** BC1 textures (-65 MB, E), districts unloaded behind the player, no second copy of meshes in the page. 58 MB is less than the engine, physics and one district need today.

### Where the sum ends
| column | reachable with what is listed | gap to 15x |
|---|---|---|
| main thread | 4x; 7-8x with drawing in a worker | 2-4x |
| graphics | about 4.5x | about 3x |
| download | 3-4x | about 4x |
| memory | 1.5-2x | about 8x |

**15x is not in sight on any column with the measures listed.** What would have to be true to close the gap:
- **Main thread:** logic at or below about 1 ms, so simulation, crowd and gameplay choices off this thread too, and drawing in a worker. That is a rebuild of how the game's parts talk to each other, not tuning.
- **Graphics:** about half as many shaded pixels again (screen-space reuse from frame to frame), or a much cheaper surface shader that looks the same. Neither is designed. A real-card profile must come first: it may show a single pass that dominates.
- **Download and memory:** a different way to store the city, for example textures made on the player's machine from small recipes.

### Order of work
1. Prove the replay: 30 minutes of play, interiors, Ultra, PERF's own run.
2. Changed-data-only for cars, parks and crowd: the largest cheap step.
3. Scene walk by tile.
4. Real-card profile (asked of the user). It decides the graphics order.
5. Prototypes side by side: poses on the card; two-thirds resolution with rebuilding, judged in motion.

## 6. Ten most expensive things on the main thread, integration build 3cc15850d (M, 12-24)
High, WebGPU, 13:00, no replay, GPU work dropped, free camera (no player on foot), averages over 60 frames, timed per draw with nested passes taken out; the timer adds some cost to every draw. Raw ms of this machine: use the order and shares. Today's look, one boot. The rebuilt crowd and the new neighborhoods are not in this build.

| | W 23rd | over Madison Sq | draws, W 23rd |
|---|---|---|---|
| scene walk, matrices, pass set-up and blur passes | 4.2 | 3.9 | 25 |
| city chunks (buildings, ground, props) | 3.5 | 4.9 | 153 |
| parks and trees | 3.1 | 2.7 | 51 |
| detailed building fronts | 2.6 | 2.3 | 68 |
| crowd, drawing | 2.1 | 0.8 | 50 |
| moving traffic | 1.9 | 0.9 | 46 |
| simulation | 1.8 | 1.6 | |
| street furniture | 1.4 | 1.3 | 50 |
| crowd logic and bodies | 1.3 | 0.7 | |
| audio | 0.7 | 0.5 | |

- **The new look (`look=hdr&sun=1.5&daylook=1&adapt=2&gi=1`) gives the same order,** with 17 render calls a frame instead of 29. Whole loop 17-18 ms against 23-30, but in separate boots, not interleaved, so that is not a measured gain. One stall of several hundred ms fell inside traffic's drawing at W 23rd in that run: not explained.
- **Triangles, W 23rd: street lights 838,000 of 3.6 million in 14 draws,** more than any other system; cheap here, not on a graphics card.
- **New neighborhoods, not measured:** 30-35 draws a view (oversight's figure) would add about 1.2 ms at this build's cost per front draw (E), less with the replay.
- With the replay, city chunks and most fronts should nearly vanish from this list (E, from section 5). Parks, crowd and the scene walk would then lead.
