# Perf run 3b5f0aa0 · low · webgl2

2026-12-10T05:49:16.265Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 13.1 | 55 | 86 / 2034.7 / 2086.1 / **2086.1** | 3 | 12 / 2100.8 | 39 / 2341.8 | 72 / 203.6 / 22.4 | 170.16→480.95 (480.95) | 16.7 / 3216.5 |
| intro | 92.2 | 338 | 11.1 / 36.5 / 138.6 / **2035.3** | 19 | 17 / 2036.9 | 9 / 1940.9 | 32 / 164.4 / 35.1 | 380.7→375.87 (546.67) | 250 / 4166.6 |
| dialogue | 23.1 | 78 | 20.5 / 40.8 / 45 / **146.1** | 1 | 2 / 264.1 | 0 / 0 | 10 / 39.3 / 14 | 360.85→375.44 (394.11) | 299.9 / 483.3 |
| walk | 22.3 | 76 | 20.3 / 33.5 / 37.4 / **41.4** | 0 | 1 / 208 | 1 / 3 | 7 / 14 / 4.1 | 358.1→402.51 (402.51) | 299.9 / 533.3 |
| diner | 18.9 | 62 | 21.6 / 63.1 / 77.4 / **1440.1** | 3 | 7 / 1447.4 | 9 / 1301.8 | 11 / 73 / 20.3 | 381.3→487.86 (498.65) | 266.6 / 2916.5 |
| corwin | 13.9 | 52 | 23 / 92.4 / 108.7 / **281.2** | 4 | 8 / 318 | 7 / 52.3 | 20 / 85.8 / 20.9 | 481.67→785.06 (793.47) | 250.1 / 616.6 |
| car-enter | 10 | 13 | 24.2 / 156.2 / 5967.7 / **5967.7** | 4 | 7 / 5972.4 | 37 / 5405.3 | 10 / 65.9 / 19.9 | 796.66→869.24 (869.24) | 333.3 / 6416.5 |
| drive | 25 | 69 | 25.1 / 51.1 / 2257 / **2346.7** | 3 | 6 / 2348.4 | 41 / 3934.8 | 12 / 130.6 / 21.6 | 888.48→574.39 (1003.01) | 283.2 / 3333.2 |
| crowd | 20.6 | 74 | 22.3 / 45.5 / 125.7 / **154.8** | 3 | 4 / 156.4 | 6 / 25.6 | 14 / 38.4 / 6.5 | 602.56→745 (765.43) | 283.3 / 583.3 |

## boot

Loop sections (mean ms/frame): render submit 266.6 · traffic 138.9 · player+physics+gameplay 36.3 · missions+companions+parked 14.9 · sim 9.4 · atmosphere+env 2 · input+ui 1.3 · audio 1 · traffic: car lights 0.7 · world streaming 0.4

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=5.6 s · 2166.6 ms · cpu 2086.1 · render submit 2043.7, player+physics+gameplay 38.5, input+ui 3.1
- t=12.4 s · 3216.5 ms · cpu 2034.7 · traffic 1665.2, render submit 175.2, missions+companions+parked 171.6
- t=3.5 s · 1933.2 ms · cpu 853 · render submit 768.4, player+physics+gameplay 76.8, atmosphere+env 5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1284.8 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 573.9 ms ×1 Scene/world/chunk_-1_-1/Group/spill [MeshBasicNodeMaterial]
- 98 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 81.4 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 48 ms ×2 Scene/vehicle-traffic/Mesh [MeshStandardNodeMaterial]
- 25.6 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 22.4 ms ×2 RTT [RTT]
- 22.4 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 15.3 ms ×3 Scene/streetFurniture/osmSignals/Mesh [MeshBasicNodeMaterial]
- 14.4 ms ×1 Scene/Mesh [NodeMaterial]

