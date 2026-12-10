# Perf run 09932958 · high · webgl2

2026-12-10T15:22:40.508Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 44.3 | 84 | 47 / 170.1 / 818.5 / **818.5** | 4 | 29 / 3919.7 | 46 / 4828.2 | 46 / 392.3 / 40.4 | 51.08→635.73 (635.73) | 200.1 / 4116.5 |
| intro | 375.1 | 254 | 43.8 / 145.6 / 7070.1 / **23376.5** | 16 | 120 / 23378.9 | 104 / 48757.6 | 179 / 1406 / 60 | 638.03→710.73 (1071.36) | 1133.3 / 37865.2 |
| dialogue | 27.8 | 24 | 47.7 / 73.6 / 109.7 / **109.7** | 0 | 12 / 427.1 | 0 / 0 | 5 / 28.5 / 9.8 | 713.32→724.79 (724.79) | 1199.9 / 1733.4 |
| walk | 27.8 | 23 | 49.6 / 140.4 / 142.2 / **142.2** | 0 | 14 / 407.7 | 1 / 4.7 | 5 / 23.9 / 10.8 | 712.89→744.68 (744.68) | 1266.6 / 1733.2 |
| diner | 20.5 | 22 | 54 / 154.3 / 1239.5 / **1239.5** | 1 | 13 / 1243.2 | 7 / 915.5 | 6 / 74.1 / 26.2 | 730.45→854.8 (858.33) | 899.9 / 3099.8 |
| corwin | 24.2 | 24 | 53.6 / 159.1 / 722.2 / **722.2** | 1 | 20 / 729.7 | 0 / 0 | 11 / 106.7 / 31.3 | 878.39→758.87 (878.39) | 983.2 / 2149.9 |
| car-enter | 64.5 | 11 | 147.3 / 32960.4 / 32960.4 / **32960.4** | 2 | 17 / 32968 | 53 / 32169.5 | 41 / 888.9 / 50 | 746.93→787.77 (875.22) | 1416.6 / 41881.7 |
| drive | 32.1 | 23 | 60.6 / 108.1 / 203.5 / **203.5** | 1 | 21 / 424.7 | 0 / 0 | 5 / 36.7 / 17.3 | 655.46→695.3 (712.01) | 1466.6 / 2216.6 |
| crowd | 28 | 20 | 56.2 / 73.9 / 76.4 / **76.4** | 0 | 16 / 78.7 | 0 / 0 | 2 / 5.8 / 3.1 | 702.28→716.2 (726.7) | 1483.3 / 2016.6 |

## boot

Loop sections (mean ms/frame): render submit 44.9 · player+physics+gameplay 13.3 · sim 9.8 · audio 6.5 · atmosphere+env 2.5 · world streaming 0.6 · missions+companions+parked 0.6 · input+ui 0.4 · combat bodies+fx+crowd 0.3 · interiors 0.2

