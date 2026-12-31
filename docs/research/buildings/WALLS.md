# Wall color of every building with a record

Made on December 25, 2026 by `tools/research/walls.py` from the words of both research branches, and from what the newest exteriors branches and the plain city model draw.
The machine-readable table is [WALLS.json](WALLS.json): building id, wall family, sure or not, confidence of the record, who draws it now, and what it draws ("new mass" = a number the engine gave a missing or replaced building).

**What it is.** 2734 building ids with a wall family, 1534 of them sure: 509 tan, 277 brown, 250 white, 178 red, 169 gray, 95 banded, 56 glass. A family, not a shade; numbers for tan, white and red brick are in [COLORS_EAST.md](COLORS_EAST.md).
"Sure" is false for painted walls, walls in shade, and texts that say only "light" or "dark": do not repaint from those.

**How far to trust it.** Read by a program from sentences written mostly about 1980s photographs. The research lead read a random sample of 48 conflicts (about three doubtful, their cause since fixed) and all pale walls among the built fronts (one wrong, removed).
The glass and ribbon groups were checked in a sample only, the plain city model's list too. "Drawn" is the material times its tint in the plans, without soot; the running game was not looked at.

**Settled on December 30:** 1172 red (not brown), 3427 tan, 3587 white, 3782 brown, 926 not dark (only shade), 2395 light iron on W 23rd and red brick on W 22nd, 669 dark, hue open, 2922 dark (not pale). The tax pictures of W 23rd, Fifth below 23rd and part of W 28th turn grays and browns GREEN: never take a green or olive wall from them. "Drawn" is of December 25 and partly out of date.

**Settled on December 31:** the hotel at Madison and E 38th, SE corner (block 867, lot 55, all twenty pieces, 5015 to 5035, 5707, 5708, 5714, 5715): red-brown rough brick over a brown stone base, not pale and not simply dark.

**Settled since (December 25), not a mistake any more:** 2676 and 791 are drawn in buff and tan by exteriors 7; the material is only named `brick_paint`. 1267 and 1585 must be red-brown, not pale ([OPENING_WALK.md](OPENING_WALK.md)). 1767 (960 Sixth) is pale stone, not dark: the photograph was in shade.

## Exteriors 2

**Tan, gray or white walls drawn red or brown** (5 buildings)

- tan: 1452, 1562/2353, 3404
- gray: 2462
- white: 2938

**Glass curtain walls (check that they read as dark glass)** (4 buildings)

- glass: 1784, 5350, 616, 2716

**Long window ribbons between plain bands** (1 buildings)

- banded: 1897

**Red or brown brick drawn pale** (1 buildings)

- brown: 2599

## Exteriors 3

**Tan, gray or white walls drawn red or brown** (6 buildings)

- white: 288, 831, 420
- tan: 2525, 5155, 4097

**Glass curtain walls (check that they read as dark glass)** (2 buildings)

- glass: 563, 1085

**Long window ribbons between plain bands** (3 buildings)

- banded: 611, 2930, 3460

## Exteriors 4

**Tan, gray or white walls drawn red or brown** (3 buildings)

- white: 4890 (+17 parts)
- tan: 1104
- gray: 1850

**Glass curtain walls (check that they read as dark glass)** (4 buildings)

- glass: 1820, 4272 (+8 parts), 4281 (+3 parts), 4285/4287

**Red or brown brick drawn pale** (7 buildings)

- brown: 3454, 1970, 205, 2101, 3910, 1866
- red: 1787

## Exteriors 5

**Tan, gray or white walls drawn red or brown** (28 buildings)

- tan: 1868, 3136, 8, 136, 512, 1443, 2180, 2, 1714, 1778, 1213, 2652, 1841, 586, 842, 4685 (+4 parts), 3800
- white: 704, 1366, 1854, 2110, 64, 960, 462
- gray: 2235, 3828, 3423, 1848

**Glass curtain walls (check that they read as dark glass)** (1 buildings)

- glass: 4586

**Long window ribbons between plain bands** (4 buildings)

- banded: 2382, 2548, 340, 2214

