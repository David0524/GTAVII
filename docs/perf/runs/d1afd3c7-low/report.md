# Perf run d1afd3c7 · low · webgl2

2026-12-16T10:46:02.041Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 16.3 | 58 | 36.6 / 1339.8 / 2610.8 / **2610.8** | 5 | 14 / 2622.6 | 41 / 2894 | 55 / 328.3 / 75.9 | 42.22→371.3 (371.3) | 33.4 / 2849.9 |
| intro | 130 | 242 | 16.9 / 101.2 / 200.9 / **24346.1** | 41 | 48 / 24348.3 | 69 / 16188.5 | 92 / 1254.2 / 81.2 | 401.26→268.43 (672.76) | 333.4 / 32548.7 |
| dialogue | 23.2 | 67 | 24.1 / 34 / 47.3 / **62.9** | 0 | 3 / 286.3 | 0 / 0 | 7 / 36.5 / 20 | 280.14→210.01 (281.04) | 350 / 666.7 |
| walk | 23.1 | 62 | 27.8 / 48.4 / 65 / **144** | 1 | 5 / 410.1 | 1 / 6.3 | 7 / 15.7 / 4.6 | 225.39→250 (251.62) | 383.3 / 666.6 |
| diner | 17.1 | 53 | 26.5 / 59 / 68.3 / **71** | 0 | 7 / 379.7 | 0 / 0 | 6 / 43.4 / 23.6 | 254.66→261.34 (261.34) | 333.3 / 733.2 |
| corwin | 14.8 | 41 | 35.5 / 83.3 / 254.2 / **254.2** | 1 | 10 / 328.3 | 0 / 0 | 9 / 44.6 / 21 | 289.8→349.5 (355.43) | 366.6 / 800 |
| car-enter | 9.9 | 22 | 33.7 / 429.8 / 859.7 / **859.7** | 4 | 9 / 865.2 | 0 / 0 | 11 / 173.8 / 44.1 | 231.99→353.07 (353.07) | 383.3 / 1349.9 |
| drive | 25.2 | 66 | 27.5 / 52.2 / 64.1 / **67.5** | 0 | 4 / 429.7 | 0 / 0 | 6 / 31.1 / 14.3 | 339.95→372.14 (385.24) | 383.3 / 749.9 |
| crowd | 21.4 | 58 | 31.6 / 45.3 / 75.5 / **80.7** | 0 | 3 / 82.8 | 0 / 0 | 5 / 22.9 / 6.8 | 384.47→398.55 (407.53) | 366.7 / 750 |

## boot

Loop sections (mean ms/frame): render submit 285.4 · traffic 70.2 · player+physics+gameplay 30.8 · sim 9 · missions+companions+parked 2.8 · atmosphere+env 2 · input+ui 1.4 · traffic: car lights 0.6 · world streaming 0.5 · audio 0.1

Draw calls p50 74 (max 199), triangles p50 1.42 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=7.8 s · 2683.2 ms · cpu 2610.8 · render submit 2585.8, player+physics+gameplay 19.4, input+ui 4.9
- t=15.5 s · 2733.2 ms · cpu 1339.8 · traffic 1051.1, render submit 222.5, missions+companions+parked 37.5
- t=5.1 s · 2849.9 ms · cpu 1316.3 · render submit 1177, player+physics+gameplay 109, atmosphere+env 20.6
- t=9.4 s · 1683.3 ms · cpu 279.3 · player+physics+gameplay 209.2, render submit 68.9, input+ui 0.4
- t=12.8 s · 500 ms · cpu 191.2 · sim 102.5, render submit 57.9, player+physics+gameplay 25.6

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1562.1 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 744 ms ×1 Scene/world/chunk_-1_-1/Group/spill [MeshBasicNodeMaterial]
- 71.6 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 65.1 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 55.5 ms ×2 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- 38.2 ms ×1 Scene/world/terrainBase/Mesh [MeshStandardMaterial]
- 33.5 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 28.6 ms ×1 Scene/streetLights/Mesh [MeshStandardMaterial]
- 27 ms ×2 RTT [RTT]
- 25.8 ms ×1 Scene/streetLights/Mesh [MeshStandardNodeMaterial]

