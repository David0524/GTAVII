# Perf run 9b065413 · high · webgl2

2026-12-10T14:36:21.419Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 42.3 | 85 | 54.5 / 1306.3 / 3390.3 / **3390.3** | 5 | 28 / 3399.5 | 48 / 4960.9 | 42 / 368.7 / 29.1 | 55.34→593.6 (593.6) | 66.6 / 4383.2 |
| intro | 433 | 126 | 100 / 647.6 / 11022.8 / **193419.2** | 23 | 123 / 193421.3 | 188 / 157777.8 | 507 / 8640.7 / 152.9 | 583.13→1177.39 (1356.24) | 1300 / 235740.6 |
| dialogue | 30.4 | 17 | 301.2 / 374.7 / 447.7 / **447.7** | 0 | 19 / 811.5 | 0 / 0 | 7 / 48.6 / 9.2 | 1163.18→1208.52 (1208.52) | 1833.3 / 2833.3 |
| walk | 30.9 | 19 | 306.3 / 344.1 / 347.7 / **347.7** | 0 | 20 / 881.9 | 1 / 5.7 | 6 / 42.5 / 10.1 | 1229.76→1243.27 (1251.18) | 1749.9 / 2566.5 |
| diner | 23.7 | 18 | 329.9 / 587.5 / 639.1 / **639.1** | 0 | 20 / 967.3 | 0 / 0 | 8 / 105.1 / 24.3 | 1251.09→1408.95 (1420.73) | 1333.3 / 3049.8 |
| corwin | 35.8 | 20 | 354 / 1173.4 / 1385.3 / **1385.3** | 2 | 23 / 1390.7 | 6 / 550.5 | 13 / 240.2 / 72.9 | 1429.85→1667.79 (1686.13) | 1750 / 3566.5 |
| car-enter | 25.6 | 10 | 666.1 / 3763.7 / 3763.7 / **3763.7** | 2 | 15 / 3767.8 | 6 / 329.4 | 40 / 893.1 / 56.8 | 1690.41→1297.9 (1753.86) | 2583.3 / 5433.1 |
| drive | 36 | 20 | 324.8 / 551.6 / 608.8 / **608.8** | 0 | 21 / 792.4 | 0 / 0 | 7 / 106.5 / 56.1 | 1326.37→1160.18 (1326.37) | 1866.6 / 2749.9 |
| crowd | 29.7 | 17 | 305.6 / 375.3 / 440.4 / **440.4** | 0 | 17 / 444.1 | 0 / 0 | 5 / 34.3 / 7.3 | 1147.88→1198.89 (1198.89) | 1849.8 / 2799.8 |

## boot

Loop sections (mean ms/frame): render submit 210.3 · player+physics+gameplay 21.4 · sim 9.5 · audio 6 · atmosphere+env 1.8 · missions+companions+parked 0.9 · input+ui 0.6 · world streaming 0.6 · interiors 0.2 · combat bodies+fx+crowd 0.2

