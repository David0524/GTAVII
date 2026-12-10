# Perf run 09932958 · low · webgl2

2026-12-10T15:32:08.295Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 15.2 | 59 | 34.3 / 1246 / 2604.2 / **2604.2** | 4 | 13 / 2616.2 | 42 / 2815.9 | 62 / 291.8 / 38.2 | 60.87→352.29 (352.29) | 33.3 / 2683.2 |
| intro | 98.6 | 291 | 12.2 / 46.4 / 84.3 / **10787.1** | 25 | 20 / 10788.7 | 36 / 11604.3 | 38 / 234.4 / 32.9 | 409→360.85 (521.2) | 266.6 / 13899.4 |
| dialogue | 22.8 | 79 | 19.4 / 29.4 / 40 / **72** | 1 | 2 / 276.1 | 0 / 0 | 7 / 12.9 / 3 | 369.83→366.74 (392.39) | 300 / 533.4 |
| walk | 22.3 | 77 | 20.2 / 39 / 48.3 / **103.5** | 1 | 3 / 267.6 | 1 / 3.4 | 9 / 15.6 / 2.6 | 375.07→410.55 (420.04) | 300 / 583.3 |
| diner | 16.1 | 64 | 22.3 / 31.1 / 35.7 / **45** | 0 | 1 / 408.8 | 0 / 0 | 7 / 17.5 / 4 | 399.83→463.75 (463.75) | 266.6 / 583.3 |
| corwin | 14.4 | 54 | 25.2 / 57.9 / 113.2 / **173.5** | 2 | 6 / 235.9 | 0 / 0 | 9 / 59 / 35.4 | 441.26→366.39 (504.91) | 266.7 / 650 |
| car-enter | 10.7 | 27 | 25.3 / 123.5 / 1802.6 / **1802.6** | 3 | 8 / 1807.1 | 16 / 1229.2 | 8 / 94.9 / 22 | 342.78→334.91 (367.39) | 300 / 2683.2 |
| drive | 24.7 | 82 | 24 / 39.3 / 52.4 / **53.3** | 0 | 3 / 317.3 | 0 / 0 | 8 / 17.6 / 2.8 | 286.85→340.26 (341.6) | 300 / 566.7 |
| crowd | 20.9 | 69 | 25.9 / 42.8 / 48.2 / **96.7** | 1 | 1 / 107.3 | 0 / 0 | 11 / 26.4 / 4.3 | 330.45→462.77 (489.19) | 300.1 / 700 |

## boot

Loop sections (mean ms/frame): render submit 211.3 · traffic 52.1 · player+physics+gameplay 23 · sim 7.4 · missions+companions+parked 3.4 · atmosphere+env 1.7 · input+ui 0.8 · combat bodies+fx+crowd 0.8 · audio 0.3 · traffic: car lights 0.3

Draw calls p50 74 (max 199), triangles p50 1.42 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=6.1 s · 2683.2 ms · cpu 2604.2 · render submit 2576.4, player+physics+gameplay 23.3, input+ui 3.8
- t=12.6 s · 2516.7 ms · cpu 1246 · traffic 929.8, render submit 200.2, sim 67.2
- t=3.4 s · 1899.9 ms · cpu 843.4 · render submit 733.1, player+physics+gameplay 97.6, atmosphere+env 9.1
- t=7.3 s · 1200 ms · cpu 256.6 · player+physics+gameplay 164.8, render submit 84.6, audio 5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1566 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 670 ms ×1 Scene/world/chunk_-1_-1/Group/spill [MeshBasicNodeMaterial]
- 130.7 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 73.7 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 62 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 51.8 ms ×3 Scene/signalHeads/signalLens [MeshBasicNodeMaterial]
- 23.1 ms ×1 (outside renderObject)
- 22 ms ×2 RTT [RTT]
- 21.8 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 17.8 ms ×1 Render Pipeline [RenderPipeline]

