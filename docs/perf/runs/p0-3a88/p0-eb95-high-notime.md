# Perf run eb95f5dc · high · webgl2

2026-12-17T04:35:49.292Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 47.3 | 119 | 35.8 / 1531 / 3637.3 / **3637.3** | 4 | 18 / 4002.2 | 152 / 9908.2 | 73 / 407.5 / 29 | 152.57→549.28 (549.28) | 16.7 / 7349.6 |
| intro | 296.5 | 81 | 53.4 / 7972.1 / 22774.4 / **77955.5** | 12 | 59 / 77957.1 | 301 / 135681.3 | 319 / 2683.7 / 31.7 | 552.67→1067.92 (1067.92) | 1300 / 91713.1 |
| dialogue | 28.8 | 21 | 48.8 / 134.2 / 169.5 / **169.5** | 1 | 14 / 424.6 | 1 / 3.1 | 6 / 32.4 / 20.2 | 1084.94→760.4 (1084.94) | 1433.3 / 2499.9 |
| walk | 28.9 | 21 | 49.4 / 88.3 / 197 / **197** | 1 | 15 / 198.4 | 6 / 110.2 | 5 / 13.4 / 5 | 756.78→828.26 (828.26) | 1433.3 / 1999.9 |

## boot

Loop sections (mean ms/frame): render submit 192.6 · player+physics+gameplay 10.4 · sim 5.5 · atmosphere+env 2.6 · world streaming 0.5 · input+ui 0.4 · missions+companions+parked 0.4 · interiors 0.1 · combat bodies+fx+crowd 0.1 · audio 0.1

Draw calls p50 333 (max 427), triangles p50 3.07 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=19.6 s · 6966.4 ms · cpu 3637.3 · render submit 3578.1, player+physics+gameplay 58.3, input+ui 0.3
- t=36.3 s · 4416.4 ms · cpu 1531 · render submit 1526.2, player+physics+gameplay 4.3, input+ui 0.2
- t=23.2 s · 1033.3 ms · cpu 239.6 · render submit 164.2, atmosphere+env 61.7, player+physics+gameplay 12.7
- t=38.7 s · 899.9 ms · cpu 170.9 · sim 92.2, render submit 56.1, missions+companions+parked 9.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 5454.9 ms ×66 (outside renderObject)
- 1109.5 ms ×16 Scene/warmup/Mesh [MeshStandardNodeMaterial]
- 587.9 ms ×1 Shadow Map [ ID: 350 ]/world/chunk#_-1/Group/buildings [MeshStandardNodeMaterial]
- 433.3 ms ×1 Shadow Map [ ID: 350 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 149.6 ms ×1 Scene/world/exteriors_b1107/ext_shopglass [MeshStandardNodeMaterial]
- 128.9 ms ×1 Scene/world/exteriors_b1107/ext_shopfront [MeshStandardNodeMaterial]
- 120.8 ms ×1 Scene/Mesh [MeshBasicNodeMaterial]
- 112.4 ms ×1 Scene/world/exteriors_wu186/ext_brick [MeshStandardNodeMaterial]
- 104 ms ×1 Scene/world/exteriors_b1107/ext_iron [MeshStandardNodeMaterial]
- 98.5 ms ×1 Scene/world/exteriors_f200/ext_sash [MeshStandardNodeMaterial]

Worst main-thread task: 4002.2 ms at t=2.4 s. By src/ owner:
- 3690.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 106.5 ms stepWorld @ src/physics/Physics.ts:132
- 13 ms frame @ src/ui/LoadingSkyline.ts:81
- 5.4 ms update @ src/world/StreetFurniture.ts:281
- 3.3 ms update @ src/world/Storefronts.ts:126
- 3.3 ms intersection @ src/world/Districts.ts:64
- 2.2 ms update @ src/vegetation/Lawn.ts:190
- 2.2 ms lawnAt @ src/vegetation/Lawn.ts:54

All long tasks (> 50 ms), CPU samples by src/ owner:
- 11801.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 109.8 ms stepWorld @ src/physics/Physics.ts:132
- 70.7 ms (anonymous) @ src/physics/Physics.ts:235
- 66.3 ms applyObstacles @ src/sim/index.ts:1016
- 66.3 ms wideOf @ src/sim/traffic.ts:499
- 63 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 53.3 ms buildTree @ src/vegetation/gen/tree.ts:221
- 52.2 ms v @ src/vegetation/gen/tree.ts:211
- 48.9 ms boxBlur @ src/vegetation/Lawn.ts:85
- 33.7 ms grid @ src/vegetation/Lawn.ts:94
- 29.3 ms len @ src/vegetation/gen/tree.ts:55
- 26.1 ms frame @ src/ui/LoadingSkyline.ts:81

by leaf:
- 9630.8 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 235.9 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 227.2 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 222.8 ms build @ node_modules/three/build/three.tsl.js:1851
- 91.3 ms wasm-function[297] @ 00bc1dde
- 66.3 ms applyObstacles @ src/sim/index.ts:1016
- 66.3 ms wideOf @ src/sim/traffic.ts:499
- 65.2 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596

Long animation frames, script time:
- 13363.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 376.4 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 167.9 ms (anon) @ src/world/World.ts:152 [event-listener]
- 137.2 ms (anon) @ src/main.ts:196 [resolve-promise]
- 88.2 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]
- 81.5 ms (anon) http://localhost:38409/assets/main-Dsvq00Qe.js:0

