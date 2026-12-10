# Perf run 6dc224ab · ultra · webgl2

2026-12-10T05:03:00.949Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 59.5 | 75 | 80.7 / 3113.7 / 10381.9 / **10381.9** | 4 | 34 / 10383.9 | 101 / 13267.8 | 111 / 481.3 / 34.6 | 129.24→888.95 (888.95) | 50 / 13399.5 |
| diner | 25.4 | 22 | 85.2 / 359.1 / 2220.7 / **2220.7** | 2 | 23 / 2226 | 9 / 1533.2 | 46 / 239.4 / 32.7 | 901.85→877.02 (976.36) | 950 / 4216.5 |
| corwin | 42.5 | 21 | 110.4 / 5570 / 6654.4 / **6654.4** | 3 | 25 / 6660.8 | 18 / 8967.6 | 43 / 298.4 / 44.1 | 872.61→1095.5 (1133.42) | 1266.6 / 10999.5 |

## boot

Loop sections (mean ms/frame): render submit 526.1 · traffic 28 · traffic: car lights 25.2 · player+physics+gameplay 22.8 · sim 16 · input+ui 14.1 · missions+companions+parked 13.6 · audio 3.9 · atmosphere+env 0.8 · interiors 0.8

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=46.6 s · 13399.5 ms · cpu 10381.9 · render submit 8519.4, traffic 859.2, traffic: car lights 775.7
- t=18.4 s · 6283 ms · cpu 3113.7 · render submit 3004.6, player+physics+gameplay 56.4, input+ui 27.7
- t=8.8 s · 3866.4 ms · cpu 2658.9 · render submit 2592.8, input+ui 33.8, sim 17.5
- t=4.9 s · 3416.6 ms · cpu 1680.5 · render submit 1302.5, sim 180.4, player+physics+gameplay 80

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2876.3 ms ×1 Scene/world/chunk_-5_-5/lod1 [MeshStandardNodeMaterial]
- 2304.3 ms ×5 Scene/Mesh [MeshBasicNodeMaterial]
- 1396 ms ×1 Scene/world/chunk_-1_-2/Group/spill [MeshBasicNodeMaterial]
- 1290.8 ms ×3 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]
- 722.6 ms ×3 Scene/world/chunk##/Group/plugs [MeshStandardNodeMaterial]
- 718.3 ms ×9 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 361.7 ms ×6 Scene/signalHeads/pedPanel [MeshBasicNodeMaterial]
- 335.5 ms ×3 Scene/storefronts/storefrontSigns [MeshStandardNodeMaterial]
- 283.7 ms ×8 Scene/signalHeads/signalLens [MeshBasicNodeMaterial]
- 282.9 ms ×1 Shadow Map [ ID: 106 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]

Worst main-thread task: 10383.9 ms at t=33.4 s. By src/ owner:
- 7773.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 396.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 363 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 263.8 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 102.5 ms make @ src/vehicles/gen/builder.ts:385
- 99.2 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 98.1 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 94.8 ms splitForInstancing @ src/vehicles/traffic.ts:20

All long tasks (> 50 ms), CPU samples by src/ owner:
- 15349.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 396.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 363 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 263.8 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 174.4 ms build @ src/physics/Physics.ts:87
- 133 ms slabs @ src/gameplay/core/boxworld.ts:57
- 102.5 ms make @ src/vehicles/gen/builder.ts:385
- 99.2 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 98.1 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 94.8 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 80.7 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 77.4 ms update @ src/physics/Physics.ts:49

by leaf:
- 12641.8 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 396.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 347.7 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 259.4 ms build @ node_modules/three/build/three.tsl.js:1851
- 191.8 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 133 ms slabs @ src/gameplay/core/boxworld.ts:57
- 122.1 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 118.8 ms wasm-function[96] @ 00bc1dde

