# Perf run 1df99393+cb53+v3e3c · high · webgl2

2026-12-10T10:51:07.762Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 30.4 | 68 | 50.4 / 1760 / 2719.5 / **2719.5** | 5 | 24 / 2726.1 | 43 / 3718.2 | 37 / 339.4 / 31.5 | 112.78→672.59 (672.59) | 50 / 3583.2 |
| intro | 335.2 | 153 | 38 / 164 / 8422.7 / **140448.1** | 12 | 76 / 140452 | 190 / 115543.9 | 537 / 6117 / 74.4 | 711.3→791.95 (1255.64) | 800 / 172359.8 |
| dialogue | 27.2 | 27 | 37.2 / 70.6 / 78.9 / **78.9** | 0 | 8 / 236.8 | 0 / 0 | 20 / 36.7 / 12.9 | 791.44→689.63 (795.39) | 1016.7 / 1416.7 |
| walk | 29.1 | 30 | 41 / 77.9 / 91.7 / **91.7** | 0 | 11 / 342.2 | 1 / 5.4 | 16 / 35.3 / 11.9 | 697.05→676.99 (735.28) | 1016.6 / 1750 |
| diner | 20.6 | 27 | 50.6 / 217.3 / 259.1 / **259.1** | 3 | 18 / 276.3 | 5 / 100.5 | 11 / 85.8 / 20.2 | 682.43→828.66 (847.4) | 716.6 / 1600 |
| corwin | 22.3 | 24 | 58.7 / 142.8 / 325.6 / **325.6** | 1 | 25 / 388.8 | 0 / 0 | 16 / 104.8 / 20.2 | 823.76→1012.02 (1018.1) | 966.6 / 1649.9 |
| car-enter | 11.2 | 7 | 261.5 / 1902 / 1902 / **1902** | 2 | 9 / 1907 | 2 / 40 | 25 / 422.4 / 34.6 | 1023.47→939.74 (1023.47) | 1816.6 / 3149.9 |
| drive | 33.3 | 30 | 63.7 / 164.7 / 224.8 / **224.8** | 1 | 30 / 449.6 | 1 / 24.5 | 7 / 61.6 / 23.1 | 946.58→975.15 (975.15) | 1149.9 / 1749.9 |
| crowd | 24.2 | 25 | 49.8 / 81.2 / 93.3 / **93.3** | 0 | 14 / 96 | 0 / 0 | 4 / 15.8 / 7.1 | 956.05→985.76 (998.07) | 983.3 / 1666.7 |

## boot

Loop sections (mean ms/frame): render submit 232.3 · sim 23.4 · player+physics+gameplay 21.4 · atmosphere+env 2 · world streaming 1.2 · input+ui 0.9 · missions+companions+parked 0.4 · interiors 0.3 · audio 0.2 · traffic 0

