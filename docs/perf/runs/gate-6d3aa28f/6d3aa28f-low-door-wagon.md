# Perf run 6d3aa28f · low · webgl2

2026-12-17T03:45:32.591Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 18.6 | 88 | 34.1 / 1325.3 / 1807.3 / **1807.3** | 7 | 15 / 1813.9 | 107 / 3741.5 | 74 / 290.2 / 27.1 | 71.06→324.93 (373.93) | 16.7 / 2983.3 |
| intro | 108.1 | 280 | 13.4 / 63.2 / 978.5 / **13529.3** | 24 | 20 / 13532 | 137 / 19414.2 | 91 / 543.8 / 70.4 | 363.33→224.18 (531.66) | 250 / 17399.4 |
| dialogue | 22.9 | 84 | 17.9 / 25.3 / 29 / **91.3** | 1 | 2 / 238.8 | 0 / 0 | 23 / 24.4 / 3.3 | 229.11→237.17 (240.1) | 283.2 / 516.6 |
| walk | 22.2 | 79 | 21 / 38 / 49.3 / **54.6** | 0 | 3 / 260.2 | 1 / 4.4 | 14 / 31.9 / 13.2 | 242.68→271.47 (303.76) | 283.3 / 516.6 |
| diner | 16.3 | 65 | 22.4 / 37.4 / 41.5 / **54** | 0 | 2 / 284.6 | 0 / 0 | 8 / 35.8 / 17.6 | 276→302.01 (302.01) | 266.6 / 550.1 |
| corwin | 14.1 | 54 | 23.1 / 62.3 / 111.2 / **336.2** | 3 | 7 / 347.1 | 0 / 0 | 13 / 76.4 / 24 | 327.7→449.34 (449.34) | 266.6 / 533.3 |
| car-enter | 10.7 | 38 | 27.4 / 58.4 / 104.5 / **104.5** | 1 | 4 / 344.3 | 0 / 0 | 5 / 19.8 / 6.2 | 456.17→577.42 (577.42) | 283.3 / 583.4 |
| drive | 24.8 | 84 | 21.5 / 30 / 36 / **59.1** | 0 | 3 / 363.8 | 0 / 0 | 5 / 37.4 / 25 | 576.05→619.25 (619.25) | 300 / 599.9 |
| crowd | 20.8 | 74 | 24.4 / 55.3 / 68.6 / **108.2** | 1 | 5 / 110.9 | 1 / 8.8 | 8 / 52.8 / 16 | 290.52→345.5 (453.44) | 283.3 / 733.2 |

## boot

Loop sections (mean ms/frame): render submit 243.7 · traffic 37.2 · player+physics+gameplay 16.5 · sim 5.6 · missions+companions+parked 3 · atmosphere+env 1.5 · input+ui 0.9 · world streaming 0.4 · combat bodies+fx+crowd 0.3 · traffic: car lights 0.2

Draw calls p50 130 (max 265), triangles p50 1.55 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=6.5 s · 1849.9 ms · cpu 1807.3 · render submit 1766, player+physics+gameplay 38.5, input+ui 2.2
- t=16.7 s · 2483.3 ms · cpu 1325.3 · traffic 779.3, render submit 402.6, sim 70.9
- t=4.7 s · 2983.3 ms · cpu 1183.8 · render submit 1082.8, player+physics+gameplay 91.5, atmosphere+env 7.4
- t=8.5 s · 1999.9 ms · cpu 832.9 · render submit 778.5, player+physics+gameplay 46.5, input+ui 7.3
- t=13.1 s · 1483.3 ms · cpu 527.6 · render submit 506.6, atmosphere+env 12.7, player+physics+gameplay 8
- t=11.6 s · 866.6 ms · cpu 255.4 · render submit 248.4, player+physics+gameplay 4.2, audio 2.2
- t=10.5 s · 366.7 ms · cpu 132.5 · render submit 118.8, player+physics+gameplay 12, world streaming 0.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1155.1 ms ×1 Scene/world/chunk#_-1/Group/plugs [MeshStandardNodeMaterial]
- 468.4 ms ×1 Scene/world/chunk#_-1/Group/ground [MeshStandardNodeMaterial]
- 448.1 ms ×21 Scene/warmup/Mesh [MeshStandardNodeMaterial]
- 182.5 ms ×1 Scene/parks/vegetation/vegetation:lawns/vegetation:walks [MeshStandardNodeMaterial]
- 101.2 ms ×3 Scene/signalHeads/signalLens [MeshBasicNodeMaterial]
- 78.8 ms ×1 Scene/vehicle-traffic/traffic-rear-open [traffic-rear-open]
- 64.8 ms ×4 Scene/warmup/Mesh [MeshBasicNodeMaterial]
- 62.4 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 57 ms ×1 Scene/world/exteriors_b1107/ext_shopglass [MeshStandardNodeMaterial]
- 56.5 ms ×1 Scene/world/exteriors_wu186/ext_brick [MeshStandardNodeMaterial]

