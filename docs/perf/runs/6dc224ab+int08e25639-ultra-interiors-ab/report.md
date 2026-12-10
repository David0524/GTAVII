# Perf run 6dc224ab+int08e25639 · ultra · webgl2

2026-12-10T05:05:59.428Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 62.3 | 84 | 74.4 / 2948.8 / 9395.2 / **9395.2** | 4 | 33 / 9397.3 | 105 / 12795.1 | 111 / 567.8 / 33.2 | 201.43→1035.87 (1035.87) | 50 / 12216.2 |
| diner | 29.6 | 24 | 86.4 / 219.1 / 3978.4 / **3978.4** | 1 | 27 / 3989 | 9 / 2529.7 | 47 / 264 / 41.9 | 1038.22→1071.58 (1090.8) | 1050 / 6216.5 |
| corwin | 53.3 | 24 | 87.6 / 580.3 / 16251.2 / **16251.2** | 3 | 29 / 16255 | 23 / 15073 | 41 / 303.6 / 52.7 | 1063.29→1347.68 (1347.68) | 1233.3 / 20782.5 |

## boot

Loop sections (mean ms/frame): render submit 460.4 · traffic 28.8 · traffic: car lights 21 · player+physics+gameplay 20.6 · sim 14.1 · input+ui 13.2 · missions+companions+parked 12.3 · audio 3.8 · atmosphere+env 0.6 · interiors 0.4

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=49.2 s · 12216.2 ms · cpu 9395.2 · render submit 7431.2, traffic 998.5, traffic: car lights 733.9
- t=19.9 s · 6549.8 ms · cpu 3411.5 · render submit 3302.1, player+physics+gameplay 49.5, input+ui 30
- t=10.7 s · 4983.1 ms · cpu 2948.8 · render submit 2895.2, input+ui 37.9, sim 9.7
- t=5.7 s · 4166.5 ms · cpu 2063.4 · render submit 1675.2, sim 146, player+physics+gameplay 122.6

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2043.8 ms ×5 Scene/Mesh [MeshBasicNodeMaterial]
- 1844.3 ms ×1 Scene/world/chunk_-5_-5/lod1 [MeshStandardNodeMaterial]
- 1382.1 ms ×1 Scene/world/chunk_-1_-2/Group/spill [MeshBasicNodeMaterial]
- 1367.4 ms ×2 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]
- 669.3 ms ×9 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 660 ms ×1 Scene/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 523.6 ms ×6 Scene/signalHeads/pedPanel [MeshBasicNodeMaterial]
- 382.7 ms ×3 Scene/streetFurniture/mailbox [MeshStandardMaterial]
- 361.3 ms ×1 Shadow Map [ ID: 106 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 342.4 ms ×2 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 9397.3 ms at t=37.1 s. By src/ owner:
- 7001.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 394.6 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 341.2 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 286.7 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 164.6 ms make @ src/vehicles/gen/builder.ts:385
- 122.1 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 78.5 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 69.8 ms generate @ src/vehicles/gen/body.ts:66

All long tasks (> 50 ms), CPU samples by src/ owner:
- 15234.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 394.6 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 341.2 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 286.7 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 200.6 ms build @ src/physics/Physics.ts:87
- 164.6 ms make @ src/vehicles/gen/builder.ts:385
- 138.4 ms slabs @ src/gameplay/core/boxworld.ts:57
- 122.1 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 91.6 ms update @ src/physics/Physics.ts:49
- 79.6 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 78.5 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 77.4 ms cross @ src/mission/places.ts:72

by leaf:
- 12374.8 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 394.6 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 322.6 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 285.6 ms build @ node_modules/three/build/three.tsl.js:1851
- 215.8 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 145 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 138.4 ms slabs @ src/gameplay/core/boxworld.ts:57
- 137.3 ms wasm-function[96] @ 00bc1dde

Long animation frames, script time:
- 20042 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 664.4 ms (anon) @ src/interiors/runtime/surfaceTextures.ts:41 [resolve-promise]
- 275.8 ms (anon) @ src/world/World.ts:147 [event-listener]
- 158.1 ms (anon) @ src/ui/map/MapModel.ts:46 [resolve-promise]
- 155.5 ms (anon) @ src/audio/index.ts:182 [resolve-promise]
- 134.7 ms (anon) @ src/main.ts:150 [resolve-promise]

## diner

Loop sections (mean ms/frame): render submit 198.5 · audio 11.5 · player+physics+gameplay 11 · input+ui 9 · traffic 8.6 · sim 8.1 · missions+companions+parked 3 · interiors 2.5 · combat bodies+fx+crowd 0.8 · atmosphere+env 0.4

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=9.0 s · 6216.5 ms · cpu 3978.4 · render submit 3954.9, audio 11.8, sim 5.4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2114.5 ms ×1 Scene/interiors/interior_b3742u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 197.7 ms ×1 Scene/interiors/interior_b3742u4/door_b3742u4:street/Mesh [MeshBasicNodeMaterial]
- 179.5 ms ×2 Scene/interiors/interior_b3742/door_b3742:street/Mesh [MeshBasicNodeMaterial]
- 10.3 ms ×1 Scene/interiors/interior_b3665/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 8.9 ms ×1 Scene/interiors/interior_b3554u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 7.9 ms ×1 Scene/interiors/interior_b3554/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 6 ms ×1 Scene/interiors/interior_b3367/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 4.9 ms ×1 Scene/interiors/interior_b3665u1/cell_shop/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 3989 ms at t=2.8 s. By src/ owner:
- 2959.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 9.8 ms (anonymous) @ src/interiors/runtime/Interiors.ts:598
- 6.5 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 3.3 ms filter @ src/audio/synth/live.ts:37
- 2.2 ms update @ src/sim/index.ts:219
- 2.2 ms step @ src/sim/index.ts:241
- 1.1 ms (anonymous) @ src/main.ts:1150
- 1.1 ms update @ src/physics/Physics.ts:49

All long tasks (> 50 ms), CPU samples by src/ owner:
- 3470.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 150.4 ms taubin @ src/characters/build/garments.ts:49
- 91.6 ms fitMh @ src/characters/build/garmentFit.ts:242
- 80.7 ms slabs @ src/gameplay/core/boxworld.ts:57
- 78.5 ms assemble @ src/characters/build/assemble.ts:45
- 64.3 ms computeFields @ src/characters/build/fields.ts:29
- 56.7 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 54.5 ms make @ src/vehicles/gen/builder.ts:385
- 52.3 ms torsoRadius @ src/characters/build/garments.ts:407
- 51.2 ms evaluate @ src/characters/body/BodyModel.ts:103
- 49 ms (anonymous) @ src/characters/build/garmentFit.ts:290
- 37.1 ms buildClip @ src/characters/anim/authored.ts:74

by leaf:
- 2095 ms getProgramParameter @ (native)
- 712.9 ms texSubImage3D @ (native)
- 150.4 ms taubin @ src/characters/build/garments.ts:49
- 90.5 ms fitMh @ src/characters/build/garmentFit.ts:242
- 80.7 ms slabs @ src/gameplay/core/boxworld.ts:57
- 78.5 ms assemble @ src/characters/build/assemble.ts:45
- 64.3 ms computeFields @ src/characters/build/fields.ts:29
- 57.8 ms bufferSubData @ (native)

Long animation frames, script time:
- 5925.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1761.5 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 162.9 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 59.1 ms (anon) @ src/interiors/runtime/Interiors.ts:89 [event-listener]
- 42.7 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]
- 38.3 ms (anon) @ src/characters/heads/rocketbox.ts:139 [resolve-promise]

