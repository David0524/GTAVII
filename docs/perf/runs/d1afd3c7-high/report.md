# Perf run d1afd3c7 · high · webgl2

2026-12-16T11:00:03.467Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 32.5 | 70 | 53.1 / 2059.8 / 3573.1 / **3573.1** | 5 | 18 / 3585.1 | 47 / 4776.3 | 38 / 375.3 / 34 | 89.22→718.26 (718.26) | 50 / 4183.2 |
| intro | 490.3 | 126 | 66.4 / 665.6 / 11040.5 / **228670.6** | 32 | 108 / 228676.6 | 216 / 178532.1 | 548 / 9740.5 / 87.6 | 571.23→971 (1242.91) | 1050 / 292721.6 |
| dialogue | 29.9 | 20 | 65.5 / 421 / 423.7 / **423.7** | 5 | 21 / 917.8 | 0 / 0 | 5 / 53.7 / 19.3 | 979.86→1018.93 (1018.93) | 1366.5 / 2383.3 |
| walk | 29.9 | 20 | 65.8 / 460.3 / 476.4 / **476.4** | 5 | 18 / 680.7 | 1 / 3.2 | 5 / 43.8 / 12.3 | 1018.09→1036.06 (1057.55) | 1466.6 / 2166.5 |
| diner | 25.8 | 21 | 73.2 / 1080.8 / 1245.5 / **1245.5** | 6 | 25 / 1250.2 | 5 / 569.6 | 9 / 158.2 / 41.5 | 1067.24→995.36 (1067.24) | 1166.6 / 3166.5 |
| corwin | 28.1 | 21 | 94.8 / 657.3 / 826 / **826** | 6 | 24 / 857.2 | 1 / 9 | 11 / 269.3 / 70.8 | 999.29→1037.17 (1129.63) | 1300 / 2383.3 |
| car-enter | 21.5 | 11 | 180.7 / 3249.7 / 3249.7 / **3249.7** | 2 | 16 / 3256.4 | 4 / 82.1 | 37 / 875.7 / 71.8 | 1058.83→1245.16 (1245.16) | 1949.9 / 4449.9 |
| drive | 34.5 | 23 | 105.7 / 581.9 / 714.7 / **714.7** | 6 | 25 / 834.4 | 2 / 13.9 | 7 / 135.7 / 41.3 | 1263.56→1085.11 (1295.45) | 1399.9 / 2533.2 |
| crowd | 27.4 | 19 | 72.3 / 376.3 / 379 / **379** | 5 | 19 / 382 | 0 / 0 | 5 / 48.9 / 15.1 | 1078.25→1112.83 (1112.83) | 1366.6 / 2633.2 |

## boot

Loop sections (mean ms/frame): render submit 289 · player+physics+gameplay 24.2 · sim 14.1 · atmosphere+env 1.8 · input+ui 0.9 · world streaming 0.7 · missions+companions+parked 0.7 · combat bodies+fx+crowd 0.3 · interiors 0.2 · audio 0.2

