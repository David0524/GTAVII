# Perf run 6d3aa28f · low · webgl2

2026-12-17T03:38:55.108Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 19 | 87 | 48.1 / 1325.4 / 1787.4 / **1787.4** | 6 | 17 / 1801.1 | 106 / 3723.1 | 75 / 252.5 / 17.9 | 77.78→328.88 (371.55) | 16.7 / 2983.3 |
| intro | 110.3 | 283 | 12.8 / 60.5 / 1003.3 / **14774.7** | 23 | 21 / 14777 | 137 / 20349.5 | 89 / 485 / 61.4 | 375.66→235.76 (441.35) | 250 / 18815.9 |
| dialogue | 23.2 | 82 | 19.7 / 27 / 50 / **131.3** | 1 | 3 / 291.9 | 0 / 0 | 20 / 34.9 / 15.4 | 239.38→252.09 (252.09) | 283.3 / 533.3 |
| walk | 22.3 | 79 | 20.5 / 39.7 / 47.7 / **55.5** | 0 | 3 / 245.5 | 1 / 4.3 | 11 / 24.2 / 8.8 | 241.83→295.3 (305.08) | 283.3 / 566.6 |
| diner | 16.3 | 66 | 21.4 / 32.3 / 34.5 / **47.5** | 0 | 2 / 268.6 | 0 / 0 | 8 / 19.7 / 5.5 | 302.57→344.4 (353.51) | 250 / 533.3 |
| corwin | 14.1 | 53 | 20.9 / 69.9 / 136.2 / **247.7** | 4 | 7 / 304.2 | 0 / 0 | 9 / 50.2 / 22.4 | 389.74→402.06 (428.88) | 250.1 / 533.4 |
| car-enter | 10.2 | 38 | 24.3 / 66.5 / 78.1 / **78.1** | 2 | 5 / 262.9 | 0 / 0 | 5 / 29.6 / 17.3 | 406.82→319.1 (501.01) | 266.6 / 550 |
| drive | 24.7 | 87 | 19.3 / 32 / 46.3 / **47.9** | 0 | 1 / 305.2 | 0 / 0 | 5 / 10.3 / 2.3 | 344.21→380.02 (381.99) | 283.4 / 533.3 |
| crowd | 20.7 | 79 | 20.5 / 40.3 / 61.2 / **81.6** | 1 | 3 / 84.3 | 1 / 5 | 7 / 21.5 / 5.8 | 397.5→569.84 (569.84) | 266.6 / 616.7 |

## boot

Loop sections (mean ms/frame): render submit 243.6 · traffic 37.4 · player+physics+gameplay 16.8 · sim 6.1 · missions+companions+parked 2.9 · atmosphere+env 1.4 · input+ui 0.6 · world streaming 0.4 · combat bodies+fx+crowd 0.3 · traffic: car lights 0.3

Draw calls p50 147 (max 265), triangles p50 1.57 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=6.5 s · 1833.2 ms · cpu 1787.4 · render submit 1763.7, player+physics+gameplay 21.2, input+ui 2.1
- t=17.0 s · 2466.6 ms · cpu 1325.4 · traffic 783.3, render submit 398.6, sim 72.6
- t=4.7 s · 2983.3 ms · cpu 1162.4 · render submit 1066.8, player+physics+gameplay 77.6, atmosphere+env 15.7
- t=8.6 s · 2083.3 ms · cpu 829.6 · render submit 756, player+physics+gameplay 71.4, input+ui 1.6
- t=13.4 s · 1483.2 ms · cpu 514.5 · render submit 506.5, player+physics+gameplay 5.6, atmosphere+env 2.1
- t=11.9 s · 966.7 ms · cpu 270.9 · render submit 265.5, player+physics+gameplay 4.9, input+ui 0.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1138 ms ×1 Scene/world/chunk#_-1/Group/plugs [MeshStandardNodeMaterial]
- 478.8 ms ×1 Scene/world/chunk#_-1/Group/ground [MeshStandardNodeMaterial]
- 472.4 ms ×21 Scene/warmup/Mesh [MeshStandardNodeMaterial]
- 153.8 ms ×1 Scene/parks/vegetation/vegetation:lawns/vegetation:walks [MeshStandardNodeMaterial]
- 85.4 ms ×3 Scene/signalHeads/signalLens [MeshBasicNodeMaterial]
- 75 ms ×1 Scene/vehicle-traffic/traffic-rear-open [traffic-rear-open]
- 62.7 ms ×4 Scene/warmup/Mesh [MeshBasicNodeMaterial]
- 58.2 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 54.8 ms ×1 Scene/world/exteriors_b1107/ext_shopglass [MeshStandardNodeMaterial]
- 52.3 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]

