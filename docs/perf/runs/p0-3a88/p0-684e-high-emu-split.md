# p0-684e-high-emu · 684e35dd-ngemu · high · cutscene capped at 60 s of real time, seeked to end; play after 204 s

| segment | s | frames | median ms | worst ms | links in worst frame (n / ms) | frames with > 1 link | max links in a frame | link ms total |
|---|---|---|---|---|---|---|---|---|
| card | 150 | 78 | 1333 | 11066 | 9 / 40 | 14 | 12 | 3932 |
| cutscene | 61 | 18 | 1883 | 19216 | 11 / 7723 | 14 | 12 | 9204 |
| play | 60 | 37 | 1633 | 2050 | 0 / 0 | 0 | 1 | 23 |
- card: links issued in 31 frames, max 13 in one frame, 19 frames with > 1
- cutscene: links issued in 11 frames, max 12 in one frame, 11 frames with > 1
- play: links issued in 4 frames, max 1 in one frame, 0 frames with > 1

Longest single links:
- 7656 ms (cutscene) (issued by) ?
- 1240 ms (card) (issued by) ?
- 840 ms (card) (issued by) ?
- 731 ms (card) (issued by) ?
- 286 ms (cutscene) (issued by) ?
- 154 ms (cutscene) (issued by) ?
- 141 ms (cutscene) (issued by) ?
- 119 ms (card) (issued by) ?
- 80 ms (cutscene) (issued by) ?
- 73 ms (card) (issued by) ?

Profile, card: 8 frames > 3x median (1333 ms), 58.7 s sampled; inclusive:
- 13.4 s (anon) @ src/main.ts:1559
- 13.3 s run @ src/engine/FrameGuard.ts:19
- 13.1 s (anon) @ src/main.ts:1876
- 13.1 s run @ src/render/asyncLinks.ts:49
- 13.1 s r.renderObject @ src/render/vertexBuffers.ts:68
- 13.1 s render @ src/render/PostFX.ts:223
- 13.1 s draw @ src/main.ts:1901
- 10.8 s getNodeBuilderState @ three/three.webgpu.js:5651
- 10.8 s build @ three/three.webgpu.js:16048
- 10.6 s build @ three/three.tsl.js:12842
- 10.6 s build @ three/three.tsl.js:1851
- 7.3 s build @ three/three.tsl.js:3962

Profile, cutscene: 3 frames > 3x median (1883 ms), 32.3 s sampled; inclusive:
- 8.0 s _completeCompile @ three/three.webgpu.js:37240
- 8.0 s backend._completeCompile @ src/render/asyncLinks.ts:65
- 8.0 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 8.0 s getProgramParameter
- 8.0 s P.getProgramParameter
- 0.7 s (anon) @ src/main.ts:1559
- 0.7 s run @ src/engine/FrameGuard.ts:19
- 0.6 s run @ src/render/asyncLinks.ts:49
- 0.6 s (anon) @ src/main.ts:1876
- 0.6 s r.renderObject @ src/render/vertexBuffers.ts:68
- 0.6 s render @ src/render/PostFX.ts:223
- 0.6 s draw @ src/main.ts:1901
