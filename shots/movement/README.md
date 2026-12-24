# Movement: before and after

- `walks_before_after.mp4` (20 s, play speed, High, 30 frames a second): left today's game, right the new movement. First 10 s: the same twelve people on the sidewalk at W 23rd, two of them stopping at the curb and crossing. Then 10 s of Teddy from behind through the game's own camera, cropped in.
- `walks_sheet.jpg`: twelve frames of it.

The people, places, speeds and stops are the same on both sides. Traffic and light differ a little, because the two were filmed one after the other.
References: the walks are captured people (100STYLE, CC BY 4.0, https://zenodo.org/records/8127870; ACCAD, CC BY 3.0; Rocketbox, MIT). What New Yorkers of the time did, wore and carried: `docs/refs/movement-footage.md`. All sources: `docs/refs/movement.md`.

## Posture (after the fix of 24 December)

- `posture_side.mp4` (6 s) and `posture_side_sheet.jpg`: six people from the side, each beside the captured performer's own skeleton at the same moment of the same stride. Drawn from the game's own bodies and animation code by `tools/characters/side-film.ts` and `.py`, not by the game's renderer: gray, no textures.
- The numbers: `npx tsx tools/characters/posture.ts`; the test: `tests/posture.test.ts`.
- `walks_before_after.mp4` shows the walks BEFORE this fix (their posture was wrong) and is kept only until the street is filmed again.
