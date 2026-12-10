# Perf run 1df99393 · high · webgl2

2026-12-10T10:29:25.063Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 23.4 | 64 | 49.5 / 1441.5 / 3150.1 / **3150.1** | 4 | 19 / 3157.5 | 44 / 4075.4 | 37 / 262.9 / 26 | 139.65→566.76 (630.08) | 33.3 / 3266.6 |
| intro | 325.8 | 158 | 32.8 / 161.8 / 10234.1 / **115320.5** | 19 | 75 / 115321.9 | 187 / 115661.2 | 477 / 5537.4 / 79.7 | 636.5→1045.26 (1089.59) | 766.6 / 131811.4 |
| dialogue | 23.4 | 24 | 39 / 61 / 64.8 / **64.8** | 0 | 3 / 68.3 | 0 / 0 | 4 / 9.4 / 2.7 | 1057.97→1050.23 (1072.62) | 1000 / 1600 |

## boot

Loop sections (mean ms/frame): render submit 263.9 · player+physics+gameplay 19.6 · sim 16.3 · world streaming 2.3 · atmosphere+env 1.4 · input+ui 0.9 · audio 0.4 · missions+companions+parked 0.3 · interiors 0.2 · traffic 0

Draw calls p50 173 (max 174), triangles p50 2.64 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=7.9 s · 3266.6 ms · cpu 3150.1 · render submit 3123.9, player+physics+gameplay 16.5, input+ui 8.9
- t=4.6 s · 3149.8 ms · cpu 1441.5 · render submit 1361.3, player+physics+gameplay 70.8, atmosphere+env 6.9
- t=9.7 s · 1816.6 ms · cpu 721.2 · render submit 595.2, player+physics+gameplay 123.2, atmosphere+env 2.3
- t=15.7 s · 833.3 ms · cpu 210.3 · sim 153.6, render submit 43.3, player+physics+gameplay 10.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1498.3 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 888.9 ms ×1 Scene/world/chunk##/Group/spill [MeshBasicNodeMaterial]
- 500 ms ×1 Shadow Map [ ID: 95 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 341.5 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 221.8 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 125.9 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 84.1 ms ×2 Scene/streetFurniture/osmSignals/Mesh [MeshBasicNodeMaterial]
- 49.3 ms ×1 Scene/storefronts/storefrontSigns [MeshStandardNodeMaterial]
- 45.3 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 38.4 ms ×1 Scene/parks/Group/Mesh [MeshStandardNodeMaterial]

Worst main-thread task: 3157.5 ms at t=4.7 s. By src/ owner:
- 3066.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 9.8 ms compactPieces @ src/physics/Physics.ts:29
- 8.7 ms (anonymous) @ src/main.ts:1325
- 3.3 ms vert @ src/physics/Physics.ts:36
- 2.2 ms compact @ src/physics/Physics.ts:103
- 1.1 ms frame @ src/ui/LoadingSkyline.ts:81
- 1.1 ms poll @ src/input/Input.ts:184
- 1.1 ms update @ src/physics/Physics.ts:92

All long tasks (> 50 ms), CPU samples by src/ owner:
- 5200.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 87.2 ms (anonymous) @ src/physics/Physics.ts:184
- 80.7 ms update @ src/physics/Physics.ts:92
- 75.2 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 61 ms wideOf @ src/sim/traffic.ts:475
- 32.7 ms compactPieces @ src/physics/Physics.ts:29
- 30.5 ms vert @ src/physics/Physics.ts:36
- 25.1 ms create @ src/physics/Physics.ts:55
- 21.8 ms walk @ src/sim/peds.ts:900
- 18.5 ms frame @ src/ui/LoadingSkyline.ts:81
- 14.2 ms createRenderer @ src/engine/renderer.ts:6
- 14.2 ms (anonymous) @ src/main.ts:1325

by leaf:
- 3953.4 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 142.8 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 111.2 ms get @ node_modules/three/build/three.webgpu.js:34710
- 87.2 ms build @ node_modules/three/build/three.tsl.js:1851
- 87.2 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 71.9 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 61 ms wideOf @ src/sim/traffic.ts:475
- 59.9 ms wasm-function[96] @ 00bc1dde

Long animation frames, script time:
- 6349.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 273.8 ms (anon) @ src/world/World.ts:146 [event-listener]
- 149.7 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 132.7 ms (anon) @ src/main.ts:154 [resolve-promise]
- 124 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]
- 82.6 ms (anon) http://localhost:41341/assets/main-CMhSh0PX.js:0

## intro

Loop sections (mean ms/frame): render submit 1014.9 · sim 5.5 · traffic 4.7 · audio 4.3 · player+physics+gameplay 3.2 · traffic: car lights 2.2 · missions+companions+parked 1.8 · combat bodies+fx+crowd 1.4 · input+ui 0.5 · atmosphere+env 0.5

