# Mission play: M3, M5 and on, then the side missions

Branch `claude/mission-play-74`. Gameplay keeps M1, M2, M4 and the shared mission code (proposed 23 Dec).
"Passed" means one single run with no skipped step, no jump, and every picture looked at and right.

## The set that is played

| Part | Commit |
|---|---|
| engine | d8ce430f |
| gameplay (merged) | b19dc540 |
| interiors | a47533dd |
| sim | 750b1cd0 |
| crowd (brings characters 792250e2e) | c3077b8a |
| narrative | 4b8440e9 |
| UI and cutscenes (brings gameplay's patches up to 62) | a42eeb91 |
| gameplay patches on top | 63 to 80, and the job's car fix (gameplay's 81 to come) |

Merged in this order onto the engine. Conflicts, and what was kept:
- `IK.ts`, `CrowdRenderer.ts`, `src/gameplay/**`: this side (newer versions of the same fixes; `src/gameplay` is identical to the gameplay branch).
- `PlayerController.teleport`: both sides' resets.
- `src/main.ts`, mission host: UI's `scene:` line and the newest patch's `stage:` line.

## Checks of the set (23 Dec)

| Check | Result |
|---|---|
| `tsc --noEmit` | clean |
| Scene check, all | 124 of 124 indoor scenes clean |
| Street scene check, all | 133 of 135 street scenes clean. M25 o4: Mayhew is to sit in his car and stands. M26 o7: Gus Wilkie out of the picture from one side of four |
| `src/gameplay/tests` (before patches 72 to 74) | 389 of 389 |
| `tests/` (before patches 72 to 74) | 567 of 570. Fails: `tailLive` (M26 o8, the hired firebug never arrives; sim's commit is open). One known TODO: Mei-Lin's neck seam |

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
| M3 Hack | not played yet |
