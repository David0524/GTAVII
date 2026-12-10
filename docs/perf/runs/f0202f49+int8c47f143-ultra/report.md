# Perf run f0202f49+int8c47f143 · ultra · webgl2

2026-12-10T09:36:42.452Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 198.9 | 84 | 79.6 / 6895.7 / 100209.2 / **100209.2** | 9 | 29 / 100211.6 | 227 / 88639.5 | 418 / 5544.5 / 44.7 | 120.09→976.58 (1249.51) | 33.4 / 122578.3 |
| diner | 31.7 | 25 | 72.5 / 353.5 / 4356.4 / **4356.4** | 3 | 28 / 4358.2 | 14 / 2710.9 | 63 / 396.5 / 43.4 | 1019.41→1021.95 (1218.04) | 816.6 / 10866.3 |
| corwin | 43 | 23 | 169.6 / 416 / 6491.7 / **6491.7** | 1 | 31 / 6494.5 | 5 / 3586.9 | 41 / 509.4 / 78.9 | 1071.97→1313.92 (1357.95) | 1366.6 / 12516.1 |

## boot

Loop sections (mean ms/frame): render submit 3978.4 · sim 29.8 · player+physics+gameplay 20.5 · traffic 13.1 · traffic: car lights 11.7 · missions+companions+parked 5.3 · input+ui 3.3 · atmosphere+env 1.5 · audio 0.6 · interiors 0.4

Draw calls p50 276 (max 7308), triangles p50 2.93 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=182.1 s · 122578.3 ms · cpu 100209.2 · render submit 100180.3, sim 9.4, traffic 7.9
- t=196.2 s · 11816.2 ms · cpu 9749.7 · render submit 9677.5, player+physics+gameplay 39.8, input+ui 10.6
- t=47.6 s · 12099.5 ms · cpu 6895.7 · render submit 5951.9, traffic 421.2, traffic: car lights 383.9
- t=59.5 s · 11916.3 ms · cpu 6316.7 · render submit 6299.9, player+physics+gameplay 8.7, sim 5.5
- t=12.5 s · 5983.1 ms · cpu 3609.6 · render submit 3479.5, player+physics+gameplay 70.8, input+ui 38.6
- t=6.6 s · 4933 ms · cpu 2400.2 · render submit 1962.8, sim 275, player+physics+gameplay 105
- t=21.5 s · 4333.1 ms · cpu 2377.9 · render submit 2348, sim 17.1, player+physics+gameplay 6
- t=183.5 s · 1400 ms · cpu 499.9 · render submit 226.3, sim 223.2, player+physics+gameplay 42.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 10482.9 ms ×2 vehicle-warmup/vehicle:promenade/LOD/Group/Group/veh-morph [veh-shut-met-worn-shaped-cab-see-trimultra]
- 6293.4 ms ×3 Scene/world/chunk_-5_-5/lod1 [MeshStandardNodeMaterial]
- 5342.6 ms ×2 warmup/vehicle-warmup/vehicle:stakebed/LOD/Group/veh-morph [veh-wood-met-worn-shaped-cab-see-trimultra]
- 4654 ms ×1 Scene/warmup/vehicle-warmup/vehicle:promenade/LOD/Mesh [veh-vinyl-flat-worn-shaped-cab-see-trimultra]
- 4533 ms ×1 warmup/vehicle-warmup/vehicle:courier/LOD/Group/veh-morph [veh-glassF-flat-worn-shaped-trimultra]
- 4216.5 ms ×1 Scene/warmup/vehicle-warmup/vehicle:stakebed/LOD/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimultra]
- 4171.1 ms ×1 Scene/warmup/vehicle-warmup/vehicle:courier/LOD/Mesh [veh-interior-flat-worn-shaped-trimultra]
- 3481 ms ×5 Scene/Mesh [MeshBasicNodeMaterial]
- 3264.4 ms ×1 vehicle-warmup/vehicle:hauler/LOD/Group/Group/Mesh [veh-gauge-flat-worn-shaped-cab-see-trimultra]
- 2642.9 ms ×3 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]

Worst main-thread task: 100211.6 ms at t=61.6 s. By src/ owner:
- 92825.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.5 ms (anonymous) @ src/physics/Physics.ts:184
- 5.5 ms walk @ src/sim/peds.ts:900
- 4.4 ms (no src/ frame) build @ node_modules/three/build/three.tsl.js:1851
- 4.4 ms (no src/ frame) getNodeType @ node_modules/three/build/three.tsl.js:1567
- 3.3 ms (no src/ frame) getHash @ node_modules/three/build/three.tsl.js:1488
- 3.3 ms vertexBufferCount @ src/render/vertexBuffers.ts:19
- 1.1 ms setVehicleEnvironmentIntensity @ src/vehicles/gen/materials.ts:345

