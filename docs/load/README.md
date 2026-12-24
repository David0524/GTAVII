# Loading: every byte from a cold cache to first control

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
