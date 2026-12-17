# p0-684e-high-noext · 684e35dd · high · cutscene capped at 60 s of real time, seeked to end; play after 179 s

| segment | s | frames | median ms | worst ms | links in worst frame (n / ms) | frames with > 1 link | max links in a frame | link ms total |
|---|---|---|---|---|---|---|---|---|
| card | 117 | 80 | 1150 | 8766 | 1 / 9 | 12 | 3 | 1131 |
| cutscene | 70 | 53 | 1067 | 3517 | 1 / 12 | 0 | 1 | 550 |
| play | 55 | 45 | 1067 | 3600 | 1 / 13 | 7 | 2 | 433 |
- card: links issued in 76 frames, max 5 in one frame, 18 frames with > 1
- cutscene: links issued in 53 frames, max 3 in one frame, 6 frames with > 1
- play: links issued in 54 frames, max 4 in one frame, 20 frames with > 1

Longest single links:
- 46 ms (card) (issued by) ?
- 41 ms (card) (issued by) ?
- 39 ms (card) (issued by) ?
- 32 ms (card) (issued by) ?
- 29 ms (card) (issued by) ?
- 28 ms (card) (issued by) ?
- 28 ms (card) (issued by) ?
- 27 ms (card) (issued by) ?
- 26 ms (play) (issued by) ?
- 24 ms (card) (issued by) ?

Profile, card: 5 frames > 3x median (1150 ms), 27.5 s sampled; inclusive:
- 11.7 s (anon) @ src/main.ts:1559
- 11.7 s run @ src/engine/FrameGuard.ts:19
- 11.6 s (anon) @ src/main.ts:1876
- 11.6 s run @ src/render/asyncLinks.ts:49
- 11.6 s r.renderObject @ src/render/vertexBuffers.ts:68
- 11.6 s render @ src/render/PostFX.ts:223
- 11.6 s draw @ src/main.ts:1901
- 10.3 s getNodeBuilderState @ three/three.webgpu.js:5651
- 10.2 s build @ three/three.webgpu.js:16048
- 10.1 s build @ three/three.tsl.js:12842
- 10.0 s build @ three/three.tsl.js:1851
- 6.7 s build @ three/three.tsl.js:3962

Profile, cutscene: 2 frames > 3x median (1067 ms), 6.9 s sampled; inclusive:
- 0.1 s (anon) @ src/main.ts:1559
- 0.1 s run @ src/engine/FrameGuard.ts:19
- 0.1 s run @ src/render/asyncLinks.ts:49
- 0.1 s (anon) @ src/main.ts:1876
- 0.1 s render @ src/render/PostFX.ts:223
- 0.1 s draw @ src/main.ts:1901
- 0.1 s r.renderObject @ src/render/vertexBuffers.ts:68
- 0.0 s getProgramParameter
- 0.0 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 0.0 s _completeCompile @ three/three.webgpu.js:37240
- 0.0 s backend._completeCompile @ src/render/asyncLinks.ts:65
- 0.0 s createRenderPipeline @ three/three.webgpu.js:37042