**Red or brown brick drawn pale** (5 buildings)

- brown: 659, 1296, 1896, 2786
- red: 1486

## Exteriors 6

**Tan, gray or white walls drawn red or brown** (5 buildings)

- gray: 2740, 428, 2139
- tan: 696, 319

**Glass curtain walls (check that they read as dark glass)** (2 buildings)

- glass: 999, 4672 (+7 parts)

**Long window ribbons between plain bands** (2 buildings)

- banded: 2452, 4679 (+5 parts)

**Red or brown brick drawn pale** (8 buildings)

- brown: 735, 2218, 2099, 2002
- red: 3415, 3416, 3750, 4207 (+3 parts)

## Exteriors 7

**Tan, gray or white walls drawn red or brown** (2 buildings)

- tan: 2676, 791

## Plain city model (engine)

**Tan, gray or white walls drawn red or brown** (140 buildings)

- white: 1311/1312, 3857, 3105, 541, 3012, 41, 300, 1093, 1571, 1058, 673, 1322, 2016, 2914, 3201, 454, 1419, 2184, 3458, 3628, 4354/4355, 354, 2034, 4042, 265, 1057, 3942, 1736, 2197, 3609, 3457, 222, 245, 1985, 3111, 4115
- tan: 2677, 1334, 2298, 2874, 4456/4457, 87, 1972, 2021, 605, 930, 1384, 1839, 2051, 2173, 2750, 1531, 1803, 2850, 2868, 3093, 1218, 216, 5753, 5784, 1969, 3343, 3799, 2161, 1660, 1968, 2553, 2580/2735, 1806, 2046, 2524, 2616, 3648, 3224, 1177, 1120, 12, 958, 1466, 1574, 2166, 578, 1539, 1769, 2687, 1154, 1082, 1252, 2326, 1133, 3170, 2662, 1040, 242, 1094, 232, 2715, 571, 458, 3599, 3696, 3001, 3087, 1885, 2073, 2467, 2227, 629, 873, 3999, 4004, 749, 3664, 683, 1516, 2737, 982
- gray: 1186, 2424, 2703, 676, 2734, 2925, 127, 1196, 951, 1038, 690, 53, 3439, 848, 15, 1397, 4101, 2515, 2752, 3053, 829, 2103, 1553

**Glass curtain walls (check that they read as dark glass)** (6 buildings)

- glass: 2912, 2332, 5819/5820/5821, 5939/5940/5941, 4223/4224, 4532 (+12 parts)

**Long window ribbons between plain bands** (23 buildings)

- banded: 4462 (+5 parts), 5962 (+31 parts), 5994 (+8 parts), 5756, 6093 (+3 parts), 4359/4360/4361, 5359/5361, 633, 1423, 3613, 677, 1178, 370, 1219, 2522, 2537, 4376/4377/4378, 2539, 3079, 1677, 2759, 3146, 3970

**Red or brown brick drawn pale** (98 buildings)

- brown: 2527, 3188, 4411/4412/4413, 405/2081, 1834, 2533, 5140 (+7 parts), 1902, 962, 4454/4455, 2208/3071, 3736, 4303 (+20 parts), 5278 (+13 parts), 989, 1208, 1487, 1903, 2549, 3236, 3262, 3528, 3570, 3668, 3680, 3732, 3773, 1538/1771, 45/4027, 2727, 5317/5318, 649, 2936, 2027, 3171, 1648/2015, 3387, 1216, 3036, 3851, 925, 3168, 2371, 3553, 2395, 1123, 156, 248, 2487, 671, 1139, 304, 2035, 3776, 1305, 1853, 2402, 2847, 1118, 2444, 2340
- red: 3360, 1336, 3206, 1993, 1014, 1881, 3349, 2822, 5816, 5810, 6078 (+14 parts), 438/4078, 3725, 1893, 1661, 1812, 1184, 1837, 2556, 1404, 1846, 2674, 1256, 1638, 1013, 1039, 3306, 1577, 3083, 3728, 1662, 3347, 3580, 2824, 3207, 3240, 3373

