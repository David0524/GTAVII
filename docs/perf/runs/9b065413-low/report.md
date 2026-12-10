# Perf run 9b065413 · low · webgl2

2026-12-10T14:16:46.594Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 16.4 | 65 | 36.6 / 1391.6 / 2890.2 / **2890.2** | 5 | 14 / 2901.8 | 40 / 3114 | 56 / 273.3 / 29.2 | 59.85→371.83 (371.83) | 16.7 / 2983.3 |
| intro | 215.8 | 424 | 40.8 / 101.3 / 146 / **26954.8** | 8 | 215 / 26957.3 | 69 / 18083.4 | 200 / 1430.6 / 115.2 | 407.24→243.98 (727.41) | 383.4 / 39898.4 |
| dialogue | 23.3 | 66 | 22 / 30.9 / 55 / **56.6** | 0 | 3 / 324.8 | 0 / 0 | 9 / 38.4 / 23.9 | 252.72→226.13 (255.72) | 366.6 / 650 |
| walk | 22.6 | 65 | 24.6 / 45.5 / 55.6 / **108.2** | 1 | 4 / 293.4 | 1 / 2.7 | 14 / 19.2 / 2.4 | 219.25→255.87 (255.87) | 350 / 683.3 |
| diner | 16.6 | 56 | 25.5 / 47.4 / 58.3 / **62.9** | 0 | 5 / 350.4 | 0 / 0 | 9 / 31.8 / 14.3 | 259.75→265.6 (270.41) | 300 / 649.9 |
| corwin | 14.6 | 45 | 28.4 / 80.5 / 192.1 / **192.1** | 2 | 9 / 387.8 | 0 / 0 | 8 / 39.2 / 12.8 | 258.41→384.85 (384.85) | 316.7 / 683.3 |
| car-enter | 9.7 | 27 | 29.3 / 336.5 / 521.9 / **521.9** | 4 | 8 / 527.2 | 0 / 0 | 8 / 84.4 / 22.3 | 286.06→336.32 (338.16) | 316.7 / 883.3 |
| drive | 24.9 | 82 | 22.9 / 36 / 37.2 / **42.3** | 0 | 1 / 326.3 | 0 / 0 | 7 / 27 / 12.8 | 325.26→343.11 (367.19) | 316.6 / 666.6 |
| crowd | 21.2 | 71 | 22.5 / 34.9 / 37.5 / **59.5** | 0 | 1 / 61.6 | 0 / 0 | 5 / 14.9 / 4.4 | 350.97→372.2 (391.72) | 300 / 566.7 |

## boot

Loop sections (mean ms/frame): render submit 261.1 · traffic 63.2 · player+physics+gameplay 28.6 · sim 8.2 · missions+companions+parked 4.2 · atmosphere+env 2 · input+ui 1.2 · audio 0.5 · world streaming 0.3 · combat bodies+fx+crowd 0.3

Draw calls p50 79 (max 198), triangles p50 1.44 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=7.0 s · 2983.3 ms · cpu 2890.2 · render submit 2861.4, player+physics+gameplay 22.7, input+ui 5.5
- t=15.4 s · 2633.3 ms · cpu 1391.6 · traffic 1073.3, render submit 237.3, missions+companions+parked 53.5
- t=4.1 s · 2383.2 ms · cpu 1104 · render submit 986.1, player+physics+gameplay 105.3, atmosphere+env 7.6
- t=8.7 s · 1616.5 ms · cpu 274.1 · player+physics+gameplay 210.6, render submit 62, input+ui 0.7
- t=12.8 s · 483.3 ms · cpu 161.2 · sim 104.1, render submit 49.2, player+physics+gameplay 5.1

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1482 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 963.7 ms ×1 Scene/world/chunk_-1_-1/Group/spill [MeshBasicNodeMaterial]
- 123.6 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 101.3 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 98.3 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 62.2 ms ×2 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- 45.2 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 25.3 ms ×2 RTT [RTT]
- 19.8 ms ×3 Scene/streetFurniture/osmSignals/Mesh [MeshBasicNodeMaterial]
- 19.7 ms ×1 Render Pipeline [RenderPipeline]

Worst main-thread task: 2901.8 ms at t=4.1 s. By src/ owner:
- 2734.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 11.1 ms vert @ src/physics/Physics.ts:36
- 10 ms compactPieces @ src/physics/Physics.ts:29
- 3.3 ms (anonymous) @ src/main.ts:1403
- 2.2 ms compact @ src/physics/Physics.ts:103
- 2.2 ms update @ src/physics/Physics.ts:92
- 2.2 ms (anonymous) @ src/render/lampLight.ts:56
- 1.1 ms frame @ src/ui/LoadingSkyline.ts:81

