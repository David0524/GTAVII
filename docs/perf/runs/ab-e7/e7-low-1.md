# Perf run a5b2c0c8+e7ba1263+da019982 · low · webgl2

2026-12-17T00:47:38.397Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 17.4 | 87 | 47.5 / 1320.4 / 2072.4 / **2072.4** | 6 | 29 / 3344 | 106 / 3917.3 | 0 / 0 / 0 | 84.99→326.34 (365.41) | 16.7 / 3383.2 |
| intro | 106.7 | 273 | 12 / 44.2 / 1036.4 / **13040.8** | 19 | 275 / 16224 | 138 / 18990.4 | 0 / 0 / 0 | 324.67→273.01 (492.25) | 266.7 / 16999.2 |
| dialogue | 22.4 | 79 | 16.2 / 23.3 / 27.9 / **30.7** | 0 | 79 / 330 | 0 / 0 | 0 / 0 / 0 | 279.45→254.36 (293) | 283.3 / 333.4 |
| walk | 21.8 | 71 | 22.2 / 60.6 / 69.6 / **72.8** | 2 | 72 / 381 | 1 / 2.6 | 0 / 0 / 0 | 263.09→307.95 (323.17) | 300.1 / 383.3 |
| diner | 16 | 58 | 25.1 / 41.8 / 46 / **60.6** | 0 | 57 / 355 | 0 / 0 | 0 / 0 / 0 | 313.28→308.81 (350.14) | 283.3 / 350 |
| corwin | 13.9 | 50 | 24.1 / 73.5 / 158.1 / **158.1** | 3 | 51 / 430 | 0 / 0 | 0 / 0 / 0 | 355.26→437.59 (459.43) | 266.7 / 433.3 |
| car-enter | 11.4 | 36 | 26.9 / 63.3 / 68.6 / **68.6** | 0 | 35 / 421 | 1 / 14.3 | 0 / 0 / 0 | 447.73→458.34 (497.87) | 316.8 / 433.3 |
| drive | 24.5 | 85 | 21.8 / 38.1 / 48.3 / **90.1** | 1 | 85 / 400 | 0 / 0 | 0 / 0 / 0 | 481.54→450.21 (508.24) | 283.4 / 400 |
| crowd | 20.5 | 68 | 26.2 / 50.2 / 105 / **112** | 2 | 68 / 392 | 0 / 0 | 0 / 0 / 0 | 458.78→540.15 (557.18) | 300 / 399.9 |

## boot

Loop sections (mean ms/frame): render submit 268.1 · player+physics+gameplay 16.8 · sim 4.9 · missions+companions+parked 1.8 · atmosphere+env 1.4 · world streaming 0.6 · input+ui 0.5 · traffic 0.2 · combat bodies+fx+crowd 0.1 · traffic: car lights 0.1

Draw calls p50 130 (max 147), triangles p50 1.55 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=7.2 s · 2116.5 ms · cpu 2072.4 · render submit 2016.7, player+physics+gameplay 52, input+ui 3.2
- t=5.1 s · 3383.2 ms · cpu 1320.4 · render submit 1226.8, player+physics+gameplay 77.5, atmosphere+env 12.6
- t=9.4 s · 2166.6 ms · cpu 910.7 · render submit 863.5, player+physics+gameplay 46.4, atmosphere+env 0.4
- t=14.0 s · 1466.6 ms · cpu 519.3 · render submit 500.1, player+physics+gameplay 17.6, atmosphere+env 1.4
- t=16.9 s · 1316.6 ms · cpu 250 · render submit 209.8, missions+companions+parked 23, sim 6.8
- t=12.5 s · 883.3 ms · cpu 246.8 · render submit 239.9, player+physics+gameplay 6.4, input+ui 0.3

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1270.2 ms ×1 Scene/world/chunk#_-1/Group/plugs [MeshStandardNodeMaterial]
- 556.7 ms ×1 Scene/world/chunk#_-1/Group/ground [MeshStandardNodeMaterial]
- 465.8 ms ×21 Scene/warmup/Mesh [MeshStandardNodeMaterial]
- 86.9 ms ×1 Scene/vehicle-traffic/traffic-paint [MeshStandardNodeMaterial]
- 77.6 ms ×4 Scene/warmup/Mesh [MeshBasicNodeMaterial]
- 74.2 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 61.5 ms ×1 Scene/world/exteriors_wu186/ext_brick_soot [MeshStandardNodeMaterial]
- 59.3 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 53.7 ms ×1 Scene/world/exteriors_b1107/ext_limestone [MeshStandardNodeMaterial]
- 51.5 ms ×1 Scene/world/exteriors_wu186/ext_slate [MeshStandardNodeMaterial]

