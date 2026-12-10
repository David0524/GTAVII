# Perf run 09932958 · high · webgl2

2026-12-10T15:43:33.684Z · seed 1974 · SwiftShader (relative numbers only)

| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |
|---|---|---|---|---|---|---|---|---|---|
| boot | 30.3 | 72 | 42.5 / 1652.8 / 2966.6 / **2966.6** | 5 | 41 / 3429 | 48 / 4008.4 | 0 / 0 / 0 | 111.03→600.98 (643.95) | 50.1 / 3449.9 |
| intro | 371.4 | 319 | 35.8 / 104.4 / 4272.2 / **17560.5** | 15 | 337 / 24071 | 110 / 33769.2 | 0 / 0 / 0 | 612.58→541.2 (937.57) | 1016.6 / 25315.7 |
| dialogue | 27.5 | 25 | 40.9 / 77.7 / 148 / **148** | 1 | 25 / 1482 | 2 / 37.8 | 0 / 0 / 0 | 549.53→562.21 (567.69) | 1133.2 / 1499.9 |
| walk | 25.6 | 27 | 43.3 / 88.6 / 194.5 / **194.5** | 1 | 27 / 1590 | 3 / 43 | 0 / 0 / 0 | 566.09→620.1 (620.1) | 1033.2 / 1600 |
| diner | 19 | 27 | 37.7 / 177.4 / 549.1 / **549.1** | 5 | 27 / 1970 | 5 / 283.8 | 0 / 0 / 0 | 611→637.97 (709.98) | 649.9 / 2033.2 |
| corwin | 18.6 | 24 | 44.7 / 136.5 / 462.3 / **462.3** | 2 | 26 / 1441 | 0 / 0 | 0 / 0 / 0 | 645.41→835.95 (861.57) | 766.6 / 1449.9 |
| car-enter | 54.9 | 13 | 66.7 / 10538.8 / 26250.6 / **26250.6** | 3 | 13 / 31925 | 54 / 34014.8 | 0 / 0 / 0 | 846.38→737.88 (970.05) | 866.6 / 32032 |
| drive | 31.2 | 32 | 46.9 / 148.5 / 196.4 / **196.4** | 3 | 33 / 1365 | 2 / 17.5 | 0 / 0 / 0 | 676.34→769.48 (769.48) | 999.9 / 1866.6 |
| crowd | 27.1 | 29 | 44.8 / 87.8 / 126.2 / **126.2** | 0 | 28 / 1272 | 3 / 42.2 | 0 / 0 / 0 | 765.05→811.13 (811.82) | 950 / 1266.6 |

## boot

Loop sections (mean ms/frame): render submit 193.6 · player+physics+gameplay 19.4 · sim 10.9 · audio 4.4 · input+ui 1.4 · atmosphere+env 1 · missions+companions+parked 0.8 · world streaming 0.6 · interiors 0.3 · combat bodies+fx+crowd 0.2

Draw calls p50 166 (max 173), triangles p50 2.59 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=8.1 s · 3033.2 ms · cpu 2966.6 · render submit 2902.3, player+physics+gameplay 60.9, input+ui 2.7
- t=5.0 s · 3449.9 ms · cpu 1652.8 · render submit 1522.6, player+physics+gameplay 120.5, atmosphere+env 6.7
- t=10.3 s · 2199.9 ms · cpu 731.4 · render submit 627.7, player+physics+gameplay 102.8, input+ui 0.3
- t=22.2 s · 899.9 ms · cpu 266.1 · render submit 106.8, sim 103.9, audio 24.7
- t=13.1 s · 1583.3 ms · cpu 180 · render submit 97.6, player+physics+gameplay 60.4, input+ui 20.7

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 1403.7 ms ×1 Scene/world/chunk_-1_-1/Group/plugs [MeshStandardNodeMaterial]
- 815.1 ms ×1 Scene/world/chunk##/Group/spill [MeshBasicNodeMaterial]
- 503.8 ms ×1 Shadow Map [ ID: 95 ]/world/chunk#_-1/Group/props [MeshStandardNodeMaterial]
- 294.9 ms ×1 Scene/world/chunk_-1_-1/Group/buildings [MeshStandardNodeMaterial]
- 184.9 ms ×3 Scene/parks/Mesh [MeshStandardNodeMaterial]
- 147.4 ms ×1 Scene/streetFurniture/osmSignals/signalPoles [MeshStandardMaterial]
- 105.6 ms ×3 Scene/streetFurniture/osmSignals/Mesh [MeshBasicNodeMaterial]
- 47.6 ms ×2 Shadow Map [ ID: 95 ]/parks/Mesh [MeshStandardNodeMaterial]
- 45.3 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 42 ms ×1 Scene/parks/Mesh [MeshStandardMaterial]

