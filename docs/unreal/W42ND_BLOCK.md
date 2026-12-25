# W 42nd Street, Seventh to Eighth Avenue, front by front

For the Unreal version: the second place after Fifth and W 23rd. Summer 1974, by day and at 21:30.

- **This page** says what was there, how sure that is, and what the picture needs.
- **[w42nd_seventh_eighth.json](w42nd_seventh_eighth.json)** holds the numbers of our own fronts: outlines, heights, sidewalk level, materials with colors and areas, every word with place, size, color and make, every lit surface, marquees and doors. Made by `npx tsx tools/unreal/block_sheet.ts` from the browser's finest version; never edit it by hand.
- Evidence and links: `docs/research/buildings/42nd_street_notes.md`, `NEW_HOUSES_WEST.md`, `THEATERS_1974.md`, `STREET_FURNITURE_1974.md` on `claude/building-research-74-west`. Photographs are references only: never textures, never committed.
- Real names below are for finding the evidence. In the game stands **our name**.
- No photograph dated summer 1974 was found. "1972" and the like is the year of the picture. **[sure]** two dated pictures or a report, **[likely]** one, **[guess]** ours.

Nothing here has been seen in Unreal.

## The street

| | |
|---|---|
| Axes in the data | meters, x east, y up, z south. North fronts stand at z -1564.4, south fronts at about -1534 |
| Between the fronts | about 30 m: sidewalks 6.3 m on each side, roadway about 17.5 m |
| Fall of the ground | downhill from Seventh to Eighth in our terrain: about 2.3 m along the north fronts (3.6 to 1.3), about 4 m along the south fronts (3.6 to -0.3); each house's sidewalk level is in the data (`sidewalkY`) |
| Traffic | two ways, double yellow line |
| Skyline | movie houses and shops low (8 to 27 m); one white office tower on the south side (60 m), a hotel tower behind the north side |

## What makes the picture (order of importance)

Light meters of 1974 do not exist; the ratios come from our baked version, which oversight judged right, and from one night photograph (Eighth and W 41st, 1975).

1. **The sidewalk under a marquee is the brightest ground in the city.** Mean gray in our picture at 21:30 (0 to 255): 120 to 146 under the marquee, 80 ten meters before it, 59 away from it.
2. **Upper floors nearly black,** a lit window here and there. The roadway dark, with little reflection when dry.
3. **Each bulb is by far the brightest thing on the marquee.** The metal ceiling round it shows a bright circle that fades to duller cream, with seams and dirt. Never one even glowing sheet.
4. **The shops differ.** One shut behind a grate, one yellowish, one bluish, one half dark, posters inside the pane, somebody in the door. Goods must be real objects: racks of clothes with folds, not flat slabs.
5. **The north side is a wall of signs:** box signs at right angles over the sidewalk, three to five in 40 m near Eighth [sure, 1971], upright signs up the walls, boards on the second floor.
6. **People.** The block was crowded at 21:30: groups under the marquees, a line at a ticket booth, people walking three and four deep. Cabs in both directions with drivers inside. Adults only.

## The marquee, piece by piece

Same build for all; sizes per house are in the data (`marquees`, `lights`). Sizes and spacings are what we built by eye against the photographs, not measured; only rows marked [sure] are proven.

| Part | Size | Material |
|---|---|---|
| Underside | 3.65 m above the sidewalk, 3.6 to 3.8 m out | pressed metal, cream paint gone brown, seams every 0.9 to 1.2 m, dark metal strips between the rows of bulbs |
| Bulbs below | rows about 0.45 m apart, bulbs about 0.45 m apart in the row; bare, 6 to 10 cm across, warm white | about 1 in 11 dead, no two equally bright, sockets visible |
| Front edge | an enamel band above and below the letter board, each with one row of bulbs every 0.24 m [sure for bulbs all round, 1972 and 1973, lit by day too]; about 1 in 15 dead | enamel, scratched, rust at the seams |
| Letter board | 1.3 to 1.9 m high, three lines | opal glass over tubes; one pane in twelve much dimmer |
| Letters | loose cast or plastic letters on rails, 0.3 to 0.43 m high; black, one line red | uneven gaps, one or two crooked, now and then one missing or borrowed from another set. A thin shadow on the glass |
| Name on top | red, white, gold or green tubes on a stepped enamel panel | tube 1.5 cm, painted letter behind it |
| Hangers | rods from the wall 2.5 m above the box | rusty |

Light color of bulbs: warm white, linear ratio 1 : 0.76 : 0.42. Our strengths for the baked light (`lights`, a lit shop window is 1): underside 3.2, letter board 1.1, box sign 0.6, upright sign 0.5, neon line 0.35.

