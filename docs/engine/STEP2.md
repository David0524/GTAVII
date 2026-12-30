# Step 2: shop windows, signs and headlights as real lights. Plan, December 30, 2026

Goal at Fifth and W 23rd, 22:30: every lit window and sign lights its own piece of sidewalk, wall, car and person, each in its own white. Nothing built yet.

**How**
1. **Rectangles, exact.** A window or sign is a glowing rectangle (`content/lights/*.json`, baked light). The light a flat rectangle gives a surface has an exact formula, edge by edge (Lambert); no approximation for matt surfaces. Highlights in paint and wet road come with step 3.
2. **Few per pixel.** As with the lamps: for each 8 m cell the strongest rectangles that shine toward it, six at most, chosen by the light they really give there. The rest of a cell's rectangles are summed into one weak term, so that nothing vanishes at a border.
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
