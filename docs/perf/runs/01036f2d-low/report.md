# Perf run 01036f2d · low · webgl2

2026-12-16T11:44:53.854Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 20.7 | 72 | 71.5 / 1396.4 / 2650.9 / **2650.9** | 7 | 17 / 2668.5 | 64 / 2991.9 | 60 / 375 / 25.3 | 63.75→313.61 (343.12) | 33.2 / 2749.9 |
| intro | 241.6 | 433 | 65.3 / 116.1 / 186.7 / **29114.5** | 4 | 234 / 29117.8 | 91 / 20778.6 | 147 / 1444.5 / 120.8 | 389.47→243.59 (606.5) | 483.4 / 39565.1 |
| dialogue | 23.5 | 66 | 24.2 / 37.5 / 50 / **60.3** | 0 | 4 / 317 | 0 / 0 | 10 / 39.1 / 22.9 | 234.49→224.71 (248.75) | 366.6 / 683.2 |
| walk | 22.9 | 65 | 26.4 / 50.9 / 55.9 / **101** | 1 | 5 / 354.5 | 1 / 3.6 | 14 / 41.8 / 15.5 | 231.12→239.18 (250.49) | 350 / 716.7 |
| diner | 16.7 | 52 | 28.5 / 49.2 / 63.4 / **68.9** | 0 | 5 / 399 | 0 / 0 | 5 / 38.9 / 23.1 | 226.67→279.35 (279.35) | 333.4 / 683.4 |
| corwin | 14.3 | 41 | 31.2 / 82.8 / 231.7 / **231.7** | 2 | 11 / 414.4 | 0 / 0 | 6 / 47.2 / 24.4 | 267.6→372.12 (372.12) | 350.1 / 733.4 |
| car-enter | 9.7 | 24 | 33.7 / 372.5 / 519.9 / **519.9** | 4 | 10 / 525.7 | 0 / 0 | 7 / 107.9 / 33.7 | 374.01→306.37 (374.01) | 366.7 / 916.7 |
| drive | 25 | 75 | 25.7 / 38.4 / 47.3 / **51** | 0 | 3 / 352.9 | 0 / 0 | 5 / 19.7 / 5.7 | 329.64→347.41 (362.6) | 333.4 / 733.3 |
| crowd | 21.2 | 71 | 20.7 / 26 / 28.1 / **29.8** | 0 | 0 / 0 | 0 / 0 | 4 / 15.4 / 4.6 | 352.67→353.98 (381.74) | 300 / 650 |

## boot

Loop sections (mean ms/frame): render submit 255.3 · traffic 52.6 · player+physics+gameplay 24.6 · sim 7.3 · missions+companions+parked 2.8 · audio 1.7 · atmosphere+env 1.6 · input+ui 1.1 · world streaming 0.6 · traffic: car lights 0.4

Draw calls p50 108 (max 228), triangles p50 1.44 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=6.9 s · 2716.5 ms · cpu 2650.9 · render submit 2618.3, player+physics+gameplay 27.2, input+ui 4.6
- t=19.6 s · 2749.9 ms · cpu 1396.4 · traffic 1103.7, render submit 224, missions+companions+parked 42.5
- t=4.2 s · 2450 ms · cpu 1042 · render submit 934, player+physics+gameplay 96.3, atmosphere+env 8.3
- t=11.7 s · 1849.9 ms · cpu 622.7 · render submit 613.1, player+physics+gameplay 7.3, input+ui 1.8
- t=15.4 s · 1183.3 ms · cpu 341.3 · render submit 333.5, player+physics+gameplay 7.3, input+ui 0.2
- t=8.6 s · 1716.6 ms · cpu 304.7 · player+physics+gameplay 214, render submit 85.3, audio 3.8
- t=16.9 s · 650 ms · cpu 267.6 · sim 130.9, render submit 105.9, missions+companions+parked 14.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1608.6 ms ×1 Scene/world/chunk#_-1/Group/plugs [MeshStandardNodeMaterial]
- 149.9 ms ×6 Scene/warmup/Mesh [MeshStandardNodeMaterial]
- 73.6 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 72 ms ×1 Scene/world/exteriors_wu186/ext_shopglass [MeshStandardNodeMaterial]
- 62.8 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 61 ms ×2 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- 55.1 ms ×1 Scene/world/exteriors_wu186/ext_iron [MeshStandardNodeMaterial]
- 53.2 ms ×1 Scene/world/exteriors_wu186/ext_brick [MeshStandardNodeMaterial]
- 50.3 ms ×1 Scene/world/exteriors_wu186/ext_terracotta [MeshStandardNodeMaterial]
- 50 ms ×1 Scene/warmup/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 2668.5 ms at t=4.3 s. By src/ owner:
- 2482.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 12.4 ms compactPieces @ src/physics/Physics.ts:33
- 10.2 ms vert @ src/physics/Physics.ts:49
- 4.5 ms (anonymous) @ src/main.ts:1466
- 2.3 ms compact @ src/physics/Physics.ts:133
- 1.1 ms stepWorld @ src/physics/Physics.ts:119
- 1.1 ms (anonymous) @ src/render/PostFX.ts:149

