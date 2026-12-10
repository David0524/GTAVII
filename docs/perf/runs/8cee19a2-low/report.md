# Perf run 8cee19a2 · low · webgl2

2026-12-10T09:53:50.451Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 12.5 | 51 | 41.3 / 1186.8 / 2016.7 / **2016.7** | 4 | 11 / 2024.2 | 38 / 2115.1 | 55 / 219.3 / 25.1 | 69.5→357.52 (357.52) | 33.3 / 2283.3 |
| intro | 93.2 | 180 | 14.5 / 91.2 / 254.3 / **14163.4** | 27 | 33 / 14166 | 72 / 17536.8 | 137 / 1381.7 / 107.7 | 385.06→507.78 (844.36) | 266.7 / 20182.5 |
| dialogue | 23 | 84 | 19.1 / 29.9 / 41.7 / **43.5** | 0 | 1 / 284.7 | 0 / 0 | 31 / 48.4 / 13.1 | 513.43→458.49 (514.75) | 283.3 / 533.2 |
| walk | 22.2 | 78 | 20.8 / 29.5 / 49.2 / **77.3** | 1 | 3 / 350.2 | 1 / 2.3 | 24 / 42.6 / 16.5 | 458.37→452.83 (478.34) | 283.4 / 583.3 |
| diner | 16.3 | 65 | 22.6 / 45.9 / 53.8 / **87.3** | 1 | 5 / 291.5 | 0 / 0 | 16 / 54.6 / 20.1 | 456.17→564.51 (564.7) | 250 / 650 |
| corwin | 13.9 | 43 | 29 / 84.2 / 191.9 / **191.9** | 2 | 12 / 488.1 | 0 / 0 | 23 / 139 / 28.1 | 557.74→745.8 (780.61) | 299.9 / 733.3 |
| car-enter | 5.4 | 13 | 28.9 / 321.4 / 467.2 / **467.2** | 4 | 10 / 474.2 | 0 / 0 | 15 / 174.1 / 31.2 | 766.22→724.17 (838.03) | 400 / 866.6 |
| drive | 25.1 | 87 | 23.2 / 40.3 / 49 / **369.6** | 1 | 3 / 493.5 | 0 / 0 | 9 / 52.3 / 17.7 | 738.08→825.3 (825.3) | 283.4 / 1000 |
| crowd | 21 | 70 | 27.5 / 50.4 / 68 / **78.4** | 0 | 6 / 83.5 | 0 / 0 | 13 / 63.5 / 29.4 | 911.02→771.6 (911.02) | 300 / 866.6 |

## boot

Loop sections (mean ms/frame): render submit 242.2 · traffic 68.2 · player+physics+gameplay 23.4 · missions+companions+parked 8.6 · sim 8 · atmosphere+env 1.4 · input+ui 1 · audio 0.9 · traffic: car lights 0.8 · world streaming 0.2

Draw calls p50 75 (max 199), triangles p50 1.43 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=5.5 s · 2099.9 ms · cpu 2016.7 · render submit 1982.8, player+physics+gameplay 29.3, input+ui 3.7
- t=11.2 s · 2283.3 ms · cpu 1186.8 · traffic 880.5, render submit 164.7, missions+companions+parked 108.1
- t=3.4 s · 1883.3 ms · cpu 875.3 · render submit 795.6, player+physics+gameplay 71.1, atmosphere+env 5.7
- t=7.0 s · 1500 ms · cpu 158.6 · player+physics+gameplay 110.6, render submit 44.8, input+ui 2.6

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1222 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 514.7 ms ×1 Scene/world/chunk_-1_-1/Group/spill [MeshBasicNodeMaterial]
- 53.6 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 52.1 ms ×2 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- 39.3 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 20.1 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 20.1 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 20 ms ×1 Scene/parks/Group/Mesh [MeshStandardNodeMaterial]
- 17.1 ms ×2 RTT [RTT]
- 15.2 ms ×1 Scene/storefronts/storefrontSigns [MeshStandardNodeMaterial]