Worst main-thread task: 1813.9 ms at t=4.7 s. By src/ owner:
- 1775.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 12 ms compactPieces @ src/physics/Physics.ts:33
- 6.5 ms vert @ src/physics/Physics.ts:49
- 3.3 ms (anonymous) @ src/main.ts:1541
- 1.1 ms progress @ src/ui/TitleScreen.ts:92
- 1.1 ms compact @ src/physics/Physics.ts:146
- 1.1 ms stepWorld @ src/physics/Physics.ts:132
- 1.1 ms render @ src/render/PostFX.ts:223

All long tasks (> 50 ms), CPU samples by src/ owner:
- 4848 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 172.8 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 144.6 ms wideOf @ src/sim/traffic.ts:499
- 143.5 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 95.7 ms make @ src/vehicles/gen/builder.ts:386
- 91.3 ms stepWorld @ src/physics/Physics.ts:132
- 77.2 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 73.9 ms build @ src/vehicles/gen/builder.ts:183
- 59.8 ms generate @ src/vehicles/gen/body.ts:66
- 53.3 ms splitForInstancing @ src/vehicles/traffic.ts:26
- 47.8 ms applyObstacles @ src/sim/index.ts:1016
- 44.6 ms grid @ src/vegetation/Lawn.ts:94

by leaf:
- 3576.2 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 168.5 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 146.7 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 144.6 ms wideOf @ src/sim/traffic.ts:499
- 131.5 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 119.6 ms build @ node_modules/three/build/three.tsl.js:1851
- 77.2 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 77.2 ms make @ src/vehicles/gen/builder.ts:386

Long animation frames, script time:
- 6504.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 274.8 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 129.5 ms (anon) @ src/vehicles/gen/decals.ts:22 [resolve-promise]
- 125 ms (anon) @ src/main.ts:196 [resolve-promise]
- 117.3 ms (anon) @ src/world/World.ts:152 [event-listener]
- 84.4 ms (anon) http://localhost:33987/assets/main-mInkXjYC.js:0

## intro

Loop sections (mean ms/frame): render submit 88.5 · player+physics+gameplay 1.5 · audio 1.1 · atmosphere+env 0.9 · sim 0.8 · combat bodies+fx+crowd 0.8 · input+ui 0.6 · traffic 0.6 · missions+companions+parked 0.6 · interiors 0.4

