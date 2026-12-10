# Perf run ea506fa5 · high · webgl2

2026-12-10T15:56:49.785Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 32.5 | 124 | 30.8 / 1624.8 / 3517.1 / **3517.1** | 7 | 23 / 3525.5 | 44 / 4510.8 | 38 / 642 / 247.5 | 2.78→523.64 (523.64) | 16.7 / 3666.4 |
| intro | 371.5 | 355 | 32.2 / 85.7 / 1818 / **17464.7** | 15 | 72 / 17468.6 | 94 / 35271.7 | 243 / 1123.6 / 65.6 | 535.7→542.33 (922.75) | 933.3 / 24382.5 |
| dialogue | 27.2 | 28 | 36.3 / 68.4 / 122.5 / **122.5** | 1 | 6 / 287.8 | 2 / 36.8 | 12 / 27.1 / 6.5 | 548.82→575.89 (578.79) | 966.7 / 1483.3 |
| walk | 28 | 29 | 46.4 / 93 / 147.8 / **147.8** | 1 | 17 / 274.5 | 3 / 39.3 | 12 / 24.5 / 4.5 | 585.55→607.13 (607.13) | 1000 / 1566.6 |
| diner | 18.8 | 30 | 36.9 / 114.7 / 166 / **166** | 2 | 10 / 300.8 | 1 / 2.5 | 12 / 65.4 / 22.1 | 611.54→682.55 (687.77) | 600 / 1233.3 |
| corwin | 19.2 | 24 | 45.3 / 234 / 334.8 / **334.8** | 2 | 10 / 340.3 | 2 / 43.3 | 12 / 69.9 / 17.9 | 695.76→940.79 (945.83) | 766.5 / 1649.9 |
| car-enter | 73.9 | 13 | 106.8 / 15407.4 / 37053.8 / **37053.8** | 2 | 13 / 37063.3 | 63 / 48013.6 | 43 / 730.6 / 35.7 | 922.52→740.74 (922.52) | 1083.3 / 44515 |
| drive | 30.6 | 33 | 47.7 / 69.9 / 120.3 / **120.3** | 0 | 18 / 359.1 | 0 / 0 | 6 / 42.5 / 28.3 | 762.06→792.3 (818.47) | 933.2 / 1383.2 |
| crowd | 24 | 28 | 39.2 / 48.2 / 49.2 / **49.2** | 0 | 3 / 53.1 | 0 / 0 | 5 / 11.4 / 3.2 | 768.57→811.14 (814.12) | 883.3 / 1233.3 |

## boot

Loop sections (mean ms/frame): render submit 238.5 · player+physics+gameplay 15.8 · missions+companions+parked 10 · sim 9.3 · audio 2.7 · atmosphere+env 0.9 · input+ui 0.7 · world streaming 0.6 · combat bodies+fx+crowd 0.1 · traffic 0

