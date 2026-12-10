# Perf run 1df99393 · high · webgl2

2026-12-10T10:19:43.772Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 23.5 | 65 | 36.8 / 1526.9 / 3138.2 / **3138.2** | 5 | 14 / 3148.6 | 47 / 4056.7 | 40 / 263.2 / 25 | 119.36→684.18 (684.18) | 33.4 / 3266.5 |
| intro | 261.4 | 87 | 57.2 / 2048.9 / 17892.1 / **113656.1** | 7 | 65 / 113658.3 | 183 / 107583.7 | 467 / 5774.1 / 51.9 | 731.69→1040.41 (1155.67) | 899.9 / 132194.7 |
| dialogue | 26.7 | 28 | 38.7 / 55.7 / 76.8 / **76.8** | 0 | 4 / 565.1 | 0 / 0 | 4 / 9.6 / 2.9 | 1055.35→1055.26 (1060.46) | 983.2 / 1516.5 |
| walk | 27.5 | 29 | 41 / 71.2 / 124.5 / **124.5** | 1 | 8 / 564.2 | 1 / 3.3 | 6 / 15.4 / 3.4 | 1045.13→1048.56 (1069.7) | 966.7 / 1583.3 |
| diner | 20.4 | 30 | 48 / 151.6 / 192.4 / **192.4** | 2 | 17 / 617.1 | 7 / 124.6 | 9 / 60.9 / 17.2 | 1078.45→1208.61 (1231.68) | 616.6 / 1616.6 |
| corwin | 21.3 | 26 | 45.7 / 175.9 / 427.8 / **427.8** | 3 | 13 / 636.1 | 2 / 34.8 | 10 / 84.9 / 20.6 | 1284.75→1454.6 (1454.6) | 766.7 / 1733.2 |
| car-enter | 14.9 | 7 | 314.5 / 2213.8 / 2213.8 / **2213.8** | 3 | 9 / 2218.2 | 5 / 76.7 | 42 / 868.8 / 60.8 | 1498.44→1322.64 (1498.44) | 2283.2 / 3633.2 |
| drive | 31.3 | 30 | 65.1 / 159.2 / 234.6 / **234.6** | 1 | 29 / 594.2 | 1 / 6.3 | 9 / 117.3 / 55.2 | 1329.64→1222.51 (1437.06) | 1066.6 / 1833.2 |
| crowd | 26.5 | 28 | 55.5 / 75 / 75.1 / **75.1** | 0 | 18 / 77.6 | 0 / 0 | 4 / 19.7 / 6.1 | 1230.43→1277.43 (1295.86) | 966.5 / 1566.6 |

## boot

Loop sections (mean ms/frame): render submit 247.1 · player+physics+gameplay 19.3 · sim 15.2 · atmosphere+env 2.7 · input+ui 0.8 · world streaming 0.8 · missions+companions+parked 0.3 · interiors 0.2 · traffic 0.1 · combat bodies+fx+crowd 0

