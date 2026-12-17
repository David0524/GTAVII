# d4f9-high-noext-nopre · 4f9f6196-prebuild0 · high · cutscene capped at 60 s of real time, seeked to end; play after 158 s

| segment | s | frames | median ms | worst ms | links in worst frame (n / ms) | frames with > 1 link | max links in a frame | link ms total |
|---|---|---|---|---|---|---|---|---|
| card | 79 | 73 | 650 | 7733 | 3 / 62 | 15 | 3 | 25907 |
| cutscene | 83 | 83 | 433 | 28299 | 1 / 28137 | 1 | 2 | 66623 |
| play | 58 | 59 | 817 | 7983 | 1 / 7371 | 1 | 2 | 52282 |
- card: links issued in 68 frames, max 4 in one frame, 19 frames with > 1
- cutscene: links issued in 83 frames, max 4 in one frame, 4 frames with > 1
- play: links issued in 69 frames, max 3 in one frame, 2 frames with > 1

Longest single links:
- 28137 ms (cutscene) (issued by) ?
- 7371 ms (play) (issued by) ?
- 6170 ms (cutscene) (issued by) ?
- 4277 ms (play) (issued by) ?
- 3420 ms (cutscene) (issued by) ?
- 3387 ms (card) (issued by) ?
- 2858 ms (card) (issued by) ?
- 2323 ms (play) (issued by) ?
- 2043 ms (card) (issued by) ?
- 1996 ms (cutscene) (issued by) ?

Profile, card: 12 frames > 3x median (650 ms), 41.5 s sampled; inclusive:
- 25.0 s (anon) @ src/main.ts:1611
- 24.9 s run @ src/engine/FrameGuard.ts:19
- 24.1 s (anon) @ src/main.ts:1929
- 24.1 s run @ src/render/asyncLinks.ts:52
- 15.4 s createRenderPipeline @ three/three.webgpu.js:37042
- 15.4 s _completeCompile @ three/three.webgpu.js:37240
- 15.4 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 15.3 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 15.3 s getProgramParameter
- 12.1 s render @ src/render/PostFX.ts:223
- 12.1 s draw @ src/main.ts:1954
- 12.1 s r.renderObject @ src/render/vertexBuffers.ts:68

Profile, cutscene: 13 frames > 3x median (433 ms), 58.1 s sampled; inclusive:
- 56.5 s (anon) @ src/main.ts:1611
- 56.5 s run @ src/engine/FrameGuard.ts:19
- 56.0 s (anon) @ src/main.ts:1929
- 56.0 s run @ src/render/asyncLinks.ts:52
- 48.5 s drain @ src/render/asyncLinks.ts:109
- 48.5 s issue @ src/render/asyncLinks.ts:72
- 48.5 s createRenderPipeline @ three/three.webgpu.js:37042
- 48.5 s backend._completeCompile @ src/render/asyncLinks.ts:69
- 48.5 s _completeCompile @ three/three.webgpu.js:37240
- 48.5 s WebGL2RenderingContext.getProgramParameter @ probe.js:undefined
- 48.5 s getProgramParameter
- 7.5 s render @ src/render/PostFX.ts:223
