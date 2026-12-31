# Noise in the shaders: how much there is, and what it costs

Measured 12-25 on integration 7e2461348 plus the two patches in `docs/patches/shared-values`. WebGL2, no graphics card in this container: use the percentages between two sides of a pair, not the milliseconds.

## What it costs
The same build on both sides, frame for frame in turn; side B has three's Perlin noise emptied (it returns 0). Four standing places, day and night, 3 rounds. In brackets: 95% range.

| all Perlin noise off | Low | High |
|---|---|---|
| frame | **-5.0%** (-7.3 to -3.5) | **-3.1%** (-4.6 to -1.7) |
| frame, day | -5.7% (-7.6 to -4.3) | -3.0% (-4.7 to -1.2) |
| frame, night | -4.4% (-6.8 to -2.2) | -3.3% (-5.7 to -0.5) |
| processor time of the drawing process | -3.4% (-7.6 to +2.5) | -1.7% (-3.7 to -0.9) |

- **Corrected 12-31** (first frame of each block left out, see `FIFTEEN_X.md`): all noise off -4.6% on Low (-6.4 to -3.1), -2.9% on High (-4.0 to -1.3); only the cars' -0.3% and 0.0%. The conclusions stay; the table shows the first reading.
- **This is the ceiling.** Noise baked into textures costs texture reads, so it would gain less than this. Noise is not a large lever here.
- **Not covered:** the plain hashes (second column below) stayed on. A real graphics card may weigh noise against texture reads differently: unknown.
- On Low, three blocks out of 24 ran 1.6 times slower on side B, all at the second spot at night. The cars-only runs below show the same (1.6 on Low, 1.13 to 1.18 on High), so it does not come from the noise but from something else that differed between two pages of the same build. Included above; open.

| only the merged cars' noise off (80 / 96 corners) | Low | High |
|---|---|---|
| frame | **-0.3%** (-2.0 to +0.5) | **+0.1%** (-1.3 to +1.7) |
| processor time of the drawing process | +0.2% (-2.1 to +13.7) | +0.3% (-1.3 to +15.8) |
| main thread | +0.8% (-2.3 to +3.3) | -2.4% (-3.9 to +0.4) |

- **No gain, so no car noise goes into textures.** On High the two sides also had different numbers of cars near (39 and 32.5 in the middle), so that column is weaker; side B had fewer and still was not faster.
- **Decision: noise is closed as a lever** unless a real graphics card says otherwise.

## How much there is
A 3D Perlin value mixes 8 corners, a 2D one 4. Counted from the shader text, all functions followed; both sides of an `if` count, so it is an upper limit per pixel. Collected by day at four or fewer standing places: materials not on screen there are missing.


### Low

| noise corners a pixel | plain hashes | drawn by |
|---|---|---|
| 224 | 0 | character:char.teddy_arce:#/SkinnedMesh, combatants/SkinnedMesh (MeshSSSNodeMaterial) |
| 160 | 0 | crowd/Mesh (MeshStandardNodeMaterial) |
| 104 | 6 | character:char.teddy_arce:#/hair, combatants/hair (MeshPhysicalNodeMaterial) |
| 72 | 29 | world/buildings (MeshStandardNodeMaterial) |
| 72 | 29 | world/lod# (MeshStandardNodeMaterial) |
| 80 | 0 | vehicle-traffic/traffic-paint (veh-traffic-merged) |
| 72 | 0 | parks/vegetation:lawn (MeshLambertNodeMaterial) |
| 72 | 0 | parks/vegetation:wear (MeshLambertNodeMaterial) |
| 64 | 0 | parks/vegetation:walks (MeshStandardNodeMaterial) |
| 64 | 0 | parks/tree:bark:lod# (MeshStandardNodeMaterial) |
| 24 | 29 | world/ext_shopfront (MeshStandardNodeMaterial) |
| 24 | 21 | world/ext_terracotta_buff (MeshStandardNodeMaterial) |
| 24 | 21 | world/ext_brick (MeshStandardNodeMaterial) |
| 24 | 21 | world/ext_limestone (MeshStandardNodeMaterial) |
| 24 | 0 | world/ext_stone (MeshStandardNodeMaterial) |
| 24 | 0 | wildlife:pigeons/wildlife:pigeons:# (MeshStandardNodeMaterial) |
| 20 | 0 | Background sky/Background sky (MeshBasicNodeMaterial) |
| 0 | 40 | streetFurniture/subway.#.#.well (MeshStandardNodeMaterial) |
| 0 | 32 | streetFurniture/furniture.paint (streetPaint) |
| 16 | 0 | parks/vegetation:shrubs:mulch (MeshLambertNodeMaterial) |
| 0 | 32 | streetFurniture/subway.#.#.paint (streetPaint) |
| 0 | 31 | world/ground (MeshStandardNodeMaterial) |
| 0 | 31 | world/curbs (MeshStandardNodeMaterial) |
| 0 | 20 | parks/vegetation:dress:parklamp:all:paint, parks/vegetation:dress:bench:all:pain (MeshStandardNodeMaterial) |
| 8 | 1 | parks/Mesh (MeshStandardNodeMaterial) |
| 8 | 1 | windblown/wind:papers (MeshStandardNodeMaterial) |