Draw calls p50 166 (max 173), triangles p50 2.59 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=14.0 s · 3633.3 ms · cpu 3517.1 · render submit 3490.5, player+physics+gameplay 17.1, input+ui 8.4
- t=10.4 s · 3666.4 ms · cpu 1624.8 · render submit 1526.1, player+physics+gameplay 85.3, atmosphere+env 9.1
- t=16.1 s · 2033.2 ms · cpu 865.7 · render submit 743.9, player+physics+gameplay 120.3, input+ui 0.6
- t=31.1 s · 1400 ms · cpu 468.4 · missions+companions+parked 269, sim 93.6, render submit 86.4
- t=20.5 s · 2049.9 ms · cpu 192.7 · render submit 168, player+physics+gameplay 23.4, atmosphere+env 0.6
- t=33.2 s · 733.3 ms · cpu 155.7 · sim 120.4, render submit 15, audio 12.8
- t=21.9 s · 1383.3 ms · cpu 120.4 · render submit 112.4, player+physics+gameplay 7.4, input+ui 0.3

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1638.9 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 1043.5 ms ×1 Scene/world/chunk##/Group/spill [MeshBasicNodeMaterial]
- 618.9 ms ×1 Shadow Map [ ID: 95 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 316.7 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 184.3 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 93.8 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 85.9 ms ×1 Scene/streetFurniture/osmSignals/Mesh [MeshBasicNodeMaterial]
- 61.3 ms ×1 Scene/streetLights/Mesh [MeshStandardMaterial]
- 46.4 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 45.1 ms ×1 Scene/world/chunk_-1_-2/lod1 [MeshStandardNodeMaterial]

Worst main-thread task: 3525.5 ms at t=10.5 s. By src/ owner:
- 3345 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 9.8 ms compactPieces @ src/physics/Physics.ts:29
- 7.6 ms (anonymous) @ src/main.ts:1420
- 7.6 ms vert @ src/physics/Physics.ts:36
- 2.2 ms compact @ src/physics/Physics.ts:103
- 2.2 ms update @ src/physics/Physics.ts:92
- 1.1 ms frame @ src/ui/LoadingSkyline.ts:81
- 1.1 ms pump @ src/physics/Physics.ts:148

All long tasks (> 50 ms), CPU samples by src/ owner:
- 5675.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 90.6 ms create @ src/physics/Physics.ts:55
- 89.5 ms (anonymous) @ src/physics/Physics.ts:184
- 86.2 ms update @ src/physics/Physics.ts:92
- 60 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 56.7 ms wideOf @ src/sim/traffic.ts:476
- 49.1 ms vert @ src/physics/Physics.ts:36
- 39.3 ms frame @ src/ui/LoadingSkyline.ts:81
- 36 ms createRenderer @ src/engine/renderer.ts:6
- 20.7 ms compactPieces @ src/physics/Physics.ts:29
- 15.3 ms (anonymous) @ src/main.ts:1420
- 13.1 ms (no src/ frame) (anonymous) @ main-DkbnXF-j.js

by leaf:
- 4249.4 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 162.6 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 127.6 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 117.8 ms get @ node_modules/three/build/three.webgpu.js:34710
- 93.8 ms build @ node_modules/three/build/three.tsl.js:1851
- 72 ms wasm-function[96] @ 00bc1dde
- 63.3 ms wasm-function[297] @ 00bc1dde
- 60 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52

Long animation frames, script time:
- 7376.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 866.7 ms (anon) @ src/world/StreetFurniture.ts:78 [resolve-promise]
- 702.1 ms (anon) @ src/save/IdbSaveStore.ts:20 [event-listener]
- 579.2 ms (anon) @ src/world/Parks.ts:66 [resolve-promise]
- 492.7 ms (anon) @ node_modules/three/build/three.core.js:45625 [resolve-promise]
- 344.4 ms (anon) @ src/world/World.ts:146 [event-listener]

## intro

Loop sections (mean ms/frame): render submit 129.4 · sim 4.7 · audio 4.1 · traffic 2 · player+physics+gameplay 1.9 · combat bodies+fx+crowd 1.5 · traffic: car lights 1.2 · missions+companions+parked 0.8 · atmosphere+env 0.7 · input+ui 0.3

Draw calls p50 588 (max 872), triangles p50 4.40 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=112.9 s · 24382.5 ms · cpu 17464.7 · render submit 17443.9, sim 9.2, audio 3.6
- t=67.1 s · 13099.4 ms · cpu 9293 · render submit 9278.2, sim 5.7, audio 5.1
- t=21.1 s · 10999.6 ms · cpu 7577.7 · render submit 6619.1, traffic 478.4, traffic: car lights 405.6
- t=120.2 s · 5983.1 ms · cpu 3289.5 · render submit 3271.2, sim 8.3, audio 4.4
- t=52.6 s · 6383 ms · cpu 1818 · render submit 1791.8, sim 14, audio 4.3
- t=314.1 s · 1699.8 ms · cpu 176.4 · render submit 165.2, traffic 2.9, world streaming 2.7
- t=86.6 s · 1916.6 ms · cpu 150.5 · render submit 136.1, sim 4.6, audio 3.8
- t=369.2 s · 1433.3 ms · cpu 128.6 · player+physics+gameplay 37, missions+companions+parked 25.4, render submit 24.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 5721.5 ms ×4 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 4213.9 ms ×2 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 3731.5 ms ×2 Scene/parks/Group/Mesh [MeshStandardNodeMaterial]
- 3575.2 ms ×1 Scene/crowd/character:ped:1062074701/SkinnedMesh [MeshSSSNodeMaterial]
- 3175 ms ×2 Scene/world/chunk_-4_-4/lod1 [MeshStandardNodeMaterial]
- 1815.1 ms ×1 Scene/crowd/character:ped:1062074701/hair [MeshPhysicalNodeMaterial]
- 1713.1 ms ×2 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]
- 1566.3 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 1143.5 ms ×1 Scene/warmup/LineSegments [LineBasicNodeMaterial]
- 996.9 ms ×2 Scene/world/chunk_-1_-1/Group/ground [MeshStandardNodeMaterial]

