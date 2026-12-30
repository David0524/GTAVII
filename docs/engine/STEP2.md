# Step 2: shop windows, signs and headlights as real lights. Plan, December 30, 2026

Goal at Fifth and W 23rd, 22:30: every lit window and sign lights its own piece of sidewalk, wall, car and person, each in its own white. Built: the formula and the cell lists, with tests (`src/render/own/areaLight.ts`). Nothing in the picture yet.

**How**
1. **Rectangles, exact.** A window or sign is a glowing rectangle (`content/lights/*.json`, baked light). The light a flat rectangle gives a surface has an exact formula, edge by edge (Lambert); no approximation for matt surfaces. Highlights in paint and wet road come with step 3.
2. **Few per pixel.** For each 4 m cell the six strongest rectangles, chosen by the light they really give there, are worked out exactly. What the others give is stored at the cell's four corners for six directions and blended in between, so nothing vanishes at a border. Measured on the real lists (houses in between not yet counted), against adding up every rectangle:

| | off on the ground, middle / 9 of 10 | step at a cell border on the ground, 9 of 10 / 99 of 100 | off on upright faces, middle / 9 of 10 |
|---|---|---|---|
| Fifth and W 23rd, 250 rectangles | 0.4% / 1.6% | 0.7% / 2.8% | 4.6% / 18% |
| 42nd, 485 | 0.6% / 2.9% | 0.9% / 8.6% | 4.2% / 19% |
| Times Square, 653 | 3.0% / 8.3% | 1.1% / 10% | 10% / 36% |

   Cells of 8 m stepped 3 to 8% at nine borders of ten, too much for a smooth sidewalk. More than six slots gained little. Faces that stand diagonally are the weak spot. Filling the lists takes 9 to 14 s an area here with three running at once, so they are to be filled beforehand, not in the game.
3. **Only forward.** A window shines away from its wall. That alone keeps light out of the houses behind it. Whether anything stands between a window and the sidewalk is ignored at first; the check against the physics will say how often that is wrong.
4. **One scale.** Lumens and cd/m² from the list, street lamps in lux too, one exposure, one white balance for the whole night (about 4000 K). Both are settings in one file: the lamps' wattage and the windows' 65 cd/m² are estimates and will change.
5. **Colors by kind,** from research 2's NIGHT_WHITES.md: cool white tubes, amber bulbs, neon by its gas, mercury blue-green, sodium only on Sixth Avenue. Within a row of shops: six cool white, two warm white, one bulbs, one dark in ten.
6. **Headlights** add up, two soft ovals a car, 5 to 20 lux at 10 m, dark for the first 3 m (TARGETS.md). They replace the pools drawn on the road.

**No light twice**
| Light | From step 2 on |
|---|---|
| street lamps, direct | step 1 |
| windows, signs, headlights, direct | step 2 |
| anything bounced | baked light, until step 4 |

So the baked light needs a night layer **without** the direct light of windows and signs, and the painted pools on the sidewalk (`pavespill`) and road go off with the same switch.

**Order**: the formula with tests; the cell list with tests; windows on ground and walls; people and cars; signs; colors and white balance; headlights. After each a picture at the critic's camera. Way back: `?shoplights=old`. Low and WebGL2 stay as they are.

**Proof**: blind pair at 22:30 and 20:45; no light behind houses at ten crossings; memory; TIMING.

**Right after, asked for by the look critic:** soft sun shadows. At 19:40 the roofs' shadow edge on the road is 0.25 m wide; with the sun 0.53 degrees wide and a roof 150 to 225 m off along the ray it should be 1.4 to 2.1 m: about 1 cm for each meter to what casts it. A foot's shadow stays sharp. Search only in the band around an edge; report the cost. Blind pair at the critic's camera, 19:40.
