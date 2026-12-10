# Perf run 6dc224ab · ultra · webgl2

2026-12-10T04:51:47.680Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 68.6 | 83 | 79.1 / 2759 / 10552.7 / **10552.7** | 6 | 36 / 10555.9 | 103 / 14506.8 | 109 / 620.4 / 41.2 | 192.03→850.65 (869.01) | 33.4 / 13699.5 |
| diner | 23 | 22 | 62.5 / 189 / 2539.1 / **2539.1** | 2 | 22 / 2559.5 | 9 / 1854.5 | 45 / 193.7 / 47.1 | 873.39→901.09 (960.56) | 866.6 / 4516.5 |
| corwin | 45.6 | 22 | 81 / 2741.8 / 6610.4 / **6610.4** | 4 | 27 / 6620.9 | 21 / 8488.3 | 37 / 308 / 56.8 | 918.84→1173.98 (1173.98) | 1233.2 / 11999.6 |

## boot

Loop sections (mean ms/frame): render submit 534.6 · traffic 28.9 · traffic: car lights 27.3 · player+physics+gameplay 24.7 · sim 16.5 · input+ui 14.8 · missions+companions+parked 13.2 · audio 3.7 · atmosphere+env 1 · interiors 0.9

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=52.3 s · 13699.5 ms · cpu 10552.7 · render submit 8390.7, traffic 973.8, traffic: car lights 922.2
- t=22.3 s · 8333 ms · cpu 4357.9 · render submit 4226.8, player+physics+gameplay 56.4, input+ui 45.8
- t=11.0 s · 4583.1 ms · cpu 2759 · render submit 2707.8, input+ui 32.3, sim 14.5
- t=6.4 s · 4616.5 ms · cpu 2253.7 · render submit 1840.8, sim 199.2, player+physics+gameplay 97.2
- t=53.7 s · 1399.9 ms · cpu 255.5 · render submit 102.7, player+physics+gameplay 91.6, sim 37.6
- t=38.6 s · 1383.2 ms · cpu 241.5 · render submit 202.4, sim 14.6, input+ui 10.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2473.5 ms ×5 Scene/Mesh [MeshBasicNodeMaterial]
- 2367.4 ms ×1 Scene/world/chunk_-5_-5/lod1 [MeshStandardNodeMaterial]
- 1798.3 ms ×3 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]
- 1331.6 ms ×1 Scene/world/chunk#_-2/Group/spill [MeshBasicNodeMaterial]
- 950.8 ms ×3 Scene/world/chunk##/Group/plugs [MeshStandardNodeMaterial]
- 866.4 ms ×9 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 559.2 ms ×6 Scene/signalHeads/pedPanel [MeshBasicNodeMaterial]
- 362.8 ms ×3 Scene/storefronts/storefrontSigns [MeshStandardNodeMaterial]
- 356.4 ms ×3 Scene/streetFurniture/mailbox [MeshStandardMaterial]
- 337.2 ms ×1 Shadow Map [ ID: 106 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]

Worst main-thread task: 10555.9 ms at t=38.7 s. By src/ owner:
- 7744.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 392 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 388.8 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 327.6 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 160.5 ms make @ src/vehicles/gen/builder.ts:385
- 146.3 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 93.9 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 91.7 ms splitForInstancing @ src/vehicles/traffic.ts:20

All long tasks (> 50 ms), CPU samples by src/ owner:
- 16835.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 392 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 388.8 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 327.6 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 211.8 ms build @ src/physics/Physics.ts:87
- 160.5 ms slabs @ src/gameplay/core/boxworld.ts:57
- 160.5 ms make @ src/vehicles/gen/builder.ts:385
- 146.3 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 93.9 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 91.7 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 88.5 ms cross @ src/mission/places.ts:72
- 87.4 ms update @ src/physics/Physics.ts:49

by leaf:
- 13766.8 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 392 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 365.8 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 303.6 ms build @ node_modules/three/build/three.tsl.js:1851
- 187.8 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 171.4 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 160.5 ms slabs @ src/gameplay/core/boxworld.ts:57
- 142 ms wasm-function[96] @ 00bc1dde