Worst main-thread task: 2024.2 ms at t=3.5 s. By src/ owner:
- 1960.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 12 ms compactPieces @ src/physics/Physics.ts:29
- 10.9 ms vert @ src/physics/Physics.ts:36
- 3.3 ms update @ src/physics/Physics.ts:92
- 2.2 ms (anonymous) @ src/main.ts:1298
- 2.2 ms compact @ src/physics/Physics.ts:103
- 1.1 ms poll @ src/input/Input.ts:184
- 1.1 ms setLod @ src/world/World.ts:404

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2807.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 182.4 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 169.3 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 138.7 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 122.3 ms make @ src/vehicles/gen/builder.ts:386
- 97.2 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 75.3 ms update @ src/physics/Physics.ts:92
- 75.3 ms build @ src/vehicles/gen/builder.ts:183
- 72.1 ms (anonymous) @ src/physics/Physics.ts:184
- 65.5 ms generate @ src/vehicles/gen/body.ts:66
- 44.8 ms tri @ src/vehicles/gen/builder.ts:339
- 39.3 ms vert @ src/physics/Physics.ts:36

by leaf:
- 2008.2 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 173.6 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 169.3 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 123.4 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 97.2 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 87.4 ms make @ src/vehicles/gen/builder.ts:386
- 68.8 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 62.2 ms generate @ src/vehicles/gen/body.ts:66

Long animation frames, script time:
- 4566.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 168.4 ms (anon) @ src/world/World.ts:146 [event-listener]
- 159.5 ms (anon) @ src/main.ts:154 [resolve-promise]
- 147.1 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]
- 117.9 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 101.8 ms (anon) @ src/vehicles/gen/decals.ts:21 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 150.4 · player+physics+gameplay 4.3 · audio 2.2 · sim 1.8 · missions+companions+parked 1.4 · traffic 1.2 · combat bodies+fx+crowd 1.1 · input+ui 0.7 · atmosphere+env 0.7 · world streaming 0.4

Draw calls p50 215 (max 4975), triangles p50 1.51 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=37.9 s · 20182.5 ms · cpu 14163.4 · render submit 14134.1, audio 8.8, sim 7.8
- t=50.5 s · 12132.8 ms · cpu 10736.7 · render submit 10686.6, sim 31.6, player+physics+gameplay 9.7
- t=3.0 s · 683.3 ms · cpu 254.3 · missions+companions+parked 127.1, render submit 67.6, player+physics+gameplay 28.8
- t=15.2 s · 3999.7 ms · cpu 243.7 · render submit 192.4, audio 21.3, combat bodies+fx+crowd 9.5
- t=3.7 s · 766.7 ms · cpu 204.9 · traffic 107.9, render submit 50.4, sim 28.3
- t=71.7 s · 399.9 ms · cpu 121 · player+physics+gameplay 109.1, render submit 6.6, atmosphere+env 1.2
- t=51.0 s · 500 ms · cpu 109.9 · render submit 94.2, player+physics+gameplay 6.9, sim 3.5
- t=4.6 s · 849.9 ms · cpu 102.9 · render submit 38.9, player+physics+gameplay 24.8, combat bodies+fx+crowd 22.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 4295 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 3942.9 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 1243.3 ms ×1 Scene/world/chunk_-1_-1/Group/ground [MeshStandardNodeMaterial]
- 1187 ms ×1 Scene/warmup/interiors_warmup/cell_warm [MeshBasicNodeMaterial]
- 1082.5 ms ×1 Scene/Mesh [MeshBasicNodeMaterial]
- 800.4 ms ×1 Scene/warmup/vehicle-warmup/vehicle:promenade/LOD/Mesh [veh-vinyl-flat-worn-shaped-cab-see-trimlow]
- 785.8 ms ×1 vehicle-warmup/vehicle:promenade/LOD/Group/Group/veh-morph [veh-shut-met-worn-shaped-cab-see-trimlow]
- 669.5 ms ×1 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]
- 641.1 ms ×1 Scene/warmup/vehicle-warmup/vehicle:stakebed/LOD/Mesh [veh-chrome-met-worn-shaped-cab-see-trimlow]
- 633.4 ms ×1 warmup/vehicle-warmup/vehicle:stakebed/LOD/Group/veh-morph [veh-wood-met-worn-shaped-cab-see-trimlow]