## intro

Loop sections (mean ms/frame): render submit 1927.9 · traffic: car lights 7.1 · audio 4.6 · sim 4.4 · player+physics+gameplay 3.2 · missions+companions+parked 2.9 · combat bodies+fx+crowd 1.7 · traffic 1.4 · atmosphere+env 1 · input+ui 0.5

Draw calls p50 1086 (max 1904), triangles p50 8.66 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=276.8 s · 91713.1 ms · cpu 77955.5 · render submit 77938.2, audio 5.6, combat bodies+fx+crowd 3.5
- t=144.8 s · 37815.1 ms · cpu 22774.4 · render submit 22759.6, audio 7.7, sim 2.8
- t=185.0 s · 28498.8 ms · cpu 22489 · render submit 22481.4, audio 3.1, combat bodies+fx+crowd 1.8
- t=22.7 s · 18565.9 ms · cpu 12093.6 · render submit 11302.4, traffic: car lights 570.2, missions+companions+parked 131.7
- t=289.4 s · 12682.8 ms · cpu 7972.1 · render submit 7959.9, audio 6.5, player+physics+gameplay 1.5
- t=71.7 s · 10799.5 ms · cpu 5735.7 · render submit 5719.8, sim 5.6, audio 3.7
- t=156.5 s · 3899.9 ms · cpu 2293.3 · render submit 2283.5, audio 4.3, combat bodies+fx+crowd 1.8
- t=152.6 s · 2966.6 ms · cpu 1120.9 · render submit 1113.6, audio 3.4, combat bodies+fx+crowd 1.2

Node-material setup() calls in play (node graphs rebuilt after the first frame): 2
- ×1 garment.mh_teddy_suit [MeshPhysicalNodeMaterial]
- ×1 Shadow Map [ ID: 350 ]/crowd/character:ped#/hairMH [ShadowMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 8982.7 ms ×2 warmup/vehicle-warmup/vehicle:b60/LOD/Group/Mesh [veh-gauge-flat-worn-shaped-cab-see-trimhigh]
- 8361 ms ×2 warmup/vehicle-warmup/vehicle:bancroft/LOD/Group/Mesh [veh-vinyl-met-worn-shaped-cab-see-trimhigh]
- 7754.1 ms ×1 warmup/vehicle-warmup/vehicle:medic/LOD/Group/veh-morph [veh-chrome-flat-worn-shaped-cab-see-trimhigh]
- 7490.5 ms ×2 warmup/vehicle-warmup/vehicle:butterfly/LOD/Group/veh-morph [veh-paint-met-worn-shaped-cab-see-trimhigh]
- 7249.1 ms ×1 vehicle-warmup/vehicle:medic/LOD/Group/Group/veh-morph [veh-shut-flat-worn-shaped-cab-see-trimhigh]
- 6716.5 ms ×2 warmup/vehicle-warmup/vehicle:bancroft_cab/LOD/Group/veh-morph [veh-glass-flat-worn-shaped-cab-see-trimhigh]
- 6618.6 ms ×1 warmup/vehicle-warmup/vehicle:courier/LOD/Group/Mesh [veh-glassF-flat-worn-shaped-trimhigh]
- 6549.7 ms ×1 vehicle-warmup/vehicle:bancroft/LOD/Group/Group/Mesh [veh-shut-met-worn-shaped-cab-see-trimhigh]
- 6507.2 ms ×1 warmup/vehicle-warmup/vehicle:ct40/LOD/Group/Mesh [veh-glass-flat-worn-shaped-cab-see-trimhigh]
- 6108.3 ms ×1 warmup/vehicle-warmup/vehicle:b60/LOD/Group/Mesh [veh-paint-flat-worn-shaped-cab-see-trimhigh]

