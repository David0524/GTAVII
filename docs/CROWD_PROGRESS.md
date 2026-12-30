# Street crowd: progress

Owner: the street crowd chat (`claude/crowd-74`). Scope: mid ring, far ring, the hand-over between rings, variety. Files: `src/characters/crowd/*`, `tools/crowd/*`.

## 24 Dec: everyone clearly an adult, sitting, old walks

- **Too young.** `src/characters/body/adult.ts`: `readsYoung(appearance)` says why someone could be taken for under 25 (height, build, haircut, a face without lines), `adultSeed(seed)` who takes their place: same sex, nearest in height, build, skin and age. Used for all street and room people (CrowdRenderer, persons.ts). About half of all random seeds are replaced: the generated face has no lines before about 33, so 25 to 32 stays out until the faces are older-looking. Loosen it then.
- **The set.** 167 on the street (84 women; 45 of the first 90), 30 at work (7 policemen, 4 handcart men, 7 newsstand sellers, 3 card dealers). Everyone was photographed as the near body, standing and sitting, at about 3 m and looked at one by one. Ages 25-34, 35-44, 45-54, 55-64, 65+ among the first 90: 22, 24, 23, 18, 12%, against 25, 19, 18, 17, 21% of the grown-ups living in Manhattan in 1970 (docs/refs/crowd.md; fewer past 65 on purpose: working streets by day); clearly grey hair 20%.
- **The mix of 3,000 random people**, before and after the rule:

```
ms per seed 0.91
women before 1216 height 1.621 short 28% slight 22% heavy 12% | 25-29 22% 30-44 46% 45-59 23% 60+ 9% | skin light/mid/dark 30% 41% 29%
women after 1216 height 1.624 short 25% slight 10% heavy 12% | 25-29 0% 30-44 35% 45-59 54% 60+ 11% | skin light/mid/dark 28% 43% 29%
men before 1784 height 1.751 short 15% slight 22% heavy 11% | 25-29 19% 30-44 46% 45-59 23% 60+ 12% | skin light/mid/dark 28% 44% 28%
men after 1784 height 1.753 short 12% slight 11% heavy 12% | 25-29 8% 30-44 47% 45-59 33% 60+ 13% | skin light/mid/dark 29% 44% 27%
```

- **Who plays whom** is decided in `crowd/casting.ts`: job clothes only in that job, people in a room fit the work, copies kept apart by where they will be in 24 seconds. `npx tsx tools/crowd/castcheck.ts` runs it over 50 real rooms, a made-up sewing loft and 20 simulated street spots (80 views), without pictures. It is a sample: small changes to the list move a view or two. With 167 people (Ultra) all pass; with 90 (High) 2 of 80 street views have three repeats; with 74 (Medium, was 44) 8 fail, five of them a pair within 3 m.
- **Walks.** The captured walks are off (`?newwalk` shows them) until their posture is corrected. Walks are made when the game starts, so nothing is baked again.
- **Sitting.** Six ways (`anim/seated.ts`), solved for each body, at the seat's own height; in a skirt ankles crossed or one leg over the other. Bags are put away while seated.
- **The walk table** was too wide for a graphics card with 90 people's captured walks and the whole crowd vanished: 4096 rows now, held by tests/crowd-atlas.test.ts.
- **Copies.** One person twice within 25 m: whoever is out of view a few seconds becomes someone else (`partTwins`). Two who meet in view stay alike until copies can change colour.

## Step 1a: near builds that never arrived (2026-12-23)

- **Seen by players:** yes. People stood at mid detail right in front of the camera for as long as they lived; one was 0.7 m away for 145 s.
- **Cause:** `requestNear` waits for the head to load, then read `a.id`. The sim reuses its `PedView` objects, so by then `a` was another ped. The build went out under that ped's id (logged: 154 sent as 155, 282 as 284), the reply was dropped, and the right person stayed `pending` for good. It needs a head that isn't cached yet; it doesn't depend on machine speed.
- **Fix:** the id and archetype are taken when the request is made (`?oldnearid`: before). The worker answers every request (`buildFailed`, retried after 5 s), and a request unanswered for 20 s is asked again (`?neartimeout=` s). `crowdStats.nearFailed` / `nearRetries` count them.
- **Checked:** engine head 1ac827927 plus this change, High, WebGL2 on SwiftShader, 23rd & 5th, one run: nobody left waiting at +20 s, 0 failures, 0 retries (the timeout never fired, so the id fix alone did it). Before: 2 stuck in each of two runs.
- **For engine:** `docs/crowd/step1-stuck-builds-on-1ac827927.patch` (in 9.4).

## Baseline: who is at low detail within 15 m

`tools/crowd/probe.ts`: every on-screen person within 15 m, logged on every crowd update. Engine head 1ac827927 before the fix, default spawn, one run each. SwiftShader is slow, so "waiting" is worse here than on a real desktop; "over the limit" is not affected by speed.

| tier | full detail | over the near limit | waiting for a build |
|---|---|---|---|
| High (limit 10) | 315 | 299 | 108 |
| Ultra (limit 14) | 420 | 236 | 76 |

Still open: the people over the limit.

## Picture of step 1a, and the counts again (High)