Long animation frames, script time:
- 5849.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 277 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 133.6 ms (anon) @ src/main.ts:192 [resolve-promise]
- 99.5 ms (anon) @ src/vehicles/gen/decals.ts:22 [resolve-promise]
- 84.9 ms (anon) http://localhost:42133/assets/main-pod9-hnp.js:0
- 76.4 ms (anon) @ src/world/World.ts:152 [event-listener]

## intro

Loop sections (mean ms/frame): render submit 87 · player+physics+gameplay 1.4 · audio 0.9 · traffic 0.8 · combat bodies+fx+crowd 0.7 · atmosphere+env 0.6 · sim 0.6 · missions+companions+parked 0.6 · interiors 0.5 · input+ui 0.4

Draw calls p50 276 (max 911), triangles p50 1.67 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=30.0 s · 16999.2 ms · cpu 13040.8 · render submit 13031.3, audio 2.7, sim 2.4
- t=41.7 s · 7049.8 ms · cpu 5531.2 · render submit 5509.3, interiors 12.3, sim 4.8
- t=34.6 s · 2799.8 ms · cpu 1367.9 · render submit 1352.6, sim 5.1, traffic 4.2
- t=44.0 s · 2333.2 ms · cpu 1036.4 · render submit 1024.6, sim 5.2, player+physics+gameplay 1.5
- t=1.9 s · 583.2 ms · cpu 212.7 · render submit 92.4, traffic 84.8, missions+companions+parked 20.2
- t=31.3 s · 700 ms · cpu 210.5 · render submit 198.9, audio 5, sim 3
- t=31.8 s · 566.7 ms · cpu 128.9 · render submit 119.9, sim 2.7, audio 2
- t=1.3 s · 466.7 ms · cpu 120.8 · render submit 69.2, traffic 19.2, missions+companions+parked 17.5

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 3954.1 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 3344.8 ms ×1 Scene/parks/Group/Mesh [MeshStandardNodeMaterial]
- 1683.7 ms ×1 Scene/world/exteriors_f200/ext_limestone_smooth [MeshStandardNodeMaterial]
- 1154.3 ms ×1 Scene/world/terrainBase/Mesh [MeshStandardNodeMaterial]
- 954.5 ms ×1 Scene/warmup/vehicle-warmup/vehicle-ground/contact-shadow [veh-shared-shadow]
- 703.4 ms ×1 Scene/warmup/vehicle-warmup/vehicle:butterfly/LOD/Mesh [veh-paint-met-worn-shaped-cab-see-trimlow]
- 645 ms ×1 Scene/character:char.teddy_arce:74/SkinnedMesh [MeshSSSNodeMaterial]
- 623.6 ms ×1 warmup/vehicle-warmup/vehicle:bancroft_patrol/LOD/Group/Mesh [veh-shared-beacon]
- 621.3 ms ×1 warmup/vehicle-warmup/vehicle:courier/LOD/Group/veh-morph [veh-chrome-flat-worn-shaped-cab-see-trimlow]
- 605.5 ms ×1 Scene/warmup/vehicle-warmup/vehicle:butterfly/LOD/Mesh [veh-vinyl-flat-worn-shaped-cab-see-trimlow]

Long animation frames, script time:
- 22327.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 685.3 ms (anon) :-1
- 512.4 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 258 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 80.7 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]
- 72.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]

## dialogue

Loop sections (mean ms/frame): render submit 8.1 · sim 2.9 · player+physics+gameplay 1.5 · input+ui 1.1 · combat bodies+fx+crowd 0.9 · audio 0.9 · missions+companions+parked 0.5 · traffic 0.3 · interiors 0.3 · atmosphere+env 0.2

Draw calls p50 318 (max 322), triangles p50 1.80 M

Long animation frames, script time:
- 55.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 12.6 · player+physics+gameplay 4.1 · sim 3 · input+ui 1.8 · audio 1.6 · combat bodies+fx+crowd 1 · missions+companions+parked 0.6 · interiors 0.5 · traffic 0.3 · atmosphere+env 0.2

Draw calls p50 463 (max 478), triangles p50 1.86 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=8.7 s · 350.1 ms · cpu 72.8 · render submit 34.8, player+physics+gameplay 16, audio 9.2
- t=4.6 s · 366.6 ms · cpu 69.6 · player+physics+gameplay 37.6, render submit 14.5, sim 13

