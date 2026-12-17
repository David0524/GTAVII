# Perf run a5b2c0c8+e7ba1263+da019982 · low · webgl2

2026-12-17T03:01:00.599Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 22.8 | 383 | 43.8 / 1270 / 2028.1 / **2028.1** | 6 | 34 / 3308 | 106 / 3975 | 0 / 0 / 0 | 3.04→272.09 (334.15) | 16.7 / 3316.5 |
| intro | 110.9 | 276 | 13.8 / 53.2 / 1153.3 / **13622.6** | 22 | 278 / 16972 | 137 / 20057.6 | 0 / 0 / 0 | 304.77→278.02 (501.91) | 266.6 / 17632.7 |
| dialogue | 22.6 | 84 | 17.1 / 20.9 / 26.6 / **29.2** | 0 | 85 / 298 | 0 / 0 | 0 / 0 / 0 | 263.54→293.55 (293.82) | 266.7 / 300 |
| walk | 21.5 | 77 | 20.2 / 37.8 / 50.4 / **50.6** | 0 | 77 / 306 | 1 / 2.8 | 0 / 0 / 0 | 300.49→305.49 (305.49) | 283.3 / 316.7 |
| diner | 15.3 | 66 | 15.6 / 29.6 / 44.5 / **194.5** | 1 | 65 / 395 | 0 / 0 | 0 / 0 / 0 | 294.21→306.8 (323.41) | 233.3 / 400 |
| corwin | 13.7 | 55 | 17 / 58.9 / 102 / **137.5** | 4 | 55 / 354 | 0 / 0 | 0 / 0 / 0 | 312.4→427.91 (452.02) | 249.9 / 366.7 |
| car-enter | 10.5 | 37 | 23.5 / 47 / 64.6 / **64.6** | 0 | 37 / 339 | 0 / 0 | 0 / 0 / 0 | 434.23→439.26 (496.53) | 283.4 / 366.6 |
| drive | 23.9 | 103 | 15 / 22.5 / 30.6 / **38.2** | 0 | 103 / 274 | 0 / 0 | 0 / 0 / 0 | 464.15→396.96 (492.43) | 233.4 / 283.3 |
| crowd | 20.2 | 95 | 12 / 16.8 / 20.6 / **23.4** | 0 | 95 / 237 | 0 / 0 | 0 / 0 / 0 | 408.57→404.38 (417.97) | 216.7 / 250 |

## boot

Loop sections (mean ms/frame): render submit 307.2 · player+physics+gameplay 15.4 · sim 6.5 · atmosphere+env 2 · input+ui 0.8 · world streaming 0.8 · missions+companions+parked 0.6 · combat bodies+fx+crowd 0.1 · traffic 0 · interiors 0

Draw calls p50 130 (max 147), triangles p50 1.55 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=15.4 s · 2083.3 ms · cpu 2028.1 · render submit 2009.2, player+physics+gameplay 14.8, world streaming 2
- t=13.3 s · 3316.5 ms · cpu 1270 · render submit 1166.7, player+physics+gameplay 80.6, world streaming 10.8
- t=17.6 s · 2266.5 ms · cpu 982.3 · render submit 937.3, player+physics+gameplay 39.3, input+ui 5
- t=22.5 s · 1550 ms · cpu 549.2 · render submit 542.3, player+physics+gameplay 5.1, atmosphere+env 1.4
- t=20.9 s · 916.6 ms · cpu 244.4 · render submit 239, player+physics+gameplay 5, input+ui 0.2
- t=24.2 s · 683.3 ms · cpu 181.8 · sim 110.9, render submit 52, missions+companions+parked 9.4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1180.4 ms ×1 Scene/world/chunk#_-1/Group/plugs [MeshStandardNodeMaterial]
- 579.9 ms ×1 Scene/world/chunk#_-1/Group/ground [MeshStandardNodeMaterial]
- 498.1 ms ×21 Scene/warmup/Mesh [MeshStandardNodeMaterial]
- 86.1 ms ×1 Scene/vehicle-traffic/traffic-paint [MeshStandardNodeMaterial]
- 71.2 ms ×4 Scene/warmup/Mesh [MeshBasicNodeMaterial]
- 70.9 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 68.6 ms ×1 Scene/world/exteriors_wu186/ext_brick_soot [MeshStandardNodeMaterial]
- 65.1 ms ×1 Scene/world/exteriors_b1107/ext_shopglass [MeshStandardNodeMaterial]
- 61.6 ms ×1 Scene/world/exteriors_wu186/ext_slate [MeshStandardNodeMaterial]
- 60.4 ms ×1 Scene/world/exteriors_wu186/ext_brick [MeshStandardNodeMaterial]