Worst main-thread task: 2616.2 ms at t=3.5 s. By src/ owner:
- 2498.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 17.5 ms vert @ src/physics/Physics.ts:36
- 5.5 ms compactPieces @ src/physics/Physics.ts:29
- 2.2 ms (anonymous) @ src/main.ts:1420
- 1.1 ms loop @ src/ui/LoadingSkyline.ts:41
- 1.1 ms progressNear @ src/world/World.ts:231
- 1.1 ms lum @ src/render/HdriSky.ts:24
- 1.1 ms update @ src/physics/Physics.ts:92

All long tasks (> 50 ms), CPU samples by src/ owner:
- 3444.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 186.7 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 143.1 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 122.3 ms make @ src/vehicles/gen/builder.ts:386
- 91.7 ms update @ src/physics/Physics.ts:92
- 76.4 ms generate @ src/vehicles/gen/body.ts:66
- 76.4 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 71 ms build @ src/vehicles/gen/builder.ts:183
- 63.3 ms (anonymous) @ src/physics/Physics.ts:184
- 50.2 ms wideOf @ src/sim/traffic.ts:476
- 47 ms tri @ src/vehicles/gen/builder.ts:339
- 37.1 ms vert @ src/physics/Physics.ts:36

by leaf:
- 2597.9 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 183.5 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 127.8 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 91.7 ms make @ src/vehicles/gen/builder.ts:386
- 76.4 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 74.3 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 73.2 ms generate @ src/vehicles/gen/body.ts:66
- 69.9 ms wasm-function[297] @ 00bc1dde

Long animation frames, script time:
- 5403.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 169.8 ms (anon) @ src/vehicles/gen/decals.ts:21 [resolve-promise]
- 167.7 ms (anon) @ src/main.ts:174 [resolve-promise]
- 151.8 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 112.8 ms (anon) http://localhost:41113/assets/main-BnAjn3Kj.js:0
- 101.8 ms (anon) @ src/world/World.ts:146 [event-listener]

## intro

Loop sections (mean ms/frame): render submit 51 · player+physics+gameplay 2.2 · audio 1.4 · sim 1.2 · combat bodies+fx+crowd 0.9 · input+ui 0.6 · atmosphere+env 0.6 · missions+companions+parked 0.5 · traffic 0.4 · interiors 0.4

Draw calls p50 196 (max 282), triangles p50 1.51 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=26.1 s · 13899.4 ms · cpu 10787.1 · render submit 10770.5, player+physics+gameplay 7.6, sim 3.7
- t=29.8 s · 3166.6 ms · cpu 1486.8 · render submit 1470.6, player+physics+gameplay 8.4, sim 3
- t=2.3 s · 683.3 ms · cpu 187 · render submit 105.4, player+physics+gameplay 23.5, combat bodies+fx+crowd 21.6
- t=38.9 s · 449.9 ms · cpu 84.3 · render submit 64.1, traffic 11.1, world streaming 3.9
- t=97.6 s · 316.6 ms · cpu 82.5 · player+physics+gameplay 40.2, missions+companions+parked 14.5, render submit 9.2
- t=5.6 s · 1799.9 ms · cpu 82 · render submit 38, player+physics+gameplay 20.6, sim 13.2
- t=9.6 s · 3683.1 ms · cpu 73.4 · render submit 30.9, player+physics+gameplay 22.2, sim 7.6
- t=3.1 s · 350 ms · cpu 69.8 · render submit 22.3, sim 18.1, audio 9.4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3085.4 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 2727.3 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 1464.9 ms ×1 Scene/Mesh [MeshBasicNodeMaterial]
- 1214.8 ms ×1 Scene/world/chunk_-1_-1/Group/ground [MeshStandardNodeMaterial]
- 1025.9 ms ×1 Scene/warmup/LineSegments [LineBasicNodeMaterial]
- 766.1 ms ×1 Scene/character:char.teddy_arce:74/SkinnedMesh [MeshSSSNodeMaterial]
- 614 ms ×1 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]
- 129.3 ms ×1 Scene/warmup/interiors_warmup/cell_warm [MeshBasicNodeMaterial]
- 103.9 ms ×2 Scene/warmup/interiors_warmup/glass_warm [MeshBasicNodeMaterial]
- 68.6 ms ×3 (outside renderObject)

