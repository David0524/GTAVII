# Mission play: M23 to the end, then the side missions

Branch `claude/mission-play-74-c`, on the set recorded in `docs/MISSION_PLAY.md` (a368d8d9, patches up to 82).
"Passed" means one single run with no skipped step, no jump, and every picture looked at and right.

## Where a run starts
`saves/save_mN.t74save.json`: a game with every main job before N done, at the moment after "Go there now" on the last job's card. The `.md` beside
it lists the choices, flags, money, place and clock. They are made by `tools/gameplay/storySave.cjs` through the game's own dialogue, reward and save
code. They are not a played game: no wounds, no spent ammunition, no side jobs. The bot imports the file and presses Continue on the title.

## Checks (24 Dec)
| Check | Result |
|---|---|
| tsc | clean |
| Scene check, indoor | 124 of 124 |
| Scene check, street | 133 of 135: M25 o4 (Mayhew stands, he is to sit in his car), M26 o7 (Gus Wilkie out of the picture from 1 side of 4) |
| Fight starts | M23, M24 clean; M28 in a wall or furniture 1.9%; M29 2.2%; M32 0.1% (another 0.9% on another floor or cut off). M27, M31 are fought in the street and are not checked by this tool |

## Missions
| Mission | State |
|---|---|
| **M23** | **passed**, Low: run 22 (set aa67fdcd0), every step played, quit on Penn's platform and Continue, second choice; first choice in run 20 |
| **M24** | **passed**, Low: run 19 (set 8), every step played, fight won at the first try with the guard, every picture right. "Refuse", Retry, quit in o3 and Continue: run 18 |
| **M26** | **passed**, Low: run 14, every step played, fight and chase won at the first try, every speaker in the picture. Quit and Continue: run 8; arrested, Retry: run 12 |
| **M25** | **passed**, Low, on the merged set (459a3347f and before: fbf9a3c18): run n25_1, every step played, rain and a wet street in play and in the film (`img/m25_wet_street_low.jpg`, `img/m25_rain_film_low.jpg`), Kearney and Mayhew seen in every line. Other choice, quit and Continue: runs 3 to 7 |
| M27 | **open again** (the men at the lockers were drawn on the street above, nobody saw them; fixed in b0355a765, playing as j27_1). Before that:, Low: run 11, every step played, locker fight won at the first try (health 90 to 61). Other choice, quit at the lockers and Continue: run 7; Retry: runs 5, 8, 10. On Low Delphine stays dark indoors (no spare lamp there); on Medium she can be read (run m27_med) |
| **M28** | **passed**, Low, on the merged set: runs n28_2 and j28_1 (joint branch, sha 940985486), every step played, all ten lines of the walk heard, the fight won at the first try: all three men, the first two beaten while the bot still counted its walk (`img/m28_fight_j28_1.jpg`), the bedsheet open behind Mrs. Pruitt, the crowd round her (`img/m28_passed_square.jpg`). Lost fight and Retry: runs lost2, n28_1; second choice: run 10; quit and Continue: run 8. Still wanted: hands on the poles, listeners (clips are ready, the crowd needs them in its list), one High picture |
| **M29** | **passed**, Low, on the merged set: run n29_1, "Calloway", fight won at the first try. "Burn it": d5 (with Retry), "the paper": b2, "keep it": b3. Quit in the fight and Continue: run 2 |
| M30 | run n30_1 on the merged set, "keep": every step played, Nick's hand at his tie. Not passed: under the choice the film now shows only the floor, a gray cross and a wall socket (`img/m30_s5_floor.jpg`), with UI. Other choices: runs 3 and 5; quit: run 4 |
| **M31** | **passed**, Low, on the merged set: run n31_1, the shop, fight won at the first try, the vote with the room full. The kye: run 6; "keep the club moving", quit: run 5; lost and Retry: run lost2 |
| **M32** | **passed**, Low, on the joint branch: run j32_2 (sha b0355a765), "kept", quit in Penn and Continue, every step played, the men seen (`img/m32_penn_fight_men_seen.jpg`, `img/m32_penn_continue_men_seen.jpg`), fight won at the first try, the last film with the pretzel right. The other three ledger endings: b2 burned, s2 Calloway, p2 the paper (before the merge, and with unseen men in Penn). Before b0355a765 the men stood on the street above and shot unseen (`img/m32_penn_fight_nobody_before.jpg`) |