Draw calls p50 173 (max 174), triangles p50 2.64 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=8.2 s · 2833.2 ms · cpu 2719.5 · render submit 2691.5, player+physics+gameplay 16.8, atmosphere+env 6.4
- t=5.4 s · 3583.2 ms · cpu 1760 · render submit 1630.7, player+physics+gameplay 117.7, atmosphere+env 8.6
- t=10.2 s · 2016.6 ms · cpu 662.7 · render submit 573.3, player+physics+gameplay 88.8, atmosphere+env 0.3
- t=18.3 s · 1099.9 ms · cpu 388.5 · sim 280.5, render submit 84.5, player+physics+gameplay 20.5
- t=15.3 s · 3049.8 ms · cpu 288.2 · render submit 257.5, player+physics+gameplay 24.2, atmosphere+env 5.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1145.4 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 794.1 ms ×1 Scene/world/chunk_-1#/Group/spill [MeshBasicNodeMaterial]
- 445.4 ms ×1 Shadow Map [ ID: 95 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 380.5 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 179 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 173.1 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 64 ms ×2 Scene/streetFurniture/osmSignals/Mesh [MeshBasicNodeMaterial]
- 62.8 ms ×1 Scene/storefronts/storefrontSigns [MeshStandardNodeMaterial]
- 53.8 ms ×2 Shadow Map [ ID: 95 ]/parks/Mesh [MeshStandardNodeMaterial]
- 44.1 ms ×1 Scene/world/chunk_-1_-1/lod1 [MeshStandardNodeMaterial]

Worst main-thread task: 2726.1 ms at t=5.5 s. By src/ owner:
- 2599 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 9.8 ms compactPieces @ src/physics/Physics.ts:29
- 6.6 ms (anonymous) @ src/main.ts:1325
- 6.6 ms vert @ src/physics/Physics.ts:36
- 2.2 ms sunPosition @ src/world/Clock.ts:82
- 1.1 ms frame @ src/ui/LoadingSkyline.ts:81
- 1.1 ms C @ src/world/Atmosphere.ts:20
- 1.1 ms (anonymous) @ src/render/lampSpots.ts:81

All long tasks (> 50 ms), CPU samples by src/ owner:
- 4863.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 124.5 ms update @ src/physics/Physics.ts:92
- 96.1 ms unpackGeometry @ src/vehicles/geoTransfer.ts:31
- 95 ms (anonymous) @ src/physics/Physics.ts:184
- 84.1 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 51.3 ms wideOf @ src/sim/traffic.ts:475
- 38.2 ms vert @ src/physics/Physics.ts:36
- 33.9 ms walk @ src/sim/peds.ts:900
- 26.2 ms create @ src/physics/Physics.ts:55
- 25.1 ms stepPeds @ src/sim/peds.ts:773
- 24 ms frame @ src/ui/LoadingSkyline.ts:81
- 19.7 ms compactPieces @ src/physics/Physics.ts:29

by leaf:
- 3469.3 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 146.3 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 119 ms get @ node_modules/three/build/three.webgpu.js:34710
- 92.8 ms wasm-function[297] @ 00bc1dde
- 90.6 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 84.1 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 80.8 ms build @ node_modules/three/build/three.tsl.js:1851
- 71 ms wasm-function[96] @ 00bc1dde

Long animation frames, script time:
- 6685.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 419.9 ms (anon) @ src/world/World.ts:146 [event-listener]
- 175.1 ms (anon) @ src/main.ts:154 [resolve-promise]
- 175 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]
- 168.6 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 104.7 ms (anon) @ src/vehicles/assets.ts:191 [event-listener]

## intro

Loop sections (mean ms/frame): render submit 1062.3 · sim 6.3 · traffic 5.8 · player+physics+gameplay 4.2 · audio 4.1 · traffic: car lights 3.2 · missions+companions+parked 2 · combat bodies+fx+crowd 1.4 · input+ui 0.6 · atmosphere+env 0.6

Draw calls p50 443 (max 7473), triangles p50 3.27 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=263.2 s · 172359.8 ms · cpu 140448.1 · render submit 140429.2, audio 7.1, sim 6.8
- t=62.9 s · 12482.9 ms · cpu 8741.8 · render submit 8688.1, sim 25.6, audio 10.9
- t=16.5 s · 11349.5 ms · cpu 8422.7 · render submit 7022.2, traffic 749.3, traffic: car lights 475
- t=49.6 s · 5349.8 ms · cpu 1705.4 · render submit 1671.8, sim 11.2, audio 10.2
- t=265.1 s · 1866.6 ms · cpu 530.2 · render submit 487.8, sim 17, audio 13.2
- t=279.4 s · 2216.6 ms · cpu 335.7 · render submit 312.9, world streaming 9.7, traffic 4.1
- t=266.5 s · 1399.9 ms · cpu 269.3 · sim 160.4, render submit 47.8, player+physics+gameplay 46.7
- t=87.2 s · 2283.2 ms · cpu 190.4 · render submit 173.5, sim 7.5, audio 4.6

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 17071.3 ms ×2 vehicle-warmup/vehicle:promenade/LOD/Group/Group/veh-morph [veh-shut-met-worn-shaped-cab-see-trimhigh]
- 8754.2 ms ×1 Scene/warmup/vehicle-warmup/vehicle:stakebed/LOD/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimhigh]
- 7862.1 ms ×2 warmup/vehicle-warmup/vehicle:stakebed/LOD/Group/veh-morph [veh-wood-met-worn-shaped-cab-see-trimhigh]
- 7329.2 ms ×1 Scene/warmup/vehicle-warmup/vehicle:courier/LOD/Mesh [veh-interior-flat-worn-shaped-trimhigh]
- 7223.4 ms ×1 Scene/warmup/vehicle-warmup/vehicle:promenade/LOD/Mesh [veh-vinyl-flat-worn-shaped-cab-see-trimhigh]
- 6720.1 ms ×1 warmup/vehicle-warmup/vehicle:courier/LOD/Group/veh-morph [veh-glassF-flat-worn-shaped-trimhigh]
- 6187.8 ms ×1 vehicle-warmup/vehicle:hauler/LOD/Group/Group/Mesh [veh-gauge-flat-worn-shaped-cab-see-trimhigh]
- 5080.7 ms ×4 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 3670.4 ms ×2 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 3502.4 ms ×1 Scene/crowd/character:ped:345543954/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 140452 ms at t=93.7 s. By src/ owner:
- 130086.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.5 ms (no src/ frame) getNodeType @ node_modules/three/build/three.tsl.js:1567
- 5.5 ms (no src/ frame) build @ node_modules/three/build/three.tsl.js:1851
- 4.4 ms direct @ src/characters/render/skinLighting.ts:54
- 4.4 ms indirect @ src/characters/render/skinLighting.ts:43
- 3.3 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 2.2 ms walk @ src/sim/peds.ts:900
- 2.2 ms gain @ src/audio/synth/live.ts:36