`shots/crowd/001_stuck_builds_fixed_high.jpg`: each person within 15 m labelled full or LOW (labels are a moment older than the picture, so some sit beside their person; the man in the centre with no label is the player). One run, pool complete, counted only after the street had drawn (16 crowd updates): 134 full detail, 64 over the limit, 2 waiting. Not comparable with the baseline table, which includes the seconds behind the fade.

Neck-seam test on this branch: 10 tests, 0 fail, 2 known todos.

## How to draw the crowd: one instanced draw, body shape read from a texture

`tools/crowd/bench` (`node tools/crowd/bench/run.mjs 120`): 120 people, 60 shapes, 2,812 triangles each, one run, software GL. Synthetic: spheres, no skinning, no shadows. Draw commands are counted at the GL / GPU call.

| | WebGL2 draws | WebGPU draws | CPU ms, WebGL2 / WebGPU |
|---|---|---|---|
| one mesh per shape (today) | 60 | 60 | 1.0 / 0.8 |
| BatchedMesh | 1 | **120** | 0.5 / 0.5 |
| one instanced mesh, vertices from a texture | **1** | **1** | 0.4 / 0.4 |

- **Correction (12-23, later):** BatchedMesh's 120 came from this benchmark alternating the shapes. three r187 merges neighbouring instances of the same shape on WebGPU, so with people sorted by shape it is one indexed draw per visible shape inside one render object, each with its own index order. `crowdBatch.ts` uses that; the decision below is withdrawn.
- **Decision:** the texture path. Draws no longer depend on how many bodies are in the pool, so everyone can keep their own body in every ring and the mid/far stand-ins can go.
- **Cost to watch:** triangles are unrolled, so each vertex is shaded about 6 times where an indexed mesh shades it once or twice, and every person pays for the largest shape's triangle count. GPU time can't be judged on a software renderer.

## New mid body, stage 1: the source views (2026-12-23)

- **Order changed:** the baked body comes before the single-draw path. Today's crowd material reads 34 floats per vertex and several noise octaves per pixel; porting that to a vertex texture would be thrown away. The baked body needs position, normal, one UV, bones and one texture.
- **What exists:** `tools/crowd/bake` builds a full-detail person from a seed (same appearance, outfit, head and hair choice as a near build) and renders 4 body and 4 head views in the rest pose, in even white light. Nothing in the game uses it yet.
- **Board:** `shots/crowd/002_bake_source_views.jpg`, the first six identities, not picked. Eyes, brows, mouth and hair outline survive at 128 px a head view.
- **Cost here:** 0.23-0.62 s to build and 4.0-5.7 s to render per identity, software GL. Too slow and too hitchy to do in play, so the pool is baked offline and shipped.
- **Planned size (estimate, not measured):** about 155k texels an identity, about 0.2 MB compressed with mips, so about 20 MB of GPU memory for 96 identities.
- **Open:**
  - hands are cut off at the sides of the body views (widen them);
  - the low mesh, its UVs and the hair outline are not started;
  - for characters: seed 1736347352 is 25 with grey hair, and her bob covers one eye.
- `claude/characters-74` (5d113a00, slacks and pelvis) is merged in.

Next: low mesh with each triangle mapped to its best view, a hair hull, then the runtime (one draw per ring), then near builds from the same identity.

## Vertex cost of the single draw (not settled)

`tools/crowd/bench/strips.mts`: 12 of today's mid bodies (mean 2,983 triangles), vertex shades per triangle with a simulated 16-entry FIFO cache. Every strip was checked to hold exactly the mesh's own triangles.

