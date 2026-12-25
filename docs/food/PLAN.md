# Food: the plan

Food comes up all over this city, good and bad. Nobody is ever forced to eat. This is about the food itself: how it looks, how it is served, cooked, sold and eaten.
Words, names, menus and prices belong to narrative (`content/`); this plan only says which dish stands where.

## Dishes and where each is seen

| # | dish | first room | also |
|---|---|---|---|
| 1 | eggs, home fries, buttered rye, coffee | Mercy's lunch counter (W 34th) | Penny Lantern, coffee shops |
| 2 | frank, kraut, mustard, paper boat | frank cart, sidewalk | Penn Station food counter |
| 3 | porterhouse for two, carved against the bone | The Iron Gate Chop House (W 36th) | |
| 4 | grilled beef, banchan, rice, soup | Hanyang House (W 32nd) | |
| 5 | Reuben on rye with a half-sour pickle | Mercy's | |
| 6 | hand-cut pastrami, piled high | Zelnick's | made, three stages; Zelnick's has no room in the build yet, so it stands nowhere in the game |
| then | coffee, pie, egg cream, tuna on rye, slice, knish, pretzel, Italian ice, soup, banquet trays, Royal Cafeteria steam-table food (honestly bad), leftovers, dirty plates | their own shops | |

## How it is made

- **Scans first, hand-made second.** Real food photographed in 3D under CC-BY or CC0 where it is good enough (bread, steak, potatoes, pie, pizza, pretzel), license checked at the source page. Built by our own code where scans fail: eggs, kraut, mustard, pickle, soup, anything wet, thin or see-through, plus all plates and paper.
- **One food material** for everything: photographed color, fine relief, wetness and fat, light passing through thin parts, char that stays dull. It takes the room's own light, never the street's.
- **One picture sheet per place**, so a whole dressed counter is one draw for solid food, one for clear things (yolk film, broth, glass) and one for steam.
- Eating in stages is made by swapping parts (whole, half, scraps), not by morphing.

## Budgets

| distance | what is drawn | triangles per dish |
|---|---|---|
| under 2 m | full | up to 12k, one or two at a time |
| 2 to 5 m | middle | 1.5k |
| 5 to 15 m | small | 250 |
| beyond 15 m | nothing, or plate only | under 20 |

A dressed counter adds at most 3 draws and 25k triangles on High. Low uses the small step close by and the plate only beyond 5 m. Nothing is added before play: sheets load near the place. At most 5 textures and 8 inputs in the fragment stage.

## Order

1. Eggs plate at Mercy's. 2. Reuben. 3. Porterhouse. 4. Coffee, frank. 5. Hanyang table. 6. The shared set. 7. Food in use: grill, steam table, pie case, cart, plates that empty, a lifted cup.

## Who does what

- Food (here): dishes, plates, paper, food material, eating stages, steam off hot food.
- Interiors (two chats): rooms, counters, and the spots where dishes stand; we ask for `food` spots. Streets: carts and the spot on them. Movement: eating and cooking motion. Crowd: who eats. Gameplay: what eating does, always optional. Narrative: names, menus, prices, brands. Engine: the one hook that loads food near a room.

## Checks

The six checks of `PHOTOREAL_STANDARD.md`, in the running game, on High and Low, WebGPU and WebGL2. Verdict words: Pass, Direction passes, Back.

## Known faults, to do when next in the file

- `reuben_eaten.py`, close up: the bitten bread is fluted straight up and down (needs crumb relief), a thin pale edge stands at the front corner of the bite, and the filling is a little soft (its picture has 256 pixels).
- `porterhouse.py`, bone alone: a small pale spot on its left foot, seen close.
- `deli.py`: every slice on the board shows the same line of fat; the bark is too smooth for a pepper crust.
- `city.py`: the souvlaki's onions stand too stiffly; the pastelillos' blisters are pale squiggles; the meatballs could be browner.
