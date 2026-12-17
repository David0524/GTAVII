# Perf run eb95f5dc · medium · webgl2

2026-12-17T04:27:32.970Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 37.3 | 107 | 35.1 / 164.8 / 2598.5 / **2598.5** | 5 | 16 / 2604.6 | 147 / 6652.5 | 57 / 246.8 / 12.6 | 148.93→390.25 (390.25) | 16.7 / 5299.8 |
| intro | 202.2 | 86 | 43.4 / 1412.2 / 18239.7 / **63619.3** | 10 | 46 / 63620.4 | 239 / 95397.4 | 216 / 1077.7 / 20.5 | 413.66→711.82 (729.93) | 750 / 73047 |
| dialogue | 25.4 | 30 | 38.2 / 49.3 / 59.7 / **59.7** | 0 | 3 / 406.7 | 3 / 9.4 | 8 / 17.7 / 3.5 | 699.36→736.84 (762.03) | 833.3 / 1350 |
| walk | 24.1 | 32 | 36.7 / 56.4 / 288.6 / **288.6** | 1 | 5 / 290.9 | 6 / 32.2 | 3 / 8 / 3.2 | 771.08→822.4 (822.4) | 783.4 / 1299.9 |

## boot

Loop sections (mean ms/frame): render submit 140.4 · player+physics+gameplay 9.1 · sim 4.5 · atmosphere+env 0.9 · world streaming 0.5 · missions+companions+parked 0.4 · input+ui 0.3 · interiors 0.1 · combat bodies+fx+crowd 0.1 · traffic 0

Draw calls p50 289 (max 425), triangles p50 2.77 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=14.6 s · 5066.4 ms · cpu 2598.5 · render submit 2539.6, player+physics+gameplay 56, atmosphere+env 2.2
- t=29.8 s · 3066.5 ms · cpu 1015.6 · render submit 1009.9, player+physics+gameplay 5.2, input+ui 0.2
- t=31.3 s · 933.3 ms · cpu 164.8 · render submit 155.5, player+physics+gameplay 5.7, atmosphere+env 3.4
- t=33.4 s · 766.6 ms · cpu 163.1 · sim 93, render submit 52.4, missions+companions+parked 10.9
- t=23.1 s · 733.3 ms · cpu 150 · render submit 140.9, player+physics+gameplay 8.7, atmosphere+env 0.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3505.1 ms ×59 (outside renderObject)
- 806.7 ms ×16 Scene/warmup/Mesh [MeshStandardNodeMaterial]
- 391.3 ms ×1 Shadow Map [ ID: 328 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 197.8 ms ×1 Shadow Map [ ID: 328 ]/world/exteriors_wu186/ext_brick [MeshStandardNodeMaterial]
- 103.9 ms ×1 Shadow Map [ ID: 328 ]/world/exteriors_wu186/ext_slate [MeshStandardNodeMaterial]
- 83.4 ms ×1 Scene/world/exteriors_b1107/ext_fascia [MeshStandardNodeMaterial]
- 82.1 ms ×1 Scene/world/exteriors_b1107/ext_iron [MeshStandardNodeMaterial]
- 79 ms ×1 Scene/world/exteriors_b1107/ext_shopglass [MeshStandardNodeMaterial]
- 78.5 ms ×1 Scene/world/exteriors_b1107/ext_shopfront [MeshStandardNodeMaterial]
- 78.3 ms ×1 Scene/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 2604.6 ms at t=9.6 s. By src/ owner:
- 2396.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 21.7 ms (anonymous) @ src/physics/Physics.ts:235
- 4.3 ms vert @ src/physics/Physics.ts:49
- 2.2 ms (anonymous) @ src/main.ts:1552
- 1.1 ms update @ src/render/HdriSky.ts:104
- 1.1 ms compactPieces @ src/physics/Physics.ts:33
- 1.1 ms update @ src/physics/Physics.ts:119
- 1.1 ms updateBefore @ src/render/CachedCSM.ts:37

All long tasks (> 50 ms), CPU samples by src/ owner:
- 8133.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 112.9 ms stepWorld @ src/physics/Physics.ts:132
- 65.2 ms wideOf @ src/sim/traffic.ts:499
- 56.5 ms (anonymous) @ src/physics/Physics.ts:235
- 51 ms buildTree @ src/vegetation/gen/tree.ts:221
- 43.4 ms pack @ src/vegetation/Lawn.ts:66
- 39.1 ms applyObstacles @ src/sim/index.ts:1016
- 38 ms v @ src/vegetation/gen/tree.ts:211
- 33.7 ms grid @ src/vegetation/Lawn.ts:94
- 27.2 ms boxBlur @ src/vegetation/Lawn.ts:85
- 21.7 ms create @ src/physics/Physics.ts:69
- 19.5 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52

by leaf:
- 6469.3 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 179.2 ms build @ node_modules/three/build/three.tsl.js:1851
- 146.6 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 127.1 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 96.7 ms wasm-function[297] @ 00bc1dde
- 67.3 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 65.2 ms wideOf @ src/sim/traffic.ts:499
- 51 ms buildTree @ src/vegetation/gen/tree.ts:221

Long animation frames, script time:
- 9245.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 282.9 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 142.9 ms (anon) @ src/main.ts:196 [resolve-promise]
- 105.6 ms (anon) @ src/world/World.ts:152 [event-listener]
- 86.1 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]
- 84.8 ms (anon) @ src/world/StreetFurniture.ts:123 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 1219.9 · traffic 8.6 · sim 4.6 · audio 3.7 · missions+companions+parked 3.3 · player+physics+gameplay 2.2 · combat bodies+fx+crowd 1 · atmosphere+env 0.5 · input+ui 0.4 · interiors 0.4