| layout | shades per triangle | one draw for all shapes? |
|---|---|---|
| unrolled corners (the benchmark's) | 3.00 | yes |
| one strip per body, one shared index pattern | 2.12 | yes |
| each body's own index buffer | 1.28 | no |
| lower bound (unique vertices) | 0.71 | - |

(The earlier "about 6 times" was shades per unique vertex on the test spheres; this table is per triangle.) Clothing seams split today's meshes, so strips stay short. To measure again on the baked mesh, against one topology shared by all bodies. The choice waits for that, with skinning, shadows and every cascade counted.

## New mid body, stage 2: the low mesh (2026-12-23)

`shots/crowd/003_baked_mid_vs_full.jpg`: the baked body beside the full-detail person at 4, 10, 20 and 40 m. Test page, rest pose, **not in the game yet**.

- **How** (`tools/crowd/bake/lowmesh.ts`): triangles never seen from 41 directions go; the rest is welded and simplified (700 head, 1,500 body); card hair becomes a hull cut by the real hair outline; each triangle takes the view that sees it best. Skirts go on pelvis and thighs.
- **One command** for the whole pool: `npx tsx tools/crowd/bake/run.ts --out <dir> --n <people>` (`--preview 4,10,20,40` for the comparison). Rejected people are in `EXCLUDE` (oversight: seed 1736347352, reads young).

Measured on the first 7 people:

| | per person | 200 people |
|---|---|---|
| triangles | 2,183-2,657 (source 13,000-31,000) | |
| bake time here | about 1.3 s, plus the build | about 5-6 min |
| mesh, packed, not compressed | 60-74 KB | about 13 MB |
| picture, WebP quality 60 | 9 KB | about 2 MB |
| picture on the GPU, RGBA8 with mips | 1.0 MB | **about 200 MB: too much** |
| picture on the GPU at 1 byte / 0.5 byte a texel (calculated) | 0.25 / 0.13 MB | about 50 / 25 MB |

So the pictures must ship GPU-compressed (KTX2). My earlier 20 MB for 96 people assumed a smaller picture (155k texels; it is 197k).

- **Vertex cost:** strips are out. On this mesh they need 2.52 shades per triangle against 1.58 with the body's own index buffer. Left to compare: one topology shared by every body, and one indexed draw per body shape inside a single render object.
- **Open:**
  - hair and faces a little dark: the soft light is in the picture and then lit again;
  - small marks at the belt, collar and cuffs at 4 m;
  - no far mesh yet; not tried walking, in the street, with shadows, or on WebGPU;
  - every person still needs an adult check, front and side, before shipping.

## Heads fixed at the source (2026-12-23)

Board: `shots/crowd/004_baked_heads.jpg`. Average brightness (linear), new body divided by the full-detail person, same light, front and 3/4 averaged, first 7 people. Target: within 5%.

| | before (board 003) | now |
|---|---|---|
| face | 0.40-0.66 | **0.99-1.00** |
| hair | 0.88-1.49 | 1.00-1.02, one man 1.10 |
| top | 0.65-0.71 | 0.97-1.02, one shirt 0.90 |
| legs | 0.64-0.82 | 0.98-1.02 |

(Hair could not be measured on person 6: the region reads as empty.)

- **Causes:** the picture held shading that was then lit again (up to a third of the loss on cloth); the hair hull wrapped the forehead, temples and ears; skin's own light response, which a plain material lacks; and the plain material's grey sheen on black hair.
- **Fixes:** colour is read from the materials unlit; the hull is cut by a mask rendered from the hair alone; each head's skin and hair are scaled to the full person's average; almost no sheen on hair. The game's crowd material must do the same with the `cut` attribute.
- **Open, seen at about 1 m:** scan heads (person 5, 12,000 triangles before) lose shape round the eyes and nose at 700 triangles; ragged collars; the big afro's edge is stringy from the side.
- The match holds for the test light only. Street light, night and shadow still have to be compared.

## Step 1b: full-detail bodies go to the people you can see (2026-12-23)

- **Fault** (found by characters and oversight): High's 10 bodies went to the 10 nearest people, including those behind the camera.
- **Now** (`nearPick.ts`): people in view first, then those within about 25 degrees of the view, then those behind; nearest first in each. Holders keep their place against someone only a little nearer. Bodies that lose their place stay hidden, up to 2 / 5 / 7 extra on Medium / High / Ultra (`?nearspare=`), none on Low. While the camera turns faster than 130 degrees a second the choice is held. `?nearbydist`: before.
- **Measured** in the real game (engine head 1ac827927, High, 23rd & 5th, real crowd standing still, real worker, drawing stopped; one run each; `probe.ts --turn`):

| | by distance | now |
|---|---|---|
| facing north: bodies on screen, of 10 | 8 | 10 |
| facing north: people in view within 13 m at low detail | 47% | 38% |
| builds during a 360 degree turn in 1.5 s, and just after | 0, 0 | 0, 1 |
| looking back, first 3 s: low detail (includes building) | 80% | 17% |
| looking back: bodies on screen | 1 | 5 (all 5 people in view) |
| crowd CPU, facing north | 1.2-1.7 ms | 1.5-1.7 ms |

- What is left facing north is the limit itself: 16 people in view, 10 bodies. The baked body is the answer to that.
- **Not measured:** memory of the kept bodies; frame hitches when a body arrives; a walking crowd; Ultra and Medium.
- `docs/crowd/step1b-in-view-first-on-top-of-step1.patch`: goes on after the first patch. Oversight: first batch after 9.4, once PERF has measured memory and hitches.
- Merged `claude/characters-74` (201fedc96: interim mid-ring faces, straight trousers). Their mid faces stay until the baked body replaces them.

## Baked people in the real street, first run (2026-12-23)

`?crowdbake=1`, High, WebGL2 software renderer. The bodies walk on the existing animation atlas, cast and receive shadows, and are cut correctly at the hair. **No picture is published from this run:** its pool was baked before the adult body-shape fix (e9da5e2d6) and holds a person who reads young. A new pool from the fixed source, 25 and over, is baking.

| same frozen frame, everyone a mid body | old | new |
|---|---|---|
| people within 45 m wearing a baked body | 0 of 102 | 80 of 102 (police, vendors and workers have none yet) |
| crowd draws, colour pass (mid + far) | 50 | **71** |
| crowd draws, one shadow pass | 27 | **48** |
| mid triangles | 321,234 | 277,738 |
| scene triangles | 3,855,198 | 3,768,206 |
| scene draws | 658 | 700 |
| crowd CPU, one sample | 0.80 ms | 0.70 ms |

- **Draws went up.** Every person now has their own body, and each body is still its own draw. The brief says no added draws, so this can't ship before the ring is merged into one render object (next).
- **Fixed:** identical twins walked side by side. Someone new now gets a person with no copy within 60 m, else the one whose nearest copy is furthest away (`farthestCopy`). Not yet seen in the game.
- **Fixed:** the pool loads in a worker; on the main thread it held up the whole crowd for minutes here.
- **Open:** coloured specks at some necks; ballooning hems (the source garments); one suit baked at 61-71% brightness (seed 3880791422).

## The baked ring as one object, measured (2026-12-23)

Same frozen street, High, WebGL2 software renderer, one run; every person is a mid body (near limit 0). 107 people in the mid ring, 43 different baked bodies among them.

| | old bodies | baked, one draw each | baked, batched |
|---|---|---|---|
| scene draws | 684 | 746 | **662** |
| crowd draws, colour pass | 65 | 96 | **54** |
| crowd draws, one shadow pass | 36 | 67 | **24** |
| mid triangles | 321,254 | 282,772 | 282,772 |
| scene triangles | 3,874,802 | 3,797,838 | 3,797,838 |

- **Fewer draws than the old crowd**, with everyone in their own body. The far ring (still old) and police, vendors and workers are most of what is left.
- **On WebGPU** the batch is one render object holding one indexed draw per visible body (43 here), without changes of material or buffers in between. That is from reading three's source; it has not been run on WebGPU yet.
- The batched picture looks the same as the one-by-one picture; walk cycles moved on between the two shots, so it isn't pixel-checked.
- CPU: 4.3 / 1.1 / 1.3 ms, single samples, too noisy to compare. Not measured: GPU time, cascades one by one, memory.
- **Copies:** 20 of the baked people were on screen more than once within 45 m, at most 3 times (68 people wearing 44 bodies).

**Adult check, second lesson:** person 49 (36 years) passed front and side on the sheet, and read as a girl in the street: a short dotted dress, white socks, flat white shoes, a ponytail, 1.57 m. She is out of the pool and that picture is not published. Everyone has to be judged in the scene as well.

## Street board: old against new (2026-12-23)

`shots/crowd/005_street_old_vs_new_high.jpg`: one frozen moment, two cameras, everyone a mid body. Everyone in the new frames was checked in the scene and reads as an adult.

| one run, High, WebGL2 software renderer | old | new |
|---|---|---|
| scene draws, camera 1 / camera 2 | 687 / 542 | 663 / 522 |
| crowd draws, colour pass | 65 / 44 | 54 / 34 |
| crowd draws, one shadow pass | 36 / 27 | 24 / 16 |
| mid triangles | 321,086 / 141,097 | 284,032 / 125,507 |

- **Skirts:** the walk atlas uses the toe, root and lower-spine slots as skirt bones; baked bodies now do too (`onSkirtBones`). Before, shoes of people in skirts stretched from 0.28 to 0.82 m.
- **Open:** very long hair hangs as a stiff slab; ballooning hems and a white band at one waist (the source garments, before ae1b1fa1b); briefcase picture streaked at 3 m; police, vendors, workers and the far ring still old.
- `claude/characters-74` ae1b1fa1b (new garments) is merged. The full pool is baking from it: 250 candidates, so about 200 people after the age limit and checks.

## WebGPU: the baked crowd draws correctly (2026-12-23)

High, 1120x630, SwiftShader through `wgpuProbe.js`, device limit 16 inter-stage variables (the default): **0 validation errors, 0 failed pipelines, device not lost.** People, hair, shadows and walk look the same as on WebGL2. The batch was 54 crowd draws on camera 1 against 65 for the old crowd, 28 against 39 on camera 2, with 44 and 27 visible bodies. Scene draw totals are not comparable in this run (the street was still arriving in the first shot). Real canvas presentation and GPU speed can't be judged here.

A frame here takes 10 s or more of software GPU time. Without waiting for it the game queues frames for minutes; `probe.ts` now waits (`onSubmittedWorkDone`).

## Arm swing

The stock walk swings wide: people with a gait swing over ~1.1 carried their hands to 70% of their height. 11 of 45 people had hands above 62%; with `crowdSwing` 1 of 45. Characters is asked to do the same in Animator, for the near ring; ours goes then.

## Written people in the street

Carla (`npc.fit_model`) and the club newcomer (`npc.club_newcomer`) are always built from their own seed in the near ring (`personSeed`), never from the pool. **Open:** beyond the near ring they still wear a pool or template body, so the newcomer (8th Ave and W 41st, evenings) changes as you walk up to her. To do: bake both, with a pool place only their own archetype may take.

## The pool: 115 people chosen from 241 (2026-12-23)

`tools/crowd/bake/judge.py` measures everyone and draws contact sheets; all 241 were looked at front and side; `choose.py` writes `reject.json` (seed, reason).

| left out | people |
|---|---|
| hem 0.27 m or wider | 43 |
| hair hanging as a slab below 0.78 of the height | 17 |
| not clearly adult at a glance, or young and small | 16 |
| `Female_Adult_01`: brown neck under a pale face, reads as a beard (on the full person too; characters told) | 11 (14 have this head) |
| more than 5 loud trousers or skirts; more than 8 of one scanned face | 13 |
| bald crown with a hard-edged fringe, reads as a headband (seen in the street) | 5 |
| light waist band; neck colour; swirling stripes; `Male_Adult_02` over 45; lost afro outline | 21 |

- **Women:** 35 of the 115. The first 44 (what High uses) are ordered to hold 20, with each scanned face used as evenly as possible.
- **Open:** trousers are still flared on nearly everyone (median hem 0.245 m). A straight leg needs new source garments.
- A new outfit rule or a new head changes the people: judge again, do not reuse the list.

## Pictures compressed, people come in one a frame

- **Format:** ETC1S KTX2, 262 KB on the GPU per person (was 1,050 KB). Six people measured, see `tools/crowd/bake/compress.ts`.
- **Loading:** `pool.json` first (templates are built as the pool's people from then on). The pictures start once every family of template is in (readiness `street`), two downloads at a time, at most one picture and one mesh handed over per frame. Until a person is in, the template body of the same person is drawn. Behind `?crowdbake=1`.
- **Mesh:** 32 bytes a vertex in the batch (was 72).

| | 44 people (High) | 115 people |
|---|---|---|
| download | 5.3 MB | 13.8 MB |
| pictures on the GPU | 11.0 MiB | 28.8 MiB |
| meshes on the GPU | 4.5 MB (was 8.5) | 11.7 MB (was 22.0) |

The copy of the pictures in main memory is the same size again and is kept (needed if the graphics context is lost).

## Heads turn to who they look at

Near bodies follow the sim's `lookX` / `lookZ` (sim 799bb54d): up to 69 degrees off the body, eased, back to rest when released or when the target is behind. `gaze.ts`, tested on its own; not seen in the running game yet. The mid ring does not turn its heads.

## Board 006: the 115-person pool in the street (2026-12-23)

`shots/crowd/006_pool115_old_vs_new_high.jpg`: source b3b95b20, High, WebGL2 software renderer, 14:00, 44 of the 115 people. Everyone in the new frames was checked in the scene and reads as an adult.

| one run | old, camera 1 / 2 | new, camera 1 / 2 |
|---|---|---|
| scene draws (one frame) | 677 / 535 | 655 / 517 |
| crowd draws, colour pass | 63 / 43 | 52 / 34 |
| crowd draws, one shadow pass | 35 / 27 | 23 / 17 |
| mid triangles | 289,439 / 147,977 | 258,560 / 131,048 |
| crowd CPU, one frame | 1.0 / 0.5 ms | 1.6 / 1.5 ms |

- An earlier run caught one frame of 873 scene draws at camera 2; it did not come back. The probe now samples several frames.
- **CPU went up in this run** (single frames, noisy: the run before had 0.9 / 0.9 against 1.0 / 2.1). To be measured over many frames.
- **Open:** a patch of handbag colour on the back of one pale blue dress (the bag in front of it when photographed); vendors, police and workers still old bodies.
- Old template bodies are freed once the pool is in (`freeOld`; the crowd's template meshes were 49.7 MB). Not in this board's build.

## Processor time, leftover bodies, falls (2026-12-23)

- **CPU:** 510 people, no near bodies, 600 frames each by turns (`probe.ts --cpu`): median 0.3 ms old and new, mean 0.39 / 0.42, p95 1.1 / 1.0. The rise in board 006's table was single-frame noise.
- **Old random bodies among the new:** 31 of 94 people in view. Ordinary walkers could draw the indoor staff's templates; `templatesOf` leaves those out. To be confirmed in a street picture.
- **Falls, correction:** the mid ring's fall and get-up were wrong until 94386523: sampled 0.33 s in and looped, so a fall ended standing. `tests/crowd-ground.test.ts` checks both ends. A run ends in a forward fall (`fall_run`, `down_prone`, `get_up_prone`), both rings. Not yet seen in the game.
- **Held things** have their own picture (the free strip of the sheet) and a mark in the mesh: the body behind them is whole, and they vanish when dropped.
- **WebGPU:** compressed pictures, High: 0 errors, 0 failed pipelines, camera 2 right; camera 1 read back black, to be repeated with `--limit16`.
- **Memory:** crowd template meshes 49.7 -> 29.8 MB after `freeOld`.

## Next after the switch: rain (weather, agreed 2026-12-23)

- **Read:** `wetU.wet`, `wetU.rain` (`src/render/wetness.ts`), CPU `weather.rain`; base on claude/weather-74 fe2930b3, test with `?weather=rain`.
- **Umbrellas:** by person id, about 4 in 10 at full rain, each opening at their own moment over 20 to 30 s, mostly black; one instanced draw plus one per shadow pass. Mesh and arm: ask characters.
- **Wet clothes:** colour x 0.55 where normal.y > 0.3, a little shine, behind one compare.
- **Shelter:** `roofAt` is GPU only. Look it up once per person in the vertex shader with the person's position (umbrella gone where roof > y + 2.3; wetness as one packed value). Someone stopping under cover closes the umbrella over about a second, from the sim's state, so it does not pop.

## Correction: the batch's draws on WebGPU (2026-12-23)

`instDraws` and `shadowDraws` count the batch as one. That is right for WebGL2 (one multi-draw). On WebGPU three issues one `drawIndexed` per visible body shape, inside one render object (one pipeline, one set of bindings). The figures "65 -> 54" and "39 -> 28" given for WebGPU earlier were wrong. Draw commands, High, camera 1 / 2 (different moments, one run each):

| WebGPU | old bodies | new, before `templatesOf` | new, now |
|---|---|---|---|
| colour pass, draw commands | 65 / 39 | 97 / 54 | 58 / 47 |
| one shadow pass, draw commands | 37 / 25 | 68 / 39 | 48 / 39 |
| colour pass, render objects | 65 / 39 | 54 / 28 | 15 / 12 |
| one shadow pass, render objects | 37 / 25 | 25 / 13 | 5 / 4 |

So there are fewer changes of state but more draw commands in the shadow passes. What that costs on a real graphics card is not measured (PERF).

**WebGPU at 16 inter-stage values:** clean, both cameras drawn, 0 errors, 0 failed pipelines (build 45196e92-era, pool of 155). People in view who are not from the pool: 31 -> 7 (police, vendors, a porter).

## Shared shadow bodies (built 2026-12-23, not yet seen in the game)

`tools/crowd/bake/shadow.ts <pool dir>` groups the pool by outline (three groups in trousers, three in skirts), simplifies the most typical body of each to about 360 triangles, pulls it in by 2.5 cm (soles excepted) and writes `sh<n>.bin` (72 KB for all six). In the game a second batch on the engine's shadow-only layer casts everyone's shadow from these, posed by the person's own walk and scaled to their height; the drawn bodies then cast none. `?crowdshadow=full` for the old way. To check: light spots or dark patches on bodies where a shadow body pokes out, feet meeting their shadow, WebGPU.

## Board 007: falls in the running game

`shots/crowd/007_falls_in_the_game.jpg`, source 9497a772b: a run ends forward onto the front, a walk backward onto the back, both rings, get-ups included; a dropped handbag stays on the ground near the camera; the head of a bystander turned to the camera. **Open:** the clips dip below the ground (feet up to 44 cm, `tools/crowd/ground-depth.ts`; characters is fixing them).

**Night, High:** clean, 629 / 512 -> 607 / 490 scene draws. **Ultra:** first camera looks right, 719 -> 699 draws; to be repeated (cut short, and one unexplained triangle count).

## Shared shadow bodies seen in the game (High, WebGL2, 14:00)

Against full shadows, same frozen moment, camera 1 / 2: no visible difference on people or at their feet; scene triangles 3.78 / 2.95 -> 3.59 / 2.87 M; draws 599 / 486 -> 602 / 488 (WebGL2 counts each batch as one; the gain in draws is on WebGPU: 6 commands a pass in place of one per visible body). Most people stood in a building's shade: to be looked at again in low sun.

The single frames of 821 to 873 draws are not the crowd: the old shadows show them too, one frame in seven at camera 2 (486 -> 821 draws, 2.95 -> 4.76 M triangles).

## Third bake: straight trousers (2026-12-23, characters 792250e2e)

329 baked, **175 kept** (73 women, 64 people of 50 or older; the first 44: 22 women, 20 of 50 or older). Hem width median 0.175 m, widest 0.226 (were 0.245 and 0.30). New ones left out: six women who could be taken for girls from behind, one bald fringe, one face of another colour than the arms. `public/characters/crowd/` holds the first 53 (what Ultra uses; High 44, Medium 30) and the six shadow bodies: 6.4 MB. The rest waits for the bake with the closer tops, so the repository does not carry them twice.

## Switched on (2026-12-24)

The baked people are the default on every tier but Low; `?crowdbake=0` gives the old bodies. Checked with 3cd80cd5e plus the switch, same frozen moment, camera 1 / 2:

| | scene draws | scene triangles (M) | mid-body triangles (k) |
|---|---|---|---|
| Ultra 14:00 | 719 / 560 -> 698 / 540 | 5.63 / 4.42 -> 5.23 / 4.26 | 416 / 187 -> 358 / 161 |
| High 22:00 | 626 / 503 -> 604 / 481 | 4.13 / 3.30 -> 3.85 / 3.16 | 283 / 141 -> 243 / 122 |

WebGPU held to 16 inter-stage values: 0 errors, 0 failed pipelines, both cameras drawn. The doubled triangle count of the first Ultra run was the periodic frame (1377 draws, 11.3 M, one in seven, with the OLD bodies).

Simple shadow bodies against full ones at 17:15: no visible difference, 3.86 / 3.01 -> 3.65 / 2.91 M triangles. Both cameras stood in building shade at that hour, so this says little about people in direct sun; to be repeated at midday.

Found in the scene, missed on the sheets: a woman (108) whose blouse and skirt cut through each other, in the full-detail model too. All 175 measured for it: 108, 343 and 432 are out (172 left), 220 took her place in the game's files. For characters: blouse over skirt, seeds 4065002811, 2722071171, 3946070243.

Not checked yet: Medium and Low with the switch on, a real graphics card, hitches on real hardware.

## Holes in the baked bodies (found 2026-12-24, after the switch)

`tests/neck-seam` passes (0 fail; Mei-lin's two known items), but it covers the written cast, not the crowd's own meshes. Looked at those from all sides, `tools/crowd/bake/neck.py`:

- **Slits at the neck** (median 3.3 cm2 seen through from the worst side, worst 16) and **gaps in short sleeves**, through the chest to the other side. The bake keeps only what is seen from outside, and simplifying draws the open edges back. `cores.py` puts plain tubes of the person's own skin or cloth inside neck, upper arms and chest (60 to 170 triangles): median 0.6.
- **Hats without side walls or brim** (25, 114, probably the peaks of caps). The rule that leaves spectacles out of the mesh took every hat triangle that starts at eye height. Now all three corners must be at the eyes and within the width of the face.

All 172 baked again with this and looked at from front, side and back, as the game's meshes: hats, caps, necks and sleeves are whole. Five more left out (198, 392, 419 torn hems, 436 a broken belt line and could read young, 101 a speckled jacket): **167 people**, 53 of them in the game's files. The people in 58416a8b7 still have the old faults.

The probe now also takes the picture without the crowd and lists whoever shows with the old bodies and not with the new.

**To do, from sim 4de0c3f82 (not merged yet):** draw `PedView.umbrella`; look at `act:readPaper/smoke/lean/waitSomeone/talk/shelter` in the street (does `lean_wall` leave a gap to the building?); an innocent person picks the dropped bag up again. Sim filmed the tackle on 3cd80cd5e: drop, slide, lying and getting up look right. Corner (-7.7, -43.8) is a queue at a long red: measure two minutes after loading.

## More people without more template bodies (2026-12-24, built, not yet seen in the game)

`?crowdpeople=90` asks for that many baked people in all. The ones beyond the tier's templates never get a generated template body: the worker bakes only their walks, and they join once walks, mesh and picture are in. The default is unchanged (High 44, Ultra 53, Medium 30). The repository holds 53 people; the test build gets all 167.

## People with a job (2026-12-24, built, not yet seen in the game)

21 baked people who look like their work and are used for that archetype only (`job` in pool.json): a shoeshine man of 68 in waistcoat and rolled sleeves, two news vendors, two cart vendors, flower seller, grocer, peddler, card dealer, two shills, a lookout, five beat cops, four handcart porters. Other archetypes of a family wear its usual job (police: beat cop, workers: handcart porter, vendors: cart vendor). They have no template body either; the generated bodies of those families go from 16 to 6 on High. 85 candidates baked, all looked at. Left out: jackets with ragged hems, a miniskirt, traffic agents (the bake gives them street clothes, no uniform).

**For characters:** the police shirts poke through the belt in small points (all nine); cart vendors wear white peaked caps, the text says paper caps.

## Umbrellas, and hands that reach the mouth (2026-12-24, built, not yet seen in the game)

- **Umbrellas** (`umbrella.ts`, sim `PedView.umbrella`): one shape of about 130 triangles in four cloths in the crowd's batch, stood upright at the holder's fist, mid ring and near ring. No new objects or material; at most four more draw commands on WebGPU. Two short clips for everyone (`walk_umb`, `idle_umb`). Probe: `--umbrellas`.
- **Fault found on the way:** smoking, eating and drinking never reached the mouth. The relaxed arm changed on 26 November and these clips add their angles to it: the right hand stood at the left shoulder, or behind the back. Now whole poses solved for where the fist goes (`tools/characters/armpose.ts`), with a test (`tests/crowd-hands.test.ts`). Clips not checked: `light_up`, `fan_heat`, phone, vendor work.

## The dropped bag is fetched (2026-12-24, with sim 42c21ccf0; tested in neither together yet)

`CrowdRenderer.onBag` tells the sim once where what was dropped lies (near: when it lies still; mid ring: 1.3 m ahead, only if that person carries something). While `PedView.dropped` is on the sim walks them back; `act:pickUp` plays the new clip `pick_up` (1.6 s, the fist to 21 cm off the ground), then the bag is in the hand again. If they run off, it stays on the ground.

## Folds in the pictures (2026-12-24, in the bake tool, for the next bake)

The bake can paint how much sky each fold of the full-detail cloth sees into the picture (`folds` in `page.ts`, no memory, no cost). Lit and next to the full-detail person at 5 and 10 m: the baked bodies already match him, because **the full-detail street clothes are as flat as ours**. At strength 1 the folds overshoot and look shiny; 0.5 is the default. The real gain has to come from characters' new cloth, which this then carries past the near ring.

## 25 Dec: clothes colours for copies, things in hands, far figures

- **Copies of one person wear other colours.** Up to three a person (`src/characters/wardrobe/dye.ts`); 146 of the 167 street people have three, 6 have none (nothing in reach of a very dark or bright cloth). The bake marks the cloth in the picture's alpha by building each person twice more in test colours (`clothMask` in `tools/crowd/bake/page.ts`); near, middle and far bodies multiply by the same factors. No draw and no texture more; the people texture went from two to three texels a person. Works only for people baked from now on (`cloth: 1` in pool.json): **nobody is dyed until the rebake**.
- **Far figures keep their own clothes, skin tone and height.** Before, their colours were drawn by chance and changed as they came nearer (`?oldfar` shows it).
- **Hands:** as many people carry something as on film (docs/refs/crowd.md): about a quarter of the men, six in ten women. New things: envelope, book, lunch pail, small paper bag, rolled paper, parcel (`streetThings` in outfit.ts; `?oldhands`).
- **Knots:** `tools/crowd/knots.ts` counts them in the simulation. 35% of people stand in knots of four or more, nearly all at the crossings; with sim.
- **Known to fail until the rebake:** `crowd-same-clothes` (the baked people wear the old clothes, the full bodies the new ones). Heads: 24 of 197 measure 6.8 to 7 heads tall with the new body sizes; oversight, 25 Dec: real people run from about 6.8 to 7.8, so only those who look wrong are replaced. Release candidate stays 49184011.
- **Colours seen in the game** with six people: they work on High (WebGL2) and on WebGPU held to 16 inputs (`shots/crowd/012_clothes_colours_test.jpg`). A seam of up to three texels between two cloths is now dyed with the upper one.
- **Standing:** beyond the full bodies everybody stands on a filmed stand (weight on one leg, a 12 s loop without a jump), and those who wait look along the street now and then. Before, every second person waiting at a light leaned on a wall that wasn't there. Tested in numbers, not yet seen in the game. The walk table holds 900 frames a person (830 before).
- **Tan shoes** are brown now (they read as bare feet), newspapers have print, person 285 is out (age in doubt from behind).
- **Open:** on WebGPU held to 16 inputs one near-body material of the characters merge asks for 17 and is not drawn (characters has it).

### 25 Dec, afternoon: seats, memory, office blocks

- **Seats.** Hips go on the seat's top as interiors measured it (`sitting`), wherever the room puts the person's root. A table or counter 18 to 36 cm above the
  seat gets the arms: `seat_6` on a stool (feet on the rail), `seat_7` on a chair or in a booth (feet on the floor). `EVERY=1 npx tsx --test tests/seated-adults.test.ts`
  builds every room: 8,745 rooms, 10,454 seats, all exact; two police desks are 95 cm high over the platform's floor (interiors). The lowest head is 73 cm over its seat.
- **The four written women under 30** are 34 to 36 now (narrative 9d86cfbbc), with new seeds that pass the street's adult rule. No exceptions are left in the tests.
- **Skirts in the bake.** The new kits hang from standing legs, the bake photographs parted ones: thighs came through as holes. The legs end at the hem now (`endLegs`).
- **Walk table 95 to 54 MB** (High, 120 people; loading measured 94.9). A bone is a turn and a place, 2 texels; slow clips have fewer frames, the renderer blends
  between them. `tests/crowd-atlas.test.ts` holds the poses within 8 mm of the matrices.
- **Anyone may be any passer-by.** 'A shopper' (half the street) was only ever one of the thirty people baked as shoppers. castcheck never showed it: it assumed the whole pool.
- **Office blocks** (Madison to Lexington from 36th St, Fifth to Madison from 40th, Madison Square's towers; 7:30 to 19:00) dress as research 1 counted from film.
  `npx tsx tools/crowd/castcheck.ts --offices` compares. 12:30, ours / film: men in suits 47 / 49%, men in jeans 6 / 6%, strong colours on men 10 / 12%; women in a
  dress or skirt 64 / 66%, strong colours on women 13 / 29% (first copies wear what they were photographed in; the dyes have 32%), slim 5 / 4%, heavy 13 / 21%.
- `tools/crowd/bake/order.ts` puts heavier people and suits first and slim people last, for the pool being baked: of the first 120, 20 heavy, 7 slim, 19 of 60 men with a suit.

## 30 December: who may be on the street, skin, rain

**Nobody who could be taken for a child, from any side** (`body/adult.ts`, `crowd/behind.ts`; `tests/crowd-adults.test.ts` runs the rules over every baked person, every written one and 20,000 made up):
- nobody under 1.62 m but women of 55 up with gray hair, bare-headed, no jeans, with a handbag; men under 45 from 1.68 m;
- every head at least a seventh of the height; with the hair counted as head (`tools/crowd/bake/silhouette.ts`) slight women without gray hair at least 5.9 heads;
- no short dress or skirt without a bag, coat or cardigan on a woman under 1.70 m without gray hair; no shoes in the colour of the skin;
- at adult places (W 42nd Street, Eighth Avenue 40th to 50th, round bars, the trade: `crowd/casting.ts` atDeuce, adultTrade) nobody under 1.68 m, nobody with a smooth face. Open: somebody short who walks in from outside changes only once out of view.

**Skin**: the crowd's darkest tone was L* 16, half the light real skin gives back; now 51 to 30, measured as the cast's (`face/skinTone.ts`). The darkest scans may be brightened up to 2.4 times (`tintFor`). Faces' table (`skinTones.json`) ends at 32: take it at the next bake.

**The pool**: 206 people (164 for the street, 42 with a job, of those 14 in raincoats for `npc.rain_pedestrian`). High draws 120 of the street people. `run.ts --heads file.json` keeps the faces people have; without it another skin tone picks other faces.

**Clothes**: navy and denim stay blue (`navyNotPurple`; a chance shift had made 9 of 110 trousers purple). Men: light quarter against dark quarter of the cloth 4.5 : 1, women 5.4 : 1.

**Poses**: three ways to lean at a counter, sitting and lying on the grass (`act:sitGrass`, `act:lieGrass`), sellers upright with both hands on the cart, one in three watchers bends in.

**Umbrellas**: ribs, sagging cloth, wet; two in five not black, one in fifteen a clear plastic dome.

**Open**: folds in the middle distance (behind `?clothfolds`), a paper held over the head (waits for sim's sign), plates and cups in the hands of eaters (waits for interiors' positions), knots and lumps of people (sim).
