# d4f9-medium-emu-nopre · 4f9f6196-ngemu-prebuild0 · medium · cutscene capped at 60 s of real time, seeked to end; play after 146 s

| segment | s | frames | median ms | worst ms | links in worst frame (n / ms) | frames with > 1 link | max links in a frame | link ms total |
|---|---|---|---|---|---|---|---|---|
| card | 82 | 75 | 200 | 13100 | 5 / 10760 | 16 | 11 | 42250 |
| cutscene | 68 | 43 | 100 | 27766 | 11 / 27577 | 8 | 13 | 49493 |
| play | 55 | 79 | 67 | 8433 | 0 / 0 | 0 | 1 | 969 |
- card: links issued in 39 frames, max 13 in one frame, 20 frames with > 1
- cutscene: links issued in 6 frames, max 12 in one frame, 5 frames with > 1
- play: links issued in 3 frames, max 1 in one frame, 0 frames with > 1

Longest single links:
- 27516 ms (cutscene) (issued by) ?
- 10745 ms (card) (issued by) ?
- 9811 ms (card) (issued by) ?
- 8045 ms (cutscene) (issued by) ?
- 6819 ms (card) (issued by) ?
- 6745 ms (cutscene) (issued by) ?
- 5155 ms (card) (issued by) ?
- 4994 ms (cutscene) (issued by) ?
- 4334 ms (card) (issued by) ?
- 2598 ms (card) (issued by) ?

Profile, card: 25 frames > 3x median (200 ms), 72.9 s sampled; inclusive:
- 39.6 s _completeCompile @ three/three.webgpu.js:37240
- 39.6 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 39.5 s getProgramParameter
- 39.5 s P.getProgramParameter
- 39.5 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 16.4 s (anon) @ src/main.ts:1611
- 16.3 s run @ src/engine/FrameGuard.ts:19
- 15.2 s r.renderObject @ src/render/vertexBuffers.ts:68
- 15.2 s ro.renderObject @ src/render/shadowDepthOnly.ts:82
- 15.1 s (anon) @ src/main.ts:1929
- 15.1 s run @ src/render/asyncLinks.ts:52
- 15.1 s render @ src/render/PostFX.ts:223

Profile, cutscene: 14 frames > 3x median (100 ms), 65.5 s sampled; inclusive:
- 48.9 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 48.9 s _completeCompile @ three/three.webgpu.js:37240
- 48.9 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 48.9 s getProgramParameter
- 48.9 s P.getProgramParameter
- 13.9 s (anon) @ src/main.ts:1611
- 13.9 s run @ src/engine/FrameGuard.ts:19
- 13.2 s (anon) @ src/main.ts:1929
- 13.1 s run @ src/render/asyncLinks.ts:52
- 13.1 s draw @ src/main.ts:1954
- 13.1 s render @ src/render/PostFX.ts:223
- 13.1 s ro.renderObject @ src/render/shadowDepthOnly.ts:82
