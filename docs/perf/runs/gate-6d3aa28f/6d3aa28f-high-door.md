# Perf run 6d3aa28f · high · webgl2

2026-12-17T03:31:09.291Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 46.3 | 129 | 32 / 3597.4 / 3976.1 / **3976.1** | 7 | 16 / 4001.5 | 155 / 9914.8 | 67 / 351.4 / 20.5 | 142.08→592.57 (592.57) | 16.7 / 7483 |
| intro | 367.1 | 140 | 45.8 / 2351.5 / 24372.8 / **66807.7** | 15 | 77 / 66808.9 | 333 / 136389.2 | 325 / 2624.9 / 42 | 612.81→645.21 (1054.97) | 1116.5 / 79946.8 |
| dialogue | 27.1 | 26 | 35.7 / 59.6 / 65.6 / **65.6** | 0 | 4 / 319 | 1 / 2.9 | 3 / 12.1 / 5.3 | 628.87→654.95 (657.07) | 1016.7 / 1683.3 |
| walk | 25.8 | 27 | 39.1 / 69.4 / 92.7 / **92.7** | 0 | 9 / 327.7 | 2 / 28.4 | 5 / 25.1 / 9.3 | 638.9→665.99 (684.1) | 1033.3 / 1433.2 |
| diner | 24.4 | 29 | 36.4 / 499.1 / 532.7 / **532.7** | 5 | 13 / 535.2 | 15 / 650.6 | 9 / 125.5 / 60 | 676.13→614.35 (688.72) | 700 / 1716.7 |
| corwin | 24.6 | 20 | 77.6 / 636.7 / 1523.8 / **1523.8** | 3 | 20 / 1525.9 | 14 / 841.8 | 21 / 257.4 / 41.5 | 613.69→955.05 (955.05) | 1166.6 / 2550 |
| car-enter | 29.7 | 28 | 67.1 / 722.9 / 878.4 / **878.4** | 6 | 19 / 881.5 | 7 / 641.3 | 26 / 293.2 / 24.5 | 787.99→764.39 (939.46) | 1066.5 / 2716.6 |
| drive | 29.6 | 38 | 35.3 / 52.7 / 70.8 / **70.8** | 0 | 4 / 320.7 | 0 / 0 | 5 / 18.5 / 5.7 | 773.87→806.73 (831.38) | 799.9 / 1100 |
| crowd | 24.9 | 33 | 36.4 / 46.1 / 127.3 / **127.3** | 1 | 3 / 130.7 | 1 / 2.6 | 4 / 31.3 / 20.9 | 837.03→733.91 (837.03) | 749.9 / 1233.3 |

## boot

Loop sections (mean ms/frame): render submit 404.7 · player+physics+gameplay 15.2 · sim 6.8 · atmosphere+env 2 · world streaming 0.7 · missions+companions+parked 0.6 · input+ui 0.4 · traffic 0.1 · interiors 0.1 · combat bodies+fx+crowd 0.1