Long animation frames, script time:
- 20160.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 659 ms (anon) @ src/interiors/runtime/surfaceTextures.ts:31 [resolve-promise]
- 266.1 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 168.3 ms (anon) @ src/world/World.ts:147 [event-listener]
- 167.9 ms (anon) @ src/audio/index.ts:182 [resolve-promise]
- 155.9 ms (anon) @ src/main.ts:150 [resolve-promise]

## diner

Loop sections (mean ms/frame): render submit 136 · audio 17.1 · input+ui 12.5 · sim 12.4 · player+physics+gameplay 10.2 · missions+companions+parked 7.1 · traffic 3.7 · interiors 1.8 · atmosphere+env 1.2 · combat bodies+fx+crowd 0.4

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=7.1 s · 4216.5 ms · cpu 2220.7 · render submit 2178, audio 17.2, sim 7.6
- t=13.5 s · 1433.3 ms · cpu 359.1 · render submit 136.9, sim 102.3, audio 65.4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1279.7 ms ×1 Scene/interiors/interior_b3742u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 149.8 ms ×1 Scene/interiors/interior_b3742u4/door_b3742u4:street/Mesh [MeshBasicNodeMaterial]
- 69.4 ms ×2 Scene/interiors/interior_b3742/door_b3742:street/Mesh [MeshBasicNodeMaterial]
- 11.2 ms ×1 Scene/interiors/interior_b3554u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 7.4 ms ×1 Scene/interiors/interior_b3367/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 5.4 ms ×1 Scene/interiors/interior_b3665/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 5.4 ms ×1 Scene/interiors/interior_b3665u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 4.9 ms ×1 Scene/interiors/interior_b3554/cell_floor1/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 2226 ms at t=3.0 s. By src/ owner:
- 1765.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 8.7 ms (anonymous) @ src/interiors/runtime/Interiors.ts:578
- 6.5 ms (anonymous) @ src/interiors/runtime/material.ts:30
- 2.2 ms update @ src/physics/Physics.ts:49
- 2.2 ms step @ src/sim/index.ts:241
- 2.2 ms update @ src/sim/occupancy.ts:163
- 2.2 ms worklet @ src/audio/synth/live.ts:41
- 2.2 ms filter @ src/audio/synth/live.ts:37

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2163.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 97 ms taubin @ src/characters/build/garments.ts:49
- 92.7 ms evaluate @ src/characters/body/BodyModel.ts:103
- 79.6 ms computeFields @ src/characters/build/fields.ts:29
- 74.1 ms assemble @ src/characters/build/assemble.ts:45
- 66.5 ms fitMh @ src/characters/build/garmentFit.ts:242
- 63.2 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 62.1 ms slabs @ src/gameplay/core/boxworld.ts:57
- 54.5 ms torsoRadius @ src/characters/build/garments.ts:407
- 51.2 ms build @ src/characters/Character.ts:145
- 51.2 ms creaseField @ src/characters/build/garmentFit.ts:446
- 40.3 ms layerPass @ src/characters/build/garmentFit.ts:489

by leaf:
- 1393 ms getProgramParameter @ (native)
- 182 ms texSubImage3D @ (native)
- 97 ms taubin @ src/characters/build/garments.ts:49
- 92.7 ms evaluate @ src/characters/body/BodyModel.ts:103
- 78.5 ms computeFields @ src/characters/build/fields.ts:29
- 74.1 ms assemble @ src/characters/build/assemble.ts:45
- 66.5 ms fitMh @ src/characters/build/garmentFit.ts:242
- 62.1 ms slabs @ src/gameplay/core/boxworld.ts:57

Long animation frames, script time:
- 4275.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 2119.4 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 37.3 ms (anon) @ src/interiors/runtime/Interiors.ts:87 [event-listener]
- 30.5 ms (anon) @ src/audio/assets/bank.ts:70 [event-listener]
- 15.6 ms (anon) @ src/audio/assets/bank.ts:96 [resolve-promise]
- 15 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]

## corwin