Long animation frames, script time:
- 22601.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 512.5 ms (anon) @ src/interiors/runtime/surfaceTextures.ts:31 [resolve-promise]
- 315.7 ms (anon) @ src/world/World.ts:147 [event-listener]
- 177.6 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]
- 167.4 ms (anon) @ src/main.ts:150 [resolve-promise]
- 164.4 ms (anon) @ src/audio/index.ts:182 [resolve-promise]

## diner

Loop sections (mean ms/frame): render submit 140.9 · audio 12.7 · player+physics+gameplay 11.5 · sim 9.6 · input+ui 8.3 · traffic 6.1 · missions+companions+parked 3.4 · combat bodies+fx+crowd 1.2 · interiors 1 · atmosphere+env 0.7

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=7.7 s · 4516.5 ms · cpu 2539.1 · render submit 2484.6, audio 24.4, sim 14.4
- t=10.2 s · 1266.7 ms · cpu 189 · render submit 80.1, sim 75.9, audio 16.4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1418.9 ms ×1 Scene/interiors/interior_b3742u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 239.9 ms ×1 Scene/interiors/interior_b3742u4/door_b3742u4:street/Mesh [MeshBasicNodeMaterial]
- 165.9 ms ×2 Scene/interiors/interior_b3742/door_b3742:street/Mesh [MeshBasicNodeMaterial]
- 8.3 ms ×1 Scene/interiors/interior_b3554/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 7.8 ms ×1 Scene/interiors/interior_b3554u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 5.1 ms ×1 Scene/interiors/interior_b3665u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 4.4 ms ×1 Scene/interiors/interior_b3665/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 4.2 ms ×1 Scene/interiors/interior_b3367/cell_floor1/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 2559.5 ms at t=3.2 s. By src/ owner:
- 2092.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 19.7 ms (anonymous) @ src/interiors/runtime/Interiors.ts:578
- 7.6 ms (anonymous) @ src/interiors/runtime/material.ts:30
- 3.3 ms update @ src/physics/Physics.ts:49
- 3.3 ms promote @ src/audio/core/voices.ts:228
- 2.2 ms step @ src/sim/parking.ts:108
- 2.2 ms update @ src/audio/index.ts:210
- 2.2 ms (anonymous) @ src/interiors/runtime/material.ts:40

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2411.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 188.9 ms taubin @ src/characters/build/garments.ts:49
- 84.1 ms slabs @ src/gameplay/core/boxworld.ts:57
- 83 ms (anonymous) @ src/characters/build/shoes.ts:343
- 77.5 ms evaluate @ src/characters/body/BodyModel.ts:103
- 56.8 ms assemble @ src/characters/build/assemble.ts:45
- 52.4 ms fitMh @ src/characters/build/garmentFit.ts:242
- 51.3 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 48 ms buildClip @ src/characters/anim/authored.ts:74
- 45.9 ms computeFields @ src/characters/build/fields.ts:29
- 44.8 ms creaseField @ src/characters/build/garmentFit.ts:446
- 43.7 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17

by leaf:
- 1627.1 ms getProgramParameter @ (native)
- 217.3 ms texSubImage3D @ (native)
- 188.9 ms taubin @ src/characters/build/garments.ts:49
- 84.1 ms slabs @ src/gameplay/core/boxworld.ts:57
- 83 ms (anonymous) @ src/characters/build/shoes.ts:343
- 77.5 ms evaluate @ src/characters/body/BodyModel.ts:103
- 56.8 ms assemble @ src/characters/build/assemble.ts:45
- 52.4 ms fitMh @ src/characters/build/garmentFit.ts:242