Long animation frames, script time:
- 6701.1 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 231.8 ms (anon) @ src/world/World.ts:146 [event-listener]
- 159.7 ms (anon) @ src/main.ts:174 [resolve-promise]
- 147.6 ms (anon) @ src/world/Storefronts.ts:37 [resolve-promise]
- 122.9 ms (anon) @ src/audio/index.ts:183 [resolve-promise]
- 109.9 ms (anon) @ src/characters/body/BodyModel.ts:62 [resolve-promise]

## intro

Loop sections (mean ms/frame): render submit 139.5 · sim 6 · audio 4.4 · traffic 2.3 · player+physics+gameplay 2.2 · combat bodies+fx+crowd 1.8 · traffic: car lights 1.1 · missions+companions+parked 0.8 · atmosphere+env 0.4 · interiors 0.4

Draw calls p50 601 (max 833), triangles p50 4.73 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=112.7 s · 25315.7 ms · cpu 17560.5 · render submit 17534.1, sim 8.4, audio 5.6
- t=64.0 s · 13532.8 ms · cpu 8678 · render submit 8654.2, audio 11.1, sim 5.4
- t=14.9 s · 11399.6 ms · cpu 6907 · render submit 6009.8, traffic 514.8, traffic: car lights 314.5
- t=121.6 s · 7516.4 ms · cpu 4272.2 · render submit 4249.6, sim 8.6, audio 7.6
- t=81.2 s · 3183.1 ms · cpu 300 · render submit 284.5, sim 5.8, audio 4.2
- t=314.0 s · 2066.5 ms · cpu 295.5 · render submit 281.9, traffic 4, world streaming 2.5
- t=370.0 s · 1700 ms · cpu 203.1 · render submit 152.6, input+ui 19.7, sim 12.5
- t=3.5 s · 933.4 ms · cpu 188.5 · render submit 118.4, audio 26.8, sim 24.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 4586.1 ms ×2 Scene/crowd/character:ped:2767723524/hair [MeshPhysicalNodeMaterial]
- 3772.7 ms ×4 Scene/crowd/Mesh [MeshStandardNodeMaterial]
- 3722.6 ms ×1 Scene/signalHeads/signalHousings [MeshStandardMaterial]
- 2836.6 ms ×2 Scene/parks/Group/Mesh [MeshStandardNodeMaterial]
- 1938.7 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:2767723524/hair [MeshPhysicalNodeMaterial]
- 1873 ms ×2 Scene/Mesh [MeshBasicNodeMaterial]
- 1607.8 ms ×2 Scene/world/chunk##/Group/props [MeshStandardNodeMaterial]
- 1433.7 ms ×1 Scene/world/chunk_-4_-3/lod1 [MeshStandardNodeMaterial]
- 1416.6 ms ×1 Scene/world/chunk_-1_-1/Group/ground [MeshStandardNodeMaterial]
- 1344.9 ms ×1 Scene/world/chunk_-4_-4/lod1 [MeshStandardNodeMaterial]

Long animation frames, script time:
- 44666.3 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 1622.2 ms (anon) :-1
- 1527.7 ms _onMessage @ node_modules/three/examples/jsm/utils/WorkerPool.js:81 [event-listener]
- 990.2 ms done @ node_modules/three/build/three.webgpu.js:22331 [user-callback]
- 929 ms onImageLoad @ node_modules/three/build/three.core.js:46178 [event-listener]
- 779.1 ms (anon) @ src/cinematics/content.ts:11 [resolve-promise]

## dialogue

Loop sections (mean ms/frame): render submit 26.3 · sim 7.8 · audio 4.5 · player+physics+gameplay 3.3 · combat bodies+fx+crowd 2.5 · input+ui 1.2 · missions+companions+parked 0.7 · traffic 0.5 · interiors 0.5 · atmosphere+env 0.3

Draw calls p50 548 (max 918), triangles p50 4.48 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=5.7 s · 1499.9 ms · cpu 148 · render submit 123.6, sim 9.3, audio 4.3

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 33.5 ms ×1 Scene/crowd/character:ped:2895353689/SkinnedMesh [MeshSSSNodeMaterial]
- 4.3 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:2895353689/SkinnedMesh [MeshSSSNodeMaterial]

