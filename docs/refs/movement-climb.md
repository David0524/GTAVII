# Climbing ladders and fire escapes: what the movement is built on

**Filmed.** Two takes of a person going up and down a step ladder (CMU 13_33 and 13_34), measured, not shipped: nothing from CMU goes into the game until someone has read CMU's own license page. It is a sloped ladder with rails, so it tells us about timing and posture, not about a vertical ladder's reach. The files say 120 frames a second; for some CMU people that is wrong, and we could not check it for these.

| | Measured |
|---|---|
| A foot passes one rung and takes the next | about 53 cm in 0.7 to 0.9 s |
| A hand moves | 0.4 to 0.6 s, often with the opposite foot |
| Hips behind the toes | 5 to 25 cm |
| Trunk toward the ladder | 15 to 40 degrees while climbing (sloped ladder) |
| Knee at its most bent | about 100 to 109 degrees |

**Written.** Face the ladder, keep the body between the rails, hold the rungs and not the rails, three points on while one moves: [OSHAcademy](https://www.oshacademy.com/courses/training/114-walking-working-surfaces-fall-protection/114-1-4.php), [ISHN](https://www.ishn.com/articles/108230-use-three-point-control-for-climbing-ladders). We found no published figure for how fast people climb a fixed ladder; our pace is a choice.

**What we chose** (`src/characters/anim/Ladder.ts`): rungs 30 cm apart; one rung a step; 0.62 s a rung in calm (about half a meter a second), 0.42 in a hurry, 1.05 hurt, 0.95 hand over hand with the feet hanging. The hips hang 37 cm out. The hand that holds is never lower than 32 cm under the shoulder.

**Not found:** how people of 1974 got onto a New York drop ladder from the street. Ours jump, catch the lowest rungs and go hand over hand until the feet find a rung.

**Seen so far:** drawn meshes from the side and behind (`tools/characters/climb-sheet.ts`), men and women, one in a skirt. `tests/ladder.test.ts` holds hands and feet to the rungs. Not yet in the running game.