Draw calls p50 280 (max 441), triangles p50 1.67 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=30.5 s · 17399.4 ms · cpu 13529.3 · render submit 13504.2, player+physics+gameplay 9.2, audio 7.6
- t=42.6 s · 7149.7 ms · cpu 5456.8 · render submit 5445.7, sim 3.3, audio 2.5
- t=35.5 s · 3066.5 ms · cpu 1603.4 · render submit 1593.4, sim 3.5, audio 2.7
- t=45.0 s · 2399.9 ms · cpu 978.5 · render submit 962.3, audio 6.9, sim 5.3
- t=31.8 s · 716.7 ms · cpu 214.3 · render submit 202.6, audio 5.8, sim 2.3
- t=32.4 s · 583.3 ms · cpu 154.7 · render submit 144.4, audio 2.7, sim 2.3
- t=1.8 s · 483.3 ms · cpu 136.9 · render submit 95.2, player+physics+gameplay 28.5, sim 8.1
- t=5.5 s · 450 ms · cpu 110.5 · traffic 50.5, render submit 28.7, player+physics+gameplay 14.1

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 4201 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 3506.5 ms ×1 Scene/parks/Group/Mesh [MeshStandardNodeMaterial]
- 1633.4 ms ×1 Scene/world/exteriors_f200/ext_limestone_smooth [MeshStandardNodeMaterial]
- 1224.4 ms ×1 Scene/world/terrainBase/Mesh [MeshStandardNodeMaterial]
- 1141.6 ms ×1 Scene/warmup/vehicle-warmup/vehicle-ground/contact-shadow [veh-shared-shadow]
- 660.9 ms ×1 vehicle-warmup/vehicle:butterfly/LOD/Group/Group/veh-morph [veh-shut-flat-worn-shaped-cab-see-trimlow]
- 659 ms ×1 Scene/warmup/vehicle-warmup/vehicle:butterfly/LOD/Mesh [veh-paint-met-worn-shaped-cab-see-trimlow]
- 653.9 ms ×1 warmup/vehicle-warmup/vehicle:bancroft_patrol/LOD/Group/Mesh [veh-shared-beacon]
- 647.7 ms ×1 warmup/vehicle-warmup/vehicle:hauler/LOD/Group/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimlow]
- 583.5 ms ×1 Scene/character:char.teddy_arce:74/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 13532 ms at t=13.8 s. By src/ owner:
- 13150.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.5 ms (anonymous) @ src/render/lampLight.ts:57
- 3.3 ms vert @ src/physics/Physics.ts:49
- 2.2 ms loop @ src/audio/synth/live.ts:38
- 1.1 ms (no src/ frame) raf @ probe.js
- 1.1 ms update @ src/world/Storefronts.ts:126
- 1.1 ms compactPieces @ src/physics/Physics.ts:33
- 1.1 ms fixedUpdate @ src/player/PlayerController.ts:88

All long tasks (> 50 ms), CPU samples by src/ owner:
- 21298.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 147.8 ms mergeByMaterial @ src/vehicles/staticCar.ts:162
- 91.3 ms make @ src/vehicles/gen/builder.ts:386
- 30.4 ms draw @ src/vehicles/gen/decals.ts:39
- 28.3 ms (anonymous) @ src/physics/Physics.ts:235
- 28.3 ms vertexTriangles @ src/vehicles/gen/builder.ts:529
- 17.4 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 17.4 ms layerPieces @ src/characters/build/layering.ts:16
- 16.3 ms Vehicle @ src/vehicles/Vehicle.ts:283
- 14.1 ms vertex @ src/characters/build/MeshBuilder.ts:37
- 14.1 ms packVertexBuffers$1 @ src/render/vertexBuffers.ts:26
- 13 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:609

by leaf:
- 18891 ms getProgramParameter @ (native)
- 381.5 ms build @ node_modules/three/build/three.tsl.js:1851
- 121.7 ms mergeByMaterial @ src/vehicles/staticCar.ts:162
- 109.8 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 83.7 ms make @ src/vehicles/gen/builder.ts:386
- 71.7 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 66.3 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 59.8 ms removeChain @ node_modules/three/build/three.webgpu.js:13405

Long animation frames, script time:
- 23315.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 626.7 ms (anon) :-1
- 495.5 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 221.5 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 129.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]
- 86.7 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]

## dialogue

Loop sections (mean ms/frame): render submit 9.5 · sim 3.1 · player+physics+gameplay 1.7 · audio 1.2 · combat bodies+fx+crowd 1 · input+ui 0.9 · traffic 0.9 · missions+companions+parked 0.5 · atmosphere+env 0.3 · interiors 0.3

Draw calls p50 324 (max 333), triangles p50 1.79 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=2.2 s · 333.3 ms · cpu 91.3 · traffic 53.6, render submit 19.5, sim 8.4

Node-material setup() calls in play (node graphs rebuilt after the first frame): 2
- ×2 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 238.8 ms at t=22.9 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 55.4 ms make @ src/vehicles/gen/builder.ts:386
- 17.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 12 ms build @ src/vehicles/gen/builder.ts:183
- 6.5 ms splitForInstancing @ src/vehicles/traffic.ts:26
- 4.3 ms shadowBake @ src/vehicles/lighting.ts:21
- 2.2 ms walk @ src/sim/peds.ts:1437
- 2.2 ms box @ src/vehicles/gen/builder.ts:126
- 2.2 ms tri @ src/vehicles/gen/builder.ts:339
- 2.2 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 2.2 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 2.2 ms withInnerSkin @ src/vehicles/gen/builder.ts:410
- 1.1 ms project @ src/main.ts:1272

