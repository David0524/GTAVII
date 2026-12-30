# Mission play: M3 and M5 to M12

Branch `claude/mission-play-74`. Split (oversight, 24 Dec): gameplay has M1, M2, M4 and the shared mission code; this chat M3 and M5 to M12; `claude/mission-play-74-b` M13 to M22; `claude/mission-play-74-c` M23 to the end and the side missions.
"Passed" means one single run with no skipped step, no jump, and every picture looked at and right.

## The set that is played

Since 24 Dec, 01:40 UTC: gameplay's shared set, branch `claude/gameplay-74-set`, listed in `docs/requests/SET.md` (set 1, 5913740a: patches to 84).
On top of it here: `learn()` fix (bea1dcaa), Teddy's head fix (characters 65f1d0c5), "Navarro" for "Ptl." in subtitles.
Before that: a368d8d9 on this branch (patches to 82), which M3's run 3 still plays.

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
# Mission play: M3 and M5 to M12

Branch `claude/mission-play-74`. Split (oversight, 24 Dec): gameplay has M1, M2, M4 and the shared mission code; this chat M3 and M5 to M12; `claude/mission-play-74-b` M13 to M22; `claude/mission-play-74-c` M23 to the end and the side missions.
"Passed" means one single run with no skipped step, no jump, and every picture looked at and right.

## The set that is played

| Part | Commit |
|---|---|
| engine | d8ce430f |
| gameplay (merged) | 867aab13 |
| interiors | a47533dd |
| sim | 750b1cd0 |
| crowd (brings characters 792250e2e) | c3077b8a |
| narrative | 64a26b11 |
| UI and cutscenes (brings gameplay's patches up to 62) | a42eeb91 |
| gameplay patches on top | 63 to 82 |

Merged in this order onto the engine. Conflicts, and what was kept:
- `IK.ts`, `CrowdRenderer.ts`, `src/gameplay/**`: this side (newer versions of the same fixes; `src/gameplay` is identical to the gameplay branch).
- `PlayerController.teleport`: both sides' resets.
- `src/main.ts`, mission host: UI's `scene:` line and the newest patch's `stage:` line.

Game code of the set: a368d8d9. Do not use crowd 58416a8b7 (withdrawn).

## Checks of the set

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
| M3 Hack | no verdict. First full run crashed on the way to Delroy (memory). Debug run 2 (`docs/bot_runs/m03_dbg2`, board `shots/missions/m03_dbg2_board.jpg`): steps o1 to o5 seen, race won without a jump, one jump at o5. Full run 2 is on |