## corwin

Loop sections (mean ms/frame): render submit 721.2 · player+physics+gameplay 20.1 · input+ui 17 · missions+companions+parked 15.4 · audio 11.4 · sim 7.6 · combat bodies+fx+crowd 4 · interiors 2.4 · traffic 0.5 · world streaming 0.4

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=28.1 s · 20782.5 ms · cpu 16251.2 · render submit 16013, missions+companions+parked 150.8, input+ui 48.5
- t=3.8 s · 1950 ms · cpu 580.3 · render submit 238.4, missions+companions+parked 179.8, player+physics+gameplay 52.3
- t=29.8 s · 1666.6 ms · cpu 274.2 · input+ui 174.1, render submit 46.9, audio 25.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3548.6 ms ×1 Scene/interiors/interior_b3978u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3350 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 2395.4 ms ×1 Shadow Map [ ID: 106 ]/crowd/character:ped:2649480944/hair [MeshPhysicalNodeMaterial]
- 1940 ms ×1 Scene/character:char.teddy_arce:74/SkinnedMesh [MeshSSSNodeMaterial]
- 1030.1 ms ×1 Scene/character:char.otto_krause:7/garment.mh_teddy_suit [MeshPhysicalNodeMaterial]
- 922.7 ms ×1 Scene/character:char.otto_krause:7/SkinnedMesh [MeshSSSNodeMaterial]
- 793.7 ms ×1 Shadow Map [ ID: 106 ]/crowd/character:ped:3730412636/SkinnedMesh [MeshSSSNodeMaterial]
- 313.4 ms ×1 Shadow Map [ ID: 106 ]/crowd/character:ped:2464650965/SkinnedMesh [MeshSSSNodeMaterial]
- 265.6 ms ×1 Scene/crowd/character:ped:2464650965/SkinnedMesh [MeshSSSNodeMaterial]
- 245.5 ms ×1 Scene/crowd/character:ped:3730412636/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 16255 ms at t=7.6 s. By src/ owner:
- 14478.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 24 ms fitMh @ src/characters/build/garmentFit.ts:242
- 20.7 ms build @ src/physics/Physics.ts:87
- 10.9 ms taubin @ src/characters/build/garments.ts:49
- 8.7 ms slabs @ src/gameplay/core/boxworld.ts:57
- 7.6 ms garmentPieces @ src/characters/build/garments.ts:84
- 7.6 ms layerPass @ src/characters/build/garmentFit.ts:489
- 6.5 ms fitGarment @ src/characters/build/garmentFit.ts:41

