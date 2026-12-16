# Perf run d1afd3c7 · medium · webgl2

2026-12-16T11:17:36.283Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 26.3 | 81 | 65.3 / 1809.4 / 3543.8 / **3543.8** | 4 | 21 / 3552.7 | 48 / 4685.3 | 29 / 252.1 / 38.2 | 42.43→397.95 (397.95) | 16.7 / 4016.4 |
| intro | 382.9 | 155 | 52.8 / 319.6 / 1837.5 / **175615.9** | 35 | 106 / 175618.9 | 191 / 150646.7 | 411 / 5382.7 / 164.6 | 398.41→802.62 (989.45) | 849.8 / 211008.2 |
| dialogue | 27.2 | 26 | 55.4 / 286.4 / 299.2 / **299.2** | 7 | 18 / 669.9 | 0 / 0 | 10 / 111.4 / 47.7 | 814.26→737.77 (814.26) | 983.3 / 2199.9 |
| walk | 25.3 | 25 | 56.2 / 370.5 / 413.7 / **413.7** | 6 | 23 / 626.2 | 3 / 32.3 | 6 / 61.3 / 17.9 | 758.08→769.95 (782.5) | 966.6 / 2116.6 |
| diner | 20.7 | 27 | 59.9 / 414.5 / 452.8 / **452.8** | 8 | 17 / 603.9 | 7 / 165 | 7 / 88.8 / 36.7 | 779.73→748.79 (813.38) | 649.9 / 1433.4 |
| corwin | 20.7 | 22 | 71.7 / 356.8 / 979.9 / **979.9** | 6 | 21 / 982.7 | 1 / 4.6 | 10 / 141.9 / 39.1 | 756.83→839.29 (880.28) | 800.1 / 2316.6 |
| car-enter | 15.9 | 12 | 243.1 / 1330.1 / 1544.9 / **1544.9** | 2 | 16 / 1551 | 5 / 155.2 | 26 / 445 / 29.5 | 841.6→905.02 (966.35) | 1400 / 2616.5 |
| drive | 30.5 | 27 | 72.4 / 348.8 / 462.2 / **462.2** | 7 | 28 / 623.4 | 0 / 0 | 7 / 90.3 / 32.4 | 923.84→896.67 (972.31) | 1033.3 / 2116.5 |
| crowd | 24.7 | 23 | 54 / 322.4 / 363 / **363** | 5 | 15 / 370.2 | 0 / 0 | 6 / 46 / 11.2 | 887.18→918.5 (933.82) | 966.7 / 2133.2 |

## boot

Loop sections (mean ms/frame): render submit 381.7 · player+physics+gameplay 31.8 · sim 15.1 · atmosphere+env 2.2 · missions+companions+parked 1.5 · input+ui 0.9 · world streaming 0.3 · combat bodies+fx+crowd 0.2 · audio 0.2 · traffic 0.1