All long tasks (> 50 ms), CPU samples by src/ owner:
- 3892 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 228 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 152.3 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 119 ms make @ src/vehicles/gen/builder.ts:386
- 104.5 ms update @ src/physics/Physics.ts:92
- 94.5 ms (anonymous) @ src/physics/Physics.ts:184
- 92.3 ms build @ src/vehicles/gen/builder.ts:183
- 91.2 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 85.6 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 62.3 ms generate @ src/vehicles/gen/body.ts:66
- 54.5 ms vert @ src/physics/Physics.ts:36
- 50 ms tri @ src/vehicles/gen/builder.ts:339

by leaf:
- 2867.8 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 221.3 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 137.9 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 101.2 ms build @ node_modules/three/build/three.tsl.js:1851
- 91.2 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 86.7 ms make @ src/vehicles/gen/builder.ts:386
- 84.5 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 77.8 ms removeChain @ node_modules/three/build/three.webgpu.js:13405

Long animation frames, script time:
- 4870.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 178.1 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 156.6 ms (anon) @ src/main.ts:173 [resolve-promise]
- 149.8 ms (anon) @ src/world/World.ts:146 [event-listener]
- 148.7 ms (anon) http://localhost:34637/assets/main-COCXfMEB.js:0
- 101.4 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 100.9 · sim 3.3 · player+physics+gameplay 2.3 · combat bodies+fx+crowd 1.2 · atmosphere+env 0.7 · traffic 0.7 · missions+companions+parked 0.6 · input+ui 0.5 · world streaming 0.3 · interiors 0.3

Draw calls p50 5018 (max 5028), triangles p50 2.37 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=57.1 s · 39898.4 ms · cpu 26954.8 · render submit 26944.4, sim 4.1, player+physics+gameplay 2
- t=58.4 s · 683.3 ms · cpu 211.9 · render submit 168.1, player+physics+gameplay 32.1, sim 7.1
- t=57.7 s · 649.9 ms · cpu 184.8 · render submit 155.7, sim 16, player+physics+gameplay 5.8
- t=1.4 s · 600 ms · cpu 166.5 · sim 86, render submit 27.7, interiors 25.5
- t=85.2 s · 583.3 ms · cpu 146 · render submit 133.8, sim 4.6, world streaming 2.1
- t=152.5 s · 500.1 ms · cpu 144.9 · render submit 128.1, player+physics+gameplay 7.1, sim 5.9
- t=78.6 s · 566.7 ms · cpu 131.2 · render submit 104.8, sim 12.4, player+physics+gameplay 6.2
- t=102.1 s · 600 ms · cpu 129.6 · render submit 116.7, atmosphere+env 4.5, sim 4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3686.9 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 3324.2 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 1436.2 ms ×1 Scene/warmup/interiors_warmup/cell_warm [MeshBasicNodeMaterial]
- 1339.8 ms ×1 Scene/Mesh [MeshBasicNodeMaterial]
- 1308.2 ms ×1 Scene/warmup/vehicle-warmup/vehicle:promenade/LOD/Mesh [veh-paint-met-worn-shaped-cab-see-trimlow]
- 964.1 ms ×1 Scene/warmup/vehicle-warmup/vehicle:promenade/LOD/Mesh [veh-vinyl-flat-worn-shaped-cab-see-trimlow]
- 918 ms ×1 vehicle-warmup/vehicle:promenade/LOD/Group/Group/veh-morph [veh-shut-met-worn-shaped-cab-see-trimlow]
- 847.6 ms ×1 Scene/warmup/vehicle-warmup/vehicle:stakebed/LOD/Mesh [veh-chrome-met-worn-shaped-cab-see-trimlow]
- 828.7 ms ×1 warmup/vehicle-warmup/vehicle:stakebed/LOD/Group/veh-morph [veh-wood-met-worn-shaped-cab-see-trimlow]
- 739.8 ms ×1 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]

Worst main-thread task: 26957.3 ms at t=19.7 s. By src/ owner:
- 25004.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 10 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 2.2 ms walk @ src/sim/peds.ts:928
- 2.2 ms pathObstructed @ src/sim/traffic.ts:437
- 2.2 ms vertexBufferCount @ src/render/vertexBuffers.ts:19
- 2.2 ms packVertexBuffers$1 @ src/render/vertexBuffers.ts:26
- 2.2 ms (anonymous) @ src/interiors/runtime/material.ts:42
- 1.1 ms (anonymous) @ src/world/Parks.ts:147