Draw calls p50 166 (max 173), triangles p50 2.59 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=10.0 s · 3499.8 ms · cpu 3390.3 · render submit 3376.8, player+physics+gameplay 9.2, input+ui 2.5
- t=6.5 s · 4383.2 ms · cpu 2094.6 · render submit 1958.7, player+physics+gameplay 120, atmosphere+env 12.2
- t=12.9 s · 2916.5 ms · cpu 1306.3 · render submit 1090.1, player+physics+gameplay 215.3, input+ui 0.4
- t=31.2 s · 1166.6 ms · cpu 337.2 · render submit 158.1, sim 133.6, missions+companions+parked 24.2
- t=17.1 s · 1849.9 ms · cpu 166.7 · render submit 138.6, player+physics+gameplay 16.7, atmosphere+env 10.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1891.4 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 887.9 ms ×1 Scene/world/chunk##/Group/spill [MeshBasicNodeMaterial]
- 714.6 ms ×1 Shadow Map [ ID: 95 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 248.8 ms ×1 Shadow Map [ ID: 95 ]/world/chunk#_-1/Group/buildings [MeshStandardNodeMaterial]
- 234.6 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 172.2 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 146 ms ×3 Scene/streetFurniture/osmSignals/Mesh [MeshBasicNodeMaterial]
- 85.4 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 57.9 ms ×1 Scene/world/chunk_-1_-1/Group/ground [MeshStandardNodeMaterial]
- 53.9 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 3399.5 ms at t=6.6 s. By src/ owner:
- 3175.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.6 ms compactPieces @ src/physics/Physics.ts:29
- 4.5 ms vert @ src/physics/Physics.ts:36
- 3.4 ms (anonymous) @ src/main.ts:1403
- 1.1 ms frame @ src/ui/LoadingSkyline.ts:81
- 1.1 ms compact @ src/physics/Physics.ts:103
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms update @ src/world/World.ts:177

All long tasks (> 50 ms), CPU samples by src/ owner:
- 6309.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 183.2 ms (anonymous) @ src/physics/Physics.ts:184
- 126.2 ms wideOf @ src/sim/traffic.ts:476
- 124 ms update @ src/physics/Physics.ts:92
- 88.2 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 69.3 ms vert @ src/physics/Physics.ts:36
- 31.3 ms frame @ src/ui/LoadingSkyline.ts:81
- 30.2 ms create @ src/physics/Physics.ts:55
- 25.7 ms compactPieces @ src/physics/Physics.ts:29
- 23.5 ms createRenderer @ src/engine/renderer.ts:6
- 21.2 ms walk @ src/sim/peds.ts:928
- 20.1 ms step @ src/sim/index.ts:244

by leaf:
- 4526.1 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 197.7 ms get @ node_modules/three/build/three.webgpu.js:34710
- 189.9 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 147.4 ms wasm-function[96] @ 00bc1dde
- 126.2 ms wideOf @ src/sim/traffic.ts:476
- 125.1 ms build @ node_modules/three/build/three.tsl.js:1851
- 107.2 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 96.1 ms wasm-function[297] @ 00bc1dde

Long animation frames, script time:
- 8376.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 405.6 ms (anon) @ src/world/World.ts:146 [event-listener]
- 195.1 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 162.1 ms (anon) @ src/audio/core/runtime.ts:39 [resolve-promise]
- 160.3 ms (anon) @ src/main.ts:173 [resolve-promise]
- 152.7 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 1865.1 · traffic 8.3 · sim 7.5 · audio 6.8 · player+physics+gameplay 4.5 · traffic: car lights 2.7 · missions+companions+parked 1.7 · combat bodies+fx+crowd 1.6 · atmosphere+env 1.2 · input+ui 0.7

Draw calls p50 491 (max 12197), triangles p50 3.88 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=351.7 s · 235740.6 ms · cpu 193419.2 · render submit 193382.8, audio 16.8, sim 9.4
- t=18.9 s · 14416 ms · cpu 11022.8 · render submit 9632.4, traffic 939.6, traffic: car lights 322.5
- t=81.7 s · 15332.7 ms · cpu 10850.7 · render submit 10826.8, sim 10.7, audio 6.3
- t=65.3 s · 7666.3 ms · cpu 2542.3 · render submit 2522.4, audio 6.4, sim 5.5
- t=371.8 s · 2899.8 ms · cpu 1050.4 · render submit 1020.7, audio 14.9, atmosphere+env 9.2
- t=377.2 s · 3399.8 ms · cpu 814.4 · render submit 779, world streaming 11.6, traffic 8.1
- t=373.8 s · 1966.7 ms · cpu 647.6 · render submit 635.4, audio 6.3, combat bodies+fx+crowd 2.7
- t=428.9 s · 2616.5 ms · cpu 635.9 · render submit 524.4, player+physics+gameplay 43, missions+companions+parked 27.4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 22490.7 ms ×2 vehicle-warmup/vehicle:promenade/LOD/Group/Group/veh-morph [veh-shut-met-worn-shaped-cab-see-trimhigh]
- 11237.4 ms ×2 warmup/vehicle-warmup/vehicle:stakebed/LOD/Group/veh-morph [veh-wood-met-worn-shaped-cab-see-trimhigh]
- 10776.2 ms ×1 Scene/warmup/vehicle-warmup/vehicle:stakebed/LOD/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimhigh]
- 10021.6 ms ×1 Scene/warmup/vehicle-warmup/vehicle:promenade/LOD/Mesh [veh-vinyl-flat-worn-shaped-cab-see-trimhigh]
- 9362.8 ms ×1 warmup/vehicle-warmup/vehicle:courier/LOD/Group/veh-morph [veh-glassF-flat-worn-shaped-trimhigh]
- 8732.3 ms ×1 vehicle-warmup/vehicle:hauler/LOD/Group/Group/Mesh [veh-gauge-flat-worn-shaped-cab-see-trimhigh]
- 8491.1 ms ×1 Scene/warmup/vehicle-warmup/vehicle:courier/LOD/Mesh [veh-interior-flat-worn-shaped-trimhigh]
- 6745.8 ms ×4 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 4432.7 ms ×2 Scene/parks/Group/Mesh [MeshStandardNodeMaterial]
- 3953.8 ms ×1 Scene/crowd/character:ped:957058323/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 193421.3 ms at t=120.1 s. By src/ owner:
- 172384.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 7.8 ms promote @ src/audio/core/voices.ts:228
- 6.7 ms direct @ src/characters/render/skinLighting.ts:54
- 5.6 ms indirect @ src/characters/render/skinLighting.ts:43
- 5.6 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 3.4 ms filter @ src/audio/synth/live.ts:37
- 3.4 ms worklet @ src/audio/synth/live.ts:41
- 3.4 ms (no src/ frame) getNodeType @ node_modules/three/build/three.tsl.js:1567

