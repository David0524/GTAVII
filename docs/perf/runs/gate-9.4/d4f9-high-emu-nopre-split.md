# d4f9-high-emu-nopre · 4f9f6196-ngemu-prebuild0 · high · cutscene capped at 60 s of real time, seeked to end; play after 209 s

| segment | s | frames | median ms | worst ms | links in worst frame (n / ms) | frames with > 1 link | max links in a frame | link ms total |
|---|---|---|---|---|---|---|---|---|
| card | 121 | 61 | 650 | 10333 | 0 / 0 | 16 | 14 | 43129 |
| cutscene | 90 | 27 | 183 | 33982 | 8 / 31088 | 11 | 13 | 67621 |
| play | 60 | 34 | 300 | 15116 | 0 / 0 | 0 | 1 | 4163 |
- card: links issued in 29 frames, max 13 in one frame, 21 frames with > 1
- cutscene: links issued in 8 frames, max 12 in one frame, 8 frames with > 1
- play: links issued in 3 frames, max 1 in one frame, 0 frames with > 1

Longest single links:
- 31054 ms (cutscene) (issued by) ?
- 15262 ms (cutscene) (issued by) ?
- 12788 ms (cutscene) (issued by) ?
- 8691 ms (card) (issued by) ?
- 8622 ms (card) (issued by) ?
- 7580 ms (cutscene) (issued by) ?
- 5845 ms (card) (issued by) ?
- 5210 ms (card) (issued by) ?
- 4940 ms (card) (issued by) ?
- 2443 ms (card) (issued by) ?

Profile, card: 17 frames > 3x median (650 ms), 98.3 s sampled; inclusive:
- 48.6 s (anon) @ src/main.ts:1611
- 48.4 s run @ src/engine/FrameGuard.ts:19
- 47.5 s r.renderObject @ src/render/vertexBuffers.ts:68
- 47.5 s ro.renderObject @ src/render/shadowDepthOnly.ts:82
- 47.5 s (anon) @ src/main.ts:1929
- 47.5 s run @ src/render/asyncLinks.ts:52
- 47.5 s render @ src/render/PostFX.ts:223
- 47.5 s draw @ src/main.ts:1954
- 37.0 s _completeCompile @ three/three.webgpu.js:37240
- 37.0 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 37.0 s P.getProgramParameter
- 37.0 s getProgramParameter

Profile, cutscene: 9 frames > 3x median (183 ms), 86.8 s sampled; inclusive:
- 74.6 s _completeCompile @ three/three.webgpu.js:37240
- 74.6 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 66.5 s P.getProgramParameter
- 66.5 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 66.5 s getProgramParameter
- 9.2 s (anon) @ src/main.ts:1611
- 9.1 s run @ src/engine/FrameGuard.ts:19
- 8.7 s (anon) @ src/main.ts:1929
- 8.6 s run @ src/render/asyncLinks.ts:52
- 8.6 s render @ src/render/PostFX.ts:223
- 8.6 s draw @ src/main.ts:1954
- 8.6 s ro.renderObject @ src/render/shadowDepthOnly.ts:82