Draw calls p50 143 (max 144), triangles p50 2.43 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=10.1 s · 3633.2 ms · cpu 3543.8 · render submit 3496.8, player+physics+gameplay 42.5, input+ui 4
- t=6.5 s · 4016.4 ms · cpu 1809.4 · render submit 1655.1, player+physics+gameplay 137.2, atmosphere+env 12.1
- t=12.4 s · 2300 ms · cpu 1030 · render submit 814.2, player+physics+gameplay 214.2, input+ui 0.9
- t=21.9 s · 1033.2 ms · cpu 218.5 · sim 145.7, render submit 65.4, player+physics+gameplay 5.1

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1560.5 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 1110.2 ms ×1 Scene/world/chunk_-1_-1/Group/spill [MeshBasicNodeMaterial]
- 697.1 ms ×1 Shadow Map [ ID: 87 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 347.2 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 154.1 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 141.3 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 82.7 ms ×3 Scene/streetFurniture/osmSignals/Mesh [MeshBasicNodeMaterial]
- 68.1 ms ×1 Scene/streetLights/Mesh [MeshStandardNodeMaterial]
- 55.2 ms ×1 Scene/world/chunk_-1_-1/Group/ground [MeshStandardNodeMaterial]
- 50.6 ms ×1 Scene/storefronts/storefrontSigns [MeshStandardNodeMaterial]

Worst main-thread task: 3552.7 ms at t=6.6 s. By src/ owner:
- 3296.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 15.8 ms compactPieces @ src/physics/Physics.ts:29
- 14.7 ms vert @ src/physics/Physics.ts:36
- 6.8 ms (anonymous) @ src/main.ts:1430
- 1.1 ms (no src/ frame) (anonymous) @ (native)
- 1.1 ms compact @ src/physics/Physics.ts:103
- 1.1 ms (no src/ frame) compileAsync @ node_modules/three/build/three.webgpu.js:23251

All long tasks (> 50 ms), CPU samples by src/ owner:
- 5819.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 141.2 ms unpackGeometry @ src/vehicles/geoTransfer.ts:31
- 129.9 ms update @ src/physics/Physics.ts:92
- 127.7 ms (anonymous) @ src/physics/Physics.ts:184
- 98.3 ms wideOf @ src/sim/traffic.ts:476
- 53.1 ms vert @ src/physics/Physics.ts:36
- 40.7 ms frame @ src/ui/LoadingSkyline.ts:81
- 39.5 ms compactPieces @ src/physics/Physics.ts:29
- 32.8 ms createRenderer @ src/engine/renderer.ts:6
- 29.4 ms create @ src/physics/Physics.ts:55
- 28.2 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 27.1 ms (anonymous) @ src/main.ts:1430

by leaf:
- 4370.8 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 136.7 ms build @ node_modules/three/build/three.tsl.js:1851
- 110.7 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 99.4 ms wasm-function[297] @ 00bc1dde
- 98.3 ms wideOf @ src/sim/traffic.ts:476
- 93.8 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 92.7 ms get @ node_modules/three/build/three.webgpu.js:34710
- 84.7 ms wasm-function[96] @ 00bc1dde

Long animation frames, script time:
- 7289.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 273.6 ms (anon) @ src/world/World.ts:146 [event-listener]
- 191.2 ms (anon) @ src/main.ts:174 [resolve-promise]
- 189.9 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]
- 189 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 171.3 ms (anon) @ src/world/StreetFurniture.ts:78 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 1297.6 · traffic 8.6 · sim 6.8 · audio 5.5 · player+physics+gameplay 5 · combat bodies+fx+crowd 2 · missions+companions+parked 1.7 · atmosphere+env 0.9 · input+ui 0.7 · world streaming 0.7

