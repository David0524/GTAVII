# d4f9-high-emu-pre · 4f9f6196-ngemu · high · cutscene capped at 60 s of real time, seeked to end; play after 223 s

| segment | s | frames | median ms | worst ms | links in worst frame (n / ms) | frames with > 1 link | max links in a frame | link ms total |
|---|---|---|---|---|---|---|---|---|
| card | 143 | 66 | 683 | 14350 | 0 / 0 | 20 | 14 | 41622 |
| cutscene | 84 | 26 | 200 | 31649 | 7 / 31107 | 8 | 13 | 66286 |
| play | 63 | 55 | 200 | 10183 | 0 / 0 | 1 | 2 | 644 |
- card: links issued in 31 frames, max 13 in one frame, 23 frames with > 1
- cutscene: links issued in 6 frames, max 12 in one frame, 5 frames with > 1
- play: links issued in 4 frames, max 1 in one frame, 0 frames with > 1

Longest single links:
- 31070 ms (cutscene) (issued by) ?
- 17231 ms (cutscene) (issued by) ?
- 10738 ms (cutscene) (issued by) ?
- 10652 ms (card) (issued by) ?
- 6650 ms (cutscene) (issued by) ?
- 6190 ms (card) (issued by) ?
- 5433 ms (card) (issued by) ?
- 4729 ms (play) (issued by) ?
- 4110 ms (card) (issued by) ?
- 3585 ms (card) (issued by) ?

Profile, card: 18 frames > 3x median (683 ms), 117.8 s sampled; inclusive:
- 63.1 s (anon) @ src/main.ts:1611
- 62.8 s run @ src/engine/FrameGuard.ts:19
- 61.6 s r.renderObject @ src/render/vertexBuffers.ts:68
- 61.6 s ro.renderObject @ src/render/shadowDepthOnly.ts:82
- 61.6 s (anon) @ src/main.ts:1929
- 61.6 s run @ src/render/asyncLinks.ts:52
- 61.6 s render @ src/render/PostFX.ts:223
- 61.6 s draw @ src/main.ts:1954
- 38.4 s _completeCompile @ three/three.webgpu.js:37240
- 38.4 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 35.2 s getProgramParameter
- 35.2 s P.getProgramParameter

Profile, cutscene: 8 frames > 3x median (200 ms), 81.1 s sampled; inclusive:
- 65.7 s _completeCompile @ three/three.webgpu.js:37240
- 65.7 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 64.8 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 64.8 s getProgramParameter
- 64.8 s P.getProgramParameter
- 12.2 s (anon) @ src/main.ts:1611
- 12.1 s run @ src/engine/FrameGuard.ts:19
- 11.6 s (anon) @ src/main.ts:1929
- 11.5 s render @ src/render/PostFX.ts:223
- 11.5 s draw @ src/main.ts:1954
- 11.5 s run @ src/render/asyncLinks.ts:52
- 11.5 s ro.renderObject @ src/render/shadowDepthOnly.ts:82
