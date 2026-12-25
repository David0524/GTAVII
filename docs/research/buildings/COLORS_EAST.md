# Wall colors, Broadway and east: twenty-four fronts

Measured in color photographs printed in the city's public landmark reports (2004 to 2025), and read in their text. Numbers are the
wall divided by a known surface in the same picture, linear light, red / green / blue. "R:B" is how much redder than that surface.
Repeat: `python3 tools/research/color.py batch tools/research/color_east.txt sheet.png`. The pictures are never committed.

**How far to trust it.** Brightness counts only where two pictures agree; exposure falls off between street and upper floors.
Present-day walls are cleaned more often than those of 1974, so take these as the clean color and let the city soot darken it.
Nobody has yet compared these numbers with the running game.

| Building | Game | Owner | Wall, in words (source) | Measured against | Picture 1 | Picture 2 | Firm? |
|---|---|---|---|---|---|---|---|
| Madison Belmont, 181 Madison | 1986 | exteriors 6 | Variegated pink-red brick, red metal window frames; red terracotta ornament; gray stone frame, black and gold ironwork below (LP-2425) | the gray stone frame | 1.17 / 0.81 / 0.58, R:B 2.0 | 1.20 / 0.75 / 0.53, R:B 2.2 | yes, color and brightness |
| Hotel Wolcott, 4 W 31st | 435 | exteriors 1 | Pink-red brick panels in gray-beige limestone, green copper roof and cornice, green iron balconies (LP-2423) | its limestone | 0.59 / 0.41 / 0.47, R:B 1.3 | 0.74 / 0.48 / 0.59, R:B 1.3 | color yes; brightness about half of the limestone |
| Stewart & Company, 402 Fifth | 3593 | exteriors 4 | Blue and white glazed terracotta: pale gray-white from the street, small blue squares and flowers between the floors, blue-green grounds in the cornice; light smooth cladding on the two lower floors, put on between 1940 and the late 1970s (LP-2185) | sidewalk in sun, lower cladding | 1.10 / 1.16 / 1.23 | 0.93 / 0.98 / 1.05 | yes: about as light as the sidewalk, a touch cooler |
| Fashion Tower, 135 W 36th | 868 | exteriors 5 | Tan brick (LP-2688); golden tan stone on the lower floors, paler gray-cream terracotta above | its golden stone | terracotta 2.03 / 2.32 / 2.99, R:B 0.68 | 1.27 / 1.47 / 1.86, R:B 0.68 | color yes: base clearly yellower; brightness no |
| Engineers' Club, 32 W 40th | 1787 | exteriors 4 | White marble base, corners and window frames, dark red brick between (LP-2429) | its marble | 0.34 / 0.18 / 0.16, R:B 2.2 | 0.54 / 0.32 / 0.33, R:B 1.6 | red yes; brightness a fifth to a third of the marble |
| Lord & Taylor, 424 Fifth | 1850 | exteriors 4 | Gray brick, slightly warm; pale stone colonnade on top, green copper cornice; lower two floors limestone, painted buff by 2003, date not known (LP-2271) | its painted base | 0.32 / 0.29 / 0.27, R:B 1.2 | 0.24 / 0.20 / 0.17, R:B 1.4 | gray-brown yes. In sun much darker than the base; a third picture under cloud shows them equal (0.98) |
| 275 Madison | 1374 | exteriors 6 | White brick strips, black terracotta window strips, polished black granite base with silver ornament (LP-2286) | light stone of the house next door | 0.89 / 0.97 / 0.96 | 1.52 / 1.52 / 1.52 | neutral white yes; brightness no |
| Martha Washington Hotel, 30 E 30th | 3328 | exteriors 6 | Pale salmon-pink brick over a gray base; the base was painted at some time (LP-2428) | its gray base | 1.95 / 1.77 / 1.87 | 1.50 / 1.26 / 1.28 | clearly lighter than the base; slight pink |
| Emmet Building, 95 Madison | 3693 | exteriors 6 | Cream terracotta all over, dark window strips (LP-2603) | sidewalk | 0.93 / 0.90 / 0.86 | 1.24 / 1.34 / 1.36 | about as light as the sidewalk; tint not settled |
| Hotel Seville, 90 Madison | 3416 | exteriors 6 | Red brick, striped with limestone on the lower floors, cream window frames, near-black metal bay windows (LP-2602) | its stone | 0.56 / 0.26 / 0.26, R:B 2.2 | 0.80 / 0.60 / 0.59, R:B 1.4 | red yes; brightness a third to two thirds of the stone |
| Union League Club, 48 Park | 2719 | not built by hand yet | Red brick over a gray limestone base, corners and window frames (LP-2389) | its limestone | 0.89 / 0.55 / 0.54, R:B 1.7 | 1.06 / 0.64 / 0.66, R:B 1.6 | yes, color and brightness |
| St. Louis Hotel, 34 E 32nd | 3347 | not built by hand yet | Red brick, limestone, green metal bay windows and dormers (LP-2533) | its stone | 0.54 / 0.27 / 0.27, R:B 2.0 | 0.79 / 0.38 / 0.44, R:B 1.8 | red yes; brightness a third to a half of the stone |
| Hotel Mansfield, 12 W 44th | 3349 | not built by hand yet | Red brick, cream stone base, orange-brown bay windows, green copper on top (LP-2517) | its base | 0.70 / 0.32 / 0.33, R:B 2.1 | - | one picture only |
| 47 to 55 W 28th (Tin Pan Alley) | 2501, 1402, 1411, 505, 1053 | exteriors 1 | Painted fronts, gray-beige with dark gray-green cornices in 2019 (LP-2626 to 2630). **Paint: says nothing about 1974** | - | - | - | no |

