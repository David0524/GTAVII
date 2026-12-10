# Perf run 09932958 · medium · webgl2

2026-12-10T16:10:40.299Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 23.4 | 305 | 29.9 / 1485.4 / 2483.4 / **2483.4** | 5 | 10 / 2493.7 | 45 / 4134.6 | 32 / 146.5 / 18.1 | 15.06→418.68 (438.35) | 16.7 / 2583.2 |
| intro | 368.7 | 438 | 29.5 / 69 / 338.8 / **16590.3** | 16 | 57 / 16597.1 | 84 / 24547.3 | 222 / 905.5 / 67.6 | 451.68→460.1 (632) | 783.3 / 22849 |
| dialogue | 24.9 | 34 | 29.8 / 39.6 / 46.8 / **46.8** | 0 | 1 / 246.9 | 0 / 0 | 17 / 22.6 / 3.5 | 454.8→482.23 (482.23) | 750 / 1000 |
| walk | 25.8 | 38 | 28.7 / 40.7 / 59.6 / **59.6** | 0 | 3 / 238.6 | 1 / 2.4 | 13 / 19.1 / 3.1 | 478.85→512.25 (518.27) | 733.3 / 949.9 |
| diner | 18.3 | 34 | 36.5 / 127.3 / 325.1 / **325.1** | 3 | 7 / 330.4 | 5 / 168.8 | 9 / 33 / 7.6 | 512.61→603.52 (619.67) | 550 / 999.9 |
| corwin | 16.8 | 28 | 36.9 / 151.9 / 386.8 / **386.8** | 3 | 11 / 391.2 | 0 / 0 | 11 / 74.7 / 34.3 | 649.47→626.45 (731.89) | 599.9 / 1033.4 |
| car-enter | 44.3 | 15 | 65.1 / 2717.7 / 26156.3 / **26156.3** | 2 | 15 / 26164 | 60 / 26378.5 | 23 / 329.7 / 27 | 625.53→649.21 (731.29) | 750 / 30782 |
| drive | 28.4 | 39 | 43.8 / 70.6 / 87.2 / **87.2** | 0 | 13 / 371.1 | 0 / 0 | 8 / 51.4 / 21.1 | 636.98→672.75 (706.77) | 749.9 / 1233.3 |
| crowd | 24.3 | 33 | 37.8 / 49.5 / 65.6 / **65.6** | 0 | 6 / 67.9 | 0 / 0 | 5 / 15.4 / 4 | 653.2→721.41 (721.41) | 733.3 / 1083.3 |

## boot

Loop sections (mean ms/frame): render submit 252.4 · player+physics+gameplay 16.1 · sim 7.2 · atmosphere+env 1.5 · input+ui 0.6 · world streaming 0.4 · missions+companions+parked 0.2 · traffic 0 · interiors 0 · combat bodies+fx+crowd 0