### High

| noise corners a pixel | plain hashes | drawn by |
|---|---|---|
| 336 | 1 | character:char.teddy_arce:#/SkinnedMesh (MeshSSSNodeMaterial) |
| 240 | 0 | crowd/SkinnedMesh, character:char.teddy_arce:#/SkinnedMesh, combatants/SkinnedMe (MeshSSSNodeMaterial) |
| 176 | 0 | crowd/Mesh (MeshStandardNodeMaterial) |
| 120 | 6 | crowd/hair, combatants/hair (MeshPhysicalNodeMaterial) |
| 120 | 0 | parks/vegetation:lawn (MeshLambertNodeMaterial) |
| 88 | 29 | world/buildings (MeshStandardNodeMaterial) |
| 88 | 29 | world/lod# (MeshStandardNodeMaterial) |
| 96 | 0 | vehicle-parked/traffic-paint (veh-traffic-merged) |
| 88 | 0 | parks/vegetation:walks (MeshStandardNodeMaterial) |
| 88 | 0 | parks/vegetation:wear (MeshLambertNodeMaterial) |
| 80 | 0 | parks/tree:bark:lod# (MeshStandardNodeMaterial) |
| 40 | 29 | world/ext_shopfront (MeshStandardNodeMaterial) |
| 40 | 21 | world/ext_brick (MeshStandardNodeMaterial) |
| 40 | 21 | world/ext_brick_paint (MeshStandardNodeMaterial) |
| 40 | 21 | world/ext_brick_soot (MeshStandardNodeMaterial) |
| 40 | 21 | world/ext_terracotta_buff (MeshStandardNodeMaterial) |
| 40 | 21 | world/ext_limestone_smooth (MeshStandardNodeMaterial) |
| 40 | 21 | world/ext_brownstone (MeshStandardNodeMaterial) |
| 40 | 21 | world/ext_limestone (MeshStandardNodeMaterial) |
| 48 | 0 | crowd/hairMH (MeshPhysicalNodeMaterial) |
| 40 | 4 | world/ext_awning (MeshStandardNodeMaterial) |
| 40 | 1 | character:char.teddy_arce:#/hairGroom# (MeshPhysicalNodeMaterial) |
| 40 | 0 | world/ext_terracotta (MeshStandardNodeMaterial) |
| 40 | 0 | world/ext_stone (MeshStandardNodeMaterial) |
| 40 | 0 | world/ext_slate (MeshStandardNodeMaterial) |
| 40 | 0 | wildlife:pigeons/wildlife:pigeons:# (MeshStandardNodeMaterial) |

## Tools
- `tools/perf/noise/collectShaders.js`: run in the page, returns every fragment shader in use with what draws it.
- `tools/perf/noise/corners.py <folder>`: the table above.
- `tools/perf/noise/noiseOff.js`, `noiseOffCars.js`: load before the page; all noise off, or only the merged cars'.
- `tools/perf/pair.ts`: the timing chat's paired timer, with added `--initB=<script>` (load a script on side B only), `--prof`, `--noprofiler`, `--step`. Example: `npx tsx tools/perf/pair.ts --sides="<dist>;<dist>" --initB=tools/perf/noise/noiseOff.js --tier=low --stations=4 --seg=6 --reps=3 --mainrounds=1 --warm=20 --settle=40 --out=<json>`
