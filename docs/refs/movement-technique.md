# Movement technique: making people carry weight, cheaply

Research for `src/characters/anim/` and `src/characters/crowd/`, 24 December 2026. Principles and published math only: no game's animation, data or proprietary code is copied.

How to read the evidence tags:

- **[S]** read in the source itself, linked. **[2]** read in a secondary source, or only in a search summary.
- **[M]** measured here on our code or on a scratch benchmark (Node 22, 2.3 GHz Xeon container, one thread). Not a browser number.
- **[I]** inference or my recommendation. Tune it by eye.

## 0. Summary

**Where the time goes today [M].** `Animator.update` costs 4 to 8 µs per person. The whole `Character.update` costs 66 to 75 µs (`tools/characters/alloc-probe.ts`, 12 people, flat ground). Sampling and blending clips is therefore about a tenth of the near-ring cost. In a CPU profile of the same tool, inclusive shares were: skirt clearance (`clearLeg`) 24% averaged over 12 people of whom only the skirted pay it, foot IK 16%, `updateMatrixWorld` 14%. A flat typed-array forward pass over 56 joints takes 1.4 µs. Better motion is affordable; the scene-graph work around it is what should shrink.

**Build order [I]**

| # | Build | Expected cost (JS, main thread) | Main risk |
|---|---|---|---|
| 1 | Inertialized or dead-blended transitions in `Animator` | 2 to 5 µs per person while fading, minus one clip sample (1.5 µs) | odd poses from large extrapolation: cap velocity, adapt half-life |
| 2 | Leg fixes: soft knee limit, two-leg pelvis height, unlock radius, exact exponential damping | about zero | tuning on stairs |
| 3 | Starts, stops and plant turns driven by distance, with a real acceleration limit | about zero | needs clips; feels sluggish if overdone |
| 4 | Pose solve on flat arrays, writing bones once at the end; skip the skirt solve when it cannot matter | saves perhaps half of 70 µs | touches hand IK, props, skirts |
| 5 | Crowd: transition inside the existing two-frame fetch, then a bone-palette pass | first part free; palette on the CPU about 0.26 ms for 167 people | WebGL2 upload path |
| 6 | Layered hits with anticipation, short hit-stop, stepped recovery | about 5 µs per reacting person | conflicts with foot locks |
| 7 | Eye, head and torso timing; breath, fatigue and gesture timing | 1 to 3 µs | looks mechanical if synchronized |
| 8 | Motion matching: player first, then up to about 10 near people | about 0.05 to 0.1 ms per frame in total | **data**, not CPU |
| 9 | Clip storage: 12-bit meshopt quaternion filter | load time only | fingers and long chains |

Do not build learned motion matching, full active ragdoll or GPU motion matching for this game now.

## 1. Motion matching

**How it works.** Clavet's formulation: many times a second, compare the current pose and the wanted path with every captured frame and jump to the cheapest. He matches only a few bones (local velocity, feet positions, feet velocities) plus future position, orientation and velocity, precomputed. The slides name LOD and KD-tree as optimizations but give no timing. **[S]** Simon Clavet, Ubisoft Montreal, "Motion Matching and The Road to Next-Gen Animation", GDC 2016: [slides](https://media.gdcvault.com/gdc2016/Presentations/Clavet_Simon_MotionMatching.pdf), [abstract](https://www.gdcvault.com/play/1023280/Motion-Matching-and-The-Road).