Worst main-thread task: 2622.6 ms at t=5.1 s. By src/ owner:
- 2452.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 11.3 ms vert @ src/physics/Physics.ts:36
- 4.5 ms compactPieces @ src/physics/Physics.ts:29
- 3.4 ms (anonymous) @ src/main.ts:1430
- 1.1 ms (no src/ frame) requestAnimationFrame @ (native)
- 1.1 ms compact @ src/physics/Physics.ts:103
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms render @ src/render/PostFX.ts:206

All long tasks (> 50 ms), CPU samples by src/ owner:
- 3857.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 141.3 ms make @ src/vehicles/gen/builder.ts:386
- 136.7 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 126.6 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 110.7 ms splitForInstancing @ src/vehicles/traffic.ts:21
- 102.8 ms update @ src/physics/Physics.ts:92
- 97.2 ms (anonymous) @ src/physics/Physics.ts:184
- 91.5 ms wideOf @ src/sim/traffic.ts:476
- 91.5 ms build @ src/vehicles/gen/builder.ts:183
- 88.1 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 62.2 ms createRenderer @ src/engine/renderer.ts:6
- 59.9 ms generate @ src/vehicles/gen/body.ts:66

by leaf:
- 2625 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 297.2 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 125.4 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 114.1 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 110.7 ms make @ src/vehicles/gen/builder.ts:386
- 106.2 ms splitForInstancing @ src/vehicles/traffic.ts:21
- 91.5 ms wideOf @ src/sim/traffic.ts:476
- 88.1 ms weldNormals @ src/vehicles/gen/builder.ts:233

Long animation frames, script time:
- 4706.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 228 ms (anon) http://localhost:34957/assets/main-DEjE8Ffx.js:0
- 202.4 ms (anon) @ src/main.ts:174 [resolve-promise]
- 190.4 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 152.9 ms (anon) @ src/world/StreetFurniture.ts:78 [resolve-promise]
- 127.8 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 119.9 · player+physics+gameplay 3.1 · audio 1.9 · sim 1.5 · combat bodies+fx+crowd 1.1 · atmosphere+env 1 · input+ui 0.7 · traffic 0.7 · missions+companions+parked 0.7 · interiors 0.5

Draw calls p50 235 (max 7017), triangles p50 1.53 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=48.5 s · 32548.7 ms · cpu 24346.1 · render submit 24320.9, audio 13, player+physics+gameplay 6.3
- t=49.4 s · 816.7 ms · cpu 277.5 · render submit 204.9, player+physics+gameplay 54.2, audio 6.1
- t=67.3 s · 683.2 ms · cpu 200.9 · render submit 185.8, sim 6.3, combat bodies+fx+crowd 2.6
- t=54.5 s · 5149.8 ms · cpu 163.5 · render submit 151.7, sim 3.5, audio 2.6
- t=2.3 s · 566.7 ms · cpu 149.6 · render submit 85.7, player+physics+gameplay 38.8, sim 14.3
- t=65.4 s · 633.3 ms · cpu 119.4 · render submit 77, traffic 19.6, sim 14.2
- t=8.1 s · 2566.6 ms · cpu 111.8 · render submit 89.7, sim 7.4, player+physics+gameplay 6
- t=59.5 s · 533.3 ms · cpu 111.4 · render submit 86.8, sim 10.6, player+physics+gameplay 7.5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3638.7 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 1687.3 ms ×1 vehicle-warmup/vehicle:ladder/LOD/Group/Group/veh-morph [veh-shut-flat-worn-shaped-cab-see-trimlow]
- 1660.4 ms ×1 Scene/warmup/interiors_warmup/cell_warm [MeshBasicNodeMaterial]
- 1419 ms ×1 Scene/Mesh [MeshBasicNodeMaterial]
- 1171.2 ms ×1 warmup/vehicle-warmup/vehicle:ladder/LOD/Group/veh-morph [veh-chrome-met-worn-shaped-cab-see-trimlow]
- 1013.6 ms ×1 warmup/vehicle-warmup/vehicle:hauler/LOD/Group/veh-morph [veh-paint-met-worn-shaped-cab-see-trimlow]
- 989.8 ms ×1 Scene/warmup/vehicle-warmup/vehicle:ladder/LOD/Mesh [veh-glass-flat-worn-shaped-cab-see-trimlow]
- 877.7 ms ×1 Scene/character:char.teddy_arce:74/SkinnedMesh [MeshSSSNodeMaterial]
- 807 ms ×1 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]
- 617.6 ms ×1 vehicle:promenade/Object3D/Object3D/LOD/Group/Mesh [veh-whitewall-met-worn-shaped-cab-see-trimlow]