All long tasks (> 50 ms), CPU samples by src/ owner:
- 206818.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 682.5 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 483.7 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:83
- 297.1 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 296 ms make @ src/vehicles/gen/builder.ts:386
- 253.6 ms taubin @ src/characters/build/garments.ts:49
- 214.5 ms evaluate @ src/characters/body/BodyModel.ts:103
- 204.4 ms (no src/ frame) getProgramParameter @ (native)
- 194.4 ms fitMhSteps @ src/characters/build/garmentFit.ts:246
- 175.4 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 165.3 ms computeFields @ src/characters/build/fields.ts:29
- 154.1 ms assemble @ src/characters/build/assemble.ts:49

by leaf:
- 145326.2 ms getProgramParameter @ (native)
- 8949.4 ms build @ node_modules/three/build/three.tsl.js:1851
- 2448.5 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 1968.2 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 1930.2 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 1684.4 ms bufferSubData @ (native)
- 1324.8 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 1099.1 ms get value @ node_modules/three/build/three.webgpu.js:11364

Long animation frames, script time:
- 239616.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 4161.4 ms (anon) :-1
- 2107.4 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 1215.7 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 1083 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 935.4 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 284.8 · sim 9.2 · audio 6.9 · player+physics+gameplay 3.4 · combat bodies+fx+crowd 2.2 · input+ui 1.5 · missions+companions+parked 0.9 · traffic 0.5 · world streaming 0.4 · interiors 0.4

Draw calls p50 7469 (max 12214), triangles p50 5.88 M

Worst main-thread task: 811.5 ms at t=30.4 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 3987.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 34.6 ms cavitySteps @ src/vehicles/gen/cavity.ts:34
- 25.7 ms walk @ src/sim/peds.ts:928
- 23.5 ms pump @ src/vehicles/gen/cavity.ts:160
- 17.9 ms stepPeds @ src/sim/peds.ts:800
- 14.5 ms filter @ src/audio/synth/live.ts:37
- 11.2 ms step @ src/sim/index.ts:244
- 11.2 ms promote @ src/audio/core/voices.ts:228
- 8.9 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 7.8 ms update @ src/physics/Physics.ts:92
- 7.8 ms (anonymous) @ src/main.ts:1403
- 7.8 ms gain @ src/audio/synth/live.ts:36

by leaf:
- 435.6 ms bufferSubData @ (native)
- 374.2 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 353 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 329.5 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 159.7 ms updateNode @ node_modules/three/build/three.webgpu.js:16571
- 135.2 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366
- 115.1 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 111.7 ms addUniformUpdateRange @ node_modules/three/build/three.webgpu.js:26875

Long animation frames, script time:
- 4822.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 169.8 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 272.2 · sim 9.5 · audio 8.9 · player+physics+gameplay 4.8 · combat bodies+fx+crowd 3.1 · input+ui 1.9 · missions+companions+parked 0.8 · atmosphere+env 0.4 · world streaming 0.4 · traffic 0.4

