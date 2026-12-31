# Putting food on a table

Standing food lives in `src/food/places.ts`: room id, dish, x, y, z in the room's own frame (metres), yaw (0 = the eater is at +z). It loads within 22 m and goes beyond 32 m.

For a scene, `RoomFood.place(room, name, dishes)` (the `roomFood` object in `src/main.ts`):

    roomFood.place('interior.royal_cafeteria', 'm9', [{ dish: 'pie', x: 6.5, y: 0.75, z: 2.5, yaw: 0 }]);
    roomFood.place('interior.royal_cafeteria', 'm9', [{ dish: 'pie_end', x: 6.5, y: 0.75, z: 2.5, yaw: 0 }]);   // she has finished
    roomFood.place('interior.royal_cafeteria', 'm9', null);                                                  // cleared

It may be called before the room is loaded. The old plate stays until the new one is there. One name uses one picture sheet; coffee, cutlery and ketchup go with any but `home`, `hanyang` and `cart`.

| dish | stages | sheet |
|---|---|---|
| `eggs` | `eggs_half`, `eggs_end` | counter |
| `tuna` | `tuna_half`, `tuna_end` | counter |
| `pastrami` | `pastrami_half`, `pastrami_end` | deli |
| `pastrami_board` (0.46 x 0.29 m; the cut face looks to +x, the cutter stands at +z), `pickle_bowl` (0.24 m across) | not eaten from | deli |
| `reuben` | `reuben_half`, `reuben_end` | counter |
| `pie` | `pie_half`, `pie_end` | royal |
| `ricepot` | `ricepot_half`, `ricepot_end` (crust) | home |
| `porterhouse` | `porterhouse_half`, `porterhouse_end` | grill |
| `hanyang` (the whole table) | `hanyang_half`, `hanyang_end` | hanyang |
| `frank` | one so far | cart |
| `coffee` | `coffee_half`, `coffee_end` | with counter, royal, grill, deli, city |
| `frank_onions` (the pushcart's: red onions, mustard), `pretzel`, `knish`, `pizza_slice`, `coffee_paper`, `buttered_roll`, `ice_pop` | one so far | cart: a dressed cart is one draw |
| `napkin_used` | after the meal, with `eggs_end` and `coffee_end` | with counter, royal, grill, deli, city |
| `bialy` (with butter), `cheesecake`, `egg_cream`, `souvlaki`, `hero_meatball`, `hero_salami`, `pastelillos` (two) | one so far | city |
| `setting`, `setting_wide`, `ketchup` | one so far | with counter, royal, grill, deli, city |

To look at any of them: the room page with `&dish=pie,6.5,0.75,2.5,0` (several with `;`). `?food=0` turns food off in the game.
Does everything stand on something, with nothing in its way (all rooms, half a minute; run it after a room changes): `npx tsx tools/food/stands.ts`.
Free table tops in a room: `npx tsx tools/food/tops.ts interior.royal_cafeteria`. Pictures: `tools/food/shots.mjs`, `tools/food/gameShots.mjs`.

Pictures for the shop screen: `public/food/items/<name>.webp`, 384 px, one camera and light for all, made from these models by `tools/food/items.py`. Load them when the screen opens.

## The story's moments

`src/food/scenes.ts` holds them ready: `serve(roomFood, FOOD_SCENES.m12.half)` is one change, `clear(roomFood, FOOD_SCENES.m12.half)` ends it. To look at one: the room page with `&scene=m12.half;m12.delphine`.

| moment | on the table | in the hand (`roomFood.hold`) |
|---|---|---|
| M12, Mercy's, Teddy at z 8.25, Calloway 8.85, Delphine 4.05 | `m12.served`, `m12.half`, `m12.done` (pie); from Calloway's first line `m12.tuna`, then `m12.tunaHalf`; hers: `m12.delphine`, `m12.delphineHalf` | `fork_held` + `pie_bite` (same frame), `cup_held`, `cup_held_half` |
| M7, Ma's | `m7.dinner`, `m7.eaten`, `m7.wrapped` (his plate under foil at his place); on the sergeant's desk `m7.desk` | `plate_foil` in both hands: origin under the plate's middle, +y up, the rim 0.133 out and 0.02 up |
| M5, the pretzel cart; M10, the coffee cart | what lies on the cart (CartFood) | `pretzel_held`, `coffee_paper_held`; `roll_held`, `roll_held_half` (the buttered roll half in its wax paper, bitten at +z, frame as the pretzel's) |

`interior.herald_lunch_counter#end` is the far end of Mercy's counter, a group of its own that M12 takes over. A room in `ROOM_BUDGET` shares one budget among all its groups, a scene's too: the nearest is served first.

## Guests

`GuestFood` (made in main.ts beside `roomFood`) puts a plate, a cup or both before everybody the sim has sitting at a counter or table, each at its own stage; the twelve nearest a room, one draw, 14,000 triangles. Menus by room or kind of shop: `MENUS`, `menuOf`. It needs `sitting.plate` and `sitting.cup` from Interiors' slots (65834fef5 or later); without them nothing is served. Seats with food of their own in places.ts keep it.
A visit one watches, with Movement's `LunchVisit`: `const f = guestFood.visit(room, seatId, 'eggs' | 'pie')`, then `{ plate: f.plate, cup: f.cup, cupZ: f.cupZ, told: f.told }` into its order, `f.hands(v.meal)` every frame, `f.end()` when he has left. Not yet tried with a live visit.

## Pieces for a hand

`roomFood.hold('fork_held')` gives a piece that moves: `ready` (a promise), `at(matrix)` every frame with its place in the world (null = out of sight), `dispose()`. Game axes, metres:

| piece | origin | axes | rest at Mercy's place setting (room frame) |
|---|---|---|---|
| `fork_held` | on the handle's axis, 80 mm from its end | +z to the tines, +y up out of the hollow side; tines end at (0, -0.002, 0.108), 32 mm across | 2.217, 1.010, 5.425, yaw -1.541 |
| `egg_bite` | the fork's frame: 18 mm of egg on the tines | as the fork | with the fork |
| `cup_held`, `cup_held_half`, `cup_held_end` | middle of the handle's opening, which is about 32 mm high and 21 mm wide | +y up, +z from the handle to the cup's axis, 50 mm away; rim 36 mm above the origin | 2.035, 1.043, 4.980, yaw -0.107 |
| `frank_held`, `frank_held_half`, `pretzel_held`, `coffee_paper_held` | Movement's hand frame: in the fist, 70 mm from the wrist | +z along the fingers, +y out of the palm, the thumb at -x. The frank lies along x, opening up, bitten at -x; the pretzel is flat, bitten at +z; the cup lies along x, its rim at -x | on the street |

Yaw turns +z to (sin yaw, 0, cos yaw). While they are held, the table shows `setting_nofork` instead of `setting` and `saucer` instead of `coffee`, at the same places.

## Street carts

`src/food/CartFood.ts` lays out what each cart sells (`CART_FOOD`, meters in the cart's own frame) and draws it in one draw, one more for its shade and one for the clear panes of a case. It follows the cart, goes away when the cart closes or tips over, and takes its light from the sky, the sun and the umbrella's shade.
Two dishes are made for it: `well_franks` (franks in hot water) and `well_toppings` (stewed onions, kraut).
The carts themselves are drawn by engine (src/engine/vendorCarts.ts, 1f28867a0). `docs/food/cart.patch` only lays the food on them: a hook in VendorProps.ts, open steel frames in place of the dark glass cases in vendorModels.ts, four lines in main.ts. It applies on integration with 1f28867a0 and this branch. `?food=0` leaves the carts bare.

## Zelnick's counter

`case_corned`, `case_beef`, `case_turkey`, `case_tongue`, `case_salami` (sliced, a tray each), `case_slaw`, `case_potato`, `case_liver`, `case_knish`, `case_whole` (two pastramis, two corned beefs), `steam_meats` (the box full), `pastrami_board`, `pickle_bowl`: all on the `case` sheet, so the counter is one draw and one for shade, 24,000 triangles at most. Places: `interior.zelnicks` in `places.ts`, for the room as in interiors-look-74 f21b4ec55 (the counter's face at x 11.11). If the room's width changes, they move with it by hand.
A room's second group (`'interior.zelnicks#tables'`) has its own sheet. Royce Tackett's place stays empty until the scene calls `place`.

## The `more` sheet

`grilled_cheese`, `ham_rye`, `ham_roll`, `cruller`, `potato_salad`, `pickled_egg`, `cold_noodles`, `beef_soup` (seolleongtang: white ox-bone broth, brisket, thin noodles, scallion; its rice in a steel bowl, the lid behind it: 0.26 wide, 0.23 deep), `mung_pancake`, `barley_tea`, `highball` (half full, ice), `beer_short` (half full): one stage each. All of one sheet, so any of them may share a call of `place`. Food can't be seen through: the two bar glasses are the drink, the foot, the rim and a few lights on the wall. Fine from a stool or further, not for a close-up. Item pictures for the foods: `public/food/items/<name>.webp`.

The light swung to the eater's side is one switch: `SIDE_LIGHT.on` in `src/food/light.ts`, `?foodside=0` in the address.

Outdoors a piece from `hold` takes the sky's light, given `sky` and `shut` when RoomFood is made (main.ts does).

Steam rises by itself over `coffee`, `cup_held`, `coffee_paper`, `beef_soup`, `steam_meats` and `well_franks` (the table HOT in FoodSet.ts), one draw a set; half-drunk cups have gone cold.

`found_pan`, `found_pot`, `found_shaker`, `found_colander`: NVIDIA's models on the `found` sheet; they stand in Ma's kitchen (`interior.carmen_apartment#kitchen`).

## Dinner at Ma's (M7)

`pernil` (the burnt shoulder on its platter, 0.40 x 0.27 m, carved at one end), `pernil_plate` (served: pork, crackling, rice with pigeon peas, three tostones), `pernil_plate_end` (eaten), `tostones` (a dish of ten, 0.20 m). All on the `sunday` sheet: one call. `ma_plate` is her clean plate; three lie on the table when no scene is on. Place the dinner under the name `'#table'` and it takes their place; cleared with null, they come back. The table in `interior.carmen_apartment`: top y 11.586, x -1.02 to -0.02, z 6.05 to 6.80.

The whole dinner at her table (one call under the name `#table`, which takes her clean plates away; y 11.586): `pernil` at -0.27, 6.43, yaw 1.75; `ma_sides` (one piece: the bowl of rice in the middle, red beans, a bottle of hot sauce) at -0.55, 6.43, yaw 0; `pernil_plate` at (-0.88, 6.43, yaw -PI/2), (-0.60, 6.68, yaw 0), (-0.60, 6.18, yaw PI), each going to `pernil_plate_end` when eaten.

Light: a room's light points are too far apart to hold the cone of a lamp pulled down over a table. When a room is built, `tops.ts` notes the baked light on its table tops (`shown(id, frame, cells)` and the option `look`, both in the one line of main.ts), and a dish gets at least what the top under it shows. The same gap leaves hands and faces over such a table too dark; the cure for them is in the room's points (every point, not every fourth, near a lamp with a cone).

## Bakery and cake

Sheet `bakery` (NVIDIA's models, CC-BY 4.0): `doughnut`, `bagel` on a small plate, with item pictures, and Zelnick's `deli_bagels`, `deli_rolls`, `deli_loaves`, `deli_sausages`, in the group `interior.zelnicks#bread`.
Sheet `counter` (our own): `cake_slice` on a small plate, `cake_stand` (three quarters of the cake under glass, 0.30 across, 0.24 high), at Mercy's in the counter's own draw.
`FOOD_BUDGET` in places.ts: how many triangles a group may draw at once, where it is not the usual 24,000.

## The pretzel torn in three (M32)

`pretzel_held` is the whole one. `pretzel_torn_a`, `_b` (the two lobes) and `_c` (the knot with both ends) are the same pretzel torn; `pretzel_torn_a_end`, `_b_end`, `_c_end` have one bite gone. Sheet `cart`. Same hand frame as `pretzel_held`: origin where it is held, the piece runs toward +z. Real sizes, about 12 x 10 cm each: a pretzel 16 cm wide does not give smaller ones.
For a cut without a jump, put the pieces in the whole one's frame (move, then turn about y, radians), y unchanged:

| piece | x | z | yaw |
|---|---|---|---|
| a | 0.0693 | 0.0279 | -1.4477 |
| b | -0.0680 | 0.0318 | 1.5105 |
| c | -0.0185 | 0.0389 | 2.3641 |

## Market goods (sheet `market`)

For the food shops of Ninth Avenue, on Exteriors 5's stands: `market_fish` (four striped bass on ice), `market_fish_b` (trout and sardines), each filling a crate 0.48 x 0.40 m; `market_cuts`, `market_cuts_b` (white trays of steaks, chops and a coil of sausage, 0.48 x 0.40); `market_links` (a rail 1.0 m long at height 0, sausages hanging up to 0.55 m below it); `market_loaves` (a board 1.0 x 0.30). They throw no shade of their own: crate, tray or awning does.
`src/food/StreetFood.ts` loads, lights and draws them; exteriors' `longRowFood()` says where they lie (541 to 547 Ninth). `docs/food/market.patch` joins the two: it goes on after claude/exteriors-garment-74 (d6d1fd866 or later) and this branch are together.