Draw calls p50 168 (max 173), triangles p50 2.60 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=8.0 s · 3266.5 ms · cpu 3138.2 · render submit 3094.9, player+physics+gameplay 35.2, input+ui 7.2
- t=4.7 s · 3099.9 ms · cpu 1526.9 · render submit 1383.8, player+physics+gameplay 133.4, atmosphere+env 6.7
- t=9.8 s · 1833.2 ms · cpu 714.5 · render submit 603.3, player+physics+gameplay 104.9, atmosphere+env 5.8
- t=13.5 s · 1983.2 ms · cpu 175.5 · render submit 138.2, atmosphere+env 27.7, player+physics+gameplay 9.1
- t=15.6 s · 783.3 ms · cpu 169.4 · sim 113.8, render submit 46.1, player+physics+gameplay 6.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1552.3 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 896.7 ms ×1 Scene/world/chunk_-1#/Group/spill [MeshBasicNodeMaterial]
- 524.8 ms ×1 Shadow Map [ ID: 95 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 278 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 148.8 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 114.7 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 72.2 ms ×2 Scene/streetFurniture/osmSignals/Mesh [MeshBasicNodeMaterial]
- 54 ms ×1 Scene/streetLights/Mesh [MeshStandardMaterial]
- 48 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 45.9 ms ×1 Scene/storefronts/storefrontSigns [MeshStandardNodeMaterial]

Worst main-thread task: 3148.6 ms at t=4.9 s. By src/ owner:
- 3060.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 19.6 ms vert @ src/physics/Physics.ts:36
- 9.8 ms compactPieces @ src/physics/Physics.ts:29
- 6.5 ms (anonymous) @ src/main.ts:1325
- 2.2 ms compact @ src/physics/Physics.ts:103
- 1.1 ms progressNear @ src/world/World.ts:231
- 1.1 ms (anonymous) @ src/render/PostFX.ts:129
- 1.1 ms (anonymous) @ src/render/lampLight.ts:56

All long tasks (> 50 ms), CPU samples by src/ owner:
- 5019.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 126.4 ms update @ src/physics/Physics.ts:92
- 78.5 ms (anonymous) @ src/physics/Physics.ts:184
- 76.3 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 63.2 ms wideOf @ src/sim/traffic.ts:475
- 38.1 ms vert @ src/physics/Physics.ts:36
- 24 ms create @ src/physics/Physics.ts:55
- 19.6 ms compactPieces @ src/physics/Physics.ts:29
- 17.4 ms walk @ src/sim/peds.ts:900
- 15.3 ms createRenderer @ src/engine/renderer.ts:6
- 15.3 ms (anonymous) @ src/main.ts:1325
- 15.3 ms stepPeds @ src/sim/peds.ts:773

by leaf:
- 3847.7 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 111.2 ms get @ node_modules/three/build/three.webgpu.js:34710
- 107.9 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 103.5 ms wasm-function[297] @ 00bc1dde
- 89.4 ms build @ node_modules/three/build/three.tsl.js:1851
- 86.1 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 76.3 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 63.2 ms wasm-function[96] @ 00bc1dde

Long animation frames, script time:
- 6382.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 434.6 ms (anon) @ src/interiors/runtime/surfaceTextures.ts:41 [resolve-promise]
- 287 ms (anon) @ src/world/World.ts:146 [event-listener]
- 137.8 ms (anon) @ src/main.ts:154 [resolve-promise]
- 130.7 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 122.4 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 1730.9 · sim 8.8 · traffic 7.1 · audio 6.5 · player+physics+gameplay 5.3 · missions+companions+parked 3.2 · traffic: car lights 3 · combat bodies+fx+crowd 1.8 · world streaming 0.5 · input+ui 0.4

Draw calls p50 508 (max 7413), triangles p50 4.24 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=245.1 s · 132194.7 ms · cpu 113656.1 · render submit 113633.2, sim 9.4, combat bodies+fx+crowd 5.1
- t=111.7 s · 29332.1 ms · cpu 17892.1 · render submit 17866.7, sim 11.7, audio 8.1
- t=59.0 s · 11499.6 ms · cpu 8250.6 · render submit 8225.5, sim 10.7, audio 5.5
- t=14.5 s · 10549.6 ms · cpu 6457.7 · render submit 5519.7, traffic 501.7, traffic: car lights 248.8
- t=46.8 s · 5799.8 ms · cpu 2048.9 · render submit 2022.6, audio 13.2, sim 7.2
- t=257.6 s · 1816.6 ms · cpu 403.3 · render submit 376.9, traffic 8.4, combat bodies+fx+crowd 6.1
- t=246.6 s · 1466.6 ms · cpu 335 · render submit 309.8, sim 12.5, audio 5.3

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 15442.6 ms ×2 vehicle-warmup/vehicle:promenade/LOD/Group/Group/veh-morph [veh-shut-met-worn-shaped-cab-see-trimhigh]
- 7300.1 ms ×1 Scene/warmup/vehicle-warmup/vehicle:promenade/LOD/Mesh [veh-vinyl-flat-worn-shaped-cab-see-trimhigh]
- 7291.2 ms ×2 warmup/vehicle-warmup/vehicle:stakebed/LOD/Group/veh-morph [veh-wood-met-worn-shaped-cab-see-trimhigh]
- 7078.4 ms ×1 Scene/warmup/vehicle-warmup/vehicle:stakebed/LOD/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimhigh]
- 5968.8 ms ×1 vehicle-warmup/vehicle:hauler/LOD/Group/Group/Mesh [veh-gauge-flat-worn-shaped-cab-see-trimhigh]
- 5949.5 ms ×1 warmup/vehicle-warmup/vehicle:courier/LOD/Group/veh-morph [veh-glassF-flat-worn-shaped-trimhigh]
- 5725.1 ms ×1 Scene/warmup/vehicle-warmup/vehicle:courier/LOD/Mesh [veh-interior-flat-worn-shaped-trimhigh]
- 5244.1 ms ×4 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 3658.2 ms ×2 Scene/parks/Group/Mesh [MeshStandardNodeMaterial]
- 3169.6 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]