Long animation frames, script time:
- 5582.8 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 796.7 ms (anon) @ src/main.ts:192 [resolve-promise]
- 392.7 ms (anon) @ node_modules/three/build/three.core.js:45715 [resolve-promise]
- 346.2 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 332.1 ms (anon) @ src/world/StreetFurniture.ts:123 [resolve-promise]
- 170.6 ms (anon) @ src/audio/index.ts:191 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 93.1 · player+physics+gameplay 1.5 · audio 1.1 · traffic 0.8 · missions+companions+parked 0.8 · atmosphere+env 0.7 · combat bodies+fx+crowd 0.7 · sim 0.6 · input+ui 0.5 · interiors 0.4

Draw calls p50 276 (max 915), triangles p50 1.68 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=32.6 s · 17632.7 ms · cpu 13622.6 · render submit 13614.9, sim 3, combat bodies+fx+crowd 1.4
- t=46.2 s · 8249.6 ms · cpu 5861.6 · render submit 5852.9, sim 2.2, audio 2.2
- t=37.9 s · 3166.5 ms · cpu 1598.9 · render submit 1581.8, traffic 6.1, audio 5.2
- t=48.8 s · 2599.9 ms · cpu 1153.3 · render submit 1142.4, sim 3.4, audio 2.9
- t=3.0 s · 683.4 ms · cpu 255.1 · render submit 152.5, traffic 52.9, missions+companions+parked 32.2
- t=-0.0 s · 2766.6 ms · cpu 245.9 · render submit 198.2, missions+companions+parked 23, player+physics+gameplay 8.1
- t=34.1 s · 816.7 ms · cpu 240.2 · render submit 217.4, audio 13.8, sim 5.5
- t=34.8 s · 700 ms · cpu 160.5 · render submit 148.5, audio 4.9, sim 2.4

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 4376.3 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 3164.4 ms ×2 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 1869.8 ms ×1 Scene/world/exteriors_f200/ext_limestone_smooth [MeshStandardNodeMaterial]
- 1207.7 ms ×1 Scene/world/terrainBase/Mesh [MeshStandardNodeMaterial]
- 1129.1 ms ×1 Scene/warmup/vehicle-warmup/vehicle-ground/contact-shadow [veh-shared-shadow]
- 704.5 ms ×1 Scene/warmup/vehicle-warmup/vehicle:butterfly/LOD/Mesh [veh-paint-met-worn-shaped-cab-see-trimlow]
- 696.5 ms ×1 Scene/character:char.teddy_arce:74/SkinnedMesh [MeshSSSNodeMaterial]
- 690 ms ×1 warmup/vehicle-warmup/vehicle:bancroft_patrol/LOD/Group/Mesh [veh-shared-beacon]
- 689.9 ms ×1 Scene/warmup/vehicle-warmup/vehicle:butterfly/LOD/Mesh [veh-vinyl-flat-worn-shaped-cab-see-trimlow]
- 688.4 ms ×1 warmup/vehicle-warmup/vehicle:courier/LOD/Group/veh-morph [veh-chrome-flat-worn-shaped-cab-see-trimlow]

Long animation frames, script time:
- 24367.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1227.2 ms (anon) @ src/vehicles/gen/decals.ts:22 [resolve-promise]
- 618.8 ms (anon) :-1
- 524.7 ms (anon) @ src/characters/anim/AnimLibrary.ts:48 [resolve-promise]
- 278.2 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 270.6 ms (anon) @ src/save/IdbSaveStore.ts:20 [event-listener]

## dialogue

Loop sections (mean ms/frame): render submit 8.5 · sim 2.9 · player+physics+gameplay 1.5 · audio 1.1 · input+ui 0.9 · combat bodies+fx+crowd 0.9 · missions+companions+parked 0.4 · traffic 0.3 · interiors 0.3 · atmosphere+env 0.2

Draw calls p50 318 (max 336), triangles p50 1.80 M

Long animation frames, script time:
- 49.9 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## walk

