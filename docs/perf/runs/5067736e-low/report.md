# Perf run 5067736e · low · webgl2

2026-12-10T08:52:36.740Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 13.3 | 47 | 45.4 / 2241.5 / 2293.2 / **2293.2** | 5 | 11 / 2302.3 | 38 / 2408.3 | 73 / 228 / 22.3 | 80.45→403.36 (403.36) | 33.3 / 3449.9 |
| intro | 92.3 | 298 | 13 / 60.4 / 242.9 / **2697.4** | 30 | 30 / 2698.7 | 12 / 2686.2 | 35 / 250.4 / 26.9 | 474.64→325.46 (624.71) | 250.1 / 5816.4 |
| dialogue | 23 | 79 | 20.9 / 31.6 / 114 / **130.9** | 2 | 4 / 261.9 | 0 / 0 | 12 / 33.3 / 14 | 334.51→313.79 (334.51) | 299.9 / 500 |
| walk | 22.4 | 72 | 23.1 / 38.4 / 45.9 / **50.9** | 0 | 2 / 262.4 | 1 / 3.7 | 6 / 14.4 / 5.3 | 323.36→337.82 (343.18) | 316.7 / 583.4 |
| diner | 16.2 | 61 | 25.3 / 47.7 / 63.4 / **98.4** | 1 | 7 / 306.2 | 0 / 0 | 9 / 36 / 13.9 | 340.7→452.03 (457.68) | 266.6 / 583.3 |
| corwin | 14.5 | 48 | 29.2 / 70.5 / 223.6 / **223.6** | 2 | 9 / 563.3 | 0 / 0 | 19 / 101.9 / 24.7 | 363.41→746.65 (773.52) | 283.3 / 916.6 |
| car-enter | 11.4 | 12 | 52.7 / 234.5 / 6531 / **6531** | 2 | 7 / 6540 | 36 / 5913.4 | 6 / 54.4 / 19.7 | 779.5→851.45 (851.45) | 399.9 / 7399.7 |
| drive | 24.7 | 70 | 27.2 / 52.6 / 58 / **2411.1** | 1 | 6 / 2414.1 | 13 / 2033.7 | 10 / 70.6 / 16.4 | 844.8→955.61 (967.32) | 300.1 / 3583.2 |
| crowd | 21.2 | 69 | 27 / 38 / 48.7 / **51.8** | 0 | 2 / 54 | 0 / 0 | 6 / 13.3 / 4.6 | 971.79→1026.16 (1026.16) | 316.6 / 700 |

## boot

Loop sections (mean ms/frame): render submit 281.8 · traffic 151.1 · player+physics+gameplay 26 · missions+companions+parked 16.8 · sim 11.2 · atmosphere+env 1.8 · input+ui 1.2 · traffic: car lights 0.8 · world streaming 0.2 · audio 0.1

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=5.6 s · 2333.3 ms · cpu 2293.2 · render submit 2269.9, player+physics+gameplay 14.4, input+ui 8.5
- t=12.5 s · 3449.9 ms · cpu 2241.5 · traffic 1811.1, render submit 211.6, missions+companions+parked 197.3
- t=3.3 s · 1833.3 ms · cpu 781.1 · render submit 697.8, player+physics+gameplay 74.7, atmosphere+env 5.5
- t=7.2 s · 1583.2 ms · cpu 225.4 · player+physics+gameplay 156, render submit 67.9, input+ui 0.7
- t=9.1 s · 416.7 ms · cpu 162.5 · sim 103.1, render submit 50.5, player+physics+gameplay 5.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1389.2 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 604.2 ms ×1 Scene/world/chunk_-1_-1/Group/spill [MeshBasicNodeMaterial]
- 57.3 ms ×2 Scene/vehicle-traffic/Mesh [MeshStandardNodeMaterial]
- 53.4 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 34.2 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 25.7 ms ×1 Scene/world/chunk_-1_-1/Group/detail [MeshStandardNodeMaterial]
- 24 ms ×2 RTT [RTT]
- 22.7 ms ×1 Scene/world/chunk_-1_-1/Group/ground [MeshStandardNodeMaterial]
- 20.6 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 18.5 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 2302.3 ms at t=3.3 s. By src/ owner:
- 2223 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 8.8 ms vert @ src/physics/Physics.ts:36
- 6.6 ms compactPieces @ src/physics/Physics.ts:29
- 2.2 ms (anonymous) @ src/main.ts:1245
- 1.1 ms frame @ src/ui/LoadingSkyline.ts:81
- 1.1 ms progress @ src/ui/TitleScreen.ts:92
- 1.1 ms compact @ src/physics/Physics.ts:103
- 1.1 ms render @ src/render/PostFX.ts:203