Worst main-thread task: 113658.3 ms at t=113.0 s. By src/ owner:
- 105310.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 ms (no src/ frame) getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 2.2 ms (no src/ frame) getNodeType @ node_modules/three/build/three.tsl.js:1567
- 1.1 ms setTimeOfDay @ src/render/PostFX.ts:170
- 1.1 ms update @ src/camera/ThirdPersonCamera.ts:146
- 1.1 ms stepVehicles @ src/sim/traffic.ts:1039
- 1.1 ms step @ src/sim/index.ts:241
- 1.1 ms walk @ src/sim/peds.ts:900

All long tasks (> 50 ms), CPU samples by src/ owner:
- 138463.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 584.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 310.6 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:78
- 242 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 211.5 ms taubin @ src/characters/build/garments.ts:49
- 199.5 ms make @ src/vehicles/gen/builder.ts:386
- 174.4 ms fitMhSteps @ src/characters/build/garmentFit.ts:246
- 166.8 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 162.4 ms evaluate @ src/characters/body/BodyModel.ts:103
- 137.3 ms computeFields @ src/characters/build/fields.ts:29
- 136.2 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 136.2 ms (no src/ frame) getProgramParameter @ (native)

by leaf:
- 103954.4 ms getProgramParameter @ (native)
- 7143.9 ms build @ node_modules/three/build/three.tsl.js:1851
- 1788.7 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 1301.5 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 1241.5 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 741.2 ms getNodeType @ node_modules/three/build/three.tsl.js:1567
- 675.8 ms build @ node_modules/three/build/three.tsl.js:3962
- 661.6 ms getNodeFromHash @ node_modules/three/build/three.webgpu.js:13471

Long animation frames, script time:
- 153331.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 2666.3 ms (anon) :-1
- 1393.2 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 973.9 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 741.3 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 557.9 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 19.8 · sim 7.5 · audio 5 · player+physics+gameplay 2.9 · combat bodies+fx+crowd 1.6 · input+ui 1.2 · missions+companions+parked 0.8 · traffic 0.4 · atmosphere+env 0.3 · world streaming 0.2

Draw calls p50 541 (max 893), triangles p50 4.30 M