Loop sections (mean ms/frame): render submit 10.9 · sim 2.9 · player+physics+gameplay 2.7 · input+ui 1.6 · audio 1.3 · combat bodies+fx+crowd 1 · missions+companions+parked 0.5 · traffic 0.4 · interiors 0.4 · atmosphere+env 0.2

Draw calls p50 429 (max 445), triangles p50 1.84 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 4
- ×3 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]
- ×1 Scene/groundItems/item:flower_stand.carnation/contactShadow [MeshBasicNodeMaterial]

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 2.8 ms ×1 Scene/groundItems/item:flower_stand.carnation/contactShadow [MeshBasicNodeMaterial]

Long animation frames, script time:
- 101.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]

## diner

Loop sections (mean ms/frame): render submit 8.9 · audio 3.5 · sim 2 · player+physics+gameplay 1.8 · input+ui 1.6 · combat bodies+fx+crowd 0.6 · missions+companions+parked 0.5 · interiors 0.4 · atmosphere+env 0.2 · traffic 0.2

Draw calls p50 448 (max 489), triangles p50 1.75 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=5.6 s · 400 ms · cpu 194.5 · audio 170.7, render submit 9.2, input+ui 7.8

Node-material setup() calls in play (node graphs rebuilt after the first frame): 1
- ×1 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Long animation frames, script time:
- 275.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 24.4 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]
- 5.1 ms (anon) @ src/world/World.ts:152 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 10.4 · player+physics+gameplay 6.1 · sim 2.1 · missions+companions+parked 1.4 · audio 1.4 · input+ui 1.3 · combat bodies+fx+crowd 0.7 · interiors 0.5 · atmosphere+env 0.4 · world streaming 0.2

Draw calls p50 375 (max 489), triangles p50 1.79 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=0.6 s · 350 ms · cpu 137.5 · render submit 51.5, missions+companions+parked 39.4, player+physics+gameplay 10.4
- t=1.5 s · 366.7 ms · cpu 102 · player+physics+gameplay 52.5, render submit 23.6, input+ui 8.9
- t=2.2 s · 349.9 ms · cpu 61.8 · render submit 22.2, player+physics+gameplay 13.5, input+ui 12.9
- t=1.8 s · 333.3 ms · cpu 58.9 · player+physics+gameplay 35.2, render submit 12.6, audio 3.1

Node-material setup() calls in play (node graphs rebuilt after the first frame): 4
- ×4 Scene/vehicle-traffic/Mesh [MeshBasicNodeMaterial]

Long animation frames, script time:
- 616.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 42.3 ms (anon) @ src/world/World.ts:152 [event-listener]
- 24.3 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]
- 7.8 ms (anon) @ src/vehicles/assets.ts:211 [event-listener]

## car-enter

Loop sections (mean ms/frame): render submit 13.7 · player+physics+gameplay 5.7 · sim 2.3 · input+ui 1.7 · audio 1.5 · combat bodies+fx+crowd 0.7 · interiors 0.5 · missions+companions+parked 0.5 · traffic 0.4 · world streaming 0.3

Draw calls p50 462 (max 594), triangles p50 1.84 M

Long animation frames, script time:
- 315.5 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 47.2 ms (anon) @ src/interiors/runtime/Interiors.ts:106 [event-listener]
- 6.4 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:299 [event-listener]
- 6.1 ms (anon) @ src/world/World.ts:152 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 8.7 · player+physics+gameplay 2.4 · sim 1.4 · audio 0.9 · input+ui 0.6 · interiors 0.5 · missions+companions+parked 0.4 · combat bodies+fx+crowd 0.3 · atmosphere+env 0.2 · traffic 0.2

Draw calls p50 341 (max 386), triangles p50 1.78 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 2
- ×1 Scene/hero-stage/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimlow]
- ×1 Scene/interiors/interior_b3549u1/art_b3549u1:art:menu# [MeshBasicNodeMaterial]

## crowd

Loop sections (mean ms/frame): render submit 6.6 · player+physics+gameplay 2.2 · sim 1.2 · audio 0.6 · input+ui 0.5 · interiors 0.3 · missions+companions+parked 0.3 · atmosphere+env 0.2 · traffic 0.2 · combat bodies+fx+crowd 0.2

Draw calls p50 261 (max 325), triangles p50 1.57 M

Node-material setup() calls in play (node graphs rebuilt after the first frame): 1
- ×1 Scene/vehicle-smoke/Sprite [SpriteNodeMaterial]

