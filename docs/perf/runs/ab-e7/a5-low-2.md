# Perf run a5b2c0c8 · low · webgl2

2026-12-17T03:07:40.008Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 18.3 | 89 | 40.9 / 1310.7 / 2146.7 / **2146.7** | 7 | 28 / 3285 | 108 / 4238.5 | 0 / 0 / 0 | 87.21→318.59 (404.72) | 16.7 / 3299.8 |
| intro | 111.1 | 284 | 12.3 / 52.2 / 1051.8 / **14885.2** | 23 | 288 / 18254 | 137 / 21035.9 | 0 / 0 / 0 | 392.72→266.6 (466.4) | 250 / 18799.3 |
| dialogue | 22.3 | 81 | 15.8 / 24.4 / 44.5 / **78.7** | 1 | 80 / 336 | 0 / 0 | 0 / 0 / 0 | 272.69→274.71 (287.49) | 283.3 / 350 |
| walk | 21.7 | 79 | 17.8 / 27.7 / 40.2 / **42.9** | 0 | 80 / 309 | 1 / 3 | 0 / 0 / 0 | 249.53→322.2 (322.2) | 283.3 / 316.7 |
| diner | 15.8 | 67 | 18.6 / 34.1 / 47.1 / **59** | 1 | 67 / 298 | 0 / 0 | 0 / 0 / 0 | 310.89→333.99 (359.12) | 233.4 / 316.8 |
| corwin | 13.6 | 54 | 19.3 / 46.4 / 71.5 / **253.8** | 3 | 54 / 475 | 0 / 0 | 0 / 0 / 0 | 381.78→378.37 (524.77) | 250 / 483.3 |
| car-enter | 10.3 | 38 | 22.1 / 42.8 / 106.2 / **106.2** | 1 | 38 / 382 | 0 / 0 | 0 / 0 / 0 | 418.75→424.44 (464.94) | 266.7 / 383.3 |
| drive | 23.7 | 101 | 16 / 21.1 / 26.4 / **41.5** | 0 | 100 / 266 | 0 / 0 | 0 / 0 / 0 | 437.38→381.24 (471.92) | 233.4 / 266.7 |
| crowd | 20.3 | 77 | 16.1 / 19.6 / 22.9 / **29.2** | 0 | 78 / 291 | 0 / 0 | 0 / 0 / 0 | 387.66→413.83 (413.83) | 266.7 / 300 |

## boot

Loop sections (mean ms/frame): render submit 304.7 · traffic 42.7 · player+physics+gameplay 15.4 · sim 4.3 · missions+companions+parked 2.8 · atmosphere+env 1 · audio 0.6 · input+ui 0.5 · world streaming 0.4 · traffic: car lights 0.2

Draw calls p50 128 (max 254), triangles p50 1.55 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=7.2 s · 2183.2 ms · cpu 2146.7 · render submit 2127.9, player+physics+gameplay 15.7, input+ui 2.5
- t=5.0 s · 3299.8 ms · cpu 1310.7 · render submit 1202.3, player+physics+gameplay 100.4, atmosphere+env 6.2
- t=18.4 s · 2283.3 ms · cpu 1173.9 · traffic 809.8, render submit 294.7, missions+companions+parked 41.8
- t=9.5 s · 2316.6 ms · cpu 1054.4 · render submit 1014.3, player+physics+gameplay 39, input+ui 0.5
- t=14.5 s · 1499.9 ms · cpu 561 · render submit 552.3, player+physics+gameplay 7.4, world streaming 0.8
- t=13.0 s · 966.6 ms · cpu 286.1 · render submit 273.1, player+physics+gameplay 10, atmosphere+env 2.7
- t=16.1 s · 416.6 ms · cpu 156.8 · sim 74.7, render submit 61.1, missions+companions+parked 11.1

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1317.2 ms ×1 Scene/world/chunk#_-1/Group/plugs [MeshStandardNodeMaterial]
- 598.9 ms ×1 Scene/world/chunk#_-1/Group/ground [MeshStandardNodeMaterial]
- 527.3 ms ×21 Scene/warmup/Mesh [MeshStandardNodeMaterial]
- 109.5 ms ×4 Scene/warmup/Mesh [MeshBasicNodeMaterial]
- 87.6 ms ×1 Scene/vehicle-traffic/Mesh [veh-shared-traffic-shadow]
- 81 ms ×1 Scene/world/exteriors_wu186/ext_slate [MeshStandardNodeMaterial]
- 71.2 ms ×1 Scene/world/exteriors_b1107/ext_shopglass [MeshStandardNodeMaterial]
- 70.1 ms ×1 Scene/world/exteriors_wu186/ext_brick [MeshStandardNodeMaterial]
- 68.9 ms ×1 Scene/world/exteriors_b1107/ext_iron [MeshStandardNodeMaterial]
- 68.3 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]