Worst main-thread task: 24348.3 ms at t=17.4 s. By src/ owner:
- 21114.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 11.3 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 3.4 ms (anonymous) @ src/interiors/runtime/material.ts:37
- 1.1 ms compactPieces @ src/physics/Physics.ts:29
- 1.1 ms update @ src/physics/Physics.ts:92
- 1.1 ms update @ src/world/World.ts:177
- 1.1 ms tick @ src/sim/vendors.ts:322
- 1.1 ms pathObstructed @ src/sim/traffic.ts:437

All long tasks (> 50 ms), CPU samples by src/ owner:
- 23244.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 98.3 ms make @ src/vehicles/gen/builder.ts:386
- 92.7 ms unpackGeometry @ src/vehicles/geoTransfer.ts:31
- 83.6 ms mergeByMaterial @ src/vehicles/staticCar.ts:153
- 58.8 ms draw @ src/vehicles/gen/decals.ts:34
- 57.6 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 54.2 ms extractRegions @ src/vehicles/gen/builder.ts:372
- 38.4 ms vertexTriangles @ src/vehicles/gen/builder.ts:529
- 37.3 ms makeGlass @ src/vehicles/gen/materials.ts:697
- 36.2 ms generate @ src/vehicles/gen/body.ts:66
- 36.2 ms walkPath @ src/sim/peds.ts:1227
- 33.9 ms walk @ src/sim/peds.ts:928

by leaf:
- 14547.6 ms getProgramParameter @ (native)
- 1187.6 ms build @ node_modules/three/build/three.tsl.js:1851
- 306.2 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 222.6 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 189.8 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 168.4 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 140.1 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 133.3 ms bufferData @ (native)

Long animation frames, script time:
- 30236.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1335 ms (anon) :-1
- 772.4 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 318.2 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 176.2 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 138.2 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 11 · sim 5.6 · player+physics+gameplay 2.6 · audio 1.8 · input+ui 1.6 · combat bodies+fx+crowd 1.1 · missions+companions+parked 0.6 · traffic 0.4 · interiors 0.4 · atmosphere+env 0.3

Draw calls p50 258 (max 263), triangles p50 1.61 M

Worst main-thread task: 286.3 ms at t=23.2 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 20.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 2.3 ms walk @ src/sim/peds.ts:928
- 2.3 ms step @ src/sim/index.ts:244
- 2.3 ms slot @ src/sim/network.ts:149
- 2.3 ms lookAhead @ src/sim/traffic.ts:587
- 1.1 ms update @ src/ui/screens/Modal.ts:40
- 1.1 ms sunPosition @ src/world/Clock.ts:82
- 1.1 ms fixedUpdate @ src/player/PlayerController.ts:75
- 1.1 ms query @ src/sim/network.ts:175
- 1.1 ms (anonymous) @ src/vehicles/traffic.ts:302
- 1.1 ms update @ src/characters/Character.ts:700
- 1.1 ms project @ src/main.ts:1175

by leaf:
- 3.4 ms bufferSubData @ (native)
- 2.3 ms walk @ src/sim/peds.ts:928
- 2.3 ms step @ src/sim/index.ts:244
- 2.3 ms slot @ src/sim/network.ts:149
- 2.3 ms lookAhead @ src/sim/traffic.ts:587
- 1.1 ms update @ src/ui/screens/Modal.ts:40
- 1.1 ms sunPosition @ src/world/Clock.ts:82
- 1.1 ms js-to-wasm:iii:i @ 00bc1dde