Draw calls p50 7539 (max 12351), triangles p50 5.94 M

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 5.7 ms ×1 Scene/groundItems/item:flower_stand.bunch_of_daisies/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 881.9 ms at t=30.9 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 4590.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 34.6 ms walk @ src/sim/peds.ts:928
- 29 ms filter @ src/audio/synth/live.ts:37
- 25.7 ms stepPeds @ src/sim/peds.ts:800
- 24.6 ms promote @ src/audio/core/voices.ts:228
- 22.3 ms gain @ src/audio/synth/live.ts:36
- 13.4 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 11.2 ms worklet @ src/audio/synth/live.ts:41
- 10.1 ms step @ src/sim/index.ts:244
- 8.9 ms dispose @ src/audio/synth/live.ts:44
- 7.8 ms stepVehicles @ src/sim/traffic.ts:1040
- 7.8 ms (anonymous) @ src/sim/traffic.ts:699

by leaf:
- 491.5 ms bufferSubData @ (native)
- 444.6 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 383.1 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 327.3 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 179.8 ms updateNode @ node_modules/three/build/three.webgpu.js:16571
- 163.1 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366
- 154.1 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 150.8 ms updateByType @ node_modules/three/build/three.webgpu.js:27090

Long animation frames, script time:
- 5905.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 35 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 341.2 · sim 11.3 · player+physics+gameplay 9.8 · audio 9.1 · combat bodies+fx+crowd 4.2 · input+ui 3.5 · atmosphere+env 2.2 · interiors 1.6 · missions+companions+parked 1.3 · world streaming 0.5

Draw calls p50 7414 (max 7434), triangles p50 5.36 M

Worst main-thread task: 967.3 ms at t=23.7 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 4656.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 101.6 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 45.8 ms stepVehicles @ src/sim/traffic.ts:1040
- 24.6 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:286
- 23.5 ms promote @ src/audio/core/voices.ts:228
- 22.3 ms update @ src/physics/Physics.ts:92
- 20.1 ms walk @ src/sim/peds.ts:928
- 20.1 ms filter @ src/audio/synth/live.ts:37
- 17.9 ms toGeometry @ src/characters/render/meshes.ts:6
- 16.8 ms stepPeds @ src/sim/peds.ts:800
- 14.5 ms step @ src/sim/index.ts:244
- 13.4 ms (anonymous) @ src/interiors/runtime/Interiors.ts:686

by leaf:
- 595.4 ms bufferSubData @ (native)
- 422.2 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 341.8 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 325 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 173.1 ms updateNode @ node_modules/three/build/three.webgpu.js:16571
- 159.7 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366
- 144.1 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 140.7 ms updateByType @ node_modules/three/build/three.webgpu.js:27090

Long animation frames, script time:
- 7011.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 265.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 41.2 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 33 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 11.8 ms (anon) @ src/characters/heads/rocketbox.ts:141 [resolve-promise]

## corwin

Loop sections (mean ms/frame): render submit 392.8 · player+physics+gameplay 16.9 · sim 14.8 · missions+companions+parked 10.8 · audio 10.7 · combat bodies+fx+crowd 6.7 · interiors 3.3 · input+ui 2.3 · world streaming 1.4 · traffic 0.7