Worst main-thread task: 1801.1 ms at t=4.7 s. By src/ owner:
- 1734.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.5 ms vert @ src/physics/Physics.ts:49
- 5.4 ms compactPieces @ src/physics/Physics.ts:33
- 2.2 ms (anonymous) @ src/main.ts:1541
- 1.1 ms pump @ src/physics/Physics.ts:198
- 1.1 ms render @ src/render/PostFX.ts:223
- 1.1 ms vertexBufferCount @ src/render/vertexBuffers.ts:19
- 1.1 ms (no src/ frame) compileAsync @ node_modules/three/build/three.webgpu.js:23251

All long tasks (> 50 ms), CPU samples by src/ owner:
- 4808.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 185.9 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 160.9 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 132.6 ms make @ src/vehicles/gen/builder.ts:386
- 105.4 ms grid @ src/vegetation/Lawn.ts:94
- 78.3 ms build @ src/vehicles/gen/builder.ts:183
- 77.2 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 73.9 ms stepWorld @ src/physics/Physics.ts:132
- 63 ms generate @ src/vehicles/gen/body.ts:66
- 62 ms (anonymous) @ src/physics/Physics.ts:235
- 62 ms splitForInstancing @ src/vehicles/traffic.ts:26
- 55.4 ms wideOf @ src/sim/traffic.ts:499

by leaf:
- 3529.5 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 180.4 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 148.9 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 146.7 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 113 ms build @ node_modules/three/build/three.tsl.js:1851
- 112 ms make @ src/vehicles/gen/builder.ts:386
- 100 ms grid @ src/vegetation/Lawn.ts:94
- 77.2 ms weldNormals @ src/vehicles/gen/builder.ts:233

Long animation frames, script time:
- 6488.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 277.1 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 127.4 ms (anon) @ src/main.ts:196 [resolve-promise]
- 117.1 ms (anon) @ src/world/World.ts:152 [event-listener]
- 107.8 ms (anon) @ src/vehicles/gen/decals.ts:22 [resolve-promise]
- 84.6 ms (anon) http://localhost:40955/assets/main-mInkXjYC.js:0

## intro

Loop sections (mean ms/frame): render submit 90.6 · player+physics+gameplay 1.4 · audio 1.1 · atmosphere+env 0.8 · sim 0.8 · combat bodies+fx+crowd 0.8 · input+ui 0.6 · traffic 0.5 · interiors 0.4 · missions+companions+parked 0.4

Draw calls p50 280 (max 931), triangles p50 1.67 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=32.9 s · 18815.9 ms · cpu 14774.7 · render submit 14758.1, player+physics+gameplay 5.1, sim 4.3
- t=44.7 s · 6949.7 ms · cpu 5264.2 · render submit 5246.2, audio 10.2, sim 3.4
- t=37.7 s · 2916.5 ms · cpu 1477.2 · render submit 1466.2, sim 3.8, audio 3.5
- t=47.2 s · 2483.3 ms · cpu 1003.3 · render submit 989, sim 6.3, combat bodies+fx+crowd 2.2
- t=34.2 s · 766.6 ms · cpu 213 · render submit 201.8, audio 3.9, player+physics+gameplay 2.4
- t=2.0 s · 633.3 ms · cpu 190.7 · render submit 116.1, player+physics+gameplay 39.9, sim 18.2
- t=34.8 s · 583.4 ms · cpu 149.8 · render submit 138.8, audio 3.2, sim 2.4
- t=109.3 s · 349.9 ms · cpu 87 · player+physics+gameplay 34.4, sim 15.6, render submit 14.3

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 4500.1 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 4164 ms ×1 Scene/parks/Group/Mesh [MeshStandardNodeMaterial]
- 1589.7 ms ×1 Scene/world/exteriors_f200/ext_limestone_smooth [MeshStandardNodeMaterial]
- 1294.5 ms ×1 Scene/world/terrainBase/Mesh [MeshStandardNodeMaterial]
- 1038.2 ms ×1 Scene/warmup/vehicle-warmup/vehicle-ground/contact-shadow [veh-shared-shadow]
- 662.3 ms ×1 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]
- 646.8 ms ×1 Scene/warmup/vehicle-warmup/vehicle:butterfly/LOD/Mesh [veh-paint-met-worn-shaped-cab-see-trimlow]
- 637.7 ms ×1 vehicle-warmup/vehicle:butterfly/LOD/Group/Group/veh-morph [veh-shut-flat-worn-shaped-cab-see-trimlow]
- 620 ms ×1 warmup/vehicle-warmup/vehicle:hauler/LOD/Group/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimlow]
- 618.4 ms ×1 warmup/vehicle-warmup/vehicle:bancroft_patrol/LOD/Group/Mesh [veh-shared-beacon]