All long tasks (> 50 ms), CPU samples by src/ owner:
- 3145.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 355.5 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 317.3 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 315.1 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 211.1 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 196.9 ms make @ src/vehicles/gen/builder.ts:385
- 112.7 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 107.2 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 89.7 ms build @ src/vehicles/gen/builder.ts:183
- 72.2 ms update @ src/physics/Physics.ts:92
- 66.7 ms generate @ src/vehicles/gen/body.ts:66
- 64.5 ms wideOf @ src/sim/traffic.ts:475

by leaf:
- 2305.1 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 355.5 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 296.5 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 188.2 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 171.8 ms make @ src/vehicles/gen/builder.ts:385
- 110.5 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 107.2 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 100.6 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57

Long animation frames, script time:
- 3671.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 139.8 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 138.9 ms (anon) @ src/main.ts:154 [resolve-promise]
- 132 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]
- 106.5 ms (anon) http://localhost:36149/assets/main-DK4jXxVb.js:0
- 91.6 ms (anon) @ src/world/World.ts:146 [event-listener]

## intro

Loop sections (mean ms/frame): render submit 20.3 · player+physics+gameplay 2.5 · audio 1.6 · combat bodies+fx+crowd 1.4 · missions+companions+parked 1.3 · sim 1.1 · input+ui 0.7 · atmosphere+env 0.7 · traffic 0.6 · interiors 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=5.6 s · 4883.2 ms · cpu 2697.4 · render submit 2684, player+physics+gameplay 4.9, sim 3.6
- t=9.7 s · 1983.3 ms · cpu 388 · render submit 175.9, combat bodies+fx+crowd 154.6, sim 34.1
- t=14.0 s · 766.6 ms · cpu 248.5 · audio 89.4, render submit 83.2, sim 35.6
- t=6.7 s · 616.7 ms · cpu 242.9 · missions+companions+parked 159.6, render submit 47.4, player+physics+gameplay 21.6
- t=19.8 s · 5816.4 ms · cpu 241 · render submit 187.2, audio 22.7, sim 15.4
- t=10.7 s · 483.3 ms · cpu 108 · render submit 39.7, player+physics+gameplay 24.8, sim 21.6
- t=12.8 s · 616.6 ms · cpu 102.7 · render submit 58.4, player+physics+gameplay 18.3, sim 13
- t=91.3 s · 450 ms · cpu 101.9 · player+physics+gameplay 50.4, missions+companions+parked 26.6, sim 10.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2429.4 ms ×4 Scene/interiors_warmup/Mesh [MeshBasicNodeMaterial]
- 125.6 ms ×1 Scene/gunplay-fx/fx-decals [MeshBasicNodeMaterial]
- 123.5 ms ×4 (outside renderObject)
- 2.7 ms ×1 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- 2.6 ms ×1 Scene/gunplay-fx/fx-dust [MeshBasicNodeMaterial]
- 2.4 ms ×1 Scene/gunplay-fx/fx-glow [MeshBasicNodeMaterial]

Worst main-thread task: 2698.7 ms at t=0.9 s. By src/ owner:
- 2473.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms (anonymous) @ src/physics/Physics.ts:184
- 3.3 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 1.1 ms step @ src/sim/index.ts:241
- 1.1 ms update @ src/sim/index.ts:219
- 1.1 ms inFootprint @ src/interiors/runtime/locate.ts:28
- 1.1 ms update @ src/interiors/runtime/Interiors.ts:124
- 1.1 ms phaseState @ src/sim/network.ts:81

All long tasks (> 50 ms), CPU samples by src/ owner:
- 3087.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 76.6 ms (anonymous) @ src/physics/Physics.ts:184
- 60.2 ms make @ src/vehicles/gen/builder.ts:385
- 48.1 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 38.3 ms vert @ src/physics/Physics.ts:36
- 33.9 ms layerPieces @ src/characters/build/layering.ts:16
- 26.3 ms walkPath @ src/sim/peds.ts:1193
- 25.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 23 ms (no src/ frame) getProgramParameter @ (native)
- 23 ms (no src/ frame) analyze @ node_modules/three/build/three.tsl.js:1729
- 21.9 ms (no src/ frame) removeChain @ node_modules/three/build/three.webgpu.js:13405
- 20.8 ms walk @ src/sim/peds.ts:900