All long tasks (> 50 ms), CPU samples by src/ owner:
- 122238.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 178.2 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 146.5 ms make @ src/vehicles/gen/builder.ts:386
- 145.4 ms (anonymous) @ src/physics/Physics.ts:184
- 125.7 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 112.6 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 98.4 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 95.1 ms update @ src/physics/Physics.ts:92
- 92.9 ms walk @ src/sim/peds.ts:900
- 72.1 ms build @ src/vehicles/gen/builder.ts:183
- 61.2 ms vert @ src/physics/Physics.ts:36
- 51.4 ms generate @ src/vehicles/gen/body.ts:66

by leaf:
- 85995.1 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 7475 ms build @ node_modules/three/build/three.tsl.js:1851
- 1959.7 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 1495.2 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 1208.9 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 905 ms getNodeType @ node_modules/three/build/three.tsl.js:1567
- 769.5 ms getNodeFromHash @ node_modules/three/build/three.webgpu.js:13471
- 650.3 ms build @ node_modules/three/build/three.tsl.js:12842

Long animation frames, script time:
- 134125.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 2046.6 ms (anon) @ src/vehicles/index.ts:168 [resolve-promise]
- 827 ms (anon) @ src/interiors/runtime/surfaceTextures.ts:41 [resolve-promise]
- 316.6 ms (anon) @ src/world/World.ts:146 [event-listener]
- 230.3 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 167.3 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]

## diner

Loop sections (mean ms/frame): render submit 213.1 · audio 14.6 · player+physics+gameplay 14.3 · sim 13.4 · input+ui 3.4 · interiors 1.6 · atmosphere+env 1.1 · missions+companions+parked 1 · traffic 0.7 · traffic: car lights 0.4

Draw calls p50 412 (max 499), triangles p50 3.33 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=29.5 s · 10866.3 ms · cpu 4356.4 · render submit 4269.3, input+ui 45.4, sim 15.3
- t=3.8 s · 1250 ms · cpu 353.5 · render submit 273.1, audio 27.7, sim 21.6
- t=1.8 s · 933.3 ms · cpu 218.5 · render submit 138.4, audio 42.5, player+physics+gameplay 17.4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 671.6 ms ×1 Shadow Map [ ID: 109 ]/warmup/character:char.teddy_arce:12/garment.mh_teddy_shirtsleeves [MeshPhysicalNodeMaterial]
- 522 ms ×1 Scene/warmup/character:char.teddy_arce:12/garment.mh_teddy_shirtsleeves [MeshPhysicalNodeMaterial]
- 519.1 ms ×1 Scene/warmup/character:ped:11/SkinnedMesh [MeshSSSNodeMaterial]
- 294.4 ms ×1 Scene/warmup/character:char.teddy_arce:12/SkinnedMesh [MeshSSSNodeMaterial]
- 285.5 ms ×1 Scene/warmup/character:char.delphine_moore:13/garment.mh_delphine_dress [MeshPhysicalNodeMaterial]
- 237.2 ms ×1 Shadow Map [ ID: 109 ]/warmup/character:char.delphine_moore:13/SkinnedMesh [MeshSSSNodeMaterial]
- 62.4 ms ×1 Scene/warmup/character:char.delphine_moore:13/SkinnedMesh [MeshPhysicalNodeMaterial]
- 34.1 ms ×1 Scene/warmup/character:char.delphine_moore:13/SkinnedMesh [MeshSSSNodeMaterial]
- 33.1 ms ×1 Scene/warmup/character:ped:14/SkinnedMesh [MeshSSSNodeMaterial]
- 17 ms ×1 Shadow Map [ ID: 109 ]/warmup/character:char.delphine_moore:13/garment.mh_delphine_dress [MeshPhysicalNodeMaterial]

Worst main-thread task: 4358.2 ms at t=18.6 s. By src/ owner:
- 4156.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms updateEyeLight @ src/characters/heads/rocketbox.ts:589
- 3.3 ms direct @ src/characters/render/hairLighting.ts:32
- 3.3 ms direct @ src/characters/render/skinLighting.ts:54
- 2.2 ms armFree @ src/camera/ThirdPersonCamera.ts:275
- 2.2 ms setup @ src/characters/render/skinLighting.ts:116
- 1.1 ms fixedUpdate @ src/player/PlayerController.ts:75
- 1.1 ms canEnter @ src/sim/traffic.ts:495