Worst main-thread task: 14166 ms at t=20.1 s. By src/ owner:
- 12730.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.6 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 2.2 ms (anonymous) @ src/main.ts:1298
- 2.2 ms rainRec @ src/audio/world/ambience.ts:236
- 1.1 ms (no src/ frame) raf @ probe.js
- 1.1 ms (anonymous) @ src/physics/Physics.ts:184
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms setAim @ src/characters/Character.ts:379

All long tasks (> 50 ms), CPU samples by src/ owner:
- 21912.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 544.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 393.1 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:78
- 99.4 ms make @ src/vehicles/gen/builder.ts:386
- 68.8 ms (anonymous) @ src/physics/Physics.ts:184
- 63.3 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 52.4 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 47 ms zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 45.9 ms draw @ src/vehicles/gen/decals.ts:34
- 40.4 ms vnoise @ src/vehicles/gen/morphs.ts:13
- 38.2 ms (no src/ frame) getProgramParameter @ (native)
- 38.2 ms layerPieces @ src/characters/build/layering.ts:16

by leaf:
- 15670.2 ms getProgramParameter @ (native)
- 1129.1 ms build @ node_modules/three/build/three.tsl.js:1851
- 544.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 261 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 210.8 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 188.9 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 171.4 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:78
- 124.5 ms getNodeType @ node_modules/three/build/three.tsl.js:1567

Long animation frames, script time:
- 27606.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 2415.6 ms (anon) :-1
- 521.2 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 414 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 252.8 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 125.2 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 9.1 · sim 4 · player+physics+gameplay 2.3 · audio 1.4 · combat bodies+fx+crowd 1.1 · input+ui 1 · traffic 0.5 · missions+companions+parked 0.5 · atmosphere+env 0.3 · interiors 0.2

Draw calls p50 264 (max 282), triangles p50 1.60 M

Worst main-thread task: 284.7 ms at t=23.0 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:

by leaf:

Long animation frames, script time:
- 80.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 10 · sim 3.9 · player+physics+gameplay 2.9 · audio 1.6 · input+ui 1.4 · combat bodies+fx+crowd 1.2 · atmosphere+env 0.5 · missions+companions+parked 0.4 · traffic 0.3 · interiors 0.2

Draw calls p50 269 (max 308), triangles p50 1.65 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=16.8 s · 349.9 ms · cpu 77.3 · sim 23.2, render submit 19.6, player+physics+gameplay 16

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2.3 ms ×1 Scene/groundItems/item:flower_stand.carnation/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 350.2 ms at t=22.2 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 27.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms update @ src/physics/Physics.ts:92
- 1.1 ms (no src/ frame) update @ node_modules/three/build/three.webgpu.js:5083
- 1.1 ms fixedUpdate @ src/player/PlayerController.ts:75
- 1.1 ms free @ src/camera/ThirdPersonCamera.ts:227
- 1.1 ms ray @ src/gameplay/core/boxworld.ts:21
- 1.1 ms stepVehicles @ src/sim/traffic.ts:1039
- 1.1 ms tick @ src/sim/vendors.ts:322
- 1.1 ms pathObstructed @ src/sim/traffic.ts:436
- 1.1 ms draw @ src/vehicles/traffic.ts:257
- 1.1 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 1.1 ms h.set @ src/audio/synth/live.ts:367

by leaf:
- 4.4 ms bufferSubData @ (native)
- 2.2 ms wasm-function[1174] @ 00bc1dde
- 2.2 ms get needsGeometryUpdate @ node_modules/three/build/three.webgpu.js:6118
- 2.2 ms update @ node_modules/three/build/three.webgpu.js:6707
- 2.2 ms (anonymous) @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 2.2 ms bindBuffer @ (native)
- 1.1 ms update @ node_modules/three/build/three.webgpu.js:5083
- 1.1 ms wasm-function[164] @ 00bc1dde