by leaf:
- 2434.1 ms getProgramParameter @ (native)
- 62.4 ms build @ node_modules/three/build/three.tsl.js:1851
- 60.2 ms bufferSubData @ (native)
- 58 ms make @ src/vehicles/gen/builder.ts:385
- 54.7 ms wasm-function[96] @ 00bc1dde
- 38.3 ms vert @ src/physics/Physics.ts:36
- 35 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 35 ms analyze @ node_modules/three/build/three.tsl.js:1729

Long animation frames, script time:
- 7931 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 664.3 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 604.2 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 221.9 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 111.5 ms (anon) @ src/vehicles/gen/decals.ts:21 [resolve-promise]
- 110.3 ms (anon) @ src/interiors/runtime/Interiors.ts:82 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 10.3 · sim 4.3 · traffic 2.8 · player+physics+gameplay 2.2 · audio 1.5 · input+ui 1.2 · combat bodies+fx+crowd 1.2 · missions+companions+parked 0.5 · interiors 0.3 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=5.3 s · 416.7 ms · cpu 130.9 · traffic 102.4, render submit 13, sim 8.1
- t=3.7 s · 366.7 ms · cpu 114 · traffic 92.8, render submit 11.5, sim 3.9

Worst main-thread task: 261.9 ms at t=23.0 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 75.5 ms make @ src/vehicles/gen/builder.ts:385
- 31.7 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 28.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 17.5 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 16.4 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 10.9 ms build @ src/vehicles/gen/builder.ts:183
- 7.7 ms angleWeightedNormals @ src/vehicles/gen/builder.ts:331
- 7.7 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 5.5 ms generate @ src/vehicles/gen/body.ts:66
- 5.5 ms tri @ src/vehicles/gen/builder.ts:336
- 5.5 ms vnoise @ src/vehicles/gen/morphs.ts:13
- 4.4 ms step @ src/sim/index.ts:241

by leaf:
- 73.3 ms make @ src/vehicles/gen/builder.ts:385
- 31.7 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 16.4 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 8.8 ms build @ src/vehicles/gen/builder.ts:183
- 7.7 ms angleWeightedNormals @ src/vehicles/gen/builder.ts:331
- 7.7 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 5.5 ms Float32BufferAttribute @ node_modules/three/build/three.core.js:17991
- 5.5 ms tri @ src/vehicles/gen/builder.ts:336

Long animation frames, script time:
- 346.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 11.6 · sim 4.1 · player+physics+gameplay 3 · audio 2.2 · combat bodies+fx+crowd 1.3 · input+ui 1.2 · missions+companions+parked 0.5 · traffic 0.4 · interiors 0.3 · atmosphere+env 0.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3.7 ms ×1 Scene/groundItems/item:flower_stand.carnation/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 262.4 ms at t=22.4 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 5.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 ms update @ src/audio/vehicles/vehicles.ts:362
- 1.1 ms draw @ src/ui/map/MiniMap.ts:163
- 1.1 ms prefetch @ src/ui/map/MiniMap.ts:256
- 1.1 ms mask @ src/ui/map/Explored.ts:88
- 1.1 ms sunPosition @ src/world/Clock.ts:82
- 1.1 ms ray @ src/physics/Physics.ts:194
- 1.1 ms rebuild @ src/gameplay/combat/cover.ts:32
- 1.1 ms updateFrame @ src/gameplay/index.ts:2314
- 1.1 ms ensurePed @ src/gameplay/index.ts:1122
- 1.1 ms nearest @ src/gameplay/items/phone.ts:31
- 1.1 ms stepVehicles @ src/sim/traffic.ts:1039

by leaf:
- 2.2 ms setTargetAtTime @ (native)
- 1.1 ms draw @ src/ui/map/MiniMap.ts:163
- 1.1 ms prefetch @ src/ui/map/MiniMap.ts:256
- 1.1 ms mask @ src/ui/map/Explored.ts:88
- 1.1 ms sunPosition @ src/world/Clock.ts:82
- 1.1 ms wasm-function[476] @ 00bc1dde
- 1.1 ms rebuild @ src/gameplay/combat/cover.ts:32
- 1.1 ms updateFrame @ src/gameplay/index.ts:2314