Worst main-thread task: 17468.6 ms at t=89.8 s. By src/ owner:
- 16192.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 ms upload @ src/main.ts:1608
- 2.2 ms stepPeds @ src/sim/peds.ts:800
- 1.1 ms (no src/ frame) raf @ probe.js
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms worldPos @ src/characters/anim/IK.ts:12
- 1.1 ms build @ src/sim/network.ts:150
- 1.1 ms lookAhead @ src/sim/traffic.ts:587

All long tasks (> 50 ms), CPU samples by src/ owner:
- 37131.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 238.9 ms taubin @ src/characters/build/garments.ts:49
- 216 ms make @ src/vehicles/gen/builder.ts:386
- 184.4 ms fitMhSteps @ src/characters/build/garmentFit.ts:246
- 171.3 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 158.2 ms evaluate @ src/characters/body/BodyModel.ts:103
- 121.1 ms computeFields @ src/characters/build/fields.ts:29
- 113.5 ms assemble @ src/characters/build/assemble.ts:49
- 113.5 ms (no src/ frame) getProgramParameter @ (native)
- 112.4 ms build @ src/vehicles/gen/builder.ts:183
- 106.9 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 103.6 ms weldNormals @ src/vehicles/gen/builder.ts:233

by leaf:
- 32977.7 ms getProgramParameter @ (native)
- 601.1 ms texSubImage2D @ (native)
- 365.5 ms build @ node_modules/three/build/three.tsl.js:1851
- 289.1 ms texSubImage3D @ (native)
- 238.9 ms taubin @ src/characters/build/garments.ts:49
- 184.4 ms fitMhSteps @ src/characters/build/garmentFit.ts:246
- 171.3 ms make @ src/vehicles/gen/builder.ts:386
- 161.5 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467

Long animation frames, script time:
- 44502.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1635 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 1502.5 ms (anon) :-1
- 953.9 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 760.1 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 559.8 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 21.8 · sim 7.4 · audio 5.1 · player+physics+gameplay 2.5 · combat bodies+fx+crowd 1.9 · input+ui 1.1 · missions+companions+parked 0.7 · traffic 0.5 · atmosphere+env 0.3 · world streaming 0.2

Draw calls p50 541 (max 554), triangles p50 4.14 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=11.0 s · 1483.3 ms · cpu 122.5 · render submit 106.9, sim 5.2, audio 4.3

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 32.7 ms ×1 Scene/crowd/character:ped:4092614385/SkinnedMesh [MeshSSSNodeMaterial]
- 4.1 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:4092614385/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 287.8 ms at t=27.2 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 181.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 7.6 ms walk @ src/sim/peds.ts:928
- 6.5 ms promote @ src/audio/core/voices.ts:228
- 3.3 ms stepPeds @ src/sim/peds.ts:800
- 3.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 3.3 ms gain @ src/audio/synth/live.ts:36
- 3.3 ms filter @ src/audio/synth/live.ts:37
- 2.2 ms footIK @ src/characters/Character.ts:804
- 2.2 ms (anonymous) @ src/main.ts:1420
- 2.2 ms query @ src/sim/network.ts:175
- 2.2 ms dispose @ src/audio/synth/live.ts:44
- 2.2 ms update @ src/physics/Physics.ts:92

