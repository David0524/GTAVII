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
