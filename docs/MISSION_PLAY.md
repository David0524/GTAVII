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
| M3 Hack | logic complete, **not passed** | Run 11: every step without help, no Retry, the race won; the cab is framed right again, Navarro and Delroy look at the driver and fill the picture (seen). Faces nearly black at night: set 8 brings light on who speaks, to be seen in run 12 on Medium | run 11, `m03_r11`; run 12 plays |
| M5 Contact Sheet | plays through, **not passed** | Run 10: every step, no help, no Retry; the hotel photograph shows both men, the escape is 354 m and 84 s. Lisle at lunch hardly visible (interiors); visual pass on Medium to come | run 10, `m05_r10` |
| M6 The Club | plays through, **not passed** | Run 3 with the second answer: every step, no help, no Retry, her wound bandaged. Pictures: the camera stands inside a wall for all of Marcus's talk (o7, gameplay told); the black box in the first shot (UI told). Quit still to play | run 3, `m06_r3` |
| M7 Yes | plays through, **not passed** | Run 2 with the second answer: every step in one run, no jump, no Retry. Vic is seen and lit now. Pictures: Mayhew is not in the shot of his own first line (cutscene s2, UI told); a box of cards hides Kearney while he talks (gameplay told), his hair is speckled (hair told). Third answer, quit and Retry still to play | run 2, `m07_r2` |
| M8 Back Stairs | not played | The roof chase cannot be climbed yet; list with engine and interiors since 24 Dec, 11:46 UTC | |
| M9 Independence Day | logic complete, **not passed** | Run 3: every step without help, second answers, quit and Continue in the tail, failed on purpose with Retry to the very spot; run 2 the first answers. Lonnie stands 14.5 m off now. Pictures: Teddy with a stranger's head in the last scene (characters told, 1 run of 8); dark faces at night (look critic) | run 3, `m09_r3` |
| M10 Five A.M. | plays through, **not passed** | Run 5, whole: one Retry in the brawl; one Mrs. Baek, faces in the picture. Winning the race and quit still to play | run 5, `m10_r5` |
| M11 Tax Day | **not passed** | From o3 on (not a full run): the escape is won at the first try, 310 m and 80 s, Lonnie 29 m behind at the start. The Arden's door did not open for the bot on set 7 (being checked with the help-card fix); the camera stays on Delphine while Tina speaks (o3) | `m11_p1`; run 4 waits |
| M12 Lunch Counter | plays through, **not passed** | Run 3 with the second answer: every step without help, no Retry; run 2 the first answer and a Retry. Ruth's hair (hair chat); quit still to play | run 3, `m12_r3` |

## What a pass still needs (25 December, 04:00 UTC)

A pass: one full run without help, all answers, a failure with Retry, quit and Continue, pictures right on Medium.

| Mission | Full run without help | All answers | Failure and Retry | Quit and Continue | Pictures on Medium |
|---|---|---|---|---|---|
| M3 | runs 8 and 11 | none to choose | yes | run 7 | open |
| M5 | run 10 | none to choose | run 9 | run 8 | open |
| M6 | runs 3 and 4 | runs 1 and 3 | run 2 | run 4 | open |
| M7 | runs 2 and 5 | runs 1, 2 and 5 | no step of it can be lost | run 5 | open |
| M9 | runs 2 and 3 | runs 2 and 3 | run 3 | run 3 | open; run 4 on Medium lost the escape twice (28 m head start, now 36) |
| M10 | open (one Retry each time) | open | runs 5 and 6 | run 6 | open |
| M11 | run 4 | none to choose | run 2 | run 4 | open |
| M12 | run 3 | runs 2 and 3 | run 2 | run 4 FAILED: a side job began before the story went on (mission play 3 has fixed it, merged) | open |
| M8 | waits for the solid roof and the ladders | | | | |