All long tasks (> 50 ms), CPU samples by src/ owner:
- 4732.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 196.4 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 166 ms make @ src/vehicles/gen/builder.ts:386
- 121.9 ms (anonymous) @ src/physics/Physics.ts:214
- 110.6 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 93.7 ms stepWorld @ src/physics/Physics.ts:119
- 84.7 ms build @ src/vehicles/gen/builder.ts:183
- 83.5 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 62.1 ms wideOf @ src/sim/traffic.ts:483
- 57.6 ms generate @ src/vehicles/gen/body.ts:66
- 49.7 ms tri @ src/vehicles/gen/builder.ts:339
- 48.5 ms vert @ src/physics/Physics.ts:49

by leaf:
- 2707.3 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 649.2 ms get @ node_modules/three/build/three.webgpu.js:34710
- 188.5 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 166 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 145.6 ms build @ node_modules/three/build/three.tsl.js:1851
- 129.8 ms make @ src/vehicles/gen/builder.ts:386
- 93.7 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 86.9 ms wasm-function[96] @ 00bc1dde

Long animation frames, script time:
- 5886.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 197.4 ms (anon) @ src/world/World.ts:151 [event-listener]
- 169.6 ms (anon) @ src/main.ts:176 [resolve-promise]
- 149.6 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 124.2 ms (anon) http://localhost:45965/assets/main-CjjM6RKI.js:0
- 89.5 ms (anon) @ src/sim/index.ts:153 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 114 · audio 2.5 · sim 2.4 · player+physics+gameplay 1.7 · combat bodies+fx+crowd 1.2 · atmosphere+env 0.7 · traffic 0.6 · missions+companions+parked 0.6 · input+ui 0.5 · interiors 0.5

Draw calls p50 7025 (max 7079), triangles p50 3.23 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=56.0 s · 39565.1 ms · cpu 29114.5 · render submit 29093, sim 7, combat bodies+fx+crowd 6.3
- t=162.4 s · 799.9 ms · cpu 303.8 · render submit 283.6, combat bodies+fx+crowd 7.1, audio 3.5
- t=57.0 s · 949.9 ms · cpu 256.5 · render submit 238.2, sim 6.6, audio 4
- t=173.2 s · 716.7 ms · cpu 204.5 · render submit 193.1, sim 6.3, audio 2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 4380.7 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 3701 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 1758.1 ms ×1 vehicle-warmup/vehicle:ladder/LOD/Group/Group/veh-morph [veh-shut-flat-worn-shaped-cab-see-trimlow]
- 1582.7 ms ×1 Scene/world/exteriors_road/ext_manhole [MeshStandardNodeMaterial]
- 1515.2 ms ×1 Scene/warmup/interiors_warmup/cell_warm [MeshBasicNodeMaterial]
- 969.8 ms ×1 warmup/vehicle-warmup/vehicle:hauler/LOD/Group/veh-morph [veh-paint-met-worn-shaped-cab-see-trimlow]
- 944.5 ms ×1 warmup/vehicle-warmup/vehicle:ladder/LOD/Group/veh-morph [veh-chrome-met-worn-shaped-cab-see-trimlow]
- 937.8 ms ×1 Scene/character:char.teddy_arce:74/SkinnedMesh [MeshSSSNodeMaterial]
- 866.5 ms ×1 Scene/warmup/vehicle-warmup/vehicle:ladder/LOD/Mesh [veh-glass-flat-worn-shaped-cab-see-trimlow]
- 757.4 ms ×1 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]