Long animation frames, script time:
- 5961.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 278.5 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 126.4 ms (anon) @ src/main.ts:192 [resolve-promise]
- 80.7 ms (anon) http://localhost:39877/assets/main-6gMpFJzp.js:0
- 55.6 ms (anon) @ src/world/World.ts:152 [event-listener]
- 54.2 ms (anon) @ src/world/StreetFurniture.ts:123 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 91.6 · player+physics+gameplay 1.5 · audio 1 · combat bodies+fx+crowd 0.8 · atmosphere+env 0.7 · sim 0.7 · input+ui 0.5 · traffic 0.4 · interiors 0.4 · missions+companions+parked 0.4

Draw calls p50 276 (max 917), triangles p50 1.68 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=33.5 s · 18799.3 ms · cpu 14885.2 · render submit 14875, sim 3.1, audio 2.9
- t=46.1 s · 7332.9 ms · cpu 5509.4 · render submit 5499.1, audio 2.8, player+physics+gameplay 2.5
- t=38.7 s · 3233.3 ms · cpu 1630.2 · render submit 1604.9, sim 17.9, audio 3.9
- t=48.5 s · 2383.4 ms · cpu 1051.8 · render submit 1030.1, combat bodies+fx+crowd 14, sim 2.4
- t=34.9 s · 766.6 ms · cpu 206.4 · render submit 198.2, audio 2.4, sim 1.7
- t=2.8 s · 433.4 ms · cpu 151.8 · render submit 80.6, player+physics+gameplay 30, traffic 23.2
- t=35.5 s · 616.7 ms · cpu 146.2 · render submit 134.2, audio 3.7, sim 2.8
- t=51.8 s · 433.4 ms · cpu 75.7 · render submit 51.4, audio 12.8, traffic 2.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 4736.8 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 3786.2 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 1856.8 ms ×1 Scene/world/exteriors_f200/ext_limestone_smooth [MeshStandardNodeMaterial]
- 1288.2 ms ×1 Scene/world/terrainBase/Mesh [MeshStandardNodeMaterial]
- 1198.4 ms ×1 Scene/warmup/vehicle-warmup/vehicle-ground/contact-shadow [veh-shared-shadow]
- 702.8 ms ×1 Scene/warmup/vehicle-warmup/vehicle:butterfly/LOD/Mesh [veh-paint-met-worn-shaped-cab-see-trimlow]
- 691.7 ms ×1 Scene/character:char.teddy_arce:74/SkinnedMesh [MeshSSSNodeMaterial]
- 676.3 ms ×1 vehicle-warmup/vehicle:butterfly/LOD/Group/Group/veh-morph [veh-shut-flat-worn-shaped-cab-see-trimlow]
- 639.6 ms ×1 warmup/vehicle-warmup/vehicle:bancroft_patrol/LOD/Group/Mesh [veh-shared-beacon]
- 609.9 ms ×1 warmup/vehicle-warmup/vehicle:hauler/LOD/Group/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimlow]

Long animation frames, script time:
- 25689.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 539.5 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 511.7 ms (anon) :-1
- 261.4 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 103.4 ms (anon) @ src/vehicles/gen/decals.ts:22 [resolve-promise]
- 98 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 8.4 · sim 3 · player+physics+gameplay 1.7 · input+ui 1 · combat bodies+fx+crowd 0.9 · audio 0.9 · traffic 0.8 · missions+companions+parked 0.4 · atmosphere+env 0.3 · interiors 0.3

