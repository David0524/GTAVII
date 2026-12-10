# Perf run f0202f49 · low · webgl2

2026-12-10T09:20:12.191Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 15.7 | 53 | 52 / 1518.6 / 2266.1 / **2266.1** | 5 | 14 / 2446.6 | 47 / 6107.6 | 60 / 225.2 / 19.9 | 85.49→295.54 (360.17) | 16.7 / 3533.3 |
| intro | 92.5 | 201 | 14 / 71.7 / 2445.5 / **12144.9** | 25 | 24 / 12147.2 | 63 / 16639.1 | 134 / 1256.8 / 96.3 | 373.88→520.92 (736.21) | 266.7 / 16082.7 |
| dialogue | 23.1 | 83 | 19.6 / 43.1 / 53.1 / **53.7** | 0 | 4 / 282.5 | 0 / 0 | 31 / 54.2 / 20.8 | 522.41→494.02 (523.37) | 283.3 / 583.4 |
| walk | 22.3 | 78 | 21.7 / 30.9 / 44.5 / **48** | 0 | 2 / 338.2 | 1 / 3.2 | 21 / 24.7 / 1.6 | 495.71→510.11 (510.11) | 283.4 / 550 |
| diner | 16.1 | 63 | 21.9 / 48.3 / 74.5 / **187.1** | 2 | 6 / 349.9 | 0 / 0 | 12 / 54.6 / 15.5 | 493.54→634.81 (644.65) | 250 / 616.7 |
| corwin | 14 | 48 | 28.6 / 59.9 / 133 / **133** | 1 | 10 / 498 | 0 / 0 | 18 / 71.5 / 21.5 | 640.2→932.8 (945.56) | 283.3 / 766.6 |
| car-enter | 5.3 | 15 | 33.2 / 223.7 / 370.7 / **370.7** | 2 | 8 / 428.2 | 0 / 0 | 9 / 69.7 / 20.3 | 941.53→1020.89 (1031.59) | 333.3 / 833.2 |
| drive | 24.6 | 76 | 29.5 / 53.7 / 316 / **479.6** | 2 | 8 / 548.1 | 0 / 0 | 12 / 124.6 / 31 | 1083.28→1224.68 (1224.68) | 316.7 / 766.7 |
| crowd | 20.7 | 61 | 30.7 / 50.7 / 82 / **98.2** | 1 | 5 / 101.1 | 0 / 0 | 7 / 47.4 / 27 | 1204.32→699.34 (1236.41) | 333.4 / 866.6 |

## boot

Loop sections (mean ms/frame): render submit 322.9 · traffic 49.2 · player+physics+gameplay 20.9 · missions+companions+parked 9.6 · sim 7.7 · combat bodies+fx+crowd 1.9 · input+ui 0.8 · atmosphere+env 0.8 · traffic: car lights 0.4 · world streaming 0.3

Draw calls p50 79 (max 204), triangles p50 1.44 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=5.3 s · 2316.5 ms · cpu 2266.1 · render submit 2232.5, player+physics+gameplay 28.3, input+ui 4.8
- t=15.0 s · 3533.3 ms · cpu 1518.6 · render submit 1477.1, combat bodies+fx+crowd 23, player+physics+gameplay 12
- t=10.8 s · 2166.5 ms · cpu 1035.3 · traffic 734.1, render submit 153.4, missions+companions+parked 121
- t=3.0 s · 1700 ms · cpu 782.3 · render submit 699.3, player+physics+gameplay 73.1, atmosphere+env 5.4
- t=6.8 s · 1433.3 ms · cpu 166.3 · player+physics+gameplay 103.6, render submit 61.4, atmosphere+env 0.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2239.4 ms ×4 Scene/interiors_warmup/Mesh [MeshBasicNodeMaterial]
- 1391.8 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 1369.3 ms ×1 Scene/combatants/character:npc.beat_cop:11475/hair [MeshPhysicalNodeMaterial]
- 653.9 ms ×1 Scene/world/chunk_-1_-1/Group/spill [MeshBasicNodeMaterial]
- 50.6 ms ×2 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- 49.2 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 42.5 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 25.5 ms ×1 Scene/streetLights/Mesh [MeshStandardNodeMaterial]
- 22.8 ms ×1 Scene/parks/Group/Mesh [MeshStandardNodeMaterial]
- 21.6 ms ×2 Scene/streetFurniture/osmSignals/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 2446.6 ms at t=16.0 s. By src/ owner:
- 2331.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.5 ms vert @ src/physics/Physics.ts:36
- 5.5 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 2.2 ms draw @ src/vehicles/traffic.ts:257
- 1.1 ms (anonymous) @ src/main.ts:1266
- 1.1 ms compact @ src/physics/Physics.ts:103
- 1.1 ms stepVehicles @ src/sim/traffic.ts:1039
- 1.1 ms walk @ src/sim/peds.ts:900