## North side, from Seventh Avenue west

| # | Our name, data id | What stood there | Front | Signs | Differs in our front: change in Unreal |
|---|---|---|---|---|---|
| 1 | THE BALLYHOO, `ballyhoo` | Rialto house of 1935 [sure] | pale curved corner, bands of windows | red board bent round the corner over the street, bowling lanes 1972 and 1973, orange drink by 1975 [sure]; marquee full of yellow bulbs; shops below: cigars, film, fruit drinks | the photographs show pale fluted piers between the windows; ours has plain bands |
| 2 | THE LITTLE VALOR, `house207` | Victory, 1900 [sure] | brick and brownstone, no stoop any more | name on the marquee, upright sign, and above it a tall yellow board praising the street's movies (1971, 1973) [sure] | the yellow board stands beside the corner house in ours; it belongs above this marquee. No upright sign yet |
| 3 | THE MADRIGAL, `house213` | Lyric's narrow way in, 1903 [sure] | brownstone, busts, 6.4 m wide | upright sign, marquee | upright sign missing |
| 4 | THE CORMORANT and THE DAPHNE, `twin215` | Times Square and Apollo, one front, 1920 [sure] | limestone, six columns above the marquees | two marquees, green upright sign; scaffold boards before the western part [likely] | scaffold boards missing |
| 5 | THE VELVET MOON, `moon` | Selwyn, 1918 [sure] | six floors, white terracotta over brick, balustrade | pink upright sign with a crescent, marquee; snack bar beside the doors | none known |
| 6 | shops, `loft233` | 233 to 239, plain loft [likely] | gray-brown, six floors, six even bays | boards over all shops, boxes at right angles | second-floor boards |
| 7 | HOTEL DICEY, `inn241` | low way in to the hotel, 241 [sure]; its wall is not readable | two floors, flat canopy, tower behind | red hotel sign (1973) | wall color is a guess |
| 8 | MUDDLE'S, `shop243` | sporting goods, 243 [sure] | cream banded masonry, one arched window two floors high | red script band; tall upright sign well above the neighbors | none known |
| 9 | shops, `loft245` | 245 to 247 [likely] | pale stone, narrow, wide, narrow bay, carved parapet | luggage, shoes, steak | none known |
| 10 | THE BOUDOIR, `house249` | Harem, 1970 [sure] | one bay, two big arched windows, a band of chevrons between | broad three-sided marquee, black band | wall is tan-pink, ours a little too red |
| 11 | shops, `loft251` | the tall brown loft [sure] | seven floors, windows of many panes, pale caps on the piers | soda and steak upright at the east edge; travel, cameras, books | some panes tilted open, a black banner higher up |
| 12 | WEST SOOCHOW, `house255` | Chinese-American restaurant [sure, 1975] | dark painted brick, five floors | big neon sign; a white board with a red arrow on the blank west wall | the pale two-floor porch with a low gable over the shop, strings of small flags and the arrow board are missing |
| 13 | shop, `low259` | low house [sure] | three tall arched windows of many dark panes | cigars, books | none known |
| 14 | the corner row, `corner660` | 660 to 666 Eighth [sure] | long, low, white, **rounded corner**, dark cornice line | orange drink, barber with pole, yellow bus terminal and subway board, drug store in blue on white; two very large boards on steel legs | ours has a square corner, one roof board, no air ducts on the roof, no barber pole |

## South side, from Seventh Avenue west