by leaf:
- 54.3 ms make @ src/vehicles/gen/builder.ts:386
- 12 ms build @ src/vehicles/gen/builder.ts:183
- 5.4 ms splitForInstancing @ src/vehicles/traffic.ts:26
- 4.3 ms shadowBake @ src/vehicles/lighting.ts:21
- 4.3 ms bindBuffer @ (native)
- 2.2 ms walk @ src/sim/peds.ts:1437
- 2.2 ms Float32BufferAttribute @ node_modules/three/build/three.core.js:17991
- 2.2 ms tri @ src/vehicles/gen/builder.ts:339

Long animation frames, script time:
- 135 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 11.7 · player+physics+gameplay 2.7 · sim 2.7 · input+ui 1.8 · audio 1.5 · combat bodies+fx+crowd 0.9 · missions+companions+parked 0.5 · traffic 0.3 · interiors 0.3 · atmosphere+env 0.2

Draw calls p50 496 (max 519), triangles p50 1.87 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 2
- ×1 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- ×1 Scene/groundItems/item:flower_stand.bunch_of_daisies/contactShadow [MeshBasicNodeMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 4.4 ms ×1 Scene/groundItems/item:flower_stand.bunch_of_daisies/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 260.2 ms at t=22.2 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 30.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 12 ms packVertexBuffers$1 @ src/render/vertexBuffers.ts:26
- 5.4 ms vertexTriangles @ src/vehicles/gen/builder.ts:529
- 3.3 ms parts$5 @ src/render/itemModels.ts:60
- 3.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:609
- 3.3 ms (anonymous) @ src/main.ts:1846
- 3.3 ms partialNormals @ src/vehicles/gen/builder.ts:548
- 2.2 ms updateStreetVendors @ src/gameplay/index.ts:3456
- 2.2 ms observe @ src/gameplay/police/description.ts:65
- 2.2 ms stepPeds @ src/sim/peds.ts:1228
- 2.2 ms Vehicle @ src/vehicles/Vehicle.ts:283
- 2.2 ms crowdAround @ src/sim/peds.ts:1276

by leaf:
- 12 ms packVertexBuffers$1 @ src/render/vertexBuffers.ts:26
- 5.4 ms vertexTriangles @ src/vehicles/gen/builder.ts:529
- 3.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:609
- 3.3 ms (anonymous) @ src/main.ts:1846
- 3.3 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 3.3 ms getProgramParameter @ (native)
- 3.3 ms partialNormals @ src/vehicles/gen/builder.ts:548
- 2.2 ms updateStreetVendors @ src/gameplay/index.ts:3456

Long animation frames, script time:
- 121.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 13.8 · player+physics+gameplay 2.4 · sim 2.4 · input+ui 1.9 · audio 1.6 · combat bodies+fx+crowd 0.8 · interiors 0.6 · missions+companions+parked 0.6 · atmosphere+env 0.3 · traffic 0.3

Draw calls p50 521 (max 584), triangles p50 1.79 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 2
- ×2 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 284.6 ms at t=16.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 13 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms airUpdate @ src/audio/world/roomTone.ts:80
- 1.1 ms nearestDoor @ src/gameplay/index.ts:408
- 1.1 ms doorsForChunk @ src/interiors/runtime/Interiors.ts:112
- 1.1 ms rebuild @ src/gameplay/combat/cover.ts:32
- 1.1 ms knownNear @ src/ui/map/MapModel.ts:53
- 1.1 ms update @ src/camera/ThirdPersonCamera.ts:146
- 1.1 ms nearestGreetable @ src/gameplay/index.ts:3549
- 1.1 ms pedField @ src/sim/peds.ts:261
- 1.1 ms walk @ src/sim/peds.ts:1437
- 1.1 ms weight @ src/sim/archetypes.ts:236
- 1.1 ms writePedViews @ src/sim/index.ts:453

by leaf:
- 3.3 ms airUpdate @ src/audio/world/roomTone.ts:80
- 1.1 ms nearestDoor @ src/gameplay/index.ts:408
- 1.1 ms doorsForChunk @ src/interiors/runtime/Interiors.ts:112
- 1.1 ms rebuild @ src/gameplay/combat/cover.ts:32
- 1.1 ms knownNear @ src/ui/map/MapModel.ts:53
- 1.1 ms update @ src/camera/ThirdPersonCamera.ts:146
- 1.1 ms nearestGreetable @ src/gameplay/index.ts:3549
- 1.1 ms pedField @ src/sim/peds.ts:261

Long animation frames, script time:
- 215 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 49 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 13.7 · player+physics+gameplay 6.4 · missions+companions+parked 4.6 · sim 3 · audio 1.5 · input+ui 1.4 · combat bodies+fx+crowd 0.8 · interiors 0.7 · atmosphere+env 0.3 · world streaming 0.3

Draw calls p50 403 (max 469), triangles p50 1.79 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.8 s · 533.3 ms · cpu 336.2 · missions+companions+parked 210.2, render submit 76.5, sim 19.6
- t=1.5 s · 416.7 ms · cpu 111.2 · player+physics+gameplay 36.5, render submit 34, sim 14.6
- t=2.5 s · 333.4 ms · cpu 77.4 · player+physics+gameplay 42.1, render submit 17.1, audio 6.7

Node-material setup() calls in play (node graphs rebuilt after the first frame): 5
- ×5 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 347.1 ms at t=14.1 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 120.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 71.7 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 62 ms make @ src/vehicles/gen/builder.ts:386
- 32.6 ms (anonymous) @ src/physics/Physics.ts:235
- 25 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 13 ms angleWeightedNormals @ src/vehicles/gen/builder.ts:334
- 9.8 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 7.6 ms mergeGrouped$1 @ src/vehicles/traffic.ts:118
- 6.5 ms drawWorldOverlay @ src/ui/map/MiniMap.ts:275
- 5.4 ms firstOn @ src/sim/traffic.ts:588
- 4.3 ms (anonymous) @ src/main.ts:1541
- 4.3 ms withInnerSkin @ src/vehicles/gen/builder.ts:410

by leaf:
- 70.7 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 59.8 ms make @ src/vehicles/gen/builder.ts:386
- 26.1 ms wasm-function[96] @ 00bc1dde
- 23.9 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 13 ms angleWeightedNormals @ src/vehicles/gen/builder.ts:334
- 10.9 ms bufferSubData @ (native)
- 9.8 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 7.6 ms get @ node_modules/three/build/three.webgpu.js:30599

Long animation frames, script time:
- 722.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 88 ms (anon) @ src/world/World.ts:152 [event-listener]
- 39.9 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]
- 17.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]
- 15.7 ms (anon) @ src/vehicles/assets.ts:303 [event-listener]
- 9.8 ms (anon) @ src/ui/map/MiniMap.ts:255 [user-callback]