All long tasks (> 50 ms), CPU samples by src/ owner:
- 6936.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 221.7 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 124.5 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 122.3 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 105.9 ms make @ src/vehicles/gen/builder.ts:386
- 101.6 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 80.8 ms wideOf @ src/sim/traffic.ts:475
- 79.7 ms (anonymous) @ src/physics/Physics.ts:184
- 76.4 ms update @ src/physics/Physics.ts:92
- 73.2 ms build @ src/vehicles/gen/builder.ts:183
- 66.6 ms generate @ src/vehicles/gen/body.ts:66
- 43.7 ms tri @ src/vehicles/gen/builder.ts:339

by leaf:
- 3698.6 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 2188.4 ms getProgramParameter @ (native)
- 216.2 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 124.5 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 108.1 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 100.5 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 90.6 ms build @ node_modules/three/build/three.tsl.js:1851
- 85.2 ms removeChain @ node_modules/three/build/three.webgpu.js:13405

Long animation frames, script time:
- 4702.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 144.2 ms (anon) @ src/main.ts:154 [resolve-promise]
- 139.3 ms (anon) @ src/world/World.ts:146 [event-listener]
- 134.8 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 106.3 ms (anon) @ src/vehicles/gen/decals.ts:21 [resolve-promise]
- 95.3 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 142.8 · player+physics+gameplay 3.4 · audio 1.7 · missions+companions+parked 1.2 · sim 1.1 · combat bodies+fx+crowd 1 · atmosphere+env 0.8 · traffic 0.8 · input+ui 0.6 · interiors 0.5

Draw calls p50 173 (max 4964), triangles p50 1.48 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=44.7 s · 16082.7 ms · cpu 12144.9 · render submit 12124.8, audio 8.8, player+physics+gameplay 8.1
- t=28.6 s · 13932.7 ms · cpu 11970.3 · render submit 11956.4, player+physics+gameplay 5.7, audio 5.2
- t=-0.0 s · 4166.5 ms · cpu 2445.5 · render submit 2410.9, sim 18.6, player+physics+gameplay 10.3
- t=2.2 s · 583.3 ms · cpu 252.4 · missions+companions+parked 113.9, render submit 63.2, player+physics+gameplay 55.8
- t=45.3 s · 583.3 ms · cpu 146.4 · render submit 134.7, player+physics+gameplay 3.5, audio 3.5
- t=2.7 s · 450 ms · cpu 130.8 · traffic 89.3, sim 16.3, player+physics+gameplay 12.6
- t=68.1 s · 333.4 ms · cpu 109.8 · player+physics+gameplay 98.2, render submit 7.1, atmosphere+env 1.3
- t=91.4 s · 350.1 ms · cpu 86.9 · player+physics+gameplay 38.9, missions+companions+parked 20.9, sim 12.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3125.8 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 2960.9 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 1732.8 ms ×1 Scene/world/chunk_-1_-1/Group/ground [MeshStandardNodeMaterial]
- 1447.5 ms ×1 Scene/Mesh [MeshBasicNodeMaterial]
- 1438.2 ms ×1 Scene/warmup/vehicle-warmup/vehicle:promenade/LOD/Mesh [veh-vinyl-flat-worn-shaped-cab-see-trimlow]
- 993.4 ms ×1 Scene/character:char.teddy_arce:74/SkinnedMesh [MeshSSSNodeMaterial]
- 844.5 ms ×1 vehicle-warmup/vehicle:promenade/LOD/Group/Group/veh-morph [veh-shut-met-worn-shaped-cab-see-trimlow]
- 801.3 ms ×1 Scene/warmup/vehicle-warmup/vehicle:stakebed/LOD/Mesh [veh-chrome-met-worn-shaped-cab-see-trimlow]
- 800.1 ms ×1 warmup/vehicle-warmup/vehicle:stakebed/LOD/Group/veh-morph [veh-wood-met-worn-shaped-cab-see-trimlow]
- 690.5 ms ×1 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]

