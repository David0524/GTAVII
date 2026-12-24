# Request to engine: 68 garment lofts with setbacks, and the Arden's rear wing

The game draws each of these as one straight block up to its highest roof. They step back above the street wall. Outlines and heights are in
`garment_massing.json`, in the format of `herald_massing.json`: 304 parts, ready to extrude.

| Example | Now | Should be |
|---|---|---|
| 498 Seventh, 1896 | 101 m | 36 m at the back, 62 m on the avenue, then steps to 101 m |
| 530 Seventh, 2634 | 120 m | 64 m on the avenue, then steps to 124 m |
| 550 Seventh, 2840 | 94 m | 66 m, then steps to 97 m |

Typical height error over the 68: 8.4 m now, 1.8 m with the parts.

**Change in one step:** drawn shell (near and far), collision, roof surface, minimap outline, skyline layer if they are in it, baked wall occlusion.
Keep the building's id on its first part, the one that stands on the street: doors, interiors and my fronts find it by that.

**Notes**
- Each part starts on the roof below it (`bottom`). Overlapping parts: the highest wins.
- My near fronts already draw the steps on Seventh Avenue (11 buildings) and cut the old shell with `docs/patches/garment_cut.patch`. Until the parts are in, the
  straight block comes back in the far view, and collision and roofs stay at the old height.
- Once the shell has the steps, that patch still works: it cuts by outline.

**Not certain**
- The survey is recent, not 1974. Small roof houses at the very top may be newer.
- 12 buildings are still off by 3 to 4.4 m (median): 634, 711, 3163, 2185, 512, 1474, 2377, 1244, 606, 1955, 2294, 1778.
- Left out because the steps were no better than one block, or the footprint was too thin to measure: see the tool's output (`tools/exteriors/garment_setbacks.py`).

## Added Dec 24: the roofs behind the Hotel Arden, for the chase in M8

Narrative rewrote the route (da51999ed on claude/sharp-maxwell-jnb6hr). **These two are needed for the mission, so please take them before the other lofts.**
Both are in `garment_massing.json`. Heights are metres over the street, positions world x, z.

| What | Now | Needed |
|---|---|---|
| 522, the hotel's rear wing (an invented stand-in, so its shape is free) | 25.7 m, against its western neighbor | Flat roof at 19 m; west wall at x -933, not -935, which leaves a shaft 2 m wide |
| 1296, the loft next door | one block, 83.5 m | Its steps; the first one is the 18 m roof the player lands on, x -942.6 to -935, z -1297.8 to -1264.4 |

Also solid, standing on the 18 m roof (I draw them, `src/world/exteriors/garment/arden.ts`, `CHASE`):
- Stair bulkhead: x -941.6 to -939, z -1274.5 to -1270.5, 2.7 m high. Its door is on the north side.
- Water tank platform: x -941.4 to -937.4, z -1285.6 to -1281.6, 2.6 m over the roof; ladder on its north side near the west end. The tank on it is 1.35 m in radius, 3.1 m high.

**Exact boxes in world coordinates, ready to paste: `m8_collision.json`.**

The shaft is open to W 39th and closed at its south end. The fire escape hangs on the wing's W 39th front, landings at floors 2 to 5. The stairs from the 18 m
roof come out at x -936.9, z -1297.8.