Worst main-thread task: 14777 ms at t=14.7 s. By src/ owner:
- 14471.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms (anonymous) @ src/render/lampLight.ts:57
- 2.2 ms vert @ src/physics/Physics.ts:49
- 1.1 ms (no src/ frame) raf @ probe.js
- 1.1 ms update @ src/world/StreetFurniture.ts:281
- 1.1 ms compactPieces @ src/physics/Physics.ts:33
- 1.1 ms fixedUpdate @ src/player/PlayerController.ts:88
- 1.1 ms update @ src/camera/ThirdPersonCamera.ts:146

All long tasks (> 50 ms), CPU samples by src/ owner:
- 22333.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 77.2 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 73.9 ms make @ src/vehicles/gen/builder.ts:386
- 62 ms mergeByMaterial @ src/vehicles/staticCar.ts:162
- 42.4 ms one @ src/vehicles/Vehicle.ts:1497
- 32.6 ms (no src/ frame) getProgramParameter @ (native)
- 30.4 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 29.3 ms draw @ src/vehicles/gen/decals.ts:39
- 26.1 ms (anonymous) @ src/physics/Physics.ts:235
- 21.7 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 19.6 ms layerPieces @ src/characters/build/layering.ts:16
- 17.4 ms tri @ src/vehicles/gen/builder.ts:339

by leaf:
- 19917.1 ms getProgramParameter @ (native)
- 358.7 ms build @ node_modules/three/build/three.tsl.js:1851
- 107.6 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 76.1 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 72.8 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 65.2 ms make @ src/vehicles/gen/builder.ts:386
- 59.8 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 47.8 ms getUniformBlockIndex @ (native)

Long animation frames, script time:
- 24297.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 603.9 ms (anon) :-1
- 511 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 281.3 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 117.2 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]
- 105.8 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 10.9 · sim 3.3 · player+physics+gameplay 1.9 · traffic 1.3 · audio 1.3 · input+ui 1.2 · combat bodies+fx+crowd 1.1 · missions+companions+parked 0.5 · atmosphere+env 0.3 · interiors 0.3

Draw calls p50 324 (max 333), triangles p50 1.79 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=2.4 s · 399.9 ms · cpu 131.3 · traffic 78.3, render submit 33.2, sim 12.1

Node-material setup() calls in play (node graphs rebuilt after the first frame): 2
- ×2 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 291.9 ms at t=23.1 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 30.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 25 ms make @ src/vehicles/gen/builder.ts:386
- 9.8 ms build @ src/vehicles/gen/builder.ts:183
- 4.3 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 4.3 ms splitForInstancing @ src/vehicles/traffic.ts:26
- 2.2 ms sub @ src/vehicles/gen/builder.ts:262
- 2.2 ms grid @ src/vehicles/gen/builder.ts:63
- 2.2 ms tri @ src/vehicles/gen/builder.ts:339
- 2.2 ms angleWeightedNormals @ src/vehicles/gen/builder.ts:334
- 2.2 ms withInnerSkin @ src/vehicles/gen/builder.ts:410
- 2.2 ms mk @ src/vehicles/traffic.ts:57
- 2.2 ms walkPath @ src/sim/peds.ts:1630

