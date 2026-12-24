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
| Flatiron prow at golden hour | -28.8, -60, 18:45 to 19:30 (`gold1845`, `gold1910`, `gold1930`): the evening sun is on its Fifth Avenue side. From 8, -62 at 19:20 it is all shade. At 18:20 the sunlit stone was still pale: sun color is with the look critic | 1, 7 |
| 23rd St shops at night with neon | -90, -41.8, 21:50 | 5 (the pawnshop is the nearest window) |
| Wet street after rain | -22, -33, 18:00 rain | the wet street is in integration's build; not judged by exteriors yet |
| Under the plane trees at noon | 62, -92, 12:00 | 1; the lawn and bark are new in integration's build, not judged yet |
| A doorway looking out | a new place: No. 14's shop was laid out anew; asked interiors for their best one | 5 |
| A taxi at the curb | W 23rd south sidewalk by No. 14 to 24, 14:00, seed 1974 (`tools/exteriors/taxi.ts`): shot, survey/madison_taxi.jpg (High, WebGL2, integration d63c1cc78) | oversight's look |
| A busy sidewalk at eye level | -52, -42.5 or -27, 48, 12:00 | 1, 2, 3 |
| A wide skyline | Met Life over the park's trees with Fifth Avenue's traffic in front: -28.8, -74, 18:45 (`met1845`), or from 184 Fifth's roof (its fire escape and ladder go up there) | 1, 7 |

Penn Station's Seventh Avenue stair railings wait for engine to cut the ground there; they are not in any of the eight views.
