# A lit sign has to light its street

> **On hold since 30 December 2026, 11:30.** Baked light now bakes lit signs, name boards and neon themselves (f9ed40a71 on `claude/baked-light-74`): own colors, shadows, closing hours. Blocks with a bake use only the bake. This recipe is for the two or three
> biggest signs of a block WITHOUT a bake, and goes out again when the bake comes. Point 1 (the sign itself bright) holds everywhere: the bake follows the sign's own strength.

Look critic, 30 December 2026. Tried on FRANKLY ORANGE, 186 Fifth: [before above, after below](band_light.jpg), patch `patches/band-light.patch`.

A sign that shines and lights nothing looks pasted on. The cure uses the shared lamp list (`world/lampField.ts`) that already lights ground, walls, people and cars: a few entries more, **no light, no draw, no pass**.

1. **Make the sign itself bright first.** A white lit panel stands at 200 to 240 of 255 on screen at 20:45 (material `globe`, color about 0.85, 0.77, 0.58). Paper-colored panels at 150 look like cardboard. A little darker at joints and ends.
2. **Add entries** `{ x, y, z, ax: 1, az: 0, kind: 2, jitter: 0.05 }`: kind 2 is the dim warm lamp of the parks, reach 10 m. Height: the middle of the sign. Distance: 1 m out from its face, so the wall above catches it too. One for every 4 to 5 m of sign.
   Under a marquee: at the height of its underside, in a row along the middle.
3. **Add the list to BOTH places in `main.ts`** (`outdoorLamps` and `allLamps`), at the end and in the same order, or the power cuts of missions 15 and 18 switch the wrong lamps.
4. **Only big signs.** Every 8 m of street keeps its four strongest lamps, street lamps included. Two to four entries for one front; more push street lamps out and dark holes appear. Neon letters and small boards: no.
5. **Check with numbers,** at 20:45 and 22:30, with `gi=1` settled: sidewalk below the sign 100 to 130 of 255 (street lamp's foot is the same), falling to 45 to 60 a few meters on; wall just above the sign 60 to 90, gone after 1.5 m.
   `npx tsx tools/look/spots.ts --dist=<build> --out=<folder> --only=<view>`.

**Limits, know them.** The light goes through walls and people cast no shadow from it. It comes on and off with the street lamps, not with the shop's hours. Its color is a light bulb's (1, 0.72, 0.42): right for bulbs under a marquee, too orange for white plastic; a whiter kind
(about 1, 0.9, 0.72) belongs into `render/lampLight.ts` and is not there yet. Reflections on a wet road don't know these lamps' true shape. Frame cost was not timed: the shader's work per pixel is the same, four lamps as before, but cells that had fewer than four now have more.
