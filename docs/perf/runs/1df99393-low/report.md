# Perf run 1df99393 · low · webgl2

2026-12-10T10:10:54.395Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 11.6 | 53 | 59.1 / 1094.3 / 1700.1 / **1700.1** | 3 | 12 / 1707.7 | 37 / 1897.8 | 52 / 176.9 / 16.4 | 99.85→304.38 (304.38) | 16.7 / 2216.6 |
| intro | 93 | 223 | 12.6 / 78.7 / 221.6 / **12669.7** | 27 | 25 / 12671.1 | 71 / 15914.7 | 134 / 1405.4 / 105.1 | 357.6→481.79 (819.31) | 250 / 17815.9 |
| dialogue | 22.8 | 89 | 17 / 31.4 / 42.4 / **42.8** | 0 | 1 / 303.4 | 0 / 0 | 35 / 49 / 10.9 | 483.12→440.88 (494.11) | 266.6 / 566.5 |
| walk | 22.4 | 77 | 21.3 / 33.5 / 49.1 / **56.7** | 0 | 3 / 383.3 | 1 / 4.5 | 21 / 41.7 / 13.9 | 436.16→453.39 (453.39) | 283.4 / 550 |
| diner | 16.3 | 62 | 29.9 / 53 / 61.5 / **63.4** | 0 | 9 / 328.4 | 0 / 0 | 13 / 44.2 / 9.7 | 442.59→471.87 (480.89) | 266.7 / 733.3 |
| corwin | 13.9 | 56 | 24.5 / 51 / 75.2 / **208.3** | 2 | 6 / 349.4 | 0 / 0 | 11 / 62.3 / 18.5 | 480.97→595.3 (602.56) | 250 / 583.2 |
| car-enter | 5.2 | 14 | 35.8 / 310.3 / 437.7 / **437.7** | 3 | 9 / 442.1 | 0 / 0 | 13 / 151.1 / 25.1 | 605.42→589.83 (608.86) | 350 / 883.3 |
| drive | 24.9 | 84 | 28.5 / 45.8 / 121.9 / **384.9** | 2 | 6 / 461 | 0 / 0 | 9 / 56.6 / 23.7 | 600.81→641.79 (650.15) | 299.9 / 1033.3 |
| crowd | 20.6 | 74 | 21.9 / 32.3 / 34.5 / **37.6** | 0 | 1 / 58.7 | 0 / 0 | 6 / 18.7 / 4.5 | 649.44→686.95 (686.95) | 283.3 / 800.1 |

## boot

Loop sections (mean ms/frame): render submit 196.4 · traffic 57.5 · player+physics+gameplay 18.9 · missions+companions+parked 8 · sim 7.8 · input+ui 1 · atmosphere+env 0.9 · traffic: car lights 0.7 · world streaming 0.5 · combat bodies+fx+crowd 0.1

Draw calls p50 79 (max 199), triangles p50 1.44 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=4.5 s · 1766.7 ms · cpu 1700.1 · render submit 1683.2, player+physics+gameplay 9, input+ui 7.2
- t=9.9 s · 2216.6 ms · cpu 1094.3 · traffic 802.4, render submit 173.5, missions+companions+parked 96.3
- t=2.7 s · 1549.8 ms · cpu 669 · render submit 593.7, player+physics+gameplay 67.7, atmosphere+env 5.1

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1033 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 484 ms ×1 Scene/world/chunk_-1_-1/Group/spill [MeshBasicNodeMaterial]
- 61.5 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 53.6 ms ×2 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- 42.3 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 20.6 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 19.4 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 15.1 ms ×1 Scene/storefronts/storefrontSigns [MeshStandardNodeMaterial]
- 14 ms ×1 (outside renderObject)
- 13.4 ms ×1 Scene/world/chunk_-1_-1/Group/ground [MeshStandardNodeMaterial]

