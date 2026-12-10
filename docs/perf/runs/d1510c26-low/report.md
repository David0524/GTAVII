# Perf run d1510c26 · low · webgl2

2026-12-10T08:40:35.719Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 19.5 | 138 | 79.5 / 3083.9 / 3083.9 / **3083.9** | 3 | 23 / 3491.9 | 38 / 2636.7 | 62 / 889.5 / 400.8 | 5.45→455.52 (455.52) | 16.7 / 5216.4 |
| intro | 92.7 | 336 | 12 / 43.7 / 167.3 / **1632.1** | 25 | 24 / 1634.3 | 8 / 1377.3 | 44 / 223.1 / 36.8 | 491.92→369.23 (684.32) | 249.9 / 4816.5 |
| dialogue | 22.9 | 80 | 21.1 / 33.3 / 41.5 / **123.5** | 1 | 2 / 216.6 | 0 / 0 | 10 / 28 / 11.4 | 353.04→356.15 (383) | 283.4 / 550 |
| walk | 22.1 | 77 | 20.1 / 30.5 / 43.3 / **49.3** | 0 | 2 / 265 | 1 / 2.9 | 6 / 10.3 / 2 | 366.42→390.45 (395.33) | 283.4 / 500 |
| diner | 19.5 | 53 | 30.6 / 78.4 / 305.8 / **1781.6** | 3 | 12 / 1787.7 | 9 / 1627.1 | 11 / 88.4 / 21.5 | 386.95→472.53 (484.37) | 300 / 3316.5 |
| corwin | 14.2 | 46 | 31.7 / 95.4 / 307.4 / **307.4** | 3 | 12 / 369.7 | 7 / 53.2 | 19 / 81.9 / 11.9 | 495.11→776.08 (785.89) | 300 / 699.9 |
| car-enter | 13.9 | 12 | 50.6 / 176 / 8789.8 / **8789.8** | 2 | 10 / 8795.9 | 35 / 8157.8 | 10 / 98.6 / 31.8 | 773.65→821.74 (834.56) | 433.3 / 10149.6 |
| drive | 26 | 57 | 35 / 65.1 / 2896.8 / **3033.1** | 2 | 13 / 3037.9 | 32 / 5112.2 | 11 / 124.9 / 24.9 | 483.82→630.74 (630.74) | 333.3 / 4083.2 |
| crowd | 21.1 | 70 | 25.1 / 43.2 / 56.4 / **66.4** | 0 | 4 / 67.8 | 0 / 0 | 7 / 43.3 / 29.2 | 633.85→555.62 (633.85) | 300 / 699.9 |

## boot

Loop sections (mean ms/frame): render submit 336.6 · traffic 243 · player+physics+gameplay 33.6 · missions+companions+parked 17.3 · sim 8.5 · atmosphere+env 2 · input+ui 1 · traffic: car lights 0.9 · world streaming 0.2 · audio 0.1

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=21.8 s · 5216.4 ms · cpu 3083.9 · traffic 2672.3, render submit 199.8, missions+companions+parked 186.8
- t=12.3 s · 2266.5 ms · cpu 2208.2 · render submit 2179.4, player+physics+gameplay 24.5, input+ui 3.7
- t=10.1 s · 2316.6 ms · cpu 1202 · render submit 1090.5, player+physics+gameplay 99.8, atmosphere+env 8.4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1322.2 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 622.1 ms ×1 Scene/world/chunk_-1_-1/Group/spill [MeshBasicNodeMaterial]
- 213.9 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 72 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 56 ms ×2 Scene/vehicle-traffic/Mesh [MeshStandardNodeMaterial]
- 45.5 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 36.1 ms ×2 Scene/streetFurniture/osmSignals/Mesh [MeshBasicNodeMaterial]
- 33.3 ms ×1 Render Pipeline [RenderPipeline]
- 31 ms ×2 RTT [RTT]
- 26 ms ×1 Scene/storefronts/storefrontSigns [MeshStandardNodeMaterial]