| # | Our name, data id | What stood there | Front | Signs | Differs in our front: change in Unreal |
|---|---|---|---|---|---|
| 1 | the corner, `corner200` | low corner under stacked boards [sure, 1972 to 1975] | shops, boards from the first floor to the roof | soda, beer, pizza, bar in red neon | a very large painted soda board stood on the avenue side in 1972 |
| 2 | shops, `dark206` | two or three narrow dark houses [likely] | three floors, two long white sign bands | | none known |
| 3 | THE NEW ROTTERDAM, `rotterdam` | New Amsterdam, 1903 [sure] | gray limestone, ten floors, 6.5 m wide on the street, one great arch, red tile roof | cream upright sign with a **square clock on top** (1972 to 1977); painted wall over the neighbors' roofs, praising the street | upright sign has a dark ground in ours, a cream one in the photographs |
| 4 | the boarded arcade, `screen216` | a movie house opened here on July 24, 1974 [likely; one source says November] | flat gridded screen above the shop | before that day: boards, POST NO BILLS. From that day: red sign and a marquee | the change on July 24 is not built |
| 5 | locks, `stone218` | narrow house, 1903 stone or a tan grid: not settled | | | guess |
| 6 | the white tower, `white_base` | offices, 1914 [sure] | white terracotta, 24 floors, arched top, set back | shops at the street | shop names are ours; signs there are a guess |
| 7 | THE PHARAOH, `house226` | Harris, 1914 [sure] | stone, one tall arched window above the marquee | name in red on the marquee | none known |
| 8 | PLAYTORIUM and HOBART'S MUSEUM, `arcade228` | the penny arcade [sure, 1977] | pale patched stucco, two rows of small windows | one long white sign between two smaller ones | none known |
| 9 | EQUALITY, `house234` | Liberty, 1904 [sure] | a slot hardly wider than its marquee | **yellow upright sign with red letters** (1972, 1977) | ours has a flat picture board with two paper shapes: replace it by a painted board with a real scene, no recognizable face, and hang the yellow sign |
| 10 | THE GILDED LYRE, `lyre` | Empire, 1912 [sure] | cream glazed terracotta, an arch three floors high | white marquee across the arch | glaze needs a soft shine |
| 11 | ROCOCO and TELETRACK, `loft244` | burlesque and off-track betting [sure, 1971 and 1972] | brick loft, six floors, a gold metal grid over the second floor | two tilted boards, red on yellow and blue on white; red, white and blue bunting at the betting shop | bunting missing |
| 12 | books, `low250` | bookshop [likely, 1978] | low | | none known |
| 13 | THE PALISADE, `palisade` | Anco, 1904 [sure] | low, windowless, bland stucco | name board standing on the marquee, bulbs | none known |
| 14 | LUCKY QUARTER, `low258` | arcade in the story; house not known | low | | guess |
| 15 | FRUGAL SAVINGS BANK, `savings_bank` | the bank of 1901 [sure]; empty, its end decided on August 5, 1974 | granite temple, arched windows | closed notice, no lights | none known |

## Second floors

The photographs and later pictures show boards on nearly every second floor. Ours has too few. Lettering only: DANCE LESSONS, BILLIARDS, GYM, ROOMS, TAILOR, PHOTO STUDIO, a school for bridge (already at `dark206`). A third of these windows lit, in different whites, blinds half down, a fan in one. New wording goes to narrative first.

## Sidewalk

- Concrete flags with dark patches, gum spots everywhere, steel gratings along the curb [sure, 1973]; pale curb with a yellow-brown tint [sure, 1974].
- Within one meter of the curb: hydrant with a black barrel and silver-gray dome, meter on a thin pole, round battered trash basket, phone booths of several kinds, sign pole. The walking space behind stays free [sure, 1974].
- Street name signs yellow with black letters [sure, April 1974]. DONT WALK in orange-red words without apostrophe. Lamp poles gray with a quarter-circle arm.
- Garbage bags at the curb: black plastic with folds, creases and a shine, tied necks. Ours read as rocks.
- Handbills and newspapers on the ground, more near the marquees.

## Materials

Colors in the data are linear. A wall's real color is texture mean x `tint` x `vertexColorMean`; the texture paths point into `public/`.

| Kind | Reflectance |
|---|---|
| Limestone, white terracotta, dirty | 30 to 55% |
| Brick | 15 to 30%, soot-dark 8 to 15% |
| Dark enamel | 6 to 10% |
| Sidewalk / asphalt | 25 to 40% / 8 to 12% |

## What cannot be exported from the browser version

These looks are made in shader code; the data marks their materials with `madeInShader`. Each needs a real replacement:

| Material | What it does now | In Unreal |
|---|---|---|
| `glass`, `shopglass` | a painted room behind every pane, goods as noise patterns | real shop interiors for shops the player can stand at; shallow rooms with real props elsewhere |
| `globe` | lamps, tubes and opal glass that wake at dusk | emissive materials driven by the clock |
| `streak`, `halo`, `spill`, `pavespill` | soot runs and fake light pools | decals for soot; real light instead of the pools: **leave them out of the export** |
| `clockhand` | clock hands turned by the game's clock | two moving parts |
| `paint`, `bag`, `awning`, `gate` | chipped paint, plastic, cloth, metal slats | PBR textures |
| masonry | weather and grain added over the texture | baked into the textures or a master material |

All lettering is geometry (flat triangles) without its own texture: it exports, but better as decals or cut letters with real thickness for marquee boards.

## Next to this block

Eighth Avenue between W 40th and W 41st (`eighth636`, `eighth630`, `eighth620`) was rebuilt on December 25 after color photographs of 1973 and about 1977 and one night picture of 1975; it is the best documented corner nearby and the one with proven night lighting.