Worst main-thread task: 1707.7 ms at t=2.8 s. By src/ owner:
- 1693.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 7.6 ms vert @ src/physics/Physics.ts:36
- 5.4 ms (anonymous) @ src/main.ts:1325
- 3.3 ms compactPieces @ src/physics/Physics.ts:29
- 1.1 ms adoptFirst @ src/input/Gamepad.ts:59
- 1.1 ms update @ src/world/StreetFurniture.ts:180
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms render @ src/render/PostFX.ts:203

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2541.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 223.4 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 170 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 136.2 ms make @ src/vehicles/gen/builder.ts:386
- 122.1 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 76.3 ms build @ src/vehicles/gen/builder.ts:183
- 73 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 67.6 ms update @ src/physics/Physics.ts:92
- 64.3 ms (anonymous) @ src/physics/Physics.ts:184
- 44.7 ms wideOf @ src/sim/traffic.ts:475
- 44.7 ms generate @ src/vehicles/gen/body.ts:66
- 37.1 ms vert @ src/physics/Physics.ts:36

by leaf:
- 1787.6 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 214.7 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 153.7 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 122.1 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 107.9 ms make @ src/vehicles/gen/builder.ts:386
- 79.6 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 73 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 65.4 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727

Long animation frames, script time:
- 4107.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 125.8 ms (anon) @ src/main.ts:154 [resolve-promise]
- 116.2 ms (anon) @ src/world/World.ts:146 [event-listener]
- 110.2 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 94.2 ms (anon) @ src/vehicles/gen/decals.ts:21 [resolve-promise]
- 86 ms (anon) http://localhost:37899/assets/main-CMhSh0PX.js:0

## intro

Loop sections (mean ms/frame): render submit 119.1 · player+physics+gameplay 3.1 · audio 1.5 · missions+companions+parked 1.2 · sim 1.1 · combat bodies+fx+crowd 0.9 · atmosphere+env 0.7 · input+ui 0.6 · traffic 0.6 · world streaming 0.4

Draw calls p50 202 (max 4977), triangles p50 1.49 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=44.9 s · 14049.4 ms · cpu 12669.7 · render submit 12632.3, player+physics+gameplay 11.8, audio 11.5
- t=30.4 s · 17815.9 ms · cpu 11752.8 · render submit 11730.3, player+physics+gameplay 7.8, audio 4
- t=2.1 s · 500 ms · cpu 221.6 · missions+companions+parked 144.7, render submit 39.3, player+physics+gameplay 19.6
- t=45.4 s · 500 ms · cpu 126.5 · render submit 115.6, sim 3.1, player+physics+gameplay 1.7
- t=10.3 s · 3433.1 ms · cpu 119.5 · render submit 100.8, player+physics+gameplay 6.8, sim 4.9
- t=77.3 s · 366.6 ms · cpu 119.1 · player+physics+gameplay 106.1, render submit 6.8, audio 3.8
- t=2.5 s · 433.3 ms · cpu 85.9 · traffic 43.1, render submit 19, player+physics+gameplay 11.8
- t=6.8 s · 2016.6 ms · cpu 85.1 · render submit 45.7, player+physics+gameplay 18.1, sim 11.5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2754 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 2675.6 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 1515.4 ms ×1 vehicle-warmup/vehicle:promenade/LOD/Group/Group/veh-morph [veh-shut-met-worn-shaped-cab-see-trimlow]
- 1430.3 ms ×1 Scene/warmup/interiors_warmup/cell_warm [MeshBasicNodeMaterial]
- 1334.9 ms ×1 Scene/world/chunk_-1_-1/Group/ground [MeshStandardNodeMaterial]
- 1064 ms ×1 Scene/Mesh [MeshBasicNodeMaterial]
- 983.1 ms ×1 Scene/warmup/vehicle-warmup/vehicle:promenade/LOD/Mesh [veh-vinyl-flat-worn-shaped-cab-see-trimlow]
- 812.1 ms ×1 Scene/warmup/vehicle-warmup/vehicle:stakebed/LOD/Mesh [veh-chrome-met-worn-shaped-cab-see-trimlow]
- 649.4 ms ×1 warmup/vehicle-warmup/vehicle:stakebed/LOD/Group/veh-morph [veh-wood-met-worn-shaped-cab-see-trimlow]
- 611.9 ms ×1 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]

Worst main-thread task: 12671.1 ms at t=30.9 s. By src/ owner:
- 8966.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.4 ms vert @ src/physics/Physics.ts:36
- 3.3 ms draw @ src/vehicles/traffic.ts:257
- 2.2 ms stepVehicles @ src/sim/traffic.ts:1039
- 2.2 ms engineSource @ src/audio/synth/live.ts:75
- 2.2 ms promote @ src/audio/core/voices.ts:228
- 1.1 ms count @ src/physics/Physics.ts:166
- 1.1 ms compactPieces @ src/physics/Physics.ts:29