Worst main-thread task: 2100.8 ms at t=3.6 s. By src/ owner:
- 2040.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 7.6 ms vert @ src/physics/Physics.ts:36
- 6.5 ms compactPieces @ src/physics/Physics.ts:29
- 3.3 ms compact @ src/physics/Physics.ts:103
- 2.2 ms (anonymous) @ src/render/lampLight.ts:56
- 2.2 ms eq @ src/render/lampLight.ts:74
- 1.1 ms (anonymous) @ src/main.ts:1250
- 1.1 ms update @ src/physics/Physics.ts:92

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2905.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 354.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 349.9 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 238.7 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 173.3 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 161.3 ms make @ src/vehicles/gen/builder.ts:385
- 98.1 ms wideOf @ src/sim/traffic.ts:475
- 91.6 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 82.8 ms (anonymous) @ src/physics/Physics.ts:182
- 79.6 ms update @ src/physics/Physics.ts:92
- 79.6 ms build @ src/vehicles/gen/builder.ts:183
- 77.4 ms generate @ src/vehicles/gen/body.ts:66

by leaf:
- 2181.1 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 354.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 334.6 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 162.4 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 140.6 ms make @ src/vehicles/gen/builder.ts:385
- 98.1 ms wideOf @ src/sim/traffic.ts:475
- 91.6 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 74.1 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57

Long animation frames, script time:
- 3660.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 166.2 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 157.8 ms (anon) @ src/main.ts:153 [resolve-promise]
- 152.4 ms (anon) @ src/world/World.ts:146 [event-listener]
- 142.5 ms (anon) http://localhost:43349/assets/main-BavtW60R.js:0
- 90.1 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 14.4 · player+physics+gameplay 1.6 · audio 1.1 · traffic 1 · missions+companions+parked 1 · combat bodies+fx+crowd 1 · atmosphere+env 0.6 · input+ui 0.5 · sim 0.5 · interiors 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=3.6 s · 3383.3 ms · cpu 2035.3 · render submit 1936, combat bodies+fx+crowd 62.4, missions+companions+parked 16.2
- t=4.7 s · 666.7 ms · cpu 267.9 · missions+companions+parked 177.8, player+physics+gameplay 36.7, render submit 28.9
- t=8.0 s · 500 ms · cpu 239.9 · traffic 136.8, render submit 79.7, combat bodies+fx+crowd 11
- t=5.8 s · 533.2 ms · cpu 138.6 · traffic 76.3, render submit 40.7, player+physics+gameplay 11.7
- t=12.1 s · 4166.6 ms · cpu 124.2 · render submit 88.2, audio 15.1, player+physics+gameplay 10.2
- t=4.1 s · 433.3 ms · cpu 84.9 · render submit 45, sim 17.9, player+physics+gameplay 10.6
- t=6.6 s · 450 ms · cpu 80 · render submit 33.5, combat bodies+fx+crowd 18.6, sim 14.3
- t=7.5 s · 433.3 ms · cpu 71.6 · render submit 32.3, player+physics+gameplay 15.6, sim 8.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1290.9 ms ×1 Scene/combatants/character:npc.beat_cop:11475/hair [MeshPhysicalNodeMaterial]
- 526.2 ms ×1 Scene/gunplay-fx/fx-decals [MeshBasicNodeMaterial]
- 97.6 ms ×3 (outside renderObject)
- 17.1 ms ×1 Scene/combatants/character:npc.beat_cop:11475/SkinnedMesh [MeshSSSNodeMaterial]
- 3.5 ms ×1 Scene/gunplay-fx/fx-tracers [LineBasicNodeMaterial]
- 3.3 ms ×1 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- 2.3 ms ×1 Scene/gunplay-fx/fx-dust [MeshBasicNodeMaterial]