Draw calls p50 333 (max 431), triangles p50 3.07 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=9.9 s · 7483 ms · cpu 3976.1 · render submit 3841.2, player+physics+gameplay 112.6, atmosphere+env 20
- t=19.9 s · 7216.4 ms · cpu 3597.4 · render submit 3504.2, player+physics+gameplay 92.2, input+ui 0.4
- t=12.7 s · 2816.5 ms · cpu 2758.4 · render submit 2737.3, player+physics+gameplay 12.6, atmosphere+env 5
- t=35.4 s · 4699.7 ms · cpu 1688.2 · render submit 1678.6, player+physics+gameplay 5.1, atmosphere+env 3.9
- t=38.7 s · 950 ms · cpu 230 · sim 121, render submit 85, missions+companions+parked 14.4
- t=23.3 s · 999.9 ms · cpu 198.4 · render submit 150.1, player+physics+gameplay 30.6, atmosphere+env 17
- t=27.0 s · 800 ms · cpu 118.9 · render submit 105.5, player+physics+gameplay 12, input+ui 0.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1218.7 ms ×16 Scene/warmup/Mesh [MeshStandardNodeMaterial]
- 1113.8 ms ×1 Scene/world/chunk#_-1/Group/plugs [MeshStandardNodeMaterial]
- 548.1 ms ×1 Scene/world/chunk_-2#/Group/spill [MeshBasicNodeMaterial]
- 516.3 ms ×1 Scene/world/chunk#_-1/Group/ground [MeshStandardNodeMaterial]
- 415.2 ms ×1 Shadow Map [ ID: 350 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 245.4 ms ×1 Scene/parks/vegetation/vegetation:lawns/vegetation:walks [MeshStandardNodeMaterial]
- 238.5 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 197.2 ms ×1 Scene/world/exteriors_road/ext_roadgrime [MeshBasicNodeMaterial]
- 176.7 ms ×1 Scene/world/exteriors_road/ext_roadpatch [MeshStandardNodeMaterial]
- 169.3 ms ×1 Scene/world/exteriors_b1107/ext_shopglass [MeshStandardNodeMaterial]

Worst main-thread task: 4001.5 ms at t=2.4 s. By src/ owner:
- 3701.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 105.4 ms stepWorld @ src/physics/Physics.ts:132
- 12 ms frame @ src/ui/LoadingSkyline.ts:81
- 6.5 ms update @ src/world/StreetFurniture.ts:281
- 2.2 ms update @ src/vegetation/Lawn.ts:190
- 2.2 ms lawnAt @ src/vegetation/Lawn.ts:54
- 2.2 ms eq @ src/render/lampLight.ts:76
- 2.2 ms intersection @ src/world/Districts.ts:64

All long tasks (> 50 ms), CPU samples by src/ owner:
- 11721.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 107.6 ms stepWorld @ src/physics/Physics.ts:132
- 65.2 ms wideOf @ src/sim/traffic.ts:499
- 62 ms boxBlur @ src/vegetation/Lawn.ts:85
- 57.6 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 54.3 ms v @ src/vegetation/gen/tree.ts:211
- 52.2 ms buildTree @ src/vegetation/gen/tree.ts:221
- 52.2 ms applyObstacles @ src/sim/index.ts:1016
- 48.9 ms (anonymous) @ src/physics/Physics.ts:235
- 31.5 ms grid @ src/vegetation/Lawn.ts:94
- 31.5 ms vert @ src/physics/Physics.ts:49
- 22.8 ms create @ src/physics/Physics.ts:69

by leaf:
- 9580.8 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 226.1 ms build @ node_modules/three/build/three.tsl.js:1851
- 213.1 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 158.7 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 89.1 ms wasm-function[297] @ 00bc1dde
- 70.7 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 65.2 ms wideOf @ src/sim/traffic.ts:499
- 64.1 ms _setupBindings @ node_modules/three/build/three.webgpu.js:38104

Long animation frames, script time:
- 13182.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 376.6 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 120.6 ms (anon) @ src/main.ts:196 [resolve-promise]
- 94.5 ms (anon) @ src/world/World.ts:152 [event-listener]
- 93.7 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]
- 81.1 ms (anon) http://localhost:34283/assets/main-mInkXjYC.js:0

## intro

Loop sections (mean ms/frame): render submit 1132.5 · traffic 4.9 · sim 4.1 · audio 3.5 · player+physics+gameplay 2.3 · missions+companions+parked 1.6 · combat bodies+fx+crowd 1.5 · traffic: car lights 1.1 · atmosphere+env 1 · input+ui 0.6

Draw calls p50 913 (max 4179), triangles p50 6.05 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=274.8 s · 79946.8 ms · cpu 66807.7 · render submit 66795.7, audio 3.6, sim 3.1
- t=154.2 s · 41165.1 ms · cpu 24372.8 · render submit 24357.4, audio 6.4, sim 4
- t=194.8 s · 28248.8 ms · cpu 22856.3 · render submit 22831.8, audio 15.6, sim 4.1
- t=26.8 s · 21565.8 ms · cpu 13775.6 · render submit 13000.4, traffic 530.4, traffic: car lights 143.2
- t=82.8 s · 17282.6 ms · cpu 12226.8 · render submit 12181.7, audio 25.1, sim 9.5
- t=284.2 s · 9466.3 ms · cpu 5909.3 · render submit 5892.8, audio 5.2, sim 3.2
- t=295.0 s · 9333 ms · cpu 4211.3 · render submit 4199.9, sim 3.1, audio 3.1
- t=166.6 s · 4083.3 ms · cpu 2351.5 · render submit 2337.5, sim 4.7, audio 3.5

