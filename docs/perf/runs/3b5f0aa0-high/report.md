# Perf run 3b5f0aa0 · high · webgl2

2026-12-10T06:02:01.646Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 21.4 | 65 | 48.6 / 1273.4 / 2768.5 / **2768.5** | 5 | 18 / 3101 | 65 / 6230 | 39 / 325.3 / 40.9 | 202.5→692.12 (692.12) | 16.7 / 2866.5 |
| intro | 106.9 | 99 | 25.6 / 181.4 / 3099.9 / **8514.3** | 9 | 29 / 8515.7 | 53 / 9923.9 | 121 / 423.9 / 23.1 | 597.97→931.98 (1116.52) | 783.3 / 10132.9 |
| dialogue | 27.1 | 26 | 44.3 / 63.5 / 82 / **82** | 0 | 10 / 284.1 | 0 / 0 | 4 / 13.2 / 7 | 921.02→948.03 (948.03) | 1066.7 / 1450 |
| walk | 26.9 | 29 | 38.3 / 62.6 / 73.5 / **73.5** | 0 | 9 / 302.5 | 1 / 2.6 | 6 / 11.7 / 2.7 | 940.46→936.73 (965.07) | 983.3 / 1449.9 |
| diner | 20.5 | 28 | 39.4 / 177 / 1815.1 / **1815.1** | 4 | 12 / 1823.3 | 9 / 1297.1 | 13 / 87.5 / 25.6 | 953.18→1046.89 (1055.94) | 583.3 / 3333.2 |
| corwin | 19.6 | 23 | 47 / 427 / 560.9 / **560.9** | 3 | 17 / 571.7 | 8 / 289.5 | 15 / 80.4 / 22.3 | 1053.25→1236.4 (1239.1) | 783.3 / 1849.9 |
| car-enter | 80.6 | 6 | 173.5 / 65874.5 / 65874.5 / **65874.5** | 1 | 8 / 65886.1 | 87 / 63500.4 | 27 / 322.6 / 29.7 | 1245.69→1025.08 (1305.03) | 1316.6 / 75746.9 |
| drive | 112.9 | 24 | 56.3 / 29797.7 / 48863.9 / **48863.9** | 3 | 17 / 48869.7 | 86 / 73439.8 | 37 / 689.4 / 38.2 | 1024.41→1139.08 (1161.52) | 999.9 / 56747.7 |
| crowd | 24.7 | 28 | 44.8 / 117.2 / 137.5 / **137.5** | 1 | 12 / 139.7 | 1 / 5.8 | 4 / 13.3 / 3.9 | 1146.74→1179.46 (1192.89) | 900 / 1400 |

## boot