Draw calls p50 166 (max 173), triangles p50 2.59 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=12.5 s · 2316.6 ms · cpu 818.5 · render submit 715.2, player+physics+gameplay 101.4, input+ui 0.9
- t=32.4 s · 1083.3 ms · cpu 259.6 · sim 127.6, render submit 93.3, missions+companions+parked 15.7
- t=18.4 s · 1799.9 ms · cpu 170.1 · render submit 162.4, player+physics+gameplay 7, input+ui 0.3
- t=20.6 s · 2199.9 ms · cpu 149.8 · render submit 137.1, player+physics+gameplay 12.2, world streaming 0.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 4107.8 ms ×34 (outside renderObject)
- 620.5 ms ×1 Shadow Map [ ID: 95 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 32.1 ms ×1 Scene/world/chunk_-1_-1/lod1 [MeshStandardNodeMaterial]
- 21.6 ms ×3 Scene/signalHeads/signalLens [MeshBasicNodeMaterial]
- 16.2 ms ×1 Shadow Map [ ID: 95 ]/world/chunk#_-1/Group/buildings [MeshStandardNodeMaterial]
- 9.9 ms ×2 Scene/signalHeads/pedPanel [MeshBasicNodeMaterial]
- 9.3 ms ×1 Scene/Mesh [MeshBasicNodeMaterial]
- 4.1 ms ×1 Scene/gunplay-fx/fx-decals [MeshBasicNodeMaterial]
- 3.5 ms ×1 Scene/gunplay-fx/fx-dust [MeshBasicNodeMaterial]
- 3.2 ms ×1 Scene/gunplay-fx/fx-glow [MeshBasicNodeMaterial]

Worst main-thread task: 3919.7 ms at t=6.3 s. By src/ owner:
- 3454.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 103.5 ms update @ src/physics/Physics.ts:92
- 7.8 ms (anonymous) @ src/main.ts:1420
- 7.8 ms vert @ src/physics/Physics.ts:36
- 5.6 ms compactPieces @ src/physics/Physics.ts:29
- 2.2 ms poll @ src/input/Input.ts:184
- 1.1 ms (no src/ frame) update @ node_modules/three/build/three.webgpu.js:5083
- 1.1 ms mark @ src/engine/debug/FrameProfile.ts:13

All long tasks (> 50 ms), CPU samples by src/ owner:
- 6249.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 124.7 ms (anonymous) @ src/physics/Physics.ts:184
- 118 ms update @ src/physics/Physics.ts:92
- 76.8 ms unpackGeometry @ src/vehicles/geoTransfer.ts:31
- 65.7 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 59 ms vert @ src/physics/Physics.ts:36
- 53.4 ms wideOf @ src/sim/traffic.ts:476
- 34.5 ms createRenderer @ src/engine/renderer.ts:6
- 34.5 ms create @ src/physics/Physics.ts:55
- 30.1 ms compactPieces @ src/physics/Physics.ts:29
- 18.9 ms (anonymous) @ src/main.ts:1420
- 18.9 ms stepPeds @ src/sim/peds.ts:800

by leaf:
- 4491 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 211.5 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 180.3 ms get @ node_modules/three/build/three.webgpu.js:34710
- 156.9 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 113.5 ms build @ node_modules/three/build/three.tsl.js:1851
- 94.6 ms wasm-function[96] @ 00bc1dde
- 81.2 ms wasm-function[297] @ 00bc1dde
- 65.7 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52

Long animation frames, script time:
- 8101.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 321.5 ms (anon) @ src/world/World.ts:146 [event-listener]
- 209 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 198 ms (anon) @ src/main.ts:174 [resolve-promise]
- 160 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]
- 157 ms (anon) http://localhost:35813/assets/main-BnAjn3Kj.js:0

## intro

Loop sections (mean ms/frame): render submit 243.1 · sim 6.5 · audio 5.8 · traffic 4 · player+physics+gameplay 3.1 · combat bodies+fx+crowd 2.2 · traffic: car lights 1.3 · missions+companions+parked 1.2 · input+ui 0.5 · atmosphere+env 0.5

Draw calls p50 568 (max 798), triangles p50 4.32 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=150.6 s · 37865.2 ms · cpu 23376.5 · render submit 23358.7, sim 7.5, audio 4
- t=80.2 s · 19749.2 ms · cpu 13283.8 · render submit 13253, audio 15.9, sim 8.1
- t=19.4 s · 14382.7 ms · cpu 10720.7 · render submit 9502.2, traffic 830.2, traffic: car lights 289.6
- t=163.9 s · 10366.3 ms · cpu 7070.1 · render submit 7040.1, combat bodies+fx+crowd 10, sim 6.1
- t=112.7 s · 4016.4 ms · cpu 391.4 · render submit 368.8, combat bodies+fx+crowd 5.8, sim 5.5
- t=319.0 s · 2766.5 ms · cpu 348.3 · render submit 327.1, traffic 5.5, world streaming 4.8
- t=107.4 s · 2916.6 ms · cpu 335.3 · render submit 320.4, audio 6.3, sim 4.1
- t=174.8 s · 1933.3 ms · cpu 281.5 · render submit 199.7, sim 25.9, player+physics+gameplay 23.6

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 6302.8 ms ×2 Scene/crowd/character:ped:1461861163/hair [MeshPhysicalNodeMaterial]
- 5580 ms ×4 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 4465.3 ms ×2 Scene/world/chunk_-4_-4/lod1 [MeshStandardNodeMaterial]
- 4191.9 ms ×2 Scene/parks/Group/Mesh [MeshStandardNodeMaterial]
- 4080.8 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 3181 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:1461861163/hair [MeshPhysicalNodeMaterial]
- 2500.2 ms ×2 Scene/world/chunk_-1_-1/Group/ground [MeshStandardNodeMaterial]
- 2432 ms ×1 Scene/warmup/LineSegments [LineBasicNodeMaterial]
- 2086.6 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 1816 ms ×2 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]