All long tasks (> 50 ms), CPU samples by src/ owner:
- 148045.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 594 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 395.3 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:78
- 306.9 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 247.9 ms taubin @ src/characters/build/garments.ts:49
- 217.3 ms make @ src/vehicles/gen/builder.ts:386
- 205.3 ms builtRadius @ src/characters/build/garments.ts:609
- 183.5 ms evaluate @ src/characters/body/BodyModel.ts:103
- 176.9 ms fitMhSteps @ src/characters/build/garmentFit.ts:246
- 173.6 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 172.5 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 149.6 ms (no src/ frame) getProgramParameter @ (native)

by leaf:
- 110851.1 ms getProgramParameter @ (native)
- 7528.2 ms build @ node_modules/three/build/three.tsl.js:1851
- 1875 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 1396.7 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 1254.7 ms texSubImage3D @ (native)
- 1253.6 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 739.3 ms getNodeType @ node_modules/three/build/three.tsl.js:1567
- 721.8 ms build @ node_modules/three/build/three.tsl.js:3962

Long animation frames, script time:
- 165444 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 2944.2 ms (anon) :-1
- 1474.6 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 1002.3 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 864.6 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]
- 711.6 ms (anon) @ src/interiors/runtime/surfaceTextures.ts:41 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 19.1 · sim 9 · audio 5.3 · player+physics+gameplay 2.6 · combat bodies+fx+crowd 2.4 · input+ui 1.2 · missions+companions+parked 0.8 · traffic 0.6 · atmosphere+env 0.3 · world streaming 0.3

Draw calls p50 542 (max 567), triangles p50 4.31 M

Worst main-thread task: 236.8 ms at t=27.2 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 96.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 14.2 ms activeMs @ src/audio/world/recBlend.ts:19
- 10.9 ms walk @ src/sim/peds.ts:900
- 8.7 ms stepPeds @ src/sim/peds.ts:773
- 8.7 ms filter @ src/audio/synth/live.ts:37
- 6.6 ms query @ src/sim/network.ts:150
- 5.5 ms lookAhead @ src/sim/traffic.ts:586
- 5.5 ms separatePeds @ src/sim/peds.ts:93
- 4.4 ms update @ src/characters/Character.ts:691
- 3.3 ms promote @ src/audio/core/voices.ts:228
- 3.3 ms update @ src/sim/index.ts:219
- 3.3 ms gain @ src/audio/synth/live.ts:36

by leaf:
- 16.4 ms bufferSubData @ (native)
- 14.2 ms activeMs @ src/audio/world/recBlend.ts:19
- 10.9 ms walk @ src/sim/peds.ts:900
- 8.7 ms stepPeds @ src/sim/peds.ts:773
- 7.6 ms createBiquadFilter @ (native)
- 7.6 ms bindVertexArray @ (native)
- 6.6 ms query @ src/sim/network.ts:150
- 5.5 ms updateMatrixWorld @ node_modules/three/build/three.core.js:13071

Long animation frames, script time:
- 658.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 176.4 ms pump @ src/vehicles/gen/cavity.ts:156 [user-callback]
- 13.3 ms (anon) @ src/audio/core/mixer.ts:63 [event-listener]

## walk

