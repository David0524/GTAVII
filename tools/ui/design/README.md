# How the pictures in docs/ui/design were made

For the boards only. Nothing here runs in the game.

| File | Does |
|---|---|
| `play74.ts.txt`, `play74b.ts.txt` | Photographs the running game at 1920x1080 and repeats each frame with a test shape in the 3D scene (a ribbon on Broadway, or a wall at a set distance), so that drawn things can go behind trees, cars and people. Needs `window.__T74.THREE`, one extra line in a private copy of `src/main.ts` |
| `footprints.ts.txt` | Writes the footprints and heights to `city.json` (needs `load()` exported from `tools/ui/footprints.ts`) |
| `bl/` | Blender scenes (`pip install bpy`): city maps, minimaps, counters, marquee. `python3 bl/map1.py 100 24` = percent of full size, samples |
| `comp.py`, `key.py`, `t1.py` | Put frame, test shape and drawing together |
| `screens/` | The words and signs on top, as HTML; `shot.cjs` takes the picture |

They expect a working folder in `BOARD_DIR`. The paths between the steps were set by hand; this is a record, not a finished tool.

The `.txt` keeps the scripts out of the type check of the game.