Draw calls p50 169 (max 173), triangles p50 2.60 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=9.9 s · 3683.2 ms · cpu 3573.1 · render submit 3523.5, player+physics+gameplay 42.3, input+ui 6.7
- t=6.2 s · 4183.2 ms · cpu 2059.8 · render submit 1931.3, player+physics+gameplay 112.1, atmosphere+env 12.4
- t=12.1 s · 2266.6 ms · cpu 852.9 · render submit 705, player+physics+gameplay 144.3, atmosphere+env 2.8
- t=22.2 s · 1050 ms · cpu 260.1 · sim 168.4, render submit 74.2, player+physics+gameplay 14.5
- t=17.7 s · 2449.9 ms · cpu 170.4 · render submit 141.3, player+physics+gameplay 14.3, atmosphere+env 13.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1652.3 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 1064 ms ×1 Scene/world/chunk_-1_-1/Group/spill [MeshBasicNodeMaterial]
- 593 ms ×1 Shadow Map [ ID: 95 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 348.5 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 257.9 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 148 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 101.4 ms ×3 Scene/streetFurniture/osmSignals/Mesh [MeshBasicNodeMaterial]
- 65.5 ms ×1 Scene/storefronts/storefrontSigns [MeshStandardNodeMaterial]
- 58.4 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 50.7 ms ×2 Shadow Map [ ID: 95 ]/parks/Mesh [MeshStandardNodeMaterial]

Worst main-thread task: 3585.1 ms at t=6.3 s. By src/ owner:
- 3330.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 14.8 ms vert @ src/physics/Physics.ts:36
- 10.2 ms compactPieces @ src/physics/Physics.ts:29
- 3.4 ms (anonymous) @ src/main.ts:1430
- 2.3 ms update @ src/physics/Physics.ts:92
- 1.1 ms frame @ src/ui/LoadingSkyline.ts:81
- 1.1 ms poll @ src/input/Input.ts:184
- 1.1 ms pump @ src/physics/Physics.ts:148

All long tasks (> 50 ms), CPU samples by src/ owner:
- 6068.8 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 123.7 ms (anonymous) @ src/physics/Physics.ts:184
- 120.3 ms update @ src/physics/Physics.ts:92
- 101 ms unpackGeometry @ src/vehicles/geoTransfer.ts:31
- 80.6 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 40.9 ms vert @ src/physics/Physics.ts:36
- 31.8 ms create @ src/physics/Physics.ts:55
- 29.5 ms createRenderer @ src/engine/renderer.ts:6
- 28.4 ms frame @ src/ui/LoadingSkyline.ts:81
- 25 ms compactPieces @ src/physics/Physics.ts:29
- 15.9 ms update @ src/world/StreetFurniture.ts:180
- 15.9 ms place @ src/world/SignalHeads.ts:44

by leaf:
- 4478.7 ms WebGL2RenderingContext.getProgramParameter @ probe.js
- 181.6 ms updateTexture @ node_modules/three/build/three.webgpu.js:33727
- 128.3 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 126 ms build @ node_modules/three/build/three.tsl.js:1851
- 112.4 ms get @ node_modules/three/build/three.webgpu.js:34710
- 90.8 ms wasm-function[96] @ 00bc1dde
- 80.6 ms loadSurfaceTextures @ src/interiors/runtime/surfaceTextures.ts:52
- 74.9 ms wasm-function[297] @ 00bc1dde

Long animation frames, script time:
- 7769.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 333.7 ms (anon) @ src/world/World.ts:146 [event-listener]
- 176.9 ms (anon) @ src/main.ts:174 [resolve-promise]
- 171.9 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 170.3 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]
- 128.5 ms (anon) http://localhost:33837/assets/main-DEjE8Ffx.js:0

## intro

Loop sections (mean ms/frame): render submit 2128 · sim 7.9 · traffic 7.7 · audio 6.7 · player+physics+gameplay 5.7 · traffic: car lights 2.5 · combat bodies+fx+crowd 2.3 · missions+companions+parked 1.9 · input+ui 1.4 · atmosphere+env 0.7

