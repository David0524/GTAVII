# Mission play: M3 and M5 to M12

Branch `claude/mission-play-74`. Split (oversight, 24 Dec): gameplay has M1, M2, M4 and the shared mission code; this chat M3 and M5 to M12; `claude/mission-play-74-b` M13 to M22; `claude/mission-play-74-c` M23 to the end and the side missions.
"Passed" means one single run with no skipped step, no jump, and every picture looked at and right.

## The set that is played

Since 24 Dec, 11:30 UTC: gameplay's set 3b, plus the fixes made here: who comes along after somebody is followed (99a18fc4a), a refuge right beside
the start of a chase stays shut until 60 m away (7ace834d1), Teddy's head (characters 65f1d0c5), "Navarro" for "Ptl." in subtitles.
M3 run 6 and M5 run 4 play c59787eb; M6 and M7 run 1 play 1c6ef6cd (the same plus narrative 21fd4fa63).
A joint set on engine 619a1846 is being made by gameplay; verdicts get a short repeat on it.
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
| M3 Hack | **played through, not passed.** Run 5 (`docs/bot_runs/m03_r5`, board `shots/missions/m03_r5_board.jpg`): start to payout in one run, no jump, race lost; race won in run 4. Open: the speaker is not seen at o5, o6c and o8 (camera, gameplay); Navarro not in uniform (characters); no "Get in" prompt at the cab and a hint with the wrong key (UI); Delroy's hair through his cap. Not done: a failure with Retry looked at closely, quit and Continue |
| M5 Contact Sheet | **not passed.** Run 3 (99a18fc4) reached the end after one failure at o3 caused by the bot; Retry went back to o3. o8's escape was over at once (refuge beside the start): fixed in 7ace834d1, covered by tests, not yet seen in play. Run 4 is playing. Open: Lisle's cab at o6b, the window counter, Bernard not visible in his talk |
| M6 The Club, M7 Yes | first runs queued |
| M8 Back Stairs | not played. The roof chase (o4) cannot be climbed yet: solid boxes, fire escape, ladders and the bulkhead's way down are missing; list sent to engine and interiors 24 Dec |
| M9 to M12 | not started |