Worst main-thread task: 77957.1 ms at t=185.1 s. By src/ owner:
- 75290 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 39.1 ms packVertexBuffers$1 @ src/render/vertexBuffers.ts:26
- 3.3 ms (anonymous) @ src/vehicles/gen/materials.ts:174
- 2.2 ms nm._createNodeBuilderState @ src/vehicles/gen/materials.ts:46
- 1.1 ms update @ src/world/StreetFurniture.ts:281
- 1.1 ms update @ src/world/Storefronts.ts:126
- 1.1 ms (anonymous) @ src/main.ts:1649
- 1.1 ms upload @ src/main.ts:1748

All long tasks (> 50 ms), CPU samples by src/ owner:
- 148777.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 475 ms taubin @ src/characters/build/garments.ts:49
- 226.1 ms fitMhSteps @ src/characters/build/garmentFit.ts:246
- 193.5 ms evaluate @ src/characters/body/BodyModel.ts:108
- 184.8 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 157.6 ms assemble @ src/characters/build/assemble.ts:51
- 155.4 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 147.8 ms (anonymous) @ src/characters/build/garments.ts:124
- 146.7 ms make @ src/vehicles/gen/builder.ts:386
- 135.9 ms build @ src/vehicles/gen/builder.ts:183
- 135.9 ms computeFields @ src/characters/build/fields.ts:29
- 121.7 ms emitPiece @ src/characters/build/garments.ts:826

by leaf:
- 132564 ms getProgramParameter @ (native)
- 2894.7 ms build @ node_modules/three/build/three.tsl.js:1851
- 796.8 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 738.1 ms texSubImage2D @ (native)
- 652.2 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 504.4 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 475 ms taubin @ src/characters/build/garments.ts:49
- 397.8 ms removeChain @ node_modules/three/build/three.webgpu.js:13405

Long animation frames, script time:
- 157920 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 2138.1 ms (anon) :-1
- 1427.1 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 1094 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 812.9 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 474.1 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 43.3 · audio 4.3 · sim 3.9 · player+physics+gameplay 2.3 · missions+companions+parked 1.5 · combat bodies+fx+crowd 1.3 · input+ui 1 · atmosphere+env 0.7 · traffic 0.7 · interiors 0.6

Draw calls p50 1198 (max 1220), triangles p50 9.55 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=-0.0 s · 2499.9 ms · cpu 169.5 · render submit 150.1, sim 5.2, audio 4

Node-material setup() calls in play (node graphs rebuilt after the first frame): 1
- ×1 Shadow Map [ ID: 350 ]/crowd/character:ped#/hairMH [ShadowMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3.1 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:2148590310/hairMH [MeshPhysicalNodeMaterial]

Worst main-thread task: 424.6 ms at t=28.9 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 489.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 9.8 ms promote @ src/audio/core/voices.ts:231
- 8.7 ms filter @ src/audio/synth/live.ts:37
- 8.7 ms (anonymous) @ src/vehicles/traffic.ts:339
- 7.6 ms setInstances @ src/vehicles/traffic.ts:291
- 6.5 ms gain @ src/audio/synth/live.ts:36
- 6.5 ms crowdAround @ src/sim/peds.ts:1276
- 5.4 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:609
- 4.3 ms update @ src/gameplay/health/Health.ts:150
- 4.3 ms update @ src/audio/core/voices.ts:175
- 4.3 ms draw @ src/ui/map/MiniMap.ts:167
- 4.3 ms walk @ src/sim/peds.ts:1437