by leaf:
- 36 ms getProgramParameter @ (native)
- 22.9 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 10.9 ms texSubImage2D @ (native)
- 7.6 ms walk @ src/sim/peds.ts:928
- 7.6 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 7.6 ms build @ node_modules/three/build/three.tsl.js:1851
- 6.5 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 5.5 ms bufferSubData @ (native)

Long animation frames, script time:
- 547.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 12.5 ms (anon) @ src/ui/map/MiniMap.ts:248 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 27 · audio 7.9 · sim 7.8 · player+physics+gameplay 6.5 · combat bodies+fx+crowd 2.8 · input+ui 1.6 · missions+companions+parked 0.8 · traffic 0.6 · atmosphere+env 0.3 · traffic: car lights 0.3

Draw calls p50 568 (max 609), triangles p50 4.14 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=25.7 s · 1566.6 ms · cpu 147.8 · render submit 128.5, player+physics+gameplay 6.9, sim 5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 29.9 ms ×1 Scene/crowd/character:ped:480805807/SkinnedMesh [MeshSSSNodeMaterial]
- 6.5 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:480805807/SkinnedMesh [MeshSSSNodeMaterial]
- 2.9 ms ×1 Scene/groundItems/item:flower_stand.carnation/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 274.5 ms at t=28.0 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 442.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 43.6 ms filter @ src/audio/synth/live.ts:37
- 22.9 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 19.6 ms promote @ src/audio/core/voices.ts:228
- 19.6 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 18.5 ms walk @ src/sim/peds.ts:928
- 17.5 ms stepPeds @ src/sim/peds.ts:800
- 16.4 ms worklet @ src/audio/synth/live.ts:41
- 14.2 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 10.9 ms stepVehicles @ src/sim/traffic.ts:1040
- 9.8 ms update @ src/physics/Physics.ts:92
- 9.8 ms gain @ src/audio/synth/live.ts:36

by leaf:
- 42.5 ms createBiquadFilter @ (native)
- 37.1 ms bufferSubData @ (native)
- 37.1 ms getProgramParameter @ (native)
- 24 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 19.6 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 18.5 ms walk @ src/sim/peds.ts:928
- 17.5 ms stepPeds @ src/sim/peds.ts:800
- 17.5 ms updateForRender @ node_modules/three/build/three.webgpu.js:6969

Long animation frames, script time:
- 1222.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 20.9 · sim 8.5 · audio 6.5 · player+physics+gameplay 5.2 · combat bodies+fx+crowd 3.4 · input+ui 1.5 · interiors 0.9 · missions+companions+parked 0.5 · atmosphere+env 0.4 · traffic 0.4

