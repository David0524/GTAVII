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

### Whose seconds (T, 30 Dec, both recordings timed one straight after the other)
A second timing gave 44.4 s for my branch (51.7 before) and 105.0 s for bb24f472e (103.5 before): expect about 15 % between two timings. The two recordings did not meet exactly
the same things, so small differences mean little.
| | my branch, s (shaders) | bb24f472e, s (shaders) | more |
|---|---|---|---|
| people | 9.0 (8) | 22.6 (18) | +13.6 |
| fronts and houses | 9.9 (38) | 21.5 (35) | +11.6 |
| plants | 4.7 (20) | 14.2 (27) | +9.5 |
| street: ground, furniture, papers, pigeons, steam | 2.1 (15) | 11.4 (26) | +9.3 |
| sky, rain, parks, the rest | 4.3 (45) | 9.5 (54) | +5.2 |
| cars | 6.6 (20) | 11.7 (19) | +5.1 |
| shadow maps | 1.3 (17) | 4.0 (26) | +2.7 |
| rooms | 3.4 (11) | 5.6 (10) | +2.1 |
| crowd | 3.1 (2) | 4.6 (3) | +1.5 |

No single owner doubled it. Every lit material there carries about 33,000 characters more of the shared light code, so even papers and pigeons come to 104,000 and 105,000
characters and 0.5 to 0.8 s each.

## The 23 lights
The lamps, lamp spots and car lights are written out one by one in every lit shader. Seconds for the same material as it is / without lamp spots and car lights / without all 23:
| cop's skin | ground | crowd | hair | traffic | houses |
|---|---|---|---|---|---|
| 2.41 / 1.99 / 2.00 | 1.54 / 1.37 / 1.35 | 1.52 / 1.30 / 1.30 | 1.33 / 0.88 / 0.79 | 1.21 / 0.77 / 0.78 | 1.14 / 0.86 to 0.93 / 0.83 to 0.95 |

The text falls to about half, the time only by 11 to 41 %, and nearly all of that comes with the lamp spots and car lights. The rooms' shader has none of these lights.

**As one loop** (T, 31 Dec, three's own DynamicLighting; two rounds in one session): the 80 materials that both recordings hold in the same number take **28.8 and 29.1 s as
they are, 18.6 and 18.4 s with the loop**, 36 % less. Cop's skin 4.7 to 3.9 (two shaders), crowd 3.1 to 2.7, hair 2.6 to 1.7, ground 1.6 to 1.4, traffic 1.2 to 0.8.
three's loop as it comes needs 14 uniform buffers and WebGPU allows 12: the browser refused 135 of 179 shaders. With each kind of light packed into one buffer all are accepted
(light-loop.patch, for measuring only). **In the game as src/render/lightLoop.ts, off, `?lights=loop`:** one loop for points and spots, one buffer, lights that are off or out of reach
passed over. A small scene is the same with and without it on WebGL2 and WebGPU (largest difference 0.00001). **Not tested: frame time, and the picture in the game.**

## Compiled twice for one object
A material is compiled again when one of its meshes takes sun shadows and another does not. On my branch the police belt did that to the skin (2.9 s) and `hairCap` to the hair (1.5 s).
**On bb24f472e both are gone already**; letting belt and cap take shadows changed nothing measurable there, so that change was dropped. What is left is on purpose: `lod1`, the far
houses, take no shadows (1.2 to 1.4 s), cheaper in every frame; and the crowd's two materials share only their pixel shader, the far people move more cheaply.

## Built again and again in play
three builds a shader for each material, and a person's own material is a new one even when only the numbers differ (PERF, stalls-high-walk.md). Characters' branch has one material
each for hair, heads and draped cloth, with what differs read from the mesh. T, 31 Dec, PERF's tool, WebGL2, High, two streets walked twice, two runs each:
| | integration d442ee65c | characters fdd1d2473 |
|---|---|---|
| builds of a source that had been built before | 184, 164 | 61, 57 |
| their time | 4.7, 4.8 s | 1.7, 1.2 s |
| frames over 100 ms, the first street's first walk left out (the game was still settling) | 28, 30 | 11, 5 |
| graphs in the cache at the end | 310, 312 | 260, 259 |

The two states differ in more than this, so not all of the gain need come from the shared materials. Left on fdd1d2473: eyelashes (26 in each run; one material since 57e9d9976, not measured), the
bus cabin on parked and passing cars (10 and 6), the shop cards `art_cards` (4). In integration 85 % of the repeats were people's hair and skin with their shadows.

**The same count later that day**, each step against the very state it was built on (two runs each; interiors one):
| | builds of a source built before | their largest kinds |
|---|---|---|
| integration 29d794215 (hair, heads and cloth already shared) | 51, 52 | eyelashes 30, 26; bus cabin 6, 4; shop cards 3, 3 |
| characters' shared materials ec030a163 on it | 25, 23 | bus cabin 8, 5; eyelashes 1, 0 |
| interiors fe7cbd1d4 (another base) | 51 | shop cards 0 |

Shader builds are 0 to 11 ms of an average frame over 100 ms on ec030a163 (0 to 19 on its base). The number of such frames cannot be compared with the table above: the machine was about
half as fast, an ordinary frame took 85 to 90 ms.

**Building a street's shaders a block ahead: left out** (agreed with oversight, 31 Dec). It was meant against stutter in streets seen for the first time. On WebGPU at most one
first-time build a run fell in a frame over 100 ms (PERF, stalls-high-walk.md), and on WebGL2 with the shared materials builds are 0 to 11 ms of such a frame. Worth another look only if
first-time builds come up in slow frames again. Engine's conditions, should it come: one build a frame, only with time left, never beside another; nothing seen early or in parts.

## A 1x1 placeholder can make a second shader
A `DataTexture` starts with nearest filtering, and three then writes `textureLoad` instead of `textureSample`: another text, compiled again when the real picture comes.
Placeholders need the real one's filters (`magFilter` Linear, `minFilter` LinearMipmapLinear). On bb24f472e the people's warm-up has it. Tried there with the
deep-skin head added to the warm-up (T, 31 Dec, High, WebGPU, New game and 20 s of play, two runs each): 13 and 14 pixel shaders for people before, 12 and 12 after. The start got no faster:
click to play 90 and 83 s before, 101 and 87 after. In three looks at play, six frames each, no person was drawn from an unfiltered picture; the cars' lettering was, in one look.

## How to measure
`npx tsx tools/load/pipelines.ts --dist=<build> --out=a.json` records a start (and lists the materials worn with and without shadows);
`xvfb-run -a npx tsx tools/load/desktop/shaderTimes.mjs <desktop shell>/tenderloin74 a.json` times every shader.