Worst main-thread task: 3491.9 ms at t=17.0 s. By src/ owner:
- 379.3 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 343.2 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 291.8 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 179.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 144.3 ms make @ src/vehicles/gen/builder.ts:385
- 138.8 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 94 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 73.2 ms generate @ src/vehicles/gen/body.ts:66

All long tasks (> 50 ms), CPU samples by src/ owner:
- 3200.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 379.3 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 343.2 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 291.8 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 144.3 ms make @ src/vehicles/gen/builder.ts:385
- 138.8 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 97.3 ms update @ src/physics/Physics.ts:92
- 94 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 89.6 ms create @ src/physics/Physics.ts:55
- 89.6 ms (anonymous) @ src/physics/Physics.ts:184
- 73.2 ms generate @ src/vehicles/gen/body.ts:66
- 64.5 ms wideOf @ src/sim/traffic.ts:475

by leaf:
- 2388.2 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 379.3 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 330.1 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 121.3 ms make @ src/vehicles/gen/builder.ts:385
- 119.1 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 94 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 92.9 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 77.6 ms getX @ node_modules/three/build/three.core.js:17348

Long animation frames, script time:
- 4041.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 963.3 ms (anon) @ src/save/IdbSaveStore.ts:20 [event-listener]
- 402.8 ms (anon) @ src/world/StreetFurniture.ts:78 [resolve-promise]
- 380.3 ms (anon) http://localhost:40365/assets/main-BLyHkmi-.js:0
- 180.6 ms (anon) @ node_modules/three/build/three.core.js:45625 [resolve-promise]
- 168.8 ms (anon) @ src/main.ts:153 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 13.2 · player+physics+gameplay 2.6 · audio 1.2 · traffic 1.1 · combat bodies+fx+crowd 1 · missions+companions+parked 0.9 · sim 0.8 · input+ui 0.6 · atmosphere+env 0.5 · interiors 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=6.0 s · 2933.2 ms · cpu 1632.1 · render submit 1373.5, traffic 123.1, combat bodies+fx+crowd 68.4
- t=2.2 s · 950 ms · cpu 217.5 · player+physics+gameplay 187.7, sim 18.1, render submit 9.6
- t=2.7 s · 466.6 ms · cpu 182.3 · missions+companions+parked 130.8, player+physics+gameplay 19.5, render submit 17.3
- t=8.1 s · 466.7 ms · cpu 167.3 · traffic 109, render submit 38.4, player+physics+gameplay 7.9
- t=14.8 s · 4816.5 ms · cpu 166.1 · render submit 133.5, combat bodies+fx+crowd 14.4, player+physics+gameplay 10.3
- t=10.0 s · 483.3 ms · cpu 88.9 · render submit 39.4, sim 24.9, player+physics+gameplay 16.6
- t=91.5 s · 316.7 ms · cpu 81.3 · player+physics+gameplay 32.1, missions+companions+parked 22.1, sim 10.1
- t=1.3 s · 350 ms · cpu 75.6 · sim 28.9, render submit 21.7, player+physics+gameplay 21.5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1279.3 ms ×1 Scene/gunplay-fx/fx-decals [MeshBasicNodeMaterial]
- 67.8 ms ×3 (outside renderObject)
- 17.3 ms ×1 Scene/combatants/character:npc.beat_cop:11475/hair [MeshPhysicalNodeMaterial]
- 7.4 ms ×1 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- 3.1 ms ×1 Scene/warmup/LineSegments [LineBasicNodeMaterial]
- 2.4 ms ×1 Scene/gunplay-fx/fx-dust [MeshBasicNodeMaterial]