Draw calls p50 461 (max 17434), triangles p50 3.29 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=399.8 s · 292721.6 ms · cpu 228670.6 · render submit 228654, sim 6.1, audio 4.5
- t=73.2 s · 16382.7 ms · cpu 11040.5 · render submit 11023, audio 7.7, sim 4.5
- t=17.9 s · 13282.7 ms · cpu 9802.4 · render submit 8608.1, traffic 792.9, traffic: car lights 300.8
- t=431.2 s · 5516.5 ms · cpu 3537.5 · render submit 3522.9, audio 8.2, combat bodies+fx+crowd 2.3
- t=406.2 s · 3833.2 ms · cpu 1636.8 · render submit 1608.7, sim 12.1, audio 7
- t=442.7 s · 4183.2 ms · cpu 1095.5 · render submit 1065.2, traffic 9.9, world streaming 5.7
- t=100.1 s · 6016.4 ms · cpu 665.6 · render submit 630.4, sim 11, combat bodies+fx+crowd 9.4
- t=414.3 s · 2349.9 ms · cpu 638.8 · render submit 587, audio 27.3, sim 11.4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 12726.2 ms ×1 Scene/warmup/vehicle-warmup/vehicle:promenade/LOD/Mesh [veh-vinyl-flat-worn-shaped-cab-see-trimhigh]
- 11492.6 ms ×1 vehicle:promenade/Object3D/Object3D/LOD/Group/Mesh [veh-whitewall-met-worn-shaped-cab-see-trimhigh]
- 11071.7 ms ×2 vehicle-warmup/vehicle:hauler/LOD/Group/Group/veh-morph [veh-paint-met-worn-shaped-cab-see-trimhigh]
- 10892 ms ×1 warmup/vehicle-warmup/vehicle:scoop/LOD/Group/Mesh [veh-interior-flat-worn-shaped-cab-see-trimhigh]
- 10857.1 ms ×1 vehicle-warmup/vehicle:hauler/LOD/Group/Group/veh-morph [veh-shut-met-worn-shaped-cab-see-trimhigh]
- 10310.6 ms ×1 warmup/vehicle-warmup/vehicle:hauler/LOD/Group/veh-morph [veh-paint-met-worn-shaped-cab-see-trimhigh]
- 9862.8 ms ×1 warmup/vehicle-warmup/vehicle:ladder/LOD/Group/veh-morph [veh-chrome-flat-worn-shaped-cab-see-trimhigh]
- 9110.5 ms ×1 Scene/warmup/vehicle-warmup/vehicle:ladder/LOD/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimhigh]
- 8602.9 ms ×1 warmup/vehicle-warmup/vehicle:courier/LOD/Group/Mesh [veh-glassF-flat-worn-shaped-trimhigh]
- 8261.5 ms ×1 Scene/warmup/vehicle-warmup/vehicle:courier/LOD/Mesh [veh-interior-flat-worn-shaped-trimhigh]

Worst main-thread task: 228676.6 ms at t=109.7 s. By src/ owner:
- 199560.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 10.2 ms (anonymous) @ src/interiors/runtime/material.ts:32
- 6.8 ms direct @ src/characters/render/skinLighting.ts:54
- 5.7 ms direct @ src/characters/render/hairLighting.ts:32
- 4.5 ms (anonymous) @ src/vehicles/gen/materials.ts:92
- 3.4 ms (no src/ frame) getNodeType @ node_modules/three/build/three.tsl.js:1567
- 3.4 ms (no src/ frame) getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 2.3 ms vertexBufferCount @ src/render/vertexBuffers.ts:19

All long tasks (> 50 ms), CPU samples by src/ owner:
- 230417.5 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 362.1 ms (no src/ frame) getProgramParameter @ (native)
- 271.3 ms taubin @ src/characters/build/garments.ts:49
- 261.1 ms splitAtPlanes @ src/vehicles/gen/builder.ts:467
- 249.7 ms fitMhSteps @ src/characters/build/garmentFit.ts:246
- 196.4 ms (no src/ frame) texSubImage2D @ (native)
- 193 ms evaluate @ src/characters/body/BodyModel.ts:103
- 148.7 ms splitForInstancing @ src/vehicles/traffic.ts:21
- 145.3 ms weldNormals @ src/vehicles/gen/builder.ts:233
- 139.6 ms make @ src/vehicles/gen/builder.ts:386
- 132.8 ms build @ src/vehicles/gen/builder.ts:183
- 132.8 ms assemble @ src/characters/build/assemble.ts:49

by leaf:
- 162134.8 ms getProgramParameter @ (native)
- 11722.3 ms build @ node_modules/three/build/three.tsl.js:1851
- 3321 ms texSubImage3D @ (native)
- 2764.9 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 2749 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 1931.8 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 1451.7 ms bufferSubData @ (native)
- 1214.5 ms getNodeType @ node_modules/three/build/three.tsl.js:1567