Long animation frames, script time:
- 241.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 12.4 · player+physics+gameplay 6.8 · sim 5.1 · audio 2.3 · input+ui 1.5 · combat bodies+fx+crowd 1.2 · missions+companions+parked 0.7 · traffic 0.4 · interiors 0.4 · atmosphere+env 0.3

Draw calls p50 264 (max 319), triangles p50 1.63 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=8.1 s · 516.7 ms · cpu 144 · player+physics+gameplay 122.3, render submit 8.1, sim 4.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 6.3 ms ×1 Scene/groundItems/item:flower_stand.bunch_of_daisies/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 410.1 ms at t=23.1 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 59.9 ms make @ src/vehicles/gen/builder.ts:386
- 54.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 35 ms build @ src/vehicles/gen/builder.ts:183
- 19.2 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 9 ms generate @ src/vehicles/gen/body.ts:66
- 9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 6.8 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 4.5 ms fixedUpdate @ src/player/PlayerController.ts:75
- 4.5 ms tri @ src/vehicles/gen/builder.ts:339
- 4.5 ms withInnerSkin @ src/vehicles/gen/builder.ts:410
- 4.5 ms zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 3.4 ms stepPeds @ src/sim/peds.ts:800

by leaf:
- 54.2 ms make @ src/vehicles/gen/builder.ts:386
- 27.1 ms build @ src/vehicles/gen/builder.ts:183
- 9 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 7.9 ms bufferSubData @ (native)
- 7.9 ms generate @ src/vehicles/gen/body.ts:66
- 7.9 ms addGroup @ node_modules/three/build/three.core.js:18737
- 7.9 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 6.8 ms getProgramParameter @ (native)

Long animation frames, script time:
- 387.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 12.5 · sim 5.1 · player+physics+gameplay 4.3 · audio 2.8 · input+ui 2.1 · combat bodies+fx+crowd 1.9 · interiors 0.9 · missions+companions+parked 0.5 · traffic 0.4 · atmosphere+env 0.2

Draw calls p50 295 (max 380), triangles p50 1.58 M

Worst main-thread task: 379.7 ms at t=17.1 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 64.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 6.8 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 5.7 ms update @ src/physics/Physics.ts:92
- 5.7 ms stepPeds @ src/sim/peds.ts:800
- 5.7 ms fixedUpdate @ src/player/PlayerController.ts:75
- 5.7 ms walk @ src/sim/peds.ts:928
- 4.5 ms update @ src/interiors/runtime/Interiors.ts:126
- 4.5 ms occupantPreset @ src/characters/wardrobe/outfit.ts:453
- 4.5 ms loadFamily @ src/audio/assets/bank.ts:87
- 4.5 ms h.set @ src/audio/synth/live.ts:313
- 4.5 ms airUpdate @ src/audio/world/roomTone.ts:80
- 2.3 ms nearestDoor @ src/gameplay/index.ts:408

by leaf:
- 7.9 ms bindBuffer @ (native)
- 7.9 ms bufferSubData @ (native)
- 5.7 ms stepPeds @ src/sim/peds.ts:800
- 5.7 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 5.7 ms walk @ src/sim/peds.ts:928
- 4.5 ms update @ src/interiors/runtime/Interiors.ts:126
- 4.5 ms occupantPreset @ src/characters/wardrobe/outfit.ts:453
- 4.5 ms airUpdate @ src/audio/world/roomTone.ts:80

Long animation frames, script time:
- 568.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 33.9 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 7.9 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]

## corwin

Loop sections (mean ms/frame): render submit 18.2 · player+physics+gameplay 11.9 · sim 5.8 · audio 2.9 · missions+companions+parked 2.1 · input+ui 1.2 · interiors 1.1 · combat bodies+fx+crowd 0.9 · traffic 0.5 · world streaming 0.4

Draw calls p50 297 (max 326), triangles p50 1.58 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=1.0 s · 583.2 ms · cpu 254.2 · render submit 86.8, sim 53, missions+companions+parked 43.6

