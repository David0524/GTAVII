# p0-684e-medium-noext · 684e35dd · medium · cutscene capped at 60 s of real time, seeked to end; play after 140 s

| segment | s | frames | median ms | worst ms | links in worst frame (n / ms) | frames with > 1 link | max links in a frame | link ms total |
|---|---|---|---|---|---|---|---|---|
| card | 79 | 82 | 767 | 4183 | 0 / 0 | 13 | 3 | 349 |
| cutscene | 65 | 64 | 800 | 4200 | 2 / 13 | 36 | 3 | 491 |
| play | 51 | 63 | 767 | 1167 | 1 / 8 | 16 | 2 | 552 |

Longest single links:
- 38 ms (play) (outside renderObject)
- 32 ms (card) (outside renderObject)
- 25 ms (card) (outside renderObject)
- 25 ms (cutscene) (outside renderObject)
- 21 ms (card) (outside renderObject)
- 21 ms (card) (outside renderObject)
- 20 ms (card) (outside renderObject)
- 19 ms (card) (outside renderObject)
- 18 ms (play) (outside renderObject)
- 17 ms (play) (outside renderObject)

Profile, card: 6 frames > 3x median (767 ms), 17.5 s sampled; inclusive:
- 3.2 s (anon) @ src/main.ts:1559
- 3.2 s run @ src/engine/FrameGuard.ts:19
- 2.2 s run @ src/render/asyncLinks.ts:49
- 2.2 s (anon) @ src/main.ts:1876
- 2.2 s r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 s render @ src/render/PostFX.ts:223
- 2.2 s draw @ src/main.ts:1901
- 1.5 s getNodeBuilderState @ three/three.webgpu.js:5651
- 1.5 s build @ three/three.webgpu.js:16048
- 1.5 s build @ three/three.tsl.js:12842
- 1.5 s build @ three/three.tsl.js:1851
- 1.1 s build @ three/three.tsl.js:3962

Profile, cutscene: 2 frames > 3x median (800 ms), 8.2 s sampled; inclusive:
- 0.4 s (anon) @ src/main.ts:1559
- 0.4 s run @ src/engine/FrameGuard.ts:19
- 0.4 s run @ src/render/asyncLinks.ts:49
- 0.4 s (anon) @ src/main.ts:1876
- 0.3 s r.renderObject @ src/render/vertexBuffers.ts:68
- 0.3 s render @ src/render/PostFX.ts:223
- 0.3 s draw @ src/main.ts:1901
- 0.1 s build @ three/three.webgpu.js:16048
- 0.1 s getNodeBuilderState @ three/three.webgpu.js:5651
- 0.1 s build @ three/three.tsl.js:1851
- 0.1 s build @ three/three.tsl.js:12842
- 0.1 s build @ three/three.tsl.js:3962
