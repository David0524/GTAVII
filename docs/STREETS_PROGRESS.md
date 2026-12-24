# Streets: progress

Owner: streets (`claude/streets-74`, based on `claude/weather-74` 1bf50da3, which holds the engine's head, baked light and the wet ground).

## Board 0: before (`shots/streets/00_before_noon.jpg`)

High, WebGL2, 12:30, the running game with its crowd and traffic. `tools/streets/shots.ts`, views in `tools/streets/views.ts`.
Not yet taken: WebGPU, golden hour, night, wet.

What betrays each picture:

1. **Madison Square, 0.5 m.** Flag joints are 7 cm soft shadows, not cut lines. A second, unrelated set of joints from the photographed
   texture runs under them. The surface is a cloudy smear. No curbstone, no gutter: the slab ends in a line. No gum, cracks or covers.
2. **Madison Square, driving.** The road is one black tone from curb to curb. Lane dashes are clean, even and untouched by traffic.
3. **Herald Square, 1.7 m.** The same smear, blue in the shade. The curb has no top or face of its own. The roadway is blank.
4. **Herald Square, driving.** Six lanes with no wheel tracks, oil, patches, covers or cracks. Hoop fence and grass meet the road with no curb.
5. **W 31st, 0.5 m.** Flags are not laid out from the curb. Nothing at the curb line, nothing in the gutter.
6. **W 31st, 1.7 m.** No cellar doors, vault lights, gratings or coal covers on a block that was full of them. No stains at shop doors.

Cost of what stands in the street, one frame: 507 to 709 draws and 2.9 to 4.6 million triangles in all. Street furniture takes about 45 to 55
draws, signals 12, lamps 11 to 14, ground 18 to 21.

## Order of work

1. One ground material: asphalt, flags, gutters, wheel tracks, oil, cracks, worn paint. One texture array instead of three.
2. Curbstones, covers, gratings, cellar doors, vault lights, patches, cable cuts, stains: one mesh and one draw a chunk.
3. Lamp, signal and sign poles with three distance steps. Roof tanks.
4. Furniture: right models and places, few draws, collision agreed with sim.
5. Madison Square finished first, then W 31st, then the rest of the map. Bryant Park's benches and lamps after that.

## How it is built

- **Ground material** (`src/render/GroundMaterial.ts`, `groundDetail.ts`): one array of six 1K layers (asphalt open and tight, concrete, Belgian
  block, cracks and spots, noise) instead of three arrays and four computed noises. Slow parts are filtered out of the photographs, two turned
  copies are mixed by noise, so nothing repeats visibly. Lanes, gutters, oil and flags come from the street map (`WetMap` in `wetness.ts`: kerb
  distance, height, street angle, lane width), which now also runs while dry.
- **Street dressing** (`src/world/streets/dressing.ts`, drawn by `streetDecals.ts`): built in the chunk worker. Curbstones with a 17 cm top, worn nose,
  chips and a 15 cm face; covers, basins, caps, patches, cable cuts, tar, potholes, oil; cellar doors, vault lights, subway gratings, coal chutes, door
  stains. Two draws a chunk within 90 m. Keeps clear of doors, furniture, trees and steam vents' own covers. `?dress=0` turns it off.
- **Poles** (`src/world/streets/poleKit.ts`, `poleSet.ts`): lamp, signal, pedestrian signal and name-sign poles in three distance steps, one material.
- **Furniture**: near models are exteriors' kits; the far step is one folded draw a type without a shadow. `tools/streets/furniture.ts` puts pieces that
  stand in the road or a wall back on the sidewalk; run it after `tools/pipeline/build.ts`.
- **Roof tanks** (`src/world/streets/waterTank.ts`): 9 to 14 ft across, by the floor area they serve.

## Measured

Drawn reflectance, dry (`tools/streets/albedo.ts`, six spots): asphalt 8.6 to 10.3%, sidewalk 26.9 to 30.6%, red/blue 1.05 to 1.09.

Fifth at 23rd, High, WebGL2, 12:30, same three views before and after (`shots/streets/01_...`, `02_...`). Crowd and traffic differ between runs, so
only the draws streets owns are compared:

| view | furniture | poles and signals | ground, curbs, covers | sum |
|---|---|---|---|---|
| 0.5 m | 37 to 22 | 27 to 21 | 21 to 22 | 85 to 65 |
| 1.7 m | 37 to 19 | 26 to 21 | 23 to 24 | 86 to 64 |
| driving | 27 to 9 | 27 to 18 | 24 to 27 | 78 to 54 |

WebGPU: no errors, no failed pipelines, no device loss in the one view taken. Not measured: Ultra, GPU time, main-thread time, load time.

Known: in deep building shade the road is near black in the driving view, so its detail hardly shows. The reflectance is on target; the light there is not ours.

## After oversight's five notes (boards 03 and 04)

Worn sidewalks (walked-in lane, soot, drips under the real air conditioners, stains, repairs in other grays, gum at doors and stops), three kinds of road
patch, thin forked cracks part filled with tar, polished tracks and oil that read in shade, flat litter in the gutter (weather owns what the wind moves).
Every piece now lies on the drawn mesh, which leaves the terrain function by 3 to 12 mm; `tests/streetDressing.test.ts` checks it.
Reflectance after it: asphalt 8.1 to 10.4%, sidewalk 28.7 to 30.4%, red/blue 1.04 to 1.09. Texture slots, High WebGL2: ground 10 of 16, any other at most 12.
Sim's check of the furniture: no jam at Herald Square, nothing in a lane; four spots leave about 1.1 m, people pass in single file.
Bryant Park: 208 benches and 48 lamps in rows (`tools/streets/bryantPark.ts`), not yet seen in the game.

Known: W 31st at 23:00 is nearly black between lamps. Not measured: GPU time, main-thread time, load time.

## The smudges, and lighter streets (board 05, build 0ce405a1c)

The gray blotches on the flags came from cutting soft noise at a narrow threshold. Dirt now sits in the pores and along the joints and fades over a hand's
width; expansion joints every 20 ft; no pale band beside the joints in rain. Lamps, signals and signs past 250 to 700 m are not drawn.
Triangles a frame of streets' own objects before that last step, before and after the rebuild: Madison 1,404,000 to 530,000, W 31st 1,237,000 to 456,000; draws 77 to 85 and 67 to 66.
WebGPU, High: Madison and W 31st at noon, no errors (4af6a30dc). On the software GPU the shaders take 8 to 13 minutes; not measured on a real one.
Open shade: the concrete is neutral (red/blue 1.05), the picture is not (0.75 on 42nd Street, noon): the light's, with baked light.

After 0ce405a1c, not in board 05: asphalt by age (old lanes 11 to 13%, wheel tracks to about 15%, newer 8 to 10%), a drift of litter in the gutters, shop goods on
Broadway W 27th to W 32nd (`tools/streets/shopWork.ts`), 18 lamps on Madison Square's inner walks (`squareLamps.ts`; their places are our choice), pieces moved
where sim saw people stuck. References: `docs/refs/streets.md`; most photos there have not been looked at yet.
Not measured: GPU time, main-thread time, load time. Shop goods stop people and cars; bags, cans and cartons at the curb do not.

## Dirt, goods and the cost on Low (board 06, builds 6b5bfa265 to 7e2555b64)

Gum, spills and grime on the sidewalks, lighter oil lanes, shop goods, all seen in the game; WebGPU three views without errors, Ultra three views.
Low, no people or cars, before and after: Madison 1,611,000 to 764,000 triangles, 216 to 222 draws, 240 to 228 ms a frame; W 31st 1,378,000 to 626,000, 160 to 174,
194 to 192 ms (software GPU, `tools/streets/frameTime.ts`; says nothing about a real one).
For sound: `roadSurfaceAt()` (streets/surface.ts, agrees with the shader at 97.6% of 5,588 points) and `coversNear()` (streets/covers.ts).

## On integration's build with the new light (board 07: 867c1bf6a + streets 3904eb979)

Sunlit road at noon, 0 to 255: Broadway 120, Fifth 162 (oversight's range 110 to 140); same asphalt, so Fifth's exposure is about 1.9 times too open (with baked light).
Curb line: 95 square steps from joined map data laid as 4 m tapers (`straighten.ts`; 63 at the roadway, 32 at park beds), 7 left.
Cartons: crushed, open, tied, wet, printed (`streets/cartonKit.ts`). W 28th's flower market, 4:00 to 9:30 (`streets/flowerKit.ts`, `flowerArt.py`).
Madison Square Garden's plaza (`streets/places.ts`). Bus stop signs at 67 of the sim's 72 stops, four had one, one has no room (`busSigns.ts`).
Street furniture has its own metal (`streets/ironPaint.ts`): rust that bleeds, galvanized cans and pails that hardly rust.
Per km of curb every district has hydrants (2.6 to 8.2), meters, boxes and 24 to 81 pieces of trash and goods; none is bare.

## The street plan of 1974, the market, fewer draws (board 08, 24 December)

`docs/streets/STREETS_1974.md`: where the map still shows today's streets, with sources; `tools/streets/plan1974.ts` lays them back, `plan.ts` draws the map.
Flowers: loose bunches in pails, one kind each, newspaper cones, gladioli; a line at the wall and one at the curb (`flowerKit.ts`, `flowerArt.py`). Bales are soft.
Street lamps: 188 of 2,108 stood in another street's roadway; 167 moved along their curb, 21 are gone. 124 meters and hydrants stand clear of a lamp.
Furniture draws (`streets/propPool.ts`): one pooled draw a material within 70 m, two for everything beyond, one shadow caster. At four crowded places at most 13 meshes in the
picture and 4 in the shadow (`tests/propPool.test.ts`), sign poles and blades besides. Main-thread time not measured here.
Dirt by kind of block (`dirtOf` in `streets/dressing.ts`): 42nd and Eighth worst, Fifth to Park thin. The Garden's paving: repoured squares, gum, truck tracks. Seen in the game: 42nd at noon and at night, Eighth at noon.

Ash cans (`streets/canKit.ts`): six states by seed, dented and out of round, brown at the foot, four with a house number daubed on, two lidded, three overfull, one half empty.
Cartons (`cartonKit.ts`): stencils drawn as strokes on the board as it is folded (USE NO HOOKS, THIS SIDE UP; no maker), tape over the top and down the ends, knocked-in corners.
A newsstand on Broadway below W 31st.
High drew the middle model of every piece of furniture even at arm's length; it now draws the full one within 12 m (`KIT_CLOSE`), Ultra within 24 m as before, Low never.

Newsstand covers (`covers` in `papers.py`): narrative's 12 take the places of Ballpark, Stargazer, Rod & Creel, Home & Hearth, Car & Road, TV Glued, True Precinct,
Gadgets, Money Talk, City Living, Screen Gossip and Atoms & You when they arrive; the other 12 stay. No people on any of them.
Newsstand: bills pasted on the back and sides (some torn), the city's permit plate, front pages and magazine covers printed from the game's own pictures
(`tools/exteriors/papers.py`), stacks turned to the customer, a lamp whose light falls on what hangs there after dusk. Same texture size, no new draw.
Cost of High's full models, street furniture at four crossings: 0 to 2,062 triangles more, no draw more (`furnitureCost.ts`; `?nearprops=0` turns it off).

## Tools

`tools/streets/shots.ts` real game pictures (WebGL2, `--gpu` WebGPU) · `lab-shot.ts` a look at the ground in seconds, not a game picture · `albedo.ts`
reflectance · `furniture.ts` placement · `groundTextures.py`, `coverArt.py` the textures (then `tools/textures/ktx2.ts`).