by leaf:
- 23.9 ms make @ src/vehicles/gen/builder.ts:386
- 9.8 ms build @ src/vehicles/gen/builder.ts:183
- 4.3 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 4.3 ms splitForInstancing @ src/vehicles/traffic.ts:26
- 3.3 ms bufferSubData @ (native)
- 2.2 ms sub @ src/vehicles/gen/builder.ts:262
- 2.2 ms grid @ src/vehicles/gen/builder.ts:63
- 2.2 ms tri @ src/vehicles/gen/builder.ts:339

Long animation frames, script time:
- 227.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 12.1 · player+physics+gameplay 2.7 · sim 2.5 · input+ui 1.7 · audio 1.3 · combat bodies+fx+crowd 1 · missions+companions+parked 0.4 · atmosphere+env 0.3 · traffic 0.3 · interiors 0.3

Draw calls p50 495 (max 515), triangles p50 1.86 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 2
- ×1 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- ×1 Scene/groundItems/item:flower_stand.carnation/contactShadow [MeshBasicNodeMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 4.3 ms ×1 Scene/groundItems/item:flower_stand.carnation/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 245.5 ms at t=22.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 35.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms stepPeds @ src/sim/peds.ts:1228
- 3.3 ms parts$5 @ src/render/itemModels.ts:60
- 2.2 ms project @ src/main.ts:1272
- 2.2 ms contextAction @ src/gameplay/index.ts:2075
- 2.2 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:609
- 2.2 ms Vehicle @ src/vehicles/Vehicle.ts:283
- 2.2 ms rotateWorld$1 @ src/characters/anim/IK.ts:15
- 2.2 ms packVertexBuffers$1 @ src/render/vertexBuffers.ts:26
- 1.1 ms update @ src/render/HdriSky.ts:104
- 1.1 ms fixedUpdate @ src/player/PlayerController.ts:88
- 1.1 ms update @ src/gameplay/index.ts:2326

by leaf:
- 4.3 ms project @ node_modules/three/build/three.webgpu.js:22111
- 3.3 ms stepPeds @ src/sim/peds.ts:1228
- 3.3 ms setTargetAtTime @ (native)
- 2.2 ms getBoundingClientRect @ (native)
- 2.2 ms contextAction @ src/gameplay/index.ts:2075
- 2.2 ms addGroup @ node_modules/three/build/three.core.js:18737
- 2.2 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:609
- 2.2 ms useProgram @ (native)

Long animation frames, script time:
- 155.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 12.4 · player+physics+gameplay 2.1 · sim 2.1 · input+ui 1.8 · audio 1.7 · combat bodies+fx+crowd 0.7 · interiors 0.5 · missions+companions+parked 0.4 · traffic 0.3 · atmosphere+env 0.2

Draw calls p50 520 (max 560), triangles p50 1.80 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 1
- ×1 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 268.6 ms at t=16.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 25 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.4 ms drawWorldOverlay @ src/ui/map/MiniMap.ts:275
- 1.1 ms project @ src/main.ts:1272
- 1.1 ms compactPieces @ src/physics/Physics.ts:33
- 1.1 ms vert @ src/physics/Physics.ts:49
- 1.1 ms inside @ src/interiors/runtime/Interiors.ts:188
- 1.1 ms update @ src/world/World.ts:194
- 1.1 ms walk @ src/sim/peds.ts:1437
- 1.1 ms update @ src/sim/index.ts:276
- 1.1 ms syncCardAtlas @ src/interiors/runtime/cardAtlas.ts:67
- 1.1 ms resolved @ src/vehicles/traffic.ts:275
- 1.1 ms post @ src/characters/crowd/CrowdRenderer.ts:509

by leaf:
- 8.7 ms bufferSubData @ (native)
- 6.5 ms texSubImage2D @ (native)
- 5.4 ms drawImage @ (native)
- 1.1 ms getBoundingClientRect @ (native)
- 1.1 ms compactPieces @ src/physics/Physics.ts:33
- 1.1 ms vert @ src/physics/Physics.ts:49
- 1.1 ms inside @ src/interiors/runtime/Interiors.ts:188
- 1.1 ms update @ src/world/World.ts:194

Long animation frames, script time:
- 87.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 15.6 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 13.4 · player+physics+gameplay 7.4 · missions+companions+parked 3.8 · sim 2.1 · audio 1.8 · input+ui 1.3 · interiors 0.9 · combat bodies+fx+crowd 0.5 · world streaming 0.4 · traffic 0.4

Draw calls p50 403 (max 466), triangles p50 1.80 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.7 s · 483.4 ms · cpu 247.7 · missions+companions+parked 160.1, render submit 32.7, interiors 25.3
- t=1.7 s · 383.3 ms · cpu 136.2 · player+physics+gameplay 98.7, render submit 18.4, input+ui 8.8
- t=2.4 s · 366.7 ms · cpu 92.1 · render submit 40.3, player+physics+gameplay 31.3, audio 11.2
- t=1.1 s · 350 ms · cpu 69.9 · render submit 34.3, player+physics+gameplay 11.6, input+ui 8.6

Node-material setup() calls in play (node graphs rebuilt after the first frame): 6
- ×6 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 304.2 ms at t=14.2 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 130.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 87 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:122
- 34.8 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 30.4 ms (anonymous) @ src/physics/Physics.ts:235
- 20.7 ms make @ src/vehicles/gen/builder.ts:386
- 16.3 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 9.8 ms generate @ src/vehicles/gen/body.ts:66
- 8.7 ms (anonymous) @ src/interiors/runtime/Interiors.ts:549
- 7.6 ms unload @ src/interiors/runtime/Interiors.ts:542
- 7.6 ms drawWorldOverlay @ src/ui/map/MiniMap.ts:275
- 7.6 ms compactPieces @ src/physics/Physics.ts:33
- 6.5 ms weldNormals @ src/vehicles/gen/builder.ts:233

by leaf:
- 40.2 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:122
- 34.8 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 26.1 ms wasm-function[96] @ 00bc1dde
- 19.6 ms getX @ node_modules/three/build/three.core.js:17348
- 18.5 ms make @ src/vehicles/gen/builder.ts:386
- 16.3 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 12 ms bufferSubData @ (native)
- 10.9 ms normalizeNormals @ node_modules/three/build/three.core.js:19495

Long animation frames, script time:
- 830.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 36.5 ms (anon) @ src/vehicles/assets.ts:303 [event-listener]
- 31.9 ms (anon) @ src/world/World.ts:152 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 12.7 · player+physics+gameplay 6.8 · sim 2.4 · input+ui 2 · audio 1.4 · combat bodies+fx+crowd 1 · interiors 0.6 · missions+companions+parked 0.5 · world streaming 0.3 · traffic 0.3

Draw calls p50 423 (max 495), triangles p50 1.81 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.6 s · 349.9 ms · cpu 78.1 · render submit 22, player+physics+gameplay 19, sim 15.1
- t=1.3 s · 366.8 ms · cpu 76.6 · render submit 38.2, player+physics+gameplay 17.8, sim 9

Worst main-thread task: 262.9 ms at t=10.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 64.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 26.1 ms (anonymous) @ src/physics/Physics.ts:235
- 9.8 ms packVertexBuffers$1 @ src/render/vertexBuffers.ts:26
- 3.3 ms spawnVehicles @ src/sim/traffic.ts:220
- 3.3 ms step @ src/sim/index.ts:321
- 3.3 ms drawWorldOverlay @ src/ui/map/MiniMap.ts:275
- 3.3 ms update @ src/characters/Character.ts:734
- 3.3 ms step @ src/vehicles/physics.ts:143
- 2.2 ms fixedUpdate @ src/player/PlayerController.ts:88
- 2.2 ms update @ src/world/World.ts:194
- 2.2 ms toShell @ src/world/World.ts:420
- 2.2 ms weight @ src/sim/archetypes.ts:236

by leaf:
- 23.9 ms wasm-function[96] @ 00bc1dde
- 9.8 ms packVertexBuffers$1 @ src/render/vertexBuffers.ts:26
- 6.5 ms bindBuffer @ (native)
- 5.4 ms bufferSubData @ (native)
- 5.4 ms get buffer @ node_modules/three/build/three.webgpu.js:26965
- 4.3 ms project @ node_modules/three/build/three.webgpu.js:22111
- 3.3 ms spawnVehicles @ src/sim/traffic.ts:220
- 3.3 ms step @ src/sim/index.ts:321

Long animation frames, script time:
- 353.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 45.9 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]
- 7.4 ms (anon) @ src/world/World.ts:152 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 12 · player+physics+gameplay 3 · sim 1.9 · input+ui 1.2 · audio 1 · combat bodies+fx+crowd 0.6 · interiors 0.5 · missions+companions+parked 0.4 · atmosphere+env 0.2 · world streaming 0.2