All long tasks (> 50 ms), CPU samples by src/ owner:
- 37181.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 702.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 340.3 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:83
- 175.7 ms walk @ src/sim/peds.ts:928
- 115.6 ms make @ src/vehicles/gen/builder.ts:386
- 107.9 ms stepPeds @ src/sim/peds.ts:800
- 100.1 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 99 ms update @ src/physics/Physics.ts:92
- 95.6 ms fixedUpdate @ src/player/PlayerController.ts:75
- 79 ms step @ src/sim/index.ts:244
- 76.7 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 61.2 ms (anonymous) @ src/physics/Physics.ts:184

by leaf:
- 17313.8 ms getProgramParameter @ (native)
- 1407.8 ms build @ node_modules/three/build/three.tsl.js:1851
- 993 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 826.2 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 702.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 596 ms equals @ node_modules/three/build/three.tsl.js:26458
- 513.7 ms bindBufferBase @ (native)
- 493.7 ms _bindUniforms @ node_modules/three/build/three.webgpu.js:38141

Long animation frames, script time:
- 45437.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 2621.7 ms (anon) :-1
- 733.3 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 381.2 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 148.9 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 128.9 ms (anon) @ src/vehicles/gen/decals.ts:21 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 11.1 · sim 4.7 · player+physics+gameplay 2.4 · input+ui 1.7 · combat bodies+fx+crowd 1.6 · traffic 0.5 · missions+companions+parked 0.5 · atmosphere+env 0.4 · interiors 0.2 · world streaming 0.1

Draw calls p50 268 (max 273), triangles p50 1.63 M

Worst main-thread task: 324.8 ms at t=23.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 24.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms walk @ src/sim/peds.ts:928
- 2.2 ms (anonymous) @ src/main.ts:1403
- 2.2 ms query @ src/sim/network.ts:175
- 2.2 ms writeSignalStates @ src/sim/signals.ts:91
- 2.2 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 2.2 ms update @ src/physics/Physics.ts:92
- 1.1 ms tackleTarget @ src/gameplay/index.ts:3824
- 1.1 ms pos @ src/gameplay/index.ts:1129
- 1.1 ms nearestDoor @ src/gameplay/index.ts:408
- 1.1 ms contextAction @ src/gameplay/index.ts:2075
- 1.1 ms update @ src/world/Atmosphere.ts:146

by leaf:
- 4.4 ms bindBufferBase @ (native)
- 3.3 ms walk @ src/sim/peds.ts:928
- 3.3 ms bufferSubData @ (native)
- 2.2 ms query @ src/sim/network.ts:175
- 2.2 ms writeSignalStates @ src/sim/signals.ts:91
- 2.2 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 2.2 ms __wbg_call_187d372bd5fdd4aa @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 1.1 ms tackleTarget @ src/gameplay/index.ts:3824

Long animation frames, script time:
- 193.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 11.3 · player+physics+gameplay 7 · sim 5.1 · combat bodies+fx+crowd 1.4 · input+ui 1.3 · missions+companions+parked 0.5 · traffic 0.4 · atmosphere+env 0.3 · interiors 0.3 · world streaming 0.1

Draw calls p50 273 (max 305), triangles p50 1.65 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=9.0 s · 416.7 ms · cpu 108.2 · player+physics+gameplay 93.3, render submit 7.5, sim 5.3

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2.7 ms ×1 Scene/groundItems/item:flower_stand.carnation/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 293.4 ms at t=22.6 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 54.5 ms make @ src/vehicles/gen/builder.ts:386
- 40 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 33.4 ms build @ src/vehicles/gen/builder.ts:183
- 10 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 8.9 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:83
- 6.7 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 4.4 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 4.4 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 4.4 ms box @ src/vehicles/gen/builder.ts:126
- 4.4 ms add @ src/vehicles/gen/builder.ts:113
- 4.4 ms key @ src/vehicles/gen/builder.ts:437
- 3.3 ms update @ src/physics/Physics.ts:92

by leaf:
- 51.2 ms make @ src/vehicles/gen/builder.ts:386
- 25.6 ms build @ src/vehicles/gen/builder.ts:183
- 10 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 10 ms addGroup @ node_modules/three/build/three.core.js:18737
- 6.7 ms bufferSubData @ (native)
- 6.7 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 4.4 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 4.4 ms add @ src/vehicles/gen/builder.ts:113

Long animation frames, script time:
- 257.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 12.7 · sim 5.4 · player+physics+gameplay 4.3 · input+ui 2.2 · combat bodies+fx+crowd 1.7 · interiors 0.8 · traffic 0.6 · missions+companions+parked 0.6 · atmosphere+env 0.3 · world streaming 0.1