Long animation frames, script time:
- 685.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 19.3 ms (anon) @ src/audio/core/mixer.ts:63 [event-listener]
- 15.2 ms (anon) @ src/characters/heads/rocketbox.ts:142 [resolve-promise]

## walk

Loop sections (mean ms/frame): render submit 27.1 · sim 8 · audio 5.9 · player+physics+gameplay 4.2 · combat bodies+fx+crowd 3 · input+ui 1.6 · missions+companions+parked 0.7 · traffic 0.4 · atmosphere+env 0.3 · interiors 0.3

Draw calls p50 582 (max 1011), triangles p50 4.50 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=10.1 s · 1449.9 ms · cpu 194.5 · render submit 165.9, audio 10.2, sim 7.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 31.4 ms ×1 Scene/crowd/character:ped:250372968/SkinnedMesh [MeshSSSNodeMaterial]
- 8.9 ms ×1 Shadow Map [ ID: 95 ]/crowd/character:ped:250372968/SkinnedMesh [MeshSSSNodeMaterial]
- 2.7 ms ×1 Scene/groundItems/item:flower_stand.carnation/contactShadow [MeshBasicNodeMaterial]

Long animation frames, script time:
- 1059 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 9.5 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]

## diner

Loop sections (mean ms/frame): render submit 46.1 · audio 9.6 · sim 9.1 · player+physics+gameplay 5.7 · combat bodies+fx+crowd 2.6 · input+ui 1.5 · interiors 1.3 · missions+companions+parked 0.7 · traffic 0.4 · atmosphere+env 0.3

Draw calls p50 488 (max 948), triangles p50 3.58 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=4.4 s · 2033.2 ms · cpu 549.1 · render submit 477.1, player+physics+gameplay 25.1, sim 20.8
- t=1.7 s · 766.7 ms · cpu 177.4 · render submit 91.6, audio 29.5, sim 27.2
- t=7.4 s · 783.3 ms · cpu 164.8 · audio 66.6, render submit 58.1, combat bodies+fx+crowd 12.8
- t=8.1 s · 750 ms · cpu 159.7 · render submit 82, audio 27.7, sim 20.8
- t=5.3 s · 850 ms · cpu 150.1 · render submit 102.4, sim 19, player+physics+gameplay 8.8

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 248.9 ms ×2 interiors/interior_interior.mad_telegraph/cell_interior.mad_telegraph/Group/Group/Mesh [CashRegister#_glass]
- 25.7 ms ×1 interiors/interior_interior.mad_telegraph/cell_interior.mad_telegraph/Group/Group/Mesh [CashRegister#]
- 9.2 ms ×2 interiors/interior_b3665/cell_floor0/Group/Group/Mesh [fern#|volume]

Long animation frames, script time:
- 1589.2 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 66.1 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 17.5 ms (anon) @ src/characters/heads/rocketbox.ts:142 [resolve-promise]
- 10.6 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]

## corwin

Loop sections (mean ms/frame): render submit 31.5 · player+physics+gameplay 13.1 · sim 7.3 · audio 6.3 · missions+companions+parked 5 · combat bodies+fx+crowd 2.7 · input+ui 1.2 · interiors 1.1 · world streaming 0.9 · traffic 0.4

Draw calls p50 502 (max 528), triangles p50 3.67 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=2.0 s · 1449.9 ms · cpu 462.3 · render submit 263.3, missions+companions+parked 93.8, sim 33.2
- t=3.7 s · 1016.6 ms · cpu 136.5 · render submit 56.9, player+physics+gameplay 30.2, audio 21.6

Long animation frames, script time:
- 1338.4 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 138.8 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 18.3 ms (anon) @ src/world/World.ts:146 [event-listener]
- 16.4 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 14.9 ms (anon) @ src/characters/heads/rocketbox.ts:142 [resolve-promise]
- 6.2 ms (anon) :-1

## car-enter

Loop sections (mean ms/frame): render submit 2858.6 · player+physics+gameplay 16.8 · sim 9.3 · audio 9 · combat bodies+fx+crowd 2.5 · interiors 1.7 · input+ui 1.5 · world streaming 1.4 · missions+companions+parked 1.4 · atmosphere+env 0.8

Draw calls p50 564 (max 634), triangles p50 3.68 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=41.7 s · 32032 ms · cpu 26250.6 · render submit 26183.5, player+physics+gameplay 27.7, sim 9
- t=54.9 s · 13282.8 ms · cpu 10538.8 · render submit 10471.1, player+physics+gameplay 50, sim 6.5
- t=2.4 s · 1683.3 ms · cpu 246.4 · render submit 146.1, sim 46.1, world streaming 13.9

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 14189.6 ms ×2 Scene/vehicle:hauler/LOD/Group/Group/Mesh [veh-shut-flat-worn-shaped-cab-see-trimhigh]
- 8035.2 ms ×1 Scene/vehicle:hauler/LOD/Group/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimhigh]
- 1562.6 ms ×1 Shadow Map [ ID: 95 ]/vehicle:hauler/LOD/Group/Group/Mesh [veh-chrome-flat-worn-shaped-cab-see-trimhigh]
- 1347.2 ms ×2 Shadow Map [ ID: 95 ]/vehicle:hauler/LOD/Group/Mesh [veh-seat-flat-worn-shaped-cab-see-trimhigh]
- 1101.2 ms ×2 Scene/vehicle:hauler/LOD/Group/Mesh [veh-glassB-flat-worn-shaped-cab-see-trimhigh]
- 979.2 ms ×2 Scene/vehicle:hauler/LOD/Group/Mesh [veh-headlamp-flat-worn-shaped-cab-see-trimhigh]
- 818.5 ms ×1 Scene/vehicle:hauler/LOD/Group/Mesh [veh-shut-flat-worn-shaped-cab-see-trimhigh]
- 764.2 ms ×2 Scene/vehicle:hauler/LOD/Group/Mesh [veh-gauge-flat-worn-shaped-cab-see-trimhigh]
- 610.4 ms ×1 Scene/vehicle:hauler/LOD/Group/Mesh [veh-trim-met-worn-shaped-cab-see-trimhigh]
- 514.5 ms ×2 vehicle:hauler/Object3D/Object3D/LOD/Group/Mesh [veh-wheeltrim-flat-worn-shaped-cab-see-trimhigh]

Long animation frames, script time:
- 963.7 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 45.7 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 41.5 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]