Loop sections (mean ms/frame): render submit 241.4 · player+physics+gameplay 29.3 · sim 15.5 · atmosphere+env 1.3 · input+ui 0.5 · world streaming 0.5 · interiors 0.4 · audio 0.4 · missions+companions+parked 0.3 · traffic 0.1

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=7.1 s · 2866.5 ms · cpu 2768.5 · render submit 2729.2, player+physics+gameplay 35.6, input+ui 2.9
- t=4.3 s · 2783.3 ms · cpu 1273.4 · render submit 1177.8, player+physics+gameplay 86.3, atmosphere+env 6.8
- t=9.1 s · 1949.9 ms · cpu 794.8 · render submit 526.6, player+physics+gameplay 266.8, input+ui 0.8
- t=14.4 s · 800 ms · cpu 177.5 · sim 128.8, render submit 39.5, player+physics+gameplay 6.3
- t=12.2 s · 1983.2 ms · cpu 172.4 · render submit 164.9, player+physics+gameplay 6.6, input+ui 0.4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2572.4 ms ×2 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 822.7 ms ×1 Scene/world/chunk##/Group/spill [MeshBasicNodeMaterial]
- 651.9 ms ×2 Scene/streetLights/Mesh [MeshStandardNodeMaterial]
- 438.4 ms ×1 Shadow Map [ ID: 91 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 354.9 ms ×2 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 212.6 ms ×6 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 125.3 ms ×4 Scene/signalHeads/pedPanel [MeshBasicNodeMaterial]
- 115.4 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 109.2 ms ×2 Scene/world/chunk_-1_-1/Group/ground [MeshStandardNodeMaterial]
- 84.8 ms ×1 Scene/streetFurniture/signPoles [MeshStandardMaterial]

Worst main-thread task: 3101 ms at t=21.8 s. By src/ owner:
- 3028 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.4 ms (anonymous) @ src/physics/Physics.ts:182
- 3.3 ms (anonymous) @ src/main.ts:1250
- 3.3 ms walk @ src/sim/peds.ts:900
- 3.3 ms pick @ src/sim/archetypes.ts:249
- 3.3 ms registerBeatPosts @ src/gameplay/index.ts:2698
- 2.2 ms stepPeds @ src/sim/peds.ts:773
- 2.2 ms intersection @ src/mission/places.ts:73

All long tasks (> 50 ms), CPU samples by src/ owner:
- 7494.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 110.1 ms (anonymous) @ src/physics/Physics.ts:182
- 92.6 ms update @ src/physics/Physics.ts:92
- 78.5 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 65.4 ms wideOf @ src/sim/traffic.ts:475
- 56.7 ms vert @ src/physics/Physics.ts:36
- 32.7 ms blank$1 @ src/interiors/runtime/surfaceTextures.ts:23
- 26.2 ms create @ src/physics/Physics.ts:55
- 25.1 ms compactPieces @ src/physics/Physics.ts:29
- 18.5 ms walk @ src/sim/peds.ts:900
- 15.3 ms createRenderer @ src/engine/renderer.ts:6
- 14.2 ms (anonymous) @ src/main.ts:1250

by leaf:
- 3381.2 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 2675.9 ms getProgramParameter @ (native)
- 152.6 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 134.1 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 118.8 ms build @ node_modules/three/build/three.tsl.js:1851
- 88.3 ms wasm-function[96] @ 00bc1dde
- 78.5 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 69.8 ms get @ node_modules/three/build/three.webgpu.js:34710

Long animation frames, script time:
- 5929 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 243.2 ms (anon) @ src/interiors/runtime/surfaceTextures.ts:41 [resolve-promise]
- 221.6 ms (anon) @ src/world/World.ts:146 [event-listener]
- 144 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 135.9 ms (anon) @ src/main.ts:153 [resolve-promise]
- 122.4 ms (anon) http://localhost:40281/assets/main-BavtW60R.js:0

## intro

Loop sections (mean ms/frame): render submit 169.4 · traffic 12.5 · traffic: car lights 4.7 · missions+companions+parked 4.5 · player+physics+gameplay 4.1 · sim 2.7 · audio 2.3 · combat bodies+fx+crowd 2.2 · input+ui 0.8 · interiors 0.5

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=14.1 s · 10132.9 ms · cpu 8514.3 · render submit 6519.8, traffic 1185.8, traffic: car lights 458.1
- t=-0.1 s · 5816.5 ms · cpu 3099.9 · render submit 3047.7, sim 17.7, atmosphere+env 11.2
- t=104.0 s · 9533.1 ms · cpu 2826 · render submit 2691.8, player+physics+gameplay 49.3, missions+companions+parked 39.2
- t=37.3 s · 6683 ms · cpu 1836.9 · render submit 1691.8, combat bodies+fx+crowd 127.3, input+ui 6.2
- t=4.0 s · 1566.7 ms · cpu 842.1 · render submit 805, player+physics+gameplay 19, sim 14.5
- t=105.6 s · 1666.5 ms · cpu 181.4 · render submit 129.1, input+ui 20.7, sim 7.9
- t=29.3 s · 1050 ms · cpu 152.4 · render submit 122.4, traffic 10.1, player+physics+gameplay 9.7
- t=93.6 s · 4799.8 ms · cpu 132.2 · render submit 126.5, combat bodies+fx+crowd 1.8, atmosphere+env 1.1

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2477.5 ms ×1 Shadow Map [ ID: 91 ]/character:char.teddy_arce:74/SkinnedMesh [MeshSSSNodeMaterial]
- 2123.7 ms ×1 Scene/world/chunk_-4_-3/lod1 [MeshStandardNodeMaterial]
- 1031.7 ms ×1 Scene/Mesh [MeshBasicNodeMaterial]
- 723.5 ms ×1 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]
- 718.7 ms ×1 Scene/combatants/character:npc.beat_cop:11475/SkinnedMesh [MeshSSSNodeMaterial]
- 517.6 ms ×1 Scene/combatants/character:npc.beat_cop:11475/hair [MeshPhysicalNodeMaterial]
- 339.3 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 195.2 ms ×5 (outside renderObject)
- 179.2 ms ×1 Scene/world/chunk#_-1/Group/ground [MeshStandardNodeMaterial]
- 167.4 ms ×1 Scene/Mesh [NodeMaterial]