Draw calls p50 288 (max 330), triangles p50 1.55 M

Worst main-thread task: 350.4 ms at t=16.6 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 53.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 8.9 ms walk @ src/sim/peds.ts:928
- 5.6 ms project @ src/main.ts:1148
- 5.6 ms (no src/ frame) raf @ probe.js
- 3.3 ms nearestDoor @ src/gameplay/index.ts:408
- 3.3 ms update @ src/characters/Character.ts:691
- 3.3 ms lookAhead @ src/sim/traffic.ts:587
- 2.2 ms update @ src/physics/Physics.ts:92
- 2.2 ms update @ src/sim/index.ts:222
- 2.2 ms step @ src/sim/index.ts:244
- 2.2 ms draw @ src/vehicles/traffic.ts:257
- 2.2 ms (anonymous) @ src/main.ts:1403

by leaf:
- 8.9 ms walk @ src/sim/peds.ts:928
- 5.6 ms getBoundingClientRect @ (native)
- 5.6 ms raf @ probe.js
- 4.4 ms project @ node_modules/three/build/three.webgpu.js:22111
- 4.4 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 4.4 ms bufferSubData @ (native)
- 4.4 ms multiplyMatrices @ node_modules/three/build/three.core.js:10564
- 3.3 ms nearestDoor @ src/gameplay/index.ts:408

Long animation frames, script time:
- 309.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 5.7 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 13.8 · player+physics+gameplay 12.5 · sim 3.9 · missions+companions+parked 2.9 · input+ui 1.3 · interiors 1.1 · combat bodies+fx+crowd 0.8 · world streaming 0.5 · traffic 0.5 · atmosphere+env 0.2

Draw calls p50 304 (max 323), triangles p50 1.57 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.8 s · 516.6 ms · cpu 192.1 · missions+companions+parked 90.6, render submit 45.5, sim 18.6
- t=2.2 s · 416.7 ms · cpu 95.7 · player+physics+gameplay 76.1, render submit 12, sim 4.1

Worst main-thread task: 387.8 ms at t=14.6 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 133.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 42.3 ms (anonymous) @ src/physics/Physics.ts:184
- 23.4 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 14.5 ms vert @ src/physics/Physics.ts:36
- 12.2 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:83
- 10 ms compact @ src/physics/Physics.ts:103
- 7.8 ms nearestGreetable @ src/gameplay/index.ts:3549
- 7.8 ms withWheels @ src/vehicles/traffic.ts:82
- 6.7 ms update @ src/physics/Physics.ts:92
- 6.7 ms batch @ src/vehicles/traffic.ts:176
- 5.6 ms shadowBake @ src/vehicles/lighting.ts:21
- 5.6 ms draw @ src/vehicles/traffic.ts:257

by leaf:
- 34.5 ms wasm-function[96] @ 00bc1dde
- 23.4 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 21.1 ms bufferSubData @ (native)
- 14.5 ms vert @ src/physics/Physics.ts:36
- 10 ms compact @ src/physics/Physics.ts:103
- 8.9 ms bufferData @ (native)
- 7.8 ms nearestGreetable @ src/gameplay/index.ts:3549
- 6.7 ms batch @ src/vehicles/traffic.ts:176

Long animation frames, script time:
- 700.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 109.6 ms (anon) @ src/world/World.ts:146 [event-listener]
- 27.3 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 42 · player+physics+gameplay 14 · sim 5.7 · combat bodies+fx+crowd 1.4 · input+ui 1 · interiors 0.8 · world streaming 0.6 · missions+companions+parked 0.6 · traffic 0.5 · atmosphere+env 0.2

Draw calls p50 319 (max 320), triangles p50 1.58 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=8.8 s · 883.3 ms · cpu 521.9 · render submit 482.8, player+physics+gameplay 21, sim 13
- t=9.4 s · 566.7 ms · cpu 336.5 · render submit 301.7, player+physics+gameplay 26.9, sim 4.3
- t=1.3 s · 516.6 ms · cpu 112.6 · render submit 44.9, player+physics+gameplay 39.2, sim 23.7
- t=0.7 s · 433.3 ms · cpu 93.1 · render submit 30.4, sim 23, combat bodies+fx+crowd 10.9

Worst main-thread task: 527.2 ms at t=8.0 s. By src/ owner:
- 350.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.7 ms update @ src/physics/Physics.ts:92
- 3.3 ms ShardSystem @ src/vehicles/shards.ts:30
- 3.3 ms sampleContacts @ src/vehicles/physics.ts:338
- 3.3 ms update @ src/engine/Driving.ts:205
- 2.2 ms update @ src/vehicles/Vehicle.ts:998
- 2.2 ms update @ src/characters/Character.ts:691
- 2.2 ms lookAhead @ src/sim/traffic.ts:587

