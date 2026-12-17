# Perf run a5b2c0c8 · low · webgl2

2026-12-17T00:54:15.835Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 17.3 | 80 | 44.1 / 1210.3 / 1733.3 / **1733.3** | 6 | 26 / 3071 | 104 / 3575.4 | 0 / 0 / 0 | 81.52→348.21 (348.21) | 16.7 / 3066.6 |
| intro | 111.3 | 271 | 12.3 / 48.8 / 1054.7 / **15288.6** | 17 | 274 / 18658 | 137 / 21423.8 | 0 / 0 / 0 | 441.66→245.25 (554.32) | 266.7 / 19366 |
| dialogue | 22.6 | 80 | 16.4 / 22.1 / 25.9 / **29** | 0 | 79 / 302 | 0 / 0 | 0 / 0 / 0 | 246.43→260.49 (260.49) | 283.3 / 316.7 |
| walk | 21.8 | 73 | 20.3 / 34.3 / 52 / **67.9** | 1 | 74 / 354 | 1 / 2.7 | 0 / 0 / 0 | 259.72→278.58 (289.45) | 300 / 350.1 |
| diner | 15.9 | 58 | 26.4 / 48.1 / 68.2 / **73.1** | 0 | 58 / 338 | 0 / 0 | 0 / 0 / 0 | 285.41→311.51 (315.46) | 283.3 / 366.7 |
| corwin | 13.8 | 46 | 20.7 / 126.9 / 338.2 / **338.2** | 6 | 45 / 574 | 0 / 0 | 0 / 0 / 0 | 316.37→429.4 (455.29) | 283.3 / 583.4 |
| car-enter | 11.1 | 36 | 23.4 / 54.7 / 62.4 / **62.4** | 0 | 36 / 376 | 0 / 0 | 0 / 0 / 0 | 434.96→528.39 (529.18) | 316.6 / 400 |
| drive | 24.4 | 87 | 21.3 / 32.8 / 37.1 / **37.1** | 0 | 87 / 320 | 0 / 0 | 0 / 0 / 0 | 535.02→379.77 (593.73) | 283.3 / 333.2 |
| crowd | 20.4 | 71 | 21.3 / 46.3 / 49.7 / **80.2** | 1 | 71 / 366 | 1 / 7.8 | 0 / 0 / 0 | 360.56→513.39 (513.39) | 300 / 400 |

## boot

Loop sections (mean ms/frame): render submit 268.3 · traffic 37.1 · player+physics+gameplay 14.1 · sim 4.6 · missions+companions+parked 2.6 · atmosphere+env 1.5 · input+ui 0.8 · world streaming 0.2 · traffic: car lights 0.2 · combat bodies+fx+crowd 0.1

Draw calls p50 159 (max 259), triangles p50 1.57 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=6.4 s · 1766.6 ms · cpu 1733.3 · render submit 1710.7, player+physics+gameplay 13.2, input+ui 8
- t=4.6 s · 3066.6 ms · cpu 1210.3 · render submit 1140.4, player+physics+gameplay 62.5, atmosphere+env 5.6
- t=16.8 s · 2299.9 ms · cpu 1163.5 · traffic 704, render submit 339.5, sim 62.4
- t=8.6 s · 2183.3 ms · cpu 925.6 · render submit 856.7, player+physics+gameplay 68, input+ui 0.4
- t=13.4 s · 1466.6 ms · cpu 518.1 · render submit 511.6, player+physics+gameplay 4.9, atmosphere+env 1.4
- t=11.9 s · 883.2 ms · cpu 243.5 · render submit 236.9, player+physics+gameplay 6.3, input+ui 0.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1137.6 ms ×1 Scene/world/chunk#_-1/Group/plugs [MeshStandardNodeMaterial]
- 450 ms ×1 Scene/world/chunk#_-1/Group/ground [MeshStandardNodeMaterial]
- 444.4 ms ×21 Scene/warmup/Mesh [MeshStandardNodeMaterial]
- 81.3 ms ×3 Scene/signalHeads/signalLens [MeshBasicNodeMaterial]
- 72.5 ms ×4 Scene/warmup/Mesh [MeshBasicNodeMaterial]
- 61.7 ms ×1 Scene/vehicle-traffic/Mesh [veh-shared-traffic-shadow]
- 61.6 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 58.3 ms ×1 Scene/world/exteriors_wu186/ext_terracotta [MeshStandardNodeMaterial]
- 53.6 ms ×1 Scene/world/exteriors_b1107/ext_glass [MeshStandardNodeMaterial]
- 53.1 ms ×1 Scene/world/exteriors_b1107/ext_iron [MeshStandardNodeMaterial]