All long tasks (> 50 ms), CPU samples by src/ owner:
- 15178.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 165.7 ms slabs @ src/gameplay/core/boxworld.ts:57
- 151.5 ms build @ src/physics/Physics.ts:87
- 77.4 ms (anonymous) @ src/main.ts:296
- 76.3 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 74.1 ms (no src/ frame) texSubImage2D @ (native)
- 51.2 ms (anonymous) @ src/characters/heads/rocketbox.ts:384
- 50.1 ms dispose @ src/characters/Character.ts:767
- 42.5 ms assemble @ src/characters/build/assemble.ts:45
- 40.3 ms filter @ src/audio/synth/live.ts:37
- 31.6 ms fitMh @ src/characters/build/garmentFit.ts:242
- 31.6 ms (no src/ frame) getProgramParameter @ (native)

by leaf:
- 13629.4 ms getProgramParameter @ (native)
- 301.9 ms texSubImage2D @ (native)
- 256.1 ms texSubImage3D @ (native)
- 165.7 ms slabs @ src/gameplay/core/boxworld.ts:57
- 116.6 ms wasm-function[96] @ 00bc1dde
- 102.5 ms build @ node_modules/three/build/three.tsl.js:1851
- 82.8 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 51.2 ms (anonymous) @ src/characters/heads/rocketbox.ts:384

Long animation frames, script time:
- 19212.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 480.2 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]
- 362.2 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 229.8 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 206.7 ms (anon) :-1
- 194 ms (anon) @ src/world/World.ts:147 [event-listener]