Draw calls p50 140 (max 145), triangles p50 2.42 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=10.4 s · 2583.2 ms · cpu 2483.4 · render submit 2467.2, player+physics+gameplay 10.7, input+ui 4.9
- t=7.8 s · 2466.7 ms · cpu 1485.4 · render submit 1383.4, player+physics+gameplay 92.8, atmosphere+env 5.9
- t=12.5 s · 2083.2 ms · cpu 1197.2 · render submit 1134.6, player+physics+gameplay 57.6, atmosphere+env 4.5
- t=20.5 s · 633.3 ms · cpu 137.1 · sim 88.5, render submit 39.2, player+physics+gameplay 7
- t=17.2 s · 1749.8 ms · cpu 107 · render submit 91.4, atmosphere+env 7.6, player+physics+gameplay 7.1

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1422.7 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 669.4 ms ×1 Scene/world/chunk_-1_-1/Group/spill [MeshBasicNodeMaterial]
- 536.4 ms ×1 Shadow Map [ ID: 86 ]/world/chunk#_-1/Group/buildings [MeshStandardNodeMaterial]
- 497 ms ×1 Shadow Map [ ID: 86 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 223.2 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 212.4 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 63.7 ms ×1 Scene/parks/Mesh [MeshStandardMaterial]
- 63.5 ms ×3 Scene/streetFurniture/osmSignals/Mesh [MeshBasicNodeMaterial]
- 57.5 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 46 ms ×1 Scene/streetLights/Mesh [MeshStandardMaterial]

Worst main-thread task: 2493.7 ms at t=7.9 s. By src/ owner:
- 2471.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.6 ms compactPieces @ src/physics/Physics.ts:29
- 4.4 ms (anonymous) @ src/main.ts:1420
- 4.4 ms vert @ src/physics/Physics.ts:36
- 1.1 ms frame @ src/ui/LoadingSkyline.ts:81
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms eq @ src/render/lampLight.ts:74
- 1.1 ms vertexBufferCount @ src/render/vertexBuffers.ts:19

All long tasks (> 50 ms), CPU samples by src/ owner:
- 4920.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 146.3 ms wideOf @ src/sim/traffic.ts:476
- 91.7 ms update @ src/physics/Physics.ts:92
- 71 ms unpackGeometry @ src/vehicles/geoTransfer.ts:31
- 63.3 ms (anonymous) @ src/physics/Physics.ts:184
- 30.6 ms vert @ src/physics/Physics.ts:36
- 27.3 ms frame @ src/ui/LoadingSkyline.ts:81
- 25.1 ms create @ src/physics/Physics.ts:55
- 17.5 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 16.4 ms createRenderer @ src/engine/renderer.ts:6
- 13.1 ms (anonymous) @ src/main.ts:1420
- 12 ms (no src/ frame) (anonymous) @ main-BnAjn3Kj.js

by leaf:
- 3951.9 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 146.3 ms wideOf @ src/sim/traffic.ts:476
- 112.5 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 107 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 66.6 ms wasm-function[297] @ 00bc1dde
- 65.5 ms get @ node_modules/three/build/three.webgpu.js:34710
- 62.2 ms build @ node_modules/three/build/three.tsl.js:1851
- 49.1 ms wasm-function[96] @ 00bc1dde

Long animation frames, script time:
- 5799.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 148.2 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]
- 141.5 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 137.9 ms (anon) @ src/main.ts:174 [resolve-promise]
- 88.9 ms (anon) http://localhost:38619/assets/main-BnAjn3Kj.js:0
- 66.6 ms (anon) @ src/world/World.ts:146 [event-listener]

## intro

Loop sections (mean ms/frame): render submit 77.8 · sim 4.8 · audio 3.2 · traffic 3 · player+physics+gameplay 1.9 · combat bodies+fx+crowd 1.3 · missions+companions+parked 0.8 · input+ui 0.5 · atmosphere+env 0.5 · interiors 0.4

