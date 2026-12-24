# Flatiron incomplete on WebGPU (for engine)

`webgpu_limit16_high_1400_cam1.png`: upper floors lack wall pieces and the far end shows sky; two lower floors are whole. `..._cam2.png`, taken about 2.5 minutes later in the same run, looks whole.

- Build: crowd 3cd80cd5e + sim 430f47a6 + crowd switch on (contains engine 70fa1d27 and 66a9ef85e). 1120x630, SwiftShader, no real graphics card.
- URL flags: `quality=high&fresh=1&title=0&hud=0&minimap=0&autoq=0&time=14%3A00&cam=2%2C1.7%2C-14%2C15%2C-3&camrel=1&look=hdr&weather=clear`
- Camera 1: `cam=2,1.7,-14,15,-3` with `camrel=1` (x, y, z, yaw, pitch relative to the start). Camera 2 is moved by script to `-7,-31,190` (x, z, yaw).
- `maxInterStageShaderVariables` of the adapter reported as 16. 0 validation errors, 0 failed pipelines.
- The game is frozen (`__T74.freeze(true)`) before the picture, soon after loading.

An earlier run (23 Dec 21:17, adapter also reported as 16) shows the same; the first (18:43, adapter 28, device 16) is whole. Not known yet: whether it is the limit, or a building still being put together when the probe froze the game.

**Answer from engine (24 Dec):** it is 200 Fifth, not the Flatiron. The plain building was cut away while one wall material of the detailed one was still being prepared. Fixed in engine's 9.4 candidate (fe7b8638, not pushed when this was written). The comparison runs were not needed.