Worst main-thread task: 29117.8 ms at t=17.9 s. By src/ owner:
- 25624.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.8 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 4.5 ms (anonymous) @ src/render/lampLight.ts:56
- 3.4 ms (anonymous) @ src/interiors/runtime/material.ts:37
- 1.1 ms (no src/ frame) raf @ probe.js
- 1.1 ms (anonymous) @ src/main.ts:1466
- 1.1 ms fixedUpdate @ src/player/PlayerController.ts:86
- 1.1 ms (anonymous) @ src/main.ts:1557

All long tasks (> 50 ms), CPU samples by src/ owner:
- 41610.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 215.6 ms mergeByMaterial @ src/vehicles/staticCar.ts:153
- 111.8 ms walk @ src/sim/peds.ts:949
- 111.8 ms make @ src/vehicles/gen/builder.ts:386
- 90.3 ms fixedUpdate @ src/player/PlayerController.ts:86
- 88.1 ms filter @ src/audio/synth/live.ts:37
- 86.9 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:593
- 75.6 ms unpackGeometry @ src/vehicles/geoTransfer.ts:31
- 74.5 ms step @ src/sim/index.ts:285
- 74.5 ms promote @ src/audio/core/voices.ts:228
- 59.8 ms draw @ src/vehicles/traffic.ts:267
- 57.6 ms stepPeds @ src/sim/peds.ts:816

by leaf:
- 18761.7 ms getProgramParameter @ (native)
- 1322.1 ms build @ node_modules/three/build/three.tsl.js:1851
- 1176.4 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 1031.9 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 852.4 ms equals @ node_modules/three/build/three.tsl.js:26458
- 772.2 ms _bindUniforms @ node_modules/three/build/three.webgpu.js:38141
- 701.1 ms bindBufferBase @ (native)
- 543 ms needsRefresh @ node_modules/three/build/three.tsl.js:26944

Long animation frames, script time:
- 52585.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1363.8 ms (anon) :-1
- 871.7 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 329.3 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 220.2 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:290 [event-listener]
- 160.5 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 12.2 · sim 3.8 · player+physics+gameplay 2.4 · audio 2 · input+ui 1.7 · combat bodies+fx+crowd 1.5 · traffic 0.6 · missions+companions+parked 0.6 · interiors 0.4 · atmosphere+env 0.3

Draw calls p50 285 (max 292), triangles p50 1.64 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 1
- ×1 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 317 ms at t=23.5 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 51.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.6 ms withWheels @ src/vehicles/traffic.ts:83
- 5.6 ms inWindow$2 @ src/gameplay/meta/randomEvents.ts:61
- 3.4 ms update @ src/characters/Character.ts:700
- 3.4 ms sampleAt @ src/sim/geom.ts:22
- 3.4 ms push @ src/vehicles/traffic.ts:27
- 2.3 ms tackleTarget @ src/gameplay/index.ts:3824
- 2.3 ms lookAhead @ src/sim/traffic.ts:597
- 2.3 ms sweepers @ src/sim/parking.ts:171
- 2.3 ms compactAlive @ src/sim/index.ts:92
- 2.3 ms step @ src/sim/index.ts:285
- 2.3 ms walk @ src/sim/peds.ts:949

by leaf:
- 5.6 ms inWindow$2 @ src/gameplay/meta/randomEvents.ts:61
- 3.4 ms sampleAt @ src/sim/geom.ts:22
- 3.4 ms update @ node_modules/three/build/three.webgpu.js:27035
- 3.4 ms bufferSubData @ (native)
- 2.3 ms tackleTarget @ src/gameplay/index.ts:3824
- 2.3 ms lookAhead @ src/sim/traffic.ts:597
- 2.3 ms sweepers @ src/sim/parking.ts:171
- 2.3 ms compactAlive @ src/sim/index.ts:92