Worst main-thread task: 12147.2 ms at t=30.4 s. By src/ owner:
- 10374 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms vert @ src/physics/Physics.ts:36
- 2.2 ms osc @ src/audio/synth/live.ts:39
- 2.2 ms packVertexBuffers$1 @ src/render/vertexBuffers.ts:26
- 1.1 ms compact @ src/physics/Physics.ts:103
- 1.1 ms compactPieces @ src/physics/Physics.ts:29
- 1.1 ms free @ src/camera/ThirdPersonCamera.ts:227
- 1.1 ms update @ src/characters/Character.ts:658

All long tasks (> 50 ms), CPU samples by src/ owner:
- 21817.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 79.7 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 39.3 ms (anonymous) @ src/physics/Physics.ts:184
- 26.2 ms vert @ src/physics/Physics.ts:36
- 26.2 ms walkPath @ src/sim/peds.ts:1193
- 24 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 21.8 ms finishTemplate @ src/characters/crowd/CrowdRenderer.ts:354
- 19.7 ms (no src/ frame) getProgramParameter @ (native)
- 17.5 ms layerPieces @ src/characters/build/layering.ts:16
- 16.4 ms buildTemplates @ src/characters/crowd/CrowdRenderer.ts:334
- 15.3 ms computeFields @ src/characters/build/fields.ts:29
- 14.2 ms fixedUpdate @ src/player/PlayerController.ts:75

by leaf:
- 15309.8 ms getProgramParameter @ (native)
- 1078.9 ms build @ node_modules/three/build/three.tsl.js:1851
- 303.6 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 200.9 ms getEntry @ node_modules/three/build/three.tsl.js:25117
- 199.8 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 195.5 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 113.6 ms getNodeType @ node_modules/three/build/three.tsl.js:1567
- 112.5 ms build @ node_modules/three/build/three.tsl.js:12842

Long animation frames, script time:
- 30247.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1713 ms (anon) @ src/vehicles/index.ts:168 [resolve-promise]
- 552.4 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 315.5 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 184.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 118.3 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 9.8 · sim 4.7 · player+physics+gameplay 2 · audio 1.9 · input+ui 1.1 · combat bodies+fx+crowd 1.1 · missions+companions+parked 0.6 · atmosphere+env 0.5 · traffic 0.5 · interiors 0.3

Draw calls p50 263 (max 268), triangles p50 1.60 M

Worst main-thread task: 282.5 ms at t=23.0 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 50.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms walk @ src/sim/peds.ts:900
- 4.4 ms bufferSource @ src/audio/synth/live.ts:54
- 3.3 ms step @ src/sim/index.ts:241
- 3.3 ms withWheels @ src/vehicles/traffic.ts:82
- 2.2 ms update @ src/physics/Physics.ts:92
- 2.2 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 2.2 ms push @ src/vehicles/traffic.ts:26
- 1.1 ms (no src/ frame) raf @ probe.js
- 1.1 ms slowUpdate @ src/ui/hud/GameHud.ts:244
- 1.1 ms fixedUpdate @ src/player/PlayerController.ts:75
- 1.1 ms canEnter @ src/sim/traffic.ts:495

by leaf:
- 5.5 ms bufferSubData @ (native)
- 4.4 ms walk @ src/sim/peds.ts:900
- 4.4 ms connect @ (native)
- 4.4 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 3.3 ms bindBuffer @ (native)
- 3.3 ms get needsGeometryUpdate @ node_modules/three/build/three.webgpu.js:6118
- 3.3 ms step @ src/sim/index.ts:241
- 3.3 ms updateReference @ node_modules/three/build/three.tsl.js:21787

Long animation frames, script time:
- 262.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 10 · sim 4 · player+physics+gameplay 2.7 · audio 2 · input+ui 1.4 · combat bodies+fx+crowd 1 · missions+companions+parked 0.5 · traffic 0.4 · interiors 0.4 · atmosphere+env 0.3