All long tasks (> 50 ms), CPU samples by src/ owner:
- 18907.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 591.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 312.8 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:78
- 76.3 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 76.3 ms make @ src/vehicles/gen/builder.ts:386
- 51.2 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 40.3 ms vnoise @ src/vehicles/gen/morphs.ts:13
- 38.1 ms (anonymous) @ src/physics/Physics.ts:184
- 37.1 ms l @ src/vehicles/gen/morphs.ts:17
- 36 ms build @ src/vehicles/gen/builder.ts:183
- 36 ms vertexTriangles @ src/vehicles/gen/builder.ts:529
- 31.6 ms zoneDisplacement @ src/vehicles/gen/morphs.ts:25

by leaf:
- 12746.5 ms getProgramParameter @ (native)
- 1050.8 ms build @ node_modules/three/build/three.tsl.js:1851
- 591.9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 271.4 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 207.1 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 192.9 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 111.2 ms getNodeType @ node_modules/three/build/three.tsl.js:1567
- 102.5 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:78

Long animation frames, script time:
- 26316.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1896.2 ms (anon) :-1
- 539 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 254.3 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 184.4 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]
- 131 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:281 [event-listener]

## dialogue

Loop sections (mean ms/frame): render submit 8.5 · sim 3.6 · player+physics+gameplay 1.9 · audio 1.5 · input+ui 1.1 · combat bodies+fx+crowd 0.9 · traffic 0.6 · missions+companions+parked 0.4 · atmosphere+env 0.2 · interiors 0.2

Draw calls p50 264 (max 280), triangles p50 1.60 M

Worst main-thread task: 303.4 ms at t=22.8 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:

by leaf:

Long animation frames, script time:
- 47.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 10.1 · sim 3.8 · player+physics+gameplay 2.8 · input+ui 1.6 · audio 1.6 · combat bodies+fx+crowd 0.9 · missions+companions+parked 0.5 · traffic 0.3 · atmosphere+env 0.2 · interiors 0.2

Draw calls p50 281 (max 317), triangles p50 1.64 M

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 4.5 ms ×1 Scene/groundItems/item:flower_stand.a_dozen_roses/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 383.3 ms at t=22.4 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 25.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.2 ms say @ src/audio/world/dispatch.ts:84
- 2.2 ms vehicleContacts @ src/sim/traffic.ts:1187
- 2.2 ms rested @ src/render/itemModels.ts:161
- 1.1 ms update @ src/ui/hud/ContextPrompt.ts:48
- 1.1 ms ray @ src/physics/Physics.ts:194
- 1.1 ms updateStreetVendors @ src/gameplay/index.ts:3456
- 1.1 ms ray @ src/gameplay/scene/RapierWorldQuery.ts:17
- 1.1 ms ray @ src/gameplay/core/boxworld.ts:21
- 1.1 ms witnessedByUnit @ src/gameplay/police/police.ts:242
- 1.1 ms contextAction @ src/gameplay/index.ts:2075
- 1.1 ms step @ src/sim/index.ts:241

by leaf:
- 4.4 ms bufferSubData @ (native)
- 3.3 ms getProgramParameter @ (native)
- 2.2 ms (anonymous) @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 2.2 ms say @ src/audio/world/dispatch.ts:84
- 2.2 ms vehicleContacts @ src/sim/traffic.ts:1187
- 2.2 ms rested @ src/render/itemModels.ts:161
- 1.1 ms update @ src/ui/hud/ContextPrompt.ts:48
- 1.1 ms updateStreetVendors @ src/gameplay/index.ts:3456

Long animation frames, script time:
- 123.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 13.7 · sim 5.2 · player+physics+gameplay 4.4 · audio 3 · input+ui 2.1 · interiors 1.2 · combat bodies+fx+crowd 0.9 · missions+companions+parked 0.6 · traffic 0.4 · atmosphere+env 0.3

Draw calls p50 287 (max 361), triangles p50 1.54 M

