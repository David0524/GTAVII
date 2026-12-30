# Movement: before and after

- `walks_before_after.mp4` (20 s, play speed, High, 30 frames a second): left today's game, right the new movement. First 10 s: the same twelve people on the sidewalk at W 23rd, two of them stopping at the curb and crossing. Then 10 s of Teddy from behind through the game's own camera, cropped in.
- `walks_sheet.jpg`: twelve frames of it.

The people, places, speeds and stops are the same on both sides. Traffic and light differ a little, because the two were filmed one after the other.
References: the walks are captured people (100STYLE, CC BY 4.0, https://zenodo.org/records/8127870; ACCAD, CC BY 3.0; Rocketbox, MIT). What New Yorkers of the time did, wore and carried: `docs/refs/movement-footage.md`. All sources: `docs/refs/movement.md`.

## The side view in the running game (24 December, evening)

- `side_game.mp4` (18 s, 30 frames a second, High, WebGL2): six people one at a time, camera level at 4 m, the captured performer's skeleton beside each at the same moment of the same stride. Teddy, Delphine and passer-by 5 were filmed from 187aef42f; passers-by 29 and 3 and Nick from 0346bbeb8.
- `side_game_steps.jpg`: twelve pictures of one full stride for each. The red mark is one spot of the pavement: a foot that holds stays on it.
- `teddy_back.mp4` (10 s): Teddy from behind at 3.4 m; stands, walks, stops, goes on with a slight turn. From 187aef42f.
- `start_stop_turn.mp4` (10 s): passer-by 29 walks, stops, turns round and walks back, from the side. From 187aef42f.
- Foot slide while standing on it, `npx tsx tools/characters/foot-slide.ts`: 0.1 to 0.2 cm a step; passer-by 3 0.8, at worst 2.1.

## Posture (after the fix of 24 December)

- `posture_side.mp4` (6 s) and `posture_side_sheet.jpg`: six people from the side, each beside the captured performer's own skeleton at the same moment of the same stride. Drawn from the game's own bodies and animation code by `tools/characters/side-film.ts` and `.py`, not by the game's renderer: gray, no textures.
- The numbers: `npx tsx tools/characters/posture.ts`; the test: `tests/posture.test.ts`.
- `walks_before_after.mp4` shows the walks BEFORE this fix (their posture was wrong) and is kept only until the street is filmed again.

## Nick's walk (24 December, night)

- `nick_walk.mp4` (3 s) and `nick_walk_steps.jpg`: Nick from the side in the running game, High, from 02c51a50b with `?heavywalk`. Released by oversight the same night: on for Nick and about a quarter of heavy builds (`?noheavywalk` switches it off).