Long animation frames, script time:
- 163.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 11.7 · sim 4.1 · player+physics+gameplay 3.7 · input+ui 2.1 · audio 2 · combat bodies+fx+crowd 1 · interiors 0.6 · missions+companions+parked 0.5 · traffic 0.3 · atmosphere+env 0.2

Draw calls p50 305 (max 353), triangles p50 1.55 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=5.8 s · 333.3 ms · cpu 87.3 · render submit 52, audio 19, player+physics+gameplay 6.9

Worst main-thread task: 291.5 ms at t=16.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 61.2 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 53.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 42.6 ms strandTangentsSteps @ src/characters/render/meshes.ts:31
- 36 ms pullSpotOnAPath @ src/sim/traffic.ts:1005
- 20.7 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 10.9 ms toGeometry @ src/characters/render/meshes.ts:6
- 5.5 ms (anonymous) @ src/interiors/runtime/Interiors.ts:675
- 3.3 ms update @ src/physics/Physics.ts:92
- 3.3 ms ray @ src/physics/Physics.ts:194
- 3.3 ms upload @ src/main.ts:1485
- 3.3 ms stepVehicles @ src/sim/traffic.ts:1039
- 2.2 ms project @ src/main.ts:1043

by leaf:
- 61.2 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 42.6 ms strandTangentsSteps @ src/characters/render/meshes.ts:31
- 36 ms pullSpotOnAPath @ src/sim/traffic.ts:1005
- 20.7 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 5.5 ms project @ node_modules/three/build/three.webgpu.js:22111
- 5.5 ms getX @ node_modules/three/build/three.core.js:17348
- 5.5 ms get @ node_modules/three/build/three.webgpu.js:30599
- 3.3 ms update @ node_modules/three/build/three.webgpu.js:6707

Long animation frames, script time:
- 360 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 192.9 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 5.1 ms (anon) @ src/interiors/runtime/Interiors.ts:92 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 14.7 · player+physics+gameplay 9.9 · sim 4 · audio 2.1 · missions+companions+parked 1.9 · combat bodies+fx+crowd 1.6 · input+ui 1.1 · interiors 0.8 · atmosphere+env 0.5 · world streaming 0.5

Draw calls p50 289 (max 335), triangles p50 1.58 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.7 s · 433.2 ms · cpu 191.9 · render submit 63.8, missions+companions+parked 39.6, combat bodies+fx+crowd 23.4
- t=2.0 s · 349.9 ms · cpu 92.5 · player+physics+gameplay 46.6, render submit 25.4, atmosphere+env 6.8

Worst main-thread task: 488.1 ms at t=6.5 s. By src/ owner:
- 135.4 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 79.7 ms strandTangentsSteps @ src/characters/render/meshes.ts:31
- 27.3 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 18.6 ms toGeometry @ src/characters/render/meshes.ts:6
- 2.2 ms build @ src/characters/Character.ts:199
- 1.1 ms buildSteps @ src/characters/Character.ts:201

All long tasks (> 50 ms), CPU samples by src/ owner:
- 526.3 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 257.7 ms strandTangentsSteps @ src/characters/render/meshes.ts:31
- 164.9 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 99.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 67.7 ms toGeometry @ src/characters/render/meshes.ts:6
- 37.1 ms (anonymous) @ src/physics/Physics.ts:184
- 10.9 ms vert @ src/physics/Physics.ts:36
- 9.8 ms upload @ src/main.ts:1485
- 7.6 ms update @ src/physics/Physics.ts:92
- 4.4 ms destroy @ src/main.ts:1485
- 4.4 ms spawnVehicles @ src/sim/traffic.ts:206
- 4.4 ms update @ src/interiors/runtime/Interiors.ts:124