## Ten more (built by hand so far: Pershing Square and 500 Fifth, both by exteriors 4)

| Building | Game | Wall, in words (source) | Measured against | Picture 1 | Picture 2 | Firm? |
|---|---|---|---|---|---|---|
| Graybar, 420 Lexington | 5550 | Tan brick, bricks mixed from orange-tan to gray, light gray joints; limestone base and three portals; some window strips filled with black brick; gold-colored panels over the north entrance (LP-2554) | its limestone | 0.81 / 0.68 / 0.61, R:B 1.3 | 0.93 / 0.82 / 0.76, R:B 1.2 | yes: warmer than the limestone, a fifth to a third darker |
| Yale Club, 50 Vanderbilt | 3421 | Tan-gray brick between a limestone base and glazed terracotta on top; copper cornice; side wall to the west red brick (LP-2579) | its limestone | 1.57 / 1.62 / 1.83, stone partly soiled | 0.79 / 0.80 / 0.80, R:B 1.0 | tint yes: no redder than the limestone, so gray-beige, not yellow; brightness no |
| Pershing Square Building, 125 Park | 5068, 5066 | Bricks of many colors, cream to brown to gray, laid in patterns, made to look old; colored terracotta; pink-gray granite at the street (LP-2556) | its granite | 0.92 / 1.01 / 1.03 | - | one picture, near the street. From across the street the brick reads warm brown-gray |
| 18 E 41st St | 3711 | White glazed terracotta piers, beige spandrels with blue details, brown brick side walls (LP-2581) | its white piers | spandrel 0.54 / 0.41 / 0.32, R:B 1.7 | 0.66 / 0.51 / 0.41, R:B 1.6 | yes: spandrels about half as light as the piers and clearly browner |
| Haskins & Sells, 35 W 39th | 998 | White glazed terracotta base with yellow marble and red roundels; blonde brick above, terracotta top (LP-2417) | its terracotta | 0.94 / 0.92 / 0.91 | 1.22 / 1.22 / 1.18 | yes: the brick is as light and as neutral as the terracotta |
| Barbey Building, 15 W 38th | 1662 | Red brick frame, red terracotta grid, a little paler and more orange than the brick (LP-2687) | light stone front next door | brick 0.59 / 0.29 / 0.26, R:B 2.2; terracotta 0.72 / 0.46 / 0.39, R:B 1.8 | - | one picture only |
| Burrill House, 36 E 38th | 3209 | Red brick, limestone base and window frames gone brown-gray, copper balustrade gone green (LP-2326) | light stone house next door | 0.50 / 0.28 / 0.27, R:B 1.8 | 0.54 / 0.30 / 0.30, R:B 1.8 | yes, color and brightness |
| Penn Club (old Yale Club), 30-32 W 44th | 1881 | Red brick with glazed dark headers, white terracotta, green copper cornice and roof (LP-2379) | its white terracotta | 0.25 / 0.16 / 0.23 | 0.43 / 0.24 / 0.30, R:B 1.4 | red and dark: a fifth to a third of the white. The slides are faded to purple: tint not to be used |
| 2 Park Avenue | 4751, 4749, 4750, 4745 | Gray-brown brick; ochre stone base; ochre terracotta bands on top broken by blue-green, purple-red and black (LP-2186) | - | - | - | words only: base and brick never stand in the same light |
| 500 Fifth | none | Buff brick, limestone and terracotta of nearly the same warm gray-beige; light green metal between the windows of floors 2 to 4; black granite and gold at the entrance (LP-2427) | - | - | - | words only: the report's pictures are tinted warm |