Worst main-thread task: 565.1 ms at t=26.8 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 53.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.5 ms filter @ src/audio/synth/live.ts:37
- 6.5 ms stepPeds @ src/sim/peds.ts:773
- 5.4 ms walk @ src/sim/peds.ts:900
- 3.3 ms dispose @ src/audio/synth/live.ts:44
- 2.2 ms step @ src/sim/index.ts:241
- 2.2 ms fixedUpdate @ src/player/PlayerController.ts:75
- 2.2 ms lookAhead @ src/sim/traffic.ts:586
- 2.2 ms cellsNear @ src/sim/network.ts:144
- 2.2 ms remove @ src/gameplay/core/boxworld.ts:18
- 2.2 ms update @ src/audio/vehicles/vehicles.ts:362
- 2.2 ms gain @ src/audio/synth/live.ts:36

by leaf:
- 10.9 ms bufferSubData @ (native)
- 6.5 ms createBiquadFilter @ (native)
- 6.5 ms stepPeds @ src/sim/peds.ts:773
- 5.4 ms walk @ src/sim/peds.ts:900
- 4.4 ms postMessage @ (native)
- 4.4 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 3.3 ms updateForRender @ node_modules/three/build/three.webgpu.js:6969
- 2.2 ms step @ src/sim/index.ts:241

Long animation frames, script time:
- 354.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 20.8 · sim 7.8 · audio 5.8 · combat bodies+fx+crowd 4.1 · player+physics+gameplay 3.4 · input+ui 1.7 · missions+companions+parked 0.7 · traffic 0.4 · atmosphere+env 0.3 · world streaming 0.3

Draw calls p50 583 (max 619), triangles p50 4.39 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=6.1 s · 1083.2 ms · cpu 124.5 · combat bodies+fx+crowd 69.6, render submit 26.3, sim 12.5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3.3 ms ×1 Scene/groundItems/item:flower_stand.bunch_of_daisies/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 564.2 ms at t=27.5 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 122.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 17.4 ms walk @ src/sim/peds.ts:900
- 16.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:564
- 14.2 ms filter @ src/audio/synth/live.ts:37
- 12 ms stepPeds @ src/sim/peds.ts:773
- 10.9 ms promote @ src/audio/core/voices.ts:228
- 7.6 ms step @ src/sim/index.ts:241
- 5.4 ms placeOnEdge @ src/sim/peds.ts:28
- 4.4 ms stepVehicles @ src/sim/traffic.ts:1039
- 4.4 ms gain @ src/audio/synth/live.ts:36
- 3.3 ms separatePeds @ src/sim/peds.ts:93
- 3.3 ms worklet @ src/audio/synth/live.ts:41

by leaf:
- 17.4 ms walk @ src/sim/peds.ts:900
- 16.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:564
- 14.2 ms bufferSubData @ (native)
- 13.1 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 12 ms stepPeds @ src/sim/peds.ts:773
- 12 ms createBiquadFilter @ (native)
- 7.6 ms step @ src/sim/index.ts:241
- 6.5 ms createGain @ (native)

Long animation frames, script time:
- 560.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 34.6 · audio 7.9 · sim 7.7 · player+physics+gameplay 5.3 · input+ui 2 · combat bodies+fx+crowd 1.9 · interiors 0.7 · missions+companions+parked 0.7 · traffic 0.4 · atmosphere+env 0.3