Worst main-thread task: 2036.9 ms at t=0.4 s. By src/ owner:
- 1906.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.5 ms computeFields @ src/characters/build/fields.ts:29
- 5.4 ms (anonymous) @ src/physics/Physics.ts:182
- 4.4 ms stepVehicles @ src/sim/traffic.ts:1039
- 4.4 ms trouserTube @ src/characters/build/garments.ts:396
- 4.4 ms (anonymous) @ src/characters/build/shoes.ts:343
- 3.3 ms closestOnPoly @ src/mission/places.ts:136
- 3.3 ms cross @ src/mission/places.ts:80

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2277 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 74.1 ms make @ src/vehicles/gen/builder.ts:385
- 59.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 57.8 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 55.6 ms (anonymous) @ src/physics/Physics.ts:182
- 55.6 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 54.5 ms (no src/ frame) getProgramParameter @ (native)
- 28.3 ms walkPath @ src/sim/peds.ts:1193
- 17.4 ms generate @ src/vehicles/gen/body.ts:66
- 15.3 ms computeFields @ src/characters/build/fields.ts:29
- 15.3 ms push @ src/characters/build/MeshBuilder.ts:9
- 15.3 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466

by leaf:
- 1854.1 ms getProgramParameter @ (native)
- 67.6 ms make @ src/vehicles/gen/builder.ts:385
- 59.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 50.1 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 46.9 ms wasm-function[96] @ 00bc1dde
- 37.1 ms createBuffer @ (native)
- 28.3 ms walkPath @ src/sim/peds.ts:1193
- 22.9 ms build @ node_modules/three/build/three.tsl.js:1851

Long animation frames, script time:
- 5933.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 571.7 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 314.4 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 99 ms (anon) @ src/vehicles/gen/decals.ts:21 [resolve-promise]
- 76.9 ms (anon) @ src/gameplay/scene/narrativeContent.ts:47 [resolve-promise]
- 66.6 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]

## dialogue

Loop sections (mean ms/frame): render submit 10 · sim 4.6 · player+physics+gameplay 1.9 · traffic 1.9 · audio 1.6 · input+ui 1.2 · combat bodies+fx+crowd 1.1 · missions+companions+parked 0.5 · interiors 0.4 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=6.6 s · 466.6 ms · cpu 146.1 · traffic 123.6, render submit 10.7, sim 6.2

Worst main-thread task: 264.1 ms at t=23.1 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 59.9 ms make @ src/vehicles/gen/builder.ts:385
- 41.4 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 14.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 10.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms build @ src/vehicles/gen/builder.ts:183
- 3.3 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 3.3 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 2.2 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 2.2 ms tri @ src/vehicles/gen/builder.ts:336
- 2.2 ms l @ src/vehicles/gen/morphs.ts:17
- 2.2 ms vnoise @ src/vehicles/gen/morphs.ts:13
- 2.2 ms shadowBake @ src/vehicles/lighting.ts:21

by leaf:
- 57.8 ms make @ src/vehicles/gen/builder.ts:385
- 28.3 ms getX @ node_modules/three/build/three.core.js:17348
- 14.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 3.3 ms build @ src/vehicles/gen/builder.ts:183
- 3.3 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 3.3 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 3.3 ms getZ @ node_modules/three/build/three.core.js:17414
- 2.2 ms extractRegions @ src/vehicles/gen/builder.ts:371

Long animation frames, script time:
- 185.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 10 · sim 3.3 · player+physics+gameplay 2.6 · audio 2.1 · input+ui 1 · combat bodies+fx+crowd 1 · missions+companions+parked 0.5 · traffic 0.4 · interiors 0.3 · atmosphere+env 0.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3 ms ×1 Scene/groundItems/item:flower_stand.carnation/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 208 ms at t=22.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:

by leaf:

Long animation frames, script time:
- 33.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 35.1 · sim 3.9 · player+physics+gameplay 3 · audio 2.2 · input+ui 1.5 · combat bodies+fx+crowd 1.1 · interiors 0.7 · missions+companions+parked 0.4 · traffic 0.3 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=3.5 s · 2916.5 ms · cpu 1440.1 · render submit 1417.2, sim 8.9, player+physics+gameplay 5.9
- t=0.6 s · 333.4 ms · cpu 77.4 · render submit 38.8, sim 17.8, player+physics+gameplay 6.9
- t=4.8 s · 266.8 ms · cpu 67.9 · render submit 30.6, combat bodies+fx+crowd 17.6, sim 9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1237.1 ms ×3 Scene/interiors/interior_b3742/door_b3742:street/Mesh [MeshBasicNodeMaterial]
- 38.7 ms ×1 Scene/interiors/interior_b3742u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 8.4 ms ×1 Scene/interiors/interior_b3554/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 5.4 ms ×1 Scene/interiors/interior_b3665/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 4.5 ms ×1 Scene/interiors/interior_b3665u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 4.3 ms ×1 Scene/interiors/interior_b3554u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.4 ms ×1 Scene/interiors/interior_b3367/cell_floor1/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 1447.4 ms at t=0.6 s. By src/ owner:
- 1350.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.5 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 6.5 ms (anonymous) @ src/interiors/runtime/Interiors.ts:601
- 3.3 ms update @ src/physics/Physics.ts:92
- 2.2 ms step @ src/sim/index.ts:241
- 2.2 ms stepPeds @ src/sim/peds.ts:773
- 1.1 ms project @ src/main.ts:995
- 1.1 ms draw @ src/ui/map/MiniMap.ts:163

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1435.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 65.4 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 56.7 ms strandTangents @ src/characters/render/meshes.ts:28
- 20.7 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 7.6 ms (anonymous) @ src/interiors/runtime/Interiors.ts:601
- 6.5 ms update @ src/physics/Physics.ts:92
- 6.5 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 5.4 ms toGeometry @ src/characters/render/meshes.ts:5
- 4.4 ms (anonymous) @ src/characters/render/meshes.ts:32
- 3.3 ms walk @ src/sim/peds.ts:900
- 3.3 ms bandAt @ src/sim/peds.ts:64
- 3.3 ms project @ src/main.ts:995

by leaf:
- 1224.1 ms getProgramParameter @ (native)
- 65.4 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 56.7 ms strandTangents @ src/characters/render/meshes.ts:28
- 29.4 ms build @ node_modules/three/build/three.tsl.js:1851
- 20.7 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 10.9 ms bufferSubData @ (native)
- 7.6 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 5.4 ms getNodeProperties @ node_modules/three/build/three.webgpu.js:14646

Long animation frames, script time:
- 1796.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 219.1 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 5.3 ms (anon) @ src/interiors/runtime/Interiors.ts:89 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 13.1 · player+physics+gameplay 7.6 · sim 3.6 · missions+companions+parked 3.1 · audio 1.7 · interiors 1.1 · input+ui 0.9 · combat bodies+fx+crowd 0.8 · traffic 0.4 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.8 s · 500 ms · cpu 281.2 · missions+companions+parked 130, render submit 42.2, sim 40
- t=2.1 s · 383.3 ms · cpu 108.7 · player+physics+gameplay 77, render submit 18, input+ui 5.5
- t=1.7 s · 366.7 ms · cpu 101.6 · render submit 59.5, player+physics+gameplay 20.1, sim 12.4
- t=3.5 s · 316.6 ms · cpu 92.4 · render submit 50, audio 13.8, player+physics+gameplay 13.4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 20.7 ms ×1 Scene/interiors/interior_b3978/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 7 ms ×1 Scene/interiors/interior_b3978u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 6 ms ×1 Scene/interiors/interior_b3979u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 5.8 ms ×1 Scene/interiors/interior_interior.corwin_lobby/cell_room#F/Mesh [MeshBasicNodeMaterial]
- 5.4 ms ×1 Scene/interiors/interior_b2449u2/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.7 ms ×1 Scene/interiors/interior_b2989u0/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 3.7 ms ×1 Scene/interiors/interior_b499u0/cell_bulkhead/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 318 ms at t=4.3 s. By src/ owner:
- 152.6 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 90.5 ms strandTangents @ src/characters/render/meshes.ts:28
- 40.3 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 14.2 ms toGeometry @ src/characters/render/meshes.ts:5
- 2.2 ms (anonymous) @ src/characters/render/meshes.ts:32
- 1.1 ms hairSkinnedMesh @ src/characters/render/meshes.ts:87