Worst main-thread task: 8515.7 ms at t=4.1 s. By src/ owner:
- 6242.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 404.4 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 364.1 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 267 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 196.2 ms make @ src/vehicles/gen/builder.ts:385
- 135.2 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 105.7 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 82.8 ms weldNormals @ src/vehicles/gen/builder.ts:233

All long tasks (> 50 ms), CPU samples by src/ owner:
- 11772 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 555.9 ms (anonymous) @ src/characters/heads/rocketbox.ts:349
- 404.4 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 364.1 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 281.2 ms taubin @ src/characters/build/garments.ts:49
- 267 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 196.2 ms make @ src/vehicles/gen/builder.ts:385
- 140.6 ms (no src/ frame) getProgramParameter @ (native)
- 135.2 ms extractRegions @ src/vehicles/gen/builder.ts:371
- 133 ms evaluate @ src/characters/body/BodyModel.ts:103
- 124.3 ms (anonymous) @ src/characters/build/shoes.ts:343
- 123.2 ms (no src/ frame) texSubImage2D @ (native)

by leaf:
- 9563.7 ms getProgramParameter @ (native)
- 621.3 ms bufferData @ (native)
- 555.9 ms (anonymous) @ src/characters/heads/rocketbox.ts:349
- 404.4 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 367.3 ms texSubImage2D @ (native)
- 343.3 ms splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 281.2 ms taubin @ src/characters/build/garments.ts:49
- 206 ms build @ node_modules/three/build/three.tsl.js:1851

Long animation frames, script time:
- 18891 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1384.8 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 684.5 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 675 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 197.5 ms (anon) :-1
- 195.4 ms (anon) @ src/interiors/runtime/surfaceTextures.ts:41 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 21.7 · sim 7.9 · audio 6.6 · player+physics+gameplay 2.7 · combat bodies+fx+crowd 1.7 · input+ui 1.2 · missions+companions+parked 1.1 · traffic 0.4 · interiors 0.4 · atmosphere+env 0.2

Worst main-thread task: 284.1 ms at t=27.1 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 209.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 16.3 ms promote @ src/audio/core/voices.ts:228
- 12 ms walk @ src/sim/peds.ts:900
- 12 ms filter @ src/audio/synth/live.ts:37
- 10.9 ms worklet @ src/audio/synth/live.ts:41
- 6.5 ms loop @ src/audio/synth/live.ts:38
- 5.4 ms update @ src/characters/Character.ts:631
- 4.4 ms step @ src/sim/index.ts:241
- 4.4 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 4.4 ms stepPeds @ src/sim/peds.ts:773
- 4.4 ms dispose @ src/audio/synth/live.ts:44
- 4.4 ms gain @ src/audio/synth/live.ts:36

