# Request to engine: two more buildings with the wrong shape (after 9.4)

Both face the Corwin. The game draws each as one block; the USGS laser survey shows two heights. My fronts already draw the right shape near the
player, but the far shell, collision, roof surface, minimap and skyline still have the old one.

| Building | Now | Should be |
|---|---|---|
| 1250 Broadway, 470 | 137 m over the whole lot | 43 m over the lot, and a slab of 141 m on the corners (-222.3, -731.5), (-206.2, -690.8), (-232.8, -680.4), (-248.8, -721.1), standing down to the ground at the W 32nd St end |
| Old Grand Hotel, 3743 | 46 m over the whole lot | 31 m west of x = -195.2, 44 m east of it |

Outlines (x, z) are from the survey's 1 m grid, good to about a metre. Heights are roof over sidewalk. Second source: the Landmarks report on the Grand Hotel
(LP-1041) gives five storeys and a mansard over the ground floor; a 2024 photograph of 1250 Broadway shows a broad podium of 12 or 13 storeys with the
tower set back. The survey is recent, not from 1974.

## Row buildings whose height the survey disputes (Dec 24)

All 313 row buildings of the area were compared with the same laser grid: 253 agree within 4 m, 2 have no data, 58 don't. Most of the 58 say nothing about
1974: the lot is empty now, a later tower stands on it, or the roof steps so much that one number means little. The 21 below have one flat roof (middle half
within 5 m) and a building year before 1974 in the map data. That still doesn't prove it is the same building: where the gap is over about 15 m,
look at a 1940s tax photo or a building record first. My fronts keep the game's heights so they stay on their shells; if engine changes a height here,
tell exteriors 3 and the front follows.

| Building | Year | Game | Survey (middle half) |
|---|---|---|---|
| 412 | 1909 | 15 m | 65 m (65 to 68) |
| 283 | 1885 | 15 m | 58 m (56 to 59) |
| 368 | 1924 | 50 m | 12 m (12 to 13) |
| 4059 | 1893 | 50 m | 13 m (12 to 17) |
| 4124 | 1915 | 43 m | 13 m (13 to 13) |
| 327 | 1896 | 19 m | 47 m (44 to 49) |
| 3452 | 1912 | 47 m | 25 m (25 to 26) |
| 4114 | 1894 | 22 m | 44 m (42 to 45) |
| 5172 | 1924 | 82 m | 60 m (60 to 61) |
| 4099 | 1896 | 29 m | 47 m (47 to 47) |
| 3967 | 1881 | 43 m | 57 m (54 to 58) |
| 2821 | 1925 | 75 m | 65 m (63 to 68) |
| 4100 | 1928 | 8 m | 16 m (16 to 17) |
| 1916 | 1920 | 86 m | 79 m (76 to 81) |
| 5602 | 1928 | 62 m | 69 m (69 to 69) |
| 5612 | 1928 | 62 m | 69 m (69 to 69) |
| 3465 | 1892 | 15 m | 22 m (20 to 22) |
| 4123 | 1938 | 8 m | 14 m (14 to 14) |
| 1361 | 1904 | 34 m | 38 m (34 to 38) |
| 4341 | 1912 | 50 m | 54 m (54 to 56) |
| 1438 | 1893 | 19 m | 23 m (23 to 24) |

## Lots where the building research found another building (Dec 24)

Source: `claude/building-research-74`, `docs/research/buildings/masses/830.json` to `834.json` (outline in world x, z; metres over the sidewalk) and the records beside them. All of it is
confidence C or D: city footprint records and one photograph of the 1980s, none of 1974. A new outline changes the shell, collision, interiors and the map, so engine and interiors need
the same file as my fronts. **Order: engine and interiors first, then my fronts on the new outline.** Fifth Avenue's own lots (262, 264, 292 to 296, 304, 314, 316) are exteriors 6's.

| Game building | Now | Should be |
|---|---|---|
| 3499, 846-850 Sixth at W 30th | loft, 39.7 m | one row of shops, 4 m |
| none, 842-844 Sixth | nothing | brick loft, 6 storeys, 22.3 m |
| 4097, 836 Sixth at W 29th | 18.7 m | 5 storeys, 16.2 m |
| 4114, 3 W 29th | 22.2 m | 11 storeys, 40.5 m |
| 4099, 8 W 30th | 29.2 m | 12 storeys, 36.6 m |
| 4098, 16 W 30th | 25.7 m | 5 storeys, 15.2 m |
| 4041, 4042, 4043, 29-35 W 28th | three houses | open parking garage, 7 decks, 21.3 m |
| 4044, 4045, 1185-1193 Broadway at W 28th | 4.7 and 15.2 m | one storey, 4.6 m |
| 336, 42 and 44 W 29th | one loft, 29.2 m | two houses, 16.2 and 11.6 m |
| 4100, 36-40 W 29th | 8.2 m | 4 storeys, 12.2 m |
| 420, 32 W 31st | 15.2 m | 6 storeys, 21.3 m |
| 1438, 42-46 W 33rd | 18.7 m | 7 storeys, 22.7 m |

**1241-1251 Broadway, opposite the Corwin (3978, 3979, 3980): remove all three, open ground at sidewalk level.** Oversight's decision of Dec 25: only a parking lot is evidenced (1980s photograph). My side
follows once they are gone: bare side walls of the neighbors, booth, PARK sign, price board, chain, cars. Until then the three fronts and their two signs stay.

West of Sixth: `docs/research/buildings/masses/803`, `804`, `805`, `806`, `807` and `829.json` on `claude/building-research-74-west`, W 28th St first.

Not to be built yet, because no source shows summer 1974: the parking deck at 15-23 W 30th (397), the split of 1205-1227 Broadway
(364 to 368), and 1910 and 1911 on W 31st.