Worst main-thread task: 1634.3 ms at t=3.2 s. By src/ owner:
- 1377.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 19.7 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 9.8 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 9.8 ms (anonymous) @ src/main.ts:1250
- 5.5 ms newAnimal @ src/sim/wildlife.ts:123
- 5.5 ms assemble @ src/characters/build/assemble.ts:45
- 5.5 ms buildShoe @ src/characters/build/shoes.ts:357
- 5.5 ms layerPieces @ src/characters/build/layering.ts:16

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1734.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 63.4 ms make @ src/vehicles/gen/builder.ts:385
- 62.3 ms layerPieces @ src/characters/build/layering.ts:16
- 62.3 ms generate @ src/vehicles/gen/body.ts:66
- 59 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 52.5 ms tris @ src/characters/build/fields.ts:86
- 50.3 ms buildClip @ src/characters/anim/authored.ts:74
- 49.2 ms (anonymous) @ src/physics/Physics.ts:184
- 49.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 49.2 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 47 ms assemble @ src/characters/build/assemble.ts:45
- 45.9 ms computeFields @ src/characters/build/fields.ts:29

by leaf:
- 1281 ms getProgramParameter @ (native)
- 62.3 ms layerPieces @ src/characters/build/layering.ts:16
- 62.3 ms generate @ src/vehicles/gen/body.ts:66
- 61.2 ms make @ src/vehicles/gen/builder.ts:385
- 57.9 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 52.5 ms tris @ src/characters/build/fields.ts:86
- 50.3 ms buildClip @ src/characters/anim/authored.ts:74
- 49.2 ms hash3 @ src/vehicles/gen/morphs.ts:8

Long animation frames, script time:
- 6898.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 519.1 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 443.4 ms (anon) @ src/vehicles/gen/decals.ts:21 [resolve-promise]
- 323.9 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 119.4 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 59.9 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 10.3 · sim 4.3 · player+physics+gameplay 2.1 · audio 1.7 · traffic 1.6 · input+ui 1.1 · combat bodies+fx+crowd 1.1 · missions+companions+parked 0.5 · atmosphere+env 0.3 · interiors 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=4.9 s · 400 ms · cpu 123.5 · traffic 97.1, render submit 15.4, sim 5.8

Worst main-thread task: 216.6 ms at t=22.9 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 25.1 ms make @ src/vehicles/gen/builder.ts:385
- 14.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 12 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 8.7 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 7.7 ms build @ src/vehicles/gen/builder.ts:183
- 7.7 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 6.6 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 4.4 ms tri @ src/vehicles/gen/builder.ts:336
- 2.2 ms (anonymous) @ src/vehicles/gen/builder.ts:470
- 2.2 ms zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 2.2 ms shadowBake @ src/vehicles/lighting.ts:21
- 1.1 ms (no src/ frame) update @ node_modules/three/build/three.webgpu.js:16616

by leaf:
- 24 ms make @ src/vehicles/gen/builder.ts:385
- 14.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 7.7 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 6.6 ms build @ src/vehicles/gen/builder.ts:183
- 6.6 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 4.4 ms tri @ src/vehicles/gen/builder.ts:336
- 2.2 ms Float32BufferAttribute @ node_modules/three/build/three.core.js:17991
- 2.2 ms (anonymous) @ src/vehicles/gen/builder.ts:470

Long animation frames, script time:
- 216.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 8.2 ms (anon) @ src/ui/map/MiniMap.ts:248 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 10.7 · sim 3.5 · player+physics+gameplay 2.5 · audio 1.6 · input+ui 1.2 · combat bodies+fx+crowd 1.1 · missions+companions+parked 0.4 · traffic 0.3 · interiors 0.3 · atmosphere+env 0.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2.9 ms ×1 Scene/groundItems/item:flower_stand.bunch_of_daisies/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 265 ms at t=22.1 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 12 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 1.1 ms pos @ src/gameplay/index.ts:1129
- 1.1 ms nearestGreetable @ src/gameplay/index.ts:3528
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms (anonymous) @ src/main.ts:377
- 1.1 ms contextAction @ src/gameplay/index.ts:2054
- 1.1 ms vehicleContacts @ src/sim/traffic.ts:1187
- 1.1 ms walk @ src/sim/peds.ts:900
- 1.1 ms writeSignalStates @ src/sim/signals.ts:91
- 1.1 ms next @ src/characters/util/rng.ts:5