## car-enter

Loop sections (mean ms/frame): render submit 15 · player+physics+gameplay 6.6 · sim 2 · audio 1.9 · input+ui 1.8 · combat bodies+fx+crowd 1 · missions+companions+parked 0.7 · interiors 0.5 · world streaming 0.4 · atmosphere+env 0.3

Draw calls p50 443 (max 489), triangles p50 1.83 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.6 s · 400 ms · cpu 104.5 · render submit 36.6, combat bodies+fx+crowd 18.7, sim 11.7

Worst main-thread task: 344.3 ms at t=10.7 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 57.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 13 ms (anonymous) @ src/physics/Physics.ts:235
- 10.9 ms packVertexBuffers$1 @ src/render/vertexBuffers.ts:26
- 6.5 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:609
- 6.5 ms drawWorldOverlay @ src/ui/map/MiniMap.ts:275
- 5.4 ms (anonymous) @ src/interiors/runtime/Interiors.ts:549
- 3.3 ms weight @ src/sim/archetypes.ts:236
- 3.3 ms walk @ src/sim/peds.ts:1437
- 3.3 ms itemModel @ src/render/itemModels.ts:169
- 2.2 ms snap @ src/gameplay/integration/simAdapter.ts:90
- 2.2 ms update @ src/world/World.ts:194
- 2.2 ms unload @ src/interiors/runtime/Interiors.ts:542

by leaf:
- 10.9 ms wasm-function[96] @ 00bc1dde
- 10.9 ms packVertexBuffers$1 @ src/render/vertexBuffers.ts:26
- 6.5 ms bufferSubData @ (native)
- 5.4 ms bindBuffer @ (native)
- 5.4 ms bufferData @ (native)
- 5.4 ms drawImage @ (native)
- 4.3 ms deleteBuffer @ (native)
- 3.3 ms weight @ src/sim/archetypes.ts:236