Draw calls p50 402 (max 14090), triangles p50 2.89 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=305.3 s · 211008.2 ms · cpu 175615.9 · render submit 175600.4, sim 6.2, audio 3.8
- t=67.9 s · 17316 ms · cpu 12151.3 · render submit 12122.4, audio 11, sim 7.5
- t=313.9 s · 3383.2 ms · cpu 1837.5 · render submit 1813.3, sim 11.7, audio 4.9
- t=12.9 s · 3516.5 ms · cpu 1653.4 · traffic 1177.2, render submit 378.7, missions+companions+parked 49.3
- t=328.9 s · 2899.9 ms · cpu 729.5 · render submit 690.4, traffic 19.3, world streaming 6.6
- t=307.3 s · 1983.2 ms · cpu 618.5 · render submit 503.1, combat bodies+fx+crowd 60.6, audio 37.7
- t=348.8 s · 1666.5 ms · cpu 576.1 · render submit 530.3, player+physics+gameplay 24.2, atmosphere+env 10.8
- t=308.9 s · 1650 ms · cpu 359.3 · render submit 335, sim 8.9, audio 4.5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 10075.8 ms ×1 warmup/vehicle-warmup/vehicle:hauler/LOD/Group/veh-morph [veh-paint-met-worn-shaped-cab-see-trimmedium]
- 10014.2 ms ×1 Scene/warmup/vehicle-warmup/vehicle:promenade/LOD/Mesh [veh-vinyl-flat-worn-shaped-cab-see-trimmedium]
- 9998.5 ms ×1 warmup/vehicle-warmup/vehicle:ladder/LOD/Group/veh-morph [veh-chrome-flat-worn-shaped-cab-see-trimmedium]
- 9937.3 ms ×1 vehicle-warmup/vehicle:hauler/LOD/Group/Group/veh-morph [veh-shut-met-worn-shaped-cab-see-trimmedium]
- 9818 ms ×1 Scene/warmup/vehicle-warmup/vehicle:ladder/LOD/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimmedium]
- 9593.3 ms ×2 vehicle-warmup/vehicle:hauler/LOD/Group/Group/veh-morph [veh-paint-met-worn-shaped-cab-see-trimmedium]
- 9356.5 ms ×1 vehicle:promenade/Object3D/Object3D/LOD/Group/Mesh [veh-whitewall-met-worn-shaped-cab-see-trimmedium]
- 9048 ms ×1 warmup/vehicle-warmup/vehicle:scoop/LOD/Group/Mesh [veh-interior-flat-worn-shaped-cab-see-trimmedium]
- 8705.6 ms ×1 warmup/vehicle-warmup/vehicle:courier/LOD/Group/Mesh [veh-glassF-flat-worn-shaped-trimmedium]
- 7738.8 ms ×1 Scene/warmup/vehicle-warmup/vehicle:courier/LOD/Mesh [veh-interior-flat-worn-shaped-trimmedium]

Worst main-thread task: 175618.9 ms at t=96.7 s. By src/ owner:
- 159827.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 7.9 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 4.5 ms (no src/ frame) getHash @ node_modules/three/build/three.tsl.js:1488
- 2.3 ms walk @ src/sim/peds.ts:928
- 2.3 ms stepPeds @ src/sim/peds.ts:800
- 2.3 ms direct @ src/characters/render/hairLighting.ts:32
- 2.3 ms direct @ src/characters/render/skinLighting.ts:54
- 1.1 ms setVisible @ src/ui/hud/GameHud.ts:170

All long tasks (> 50 ms), CPU samples by src/ owner:
- 181158.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 289.3 ms make @ src/vehicles/gen/builder.ts:386
- 284.8 ms fitMhSteps @ src/characters/build/garmentFit.ts:246
- 239.6 ms taubin @ src/characters/build/garments.ts:49
- 236.2 ms evaluate @ src/characters/body/BodyModel.ts:103
- 217 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 203.4 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 192.1 ms (no src/ frame) texSubImage2D @ (native)
- 185.3 ms assemble @ src/characters/build/assemble.ts:49
- 185.3 ms mergeByMaterial @ src/vehicles/staticCar.ts:153
- 178.5 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 172.9 ms computeFields @ src/characters/build/fields.ts:29

by leaf:
- 140707.6 ms getProgramParameter @ (native)
- 5855.7 ms build @ node_modules/three/build/three.tsl.js:1851
- 2402.4 ms texSubImage3D @ (native)
- 1566.2 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 1519.8 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 1091.6 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 733.4 ms bufferSubData @ (native)
- 724.3 ms getNodeType @ node_modules/three/build/three.tsl.js:1567

Long animation frames, script time:
- 205269.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 2457.4 ms (anon) :-1
- 2306.7 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 1442.6 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 812.1 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 773.9 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 84.4 · sim 10 · audio 5.3 · player+physics+gameplay 3.7 · input+ui 3.3 · combat bodies+fx+crowd 2.2 · missions+companions+parked 1.3 · traffic 0.7 · interiors 0.5 · atmosphere+env 0.4