by leaf:
- 21.8 ms bufferSubData @ (native)
- 20.7 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 16.3 ms createBiquadFilter @ (native)
- 15.3 ms project @ node_modules/three/build/three.webgpu.js:22111
- 12 ms walk @ src/sim/peds.ts:900
- 10.9 ms createGain @ (native)
- 9.8 ms bindBuffer @ (native)
- 9.8 ms update @ node_modules/three/build/three.webgpu.js:27035

Long animation frames, script time:
- 806 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 7 ms (anon) @ src/ui/map/MiniMap.ts:248 [user-callback]
- 5.6 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]

## walk

Loop sections (mean ms/frame): render submit 19.5 · sim 8.1 · audio 5.8 · player+physics+gameplay 3.3 · combat bodies+fx+crowd 2.1 · input+ui 1.6 · missions+companions+parked 0.7 · traffic 0.4 · interiors 0.4 · atmosphere+env 0.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2.6 ms ×1 Scene/groundItems/item:flower_stand.bunch_of_daisies/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 302.5 ms at t=27.0 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 147.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 16.3 ms walk @ src/sim/peds.ts:900
- 12 ms gain @ src/audio/synth/live.ts:36
- 10.9 ms filter @ src/audio/synth/live.ts:37
- 9.8 ms stepPeds @ src/sim/peds.ts:773
- 8.7 ms step @ src/sim/index.ts:241
- 7.6 ms promote @ src/audio/core/voices.ts:228
- 5.4 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 4.4 ms (anonymous) @ src/main.ts:1526
- 4.4 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 4.4 ms strideOf @ src/characters/anim/Animator.ts:207
- 3.3 ms update @ src/physics/Physics.ts:92

by leaf:
- 17.4 ms bufferSubData @ (native)
- 16.3 ms walk @ src/sim/peds.ts:900
- 12 ms createGain @ (native)
- 9.8 ms stepPeds @ src/sim/peds.ts:773
- 8.7 ms createBiquadFilter @ (native)
- 8.7 ms step @ src/sim/index.ts:241
- 7.6 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 5.4 ms updateNode @ node_modules/three/build/three.webgpu.js:16571

Long animation frames, script time:
- 569.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 87 · audio 10.1 · sim 9.4 · player+physics+gameplay 5.8 · combat bodies+fx+crowd 2.4 · input+ui 1.9 · interiors 1.2 · missions+companions+parked 1.2 · atmosphere+env 0.3 · traffic 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=6.1 s · 3333.2 ms · cpu 1815.1 · render submit 1715.8, sim 48.3, player+physics+gameplay 20.7
- t=10.0 s · 799.9 ms · cpu 177 · render submit 71.5, audio 36.2, sim 35.3
- t=7.0 s · 866.6 ms · cpu 173.9 · render submit 80, player+physics+gameplay 33.2, audio 20.8
- t=2.2 s · 716.6 ms · cpu 160.9 · render submit 76.9, audio 42.4, sim 16.5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 996 ms ×1 Scene/interiors/interior_b3742u4/cell_shop/Mesh [MeshBasicNodeMaterial]
- 178.1 ms ×1 Scene/interiors/interior_b3742u4/door_b3742u4:street/Mesh [MeshBasicNodeMaterial]
- 70.3 ms ×2 Scene/interiors/interior_b3742/door_b3742:street/Mesh [MeshBasicNodeMaterial]
- 12.5 ms ×1 Scene/interiors/interior_b3665u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 12.1 ms ×1 Scene/interiors/interior_b3367/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 11.8 ms ×1 Scene/interiors/interior_b3665/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 11.6 ms ×1 Scene/interiors/interior_b3554u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 4.7 ms ×1 Scene/interiors/interior_b3554/cell_floor1/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 1823.3 ms at t=2.8 s. By src/ owner:
- 1535.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 20.7 ms stepVehicles @ src/sim/traffic.ts:1039
- 8.7 ms (anonymous) @ src/interiors/runtime/Interiors.ts:601
- 4.4 ms stepPeds @ src/sim/peds.ts:773
- 3.3 ms update @ src/interiors/runtime/Interiors.ts:121
- 2.2 ms vert @ src/physics/Physics.ts:36
- 2.2 ms fixedUpdate @ src/player/PlayerController.ts:75
- 2.2 ms snap @ src/gameplay/integration/simAdapter.ts:90

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1729.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 83.9 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 65.4 ms strandTangents @ src/characters/render/meshes.ts:28
- 29.4 ms stepVehicles @ src/sim/traffic.ts:1039
- 24 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 20.7 ms filter @ src/audio/synth/live.ts:37
- 14.2 ms promote @ src/audio/core/voices.ts:228
- 13.1 ms update @ src/physics/Physics.ts:92
- 13.1 ms worklet @ src/audio/synth/live.ts:41
- 12 ms step @ src/sim/index.ts:241
- 12 ms (anonymous) @ src/interiors/runtime/Interiors.ts:601
- 9.8 ms vert @ src/physics/Physics.ts:36