Draw calls p50 532 (max 564), triangles p50 1.97 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 2
- ×1 Scene/hero-stage/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimlow]
- ×1 Scene/interiors/interior_interior.mad_toy_center/art_interior.mad_toy_center:art:sign# [MeshBasicNodeMaterial]

Worst main-thread task: 305.2 ms at t=24.7 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:

by leaf:

Long animation frames, script time:
- 144.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 20 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 14 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]

## crowd

Loop sections (mean ms/frame): render submit 11.8 · player+physics+gameplay 4.6 · sim 2 · audio 1.3 · input+ui 1.2 · missions+companions+parked 0.8 · combat bodies+fx+crowd 0.7 · interiors 0.4 · atmosphere+env 0.3 · world streaming 0.3

Draw calls p50 429 (max 502), triangles p50 1.81 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.6 s · 266.7 ms · cpu 81.6 · render submit 19.8, sim 17.5, interiors 13.7

Node-material setup() calls in play (node graphs rebuilt after the first frame): 2
- ×1 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- ×1 Scene/vehicle:homestead/LOD/Mesh [veh-wood-flat-worn-shaped-cab-see-trimlow]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 5 ms ×1 Scene/vehicle:homestead/LOD/Mesh [veh-wood-flat-worn-shaped-cab-see-trimlow]