Long animation frames, script time:
- 6286.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 257.4 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 135.6 ms (anon) @ src/vehicles/gen/decals.ts:22 [resolve-promise]
- 134.4 ms (anon) @ src/main.ts:192 [resolve-promise]
- 78.4 ms (anon) http://localhost:35245/assets/main-6gMpFJzp.js:0
- 74.6 ms (anon) @ src/world/World.ts:152 [event-listener]

## intro

Loop sections (mean ms/frame): render submit 96.8 · player+physics+gameplay 1.5 · audio 1 · combat bodies+fx+crowd 0.7 · input+ui 0.6 · atmosphere+env 0.6 · sim 0.6 · traffic 0.5 · missions+companions+parked 0.5 · interiors 0.4

Draw calls p50 276 (max 919), triangles p50 1.67 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=33.5 s · 19366 ms · cpu 15288.6 · render submit 15277.2, audio 3.1, sim 2.5
- t=46.0 s · 7416.4 ms · cpu 5624.8 · render submit 5614.1, sim 3.9, audio 2
- t=38.6 s · 3099.8 ms · cpu 1539.6 · render submit 1529.4, audio 4.2, sim 2.6
- t=48.6 s · 2633.2 ms · cpu 1054.7 · render submit 1045.9, sim 2.5, audio 2.1
- t=34.9 s · 783.3 ms · cpu 227.7 · render submit 219.2, audio 2.6, sim 2.3
- t=35.5 s · 616.7 ms · cpu 148.9 · render submit 140.6, sim 2.4, audio 1.9
- t=1.7 s · 400 ms · cpu 98.4 · render submit 50.5, player+physics+gameplay 18.5, sim 13
- t=82.4 s · 366.6 ms · cpu 76.5 · player+physics+gameplay 62.1, render submit 10.6, atmosphere+env 0.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 4781.3 ms ×1 Scene/streetFurniture/signPoles [MeshStandardMaterial]
- 4060.3 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 1877.7 ms ×1 Scene/world/exteriors_f200/ext_limestone_smooth [MeshStandardNodeMaterial]
- 1300.3 ms ×1 Scene/world/terrainBase/Mesh [MeshStandardNodeMaterial]
- 1065.4 ms ×1 Scene/warmup/vehicle-warmup/vehicle-ground/contact-shadow [veh-shared-shadow]
- 743.3 ms ×1 Scene/character:char.teddy_arce:74/SkinnedMesh [MeshSSSNodeMaterial]
- 724.4 ms ×1 Scene/warmup/vehicle-warmup/vehicle:butterfly/LOD/Mesh [veh-paint-met-worn-shaped-cab-see-trimlow]
- 712.3 ms ×1 warmup/vehicle-warmup/vehicle:bancroft_patrol/LOD/Group/Mesh [veh-shared-beacon]
- 650.6 ms ×1 vehicle-warmup/vehicle:butterfly/LOD/Group/Group/veh-morph [veh-shut-flat-worn-shaped-cab-see-trimlow]
- 639 ms ×1 warmup/vehicle-warmup/vehicle:hauler/LOD/Group/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimlow]

Long animation frames, script time:
- 24766.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 671.7 ms (anon) :-1
- 570.6 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 204.6 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 95.4 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]
- 81.9 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]

## dialogue

Loop sections (mean ms/frame): render submit 8.1 · sim 2.9 · player+physics+gameplay 1.5 · audio 1.1 · combat bodies+fx+crowd 1 · input+ui 0.9 · missions+companions+parked 0.4 · atmosphere+env 0.3 · traffic 0.3 · interiors 0.3

Draw calls p50 316 (max 334), triangles p50 1.78 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 3
- ×3 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Long animation frames, script time:
- 101.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 10.4 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]

## walk

Loop sections (mean ms/frame): render submit 10.8 · player+physics+gameplay 3.2 · sim 2.7 · input+ui 1.8 · audio 1.3 · combat bodies+fx+crowd 0.9 · missions+companions+parked 0.4 · atmosphere+env 0.3 · traffic 0.3 · interiors 0.3

Draw calls p50 426 (max 443), triangles p50 1.84 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=3.9 s · 350.1 ms · cpu 67.9 · player+physics+gameplay 43.1, render submit 14.2, sim 5.3

