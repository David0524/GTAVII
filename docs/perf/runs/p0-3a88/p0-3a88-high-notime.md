# Perf run 3a883d02 · high · webgl2

2026-12-17T04:13:57.198Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 17.3 | 58 | 22.4 / 1273.5 / 2441.8 / **2441.8** | 5 | 8 / 2454.5 | 44 / 3198.4 | 32 / 178.3 / 23.4 | 116.84→596.71 (596.71) | 33.3 / 2699.9 |
| intro | 345.2 | 214 | 33.6 / 872.8 / 17454.6 / **49407.4** | 38 | 81 / 49409 | 208 / 120883.2 | 359 / 2640.7 / 58 | 602.24→654.34 (1051.95) | 800 / 58731 |
| dialogue | 22.7 | 27 | 31.9 / 46 / 57.8 / **57.8** | 0 | 1 / 59.7 | 0 / 0 | 19 / 34.6 / 11.5 | 660.75→607.94 (663.9) | 866.6 / 1183.2 |

## boot

Loop sections (mean ms/frame): render submit 253.7 · player+physics+gameplay 20.4 · sim 7.1 · atmosphere+env 0.8 · input+ui 0.6 · world streaming 0.2 · audio 0.2 · missions+companions+parked 0.1 · traffic 0 · interiors 0

Draw calls p50 173 (max 174), triangles p50 2.60 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=6.5 s · 2533.2 ms · cpu 2441.8 · render submit 2394.1, player+physics+gameplay 43.4, input+ui 3.7
- t=4.0 s · 2699.9 ms · cpu 1273.5 · render submit 1174, player+physics+gameplay 91.7, atmosphere+env 5.4
- t=8.2 s · 1683.3 ms · cpu 597.7 · render submit 474.9, player+physics+gameplay 118.8, audio 3.3
- t=11.1 s · 1833.2 ms · cpu 126.7 · render submit 119.7, player+physics+gameplay 6.4, input+ui 0.3
- t=14.0 s · 633.3 ms · cpu 125.1 · sim 77.1, render submit 38.7, player+physics+gameplay 7.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1109.1 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 702.1 ms ×1 Scene/world/chunk##/Group/spill [MeshBasicNodeMaterial]
- 403.2 ms ×1 Shadow Map [ ID: 95 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 282.1 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 147.8 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 96.6 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 61.2 ms ×3 Scene/streetFurniture/osmSignals/Mesh [MeshBasicNodeMaterial]
- 34.9 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 33.7 ms ×1 Scene/world/chunk#_-2/lod1 [MeshStandardNodeMaterial]
- 33.6 ms ×1 Scene/storefronts/storefrontSigns [MeshStandardNodeMaterial]

Worst main-thread task: 2454.5 ms at t=4.1 s. By src/ owner:
- 2406.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 7.6 ms vert @ src/physics/Physics.ts:36
- 4.3 ms compactPieces @ src/physics/Physics.ts:29
- 3.3 ms update @ src/physics/Physics.ts:92
- 2.2 ms (anonymous) @ src/main.ts:1444
- 1.1 ms apply @ src/camera/FlyCamera.ts:22
- 1.1 ms (no src/ frame) compileAsync @ node_modules/three/build/three.webgpu.js:23251

All long tasks (> 50 ms), CPU samples by src/ owner:
- 4056.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 90.2 ms update @ src/physics/Physics.ts:92
- 72.8 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 64.1 ms (anonymous) @ src/physics/Physics.ts:184
- 53.3 ms wideOf @ src/sim/traffic.ts:476
- 30.4 ms vert @ src/physics/Physics.ts:36
- 21.7 ms create @ src/physics/Physics.ts:55
- 14.1 ms frame @ src/ui/LoadingSkyline.ts:81
- 12 ms createRenderer @ src/engine/renderer.ts:6
- 10.9 ms compactPieces @ src/physics/Physics.ts:29
- 8.7 ms (no src/ frame) (anonymous) @ main-BCJqjGiq.js
- 7.6 ms (no src/ frame) (anonymous) @ vendor-three-DBLLuu74.js

by leaf:
- 3107.7 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 114.1 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 87 ms get @ node_modules/three/build/three.webgpu.js:34710
- 87 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 75 ms wasm-function[297] @ 00bc1dde
- 72.8 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 66.3 ms build @ node_modules/three/build/three.tsl.js:1851
- 53.3 ms wideOf @ src/sim/traffic.ts:476

Long animation frames, script time:
- 4859.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 257.8 ms (anon) @ src/world/World.ts:146 [event-listener]
- 120.5 ms (anon) @ src/main.ts:174 [resolve-promise]
- 112.4 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 100.7 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]
- 77.8 ms (anon) http://localhost:45159/assets/main-BCJqjGiq.js:0