by leaf:
- 1.1 ms pos @ src/gameplay/index.ts:1129
- 1.1 ms nearestGreetable @ src/gameplay/index.ts:3528
- 1.1 ms wasm-function[297] @ 00bc1dde
- 1.1 ms (anonymous) @ src/main.ts:377
- 1.1 ms contextAction @ src/gameplay/index.ts:2054
- 1.1 ms vehicleContacts @ src/sim/traffic.ts:1187
- 1.1 ms walk @ src/sim/peds.ts:900
- 1.1 ms writeSignalStates @ src/sim/signals.ts:91

Long animation frames, script time:
- 75.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 48.5 · audio 7.5 · sim 5.6 · player+physics+gameplay 4.4 · input+ui 2.3 · combat bodies+fx+crowd 1.4 · interiors 0.9 · traffic 0.7 · missions+companions+parked 0.6 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=3.8 s · 3316.5 ms · cpu 1781.6 · render submit 1761.9, player+physics+gameplay 7, sim 5.9
- t=9.0 s · 600 ms · cpu 305.8 · audio 255.8, render submit 28.7, player+physics+gameplay 5.8
- t=9.4 s · 433.3 ms · cpu 127.5 · render submit 48.3, player+physics+gameplay 34, sim 14.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1558.5 ms ×3 Scene/interiors/interior_b3742/door_b3742:street/Mesh [MeshBasicNodeMaterial]
- 32.6 ms ×1 Scene/interiors/interior_b3742u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 10.7 ms ×1 Scene/interiors/interior_b3554u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 8.9 ms ×1 Scene/interiors/interior_b3665u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 7.7 ms ×1 Scene/interiors/interior_b3665/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 4.9 ms ×1 Scene/interiors/interior_b3367/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 3.8 ms ×1 Scene/interiors/interior_b3554/cell_floor1/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 1787.7 ms at t=0.5 s. By src/ owner:
- 1649.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 7.7 ms (anonymous) @ src/interiors/runtime/Interiors.ts:601
- 6.6 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 3.3 ms (anonymous) @ src/interiors/runtime/material.ts:151
- 2.2 ms nearestDoor @ src/gameplay/index.ts:408
- 2.2 ms compact @ src/physics/Physics.ts:103
- 2.2 ms stepPeds @ src/sim/peds.ts:773
- 1.1 ms project @ src/main.ts:995

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1828.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 158.5 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 73.2 ms strandTangents @ src/characters/render/meshes.ts:28
- 25.1 ms stepVehicles @ src/sim/traffic.ts:1039
- 19.7 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 19.7 ms toGeometry @ src/characters/render/meshes.ts:5
- 13.1 ms stepPeds @ src/sim/peds.ts:773
- 9.8 ms (anonymous) @ src/interiors/runtime/Interiors.ts:601
- 7.7 ms walk @ src/sim/peds.ts:900
- 7.7 ms draw @ src/vehicles/traffic.ts:248
- 7.7 ms airUpdate @ src/audio/world/roomTone.ts:80
- 6.6 ms update @ src/physics/Physics.ts:92

by leaf:
- 1558.6 ms getProgramParameter @ (native)
- 158.5 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 73.2 ms strandTangents @ src/characters/render/meshes.ts:28
- 25.1 ms stepVehicles @ src/sim/traffic.ts:1039
- 24 ms build @ node_modules/three/build/three.tsl.js:1851
- 19.7 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 13.1 ms stepPeds @ src/sim/peds.ts:773
- 10.9 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596

