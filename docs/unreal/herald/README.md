# Herald Square, W 34th Street and the Penn area: notes for the Unreal models

- [mcalpin.md](mcalpin.md): the Hotel McAlpin in words and numbers, sources, colors, what is a guess.
- `houses.json`: 146 houses, written by `npx tsx tools/exteriors/unrealnotes.ts` from the fronts as built and both building-research branches. Per house: outline of every wall in world meters, heights, stories, shop piers and trades, doors, bare side walls, wall colors, our note on the drawing (which photograph it follows, what is a GUESS), and research's records with photo links, confidence and open questions.
- Big doors for people: `docs/exteriors/herald_doors.json`. Sources in full: `docs/refs/exteriors.md`. Game picture beside photograph: `shots/exteriors/herald/after/BOARDS.md`.

## Read this first
- Photographs are for study only: link them, never copy them into the game or the repository.
- Colors are mean reflectance **as the browser drew them**, soot and shading included; they are not measured from life unless the note says so. Where research gives a wall color marked "sure" (NEW_HOUSES_WEST.md, MISSION_WALK_WEST.md, MISSION_WAYS.md on their branches), that wins.
- Confidence is research's: A best, E worst. Research's own wording can contradict ours; both are kept.
- Shop trades marked for a bay are what the browser showed. Few are proven.
- 1974 only: panel fronts of the 1980s tax photographs may be later; the records say where.

## What will not come out of the browser version as a file
Drawn only in shaders, to be made again as textures or materials: soot runs (`streak`), light pools on the sidewalk (`pavespill`), curtains, shades and lamps behind upstairs windows (`glass`), stocked shop rooms behind shop glass (`shopglass`), awning stripes and fading, chipped paint, brick and stone soot by height, limestone's block pattern, the far fronts (`farwall`), roll-down gates, neon on and off, the clock hands. Letters are real triangles and do come out.

## Houses still to come (no front drawn yet)
| Id | Address | Stories | Height | Replaces | Conf. | Record (claude/building-research-74-west) |
|---|---|---|---|---|---|---|
| 920176 | 480-484 Eighth Avenue, corner of W 34th | 4 | 14.5 | 4128 | A | masses/784.json |
| 920065 | 255 West 34th Street | 6 | 19.5 | 4126 | C | masses/784.json |
| 920021 | 245-247 West 34th Street | 3 | 11.5 | 4129 | C | masses/784.json |
| 920167 | 490-492 Eighth Avenue | 1 | 4.5 | 61 | B | masses/784.json |
| 920067 | 257 West 34th Street | 4, two of them behind signs | 13.1 | 4126 | C | masses/784.json |
| 920133 | 251-253 West 34th Street | 4 | 12.5 | 4126 | C | masses/784.json |
| 920050 | 108 West 32nd Street (caption partly cut off) | about 7 (counted in the 1980s photo) | 23.5 |  | C | masses/807.json |
| 920051 | 130-132 West 32nd Street (caption cut off; lot now under 132 West 32nd) | about 3 (signs hide the lower floors) | 11.5 |  | C | masses/807.json |
| 920052 | 134-136 West 32nd Street (lot now under 132 West 32nd) | about 7 (counted in the 1980s photo) | 25.5 |  | C | masses/807.json |
| 920139 | Sixth Avenue, southwest corner of W 32nd | 7 | 28.3 |  | B | masses/807.json |
| 920169 | 433-435 Seventh Avenue, next to the corner house | 6 | 22 | 2598 | B | masses/809.json |
| 920170 | 439 Seventh Avenue, corner of W 34th | about 3, low | 14 | 2598 | B | masses/809.json |
| 920158 | 397 Eighth Avenue | about 4 | 15 | 3037 | C | masses/753.json |
| 920159 | 399 Eighth Avenue | about 4 | 15 | 3037 | C | masses/753.json |
| 920160 | 401 Eighth Avenue, near W 30th | about 5 | 18.5 | 3037 | C | masses/753.json |
| 920161 | 302 West 30th Street | 4 | 15 | 3037 | C | masses/753.json |
| 920087 | 411 Ninth Avenue, northwest corner of W 33rd | 1 | 3.7 | 4061 | C | masses/731.json |
| 920153 | 413 Ninth Avenue | 4 | 15 | 4095 | C | masses/731.json |
| 920154 | 415-417 Ninth Avenue | 4 | 15 | 4095 | C | masses/731.json |
| 920155 | 419 Ninth Avenue | 4 | 15 | 4095 | C | masses/731.json |
| 920156 | 421 Ninth Avenue | 2 | 8 | 4095 | C | masses/731.json |
| 920162 | 352-358 Ninth Avenue, corner of W 30th | 1 | 4.5 | 3204 | C | masses/754.json |
| 920038 | 305 West 30th Street | 4 | 11.3 |  | C | masses/754.json |