Draw calls p50 269 (max 305), triangles p50 1.63 M

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3.2 ms ×1 Scene/groundItems/item:flower_stand.carnation/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 338.2 ms at t=22.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 19.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms parts$5 @ src/render/itemModels.ts:60
- 2.2 ms crime @ src/gameplay/index.ts:1785
- 1.1 ms update @ src/world/Atmosphere.ts:146
- 1.1 ms update @ src/camera/ThirdPersonCamera.ts:146
- 1.1 ms ray @ src/gameplay/core/boxworld.ts:21
- 1.1 ms emit @ src/gameplay/core/events.ts:12
- 1.1 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 1.1 ms los @ src/gameplay/police/witnesses.ts:108
- 1.1 ms placeName @ src/audio/index.ts:482
- 1.1 ms file @ src/gameplay/police/police.ts:217
- 1.1 ms remember @ src/sim/index.ts:456

by leaf:
- 3.3 ms getProgramParameter @ (native)
- 2.2 ms crime @ src/gameplay/index.ts:1785
- 2.2 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 1.1 ms update @ src/world/Atmosphere.ts:146
- 1.1 ms update @ src/camera/ThirdPersonCamera.ts:146
- 1.1 ms ray @ src/gameplay/core/boxworld.ts:21
- 1.1 ms emit @ src/gameplay/core/events.ts:12
- 1.1 ms (anonymous) @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1

Long animation frames, script time:
- 66.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 13.2 · sim 3.8 · player+physics+gameplay 3.6 · audio 2.3 · input+ui 2 · combat bodies+fx+crowd 1.3 · interiors 0.8 · missions+companions+parked 0.5 · traffic 0.4 · atmosphere+env 0.2

Draw calls p50 303 (max 343), triangles p50 1.56 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.9 s · 416.6 ms · cpu 187.1 · render submit 163.3, player+physics+gameplay 8.3, sim 6.7
- t=5.7 s · 316.7 ms · cpu 74.5 · render submit 25, audio 23, combat bodies+fx+crowd 8.2

Worst main-thread task: 349.9 ms at t=16.1 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 148.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 62.2 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 51.3 ms strandTangents @ src/characters/render/meshes.ts:28
- 27.3 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 14.2 ms toGeometry @ src/characters/render/meshes.ts:5
- 6.6 ms fixedUpdate @ src/player/PlayerController.ts:75
- 4.4 ms airUpdate @ src/audio/world/roomTone.ts:80
- 3.3 ms project @ src/main.ts:1011
- 3.3 ms update @ src/physics/Physics.ts:92
- 3.3 ms (anonymous) @ src/interiors/runtime/material.ts:37
- 3.3 ms (anonymous) @ src/interiors/runtime/Interiors.ts:649
- 3.3 ms walk @ src/sim/peds.ts:900

by leaf:
- 62.2 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 51.3 ms strandTangents @ src/characters/render/meshes.ts:28
- 27.3 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 24 ms build @ node_modules/three/build/three.tsl.js:1851
- 6.6 ms isAssignableExpression @ node_modules/three/build/three.tsl.js:12489
- 6.6 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 6.6 ms bufferSubData @ (native)
- 5.5 ms project @ node_modules/three/build/three.webgpu.js:22111

Long animation frames, script time:
- 488.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 172.2 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 6.2 ms (anon) @ src/audio/assets/bank.ts:70 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 15.1 · player+physics+gameplay 8.4 · sim 3.4 · audio 2.3 · input+ui 1.1 · interiors 1 · missions+companions+parked 0.8 · combat bodies+fx+crowd 0.8 · traffic 0.4 · atmosphere+env 0.2

Draw calls p50 297 (max 338), triangles p50 1.59 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.6 s · 366.6 ms · cpu 133 · render submit 76.1, sim 14.6, player+physics+gameplay 12.7

