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
| `mission/MissionRuntime.ts` pinnedDate | a story job of the night (M13, M15, M18, M22 by their hours) was shut from midnight to the next evening | yes: q13h before, q13i after |
| `main.ts` frameSpeaker | the lead turns to whom he talks with again (the line stood behind a comment) | yes |
| `engine/sceneFrame.ts` | the camera shows the speaker from the side of its own shoulder | not yet |
| `main.ts`, `CastStage.leadSpot` | a lead switched to in a room stands in it | not yet |
| `interiors/runtime/Interiors.ts` | a locked inner door opens for the job that needs the room, and from inside | not yet |

On Low no lamp lights a person (`LAMP_SPOT_BUDGET.low` is 0), so night scenes are looked at on Medium.

## Missions

| Mission | State |
|---|---|
| M13 Contact Prints | Last run q13j, one jump (o7), NOT passed |
| M14 Cold Room | Last run q14j, its start jumped, NOT passed |
| M17 The Lease | Last run q17c, stopped by the bot's time limit, NOT passed |
| M18 Cold Storage | First run q18a, two steps skipped, NOT passed |
| M15, M16, M19 to M22 | not played yet |

### Runs q13j, q14j, q17c, q18a (24 Dec), boards beside their story.md

M13 (docs/bot_runs/q13j_m13). Right: Ricky lit at his bench, Wurtz comes to him, the fight. Wrong: Earl in the dark without a stand (asked of sim); Delphine covers the men in
the framed picture (the bot aims straight past her: changed); o7, the bot was 385 m short of the Arden after 933 s with the police after her, and jumped; o8, Rita's back.
M14 (q14j_m14). Right: the vault opens, the three scenes in it, Mayhew at the kafeneio. Wrong: a side job kept Mayhew away at the start (changed since, not seen); o2, Kallis' back.
M17 (q17c_m17). Right: the rental agent beside Delphine, Nick in his office after the change of lead, Eleni upstairs, the film. Wrong: Tina half behind a signal pole; Delphine bled
to death on the way to o3; Retry gave her back healthy at o2b, and two men had her down again within four game seconds while the bot stood for a picture.
M18 (q18a_m18). Right: the plan upstairs, the truck, the photograph, the film. Wrong: no blackout in the street (asked of engine); o2, 28 m short of the truck, jumped; o6, Teddy
down twice within four game seconds, in a firefight with an empty gun; o7b, nobody and no sedan to watch.

Found and changed since, NOT seen in play yet:
- nobody in a scene ever turned to the player: a body writes its own heading over `object.rotation`, which is all CastStage set. Rita, Kallis, a giver on the street;
- a firefight of the story begins with a loaded gun and two loads to spare;
- M18 o7b: Nick and Wurtz by a green sedan, Delphine 16 m off (`watch` and `car` in the scene's staging);
- the bot shoots when it has a gun, takes its picture once the fight is on, sees a fail card on its way in, and knows a change of lead that has already happened.
Asked of gameplay: a player who does nothing is down 1.8 s after the first blow of two men with their fists (`npx tsx tools/gameplay/idleFight.ts`).

### M17, run q17a (docs/bot_runs/q17a_m17, Low)

Right: the film of o4, six of six shots; Retry after the lost fight (same step, place and money); the change of lead does not sink.
Wrong: o0 and o2, Tina and the rental agent straight behind Delphine for the whole talk; o5, Nick stands out on W 30th St a second after he sat at his desk; o6, Eleni on the
loading dock with her face to a wall; o7 says "Drive Miss Moore", there is no car and nobody with him. The first three are changed (450981de), not yet seen; o7 is with narrative.

### M14, run q14h (docs/bot_runs/q14h_m14, Low)

o3: the vault's door is locked and nothing opened it (changed in 450981de, not yet seen). Its pictures in the racks (o4 to o4c) come from the bot's jump and say nothing.
o0: a side job, wanted_1971, begins by itself on the way and Mayhew is not there until it is over (asked of gameplay). o2: Kallis with his back to Teddy (asked of interiors).
After the fight in the vault the police look for a homicide for 169 game seconds (asked of gameplay).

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