Loop sections (mean ms/frame): render submit 20.5 · sim 8.4 · audio 5.4 · player+physics+gameplay 4.1 · combat bodies+fx+crowd 2.5 · input+ui 1.5 · missions+companions+parked 0.9 · traffic 0.5 · atmosphere+env 0.3 · world streaming 0.3

Draw calls p50 589 (max 627), triangles p50 4.35 M

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 5.4 ms ×1 Scene/groundItems/item:flower_stand.carnation/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 342.2 ms at t=29.1 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 192.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 22.9 ms walk @ src/sim/peds.ts:900
- 13.1 ms filter @ src/audio/synth/live.ts:37
- 10.9 ms promote @ src/audio/core/voices.ts:228
- 9.8 ms stepPeds @ src/sim/peds.ts:773
- 8.7 ms step @ src/sim/index.ts:241
- 7.6 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 6.6 ms query @ src/sim/network.ts:150
- 5.5 ms update @ src/audio/core/voices.ts:175
- 5.5 ms stepVehicles @ src/sim/traffic.ts:1039
- 5.5 ms ball @ src/render/itemModels.ts:55
- 4.4 ms update @ src/characters/anim/Animator.ts:189

by leaf:
- 29.5 ms bufferSubData @ (native)
- 22.9 ms walk @ src/sim/peds.ts:900
- 16.4 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 13.1 ms createBiquadFilter @ (native)
- 9.8 ms stepPeds @ src/sim/peds.ts:773
- 8.7 ms step @ src/sim/index.ts:241
- 7.6 ms bindVertexArray @ (native)
- 6.6 ms createGain @ (native)

Long animation frames, script time:
- 666.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 17.4 ms pump @ src/vehicles/gen/cavity.ts:156 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 43.8 · sim 11 · audio 8.9 · player+physics+gameplay 6 · input+ui 2.4 · combat bodies+fx+crowd 2.1 · interiors 1.4 · missions+companions+parked 1 · traffic 0.5 · atmosphere+env 0.4