by leaf:
- 76.1 ms texSubImage2D @ (native)
- 45.7 ms bufferSubData @ (native)
- 33.7 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 16.3 ms updateMatrixWorld @ node_modules/three/build/three.core.js:13071
- 16.3 ms project @ node_modules/three/build/three.webgpu.js:22111
- 15.2 ms updateNode @ node_modules/three/build/three.webgpu.js:16571
- 12 ms updateForRender @ node_modules/three/build/three.webgpu.js:6969
- 12 ms compose @ node_modules/three/build/three.core.js:11024

Long animation frames, script time:
- 1351.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 65.4 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]
- 38 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 30.7 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 45 · audio 5.6 · sim 3.6 · player+physics+gameplay 2.2 · combat bodies+fx+crowd 1.5 · missions+companions+parked 1.1 · input+ui 0.9 · atmosphere+env 0.5 · traffic 0.5 · interiors 0.3

Draw calls p50 1210 (max 1237), triangles p50 9.72 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=28.9 s · 1999.9 ms · cpu 197 · render submit 175.1, audio 11.2, sim 3.1

Node-material setup() calls in play (node graphs rebuilt after the first frame): 6
- ×2 Shadow Map [ ID: 350 ]/crowd/character:ped#/hairMH [ShadowMaterial]
- ×2 Shadow Map [ ID: 350 ]/crowd/character:ped#/SkinnedMesh [ShadowMaterial]
- ×1 Scene/crowd/character:ped#/SkinnedMesh [MeshSSSNodeMaterial]
- ×1 Scene/crowd/character:ped#/hairMH [MeshPhysicalNodeMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 52.3 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:736962370/SkinnedMesh [MeshSSSNodeMaterial]
- 28.5 ms ×1 Scene/crowd/character:ped:736962370/SkinnedMesh [MeshSSSNodeMaterial]
- 15.4 ms ×1 Scene/crowd/character:ped:1895341362/hairMH [MeshPhysicalNodeMaterial]
- 6.8 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:4022136433/hairMH [MeshPhysicalNodeMaterial]
- 4 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:1085553426/SkinnedMesh [MeshSSSNodeMaterial]
- 3.2 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:1895341362/hairMH [MeshPhysicalNodeMaterial]

Worst main-thread task: 198.4 ms at t=27.0 s. By src/ owner:
- 167.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms filter @ src/audio/synth/live.ts:37
- 2.2 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:609
- 2.2 ms engineSource @ src/audio/synth/live.ts:77
- 1.1 ms nearestGreetable @ src/gameplay/index.ts:3549
- 1.1 ms update @ src/render/lampSpots.ts:73
- 1.1 ms peds @ src/gameplay/integration/simAdapter.ts:92
- 1.1 ms canEnter @ src/sim/traffic.ts:519

All long tasks (> 50 ms), CPU samples by src/ owner:
- 606.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 20.7 ms filter @ src/audio/synth/live.ts:37
- 10.9 ms activeMs @ src/audio/world/recBlend.ts:19
- 7.6 ms draw @ src/vehicles/traffic.ts:302
- 6.5 ms gain @ src/audio/synth/live.ts:36
- 6.5 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:609
- 5.4 ms update @ src/characters/Character.ts:734
- 5.4 ms engineSource @ src/audio/synth/live.ts:77
- 5.4 ms promote @ src/audio/core/voices.ts:231
- 5.4 ms crowdAround @ src/sim/peds.ts:1276
- 4.3 ms loop @ src/audio/synth/live.ts:38
- 4.3 ms clearOfObstacles @ src/sim/peds.ts:402

by leaf:
- 84.8 ms getProgramParameter @ (native)
- 50 ms bufferSubData @ (native)
- 31.5 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 20.7 ms createBiquadFilter @ (native)
- 18.5 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 17.4 ms project @ node_modules/three/build/three.webgpu.js:22111
- 15.2 ms get needsGeometryUpdate @ node_modules/three/build/three.webgpu.js:6118
- 13 ms bindVertexArray @ (native)

Long animation frames, script time:
- 1101.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 116.8 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 44.3 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]
- 10.6 ms (anon) :-1