Draw calls p50 818 (max 1535), triangles p50 5.31 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=171.7 s · 73047 ms · cpu 63619.3 · render submit 63612.3, audio 2.7, player+physics+gameplay 1.2
- t=193.7 s · 22032.5 ms · cpu 18239.7 · render submit 18231.8, audio 3.5, player+physics+gameplay 1.3
- t=91.0 s · 26099 ms · cpu 15670.9 · render submit 15658.9, audio 3.9, sim 3
- t=196.9 s · 3216.6 ms · cpu 1413 · render submit 1403.4, audio 3.5, atmosphere+env 1.8
- t=98.7 s · 3083.2 ms · cpu 1412.2 · render submit 1404.9, audio 2.7, missions+companions+parked 1.7
- t=5.3 s · 2899.8 ms · cpu 1385.9 · traffic 698.3, render submit 475.6, missions+companions+parked 163
- t=95.6 s · 1783.3 ms · cpu 691.2 · render submit 685.4, audio 2.3, player+physics+gameplay 1.1
- t=23.9 s · 2883.3 ms · cpu 668.3 · render submit 653, audio 4.9, sim 4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 7647.8 ms ×2 warmup/vehicle-warmup/vehicle:butterfly/LOD/Group/veh-morph [veh-vinyl-flat-worn-shaped-cab-see-trimmedium]
- 7299.7 ms ×3 vehicle-warmup/vehicle:butterfly/LOD/Group/Group/veh-morph [veh-shut-flat-worn-shaped-cab-see-trimmedium]
- 6506.9 ms ×1 Scene/warmup/vehicle-warmup/static-car:bancroft/Group/Mesh [veh-vinyl-met-worn-shaped-seemedium]
- 6454.7 ms ×2 warmup/vehicle-warmup/vehicle:ct40/LOD/Group/Mesh [veh-paint-flat-worn-shaped-cab-see-trimmedium]
- 6302.2 ms ×1 Scene/warmup/vehicle-warmup/vehicle:butterfly/LOD/Mesh [veh-paint-met-worn-shaped-cab-see-trimmedium]
- 6248.4 ms ×2 warmup/vehicle-warmup/vehicle:butterfly/LOD/Group/veh-morph [veh-paint-met-worn-shaped-cab-see-trimmedium]
- 6245.6 ms ×2 warmup/vehicle-warmup/vehicle:hauler/LOD/Group/Mesh [veh-interior-flat-worn-shaped-cab-see-trimmedium]
- 6060.7 ms ×1 Scene/warmup/vehicle-warmup/vehicle:butterfly/LOD/Mesh [veh-vinyl-flat-worn-shaped-cab-see-trimmedium]
- 6004.1 ms ×1 warmup/vehicle-warmup/vehicle:bancroft_patrol/LOD/Group/Mesh [veh-shared-beacon]
- 5412.7 ms ×1 warmup/vehicle-warmup/vehicle:ct40/LOD/Group/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimmedium]