Draw calls p50 493 (max 10607), triangles p50 3.47 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=4.5 s · 1516.6 ms · cpu 299.2 · render submit 266.6, sim 8.3, missions+companions+parked 7.3
- t=8.8 s · 1483.2 ms · cpu 286.4 · render submit 268, sim 8.6, audio 3.3
- t=13.1 s · 1450 ms · cpu 265.3 · render submit 247.6, sim 6.5, audio 3.1
- t=17.4 s · 1699.9 ms · cpu 263.3 · render submit 242.1, sim 4.7, audio 4.2
- t=-0.0 s · 2199.9 ms · cpu 262.5 · render submit 219.6, sim 13.2, audio 7.2
- t=26.1 s · 1599.9 ms · cpu 248.4 · render submit 226.8, sim 7.5, audio 4.6
- t=21.7 s · 1550 ms · cpu 246.4 · render submit 222, sim 8.4, player+physics+gameplay 5.7

Worst main-thread task: 669.9 ms at t=27.2 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1290.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 20.3 ms walk @ src/sim/peds.ts:928
- 14.7 ms filter @ src/audio/synth/live.ts:37
- 11.3 ms stepVehicles @ src/sim/traffic.ts:1040
- 10.2 ms promote @ src/audio/core/voices.ts:228
- 9 ms lookAhead @ src/sim/traffic.ts:587
- 9 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 9 ms stepPeds @ src/sim/peds.ts:800
- 7.9 ms fixedUpdate @ src/player/PlayerController.ts:75
- 6.8 ms project @ src/main.ts:1175
- 6.8 ms (anonymous) @ src/main.ts:1717
- 5.6 ms canEnter @ src/sim/traffic.ts:496

by leaf:
- 98.3 ms bufferSubData @ (native)
- 91.5 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 64.4 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 57.6 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 57.6 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 40.7 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366
- 39.5 ms updateNode @ node_modules/three/build/three.webgpu.js:16571
- 38.4 ms bindBufferBase @ (native)

Long animation frames, script time:
- 2698.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 105.4 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 50.8 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 22 ms (anon) @ src/world/World.ts:146 [event-listener]

## walk

Loop sections (mean ms/frame): render submit 91.3 · sim 10.7 · player+physics+gameplay 5.9 · audio 4.7 · combat bodies+fx+crowd 3.2 · input+ui 2.3 · missions+companions+parked 0.9 · traffic 0.7 · atmosphere+env 0.6 · interiors 0.5

Draw calls p50 581 (max 14209), triangles p50 3.62 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=24.0 s · 1383.2 ms · cpu 413.7 · render submit 390.1, sim 6.9, audio 5.7
- t=7.1 s · 1633.3 ms · cpu 370.5 · render submit 322.4, sim 13.8, player+physics+gameplay 8.9
- t=12.1 s · 2116.6 ms · cpu 369.1 · render submit 332.8, player+physics+gameplay 20.7, sim 5.9
- t=2.4 s · 1499.9 ms · cpu 298.5 · render submit 229.3, sim 42.1, player+physics+gameplay 7.7
- t=20.3 s · 1449.9 ms · cpu 252.7 · render submit 233, sim 6.8, player+physics+gameplay 4.2
- t=16.2 s · 1383.2 ms · cpu 246.3 · render submit 213, sim 14.3, audio 7.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 15 ms ×1 Scene/crowd/character:ped:2900652814/SkinnedMesh [MeshSSSNodeMaterial]
- 12 ms ×1 Shadow Map [ ID: 87 ]/crowd/character:ped:2900652814/SkinnedMesh [MeshSSSNodeMaterial]
- 5.3 ms ×1 Scene/groundItems/item:flower_stand.bunch_of_daisies/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 626.2 ms at t=25.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1771.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 30.5 ms walk @ src/sim/peds.ts:928
- 29.4 ms cavitySteps @ src/vehicles/gen/cavity.ts:34
- 26 ms stepPeds @ src/sim/peds.ts:800
- 26 ms pump @ src/vehicles/gen/cavity.ts:160
- 20.3 ms filter @ src/audio/synth/live.ts:37
- 14.7 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 11.3 ms project @ src/main.ts:1175
- 11.3 ms update @ src/physics/Physics.ts:92
- 10.2 ms (anonymous) @ src/main.ts:1717
- 10.2 ms fixedUpdate @ src/player/PlayerController.ts:75
- 9 ms promote @ src/audio/core/voices.ts:228

