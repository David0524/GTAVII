# d4f9-medium-emu-pre · 4f9f6196-ngemu · medium · cutscene capped at 60 s of real time, seeked to end; play after 143 s

| segment | s | frames | median ms | worst ms | links in worst frame (n / ms) | frames with > 1 link | max links in a frame | link ms total |
|---|---|---|---|---|---|---|---|---|
| card | 80 | 67 | 217 | 9516 | 8 / 9252 | 13 | 12 | 33411 |
| cutscene | 72 | 31 | 117 | 45248 | 9 / 44982 | 10 | 12 | 55226 |
| play | 56 | 91 | 67 | 6367 | 0 / 0 | 0 | 1 | 962 |
- card: links issued in 30 frames, max 13 in one frame, 20 frames with > 1
- cutscene: links issued in 9 frames, max 12 in one frame, 7 frames with > 1
- play: links issued in 2 frames, max 1 in one frame, 0 frames with > 1

Longest single links:
- 44937 ms (cutscene) (issued by) ?
- 9670 ms (cutscene) (issued by) ?
- 9218 ms (card) (issued by) ?
- 7597 ms (card) (issued by) ?
- 7463 ms (card) (issued by) ?
- 6769 ms (card) (issued by) ?
- 1718 ms (card) (issued by) ?
- 948 ms (play) (issued by) ?
- 92 ms (card) (issued by) ?
- 54 ms (card) (issued by) ?

Profile, card: 19 frames > 3x median (217 ms), 69.2 s sampled; inclusive:
- 30.5 s _completeCompile @ three/three.webgpu.js:37240
- 30.5 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 30.5 s getProgramParameter
- 30.5 s P.getProgramParameter
- 30.5 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 21.9 s (anon) @ src/main.ts:1611
- 21.7 s run @ src/engine/FrameGuard.ts:19
- 20.8 s r.renderObject @ src/render/vertexBuffers.ts:68
- 20.8 s ro.renderObject @ src/render/shadowDepthOnly.ts:82
- 20.8 s (anon) @ src/main.ts:1929
- 20.8 s run @ src/render/asyncLinks.ts:52
- 20.7 s render @ src/render/PostFX.ts:223

Profile, cutscene: 12 frames > 3x median (117 ms), 64.3 s sampled; inclusive:
- 55.3 s _completeCompile @ three/three.webgpu.js:37240
- 55.3 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 55.2 s getProgramParameter
- 55.2 s P.getProgramParameter
- 55.2 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 6.2 s (anon) @ src/main.ts:1611
- 6.0 s run @ src/engine/FrameGuard.ts:19
- 5.6 s (anon) @ src/main.ts:1929
- 5.6 s run @ src/render/asyncLinks.ts:52
- 5.5 s render @ src/render/PostFX.ts:223
- 5.5 s draw @ src/main.ts:1954
- 5.5 s ro.renderObject @ src/render/shadowDepthOnly.ts:82