by leaf:
- 524.2 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 257.7 ms strandTangentsSteps @ src/characters/render/meshes.ts:31
- 164.9 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 31.7 ms wasm-function[96] @ 00bc1dde
- 15.3 ms getY @ node_modules/three/build/three.core.js:17381
- 13.1 ms fromBufferAttribute @ node_modules/three/build/three.core.js:5975
- 12 ms getX @ node_modules/three/build/three.core.js:17348
- 12 ms getZ @ node_modules/three/build/three.core.js:17414

Long animation frames, script time:
- 1505.1 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 935.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 161.2 ms (anon) @ src/world/World.ts:146 [event-listener]
- 6.4 ms (anon) @ src/interiors/runtime/Interiors.ts:92 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 71.5 · player+physics+gameplay 13.6 · sim 8.3 · combat bodies+fx+crowd 2.1 · audio 2.1 · input+ui 1.8 · world streaming 0.8 · missions+companions+parked 0.7 · interiors 0.6 · traffic 0.4

Draw calls p50 309 (max 323), triangles p50 1.61 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=4.4 s · 866.6 ms · cpu 467.2 · render submit 438, player+physics+gameplay 16.7, sim 6.4
- t=5.4 s · 633.3 ms · cpu 321.4 · render submit 303.8, player+physics+gameplay 9.2, sim 2.8
- t=0.9 s · 549.9 ms · cpu 130.4 · render submit 59, sim 27.9, combat bodies+fx+crowd 12.6
- t=4.8 s · 400 ms · cpu 103.1 · sim 45.4, render submit 33.8, player+physics+gameplay 13.7

Worst main-thread task: 474.2 ms at t=3.7 s. By src/ owner:
- 254.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms (anonymous) @ src/physics/Physics.ts:184
- 3.3 ms sampleContacts @ src/vehicles/physics.ts:338
- 3.3 ms update @ src/physics/Physics.ts:92
- 3.3 ms stepVehicles @ src/sim/traffic.ts:1039
- 2.2 ms step @ src/vehicles/physics.ts:143
- 2.2 ms update @ src/engine/Driving.ts:181
- 2.2 ms update @ src/characters/Character.ts:673

All long tasks (> 50 ms), CPU samples by src/ owner:
- 614.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 61.2 ms (anonymous) @ src/physics/Physics.ts:184
- 51.3 ms make @ src/vehicles/gen/builder.ts:386
- 41.5 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:78
- 34.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 27.3 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 17.5 ms vert @ src/physics/Physics.ts:36
- 13.1 ms vertexTriangles @ src/vehicles/gen/builder.ts:529
- 12 ms ensureDentGeo @ src/vehicles/Vehicle.ts:1398
- 6.6 ms update @ src/physics/Physics.ts:92
- 6.6 ms add @ src/sim/network.ts:137
- 5.5 ms (anonymous) @ src/main.ts:1298

by leaf:
- 90.6 ms build @ node_modules/three/build/three.tsl.js:1851
- 54.6 ms wasm-function[96] @ 00bc1dde
- 48 ms make @ src/vehicles/gen/builder.ts:386
- 34.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 27.3 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 26.2 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 17.5 ms vert @ src/physics/Physics.ts:36
- 17.5 ms getEntry @ node_modules/three/build/three.tsl.js:25117

Long animation frames, script time:
- 793.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 120.1 ms (anon) @ src/world/World.ts:146 [event-listener]
- 67.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 16.8 · player+physics+gameplay 5.1 · sim 2.9 · audio 1.8 · input+ui 1.2 · interiors 0.5 · missions+companions+parked 0.5 · combat bodies+fx+crowd 0.5 · traffic 0.3 · atmosphere+env 0.2

Draw calls p50 372 (max 443), triangles p50 1.65 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=-0.0 s · 1000 ms · cpu 369.6 · render submit 329.3, player+physics+gameplay 31.9, audio 3.4