Worst main-thread task: 63620.4 ms at t=98.7 s. By src/ owner:
- 62465.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 21.7 ms packVertexBuffers$1 @ src/render/vertexBuffers.ts:26
- 5.4 ms (anonymous) @ src/vehicles/gen/materials.ts:174
- 3.3 ms (anonymous) @ src/vehicles/gen/materials.ts:178
- 1.1 ms measureAnalytic @ src/world/Atmosphere.ts:101
- 1.1 ms fixedUpdate @ src/player/PlayerController.ts:88
- 1.1 ms streamRank @ src/interiors/runtime/locate.ts:39
- 1.1 ms ray @ src/physics/Physics.ts:245

All long tasks (> 50 ms), CPU samples by src/ owner:
- 101307.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 550.6 ms taubin @ src/characters/build/garments.ts:49
- 220.5 ms fitMhSteps @ src/characters/build/garmentFit.ts:246
- 185.7 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 178.1 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 145.5 ms make @ src/vehicles/gen/builder.ts:386
- 141.2 ms evaluate @ src/characters/body/BodyModel.ts:108
- 139 ms (anonymous) @ src/characters/build/garments.ts:124
- 122.7 ms layerPieces @ src/characters/build/layering.ts:16
- 121.6 ms computeFields @ src/characters/build/fields.ts:29
- 109.7 ms assemble @ src/characters/build/assemble.ts:51
- 98.8 ms splitForInstancing @ src/vehicles/traffic.ts:26

by leaf:
- 94105.2 ms getProgramParameter @ (native)
- 1153.3 ms build @ node_modules/three/build/three.tsl.js:1851
- 550.6 ms taubin @ src/characters/build/garments.ts:49
- 459.4 ms texSubImage2D @ (native)
- 351.9 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 282.4 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 220.5 ms fitMhSteps @ src/characters/build/garmentFit.ts:246
- 182.4 ms analyze @ node_modules/three/build/three.tsl.js:1729

Long animation frames, script time:
- 106447.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1572.6 ms (anon) :-1
- 1463.1 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 1029.2 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 663.6 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 418 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 27.5 · sim 3.4 · audio 2.8 · player+physics+gameplay 2 · combat bodies+fx+crowd 1.3 · missions+companions+parked 1.1 · input+ui 0.9 · atmosphere+env 0.5 · traffic 0.4 · interiors 0.3

Draw calls p50 899 (max 950), triangles p50 5.76 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 3
- ×2 Shadow Map [ ID: 328 ]/crowd/character:ped#/hairMH [ShadowMaterial]
- ×1 Shadow Map [ ID: 328 ]/character:npc.occupant.staff_nurse#/hairMH [ShadowMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3.2 ms ×1 Shadow Map [ ID: 328 ]/crowd/character:ped:3899800884/hairMH [MeshPhysicalNodeMaterial]
- 3.2 ms ×1 Shadow Map [ ID: 328 ]/character:npc.occupant.staff_nurse:18/hairMH [MeshPhysicalNodeMaterial]
- 3 ms ×1 Shadow Map [ ID: 328 ]/crowd/character:ped:3186554845/hairMH [MeshPhysicalNodeMaterial]

Worst main-thread task: 406.7 ms at t=25.4 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 58.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms filter @ src/audio/synth/live.ts:37
- 2.2 ms setInstances @ src/vehicles/traffic.ts:291
- 2.2 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:609
- 1.1 ms pedId @ src/gameplay/integration/simAdapter.ts:78
- 1.1 ms syncPosts @ src/physics/Physics.ts:99
- 1.1 ms ensurePed @ src/gameplay/index.ts:1122
- 1.1 ms nearestGreetable @ src/gameplay/index.ts:3549
- 1.1 ms sampleAtQ @ src/sim/geom.ts:29
- 1.1 ms crowdAround @ src/sim/peds.ts:1276
- 1.1 ms stepVehicle @ src/sim/traffic.ts:1137
- 1.1 ms clearOfObstacles @ src/sim/peds.ts:402

by leaf:
- 7.6 ms bufferSubData @ (native)
- 4.3 ms updateMatrixWorld @ node_modules/three/build/three.core.js:13071
- 3.3 ms createBiquadFilter @ (native)
- 2.2 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:609
- 2.2 ms getX @ node_modules/three/build/three.core.js:20463
- 2.2 ms get @ node_modules/three/build/three.webgpu.js:30599
- 2.2 ms updateAttribute @ node_modules/three/build/three.webgpu.js:7098
- 2.2 ms getProgramParameter @ (native)