**Reference recipe [S].** Holden, Kanoun, Perepichka and Popa, "Learned Motion Matching", ACM TOG 39(4), July 2020: [paper](https://www.theorangeduck.com/media/uploads/other_stuff/Learned_Motion_Matching.pdf).

- 27 numbers per frame: future ground positions (6) and facing (6) at 20, 40 and 60 frames ahead at 60 Hz; two foot positions (6); two foot velocities (6); hip velocity (3).
- Cost is the squared distance between normalized vectors. Each *feature*, not each axis, is divided by its standard deviation; a user weight of 1 was sufficient in most cases.
- Search every N = 10 frames, or when input changes sharply. When a clip ends, search; never land close to a clip's end.
- Acceleration: axis-aligned boxes over runs of 16 and 64 consecutive frames, with early exit. They preferred this to a KD-tree because memory is read in order.

Holden's demo code (weights below) is MIT; its LaFAN1 motion data is CC BY-NC-ND 4.0, so **the data cannot be used here**. [Repository](https://github.com/orangeduck/Motion-Matching), 2021. **[S]**

```
z = (x - mean) / s        s = std(feature block) / weight
cost(i) = sum_k (q_k - z_ik)^2            keep playing unless strictly cheaper
weights: foot position 0.75, foot velocity 1.0, hip velocity 1.0,
         path position 1.0, path direction 1.5
```

A cheaper pose feature merges position and velocity: `2*pos/y + vel/y^2`, with `y = 2 ln2 / halflife` (his example uses 0.15 s). The author says it is not extensively tested. **[S]** Holden, [Inertialization Transition Cost](https://theorangeduck.com/page/inertialization-transition-cost), 2 June 2022.

**Published cost [S]** (paper Table 3, optimized C++, one thread, Xeon 3.5 GHz, uncompressed animation):

| Case | Frames | Features (MB) | Poses (MB) | One search | Per frame, N = 10 |
|---|---|---|---|---|---|
| Locomotion, plain | 89,480 | 9.4 | 42.7 | 90 µs | 9 µs |
| Terrain, plain | 170,534 | 23.3 | 81.4 | 213 µs | 21 µs |
| Locomotion, learned | same | none | 5.3 total (networks) | | 197 µs |
| Terrain, learned | same | none | 5.5 total (networks) | | 200 µs |

The learned version took 14.7 hours to train for locomotion. It saves memory and costs CPU: about twenty times more per frame than plain matching here. Transition blending took about 20 µs per frame in their engine.

Other variants:

- A mixture-of-experts version (ACM, 15 November 2023, DOI 10.1145/3623264.3624442) claims about 8.5 times less CPU for large crowds and 80% of learned matching's memory. **[2]** Its page returned 403.
- "Environment-aware Motion Matching", [arXiv 2510.22632](https://arxiv.org/html/2510.22632v1), 2025: 0.80 ± 0.16 ms per search with obstacle terms against 0.22 ± 0.05 ms for plain matching (Unity Burst, i7-12700K). **[S]**
- Traverse Research, [Motion matching on the GPU](https://traverse.nl/blog/motion-matching-on-the-gpu/), 25 September 2026 (states it was drafted by an AI, then approved by the team): 250 characters searched in 0.18 to 0.36 ms per command buffer in a debug build. They ignore candidates within 0.333 s of the current frame, stagger searches per character, and note that building the query from a pose stripped of root motion gives wrong velocities; use the database row being played. **[S]**

**Is it practical in JavaScript?** Yes. **[M]** Plain JavaScript, 27 floats, boxes of 16 and 64, smooth *synthetic* data:

| Frames | Boxes, median | Boxes, p95 | Exhaustive | Feature memory |
|---|---|---|---|---|
| 5,000 | 10 µs | 23 µs | 147 µs | 0.5 MB |
| 20,000 | 20 µs | 50 µs | 585 µs | 2.2 MB |
| 100,000 | 72 µs | 163 µs | 3,009 µs | 10.8 MB |

Eleven people at 10 searches a second make 1.8 searches per 60 Hz frame: under 0.1 ms with boxes at 20,000 frames. Real data may prune worse; an exhaustive fallback would cost about 1 ms a frame, so keep the boxes.

**The obstacle is data.** Our stock library holds 45 clips, 75.6 s, mostly loops **[M]**. Matching a handful of loops is a slow state machine. 100STYLE (Ian Mason and others, 2022) holds over four million frames at 60 Hz: walks, runs, backward, sidestep, idles, transitions, [project page](https://ianxmason.github.io/100style), CC BY 4.0, credit required. **[2]** Confirm the license on the Zenodo record (it returned 403 to me). Capture is on flat ground from one actor.

**Recommendation [I].** Keep the phase-driven gait as the base and as the crowd's bake source. After items 1 to 4, add a matcher behind the same `Animator` interface for the player only, with 5 to 10 minutes (9,000 to 18,000 frames at 30 Hz) of starts, stops, turns, pace changes and shuffles. Search only outside steady straight walking. Extend to near people if the gain shows.

## 2. Inertialization and dead blending

**Idea [S].** Switch to the new clip at once and fade only the leftover offset, so one clip is evaluated instead of two. David Bollo, Microsoft, "Inertialization: High-Performance Animation Transitions in 'Gears of War'", GDC 2018, [abstract](https://www.gdcvault.com/play/1025331/Inertialization-High-Performance-Animation-Transitions). I could not open the slides or the video.

**Spring form [S]** (Holden, [Spring-It-On](https://www.theorangeduck.com/page/spring-roll-call); code MIT in the repository above):

```
on switch:   x += src - dst ;  v += srcVel - dstVel
each frame:  y = 2*ln2/halflife ; e = exp(-y*dt) ; j = v + x*y
             x = e*(x + j*dt) ;  v = e*(v - j*y*dt) ;  out = dst + x
```

For joints, `x` is a scaled angle-axis vector of `src * inverse(dst)`, on the shortest arc.

**Fixed-time form.** Bollo's curve is a quintic reaching zero offset, speed and acceleration at `t1`, starting from `x0` and `v0`. Two safeguards: drop `v0` if it points away from the target, and shorten the blend if it closes too fast. **[2]** Varma Dandu, [AnimForge](https://animforgesystems.com/blog/inertialization-and-dead-blending.html), 10 November 2026. The fifth-order polynomial with zero jerk is also described in the [Half Pound Filter paper](https://arxiv.org/html/2602.21702), February 2026. Those conditions give a short closed form, which I derived and checked numerically against the usual expanded coefficients. **[I]**

```
t1 = min(t1, -5*x0/v0)  when v0 opposes x0 ;   v0 = 0 when it points away
x(t) = (1 - t/t1)^4 * (x0 + (v0 + 4*x0/t1)*t)      0 <= t <= t1
```

**Dead blending [S].** Carry the old pose forward with decaying velocity and cross-fade from that ghost. Holden, [Dead Blending](https://www.theorangeduck.com/page/dead-blending), 25 February 2023; [Unreal node](https://www.theorangeduck.com/page/dead-blending-node-unreal-engine), 13 August 2023.

```
y = ln2/halflife ;  ghost(t) = x0 + (v0/y)*(1 - exp(-y*t))
halflife per axis = clamp(0.3 * (dst - src)/srcVel, 0.1, 1.0)
out = lerp(ghost, dst, smoothstep(t/blendTime))
```

**Usual values.** Reference demo: transition half-life 0.1 s, foot-lock half-life 0.1 s, controller velocity and turn half-lives 0.27 s **[S]**. Traverse uses 0.15 s **[S]**. Holden calls 0.2 s a normal blend time **[S]**.

**Pitfalls.**

- A spring has no fixed end and can overshoot **[S]**. Dead blending damps detail of the new clip and can slide feet **[S]**.
- Blends that pass 180 degrees flip sides: remember the first direction **[S]**.
- Rapid interruptions: in one author's synthetic test, inertialization peaked at about 4 times normal acceleration and dead blending at about 1 **[2]** (AnimForge).
- Offsets move the feet: run the foot lock after the transition, never before **[I]**.
- Reset on teleports, cuts and first frames **[I]**.

**For us [I].** Actions now fade with `w += (target - w) * min(1, dt/blendIn*2.5)`, evaluating base and action and depending on frame rate. Use the spring (0.10 to 0.15 s) for attacks and hits, and dead blending (0.25 s) for gait, idle and ordinary actions, which get interrupted. Keep weights only for true layers (upper body, aim). A 48-joint spring pass costs 2.3 µs **[M]**.

## 3. Feet, legs, look-at, starts and stops

**Foot lock [S]** (Holden's `controller.cpp`): on contact, freeze the toe's ground position and fade to it with zero target velocity; on release fade back; **unlock when the animated toe is more than 0.2 m away**; keep 0.015 m of leg length in reserve; toe height 0.02 m. Valve uses a "footbase", a horizontal shadow of the foot whose surface the lowest part of the foot always touches, so heel strike and toe-off survive. Clavet's slides: lock the toe when it moves little in the main animation.

**Soft knee [S].** Kovar, Schreiner and Gleicher, "Footskate Cleanup for Motion Capture Editing", SCA 2002, [paper](https://graphics.cs.wisc.edu/Papers/2002/KSG02/cleanup.pdf): near full extension a tiny gain in reach needs a big knee change, so the knee pops. They fade knee extension out beyond about 160 degrees (2.8 rad) and let leg length absorb the rest; the largest change was 2.6% of leg length. Our `twoBoneIK` clamps only 0.1 mm short of straight. **Limit reach smoothly from about 97% of leg length and drop the pelvis for the remainder [I].**

**Pelvis height [S].** Rune Skovbo Johansen, "Automated Semi-Procedural Animation for Character Locomotion", master's thesis, 2009, [PDF](https://runevision.com/thesis/rune_skovbo_johansen_thesis.pdf), eq. 7.12 to 7.17. For each leg find the hip height that keeps the clip's hip-to-ankle distance (`want`) and the height that fully straightens it (`max`):

```
A = avg(want) - min(want) ;   B = min(max) - min(want)
hip = min(want) + A*B/(A + B)                  (A + B = 0: hip = min(want))
```

Ours drops by the worst foot and damps, which sinks the body on stairs. This formula stays below the straight-leg limit and is smooth when the feet swap roles. Clavet's advice agrees: pull the hips down smoothly, never hyper-extend the knee, accept slight ground penetration over a jolt. **[S]**

**Steps on curbs and stairs [S].** Joe van den Heuvel, James Cunliffe and Eddie Parker (Valve), "The Right Foot in the Wrong Place", SIGGRAPH Talks 2021, [abstract](https://history.siggraph.org/wp-content/uploads/2022/06/2021-Talks-Heuvel_The-Right-Foot-in-the-Wrong-Place.pdf). Offline, store each foot's flight as progress between two footsteps plus offsets. At run time predict the next landing, ray-cast there once, and replay the flight between real footsteps. Slowing down then needs only less root travel, with lift scaled to match. They change clip only while a foot is down. **Best single upgrade for our curbs: one ground query per step at the predicted landing instead of tracking the ground under a moving foot [I].**

**Warping.** Clavet found plain sliding often looks better than time-scaling to catch up **[S]**. Epic clamps play rate to 0.75 to 1.25 by default and suggests stride warping for the rest **[S]** ([API](https://dev.epicgames.com/documentation/en-us/unreal-engine/python-api/class/AnimDistanceMatchingLibrary)). Orientation warping turns the legs toward travel while the body counter-rotates ([Pose Warping](https://dev.epicgames.com/documentation/en-us/unreal-engine/pose-warping-in-unreal-engine)). Our stride limits (0.25 to 1.3) are wide at the low end; below about 0.6 use a slower clip **[I]**. For travel up to about 45 degrees off facing, turn the hips fully and counter-rotate the spine over three joints, before using the strafe clip **[I]**.

**Distance matching [S].** Store root distance to the stop for each stop-clip frame; each frame show the frame whose distance equals what remains. Epic warns it ignores the previous gait phase, so keep left- and right-foot versions. Valve sampled candidate paths at fixed distances instead of times because recorded accelerations varied too much.

```
stop distance d = v^2/(2a) ;   frame = lookup(distanceCurve, remaining)
```

**Weight lives in the root [I].** Limit player acceleration and turning before adding pose lean. An outside observer notes that shooters commonly reach 4.5 m/s in about 10 frames, beyond human ability (section 7). Suggested start: 0 to walk in 0.35 to 0.5 s, walk to jog in 0.5 to 0.8 s, and an immediate visible weight shift in the first 50 to 80 ms so input feels heard.

**Simulation and animation may disagree a little [S].** Clavet clamps the entity to 15 cm around the simulated point. Holden's demo has the same 0.15 m, corrects with 0.1 s (position) and 0.2 s (rotation) half-lives, and never corrects by more than half the character's own motion, so corrections hide in movement: [Code vs Data Driven Displacement](https://www.theorangeduck.com/page/code-vs-data-driven-displacement).

**Eyes, head, torso [S].** Andrist, Pejsa, Mutlu and Gleicher, "A Head-Eye Coordination Model for Animating Gaze Shifts of Virtual Characters", ICMI workshop 2012, [paper](https://pages.cs.wisc.edu/~bilge/pubs/2012/ICMI12-W-Andrist.pdf):

- Head starts between 100 ms before and 100 ms after the eyes. Above 30 degrees, head-first is 3.05 times likelier.
- Mechanical eye range 45 to 55 degrees; it shrinks as the head speeds up: `range * (1 - headSpeed/600)`, in degrees per second.
- Eye speed rises with angle to about 500 degrees/s. A 24-degree shift gives a head peak of 50 degrees/s.
- After the eyes arrive, the head stops or continues, a per-person "head mover" value from 0 to 100%.

When a walker changes direction the head turns before the rest of the body (Hollands, Sorensen and Patla, 2001, [abstract](https://link.springer.com/article/10.1007/s002210100811)). **[S]** Shares to start with **[I]**: under 15 to 20 degrees eyes only; then head and neck about 60 to 80% of the rest; torso from about 50 degrees, starting 100 to 200 ms later; feet beyond about 80. Our `lookAt` turns every part at once, so add delays, a blink on large shifts and eye counter-rotation while the head catches up.

## 4. Additive layers, speech and idles

**Gesture timing.**

- 83.1% of strokes overlapped a pitch-accented syllable (1,333 gestures, one lecturer). Shattuck-Hufnagel and Ren, Frontiers in Psychology, 2018, [paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC6137092/), CC BY. **[S]**
- In natural English conversation pitch accents came on average only 17 ms ahead of the nearest gesture peak (Loehr 2012), and 95.7% of peaks co-occurred with an accent (Jannedy and Mendoza-Denton 2005). **[2]** Both as reported by [Fung and Mok 2018](https://www.cuhk.edu.hk/lin/people/peggy/FungMok_JPhon_2018.pdf).
- Pointing starts early: hands left about 507 ms (SD 204) before the focused one-syllable word and finished about 940 ms after it. Cantonese, laboratory. **[S]** Fung and Mok 2018.
- Head-nod peaks fall near the end of the stressed syllable in words stressed first (mean 67 ms before its end) and earlier otherwise. Catalan. **[S]** Esteve-Gibert and others, Speech Prosody 2014, [paper](https://repositori.upf.edu/server/api/core/bitstreams/7bda4c3b-e25d-41ba-907c-e0293d39ff90/content).

Rule **[I]**: tag stressed words in each line. Start the hand 0.4 to 0.6 s earlier, put the stroke's peak on the stressed vowel with 50 to 80 ms of scatter, hold, and release at the phrase end. Gesture on a fraction of accents, larger on the key word. If audio latency is uncertain, be early rather than late.

**Breath and fatigue.** For The Last of Us Part II, GDC 2021 coverage reports a "breath table" linking breathing animation to the breath audio system, per-emotion offset layers over a neutral idle to save memory, and a fatigue layer in melee faces. **[2]** [Famitsu](https://www.famitsu.com/news/202108/02228953.html), August 2021, Japanese, on Keith Paciello and Christian Wohlwend's talk. For us **[I]**: one effort value per person (rises with speed, stairs and fights; recovers over 20 to 60 s) drives breath rate (about 0.25 to 0.7 Hz), chest and shoulder amplitude, forward stoop, arm swing and step scatter. Trigger breath sounds from the same phase. Apply on the spine before arm IK so held props stay put.

**Idles.** Egges, Molet and Magnenat-Thalmann, "Personalised Real-Time Idle Motion Synthesis", Pacific Graphics 2004, blends small posture variations with balance shifts to avoid the repetition of small clip sets. **[2]** abstract only. `restOnLeg` already shifts weight every 11 to 20 s; add **[I]** three or four slow noise channels with unrelated periods (head, chest, wrists), rare fidgets from a shuffled list with a per-person cooldown, and no fidget repeated by neighbors within about 10 s.

## 5. Hits, falls and fights

**What the sources say**

- Derek Mattson (Naughty Dog, design owner of player weapons on The Last of Us Part II) argues weapon feel "is almost entirely hit reactions": brains expect a body to move in certain ways. His order: sound animation and hit detection first, effects second. He replaced a rigid torso box with several capsules so hits land where the body is. **[S]** "A Second Shot", GDC 2024, [slides and notes](https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Mattson_Derek_ASecondShot_Notes.pdf).
- Ming-Lun Chou (Naughty Dog), GDC 2021: longer, clearer attack tells than in earlier games; hit frames, target tracking and invincibility are tags on the attack's timeline; an attack does not start if range, facing or line of motion fail. **[S]** [Game Developer](https://gamedeveloper.com/design/how-naughty-dog-defined-melee-attacks-and-behaviors-in-i-the-last-of-us-part-ii-i-), 21 July 2021.
- Michal Mach (Naughty Dog), GDC 2017: a physics layer over gameplay animation for "added fluidity and momentum" first gave poor results, until physics objects could be driven more predictably by animation. **[S]** abstract only: [GDC Vault](https://gdcvault.com/play/1024087/Physics-Animation-in-Uncharted-4).
- Zordan, Majkowska, Chiu and Fast, "Dynamic Response for Motion Capture Animation", SIGGRAPH 2005: simulate just after impact, meanwhile search for the recorded motion that fits the state best, and steer into it. **[S]** [abstract](https://history.siggraph.org/?p=113900).
- Masahiro Sakurai: in hit-stop both fighters freeze for a moment to stress the impact; games where you strike many enemies use little, since constant freezes slow play. **[2]** [translated excerpt](https://mynintendonews.com/2015/11/12/sakurai-talks-about-the-term-hitstop-used-in-fighting-games/), November 2015. Precise frame counts online are mostly unsourced; I found no primary figure for a realistic game.

**Recommendation [I]**

1. *Layered hit*: a chain of critically damped springs (spine, neck, head, struck limb), kicked by impulse direction and hit height, over a short chosen clip. The spring part extends the `snap` we already use. Start with 4 to 12 degrees at the chest, 0.10 s half-life. Struck part first, neighbors 30 to 60 ms later.
2. *Whole-body consequence*: push the root through a decaying velocity (0.2 to 0.8 m/s), then one or two **real catch steps** using the turn stepper. A hit without a step reads as weightless.
3. *Anticipation*: 0.25 to 0.45 s of visible wind-up for non-player attackers; 0.08 to 0.15 s for the player, whose input must answer. Hips lead shoulders lead fist.
4. *Hit-stop*: 40 to 70 ms for a punch, 80 to 100 ms for the heaviest blow, on the two fighters' pose clocks only, never on the world, camera or audio. Off in crowds.
5. *Recovery*: 0.3 to 0.6 s of follow-through; allow movement to cancel only its last part.
6. *Falls*: keep clips. Pick by hit direction and gait phase, align with obstacles, and blend to a lying pose. A simple point-mass ragdoll (about 11 points) is worth it only for stairs, car hits and ledges, one or two at a time: play the fall clip, hand over at loss of support, then choose the get-up clip by pose match.

Main risk: springs fighting IK. Order: clip, transition, hit springs, pelvis, feet, hands, look-at.

## 6. Crowds

**Published points**

- Animation textures: 9,547 characters at about 34 frames/s on a GeForce 8800 GTX, 160 instanced draws instead of 59,726. Bryan Dudash (NVIDIA), GPU Gems 3, chapter 2, 2007, [text](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-2-animated-crowd-rendering). **[S]**
- Hitman: Absolution showed crowds of 1,200 at 30 frames/s on its consoles (GDC 2012, Kasper Fauerby). No cost breakdown in the [public abstract](https://gdcvault.com/play/1015315/Crowds-in-Hitman). **[S]**
- **Update rate.** McDonnell, Newell and O'Sullivan, "Smooth Movers", SCA 2007, [paper](https://diglib.eg.org/handle/10.2312/SCA.SCA07.259-270): **16 poses per second** sufficed for background characters at 80% acceptance; about 40 looked smooth in all their tests; faster cycles, faster travel and larger groups need more; clothing and scene complexity did not matter. **[S]** They did not test distance.
- **Variety.** Copied appearance is far easier to spot than copied motion, and color, orientation and motion mask it (McDonnell and others, "Clone Attack!", 2008, [abstract](https://research.gold.ac.uk/id/eprint/15203)). **[S]** Three walks spread evenly looked as varied as all-unique motion (Pražák and O'Sullivan 2011), and one motion per 25 people was enough in large crowds (Adili and others), as reported in [Shape Shifters](https://arxiv.org/html/2412.16151v1), 2024. **[2]**
- **Budgets.** Unreal's Animation Budget Allocator lowers tick rates to fit a fixed main-thread budget, interpolating between ticks. Its quality examples run from 1.0 to 2.5 ms and the interpolated tick interval defaults to at most 6. [Docs](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-budget-allocator-in-unreal-engine). **[S]**

**Ours.** 23 crowd bones, 552 bytes per frame in half floats. Middle ring 24 texel fetches per vertex, far ring 6. `pickClip` changes clips with a hard cut. **[M]**

**Recommendation [I]**

1. **Free clip transition**: for 0.2 to 0.3 s put the old clip's nearest frame in `frame0`, the new clip's nearest in `frame1`, and use the third value as the fade. Same shader, same 24 fetches. Match gait phase (the walks already share it). Averaged matrices shrink limbs when poses differ widely, so use it for nearby poses and route sit or lie changes through a transition clip.
2. **Palette pass**: compute each visible person's 23 bone matrices once per frame, blending up to four frames, then skin from that palette. Vertex fetches fall from 24 to 12 and fades become proper. On WebGPU use a compute pass; on WebGL2 blend in JavaScript: 0.26 ms and a 180 KB upload for 167 people **[M]**. The shadow pass gains too. Measure on a real GPU before keeping it.
3. **Clock by distance**: near people at full rate to about 6 m, 30 Hz with interpolation to 13 m, with feet solved every frame for whoever stands on a curb. The far ring uses the nearest frame, so its effective rate is the baked rate: walks at 24 are fine, while actions are baked at 6 to 15, under the 16 above. Slow poses can stay there; raise quick ones (argue, hail, stumble, shove, now 15) to 20 or so.
4. **Bones by distance**: 56 near, 23 middle, about 12 far (pelvis, chest, head, upper and lower limbs), remapped offline. This saves atlas space and palette work, not vertex fetches.
5. **Hand-over**: when a crowd person becomes a full character, start it at the same clip and phase and dead-blend 0.2 s.
6. Stop paying for unseen precision: no foot IK on flat sidewalk when stance slide is under about 1 cm; no skirt solve for people beyond about 8 m or standing still with the skirt settled.

## 7. What makes those games feel heavy

### Stated by the developers

- **Red Dead Redemption 2.** Phil Hooker, Rockstar North: Euphoria is used "to enhance the physics-based reactions of both humans and animals"; collisions were made more impactful, part of a "larger goal to always make you feel like you're physically in the world"; outside Euphoria the "entire animation system" was overhauled. **[2]** quoting VG247, [GamingBolt](https://gamingbolt.com/red-dead-redemption-2s-euphoria-engine-is-radically-overhauled-says-rockstar), 2018.
- **Red Dead Redemption 2 horses.** Tobias Kleanthous, Rockstar North, GDC 2021: a slower, more grounded world than GTA; input lag was added so it feels like an animal, not a vehicle; real horses side-step and lean before turning; one-shot transitions were replaced by continuous acceleration and deceleration, called "Don't stop moving"; "stop matching" picks where to begin stopping; deeper water slows and changes the gait. **[2]** [PC Gamer report](https://www.pcgamer.com/the-mind-boggling-work-that-went-into-red-dead-2s-incredibly-lifelike-horses), 2021. This is about horses.
- **Grand Theft Auto VI, looking back.** Mike Jones, Director of Animation: "fast and responsive yet maintain a weight which grounds our world in realism"; Red Dead had "an appropriate slower heartbeat"; vaulting tries "to maintain momentum". Mark Tennant, Vice President of Animation: close to a thousand animation sets for ambient activities. **[S]** [TechRadar](https://techradar.com/gaming/there-are-close-to-a-thousand-animation-sets-for-ambient-activities-how-rockstars-gameplay-animation-makes-gta-6-a-fully-living-and-breathing-world-from-breathtaking-foot-chases-to-details-like-how-characters-open-a-door), 20 November 2026.
- **Grand Theft Auto V.** Hooker: a character's animation set changes with the situation, such as under fire. **[2]** [PC Gamer, citing Game Informer](https://www.pcgamer.com/grand-theft-auto-v-is-taking-the-best-parts-of-rockstars-previous-games). I found no Rockstar statement on weight in V's walking.
- **The Last of Us Part II.** Anthony Newman, co-director: motion matching replaced a distinct state machine, and "with every foot plant, every turn, there's as little blending as possible". **[2]** GameSpot interview quoted by [Push Square](https://www.pushsquare.com/news/2019/09/the_last_of_us_2s_motion_matching_system_sounds_like_the_future_of_animation_in_games), September 2019. Naughty Dog's own GDC 2021 summary calls the system experimental and admits not everything went to plan: [page](https://www.naughtydog.com/blog/naughty_dog_at_gdc_2021). **[S]** See also Mattson and Chou in section 5.

### Opinions of outside observers

- Dan Lowe, game animator then at EA Motive: typical shooters go from 0 to 4.5 m/s in about 10 frames; Rockstar's realistic movement allows higher quality animation "at the expense of game feel". [Cartoon Brew](https://www.cartoonbrew.com/educational/an-analysis-of-animation-systems-in-red-dead-redemption-2-166968.html), 24 November 2018.
- GamingBolt reports players disappointed by less Euphoria in GTA V than in IV (same article as above).

### Principles for us [I]

Momentum in the root before decoration in the pose. Prepare, act, recover. Continuous speed instead of canned switches. Few blends, with foot plants respected. The world pushes back: slope, load, water, collision, injury. Every contact has a consequence. Answer input at once with a weight shift even when travel builds slowly. Avoid copying the added lag: ours is a browser game with its own latency.

## 8. Clip compression

**Error metric [S].** Nicholas Frechette, [Measuring Accuracy](https://nfrechette.github.io/2016/11/01/anim_compression_accuracy/), 1 November 2016, and [ACL's documentation](https://github.com/nfrechette/acl/blob/develop/docs/error_metrics.md): compare whole-chain (object-space) transforms, not local rotations, at points a small distance from each bone. He suggests 2 to 10 cm for most bones. ACL's published tests use 3 cm and a 0.01 cm threshold.

```
error = max over bones, frames, axes p of | T_raw*p - T_lossy*p |,   |p| = 3 cm
```

**ACL results [S]** (MIT; CI also builds it to WebAssembly; v2.2.0): Carnegie Mellon set, 9 h 49 m, 66.58 MB, 21.5:1, maximum error 0.0100 cm: about 1.9 KB per second of animation (my division). Paragon, 7 h, 166.1 MB, 25.7:1: about 6.6 KB/s, with many more tracks per clip. Whole-pose decompression 0.7 to 2.2 µs for two ordinary clips on an iPad. [CMU](https://github.com/nfrechette/acl/blob/develop/docs/cmu_performance.md), [Paragon](https://github.com/nfrechette/acl/blob/develop/docs/paragon_performance.md), [decompression](https://github.com/nfrechette/acl/blob/develop/docs/decompression_performance.md).

**Simple quantization [S].** Niklas Frykholm, Bitsquid, [low-level animation](http://bitsquid.blogspot.com/2009/11/bitsquid-low-level-animation-system.html), 20 November 2009: 2 bits for the largest quaternion component's index plus 10 bits for each of the other three (32 bits, precision 0.0014); positions 16 bits over ±10 m (0.3 mm); add keys by halving the worst interval until under the error limit.

**meshoptimizer [S]** (MIT, already a dependency): the quaternion filter stores 4 to 16 bits per component in 8-byte elements, for rotations in animation; the exponential filter suits translations. [EXT_meshopt_compression](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Vendor/EXT_meshopt_compression/README.md).

**Our clips [M].** `anims.bin`: 1,081,084 bytes for 75.6 s (14.3 KB/s; 3.3 KB/s with Brotli). `anims_ambient.bin`: 2,507,400 bytes for 359.3 s at 15 Hz (7.0 KB/s; 2.3 with Brotli). Trial on `anims.bin`, 30 Hz, constant joints stored once, errors at 3 cm with *approximate* bone lengths:

| Variant | KB/s | + Brotli | Median error | Largest |
|---|---|---|---|---|
| 16-bit filter | 3.3 | 2.4 | 0.01 mm | 0.08 mm |
| **12-bit filter** | **2.3** | **1.5** | **0.75 mm** | **1.9 mm** |
| 10-bit filter | 1.8 | 1.1 | 2.9 mm | 6.2 mm |
| 12-bit, every 2nd frame dropped | 1.5 | 1.0 | 0.85 mm | 312 mm |

Dropping frames blindly fails on fast clips, so reduce keys only by measured error.

**Recommendation [I].** Ship 12-bit filtered rotations and decode at load to the present `Int16Array`, so sampling does not change. About 2.3 KB/s before Brotli makes ten minutes of matching data about 1.4 MB. Accept up to 2 mm for bodies and 0.5 mm at stance feet; the build should fail above that. In memory, uniform 30 Hz int16 costs 13.4 KB/s for all 56 joints, so ten minutes is 8 MB: store body joints only and share hand poses. ACL in WebAssembly is unnecessary until the library passes tens of minutes. Main risk: small rotation errors at the pelvis showing at the feet; the foot lock hides most of it.

## 9. Uncertain, and what I could not open

- Bollo's slides and video, Mach's 2017 and 2021 Naughty Dog talks, Fauerby's slides (abstracts only). No published timing for Clavet's For Honor system was found.
- VG247's and GameSpot's original interviews, the 2023 mixture-of-experts paper, the Zenodo record and Mandel's work on ragdoll return: not opened, or refused.
- Laurent Delayen's Paragon talk, often credited for distance matching: slides not found, so Epic's documentation is cited instead.
- Loehr, Jannedy, Pražák and Adili are quoted through other papers.
- No source gives per-bone CPU costs or bone counts by distance for a shipped game, nor hit-stop lengths for a realistic one.
- All timings of ours come from one server CPU, without a browser or GPU. The search used synthetic data. The compression test used approximate bone lengths.
- Every value marked [I] is a starting point to tune against film.
