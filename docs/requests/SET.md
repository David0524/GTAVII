# The shared mission set (branch claude/gameplay-74-set)

One set for everybody who plays missions. Gameplay keeps it: send shared-code changes as small patches, do not commit here.
A new set is a new row at the top; nothing is rebased, so `git merge origin/claude/gameplay-74-set` is enough.

## Set 1, 24 December: patches to 84

| Part | Commit |
|---|---|
| engine | 70fa1d27 |
| UI and cinematics | a42eeb91 |
| interiors | 72b2f5e0, with docs/interiors/engine_wall_cuts.patch applied |
| crowd | c3077b8a (58416a8b7 is withdrawn, not in here) |
| sim | 750b1cd0 |
| narrative | the merge 003c4e92 of the mission play session |
| gameplay | patches to 84 (docs/requests/gameplay.md) |
| story bot | the mission play session's, at b112dba4 |

New since a368d8d9: interiors 72b2f5e0 with the wall cuts, patch 83 (a tail ends in sight), patch 84 (the man followed is there once; one companion after a Retry).

Checked on this set: 985 tests, 983 pass, 0 fail (interiorsReach.test.ts not run); tsc clean; it builds. Indoor scenes 124 of 124 without a fault, street scenes 133 of 135
(M25 o4: no car for Mayhew yet, engine builds it; M26 o7: Gus Wilkie out of the picture from one side). No building wall in any of the 35 story rooms.
Not checked: no mission has been played to its end in the browser on this set yet.
