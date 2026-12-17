# p0-gate-medium-emu · cc603453-ngemu · medium · cutscene capped at 60 s of real time, seeked to end; play after 141 s

| segment | s | frames | median ms | worst ms | links in worst frame (n / ms) | frames with > 1 link | max links in a frame | link ms total |
|---|---|---|---|---|---|---|---|---|
| card | 70 | 72 | 217 | 11216 | 8 / 49 | 15 | 13 | 15014 |
| cutscene | 72 | 28 | 150 | 25082 | 9 / 24803 | 11 | 13 | 51935 |
| play | 83 | 121 | 117 | 6583 | 0 / 0 | 0 | 1 | 5002 |
- card: links issued in 33 frames, max 13 in one frame, 20 frames with > 1
- cutscene: links issued in 8 frames, max 12 in one frame, 7 frames with > 1
- play: links issued in 6 frames, max 1 in one frame, 0 frames with > 1

Longest single links:
- 24769 ms (cutscene) (issued by) ?
- 19511 ms (cutscene) (issued by) ?
- 5649 ms (card) (issued by) ?
- 3951 ms (cutscene) (issued by) ?
- 3261 ms (card) (issued by) ?
- 3049 ms (cutscene) (issued by) ?
- 3039 ms (play) (issued by) ?
- 2444 ms (play) (issued by) ?
- 1955 ms (play) (issued by) ?
- 1580 ms (card) (issued by) ?

Profile, card: 23 frames > 3x median (217 ms), 61.0 s sampled; inclusive:
- 22.8 s (anon) @ src/main.ts:1585
- 22.6 s run @ src/engine/FrameGuard.ts:19
- 21.5 s r.renderObject @ src/render/vertexBuffers.ts:68
- 21.5 s ro.renderObject @ src/render/shadowDepthOnly.ts:82
- 21.5 s (anon) @ src/main.ts:1903
- 21.5 s run @ src/render/asyncLinks.ts:52
- 21.5 s render @ src/render/PostFX.ts:223
- 21.5 s draw @ src/main.ts:1928
- 12.7 s _completeCompile @ three/three.webgpu.js:37240
- 12.7 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 12.7 s getProgramParameter
- 12.7 s P.getProgramParameter

Profile, cutscene: 8 frames > 3x median (150 ms), 69.6 s sampled; inclusive:
- 50.3 s _completeCompile @ three/three.webgpu.js:37240
- 50.3 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 50.3 s P.getProgramParameter
- 50.3 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 50.3 s getProgramParameter
- 16.3 s (anon) @ src/main.ts:1585
- 16.2 s run @ src/engine/FrameGuard.ts:19
- 16.0 s (anon) @ src/main.ts:1903
- 16.0 s run @ src/render/asyncLinks.ts:52
- 16.0 s render @ src/render/PostFX.ts:223
- 16.0 s draw @ src/main.ts:1928
- 15.9 s ro.renderObject @ src/render/shadowDepthOnly.ts:82