Long animation frames, script time:
- 276.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 12.4 · player+physics+gameplay 6.9 · sim 3.6 · audio 2 · input+ui 1.5 · combat bodies+fx+crowd 1.5 · missions+companions+parked 0.5 · traffic 0.4 · interiors 0.4 · atmosphere+env 0.2

Draw calls p50 288 (max 308), triangles p50 1.66 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=8.8 s · 416.7 ms · cpu 101 · player+physics+gameplay 83.9, render submit 9.3, sim 2.9

Node-material setup() calls in play (node graphs rebuilt after the first frame): 1
- ×1 Scene/groundItems/item:flower_stand.carnation/contactShadow [MeshBasicNodeMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3.6 ms ×1 Scene/groundItems/item:flower_stand.carnation/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 354.5 ms at t=22.9 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 54.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 53.1 ms make @ src/vehicles/gen/builder.ts:386
- 29.4 ms build @ src/vehicles/gen/builder.ts:183
- 14.7 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 6.8 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 5.6 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 5.6 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 4.5 ms vnoise @ src/vehicles/gen/morphs.ts:13
- 4.5 ms zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 4.5 ms generate @ src/vehicles/gen/body.ts:66
- 3.4 ms promote @ src/audio/core/voices.ts:228
- 3.4 ms tri @ src/vehicles/gen/builder.ts:339

by leaf:
- 48.5 ms make @ src/vehicles/gen/builder.ts:386
- 23.7 ms build @ src/vehicles/gen/builder.ts:183
- 6.8 ms bufferSubData @ (native)
- 6.8 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 6.8 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 5.6 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 5.6 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 4.5 ms vnoise @ src/vehicles/gen/morphs.ts:13

Long animation frames, script time:
- 431.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 6.6 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:290 [event-listener]

## diner

Loop sections (mean ms/frame): render submit 15.8 · sim 3.8 · audio 3.4 · player+physics+gameplay 2.7 · input+ui 2.2 · combat bodies+fx+crowd 1.7 · interiors 1 · missions+companions+parked 0.5 · traffic 0.4 · atmosphere+env 0.3

Draw calls p50 301 (max 359), triangles p50 1.58 M

Worst main-thread task: 399 ms at t=16.7 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 70 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 10.2 ms loadFamily @ src/audio/assets/bank.ts:87
- 3.4 ms acUnitSource @ src/audio/synth/live.ts:329
- 2.3 ms (anonymous) @ src/audio/assets/bank.ts:84
- 2.3 ms nearestPark @ src/audio/world/ambience.ts:178
- 2.3 ms airUpdate @ src/audio/world/roomTone.ts:80
- 2.3 ms update @ src/ui/hud/GameHud.ts:189
- 2.3 ms (anonymous) @ src/audio/assets/bank.ts:122
- 2.3 ms snap @ src/gameplay/integration/simAdapter.ts:90
- 1.1 ms project @ src/main.ts:1211
- 1.1 ms drawWorldOverlay @ src/ui/map/MiniMap.ts:268
- 1.1 ms (no src/ frame) update @ node_modules/three/build/three.webgpu.js:5083

by leaf:
- 10.2 ms bufferSubData @ (native)
- 7.9 ms fetch @ (native)
- 3.4 ms createPeriodicWave @ (native)
- 3.4 ms bindBufferBase @ (native)
- 3.4 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 2.3 ms postMessage @ (native)
- 2.3 ms nearestPark @ src/audio/world/ambience.ts:178
- 2.3 ms airUpdate @ src/audio/world/roomTone.ts:80

Long animation frames, script time:
- 532.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 35.3 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]
- 10.7 ms (anon) @ src/audio/assets/bank.ts:70 [event-listener]
- 6.8 ms (anon) @ src/audio/assets/bank.ts:96 [resolve-promise]

## corwin

Loop sections (mean ms/frame): render submit 16.3 · player+physics+gameplay 10 · sim 4.2 · missions+companions+parked 2.9 · audio 2.7 · input+ui 1.6 · combat bodies+fx+crowd 1.4 · interiors 1 · traffic 0.6 · world streaming 0.4

