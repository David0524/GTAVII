# Mission play: M13 to M22

Branch `claude/mission-play-74-b`, on the set of `claude/mission-play-74` a368d8d9 (see MISSION_PLAY.md). "Passed" means one single run with no skipped step, no
jump, and every picture looked at and right.

## Christmas Day runs (sets 8 and 9 with the fixes of this branch)

The bot now photographs every spoken line in the page itself (`line_*.jpg`, `lines.jsonl` in a run's folder) and draws all through films and talks.

| Mission | Run | Verdict |
|---|---|---|
| M17 | d17 (b5ca14fbb), docs/bot_runs/m17_d17 | Passed: 17 of 17 steps, no jump; quit and Continue in o7. Every picture looked at; both people in all six film shots. Retry was seen in an earlier run (a17), not in this one. Small: Tina's first line plays while Delphine is still walking up, from behind; Delphine's head tilts in one line (characters) Played again with the reworded lines (w17): 16 of 16, no jump, talks and film right. |
| M14 | f14 (set of a99adf6fd without the chase change), docs/bot_runs/m14_f14 | Passed: 13 of 13 steps, no jump; quit and Continue in o5; every picture looked at. Retry after the lost fight seen in d14. Who is down lies there without his gun |
| M16 | k16, docs/bot_runs/m16_k16 | Passed: no jump, every speaker in the picture, Whitlock's office drawn; the chase lost by standing still, Retry, then won. Retry sets him down where the step began, at the salon's door, 14 m from where he had waited. Quit and Continue seen in z16a, the other choice in h16 |
| M20 | h20 | Passed: no jump; quit and Continue in o5; a real failure in o5b with Retry, then the chase won; film and call right. Small: Nick's two reading lines are said while he still walks up. Narrative has added a line for Lisle since (86548cf6e): that scene is to be looked at again Played again with the new lines (w20): complete, no jump, film right. |
| M13 | r13, docs/bot_runs/m13_r13 | Passed: 14 of 14 in one run, no jump; Earl at his stand though a side job had begun on the way; seen by Wurtz in o6, Retry to the very spot, then the picture; quit and Continue in o7. Small: Delphine's face at Rita's bar is small and dim (Low) |
| M22 | q22, burned branch b22 | Passed: no jump, quit and Continue in o9; Tina at the payphone, Nick's face during Lisle's call. The bot's one FAIL (o3, 'not in any room') is its own mistake: the pictures show the bar. No step can be lost except by death or arrest. Small: Rita half behind Delphine in one line, Ray partly behind a lamp post |
| M15 | n15 | Ballroom, vault, ice house, the fight lost and retried, quit and Continue in o7: seen. Not yet: the drive behind the truck (bot and Retry changed, p15) |
| M18 | r18, docs/bot_runs/m18_r18 | Passed: 17 of 17, no jump, quit and Continue in o6; Brannock, Yiannis and Delphine on the sidewalk, the photo taken. The lost fight with Retry was seen in c18. Small: in o10b the talk begins while Nick still walks out of the door, and its first two lines have no shot of their own |
| M19 | n19, other choice p19 | Passed: 13 of 13 both times, no jump, quit and Continue in o4; cellar, shaft, hoist, switch and stair tower by the keys. No step can be lost except by death or arrest. Small, only in p19: a slab of the cellar before Teddy for one line, Vic's one line from behind |
| M21 | q21, burned branch b21 | Passed: 17 of 17 and 16 of 16, no jump, quit and Continue in o7; Teddy's face at the copier and at the ledger. The lost fight with Retry was seen in p21. Small: Nick's first line at dinner from behind his head |

## M15, run d15 (set 64): does not count

The talk by the compressors is nearly black (mean brightness 2 to 5; z15 and c15: 13 to 15). That set had the room's light on people switched on for Low (fd4b9e4e3); it is off again since 43889c47c. Frames m15_d15_roomlight_on, m15_c15_roomlight_absent. On the way to the ice house somebody on foot stands in the middle of Nick's car (m15_d15_ped_in_car).

Played to the end otherwise, 17 of 17 steps: lost fight and Retry, blows land, quit and Continue in o7, sedan black after both, the truck kept 13 to 73 m ahead, dock film whole. But the street without power is brighter than one with lamps since Low starts in the HDR look: mean brightness 67 to 102 in the dock film (z15, film look: 36 to 73), Ninth Avenue with lamps 43 to 55. Frames m15_d15_dock_hdr_look, m15_z15_dock_film_look, m15_d15_ninth_hdr_look. With engine; M15 waits for it.

Run f15 (set 66, room light off): both faces readable by the compressors again, 13 to 15 (m15_f15_compressors).

## Runs of 31 Dec, second half (sets 66 and 67)

| Run | Mission | Steps | What the pictures show |
|---|---|---|---|
| f15 | M15 | 17 of 17, no jump | Compressor talk readable. Street without power too bright: with engine |
| i1 | M1 to M4, one new game | M1, M4 without a jump; M2 two steps skipped, M3 one | Does not count. Mr. Hollis stood before the elevator after Retry (fixed); a cab crumpled into spikes; a car through Teddy at the cab line; Dwayne in pure blue. The card after M3 names M4's place and 8:00 AM |
| m16 | M16 | 12 of 12, no jump | Lisle's long white hair: with characters |
| x17 | M17 | 15 of 15, no jump | Delphine bends over sideways in the talk with Tina: with characters |
| g14 | M14 | 13 of 13, no jump | Half of Mayhew in the glass by the Corwin (fixed, seen right in n14) |
| n14 (set 68) | M14 | 14 of 14, no jump | Mayhew whole. New: in the vault the camera finds no shot for three lines and Yiannis speaks twice behind Teddy (right in g14): with UI logic |
| a22 (set 69) | M22 | 15 of 15, no jump, from the Corwin's new point | Nick takes Lisle's call with both hands empty (so it was in x22 as well, overlooked; fixed, to be seen); Nora's hair before Nick in his last line: with UI logic |
| d22 (set 71) | M22 PASSED again | 15 steps, no jump; quit in o9 and Continue in b22b | Nick and Tina have their receivers, Nick upright and unhidden (m22_d22_phone, m22_d22_tina_receiver). "Not in any room" at the bar is the bot's false alarm. The first line of the call was not photographed |
| y17 (set 71) | M17 PASSED | 15 of 15, no jump | Everybody upright and in the picture (m17_y17_delphine_upright, m17_y17_eleni) |
| i3 (set 69) | M1 to M4 | M1, M3, M4 whole; M2 one skip | The elevator stood still for the bot: with the drawing off the game pauses by itself; with the picture on it arrives (probe). M3 and M4 pictures still to be judged |
| h15b (set 71) | M15 | does not count | The bot could not drive up to the new ice man on the sidewalk and jumped the car; it gets out and walks now |
| i2 (set 67) | M1, first of four | 10 of 10, no jump | Mr. Lefkowitz runs as himself. A door leaf before Mrs. Pruitt in her first line of the last scene: with UI logic |
| j1 (set 72) | M1, M2 of one new game | both whole, no step skipped, elevator with the keys, defeat and Retry in o4b; M3, M4 going | Mayhew at his side to 31st St. The offer stood before a bare gray shop front: moved to the bar's window. M2 l4: Teddy before Mrs. Pruitt (m2_j1_teddy_before_pruitt), with UI logic. Heads bald on Low: hair's cure is in set 73 |
| k15 (set 72) | M15 | whole, with one fight and one drive lost; defeat, Retry, quit in o7, Continue | Does not count. Nick bought the ice at the wheel, the ice man never seen (m15_k15_ice_from_car): he must get out now. The truck was "lost" at 117 m while he drove round a one-way block (m15_k15_lost_truck): 200 m now. Exposure still open |

Full suite on 1efae0732: 2815 tests, 2 failures, both known (skin through clothing; 30 old names).

## Where a new player may hesitate

| Place | What | State |
|---|---|---|
| M1 o7, stick-up | The hint on disarming came while the gunman could not be seen | He is seen at once (g1) |
| M2 o4b, corridor | The two movers come only once Teddy is out of Mr. Hollis's door. Five blows in 10 s end it for someone who does not hit back (g1: 14, 28, 14 and 28, health 72 to 0) | To look at in h1: is it clear that he must fight, and with which key? |
| M2 o4c, after losing the corridor fight and Retry | The marker led to Mr. Hollis inside 1112, the scene waited for Teddy in the corridor, nobody spoke for 286 game s (g1, frame m2_g1_hollis_not_at_door). He was placed while the house was not built again | Cured in CastStage.ts with tests and seen in i2: lost on purpose, Retry, won, he talks at his door and the elevator is free (m2_i2_hollis_after_retry, m2_i2_hollis_door_way_free) |
| M3 to M4 | M3 ends about 4 AM, M4 opens at 8 AM the same day | "Wait until then" card with place and hour seen in i1 |
| M15 o7, ice truck | "Lead the ice truck": lead it or follow it? | Both work now |
| M1 o2, walk with Mayhew | Coffee first, or past 24th St on the far sidewalk: Mayhew stayed behind for good, the marker went back to 24th (playtest B44) | 7c822f16a; the same path is being played |
| M15 o6b, looters | Four men with bats run at Nick from about 10 m; the bot lost one of two tries (110 health gone in 10 s) | Hard but fair so far; to watch in the next runs |

## To play again after others' changes

M14, M16, M17, M20, M21: narrative's moved doors. M19: Corwin cellar (interiors). M20, M21: Lisle's street door at the south end of the front (interiors).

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
| `interiors/runtime/Interiors.ts` letsThrough | a locked room lets out who is in it also where the room is one cell with only its name (M21's records) | not yet |
| `interiors/runtime/Interiors.ts` cull | a room inside another is drawn (Whitlock's office) | yes, k16 |
| `interiors/kit/Kit.ts` stair | the collision box of a stair rail ends at the foot of the flight | yes, probe |
| `mission/MissionRuntime.ts` pursue | a truck that is to be driven behind waits until he is back in his own car, 180 s at most (M15 o7) | not yet |
| `main.ts` cutTalk | a passer-by at a speaker's elbow is not drawn during the shot (M13, seen); no picture of him with the other: his face alone; his face to a wall: he takes a step round to the room | first yes, k13; others not yet |
| `engine/CastStage.ts` | the payphone nearest to where the scene stands, not to the middle of the crossing (M22) | not yet |
| `interiors/runtime/Interiors.ts` | a locked inner door opens for the job that needs the room, and from inside | not yet |

On Low no lamp lights a person (`LAMP_SPOT_BUDGET.low` is 0), so night scenes are looked at on Medium.

## Missions

| Mission | State (none has passed yet) |
|---|---|
| M13 Contact Prints | x13a: played to the end, no jump. Quit at o7 and Continue went back to o4 (four steps lost: changed since, 01fff3bbc). Rita still too dim in o8 |
| M14 Cold Room | x14a: played to the end, no jump; one fight lost, Retry right, Yiannis lives. Talks to Mayhew with the gun in his hand, police called for it (changed since) |
| M15 Brownout | not played: needs the blackout. The mission's side of it is in (57db1c8cd) |
| M16 Margin Call | w16a: one skipped step (o4b, the witness got away from the bot); the rest right |
| M17 The Lease | x17a: played to the end, no jump. o0 Delphine stands inside Tina (changed since). The bot's mark on o8 is its own fault |
| M18 Cold Storage | as M15. o7b, the gun and the new lines not seen yet |
| M19, M20 | not played |
| M21 Carbon Copy, wire | x21a: the records room is right; two steps passed over by the bot. y21a: a guard stood on the desk after Retry (changed since, c6a9eb129) |
| M22 The Address | x22a: played to the end, no jump. Tina's payphone and the light at the hotel changed since |

### Runs w16a, x13a, x14a, x17a, x21a, x22a (24 Dec, set 5; w16a set 4b)

Found and changed, NOT seen in play yet:
- a quit lost every step since the last autosave, up to 90 s of play on foot; a new step now saves within 2 s (not while driving, as before);
- the weapon stayed in the lead's hand through the scenes after a fight; a scene now puts it away;
- a fighter pushed sideways by his squad stood on top of a desk (this was the "guard in the air" of M21, not the room);
- the goal line was still fading out under the first spoken line, both unreadable (M21 o5).
Explained: "two blows in one instant" (M21 o9) are one heavy blow and the wall behind him (`melee.ts`, slam). In a small room that takes 54 of 100 at once; asked of gameplay.
Open: the speaker of a subtitle is not always the one shown (M17 o2, M22 o6), with gameplay. M13 o7 logs a shape with NaN corners near the Arden, every run; the bot now names it.

### Runs v13a, v17a, v21a (24 Dec, set 4b and before the talk camera of set 5), boards beside their story.md

Seen right for the first time: Earl under a street lamp, facing Delphine; Brannock with him, and Wurtz with Ricky, in the picture while she photographs them; Eleni at her desk with Nick
at her door; the shop scene in the shop; Bernard at his table; the office on the eleventh floor reached by elevator. The bot's mark on M17 o8 ("not the room") is its own fault: the room is right.
"She bled to death" (q17c, below) was a guess and is withdrawn: bleeding ends at a tenth of the player's health, and in v17a she walked 817 m with 3 left. What struck her is not known.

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
