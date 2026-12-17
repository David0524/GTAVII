# p0-684e-medium-emu · 684e35dd-ngemu · medium · cutscene capped at 60 s of real time, seeked to end; play after 154 s

| segment | s | frames | median ms | worst ms | links in worst frame (n / ms) | frames with > 1 link | max links in a frame | link ms total |
|---|---|---|---|---|---|---|---|---|
| card | 90 | 81 | 750 | 9750 | 9 / 2394 | 10 | 11 | 3069 |
| cutscene | 68 | 11 | 1383 | 27266 | 11 / 22486 | 11 | 12 | 42893 |
| play | 51 | 59 | 833 | 2333 | 12 / 406 | 2 | 12 | 433 |
- card: links issued in 30 frames, max 13 in one frame, 16 frames with > 1
- cutscene: links issued in 10 frames, max 12 in one frame, 10 frames with > 1
- play: links issued in 2 frames, max 1 in one frame, 0 frames with > 1

Longest single links:
- 22442 ms (cutscene) (issued by) ?
- 19605 ms (cutscene) (issued by) ?
- 2361 ms (card) (issued by) ?
- 334 ms (play) (issued by) ?
- 216 ms (cutscene) (issued by) ?
- 145 ms (card) (issued by) ?
- 124 ms (card) (issued by) ?
- 95 ms (cutscene) (issued by) ?
- 51 ms (cutscene) (issued by) ?
- 29 ms (card) (issued by) ?

Profile, card: 9 frames > 3x median (750 ms), 35.4 s sampled; inclusive:
- 6.2 s (anon) @ src/main.ts:1559
- 6.2 s run @ src/engine/FrameGuard.ts:19
- 5.3 s r.renderObject @ src/render/vertexBuffers.ts:68
- 5.3 s render @ src/render/PostFX.ts:223
- 5.3 s draw @ src/main.ts:1901
- 5.3 s run @ src/render/asyncLinks.ts:49
- 5.3 s (anon) @ src/main.ts:1876
- 4.2 s getNodeBuilderState @ three/three.webgpu.js:5651
- 4.1 s build @ three/three.webgpu.js:16048
- 4.1 s build @ three/three.tsl.js:12842
- 4.0 s build @ three/three.tsl.js:1851
- 2.8 s _completeCompile @ three/three.webgpu.js:37240

Profile, cutscene: 3 frames > 3x median (1383 ms), 55.5 s sampled; inclusive:
- 42.4 s getProgramParameter
- 42.4 s P.getProgramParameter
- 42.4 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 42.4 s _completeCompile @ three/three.webgpu.js:37240
- 42.4 s backend._completeCompile @ src/render/asyncLinks.ts:65
- 0.5 s (anon) @ src/main.ts:1559
- 0.5 s run @ src/engine/FrameGuard.ts:19
- 0.5 s (anon) @ src/main.ts:1876
- 0.5 s r.renderObject @ src/render/vertexBuffers.ts:68
- 0.5 s render @ src/render/PostFX.ts:223
- 0.5 s draw @ src/main.ts:1901
- 0.5 s run @ src/render/asyncLinks.ts:49