Worst main-thread task: 328.3 ms at t=14.8 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 169.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 42.9 ms (anonymous) @ src/physics/Physics.ts:184
- 13.6 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 12.4 ms vert @ src/physics/Physics.ts:36
- 10.2 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 9 ms spawnVehicles @ src/sim/traffic.ts:207
- 7.9 ms query @ src/sim/network.ts:175
- 6.8 ms draw @ src/vehicles/traffic.ts:267
- 6.8 ms loadFamily @ src/audio/assets/bank.ts:87
- 5.7 ms walk @ src/sim/peds.ts:928
- 5.7 ms promote @ src/audio/core/voices.ts:228
- 4.5 ms update @ src/physics/Physics.ts:92

by leaf:
- 37.3 ms wasm-function[96] @ 00bc1dde
- 24.9 ms bufferSubData @ (native)
- 13.6 ms bindBuffer @ (native)
- 13.6 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 12.4 ms vert @ src/physics/Physics.ts:36
- 10.2 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 9 ms spawnVehicles @ src/sim/traffic.ts:207
- 7.9 ms query @ src/sim/network.ts:175

Long animation frames, script time:
- 998.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 114.5 ms (anon) @ src/world/World.ts:146 [event-listener]
- 40.5 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 6.1 ms (anon) @ src/audio/assets/bank.ts:40 [resolve-promise]

## car-enter

Loop sections (mean ms/frame): render submit 70.6 · player+physics+gameplay 15.4 · sim 5.6 · audio 3.2 · input+ui 2.4 · combat bodies+fx+crowd 2.3 · world streaming 0.8 · interiors 0.8 · missions+companions+parked 0.6 · traffic 0.5

Draw calls p50 299 (max 314), triangles p50 1.59 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=9.1 s · 1349.9 ms · cpu 859.7 · render submit 822.6, player+physics+gameplay 23.6, sim 6.8
- t=9.9 s · 816.7 ms · cpu 429.8 · render submit 408.4, player+physics+gameplay 11.1, sim 4.7
- t=1.0 s · 666.7 ms · cpu 173 · render submit 70.4, player+physics+gameplay 33.9, sim 21.4
- t=1.6 s · 566.5 ms · cpu 138.8 · render submit 43.2, player+physics+gameplay 41.8, input+ui 21.7

Worst main-thread task: 865.2 ms at t=7.9 s. By src/ owner:
- 406.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.4 ms ShardSystem @ src/vehicles/shards.ts:30
- 2.3 ms vert @ src/physics/Physics.ts:36
- 2.3 ms fixed @ src/engine/Driving.ts:193
- 2.3 ms update @ src/vehicles/Vehicle.ts:1005
- 2.3 ms step @ src/vehicles/physics.ts:143
- 2.3 ms sampleContacts @ src/vehicles/physics.ts:338
- 2.3 ms update @ src/characters/Character.ts:700

All long tasks (> 50 ms), CPU samples by src/ owner:
- 499.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 75.7 ms make @ src/vehicles/gen/builder.ts:386
- 63.3 ms (anonymous) @ src/physics/Physics.ts:184
- 36.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 32.8 ms build @ src/vehicles/gen/builder.ts:183
- 24.9 ms vert @ src/physics/Physics.ts:36
- 20.3 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 18.1 ms vertexTriangles @ src/vehicles/gen/builder.ts:529
- 12.4 ms dentCopy @ src/vehicles/Vehicle.ts:163
- 9 ms update @ src/physics/Physics.ts:92
- 7.9 ms walk @ src/sim/peds.ts:928
- 6.8 ms compact @ src/physics/Physics.ts:103

by leaf:
- 71.2 ms make @ src/vehicles/gen/builder.ts:386
- 70.1 ms build @ node_modules/three/build/three.tsl.js:1851
- 54.2 ms wasm-function[96] @ 00bc1dde
- 36.2 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 31.6 ms build @ src/vehicles/gen/builder.ts:183
- 24.9 ms vert @ src/physics/Physics.ts:36
- 22.6 ms bufferSubData @ (native)
- 18.1 ms analyze @ node_modules/three/build/three.tsl.js:1729

Long animation frames, script time:
- 573 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 138.4 ms (anon) @ src/world/World.ts:146 [event-listener]
- 18.3 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 14.7 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 13.3 · player+physics+gameplay 5.6 · sim 3.9 · audio 2.2 · combat bodies+fx+crowd 1.4 · input+ui 0.8 · missions+companions+parked 0.6 · world streaming 0.5 · traffic 0.4 · atmosphere+env 0.3