Long animation frames, script time:
- 4311.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1320.7 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 114.7 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 33.2 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]
- 28 ms (anon) @ src/characters/heads/rocketbox.ts:139 [resolve-promise]
- 19.5 ms (anon) @ src/interiors/runtime/Interiors.ts:87 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 464.5 · player+physics+gameplay 24.7 · missions+companions+parked 16.9 · sim 12.2 · audio 8.2 · input+ui 7.5 · interiors 5.1 · combat bodies+fx+crowd 3.9 · traffic 0.7 · atmosphere+env 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=26.7 s · 11999.6 ms · cpu 6610.4 · render submit 6581.6, input+ui 9.4, player+physics+gameplay 5.6
- t=12.2 s · 8283.1 ms · cpu 2741.8 · render submit 2502.3, missions+companions+parked 176.1, player+physics+gameplay 29.4
- t=28.8 s · 2149.9 ms · cpu 542.6 · render submit 207.7, sim 96.4, player+physics+gameplay 93.6
- t=2.7 s · 1983.2 ms · cpu 541.2 · render submit 256.5, missions+companions+parked 142.4, sim 43.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3514.7 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 2254 ms ×1 Shadow Map [ ID: 106 ]/crowd/character:ped:2464650965/SkinnedMesh [MeshSSSNodeMaterial]
- 932.8 ms ×1 Scene/character:char.otto_krause:7/garment.mh_teddy_suit [MeshPhysicalNodeMaterial]
- 638.8 ms ×1 Shadow Map [ ID: 106 ]/character:char.otto_krause:7/garment.mh_teddy_suit [MeshPhysicalNodeMaterial]
- 443.9 ms ×1 Scene/character:char.otto_krause:7/SkinnedMesh [MeshSSSNodeMaterial]
- 243.8 ms ×1 Scene/crowd/character:ped:2464650965/SkinnedMesh [MeshSSSNodeMaterial]
- 182.8 ms ×1 Shadow Map [ ID: 106 ]/character:char.otto_krause:7/SkinnedMesh [MeshSSSNodeMaterial]
- 79 ms ×2 (outside renderObject)
- 46.7 ms ×1 Scene/character:char.otto_krause:7/hair [MeshPhysicalNodeMaterial]
- 37.6 ms ×1 Scene/character:char.teddy_arce:74/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 6620.9 ms at t=14.9 s. By src/ owner:
- 6250.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.5 ms (no src/ frame) raf @ probe.js
- 4.4 ms draw @ src/ui/map/MiniMap.ts:158
- 3.3 ms slabs @ src/gameplay/core/boxworld.ts:57
- 3.3 ms direct @ src/characters/render/skinLighting.ts:54
- 2.2 ms (anonymous) @ src/main.ts:1419
- 1.1 ms byId @ src/gameplay/integration/simAdapter.ts:85
- 1.1 ms nearestInteractable @ src/gameplay/index.ts:2073

All long tasks (> 50 ms), CPU samples by src/ owner:
- 9385.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 151.8 ms build @ src/physics/Physics.ts:87
- 102.6 ms slabs @ src/gameplay/core/boxworld.ts:57
- 73.2 ms (anonymous) @ src/main.ts:296
- 52.4 ms assemble @ src/characters/build/assemble.ts:45
- 49.1 ms (anonymous) @ src/characters/heads/rocketbox.ts:384
- 34.9 ms fitMh @ src/characters/build/garmentFit.ts:242
- 31.7 ms (no src/ frame) getProgramParameter @ (native)
- 29.5 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 28.4 ms pullSpotOnAPath @ src/sim/traffic.ts:1005
- 27.3 ms trouserTube @ src/characters/build/garments.ts:341
- 26.2 ms (anonymous) @ src/characters/heads/rocketbox.ts:349

by leaf:
- 8144.1 ms getProgramParameter @ (native)
- 285 ms texSubImage2D @ (native)
- 113.6 ms wasm-function[96] @ 00bc1dde
- 102.6 ms slabs @ src/gameplay/core/boxworld.ts:57
- 80.8 ms build @ node_modules/three/build/three.tsl.js:1851
- 52.4 ms assemble @ src/characters/build/assemble.ts:45
- 49.1 ms (anonymous) @ src/characters/heads/rocketbox.ts:384
- 48 ms removeChain @ node_modules/three/build/three.webgpu.js:13405

Long animation frames, script time:
- 11891.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 461.6 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:261 [event-listener]
- 431.7 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 179.8 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 136.4 ms (anon) @ src/world/World.ts:147 [event-listener]
- 93.3 ms (anon) :-1