Node-material setup() calls in play (node graphs rebuilt after the first frame): 5
- ×2 Shadow Map [ ID: 350 ]/crowd/character:ped#/hairMH [ShadowMaterial]
- ×1 Shadow Map [ ID: 350 ]/crowd/character:ped#/SkinnedMesh [ShadowMaterial]
- ×1 Scene/crowd/character:ped#/SkinnedMesh [MeshSSSNodeMaterial]
- ×1 Scene/crowd/character:ped#/hairMH [MeshPhysicalNodeMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 9400.1 ms ×2 warmup/vehicle-warmup/vehicle:bancroft/LOD/Group/Mesh [veh-vinyl-met-worn-shaped-cab-see-trimhigh]
- 8415.1 ms ×2 vehicle-warmup/vehicle:bancroft/LOD/Group/Group/Mesh [veh-shut-met-worn-shaped-cab-see-trimhigh]
- 6244.3 ms ×1 warmup/vehicle-warmup/vehicle:b60/LOD/Group/Mesh [veh-gauge-flat-worn-shaped-cab-see-trimhigh]
- 6226.5 ms ×1 warmup/vehicle-warmup/vehicle:medic/LOD/Group/veh-morph [veh-chrome-flat-worn-shaped-cab-see-trimhigh]
- 6216.6 ms ×2 warmup/vehicle-warmup/vehicle:butterfly/LOD/Group/veh-morph [veh-paint-met-worn-shaped-cab-see-trimhigh]
- 6019.1 ms ×1 Scene/warmup/vehicle-warmup/vehicle:ct40/LOD/Mesh [veh-paint-flat-worn-shaped-cab-see-trimhigh]
- 5973 ms ×2 vehicle-warmup/vehicle:medic/LOD/Group/Group/veh-morph [veh-shut-flat-worn-shaped-cab-see-trimhigh]
- 5656.4 ms ×2 warmup/vehicle-warmup/vehicle:bancroft_cab/LOD/Group/veh-morph [veh-glass-flat-worn-shaped-cab-see-trimhigh]
- 5573.4 ms ×3 Scene/crowd/character:ped:1568521709/SkinnedMesh [MeshSSSNodeMaterial]
- 5386.3 ms ×1 warmup/vehicle-warmup/vehicle:ct40/LOD/Group/Mesh [veh-glass-flat-worn-shaped-cab-see-trimhigh]

Worst main-thread task: 66808.9 ms at t=194.9 s. By src/ owner:
- 64681.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 16.3 ms packVertexBuffers$1 @ src/render/vertexBuffers.ts:26
- 3.3 ms (anonymous) @ src/vehicles/gen/materials.ts:178
- 1.1 ms (anonymous) @ src/main.ts:1635
- 1.1 ms free @ src/camera/ThirdPersonCamera.ts:227
- 1.1 ms clearOfObstacles @ src/sim/peds.ts:402
- 1.1 ms stepPeds @ src/sim/peds.ts:1228
- 1.1 ms writePedViews @ src/sim/index.ts:453

All long tasks (> 50 ms), CPU samples by src/ owner:
- 150010.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 651.1 ms taubin @ src/characters/build/garments.ts:49
- 227.2 ms fitMhSteps @ src/characters/build/garmentFit.ts:246
- 207.6 ms layerPassSteps @ src/characters/build/garmentFit.ts:509
- 184.8 ms make @ src/vehicles/gen/builder.ts:386
- 171.7 ms evaluate @ src/characters/body/BodyModel.ts:108
- 169.6 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 164.1 ms mergeByMaterial @ src/vehicles/staticCar.ts:162
- 153.3 ms build @ src/vehicles/gen/builder.ts:183
- 151.1 ms computeFields @ src/characters/build/fields.ts:29
- 145.7 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 129.4 ms assemble @ src/characters/build/assemble.ts:51

by leaf:
- 133410.8 ms getProgramParameter @ (native)
- 2753.4 ms build @ node_modules/three/build/three.tsl.js:1851
- 816.3 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 803.3 ms texSubImage2D @ (native)
- 651.1 ms taubin @ src/characters/build/garments.ts:49
- 621.8 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 485.9 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 368.5 ms removeChain @ node_modules/three/build/three.webgpu.js:13405

Long animation frames, script time:
- 159823.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 2107.4 ms (anon) :-1
- 1532.1 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 1195.6 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 701.9 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 564.9 ms (anon) @ src/interiors/runtime/surfaceTextures.ts:41 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 22.7 · sim 4.7 · audio 4 · player+physics+gameplay 2.1 · combat bodies+fx+crowd 1.3 · input+ui 0.9 · missions+companions+parked 0.7 · atmosphere+env 0.4 · traffic 0.4 · world streaming 0.3

Draw calls p50 703 (max 1191), triangles p50 4.77 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 3
- ×2 Shadow Map [ ID: 350 ]/crowd/character:ped#/SkinnedMesh [ShadowMaterial]
- ×1 Shadow Map [ ID: 350 ]/crowd/character:ped#/hairMH [ShadowMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2.9 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:2032726430/hairMH [MeshPhysicalNodeMaterial]

Worst main-thread task: 319 ms at t=27.1 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 117.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms project @ src/main.ts:1272
- 3.3 ms promote @ src/audio/core/voices.ts:231
- 3.3 ms filter @ src/audio/synth/live.ts:37
- 3.3 ms update @ src/gameplay/health/Health.ts:150
- 2.2 ms rebuild @ src/gameplay/combat/cover.ts:32
- 2.2 ms periodBehaviour @ src/sim/traffic.ts:878
- 2.2 ms stepVehicle @ src/sim/traffic.ts:1137
- 2.2 ms sampleAtQ @ src/sim/geom.ts:29
- 2.2 ms draw @ src/vehicles/traffic.ts:302
- 2.2 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:609
- 2.2 ms rayDownNormal @ src/physics/Physics.ts:251