Draw calls p50 291 (max 318), triangles p50 1.57 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.8 s · 516.7 ms · cpu 231.7 · missions+companions+parked 76, render submit 71.5, interiors 17.9
- t=2.9 s · 466.7 ms · cpu 106 · player+physics+gameplay 49.3, render submit 27.4, sim 8.4

Node-material setup() calls in play (node graphs rebuilt after the first frame): 2
- ×2 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 414.4 ms at t=14.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 129.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 51.9 ms (anonymous) @ src/physics/Physics.ts:214
- 18.1 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 13.5 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 11.3 ms withWheels @ src/vehicles/traffic.ts:83
- 9 ms pump @ src/interiors/runtime/Interiors.ts:352
- 7.9 ms loadFamily @ src/audio/assets/bank.ts:87
- 6.8 ms (anonymous) @ src/main.ts:1466
- 5.6 ms (anonymous) @ src/interiors/runtime/Interiors.ts:503
- 5.6 ms promote @ src/audio/core/voices.ts:228
- 4.5 ms draw @ src/ui/map/MiniMap.ts:163
- 4.5 ms spawnPeds @ src/sim/peds.ts:336

by leaf:
- 42.9 ms wasm-function[96] @ 00bc1dde
- 26 ms bufferSubData @ (native)
- 18.1 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 11.3 ms postMessage @ (native)
- 10.2 ms copy @ node_modules/three/build/three.core.js:17129
- 7.9 ms getX @ node_modules/three/build/three.core.js:17348
- 6.8 ms bindBuffer @ (native)
- 6.8 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288

Long animation frames, script time:
- 873.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 119.4 ms (anon) @ src/world/World.ts:151 [event-listener]
- 60.1 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 6 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:290 [event-listener]
- 5.6 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]

## car-enter

Loop sections (mean ms/frame): render submit 48.9 · player+physics+gameplay 12.8 · sim 5.9 · audio 4.8 · combat bodies+fx+crowd 2.2 · input+ui 1.7 · world streaming 1 · interiors 0.8 · missions+companions+parked 0.6 · traffic 0.4

Draw calls p50 295 (max 334), triangles p50 1.57 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=8.7 s · 916.7 ms · cpu 519.9 · render submit 474.2, player+physics+gameplay 21.9, audio 10
- t=9.3 s · 633.3 ms · cpu 372.5 · render submit 311.8, sim 40, player+physics+gameplay 16.1
- t=0.8 s · 500 ms · cpu 141.4 · render submit 57, player+physics+gameplay 22.3, combat bodies+fx+crowd 20.5
- t=1.4 s · 566.7 ms · cpu 114.1 · render submit 41.5, player+physics+gameplay 20.8, sim 18.5

Node-material setup() calls in play (node graphs rebuilt after the first frame): 63
- ×6 Scene/vehicle:scoop/LOD/Group/Group/Mesh [veh-paint-flat-worn-shaped-cab-see-trimlow]
- ×6 Scene/vehicle:scoop/LOD/Group/Group/Mesh [veh-chrome-met-worn-shaped-cab-see-trimlow]
- ×6 Scene/vehicle:scoop/LOD/Group/Group/Mesh [veh-under-met-worn-shaped-cab-see-trimlow]
- ×6 Scene/vehicle:scoop/LOD/Group/Group/Mesh [veh-shut-flat-worn-shaped-cab-see-trimlow]
- ×4 Scene/vehicle:scoop/LOD/Group/Group/Mesh [veh-trim-met-worn-shaped-cab-see-trimlow]
- ×2 Scene/vehicle:scoop/LOD/Group/Mesh [veh-paint-flat-worn-shaped-cab-see-trimlow]
- ×2 Scene/vehicle:scoop/LOD/Group/Mesh [veh-paintx-flat-worn-shaped-cab-see-trimlow]
- ×2 Scene/vehicle:scoop/LOD/Group/Mesh [veh-chrome-met-worn-shaped-cab-see-trimlow]

Worst main-thread task: 525.7 ms at t=7.9 s. By src/ owner:
- 310.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.5 ms (anonymous) @ src/physics/Physics.ts:214
- 3.4 ms sampleContacts @ src/vehicles/physics.ts:338
- 3.4 ms ShardSystem @ src/vehicles/shards.ts:30
- 3.4 ms step @ src/vehicles/physics.ts:143
- 3.4 ms update @ src/characters/Character.ts:700
- 2.3 ms vert @ src/physics/Physics.ts:49
- 2.3 ms update @ src/engine/Driving.ts:205