Worst main-thread task: 10788.7 ms at t=12.7 s. By src/ owner:
- 9700.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms vert @ src/physics/Physics.ts:36
- 2.2 ms query @ src/sim/network.ts:175
- 1.1 ms setVehicleEnvironmentIntensity @ src/vehicles/gen/materials.ts:345
- 1.1 ms compact @ src/physics/Physics.ts:103
- 1.1 ms step @ src/audio/world/footsteps.ts:51
- 1.1 ms step @ src/sim/index.ts:244
- 1.1 ms (anonymous) @ src/vehicles/traffic.ts:302

All long tasks (> 50 ms), CPU samples by src/ owner:
- 11355.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 45.9 ms generate @ src/vehicles/gen/body.ts:66
- 30.6 ms (anonymous) @ src/physics/Physics.ts:184
- 28.4 ms vertexTriangles @ src/vehicles/gen/builder.ts:529
- 25.1 ms layerPieces @ src/characters/build/layering.ts:16
- 24 ms walkPath @ src/sim/peds.ts:1227
- 22.9 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 21.8 ms draw @ src/vehicles/gen/decals.ts:34
- 21.8 ms assemble @ src/characters/build/assemble.ts:49
- 18.6 ms step @ src/sim/index.ts:244
- 18.6 ms drawHornBadge @ src/vehicles/gen/decals.ts:248
- 16.4 ms withInnerSkin @ src/vehicles/gen/builder.ts:410

by leaf:
- 10514.9 ms getProgramParameter @ (native)
- 86.3 ms build @ node_modules/three/build/three.tsl.js:1851
- 47 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 32.8 ms generate @ src/vehicles/gen/body.ts:66
- 30.6 ms fillText @ (native)
- 28.4 ms vertexTriangles @ src/vehicles/gen/builder.ts:529
- 25.1 ms bufferSubData @ (native)
- 25.1 ms layerPieces @ src/characters/build/layering.ts:16

Long animation frames, script time:
- 13842.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 729.8 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 674.8 ms (anon) :-1
- 283.9 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 118.5 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]
- 78.4 ms (anon) @ src/vehicles/assets.ts:208 [event-listener]

## dialogue

Loop sections (mean ms/frame): render submit 8.7 · sim 4.6 · player+physics+gameplay 2.2 · audio 1.6 · combat bodies+fx+crowd 1.2 · input+ui 1 · missions+companions+parked 0.5 · traffic 0.4 · interiors 0.4 · atmosphere+env 0.3

Draw calls p50 262 (max 274), triangles p50 1.62 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=15.9 s · 350 ms · cpu 72 · render submit 22.3, sim 19.2, combat bodies+fx+crowd 13.2

Worst main-thread task: 276.1 ms at t=22.8 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 17.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 ms query @ src/sim/network.ts:175
- 2.2 ms updateCops @ src/engine/CombatantBodies.ts:99
- 1.1 ms update @ src/ui/hud/GameHud.ts:189
- 1.1 ms update @ src/characters/Character.ts:700
- 1.1 ms step @ src/sim/index.ts:244
- 1.1 ms lookAhead @ src/sim/traffic.ts:587
- 1.1 ms stepPeds @ src/sim/peds.ts:800
- 1.1 ms fire @ src/sim/index.ts:691
- 1.1 ms lodV @ src/sim/traffic.ts:1032
- 1.1 ms walk @ src/sim/peds.ts:928
- 1.1 ms (anonymous) @ src/sim/peds.ts:1039

by leaf:
- 2.2 ms query @ src/sim/network.ts:175
- 2.2 ms updateCops @ src/engine/CombatantBodies.ts:99
- 2.2 ms compose @ node_modules/three/build/three.core.js:11024
- 2.2 ms bindVertexArray @ (native)
- 1.1 ms add @ (native)
- 1.1 ms sub @ node_modules/three/build/three.core.js:5066
- 1.1 ms step @ src/sim/index.ts:244
- 1.1 ms lookAhead @ src/sim/traffic.ts:587

Long animation frames, script time:
- 144 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 6.8 ms (anon) @ src/ui/map/MiniMap.ts:248 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 9.1 · player+physics+gameplay 4.6 · sim 4.1 · audio 1.7 · input+ui 1 · combat bodies+fx+crowd 1 · traffic 0.7 · interiors 0.4 · missions+companions+parked 0.4 · atmosphere+env 0.2