Draw calls p50 552 (max 730), triangles p50 4.05 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=88.4 s · 22849 ms · cpu 16590.3 · render submit 16564.6, sim 12.4, player+physics+gameplay 5.7
- t=47.7 s · 9166.3 ms · cpu 5392.1 · render submit 5358.7, sim 15.1, audio 7
- t=96.0 s · 6533.1 ms · cpu 3413.5 · render submit 3394, player+physics+gameplay 6.2, sim 5.6
- t=6.9 s · 2666.6 ms · cpu 1290 · traffic 986.5, render submit 236.1, missions+companions+parked 40.2
- t=311.2 s · 1983.3 ms · cpu 338.8 · render submit 318.9, audio 6.4, traffic 3.8
- t=27.9 s · 750 ms · cpu 207.7 · audio 68.1, combat bodies+fx+crowd 41.5, traffic 38.6
- t=58.8 s · 2949.8 ms · cpu 199.4 · render submit 185.1, sim 4.6, combat bodies+fx+crowd 4
- t=365.9 s · 1033.3 ms · cpu 138.4 · player+physics+gameplay 40.5, render submit 36.7, missions+companions+parked 21.1

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3806.5 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 3797.7 ms ×1 Shadow Map [ ID: 86 ]/crowd/character:ped:528596878/hair [MeshPhysicalNodeMaterial]
- 3363.3 ms ×1 Scene/parks/Group/Mesh [MeshStandardNodeMaterial]
- 2722.3 ms ×2 Scene/crowd/character:ped:528596878/hair [MeshPhysicalNodeMaterial]
- 1691.9 ms ×1 Scene/world/chunk_-3_-3/lod1 [MeshStandardNodeMaterial]
- 1647.5 ms ×1 Scene/world/chunk_-1_-1/Group/ground [MeshStandardNodeMaterial]
- 1448.9 ms ×1 Scene/warmup/LineSegments [LineBasicNodeMaterial]
- 1025.5 ms ×2 Scene/combatants/character:npc.beat_cop:11475/dutyBelt [MeshSSSNodeMaterial]
- 912.6 ms ×1 Scene/warmup/character:char.delphine_moore:13/garment.mh_delphine_dress [MeshPhysicalNodeMaterial]
- 743.5 ms ×1 Scene/Mesh [MeshBasicNodeMaterial]

Worst main-thread task: 16597.1 ms at t=67.1 s. By src/ owner:
- 15427.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms (no src/ frame) raf @ probe.js
- 3.3 ms direct @ src/characters/render/skinLighting.ts:54
- 2.2 ms filter @ src/audio/synth/live.ts:37
- 2.2 ms (anonymous) @ src/render/lampLight.ts:56
- 1.1 ms (no src/ frame) update @ node_modules/three/build/three.webgpu.js:5083
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms query @ src/sim/network.ts:175

All long tasks (> 50 ms), CPU samples by src/ owner:
- 24656.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 349.4 ms make @ src/vehicles/gen/builder.ts:386
- 242.4 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 223.9 ms taubin @ src/characters/build/garments.ts:49
- 208.6 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 186.7 ms fitMhSteps @ src/characters/build/garmentFit.ts:246
- 183.5 ms evaluate @ src/characters/body/BodyModel.ts:103
- 170.4 ms (no src/ frame) texSubImage2D @ (native)
- 158.3 ms splitForInstancing @ src/vehicles/traffic.ts:21
- 151.8 ms assemble @ src/characters/build/assemble.ts:49
- 142 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 137.6 ms computeFields @ src/characters/build/fields.ts:29

by leaf:
- 22336.9 ms getProgramParameter @ (native)
- 303.6 ms make @ src/vehicles/gen/builder.ts:386
- 299.2 ms texSubImage2D @ (native)
- 226 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 223.9 ms taubin @ src/characters/build/garments.ts:49
- 209.7 ms build @ node_modules/three/build/three.tsl.js:1851
- 196.6 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 186.7 ms fitMhSteps @ src/characters/build/garmentFit.ts:246

Long animation frames, script time:
- 31511 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1814.9 ms (anon) :-1
- 1455.6 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 872.7 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 801 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]
- 671.5 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]

## dialogue

Loop sections (mean ms/frame): render submit 15.3 · sim 5.5 · audio 3 · player+physics+gameplay 2.5 · combat bodies+fx+crowd 1.7 · input+ui 1.1 · missions+companions+parked 0.6 · traffic 0.5 · atmosphere+env 0.3 · interiors 0.3

Draw calls p50 500 (max 502), triangles p50 3.73 M

Worst main-thread task: 246.9 ms at t=24.8 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:

by leaf:

Long animation frames, script time:
- 198.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 83.9 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 11.6 ms (anon) @ src/ui/map/MiniMap.ts:248 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 14.6 · sim 5.5 · audio 3.1 · player+physics+gameplay 2.9 · combat bodies+fx+crowd 1.6 · input+ui 1.1 · missions+companions+parked 0.6 · atmosphere+env 0.4 · traffic 0.4 · interiors 0.3

