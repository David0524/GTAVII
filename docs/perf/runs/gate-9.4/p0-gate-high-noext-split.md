# p0-gate-high-noext · cc603453 · high · cutscene capped at 60 s of real time, seeked to end; play after 133 s

| segment | s | frames | median ms | worst ms | links in worst frame (n / ms) | frames with > 1 link | max links in a frame | link ms total |
|---|---|---|---|---|---|---|---|---|
| card | 80 | 67 | 650 | 10050 | 1 / 3229 | 11 | 3 | 31257 |
| cutscene | 58 | 81 | 333 | 6450 | 1 / 6324 | 2 | 2 | 40964 |
| play | 94 | 77 | 733 | 28766 | 1 / 28677 | 1 | 2 | 84298 |
- card: links issued in 62 frames, max 4 in one frame, 16 frames with > 1
- cutscene: links issued in 81 frames, max 3 in one frame, 6 frames with > 1
- play: links issued in 87 frames, max 2 in one frame, 1 frames with > 1

Longest single links:
- 28677 ms (play) (issued by) ?
- 6324 ms (cutscene) (issued by) ?
- 5266 ms (card) (issued by) ?
- 5089 ms (cutscene) (issued by) ?
- 3531 ms (cutscene) (issued by) ?
- 3446 ms (cutscene) (issued by) ?
- 3229 ms (card) (issued by) ?
- 2961 ms (play) (issued by) ?
- 2797 ms (card) (issued by) ?
- 2696 ms (cutscene) (issued by) ?

Profile, card: 12 frames > 3x median (650 ms), 46.8 s sampled; inclusive:
- 32.6 s (anon) @ src/main.ts:1585
- 32.5 s run @ src/engine/FrameGuard.ts:19
- 31.4 s (anon) @ src/main.ts:1903
- 31.4 s run @ src/render/asyncLinks.ts:52
- 19.4 s _completeCompile @ three/three.webgpu.js:37240
- 19.4 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 19.4 s createRenderPipeline @ three/three.webgpu.js:37042
- 19.4 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 19.4 s getProgramParameter
- 18.5 s drain @ src/render/asyncLinks.ts:109
- 18.5 s issue @ src/render/asyncLinks.ts:72
- 12.9 s r.renderObject @ src/render/vertexBuffers.ts:68

Profile, cutscene: 15 frames > 3x median (333 ms), 36.9 s sampled; inclusive:
- 35.1 s (anon) @ src/main.ts:1585
- 35.0 s run @ src/engine/FrameGuard.ts:19
- 34.4 s (anon) @ src/main.ts:1903
- 34.3 s run @ src/render/asyncLinks.ts:52
- 29.2 s drain @ src/render/asyncLinks.ts:109
- 29.2 s createRenderPipeline @ three/three.webgpu.js:37042
- 29.2 s issue @ src/render/asyncLinks.ts:72
- 29.2 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 29.2 s _completeCompile @ three/three.webgpu.js:37240
- 29.1 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 29.1 s getProgramParameter
- 5.2 s render @ src/render/PostFX.ts:223
