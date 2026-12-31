# Blind tests

## Where every piece stands (0 computer-made, 100 photograph; photographs of the same things get 93 to 99)

| piece | date | score | version | whose |
| --- | --- | --- | --- | --- |
| house by night | 31 Dec | 22 | join8, exteriors-herald ac4dc6d8b and newer | exteriors 2 |
| road, wet | 31 Dec | 18 | join9, streets 50420983c, weather 4589d276d | streets, weather |
| road, dry | 31 Dec | 15 | join8, streets eb78fae7d | streets |
| trees | 31 Dec | 14 | join8, vegetation 6ae1773d7 | vegetation |
| shop front | 31 Dec | 8 | join8, madison 833f3064c | exteriors 1, interiors |
| car | 31 Dec | 6 | join9, vehicles 1f994e0b4 | vehicles |
| house by day | 31 Dec | 6 | join8, madison 833f3064c | exteriors 1 |
| people | 31 Dec | 4 | join8, crowd 854efbbe4 | crowd, characters |
| whole pictures | 31 Dec | 5 of 5 found at once | rain, McAlpin (nearest), W 34th, park, W 23rd | all |
| whole pictures | 31 Dec | 3 of 3 found at once | 20:45 nearer (97 % sure), sunset under the canopy (99), church at W 29th by day (97, "the strongest of the three") | all |

Photographs are only looked at. None is kept in this repository: links, authors and licenses stand in `refs.json` (oversight, 31 December).
A new line for every new test, the old ones stay. Now and then one of our older pictures goes along, to see that the scale stays the same.
Priorities (oversight, 31 December): 1 near road, 2 people, 3 mirrored surroundings with the house by day.

Rules (oversight and look critic, 31 December). Whole pictures: ours hidden among photographs of streets, a NEW helper each time who knows nothing; a pass is a picture taken for a
photograph, or found out only by searching. Single things: crops of one road, house, car, person, tree, shop among photographs of the same thing; the helper gives each a number from 0
(computer-made) to 100 (photograph), so that every chat sees its own number move. Film and sensor grain, lens blur and compression don't count, for or against, and are never added to
win; the grain of a material counts. Every test is written down here, lost ones too. Tool: `tools/look/blind.py`; the key never lies in the helper's folder.

## Test 1: after rain, 18:10

After rain, 18:10 (`shots/look/candidates/after_rain_1810_join9.jpg`), the picture I held for the nearest to a first pass, was mixed among seven modern photographs
of streets (the photographs are named in `refs.json` with link, author and license: 11b, 12a, 01a, 03a, 10a, 02a, 08a), all cut to 1280x720. A helper who knew nothing about it was asked
which are computer-made. Answer: ours, at once, 99 % sure; the photographs 97 to 99 % right. So: NO pass, and not near one.

What gave it away, in the helper's order, and whose it is:

1. The near road, the lower 40 % of the picture: cloudy blotches, no asphalt grain, no stone chips, no manhole covers, no litter (streets, weather). `near_road.jpg`: ours; compare photograph 05a.
2. People: stiff, plain single-colored clothes, almost no folds, helmet hair, few bags (crowd).
3. Water: patches don't follow the road's shape; no water in ruts and along the curb; no sharp mirror in puddles, no dull drier asphalt between (weather).
4. The white van: plain panels, no seams, dirt, trim (vehicles).
5. Cab and cars behind: little gloss, weak contact (vehicles).
6. Shop windows by day: no street and sky mirrored in the glass over the room (exteriors 1, interiors).
7. Upper windows: the same dark pane again and again; every real pane hangs a little differently and mirrors something else (exteriors).
8. The pale wall: stains as even streaks instead of from sills and ledges (exteriors 1).
9. Light: flat shade, no deep darks under awnings and cars (baked light, engine). (The helper also named missing film grain and equal sharpness: not counted.)
10. Curbs and poles too clean, sidewalk without clutter (streets).

Good, by the same eye: composition, proportions of the houses, the shadow on the facade, the lettering, the haze down the avenue.

From now on a picture is called a pass only when such a helper, each time a new one, takes it for a photograph or needs to search for the reasons. The first two points come before everything else.

## Test 2: four of ours among five photographs

Ours: McAlpin from the island (join8), W 23rd from the sidewalk at 20:45 (join9), W 34th at sunset (join8), Madison Square across (join8). Photographs: 12a, 09a, 12b, 06b, 01b. New helper.
All four found at once; all five photographs right. Certainty: McAlpin 94 %, W 23rd 96, W 34th 97, park 97.