Long animation frames, script time:
- 2679 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 321 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 43.8 ms (anon) @ src/interiors/runtime/Interiors.ts:89 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 15.5 · player+physics+gameplay 9.7 · missions+companions+parked 5.1 · sim 4.9 · audio 2.3 · interiors 1.3 · input+ui 0.9 · combat bodies+fx+crowd 0.8 · traffic 0.4 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.8 s · 533.3 ms · cpu 307.4 · missions+companions+parked 189.7, sim 41.1, interiors 27.3
- t=2.4 s · 416.7 ms · cpu 101 · render submit 44.2, player+physics+gameplay 40, sim 6.5
- t=3.8 s · 433.3 ms · cpu 95.4 · render submit 50.3, audio 22.6, player+physics+gameplay 13.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 19.3 ms ×1 Scene/interiors/interior_b3978/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 9.9 ms ×1 Scene/interiors/interior_b3979u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 7.4 ms ×1 Scene/interiors/interior_b2449u2/cell_shop/Mesh [MeshBasicNodeMaterial]
- 5.7 ms ×1 Scene/interiors/interior_b2989u0/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 4.6 ms ×1 Scene/interiors/interior_interior.corwin_lobby/cell_room#F/Mesh [MeshBasicNodeMaterial]
- 3.6 ms ×1 Scene/interiors/interior_b3978u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 2.7 ms ×1 Scene/interiors/interior_b499u0/cell_bulkhead/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 369.7 ms at t=5.0 s. By src/ owner:
- 155.2 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 101.6 ms strandTangents @ src/characters/render/meshes.ts:28
- 39.3 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 14.2 ms toGeometry @ src/characters/render/meshes.ts:5
- 6.6 ms (anonymous) @ src/characters/render/meshes.ts:32
- 2.2 ms hairSkinnedMesh @ src/characters/render/meshes.ts:87

All long tasks (> 50 ms), CPU samples by src/ owner:
- 227.3 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 169.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 153 ms strandTangents @ src/characters/render/meshes.ts:28
- 59 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 27.3 ms (anonymous) @ src/physics/Physics.ts:184
- 20.8 ms toGeometry @ src/characters/render/meshes.ts:5
- 14.2 ms vert @ src/physics/Physics.ts:36
- 8.7 ms assemble @ src/characters/build/assemble.ts:45
- 8.7 ms (anonymous) @ src/characters/render/meshes.ts:32
- 7.7 ms (anonymous) @ src/interiors/runtime/Interiors.ts:430
- 7.7 ms evaluate @ src/characters/body/BodyModel.ts:103
- 7.7 ms layerPieces @ src/characters/build/layering.ts:16

by leaf:
- 227.3 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 153 ms strandTangents @ src/characters/render/meshes.ts:28
- 59 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 33.9 ms getProgramParameter @ (native)
- 25.1 ms bufferSubData @ (native)
- 24 ms wasm-function[96] @ 00bc1dde
- 14.2 ms vert @ src/physics/Physics.ts:36
- 8.7 ms assemble @ src/characters/build/assemble.ts:45

Long animation frames, script time:
- 1134.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 554.7 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 33.5 ms (anon) @ src/world/World.ts:146 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 748.8 · player+physics+gameplay 17.1 · sim 7.6 · combat bodies+fx+crowd 7.6 · audio 2.8 · input+ui 1.4 · missions+companions+parked 1.4 · world streaming 0.7 · interiors 0.6 · traffic 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=13.5 s · 10149.6 ms · cpu 8789.8 · render submit 8746.9, player+physics+gameplay 29.2, sim 4.8
- t=0.7 s · 516.5 ms · cpu 176 · combat bodies+fx+crowd 69.5, render submit 63, sim 18.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 5387.8 ms ×19 Scene/vehicle:bancroft/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 1466.2 ms ×4 Scene/vehicle:bancroft/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 495 ms ×3 Scene/vehicle:bancroft/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 478.8 ms ×2 Scene/vehicle:bancroft/LOD/Group/Mesh [MeshPhysicalNodeMaterial]
- 248.5 ms ×1 Scene/glass-shards [MeshStandardNodeMaterial]
- 24 ms ×2 vehicle:bancroft/Object3D/Object3D/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 20 ms ×1 Scene/interiors/interior_b3554u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 16 ms ×1 Scene/vehicle:bancroft/LOD/Group/Mesh [MeshBasicNodeMaterial]
- 14 ms ×1 Scene/vehicle-ground/contact-shadow [MeshBasicNodeMaterial]
- 7.5 ms ×1 Scene/vehicle:bancroft/LOD/Group/plate [MeshStandardNodeMaterial]