by leaf:
- 1215.3 ms getProgramParameter @ (native)
- 185.3 ms texSubImage3D @ (native)
- 83.9 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 65.4 ms strandTangents @ src/characters/render/meshes.ts:28
- 34.9 ms build @ node_modules/three/build/three.tsl.js:1851
- 29.4 ms stepVehicles @ src/sim/traffic.ts:1039
- 24 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 21.8 ms bufferSubData @ (native)

Long animation frames, script time:
- 2895.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 241.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 32.5 ms (anon) @ src/interiors/runtime/Interiors.ts:89 [event-listener]
- 26.3 ms (anon) @ src/input/Input.ts:121 [event-listener]
- 9.5 ms (anon) @ src/characters/heads/rocketbox.ts:139 [resolve-promise]

## corwin

Loop sections (mean ms/frame): render submit 56 · player+physics+gameplay 10.8 · missions+companions+parked 8.5 · sim 8.3 · audio 6 · combat bodies+fx+crowd 4.6 · interiors 1.7 · input+ui 1.2 · world streaming 0.5 · traffic 0.5

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=6.0 s · 1849.9 ms · cpu 560.9 · render submit 491.5, sim 20.9, player+physics+gameplay 12.4
- t=2.2 s · 1699.9 ms · cpu 427 · render submit 248.6, combat bodies+fx+crowd 44.8, sim 43.1
- t=4.1 s · 1116.6 ms · cpu 220.6 · missions+companions+parked 147.2, render submit 34.3, player+physics+gameplay 19.6

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 187.7 ms ×1 Scene/interiors/interior_b2989u0/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 34 ms ×1 Scene/crowd/character:ped:3069141724/SkinnedMesh [MeshSSSNodeMaterial]
- 18 ms ×1 Scene/interiors/interior_b499u0/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 17.6 ms ×1 Shadow Map [ ID: 91 ]/crowd/character:ped:3069141724/SkinnedMesh [MeshSSSNodeMaterial]
- 14.8 ms ×1 Scene/interiors/interior_b3979u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 7.9 ms ×1 Scene/interiors/interior_b3978/cell_bulkhead/Mesh [MeshBasicNodeMaterial]
- 5 ms ×1 Scene/interiors/interior_b3978u1/cell_shop/Mesh [MeshBasicNodeMaterial]
- 4.5 ms ×1 Scene/interiors/interior_interior.corwin_lobby/cell_room#F/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 571.7 ms at t=4.2 s. By src/ owner:
- 260.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms filter @ src/audio/synth/live.ts:37
- 3.3 ms step @ src/sim/index.ts:241
- 3.3 ms resolved @ src/vehicles/traffic.ts:222
- 3.3 ms (anonymous) @ src/interiors/runtime/Interiors.ts:601
- 2.2 ms mask @ src/ui/map/Explored.ts:88
- 2.2 ms requestNear @ src/characters/crowd/CrowdRenderer.ts:458
- 2.2 ms (anonymous) @ src/characters/crowd/CrowdRenderer.ts:478

