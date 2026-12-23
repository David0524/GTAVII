# Mission play: M3, M5 and on, then the side missions

Branch `claude/mission-play-74`. Gameplay keeps M1, M2, M4 and the shared mission code (proposed 23 Dec).
"Passed" means one single run with no skipped step, no jump, and every picture looked at and right.

## The set that is played

| Part | Commit |
|---|---|
| engine | d8ce430f |
| gameplay (merged) | cdeca3ac |
| interiors | a47533dd |
| sim | 430f47a6 |
| crowd (brings characters 792250e2e) | c3077b8a |
| narrative | 7725f885 |
| UI and cutscenes (brings gameplay's patches up to 62) | a42eeb91 |
| gameplay patches on top | 63 to 71 |

Merged in this order onto the engine. Conflicts, and what was kept:
- `IK.ts`, `CrowdRenderer.ts`, `src/gameplay/**`: this side (newer versions of the same fixes; `src/gameplay` is identical to the gameplay branch).
- `PlayerController.teleport`: both sides' resets.
- `src/main.ts`, mission host: UI's `scene:` line and the newest patch's `stage:` line.

## Checks of the set (23 Dec)

| Check | Result |
|---|---|
| `tsc --noEmit` | clean |
| Scene check, all | 124 of 124 indoor scenes clean |
| `src/gameplay/tests` | 389 of 389 |
| `tests/` | 567 of 570. Fails: `tailLive` (M26 o8, the hired firebug never arrives; sim's commit is open). One known TODO: Mei-Lin's neck seam |

## Missions

| Mission | State |
|---|---|
| M3 Hack | not played yet |