Draw calls p50 322 (max 370), triangles p50 1.72 M

Worst main-thread task: 429.7 ms at t=25.2 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 33.9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 11.3 ms update @ src/physics/Physics.ts:92
- 5.7 ms upload @ src/main.ts:1619
- 3.4 ms draw @ src/vehicles/traffic.ts:267
- 2.3 ms (anonymous) @ src/vehicles/physics.ts:346
- 2.3 ms rebuild @ src/gameplay/combat/cover.ts:32
- 2.3 ms walk @ src/sim/peds.ts:928
- 2.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 2.3 ms ensurePed @ src/gameplay/index.ts:1122
- 2.3 ms vehicleContacts @ src/sim/traffic.ts:1188
- 1.1 ms update @ src/ui/hud/CombatFeedback.ts:56
- 1.1 ms (anonymous) @ src/vehicles/physics.ts:246

by leaf:
- 6.8 ms bufferData @ (native)
- 4.5 ms bufferSubData @ (native)
- 2.3 ms contactPair @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 2.3 ms wasm-function[32] @ 00bc1dde
- 2.3 ms wasm-function[2664] @ 00bc1dde
- 2.3 ms rebuild @ src/gameplay/combat/cover.ts:32
- 2.3 ms walk @ src/sim/peds.ts:928
- 2.3 ms toArray @ node_modules/three/build/three.core.js:11296

Long animation frames, script time:
- 1527.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 37.8 ms (anon) @ src/vehicles/assets.ts:208 [event-listener]

## crowd

Loop sections (mean ms/frame): render submit 15.2 · player+physics+gameplay 8.2 · sim 4.6 · audio 2.4 · input+ui 0.8 · combat bodies+fx+crowd 0.8 · interiors 0.6 · missions+companions+parked 0.5 · traffic 0.4 · atmosphere+env 0.2

Draw calls p50 336 (max 353), triangles p50 1.65 M

Worst main-thread task: 82.8 ms at t=1.1 s. By src/ owner:
- 50.9 ms (anonymous) @ src/physics/Physics.ts:184
- 9 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 4.5 ms update @ src/physics/Physics.ts:92
- 2.3 ms (anonymous) @ src/vehicles/physics.ts:348
- 1.1 ms draw @ src/ui/map/MiniMap.ts:163
- 1.1 ms syncPosts @ src/physics/Physics.ts:82
- 1.1 ms update @ src/vehicles/Vehicle.ts:1005
- 1.1 ms updateFrame @ src/gameplay/index.ts:2335

All long tasks (> 50 ms), CPU samples by src/ owner:
- 67.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 55.4 ms (anonymous) @ src/physics/Physics.ts:184
- 10.2 ms update @ src/physics/Physics.ts:92
- 4.5 ms (anonymous) @ src/vehicles/physics.ts:348
- 3.4 ms filter @ src/audio/synth/live.ts:37
- 3.4 ms update @ src/vehicles/shards.ts:83
- 2.3 ms update @ src/vehicles/Vehicle.ts:1005
- 2.3 ms update @ src/audio/core/voices.ts:175
- 2.3 ms detachPart @ src/vehicles/Vehicle.ts:1660
- 1.1 ms draw @ src/ui/map/MiniMap.ts:163
- 1.1 ms syncPosts @ src/physics/Physics.ts:82
- 1.1 ms updateFrame @ src/gameplay/index.ts:2335

by leaf:
- 45.2 ms wasm-function[96] @ 00bc1dde
- 5.7 ms wasm-function[447] @ 00bc1dde
- 4.5 ms bufferSubData @ (native)
- 3.4 ms (anonymous) @ src/vehicles/physics.ts:348
- 3.4 ms bindBuffer @ (native)
- 3.4 ms createBiquadFilter @ (native)
- 3.4 ms update @ node_modules/three/build/three.webgpu.js:27035
- 3.4 ms getEntry @ node_modules/three/build/three.tsl.js:25117

Long animation frames, script time:
- 337.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