Long animation frames, script time:
- 272259.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 2612.1 ms (anon) :-1
- 1941.8 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 1330.8 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 1227.2 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 855.1 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 114.6 · sim 8.8 · audio 6.7 · player+physics+gameplay 3.2 · combat bodies+fx+crowd 2.6 · input+ui 1.5 · missions+companions+parked 1.3 · world streaming 0.7 · traffic 0.5 · interiors 0.5

Draw calls p50 893 (max 10699), triangles p50 7.66 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=3.4 s · 2166.6 ms · cpu 423.7 · render submit 387.6, sim 13.5, audio 11.2
- t=28.3 s · 2266.6 ms · cpu 421 · render submit 398.1, sim 6.8, audio 5.5
- t=15.7 s · 2383.3 ms · cpu 417.9 · render submit 394.6, sim 10, audio 5.4
- t=21.8 s · 2066.6 ms · cpu 341.2 · render submit 320, sim 10.3, audio 4.1
- t=9.4 s · 1966.6 ms · cpu 308.1 · render submit 289.3, sim 5.7, audio 4.3

Worst main-thread task: 917.8 ms at t=29.9 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1826.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 36.3 ms walk @ src/sim/peds.ts:928
- 34.1 ms cavitySteps @ src/vehicles/gen/cavity.ts:34
- 26.1 ms pump @ src/vehicles/gen/cavity.ts:160
- 20.4 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 19.3 ms filter @ src/audio/synth/live.ts:37
- 18.2 ms promote @ src/audio/core/voices.ts:228
- 13.6 ms step @ src/sim/index.ts:244
- 11.4 ms stepPeds @ src/sim/peds.ts:800
- 10.2 ms dispose @ src/audio/synth/live.ts:44
- 10.2 ms gain @ src/audio/synth/live.ts:36
- 7.9 ms sampleAt @ src/sim/geom.ts:22

by leaf:
- 193 ms bufferSubData @ (native)
- 160 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 138.5 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 102.2 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 86.3 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 78.3 ms updateNode @ node_modules/three/build/three.webgpu.js:16571
- 59 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366
- 47.7 ms addUniformUpdateRange @ node_modules/three/build/three.webgpu.js:26875

Long animation frames, script time:
- 2872.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 128.2 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 99.8 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]

## walk

Loop sections (mean ms/frame): render submit 122.1 · sim 11.1 · audio 9.1 · player+physics+gameplay 4.8 · combat bodies+fx+crowd 2.7 · input+ui 2.4 · missions+companions+parked 0.9 · traffic 0.6 · interiors 0.6 · atmosphere+env 0.4

Draw calls p50 1020 (max 10736), triangles p50 7.66 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=9.5 s · 2099.9 ms · cpu 476.4 · render submit 416.7, sim 24.7, player+physics+gameplay 14.5
- t=22.1 s · 2033.2 ms · cpu 460.3 · render submit 422.2, sim 13.8, audio 12.7
- t=28.6 s · 2083.2 ms · cpu 445 · render submit 407.1, audio 17.6, sim 9.3
- t=15.6 s · 2016.5 ms · cpu 404.7 · render submit 376.3, player+physics+gameplay 8.8, sim 6.5
- t=3.2 s · 1883.3 ms · cpu 370.4 · render submit 329.9, sim 11.8, audio 10

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3.2 ms ×1 Scene/groundItems/item:flower_stand.a_dozen_roses/contactShadow [MeshBasicNodeMaterial]

Worst main-thread task: 680.7 ms at t=29.9 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1998.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 36.3 ms promote @ src/audio/core/voices.ts:228
- 32.9 ms filter @ src/audio/synth/live.ts:37
- 32.9 ms walk @ src/sim/peds.ts:928
- 20.4 ms stepPeds @ src/sim/peds.ts:800
- 20.4 ms gain @ src/audio/synth/live.ts:36
- 18.2 ms activeMs @ src/audio/world/recBlend.ts:19
- 13.6 ms step @ src/sim/index.ts:244
- 11.4 ms worklet @ src/audio/synth/live.ts:41
- 10.2 ms sampleAt @ src/sim/geom.ts:22
- 9.1 ms (anonymous) @ src/main.ts:1717
- 7.9 ms stepVehicles @ src/sim/traffic.ts:1040

