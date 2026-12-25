# Mission play: M3 and M5 to M12

Branch `claude/mission-play-74`. Split (oversight, 24 Dec): gameplay has M1, M2, M4 and the shared mission code; this chat M3 and M5 to M12; `claude/mission-play-74-b` M13 to M22; `claude/mission-play-74-c` M23 to the end and the side missions.
"Passed" means one single run with no skipped step, no jump, and every picture looked at and right.

## The set that is played

Since 24 Dec, 11:30 UTC: gameplay's set 3b, plus the fixes made here: who comes along after somebody is followed (99a18fc4a), a refuge right beside
the start of a chase stays shut until 60 m away (7ace834d1), Teddy's head (characters 65f1d0c5), "Navarro" for "Ptl." in subtitles.
M3 run 6 and M5 run 4 play c59787eb; M6 and M7 run 1 play set 4 (gameplay af0c1c457, on engine 619a1846) with narrative 21fd4fa63 on top.
Verdicts reached before set 4 get a short repeat on it.
Before that: set 1 (5913740a), and a368d8d9 on this branch, which M3's run 3 played.

## Checks of a368d8d9 (those of the shared set are in SET.md)

| Check | Result |
|---|---|
| `tsc --noEmit` | clean |
| Scene check, all | 124 of 124 indoor scenes clean |
| Street scene check, all | 133 of 135 street scenes clean. M25 o4: Mayhew is to sit in his car and stands. M26 o7: Gus Wilkie out of the picture from one side of four |
| `src/gameplay/tests` (before patches 81 and 82) | 398 of 398 |
| `tests/` (before patches 81 and 82) | 578 of 580, no failures; the other two are listed TODOs |

## The bot

`BOT_PLAY=1 BOT_FAIR=1 node tools/gameplay/storyRun.cjs <tree> <out> 3 3 90`. Without `BOT_FAIR` it jumps to the finish of a race.
Changed here on 23 Dec, because these jumps were not written down and a mission could end as "PLAYED" with them:
- `enter_vehicle`: it walks to the car's door and presses F. It was put beside the car.
- the mission's giver: it walks the last 14 m to them. It was put beside them.
- `photo`: it walks to the place and round the subject. It was put 11 m from it.
If the walk fails, the old way is used and written as JUMPED.
Gameplay took this and made the way to a mission's start walked too (55031563). Cars are driven by the sim's debug driver, not by a player's hands.

## Missions

| Mission | Verdict | What is wrong or missing | Record |
|---|---|---|---|
| M3 Hack | logic complete, **not passed** | Run v5, whole on Medium: the opening film is good (8 of 8), Teddy at the wheel is seen through the windshield. Fixed from it, to be seen in v6: the cab crept out of Navarro's and Delroy's talks, the caught fare turned his back. In v5 the bot lost the race and did not finish it; run 11 on Low won it. Gray hair pokes through Delroy's cap (hair told) | runs 11, `m03_v5`; v6 plays |
| M5 Contact Sheet | logic complete (run 10), **not passed** | Run v4 on Medium: Bernard, lunch, the recognition and the tail are good. In the street the camera stood inside passing cars and Teddy was not in the picture (o5d, o7, o7b): fixed, to be seen in v6. The escape was lost twice on Medium between two lanes of cars (run 10 on Low won it) | runs 10, `m05_v4`; v6 waits |
| M6 The Club | logic complete, **not passed** | Run v5, whole on Medium, no Retry: Claudette, Brannock and Tina are good. Marcus sat in the back room and she spoke to a wall (o7): he has his place at the service door now, to be seen | runs 3, 4, `m06_v5` |
| M7 Yes | plays through, **not passed** | Run 2 with the second answer: every step in one run, no jump, no Retry. Vic is seen and lit now. Pictures: Mayhew is not in the shot of his own first line (cutscene s2, UI told); a box of cards hides Kearney while he talks (gameplay told), his hair is speckled (hair told). Third answer, quit and Retry still to play | run 2, `m07_r2` |
| M8 Back Stairs | not played | The roof chase cannot be climbed yet; list with engine and interiors since 24 Dec, 11:46 UTC | |
| M9 Independence Day | logic complete, **not passed** | Run v4, whole on Medium: nothing failed; Earl, the cafeteria, the fight, the escape and the concourse are good, every line has its speaker in the picture. Two lines of the ambush (o7: Lonnie, Teddy) showed only their backs: fixed, to be seen in v6. Dark hair is gray under a lamp (hair has a fix, not in this set) | runs 3, `m09_v4`; v6 plays |
| M10 Five A.M. | plays through, **not passed** | Run 7, whole: one Retry in the brawl, the race lost and finished without help. Winning the race, a run without Retry and the second answer still to play | run 7, `m10_r7` |
| M11 Tax Day | logic complete, **not passed** | Run 5, whole, no Retry: Rita is found in her bar without help, Tina is in the picture while she speaks (o3, seen on Low). o4b is over at once when he shakes Lonnie by the arcade: he is already there | run 5, `m11_r5` |
| M12 Lunch Counter | logic complete, **not passed** | Run 5, whole, no Retry, with quit and Continue at the counter. Medium pictures to come; Ruth's new hair waits for a set | runs 3, 5, `m12_r5` |

## What a pass still needs (25 December, 08:55 UTC)

A pass: one full run without help, all answers, a failure with Retry, quit and Continue, pictures right on Medium.

| Mission | Full run without help | All answers | Failure and Retry | Quit and Continue | Pictures on Medium |
|---|---|---|---|---|---|
| M3 | runs 8 and 11 | none to choose | yes | run 7 | v6 plays |
| M5 | run 10 | none to choose | run 9 | run 8 | v6 waits |
| M6 | runs 3 and 4 | runs 1 and 3 | run 2 | run 4 | all but Marcus (o7) seen in v5 |
| M7 | runs 2 and 5 | runs 1, 2 and 5 | no step of it can be lost | run 5 | open |
| M9 | runs 2, 3 and v4 | runs 2 and 3 | run 3 | run 3 | all but two lines of o7 seen in v4; v6 plays |
| M10 | open (one Retry each time) | open | runs 5, 6 and 7 | run 6 | open |
| M11 | runs 4 and 5 | none to choose | run 2 | run 4 | open |
| M12 | runs 3 and 5 | runs 2 and 3 | run 2 | run 5 | v6 waits |
| M8 | waits for the solid roof and the ladders | | | | |