by leaf:
- 34.8 ms build @ node_modules/three/build/three.tsl.js:1851
- 4.3 ms createBiquadFilter @ (native)
- 4.3 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 4.3 ms renderObject @ node_modules/three/build/three.webgpu.js:26141
- 3.3 ms getBoundingClientRect @ (native)
- 3.3 ms _bindUniforms @ node_modules/three/build/three.webgpu.js:38141
- 3.3 ms bindBuffer @ (native)
- 3.3 ms _needsUpdate @ node_modules/three/build/three.webgpu.js:31236

Long animation frames, script time:
- 419.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 130.7 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]

## walk

Loop sections (mean ms/frame): render submit 26.7 · sim 4.4 · audio 4.4 · player+physics+gameplay 2.8 · combat bodies+fx+crowd 2 · input+ui 1.4 · missions+companions+parked 0.7 · atmosphere+env 0.6 · traffic 0.4 · interiors 0.3

Draw calls p50 733 (max 1328), triangles p50 4.89 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 5
- ×2 Shadow Map [ ID: 350 ]/crowd/character:ped#/SkinnedMesh [ShadowMaterial]
- ×2 Scene/crowd/character:ped#/SkinnedMesh [MeshSSSNodeMaterial]
- ×1 Scene/groundItems/item:flower_stand.a_dozen_roses/contactShadow [MeshBasicNodeMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 26.3 ms ×1 Scene/crowd/character:ped:2216523333/SkinnedMesh [MeshSSSNodeMaterial]
- 2.1 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:2216523333/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 327.7 ms at t=25.8 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 275 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 14.1 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:609
- 5.4 ms project @ src/main.ts:1272
- 5.4 ms filter @ src/audio/synth/live.ts:37
- 4.3 ms crowdAround @ src/sim/peds.ts:1276
- 4.3 ms drawWorldOverlay @ src/ui/map/MiniMap.ts:275
- 3.3 ms ray @ src/gameplay/core/boxworld.ts:21
- 3.3 ms worklet @ src/audio/synth/live.ts:41
- 3.3 ms nearestGreetable @ src/gameplay/index.ts:3549
- 3.3 ms promote @ src/audio/core/voices.ts:231
- 3.3 ms loop @ src/audio/synth/live.ts:38
- 2.2 ms crime @ src/gameplay/index.ts:1785

by leaf:
- 26.1 ms getProgramParameter @ (native)
- 20.7 ms build @ node_modules/three/build/three.tsl.js:1851
- 17.4 ms bufferSubData @ (native)
- 14.1 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:609
- 13 ms texSubImage2D @ (native)
- 7.6 ms renderObject @ node_modules/three/build/three.webgpu.js:26141
- 6.5 ms bindBufferBase @ (native)
- 6.5 ms draw @ node_modules/three/build/three.webgpu.js:36607

Long animation frames, script time:
- 640.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 11.8 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]

## diner

Loop sections (mean ms/frame): render submit 63.2 · audio 5.5 · player+physics+gameplay 5.4 · sim 4.1 · input+ui 1.9 · combat bodies+fx+crowd 1.7 · interiors 1.2 · atmosphere+env 0.6 · missions+companions+parked 0.6 · world streaming 0.4

Draw calls p50 598 (max 1280), triangles p50 4.14 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=9.0 s · 1666.6 ms · cpu 532.7 · render submit 518.3, audio 3.8, player+physics+gameplay 3
- t=5.1 s · 1716.7 ms · cpu 499.1 · render submit 381.3, player+physics+gameplay 74.9, audio 16.1
- t=10.5 s · 1533.2 ms · cpu 143.7 · render submit 120.2, audio 9.9, sim 5
- t=6.6 s · 1533.2 ms · cpu 123.3 · render submit 102.8, sim 5, audio 4.9
- t=12.5 s · 716.7 ms · cpu 116.9 · render submit 70.1, audio 14.7, sim 12.2