by leaf:
- 217.9 ms bufferSubData @ (native)
- 194.1 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 128.3 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 111.2 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 89.7 ms draw @ node_modules/three/build/three.webgpu.js:36607
- 85.1 ms updateNode @ node_modules/three/build/three.webgpu.js:16571
- 52.2 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366
- 46.5 ms addUniformUpdateRange @ node_modules/three/build/three.webgpu.js:26875

Long animation frames, script time:
- 3472.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 116.4 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 200.1 · sim 19.9 · player+physics+gameplay 14.6 · audio 12.1 · interiors 5.4 · input+ui 4.8 · combat bodies+fx+crowd 2.8 · missions+companions+parked 1.1 · traffic 0.9 · world streaming 0.6

Draw calls p50 507 (max 531), triangles p50 3.52 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=7.5 s · 3166.5 ms · cpu 1245.5 · render submit 735.9, sim 192.6, player+physics+gameplay 172.8
- t=3.4 s · 1933.3 ms · cpu 1080.8 · render submit 1006.2, audio 24.2, combat bodies+fx+crowd 17.2
- t=15.9 s · 2083.3 ms · cpu 747.1 · render submit 668.8, audio 37.1, player+physics+gameplay 13.5
- t=10.3 s · 1733.3 ms · cpu 443.7 · render submit 416, audio 8.6, sim 7.3
- t=19.9 s · 1583.3 ms · cpu 388.8 · render submit 363.7, sim 7.2, player+physics+gameplay 6.6
- t=24.2 s · 1516.6 ms · cpu 361.5 · render submit 338.9, audio 8.6, sim 4.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 499.6 ms ×2 interiors/interior_interior.mad_telegraph/cell_interior.mad_telegraph/Group/Group/Mesh [CashRegister#_glass]
- 48.4 ms ×1 interiors/interior_interior.mad_telegraph/cell_interior.mad_telegraph/Group/Group/Mesh [CashRegister#]
- 21.6 ms ×2 interiors/interior_b3665/cell_floor0/Group/Group/Mesh [fern#|volume]

Worst main-thread task: 1250.2 ms at t=4.5 s. By src/ owner:
- 560.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 7.9 ms promote @ src/audio/core/voices.ts:228
- 6.8 ms compact @ src/physics/Physics.ts:103
- 6.8 ms vert @ src/physics/Physics.ts:36
- 4.5 ms update @ src/ui/hud/ContextPrompt.ts:48
- 4.5 ms compactPieces @ src/physics/Physics.ts:29
- 3.4 ms walk @ src/sim/peds.ts:928
- 2.3 ms fixedUpdate @ src/player/PlayerController.ts:75

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2977.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 32.9 ms cavitySteps @ src/vehicles/gen/cavity.ts:34
- 29.5 ms promote @ src/audio/core/voices.ts:228
- 29.5 ms filter @ src/audio/synth/live.ts:37
- 21.6 ms update @ src/physics/Physics.ts:92
- 20.4 ms walk @ src/sim/peds.ts:928
- 20.4 ms project @ src/main.ts:1175
- 19.3 ms stepPeds @ src/sim/peds.ts:800
- 15.9 ms step @ src/sim/index.ts:244
- 14.8 ms fixedUpdate @ src/player/PlayerController.ts:75
- 13.6 ms gain @ src/audio/synth/live.ts:36
- 13.6 ms pump @ src/vehicles/gen/cavity.ts:160

by leaf:
- 417.7 ms getProgramParameter @ (native)
- 325.7 ms bufferSubData @ (native)
- 190.7 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 127.1 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 118 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 94.2 ms updateNode @ node_modules/three/build/three.webgpu.js:16571
- 71.5 ms bindBufferBase @ (native)
- 65.8 ms draw @ node_modules/three/build/three.webgpu.js:36607

Long animation frames, script time:
- 5551.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 97.1 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 52.1 ms (anon) @ src/characters/heads/rocketbox.ts:142 [resolve-promise]
- 40.7 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 38.2 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 19.2 ms (anon) @ src/world/World.ts:146 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 123.9 · player+physics+gameplay 31.6 · sim 22.1 · missions+companions+parked 12.6 · audio 9.6 · combat bodies+fx+crowd 5.2 · atmosphere+env 3.8 · input+ui 2.8 · interiors 2.6 · world streaming 1.8

Draw calls p50 521 (max 10650), triangles p50 3.65 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=25.2 s · 2233.3 ms · cpu 826 · render submit 367.2, player+physics+gameplay 238.8, sim 112.7
- t=3.2 s · 2383.3 ms · cpu 657.3 · render submit 294, missions+companions+parked 215.5, sim 44.5
- t=19.3 s · 1950 ms · cpu 503 · render submit 455.7, sim 16.4, player+physics+gameplay 13.5
- t=13.8 s · 2166.6 ms · cpu 465.5 · render submit 420.2, player+physics+gameplay 16.5, combat bodies+fx+crowd 7.7
- t=7.3 s · 1749.9 ms · cpu 355.9 · render submit 315.6, player+physics+gameplay 26.3, sim 4.4
- t=9.0 s · 1699.9 ms · cpu 348 · render submit 171.2, sim 78.1, player+physics+gameplay 71.5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 9 ms ×1 interiors/interior_b1385u4/cell_shop/Group/Group/Mesh [fern#|volume]

Worst main-thread task: 857.2 ms at t=28.1 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2216.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 85.1 ms (anonymous) @ src/physics/Physics.ts:184
- 36.3 ms walk @ src/sim/peds.ts:928
- 35.2 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 35.2 ms packVertexBuffersSteps @ src/characters/render/meshes.ts:65
- 31.8 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 29.5 ms filter @ src/audio/synth/live.ts:37
- 25 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 23.8 ms update @ src/physics/Physics.ts:92
- 21.6 ms pullSpotOnAPath @ src/sim/traffic.ts:1006
- 18.2 ms scalpHairMeshSteps @ src/characters/heads/scalpHair.ts:36
- 17 ms draw @ src/vehicles/traffic.ts:267

by leaf:
- 202 ms bufferSubData @ (native)
- 144.1 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 121.4 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 89.7 ms updateNode @ node_modules/three/build/three.webgpu.js:16571
- 86.3 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 78.3 ms addUniformUpdateRange @ node_modules/three/build/three.webgpu.js:26875
- 78.3 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 71.5 ms draw @ node_modules/three/build/three.webgpu.js:36607

Long animation frames, script time:
- 4525.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 545.9 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 205.6 ms (anon) @ src/world/World.ts:146 [event-listener]
- 55.1 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 31.8 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 7.6 ms (anon) :-1

## car-enter

Loop sections (mean ms/frame): render submit 662.5 · player+physics+gameplay 19.6 · sim 19.5 · audio 14 · combat bodies+fx+crowd 13.7 · interiors 3.6 · world streaming 2.4 · input+ui 2.3 · missions+companions+parked 2 · traffic 0.6

Draw calls p50 691 (max 1026), triangles p50 3.76 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=15.6 s · 3983.2 ms · cpu 3249.7 · render submit 3180.1, player+physics+gameplay 22.2, combat bodies+fx+crowd 21.7
- t=21.4 s · 4449.9 ms · cpu 2980.1 · render submit 2940.9, player+physics+gameplay 19.3, sim 7.5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 37.9 ms ×1 Scene/crowd/character:ped:1017079074/SkinnedMesh [MeshSSSNodeMaterial]
- 20.2 ms ×1 interiors/interior_b4914u22/cell_shop/Group/Group/Mesh [fern#|volume]
- 17.9 ms ×1 interiors/interior_b4914u23/cell_back/Group/Group/Mesh [fern#|volume]
- 6.1 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:1017079074/SkinnedMesh [MeshSSSNodeMaterial]

Worst main-thread task: 3256.4 ms at t=11.8 s. By src/ owner:
- 2191.7 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.4 ms (anonymous) @ src/physics/Physics.ts:184
- 3.4 ms fixed @ src/engine/Driving.ts:193
- 3.4 ms update @ src/vehicles/Vehicle.ts:1005
- 3.4 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 2.3 ms vert @ src/physics/Physics.ts:36
- 2.3 ms update @ src/physics/Physics.ts:92
- 2.3 ms sampleContacts @ src/vehicles/physics.ts:338

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2835.2 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 95.3 ms (anonymous) @ src/physics/Physics.ts:184
- 43.1 ms hash3 @ src/vehicles/gen/morphs.ts:8
- 31.8 ms damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 21.6 ms filter @ src/audio/synth/live.ts:37
- 15.9 ms promote @ src/audio/core/voices.ts:228
- 14.8 ms walk @ src/sim/peds.ts:928
- 13.6 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 12.5 ms update @ src/physics/Physics.ts:92
- 12.5 ms gain @ src/audio/synth/live.ts:36
- 12.5 ms vertexTriangles @ src/vehicles/gen/builder.ts:529
- 10.2 ms step @ src/sim/index.ts:244

by leaf:
- 481.2 ms build @ node_modules/three/build/three.tsl.js:1851
- 112.4 ms getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 80.6 ms removeChain @ node_modules/three/build/three.webgpu.js:13405
- 79.5 ms analyze @ node_modules/three/build/three.tsl.js:1729
- 73.8 ms getProgramParameter @ (native)
- 72.6 ms wasm-function[96] @ 00bc1dde
- 71.5 ms _getChildren @ node_modules/three/build/three.tsl.js:1356
- 64.7 ms bufferSubData @ (native)

Long animation frames, script time:
- 5098 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 199.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 36.1 ms (anon) @ src/audio/core/mixer.ts:52 [event-listener]
- 32.4 ms (anon) :-1
- 17.5 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 8.3 ms (anon) @ src/audio/assets/bank.ts:70 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 152.5 · player+physics+gameplay 17.4 · sim 9.8 · audio 9.6 · input+ui 2.1 · combat bodies+fx+crowd 1.8 · interiors 1.3 · missions+companions+parked 1 · traffic 0.6 · atmosphere+env 0.5

Draw calls p50 727 (max 10844), triangles p50 3.87 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=15.3 s · 2399.9 ms · cpu 714.7 · render submit 679.2, player+physics+gameplay 12.2, sim 10.4
- t=27.4 s · 2199.9 ms · cpu 581.9 · render submit 555.6, audio 8, player+physics+gameplay 7.3
- t=33.1 s · 2083.3 ms · cpu 469.1 · render submit 407.9, player+physics+gameplay 35.7, audio 11.3
- t=8.8 s · 2300 ms · cpu 451.5 · render submit 402.3, sim 22, player+physics+gameplay 15
- t=5.0 s · 2166.6 ms · cpu 420.3 · render submit 278.2, player+physics+gameplay 69.5, sim 29.6
- t=21.4 s · 2016.7 ms · cpu 383.1 · render submit 355.8, audio 9.9, sim 6.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 8.4 ms ×1 Scene/interiors/interior_interior.mad_telegraph/cell_interior.mad_telegraph/props_notepads [office_notepads|volume]
- 5.5 ms ×1 Scene/vehicle-traffic/Mesh [veh-anon-map-tr-po-add]

Worst main-thread task: 834.4 ms at t=34.5 s. By src/ owner:

All long tasks (> 50 ms), CPU samples by src/ owner:
- 2550.3 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 65.8 ms (anonymous) @ src/physics/Physics.ts:184
- 39.7 ms update @ src/physics/Physics.ts:92
- 32.9 ms promote @ src/audio/core/voices.ts:228
- 28.4 ms walk @ src/sim/peds.ts:928
- 20.4 ms step @ src/vehicles/physics.ts:143
- 19.3 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 19.3 ms worklet @ src/audio/synth/live.ts:41
- 14.8 ms filter @ src/audio/synth/live.ts:37
- 14.8 ms vert @ src/physics/Physics.ts:36
- 12.5 ms gain @ src/audio/synth/live.ts:36
- 12.5 ms stepPeds @ src/sim/peds.ts:800

by leaf:
- 298.5 ms bufferSubData @ (native)
- 231.5 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 141.9 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 123.7 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 114.6 ms addUniformUpdateRange @ node_modules/three/build/three.webgpu.js:26875
- 82.9 ms updateNode @ node_modules/three/build/three.webgpu.js:16571
- 69.2 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366
- 63.6 ms bindBufferBase @ (native)

Long animation frames, script time:
- 7637.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 125 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 55.7 ms (anon) @ src/vehicles/assets.ts:208 [event-listener]
- 43.9 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 21.2 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]

## crowd

Loop sections (mean ms/frame): render submit 110.7 · player+physics+gameplay 13.8 · sim 7.4 · audio 6.3 · input+ui 1.4 · combat bodies+fx+crowd 1 · missions+companions+parked 0.9 · interiors 0.6 · atmosphere+env 0.4 · world streaming 0.4

Draw calls p50 709 (max 10822), triangles p50 3.98 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=9.8 s · 2266.6 ms · cpu 379 · render submit 343.5, sim 13.4, player+physics+gameplay 9.3
- t=3.2 s · 1883.3 ms · cpu 376.3 · render submit 345, player+physics+gameplay 19.7, audio 3.9
- t=15.7 s · 2066.6 ms · cpu 324.7 · render submit 300, player+physics+gameplay 9, audio 6.2
- t=27.4 s · 2033.1 ms · cpu 324.6 · render submit 303.1, player+physics+gameplay 8.8, sim 4.6
- t=21.3 s · 1949.9 ms · cpu 322.9 · render submit 277.4, sim 19.4, player+physics+gameplay 16.7

Worst main-thread task: 382 ms at t=7.6 s. By src/ owner:
- 295.1 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 3.4 ms (anonymous) @ src/physics/Physics.ts:184
- 3.4 ms walk @ src/sim/peds.ts:928
- 2.3 ms upload @ src/main.ts:1619
- 1.1 ms update @ src/ui/hud/GameHud.ts:189
- 1.1 ms (anonymous) @ src/main.ts:1517
- 1.1 ms step @ src/vehicles/physics.ts:143
- 1.1 ms update @ src/physics/Physics.ts:92

All long tasks (> 50 ms), CPU samples by src/ owner:
- 1886.4 ms r.renderObject @ src/render/vertexBuffers.ts:68
- 122.6 ms (anonymous) @ src/physics/Physics.ts:184
- 31.8 ms update @ src/physics/Physics.ts:92
- 25 ms walk @ src/sim/peds.ts:928
- 19.3 ms filter @ src/audio/synth/live.ts:37
- 14.8 ms promote @ src/audio/core/voices.ts:228
- 13.6 ms setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 12.5 ms step @ src/vehicles/physics.ts:143
- 11.4 ms step @ src/sim/index.ts:244
- 9.1 ms gain @ src/audio/synth/live.ts:36
- 9.1 ms draw @ src/vehicles/traffic.ts:267
- 6.8 ms worklet @ src/audio/synth/live.ts:41

by leaf:
- 191.8 ms _renderObjectDirect @ node_modules/three/build/three.webgpu.js:26288
- 183.9 ms bufferSubData @ (native)
- 126 ms get value @ node_modules/three/build/three.webgpu.js:11364
- 107.8 ms _update @ node_modules/three/build/three.webgpu.js:8906
- 107.8 ms wasm-function[96] @ 00bc1dde
- 103.3 ms updateNode @ node_modules/three/build/three.webgpu.js:16571
- 59 ms (anonymous) @ node_modules/three/build/three.tsl.js:5366
- 57.9 ms draw @ node_modules/three/build/three.webgpu.js:36607

Long animation frames, script time:
- 2399.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 37.6 ms (anon) :-1
- 27.5 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 9.9 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]