Worst main-thread task: 23378.9 ms at t=114.1 s. By src/ owner:
- 21458.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms walk @ src/sim/peds.ts:928
- 3.3 ms direct @ src/characters/render/skinLighting.ts:54
- 1.1 ms fixedUpdate @ src/player/PlayerController.ts:75
- 1.1 ms ix @ src/sim/network.ts:143
- 1.1 ms lookAhead @ src/sim/traffic.ts:587
- 1.1 ms stepPeds @ src/sim/peds.ts:800
- 1.1 ms stepPigeons @ src/sim/wildlife.ts:221

All long tasks (> 50 ms), CPU samples by src/ owner:
- 49747.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 329.4 ms (no src/ frame) getProgramParameter @ (native)
- 296.1 ms taubin @ src/characters/build/garments.ts:49
- 267.1 ms fitMhSteps @ src/characters/build/garmentFit.ts:246
- 247.1 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 211.5 ms make @ src/vehicles/gen/builder.ts:386
- 204.8 ms computeFields @ src/characters/build/fields.ts:29
- 195.9 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 174.7 ms walk @ src/sim/peds.ts:928
- 173.6 ms evaluate @ src/characters/body/BodyModel.ts:103
- 158 ms assemble @ src/characters/build/assemble.ts:49
- 153.6 ms (no src/ frame) texSubImage2D @ (native)

by leaf:
- 43021.9 ms getProgramParameter @ (native)
- 671.1 ms texSubImage2D @ (native)
- 627.7 ms build @ node_modules/three/build/three.tsl.js:1851
- 386.2 ms texSubImage3D @ (native)
- 335 ms bufferSubData @ (native)
- 296.1 ms taubin @ src/characters/build/garments.ts:49
- 266 ms fitMhSteps @ src/characters/build/garmentFit.ts:246
- 240.4 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467

Long animation frames, script time:
- 65038.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 2051.1 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 1883.3 ms (anon) :-1
- 1261.8 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 1108.6 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 887 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 25.9 · sim 10.8 · audio 5.4 · player+physics+gameplay 3.2 · combat bodies+fx+crowd 2.4 · input+ui 1.7 · missions+companions+parked 0.9 · traffic 0.6 · interiors 0.5 · world streaming 0.4

Draw calls p50 537 (max 594), triangles p50 4.17 M

Worst main-thread task: 427.1 ms at t=27.8 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 296.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 17.8 ms walk @ src/sim/peds.ts:928
- 14.5 ms filter @ src/audio/synth/live.ts:37
- 11.1 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 10 ms query @ src/sim/network.ts:175
- 10 ms draw @ src/vehicles/traffic.ts:267
- 8.9 ms step @ src/sim/index.ts:244
- 8.9 ms lookAhead @ src/sim/traffic.ts:587
- 7.8 ms slot @ src/sim/network.ts:149
- 6.7 ms stepVehicles @ src/sim/traffic.ts:1040
- 6.7 ms promote @ src/audio/core/voices.ts:228
- 5.6 ms update @ src/characters/Character.ts:700

by leaf:
- 45.6 ms bufferSubData @ (native)
- 17.8 ms walk @ src/sim/peds.ts:928
- 15.6 ms createBiquadFilter @ (native)
- 14.5 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 11.1 ms updateForRender @ node_modules/three/build/three.webgpu.js:6969
- 11.1 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 10 ms query @ src/sim/network.ts:175
- 10 ms bindBuffer @ (native)