All long tasks (> 50 ms), CPU samples by src/ owner:
- 615.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 83.9 ms strandTangents @ src/characters/render/meshes.ts:28
- 82.8 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 51.2 ms (anonymous) @ src/physics/Physics.ts:182
- 30.5 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 29.4 ms (anonymous) @ src/characters/heads/rocketbox.ts:384
- 20.7 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 17.4 ms filter @ src/audio/synth/live.ts:37
- 14.2 ms requestNear @ src/characters/crowd/CrowdRenderer.ts:458
- 14.2 ms (anonymous) @ src/characters/heads/rocketbox.ts:349
- 13.1 ms creaseField @ src/characters/build/garmentFit.ts:446
- 12 ms computeFields @ src/characters/build/fields.ts:29

by leaf:
- 173.3 ms getProgramParameter @ (native)
- 83.9 ms strandTangents @ src/characters/render/meshes.ts:28
- 82.8 ms packVertexBuffers @ src/characters/render/meshes.ts:52
- 44.7 ms wasm-function[96] @ 00bc1dde
- 42.5 ms bufferSubData @ (native)
- 30.5 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:280
- 29.4 ms (anonymous) @ src/characters/heads/rocketbox.ts:384
- 18.5 ms _getChildren @ node_modules/three/build/three.tsl.js:1356

Long animation frames, script time:
- 2003.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 423 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 55.1 ms (anon) :-1
- 36.5 ms (anon) @ src/world/World.ts:146 [event-listener]
- 21.4 ms (anon) @ src/interiors/runtime/Interiors.ts:89 [event-listener]
- 19.9 ms (anon) @ src/characters/heads/rocketbox.ts:139 [resolve-promise]

## car-enter

Loop sections (mean ms/frame): render submit 11005.1 · combat bodies+fx+crowd 38.4 · player+physics+gameplay 22.5 · sim 10.3 · audio 4.5 · world streaming 1.7 · missions+companions+parked 1.6 · interiors 1.4 · input+ui 0.9 · traffic 0.5

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=79.5 s · 75746.9 ms · cpu 65874.5 · render submit 65812.5, player+physics+gameplay 39.2, sim 9.1

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 39334.6 ms ×19 Scene/vehicle:butterfly/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 9037.5 ms ×7 Scene/vehicle:butterfly/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 7501 ms ×18 Shadow Map [ ID: 91 ]/vehicle:butterfly/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 1699.5 ms ×6 Shadow Map [ ID: 91 ]/vehicle:butterfly/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 1492.1 ms ×8 Scene/vehicle:butterfly/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 1467.4 ms ×4 Scene/vehicle:butterfly/LOD/Group/Mesh [MeshPhysicalNodeMaterial]
- 1227 ms ×8 vehicle:butterfly/Object3D/Object3D/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 497.7 ms ×4 Shadow Map [ ID: 91 ]/vehicle:butterfly/LOD/Group/Mesh [MeshPhysicalNodeMaterial]
- 438.5 ms ×8 Shadow Map [ ID: 91 ]/vehicle:butterfly/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 422.9 ms ×1 Scene/glass-shards [MeshStandardNodeMaterial]

Worst main-thread task: 65886.1 ms at t=4.0 s. By src/ owner:
- 63819.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 25.1 ms (anonymous) @ src/physics/Physics.ts:182
- 4.4 ms ShardSystem @ src/vehicles/shards.ts:30
- 4.4 ms update @ src/characters/Character.ts:631
- 3.3 ms sampleContacts @ src/vehicles/physics.ts:338
- 2.2 ms update @ src/vehicles/Vehicle.ts:974
- 2.2 ms syncGround @ src/vehicles/Vehicle.ts:1208
- 2.2 ms update @ src/physics/Physics.ts:92