Long animation frames, script time:
- 132.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 13.4 · sim 4.1 · player+physics+gameplay 3.6 · audio 2.4 · input+ui 1.8 · combat bodies+fx+crowd 1.2 · interiors 0.9 · missions+companions+parked 0.5 · traffic 0.4 · atmosphere+env 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=6.2 s · 383.4 ms · cpu 98.4 · render submit 57.2, sim 16.3, player+physics+gameplay 8.6

Worst main-thread task: 306.2 ms at t=6.2 s. By src/ owner:
- 106.1 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 50.3 ms strandTangents @ src/characters/render/meshes.ts:28
- 25.2 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 9.8 ms toGeometry @ src/characters/render/meshes.ts:5
- 2.2 ms hairSkinnedMesh @ src/characters/render/meshes.ts:87
- 2.2 ms (anonymous) @ src/characters/render/meshes.ts:32

All long tasks (> 50 ms), CPU samples by src/ owner:
- 106.1 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 96.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 50.3 ms strandTangents @ src/characters/render/meshes.ts:28
- 25.2 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 12 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 9.8 ms toGeometry @ src/characters/render/meshes.ts:5
- 8.8 ms (anonymous) @ src/interiors/runtime/Interiors.ts:649
- 6.6 ms update @ src/physics/Physics.ts:92
- 5.5 ms walk @ src/sim/peds.ts:900
- 5.5 ms vehicleContacts @ src/sim/traffic.ts:1187
- 4.4 ms step @ src/sim/index.ts:241
- 3.3 ms update @ src/interiors/runtime/Interiors.ts:124

by leaf:
- 106.1 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 50.3 ms strandTangents @ src/characters/render/meshes.ts:28
- 25.2 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 21.9 ms bufferSubData @ (native)
- 12 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 7.7 ms bindVertexArray @ (native)
- 6.6 ms project @ node_modules/three/build/three.webgpu.js:22111
- 5.5 ms walk @ src/sim/peds.ts:900

Long animation frames, script time:
- 471.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 313.1 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 12.2 ms (anon) @ src/interiors/runtime/Interiors.ts:92 [event-listener]
- 10.3 ms (anon) @ src/audio/core/mixer.ts:82 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 13.7 · player+physics+gameplay 9.5 · sim 4.3 · missions+companions+parked 4.1 · audio 2.4 · input+ui 1.4 · combat bodies+fx+crowd 1.2 · interiors 1 · traffic 0.4 · atmosphere+env 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.8 s · 466.6 ms · cpu 223.6 · render submit 82.9, missions+companions+parked 46.1, sim 39.6
- t=2.1 s · 449.9 ms · cpu 176.2 · missions+companions+parked 117.9, player+physics+gameplay 27.7, render submit 14.7

Worst main-thread task: 563.3 ms at t=4.6 s. By src/ owner:
- 171.8 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 157.5 ms strandTangents @ src/characters/render/meshes.ts:28
- 54.7 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 9.8 ms toGeometry @ src/characters/render/meshes.ts:5
- 4.4 ms (anonymous) @ src/characters/render/meshes.ts:32
- 1.1 ms hairSkinnedMesh @ src/characters/render/meshes.ts:87

All long tasks (> 50 ms), CPU samples by src/ owner:
- 256 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 205.7 ms strandTangents @ src/characters/render/meshes.ts:28
- 98.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 82 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 33.9 ms (anonymous) @ src/physics/Physics.ts:184
- 24.1 ms toGeometry @ src/characters/render/meshes.ts:5
- 13.1 ms evaluate @ src/characters/body/BodyModel.ts:103
- 9.8 ms (anonymous) @ src/characters/render/meshes.ts:32
- 7.7 ms vert @ src/physics/Physics.ts:36
- 5.5 ms walk @ src/sim/peds.ts:900
- 5.5 ms computeFields @ src/characters/build/fields.ts:29
- 4.4 ms query @ src/sim/network.ts:150

by leaf:
- 256 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 205.7 ms strandTangents @ src/characters/render/meshes.ts:28
- 82 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 28.4 ms wasm-function[96] @ 00bc1dde
- 13.1 ms bufferSubData @ (native)
- 13.1 ms evaluate @ src/characters/body/BodyModel.ts:103
- 9.8 ms bufferData @ (native)
- 9.8 ms bindBuffer @ (native)