| picture | what gave it away first | what looked truly photographic |
| --- | --- | --- |
| McAlpin | people like dolls; cars as shells with flat windows; empty even ground; lamps that light nothing around them; lit windows all one yellow | the hotel's mass and cornice, the red letters, the view upward ("the upper half would pass on a quick look") |
| W 23rd | the green post like plastic, the paper on the right post painted on; the man at the shop; empty pale rooms; spots spread evenly on the sidewalk; no warm pools before the windows | the front cab with bumper, plate and lamps; the dusk sky; the receding lamps |
| W 34th | toy cars that mirror nothing; people; a tame sun; road without grain; no long car shadows toward us; mannequin flat behind the glass | gold on the center lines, the haze in the canyon |
| park | leaves as flat cut-outs; crowns like paper scraps; lawn without blades; benches all alike | the bark of the big trunk, the haze between trunks, the mood |

Common to all: people and cars too simple; glass without real reflections; too little between the darkest and the brightest; surfaces too clean or evenly dirty.

## Test 3: single things, first round

Eight crops of ours among nine photographs of the same things (list below), a third new helper. 0 = computer-made, 100 = photograph. All seventeen named right; the photographs got 93 to 99.
The two crops with FRANKLY ORANGE on them share a source and may have given each other away; next time one of them only.

| thing | number | whose | what gave it away, first things first |
| --- | --- | --- | --- |
| house by night (McAlpin) | 22 | exteriors 2 | lit windows one cream color, flat as cards; letters evenly orange, no glow on the brick; brick without stains or street light fading upward |
| road, wet | 18 | streets, weather | soft smeared blotches without edges; no stones where it is nearest; reflections with ragged borders that follow nothing |
| road, dry | 15 | streets | the crack a soft gray drawing without depth; blobs along it at even distances; no stones, gum, litter; stripy light under the tree |
| trees | 14 | vegetation | leaves as large flat clusters; bark in regular ridges with a smooth outline; branches like tubes, few twigs |
| shop front | 8 | exteriors 1, interiors | large blank planes with perfect edges; glass with a simple flat image; blotches on the pillar instead of wear at corners and foot |
| car (cab at 6 m) | 6 | vehicles | hood mirrors nothing; lamps as evenly glowing disks; the white van behind flat panels; tire pasted on the road |
| house by day (186 Fifth) | 6 | exteriors 1 | brick one even tone; windows alike, no depth, no sky in them; no crisp shadows under sills and cornice |
| people at 4 m, from behind | 4 | crowd, characters | stiff waxy hands; print flat over the dress, thick hem; trousers with a plastic sheen; weak shadows at the feet |

Crops: road wet after_rain join9 (.36,.68,.72,1); road dry flatiron join8 (.10,.72,.42,1); house night mcalpin_island join8 (.33,0,.68,.62); house day flatiron join8 (.72,.24,1,.62);
car walk_23rd join9 (.74,.52,1,.80); person walk_fifth join8 (.20,.48,.45,.98); tree park_across join8 (.60,0,.95,.66); shop walk_fifth join8 (0,0,.32,.62).
Photographs: 11b, 08a (road); 01a, 03a (house); 06a, 06b (car); 08a (person); 09a (tree); 02a (shop).

## Test 4: three whole pictures among five photographs (31 December)

Ours: near_dusk_2045_join9, sunset_canopy_join9 (both `shots/look/candidates/`), and the church at W 29th by day (`shots/exteriors/fifth/marble_5_day.jpg` of claude/exteriors-fifth-74, bf82f8b9c;
newer work on the church, 782611085, is not in it). Photographs not used as whole pictures before: 04a, 05a, 11a, 13a, 13b. New helper. A weakness of this round: no new photographs could be had
(Wikimedia Commons refuses for the moment), and the five are close views and two interiors, none a wide street, so wide views alone could have given ours away.
All three found at a glance, all five photographs right at 99 %.

| picture | sure | what gave it away first | what looked truly photographic |
| --- | --- | --- | --- |
| 20:45, two steps nearer | 97 | people stiff and placed on the ground; the big gray wall even, its windows clean cut-outs; road smooth, cobbles fade into asphalt without an edge; shop light barely reaches the sidewalk | sky, receding lamps, exposure, the brick corner with its lit sign |
| under the canopy, sunset | 99 | the canopy's blank underside and pale lamps; milky windows, smeared stone; garbage bags barely grounded; cab's paint mirrors hardly anything; no long shadows on the paving | glow of the sun, composition, the uneven bright panes on the dark tower |
| church, W 29th, day | 97 | the tan houses' windows as flat brown rectangles; stone in one tone, hardly any soot or stains; cars and small people in like brown coats; shade evenly filled | proportions, view upward, sky, cast shadows, the far tower ("cropped to steeple, sky and tower, it might fool me briefly") |

Common to all three: large surfaces have no history of their own, glass has nothing believable in or behind it, people look placed rather than caught.