All long tasks (> 50 ms), CPU samples by src/ owner:
- 220.2 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 135.2 ms strandTangents @ src/characters/render/meshes.ts:28
- 111.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 53.4 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 37.1 ms (anonymous) @ src/physics/Physics.ts:182
- 27.2 ms vert @ src/physics/Physics.ts:36
- 18.5 ms toGeometry @ src/characters/render/meshes.ts:5
- 12 ms compact @ src/physics/Physics.ts:103
- 6.5 ms evaluate @ src/characters/body/BodyModel.ts:103
- 5.4 ms update @ src/physics/Physics.ts:92
- 5.4 ms spawnVehicles @ src/sim/traffic.ts:206
- 5.4 ms unload @ src/interiors/runtime/Interiors.ts:425

by leaf:
- 220.2 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 135.2 ms strandTangents @ src/characters/render/meshes.ts:28
- 53.4 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 33.8 ms wasm-function[96] @ 00bc1dde
- 27.2 ms vert @ src/physics/Physics.ts:36
- 25.1 ms getProgramParameter @ (native)
- 12 ms compact @ src/physics/Physics.ts:103
- 7.6 ms bufferData @ (native)

Long animation frames, script time:
- 843.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 512.8 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 36 ms (anon) @ src/world/World.ts:146 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 466.6 · player+physics+gameplay 16.8 · combat bodies+fx+crowd 7.3 · sim 3.9 · audio 3.4 · input+ui 1 · world streaming 0.7 · traffic 0.5 · missions+companions+parked 0.5 · atmosphere+env 0.4

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=9.7 s · 6416.5 ms · cpu 5967.7 · render submit 5920.5, player+physics+gameplay 36.6, audio 4
- t=0.7 s · 466.6 ms · cpu 156.2 · combat bodies+fx+crowd 85.8, render submit 24.9, player+physics+gameplay 20.4
- t=1.0 s · 366.7 ms · cpu 76.8 · render submit 32.2, player+physics+gameplay 28, atmosphere+env 4
- t=2.1 s · 383.4 ms · cpu 75 · player+physics+gameplay 42.6, render submit 12.3, audio 9.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3371.5 ms ×21 Scene/vehicle:homestead/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 668.1 ms ×5 Scene/vehicle:homestead/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 649 ms ×2 Scene/vehicle:homestead/LOD/Group/Mesh [MeshPhysicalNodeMaterial]
- 451.3 ms ×3 Scene/vehicle:homestead/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 198.6 ms ×1 Scene/glass-shards [MeshStandardNodeMaterial]
- 25.3 ms ×1 Scene/vehicle:homestead/LOD/Group/Mesh [MeshBasicNodeMaterial]
- 16.9 ms ×2 vehicle:homestead/Object3D/Object3D/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 12.8 ms ×1 Scene/vehicle-ground/contact-shadow [MeshBasicNodeMaterial]
- 11.8 ms ×1 Scene/vehicle:homestead/LOD/Group/plate [MeshStandardNodeMaterial]

Worst main-thread task: 5972.4 ms at t=3.5 s. By src/ owner:
- 5246.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 25.1 ms (anonymous) @ src/physics/Physics.ts:182
- 4.4 ms update @ src/characters/Character.ts:631
- 3.3 ms ShardSystem @ src/vehicles/shards.ts:30
- 3.3 ms sampleContacts @ src/vehicles/physics.ts:338
- 2.2 ms update @ src/vehicles/Vehicle.ts:974
- 2.2 ms update @ src/audio/vehicles/vehicles.ts:362
- 1.1 ms (no src/ frame) requestAnimationFrame @ (native)

All long tasks (> 50 ms), CPU samples by src/ owner:
- 5300.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 80.7 ms (anonymous) @ src/physics/Physics.ts:182
- 51.2 ms make @ src/vehicles/gen/builder.ts:385
- 25.1 ms build @ src/vehicles/gen/builder.ts:183
- 25.1 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 24 ms vert @ src/physics/Physics.ts:36
- 13.1 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 12 ms Vehicle @ src/vehicles/Vehicle.ts:244
- 10.9 ms compact @ src/physics/Physics.ts:103
- 9.8 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 6.5 ms update @ src/characters/Character.ts:631
- 6.5 ms l @ src/vehicles/gen/morphs.ts:17