Worst main-thread task: 498 ms at t=4.7 s. By src/ owner:
- 191.1 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 132.1 ms strandTangents @ src/characters/render/meshes.ts:28
- 56.8 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 20.7 ms toGeometry @ src/characters/render/meshes.ts:5
- 3.3 ms (anonymous) @ src/characters/render/meshes.ts:32
- 1.1 ms buildSkeleton @ src/characters/body/skeleton.ts:5
- 1.1 ms buildSteps @ src/characters/Character.ts:196

All long tasks (> 50 ms), CPU samples by src/ owner:
- 262.1 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 183.5 ms strandTangents @ src/characters/render/meshes.ts:28
- 103.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 79.7 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 31.7 ms (anonymous) @ src/physics/Physics.ts:184
- 30.6 ms toGeometry @ src/characters/render/meshes.ts:5
- 8.7 ms vert @ src/physics/Physics.ts:36
- 5.5 ms update @ src/interiors/runtime/Interiors.ts:124
- 5.5 ms loadFamily @ src/audio/assets/bank.ts:87
- 4.4 ms compact @ src/physics/Physics.ts:103
- 4.4 ms (anonymous) @ src/characters/render/meshes.ts:32
- 4.4 ms hairSkinnedMesh @ src/characters/render/meshes.ts:87

by leaf:
- 262.1 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 183.5 ms strandTangents @ src/characters/render/meshes.ts:28
- 79.7 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 28.4 ms wasm-function[96] @ 00bc1dde
- 10.9 ms bufferData @ (native)
- 9.8 ms bufferSubData @ (native)
- 9.8 ms fromBufferAttribute @ node_modules/three/build/three.core.js:5975
- 8.7 ms vert @ src/physics/Physics.ts:36

Long animation frames, script time:
- 725.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 689.7 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 27.2 ms (anon) @ src/world/World.ts:146 [event-listener]
- 5.2 ms (anon) @ src/interiors/runtime/Interiors.ts:92 [event-listener]
- 5.1 ms (anon) @ src/characters/index.ts:151 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 35 · player+physics+gameplay 14.4 · combat bodies+fx+crowd 9.9 · sim 4.7 · audio 2.7 · input+ui 1.8 · interiors 0.9 · missions+companions+parked 0.7 · world streaming 0.5 · traffic 0.3

Draw calls p50 317 (max 347), triangles p50 1.63 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=4.3 s · 833.2 ms · cpu 370.7 · render submit 339.8, player+physics+gameplay 17.2, audio 5
- t=0.8 s · 550 ms · cpu 223.7 · combat bodies+fx+crowd 127, sim 28.4, player+physics+gameplay 25.7

Worst main-thread task: 428.2 ms at t=5.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 314.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 66.6 ms (anonymous) @ src/physics/Physics.ts:184
- 49.1 ms make @ src/vehicles/gen/builder.ts:386
- 49.1 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:78
- 30.6 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 29.5 ms build @ src/vehicles/gen/builder.ts:183
- 15.3 ms evaluate @ src/characters/body/BodyModel.ts:103
- 15.3 ms vert @ src/physics/Physics.ts:36
- 13.1 ms (anonymous) @ src/characters/build/shoes.ts:343
- 7.6 ms assemble @ src/characters/build/assemble.ts:45
- 5.5 ms walk @ src/sim/peds.ts:900
- 5.5 ms trouserTube @ src/characters/build/garments.ts:396

by leaf:
- 61.2 ms build @ node_modules/three/build/three.tsl.js:1851
- 59 ms wasm-function[96] @ 00bc1dde
- 48 ms make @ src/vehicles/gen/builder.ts:386
- 30.6 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 22.9 ms build @ src/vehicles/gen/builder.ts:183
- 16.4 ms getX @ node_modules/three/build/three.core.js:17348
- 16.4 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 15.3 ms evaluate @ src/characters/body/BodyModel.ts:103

Long animation frames, script time:
- 830.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 18.9 ms (anon) @ src/world/World.ts:146 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 25.6 · player+physics+gameplay 5.9 · sim 3.5 · audio 2.1 · combat bodies+fx+crowd 0.9 · input+ui 0.8 · interiors 0.6 · missions+companions+parked 0.5 · traffic 0.4 · atmosphere+env 0.3

Draw calls p50 366 (max 439), triangles p50 1.73 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=1.4 s · 749.9 ms · cpu 479.6 · render submit 429.3, player+physics+gameplay 33.4, audio 7.4
- t=0.6 s · 666.6 ms · cpu 316 · render submit 297.9, player+physics+gameplay 11, sim 2.6