Long animation frames, script time:
- 368.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 26 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]
- 5.2 ms (anon) @ src/world/World.ts:152 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 13.1 · player+physics+gameplay 3 · sim 2 · input+ui 1.4 · audio 1.1 · combat bodies+fx+crowd 0.6 · missions+companions+parked 0.5 · interiors 0.4 · traffic 0.3 · atmosphere+env 0.2

Draw calls p50 440 (max 556), triangles p50 2.01 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 1
- ×1 Scene/hero-stage/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimlow]

Worst main-thread task: 363.8 ms at t=24.8 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 17.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 1.1 ms project @ src/main.ts:1272
- 1.1 ms clock @ src/main.ts:1124
- 1.1 ms stepWorld @ src/physics/Physics.ts:132
- 1.1 ms update @ src/characters/Character.ts:734
- 1.1 ms sirenYield @ src/sim/traffic.ts:1225
- 1.1 ms walk @ src/sim/peds.ts:1437
- 1.1 ms filter @ src/audio/synth/live.ts:37
- 1.1 ms (anonymous) @ src/audio/dialogue/voiceLibrary.ts:80

by leaf:
- 5.4 ms get @ node_modules/three/build/three.webgpu.js:30599
- 3.3 ms bufferSubData @ (native)
- 2.2 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 1.1 ms getBoundingClientRect @ (native)
- 1.1 ms clock @ src/main.ts:1124
- 1.1 ms wasm-function[107] @ 00bc1dde
- 1.1 ms set @ node_modules/three/build/three.core.js:4856
- 1.1 ms sirenYield @ src/sim/traffic.ts:1225

Long animation frames, script time:
- 67 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 27.6 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]

## crowd

Loop sections (mean ms/frame): render submit 13.9 · player+physics+gameplay 5.2 · sim 2.5 · input+ui 1.9 · audio 1.5 · combat bodies+fx+crowd 1.1 · missions+companions+parked 0.9 · interiors 0.4 · world streaming 0.3 · traffic 0.3

Draw calls p50 428 (max 570), triangles p50 1.86 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=4.1 s · 416.7 ms · cpu 108.2 · render submit 79.3, player+physics+gameplay 9.7, audio 6.5

Node-material setup() calls in play (node graphs rebuilt after the first frame): 3
- ×2 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- ×1 Scene/vehicle:homestead/LOD/Mesh [veh-wood-flat-worn-shaped-cab-see-trimlow]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 8.8 ms ×1 Scene/vehicle:homestead/LOD/Mesh [veh-wood-flat-worn-shaped-cab-see-trimlow]

Worst main-thread task: 110.9 ms at t=3.7 s. By src/ owner:
- 33.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 ms (anonymous) @ src/physics/Physics.ts:235
- 2.2 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:609
- 2.2 ms worklet @ src/audio/synth/live.ts:41
- 1.1 ms tackleTarget @ src/gameplay/index.ts:3824
- 1.1 ms project @ src/main.ts:1272
- 1.1 ms update @ src/world/StreetFurniture.ts:281
- 1.1 ms vert @ src/physics/Physics.ts:49

All long tasks (> 50 ms), CPU samples by src/ owner:
- 97.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 15.2 ms (anonymous) @ src/physics/Physics.ts:235
- 5.4 ms vert @ src/physics/Physics.ts:49
- 3.3 ms stepPeds @ src/sim/peds.ts:1228
- 3.3 ms promote @ src/audio/core/voices.ts:231
- 3.3 ms worklet @ src/audio/synth/live.ts:41
- 3.3 ms compactPieces @ src/physics/Physics.ts:33
- 2.2 ms project @ src/main.ts:1272
- 2.2 ms disposeMesh @ src/world/World.ts:371
- 2.2 ms destroy @ src/main.ts:1737
- 2.2 ms pump @ src/world/World.ts:262
- 2.2 ms unload @ src/interiors/runtime/Interiors.ts:542

by leaf:
- 14.1 ms bufferSubData @ (native)
- 12 ms wasm-function[96] @ 00bc1dde
- 6.5 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 6.5 ms build @ node_modules/three/build/three.tsl.js:1851
- 6.5 ms getProgramParameter @ (native)
- 5.4 ms vert @ src/physics/Physics.ts:49
- 4.3 ms bindBuffer @ (native)
- 4.3 ms bufferData @ (native)

Long animation frames, script time:
- 601.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 13.7 ms (anon) @ src/world/World.ts:152 [event-listener]
- 8.3 ms (anon) @ src/vehicles/assets.ts:303 [event-listener]