Draw calls p50 270 (max 303), triangles p50 1.63 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=6.1 s · 383.3 ms · cpu 103.5 · player+physics+gameplay 87, render submit 8, sim 4.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3.4 ms ×1 Scene/groundItems/item:flower_stand.carnation/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 267.6 ms at t=22.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 48 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 47 ms make @ src/vehicles/gen/builder.ts:386
- 27.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 12 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 5.5 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 5.5 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 4.4 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 4.4 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 3.3 ms rested @ src/render/itemModels.ts:161
- 3.3 ms box @ src/vehicles/gen/builder.ts:126
- 2.2 ms stepPeds @ src/sim/peds.ts:800
- 2.2 ms walk @ src/sim/peds.ts:928

by leaf:
- 45.9 ms make @ src/vehicles/gen/builder.ts:386
- 44.8 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 5.5 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 5.5 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 5.5 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 4.4 ms bufferSubData @ (native)
- 4.4 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 3.3 ms getProgramParameter @ (native)

Long animation frames, script time:
- 195.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 9.9 · sim 3.4 · player+physics+gameplay 2.9 · audio 2.1 · input+ui 1.6 · combat bodies+fx+crowd 1.1 · interiors 0.6 · missions+companions+parked 0.4 · traffic 0.3 · atmosphere+env 0.2

Draw calls p50 293 (max 340), triangles p50 1.57 M

Worst main-thread task: 408.8 ms at t=16.2 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:

by leaf:

Long animation frames, script time:
- 46.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 18.5 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]

## corwin

Loop sections (mean ms/frame): render submit 12.4 · player+physics+gameplay 8 · sim 3.4 · audio 2.8 · missions+companions+parked 1.1 · input+ui 0.8 · interiors 0.7 · combat bodies+fx+crowd 0.7 · world streaming 0.4 · traffic 0.4

Draw calls p50 302 (max 340), triangles p50 1.57 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.7 s · 399.9 ms · cpu 173.5 · render submit 52.3, audio 42.9, missions+companions+parked 27.8
- t=1.6 s · 400 ms · cpu 113.2 · render submit 72.2, player+physics+gameplay 18.1, sim 11.3

Worst main-thread task: 235.9 ms at t=14.4 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 73.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 18.6 ms (anonymous) @ src/physics/Physics.ts:184
- 15.3 ms filter @ src/audio/synth/live.ts:37
- 13.1 ms vert @ src/physics/Physics.ts:36
- 7.6 ms airUpdate @ src/audio/world/roomTone.ts:80
- 5.5 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 4.4 ms unload @ src/interiors/runtime/Interiors.ts:498
- 4.4 ms (anonymous) @ src/sim/parked.ts:113
- 4.4 ms gain @ src/audio/synth/live.ts:36
- 3.3 ms update @ src/physics/Physics.ts:92
- 3.3 ms destroy @ src/main.ts:1608
- 3.3 ms disposeMesh @ src/world/World.ts:345

by leaf:
- 16.4 ms createBiquadFilter @ (native)
- 13.1 ms wasm-function[96] @ 00bc1dde
- 13.1 ms vert @ src/physics/Physics.ts:36
- 8.7 ms bufferSubData @ (native)
- 7.6 ms airUpdate @ src/audio/world/roomTone.ts:80
- 5.5 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 4.4 ms (anonymous) @ src/sim/parked.ts:113
- 4.4 ms createGain @ (native)

Long animation frames, script time:
- 653.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 31.3 ms (anon) @ src/world/World.ts:146 [event-listener]
- 5.6 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 5.6 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 78.7 · player+physics+gameplay 11.5 · sim 3.9 · audio 2.4 · input+ui 0.9 · interiors 0.9 · combat bodies+fx+crowd 0.9 · missions+companions+parked 0.7 · world streaming 0.5 · traffic 0.5