Worst main-thread task: 493.5 ms at t=25.1 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 8.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 1.1 ms project @ src/main.ts:1043
- 1.1 ms update @ src/ui/hud/Onboarding.ts:191
- 1.1 ms (anonymous) @ src/physics/Physics.ts:184
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms peds @ src/gameplay/integration/simAdapter.ts:92
- 1.1 ms query @ src/sim/network.ts:150
- 1.1 ms hyp @ src/sim/geom.ts:173
- 1.1 ms phaseState @ src/sim/network.ts:81
- 1.1 ms nearestPark @ src/audio/world/ambience.ts:178
- 1.1 ms dispose @ src/audio/synth/live.ts:44

by leaf:
- 2.2 ms addUniformUpdateRange @ node_modules/three/build/three.webgpu.js:26875
- 1.1 ms getBoundingClientRect @ (native)
- 1.1 ms update @ src/ui/hud/Onboarding.ts:191
- 1.1 ms wasm-function[96] @ 00bc1dde
- 1.1 ms wasm-function[725] @ 00bc1dde
- 1.1 ms peds @ src/gameplay/integration/simAdapter.ts:92
- 1.1 ms query @ src/sim/network.ts:150
- 1.1 ms hyp @ src/sim/geom.ts:173

Long animation frames, script time:
- 923.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 37.1 ms (anon) @ src/vehicles/assets.ts:148 [event-listener]
- 18.7 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 7.6 ms (anon) @ src/world/World.ts:146 [event-listener]

## crowd

Loop sections (mean ms/frame): render submit 12.2 · player+physics+gameplay 6.9 · sim 4.1 · audio 1.9 · input+ui 1.5 · combat bodies+fx+crowd 1.3 · missions+companions+parked 0.8 · interiors 0.5 · world streaming 0.4 · traffic 0.3

Draw calls p50 296 (max 317), triangles p50 1.61 M

Worst main-thread task: 83.5 ms at t=0.3 s. By src/ owner:
- 7.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.5 ms dispose @ src/vehicles/Vehicle.ts:2013
- 3.3 ms destroy @ src/main.ts:1485
- 2.2 ms update @ src/physics/Physics.ts:92
- 2.2 ms unload @ src/interiors/runtime/Interiors.ts:496
- 2.2 ms update @ src/audio/vehicles/vehicles.ts:362
- 1.1 ms unitDoor @ src/interiors/indexFormat.ts:133
- 1.1 ms nearestDoor @ src/gameplay/index.ts:408

All long tasks (> 50 ms), CPU samples by src/ owner:
- 77.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 17.5 ms vert @ src/physics/Physics.ts:36
- 16.4 ms pullSpotOnAPath @ src/sim/traffic.ts:1005
- 7.6 ms compact @ src/physics/Physics.ts:103
- 6.6 ms update @ src/physics/Physics.ts:92
- 5.5 ms dispose @ src/vehicles/Vehicle.ts:2013
- 5.5 ms (anonymous) @ src/physics/Physics.ts:184
- 5.5 ms loadFamily @ src/audio/assets/bank.ts:87
- 4.4 ms update @ src/audio/vehicles/vehicles.ts:362
- 4.4 ms worklet @ src/audio/synth/live.ts:41
- 3.3 ms project @ src/main.ts:1043
- 3.3 ms destroy @ src/main.ts:1485

by leaf:
- 17.5 ms vert @ src/physics/Physics.ts:36
- 16.4 ms pullSpotOnAPath @ src/sim/traffic.ts:1005
- 12 ms bufferSubData @ (native)
- 7.6 ms compact @ src/physics/Physics.ts:103
- 4.4 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 4.4 ms wasm-function[96] @ 00bc1dde
- 4.4 ms bindFramebuffer @ (native)
- 3.3 ms getBoundingClientRect @ (native)

Long animation frames, script time:
- 639.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 155.3 ms (anon) @ src/world/World.ts:146 [event-listener]
- 33.1 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 6.1 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]
- 5.8 ms (anon) @ src/interiors/runtime/Interiors.ts:92 [event-listener]

