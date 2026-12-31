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
| M3 Hack | **PASSED**, 25 December | Run v10, whole on Medium, set 9: no help, no Retry; the film, Navarro, the caught fare and Delroy are right in every line, Teddy is seen at the wheel. The rival won the race in it and drove on; runs 11 and v9 won it. Known and not of the mission: gray hair at Delroy's cap (hair's fix waits for a set); while he drives, the fare in the back is heard, not seen | `m03_v10`, runs 7, 8, 11, `m03_v9` |
| M5 Contact Sheet | **PASSED**, 30 December | Run 17, whole on Low, no help, no Retry: the bill paid at once (card $500), and the escape won by a clumsy player (stands 3 s, stops dead, runs the wrong way). Run 14 put the bill off (card $20). Pictures on Medium in v9. Known, characters': Bernard without a neck in some shots | `m05_r17`, `m05_r14`, `m05_v9`, runs 8, 9 |
| M6 The Club | **PASSED**, 25 December; replay open: the walks (thoughts, cut) | Run v10, whole on Medium, no Retry: every line and scene looked at. Brannock is gone while the women count (o5c), Marcus stands at his service door. Second answer, Retry and quit in runs 1 to 4. Known and not of the mission: the strap of Delphine's handbag sinks into her chest when she leans over the table (cutscene s4, s6; characters told) | `m06_v10`, runs 1 to 4 |
| M7 Yes | **PASSED**, 31 December ; dinner and the plate seen in play (w1, w3) | Whole on Low (run 9) and Medium (s3), no help; all three answers, quit and Continue in runs 1, 2 and 5; no step of it can be lost. Ma's dinner on High (h3, o2b and o3): both on their chairs at full height, the door leaf out of the way, 16 of 17 lines right; the seventeenth ("Sit.": Teddy sat down before her face) fixed and seen on Low (c1, 0 of 17). Known and not of the mission: the dishes are stand-ins until food's dinner comes with the new city; Moretti's van says MERCY'S (vehicles) | `m07_r9`, `m07_s3`, `m07_h3`, `m07_c1` |
| M8 Back Stairs | **PASSED**, 31 December, on a test copy; replay open: map step, Lonnie, patrol cars | Test copy: this branch + integration c96fa64fc + the Garment fronts; not a set yet. Whole on Low (t15): no Retry, no jump, every line of M8 in its shot, over the roofs by a real leap. The fall (f6): dead after 18.7 m, Retry on the ledge at the same hour with full health, and on from there. Quit on the roof, Continue (q2): from the start of the escape, to the end. Medium in parts: v5 (the street, Brannock, Lonnie), v4 (the escape, Rita's bar), v7 (the roof with nothing but her own fire escape, after the old house `row522` was taken off the lot). To play again once on the map step. Known and not of the mission: Delphine bald over her shoulder on Medium with the newer hair (hair), the porter's "Afternoon" at night (audio's `inHours`) | `m08_t15`, `m08_f6`, `m08_q2`, `m08_v4`, `m08_v5`, `m08_v7` |
| M9 Independence Day | **PASSED**, 25 December; replay open: o6 (thoughts, sound), o9 (pursuers in Penn) | Run v4, whole on Medium (set 8), no help, no Retry: every line right but two in the ambush; these two taken again on set 9 (s4): Lonnie and Teddy face us. Second answers, Retry and quit in runs 2 and 3. Known and not of the mission: dark hair gray under a lamp, Earl's borrowed head (hair, characters) | `m09_v4`, `m09_s4`, runs 2, 3 |
| M10 Five A.M. | **PASSED**, 30 December ; replay open: the cut on the way to the Rail | Run 17, whole on Low: no help, no jump, no Retry; the race was won, so the brawl was not played in it (it only follows a lost race). The brawl, its Retry, the quit and both answers were seen in earlier runs. Runs 13 to 16 and 18 (the race lost on purpose) lost the brawl because the bot never pressed F there: its getting out stood in the wrong branch. That F was ignored in a rolling van was a guess of ours about run 16, not seen; F brakes and lets him out now all the same. Run 19, the race lost on purpose: out of the van with one press, the two men beaten, health 88, on to the Baeks. The Baeks' scene again at their real door (narrative 8a07e0b69), o3 and o4 on Low, 31 December: right in all 9 lines (c1) | `m10_r17`, earlier runs |
| M11 Tax Day | **PASSED**, 30 December | Run 6, whole on Low, no help, no Retry; run 7, whole on Medium: every line right, Tina in her booth, Lonnie at the window, Delphine on her stool at Rita's. Retry in run 2, quit in run 4. The pie stood on the wrong table; put before Tina's seat since, not seen yet. The arcade scene again at its real door (narrative 8a07e0b69), o4b and o5 on Low, 31 December: every line in its shot (`m11_c1`); its words belong indoors ("Sit, sit", "Sixty degrees in here"), told to narrative | `m11_r6`, `m11_r7`, runs 2, 4 |
| M12 Lunch Counter | **PASSED**, 25 December; replay open: car at the curb, monte game, first shot of the film | Run v9, whole on Medium, every line right; the last picture (o3b) taken again: Teddy and Ruth sit at the end of the counter while Delphine speaks of them (s2). Second answers, Retry and quit in runs 2, 3 and 5 | `m12_v9`, `m12_s2`, runs 2, 3, 5 |

## Passed

A later set reruns these. Each with the build it was passed on.

| Mission | Date | Build | Run |
|---|---|---|---|
| M3 Hack | 25 December 2026 | f2a5dc091 (set 9 and this branch) | `docs/bot_runs/m03_v10`; again on the new city (KIT ec4861d42 with this branch, a test copy that is not pushed), whole on Low, 30 December: `m03_k1` |
| M9 Independence Day | 25 December 2026 | 0969630e4 (set 8, whole run); ee070e18a (set 9, the ambush alone); 39afb3603, whole on Low, no Retry | `docs/bot_runs/m09_v4`, `m09_s4`, `m09_r5` |
| M6 The Club | 25 December 2026 | ee070e18a (set 9 and this branch), whole on Medium; 39afb3603, whole on Low | `docs/bot_runs/m06_v10`, `m06_r11`; o1's film again with its changed line, Medium, 30 December: `m06_s1` |
| M5 Contact Sheet | 25 December 2026 (played), 30 December (looked at) | dddc986a, whole on Low | `docs/bot_runs/m05_r17` |
| M11 Tax Day | 25 December 2026 (played), 30 December (looked at) | 39afb3603, whole on Low; 64d52cff0, whole on Medium | `docs/bot_runs/m11_r6`, `m11_r7` |
| M10 Five A.M. | 30 December 2026 | f492a610f, whole on Low, the race won; e276992e2, the race lost and the brawl | `docs/bot_runs/m10_r17`, `m10_r19` |
| M8 Back Stairs | 31 December 2026 | a test copy that is not pushed: this branch with integration c96fa64fc and the Garment fronts; whole on Low 9a318ba75, the roof on Medium c4107fe5 | `docs/bot_runs/m08_t15`, `m08_f6`, `m08_q2`, `m08_v4`, `m08_v5`, `m08_v7` |
| M7 Yes | 31 December 2026 | whole on Low and on Medium earlier; f81ff93ba, Ma's dinner on High; ef80d9fea, the same on Low with the last shot fixed | `docs/bot_runs/m07_r9`, `m07_h3`, `m07_c1` |
| M12 Lunch Counter | 25 December 2026 | whole run on set 8; 581c8088b (o3 to o4) | `docs/bot_runs/m12_v9`, `m12_s2` |

To take again once a set stands on integration's new look (oversight, 25 December): M9 o7, Delphine's and Teddy's lines, whose faces are nearly black before the lit shops; if they still are, they go to the look critic.

## What a pass still needs (25 December, 13:55 UTC)

A pass: one full run without help, all answers, a failure with Retry, quit and Continue, pictures right on Medium.

| Mission | Full run without help | All answers | Failure and Retry | Quit and Continue | Pictures on Medium |
|---|---|---|---|---|---|
| M3 | runs 8, 11, v9, v10 | none to choose | yes | run 7 | **v10** |
| M5 | run 10 | none to choose | run 9 | run 8 | v6 waits |
| M6 | runs 3 and 4 | runs 1 and 3 | run 2 | run 4 | all but Marcus (o7) seen in v5 |
| M7 | runs 2, 5, 9 and s3 | runs 1, 2 and 5 | no step of it can be lost | run 5 | s3; the dinner on High in h3 |
| M9 | runs 2, 3 and v4 | runs 2 and 3 | run 3 | run 3 | **v4, s4** |
| M10 | open (one Retry each time) | open | runs 5, 6 and 7 | run 6 | open |
| M11 | runs 4 and 5 | none to choose | run 2 | run 4 | open |
| M12 | runs 3, 5 and v9 | runs 2 and 3 | run 2 | run 5 | v9, all but o3b |
| M8 | t15 (test copy) | none to choose | f6 | q2 | v4, v5, v7 |

To place once a set stands on the new city (food-74, 30 December): Ma's dinner in M7 o2b and o3, `interior.carmen_apartment`, table top y 11.586: `pernil` (-0.27, 6.43, yaw 1.75), `pernil_plate` at (-0.88, 6.43, yaw -1.57), (-0.60, 6.68, yaw 0), (-0.60, 6.18, yaw 3.14); `pernil_plate_end` after the talk. The room's own plates and blue pot must be off the table then (interiors 2).
Food, 30 December 22:00 (54c0f3edb on claude/food-74): place them under the name `'#table'`, `roomFood.place('interior.carmen_apartment', '#table', [...])`. Three clean plates lie there when no scene is on; under that name the dinner replaces them, and `null` brings them back. Positions unchanged; the room's gray plates are gone in interiors 2's newest. Food saw it on the room page, not in the mission.

To walk again once the map step stands (interiors, 31 December, claude/interiors-map-fit 51875f2df and 404846182): M6 the Arden's back stair (42 cm to the right), service corridor (front wall), boiler room (workbench 1.35 m back, slot `marcus`, marker `stash`); M7 Ma's flat (bathroom door, wardrobe); M8 the fire escape 8 cm deeper (OUT -1.70) and the wing's collider: `tests/stairWalk.test.ts`, `tests/leap.test.ts` and one run; turnstiles at Penn and Herald Square. At the same time: Ma's dinner under `'#table'`, one High picture run of M7 o2b and o3 (oversight), the porter's hours (audio's `inHours`, M8).

Starts against what moved, on paper (31 December; places of narrative 8a07e0b69, doors of gameplay's set 5cb7c7ce4): M6, M8, M11 start at the Arden, 1.9 m before its lobby's door (moved 31 m); M10 o3 at the Seoul Star's (129 m), M11 o4b at Lucky Quarter's (31 m), both 1.9 m before the door. M3 starts at the Penn hack stand, M5, M7, M9, M10 and M12 at the Corwin: not moved. The Corwin's point was the middle of its front, 7 m from the lobby's door; since narrative 647425a5d it is 1.9 m before that door: to be seen in the next run that starts there.