by leaf:
- 4815.6 ms getProgramParameter @ (native)
- 69.8 ms wasm-function[96] @ 00bc1dde
- 51.2 ms make @ src/vehicles/gen/builder.ts:385
- 50.1 ms build @ node_modules/three/build/three.tsl.js:1851
- 25.1 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 24 ms vert @ src/physics/Physics.ts:36
- 20.7 ms build @ src/vehicles/gen/builder.ts:183
- 20.7 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596

Long animation frames, script time:
- 393.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 7.4 ms (anon) @ src/world/World.ts:146 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 80.6 · player+physics+gameplay 6.1 · sim 2.7 · audio 1.5 · interiors 0.8 · input+ui 0.7 · traffic 0.3 · missions+companions+parked 0.3 · combat bodies+fx+crowd 0.3 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=7.6 s · 3333.2 ms · cpu 2346.7 · render submit 2307.9, player+physics+gameplay 31.4, audio 3.6
- t=4.3 s · 3166.5 ms · cpu 2257 · render submit 2238.5, player+physics+gameplay 12.5, sim 1.9
- t=9.0 s · 383.4 ms · cpu 89.3 · render submit 45.1, player+physics+gameplay 34.5, sim 4.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3136 ms ×19 Scene/vehicle:homestead/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 453.2 ms ×4 Scene/vehicle:homestead/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 223.9 ms ×1 Scene/interiors/interior_b1359u3/cell_shop/Mesh [MeshBasicNodeMaterial]
- 57.2 ms ×2 Scene/vehicle:homestead/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 6.8 ms ×1 Scene/interiors/interior_b1776u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 6.7 ms ×1 Scene/interiors/interior_b1359u2/cell_shop/Mesh [MeshBasicNodeMaterial]
- 6.1 ms ×1 Scene/interiors/interior_b1776u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 5.9 ms ×1 Scene/interiors/interior_b1776u5/cell_shop/Mesh [MeshBasicNodeMaterial]
- 5.6 ms ×1 Scene/interiors/interior_b2356u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 5.4 ms ×1 Scene/interiors/interior_b1346/cell_floor1/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 2348.4 ms at t=4.3 s. By src/ owner:
- 2119 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 13.1 ms vertexTriangles @ src/vehicles/gen/builder.ts:513
- 10.9 ms ensureDentGeo @ src/vehicles/Vehicle.ts:1386
- 4.4 ms partialNormals @ src/vehicles/gen/builder.ts:532
- 2.2 ms displaceDent @ src/vehicles/Vehicle.ts:1420
- 2.2 ms one @ src/vehicles/Vehicle.ts:1439
- 2.2 ms filter @ src/audio/synth/live.ts:37
- 1.1 ms reportFor @ src/gameplay/police/police.ts:212

All long tasks (> 50 ms), CPU samples by src/ owner:
- 4300 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 69.8 ms unpackGeometry @ src/vehicles/geoTransfer.ts:31
- 13.1 ms vertexTriangles @ src/vehicles/gen/builder.ts:513
- 10.9 ms ensureDentGeo @ src/vehicles/Vehicle.ts:1386
- 6.5 ms update @ src/physics/Physics.ts:92
- 4.4 ms partialNormals @ src/vehicles/gen/builder.ts:532
- 3.3 ms step @ src/vehicles/physics.ts:143
- 3.3 ms dropDentGeo @ src/vehicles/Vehicle.ts:1404
- 2.2 ms resolved @ src/vehicles/traffic.ts:222
- 2.2 ms displaceDent @ src/vehicles/Vehicle.ts:1420
- 2.2 ms one @ src/vehicles/Vehicle.ts:1439
- 2.2 ms filter @ src/audio/synth/live.ts:37

by leaf:
- 3674.4 ms getProgramParameter @ (native)
- 107.9 ms build @ node_modules/three/build/three.tsl.js:1851
- 46.9 ms (anonymous) @ node_modules/three/build/three.tsl.js:25251
- 31.6 ms computeBoundingSphere @ node_modules/three/build/three.core.js:19120
- 30.5 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 27.2 ms texSubImage3D @ (native)
- 14.2 ms build @ node_modules/three/build/three.tsl.js:12842
- 14.2 ms analyze @ node_modules/three/build/three.tsl.js:1729