Worst main-thread task: 8795.9 ms at t=3.5 s. By src/ owner:
- 7730.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.6 ms (anonymous) @ src/physics/Physics.ts:184
- 4.4 ms step @ src/vehicles/physics.ts:143
- 3.3 ms updateLightsAndFx @ src/vehicles/Vehicle.ts:1872
- 3.3 ms ShardSystem @ src/vehicles/shards.ts:30
- 3.3 ms update @ src/physics/Physics.ts:92
- 3.3 ms update @ src/characters/Character.ts:631
- 2.2 ms update @ src/vehicles/Vehicle.ts:974

All long tasks (> 50 ms), CPU samples by src/ owner:
- 7844.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 64.5 ms (anonymous) @ src/physics/Physics.ts:184
- 49.2 ms make @ src/vehicles/gen/builder.ts:385
- 24 ms build @ src/vehicles/gen/builder.ts:183
- 24 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 13.1 ms Vehicle @ src/vehicles/Vehicle.ts:244
- 10.9 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 9.8 ms vert @ src/physics/Physics.ts:36
- 8.7 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 6.6 ms promote @ src/audio/core/voices.ts:228
- 6.6 ms compact @ src/physics/Physics.ts:103
- 5.5 ms update @ src/physics/Physics.ts:92

by leaf:
- 7249.9 ms getProgramParameter @ (native)
- 61.2 ms build @ node_modules/three/build/three.tsl.js:1851
- 51.4 ms wasm-function[96] @ 00bc1dde
- 47 ms make @ src/vehicles/gen/builder.ts:385
- 24 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 20.8 ms build @ src/vehicles/gen/builder.ts:183
- 20.8 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 17.5 ms getUniformBlockIndex @ (native)

Long animation frames, script time:
- 499.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 38.7 ms (anon) @ src/world/World.ts:146 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 120.7 · player+physics+gameplay 8.2 · sim 5 · audio 2.5 · input+ui 0.8 · combat bodies+fx+crowd 0.8 · interiors 0.7 · missions+companions+parked 0.7 · traffic 0.4 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=5.2 s · 3883.1 ms · cpu 3033.1 · render submit 3003.8, player+physics+gameplay 17.5, sim 4.3
- t=9.3 s · 4083.2 ms · cpu 2896.8 · render submit 2846.9, player+physics+gameplay 41.1, sim 2.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 4186 ms ×15 Scene/vehicle:bancroft/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 753.7 ms ×4 Scene/vehicle:bancroft/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 125.1 ms ×4 Scene/vehicle:bancroft/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 12.2 ms ×1 Scene/interiors/interior_b3983u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 6.8 ms ×1 Scene/interiors/interior_b3983u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 6.1 ms ×1 Scene/interiors/interior_b3549u2/cell_shop/Mesh [MeshBasicNodeMaterial]
- 4.9 ms ×1 Scene/interiors/interior_b3109u0/cell_shop/Mesh [MeshBasicNodeMaterial]
- 4 ms ×1 Scene/interiors/interior_b1172u2/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.9 ms ×1 Scene/interiors/interior_b3549u3/cell_shop/Mesh [MeshBasicNodeMaterial]
- 3.6 ms ×1 Scene/interiors/interior_b3983u5/cell_shop/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 3037.9 ms at t=1.4 s. By src/ owner:
- 2752.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms (anonymous) @ src/physics/Physics.ts:184
- 1.1 ms nearestInteractable @ src/gameplay/index.ts:2116
- 1.1 ms update @ src/vehicles/Vehicle.ts:974
- 1.1 ms updateLightsAndFx @ src/vehicles/Vehicle.ts:1872
- 1.1 ms (anonymous) @ src/vehicles/physics.ts:246
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms setHero @ src/vehicles/Vehicle.ts:1546

