# p0-gate-high-emu · cc603453-ngemu · high · cutscene capped at 60 s of real time, seeked to end; play after 223 s

| segment | s | frames | median ms | worst ms | links in worst frame (n / ms) | frames with > 1 link | max links in a frame | link ms total |
|---|---|---|---|---|---|---|---|---|
| card | 150 | 74 | 550 | 23066 | 13 / 11830 | 18 | 13 | 72948 |
| cutscene | 75 | 26 | 183 | 28982 | 10 / 28579 | 8 | 12 | 60211 |
| play | 89 | 83 | 583 | 12083 | 0 / 0 | 0 | 1 | 4348 |
- card: links issued in 34 frames, max 14 in one frame, 23 frames with > 1
- cutscene: links issued in 6 frames, max 12 in one frame, 5 frames with > 1
- play: links issued in 4 frames, max 1 in one frame, 0 frames with > 1

Longest single links:
- 28497 ms (cutscene) (issued by) ?
- 17796 ms (cutscene) (issued by) ?
- 11767 ms (card) (issued by) ?
- 10063 ms (card) (issued by) ?
- 7617 ms (cutscene) (issued by) ?
- 6401 ms (card) (issued by) ?
- 6123 ms (card) (issued by) ?
- 6039 ms (card) (issued by) ?
- 5259 ms (cutscene) (issued by) ?
- 4904 ms (card) (issued by) ?

Profile, card: 22 frames > 3x median (550 ms), 127.1 s sampled; inclusive:
- 62.5 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 62.5 s _completeCompile @ three/three.webgpu.js:37240
- 62.5 s getProgramParameter
- 62.5 s P.getProgramParameter
- 62.5 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 49.3 s (anon) @ src/main.ts:1585
- 49.1 s run @ src/engine/FrameGuard.ts:19
- 47.1 s (anon) @ src/main.ts:1903
- 47.1 s r.renderObject @ src/render/vertexBuffers.ts:68
- 47.1 s ro.renderObject @ src/render/shadowDepthOnly.ts:82
- 47.1 s run @ src/render/asyncLinks.ts:52
- 47.1 s render @ src/render/PostFX.ts:223

Profile, cutscene: 9 frames > 3x median (183 ms), 72.6 s sampled; inclusive:
- 61.8 s _completeCompile @ three/three.webgpu.js:37240
- 61.8 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 61.0 s getProgramParameter
- 61.0 s P.getProgramParameter
- 61.0 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 7.2 s (anon) @ src/main.ts:1585
- 7.0 s run @ src/engine/FrameGuard.ts:19
- 6.6 s (anon) @ src/main.ts:1903
- 6.6 s run @ src/render/asyncLinks.ts:52
- 6.5 s render @ src/render/PostFX.ts:223
- 6.5 s draw @ src/main.ts:1928
- 6.5 s ro.renderObject @ src/render/shadowDepthOnly.ts:82