Long animation frames, script time:
- 1114.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 83.2 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 9.7 ms (anon) @ src/characters/heads/rocketbox.ts:142 [resolve-promise]

## walk

Loop sections (mean ms/frame): render submit 30.6 · sim 9 · audio 7.3 · player+physics+gameplay 4.4 · combat bodies+fx+crowd 3.7 · traffic 3.5 · input+ui 1.5 · missions+companions+parked 0.7 · interiors 0.4 · atmosphere+env 0.3

Draw calls p50 588 (max 622), triangles p50 4.23 M

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 4.7 ms ×1 Scene/groundItems/item:flower_stand.a_dozen_roses/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 407.7 ms at t=27.8 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 408.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 60.1 ms make @ src/vehicles/gen/builder.ts:386
- 21.1 ms stepPeds @ src/sim/peds.ts:800
- 20 ms walk @ src/sim/peds.ts:928
- 18.9 ms filter @ src/audio/synth/live.ts:37
- 14.5 ms promote @ src/audio/core/voices.ts:228
- 10 ms step @ src/sim/index.ts:244
- 8.9 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 7.8 ms worklet @ src/audio/synth/live.ts:41
- 6.7 ms ray @ src/gameplay/core/boxworld.ts:21
- 6.7 ms update @ src/audio/vehicles/vehicles.ts:362
- 5.6 ms fixedUpdate @ src/player/PlayerController.ts:75

by leaf:
- 60.1 ms make @ src/vehicles/gen/builder.ts:386
- 36.7 ms bufferSubData @ (native)
- 21.1 ms stepPeds @ src/sim/peds.ts:800
- 20 ms walk @ src/sim/peds.ts:928
- 17.8 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 17.8 ms createBiquadFilter @ (native)
- 16.7 ms build @ node_modules/three/build/three.tsl.js:1851
- 14.5 ms texSubImage2D @ (native)

Long animation frames, script time:
- 1324.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 36.4 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 11.5 ms step @ src/ui/map/MiniMap.ts:263 [user-callback]
- 6.2 ms (anon) @ src/characters/heads/rocketbox.ts:142 [resolve-promise]

## diner

Loop sections (mean ms/frame): render submit 84.5 · sim 11.3 · audio 8.5 · player+physics+gameplay 7.4 · combat bodies+fx+crowd 2.9 · input+ui 1.3 · interiors 1.3 · missions+companions+parked 0.8 · world streaming 0.4 · traffic 0.4

