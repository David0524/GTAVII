# Request to engine: 68 garment lofts with setbacks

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