## All houses
| Id | Address | Height | Drawn | Research | Photos | Guesses |
|---|---|---|---|---|---|---|
| 61 | 490-492 Eighth Avenue | 8.6 | by hand | B | 2 |  |
| 74 | 408-430 Ninth Avenue, W 33rd to W 34th | 9.7 | by hand | C | 1 |  |
| 112 | 25-27 West 34th Street | 18.9 | by hand | C | 2 |  |
| 155 | Seventh Avenue and W 34th, south-west corner (420 Seventh Avenue; 204 W 34th) | 6.4 | by hand | C | 1 |  |
| 285 | 15 West 34th Street | 33.2 | by hand | C | 1 |  |
| 311 | 333 West 34th Street | 50.2 | by hand | B | 2 |  |
| 338 | 218-222 West 35th Street | 8.67 | by hand | C | 1 | yes |
| 402 | Broadway and Sixth Avenue, W 32nd to W 33rd: Gimbels | 51 | by hand | A | 6 |  |
| 414 | 413 Eighth Avenue | 14 | row kit | B | 2 |  |
| 425 | 392 7 AVENUE | 12.9 | row kit | - | 0 |  |
| 429 | 325-329 West 33rd Street | 15.5 | by hand | C | 2 | yes |
| 457 | 1330 Broadway, corner building (believed at W 35th St) | 53.8 | by hand | C | 2 |  |
| 474 | 380 Seventh Avenue (part of the Penn Station site) | 6 | row kit | E | 0 |  |
| 476 | 236-248 West 31st Street | 26 | row kit | B | 2 |  |
| 479 | Seventh Avenue and W 34th, south-west corner (420 Seventh Avenue; 204 W 34th) | 8.7 | by hand | C | 1 |  |
| 547 | 130-132 West 34th Street | 22.6 | by hand | C | 1 |  |
| 603 | 128 West 34th Street | 17.5 | by hand | B | 2 |  |
| 610 | 138 West 34th Street | 17.1 | by hand | C | 1 |  |
| 616 | 1 West 34th Street | 47.3 | by hand | C | 1 |  |
| 626 | 29 West 34th Street | 45.7 | by hand | C | 2 |  |
| 680 | 461 Seventh Avenue, corner of W 35th | 8.4 | row kit | A | 2 |  |
| 806 | 458 Seventh Avenue | 7.1 | row kit | C | 1 |  |
| 818 | 40-42 West 34th Street | 21.9 | by hand | C | 1 |  |
| 834 | 405 Eighth Avenue | 10.7 | row kit | B | 2 |  |
| 839 | 362 Ninth Avenue, corner of W 31st | 61.5 | by hand | C | 1 |  |
| 933 | 248 West 35th Street | 62.45 | by hand | C | 1 |  |
| 957 | 354-368 West 34th Street | 53 | by hand | B | 2 |  |
| 977 | 17-19 West 34th Street | 55.8 | by hand | C | 1 |  |
| 979 | 407 Eighth Avenue | 10.7 | row kit | B | 2 |  |
| 1069 | 330 West 34th Street, through to W 33rd | 85.2 | by hand | B | 2 |  |
| 1130 | 7 West 34th Street | 47.2 | by hand | C | 1 | yes |
| 1144 | 440-448 Ninth Avenue, corner of W 35th | 60.5 | by hand | C | 1 |  |
| 1185 | 423-431 Ninth Avenue, southwest corner of W 34th | 4.1 | row kit | C | 1 |  |
| 1211 | 323-331 West 34th Street | 12.2 | row kit | C | 1 |  |
| 1320 | 137 West 33rd Street | 4.3 | row kit | C | 1 |  |
| 1323 | 136 West 34th Street | 16.3 | by hand | C | 1 | yes |
| 1326 | 350 West 31st Street | 34.3 | row kit | C | 1 |  |
| 1452 | 412 Eighth Avenue | 19.6 | by hand | C | 1 |  |
| 1454 | 410 Eighth Avenue | 12.2 | row kit | C | 1 |  |
| 1498 | 365-367 West 34th Street | 12.9 | row kit | C | 1 |  |
| 1518 | 211 West 34th Street | 11.9 | row kit | C | 1 |  |
| 1521 | 431 Seventh Avenue | 10.7 | row kit | C | 2 |  |
| 1523 | 409 Eighth Avenue | 7.1 | row kit | B | 2 |  |
| 1528 | 31 West 34th Street | 26.1 | by hand | C | 1 |  |
| 1562 | 416 Eighth Avenue, corner of W 31st | 7.9 | by hand | C | 1 |  |
| 1572 | 142 West 34th Street | 17.7 | row kit | C | 1 |  |
| 1607 | 152-154 West 34th Street | 12.1 | by hand | C | 2 |  |
| 1643 | 22-26 West 34th Street | 23.5 | by hand | C | 1 |  |
| 1689 | 225-241 West 34th Street | 89.2 | by hand | B | 2 |  |
| 1735 | 404 Eighth Avenue | 17.4 | row kit | C | 1 |  |
| 1765 | 311 West 34th Street | 45.7 | by hand | B | 3 | yes |
| 1784 | 460-474 Eighth Avenue, W 33rd to W 34th | 6.3 | by hand | C | 1 |  |
| 1793 | 44 West 34th Street | 19.4 | by hand | C | 1 |  |
| 1794 | 432-434 Ninth Avenue, corner of W 34th | 7.1 | row kit | C | 1 |  |
| 1897 | 312-338 West 31st Street | 15.5 | by hand | C | 1 |  |
| 1948 | 441-459 Seventh Avenue, W 34th to W 35th | 61.5 | by hand | A | 9 |  |
| 1958 | 144 West 34th Street | 19.9 | by hand | A/C | 3 |  |
| 2000 | 425-427 Seventh Avenue | 12.1 | by hand | C | 3 | yes |
| 2003 | 315-319 West 33rd Street, through to W 34th | 18.7 | row kit | C | 1 |  |
| 2004 | 315-319 West 33rd Street, through to W 34th | 25.7 | row kit | C | 1 |  |
| 2005 | 315-319 West 33rd Street, through to W 34th | 8.2 | row kit | C | 1 |  |
| 2006 | 315-319 West 33rd Street, through to W 34th | 43.2 | row kit | C | 1 |  |
| 2059 | 260 West 35th Street | 54.9 | row kit | C | 1 |  |
| 2062 | 22-26 West 34th Street | 22.8 | by hand | C | 1 |  |
| 2102 | 139 West 33rd Street | 3.7 | row kit | C | 1 |  |
| 2134 | 442-444 Seventh Avenue, corner of W 34th | 20.2 | by hand | A | 2 |  |
| 2148 | 108-110 West 34th Street | 46.8 | by hand | C | 1 |  |
| 2237 | 494-496 Eighth Avenue, corner of W 35th | 94.3 | by hand | C | 1 |  |
| 2241 | 11 West 34th Street | 22.8 | by hand | C | 1 | yes |
| 2278 | 411 Eighth Avenue | 13.9 | row kit | B | 2 |  |
| 2350 | 249 West 34th Street | 25 | by hand | C | 1 |  |
| 2353 | 416 Eighth Avenue, corner of W 31st | 7.8 | by hand | C | 1 |  |
| 2378 | 360 Ninth Avenue | 13.5 | row kit | C | 1 |  |
| 2380 | 414 Eighth Avenue | 6.3 | row kit | C | 1 |  |
| 2401 | 429 Seventh Avenue | 10.8 | row kit | C | 2 |  |
| 2447 | 43-45 West 34th Street | 49.6 | by hand | C | 1 |  |
| 2455 | 36 West 34th Street | 17.6 | by hand | C | 1 |  |
| 2462 | 134 West 34th Street | 16.6 | by hand | C | 1 | yes |
| 2514 | 330 West 34th Street, through to W 33rd | 9.3 | by hand | B | 2 |  |
| 2519 | 1313-1315 Broadway, corner of W 34th | 22.5 | by hand | A | 4 |  |
| 2529 | 140 West 34th Street | 17.3 | by hand | C | 1 | yes |
| 2598 | 433-435 Seventh Avenue, next to the corner house | 22.2 | by hand | B | 4 |  |
| 2599 | 156-160 West 34th Street | 46.7 | by hand | B | 2 |  |
| 2635 | 212 West 35th Street | 61.18 | by hand | C | 1 |  |
| 2650 | 403 Eighth Avenue, corner of W 30th | 12.4 | row kit | B | 3 |  |
| 2716 | 41 West 34th Street | 30.5 | by hand | C | 1 | yes |
| 2723 | 461 Eighth Avenue, W 33rd to W 34th | 104.4 | row kit | C | 2 |  |
| 2725 | 254 West 35th Street | 67.8 | by hand | C | 1 |  |
| 2828 | 224 West 35th Street | 65.09 | by hand | C | 1 |  |
| 2871 | 31 West 34th Street | 45 | by hand | C | 1 |  |
| 2938 | 126 West 34th Street | 21.2 | by hand | C | 1 | yes |
| 3020 | 240 West 35th Street | 66.2 | by hand | C | 1 |  |
| 3042 | 340 West 31st Street | 23.5 | by hand | C | 1 |  |
| 3065 | 124 West 34th Street | 18.1 | row kit | C | 1 |  |
| 3066 | 425-427 Seventh Avenue | 10.9 | by hand | C | 2 |  |
| 3191 | 38 West 34th Street | 23.1 | by hand | C | 1 | yes |
| 3196 | 460 Seventh Avenue, corner of W 35th | 9.2 | row kit | C | 1 |  |
| 3404 | 243 West 34th Street | 9.6 | by hand | C | 1 |  |
| 3505 | 421-423 Seventh Avenue, corner of W 33rd | 57.6 | by hand | C | 1 |  |
| 3523 | 406 Eighth Avenue | 4.7 | row kit | E | 0 |  |
| 3838 | 250 WEST 34 STREET | 4.3 | row kit | - | 0 |  |
| 4113 | 321-323 West 33rd Street | 18.7 | row kit | C | 1 |  |
| 4126 | 255 West 34th Street | 22.5 | by hand | C | 2 |  |
| 4129 | 245-247 West 34th Street | 11.9 | by hand | C | 1 |  |
| 4138 | 401 Seventh Avenue | 91.5 | by hand | B | 4 |  |
| 4187 | 4 Pennsylvania Plaza, Eighth Avenue between W 31st and W 33rd | 46 | by hand | B | 3 |  |
| 4199 | 250 West 34th Street | 223 | by hand | C | 3 |  |
| 4200 | 250 West 34th Street | 47 | by hand | C | 3 |  |
| 4201 | 250 West 34th Street | 210 | by hand | C | 3 |  |
| 4202 | 250 West 34th Street | 27 | by hand | C | 3 |  |
| 4380 | 1311 Broadway, W 33rd to W 34th: E. J. Korvette (built as Saks) | 42 | by hand | A | 4 |  |
| 4731 | 446-456 Seventh Avenue | 171 | row kit | A | 2 |  |
| 4798 | 481-497 Eighth Avenue, W 34th to W 35th | 143 | by hand | B | 4 |  |
| 5326 | 112-122 West 34th Street | 69.6 | by hand | C | 1 |  |
| 5328 | 112-122 West 34th Street | 69.6 | by hand | C | 1 |  |
| 5331 | 112-122 West 34th Street | 62.3 | by hand | C | 1 |  |
| 5333 | 112-122 West 34th Street | 62.3 | by hand | C | 1 |  |
| 5335 | 112-122 West 34th Street | 102.6 | row kit | C | 1 |  |
| 5336 | 112-122 West 34th Street | 55 | by hand | C | 1 |  |
| 5337 | 112-122 West 34th Street | 55 | by hand | C | 1 |  |
| 5339 | 112-122 West 34th Street | 47.6 | by hand | C | 1 |  |
| 5341 | corner (taxpayer) | 14.4 | row kit | - | 0 |  |
| 5350 | 125-135 West 33rd Street | 66 | row kit | C | 1 |  |
| 5490 | 421 Eighth Avenue, W 31st to W 33rd, back to Ninth | 28.2 | by hand | B | 3 |  |
| 5491 | 421 Eighth Avenue, W 31st to W 33rd, back to Ninth | 28.2 | by hand | B | 3 |  |
| 5588 | 2 Pennsylvania Plaza, Seventh Avenue between W 31st and W 33rd | 131.5 | by hand | C | 2 |  |
| 5589 | 2 Pennsylvania Plaza, Seventh Avenue between W 31st and W 33rd | 16 | by hand | C | 2 |  |
| 5652 | 50 West 34th Street, Sixth Avenue end of the block from W 33rd to W 34th St (Herald Towers, the former Hotel McAlpin) | 87 | by hand | C | 2 |  |
| 5657 | 50 West 34th Street, Sixth Avenue end of the block from W 33rd to W 34th St (Herald Towers, the former Hotel McAlpin) | 92.2 | by hand | C | 2 |  |
| 5658 | 50 West 34th Street, Sixth Avenue end of the block from W 33rd to W 34th St (Herald Towers, the former Hotel McAlpin) | 91 | by hand | C | 2 |  |
| 5659 | 50 West 34th Street, Sixth Avenue end of the block from W 33rd to W 34th St (Herald Towers, the former Hotel McAlpin) | 90.4 | by hand | C | 2 |  |
| 5660 | 50 West 34th Street, Sixth Avenue end of the block from W 33rd to W 34th St (Herald Towers, the former Hotel McAlpin) | 93 | by hand | C | 2 |  |
| 5661 | 50 West 34th Street, Sixth Avenue end of the block from W 33rd to W 34th St (Herald Towers, the former Hotel McAlpin) | 88.3 | by hand | C | 2 |  |
| 6129 | 250 West 34th Street | 210 | by hand | - | 0 |  |
| 920010 | 347-349 West 34th Street | 20.5 | by hand | B | 2 |  |
| 920018 | 265 West 34th Street | 8 | by hand | C | 2 | yes |
| 920019 | 261-263 West 34th Street | 10 | by hand | C | 2 | yes |
| 920022 | 210 West 35th Street | 18.5 | by hand | C | 1 |  |
| 920066 | 259 West 34th Street | 13.7 | by hand | C | 2 | yes |
| 920068 | 215-221 West 34th Street, house 1 of 2 | 4.8 | row kit | B | 4 |  |
| 920069 | 215-221 West 34th Street, house 2 of 2 | 23.2 | by hand | B | 4 |  |
| 920070 | 223 West 34th Street | 15.2 | by hand | C | 1 |  |
| 920071 | 213 West 34th Street | 7.9 | by hand | C | 2 |  |
| 920131 | 486-488 Eighth Avenue | 11.1 | by hand | C | 2 |  |
| 920132 | 267 West 34th Street | 9.7 | by hand | C | 1 | yes |
| 940002 | 25 WEST 34 STREET | 19.8 | by hand | - | 0 |  |