## Found so far (24 Dec)
- M23 runs 1 and 2: the job did not begin, and the fault was in my save: M23 had begun by itself while the save was being made, so it was saved as "active" with
  nothing running it. Ten of the 16 saves had a job like that. The tool is fixed and the saves are made again. (A street mugging was blamed first; that was wrong.)
- Weather was set at New Game only, so M23 and M25 would play dry although their lines speak of rain. Patch c1; not yet seen.
- The fight check judged two fights in the wrong place (M23 o7, M28 o2b). Patch c2.
- Continue with a lead who is not Teddy: Teddy's body is cancelled in the middle of its build, `dispose()` threw, the loading card took that for a failed cast and
  lifted early: Delphine squats in the road with her arms out (`img/continue_lead_unposed.jpg`, M23 run 2). Patch c3; not yet seen.
- From M7 on Teddy carries the service revolver in shirtsleeves, it shows, and anyone within 10 m on the street gets the police called ("weapon_seen"). In M25 he
  walks into the station house with a pursuit on him (`img/m25_o1_pursuit_run1.jpg`). `content/flags.json` says `flag.teddy_collector` (M7) puts him in a tan sport coat;
  no code reads the flag. With gameplay.
- M25 run 1 (old build b): the title stands over a black gap between two buildings (`img/m25_begins_run1.jpg`). To be looked at again on the new interiors.
- The map's pencilled route cut through houses: a destination was joined to the nearest street corner, not to its street. To the loft in the middle of W 30th the line
  left W 31st 75 m from the door (M24 run 2; the bot followed it into a yard between the houses and got no further). Patch c4, with tests; not yet seen in the game.
- M24 o0 (Low, run 2, pictures 004 and 005): Nick and Eleni in the picture on W 30th, the right line under it. The way there was jumped, so it proves the scene only.
- Vite serves one preview per folder: two runs from one folder and the second has no server. `tools/gameplay/playRun.sh` gives each run its own.
- M23 run 6 (Medium, build 29be12bb), stopped at o3: at the Arden's street door E opened "Kill some time" (a chair in reach), not the door, although nobody can wait in the
  middle of a job. Patch c5: no "Wait" prompt while a job runs; not yet seen. o2 played with neither speaker in the picture: the bot's fault, it stood still while
  the scene waited for it to walk up to Marcus. The street is dry although the weather is set to rain: no rain is drawn in this set.
- M24 run 3 (Low, build 29be12bb), stopped at o2. o1b "Face the tile, the whispering arches" was done at Grand Central's front door: a step that names a room and the
  building it is in was done in either (also M23 o1, and side tar_beach o4, four_pianos o3, whispering_corner o5). "Go into Grand Central: the whispering a…" was cut, and
  names with writers' notes ("OTB parlor, invented") could be shown. Patch c6, with tests; not yet seen in the game.
