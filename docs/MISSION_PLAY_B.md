# Mission play: M13 to M22

Branch `claude/mission-play-74-b`, on the set of `claude/mission-play-74` a368d8d9 (see MISSION_PLAY.md). "Passed" means one single run with no skipped step, no
jump, and every picture looked at and right.

## Where a run begins

`docs/bot_saves/before_M<n>_<wire|burned>.json`, made by `tools/gameplay/startSaves.cjs`. The missions before are NOT PLAYED in them: each was closed by the game's own
code, so pay, things, flags, feelings and the act are those of a player who did them all. No side work, no heat, no wounds. He stands where the last job ended, on the day
and at the hour of the next one, as after "Go there now" on the game's card. `wire` and `burned` are the two answers of M12; the smaller choices are opposite in the two.

`BOT_PLAY=1 BOT_FAIR=1 BOT_SAVE=<save> node tools/gameplay/storyRun.cjs <tree> <out> <n> <n> 90`; also `BOT_PICKS`, `BOT_IDLE`, `BOT_QUIT` (see the script's head).

## Checks (24 Dec)

Indoor scenes 124 of 124, street scenes 133 of 135 (none of the two in M13 to M22). Fight check: M14 o4b 1 start of 216 with no way between; M21 o9 28 of 1320 where the
player stands 0.47 m up (on furniture, it seems) and the opponent on the floor. The other fights clean.

## Changed in shared code on this branch (for gameplay to take)

| Where | What | Seen in play |
|---|---|---|
| `gameplay/player/skills.ts` learn() | an endless loop: the rest of a gain shrank by rounding to 5e-324, whose share of a point is 0. 464 of 200,000 sprint frames never ended. It is where M15's first run stood still, by the debugger (`updatePlayer`) | not yet |
| `physics/Physics.ts` readyAround, `main.ts` | after a change of lead to a street not loaded yet the player was let go at once, fell 0.9 m and stood in the pavement for good (M14, three runs: he never took a step). A chunk of the map that is still on its way now counts as not ready; let go after 30 s in any case | yes: the same save, the same switch, before and after |
| `engine/CastStage.ts` | people in a street scene turn to the player as he comes up | not yet |
| `engine/CastStage.ts`, `world/Parks.ts`, `main.ts` | a scene whose `spot` names a bench is at a park bench near a lamp | not yet |
| `mission/MissionRuntime.ts` | a wait for an hour that is up to six hours past is over at once, not a day long (M26 by its hours) | not yet |

On Low no lamp lights a person (`LAMP_SPOT_BUDGET.low` is 0), so night scenes are looked at on Medium.

## Missions

| Mission | State |
|---|---|
| M13 Contact Prints | Played to the end in one run without a jump (q13b), NOT passed: see below |
| M14 to M22 | not played yet |

### M13, run q13b (docs/bot_runs/q13b_m13, Low, WebGL)

1. o2: Earl stands in the dark behind a mailbox; no shoeshine stand in the picture.
2. o5: Ricky stands side-on at a street corner by a signal post, not by a bench, nearly black. The side-on part: CastStage turned people to the player only when they were
   spawned, up to 150 m off. Changed here (they turn as he comes up); not seen in play yet.
3. o6: in the framed picture Ricky is behind Delphine.
4. Police radio: "Central, we lost contact. a male, on foot." about Delphine (src/ui/hud/radio.ts:22 says it whenever there is no description).
5. The labels of the witnesses' payphones lie over each other, and a red square stays at the picture's lower edge all through the talks.
6. o2 to o3: "Brannock comes at eleven", and he was there at once, soon after ten. Now the step o2w waits for eleven and Earl says "never before eleven" (narrative d2e3b536c); not yet seen in play.
The search itself was the bot's doing: it ran into people on the way (reckless, then assault).
Branches of a choice: none in M13. A failure with Retry: not done yet.