Draw calls p50 495 (max 922), triangles p50 3.58 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=6.0 s · 3099.8 ms · cpu 1239.5 · render submit 1169.8, player+physics+gameplay 32.1, audio 13.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 425.2 ms ×2 interiors/interior_interior.mad_telegraph/cell_interior.mad_telegraph/Group/Group/Mesh [CashRegister#_glass]
- 393.2 ms ×1 interiors/interior_interior.mad_telegraph/cell_interior.mad_telegraph/Group/Group/Mesh [CashRegister#]
- 70.8 ms ×1 Scene/crowd/character:ped:3643068842/SkinnedMesh [MeshSSSNodeMaterial]
- 21.2 ms ×2 interiors/interior_b3665/cell_floor0/Group/Group/Mesh [fern#|volume]
- 5.1 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:3643068842/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 1243.2 ms at t=3.0 s. By src/ owner:
- 966.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.7 ms vert @ src/physics/Physics.ts:36
- 4.5 ms fixedUpdate @ src/player/PlayerController.ts:75
- 3.3 ms walk @ src/sim/peds.ts:928
- 3.3 ms filter @ src/audio/synth/live.ts:37
- 2.2 ms compactPieces @ src/physics/Physics.ts:29
- 2.2 ms generateAppearance @ src/characters/body/appearance.ts:85
- 2.2 ms next @ src/characters/util/rng.ts:5

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1284.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 25.6 ms filter @ src/audio/synth/live.ts:37
- 15.6 ms update @ src/physics/Physics.ts:92
- 14.5 ms walk @ src/sim/peds.ts:928
- 12.2 ms vert @ src/physics/Physics.ts:36
- 12.2 ms step @ src/sim/index.ts:244
- 11.1 ms airUpdate @ src/audio/world/roomTone.ts:80
- 10 ms promote @ src/audio/core/voices.ts:228
- 8.9 ms fixedUpdate @ src/player/PlayerController.ts:75
- 7.8 ms stepVehicles @ src/sim/traffic.ts:1040
- 6.7 ms requestNear @ src/characters/crowd/CrowdRenderer.ts:469
- 5.6 ms nearestGreetable @ src/gameplay/index.ts:3549

by leaf:
- 798 ms getProgramParameter @ (native)
- 44.5 ms bufferSubData @ (native)
- 26.7 ms createBiquadFilter @ (native)
- 26.7 ms build @ node_modules/three/build/three.tsl.js:1851
- 17.8 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 16.7 ms texSubImage2D @ (native)
- 14.5 ms walk @ src/sim/peds.ts:928
- 13.4 ms get needsGeometryUpdate @ node_modules/three/build/three.webgpu.js:6118

Long animation frames, script time:
- 2441.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 37.7 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 37.3 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 5.3 ms (anon) @ src/interiors/runtime/models.ts:47 [resolve-promise]

## corwin

Loop sections (mean ms/frame): render submit 44.6 · player+physics+gameplay 17.1 · sim 13.5 · audio 9.9 · missions+companions+parked 5.1 · combat bodies+fx+crowd 3.8 · interiors 2.2 · input+ui 1.7 · world streaming 1.5 · traffic 0.5

Draw calls p50 486 (max 803), triangles p50 3.64 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=2.9 s · 2149.9 ms · cpu 722.2 · render submit 459.9, sim 67.5, missions+companions+parked 65.3

Worst main-thread task: 729.7 ms at t=0.8 s. By src/ owner:
- 205.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.6 ms spawnVehicles @ src/sim/traffic.ts:207
- 5.6 ms (anonymous) @ src/vehicles/traffic.ts:302
- 5.6 ms filter @ src/audio/synth/live.ts:37
- 4.5 ms (anonymous) @ src/render/itemModels.ts:188
- 4.5 ms requestNear @ src/characters/crowd/CrowdRenderer.ts:469
- 4.5 ms gain @ src/audio/synth/live.ts:36
- 3.3 ms destroy @ src/main.ts:1608

All long tasks (> 50 ms), CPU samples by src/ owner:
- 517.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 82.4 ms (anonymous) @ src/physics/Physics.ts:184
- 41.2 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 24.5 ms filter @ src/audio/synth/live.ts:37
- 20 ms walk @ src/sim/peds.ts:928
- 15.6 ms update @ src/physics/Physics.ts:92
- 15.6 ms promote @ src/audio/core/voices.ts:228
- 15.6 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 14.5 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 14.5 ms gain @ src/audio/synth/live.ts:36
- 12.2 ms draw @ src/vehicles/traffic.ts:267
- 11.1 ms (anonymous) @ src/characters/heads/rocketbox.ts:362

by leaf:
- 70.1 ms wasm-function[96] @ 00bc1dde
- 67.9 ms bufferSubData @ (native)
- 32.3 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 23.4 ms createBiquadFilter @ (native)
- 23.4 ms get buffer @ node_modules/three/build/three.webgpu.js:26965
- 21.1 ms bufferData @ (native)
- 20 ms walk @ src/sim/peds.ts:928
- 18.9 ms bindBuffer @ (native)

Long animation frames, script time:
- 2310.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 209 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 139.9 ms (anon) @ src/world/World.ts:146 [event-listener]
- 44 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 30.8 ms (anon) @ src/characters/heads/rocketbox.ts:142 [resolve-promise]
- 18.3 ms (anon) :-1

## car-enter

Loop sections (mean ms/frame): render submit 3546.9 · player+physics+gameplay 24.5 · sim 13.5 · audio 9.7 · combat bodies+fx+crowd 8.2 · interiors 2.5 · missions+companions+parked 2.3 · traffic 1.6 · input+ui 1.5 · world streaming 1.4

Draw calls p50 618 (max 990), triangles p50 4.81 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=52.7 s · 41881.7 ms · cpu 32960.4 · render submit 32871.8, sim 35.5, player+physics+gameplay 17.1
- t=62.7 s · 10066.3 ms · cpu 5549.1 · render submit 5426.5, player+physics+gameplay 60.3, sim 23

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 10546.1 ms ×1 Scene/vehicle:promenade/LOD/Group/Group/Mesh [veh-grille-met-worn-shaped-cab-see-trimhigh]
- 10167.3 ms ×2 Scene/vehicle:promenade/LOD/Group/Group/Mesh [veh-shut-flat-worn-shaped-cab-see-trimhigh]
- 2136.9 ms ×1 Shadow Map [ ID: 95 ]/vehicle:promenade/LOD/Group/Mesh [veh-vinyl-flat-worn-shaped-cab-see-trimhigh]
- 1595.5 ms ×2 Scene/vehicle:promenade/LOD/Group/Mesh [veh-glassB-flat-worn-shaped-cab-see-trimhigh]
- 1254.5 ms ×2 Scene/vehicle:promenade/LOD/Group/Mesh [veh-headlamp-flat-worn-shaped-cab-see-trimhigh]
- 1001 ms ×2 Scene/vehicle:promenade/LOD/Group/Mesh [veh-glassF-flat-worn-shaped-cab-see-trimhigh]
- 790 ms ×2 vehicle:promenade/Object3D/Object3D/LOD/Group/Mesh [veh-tyre-flat-worn-shaped-cab-see-trimhigh]
- 536.5 ms ×1 Scene/vehicle:promenade/LOD/Group/Group/Mesh [veh-rubber-met-worn-shaped-cab-see-trimhigh]
- 443.4 ms ×2 vehicle:promenade/Object3D/Object3D/LOD/Group/Mesh [veh-whitewall-flat-worn-shaped-cab-see-trimhigh]
- 341.3 ms ×1 Shadow Map [ ID: 95 ]/vehicle:promenade/LOD/Group/Mesh [veh-headlamp-flat-worn-shaped-cab-see-trimhigh]

Worst main-thread task: 32968 ms at t=11.0 s. By src/ owner:
- 29460 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.5 ms (anonymous) @ src/physics/Physics.ts:184
- 3.3 ms ShardSystem @ src/vehicles/shards.ts:30
- 3.3 ms stepPeds @ src/sim/peds.ts:800
- 3.3 ms pickClip @ src/characters/crowd/CrowdRenderer.ts:720
- 2.2 ms sampleContacts @ src/vehicles/physics.ts:338
- 2.2 ms step @ src/vehicles/physics.ts:143
- 2.2 ms update @ src/characters/Character.ts:700

All long tasks (> 50 ms), CPU samples by src/ owner:
- 34445.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 104.6 ms (anonymous) @ src/physics/Physics.ts:184
- 49 ms make @ src/vehicles/gen/builder.ts:386
- 40.1 ms unpackGeometry @ src/vehicles/geoTransfer.ts:31
- 33.4 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 17.8 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 16.7 ms walk @ src/sim/peds.ts:928
- 13.4 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 13.4 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 11.1 ms update @ src/physics/Physics.ts:92
- 11.1 ms promote @ src/audio/core/voices.ts:228
- 11.1 ms stepPeds @ src/sim/peds.ts:800

by leaf:
- 29417.7 ms getProgramParameter @ (native)
- 950.5 ms build @ node_modules/three/build/three.tsl.js:1851
- 213.7 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 203.7 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 182.5 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 120.2 ms setData @ node_modules/three/build/three.webgpu.js:11639
- 118 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 118 ms getNodeType @ node_modules/three/build/three.tsl.js:1567

Long animation frames, script time:
- 39771.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 220.7 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 53.2 ms (anon) @ src/vehicles/assets.ts:208 [event-listener]
- 21.2 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 17.5 ms (anon) :-1
- 5.6 ms (anon) @ src/characters/heads/rocketbox.ts:142 [resolve-promise]

## drive

Loop sections (mean ms/frame): render submit 37.6 · player+physics+gameplay 11.7 · audio 6.6 · sim 6.3 · combat bodies+fx+crowd 1.3 · input+ui 1.1 · interiors 1.1 · missions+companions+parked 1 · world streaming 0.5 · traffic 0.4

Draw calls p50 611 (max 620), triangles p50 3.97 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=1.5 s · 1599.9 ms · cpu 203.5 · player+physics+gameplay 85.2, render submit 55.9, audio 32.8

Worst main-thread task: 424.7 ms at t=32.1 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 626.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 35.6 ms (anonymous) @ src/physics/Physics.ts:184
- 21.1 ms walk @ src/sim/peds.ts:928
- 18.9 ms vert @ src/physics/Physics.ts:36
- 17.8 ms filter @ src/audio/synth/live.ts:37
- 16.7 ms update @ src/physics/Physics.ts:92
- 11.1 ms stepPeds @ src/sim/peds.ts:800
- 10 ms gain @ src/audio/synth/live.ts:36
- 10 ms draw @ src/vehicles/traffic.ts:267
- 10 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 8.9 ms h.set @ src/audio/synth/live.ts:117
- 7.8 ms promote @ src/audio/core/voices.ts:228

by leaf:
- 69 ms bufferSubData @ (native)
- 44.5 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 34.5 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 33.4 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 24.5 ms wasm-function[96] @ 00bc1dde
- 24.5 ms updateNode @ node_modules/three/build/three.webgpu.js:16571
- 21.1 ms walk @ src/sim/peds.ts:928
- 18.9 ms createBiquadFilter @ (native)

Long animation frames, script time:
- 1433.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 116.8 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 24.2 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 12 ms (anon) @ src/audio/assets/bank.ts:70 [event-listener]

## crowd

Loop sections (mean ms/frame): render submit 34 · sim 7.1 · audio 6.3 · player+physics+gameplay 4.7 · input+ui 1.4 · combat bodies+fx+crowd 1.2 · missions+companions+parked 1.1 · traffic 0.4 · atmosphere+env 0.3 · world streaming 0.3

Draw calls p50 622 (max 624), triangles p50 3.98 M

Worst main-thread task: 78.7 ms at t=2.8 s. By src/ owner:
- 32.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 ms laneChangeLogic @ src/sim/traffic.ts:771
- 1.1 ms adoptFirst @ src/input/Gamepad.ts:59
- 1.1 ms get @ src/ui/hud/Onboarding.ts:61
- 1.1 ms project @ src/main.ts:1165
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms seatPose @ src/vehicles/Vehicle.ts:624
- 1.1 ms update @ src/characters/Character.ts:700

All long tasks (> 50 ms), CPU samples by src/ owner:
- 486.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 22.3 ms update @ src/physics/Physics.ts:92
- 15.6 ms promote @ src/audio/core/voices.ts:228
- 14.5 ms walk @ src/sim/peds.ts:928
- 14.5 ms filter @ src/audio/synth/live.ts:37
- 13.4 ms gain @ src/audio/synth/live.ts:36
- 12.2 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 8.9 ms project @ src/main.ts:1165
- 8.9 ms step @ src/sim/index.ts:244
- 7.8 ms step @ src/vehicles/physics.ts:143
- 6.7 ms stepPeds @ src/sim/peds.ts:800
- 6.7 ms sampleAt @ src/sim/geom.ts:22

by leaf:
- 66.8 ms bufferSubData @ (native)
- 40.1 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 36.7 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 24.5 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 21.1 ms updateNode @ node_modules/three/build/three.webgpu.js:16571
- 17.8 ms createBiquadFilter @ (native)
- 16.7 ms createGain @ (native)
- 14.5 ms walk @ src/sim/peds.ts:928

Long animation frames, script time:
- 1073.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 18.1 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 12.3 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]