Long animation frames, script time:
- 689.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 87.2 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 77.4 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]
- 7 ms (anon) :-1

## walk

Loop sections (mean ms/frame): render submit 33.1 · sim 3.4 · audio 3.2 · player+physics+gameplay 2.2 · missions+companions+parked 1.1 · combat bodies+fx+crowd 1.1 · atmosphere+env 0.7 · input+ui 0.6 · traffic 0.4 · interiors 0.3

Draw calls p50 712 (max 929), triangles p50 4.37 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=15.3 s · 916.7 ms · cpu 288.6 · render submit 276.4, sim 3.3, audio 2.4

Node-material setup() calls in play (node graphs rebuilt after the first frame): 10
- ×1 Shadow Map [ ID: 328 ]/character:ped#/hairMH [ShadowMaterial]
- ×1 Shadow Map [ ID: 328 ]/character:npc.beat_cop#/hairMH [ShadowMaterial]
- ×1 Shadow Map [ ID: 328 ]/character:ped#/garment.mh_teddy_suit [ShadowMaterial]
- ×1 Shadow Map [ ID: 332 ]/character:ped#/garment.mh_teddy_suit [ShadowMaterial]
- ×1 Shadow Map [ ID: 328 ]/character:char.carl_mayhew#/SkinnedMesh [ShadowMaterial]
- ×1 Scene/character:char.carl_mayhew#/hair [MeshPhysicalNodeMaterial]
- ×1 Scene/character:char.carl_mayhew#/SkinnedMesh [MeshSSSNodeMaterial]
- ×1 Shadow Map [ ID: 328 ]/crowd/character:ped#/hairMH [ShadowMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 7.6 ms ×1 Scene/character:char.carl_mayhew:11/hair [MeshPhysicalNodeMaterial]
- 7.3 ms ×1 Scene/crowd/character:ped:1895341362/hairMH [MeshPhysicalNodeMaterial]
- 7 ms ×1 Shadow Map [ ID: 328 ]/crowd/character:ped:1895341362/hairMH [MeshPhysicalNodeMaterial]
- 4.1 ms ×1 Shadow Map [ ID: 328 ]/crowd/character:ped:3590843097/SkinnedMesh [MeshSSSNodeMaterial]
- 3.3 ms ×1 Shadow Map [ ID: 328 ]/character:ped:15/hairMH [MeshPhysicalNodeMaterial]
- 2.9 ms ×1 Shadow Map [ ID: 328 ]/character:npc.beat_cop:16/hairMH [MeshPhysicalNodeMaterial]

Worst main-thread task: 290.9 ms at t=14.4 s. By src/ owner:
- 272.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 1.1 ms slowUpdate @ src/ui/hud/GameHud.ts:245
- 1.1 ms update @ src/characters/Character.ts:734
- 1.1 ms updateFrame @ src/gameplay/index.ts:2335
- 1.1 ms cellsNearQ @ src/sim/network.ts:239
- 1.1 ms build @ src/sim/network.ts:219
- 1.1 ms vehicleInWayQ @ src/sim/peds.ts:776
- 1.1 ms freeAround @ src/sim/peds.ts:375

All long tasks (> 50 ms), CPU samples by src/ owner:
- 412.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.3 ms walk @ src/sim/peds.ts:1437
- 3.3 ms filter @ src/audio/synth/live.ts:37
- 2.2 ms update @ src/world/World.ts:194
- 2.2 ms stepPeds @ src/sim/peds.ts:1228
- 2.2 ms setInstances @ src/vehicles/traffic.ts:291
- 2.2 ms Graph @ src/audio/synth/live.ts:35
- 2.2 ms (anonymous) @ src/vehicles/traffic.ts:339
- 2.2 ms (anonymous) @ src/main.ts:1857
- 2.2 ms ray @ src/physics/Physics.ts:245
- 2.2 ms promote @ src/audio/core/voices.ts:231
- 1.1 ms nearestGreetable @ src/gameplay/index.ts:3549

by leaf:
- 232.4 ms texSubImage2D @ (native)
- 26.1 ms getProgramParameter @ (native)
- 13 ms bufferSubData @ (native)
- 8.7 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 5.4 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366
- 4.3 ms walk @ src/sim/peds.ts:1437
- 4.3 ms createGain @ (native)
- 4.3 ms update @ node_modules/three/build/three.webgpu.js:6707

Long animation frames, script time:
- 758.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 52 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]
- 23 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]