Loop sections (mean ms/frame): render submit 598.5 · player+physics+gameplay 27.3 · missions+companions+parked 26.8 · input+ui 17 · sim 11.9 · audio 8.5 · combat bodies+fx+crowd 5.5 · traffic 3.5 · interiors 2.2 · atmosphere+env 0.8

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=16.6 s · 8616.3 ms · cpu 6654.4 · render submit 6124, missions+companions+parked 364.8, player+physics+gameplay 53.1
- t=29.1 s · 10999.5 ms · cpu 5570 · render submit 5507.8, player+physics+gameplay 30.1, combat bodies+fx+crowd 11.6
- t=2.6 s · 1850 ms · cpu 530.5 · missions+companions+parked 147.4, render submit 116.6, sim 76.4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3078.4 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 2998.2 ms ×1 Scene/interiors/interior_b2989u0/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 1153.2 ms ×1 Scene/character:char.otto_krause:7/garment.mh_teddy_suit [MeshPhysicalNodeMaterial]
- 886.5 ms ×1 Shadow Map [ ID: 106 ]/character:char.otto_krause:7/garment.mh_teddy_suit [MeshPhysicalNodeMaterial]
- 461.5 ms ×1 Scene/character:char.otto_krause:7/SkinnedMesh [MeshSSSNodeMaterial]
- 176.8 ms ×1 Shadow Map [ ID: 106 ]/character:char.otto_krause:7/SkinnedMesh [MeshSSSNodeMaterial]
- 62.7 ms ×1 Scene/character:char.otto_krause:7/hair [MeshPhysicalNodeMaterial]
- 50.2 ms ×1 Scene/character:char.teddy_arce:74/SkinnedMesh [MeshSSSNodeMaterial]
- 31.8 ms ×1 (outside renderObject)
- 17.3 ms ×1 Shadow Map [ ID: 106 ]/crowd/Mesh [MeshStandardNodeMaterial]

Worst main-thread task: 6660.8 ms at t=8.1 s. By src/ owner:
- 4900.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 16.4 ms layerPass @ src/characters/build/garmentFit.ts:489
- 15.3 ms (anonymous) @ src/characters/build/garmentFit.ts:290
- 14.2 ms build @ src/physics/Physics.ts:87
- 14.2 ms fitMh @ src/characters/build/garmentFit.ts:242
- 12 ms garmentMesh @ src/characters/build/rbGarment.ts:164
- 9.8 ms (anonymous) @ src/characters/build/shoes.ts:343
- 8.7 ms draw @ src/ui/map/MiniMap.ts:158

All long tasks (> 50 ms), CPU samples by src/ owner:
- 10786.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 134.1 ms build @ src/physics/Physics.ts:87
- 113.4 ms slabs @ src/gameplay/core/boxworld.ts:57
- 65.4 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 51.2 ms (no src/ frame) texSubImage2D @ (native)
- 38.2 ms (anonymous) @ src/characters/heads/rocketbox.ts:384
- 30.5 ms pullSpotOnAPath @ src/sim/traffic.ts:1005
- 28.3 ms (no src/ frame) getProgramParameter @ (native)
- 26.2 ms (anonymous) @ src/characters/build/shoes.ts:343
- 25.1 ms layerPass @ src/characters/build/garmentFit.ts:489
- 24 ms computeFields @ src/characters/build/fields.ts:29
- 22.9 ms evaluate @ src/characters/body/BodyModel.ts:103

by leaf:
- 7701.9 ms getProgramParameter @ (native)
- 2200.7 ms texSubImage2D @ (native)
- 113.4 ms slabs @ src/gameplay/core/boxworld.ts:57
- 102.5 ms wasm-function[96] @ 00bc1dde
- 79.6 ms build @ node_modules/three/build/three.tsl.js:1851
- 53.4 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 39.2 ms bufferSubData @ (native)
- 38.2 ms (anonymous) @ src/characters/heads/rocketbox.ts:384

Long animation frames, script time:
- 14853.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 405.5 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 345 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]
- 202.3 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 184.2 ms (anon) :-1
- 155 ms (anon) @ src/world/World.ts:147 [event-listener]