Long animation frames, script time:
- 10981.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 52.4 ms (anon) @ src/vehicles/assets.ts:121 [event-listener]
- 39.8 ms (anon) @ src/interiors/runtime/Interiors.ts:89 [event-listener]
- 11 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]
- 8.8 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 5.1 ms step @ src/ui/map/MiniMap.ts:263 [user-callback]

## crowd

Loop sections (mean ms/frame): render submit 11.5 · player+physics+gameplay 6.7 · sim 3.1 · combat bodies+fx+crowd 1.9 · audio 1.6 · input+ui 1.2 · missions+companions+parked 1.2 · interiors 0.4 · traffic 0.3 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=1.8 s · 416.7 ms · cpu 154.8 · player+physics+gameplay 92.8, missions+companions+parked 46.5, render submit 10.1
- t=4.0 s · 399.9 ms · cpu 125.7 · combat bodies+fx+crowd 57.7, render submit 25.2, player+physics+gameplay 13.2
- t=0.6 s · 300 ms · cpu 73.7 · render submit 28.2, player+physics+gameplay 14, sim 12

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 6.9 ms ×1 Scene/interiors/interior_b4387u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 4.6 ms ×1 Scene/interiors/interior_b4387u0/cell_shop/Mesh [MeshBasicNodeMaterial]
- 4.3 ms ×1 Scene/interiors/interior_b4387u3/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.6 ms ×1 Scene/interiors/interior_b4387u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.3 ms ×1 Scene/interiors/interior_b4387u5/cell_shop/Mesh [MeshBasicNodeMaterial]
- 2.9 ms ×1 Scene/interiors/interior_b4387u2/cell_shop/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 156.4 ms at t=1.4 s. By src/ owner:
- 31.6 ms vert @ src/physics/Physics.ts:36
- 24 ms (anonymous) @ src/physics/Physics.ts:182
- 16.3 ms compact @ src/physics/Physics.ts:103
- 7.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.4 ms push @ src/characters/build/MeshBuilder.ts:9
- 4.4 ms assemble @ src/characters/build/assemble.ts:45
- 3.3 ms evaluate @ src/characters/body/BodyModel.ts:103
- 3.3 ms buildShoe @ src/characters/build/shoes.ts:357

All long tasks (> 50 ms), CPU samples by src/ owner:
- 48 ms vert @ src/physics/Physics.ts:36
- 38.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 33.8 ms (anonymous) @ src/physics/Physics.ts:182
- 21.8 ms compact @ src/physics/Physics.ts:103
- 8.7 ms evaluate @ src/characters/body/BodyModel.ts:103
- 7.6 ms assemble @ src/characters/build/assemble.ts:45
- 5.4 ms push @ src/characters/build/MeshBuilder.ts:9
- 5.4 ms clipSurface @ src/characters/build/clip.ts:10
- 5.4 ms layerPieces @ src/characters/build/layering.ts:16
- 5.4 ms (anonymous) @ src/characters/build/hair.ts:227
- 4.4 ms stepVehicles @ src/sim/traffic.ts:1039
- 4.4 ms vertex @ src/characters/build/MeshBuilder.ts:37

by leaf:
- 48 ms vert @ src/physics/Physics.ts:36
- 29.4 ms wasm-function[96] @ 00bc1dde
- 21.8 ms compact @ src/physics/Physics.ts:103
- 8.7 ms evaluate @ src/characters/body/BodyModel.ts:103
- 7.6 ms assemble @ src/characters/build/assemble.ts:45
- 5.4 ms push @ src/characters/build/MeshBuilder.ts:9
- 5.4 ms clipSurface @ src/characters/build/clip.ts:10
- 5.4 ms layerPieces @ src/characters/build/layering.ts:16

Long animation frames, script time:
- 578.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 32 ms (anon) @ src/world/World.ts:146 [event-listener]

