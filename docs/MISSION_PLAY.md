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

| Mission | State |
|---|---|
| M3 Hack | **played through, not passed.** Run 5 (`docs/bot_runs/m03_r5`, board `shots/missions/m03_r5_board.jpg`): start to payout in one run, no jump, race lost; race won in run 4. Open: the speaker is not seen at o5, o6c and o8 (camera, gameplay); Navarro not in uniform (characters); no "Get in" prompt at the cab and a hint with the wrong key (UI); Delroy's hair through his cap. Not done: a failure with Retry looked at closely, quit and Continue (run 6 got no further than the title: the bot looked for the Continue button before it was there; run 7 tries again) |
| M5 Contact Sheet | **not passed.** Run 5 (`docs/bot_runs/m05_r5`, board `shots/missions/m05_r5_board.jpg`, set 4): Lisle walks as himself (45dda16ea, seen); Retry comes back to the step it failed at (o6, o8, seen); the first try of the long tail lost by the bot. o7 could not be photographed, Lisle and Mayhew 26 m apart (8bc1cd62b, not yet seen); o8 could not be won, pursuer too near and too fast (3a8d761b, measured with `tools/gameplay/escapeProbe.ts`, not yet seen). The tail to the hotel takes nine minutes: narrative asked to shorten it. Open: no window counter for Lisle's lunch (interiors), hint says ControlLeft (UI). Run 6 is queued |
| M6 The Club | **played through, not passed.** Run 1 (`docs/bot_runs/m06_r1`, board `shots/missions/m06_r1_board.jpg`, set 4): start to end, one jump at o6 by the bot (it did not wait for the police to give up; fixed). Open: Brannock seems barefoot and has no coat (characters), no car at "his car" (proposed to gameplay), Tina stood inside him at o5c (fixed in 4a2451d69, not yet seen), Marcus cannot be seen at the service door (interiors: no place for him), the police call describes other clothes than Delphine's (gameplay), caption 6:20 PM though the job can begin until 10:30 PM (narrative). Not done: the other answer to Brannock, a failure with Retry, quit and Continue |
| M7 Yes | first run queued |
| M8 Back Stairs | not played. The roof chase (o4) cannot be climbed yet: solid boxes, fire escape, ladders and the bulkhead's way down are missing; list sent to engine and interiors 24 Dec |
| M9 to M12 | not started |
