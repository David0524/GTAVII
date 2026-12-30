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