- M24: Grand Central is empty at noon (Low, picture `img/m24_grand_central_run3.jpg`), though the step is written as the noon rush.
- M23 run 7 (Low, build 18d910e9): o2 without a speaker in the picture again. The opening to Marcus is a metre wide and clear (measured on the room's own colliders); the bot
  clipped the bottom stair and did not get through in the scene's 45 s. Bot changed.

## Rain: what needs to be seen once it is drawn (WEATHER makes it, INTEGRATION brings it in)
| Mission | Step | Why |
|---|---|---|
| M23 | o1 to o3, o8, o9, o11: all the streets | the mission's weather is rain; o2 is written with rain on the grate above |
| M23 | o10, `dlg.m23_mi_sook` | "You're soaked." Delphine's clothes should look wet too |
| M25 | o1, o3 and o5: the streets | o5 reads "Walk back to the Corwin in the rain" |
| M25 | o4, `dlg.m25_the_car` and `cut.m25_the_car` | "Same rain, almost."; rain on the windshield, rain-streaked glass, wipers off |
- **M23 could not be finished by anybody past o3** (run 7, Low, build 18d910e9). The street's ground lay over the stairs of Herald Square station, mesh and physics:
  Delphine walked over the stairwell into an open lot in the middle of the block, and the token booth scene played 20 m away under her
  (`img/m23_o4_lot_in_the_block_run7.jpg`). The same over Grand Central's sunken hall, ramps and arches (M24), and wherever interiors' `below.json` has an opening:
  47 of them, in the Corwin, the Velvet Moon, Penn Station and the Garden too. Nothing read that file (ENGINE_REQUESTS 12). And 3 m under the street the player was put back
  on top. Patch c7, with a test over every opening. Seen in the game: she walks down to the mezzanine (`img/herald_sq_mezzanine_open.jpg`).
  Left shut: Penn Station's stair in the open 7th Ave sidewalk, which has no railing yet.
- M23 o3 and M24's start, o0 and o1 were walked without a jump in these runs (940 m, 225 m and 1749 m).

## On gameplay's set 2 (dbc30bdab), 24 Dec morning
Runs are played on a checkout of set 2 with the patches below on top, not with this branch's newer narrative text.
- **M23 o2: hardly anybody gets to Marcus.** Two pinches in the Arden's service corridor for a player 0.64 m wide: 8 cm of play between the back stairs' rail and the wall by
  the trunk room, 10 cm between their foot and the service door's wall. Measured in the game's physics. Patch c8, with a test; seen: she walks to him.
  (Corrects the entry above that called the way clear: that measurement had left out the sloped stair and its rail.)
- **M23 o4: the station stairs lie under a black sheet**, Delphine in it up to her hair (`img/m23_station_stairs_under_base_run9.jpg`): the dark base under the city, 0.35 m
  down, drawn but not solid. Patch c9, with a test; not yet seen.
- M23 o5: the way is walkable, down the stairs, over the turnstiles, over the passage gate and into the passage (`img/m23_passage_walkable.jpg`). But the gate carries a padlock and a steel grille up to
  the ceiling: it looks shut, no door's `key` is read by any code, and she jumps through the grille. With interiors.
- M23 run 9 (set 1): o6 failed ("They caught up with you") because the bot had been set down in the street. Retry then said step o1, clock 4:40. To be tried again on set 2.
- **M23 run 10** (Low, set 2 with c8): o1, o3, o4 and o5 walked without a jump: the first time anybody has got through Herald Square station. Clerk, Brannock and Delphine are in
  the picture at the booth.
  - o2: Marcus stands exactly behind Delphine's head (`img/m23_o2_marcus_behind_her_head_run10.jpg`); the scene began while she was in the corridor. Patch c11: the step names the trunk room.
  - o4: "Brannock at the top of the stairs" is said while he stands 0.9 m from her (`img/m23_o4_brannock_beside_her_run10.jpg`). With narrative.
  - o6 cannot be played as written: the HUD says "Out to the street" in the very passage she is to lose them in (`img/m23_o6_out_to_the_street_run10.jpg`). With gameplay.
  - **Retry did nothing**, in runs 9 and 10: a small street job had begun by itself behind the Failed card, and Retry refuses while any job runs. This can happen after any
    failed mission. Patch c10, with a test that fails without it; not yet seen in the game.
- M24 run 7: the bot had walked into a tailor's shop on W 30th by its open door and did not find out again (so did the runs before it). Bot changed.

## M24 run 8 (set 3) and M26 runs 1 and 2 (set 3b), Low

- M24 o1b and the way to o3: skipped, the bot did not find Grand Central's ramps. Whether a person can walk them has not been checked yet.
- M24 o2: the text has Calloway and Nick in opposite corners (whisper_a, whisper_b), he walks right up to her.
- M24 o4, o5: a hole in the garage ceiling over the booth, a bystander between the camera and Augie (img/m24_o4_garage_ceiling_hole_run8.jpg).
- M24 o5b: six men, Nick unarmed, dead in 3 s, and again 1 s after each Retry. The help text tells him to aim and fire. Narrative makes it a fist fight.
- M26 o6: Teddy set down between the door jambs of the Corwin; in o7 the camera looks into the shop next door and nobody is in the picture
  (img/m26_o7_nobody_in_picture_run1.jpg). Patch c13, not yet seen. The tail in o8 and the chase in o8c were lost; Retry itself worked.
- M26 o5: the photograph counted although the man cannot be seen in it. o9: Prentiss was not there. No fire engine seen.
- M26 run 2: after Continue Teddy stood 1.2 m under the sidewalk and could not move (img/m26_sunk_in_the_ground_run2.jpg). Patch c14; the cause is read from
  the code and tested there, the run has not been reproduced.

## M23 run 14 and M24 run 12 (set 5), Low, both from the start

- Right now in M23: o2 (both faces), o6 (img/m23_o6_chase_run14.jpg: she runs, the steel door at the end, black, Penn's platform), o9, o10, the end card.
- Wrong in M23: o4 Brannock beside her (now on the stair landing), o6 the second man stood at the gate (c21), o7 Brannock in neither picture (cause not known),
  "Hail a cab" on the platform and no train for o8 (c20), o12 Delphine's head cut off (gameplay). o3 and o8 were jumped by the bot.
- Right now in M24: the walk down to the arches, o2 (img/m24_o2_arches_run12.jpg), the choice, o4, o7.
- Wrong in M24: o5b lost twice: Nick is boxed in inside the dispatch booth, a driver stands on the counter (img/m24_o5b_on_the_counter_run12.jpg). o3 was jumped by the bot.
- "Refuse" at the arches, quit and Continue in the middle: not played yet, in both.

## M25 runs 2 and 3 (set 5), Low

- Run 2: every step walked, the film watched to the end, first choice. img/m25_o2_kearney_hidden_run2.jpg, img/m25_film_car_without_body_run2.jpg, img/m25_film_right_run2.jpg.
  A second car shadow and a red glow in the film's last shot (img/m25_film_shadow_beside_run2.jpg): the mission's own car, hidden without its shadow (c23).
- Run 3: quit in o3, Continue: the job goes on, but from o1, 20 game minutes back. The game saved only every 90 s and as the page goes away (c24: at every step).

## M24 runs 13 to 15 and three tries of its fight (set 5), M26 runs 4 and 5 (set 6), Low

- M24 13, 15: every step up to the fight o5b walked. o5b (three drivers, tire irons, hard; Nick with fists) lost by the bot in both, also after Retry; Retry itself put him back to the step each time.
- The fight alone, from o4, with a bot that strikes at once and never blocks: won with 22 health left, won with 26, lost (one overhead swing to the head took 56 of 110). Run 14, also from o4: won with 50.
- **Nobody could block or dodge in the game**: only gameplay's test scene called `g.block()` and `g.dodge()`. The guard is the aim button now (c29, tested, not yet seen); the dodge is with gameplay.
- "Refuse" at the arches, and quit and Continue in the middle: not played yet.
- M26 5: o1 to o8b walked, the tail held for 249 m. o8c: first try no "Tackle" (Teddy out of breath, c27), caught on the second. o9: could not be finished, the police stayed on him
  because the revolver the step had drawn stayed in his hand (c28). c27 and c28 not yet seen. In o8 the man wears no tan jacket and carries no gas cans (characters).

## Night of 24 to 25 December: M24 runs 16 to 18, M26 runs 6 to 9, M23 run 15

- **Continue could lose the story** (M24 run 17): a street job had begun before the saved job was taken up, and kept it out for good. c35; run 18 and M26 run 8 go on where they were left.
- The guard works (img/m24_o5b_guard_run16.jpg). The fight in o5b: won 1 (48 health left), lost 2 since then. In the lost ones the bot guarded once each time.
- "Six drivers": there are three. Text changed. The hole in the garage ceiling was the dark underside of the booth's roof: painted, on posts. Augie's chalk board: img/m24_o4_chalk_board_run18.jpg.
- M26 o8b: a frightened man fell back without end (c31), seen fixed. o9 played 90 m from Prentiss while Teddy stood in a lobby (c32), seen fixed.
- M26: things in people's hands (c33): img/m26_o8_tenants_carry_run8.jpg, img/m26_o7_bernard_typewriter_run9.jpg. Mrs. Pruitt's face is black at night on Low: no talk light there (gameplay).
- M26 o9: a truck stopped before the lens (img/m26_o9_truck_before_lens_run9.jpg), c36, not yet seen.
- M23 o4 played at the top of the station stairs, the token clerk 13 m below: Brannock no longer counts as somebody she has walked up to (c35, `aside`). The way down, over the turnstile and into the
  passage was walked by itself in the lab.
- Bot faults that spoiled runs: pressed E in a door it was through, looked for an elevator where there are stairs, hung on a parked car in a chase, walked straight at people 77 m off. All changed.

## 25 December: M27 runs 5 and 6, M26 run 11, M28 run 1, Low

- M27 5: died in the locker fight (o7b), Retry put her back to the step. 6: won, health 78 to 1. In o3b the step was over while the bot was still on its way out of the loft; it then
  jumped to the dock as Delphine. Bot fault, changed: a step that is over is not walked to any more.
- M27 o4: Brannock leans at the wall beside the door Nick comes out of and showed him, and the picture, his back all through the talk. o7: a small back at the lockers for five lines. Both c49.
- M26 11: fire engine not in that build (c47). A payphone line had nobody in the picture; a lamp post stood before the lens in o7. Both c49.
- M28 1: Broadway is an ordinary street with cars; the step says a march. Ordered from sim, signs and banner from characters.

## 25 to 30 December: M26 runs 12 to 14, M27 runs 7 to 11, M28 run 2, Low

- M27 o7b: won 3 times in 7 with four men, then lost twice more with three. The next man stood 5 m before her, firing, in the moment the last one fell. Now two seconds between them and they come from
  up to 14 m (c52); run 11 won at the first try. A step that was lost is one level easier the next time.
- M27 run 9: Retry under Penn Station put her on top of the concourse, because a slow machine had not built it within 20 s (c51, not yet seen).
- M26 run 13: "Tackle" stayed away with Teddy 0.1 m from the firebug. Four chases since then: caught at the first press. Cause not known; the bot logs it.
- Faces indoors had no light at all in normal play (c50). Bars or a counter right before a face: shown from the side (c50).
- M28 2: sim's march is in. Two movers had Mrs. Pruitt down in 4 s (c53: a third of the harm). The column began a street away from Nick, whose corner was 50 m from Broadway (c53: he stands at Broadway and
  W 32nd, the line waits for them, they are in the square before him).

## 30 December: M28 runs 3 to 7, M29 runs 1 to 4 and b2, b3, M25 runs 5 and 6 (rain copy), Low

- "Broadway & W 34th St" was the end of Broadway at 33rd (a gap in the street data): the march and Mrs. Pruitt stopped a block short of the square, and the crowd gathered 80 m from her (c57).
- The column counted Nick's place while the player was still Delphine, and began past him (run 3). Signs, banner and bedsheet: src/engine/marchSigns.ts, 40 marchers on Low.
- M28 o2b: crowbars against fists at "hard" was won once in five first tries; the step has a level of its own now ("normal").
- M29 o4 happened "here", wherever he stood: Lisle in the dark street, Gus on the sidewalk, nobody at the Shamrock. It is in the room of the ending he chose now (c56). Calloway stands by her sedan (c55).
- M25 with weather's rain of 23 December (testcopy/): streaks in the film. Kearney was behind his typewriter for four lines (c54, c56, playing now).

## 30 December, evening: M28 runs 8 and 9, M29 b1 and d4, M30 run 3, M31 runs 1 and 2, M32 runs 1 and 3, Low

- M28 9: a man stood before the bedsheet's HOME for the whole talk: when the crowd gathered, the two who hold it walked apart (6.4 m). The cloths get their places first now, nobody between them and her (c60, headless check in tools/sim/march.ts).
- M29 d4: "Burn it" played in the basement; the bot circled in the lobby over the boiler, because its way down turns back under the floor it stood on (legs.cjs).
- M31 2: Delphine in the dining room, Mi-sook in the back room behind the wall. o4, o5 and M23 o10 name the room (`room: "back"`); a locked door to it opens for the job.
- M32 3: the lead switched to was put on the first free place of the whole station, a dark subway platform; she fell on the tracks and could not get out (c62). The bot paced the cutting floor, 71 m up, for seven minutes before it learned to leave a building for the car.
- The brown-orange of M28's pictures is the old build. The same moment on KIT (ec4861d42), 10 in the morning: blue sky, gray stone (`img/m28_walk_old_build_and_kit.jpg`). KIT has no march yet.
- An M31 run was started twice over the same folder and is void (mine).

## 31 December: the merge with gameplay's next set (gray stone, blue sky, rain), side jobs

- The crowd of M28: both cloths on her far side, nobody between Nick and her, room round him (c60, c64, c65). When the crowd set off for her from two streets away it was lost on the way.
- Continue under the street: he was let go behind the title and lifted to the street (c65); the save knows his building now, because Penn's doors are 40 m from its middle.
- Two keys on one: "Wait" at Carmen's kitchen table and the diner's menu before Takis took E together with the talk. Whoever has a job to offer wins now (c66).
- Side jobs: a talk set somewhere in the street waits until he is there (Fire-Escape Gardens: over 700 m from her stand).
- The failed card went away by itself after 14 s and the mission with it; UI has fixed it.

## Fights as the story writes them (24 December, tools/gameplay/missionFights.ts, open floor, no cover, 12 tries each; before set 5, whose rules changed them)

Before c12 every step with `weapons` began with fists: item.revolver_service was looked up as weapon.service, which no item carries. M7 gave one cartridge for the revolver, not a box.

```
before c12
M14 o4b [firefight, normal] teddy_arce with fists against 3 stickup_man: stands: lasts 5 s; plain: 0% won, lost in 5 s; guarded: 0% won, lost in 5 s
M18 o6 [firefight, normal] teddy_arce with fists against 4 carrier_muscle: stands: lasts 8 s; plain: 25% won in 19 s, lost in 8 s; guarded: 8% won in 44 s, lost in 17 s
M27 o7b [survive, hard] delphine_moore with fists against 5 plainclothes, 75 s: stands: lasts 2 s; plain: 0% won, lost in 2 s; guarded: 0% won, lost in 2 s
M26 o8b [firefight, hard] teddy_arce with fists against 1 hired_firebug + 2 stickup_man: stands: lasts 5 s; plain: 0% won, lost in 5 s; guarded: 0% won, lost in 5 s
M24 o5b [firefight, hard] nick_varelas with fists against 6 carrier_muscle: stands: lasts 5 s; plain: 0% won, lost in 5 s; guarded: 0% won, lost in 6 s
M32 o4 [survive, hard] delphine_moore with fists against 3 plainclothes + 2 lisle_driver, 75 s: stands: lasts 2 s; plain: 0% won, lost in 2 s; guarded: 0% won, lost in 2 s
M31 o2b [melee, hard] delphine_moore with fists against 1 lonnie_gage: stands: lasts 13 s; plain: 100% won in 9 s; guarded: 100% won in 9 s
M29 o2b [firefight, hard] teddy_arce with fists against 2 plainclothes + 2 lisle_driver: stands: lasts 3 s; plain: 0% won, lost in 3 s; guarded: 0% won, lost in 3 s
M28 o2b [defend, hard] teddy_arce with fists against 6 prentiss_mover: stands: lasts 8 s; plain: 25% won in 29 s, lost in 9 s; guarded: 0% won, lost in 16 s

after c12
M14 o4b [firefight, normal] teddy_arce with revolver_service (6 in it, 18 more) against 3 stickup_man: stands: lasts 5 s (1 of 12 over by themselves); plain: 83% won in 3 s, lost in 3 s; guarded: 83% won in 3 s, lost in 3 s
M18 o6 [firefight, normal] teddy_arce with revolver_service (6 in it, 18 more) against 4 carrier_muscle: stands: lasts 8 s; plain: 83% won in 7 s, lost in 10 s; guarded: 83% won in 7 s, lost in 10 s
M26 o8b [firefight, hard] teddy_arce with revolver_service (6 in it, 18 more) against 1 hired_firebug + 2 stickup_man: stands: lasts 5 s; plain: 92% won in 3 s, lost in 2 s; guarded: 92% won in 3 s, lost in 2 s
M28 o2b [defend, hard] teddy_arce with fists against 6 prentiss_mover: stands: lasts 5 s; plain: 0% won, lost in 9 s; guarded: 42% won in 26 s, lost in 7 s
M27 o7b [survive, hard] delphine_moore with mercer_38_pocketbook (5 in it, 20 more) against 5 plainclothes, 75 s: stands: lasts 2 s; plain: 0% won, lost in 2 s; guarded: 0% won, lost in 2 s
M24 o5b [firefight, hard] nick_varelas with fists against 6 carrier_muscle: stands: lasts 5 s; plain: 0% won, lost in 5 s; guarded: 0% won, lost in 6 s
M32 o4 [survive, hard] delphine_moore with fists against 3 plainclothes + 2 lisle_driver, 75 s: stands: lasts 2 s; plain: 0% won, lost in 2 s; guarded: 0% won, lost in 2 s
M31 o2b [melee, hard] delphine_moore with straight_razor against 1 lonnie_gage: stands: lasts 13 s; plain: 100% won in 5 s; guarded: 100% won in 5 s
M29 o2b [firefight, hard] teddy_arce with revolver_service (6 in it, 18 more) against 2 plainclothes + 2 lisle_driver: stands: lasts 3 s; plain: 0% won, lost in 4 s; guarded: 0% won, lost in 4 s
```