Worst main-thread task: 548.1 ms at t=24.6 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 650.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 13.1 ms vertexTriangles @ src/vehicles/gen/builder.ts:529
- 12 ms update @ src/physics/Physics.ts:92
- 10.9 ms (anonymous) @ src/physics/Physics.ts:184
- 8.7 ms ensureDentGeo @ src/vehicles/Vehicle.ts:1398
- 4.4 ms vert @ src/physics/Physics.ts:36
- 4.4 ms step @ src/vehicles/physics.ts:143
- 3.3 ms partialNormals @ src/vehicles/gen/builder.ts:548
- 2.2 ms dropDentGeo @ src/vehicles/Vehicle.ts:1416
- 2.2 ms update @ src/interiors/runtime/Interiors.ts:124
- 2.2 ms sampleContacts @ src/vehicles/physics.ts:338
- 2.2 ms displaceDent @ src/vehicles/Vehicle.ts:1432

by leaf:
- 91.7 ms build @ node_modules/three/build/three.tsl.js:1851
- 34.9 ms getEntry @ node_modules/three/build/three.tsl.js:25117
- 25.1 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 24 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 16.4 ms texSubImage3D @ (native)
- 16.4 ms bufferSubData @ (native)
- 14.2 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 14.2 ms Node @ node_modules/three/build/three.tsl.js:757

Long animation frames, script time:
- 1282.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 42.3 ms (anon) @ src/vehicles/assets.ts:148 [event-listener]
- 18.1 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]

## crowd

Loop sections (mean ms/frame): render submit 17.5 · player+physics+gameplay 6.9 · sim 3.9 · input+ui 1.5 · audio 1.3 · interiors 1 · traffic 0.6 · missions+companions+parked 0.5 · combat bodies+fx+crowd 0.5 · atmosphere+env 0.3

Draw calls p50 403 (max 412), triangles p50 1.72 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=9.6 s · 400 ms · cpu 98.2 · render submit 34.3, player+physics+gameplay 27.2, sim 16.9

Worst main-thread task: 101.1 ms at t=9.3 s. By src/ owner:
- 26.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 ms update @ src/physics/Physics.ts:92
- 1.1 ms draw @ src/ui/map/MiniMap.ts:163
- 1.1 ms update @ src/render/HdriSky.ts:104
- 1.1 ms step @ src/vehicles/physics.ts:143
- 1.1 ms (anonymous) @ src/vehicles/physics.ts:346
- 1.1 ms step @ src/sim/index.ts:241
- 1.1 ms stepPeds @ src/sim/peds.ts:773

All long tasks (> 50 ms), CPU samples by src/ owner:
- 102.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 9.8 ms update @ src/physics/Physics.ts:92
- 6.6 ms (anonymous) @ src/vehicles/physics.ts:346
- 5.5 ms (anonymous) @ src/physics/Physics.ts:184
- 4.4 ms step @ src/vehicles/physics.ts:143
- 4.4 ms stepPeds @ src/sim/peds.ts:773
- 3.3 ms update @ src/vehicles/shards.ts:83
- 3.3 ms walk @ src/sim/peds.ts:900
- 3.3 ms (no src/ frame) update @ node_modules/three/build/three.webgpu.js:5083
- 3.3 ms update @ src/interiors/runtime/Interiors.ts:124
- 2.2 ms update @ src/vehicles/Vehicle.ts:986
- 2.2 ms fixed @ src/engine/Driving.ts:169

by leaf:
- 10.9 ms bufferSubData @ (native)
- 5.5 ms update @ node_modules/three/build/three.webgpu.js:27035
- 4.4 ms wasm-function[96] @ 00bc1dde
- 4.4 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 4.4 ms stepPeds @ src/sim/peds.ts:773
- 3.3 ms contactPair @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 3.3 ms wasm-function[348] @ 00bc1dde
- 3.3 ms updateMatrixWorld @ node_modules/three/build/three.core.js:13071

Long animation frames, script time:
- 595.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 8.8 ms (anon) @ src/audio/assets/bank.ts:70 [event-listener]