Draw calls p50 7452 (max 7492), triangles p50 5.53 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=13.8 s · 3566.5 ms · cpu 1385.3 · render submit 1352.2, player+physics+gameplay 11, audio 8.8
- t=4.9 s · 3483.1 ms · cpu 1173.4 · render submit 751.1, missions+companions+parked 182.7, sim 76.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 472.2 ms ×1 Scene/crowd/character:ped:454619624/SkinnedMesh [MeshSSSNodeMaterial]
- 50.6 ms ×1 Scene/crowd/character:ped:1460458136/SkinnedMesh [MeshSSSNodeMaterial]
- 12.2 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:1460458136/SkinnedMesh [MeshSSSNodeMaterial]
- 5.3 ms ×1 interiors/interior_b3665/cell_floor0/Group/Group/Mesh [fern#|volume]
- 5.3 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:454619624/SkinnedMesh [MeshSSSNodeMaterial]
- 4.9 ms ×1 interiors/interior_b1385u4/cell_shop/Group/Group/Mesh [fern#|volume]

Worst main-thread task: 1390.7 ms at t=10.4 s. By src/ owner:
- 1072.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.4 ms gain @ src/audio/synth/live.ts:36
- 3.4 ms direct @ src/characters/render/skinLighting.ts:54
- 1.1 ms (anonymous) @ src/ui/Prompts.ts:73
- 1.1 ms (anonymous) @ src/physics/Physics.ts:184
- 1.1 ms prepareNext @ src/engine/Driving.ts:120
- 1.1 ms pos @ src/gameplay/index.ts:1129
- 1.1 ms now$1 @ src/gameplay/index.ts:4137

All long tasks (> 50 ms), CPU samples by src/ owner:
- 5761.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 90.5 ms (anonymous) @ src/physics/Physics.ts:184
- 31.3 ms filter @ src/audio/synth/live.ts:37
- 30.2 ms promote @ src/audio/core/voices.ts:228
- 24.6 ms update @ src/physics/Physics.ts:92
- 24.6 ms walk @ src/sim/peds.ts:928
- 19 ms stepVehicles @ src/sim/traffic.ts:1040
- 19 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 13.4 ms stepPeds @ src/sim/peds.ts:800
- 12.3 ms push @ src/vehicles/traffic.ts:26
- 11.2 ms fixedUpdate @ src/player/PlayerController.ts:75
- 11.2 ms query @ src/sim/network.ts:175

by leaf:
- 780.8 ms bufferSubData @ (native)
- 446.8 ms getProgramParameter @ (native)
- 443.4 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 370.8 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 360.8 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 173.1 ms addUniformUpdateRange @ node_modules/three/build/three.webgpu.js:26875
- 165.3 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366
- 164.2 ms updateNode @ node_modules/three/build/three.webgpu.js:16571

Long animation frames, script time:
- 9502.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 291.2 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 131.5 ms (anon) @ src/world/World.ts:146 [event-listener]
- 106.4 ms (anon) @ src/characters/heads/rocketbox.ts:141 [resolve-promise]
- 20.1 ms (anon) :-1
- 15.1 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 1139 · player+physics+gameplay 32.8 · audio 14.8 · sim 14.4 · atmosphere+env 9.1 · combat bodies+fx+crowd 5.1 · input+ui 2.6 · world streaming 1.6 · missions+companions+parked 1.1 · traffic 1

Draw calls p50 7572 (max 12342), triangles p50 5.47 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=18.6 s · 5399.7 ms · cpu 3763.7 · render submit 3684, audio 27.2, player+physics+gameplay 25.4
- t=25.6 s · 5433.1 ms · cpu 3472.9 · render submit 3395.2, player+physics+gameplay 28.3, input+ui 15.6

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 217.3 ms ×1 Scene/crowd/character:ped:221856997/SkinnedMesh [MeshSSSNodeMaterial]
- 46.4 ms ×1 Scene/crowd/character:ped:2396355238/SkinnedMesh [MeshSSSNodeMaterial]
- 39.2 ms ×1 Scene/crowd/character:ped:205307898/SkinnedMesh [MeshSSSNodeMaterial]
- 13.4 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:205307898/SkinnedMesh [MeshSSSNodeMaterial]
- 6.8 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:221856997/SkinnedMesh [MeshSSSNodeMaterial]
- 6.3 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:2396355238/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 3767.8 ms at t=13.4 s. By src/ owner:
- 2576.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.5 ms filter @ src/audio/synth/live.ts:37
- 3.4 ms (anonymous) @ src/physics/Physics.ts:184
- 3.4 ms update @ src/physics/Physics.ts:92
- 3.4 ms sampleContacts @ src/vehicles/physics.ts:338
- 2.2 ms vert @ src/physics/Physics.ts:36
- 2.2 ms fixed @ src/engine/Driving.ts:193
- 2.2 ms update @ src/vehicles/Vehicle.ts:998

All long tasks (> 50 ms), CPU samples by src/ owner:
- 5316.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 88.2 ms (anonymous) @ src/physics/Physics.ts:184
- 48 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:83
- 39.1 ms build @ src/vehicles/gen/builder.ts:183
- 36.9 ms make @ src/vehicles/gen/builder.ts:386
- 26.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 15.6 ms promote @ src/audio/core/voices.ts:228
- 13.4 ms dentCopy @ src/vehicles/Vehicle.ts:158
- 12.3 ms update @ src/physics/Physics.ts:92
- 12.3 ms walk @ src/sim/peds.ts:928
- 12.3 ms filter @ src/audio/synth/live.ts:37
- 12.3 ms gain @ src/audio/synth/live.ts:36

by leaf:
- 464.7 ms build @ node_modules/three/build/three.tsl.js:1851
- 393.2 ms bufferSubData @ (native)
- 287.1 ms bindBufferBase @ (native)
- 204.4 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 178.7 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 150.8 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 117.3 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 107.2 ms analyze @ node_modules/three/build/three.tsl.js:1729

Long animation frames, script time:
- 5002.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 145.7 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 300.2 · player+physics+gameplay 19.6 · sim 10.9 · audio 6.1 · interiors 3.6 · combat bodies+fx+crowd 1.7 · input+ui 0.9 · traffic 0.7 · missions+companions+parked 0.6 · atmosphere+env 0.4

Draw calls p50 7588 (max 12463), triangles p50 5.49 M

Worst main-thread task: 792.4 ms at t=36.0 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 5063.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 34.6 ms (anonymous) @ src/physics/Physics.ts:184
- 24.6 ms filter @ src/audio/synth/live.ts:37
- 21.2 ms update @ src/physics/Physics.ts:92
- 15.6 ms walk @ src/sim/peds.ts:928
- 15.6 ms promote @ src/audio/core/voices.ts:228
- 12.3 ms vert @ src/physics/Physics.ts:36
- 12.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 11.2 ms gain @ src/audio/synth/live.ts:36
- 10.1 ms worklet @ src/audio/synth/live.ts:41
- 10.1 ms step @ src/vehicles/physics.ts:143
- 10.1 ms stepVehicles @ src/sim/traffic.ts:1040

by leaf:
- 598.7 ms bufferSubData @ (native)
- 446.8 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 380.9 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 337.3 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 189.9 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366
- 170.9 ms addUniformUpdateRange @ node_modules/three/build/three.webgpu.js:26875
- 159.7 ms updateNode @ node_modules/three/build/three.webgpu.js:16571
- 138.5 ms updateByType @ node_modules/three/build/three.webgpu.js:27090

Long animation frames, script time:
- 14098.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 99.8 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 39 ms (anon) @ src/vehicles/assets.ts:208 [event-listener]
- 21 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 11.9 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 10.8 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]

## crowd

Loop sections (mean ms/frame): render submit 294.1 · audio 7 · sim 6.3 · player+physics+gameplay 4.1 · input+ui 1.3 · combat bodies+fx+crowd 1.1 · missions+companions+parked 0.9 · interiors 0.5 · traffic 0.4 · atmosphere+env 0.2

Draw calls p50 7590 (max 12474), triangles p50 5.48 M

Worst main-thread task: 444.1 ms at t=20.1 s. By src/ owner:
- 361.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.5 ms loadFamily @ src/audio/assets/bank.ts:87
- 2.2 ms walk @ src/sim/peds.ts:928
- 2.2 ms promote @ src/audio/core/voices.ts:228
- 2.2 ms update @ src/audio/core/voices.ts:175
- 1.1 ms adoptFirst @ src/input/Gamepad.ts:59
- 1.1 ms step @ src/vehicles/physics.ts:143
- 1.1 ms (anonymous) @ src/vehicles/physics.ts:246

All long tasks (> 50 ms), CPU samples by src/ owner:
- 4319.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 19 ms update @ src/physics/Physics.ts:92
- 19 ms promote @ src/audio/core/voices.ts:228
- 15.6 ms filter @ src/audio/synth/live.ts:37
- 12.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 11.2 ms walk @ src/sim/peds.ts:928
- 10.1 ms step @ src/sim/index.ts:244
- 7.8 ms stepVehicles @ src/sim/traffic.ts:1040
- 6.7 ms project @ src/main.ts:1148
- 5.6 ms dispose @ src/audio/synth/live.ts:44
- 5.6 ms stepPeds @ src/sim/peds.ts:800
- 4.5 ms updateFrame @ src/gameplay/index.ts:2335

by leaf:
- 485.9 ms bufferSubData @ (native)
- 403.2 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 374.2 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 303.8 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 181 ms updateNode @ node_modules/three/build/three.webgpu.js:16571
- 169.8 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366
- 157.5 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 146.3 ms addUniformUpdateRange @ node_modules/three/build/three.webgpu.js:26875

Long animation frames, script time:
- 5140 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 44.8 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]

