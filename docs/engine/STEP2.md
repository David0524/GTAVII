# Step 2: shop windows, signs and headlights as real lights. Plan, December 30, 2026

Goal at Fifth and W 23rd, 22:30: every lit window and sign lights its own piece of sidewalk, wall, car and person, each in its own white. Built: windows and signs on everything lit, behind `?shoplights=1`; the shader agrees with the tested formula at 20,000 points (`tools/engine/shopCheck.mts`). The first picture shows it at a glance; the fair pair waits for a bake with the split layer. **Open:** areas of the bake without a light list (Corwin, W 28th), colors, headlights.

**How**
1. **Rectangles, exact.** A window or sign is a glowing rectangle (`content/lights/*.json`, baked light). The light a flat rectangle gives a surface has an exact formula, edge by edge (Lambert); no approximation for matt surfaces. Highlights in paint and wet road come with step 3.
2. **Few per pixel.** For each 4 m cell the six strongest rectangles, chosen by the light they really give there, are worked out exactly. What the others give is stored at the cell's four corners for six directions and blended in between, so nothing vanishes at a border. Measured on the real lists (houses in between not yet counted), against adding up every rectangle:

| | off on the ground, middle / 9 of 10 | step at a cell border on the ground, 9 of 10 / 99 of 100 | off on upright faces, middle / 9 of 10 |
|---|---|---|---|
| Fifth and W 23rd, 250 rectangles | 0.4% / 1.6% | 0.7% / 2.8% | 4.6% / 18% |
| 42nd, 485 | 0.6% / 2.9% | 0.9% / 8.6% | 4.2% / 19% |
| Times Square, 653 | 3.0% / 8.3% | 1.1% / 10% | 10% / 36% |

   (Measured on the first lists of December 30.) Cells of 8 m stepped 3 to 8% at nine borders of ten, too much for a smooth sidewalk. More than six slots gained little. Faces that stand diagonally are the weak spot. The rest is kept at 1.6 and 24 m over the ground: within 15% up to 20 m, and about twice too much at 45 m, where it is a quarter of a lux.

   The file (`tools/engine/shopGrid.mts`) holds which rectangle can be seen from which cell, houses in the way counted. The game adds the lists up itself, about a millisecond a frame, and again whenever a shop closes. One texture of 2 MB: car paint has room for one more, not for two.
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

**First judgment (look critic, December 30): the old picture is better in both views.** The upper floors were as bright as the second, all of it a stop too strong, the windows yellowish. Changed: a shop window is an opening, so it gives a quarter of its light from 30 degrees upward; half the strength; white balance (5000 K) for the windows. Measured since: sidewalk under the band 122 of 255 (aim 118 to 123), wall at the sixth floor 52 against 30 before the step.

**New since:** people and cars shade the light of windows and signs, worked out as overlapping rectangles (`blockGrid.ts`), no map; every car's headlights (`beamGrid.ts`); six lamp spotlights and four headlight spotlights leave three's light list. Second sets for the critic: `shots/engine/step2/second/`.

**Order**: the formula with tests; the cell list with tests; windows on ground and walls; people and cars; signs; colors and white balance; headlights. After each a picture at the critic's camera. Way back: `?shoplights=old`. Low and WebGL2 stay as they are.

**Proof**: blind pair at 22:30 and 20:45; no light behind houses at ten crossings; memory; TIMING.

**The sun's shadow edge**, asked for by the look critic, before colors and headlights (oversight). At 19:40 the roofs' edge on the road was 0.25 m wide. `src/render/own/sunSoft.ts`: 0.93 cm for each meter to what casts it, at most 2 m at right angles to the rays; the ground's slant stretches it by itself. High and Ultra on WebGPU, `?sunsoft=0` without. `tools/engine/sunCheck.mts` measures it on made-up maps (10 to 90%):

| Caster | Measured | Right |
|---|---|---|
| 2 m off | 0.08 m | 0.01 m (the map is no finer) |
| 20 m | 0.13 | 0.13 |
| 75 m | 0.50 | 0.48 |
| 150 m | 0.98 | 0.95 |
| 216 m and more (the limit) | 1.41 | 1.37 |

A leg beside a roof's edge stays sharp; bare ground stays clean down to a sun 3 degrees high. Cost a pixel and cascade: one read tells most pixels that there is nothing to search (nearest and farthest caster per 16 x 16 texels); at 19:40 30% of the picture still searches (14 reads), 29 more in the edges. With and without that shortcut 24 of 2 million pixels differ by more than 4 of 255. The critic prefers the soft edge, at a glance. Frame time not measured. The pair to judge: `shots/engine/sun/lead_1940_{A,B}.png`, 1920x1080, order by lot; 0.6% of the pixels change by more than 4 of 255.