Node-material setup() calls in play (node graphs rebuilt after the first frame): 1
- ×1 Scene/groundItems/item:flower_stand.a_dozen_roses/contactShadow [MeshBasicNodeMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2.6 ms ×1 Scene/groundItems/item:flower_stand.a_dozen_roses/contactShadow [MeshBasicNodeMaterial]

Long animation frames, script time:
- 318 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 15 · input+ui 2.6 · player+physics+gameplay 2.5 · sim 2.5 · audio 1.6 · combat bodies+fx+crowd 0.9 · interiors 0.8 · missions+companions+parked 0.7 · traffic 0.6 · atmosphere+env 0.4

Draw calls p50 489 (max 575), triangles p50 1.80 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 3
- ×2 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- ×1 Scene/interiors/interior_interior.mad_telegraph/art_interior.mad_telegraph:art:sign# [MeshBasicNodeMaterial]

Long animation frames, script time:
- 219.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 17.3 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]
- 8.9 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 14.6 · player+physics+gameplay 7 · sim 2.6 · missions+companions+parked 1.8 · audio 1.6 · input+ui 1.4 · interiors 0.9 · combat bodies+fx+crowd 0.7 · atmosphere+env 0.3 · world streaming 0.3

Draw calls p50 406 (max 432), triangles p50 1.81 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.7 s · 433.2 ms · cpu 158.1 · render submit 75.1, missions+companions+parked 33.5, interiors 11.6
- t=1.7 s · 383.3 ms · cpu 113.2 · player+physics+gameplay 60.2, render submit 31.9, sim 13.2
- t=2.1 s · 433.3 ms · cpu 73.5 · render submit 31.1, audio 18.2, missions+companions+parked 9.8

Node-material setup() calls in play (node graphs rebuilt after the first frame): 4
- ×4 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Long animation frames, script time:
- 530.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 44.3 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]
- 12.1 ms (anon) @ src/world/World.ts:152 [event-listener]
- 7.7 ms (anon) @ src/vehicles/assets.ts:211 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 13.9 · player+physics+gameplay 6.7 · sim 2.7 · input+ui 1.5 · audio 1.2 · combat bodies+fx+crowd 1.1 · interiors 0.8 · atmosphere+env 0.7 · world streaming 0.5 · missions+companions+parked 0.5

Draw calls p50 425 (max 452), triangles p50 1.88 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 3
- ×2 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- ×1 Scene/vehicle:homestead/LOD/Mesh [veh-wood-flat-worn-shaped-cab-see-trimlow]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 14.3 ms ×1 Scene/vehicle:homestead/LOD/Mesh [veh-wood-flat-worn-shaped-cab-see-trimlow]

Long animation frames, script time:
- 398.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 31.8 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]
- 11.3 ms (anon) @ src/vehicles/assets.ts:211 [event-listener]
- 6.2 ms (anon) @ src/world/World.ts:152 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 11.5 · player+physics+gameplay 4.1 · sim 2.8 · input+ui 1.7 · audio 1.5 · missions+companions+parked 0.8 · combat bodies+fx+crowd 0.7 · traffic 0.6 · interiors 0.5 · atmosphere+env 0.2

Draw calls p50 365 (max 428), triangles p50 1.86 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=16.3 s · 400 ms · cpu 90.1 · player+physics+gameplay 44.8, render submit 33.8, sim 4.9

Node-material setup() calls in play (node graphs rebuilt after the first frame): 2
- ×1 Scene/hero-stage/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimlow]
- ×1 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Long animation frames, script time:
- 141.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## crowd

Loop sections (mean ms/frame): render submit 14.4 · player+physics+gameplay 6.1 · sim 2.7 · input+ui 2 · audio 1.8 · combat bodies+fx+crowd 1.1 · missions+companions+parked 0.9 · interiors 0.5 · traffic 0.4 · world streaming 0.3

Draw calls p50 390 (max 514), triangles p50 1.82 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=1.4 s · 333.3 ms · cpu 112 · render submit 53.6, player+physics+gameplay 28.6, input+ui 16.3
- t=0.8 s · 399.9 ms · cpu 105 · sim 29.4, render submit 22.7, audio 16.3

Node-material setup() calls in play (node graphs rebuilt after the first frame): 1
- ×1 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Long animation frames, script time:
- 493.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 39.1 ms (anon) @ src/world/World.ts:152 [event-listener]
- 19.2 ms (anon) :-1

