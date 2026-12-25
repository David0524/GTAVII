# Madison Square: what is still missing

Done means: every line of the first list is closed **in one build, on High and Ultra**, and the eight views are shot from it for the user.
Kept by exteriors. Last judged 2026-12-24, High, WebGL2, on integration's branch (engine 9.4) with KIT 1.3. First trial board: survey/madison_trial_1.jpg. The fronts have not been seen on WebGPU yet, and Ultra only at one
spot since 1.1. The bar is docs/briefs/PHOTOREAL_STANDARD.md; no line here has had the critic's or oversight's pass unless it says so.

## Missing before the eight pictures can be shot (most visible first)

| # | What | Owner | State |
|---|---|---|---|
| 1 | Daylight: noon and open shade are far too dark in the default look | integration (look critic's levels, baked light) | in the picture-only build. My trial with those levels on W 23rd St looks right: brick, glass and shade all read |
| 2 | Sidewalk like woven cloth; curb trash; gutters | streets | finished on their branch, not merged. Must land with KIT 1.1 or later, or the curbs are empty |
| 3 | People: skin-tight clothes, helmet hair, twins side by side | characters, crowd | open |
| 4 | Cabs that pull over | traffic | fixed on their branch (42c21ccf0), not merged. Without it there is no taxi picture |
| 5 | Shop rooms: a second window frame and pane behind the real one (dark posts that stop at 2.9 m), oversized brick in the pawnshop, thin stock | interiors | exact place sent 2026-12-24 |
| 6 | Trucks and vans fill the lens at the Fifth Avenue spots | exteriors | choose the moment: the survey shoots three frames |
| 7 | Gray veil over the Flatiron at golden hour | engine (glow), weather (haze) | open |
| 8 | Low is 23% slower than allowed in integration's build | integration, all | being measured; no effect on High pictures, but it blocks the release |
| 9 | Ultra's draws: close-ups are merged since KIT 1.3 (one draw per material for all); the fronts' own count against the limit of 35 is still to be measured | exteriors | W 23rd whole frame 595 draws |
| 10 | The final bake was made before KIT 1.2: painted, stone and gate colors changed a little | baked lighting, exteriors | to be judged: walls have not moved |

## Closed on the fronts

| What | Where to see it |
|---|---|
| 60 fronts, Met Life with moving clock hands, the lot at 2814, no gaps in any wall (tests) | survey/row_w23.jpg, met_life.jpg, lot2814.jpg |
| Shadows from light stand-ins, 285k to 12-18k triangles, same edges | survey/kit11_shadows_light_vs_full.jpg |
| No visible pop at 90 and 260 m, noon and 21:50 (still pictures of both versions, not a drive) | survey/kit11_no_pop.jpg |
| Shop glass: 8% straight on, no repeated picture, rooms lit by day (KIT 1.2) | survey/kit12_views.jpg |
| Solid shade in front of the houses: from KIT 1.1 to 1.2 the sun came through the windows of every house within 26 m (KIT 1.3) | survey/kit13_views.jpg |
| Rain: stone without speckles, windows that don't glow; interiors' live shops still do (KIT 1.3) | survey/kit13_views.jpg |
| Limestone like dressed stone; rust only at edges and feet; upper windows with shades, curtains, open sashes; each sign once a front; muted side walls (KIT 1.2) | survey/kit12_views.jpg |

## The eight views

Every camera stands on a sidewalk, a crossing, a path or a roof with a way up, in today's streets and in streets' 1974 plan for the square (mad74.png). The sim runs; nothing is hidden or moved but the HUD.

| View | Where (x, z), time | Waits for |
|---|---|---|
| Flatiron prow at golden hour | -28.6, -83.5 (from -31, -92 a lamp of the 1974 layout would cross the building), 17:45 (`goldfar`): the whole building, sun almost down to the shops, Fifth's west sidewalk with people: survey/madison_flatiron_1745.jpg. Closer and later (`gold1845`) it is half shade and half sky | oversight's look; 7 |
| 23rd St shops at night with neon | -90, -41.8, 21:50 | 5 (the pawnshop is the nearest window) |
| Wet street after rain | -29, -42, 18:00 rain (it stood in the roadway at -22, -33 before) | the wet street is in integration's build; not judged by exteriors yet |
| Under the plane trees at noon | 62, -92, 12:00 | 1; the lawn and bark are new in integration's build, not judged yet |
| A doorway looking out | a new place: No. 14's shop was laid out anew; asked interiors for their best one | 5 |
| A taxi at the curb | W 23rd south sidewalk by No. 14 to 24, 14:00, seed 1974 (`tools/exteriors/taxi.ts`): shot, survey/madison_taxi.jpg (High, WebGL2, integration d63c1cc78) | oversight's look |
| A busy sidewalk at eye level | -52, -42.5 or -27, 48, 12:00 | 1, 2, 3 |
| A wide skyline | Met Life over the park's trees with Fifth Avenue's traffic in front: -28.8, -74, 18:45 (`met1845`), or from 184 Fifth's roof (its fire escape and ladder go up there) | 1, 7 |

Penn Station's Seventh Avenue stair railings wait for engine to cut the ground there; they are not in any of the eight views.

## What research found (work list for after KIT 1.4)

From claude/building-research-74, docs/research/buildings/851, 826 and 825 (2026-12-24). Outlines and heights are in its `masses/`, each front's description from its 1980s photograph in the block's page.
Nothing below is in the game yet. A new or changed outline also changes the plain houses, collision, interiors and the map: engine and interiors have to take the same file.

| Lot | What it should be | What stands there | Sure? | First step |
|---|---|---|---|---|
| 39-41 W 23rd (825/20) | parking lot since 1966 | plain map house 3432 | B | engine clears 3432; streets the lot; exteriors the bare side walls beside it (3905) |
| 22 E 23rd (851/58) | low white coffee shop, 2 storeys, 7.3 m | my lofts 357, 358, 359 | C | exteriors: my three fronts go, together with the map's change |
| 20 E 23rd (851/59) | pale house, 5 window levels, tall arched windows | my lofts 357, 358 | C | same; its height is still open |
| 24 E 23rd (851/57) | light loft, 6 storeys, about 18 m | my lofts | C | same |
| 26 E 23rd (851/56) | 4 storeys, wide window bands | plain map house 1377, 2 storeys | C | height by the record, then a front |
| 41-45 E 22nd (851/32) | three plain light houses, 5 storeys, 17.7 m | plain map house 3972, 11 storeys | C | masses/851.json (3972, two new) |
| 736-748 Sixth (826/1), 37-39 W 24th (826/17) | open parking in the 1980s | plain map houses 1369, 1370, 2596 | 1974 not proven | wait; the first is exteriors 7's |
| 67 W 23rd (825/8) | one storey, built in 1974; perhaps still a building site that summer | not checked | open | wait; ask whether it fronts on Sixth |

Then, front by front, rowKit's guesses on E 23rd and E 22nd are replaced by what the photographs show (1350, 2790, 1830, 2870, 1865 have descriptions). Still to come from research: 186 Fifth, the Flatiron,
200 Fifth, 1107 Broadway and the two Met Life buildings, from older library photographs.

Heights before later additions (GREW.md; owners' figures from filings, good to a storey) and 1107 Broadway:

| Building | Then | In the game | To do |
|---|---|---|---|
| 1107 Broadway (4354, 4355) | 16 storeys, 66.4 m; light, nearly white; flat top, **no projecting cornice**; wide show windows on floors 2 and 3 (C) | 67.8 and 71.5 m, a deep cornice, an arcaded top | rebuild the front; it is in the final pictures |
| Footbridge over W 24th St, 1107 to 200 Fifth | enclosed, built 1968, at the ninth storey; width and exact height not in the records | nothing | build with 1107's new front; its width is a guess and marked so |
| 20 E 23rd (851/59) | about 15 m (12.2 m by the filing, but five window levels) | lofts | with the row above |
| 1115 Broadway (2560) | 14 storeys, 43.9 m | 50.3 m | lower |
| 25 E 22nd (2837) | 4 storeys, 17.1 m | 26.1 m, plain map house | lower |
| 21 E 26th (245) | 5 storeys, 16.8 m | 25.3 m, plain map house | lower |
| 18 W 23rd (3587) | 5 storeys, 15.2 m | 20.6 m | lower |
| 168 Fifth (3109) | 5 storeys, 12.2 m | 21.4 m | lower |

After lowering any of them: `tools/exteriors/sides.ts` (a taller neighbor may stand open on that side).

The Met Life block (research 21dcb9fa):

- **1 Madison's glass tower of the 2020s** (map houses 4653, 4654, 4655, 4656, 4658, 119 to 142 m): my front `metsouth` cuts all five near by, but the map's far version, collision and everything
  else made from the city data still have them. Engine has to take them out. Not looked at yet: whether they show on the skyline from Herald Square or lower Fifth.
- **The south block in 1974:** 14 storeys, 45.7 m, plain light limestone over a gray granite base, stepped back at the 10th, 11th and 13th storeys. In the game: one mass of 52 m without steps.
- **The clock tower after 1960-64:** smooth limestone, sills only every second storey, almost no old ornament but round the clocks; dials about 27 ft wide in white and turquoise mosaic; gold aluminum dome and
  lantern. To compare with metlife.ts.
- **41 Madison:** 59 storeys in the map, 43 in the tax record; not proven finished by summer 1974. In the game: 170 and 176 m.

Blocks 824, 827 and 854 (research 3c8c12a2):

- **W 22nd to W 23rd near Sixth:** 3863 and 3864 (plain map houses) must go: pulled down in 1972 for a parking lot, open in 1974. Certain.
- **Sixth Avenue, W 22nd to W 23rd** (3862) is exteriors 7's: the old McCreery store of about 1894 stood there until 1975. No picture, height or outline yet: not to be built from guesses.
- **186 Fifth:** mass right; both fronts described in detail in 824.json, from the city's report of 1989. To compare line by line.
- **Met Life North:** mass right; a very tall round-arched corner entrance to compare.
- **14 W 23rd** (1197): 5 floors; the game has 6.