Node-material setup() calls in play (node graphs rebuilt after the first frame): 1
- ×1 Scene/groundItems/item:flower_stand.bunch_of_daisies/contactShadow [MeshBasicNodeMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2.7 ms ×1 Scene/groundItems/item:flower_stand.bunch_of_daisies/contactShadow [MeshBasicNodeMaterial]

Long animation frames, script time:
- 120.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 15.4 · sim 3.4 · input+ui 2.4 · player+physics+gameplay 2.4 · audio 1.9 · combat bodies+fx+crowd 1.2 · interiors 0.7 · missions+companions+parked 0.6 · atmosphere+env 0.4 · traffic 0.4

Draw calls p50 449 (max 528), triangles p50 1.77 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 3
- ×2 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- ×1 Scene/interiors/interior_interior.mad_telegraph/art_interior.mad_telegraph:art:sign# [MeshBasicNodeMaterial]

Long animation frames, script time:
- 240 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 19.9 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 14.2 · player+physics+gameplay 8.7 · missions+companions+parked 5.5 · sim 2.5 · audio 2.5 · input+ui 1.6 · interiors 0.9 · combat bodies+fx+crowd 0.8 · atmosphere+env 0.4 · world streaming 0.3

Draw calls p50 371 (max 527), triangles p50 1.79 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.9 s · 583.4 ms · cpu 338.2 · missions+companions+parked 217.2, render submit 71.6, sim 15.3
- t=1.8 s · 499.9 ms · cpu 130.5 · player+physics+gameplay 66.3, render submit 37.4, audio 14.3
- t=3.1 s · 466.6 ms · cpu 126.9 · player+physics+gameplay 60.9, render submit 35, audio 17.5
- t=3.9 s · 449.9 ms · cpu 91.2 · render submit 48.3, audio 20.5, player+physics+gameplay 7.8
- t=2.7 s · 483.3 ms · cpu 74.8 · render submit 32.4, player+physics+gameplay 16.2, sim 14.1
- t=2.2 s · 416.7 ms · cpu 70.5 · input+ui 25.6, render submit 14.2, player+physics+gameplay 13.2

Node-material setup() calls in play (node graphs rebuilt after the first frame): 4
- ×4 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Long animation frames, script time:
- 891.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 106.1 ms (anon) @ src/world/World.ts:152 [event-listener]
- 21.9 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]
- 8.9 ms (anon) @ src/vehicles/assets.ts:211 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 11.7 · player+physics+gameplay 6.9 · sim 2.7 · audio 2 · input+ui 1.3 · combat bodies+fx+crowd 0.8 · missions+companions+parked 0.5 · world streaming 0.4 · atmosphere+env 0.3 · traffic 0.3

Draw calls p50 393 (max 422), triangles p50 1.86 M

Long animation frames, script time:
- 311.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 29.1 ms (anon) @ src/world/World.ts:152 [event-listener]
- 22.6 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 11.3 · player+physics+gameplay 3.2 · sim 2 · audio 1.7 · input+ui 1.4 · combat bodies+fx+crowd 0.6 · interiors 0.5 · missions+companions+parked 0.5 · atmosphere+env 0.3 · traffic 0.3

Draw calls p50 421 (max 504), triangles p50 1.88 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 2
- ×1 Scene/hero-stage/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimlow]
- ×1 Scene/interiors/interior_interior.mad_telegraph/art_interior.mad_telegraph:art:sign# [MeshBasicNodeMaterial]

## crowd

Loop sections (mean ms/frame): render submit 11.8 · player+physics+gameplay 5 · sim 2.2 · input+ui 1.3 · audio 1.2 · combat bodies+fx+crowd 1.1 · missions+companions+parked 0.7 · interiors 0.5 · world streaming 0.3 · traffic 0.3

Draw calls p50 400 (max 521), triangles p50 1.82 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.6 s · 300 ms · cpu 80.2 · render submit 28.9, interiors 11.1, missions+companions+parked 10.1

Node-material setup() calls in play (node graphs rebuilt after the first frame): 2
- ×1 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- ×1 Scene/vehicle:homestead/LOD/Mesh [veh-wood-flat-worn-shaped-cab-see-trimlow]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 7.8 ms ×1 Scene/vehicle:homestead/LOD/Mesh [veh-wood-flat-worn-shaped-cab-see-trimlow]

Long animation frames, script time:
- 325.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 24.6 ms (anon) @ src/world/World.ts:152 [event-listener]