All long tasks (> 50 ms), CPU samples by src/ owner:
- 64109.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 77.4 ms (anonymous) @ src/physics/Physics.ts:182
- 62.1 ms evaluate @ src/characters/body/BodyModel.ts:103
- 54.5 ms make @ src/vehicles/gen/builder.ts:385
- 32.7 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:57
- 24 ms build @ src/vehicles/gen/builder.ts:183
- 24 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 16.3 ms (anonymous) @ src/characters/build/shoes.ts:343
- 12 ms buildSteps @ src/characters/Character.ts:175
- 12 ms computeFields @ src/characters/build/fields.ts:29
- 7.6 ms chainCoord @ src/characters/build/fields.ts:48
- 6.5 ms toShell @ src/world/World.ts:370

by leaf:
- 61882.6 ms getProgramParameter @ (native)
- 378.2 ms build @ node_modules/three/build/three.tsl.js:1851
- 104.6 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 99.2 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 93.7 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 74.1 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 63.2 ms wasm-function[96] @ 00bc1dde
- 62.1 ms evaluate @ src/characters/body/BodyModel.ts:103

Long animation frames, script time:
- 66457.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 11.4 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 3310.1 · player+physics+gameplay 9.2 · audio 5.6 · sim 5.2 · interiors 1.8 · input+ui 1 · combat bodies+fx+crowd 1 · missions+companions+parked 0.7 · traffic 0.4 · atmosphere+env 0.3

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=58.6 s · 56747.7 ms · cpu 48863.9 · render submit 48840.2, player+physics+gameplay 10.2, audio 6.3
- t=94.6 s · 36031.9 ms · cpu 29797.7 · render submit 29747.9, player+physics+gameplay 35.6, audio 6.7
- t=-0.0 s · 1616.5 ms · cpu 199.2 · render submit 167.5, player+physics+gameplay 16.2, sim 5.6

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 47707.2 ms ×25 Scene/vehicle:butterfly/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 12412 ms ×11 Scene/vehicle:butterfly/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 7839.1 ms ×21 Shadow Map [ ID: 91 ]/vehicle:butterfly/LOD/Group/Group/Mesh [MeshStandardNodeMaterial]
- 2736.1 ms ×9 Scene/vehicle:butterfly/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 1511.8 ms ×5 Scene/vehicle:butterfly/LOD/Group/Mesh [MeshPhysicalNodeMaterial]
- 727.1 ms ×1 Scene/interiors/interior_b1350/cell_floor1/Mesh [MeshBasicNodeMaterial]
- 399.2 ms ×8 Shadow Map [ ID: 91 ]/vehicle:butterfly/LOD/Group/Group/Mesh [MeshPhysicalNodeMaterial]
- 104 ms ×5 Shadow Map [ ID: 91 ]/vehicle:butterfly/LOD/Group/Mesh [MeshStandardNodeMaterial]
- 3.3 ms ×1 Scene/interiors/interior_b357u1/cell_shop/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 48869.7 ms at t=1.9 s. By src/ owner:
- 46267.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms (anonymous) @ src/physics/Physics.ts:182
- 2.2 ms promote @ src/audio/core/voices.ts:228
- 1.1 ms slowUpdate @ src/ui/hud/GameHud.ts:243
- 1.1 ms update @ src/world/Storefronts.ts:126
- 1.1 ms (anonymous) @ src/vehicles/physics.ts:246
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms step @ src/vehicles/physics.ts:143

