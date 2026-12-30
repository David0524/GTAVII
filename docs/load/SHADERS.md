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

## Compiled twice for one object
A material is compiled again when one of its meshes takes sun shadows and another does not. In this start:
| Who causes it | Costs | |
|---|---|---|
| `dutyBelt`, the policeman's belt, wears the skin material and takes none | 2.9 s | characters: let the belt take shadows, Character.ts |
| `hairCap` wears the hair material and takes none | 1.5 s | characters: the same, heads/scalpHair.ts |
| `lod1`, the far houses | 1.2 s | probably right as it is: cheaper to draw in every frame |
The first two come to 4.4 s of 51.7. (The crowd's two materials share only their pixel shader. Their vertex shaders differ on purpose, a cheaper movement for people far
away; an earlier version of this page wrongly advised to merge them.)

## How to measure
`npx tsx tools/load/pipelines.ts --dist=<build> --out=a.json` records a start (and lists the materials worn with and without shadows);
`xvfb-run -a npx tsx tools/load/desktop/shaderTimes.mjs <desktop shell>/tenderloin74 a.json` times every shader.