Draw calls p50 443 (max 7409), triangles p50 3.28 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=256.1 s · 131811.4 ms · cpu 115320.5 · render submit 115299.5, sim 9.4, audio 5.3
- t=123.0 s · 34248.6 ms · cpu 20156.5 · render submit 20134.8, audio 7.1, sim 6.2
- t=63.7 s · 14482.7 ms · cpu 10234.1 · render submit 10210.8, audio 10.6, sim 5.6
- t=14.8 s · 10799.6 ms · cpu 8823.5 · render submit 7737.5, traffic 587.1, traffic: car lights 327.8
- t=48.4 s · 6449.7 ms · cpu 2265.6 · render submit 2234, audio 15.2, sim 6.6
- t=257.8 s · 1733.2 ms · cpu 561.3 · render submit 409.2, sim 136.5, audio 8.2
- t=268.6 s · 1699.9 ms · cpu 344 · render submit 323.8, world streaming 6.8, traffic 5.9
- t=86.7 s · 2316.6 ms · cpu 257.2 · render submit 221.6, sim 20.9, traffic 5.6

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 15493 ms ×2 vehicle-warmup/vehicle:promenade/LOD/Group/Group/veh-morph [veh-shut-met-worn-shaped-cab-see-trimhigh]
- 7329.1 ms ×2 warmup/vehicle-warmup/vehicle:stakebed/LOD/Group/veh-morph [veh-wood-met-worn-shaped-cab-see-trimhigh]
- 7283.9 ms ×1 Scene/warmup/vehicle-warmup/vehicle:promenade/LOD/Mesh [veh-vinyl-flat-worn-shaped-cab-see-trimhigh]
- 7156.1 ms ×1 Scene/warmup/vehicle-warmup/vehicle:stakebed/LOD/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimhigh]
- 6420.5 ms ×1 vehicle-warmup/vehicle:hauler/LOD/Group/Group/Mesh [veh-gauge-flat-worn-shaped-cab-see-trimhigh]
- 6411 ms ×1 warmup/vehicle-warmup/vehicle:courier/LOD/Group/veh-morph [veh-glassF-flat-worn-shaped-trimhigh]
- 6218.8 ms ×1 Scene/warmup/vehicle-warmup/vehicle:courier/LOD/Mesh [veh-interior-flat-worn-shaped-trimhigh]
- 6187.7 ms ×4 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 4121.5 ms ×2 Scene/world/chunk_-4_-4/lod1 [MeshStandardNodeMaterial]
- 3992.9 ms ×1 Scene/crowd/character:ped:4005930609/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 115321.9 ms at t=124.4 s. By src/ owner:
- 106415.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms (no src/ frame) getNodeType @ node_modules/three/build/three.tsl.js:1567
- 2.2 ms query @ src/sim/network.ts:150
- 2.2 ms walk @ src/sim/peds.ts:900
- 2.2 ms (no src/ frame) getClosestSubBuild @ node_modules/three/build/three.webgpu.js:15884
- 2.2 ms (no src/ frame) getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 2.2 ms (no src/ frame) analyze @ node_modules/three/build/three.tsl.js:1729
- 2.2 ms (no src/ frame) getNodeProperties @ node_modules/three/build/three.webgpu.js:14646

All long tasks (> 50 ms), CPU samples by src/ owner:
- 145922.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 578.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 344.4 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:78
- 231.1 ms make @ src/vehicles/gen/builder.ts:386
- 225.6 ms evaluate @ src/characters/body/BodyModel.ts:103
- 206 ms taubin @ src/characters/build/garments.ts:49
- 192.9 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 167.9 ms fitMhSteps @ src/characters/build/garmentFit.ts:246
- 159.1 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 137.3 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 125.3 ms computeFields @ src/characters/build/fields.ts:29
- 123.2 ms build @ src/vehicles/gen/builder.ts:183

by leaf:
- 110894.4 ms getProgramParameter @ (native)
- 7130.8 ms build @ node_modules/three/build/three.tsl.js:1851
- 1856.3 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 1277.5 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 1143.4 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 972.3 ms texSubImage3D @ (native)
- 724.8 ms texSubImage2D @ (native)
- 692.1 ms getNodeType @ node_modules/three/build/three.tsl.js:1567

Long animation frames, script time:
- 162858.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 3005.7 ms (anon) :-1
- 1557.7 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 1024.7 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 765 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 589.8 ms (anon) @ src/interiors/runtime/surfaceTextures.ts:41 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 18.2 · sim 7.8 · audio 5.5 · player+physics+gameplay 2.9 · combat bodies+fx+crowd 1.9 · input+ui 1.3 · missions+companions+parked 0.7 · traffic 0.4 · atmosphere+env 0.3 · world streaming 0.3

Draw calls p50 543 (max 897), triangles p50 4.33 M

Worst main-thread task: 68.3 ms at t=0.0 s. By src/ owner:
- 19.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms lookAhead @ src/sim/traffic.ts:586
- 3.3 ms stepPeds @ src/sim/peds.ts:773
- 2.2 ms step @ src/sim/index.ts:241
- 2.2 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:564
- 2.2 ms promote @ src/audio/core/voices.ts:228
- 1.1 ms project @ src/main.ts:1070
- 1.1 ms draw @ src/ui/map/MiniMap.ts:163

All long tasks (> 50 ms), CPU samples by src/ owner:
- 57.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.5 ms stepPeds @ src/sim/peds.ts:773
- 4.4 ms lookAhead @ src/sim/traffic.ts:586
- 4.4 ms walk @ src/sim/peds.ts:900
- 4.4 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:564
- 4.4 ms filter @ src/audio/synth/live.ts:37
- 3.3 ms promote @ src/audio/core/voices.ts:228
- 2.2 ms stepVehicles @ src/sim/traffic.ts:1039
- 2.2 ms step @ src/sim/index.ts:241
- 2.2 ms worklet @ src/audio/synth/live.ts:41
- 2.2 ms fixedUpdate @ src/player/PlayerController.ts:75
- 2.2 ms gain @ src/audio/synth/live.ts:36

by leaf:
- 8.7 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 6.5 ms stepPeds @ src/sim/peds.ts:773
- 6.5 ms bufferSubData @ (native)
- 4.4 ms lookAhead @ src/sim/traffic.ts:586
- 4.4 ms walk @ src/sim/peds.ts:900
- 4.4 ms createBiquadFilter @ (native)
- 4.4 ms updateForRender @ node_modules/three/build/three.webgpu.js:6969
- 3.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:564

Long animation frames, script time:
- 315.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