Long animation frames, script time:
- 1004.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 814.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 37.1 ms (anon) @ src/world/World.ts:146 [event-listener]
- 27 ms (anon) @ src/interiors/runtime/Interiors.ts:92 [event-listener]
- 5.3 ms (anon) @ src/main.ts:1188 [user-callback]
- 5 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]

## car-enter

Loop sections (mean ms/frame): render submit 552.7 · player+physics+gameplay 16.3 · combat bodies+fx+crowd 13.5 · sim 6.1 · audio 2.5 · input+ui 1.3 · world streaming 0.5 · interiors 0.5 · missions+companions+parked 0.5 · traffic 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=11.0 s · 7399.7 ms · cpu 6531 · render submit 6488.2, player+physics+gameplay 23.4, sim 8.6
- t=0.9 s · 650 ms · cpu 234.5 · combat bodies+fx+crowd 147.7, player+physics+gameplay 29.9, sim 22.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3981.4 ms ×21 Scene/vehicle:homestead/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 810.7 ms ×5 Scene/vehicle:homestead/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 556.2 ms ×3 Scene/vehicle:homestead/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 468.4 ms ×2 Scene/vehicle:homestead/LOD/Group/Mesh [MeshPhysicalNodeMaterial]
- 36.2 ms ×1 Scene/vehicle:homestead/LOD/Group/Mesh [MeshBasicNodeMaterial]
- 26.2 ms ×1 vehicle:homestead/Object3D/Object3D/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 25.3 ms ×1 Scene/vehicle-ground/contact-shadow [MeshBasicNodeMaterial]
- 4.9 ms ×1 Scene/vehicle:homestead/LOD/Group/plate [MeshStandardNodeMaterial]
- 4.1 ms ×1 Scene/glass-shards [MeshStandardNodeMaterial]

Worst main-thread task: 6540 ms at t=3.6 s. By src/ owner:
- 5739.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms vert @ src/physics/Physics.ts:36
- 3.3 ms ShardSystem @ src/vehicles/shards.ts:30
- 3.3 ms sampleContacts @ src/vehicles/physics.ts:338
- 3.3 ms update @ src/characters/Character.ts:631
- 2.2 ms q @ src/ui/hud/GameHud.ts:45
- 2.2 ms fixed @ src/engine/Driving.ts:169
- 2.2 ms step @ src/vehicles/physics.ts:143

All long tasks (> 50 ms), CPU samples by src/ owner:
- 5793.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 63.5 ms (anonymous) @ src/physics/Physics.ts:184
- 19.7 ms vert @ src/physics/Physics.ts:36
- 6.6 ms walk @ src/sim/peds.ts:900
- 5.5 ms update @ src/physics/Physics.ts:92
- 5.5 ms faceMasks @ src/characters/build/face.ts:45
- 5.5 ms ball @ src/render/itemModels.ts:55
- 5.5 ms compact @ src/physics/Physics.ts:103
- 4.4 ms update @ src/characters/Character.ts:631
- 4.4 ms sampleAt @ src/sim/geom.ts:22
- 4.4 ms buildSteps @ src/characters/Character.ts:175
- 4.4 ms emitPiece @ src/characters/build/garments.ts:818

by leaf:
- 5295 ms getProgramParameter @ (native)
- 56.9 ms build @ node_modules/three/build/three.tsl.js:1851
- 54.7 ms wasm-function[96] @ 00bc1dde
- 19.7 ms vert @ src/physics/Physics.ts:36
- 19.7 ms getUniformBlockIndex @ (native)
- 18.6 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 14.2 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 10.9 ms analyze @ node_modules/three/build/three.tsl.js:1729

Long animation frames, script time:
- 451.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 22.5 ms (anon) @ src/world/World.ts:146 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 48 · player+physics+gameplay 5.6 · sim 3.3 · audio 2.1 · combat bodies+fx+crowd 0.9 · input+ui 0.8 · interiors 0.7 · missions+companions+parked 0.5 · traffic 0.3 · atmosphere+env 0.2

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=4.6 s · 3583.2 ms · cpu 2411.1 · render submit 2391, player+physics+gameplay 13.1, sim 3.3

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1734.8 ms ×10 Scene/vehicle:homestead/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 244.8 ms ×2 Scene/vehicle:homestead/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 54.1 ms ×1 Scene/vehicle:homestead/LOD/Group/Mesh [MeshStandardNodeMaterial]