Draw calls p50 293 (max 334), triangles p50 1.56 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=10.3 s · 2683.2 ms · cpu 1802.6 · render submit 1768.9, player+physics+gameplay 20, interiors 4.5
- t=0.7 s · 466.7 ms · cpu 123.5 · render submit 65.2, sim 17.6, audio 11.5
- t=10.7 s · 416.6 ms · cpu 97.6 · render submit 41.6, player+physics+gameplay 35.7, sim 7.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 714.4 ms ×1 Scene/vehicle:butterfly/LOD/Group/Group/Mesh [veh-shut-flat-worn-shaped-cab-see-trimlow]
- 252.5 ms ×1 Scene/vehicle:butterfly/LOD/Group/Mesh [veh-glassF-flat-worn-shaped-cab-see-trimlow]
- 64.6 ms ×1 Scene/vehicle:butterfly/LOD/Group/Mesh [veh-wood-met-worn-shaped-cab-see-trimlow]
- 59.4 ms ×1 Scene/vehicle:butterfly/LOD/Group/Mesh [veh-gauge-flat-worn-shaped-cab-see-trimlow]
- 32.9 ms ×1 vehicle:butterfly/Object3D/Object3D/LOD/Group/Mesh [veh-whitewall-flat-worn-shaped-cab-see-trimlow]
- 28.2 ms ×1 vehicle:butterfly/Object3D/Object3D/LOD/Group/Mesh [veh-chrome-met-worn-shaped-cab-see-trimlow]
- 17.4 ms ×1 Scene/vehicle:butterfly/LOD/Group/Group/Mesh [veh-rubber-met-worn-shaped-cab-see-trimlow]
- 11.1 ms ×1 Scene/vehicle:butterfly/LOD/Group/Group/Mesh [veh-glassL-flat-worn-shaped-cab-see-trimlow]
- 10.7 ms ×1 Scene/vehicle:butterfly/LOD/Group/Group/Mesh [veh-paint-flat-worn-shaped-cab-see-trimlow]
- 7.9 ms ×1 Scene/vehicle:butterfly/LOD/Group/Mesh [veh-vinyl-met-worn-shaped-cab-see-trimlow]

Worst main-thread task: 1807.1 ms at t=7.7 s. By src/ owner:
- 1694.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms vert @ src/physics/Physics.ts:36
- 4.4 ms step @ src/vehicles/physics.ts:143
- 3.3 ms update @ src/physics/Physics.ts:92
- 2.2 ms fixed @ src/engine/Driving.ts:193
- 2.2 ms ShardSystem @ src/vehicles/shards.ts:30
- 2.2 ms sampleContacts @ src/vehicles/physics.ts:338
- 2.2 ms update @ src/characters/Character.ts:700

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1753.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 51.3 ms (anonymous) @ src/physics/Physics.ts:184
- 29.5 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 29.5 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 19.7 ms vert @ src/physics/Physics.ts:36
- 7.6 ms stepPeds @ src/sim/peds.ts:800
- 5.5 ms update @ src/physics/Physics.ts:92
- 5.5 ms walk @ src/sim/peds.ts:928
- 5.5 ms compact @ src/physics/Physics.ts:103
- 4.4 ms step @ src/vehicles/physics.ts:143
- 3.3 ms render @ src/render/PostFX.ts:206
- 3.3 ms query @ src/sim/network.ts:175

by leaf:
- 1190.3 ms getProgramParameter @ (native)
- 72.1 ms build @ node_modules/three/build/three.tsl.js:1851
- 43.7 ms wasm-function[96] @ 00bc1dde
- 30.6 ms getEntry @ node_modules/three/build/three.tsl.js:25117
- 29.5 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 19.7 ms vert @ src/physics/Physics.ts:36
- 18.6 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 13.1 ms getNodeType @ node_modules/three/build/three.tsl.js:1567

Long animation frames, script time:
- 368 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 64.4 ms (anon) @ src/world/World.ts:146 [event-listener]
- 10.2 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]
- 7.1 ms step @ src/ui/map/MiniMap.ts:263 [user-callback]
- 5.1 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 12.4 · player+physics+gameplay 4.9 · sim 3.2 · audio 1.5 · input+ui 0.9 · combat bodies+fx+crowd 0.8 · interiors 0.6 · missions+companions+parked 0.5 · traffic 0.3 · atmosphere+env 0.2

Draw calls p50 374 (max 396), triangles p50 1.73 M