Draw calls p50 530 (max 567), triangles p50 3.65 M

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2.4 ms ×1 Scene/groundItems/item:flower_stand.bunch_of_daisies/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 238.6 ms at t=25.8 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 38.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.5 ms stepPeds @ src/sim/peds.ts:800
- 3.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 2.2 ms emit @ src/characters/Character.ts:698
- 2.2 ms ray @ src/gameplay/core/boxworld.ts:21
- 2.2 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 2.2 ms lookAhead @ src/sim/traffic.ts:587
- 2.2 ms step @ src/sim/index.ts:244
- 1.1 ms aim @ src/engine/GameplayGlue.ts:76
- 1.1 ms sunPosition @ src/world/Clock.ts:82
- 1.1 ms update @ src/gameplay/index.ts:2326
- 1.1 ms us @ src/gameplay/core/usText.ts:10

by leaf:
- 5.5 ms stepPeds @ src/sim/peds.ts:800
- 4.4 ms bindBufferBase @ (native)
- 4.4 ms updateAttribute @ node_modules/three/build/three.webgpu.js:7098
- 4.4 ms bufferSubData @ (native)
- 3.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 2.2 ms emit @ src/characters/Character.ts:698
- 2.2 ms ray @ src/gameplay/core/boxworld.ts:21
- 2.2 ms lookAhead @ src/sim/traffic.ts:587

Long animation frames, script time:
- 164.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 29.8 · sim 5.6 · audio 5.5 · player+physics+gameplay 4.2 · input+ui 1.8 · combat bodies+fx+crowd 1.3 · interiors 1.1 · traffic 0.5 · missions+companions+parked 0.5 · atmosphere+env 0.3

