# The stalls on High's walk: what they are (KIT ec4861d42, 12-30)

`tools/perf/stalls.ts`: one page on High, real-time walk at 1.5 m/s, three stretches of 20 s round Madison Square, the same three times over; draws dropped; a CPU profile, garbage collection
and every shader build. A stall is a frame callback over 100 ms on the main thread. Software rendering and the profiler running: shares and counts carry over, milliseconds do not.

**Set-up that differs from a player's: the page was opened with `warm=0`, which turns off the game's own shader preparation at the start** (copied from the timing tool, noticed at 22:15 when loading asked).
So first-time builds, and the stalls of round 1, are too many here. The repeats of rounds 2 and 3 do not come from that. A run with the preparation on follows. WebGL2, seed 1974, 13:00, clock stopped.
Every build: `runs/stalls-kit-ec4861d42/builds.json`.

## What the work is

161 stalls, by their largest part:

| | stalls |
|---|---|
| **a shader build** (three's `getNodeBuilderState`: material graph to shader source, on the main thread) | **156** |
| shop window cards being drawn (`stepCards`, 2D canvas; the longest single one was 460 ms, in the first run) | 4 |
| garbage collection | 1 |

No stall was mainly shadows, uploads or program links. (A first run without the build log gave the same picture: 40 of 43 builds, 3 cards. Its first stretch was left out because an analysis of mine
ran beside it; this run shows that stretch just as busy with nothing beside it, so that is the game settling after the start.)

## The builds are repeats

| | builds | same source as an earlier build | of these, near pedestrians |
|---|---|---|---|
| all | 551, 16.2 s | **449 (81%), 12.5 s** | 409, 11.8 s |
| rounds 2 and 3, streets already seen | 333, 9.2 s | 314 (94%), 8.6 s | 293, 8.3 s |

Letter for letter the same vertex and fragment source. **In rounds 2 and 3, 57 of the 72 stalls would fall under 100 ms without the repeats of near pedestrians' materials** (time of those builds taken
off each stall; an estimate, not a trial). In round 1, 21 of 89: most of those builds are real first ones.

Two materials make nearly all of it: the authored hair (`hairMH`, MeshPhysicalNodeMaterial) and the head's skin (MeshSSSNodeMaterial), each with its shadow. 40 to 60 ms a build, up to 153.

## Why the cache misses them

1. **The key is the graph's identity, not its content.** three's `Node.customCacheKey()` returns the node's `id`. `src/characters/build/mhHair.ts:26` makes a new graph for each hair x colour x grey, and
   `src/characters/heads/rocketbox.ts:926` one for each head. Their numbers are uniforms, so the source is the same, but every graph has new ids and so a new key. About 350 of the 449 repeats had a key never seen before.
2. **The kept ones are pushed out.** `src/render/keepShaders.ts` holds the last 96 unused; it is full from the second stretch on, and about 100 repeats had a key that had been built before and was gone.
   Cause 1 fills it with copies of the same thing.

A shared key alone (`customProgramCacheKey`) would be wrong: the kept state carries the first person's textures and uniforms. It has to be one graph, with each person's textures and numbers read from
the object or its material when drawn.

## With the game's own preparation on, and the size of the store (12-30, 22:50 to 23:25)

KIT ec4861d42, WebGL2, High, `?keepshaders=N` in a scratch build, nine stretches a run; interiors up in all rows. Rounds 2 and 3 are streets already seen.

| store | round 1: stalls / first builds / repeats | rounds 2-3: stalls / first / repeats | of these, key seen before | arrays held at the end | JS heap |
|---|---|---|---|---|---|
| 96 (now) | 75 / 69 / 136 | 71 / 19 / 288 | 101 | 1462 MB | 163 MB |
| 96, again | 50 / 51 / 145 | 44 / 11 / 289 | 95 | 1441 MB | 161 MB |
| 256 | 79 / 56 / 126 | 43 / 13 / 157 | 2 | 1579 MB | 179 MB |
| 400 | 59 / 66 / 124 | 51 / 18 / 223 | 0 | 1683 MB | 186 MB |
| 400, again | 71 / 56 / 139 | 29 / 14 / 191 | 0 | 1677 MB | 184 MB |

(Two more runs at 256 came up without interiors and are not in the table: 182 and 155 repeats, 1607 and 1587 MB. They agree with the valid one: 155 to 182 repeats, about 130 to 150 MB more than at 96.)

- **The finding holds with the preparation on**: in streets already seen 94 to 96% of the builds are repeats, and 86 of 115 stalls at 96 would fall under 100 ms without the pedestrians' repeats (estimate).
- **A larger store takes away a quarter to almost half of the repeats** (289 to 155-223): exactly those whose key had been seen, and some more. 400 does no better than 256.
- **It costs far more memory than the shader text**: about 130 MB of arrays at 256, 230 MB at 400, against 10 to 19 MB of source text. A kept graph holds on to the pedestrian it was built for
  (`ReferenceNode.reference` in the 12-30 heap snapshot leads from the shader cache to a `hairMH` mesh and its skeleton; that this is all of the 130 MB is my inference).
- The count of stalls swings too much between equal runs (71 and 44) to rank the sizes by it; the count of builds does not.
- Round 1's 50 to 75 stalls and 51 to 69 first builds replace the 89 and 83 of the run without the preparation.

## Loading's preparation on WebGPU: a42d8f340 against 7b09634e0 (12-31)

Loading's branch on engine 9.4.8, without KIT, so not to be compared with the tables above. WebGPU with a stand-in canvas, High, straight in without the menu, stretches 1 and 3 once, order old new new old, interiors up in all.

| | first-time builds in the walk | their time | repeats | frames over 100 ms |
|---|---|---|---|---|
| before, 7b09634e0 | 38, 40 | 801, 943 ms | 307, 241 | 4, 5 |
| after, a42d8f340 | 26, 33 | 562, 657 ms | 274, 288 | 5, 5 |

A quarter fewer first-time builds and 30% less time in them. No change in the frames over 100 ms: at most one first-time build a run fell in such a frame, before or after. The rest is again repeats, 7 to 11 times as many as first ones.

## Characters' shared materials: fdd1d2473, measured (12-31)

The same nine stretches, WebGL2, High, preparation on, interiors up, two runs each. Characters' branch is not built on KIT, so other things differ too; the repeats by material are the direct evidence.

| rounds 2 and 3, streets already seen | KIT ec4861d42 | Characters fdd1d2473 |
|---|---|---|
| frames over 100 ms | 71, 44 | **20, 10** |
| shader builds that repeat an earlier source | 288, 289 | 53, 68 |
| of these, near pedestrians | 258, 258 | 46, 60 |
| all builds, ms | 9015, 7329 | 710, 714 |

Hair and head skin no longer repeat at all. The estimate was that about three quarters of these stalls would go; about three quarters went (115 to 30). In round 1 the stalls were 53 and 44, against 75 and 50.

Still repeated: the **eyelashes** (`crowd/character:ped:#/lashes`, all 46 and 60 of the pedestrians' repeats, about 8 ms each) and the **bus cabin** (`bus-cabin`, 6 and 8, about 30 ms each).
What the 30 stalls left are made of: garbage collection, shop window cards (`stepCards`) and cars taken up to full detail (`promote`, `createStaticCar`); at most one a run holds a large build.
With this in, `keepShaders` has little left to save: leave it at 96.
