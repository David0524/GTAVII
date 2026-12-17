# d4f9-high-noext-pre · 4f9f6196 · high · cutscene capped at 60 s of real time, seeked to end; play after 157 s

| segment | s | frames | median ms | worst ms | links in worst frame (n / ms) | frames with > 1 link | max links in a frame | link ms total |
|---|---|---|---|---|---|---|---|---|
| card | 88 | 72 | 617 | 8800 | 1 / 21 | 15 | 3 | 37975 |
| cutscene | 75 | 83 | 400 | 24332 | 1 / 24209 | 2 | 2 | 56519 |
| play | 57 | 55 | 817 | 5516 | 1 / 4833 | 0 | 1 | 50417 |
- card: links issued in 67 frames, max 4 in one frame, 17 frames with > 1
- cutscene: links issued in 83 frames, max 3 in one frame, 3 frames with > 1
- play: links issued in 67 frames, max 3 in one frame, 2 frames with > 1

Longest single links:
- 24209 ms (cutscene) (issued by) ?
- 5244 ms (card) (issued by) ?
- 4940 ms (cutscene) (issued by) ?
- 4833 ms (play) (issued by) ?
- 4514 ms (card) (issued by) ?
- 4134 ms (card) (issued by) ?
- 3875 ms (play) (issued by) ?
- 3789 ms (cutscene) (issued by) ?
- 3298 ms (cutscene) (issued by) ?
- 3168 ms (card) (issued by) ?

Profile, card: 13 frames > 3x median (617 ms), 52.3 s sampled; inclusive:
- 37.2 s (anon) @ src/main.ts:1611
- 37.1 s run @ src/engine/FrameGuard.ts:19
- 35.9 s (anon) @ src/main.ts:1929
- 35.9 s run @ src/render/asyncLinks.ts:52
- 28.0 s createRenderPipeline @ three/three.webgpu.js:37042
- 28.0 s _completeCompile @ three/three.webgpu.js:37240
- 28.0 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 27.9 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 27.9 s getProgramParameter
- 24.0 s drain @ src/render/asyncLinks.ts:109
- 24.0 s issue @ src/render/asyncLinks.ts:72
- 11.9 s r.renderObject @ src/render/vertexBuffers.ts:68

Profile, cutscene: 12 frames > 3x median (400 ms), 49.0 s sampled; inclusive:
- 46.8 s (anon) @ src/main.ts:1611
- 46.7 s run @ src/engine/FrameGuard.ts:19
- 46.2 s (anon) @ src/main.ts:1929
- 46.2 s run @ src/render/asyncLinks.ts:52
- 38.7 s drain @ src/render/asyncLinks.ts:109
- 38.7 s issue @ src/render/asyncLinks.ts:72
- 38.7 s createRenderPipeline @ three/three.webgpu.js:37042
- 38.7 s _completeCompile @ three/three.webgpu.js:37240
- 38.7 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 38.6 s getProgramParameter
- 38.6 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 7.5 s draw @ src/main.ts:1954
