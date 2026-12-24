# The loading patch: one page for the review

Branch claude/loading-74, on engine 9.4.1 (be4d3a1).

**What the player gets.** 28 to 30 MB waited for before first control instead of 118 (High; Low 20 instead of 31), the menu after 3 s instead of 7.7 at
100 Mbit, and 0.9 MB when they come back after an update that changed only code. The full textures follow behind the menu: the total stays about the same.

**What it changes**
1. *Build step* `tools/load/first.ts` (in `build` and `build:fast`): cuts a small first file out of each large texture, bit for bit the file's own
   small levels, and writes `textures/first.json`, which replaces the per-texture .json requests. Generated and gitignored. Rubber and leather stop at 1024.
2. *render/Textures.ts, MaterialLibrary.ts*: show the first file, queue the full one.
3. *render/fineTextures.ts* (new): the queue. Starts after the title; the ground alone and first, then nearest to the new game's start; retries after a lost
   connection; at most one upload step a frame and none in a frame that builds shaders (after 600 such frames in a row one goes anyway).
4. *render/bandUpload.ts* (new): a step is at most 1.5 MB. A hidden texture is filled, then changes places with the visible one. This reaches into three's
   backend records (`backend.get(texture)`), so **look here first when three is updated**; `canBand` falls back to whole uploads.
5. *interiors/runtime/surface\*.ts*: rooms start from their 512 maps, the 1024 ones follow; packing moved to workers.
6. *vite.config.ts* `tools/load/rapierWasm.ts`: the physics wasm is a file instead of base64 text, same bytes.
7. *main.ts*: three lines at `afterTitle`, one debug field, an import.
`roomTextures.ts` and `bcEncode.ts` are in the branch but not in use (compressed rooms, waiting for interiors' yes).

**What was checked**, on 9.4 with this patch (b1e18a7): 440 tests pass, 0 fail (2 known open neck items). A full New Game on High reaches play: WebGL2 28.2 MB
waited for, WebGPU 28.8. Four street pictures against 9.4 are within the difference of two old runs, apart from the swaying figure; Low's three likewise.
180 upload steps: WebGL2 median 0.6 ms, longest 7.4, 3 over 2 ms, 0.36 ms per MB; WebGPU 0.9, 4.7, 18, 0.58 (software renderer). Six swapped textures
read back from WebGPU: 0 bytes differ from their files. 10 s without a connection: 82 quiet retries, everything in place afterwards.

**Switches**: `?firsttex=0` loads as 9.4 does (rooms still start at 512). `?finetex=0` keeps the first files, `?bands=0` uploads whole. For good: take
`tools/load/first.ts` out of the two build scripts and `rapierWasm()` out of vite.config.ts.

**The check for a merge** (about two minutes, exit code 1 above the limit):
`npm run build:fast && npx tsx tools/load/warm.ts dist && npx tsx tools/load/measure.ts --bytes --max=30 --quality=ultra --backend=webgpu`
It counts everything the player waits for, new blocks and baked light included. What is queued through `queueFine` with a first file is not counted.

**Not proven**
- *Hitches on a real card.* This machine has none. `__T74.fineTextures.steps` lists every step's bytes and time.
- *Nearby street at full size at first control on WebGPU.* It is downloaded in time, but this machine draws 6 frames between New game and control, all of them
  building shaders. On 5 Mbit it is not there at control, by decision: start and sharpen while playing.
- *Edge, Firefox, Safari, and cards with ASTC or ETC only:* not run.
- *Shorter time from New game to control:* the two pairs of runs overlap, so no claim.
- *Everything within 60 m drawn at first control* (oversight's rule of 12-24): not in this patch; to be agreed with engine.