## intro

Loop sections (mean ms/frame): render submit 656.9 · sim 3.7 · audio 3.6 · player+physics+gameplay 3 · traffic: car lights 2.7 · missions+companions+parked 1.9 · traffic 1.5 · combat bodies+fx+crowd 1 · input+ui 0.7 · atmosphere+env 0.7

Draw calls p50 516 (max 938), triangles p50 3.76 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=203.9 s · 58731 ms · cpu 49407.4 · render submit 49392.4, sim 4.7, audio 4.2
- t=145.1 s · 27565.6 ms · cpu 22265.8 · render submit 22241.7, sim 11.1, audio 6
- t=108.2 s · 25448.9 ms · cpu 17454.6 · render submit 17435, audio 6.9, sim 4.6
- t=239.7 s · 19282.6 ms · cpu 15860.8 · render submit 15848.7, sim 4, audio 3.7
- t=212.9 s · 9066.3 ms · cpu 7192 · render submit 7174.5, sim 4.3, audio 3.5
- t=18.2 s · 9216.3 ms · cpu 6026.8 · render submit 5118.6, traffic: car lights 564, traffic 211
- t=59.4 s · 8649.6 ms · cpu 4284 · render submit 4265.8, missions+companions+parked 7.3, sim 5.2
- t=265.4 s · 3733.1 ms · cpu 2597.9 · render submit 2585.4, audio 4.2, sim 3.6

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 8888.2 ms ×2 warmup/vehicle-warmup/vehicle:bancroft/LOD/Group/Mesh [veh-vinyl-met-worn-shaped-cab-see-trimhigh]
- 8658.9 ms ×2 vehicle-warmup/vehicle:butterfly/LOD/Group/Group/veh-morph [veh-shut-flat-worn-shaped-cab-see-trimhigh]
- 8527.9 ms ×2 vehicle-warmup/vehicle:bancroft/LOD/Group/Group/Mesh [veh-shut-met-worn-shaped-cab-see-trimhigh]
- 7444.1 ms ×2 warmup/vehicle-warmup/vehicle:butterfly/LOD/Group/veh-morph [veh-vinyl-met-worn-shaped-cab-see-trimhigh]
- 7370.5 ms ×2 vehicle:butterfly/Object3D/Object3D/LOD/Group/Mesh [veh-wheeltrim-flat-worn-shaped-cab-see-trimhigh]
- 7049.8 ms ×1 warmup/vehicle-warmup/vehicle:butterfly/LOD/Group/veh-morph [veh-paint-flat-worn-shaped-cab-see-trimhigh]
- 7039.6 ms ×2 warmup/vehicle-warmup/vehicle:bancroft/LOD/Group/Mesh [veh-paint-flat-worn-shaped-cab-see-trimhigh]
- 6312.8 ms ×1 warmup/vehicle-warmup/vehicle:ct40/LOD/Group/Mesh [veh-glass-flat-worn-shaped-trimhigh]
- 6209.1 ms ×1 vehicle-warmup/vehicle:bancroft_patrol/LOD/Group/Group/Mesh [veh-anon-map-tr-po]
- 5992 ms ×2 warmup/vehicle-warmup/vehicle:ct40/LOD/Group/Mesh [veh-paint-flat-worn-shaped-trimhigh]