All long tasks (> 50 ms), CPU samples by src/ owner:
- 75034.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 18.5 ms (anonymous) @ src/physics/Physics.ts:182
- 17.4 ms update @ src/physics/Physics.ts:92
- 15.3 ms promote @ src/audio/core/voices.ts:228
- 13.1 ms vertexTriangles @ src/vehicles/gen/builder.ts:513
- 12 ms filter @ src/audio/synth/live.ts:37
- 9.8 ms step @ src/vehicles/physics.ts:143
- 9.8 ms gain @ src/audio/synth/live.ts:36
- 8.7 ms lookAhead @ src/sim/traffic.ts:586
- 8.7 ms walk @ src/sim/peds.ts:900
- 8.7 ms ensureDentGeo @ src/vehicles/Vehicle.ts:1386
- 7.6 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:562

by leaf:
- 70729 ms getProgramParameter @ (native)
- 819.7 ms build @ node_modules/three/build/three.tsl.js:1851
- 204.9 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 154.8 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 126.4 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 85 ms getNodeType @ node_modules/three/build/three.tsl.js:1567
- 73 ms build @ node_modules/three/build/three.tsl.js:3962
- 73 ms getNodeFromHash @ node_modules/three/build/three.webgpu.js:13471

Long animation frames, script time:
- 79977.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 143.2 ms pump @ src/vehicles/gen/cavity.ts:156 [user-callback]
- 44.5 ms (anon) @ src/vehicles/assets.ts:121 [event-listener]
- 38.4 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 9.3 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 7.8 ms (anon) @ src/interiors/runtime/Interiors.ts:89 [event-listener]

## crowd

Loop sections (mean ms/frame): render submit 32.7 · audio 5.6 · player+physics+gameplay 5.1 · sim 4.9 · interiors 1.2 · combat bodies+fx+crowd 0.9 · input+ui 0.7 · missions+companions+parked 0.6 · atmosphere+env 0.5 · traffic 0.4

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=16.3 s · 999.9 ms · cpu 137.5 · render submit 110.5, audio 10.7, sim 6.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 5.8 ms ×1 Scene/interiors/interior_b357u2/cell_shop/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 139.7 ms at t=15.3 s. By src/ owner:
- 43.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms walk @ src/sim/peds.ts:900
- 2.2 ms update @ src/physics/Physics.ts:92
- 2.2 ms feedEdgeLanes @ src/sim/traffic.ts:265
- 1.1 ms distToStreet @ src/ui/map/grid.ts:146
- 1.1 ms (anonymous) @ src/vehicles/physics.ts:246
- 1.1 ms ray @ src/physics/Physics.ts:192
- 1.1 ms update @ src/gameplay/combat/melee.ts:175

All long tasks (> 50 ms), CPU samples by src/ owner:
- 325.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 21.8 ms update @ src/physics/Physics.ts:92
- 14.2 ms promote @ src/audio/core/voices.ts:228
- 13.1 ms walk @ src/sim/peds.ts:900
- 12 ms filter @ src/audio/synth/live.ts:37
- 8.7 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 7.6 ms step @ src/sim/index.ts:241
- 4.4 ms update @ src/gameplay/health/Health.ts:150
- 4.4 ms update @ src/audio/core/voices.ts:175
- 4.4 ms lookAhead @ src/sim/traffic.ts:586
- 4.4 ms dispose @ src/audio/synth/live.ts:44
- 4.4 ms (anonymous) @ src/vehicles/physics.ts:246

by leaf:
- 43.6 ms bufferSubData @ (native)
- 21.8 ms update @ node_modules/three/build/three.webgpu.js:27035
- 20.7 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 15.3 ms project @ node_modules/three/build/three.webgpu.js:22111
- 14.2 ms createBiquadFilter @ (native)
- 13.1 ms walk @ src/sim/peds.ts:900
- 13.1 ms updateMatrixWorld @ node_modules/three/build/three.core.js:13071
- 13.1 ms _update @ node_modules/three/build/three.webgpu.js:8906

Long animation frames, script time:
- 1153.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 44.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:280 [event-listener]
- 35.6 ms pump @ src/vehicles/gen/cavity.ts:156 [user-callback]
- 8.8 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]
- 7.3 ms (anon) @ src/characters/heads/rocketbox.ts:139 [resolve-promise]