Draw calls p50 479 (max 826), triangles p50 3.61 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=4.0 s · 800 ms · cpu 166 · render submit 51.8, sim 47.6, player+physics+gameplay 38.3
- t=1.7 s · 750 ms · cpu 114.7 · render submit 42, combat bodies+fx+crowd 27.8, sim 16

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2.5 ms ×1 interiors/interior_b3665/cell_floor4/Group/Group/Mesh [fern#|volume]

Worst main-thread task: 300.8 ms at t=18.8 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 162.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 34.9 ms stepVehicles @ src/sim/traffic.ts:1040
- 19.6 ms walk @ src/sim/peds.ts:928
- 12 ms promote @ src/audio/core/voices.ts:228
- 12 ms (anonymous) @ src/interiors/runtime/Interiors.ts:686
- 10.9 ms stepPeds @ src/sim/peds.ts:800
- 10.9 ms scalpHairMeshSteps @ src/characters/heads/scalpHair.ts:36
- 9.8 ms gain @ src/audio/synth/live.ts:36
- 9.8 ms filter @ src/audio/synth/live.ts:37
- 8.7 ms update @ src/physics/Physics.ts:92
- 6.5 ms engineSource @ src/audio/synth/live.ts:75
- 6.5 ms headMeshSteps @ src/characters/heads/rocketbox.ts:492

by leaf:
- 34.9 ms stepVehicles @ src/sim/traffic.ts:1040
- 22.9 ms bufferSubData @ (native)
- 19.6 ms walk @ src/sim/peds.ts:928
- 13.1 ms createBiquadFilter @ (native)
- 10.9 ms stepPeds @ src/sim/peds.ts:800
- 10.9 ms scalpHairMeshSteps @ src/characters/heads/scalpHair.ts:36
- 8.7 ms createGain @ (native)
- 8.7 ms bufferData @ (native)

Long animation frames, script time:
- 1006.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 243 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 31.6 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 15.3 ms (anon) @ src/characters/heads/rocketbox.ts:142 [resolve-promise]

## corwin

Loop sections (mean ms/frame): render submit 32.4 · player+physics+gameplay 8.6 · sim 7.5 · audio 7 · missions+companions+parked 5.2 · combat bodies+fx+crowd 2.1 · interiors 1.7 · input+ui 1.1 · traffic 0.7 · world streaming 0.6

Draw calls p50 494 (max 526), triangles p50 3.63 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=2.1 s · 1533.3 ms · cpu 334.8 · render submit 119.7, missions+companions+parked 90.2, sim 58.7
- t=5.5 s · 1649.9 ms · cpu 234 · render submit 188, audio 15.7, player+physics+gameplay 13.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 37.1 ms ×1 Scene/crowd/character:ped:1134844282/SkinnedMesh [MeshSSSNodeMaterial]
- 6.2 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:1134844282/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 340.3 ms at t=19.2 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 332.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 44.7 ms (anonymous) @ src/physics/Physics.ts:184
- 13.1 ms walk @ src/sim/peds.ts:928
- 13.1 ms shadowBake @ src/vehicles/lighting.ts:21
- 13.1 ms filter @ src/audio/synth/live.ts:37
- 12 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 9.8 ms isAvenue @ src/sim/network.ts:118
- 8.7 ms promote @ src/audio/core/voices.ts:228
- 8.7 ms worklet @ src/audio/synth/live.ts:41
- 7.6 ms draw @ src/vehicles/traffic.ts:267
- 6.5 ms stepPeds @ src/sim/peds.ts:800
- 6.5 ms dispose @ src/audio/synth/live.ts:44

by leaf:
- 37.1 ms wasm-function[96] @ 00bc1dde
- 28.4 ms getProgramParameter @ (native)
- 24 ms bufferSubData @ (native)
- 13.1 ms walk @ src/sim/peds.ts:928
- 13.1 ms shadowBake @ src/vehicles/lighting.ts:21
- 12 ms postMessage @ (native)
- 12 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:568
- 12 ms createBiquadFilter @ (native)

Long animation frames, script time:
- 1335.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 168.6 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 65.5 ms (anon) @ src/world/World.ts:146 [event-listener]
- 8.6 ms (anon) :-1
- 8.4 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 4085 · player+physics+gameplay 20.3 · audio 7.9 · sim 6.4 · combat bodies+fx+crowd 3.1 · input+ui 1.6 · world streaming 1.2 · missions+companions+parked 1.2 · interiors 0.9 · atmosphere+env 0.4

Draw calls p50 592 (max 940), triangles p50 3.80 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=53.8 s · 44515 ms · cpu 37053.8 · render submit 37012.4, player+physics+gameplay 20.2, sim 6.1
- t=72.8 s · 18965.8 ms · cpu 15407.4 · render submit 15375, player+physics+gameplay 15.9, sim 7.3

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 8463.2 ms ×2 Scene/vehicle:bancroft/LOD/Group/Mesh [veh-glassF-met-worn-shaped-cab-see-trimhigh]
- 8363 ms ×1 Scene/vehicle:bancroft/LOD/Group/Group/Mesh [veh-grille-met-worn-shaped-cab-see-trimhigh]
- 8114.6 ms ×2 Scene/vehicle:bancroft/LOD/Group/Group/Mesh [veh-shut-met-worn-shaped-cab-see-trimhigh]
- 7641.2 ms ×1 Scene/vehicle:bancroft/LOD/Group/Group/Mesh [veh-trim-met-worn-shaped-cab-see-trimhigh]
- 1908.2 ms ×2 vehicle:bancroft/Object3D/Object3D/LOD/Group/Mesh [veh-wheeltrim-met-worn-shaped-cab-see-trimhigh]
- 1787.8 ms ×2 vehicle:bancroft/Object3D/Object3D/LOD/Group/Mesh [veh-wheelchrome-met-worn-shaped-cab-see-trimhigh]
- 1723.5 ms ×1 Shadow Map [ ID: 95 ]/vehicle:bancroft/LOD/Group/Group/Mesh [veh-shut-met-worn-shaped-cab-see-trimhigh]
- 1691.1 ms ×1 Shadow Map [ ID: 95 ]/vehicle:bancroft/LOD/Group/Group/Mesh [veh-grille-met-worn-shaped-cab-see-trimhigh]
- 1526.4 ms ×2 Scene/vehicle:bancroft/LOD/Group/Mesh [veh-headlamp-met-worn-shaped-cab-see-trimhigh]
- 1476.2 ms ×2 Scene/vehicle:bancroft/LOD/Group/Mesh [veh-glassB-met-worn-shaped-cab-see-trimhigh]

Worst main-thread task: 37063.3 ms at t=9.6 s. By src/ owner:
- 35502.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms update @ src/physics/Physics.ts:92
- 2.2 ms vert @ src/physics/Physics.ts:36
- 2.2 ms (anonymous) @ src/physics/Physics.ts:184
- 2.2 ms fixed @ src/engine/Driving.ts:193
- 2.2 ms update @ src/vehicles/Vehicle.ts:1005
- 2.2 ms ShardSystem @ src/vehicles/shards.ts:30
- 2.2 ms sampleContacts @ src/vehicles/physics.ts:338

All long tasks (> 50 ms), CPU samples by src/ owner:
- 50092.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 55.6 ms (anonymous) @ src/physics/Physics.ts:184
- 36 ms make @ src/vehicles/gen/builder.ts:386
- 24 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 20.7 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 12 ms build @ src/vehicles/gen/builder.ts:183
- 9.8 ms update @ src/physics/Physics.ts:92
- 9.8 ms promote @ src/audio/core/voices.ts:228
- 8.7 ms toShell @ src/world/World.ts:394
- 8.7 ms filter @ src/audio/synth/live.ts:37
- 8.7 ms withInnerSkin @ src/vehicles/gen/builder.ts:410
- 6.5 ms weldNormals @ src/vehicles/gen/builder.ts:233

by leaf:
- 46042.4 ms getProgramParameter @ (native)
- 761.5 ms build @ node_modules/three/build/three.tsl.js:1851
- 213.8 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 188.7 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 174.6 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 153.8 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 85.1 ms getNodeType @ node_modules/three/build/three.tsl.js:1567
- 62.2 ms getNodeFromHash @ node_modules/three/build/three.webgpu.js:13471

Long animation frames, script time:
- 38178 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 44.7 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 19.1 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 15.6 ms (anon) @ src/characters/heads/rocketbox.ts:142 [resolve-promise]
- 7.6 ms (anon) :-1

## drive

Loop sections (mean ms/frame): render submit 33.5 · player+physics+gameplay 7.3 · audio 4.7 · sim 3.8 · input+ui 0.9 · missions+companions+parked 0.8 · interiors 0.7 · combat bodies+fx+crowd 0.6 · world streaming 0.3 · traffic 0.3

Draw calls p50 651 (max 1159), triangles p50 3.85 M

Worst main-thread task: 359.1 ms at t=30.6 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 507.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 38.2 ms (anonymous) @ src/physics/Physics.ts:184
- 22.9 ms update @ src/physics/Physics.ts:92
- 12 ms step @ src/vehicles/physics.ts:143
- 12 ms filter @ src/audio/synth/live.ts:37
- 12 ms promote @ src/audio/core/voices.ts:228
- 10.9 ms gain @ src/audio/synth/live.ts:36
- 7.6 ms walk @ src/sim/peds.ts:928
- 7.6 ms engineSource @ src/audio/synth/live.ts:75
- 7.6 ms vert @ src/physics/Physics.ts:36
- 6.5 ms step @ src/sim/index.ts:244
- 6.5 ms stepPeds @ src/sim/peds.ts:800

by leaf:
- 60 ms bufferSubData @ (native)
- 33.8 ms wasm-function[96] @ 00bc1dde
- 31.6 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 25.1 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 22.9 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 19.6 ms getEntry @ node_modules/three/build/three.tsl.js:25117
- 18.5 ms addUniformUpdateRange @ node_modules/three/build/three.webgpu.js:26875
- 17.5 ms updateNode @ node_modules/three/build/three.webgpu.js:16571

Long animation frames, script time:
- 17017.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 145.6 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 47.1 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 27.6 ms (anon) @ src/vehicles/assets.ts:208 [event-listener]
- 22.6 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 14.1 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]