Worst main-thread task: 84.3 ms at t=0.3 s. By src/ owner:
- 15.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.5 ms (anonymous) @ src/interiors/runtime/Interiors.ts:549
- 2.2 ms destroy @ src/main.ts:1737
- 2.2 ms kerbs @ src/sim/parked.ts:110
- 1.1 ms vendorNear @ src/gameplay/index.ts:3026
- 1.1 ms project @ src/main.ts:1272
- 1.1 ms stepWorld @ src/physics/Physics.ts:132
- 1.1 ms (anonymous) @ src/vehicles/Vehicle.ts:2172

All long tasks (> 50 ms), CPU samples by src/ owner:
- 44.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 9.8 ms (anonymous) @ src/physics/Physics.ts:235
- 6.5 ms (anonymous) @ src/interiors/runtime/Interiors.ts:549
- 2.2 ms destroy @ src/main.ts:1737
- 2.2 ms spawnPeds @ src/sim/peds.ts:449
- 2.2 ms kerbs @ src/sim/parked.ts:110
- 2.2 ms pos @ src/audio/core/voices.ts:66
- 2.2 ms vert @ src/physics/Physics.ts:49
- 2.2 ms draw @ src/vehicles/traffic.ts:302
- 1.1 ms vendorNear @ src/gameplay/index.ts:3026
- 1.1 ms project @ src/main.ts:1272
- 1.1 ms stepWorld @ src/physics/Physics.ts:132

by leaf:
- 8.7 ms wasm-function[96] @ 00bc1dde
- 5.4 ms bindBuffer @ (native)
- 4.3 ms bufferData @ (native)
- 3.3 ms project @ node_modules/three/build/three.webgpu.js:22111
- 2.2 ms spawnPeds @ src/sim/peds.ts:449
- 2.2 ms deleteBuffer @ (native)
- 2.2 ms delete @ node_modules/three/build/three.webgpu.js:6554
- 2.2 ms kerbs @ src/sim/parked.ts:110

Long animation frames, script time:
- 335.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 11.5 ms (anon) @ src/world/World.ts:152 [event-listener]