All long tasks (> 50 ms), CPU samples by src/ owner:
- 666.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 57.8 ms (anonymous) @ src/physics/Physics.ts:184
- 24.5 ms vert @ src/physics/Physics.ts:36
- 22.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 12.2 ms update @ src/physics/Physics.ts:92
- 7.8 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:83
- 6.7 ms compact @ src/physics/Physics.ts:103
- 5.6 ms step @ src/sim/wildlife.ts:383
- 4.4 ms spawnVehicles @ src/sim/traffic.ts:207
- 4.4 ms (anonymous) @ src/interiors/runtime/Interiors.ts:503
- 4.4 ms stepVehicles @ src/sim/traffic.ts:1040
- 3.3 ms fixedUpdate @ src/player/PlayerController.ts:75

by leaf:
- 114.5 ms build @ node_modules/three/build/three.tsl.js:1851
- 52.3 ms wasm-function[96] @ 00bc1dde
- 24.5 ms vert @ src/physics/Physics.ts:36
- 24.5 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 22.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 17.8 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 16.7 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 12.2 ms bufferSubData @ (native)

Long animation frames, script time:
- 919.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 49.4 ms (anon) @ src/world/World.ts:146 [event-listener]
- 19.7 ms (anon) :-1

## drive

Loop sections (mean ms/frame): render submit 12.3 · player+physics+gameplay 4.7 · sim 3.5 · input+ui 0.9 · combat bodies+fx+crowd 0.8 · interiors 0.5 · missions+companions+parked 0.5 · traffic 0.3 · atmosphere+env 0.2 · world streaming 0.2

Draw calls p50 296 (max 328), triangles p50 1.59 M

Worst main-thread task: 326.3 ms at t=24.9 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:

by leaf:

Long animation frames, script time:
- 418.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 17 ms (anon) @ src/vehicles/assets.ts:208 [event-listener]

## crowd

Loop sections (mean ms/frame): render submit 10.9 · player+physics+gameplay 6.7 · sim 3.1 · input+ui 0.9 · interiors 0.6 · combat bodies+fx+crowd 0.6 · traffic 0.4 · missions+companions+parked 0.4 · atmosphere+env 0.3 · world streaming 0.1

Draw calls p50 260 (max 281), triangles p50 1.54 M

Worst main-thread task: 61.6 ms at t=0.8 s. By src/ owner:
- 33.4 ms (anonymous) @ src/physics/Physics.ts:184
- 10 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 ms update @ src/physics/Physics.ts:92
- 1.1 ms (anonymous) @ src/gameplay/integration/simAdapter.ts:87
- 1.1 ms (anonymous) @ src/physics/Physics.ts:141
- 1.1 ms finish @ src/physics/Physics.ts:158
- 1.1 ms (anonymous) @ src/physics/Physics.ts:86
- 1.1 ms (anonymous) @ src/vehicles/physics.ts:346

All long tasks (> 50 ms), CPU samples by src/ owner:
- 33.4 ms (anonymous) @ src/physics/Physics.ts:184
- 10 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 ms update @ src/physics/Physics.ts:92
- 1.1 ms (anonymous) @ src/gameplay/integration/simAdapter.ts:87
- 1.1 ms (anonymous) @ src/physics/Physics.ts:141
- 1.1 ms finish @ src/physics/Physics.ts:158
- 1.1 ms (anonymous) @ src/physics/Physics.ts:86
- 1.1 ms (anonymous) @ src/vehicles/physics.ts:346
- 1.1 ms step @ src/vehicles/physics.ts:143
- 1.1 ms play @ src/characters/Character.ts:494
- 1.1 ms (anonymous) @ src/sim/traffic.ts:699
- 1.1 ms cellsNear @ src/sim/network.ts:167

by leaf:
- 28.9 ms wasm-function[96] @ 00bc1dde
- 2.2 ms wasm-function[447] @ 00bc1dde
- 2.2 ms addUniformUpdateRange @ node_modules/three/build/three.webgpu.js:26875
- 1.1 ms (anonymous) @ src/gameplay/integration/simAdapter.ts:87
- 1.1 ms (anonymous) @ src/physics/Physics.ts:141
- 1.1 ms finish @ src/physics/Physics.ts:158
- 1.1 ms wasm-function[437] @ 00bc1dde
- 1.1 ms wasm-function[709] @ 00bc1dde

Long animation frames, script time:
- 99 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