by leaf:
- 148 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 142.4 ms bufferSubData @ (native)
- 74.6 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 64.4 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 57.6 ms updateNode @ node_modules/three/build/three.webgpu.js:16571
- 56.5 ms bindBufferBase @ (native)
- 55.4 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 46.3 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366

Long animation frames, script time:
- 3144 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 95.4 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 14 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]

## diner

Loop sections (mean ms/frame): render submit 97.9 · sim 9.8 · player+physics+gameplay 7.9 · audio 7.5 · interiors 4.8 · input+ui 3.5 · combat bodies+fx+crowd 3.3 · missions+companions+parked 1 · traffic 0.7 · atmosphere+env 0.6

Draw calls p50 505 (max 10603), triangles p50 3.06 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=8.5 s · 1366.6 ms · cpu 452.8 · render submit 397, audio 28.7, sim 10.8
- t=3.7 s · 1266.6 ms · cpu 414.5 · render submit 344.6, sim 27.9, player+physics+gameplay 15.4
- t=5.7 s · 1050 ms · cpu 389.9 · interiors 89.7, render submit 74.8, input+ui 58.3
- t=14.4 s · 1083.3 ms · cpu 310 · render submit 283.6, audio 8.4, player+physics+gameplay 7.8
- t=20.2 s · 1433.4 ms · cpu 289.4 · render submit 274.7, sim 4.2, player+physics+gameplay 3.5
- t=11.6 s · 1283.3 ms · cpu 280.7 · render submit 264.8, audio 4.4, sim 4.3
- t=17.2 s · 1033.3 ms · cpu 272.6 · render submit 253.5, sim 7.4, player+physics+gameplay 4.9
- t=4.7 s · 1016.6 ms · cpu 199.8 · render submit 128.6, player+physics+gameplay 36.9, sim 13.4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 114.7 ms ×2 interiors/interior_interior.mad_telegraph/cell_interior.mad_telegraph/Group/Group/Mesh [CashRegister#_glass]
- 21.7 ms ×1 interiors/interior_interior.mad_telegraph/cell_interior.mad_telegraph/Group/Group/Mesh [CashRegister#]
- 15.5 ms ×1 Scene/crowd/character:ped:2216523333/SkinnedMesh [MeshSSSNodeMaterial]
- 8.1 ms ×2 interiors/interior_b3665/cell_floor0/Group/Group/Mesh [fern#|volume]
- 5 ms ×1 Shadow Map [ ID: 87 ]/crowd/character:ped:2216523333/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 603.9 ms at t=20.7 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1667.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 23.7 ms walk @ src/sim/peds.ts:928
- 21.5 ms update @ src/physics/Physics.ts:92
- 16.9 ms stepPeds @ src/sim/peds.ts:800
- 14.7 ms filter @ src/audio/synth/live.ts:37
- 12.4 ms step @ src/sim/index.ts:244
- 9 ms gain @ src/audio/synth/live.ts:36
- 9 ms vert @ src/physics/Physics.ts:36
- 7.9 ms update @ src/interiors/runtime/Interiors.ts:126
- 7.9 ms draw @ src/vehicles/traffic.ts:267
- 7.9 ms tickInterior @ src/interiors/runtime/Interiors.ts:544
- 5.6 ms fixedUpdate @ src/player/PlayerController.ts:75

by leaf:
- 140.1 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 137.9 ms bufferSubData @ (native)
- 84.7 ms getProgramParameter @ (native)
- 71.2 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 59.9 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 57.6 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 55.4 ms addUniformUpdateRange @ node_modules/three/build/three.webgpu.js:26875
- 46.3 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366

Long animation frames, script time:
- 3103.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 64.3 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 63 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 5.2 ms (anon) @ src/world/World.ts:146 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 104.2 · player+physics+gameplay 21.5 · sim 12.7 · missions+companions+parked 7.9 · audio 7.1 · interiors 3.3 · combat bodies+fx+crowd 2.8 · input+ui 2 · world streaming 1.5 · traffic 1.2

Draw calls p50 472 (max 10610), triangles p50 3.07 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=3.0 s · 2316.6 ms · cpu 979.9 · render submit 643.2, missions+companions+parked 132.2, sim 69.6
- t=18.5 s · 1649.9 ms · cpu 356.8 · render submit 332.4, player+physics+gameplay 9.5, audio 5.3
- t=7.1 s · 1433.3 ms · cpu 320.7 · render submit 271.4, player+physics+gameplay 27.5, audio 9.8
- t=10.8 s · 1416.5 ms · cpu 305.1 · render submit 273.3, player+physics+gameplay 11.8, audio 10.2
- t=14.7 s · 1449.9 ms · cpu 300.7 · render submit 271.6, player+physics+gameplay 7.9, sim 7.3
- t=7.9 s · 866.6 ms · cpu 241.8 · player+physics+gameplay 101.1, render submit 65, sim 21.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 4.6 ms ×1 Scene/vehicle-traffic/Mesh [veh-anon-map-tr-po-add]

Worst main-thread task: 982.7 ms at t=0.7 s. By src/ owner:
- 368.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 19.2 ms (anonymous) @ src/physics/Physics.ts:184
- 6.8 ms hyp @ src/sim/geom.ts:173
- 6.8 ms splitForInstancing @ src/vehicles/traffic.ts:21
- 6.8 ms draw @ src/vehicles/traffic.ts:267
- 5.6 ms walk @ src/sim/peds.ts:928
- 5.6 ms withWheels @ src/vehicles/traffic.ts:83
- 4.5 ms (anonymous) @ src/interiors/runtime/Interiors.ts:503

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1800.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 113 ms (anonymous) @ src/physics/Physics.ts:184
- 47.5 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 33.9 ms walk @ src/sim/peds.ts:928
- 20.3 ms promote @ src/audio/core/voices.ts:228
- 16.9 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 16.9 ms update @ src/physics/Physics.ts:92
- 16.9 ms draw @ src/vehicles/traffic.ts:267
- 16.9 ms filter @ src/audio/synth/live.ts:37
- 15.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 14.7 ms pullSpotOnAPath @ src/sim/traffic.ts:1006
- 13.6 ms stepPeds @ src/sim/peds.ts:800

by leaf:
- 151.4 ms bufferSubData @ (native)
- 150.3 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 87 ms wasm-function[96] @ 00bc1dde
- 74.6 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 74.6 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 73.4 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 57.6 ms addUniformUpdateRange @ node_modules/three/build/three.webgpu.js:26875
- 53.1 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366

Long animation frames, script time:
- 3923.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 143.4 ms (anon) @ src/world/World.ts:146 [event-listener]
- 75.1 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 36.3 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 22.2 ms (anon) @ src/characters/heads/rocketbox.ts:142 [resolve-promise]
- 14.5 ms (anon) :-1

## car-enter

Loop sections (mean ms/frame): render submit 344 · player+physics+gameplay 19.1 · sim 10.6 · audio 10 · combat bodies+fx+crowd 7.6 · missions+companions+parked 3.5 · input+ui 2.7 · interiors 2.3 · world streaming 1.9 · traffic 0.9

Draw calls p50 563 (max 10508), triangles p50 3.42 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=12.7 s · 2616.5 ms · cpu 1544.9 · render submit 1489.8, player+physics+gameplay 21.4, combat bodies+fx+crowd 13.8
- t=15.9 s · 2333.3 ms · cpu 1330.1 · render submit 1297.3, player+physics+gameplay 10.2, sim 7.5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 106.1 ms ×1 Scene/crowd/character:ped:2915967646/SkinnedMesh [MeshSSSNodeMaterial]
- 26 ms ×1 Scene/crowd/character:ped:558372436/SkinnedMesh [MeshSSSNodeMaterial]
- 9.4 ms ×1 Shadow Map [ ID: 87 ]/crowd/character:ped:558372436/SkinnedMesh [MeshSSSNodeMaterial]
- 8.7 ms ×1 Shadow Map [ ID: 87 ]/crowd/character:ped:2915967646/SkinnedMesh [MeshSSSNodeMaterial]
- 5 ms ×1 interiors/interior_b4914u13/cell_shop/Group/Group/Mesh [fern#|volume]

Worst main-thread task: 1551 ms at t=10.2 s. By src/ owner:
- 987.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.6 ms vert @ src/physics/Physics.ts:36
- 3.4 ms sampleContacts @ src/vehicles/physics.ts:338
- 3.4 ms update @ src/physics/Physics.ts:92
- 2.3 ms update @ src/engine/Driving.ts:205
- 2.3 ms update @ src/characters/Character.ts:700
- 2.3 ms walk @ src/sim/peds.ts:928
- 2.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1751.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 74.6 ms (anonymous) @ src/physics/Physics.ts:184
- 52 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 50.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 19.2 ms walk @ src/sim/peds.ts:928
- 13.6 ms update @ src/physics/Physics.ts:92
- 12.4 ms vert @ src/physics/Physics.ts:36
- 11.3 ms loadFamily @ src/audio/assets/bank.ts:87
- 11.3 ms dentCopy @ src/vehicles/Vehicle.ts:163
- 10.2 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 10.2 ms promote @ src/audio/core/voices.ts:228
- 7.9 ms vertexTriangles @ src/vehicles/gen/builder.ts:529

by leaf:
- 198.9 ms build @ node_modules/three/build/three.tsl.js:1851
- 129.9 ms getProgramParameter @ (native)
- 70.1 ms bufferSubData @ (native)
- 65.5 ms wasm-function[96] @ 00bc1dde
- 64.4 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 54.2 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 50.8 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 50.8 ms hash3 @ src/vehicles/gen/morphs.ts:8

Long animation frames, script time:
- 3429.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 224.1 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 45.5 ms (anon) @ src/world/World.ts:146 [event-listener]
- 35.8 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 9 ms (anon) :-1
- 6.8 ms (anon) @ src/audio/assets/bank.ts:70 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 98.6 · player+physics+gameplay 13.2 · sim 6.5 · audio 6 · combat bodies+fx+crowd 2.5 · missions+companions+parked 1.6 · input+ui 1.5 · interiors 1.3 · traffic 0.5 · atmosphere+env 0.4

Draw calls p50 554 (max 14227), triangles p50 3.24 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=5.2 s · 2116.5 ms · cpu 462.2 · render submit 414.7, player+physics+gameplay 19, combat bodies+fx+crowd 8.1
- t=28.4 s · 1899.9 ms · cpu 348.8 · render submit 326, player+physics+gameplay 7, sim 5.6
- t=19.2 s · 1683.3 ms · cpu 344.9 · render submit 317.7, player+physics+gameplay 11.1, sim 7
- t=23.6 s · 1516.6 ms · cpu 287.1 · render submit 267.4, player+physics+gameplay 6.3, sim 4.6
- t=14.6 s · 1633.3 ms · cpu 281.5 · render submit 255.1, player+physics+gameplay 9.7, audio 5.7
- t=11.9 s · 1199.9 ms · cpu 254.9 · render submit 136.1, audio 40.6, combat bodies+fx+crowd 19.6
- t=9.7 s · 1516.6 ms · cpu 253.2 · render submit 221.9, player+physics+gameplay 13.3, input+ui 5.1

Worst main-thread task: 623.4 ms at t=30.5 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2193.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 65.5 ms (anonymous) @ src/physics/Physics.ts:184
- 40.7 ms update @ src/physics/Physics.ts:92
- 23.7 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 21.5 ms walk @ src/sim/peds.ts:928
- 21.5 ms vert @ src/physics/Physics.ts:36
- 19.2 ms step @ src/sim/index.ts:244
- 16.9 ms step @ src/vehicles/physics.ts:143
- 14.7 ms query @ src/sim/network.ts:175
- 14.7 ms project @ src/main.ts:1175
- 13.6 ms setInstances @ src/vehicles/traffic.ts:256
- 13.6 ms filter @ src/audio/synth/live.ts:37

by leaf:
- 186.4 ms bufferSubData @ (native)
- 170.6 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 89.3 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 79.1 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366
- 74.6 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 68.9 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 66.7 ms addUniformUpdateRange @ node_modules/three/build/three.webgpu.js:26875
- 58.8 ms wasm-function[96] @ 00bc1dde

Long animation frames, script time:
- 4947.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 105.2 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 74.4 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]
- 43.1 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 36.7 ms (anon) @ src/vehicles/assets.ts:208 [event-listener]
- 6.8 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]

## crowd

Loop sections (mean ms/frame): render submit 80.9 · sim 6.8 · player+physics+gameplay 5.5 · audio 4.1 · combat bodies+fx+crowd 2.1 · input+ui 1.4 · missions+companions+parked 1.2 · interiors 0.9 · traffic 0.7 · atmosphere+env 0.3

Draw calls p50 567 (max 10677), triangles p50 3.37 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=19.7 s · 2133.2 ms · cpu 363 · render submit 345.1, sim 5.1, player+physics+gameplay 4.8
- t=14.6 s · 1649.9 ms · cpu 322.4 · render submit 276.5, sim 18.6, audio 11.4
- t=9.9 s · 1549.9 ms · cpu 284.7 · render submit 259, sim 8.3, interiors 5.6
- t=23.7 s · 1333.3 ms · cpu 268.3 · render submit 246.7, sim 6.4, player+physics+gameplay 3.6
- t=5.2 s · 1466.7 ms · cpu 244 · render submit 225.2, player+physics+gameplay 6.4, sim 3.8

Worst main-thread task: 370.2 ms at t=17.6 s. By src/ owner:
- 313 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 1.1 ms project @ src/main.ts:1175
- 1.1 ms step @ src/vehicles/physics.ts:143
- 1.1 ms update @ src/vehicles/Vehicle.ts:1005
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms periodBehaviour @ src/sim/traffic.ts:831
- 1.1 ms slot @ src/sim/network.ts:149
- 1.1 ms walk @ src/sim/peds.ts:928

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1430.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 30.5 ms cavitySteps @ src/vehicles/gen/cavity.ts:34
- 22.6 ms update @ src/physics/Physics.ts:92
- 21.5 ms walk @ src/sim/peds.ts:928
- 21.5 ms pump @ src/vehicles/gen/cavity.ts:160
- 11.3 ms project @ src/main.ts:1175
- 9 ms filter @ src/audio/synth/live.ts:37
- 7.9 ms promote @ src/audio/core/voices.ts:228
- 7.9 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 7.9 ms worklet @ src/audio/synth/live.ts:41
- 6.8 ms query @ src/sim/network.ts:175
- 6.8 ms draw @ src/vehicles/traffic.ts:267

by leaf:
- 131.1 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 108.5 ms bufferSubData @ (native)
- 65.5 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 63.3 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 55.4 ms addUniformUpdateRange @ node_modules/three/build/three.webgpu.js:26875
- 45.2 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 42.9 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366
- 41.8 ms updateNode @ node_modules/three/build/three.webgpu.js:16571

Long animation frames, script time:
- 2097.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 99.4 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 61 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 8.2 ms (anon) @ src/characters/heads/rocketbox.ts:142 [resolve-promise]

