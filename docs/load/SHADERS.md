# What the shaders cost at start

WebGPU, High, New game and 5 s of play, my branch, 30 Dec 2026: 176 pipelines, **51.7 s** compiled one after another on this machine's software card; a second
measurement of an earlier recording gave nearly the same order. A real card's times will differ; the order most likely holds, long texts are slow everywhere (not tested).
Half of the time goes into 16 of them.

| Seconds | Characters | Material on | Owner |
|---|---|---|---|
| 3.43 | 685,129 | MeshBasicNodeMaterial on cell_shop < interior_b436u1 < interiors | interiors |
| 2.89 | 159,539 | MeshSSSNodeMaterial on character:npc.beat_cop:11475 < combatants | characters |
| 2.86 | 148,504 | MeshSSSNodeMaterial on character:npc.beat_cop:11475 < combatants | characters |
| 1.84 | 92,517 | MeshStandardNodeMaterial on ground < chunk_0_-1 < world | streets |
| 1.70 | 91,766 | MeshStandardNodeMaterial on crowd | crowd |
| 1.66 | 91,686 | MeshStandardNodeMaterial on crowd | crowd |
| 1.58 | 185,214 | MeshPhysicalNodeMaterial on hair < character:npc.beat_cop:11475 < combatants | characters |
| 1.52 | 174,166 | MeshPhysicalNodeMaterial on hair < character:npc.beat_cop:11475 < combatants | characters |
| 1.43 | 76,790 | veh-traffic-merged on traffic-paint < vehicle-parked | vehicles |
| 1.37 | 158,430 | MeshStandardNodeMaterial on buildings < chunk_0_-1 < world | engine |
| 1.23 | 147,634 | MeshStandardNodeMaterial on buildings < chunk_0_-1 < world | engine |
| 1.06 | 159,530 | veh-jpaint-paint-worn-shaped-seehigh on car < static-car:ct40 < vehicle-traffic | vehicles |
| 1.06 | 159,424 | veh-jpaint-paint-worn-shaped-seehigh on car < static-car:tiverton < vehicle-parked | vehicles |

## It has doubled
Characters' head bb24f472e (which carries much of the others' newest work): 218 pipelines, **103.5 s**, and 122 s from click to play instead of 38 to 62 (one run). Shader text, millions
of characters, number of pixel shaders:
| | my branch | bb24f472e |
|---|---|---|
| street, sky, other | 1.0 (43) | 2.5 (60) |
| plants | 1.7 (34) | 3.5 (45) |
| fronts | 2.4 (36) | 3.3 (33) |
| cars | 2.4 (34) | 2.8 (28) |
| people | 1.1 (8) | 2.3 (17) |
| rooms | 0.9 (9) | 1.2 (9) |
Its largest is again the rooms' (924,046 characters, 3.9 s).

## Compiled twice for one object
A material is compiled again when one of its meshes takes sun shadows and another does not. On my branch the police belt did that to the skin (2.9 s) and `hairCap` to the hair (1.5 s).
**On bb24f472e both are gone already**; letting belt and cap take shadows changed nothing measurable there, so that change was dropped. What is left is on purpose: `lod1`, the far
houses, take no shadows (1.2 to 1.4 s), cheaper in every frame; and the crowd's two materials share only their pixel shader, the far people move more cheaply.

## How to measure
`npx tsx tools/load/pipelines.ts --dist=<build> --out=a.json` records a start (and lists the materials worn with and without shadows);
`xvfb-run -a npx tsx tools/load/desktop/shaderTimes.mjs <desktop shell>/tenderloin74 a.json` times every shader.