All long tasks (> 50 ms), CPU samples by src/ owner:
- 5594 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 64.5 ms unpackGeometry @ src/vehicles/geoTransfer.ts:31
- 16.4 ms update @ src/physics/Physics.ts:92
- 16.4 ms (anonymous) @ src/physics/Physics.ts:184
- 13.1 ms ensureDentGeo @ src/vehicles/Vehicle.ts:1386
- 5.5 ms step @ src/vehicles/physics.ts:143
- 5.5 ms draw @ src/vehicles/traffic.ts:248
- 5.5 ms step @ src/sim/index.ts:241
- 4.4 ms walk @ src/sim/peds.ts:900
- 4.4 ms update @ src/audio/world/vendors.ts:172
- 4.4 ms partialNormals @ src/vehicles/gen/builder.ts:532
- 3.3 ms vert @ src/physics/Physics.ts:36

by leaf:
- 4805.9 ms getProgramParameter @ (native)
- 96.2 ms build @ node_modules/three/build/three.tsl.js:1851
- 41.5 ms getEntry @ node_modules/three/build/three.tsl.js:25117
- 32.8 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 30.6 ms computeBoundingSphere @ node_modules/three/build/three.core.js:19120
- 25.1 ms bufferSubData @ (native)
- 20.8 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 20.8 ms texSubImage3D @ (native)

Long animation frames, script time:
- 15428 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 67.7 ms (anon) @ src/vehicles/assets.ts:121 [event-listener]
- 28 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 16.2 ms (anon) @ src/interiors/runtime/Interiors.ts:89 [event-listener]

## crowd

Loop sections (mean ms/frame): render submit 12.6 · player+physics+gameplay 6.3 · sim 3.1 · audio 1.6 · input+ui 0.9 · interiors 0.6 · missions+companions+parked 0.5 · combat bodies+fx+crowd 0.4 · world streaming 0.3 · traffic 0.3

Worst main-thread task: 67.8 ms at t=19.3 s. By src/ owner:
- 5.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms update @ src/physics/Physics.ts:92
- 3.3 ms loadFamily @ src/audio/assets/bank.ts:87
- 2.2 ms h.set @ src/audio/synth/live.ts:313
- 1.1 ms draw @ src/ui/map/MiniMap.ts:163
- 1.1 ms update @ src/world/World.ts:177
- 1.1 ms vehicleContacts @ src/sim/traffic.ts:1187
- 1.1 ms stepVehicles @ src/sim/traffic.ts:1039

All long tasks (> 50 ms), CPU samples by src/ owner:
- 36.1 ms (anonymous) @ src/physics/Physics.ts:184
- 28.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 7.7 ms update @ src/physics/Physics.ts:92
- 3.3 ms (no src/ frame) requestAnimationFrame @ (native)
- 3.3 ms loadFamily @ src/audio/assets/bank.ts:87
- 2.2 ms step @ src/vehicles/physics.ts:143
- 2.2 ms query @ src/sim/network.ts:150
- 2.2 ms h.set @ src/audio/synth/live.ts:313
- 1.1 ms mark @ src/engine/debug/FrameProfile.ts:13
- 1.1 ms (anonymous) @ src/physics/Physics.ts:86
- 1.1 ms sync @ src/vehicles/Vehicle.ts:1192
- 1.1 ms updatePlayer @ src/gameplay/index.ts:2383

by leaf:
- 28.4 ms wasm-function[96] @ 00bc1dde
- 3.3 ms wasm-function[447] @ 00bc1dde
- 3.3 ms requestAnimationFrame @ (native)
- 3.3 ms loadFamily @ src/audio/assets/bank.ts:87
- 2.2 ms wasm-function[173] @ 00bc1dde
- 2.2 ms getValueFromReference @ node_modules/three/build/three.tsl.js:24059
- 2.2 ms drawElements @ (native)
- 2.2 ms wasm-to-js @ (native)

Long animation frames, script time:
- 321 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

