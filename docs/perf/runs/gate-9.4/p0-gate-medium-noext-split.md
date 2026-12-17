# p0-gate-medium-noext · cc603453 · medium · cutscene capped at 60 s of real time, seeked to end; play after 148 s

| segment | s | frames | median ms | worst ms | links in worst frame (n / ms) | frames with > 1 link | max links in a frame | link ms total |
|---|---|---|---|---|---|---|---|---|
| card | 70 | 72 | 300 | 6450 | 1 / 6258 | 12 | 3 | 21601 |
| cutscene | 82 | 89 | 100 | 38182 | 1 / 38069 | 13 | 2 | 69207 |
| play | 82 | 110 | 600 | 4450 | 1 / 3153 | 1 | 2 | 58535 |
- card: links issued in 42 frames, max 3 in one frame, 15 frames with > 1
- cutscene: links issued in 89 frames, max 3 in one frame, 18 frames with > 1
- play: links issued in 90 frames, max 2 in one frame, 3 frames with > 1

Longest single links:
- 38069 ms (cutscene) (issued by) ?
- 6258 ms (card) (issued by) ?
- 5253 ms (cutscene) (issued by) ?
- 4243 ms (card) (issued by) ?
- 4165 ms (cutscene) (issued by) ?
- 3427 ms (card) (issued by) ?
- 3153 ms (play) (issued by) ?
- 2598 ms (cutscene) (issued by) ?
- 2387 ms (play) (issued by) ?
- 2231 ms (card) (issued by) ?

Profile, card: 18 frames > 3x median (300 ms), 52.8 s sampled; inclusive:
- 33.6 s (anon) @ src/main.ts:1585
- 33.4 s run @ src/engine/FrameGuard.ts:19
- 32.2 s (anon) @ src/main.ts:1903
- 32.2 s run @ src/render/asyncLinks.ts:52
- 17.9 s createRenderPipeline @ three/three.webgpu.js:37042
- 17.9 s _completeCompile @ three/three.webgpu.js:37240
- 17.9 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 17.9 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 17.9 s getProgramParameter
- 16.7 s r.renderObject @ src/render/vertexBuffers.ts:68
- 16.7 s ro.renderObject @ src/render/shadowDepthOnly.ts:82
- 16.7 s render @ src/render/PostFX.ts:223

Profile, cutscene: 30 frames > 3x median (100 ms), 75.9 s sampled; inclusive:
- 73.3 s (anon) @ src/main.ts:1585
- 73.2 s run @ src/engine/FrameGuard.ts:19
- 72.5 s run @ src/render/asyncLinks.ts:52
- 72.5 s (anon) @ src/main.ts:1903
- 66.4 s drain @ src/render/asyncLinks.ts:109
- 66.4 s createRenderPipeline @ three/three.webgpu.js:37042
- 66.4 s issue @ src/render/asyncLinks.ts:72
- 66.4 s _completeCompile @ three/three.webgpu.js:37240
- 66.4 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 66.3 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 66.3 s getProgramParameter
- 6.1 s render @ src/render/PostFX.ts:223