Node-material setup() calls in play (node graphs rebuilt after the first frame): 19
- ×6 Shadow Map [ ID: 350 ]/crowd/character:ped#/hairMH [ShadowMaterial]
- ×4 Scene/crowd/character:ped#/hairMH [MeshPhysicalNodeMaterial]
- ×3 Shadow Map [ ID: 350 ]/crowd/character:ped#/SkinnedMesh [ShadowMaterial]
- ×2 interiors/interior_interior.mad_telegraph/cell_interior.mad_telegraph/Group/Group/Mesh [CashRegister#_glass]
- ×2 Scene/crowd/character:ped#/SkinnedMesh [MeshSSSNodeMaterial]
- ×1 interiors/interior_interior.mad_telegraph/cell_interior.mad_telegraph/Group/Group/Mesh [CashRegister#]
- ×1 interiors/interior_b3665/cell_floor0/Group/Group/Mesh [fern#|volume]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 282 ms ×1 interiors/interior_b3665/cell_floor0/Group/Group/Mesh [fern#|volume]
- 170.8 ms ×2 interiors/interior_interior.mad_telegraph/cell_interior.mad_telegraph/Group/Group/Mesh [CashRegister#_glass]
- 53.3 ms ×1 Scene/crowd/character:ped:4141932263/hairMH [MeshPhysicalNodeMaterial]
- 46.9 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:3776592064/hairMH [MeshPhysicalNodeMaterial]
- 20.6 ms ×1 Scene/crowd/character:ped:431821974/hairMH [MeshPhysicalNodeMaterial]
- 18.8 ms ×1 Scene/crowd/character:ped:3776592064/hairMH [MeshPhysicalNodeMaterial]
- 17 ms ×1 Scene/crowd/character:ped:1062899882/hairMH [MeshPhysicalNodeMaterial]
- 14.5 ms ×1 interiors/interior_interior.mad_telegraph/cell_interior.mad_telegraph/Group/Group/Mesh [CashRegister#]
- 8 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:2070440351/hairMH [MeshPhysicalNodeMaterial]
- 5 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:431821974/hairMH [MeshPhysicalNodeMaterial]

Worst main-thread task: 535.2 ms at t=7.4 s. By src/ owner:
- 465.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 1.1 ms update @ src/ui/hud/GameHud.ts:190
- 1.1 ms walk @ src/sim/peds.ts:1437
- 1.1 ms slot @ src/sim/network.ts:218
- 1.1 ms update @ src/interiors/runtime/Interiors.ts:138
- 1.1 ms tickInterior @ src/interiors/runtime/Interiors.ts:604
- 1.1 ms walk @ src/interiors/runtime/Interiors.ts:669
- 1.1 ms speaking @ src/audio/core/voices.ts:306

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1097.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 15.2 ms filter @ src/audio/synth/live.ts:37
- 10.9 ms promote @ src/audio/core/voices.ts:231
- 5.4 ms walk @ src/sim/peds.ts:1437
- 5.4 ms dispose @ src/characters/Character.ts:904
- 5.4 ms drawWorldOverlay @ src/ui/map/MiniMap.ts:275
- 4.3 ms unload @ src/interiors/runtime/Interiors.ts:542
- 4.3 ms airUpdate @ src/audio/world/roomTone.ts:80
- 3.3 ms update @ src/ui/hud/GameHud.ts:190
- 3.3 ms update @ src/interiors/runtime/Interiors.ts:138
- 3.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:609
- 3.3 ms gain @ src/audio/synth/live.ts:36

by leaf:
- 544.6 ms getProgramParameter @ (native)
- 80.4 ms texSubImage2D @ (native)
- 37 ms build @ node_modules/three/build/three.tsl.js:1851
- 32.6 ms bufferSubData @ (native)
- 16.3 ms createBiquadFilter @ (native)
- 13 ms renderObject @ node_modules/three/build/three.webgpu.js:26141
- 13 ms bufferData @ (native)
- 12 ms _getChildren @ node_modules/three/build/three.tsl.js:1356

Long animation frames, script time:
- 2095.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 177.1 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]
- 60.2 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]
- 21.2 ms (anon) @ src/ui/screens/SettingsTab.ts:186 [event-listener]
- 19.3 ms (anon) @ src/characters/heads/rocketbox.ts:142 [resolve-promise]

## corwin

Loop sections (mean ms/frame): render submit 162.2 · player+physics+gameplay 12.3 · audio 6.4 · sim 5.5 · missions+companions+parked 5 · input+ui 3.8 · combat bodies+fx+crowd 2.9 · interiors 1.7 · atmosphere+env 0.7 · traffic 0.7

Draw calls p50 1163 (max 1357), triangles p50 8.24 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=8.5 s · 2550 ms · cpu 1523.8 · render submit 1400.6, player+physics+gameplay 76.9, audio 26.6
- t=13.5 s · 1933.3 ms · cpu 636.7 · render submit 595.8, audio 16.4, player+physics+gameplay 8.3
- t=2.1 s · 1499.9 ms · cpu 325.5 · render submit 147, missions+companions+parked 77.6, sim 32

Node-material setup() calls in play (node graphs rebuilt after the first frame): 160
- ×14 Shadow Map [ ID: 350 ]/vehicle:tiverton/LOD/Group/Mesh [ShadowMaterial]
- ×12 Shadow Map [ ID: 350 ]/vehicle:butterfly/LOD/Group/Mesh [ShadowMaterial]
- ×11 Shadow Map [ ID: 350 ]/vehicle:tiverton/LOD/Mesh [ShadowMaterial]
- ×10 Shadow Map [ ID: 350 ]/vehicle:bancroft/LOD/Group/Mesh [ShadowMaterial]
- ×9 Shadow Map [ ID: 350 ]/vehicle:tiverton/LOD/Group/Group/Mesh [ShadowMaterial]
- ×8 Shadow Map [ ID: 350 ]/vehicle:butterfly/LOD/Mesh [ShadowMaterial]
- ×8 Shadow Map [ ID: 350 ]/vehicle:bancroft/LOD/Mesh [ShadowMaterial]
- ×8 vehicle:bancroft/Object3D/Object3D/LOD/Group/Mesh [ShadowMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 319.6 ms ×1 Scene/crowd/character:ped:3958224499/hairMH [MeshPhysicalNodeMaterial]
- 258.6 ms ×1 Scene/crowd/character:ped:4185672187/hairMH [MeshPhysicalNodeMaterial]
- 68.4 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:2488680424/hairMH [MeshPhysicalNodeMaterial]
- 61.2 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:3838375314/hairMH [MeshPhysicalNodeMaterial]
- 29.3 ms ×1 Scene/crowd/character:ped:1010821934/hairMH [MeshPhysicalNodeMaterial]
- 25.9 ms ×1 Scene/crowd/character:ped:2488680424/hairMH [MeshPhysicalNodeMaterial]
- 23.6 ms ×1 Scene/crowd/character:ped:2080003050/hairMH [MeshPhysicalNodeMaterial]
- 21.5 ms ×1 Scene/crowd/character:ped:3838375314/hairMH [MeshPhysicalNodeMaterial]
- 10.7 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:3958224499/hairMH [MeshPhysicalNodeMaterial]
- 7.9 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:4185672187/hairMH [MeshPhysicalNodeMaterial]

Worst main-thread task: 1525.9 ms at t=6.1 s. By src/ owner:
- 982.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 13 ms packVertexBuffers$1 @ src/render/vertexBuffers.ts:26
- 5.4 ms dispose @ src/audio/synth/live.ts:44
- 4.3 ms Vehicle @ src/vehicles/Vehicle.ts:283
- 3.3 ms (anonymous) @ src/physics/Physics.ts:235
- 3.3 ms dentCopy @ src/vehicles/Vehicle.ts:163
- 3.3 ms displaceDent @ src/vehicles/Vehicle.ts:1478
- 3.3 ms partialNormals @ src/vehicles/gen/builder.ts:548

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2342.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 83.7 ms (anonymous) @ src/physics/Physics.ts:235
- 19.6 ms packVertexBuffers$1 @ src/render/vertexBuffers.ts:26
- 15.2 ms filter @ src/audio/synth/live.ts:37
- 14.1 ms pullSpotOnAPath @ src/sim/traffic.ts:1072
- 13 ms drawWorldOverlay @ src/ui/map/MiniMap.ts:275
- 8.7 ms promote @ src/audio/core/voices.ts:231
- 8.7 ms dispose @ src/audio/synth/live.ts:44
- 7.6 ms nearestGreetable @ src/gameplay/index.ts:3549
- 7.6 ms spawnPeds @ src/sim/peds.ts:449
- 7.6 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:609
- 6.5 ms requestNear @ src/characters/crowd/CrowdRenderer.ts:487

by leaf:
- 697.9 ms getProgramParameter @ (native)
- 178.3 ms build @ node_modules/three/build/three.tsl.js:1851
- 81.5 ms bufferSubData @ (native)
- 76.1 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 71.7 ms wasm-function[96] @ 00bc1dde
- 57.6 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 47.8 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 37 ms getCacheKey @ node_modules/three/build/three.tsl.js:1429

Long animation frames, script time:
- 3925.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 252.6 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]
- 52.3 ms (anon) @ src/world/World.ts:152 [event-listener]
- 6.9 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 123.1 · player+physics+gameplay 8.9 · audio 5 · sim 4.2 · input+ui 3.3 · combat bodies+fx+crowd 2.4 · interiors 1.1 · missions+companions+parked 0.7 · world streaming 0.6 · traffic 0.6

Draw calls p50 748 (max 1528), triangles p50 3.66 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=5.6 s · 2716.6 ms · cpu 878.4 · render submit 835.3, player+physics+gameplay 24.1, input+ui 6.3
- t=8.2 s · 1566.6 ms · cpu 722.9 · render submit 668.1, player+physics+gameplay 28.4, input+ui 13.5
- t=10.6 s · 1300 ms · cpu 336.7 · render submit 289.6, player+physics+gameplay 26.8, audio 10.9
- t=22.6 s · 1100 ms · cpu 303.5 · render submit 287.3, player+physics+gameplay 7.1, audio 3
- t=2.9 s · 1766.6 ms · cpu 289.6 · render submit 174, sim 38.5, combat bodies+fx+crowd 28.9
- t=27.7 s · 966.6 ms · cpu 262.1 · render submit 234.1, player+physics+gameplay 9.8, audio 7

Node-material setup() calls in play (node graphs rebuilt after the first frame): 145
- ×18 Shadow Map [ ID: 350 ]/vehicle:tiverton/LOD/Group/Mesh [ShadowMaterial]
- ×11 Shadow Map [ ID: 350 ]/vehicle:tiverton/LOD/Mesh [ShadowMaterial]
- ×11 Shadow Map [ ID: 350 ]/vehicle:bancroft/LOD/Group/Mesh [ShadowMaterial]
- ×8 Shadow Map [ ID: 350 ]/vehicle:bancroft/LOD/Mesh [ShadowMaterial]
- ×4 Shadow Map [ ID: 350 ]/crowd/character:ped#/hairMH [ShadowMaterial]
- ×4 Shadow Map [ ID: 350 ]/vehicle:tiverton/LOD/Group/Group/Mesh [ShadowMaterial]
- ×4 vehicle:tiverton/Object3D/Object3D/LOD/Group/Mesh [ShadowMaterial]
- ×4 Shadow Map [ ID: 350 ]/vehicle:bancroft/LOD/Group/Group/Mesh [ShadowMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 268.6 ms ×1 Scene/crowd/character:ped:864034954/hairMH [MeshPhysicalNodeMaterial]
- 254.7 ms ×1 Scene/crowd/character:ped:943000369/hairMH [MeshPhysicalNodeMaterial]
- 61.3 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:1201049132/hairMH [MeshPhysicalNodeMaterial]
- 26.2 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:864034954/hairMH [MeshPhysicalNodeMaterial]
- 22.1 ms ×1 Scene/crowd/character:ped:1201049132/hairMH [MeshPhysicalNodeMaterial]
- 5.2 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:167582896/hairMH [MeshPhysicalNodeMaterial]
- 3.2 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:2646967450/hairMH [MeshPhysicalNodeMaterial]

Worst main-thread task: 881.5 ms at t=3.0 s. By src/ owner:
- 677.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 16.3 ms (anonymous) @ src/physics/Physics.ts:235
- 5.4 ms drawWorldOverlay @ src/ui/map/MiniMap.ts:275
- 2.2 ms tackleTarget @ src/gameplay/index.ts:3824
- 1.1 ms lawnAt @ src/vegetation/Lawn.ts:54
- 1.1 ms update @ src/world/StreetFurniture.ts:281
- 1.1 ms stepWorld @ src/physics/Physics.ts:132
- 1.1 ms normalizePose @ src/characters/anim/AnimLibrary.ts:119

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2463.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 91.3 ms (anonymous) @ src/physics/Physics.ts:235
- 17.4 ms drawWorldOverlay @ src/ui/map/MiniMap.ts:275
- 17.4 ms filter @ src/audio/synth/live.ts:37
- 14.1 ms packVertexBuffers$1 @ src/render/vertexBuffers.ts:26
- 8.7 ms gain @ src/audio/synth/live.ts:36
- 7.6 ms promote @ src/audio/core/voices.ts:231
- 7.6 ms worklet @ src/audio/synth/live.ts:41
- 7.6 ms nearestGreetable @ src/gameplay/index.ts:3549
- 6.5 ms dispose @ src/audio/synth/live.ts:44
- 5.4 ms fixedUpdate @ src/player/PlayerController.ts:88
- 5.4 ms toShell @ src/world/World.ts:420

by leaf:
- 564.2 ms getProgramParameter @ (native)
- 305.4 ms build @ node_modules/three/build/three.tsl.js:1851
- 82.6 ms wasm-function[96] @ 00bc1dde
- 79.4 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 76.1 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 65.2 ms bufferSubData @ (native)
- 63 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 48.9 ms analyze @ node_modules/three/build/three.tsl.js:1729

Long animation frames, script time:
- 4034.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 213.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]
- 44 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]
- 23.1 ms (anon) @ src/main.ts:933 [user-callback]
- 9 ms (anon) @ src/vehicles/assets.ts:303 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 24.7 · player+physics+gameplay 3.6 · audio 3.3 · sim 2.4 · input+ui 1.4 · missions+companions+parked 0.5 · atmosphere+env 0.4 · interiors 0.4 · combat bodies+fx+crowd 0.4 · world streaming 0.2

Draw calls p50 758 (max 1470), triangles p50 3.76 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 11
- ×6 Shadow Map [ ID: 350 ]/vehicle:bancroft/LOD/Group/Mesh [ShadowMaterial]
- ×1 Scene/hero-stage/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimhigh]
- ×1 Scene/hero-stage/Mesh [veh-wheeltrim-flat-worn-shaped-cab-see-trimhigh]
- ×1 vehicle:bancroft/Object3D/Object3D/LOD/Group/Mesh [ShadowMaterial]
- ×1 Shadow Map [ ID: 350 ]/vehicle:bancroft/LOD/Group/Group/Mesh [ShadowMaterial]
- ×1 Shadow Map [ ID: 354 ]/vehicle:bancroft/LOD/Group/Mesh [ShadowMaterial]

Worst main-thread task: 320.7 ms at t=29.6 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 100 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 39.1 ms dentCopy @ src/vehicles/Vehicle.ts:163
- 3.3 ms drawWorldOverlay @ src/ui/map/MiniMap.ts:275
- 3.3 ms one @ src/vehicles/Vehicle.ts:1497
- 2.2 ms update @ src/audio/core/voices.ts:175
- 2.2 ms filter @ src/audio/synth/live.ts:37
- 2.2 ms promote @ src/audio/core/voices.ts:231
- 2.2 ms partialNormals @ src/vehicles/gen/builder.ts:548
- 2.2 ms vertexTriangles @ src/vehicles/gen/builder.ts:529
- 1.1 ms mark @ src/ui/map/Explored.ts:66
- 1.1 ms update @ src/engine/Driving.ts:335
- 1.1 ms setTimeoutAudio @ src/audio/world/ambience.ts:663

by leaf:
- 37 ms clone @ node_modules/three/build/three.core.js:20616
- 7.6 ms renderObject @ node_modules/three/build/three.webgpu.js:26141
- 6.5 ms bufferSubData @ (native)
- 5.4 ms _needsUpdate @ node_modules/three/build/three.webgpu.js:31236
- 5.4 ms update @ node_modules/three/build/three.webgpu.js:27035
- 4.3 ms build @ node_modules/three/build/three.tsl.js:1851
- 3.3 ms bindBuffer @ (native)
- 3.3 ms get needsGeometryUpdate @ node_modules/three/build/three.webgpu.js:6118

Long animation frames, script time:
- 553.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 31.8 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]
- 29.7 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 26.9 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]

