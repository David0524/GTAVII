# The city's light sources in physical units

For our own renderer. Plain data, one light per line, made by `tools/gi/lights.mts` from what the game draws, so positions and sizes match the picture.

| File | Area | Lights | Made from |
|---|---|---|---|
| `content/lights/fifth_w23.json` | Fifth Avenue and W 23rd, x -300..60, z -130..40 | 285 | this branch |
| `content/lights/w42nd.json` | W 42nd, x -1004..-560, z -1600..-1480 | 511 | exteriors-42nd-74 533f4673e |
| `content/lights/times_square.json` | Times Square, x -720..-520, z -2052..-1600 | 731 | exteriors-timessq-74 17de0faf5 |

The last two come from branches that are not in integration yet. Make them again when they are:
`npx tsx tools/gi/lights.mts --name w42nd --box -1004,-560,-1600,-1480`

## Axes and fields

Meters, the game's axes: x east along the cross streets, y up, z along the avenues. State: a summer evening after dark, everything lit.

| Field | Meaning |
|---|---|
| `id` | made from the position; changes only if the light moves |
| `kind` | `street_lamp_mercury`, `street_lamp_sodium`, `park_globe`, `shop_window`, `marquee_underside`, `floodlit_board`, `lit_sign`, `colored_sign`, `neon_letters`, `lightbox`, `window_neon`, `lamp_globe` |
| `on` | when it burns in the real street: `dusk` (dusk to dawn) or `shop_hours`. Today's game has one switch for everything, dusk to dawn. Nothing is marked as blinking: the lists the signs come from don't say which do |
| `closes`, `after_closing` | shop windows of kit 1.5: the time this shop turns its lights down, as the game draws it (null: never), and the share that burns on. The other fields are for the open shop |
| `shape` | `lamp` (a street lamp's head), `sphere` or `rectangle` |
| `position` | middle of the light |
| `normal`, `half_width`, `half_height` | a rectangle's direction and half sides as vectors; it shines on the normal's side only |
| `luminance_cd_m2` | average over the rectangle, the same from every side (Lambert) |
| `lumens` | the whole flux. Rectangle: pi x luminance x area. Sphere: equal in all directions |
| `candela_down` | street lamp: intensity straight down. Toward an angle with cosine c it is that x (0.05 + 0.95 c²) x smoothstep(-0.08, 0.30, c), with c² = 0 below the horizon line (`src/render/lampLight.ts`) |
| `arm` | street lamp: the arm's direction (x, z) |
| `rgb` | linear sRGB, largest part 1 |
| `kelvin` | nearest white, or null for a color. Read from `rgb`, so it is the game's color and no lamp maker's figure |
| `switches_on` | street lamp: its own delay at dusk, as in the game |
| `game_strength` | the strength in today's game, for comparing; never mixed into the physical fields. Windows and signs: brightness of the glow; `neon_letters` and `lightbox`: the factor on the letters' or the board's color. Street lamps have none: they share one strength, `lampUniforms.intensity` |

## Where the numbers come from

**Looked up** means a published figure, **estimate** means mine. Change the constants at the top of `signLights.mts` and `lights.mts` and run it again. The bake takes signs from the same place.

| Light | Number | From |
|---|---|---|
| Street lamp | 30 lux on level ground right under the head, about 4900 lm at 8.5 m | Middle of the look critic's 20 to 40 lux (docs/look/TARGETS.md, theory, not measured) |
| Mercury color | linear 0.66 : 0.90 : 0.84, listed as 4000 K | Look critic's judgment. Lamp sheets: a clear 400 W mercury lamp 5900 K, a coated one about 4000 K [1] |
| Neon | lumens per meter of 15 mm tube at 30 mA: red 128, orange 151, gold 177, pink 259, purple 295, blue 361, turquoise 558, white 590, green 689 | Looked up: makers' initial figures [2]. Which row stands for which of our colors is my choice |
| Neon tube length | letters 2.6 x their width each; a window sign 3.3 x its width | Estimate |
| Lightbox, lit sign band | 250 cd/m² | Chosen by eye to match the look critic's picture of Fifth and W 23rd, inside the 100 to 450 cd/m² measured on real signs [3] |
| Shop windows and all drawn signs | 65 cd/m² for strength 1 in today's game | Estimate: some 500 lux on goods that give back 40%. Everything else in this group keeps its ratio to the shop windows as the exteriors chats set it |
| Marquee underside | average of the bulbs and the panel between them | As above. Check: one 11 W sign bulb gives 60 to 80 lm at about 2700 K [4] |
| Park globe | 2850 lm, 2800 K | Estimate: one 150 W bulb |
| Single lamp globe | 800 lm | Estimate: one 60 W bulb |

1. [Sylvania H33CD-400 data](https://www.1000bulbs.com/product/6505/MV0400-69449.html): 20,000 lm at first, 18,700 lm on average, 5900 K
2. [Flagstaff zoning code, appendix 4](https://www.codepublishing.com/AZ/Flagstaff/html/Flagstaff10/Flagstaff1099040.html), read as lumens per foot
3. [Lighting Research Center, commercial signs](https://www.lrc.rpi.edu/programs/solidstate/cr_commercialSigns.asp): 100 to 450 cd/m² measured on red channel letters; people liked 40 to 190 best for one sign alone
4. [Bulbs.com, 11S14 clear](https://www.bulbs.com/product/11S14C-CLEAR) and other makers' listings

## What to know before using them

- **A 400 W mercury lamp gives four times this light.** 30 lux under the head fits a smaller lamp, or an old one in a dirty bowl. I found no source for the wattage on these streets in 1974. If the renderer uses the data sheet's lumens, everything lit by lamps gets brighter against the windows and signs.
- **The game's whites are paler than real bulbs.** Bulb light is 2700 to 2900 K; the game's reads 3800 to 5700 K. The renderer should take 2800 K for bulbs and let the camera's white balance decide how warm it looks.
- **A rectangle is an average.** Marquee bulbs, letters and tubes are smaller and far brighter than the figure; the flux is what counts for the light they throw. Draw the bright parts from the mesh, and don't count them twice.
- **Floodlit boards** stand for the light that comes back off the board. The floodlights themselves are not listed.
- **Not in the files:** windows above the shops, light inside rooms, traffic signals, cars, the bulbs along marquee edges, and fires.
- One Times Square sign (glows/timessq.json, entry 131) has its height along its normal; I turned it into the plane for this file only.