Worst main-thread task: 317.3 ms at t=24.7 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 31.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 7.6 ms update @ src/physics/Physics.ts:92
- 2.2 ms walk @ src/sim/peds.ts:928
- 2.2 ms lookAhead @ src/sim/traffic.ts:587
- 2.2 ms stepPeds @ src/sim/peds.ts:800
- 1.1 ms project @ src/main.ts:1165
- 1.1 ms sampleContacts @ src/vehicles/physics.ts:338
- 1.1 ms update @ src/characters/Character.ts:700
- 1.1 ms ray @ src/gameplay/core/boxworld.ts:21
- 1.1 ms (anonymous) @ src/main.ts:1587
- 1.1 ms spawnVehicles @ src/sim/traffic.ts:207
- 1.1 ms phaseState @ src/sim/network.ts:82

by leaf:
- 2.2 ms walk @ src/sim/peds.ts:928
- 2.2 ms lookAhead @ src/sim/traffic.ts:587
- 2.2 ms stepPeds @ src/sim/peds.ts:800
- 2.2 ms updateMatrixWorld @ node_modules/three/build/three.core.js:13071
- 2.2 ms bufferSubData @ (native)
- 2.2 ms _needsUpdate @ node_modules/three/build/three.webgpu.js:31236
- 2.2 ms (anonymous) @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 2.2 ms updateGroup @ node_modules/three/build/three.webgpu.js:17788

Long animation frames, script time:
- 2106.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 20.5 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 15.6 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]

## crowd

Loop sections (mean ms/frame): render submit 11.2 · player+physics+gameplay 7.9 · sim 3.2 · audio 1.5 · input+ui 1.4 · combat bodies+fx+crowd 1.3 · missions+companions+parked 0.7 · interiors 0.4 · world streaming 0.3 · atmosphere+env 0.2

Draw calls p50 292 (max 298), triangles p50 1.61 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.7 s · 316.7 ms · cpu 96.7 · render submit 30.8, sim 22.5, player+physics+gameplay 10.9

Worst main-thread task: 107.3 ms at t=0.4 s. By src/ owner:
- 10.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.5 ms destroy @ src/main.ts:1608
- 4.4 ms (anonymous) @ src/vehicles/Vehicle.ts:2069
- 3.3 ms sampleContacts @ src/vehicles/physics.ts:338
- 3.3 ms spawnPeds @ src/sim/peds.ts:324
- 2.2 ms (anonymous) @ src/main.ts:1420
- 2.2 ms (anonymous) @ src/vehicles/physics.ts:346
- 2.2 ms update @ src/physics/Physics.ts:92

All long tasks (> 50 ms), CPU samples by src/ owner:
- 10.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.5 ms destroy @ src/main.ts:1608
- 4.4 ms (anonymous) @ src/vehicles/Vehicle.ts:2069
- 3.3 ms sampleContacts @ src/vehicles/physics.ts:338
- 3.3 ms spawnPeds @ src/sim/peds.ts:324
- 2.2 ms (anonymous) @ src/main.ts:1420
- 2.2 ms (anonymous) @ src/vehicles/physics.ts:346
- 2.2 ms update @ src/physics/Physics.ts:92
- 2.2 ms dispose @ src/vehicles/Vehicle.ts:2055
- 2.2 ms releaseHero @ src/vehicles/assets.ts:180
- 2.2 ms weight @ src/sim/archetypes.ts:234
- 2.2 ms (anonymous) @ src/render/itemModels.ts:188

by leaf:
- 5.5 ms bufferSubData @ (native)
- 3.3 ms deleteBuffer @ (native)
- 3.3 ms spawnPeds @ src/sim/peds.ts:324
- 2.2 ms (anonymous) @ src/main.ts:1420
- 2.2 ms (anonymous) @ src/vehicles/physics.ts:346
- 2.2 ms dispose @ node_modules/three/build/three.core.js:19866
- 2.2 ms _deleteEntry @ node_modules/three/build/three.webgpu.js:31278
- 2.2 ms weight @ src/sim/archetypes.ts:234

Long animation frames, script time:
- 370.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 47.9 ms (anon) @ src/world/World.ts:146 [event-listener]