## crowd

Loop sections (mean ms/frame): render submit 26.8 · audio 3.3 · player+physics+gameplay 2.7 · sim 2.5 · input+ui 1.3 · atmosphere+env 0.5 · interiors 0.5 · missions+companions+parked 0.5 · combat bodies+fx+crowd 0.4 · traffic 0.3

Draw calls p50 782 (max 1504), triangles p50 3.64 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=2.9 s · 916.6 ms · cpu 127.3 · render submit 107, sim 6.7, atmosphere+env 4.2

Node-material setup() calls in play (node graphs rebuilt after the first frame): 1
- ×1 Shadow Map [ ID: 350 ]/crowd/character:ped#/hairMH [ShadowMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2.6 ms ×1 Shadow Map [ ID: 350 ]/crowd/character:ped:2172066872/hairMH [MeshPhysicalNodeMaterial]

Worst main-thread task: 130.7 ms at t=2.0 s. By src/ owner:
- 56.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 ms stepPeds @ src/sim/peds.ts:1228
- 2.2 ms filter @ src/audio/synth/live.ts:37
- 2.2 ms (anonymous) @ src/interiors/runtime/Interiors.ts:746
- 1.1 ms update @ src/vehicles/effects.ts:42
- 1.1 ms clearOfObstacles @ src/sim/peds.ts:402
- 1.1 ms step @ src/sim/memory.ts:127
- 1.1 ms (anonymous) @ src/interiors/runtime/Interiors.ts:553