**What the red brick fronts share.** Against clean limestone in the same light, the red brick of eight buildings is 1.3 to 2.2 times redder and
about 0.2 to 0.7 times as light. A game brick outside that range, seen beside limestone in the same light, deserves a second look.

**Tan brick is built too red.** The game makes its tan towers by tinting the red brick, and they stay 2.0 to 2.4 times redder (red against blue) than its
limestone. Real tan and blonde brick beside limestone or pale terracotta: 1.0 to 1.4 (Graybar 1.2 and 1.3, Yale Club 1.0, Haskins & Sells 1.0, Lord & Taylor's gray brick 1.2 and 1.4),
and 0.7 to 0.9 times as light. Read from the plans, December 25, soot not counted; checked against the photographs:

| Building | Game | Built: redness, lightness | Photograph |
|---|---|---|---|
| Chanin Building, 122 E 42nd | 4487 | 2.4, 0.13 | pale buff brick (1980s, LP-0993) |
| Pershing Square, 125 Park | 5069 | 2.3, 0.09 | pale tan to brown-gray, about as light as its granite (1980s, LP-2556) |
| 50 E 42nd | 4225 | 2.2, 0.11 | dark gray-brown above a light stone base (1980s): lightness fits, the red does not |

A tan close to Graybar's is about 0.87 / 0.75 / 0.68 of the limestone, so 0.34 / 0.26 / 0.19 in linear light. Limestone in the game is 0.39 / 0.34 / 0.28, `brick_paint` 0.32 / 0.27 / 0.14
(needs a tint of about 1.0 / 0.96 / 1.3), `brick` 0.20 / 0.09 / 0.05 (would need 1.7 / 3.0 / 3.7, which would also stretch its red spots).

## Words only: three reports with black and white pictures

| Building | Game | Wall, in words (source) |
|---|---|---|
| Socony-Mobil, 150 E 42nd | 5824 to 5830 | Tower of stamped stainless steel panels; base of opaque blue glass, called dark and somewhat reflective, framed in stainless steel, on granite piers (LP-2117). The steel had tarnished before a later cleaning: dull silver, not bright, is the likelier look for 1974, which is a guess |
| Bowery Savings Bank, 110 E 42nd | 1676, 1104 | Smooth Ohio sandstone on 42nd Street, with pink granite columns and dark green marble between the windows. The 41st Street side: sandstone only on the first story, above it a matching **buff brick**, spandrels in a herringbone pattern; granite base (LP-1912) |
| Wilbraham, 284 Fifth | 3317 | Red Philadelphia brick, warm brownstone, cast iron. Roof slate at first, copper by the time of the report of 2004; which one in 1974 is not said (LP-2153) |

Every color report for this area is now used. Buildings not in any report wait for Wikimedia.