Worst main-thread task: 49409 ms at t=145.2 s. By src/ owner:
- 48576.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 1.1 ms fixedUpdate @ src/player/PlayerController.ts:75
- 1.1 ms approach @ src/camera/ThirdPersonCamera.ts:77
- 1.1 ms walk @ src/sim/peds.ts:928
- 1.1 ms stepVehicles @ src/sim/traffic.ts:1040
- 1.1 ms step @ src/sim/index.ts:244
- 1.1 ms vehicleContacts @ src/sim/traffic.ts:1188
- 1.1 ms draw @ src/vehicles/traffic.ts:267

All long tasks (> 50 ms), CPU samples by src/ owner:
- 133042.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 222.8 ms make @ src/vehicles/gen/builder.ts:386
- 208.7 ms taubin @ src/characters/build/garments.ts:49
- 198.9 ms mergeByMaterial @ src/vehicles/staticCar.ts:153
- 197.8 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 169.6 ms fitMhSteps @ src/characters/build/garmentFit.ts:246
- 166.3 ms splitForInstancing @ src/vehicles/traffic.ts:21
- 154.4 ms evaluate @ src/characters/body/BodyModel.ts:103
- 138 ms (no src/ frame) getProgramParameter @ (native)
- 133.7 ms (no src/ frame) texSubImage2D @ (native)
- 123.9 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 122.8 ms computeFields @ src/characters/build/fields.ts:29

by leaf:
- 118368.9 ms getProgramParameter @ (native)
- 2568.6 ms build @ node_modules/three/build/three.tsl.js:1851
- 712 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 523.9 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 484.8 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 406.5 ms texSubImage2D @ (native)
- 278.3 ms getNodeType @ node_modules/three/build/three.tsl.js:1567
- 263.1 ms generate @ node_modules/three/build/three.tsl.js:6286

Long animation frames, script time:
- 142086.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1844 ms (anon) :-1
- 1224.8 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 1006.5 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 774.1 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 498.6 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 16.9 · sim 5.1 · audio 4 · player+physics+gameplay 2.3 · missions+companions+parked 1.2 · combat bodies+fx+crowd 1.1 · input+ui 0.8 · traffic 0.4 · interiors 0.4 · atmosphere+env 0.3

Draw calls p50 585 (max 587), triangles p50 4.46 M

Worst main-thread task: 59.7 ms at t=1.7 s. By src/ owner:
- 14.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 ms filter @ src/audio/synth/live.ts:37
- 1.1 ms near @ src/gameplay/combat/cover.ts:105
- 1.1 ms update @ src/world/StreetFurniture.ts:180
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms (anonymous) @ src/main.ts:1612
- 1.1 ms candidate @ src/engine/Driving.ts:84
- 1.1 ms query @ src/sim/network.ts:175

All long tasks (> 50 ms), CPU samples by src/ owner:
- 14.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 ms filter @ src/audio/synth/live.ts:37
- 1.1 ms near @ src/gameplay/combat/cover.ts:105
- 1.1 ms update @ src/world/StreetFurniture.ts:180
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms (anonymous) @ src/main.ts:1612
- 1.1 ms candidate @ src/engine/Driving.ts:84
- 1.1 ms query @ src/sim/network.ts:175
- 1.1 ms ix @ src/sim/network.ts:143
- 1.1 ms step @ src/sim/index.ts:244
- 1.1 ms vehicleInWay @ src/sim/peds.ts:579
- 1.1 ms trafficClearForCrosswalk @ src/sim/peds.ts:488

by leaf:
- 4.3 ms bufferSubData @ (native)
- 2.2 ms createBiquadFilter @ (native)
- 2.2 ms bindBufferBase @ (native)
- 1.1 ms near @ src/gameplay/combat/cover.ts:105
- 1.1 ms toArray @ node_modules/three/build/three.core.js:11296
- 1.1 ms wasm-function[1174] @ 00bc1dde
- 1.1 ms (anonymous) @ src/main.ts:1612
- 1.1 ms candidate @ src/engine/Driving.ts:84

Long animation frames, script time:
- 213.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 12.5 ms (anon) :-1

