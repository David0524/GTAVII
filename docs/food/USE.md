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
