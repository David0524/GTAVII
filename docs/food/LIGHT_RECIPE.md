# Why the item pictures look better than the counter

Board 25 (`tools/food/items.py`) is **not** the game's renderer. It is the game's models and textures, unchanged, drawn by Blender's path tracer (Cycles, 48 samples, denoised). Boards 22, 23, 26 and 27 are the game.

## What was switched off, and how much the picture changed

Two dishes, 384 px, one thing off at a time (board 28). Mean change of brightness per pixel, 0 to 255; part of it is overall brightness, so read the order, not the decimals.

| switched off | pastrami | breakfast | what is lost |
|---|---|---|---|
| tone curve (plain sRGB instead) | 14.0 | 13.7 | clean whites and deep darks at once; everything turns yellow and flat |
| light from one side (same light from everywhere) | 12.4 | 11.9 | volume; the food lies on the plate like a print |
| cast shadows (light stays) | 10.2 | 7.6 | the plate floats, meat and bread glow from inside |
| light bounced between things | 4.1 | 3.1 | warmth in the darks |
| gloss | 2.8 | 3.3 | wet yolk, butter, pickle |
| soft edge of the shadow (point lamp instead) | 2.4 | 2.1 | little; hard shadows look like sun, not like a room |
| light through the food | 1.0 | 0.9 | hardly seen at this size |

## The set-up

- Key: one square lamp, 0.8 of the dish's size, 3.1 dish sizes away, so about 15 degrees wide; from behind left, 45 degrees up; color (1, .90, .76).
- Fill: a lamp twice as wide, front right, 31 degrees up, a quarter of the key's light where it lands, color (.86, .92, 1): cooler than the key.
- Around: even warm light, 0.42. On a level surface: key 1.45, fill 0.28, around 1.32. So the key is only half of all light; it is its **shadow** that shows.
- Ground: mid beige (.52, .45, .36), darker than a white plate, so china reads white.
- Tone: AgX, medium high contrast, +0.35 stops.

## What the game has at Mercy's counter, 14:00

- Light from the traced room: from above 0.667, key 0.80 at 44 degrees: a similar share. The numbers are not the difference.
- No cast shadow from the key on the food: food uses four side values and one from above per vertex, a soft guess. The counter under it gets one soft quad. Neither the plate on the counter nor the sandwich on the plate throws a real shadow.
- The mirror in wet things is a formula (ceiling, lamps), not the room.
- Tone: the game's own HDR look.

## What I would try, in this order

1. Tone curve: the same pictures through the game's look and through this one, side by side (look critic).
2. One real shadow from the room's strongest lamp in the 2 m around the player, soft over about 15 degrees, for food, hands and counter (interiors, engine; cost to be measured).
3. A fill a little cooler than the key, where the room's trace allows it.