## crowd

Loop sections (mean ms/frame): render submit 25.8 · player+physics+gameplay 4.7 · audio 3.7 · sim 2.8 · missions+companions+parked 0.8 · input+ui 0.7 · interiors 0.7 · combat bodies+fx+crowd 0.4 · traffic 0.3 · atmosphere+env 0.2

Draw calls p50 704 (max 751), triangles p50 3.95 M

Worst main-thread task: 53.1 ms at t=9.0 s. By src/ owner:
- 33.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms update @ src/physics/Physics.ts:92
- 2.2 ms filter @ src/audio/synth/live.ts:37
- 2.2 ms (anonymous) @ src/interiors/runtime/Interiors.ts:686
- 1.1 ms update @ src/characters/Character.ts:700
- 1.1 ms stepVehicles @ src/sim/traffic.ts:1040
- 1.1 ms idm @ src/sim/traffic.ts:576
- 1.1 ms vehicleContacts @ src/sim/traffic.ts:1188

All long tasks (> 50 ms), CPU samples by src/ owner:
- 77.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 9.8 ms update @ src/physics/Physics.ts:92
- 4.4 ms filter @ src/audio/synth/live.ts:37
- 2.2 ms (anonymous) @ src/interiors/runtime/Interiors.ts:686
- 2.2 ms loop @ src/audio/synth/live.ts:38
- 1.1 ms poll @ src/input/Gamepad.ts:62
- 1.1 ms (anonymous) @ src/vehicles/physics.ts:246
- 1.1 ms update @ src/engine/Driving.ts:205
- 1.1 ms ped @ src/gameplay/index.ts:352
- 1.1 ms ix @ src/sim/network.ts:143
- 1.1 ms stepPeds @ src/sim/peds.ts:800
- 1.1 ms update @ src/interiors/runtime/Interiors.ts:126

by leaf:
- 10.9 ms bufferSubData @ (native)
- 5.5 ms createBiquadFilter @ (native)
- 5.5 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 4.4 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 3.3 ms get needsGeometryUpdate @ node_modules/three/build/three.webgpu.js:6118
- 3.3 ms updateForRender @ node_modules/three/build/three.webgpu.js:6969
- 3.3 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 2.2 ms updateMatrixWorld @ node_modules/three/build/three.core.js:13071

Long animation frames, script time:
- 492.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 56.7 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]