Worst main-thread task: 328.4 ms at t=16.3 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 89.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 16.3 ms pullSpotOnAPath @ src/sim/traffic.ts:1005
- 8.7 ms stepPeds @ src/sim/peds.ts:773
- 7.6 ms promote @ src/audio/core/voices.ts:228
- 6.5 ms step @ src/sim/index.ts:241
- 6.5 ms project @ src/main.ts:1070
- 5.4 ms update @ src/physics/Physics.ts:92
- 5.4 ms (anonymous) @ src/main.ts:1325
- 5.4 ms vehicleContacts @ src/sim/traffic.ts:1187
- 5.4 ms acUnitSource @ src/audio/synth/live.ts:329
- 4.4 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:564
- 4.4 ms stepVehicles @ src/sim/traffic.ts:1039

by leaf:
- 16.3 ms pullSpotOnAPath @ src/sim/traffic.ts:1005
- 10.9 ms bufferSubData @ (native)
- 9.8 ms createBiquadFilter @ (native)
- 8.7 ms stepPeds @ src/sim/peds.ts:773
- 6.5 ms bindBuffer @ (native)
- 6.5 ms step @ src/sim/index.ts:241
- 6.5 ms getBoundingClientRect @ (native)
- 5.4 ms createGain @ (native)

Long animation frames, script time:
- 533.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 10.7 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 6.3 ms (anon) @ src/audio/core/mixer.ts:82 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 12.8 · player+physics+gameplay 7.1 · sim 3.2 · audio 2.3 · missions+companions+parked 1.3 · interiors 1.2 · input+ui 0.9 · combat bodies+fx+crowd 0.8 · world streaming 0.4 · traffic 0.4

Draw calls p50 296 (max 334), triangles p50 1.58 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.8 s · 499.9 ms · cpu 208.3 · render submit 62.5, missions+companions+parked 40.9, audio 30.1
- t=1.1 s · 316.7 ms · cpu 75.2 · player+physics+gameplay 25.1, render submit 15.9, sim 14.7

Worst main-thread task: 349.4 ms at t=13.9 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 79.6 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 17.4 ms (anonymous) @ src/physics/Physics.ts:184
- 5.4 ms streamRank @ src/interiors/runtime/locate.ts:39
- 5.4 ms (anonymous) @ src/interiors/runtime/Interiors.ts:503
- 5.4 ms bi @ src/audio/worklets/dsp.ts:19
- 4.4 ms update @ src/physics/Physics.ts:92
- 3.3 ms spawnVehicles @ src/sim/traffic.ts:206
- 3.3 ms add @ src/sim/network.ts:137
- 3.3 ms step @ src/sim/vendors.ts:152
- 3.3 ms filter @ src/audio/synth/live.ts:37
- 3.3 ms promote @ src/audio/core/voices.ts:228
- 3.3 ms stepPeds @ src/sim/peds.ts:773

by leaf:
- 12 ms wasm-function[96] @ 00bc1dde
- 10.9 ms bufferSubData @ (native)
- 5.4 ms streamRank @ src/interiors/runtime/locate.ts:39
- 5.4 ms bindBuffer @ (native)
- 5.4 ms bi @ src/audio/worklets/dsp.ts:19
- 4.4 ms createGain @ (native)
- 4.4 ms bufferData @ (native)
- 3.3 ms spawnVehicles @ src/sim/traffic.ts:206

Long animation frames, script time:
- 518.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 81.7 ms (anon) @ src/world/World.ts:146 [event-listener]
- 22.4 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:281 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 61.1 · player+physics+gameplay 15.3 · sim 7.2 · audio 2.9 · combat bodies+fx+crowd 1.5 · input+ui 1.2 · missions+companions+parked 0.8 · world streaming 0.7 · interiors 0.6 · traffic 0.3

Draw calls p50 329 (max 332), triangles p50 1.65 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=4.2 s · 883.3 ms · cpu 437.7 · render submit 402, player+physics+gameplay 18.7, combat bodies+fx+crowd 4.6
- t=5.2 s · 666.7 ms · cpu 310.3 · render submit 286.8, player+physics+gameplay 15.1, sim 3.4
- t=1.0 s · 433.4 ms · cpu 110.1 · player+physics+gameplay 47.5, render submit 29.3, sim 17.7