All long tasks (> 50 ms), CPU samples by src/ owner:
- 646.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 75.6 ms (anonymous) @ src/physics/Physics.ts:214
- 27.1 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 24.8 ms vert @ src/physics/Physics.ts:49
- 13.5 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 6.8 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:593
- 5.6 ms walk @ src/sim/peds.ts:949
- 5.6 ms update @ src/ui/hud/GameHud.ts:189
- 5.6 ms filter @ src/audio/synth/live.ts:37
- 4.5 ms summary @ src/engine/debug/DebugHud.ts:6
- 4.5 ms dentCopy @ src/vehicles/Vehicle.ts:163
- 3.4 ms toShell @ src/world/World.ts:408

by leaf:
- 106.1 ms build @ node_modules/three/build/three.tsl.js:1851
- 65.5 ms wasm-function[96] @ 00bc1dde
- 27.1 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 24.8 ms vert @ src/physics/Physics.ts:49
- 21.5 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 20.3 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 20.3 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 13.5 ms getEntry @ node_modules/three/build/three.tsl.js:25117

Long animation frames, script time:
- 1233.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 85 ms (anon) @ src/world/World.ts:151 [event-listener]
- 36.6 ms (anon) :-1
- 33 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]
- 24.2 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:290 [event-listener]
- 6 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 14 · player+physics+gameplay 3.7 · sim 3.2 · audio 1.9 · input+ui 0.9 · combat bodies+fx+crowd 0.9 · missions+companions+parked 0.7 · interiors 0.6 · atmosphere+env 0.3 · world streaming 0.3

Draw calls p50 334 (max 350), triangles p50 1.62 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 2
- ×1 Scene/vehicle:scoop/LOD/Group/Group/Mesh [veh-chrome-met-worn-shaped-cab-see-trimlow]
- ×1 Scene/vehicle:scoop/LOD/Group/Group/Mesh [veh-under-met-worn-shaped-cab-see-trimlow]

Worst main-thread task: 352.9 ms at t=25.0 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 28.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.4 ms stepWorld @ src/physics/Physics.ts:119
- 2.3 ms normalizePose @ src/characters/anim/AnimLibrary.ts:119
- 2.3 ms update @ src/audio/index.ts:211
- 2.3 ms update @ src/gameplay/props/furniture.ts:36
- 1.1 ms trav @ src/ui/hud/GameHud.ts:173
- 1.1 ms shortStreet @ src/ui/map/grid.ts:26
- 1.1 ms (anonymous) @ src/main.ts:1500
- 1.1 ms (anonymous) @ src/vehicles/physics.ts:246
- 1.1 ms step @ src/sim/index.ts:285
- 1.1 ms (anonymous) @ src/main.ts:242
- 1.1 ms walk @ src/sim/peds.ts:949

by leaf:
- 3.4 ms bufferSubData @ (native)
- 2.3 ms wasm-function[901] @ 00bc1dde
- 2.3 ms normalizePose @ src/characters/anim/AnimLibrary.ts:119
- 2.3 ms update @ src/audio/index.ts:211
- 2.3 ms update @ src/gameplay/props/furniture.ts:36
- 2.3 ms _needsUpdate @ node_modules/three/build/three.webgpu.js:31236
- 2.3 ms update @ node_modules/three/build/three.webgpu.js:27035
- 1.1 ms querySelector @ (native)

Long animation frames, script time:
- 636.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 34.5 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 13.3 ms (anon) @ src/vehicles/assets.ts:208 [event-listener]

## crowd

Loop sections (mean ms/frame): render submit 10.3 · player+physics+gameplay 3.3 · sim 2.7 · audio 1.4 · input+ui 0.8 · interiors 0.6 · missions+companions+parked 0.4 · combat bodies+fx+crowd 0.4 · traffic 0.3 · atmosphere+env 0.2

Draw calls p50 254 (max 298), triangles p50 1.56 M

Long animation frames, script time:
- 42.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

