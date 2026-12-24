# Loading: every byte from a cold cache to first control

## Result on engine 9.4 (2dc7a0e1), 2026-12-24

The newest figures (24 MB) are in [HANDOVER.md](HANDOVER.md); this table is the first version's.

Waited for before first control: **118.2 MB -> 28 to 30 MB**. Quick runs (sizes only), one each, on the final version unless marked.

| | MB waited for | menu after |
|---|---|---|
| 9.4, High WebGL2, 100 Mbit | 118.2 | 7.4 s |
| High WebGL2, 100 Mbit (earlier version) | 28.0 | 2.7 s |
| High WebGL2, 25 Mbit | 28.9 | 4.7 s |
| High WebGL2, 5 Mbit | 28.2 | 15.7 s |
| High WebGPU, 100 Mbit | 28.8 | 4.0 s (earlier version) |
| Ultra WebGPU, 100 Mbit | 29.7 | 3.8 s |
| same player, new build with only code changed (earlier version) | 0.9 | 1.8 s |

Two full pairs at 100 Mbit, High WebGL2, software renderer: menu 7.7 / 7.7 s -> 3.0 / 3.0 s; ready for New game 27.4 / 30.4 -> 19.4 / 21.9 s;
New game to control 90.6 / 106.2 -> 85.5 / 99.4 s (the ranges overlap: no claim).
The full textures still come afterwards, so the total is not smaller, except 7.4 MB of tyre rubber and leather that is never sent.

- **Pictures**, four street views at 1280 x 720, old against new: the same within the difference of two old runs, apart from the idle figure
  and leaves moving. With only the first files in, walls and signs can't be told apart; the pavement at the player's feet has 17 % less fine detail.
- **Swap**: texture memory's peak equals its end value on both backends. Pipelines rise by the same 6 on WebGPU with and without it.
- **Upload steps**: 140 steps, 356 MB. WebGL2 median 1.2 ms, longest 6.5, 17 over 2 ms, 0.54 ms per MB; WebGPU 1.8, 9.7, 52, 0.86. Software
  renderer sharing the processor: to be judged on a real card. `__T74.fineTextures.steps` lists every step's bytes and time.
- **Connection lost for 10 s in the middle**: 82 quiet retries, all 98 files in place afterwards.
- **Not shown**: that everything within 15 m has its full size at first control. On WebGL2 it did in one of the two full runs. On WebGPU this machine
  draws 6 frames between New game and control, all of them building shaders, and no upload goes into such a frame. It takes about 35 free frames.

**The check for a merge** (about two minutes; exit code 1 above the limit):
`npm run build:fast && npx tsx tools/load/warm.ts dist && npx tsx tools/load/measure.ts --bytes --max=30 --quality=ultra --backend=webgpu`

**New textures in the city**: list them in `FIRST` (tools/load/first.ts) to get a first file. Other data: `queueFine({ url, order, load })`,
`order` in metres from the player.

# Before: engine 654e2fa9

Engine 654e2fa9, 2026-12-24. **M** measured, **E** estimated. Path: page, menu, New game, opening (skipped), first control.
Every file with size, phase and time: [files-high-webgl2-654e2fa9.tsv](files-high-webgl2-654e2fa9.tsv).

## Bytes on the wire, MB (M; High WebGL2 from a full run, the others from quick runs without shader warm-up)

| | High WebGL2 | High WebGPU | Ultra WebGL2 | Ultra WebGPU | needed when |
|---|---|---|---|---|---|
| exteriors: textures (KTX2) | 32.33 | 32.33 | 32.33 | 32.33 | menu |
| engine: ground and wall materials (KTX2) | 20.64 | 20.64 | 20.64 | 20.64 | menu |
| interiors: room surfaces (JPEG) | 18.32 | 18.32 | 21.66 | 21.66 | first room in view |
| vehicles: rubber, leather, wear (KTX2) | 14.26 | 14.26 | 14.26 | 14.26 | first car |
| vegetation (KTX2) | 13.09 | 13.09 | 13.09 | 13.09 | menu; held the boot up |
| characters: body, animations (br) | 4.71 | 4.71 | 4.71 | 4.71 | opening |
| characters: hair (KTX2) | 4.36 | 2.83 | 2.83 | 4.36 | crowd in view |
| characters: garments (br, KTX2) | 4.17 | 4.17 | 4.17 | 4.17 | opening |
| code (br) | 3.50 | 3.50 | 3.50 | 3.50 | menu |
| characters: heads | 2.40 | 1.91 | 1.91 | 2.33 | opening |
| everything else | 4.17 | 3.40 | 3.21 | 3.39 | |
| **all** | **121.9** | **119.1** | **122.3** | **124.4** | |

Nothing is downloaded twice. The backend makes no difference: hair, heads and sounds vary with who happens to walk by.
What the live host does (checked with header requests): brotli for .js, .json, .bin and .glb; none for .ktx2; range requests work;
everything outside /assets, /fonts and /data is sent `max-age=0`, so a returning player asks again about hundreds of files.

## From click to control, 100 Mbit, High WebGL2 (M, one run; no graphics card here, so only the network part transfers)

| s | what |
|---|---|
| 0 - 0.6 | page, code, physics, terrain |
| 0.6 - 7.1 | **network**: the boot waits for full-size tree and wall textures |
| 7.6 / 9.4 | menu shown / first frame |
| 15 - 105 | shader warm-up on the software renderer |
| 106 | ready; New game pressed at 111 |
| 111 - 223 | card: cast built, shaders; then the opening |

## Dropped
Re-encoding the maps. On a noisy surface (sidewalk) rate-aware UASTC saves 1 % at equal error, 12-14 % with clearly more; XUASTC 23-64 %,
but its normals are off by 3.1-4.3 degrees on average against 2.4 today (M). Order of loading gives far more, for no loss.

## Tools
`tools/load/`: `server.ts` (one shaped link for page and workers, compresses like the host), `measure.ts` (`--bytes`: quick, sizes only), `report.py`,
`shots.ts` + `diff.py` (pictures before and after), `first.ts` (build step: first files), `rapierWasm.ts` (build plugin).