Draw calls p50 516 (max 597), triangles p50 3.27 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=3.0 s · 999.9 ms · cpu 325.1 · render submit 283.6, player+physics+gameplay 11.5, audio 9.1
- t=3.6 s · 666.7 ms · cpu 131.1 · render submit 81.9, player+physics+gameplay 22.3, sim 11.6
- t=1.4 s · 650 ms · cpu 127.3 · render submit 61.6, audio 44.5, sim 5.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 139.8 ms ×2 interiors/interior_interior.mad_telegraph/cell_interior.mad_telegraph/Group/Group/Mesh [CashRegister#_glass]
- 14.9 ms ×2 interiors/interior_b3665/cell_floor0/Group/Group/Mesh [fern#|volume]
- 14.1 ms ×1 interiors/interior_interior.mad_telegraph/cell_interior.mad_telegraph/Group/Group/Mesh [CashRegister#]

Worst main-thread task: 330.4 ms at t=2.0 s. By src/ owner:
- 168.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.4 ms vert @ src/physics/Physics.ts:36
- 2.2 ms tackleTarget @ src/gameplay/index.ts:3824
- 2.2 ms walk @ src/sim/peds.ts:928
- 2.2 ms dispose @ src/audio/synth/live.ts:44
- 1.1 ms pos @ src/gameplay/index.ts:1129
- 1.1 ms fixedUpdate @ src/player/PlayerController.ts:75
- 1.1 ms candidate @ src/engine/Driving.ts:84

All long tasks (> 50 ms), CPU samples by src/ owner:
- 315.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 10.9 ms filter @ src/audio/synth/live.ts:37
- 10.9 ms vert @ src/physics/Physics.ts:36
- 6.6 ms gain @ src/audio/synth/live.ts:36
- 5.5 ms walk @ src/sim/peds.ts:928
- 5.5 ms dispose @ src/audio/synth/live.ts:44
- 4.4 ms tackleTarget @ src/gameplay/index.ts:3824
- 4.4 ms update @ src/interiors/runtime/Interiors.ts:126
- 4.4 ms pos @ src/gameplay/index.ts:1129
- 3.3 ms fixedUpdate @ src/player/PlayerController.ts:75
- 3.3 ms stepVehicles @ src/sim/traffic.ts:1040
- 3.3 ms recyclePedsAtEdge @ src/sim/peds.ts:287

by leaf:
- 113.6 ms getProgramParameter @ (native)
- 16.4 ms build @ node_modules/three/build/three.tsl.js:1851
- 15.3 ms bufferSubData @ (native)
- 10.9 ms vert @ src/physics/Physics.ts:36
- 9.8 ms createBiquadFilter @ (native)
- 9.8 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 7.6 ms bindVertexArray @ (native)
- 6.6 ms createGain @ (native)

Long animation frames, script time:
- 877.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 22.2 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 14.8 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 27.3 · player+physics+gameplay 11.5 · audio 7.4 · sim 6.4 · missions+companions+parked 3.4 · input+ui 1.4 · combat bodies+fx+crowd 1.3 · world streaming 0.8 · interiors 0.8 · traffic 0.3

Draw calls p50 461 (max 566), triangles p50 3.06 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=1.6 s · 1033.4 ms · cpu 386.8 · render submit 191.9, audio 78.9, missions+companions+parked 43.7
- t=3.0 s · 816.7 ms · cpu 151.9 · render submit 46.2, player+physics+gameplay 40.7, sim 19.6
- t=6.2 s · 716.7 ms · cpu 129.4 · render submit 102.8, player+physics+gameplay 11.6, sim 7.4

Worst main-thread task: 391.2 ms at t=0.5 s. By src/ owner:
- 79.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.6 ms gain @ src/audio/synth/live.ts:36
- 4.4 ms batch @ src/vehicles/traffic.ts:186
- 3.3 ms toShell @ src/world/World.ts:394
- 3.3 ms update @ src/sim/index.ts:222
- 3.3 ms spawnPeds @ src/sim/peds.ts:324
- 3.3 ms (anonymous) @ src/interiors/runtime/Interiors.ts:503
- 3.3 ms shadowBake @ src/vehicles/lighting.ts:21

All long tasks (> 50 ms), CPU samples by src/ owner:
- 252.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 51.3 ms (anonymous) @ src/physics/Physics.ts:184
- 36 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 21.8 ms stepVehicles @ src/sim/traffic.ts:1040
- 13.1 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 12 ms filter @ src/audio/synth/live.ts:37
- 8.7 ms walk @ src/sim/peds.ts:928
- 8.7 ms gain @ src/audio/synth/live.ts:36
- 7.6 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 7.6 ms loadFamily @ src/audio/assets/bank.ts:87
- 6.6 ms spawnVehicles @ src/sim/traffic.ts:207
- 6.6 ms worklet @ src/audio/synth/live.ts:41

by leaf:
- 42.6 ms wasm-function[96] @ 00bc1dde
- 34.9 ms bufferSubData @ (native)
- 21.8 ms stepVehicles @ src/sim/traffic.ts:1040
- 14.2 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 13.1 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 12 ms createGain @ (native)
- 9.8 ms bufferData @ (native)
- 9.8 ms createBiquadFilter @ (native)

Long animation frames, script time:
- 1407.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 99.1 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 30 ms (anon) @ src/world/World.ts:146 [event-listener]
- 22 ms (anon) :-1
- 19.7 ms (anon) @ src/characters/heads/rocketbox.ts:142 [resolve-promise]
- 12.3 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 1957.8 · player+physics+gameplay 26.1 · sim 4.9 · audio 4.3 · input+ui 2.6 · combat bodies+fx+crowd 2.4 · missions+companions+parked 1.2 · interiors 0.7 · world streaming 0.5 · atmosphere+env 0.3

Draw calls p50 564 (max 697), triangles p50 3.20 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=39.8 s · 30782 ms · cpu 26156.3 · render submit 26110.4, player+physics+gameplay 28.1, sim 7.1
- t=44.3 s · 4549.8 ms · cpu 2717.7 · render submit 2692.6, player+physics+gameplay 11.6, sim 6.3

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 9240.6 ms ×2 Scene/vehicle:tiverton/LOD/Group/Group/Mesh [veh-shut-met-worn-shaped-cab-see-trimmedium]
- 9100.2 ms ×1 Scene/vehicle:tiverton/LOD/Group/Group/Mesh [veh-vinyl-met-worn-shaped-cab-see-trimmedium]
- 1936.5 ms ×1 Shadow Map [ ID: 86 ]/vehicle:tiverton/LOD/Group/Mesh [veh-vinyl-met-worn-shaped-cab-see-trimmedium]
- 791.5 ms ×2 Scene/vehicle:tiverton/LOD/Group/Mesh [veh-glassB-met-worn-shaped-cab-see-trimmedium]
- 739.8 ms ×2 Scene/vehicle:tiverton/LOD/Group/Mesh [veh-headlamp-met-worn-shaped-cab-see-trimmedium]
- 550.6 ms ×1 Scene/vehicle:tiverton/LOD/Group/Mesh [MeshBasicNodeMaterial]
- 543.2 ms ×2 vehicle:tiverton/Object3D/Object3D/LOD/Group/Mesh [veh-tyre-met-worn-shaped-cab-see-trimmedium]
- 395 ms ×1 Scene/vehicle:tiverton/LOD/Group/Mesh [veh-glassL-met-worn-shaped-cab-see-trimmedium]
- 365.5 ms ×2 Shadow Map [ ID: 86 ]/vehicle:tiverton/LOD/Group/Mesh [veh-headlamp-met-worn-shaped-cab-see-trimmedium]
- 363.9 ms ×2 Shadow Map [ ID: 86 ]/vehicle:tiverton/LOD/Group/Mesh [veh-glassB-met-worn-shaped-cab-see-trimmedium]

Worst main-thread task: 26164 ms at t=9.1 s. By src/ owner:
- 24418.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.3 ms update @ src/vehicles/Vehicle.ts:1005
- 3.3 ms ShardSystem @ src/vehicles/shards.ts:30
- 3.3 ms sampleContacts @ src/vehicles/physics.ts:338
- 2.2 ms vert @ src/physics/Physics.ts:36
- 2.2 ms compact @ src/physics/Physics.ts:103
- 2.2 ms step @ src/vehicles/physics.ts:143
- 2.2 ms update @ src/physics/Physics.ts:92

All long tasks (> 50 ms), CPU samples by src/ owner:
- 24785.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 74.3 ms (anonymous) @ src/physics/Physics.ts:184
- 73.2 ms make @ src/vehicles/gen/builder.ts:386
- 17.5 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 16.4 ms vert @ src/physics/Physics.ts:36
- 13.1 ms walk @ src/sim/peds.ts:928
- 13.1 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 12 ms update @ src/physics/Physics.ts:92
- 10.9 ms dentCopy @ src/vehicles/Vehicle.ts:163
- 9.8 ms compact @ src/physics/Physics.ts:103
- 9.8 ms build @ src/vehicles/gen/builder.ts:183
- 9.8 ms vertexTriangles @ src/vehicles/gen/builder.ts:529

by leaf:
- 23264 ms getProgramParameter @ (native)
- 187.8 ms build @ node_modules/three/build/three.tsl.js:1851
- 72.1 ms make @ src/vehicles/gen/builder.ts:386
- 61.2 ms wasm-function[96] @ 00bc1dde
- 59 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 55.7 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 50.2 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 41.5 ms _getChildren @ node_modules/three/build/three.tsl.js:1356

Long animation frames, script time:
- 1147.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 171 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 16.2 ms (anon) @ src/world/World.ts:146 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 25.9 · player+physics+gameplay 7 · sim 4.2 · audio 3.4 · input+ui 1.8 · combat bodies+fx+crowd 1.1 · missions+companions+parked 0.9 · interiors 0.7 · atmosphere+env 0.4 · world streaming 0.3

Draw calls p50 629 (max 813), triangles p50 3.37 M

Worst main-thread task: 371.1 ms at t=28.4 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 282.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 17.5 ms (anonymous) @ src/physics/Physics.ts:184
- 17.5 ms update @ src/physics/Physics.ts:92
- 13.1 ms vert @ src/physics/Physics.ts:36
- 10.9 ms step @ src/vehicles/physics.ts:143
- 9.8 ms walk @ src/sim/peds.ts:928
- 9.8 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 6.6 ms filter @ src/audio/synth/live.ts:37
- 5.5 ms promote @ src/audio/core/voices.ts:228
- 4.4 ms (no src/ frame) update @ node_modules/three/build/three.webgpu.js:5083
- 4.4 ms upload @ src/main.ts:1608
- 4.4 ms draw @ src/vehicles/traffic.ts:267

by leaf:
- 31.7 ms bufferSubData @ (native)
- 17.5 ms getEntry @ node_modules/three/build/three.tsl.js:25117
- 15.3 ms wasm-function[96] @ 00bc1dde
- 15.3 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 13.1 ms vert @ src/physics/Physics.ts:36
- 10.9 ms bindVertexArray @ (native)
- 9.8 ms walk @ src/sim/peds.ts:928
- 9.8 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574

Long animation frames, script time:
- 30113.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 87.6 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 27.8 ms (anon) @ src/vehicles/assets.ts:208 [event-listener]
- 25.6 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 12.9 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 6.1 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]

## crowd

Loop sections (mean ms/frame): render submit 23.2 · sim 4.4 · player+physics+gameplay 4.2 · audio 3.2 · input+ui 1.3 · combat bodies+fx+crowd 1.1 · missions+companions+parked 0.8 · interiors 0.5 · traffic 0.4 · atmosphere+env 0.2

Draw calls p50 581 (max 598), triangles p50 3.38 M

Worst main-thread task: 67.9 ms at t=14.6 s. By src/ owner:
- 20.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 ms requestNear @ src/characters/crowd/CrowdRenderer.ts:469
- 1.1 ms (no src/ frame) update @ node_modules/three/build/three.webgpu.js:5083
- 1.1 ms setVehicleEnvironmentIntensity @ src/vehicles/gen/materials.ts:345
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms step @ src/vehicles/physics.ts:143
- 1.1 ms update @ src/gameplay/health/Health.ts:150
- 1.1 ms upload @ src/main.ts:1608

All long tasks (> 50 ms), CPU samples by src/ owner:
- 135.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 8.7 ms update @ src/physics/Physics.ts:92
- 3.3 ms draw @ src/vehicles/traffic.ts:267
- 3.3 ms filter @ src/audio/synth/live.ts:37
- 3.3 ms walk @ src/sim/peds.ts:928
- 3.3 ms engineSource @ src/audio/synth/live.ts:75
- 2.2 ms project @ src/main.ts:1165
- 2.2 ms step @ src/vehicles/physics.ts:143
- 2.2 ms updateFrame @ src/gameplay/index.ts:2335
- 2.2 ms query @ src/sim/network.ts:175
- 2.2 ms stop @ src/audio/synth/live.ts:43
- 2.2 ms requestNear @ src/characters/crowd/CrowdRenderer.ts:469

by leaf:
- 20.7 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 15.3 ms bufferSubData @ (native)
- 9.8 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 4.4 ms update @ node_modules/three/build/three.webgpu.js:6707
- 4.4 ms bindBuffer @ (native)
- 3.3 ms wasm-to-js @ (native)
- 3.3 ms project @ node_modules/three/build/three.webgpu.js:22111
- 3.3 ms updateForRender @ node_modules/three/build/three.webgpu.js:6969

Long animation frames, script time:
- 465.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 39.5 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]