Worst main-thread task: 2414.1 ms at t=1.0 s. By src/ owner:
- 2296.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.5 ms vert @ src/physics/Physics.ts:36
- 3.3 ms (anonymous) @ src/physics/Physics.ts:184
- 1.1 ms trav @ src/ui/hud/GameHud.ts:173
- 1.1 ms update @ src/vehicles/Vehicle.ts:974
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms seatPose @ src/vehicles/Vehicle.ts:594
- 1.1 ms update @ src/gameplay/health/Health.ts:150

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2348.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 19.7 ms (anonymous) @ src/physics/Physics.ts:184
- 6.6 ms update @ src/physics/Physics.ts:92
- 6.6 ms Graph @ src/audio/synth/live.ts:35
- 5.5 ms vert @ src/physics/Physics.ts:36
- 2.2 ms drawWorldOverlay @ src/ui/map/MiniMap.ts:268
- 2.2 ms knownNear @ src/ui/map/MapModel.ts:53
- 2.2 ms step @ src/vehicles/physics.ts:143
- 2.2 ms (no src/ frame) update @ node_modules/three/build/three.webgpu.js:5083
- 2.2 ms placeVehicle @ src/sim/traffic.ts:112
- 2.2 ms setParam @ src/audio/world/ambience.ts:260
- 2.2 ms seatPose @ src/vehicles/Vehicle.ts:594

by leaf:
- 1982.3 ms getProgramParameter @ (native)
- 55.8 ms build @ node_modules/three/build/three.tsl.js:1851
- 19.7 ms (anonymous) @ node_modules/three/build/three.tsl.js:25251
- 17.5 ms wasm-function[96] @ 00bc1dde
- 15.3 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 13.1 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 9.8 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 8.8 ms analyze @ node_modules/three/build/three.tsl.js:1729

Long animation frames, script time:
- 9253.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 42.7 ms (anon) @ src/vehicles/assets.ts:121 [event-listener]
- 8.4 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]

## crowd

Loop sections (mean ms/frame): render submit 13.3 · player+physics+gameplay 6.1 · sim 3.1 · audio 1.4 · input+ui 1.3 · combat bodies+fx+crowd 0.9 · interiors 0.6 · missions+companions+parked 0.4 · traffic 0.3 · atmosphere+env 0.2

Worst main-thread task: 54 ms at t=5.8 s. By src/ owner:
- 17.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.5 ms (anonymous) @ src/physics/Physics.ts:184
- 2.2 ms update @ src/physics/Physics.ts:92
- 1.1 ms ensureScale @ src/ui/map/MiniMap.ts:101
- 1.1 ms move @ src/gameplay/police/police.ts:555
- 1.1 ms lookAhead @ src/sim/traffic.ts:586
- 1.1 ms query @ src/sim/network.ts:150
- 1.1 ms (anonymous) @ src/sim/index.ts:363

All long tasks (> 50 ms), CPU samples by src/ owner:
- 27.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 21.9 ms (anonymous) @ src/physics/Physics.ts:184
- 2.2 ms update @ src/physics/Physics.ts:92
- 1.1 ms project @ src/main.ts:990
- 1.1 ms preetham @ src/world/skyModel.ts:12
- 1.1 ms (anonymous) @ src/physics/Physics.ts:86
- 1.1 ms (anonymous) @ src/main.ts:1327
- 1.1 ms step @ src/vehicles/physics.ts:143
- 1.1 ms stepPeds @ src/sim/peds.ts:773
- 1.1 ms step @ src/sim/index.ts:241
- 1.1 ms applyParams @ src/audio/core/voices.ts:274
- 1.1 ms ensureScale @ src/ui/map/MiniMap.ts:101

by leaf:
- 16.4 ms wasm-function[96] @ 00bc1dde
- 3.3 ms bufferSubData @ (native)
- 3.3 ms updateForRender @ node_modules/three/build/three.webgpu.js:6969
- 2.2 ms wasm-function[173] @ 00bc1dde
- 2.2 ms updateMatrixWorld @ node_modules/three/build/three.core.js:13071
- 2.2 ms updateByType @ node_modules/three/build/three.webgpu.js:27090
- 2.2 ms getBindings @ node_modules/three/build/three.webgpu.js:5673
- 1.1 ms getBoundingClientRect @ (native)

Long animation frames, script time:
- 202.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