Draw calls p50 490 (max 861), triangles p50 3.51 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=4.2 s · 1033.3 ms · cpu 259.1 · render submit 180.5, sim 38.1, audio 17.8
- t=6.4 s · 1433.3 ms · cpu 217.3 · render submit 169.9, audio 17.7, sim 8.5
- t=1.6 s · 1600 ms · cpu 170 · render submit 127.9, sim 25.3, audio 12

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 43.4 ms ×1 Scene/crowd/character:ped:615855546/SkinnedMesh [MeshSSSNodeMaterial]
- 36.4 ms ×1 Scene/crowd/character:ped:736962370/SkinnedMesh [MeshSSSNodeMaterial]
- 10.8 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:615855546/SkinnedMesh [MeshSSSNodeMaterial]
- 5.5 ms ×1 interiors/interior_b3665/cell_floor0/Group/Group/Mesh [fern#|volume]
- 4.4 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:736962370/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 276.3 ms at t=20.6 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 663.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 57.9 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 47 ms strandTangentsSteps @ src/characters/render/meshes.ts:31
- 42.6 ms cavitySteps @ src/vehicles/gen/cavity.ts:32
- 38.2 ms walk @ src/sim/peds.ts:900
- 19.7 ms filter @ src/audio/synth/live.ts:37
- 19.7 ms pullSpotOnAPath @ src/sim/traffic.ts:1005
- 18.6 ms step @ src/sim/index.ts:241
- 16.4 ms update @ src/physics/Physics.ts:92
- 15.3 ms promote @ src/audio/core/voices.ts:228
- 15.3 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:286
- 15.3 ms pump @ src/vehicles/gen/cavity.ts:156

by leaf:
- 68.8 ms getProgramParameter @ (native)
- 57.9 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 57.9 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 47 ms strandTangentsSteps @ src/characters/render/meshes.ts:31
- 42.6 ms cavitySteps @ src/vehicles/gen/cavity.ts:32
- 38.2 ms walk @ src/sim/peds.ts:900
- 36 ms bufferSubData @ (native)
- 33.9 ms build @ node_modules/three/build/three.tsl.js:1851

Long animation frames, script time:
- 1979.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 203.3 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 123 ms pump @ src/vehicles/gen/cavity.ts:156 [user-callback]
- 19.9 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 9.1 ms (anon) @ src/characters/heads/rocketbox.ts:141 [resolve-promise]
- 6 ms (anon) @ src/interiors/runtime/models.ts:47 [resolve-promise]

## corwin

Loop sections (mean ms/frame): render submit 35.5 · sim 11.6 · player+physics+gameplay 10.8 · audio 8.6 · input+ui 3.7 · combat bodies+fx+crowd 3 · missions+companions+parked 2.9 · interiors 1.6 · world streaming 1 · traffic 0.5

Draw calls p50 496 (max 523), triangles p50 3.63 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=2.2 s · 1649.9 ms · cpu 325.6 · render submit 161.2, sim 80.5, missions+companions+parked 34.5

Worst main-thread task: 388.8 ms at t=22.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 492.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 188.9 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 90.6 ms (anonymous) @ src/physics/Physics.ts:184
- 50.2 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:286
- 49.1 ms strandTangentsSteps @ src/characters/render/meshes.ts:31
- 31.7 ms engineSource @ src/audio/synth/live.ts:75
- 29.5 ms walk @ src/sim/peds.ts:900
- 20.7 ms toGeometry @ src/characters/render/meshes.ts:6
- 18.6 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 17.5 ms update @ src/physics/Physics.ts:92
- 16.4 ms promote @ src/audio/core/voices.ts:228
- 16.4 ms fastTangentsSteps @ src/characters/render/tangents.ts:12

by leaf:
- 188.9 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 68.8 ms wasm-function[96] @ 00bc1dde
- 55.7 ms bufferSubData @ (native)
- 50.2 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:286
- 49.1 ms strandTangentsSteps @ src/characters/render/meshes.ts:31
- 36 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 29.5 ms walk @ src/sim/peds.ts:900
- 19.7 ms createBiquadFilter @ (native)

Long animation frames, script time:
- 1900.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 711.3 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 163.3 ms (anon) @ src/world/World.ts:146 [event-listener]
- 40.1 ms (anon) @ src/characters/heads/rocketbox.ts:141 [resolve-promise]
- 34.3 ms (anon) :-1
- 26.2 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 524.7 · player+physics+gameplay 20.6 · sim 14.5 · audio 10.1 · combat bodies+fx+crowd 5.2 · missions+companions+parked 3.4 · interiors 2.1 · traffic 1.9 · input+ui 1.6 · world streaming 1.4

Draw calls p50 740 (max 971), triangles p50 5.03 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=7.6 s · 3149.9 ms · cpu 1902 · render submit 1847.5, player+physics+gameplay 15.7, sim 12.5
- t=11.1 s · 2516.6 ms · cpu 1477.7 · render submit 1386.5, player+physics+gameplay 25.7, audio 25.3

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 36.5 ms ×1 Scene/crowd/character:ped:3731573877/SkinnedMesh [MeshSSSNodeMaterial]
- 3.5 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:3731573877/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 1907 ms at t=4.6 s. By src/ owner:
- 1396.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.5 ms (anonymous) @ src/physics/Physics.ts:184
- 3.3 ms ShardSystem @ src/vehicles/shards.ts:30
- 3.3 ms walk @ src/sim/peds.ts:900
- 2.2 ms sampleContacts @ src/vehicles/physics.ts:338
- 2.2 ms update @ src/engine/Driving.ts:181
- 2.2 ms update @ src/characters/Character.ts:691
- 2.2 ms stepPeds @ src/sim/peds.ts:773

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1761.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 63.3 ms (anonymous) @ src/physics/Physics.ts:184
- 30.6 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:78
- 26.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 9.8 ms vertexTriangles @ src/vehicles/gen/builder.ts:529
- 7.6 ms update @ src/physics/Physics.ts:92
- 7.6 ms walk @ src/sim/peds.ts:900
- 6.6 ms toShell @ src/world/World.ts:385
- 5.5 ms (anonymous) @ src/interiors/runtime/Interiors.ts:503
- 5.5 ms dentCopy @ src/vehicles/Vehicle.ts:158
- 4.4 ms stepPeds @ src/sim/peds.ts:773
- 4.4 ms resolved @ src/vehicles/traffic.ts:231

by leaf:
- 329.8 ms build @ node_modules/three/build/three.tsl.js:1851
- 123.4 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 76.4 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 73.2 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 52.4 ms wasm-function[96] @ 00bc1dde
- 41.5 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 39.3 ms getProgramParameter @ (native)
- 31.7 ms getNodeType @ node_modules/three/build/three.tsl.js:1567

Long animation frames, script time:
- 2601.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 67 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 13 ms (anon) :-1

## drive

Loop sections (mean ms/frame): render submit 46.6 · player+physics+gameplay 10.2 · audio 8 · sim 6.7 · combat bodies+fx+crowd 1.4 · input+ui 1.3 · missions+companions+parked 1.1 · interiors 0.8 · atmosphere+env 0.4 · world streaming 0.4

Draw calls p50 566 (max 995), triangles p50 3.67 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=1.5 s · 1566.6 ms · cpu 224.8 · render submit 167.6, player+physics+gameplay 24.2, sim 12.3

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 24.5 ms ×1 interiors/interior_b4914u20/cell_shop/Group/Group/Mesh [fern#|volume]

Worst main-thread task: 449.6 ms at t=33.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 987.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 45.9 ms (anonymous) @ src/physics/Physics.ts:184
- 39.3 ms walk @ src/sim/peds.ts:900
- 36 ms update @ src/physics/Physics.ts:92
- 32.8 ms filter @ src/audio/synth/live.ts:37
- 24 ms promote @ src/audio/core/voices.ts:228
- 21.8 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 19.7 ms vert @ src/physics/Physics.ts:36
- 16.4 ms worklet @ src/audio/synth/live.ts:41
- 16.4 ms dispose @ src/audio/synth/live.ts:44
- 15.3 ms gain @ src/audio/synth/live.ts:36
- 13.1 ms step @ src/sim/index.ts:241

by leaf:
- 142 ms bufferSubData @ (native)
- 47 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 39.3 ms walk @ src/sim/peds.ts:900
- 34.9 ms wasm-function[96] @ 00bc1dde
- 34.9 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 31.7 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 30.6 ms createBiquadFilter @ (native)
- 29.5 ms bindBuffer @ (native)

Long animation frames, script time:
- 3833.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 217.3 ms pump @ src/vehicles/gen/cavity.ts:156 [user-callback]
- 36.2 ms (anon) @ src/characters/heads/rocketbox.ts:141 [resolve-promise]
- 33.3 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 25.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 24.2 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]

## crowd

Loop sections (mean ms/frame): render submit 26.5 · player+physics+gameplay 10.5 · sim 7.1 · audio 4.9 · input+ui 1.3 · combat bodies+fx+crowd 1.3 · missions+companions+parked 1.2 · interiors 1 · atmosphere+env 0.3 · traffic 0.3

Draw calls p50 551 (max 1003), triangles p50 3.76 M

Worst main-thread task: 96 ms at t=2.2 s. By src/ owner:
- 33.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms (anonymous) @ src/physics/Physics.ts:184
- 2.2 ms update @ src/physics/Physics.ts:92
- 2.2 ms step @ src/vehicles/physics.ts:143
- 2.2 ms walk @ src/sim/peds.ts:900
- 2.2 ms loop @ src/audio/synth/live.ts:38
- 1.1 ms project @ src/main.ts:1070
- 1.1 ms (no src/ frame) wasm-function[96] @ 00bc1dde

All long tasks (> 50 ms), CPU samples by src/ owner:
- 345.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 87.4 ms (anonymous) @ src/physics/Physics.ts:184
- 19.7 ms walk @ src/sim/peds.ts:900
- 16.4 ms update @ src/physics/Physics.ts:92
- 13.1 ms filter @ src/audio/synth/live.ts:37
- 10.9 ms promote @ src/audio/core/voices.ts:228
- 10.9 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 9.8 ms project @ src/main.ts:1070
- 7.6 ms stepVehicles @ src/sim/traffic.ts:1039
- 7.6 ms step @ src/sim/index.ts:241
- 5.5 ms step @ src/vehicles/physics.ts:143
- 5.5 ms (anonymous) @ src/vehicles/traffic.ts:290

by leaf:
- 80.8 ms wasm-function[96] @ 00bc1dde
- 52.4 ms bufferSubData @ (native)
- 19.7 ms walk @ src/sim/peds.ts:900
- 18.6 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 14.2 ms bindBuffer @ (native)
- 13.1 ms createBiquadFilter @ (native)
- 13.1 ms addUniformUpdateRange @ node_modules/three/build/three.webgpu.js:26875
- 12 ms updateNode @ node_modules/three/build/three.webgpu.js:16571

Long animation frames, script time:
- 1065.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 29.3 ms pump @ src/vehicles/gen/cavity.ts:156 [user-callback]