## drive

Loop sections (mean ms/frame): render submit 38.2 · player+physics+gameplay 7.8 · audio 6.6 · sim 4.2 · combat bodies+fx+crowd 1.6 · input+ui 1.2 · missions+companions+parked 0.9 · interiors 0.6 · world streaming 0.3 · traffic 0.3

Draw calls p50 606 (max 625), triangles p50 3.70 M

Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):
- t=1.2 s · 1216.6 ms · cpu 196.4 · render submit 167.4, player+physics+gameplay 9.3, audio 7
- t=17.0 s · 1133.3 ms · cpu 165.3 · render submit 140.5, player+physics+gameplay 6.1, sim 5.7
- t=-0.0 s · 1866.6 ms · cpu 148.5 · render submit 91.6, player+physics+gameplay 22.5, input+ui 19.2

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 11.6 ms ×1 interiors/interior_interior.mad_telegraph/cell_interior.mad_telegraph/Group/Group/Mesh [CashRegister#|volume]
- 5.9 ms ×1 Scene/interiors/interior_interior.mad_telegraph/cell_interior.mad_telegraph/props_steel_desk [metal_office_desk|volume]

Long animation frames, script time:
- 38390.6 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 126.4 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 33.3 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]
- 26 ms (anon) @ src/audio/vehicles/engineGrains.ts:48 [resolve-promise]
- 13.7 ms (anon) @ src/interiors/runtime/Interiors.ts:94 [event-listener]
- 10.4 ms (anon) @ src/vehicles/assets.ts:208 [event-listener]

## crowd

Loop sections (mean ms/frame): render submit 26.3 · player+physics+gameplay 9.5 · sim 5 · audio 4.5 · combat bodies+fx+crowd 0.9 · missions+companions+parked 0.8 · input+ui 0.6 · interiors 0.5 · traffic 0.3 · atmosphere+env 0.2

Draw calls p50 609 (max 1217), triangles p50 3.81 M

Blocking shader program links (getProgramParameter > 2 ms), by object [material]:
- 26.2 ms ×2 interiors/interior_interior.mad_prow_cigar/cell_interior.mad_prow_cigar/Group/Group/Mesh [CashRegister#_glass|volume]
- 16 ms ×1 interiors/interior_interior.mad_prow_cigar/cell_interior.mad_prow_cigar/Group/Group/Mesh [vintage_lighter|volume]

Long animation frames, script time:
- 994 ms update @ node_modules/three/build/three.webgpu.js:5083 [user-callback]
- 42.5 ms pump @ src/vehicles/gen/cavity.ts:160 [user-callback]
- 28 ms (anon) :-1
- 10.2 ms (anon) @ src/characters/crowd/CrowdRenderer.ts:286 [event-listener]