Draw calls p50 483 (max 497), triangles p50 3.52 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=4.4 s · 1533.2 ms · cpu 192.4 · render submit 133.4, sim 28.4, player+physics+gameplay 14
- t=2.2 s · 749.9 ms · cpu 151.6 · render submit 75.7, audio 42.8, combat bodies+fx+crowd 16.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 38.6 ms ×1 Scene/crowd/character:ped:3643068842/SkinnedMesh [MeshSSSNodeMaterial]
- 37 ms ×1 Scene/crowd/character:ped:615855546/SkinnedMesh [MeshSSSNodeMaterial]
- 29.9 ms ×1 Scene/crowd/character:ped:1085553426/SkinnedMesh [MeshSSSNodeMaterial]
- 8.7 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:3643068842/SkinnedMesh [MeshSSSNodeMaterial]
- 3.8 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:1085553426/SkinnedMesh [MeshSSSNodeMaterial]
- 3.3 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:615855546/SkinnedMesh [MeshSSSNodeMaterial]
- 3.3 ms ×1 interiors/interior_b3665/cell_floor4/Group/Group/Mesh [fern#|volume]

Worst main-thread task: 617.1 ms at t=20.4 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 545 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 83.9 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 46.9 ms stepVehicles @ src/sim/traffic.ts:1039
- 39.2 ms strandTangentsSteps @ src/characters/render/meshes.ts:31
- 27.2 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:281
- 20.7 ms walk @ src/sim/peds.ts:900
- 15.3 ms toGeometry @ src/characters/render/meshes.ts:6
- 15.3 ms activeMs @ src/audio/world/recBlend.ts:19
- 14.2 ms step @ src/sim/index.ts:241
- 14.2 ms promote @ src/audio/core/voices.ts:228
- 13.1 ms filter @ src/audio/synth/live.ts:37
- 10.9 ms gain @ src/audio/synth/live.ts:36

by leaf:
- 99.2 ms getProgramParameter @ (native)
- 83.9 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 46.9 ms stepVehicles @ src/sim/traffic.ts:1039
- 39.2 ms strandTangentsSteps @ src/characters/render/meshes.ts:31
- 36 ms bufferSubData @ (native)
- 27.2 ms CrowdRenderer.worker.onmessage @ src/characters/crowd/CrowdRenderer.ts:281
- 22.9 ms build @ node_modules/three/build/three.tsl.js:1851
- 20.7 ms walk @ src/sim/peds.ts:900

Long animation frames, script time:
- 1545.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 186.2 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:281 [event-listener]
- 43.6 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 11.5 ms (anon) @ src/world/World.ts:146 [event-listener]
- 6.9 ms (anon) @ src/interiors/runtime/models.ts:47 [resolve-promise]
- 5.6 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 35.2 · player+physics+gameplay 10.6 · sim 8.9 · audio 7.6 · missions+companions+parked 4.4 · combat bodies+fx+crowd 2.9 · input+ui 1.7 · interiors 1.4 · world streaming 0.5 · atmosphere+env 0.4

Draw calls p50 485 (max 771), triangles p50 3.64 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=2.1 s · 1566.6 ms · cpu 427.8 · render submit 170.7, sim 77.8, missions+companions+parked 69.2
- t=5.6 s · 1733.2 ms · cpu 175.9 · render submit 142.5, player+physics+gameplay 10.9, audio 8.6
- t=9.7 s · 1033.4 ms · cpu 144.6 · render submit 77.8, audio 16.8, player+physics+gameplay 16.6

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 31.6 ms ×1 Scene/crowd/character:ped:1504535144/SkinnedMesh [MeshSSSNodeMaterial]
- 3.2 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:1504535144/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 636.1 ms at t=21.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 401.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 59.9 ms (anonymous) @ src/physics/Physics.ts:184
- 24 ms filter @ src/audio/synth/live.ts:37
- 13.1 ms loadHead @ src/characters/heads/rocketbox.ts:140
- 13.1 ms promote @ src/audio/core/voices.ts:228
- 10.9 ms update @ src/physics/Physics.ts:92
- 9.8 ms (anonymous) @ src/main.ts:1611
- 8.7 ms walk @ src/sim/peds.ts:900
- 7.6 ms nearestGreetable @ src/gameplay/index.ts:3549
- 7.6 ms update @ src/sim/index.ts:219
- 7.6 ms hyp @ src/sim/geom.ts:173
- 7.6 ms step @ src/sim/index.ts:241

by leaf:
- 45.8 ms wasm-function[96] @ 00bc1dde
- 34.9 ms getProgramParameter @ (native)
- 28.3 ms bufferSubData @ (native)
- 24 ms createBiquadFilter @ (native)
- 19.6 ms bindBuffer @ (native)
- 16.3 ms build @ node_modules/three/build/three.tsl.js:1851
- 15.3 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 12 ms fetch @ (native)

Long animation frames, script time:
- 1537.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 248.2 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:281 [event-listener]
- 57.3 ms (anon) @ src/world/World.ts:146 [event-listener]
- 43 ms (anon) @ src/characters/heads/rocketbox.ts:141 [resolve-promise]
- 34 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 11.5 ms (anon) @ src/audio/core/mixer.ts:82 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 936 · player+physics+gameplay 23.5 · sim 13.8 · missions+companions+parked 9.1 · audio 8.8 · combat bodies+fx+crowd 8.2 · world streaming 1.9 · traffic 1.4 · input+ui 1.3 · interiors 1.2

Draw calls p50 1058 (max 1058), triangles p50 8.03 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=8.0 s · 3066.6 ms · cpu 2213.8 · render submit 2090.8, missions+companions+parked 51.4, player+physics+gameplay 23.9
- t=11.3 s · 3299.9 ms · cpu 2181.1 · render submit 2148, player+physics+gameplay 12.8, audio 8
- t=14.9 s · 3633.2 ms · cpu 1977.1 · render submit 1912.6, player+physics+gameplay 38.2, audio 12.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 39.3 ms ×2 Scene/vehicle:tiverton/LOD/Group/Mesh [veh-webbing-met-worn-shaped-cab-see-trimhigh]
- 30.2 ms ×2 Scene/vehicle:tiverton/LOD/Group/Group/Mesh [veh-chrome-met-worn-shaped-cab-see-trimhigh]
- 7.2 ms ×1 Shadow Map [ ID: 95 ]/vehicle:tiverton/LOD/Group/Mesh [veh-webbing-met-worn-shaped-cab-see-trimhigh]

Worst main-thread task: 2218.2 ms at t=5.0 s. By src/ owner:
- 1429 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.5 ms (anonymous) @ src/physics/Physics.ts:184
- 5.4 ms filter @ src/audio/synth/live.ts:37
- 3.3 ms sampleContacts @ src/vehicles/physics.ts:338
- 3.3 ms stepPeds @ src/sim/peds.ts:773
- 2.2 ms fixed @ src/engine/Driving.ts:169
- 2.2 ms update @ src/engine/Driving.ts:181
- 2.2 ms update @ src/characters/Character.ts:687

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1620.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 69.8 ms (anonymous) @ src/physics/Physics.ts:184
- 5.4 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:564
- 5.4 ms worklet @ src/audio/synth/live.ts:41
- 5.4 ms filter @ src/audio/synth/live.ts:37
- 4.4 ms update @ src/physics/Physics.ts:92
- 4.4 ms update @ src/characters/Character.ts:687
- 4.4 ms walk @ src/sim/peds.ts:900
- 4.4 ms withWheels @ src/vehicles/traffic.ts:82
- 4.4 ms (anonymous) @ src/interiors/runtime/Interiors.ts:503
- 3.3 ms update @ src/gameplay/props/furniture.ts:36
- 3.3 ms toShell @ src/world/World.ts:385

by leaf:
- 280.1 ms build @ node_modules/three/build/three.tsl.js:1851
- 70.8 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 66.5 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 56.7 ms wasm-function[96] @ 00bc1dde
- 55.6 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 51.2 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 46.9 ms getNodeType @ node_modules/three/build/three.tsl.js:1567
- 33.8 ms getNodeFromHash @ node_modules/three/build/three.webgpu.js:13471

Long animation frames, script time:
- 2966.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 54.3 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:281 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 48.6 · player+physics+gameplay 9 · audio 8.5 · sim 7.3 · input+ui 3.1 · combat bodies+fx+crowd 1.8 · missions+companions+parked 1.6 · interiors 0.9 · atmosphere+env 0.4 · traffic 0.4

Draw calls p50 645 (max 1118), triangles p50 3.79 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=17.6 s · 1483.3 ms · cpu 234.6 · render submit 144.3, input+ui 59, player+physics+gameplay 12.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 6.3 ms ×1 interiors/interior_b4914u20/cell_shop/Group/Group/Mesh [fern#|volume]

Worst main-thread task: 594.2 ms at t=31.2 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1027.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 39.2 ms (anonymous) @ src/physics/Physics.ts:184
- 39.2 ms update @ src/physics/Physics.ts:92
- 32.7 ms filter @ src/audio/synth/live.ts:37
- 29.4 ms walk @ src/sim/peds.ts:900
- 20.7 ms vert @ src/physics/Physics.ts:36
- 19.6 ms promote @ src/audio/core/voices.ts:228
- 18.5 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:564
- 15.3 ms step @ src/sim/index.ts:241
- 13.1 ms nearestPark @ src/audio/world/ambience.ts:178
- 13.1 ms step @ src/vehicles/physics.ts:143
- 12 ms worklet @ src/audio/synth/live.ts:41

by leaf:
- 110.1 ms bufferSubData @ (native)
- 48 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 44.7 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 44.7 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 36 ms bindBuffer @ (native)
- 34.9 ms createBiquadFilter @ (native)
- 33.8 ms wasm-function[96] @ 00bc1dde
- 29.4 ms walk @ src/sim/peds.ts:900

Long animation frames, script time:
- 6434.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 146.2 ms pump @ src/vehicles/gen/cavity.ts:156 [user-callback]
- 31.2 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 24.2 ms (anon) @ src/vehicles/assets.ts:148 [event-listener]
- 17.9 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 6.3 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]

## crowd

Loop sections (mean ms/frame): render submit 34.3 · sim 5.5 · audio 5.2 · player+physics+gameplay 4.6 · combat bodies+fx+crowd 1.4 · input+ui 1.3 · missions+companions+parked 1 · interiors 0.9 · world streaming 0.4 · traffic 0.3

Draw calls p50 633 (max 1133), triangles p50 3.96 M

Worst main-thread task: 77.6 ms at t=3.0 s. By src/ owner:
- 32.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms update @ src/physics/Physics.ts:92
- 3.3 ms walk @ src/sim/peds.ts:900
- 2.2 ms step @ src/sim/index.ts:241
- 2.2 ms draw @ src/vehicles/traffic.ts:257
- 2.2 ms filter @ src/audio/synth/live.ts:37
- 1.1 ms witnesses @ src/main.ts:958
- 1.1 ms project @ src/main.ts:1070

All long tasks (> 50 ms), CPU samples by src/ owner:
- 599.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 29.4 ms update @ src/physics/Physics.ts:92
- 25.1 ms walk @ src/sim/peds.ts:900
- 20.7 ms filter @ src/audio/synth/live.ts:37
- 15.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:564
- 13.1 ms promote @ src/audio/core/voices.ts:228
- 12 ms step @ src/sim/index.ts:241
- 12 ms draw @ src/vehicles/traffic.ts:257
- 10.9 ms project @ src/main.ts:1070
- 10.9 ms resolved @ src/vehicles/traffic.ts:231
- 8.7 ms gain @ src/audio/synth/live.ts:36
- 7.6 ms step @ src/vehicles/physics.ts:143

by leaf:
- 78.5 ms bufferSubData @ (native)
- 36 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 34.9 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 32.7 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 25.1 ms walk @ src/sim/peds.ts:900
- 22.9 ms createBiquadFilter @ (native)
- 18.5 ms addUniformUpdateRange @ node_modules/three/build/three.webgpu.js:26875
- 17.4 ms renderObject @ node_modules/three/build/three.webgpu.js:26141

Long animation frames, script time:
- 1396.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 56.8 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:281 [event-listener]
- 43.6 ms pump @ src/vehicles/gen/cavity.ts:156 [user-callback]