All long tasks (> 50 ms), CPU samples by src/ owner:
- 4919.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 159.6 ms taubin @ src/characters/build/garments.ts:49
- 103.8 ms assemble @ src/characters/build/assemble.ts:45
- 86.3 ms computeFields @ src/characters/build/fields.ts:29
- 75.4 ms vert @ src/physics/Physics.ts:36
- 70 ms fitMh @ src/characters/build/garmentFit.ts:242
- 67.8 ms evaluate @ src/characters/body/BodyModel.ts:103
- 66.7 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 55.7 ms torsoRadius @ src/characters/build/garments.ts:462
- 47 ms headMesh @ src/characters/heads/rocketbox.ts:474
- 47 ms scalpHairMesh @ src/characters/heads/scalpHair.ts:32
- 45.9 ms walk @ src/sim/peds.ts:900

by leaf:
- 2651.6 ms getProgramParameter @ (native)
- 1048.2 ms texSubImage2D @ (native)
- 159.6 ms taubin @ src/characters/build/garments.ts:49
- 139.9 ms build @ node_modules/three/build/three.tsl.js:1851
- 103.8 ms assemble @ src/characters/build/assemble.ts:45
- 86.3 ms computeFields @ src/characters/build/fields.ts:29
- 75.4 ms vert @ src/physics/Physics.ts:36
- 70 ms fitMh @ src/characters/build/garmentFit.ts:242

Long animation frames, script time:
- 2754.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1362 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 147.7 ms (anon) @ src/interiors/runtime/Interiors.ts:92 [event-listener]
- 93.4 ms (anon) @ src/audio/assets/bank.ts:70 [event-listener]
- 7.5 ms (anon) @ src/audio/assets/bank.ts:96 [resolve-promise]
- 5.7 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]

## corwin

Loop sections (mean ms/frame): render submit 364.9 · audio 18.5 · sim 17.8 · player+physics+gameplay 15.5 · combat bodies+fx+crowd 10.5 · input+ui 7.5 · interiors 3.4 · missions+companions+parked 2.8 · traffic: car lights 1.7 · atmosphere+env 0.9

Draw calls p50 530 (max 562), triangles p50 4.03 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=13.7 s · 12516.1 ms · cpu 6491.7 · render submit 6234.2, sim 59.5, audio 54

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3514.1 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 36.2 ms ×1 Scene/crowd/character:ped:1129607583/SkinnedMesh [MeshSSSNodeMaterial]
- 26 ms ×1 Shadow Map [ ID: 109 ]/crowd/Mesh [MeshStandardNodeMaterial]
- 10.6 ms ×1 Shadow Map [ ID: 109 ]/crowd/character:ped:1129607583/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 6494.5 ms at t=1.2 s. By src/ owner:
- 4323.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 17.5 ms (anonymous) @ src/physics/Physics.ts:184
- 10.9 ms filter @ src/audio/synth/live.ts:37
- 5.5 ms update @ src/interiors/runtime/Interiors.ts:124
- 4.4 ms promote @ src/audio/core/voices.ts:228
- 3.3 ms spawnVehicles @ src/sim/traffic.ts:206
- 3.3 ms walk @ src/sim/peds.ts:900
- 3.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:562

All long tasks (> 50 ms), CPU samples by src/ owner:
- 5554.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 99.5 ms (anonymous) @ src/physics/Physics.ts:184
- 98.4 ms evaluate @ src/characters/body/BodyModel.ts:103
- 68.9 ms (anonymous) @ src/characters/heads/rocketbox.ts:351
- 60.1 ms (anonymous) @ src/characters/heads/rocketbox.ts:402
- 56.8 ms computeFields @ src/characters/build/fields.ts:29
- 47 ms assemble @ src/characters/build/assemble.ts:45
- 47 ms trouserTube @ src/characters/build/garments.ts:396
- 45.9 ms promote @ src/audio/core/voices.ts:228
- 42.6 ms filter @ src/audio/synth/live.ts:37
- 36.1 ms walk @ src/sim/peds.ts:900
- 36.1 ms fitMh @ src/characters/build/garmentFit.ts:242

by leaf:
- 2811.2 ms getProgramParameter @ (native)
- 1293 ms bufferData @ (native)
- 159.6 ms texSubImage2D @ (native)
- 101.6 ms bufferSubData @ (native)
- 98.4 ms evaluate @ src/characters/body/BodyModel.ts:103
- 78.7 ms wasm-function[96] @ 00bc1dde
- 68.9 ms (anonymous) @ src/characters/heads/rocketbox.ts:351
- 60.1 ms (anonymous) @ src/characters/heads/rocketbox.ts:402

Long animation frames, script time:
- 14540.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 2139.6 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 326.9 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 278.7 ms (anon) @ src/world/World.ts:146 [event-listener]
- 151.6 ms (anon) @ src/interiors/runtime/Interiors.ts:92 [event-listener]
- 133.3 ms (anon) :-1