Draw calls p50 316 (max 332), triangles p50 1.80 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=2.6 s · 350 ms · cpu 78.7 · traffic 45.7, render submit 11.6, sim 11.4

Node-material setup() calls in play (node graphs rebuilt after the first frame): 3
- ×3 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Long animation frames, script time:
- 134.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 9.7 · player+physics+gameplay 2.5 · sim 2.4 · audio 1.5 · input+ui 1.4 · combat bodies+fx+crowd 0.9 · missions+companions+parked 0.4 · atmosphere+env 0.3 · traffic 0.3 · interiors 0.3

Draw calls p50 426 (max 441), triangles p50 1.85 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 2
- ×1 Scene/groundItems/item:flower_stand.bunch_of_daisies/contactShadow [MeshBasicNodeMaterial]
- ×1 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3 ms ×1 Scene/groundItems/item:flower_stand.bunch_of_daisies/contactShadow [MeshBasicNodeMaterial]

## diner

Loop sections (mean ms/frame): render submit 11 · sim 2.1 · player+physics+gameplay 2 · input+ui 1.8 · audio 1.4 · combat bodies+fx+crowd 0.7 · interiors 0.4 · missions+companions+parked 0.4 · traffic 0.3 · atmosphere+env 0.2

Draw calls p50 445 (max 495), triangles p50 1.75 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.8 s · 316.8 ms · cpu 59 · render submit 40.5, input+ui 6.9, player+physics+gameplay 6.1

Node-material setup() calls in play (node graphs rebuilt after the first frame): 2
- ×2 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Long animation frames, script time:
- 106.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 16.8 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 11.6 · player+physics+gameplay 5.3 · missions+companions+parked 3.6 · sim 2.3 · input+ui 1.6 · audio 1.3 · interiors 0.5 · combat bodies+fx+crowd 0.5 · world streaming 0.3 · traffic 0.3

Draw calls p50 390 (max 420), triangles p50 1.79 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.7 s · 483.3 ms · cpu 253.8 · missions+companions+parked 157.5, render submit 47.3, sim 13.1
- t=1.5 s · 316.7 ms · cpu 71.5 · render submit 26.2, player+physics+gameplay 18.4, sim 10.8
- t=1.9 s · 366.6 ms · cpu 61.6 · player+physics+gameplay 28, render submit 23, sim 3.2

Node-material setup() calls in play (node graphs rebuilt after the first frame): 5
- ×5 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Long animation frames, script time:
- 513.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 34.6 ms (anon) @ src/world/World.ts:152 [event-listener]
- 11.1 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]
- 9.4 ms (anon) @ src/vehicles/assets.ts:211 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 11.7 · player+physics+gameplay 5.8 · sim 1.9 · input+ui 1.7 · audio 1.4 · combat bodies+fx+crowd 0.9 · interiors 0.8 · missions+companions+parked 0.5 · atmosphere+env 0.3 · world streaming 0.3

Draw calls p50 368 (max 448), triangles p50 1.73 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.6 s · 383.3 ms · cpu 106.2 · render submit 33.5, player+physics+gameplay 18.4, interiors 16.2

Long animation frames, script time:
- 210.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 29.3 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]
- 12.9 ms (anon) @ src/world/World.ts:152 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 8.9 · player+physics+gameplay 2.5 · sim 1.5 · input+ui 1.2 · audio 0.8 · interiors 0.4 · missions+companions+parked 0.3 · combat bodies+fx+crowd 0.3 · atmosphere+env 0.2 · traffic 0.2

Draw calls p50 417 (max 475), triangles p50 1.83 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 1
- ×1 Scene/hero-stage/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimlow]

Long animation frames, script time:
- 20.8 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]
- 17.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## crowd

Loop sections (mean ms/frame): render submit 9.7 · player+physics+gameplay 2 · sim 1.6 · input+ui 0.8 · audio 0.8 · combat bodies+fx+crowd 0.4 · interiors 0.3 · missions+companions+parked 0.3 · atmosphere+env 0.2 · traffic 0.2

Draw calls p50 424 (max 452), triangles p50 1.89 M

