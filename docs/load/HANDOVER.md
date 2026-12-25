# The loading patch: one page for the review

> Paused on 25 Dec 2026, see CLOSED.md.

Branch claude/loading-74, with engine's 9.4.2 (60d39b9a) merged in.

**What the player gets.** About 25 MB waited for before first control instead of 118 (Ultra WebGPU 24.9, two runs; High WebGL2 24.5, one run just before the
last car change; Low 19.9 on the merge before that, instead of 31). The menu after 2 to 3 s instead of 7.7 at 100 Mbit, and 0.9 MB when they come back after an update that changed only
code (measured on an earlier version). The full textures follow behind the menu, the nearest first and roofs last: the total stays about the same.
Ultra has 0.1 MB left to its goal of 25. Movement's change (anims_ambient.bin no longer at the start) takes 0.9 off.

**What it changes**
1. *Build step* `tools/load/first.ts` (in `build` and `build:fast`): cuts a small first file out of each large texture, bit for bit the file's own
   small levels, and writes `textures/first.json`, which replaces the per-texture .json requests. Generated and gitignored. Rubber and leather stop at 1024.
2. *render/Textures.ts, MaterialLibrary.ts*: show the first file, queue the full one.
3. *render/fineTextures.ts* (new): the queue. Starts after the title; the ground alone and first, then nearest to the new game's start; retries after a lost
   connection; at most one upload step a frame and none in a frame that builds shaders (after 600 such frames in a row one goes anyway).
4. *render/bandUpload.ts* (new): a step is at most 1.5 MB. A hidden texture is filled, then changes places with the visible one. This reaches into three's
   backend records (`backend.get(texture)`), so **look here first when three is updated**; `canBand` falls back to whole uploads.
5. *interiors/runtime/surface\*.ts, roomTextures.ts, render/bcEncode.ts*: rooms start from 256 maps, the full ones follow; packing moved to workers. The
   arrays are compressed on the player's machine where the card can (BC7, BC5): 84 MB on the card instead of 224 on High, 116 instead of 309 on Ultra.
   Compared: Corwin lobby on WebGPU, 2 of 255 at most; marble, brass and chrome on Ultra (tower lobby 6, Arden lobby 2, diner 1, bank 13 on 0.01 % of the
   picture, not visible at three times the size). `material.ts`: three reads and an import.
6. *vite.config.ts* `tools/load/rapierWasm.ts`: the physics wasm is a file instead of base64 text, same bytes.
7. *vite.config.ts* `tools/load/planes.ts`, *characters/format.ts*: character files are laid out by byte planes, which brotli packs better; the same bytes
   after reading. `PLANES=0` builds without.
8. *engine/nearStreet.ts* (in 9.4.2 already; new here:) it also waits for blocks and new fronts that still show their plain shell (`World.shellsNear`), a scene's first
   picture for those within 200 m. 5 s, or on a slow machine until 40 pictures were drawn, 20 s at most. castReady keeps its yes while UI asks on.
   *render/asyncLinks.ts*: programs it waits for are linked first; without background compiling, links get a share of the frame instead of 6 ms.
   *engine/jumpCover.ts*: a jump in play (a save, a retry, the hospital, the precinct, the subway) goes black on its first frame, through UI's veil, until the street
   there is drawn, by the same rule. After 0.7 s UI's card with hour, corner and moving rule. `?jumpcover=0` turns it off.
   The console says how it went: `[near street] at the card: 108 of 108 meshes within 60 m drawn, waited 1.2 s, 70 frames; ...`.
   *render/MaterialLibrary.ts* `loadLayers`: any texture array from small first files, the full ones later; for streets' ground, not called yet.
   *vehicles/gen/materials.ts*: only the map asked for is fetched. Asking for the rust fetched all seven JPEGs, 4.7 MB on Ultra a second time beside the packs. The lines are vehicles' own (f4e327674), with
   the rust at 512 on every tier.
9. *main.ts*: a few lines for 3, 5 and 8, debug fields, imports.

**What was checked** on this version: 682 of 684 tests pass, 0 fail (2 known open neck items); the sizes above; on the merge just before it the jump on High and
Low, black on frame 1 and complete when it lifted. Earlier, on 9.4 (b1e18a7): 440 tests pass, 0 fail (2 known open neck items). A full New Game on High reaches play: WebGL2 28.2 MB
waited for, WebGPU 28.8. Four street pictures against 9.4 are within the difference of two old runs, apart from the swaying figure; Low's three likewise.
180 upload steps: WebGL2 median 0.6 ms, longest 7.4, 3 over 2 ms, 0.36 ms per MB; WebGPU 0.9, 4.7, 18, 0.58 (software renderer). Six swapped textures
read back from WebGPU: 0 bytes differ from their files. 10 s without a connection: 82 quiet retries, everything in place afterwards.

**Switches**: `?firsttex=0` loads as 9.4 does (rooms still start small). `?finetex=0` keeps the first files, `?bands=0` uploads whole, `?roombc=0` plain room arrays, `?nearhold=0` no
wait for the street (`?nearhold=<s>`: another limit). For good: take
`tools/load/first.ts` out of the two build scripts and `rapierWasm()` out of vite.config.ts.

**The check for a merge** (about two minutes, exit code 1 above the limit):
`npm run build:fast && npx tsx tools/load/warm.ts dist && npx tsx tools/load/measure.ts --bytes --max=auto --quality=ultra --backend=webgpu`
(auto: 22 MB on Low, 30 elsewhere). Above the limit it prints MB by folder and the ten largest files.
It counts everything the player waits for, new blocks and baked light included. What is queued through `queueFine` with a first file is not counted.

**Not proven**
- *Hitches on a real card.* This machine has none. `__T74.fineTextures.steps` lists every step's bytes and time.
- *Nearby street at full size at first control on WebGPU.* It is downloaded in time, but this machine draws 6 frames between New game and control, all of them
  building shaders. On 5 Mbit it is not there at control, by decision: start and sharpen while playing.
- *Edge, Firefox, Safari, and cards with ASTC or ETC only:* not run.
- *Shorter time from New game to control:* the two pairs of runs overlap, so no claim.
- *WebGPU with the street complete.* A picture takes 6 s and more here (3 in 20 s), so the cap runs out. On WebGL2 it completes: `?nearhold=120` on High 108 of 108
  and on Low 65 of 65 meshes, both without waiting. How long a real card needs, the console line tells.
- *The price of a complete street on a slow machine.* High WebGL2, software renderer, four alternating runs: New game to control 114 and 108 s instead of 90 and 89.