Worst main-thread task: 442.1 ms at t=3.5 s. By src/ owner:
- 256.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 5.4 ms (anonymous) @ src/physics/Physics.ts:184
- 3.3 ms update @ src/characters/Character.ts:687
- 2.2 ms update @ src/vehicles/Vehicle.ts:986
- 2.2 ms step @ src/vehicles/physics.ts:143
- 2.2 ms sampleContacts @ src/vehicles/physics.ts:338
- 2.2 ms hydrantsNear @ src/sim/parking.ts:69
- 2.2 ms camera @ src/main.ts:1606

All long tasks (> 50 ms), CPU samples by src/ owner:
- 573.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 66.5 ms (anonymous) @ src/physics/Physics.ts:184
- 52.3 ms make @ src/vehicles/gen/builder.ts:386
- 44.7 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:78
- 36 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 13.1 ms vert @ src/physics/Physics.ts:36
- 12 ms vertexTriangles @ src/vehicles/gen/builder.ts:529
- 10.9 ms ensureDentGeo @ src/vehicles/Vehicle.ts:1398
- 7.6 ms vnoise @ src/vehicles/gen/morphs.ts:13
- 6.5 ms compact @ src/physics/Physics.ts:103
- 6.5 ms build @ src/vehicles/gen/builder.ts:183
- 5.4 ms walk @ src/sim/peds.ts:900

by leaf:
- 90.5 ms build @ node_modules/three/build/three.tsl.js:1851
- 58.9 ms wasm-function[96] @ 00bc1dde
- 48 ms make @ src/vehicles/gen/builder.ts:386
- 36 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 26.2 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 19.6 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 18.5 ms getEntry @ node_modules/three/build/three.tsl.js:25117
- 15.3 ms addDamageMorphs @ src/vehicles/gen/morphs.ts:78

Long animation frames, script time:
- 876.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 60.9 ms (anon) @ src/world/World.ts:146 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 18.4 · player+physics+gameplay 6.4 · sim 4.1 · audio 2 · combat bodies+fx+crowd 1.3 · input+ui 0.9 · traffic 0.5 · missions+companions+parked 0.5 · world streaming 0.3 · interiors 0.3

Draw calls p50 334 (max 376), triangles p50 1.71 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=-0.0 s · 1033.3 ms · cpu 384.9 · render submit 311.6, player+physics+gameplay 61.8, audio 5
- t=17.0 s · 433.3 ms · cpu 121.9 · player+physics+gameplay 55.7, render submit 41.5, traffic 10.1

Worst main-thread task: 461 ms at t=24.9 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 75.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 28.3 ms routeGroups @ src/sim/police.ts:135
- 8.7 ms update @ src/physics/Physics.ts:92
- 7.6 ms step @ src/vehicles/physics.ts:143
- 5.4 ms set @ src/audio/core/mixer.ts:151
- 3.3 ms stepVehicles @ src/sim/traffic.ts:1039
- 3.3 ms responderStart @ src/sim/police.ts:84
- 3.3 ms routeCost @ src/sim/police.ts:112
- 3.3 ms splitForInstancing @ src/vehicles/traffic.ts:20
- 2.2 ms (anonymous) @ src/physics/Physics.ts:184
- 2.2 ms resolved @ src/vehicles/traffic.ts:231
- 2.2 ms (anonymous) @ src/vehicles/physics.ts:246

by leaf:
- 28.3 ms routeGroups @ src/sim/police.ts:135
- 8.7 ms bufferSubData @ (native)
- 6.5 ms setTargetAtTime @ (native)
- 6.5 ms get @ node_modules/three/build/three.webgpu.js:30599
- 4.4 ms bufferData @ (native)
- 3.3 ms stepVehicles @ src/sim/traffic.ts:1039
- 3.3 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 3.3 ms wasm-function[2664] @ 00bc1dde

Long animation frames, script time:
- 964.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 33.6 ms (anon) @ src/vehicles/assets.ts:148 [event-listener]
- 18.7 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]

## crowd

Loop sections (mean ms/frame): render submit 12.2 · player+physics+gameplay 4.3 · sim 2.8 · audio 1.3 · input+ui 0.8 · combat bodies+fx+crowd 0.6 · traffic 0.4 · interiors 0.4 · missions+companions+parked 0.4 · atmosphere+env 0.2

Draw calls p50 359 (max 413), triangles p50 1.65 M

Worst main-thread task: 58.7 ms at t=20.6 s. By src/ owner:

Long animation frames, script time:
- 66.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