All long tasks (> 50 ms), CPU samples by src/ owner:
- 89.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms dispose @ src/audio/synth/live.ts:44
- 3.3 ms filter @ src/audio/synth/live.ts:37
- 2.2 ms stepWorld @ src/physics/Physics.ts:132
- 2.2 ms stepPeds @ src/sim/peds.ts:1228
- 2.2 ms (anonymous) @ src/interiors/runtime/Interiors.ts:746
- 1.1 ms project @ src/main.ts:1272
- 1.1 ms update @ src/world/StreetFurniture.ts:281
- 1.1 ms step @ src/vehicles/physics.ts:143
- 1.1 ms ray @ src/gameplay/core/boxworld.ts:21
- 1.1 ms walk @ src/sim/peds.ts:1437
- 1.1 ms draw @ src/vehicles/traffic.ts:302

by leaf:
- 26.1 ms texSubImage2D @ (native)
- 6.5 ms bufferSubData @ (native)
- 3.3 ms postMessage @ (native)
- 3.3 ms createBiquadFilter @ (native)
- 3.3 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 2.2 ms getNextRenderItem @ node_modules/three/build/three.webgpu.js:9325
- 2.2 ms getProgramParameter @ (native)
- 2.2 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366

Long animation frames, script time:
- 419.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 47.9 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 18.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]
- 11.8 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]

