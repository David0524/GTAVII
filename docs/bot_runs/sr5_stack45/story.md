Story run: missions 1 to 9, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

Build: engine 1ac82792, sim 96d01965, narrative 94856d127, gameplay stack to patch 45. Stopped at M9 (M8 rightly locked, because M6 never ran). BOT_FAIR=1, but the bot watched the thief for 21 s before running (fixed after this run).

**M4.o1 does not count as a pass.** The room `interior.feld_loft` was only a stairwell at street level in this build, and the scene played at its street door. The bot checked the room's name and that the people were near, not the room.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 127 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} |  | 2497 |
| 141 | M1.o1 dialogue: Meet Mayhew at the Flatiron | PASS | char.carl_mayhew 1.6 m;  [5 game s] |  | 2386 |
| 155 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | jumped to Broadway & W 26th St, then walked; HUD "Walk up Broadway with Mayhew" [2 game s] |  | 2481 |
| 166 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | jumped to Broadway & W 28th St, then walked; HUD "Walk up Broadway with Mayhew" [2 game s] |  | 2790 |
| 186 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | jumped to Broadway & W 30th St, then walked; HUD "Walk up Broadway with Mayhew" [2 game s] |  | 3019 |
| 205 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | the next scene's people from 29 m off: char.carl_mayhew there (2 s, 0 game s); jumped to Broadway & W 31st St, then walked; HUD "Hear him out, Broadway & 31st" [4 game s] |  | 3089 |
| 241 | M1.o3 dialogue: Hear him out, Broadway & 31st | PASS | char.carl_mayhew 9.5 m;  [15 game s] |  | 2917 |
| 247 | M1.o4 enter_interior: Get to the Corwin, W 31st St | PASS | jumped to interior.corwin_lobby (door); HUD "Talk to Mrs. Pruitt in the lobby" [2 game s] |  | 2952 |
| 274 | M1.o5 dialogue: Talk to Mrs. Pruitt in the lobby | PASS | char.odessa_pruitt 3.4 m;  [23 game s] |  | 6203 |
| 339 | M1.o6 wait: Use the desk to wait for 11 p.m. | PASS | jumped to interior.corwin_lobby, then walked; HUD "Stop the stick-up at the desk" [2 game s] |  | 6252 |
| 352 | M1.o7 combat: Stop the stick-up at the desk | PASS | 1 of them, takedown; put down by the bot (rigged) [5 game s] | warn [mission] unresolved place the red police call box, Broadway & W 31st St | 6186 |
| 386 | M1.o7b chase: Stop Mr. Lefkowitz, or let him call | PASS | 30 game s, nobody stopped him; HUD "Back behind the desk" [30 game s] |  | 6222 |
| 403 | M1.o8 dialogue: Back behind the desk | PASS | char.odessa_pruitt 7.1 m;  [14 game s] |  | 6241 |
| 407 | M1 dusk_on_broadway ends | PASS | {"status":"done","act":1} |  | 6189 |
| 421 | M2 night_desk begins | PASS | available, act 1, 1974-06-22 |  | 6443 |
| 451 | M2.o1 dialogue: Read the notice on the mailboxes | PASS | char.bernard_ostrow 5.1 m, char.odessa_pruitt 3.4 m;  [26 game s] |  | 6303 |
| 488 | M2.o2 dialogue: Meet the 'new management' | PASS | char.vic_prentiss 5.1 m, char.odessa_pruitt 3.4 m;  [34 game s] |  | 6143 |
| 493 | M2.o3 enter_interior: Check on Mr. Hollis, 11th floor | PASS | jumped to interior.corwin_floor11 (cell); HUD "Talk to Mr. Hollis, room 1112" [2 game s] |  | 6241 |
| 518 | M2.o4 dialogue: Talk to Mr. Hollis, room 1112 | PASS | char.walter_hollis 2.6 m;  [22 game s] |  | 6274 |
| 529 | M2.o4b combat: Throw Prentiss's 'movers' off eleven | PASS | 2 of them, melee; put down by the bot (rigged) [5 game s] |  | 2860 |
| 537 | M2.o4c dialogue: Check Mr. Hollis is all right | PASS | char.walter_hollis 2.6 m;  [5 game s] |  | 2861 |
| 562 | M2.o6 dialogue: Answer the desk phone | PASS | nobody to see;  [22 game s] |  | 2865 |
| 624 | M2.o7 wait: Use the desk to wait for 11 p.m. | PASS | jumped to interior.corwin_lobby, then walked; HUD "Use the desk to wait for 11 p.m." [3 game s] |  | 2905 |
| 628 | M2 night_desk ends | PASS | {"status":"done","act":1} |  | 2895 |
| 647 | M3 hack begins | PASS | delroy_tate stands 14 m off; context talk; available, act 1, 1974-06-24 |  | 2953 |
| 675 | M3.o1 dialogue: Talk to Delroy, Penn Station cab line | PASS | char.delroy_tate 1.4 m;  [25 game s] |  | 3054 |
| 686 | M3.o2 enter_vehicle: Get in Delroy's cab | PASS | in the mission car with F [7 game s] |  | 3173 |
| 692 | M3.o3 goto: Fare: down Seventh to 23rd St | PASS | jumped to W 23rd St & 7th Ave, then walked; HUD "Beat a rival cab to Herald Square" [2 game s] |  | 3260 |
| 724 | M3.o4 chase: Beat a rival cab to Herald Square | PASS | race: he is there, 43 m; up to 197 m off after 21 game s; then JUMPED to the finish [24 game s] |  | 3193 |
| 745 | M3.o5 dialogue: Navarro's waving you down | PASS | char.luis_navarro 23 m;  [17 game s] |  | 3460 |
| 752 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | jumped to W 42nd St & 8th Ave, then walked; HUD "Catch the fare who took the cash box" [2 game s] |  | 6369 |
| 785 | M3.o6b chase: Catch the fare who took the cash box | PASS | catch: he is there, 33 m; up to 117 m off after 21 game s; RAN after him with W and Shift: 0 m in 0 game s, nearest 1000000000 m; CAUGHT without a jump;  [25 game s] |  | 3983 |
| 789 | M3 failed at o6b | FAIL | card " Hack · Failed Not tonight You lost them. Time1:45Witnesses1HeatClean ENTER RetryBKSP Carry on "; retried |  | 4780 |
| 796 | M3 hack ends | FAIL | null |  | 6420 |
| 816 | M4 surcharge begins | PASS | sam_feld stands 14 m off; context talk; available, act 1, 1974-06-25; NOT played before it: 3 |  | 4659 |
| 849 | M4.o1 dialogue: See Mr. Feld, W 37th St loft | PASS | HUD "Go into Feld Frocks, 9th-floor loft"; into interior.feld_loft (door); char.sam_feld 2.2 m, char.carmen_arce 2.6 m, char.dwayne_little 2.6 m;  [30 game s] |  | 6426 |
| 1298 | M4.o2 follow: Follow Dwayne and the racks | FAIL | tail: he is there, 17 m; up to 17 m off after 21 game s; then JUMPED along behind him; not over [442 game s]; the step did not finish |  | 3037 |
| 1747 | M4.o2 follow: Follow Dwayne and the racks | FAIL | tail: he is there, 27 m; up to 54 m off after 21 game s; then JUMPED along behind him; not over [443 game s]; the step did not finish |  | 3121 |
| 1751 | M4.o2 follow: Follow Dwayne and the racks | FAIL | twice without getting on; moved past it by the bot (missions.next) |  | 3123 |
| 1756 | M4.o3 deliver: Racks to the store dock, W 35th St | PASS | jumped to W 35th St & 7th Ave, then walked; HUD "Sample bags to W 29th St" [1 game s] |  | 3194 |
| 1766 | M4.o4 deliver: Sample bags to W 29th St | PASS | the next scene's people from 29 m off: char.jung_ho_baek there, char.hector_villalba there, char.dwayne_little there (2 s, 2 game s); jumped to loc.baek_wholesale, then walked; HUD "Watch the truck at the Baeks'" [5 game s] |  | 3348 |
| 1792 | M4.o5 dialogue: Watch the truck at the Baeks' | PASS | char.jung_ho_baek 8.6 m, char.hector_villalba 9.7 m, char.dwayne_little 8.6 m;  [23 game s] |  | 3208 |
| 1804 | M4.o5b combat: Fight off the Carriers' men | PASS | 2 of them, melee; put down by the bot (rigged) [5 game s] |  | 3146 |
| 1816 | M4.o5c dialogue: Help Mr. Baek up | PASS | char.jung_ho_baek 8.6 m, char.dwayne_little 8.6 m;  [10 game s] |  | 3150 |
| 1822 | M4.o6 goto: Back to 37th & Seventh | PASS | the next scene's people from 34 m off: char.augie_lomax there (0 s, 0 game s); jumped to W 37th St & 7th Ave, then walked; HUD "Augie Lomax wants a word" [3 game s] |  | 3509 |
| 1845 | M4.o7 dialogue: Augie Lomax wants a word | FAIL | char.augie_lomax MISSING;  [20 game s] |  | 3105 |
| 1849 | M4 surcharge ends | PASS | {"status":"done","act":1} |  | 3095 |
| 1929 | M5 contact_sheet begins | FAIL | bernard_ostrow stands 14 m off; context talk; begun by missions.talk (bot) ; available, act 1, 1974-06-27 |  | 2299 |
| 1934 | M6 play as delphine_moore | PASS | as the lead picker does |  | 2727 |
| 2002 | M6 the_club begins | FAIL | available, act 1, 1974-06-30; NOT played before it: 5 |  | 6213 |
| 2009 | M7 play as teddy_arce | PASS | as the lead picker does |  | 3825 |
| 2015 | M7 yes begins | PASS | available, act 1, 1974-07-01; NOT played before it: 6 |  | 6220 |
| 2040 | M7.o1 dialogue: Find out who's sliding the notices | PASS | HUD "Hallisey's coop, W 29th St roofs"; into interior.corwin_lobby (door); char.vic_prentiss 2.6 m, char.walter_hollis 2.6 m;  [21 game s] |  | 5974 |
| 2138 | M7.o2 goto: Dinner at Ma's, Penn South | PASS | the next scene's people from 39 m off: char.carmen_arce NOT there, npc.penn_south_neighbor NOT there (91 s, 91 game s); jumped to loc.penn_south, then walked; HUD "Go into Carmen's apartment" [93 game s] |  | 3241 |
| 2175 | M7.o2b dialogue: Ma's dinner, Penn South. Company. | PASS | HUD "Go into Carmen's apartment"; into interior.carmen_apartment (door); char.carmen_arce 2.6 m, npc.penn_south_neighbor 2.6 m;  [35 game s] |  | 5797 |
| 2207 | M7.o3 dialogue: Sit down. Eat. Talk to Ma | PASS | char.carmen_arce 2.6 m;  [29 game s] |  | 5812 |
| 2213 | M7.o4 enter_interior: Find Mayhew: station house, W 31st | PASS | jumped to interior.station_house_desk (door); HUD "Ask Kearney at the front desk" [2 game s] |  | 2781 |
| 2230 | M7.o5 dialogue: Ask Kearney at the front desk | PASS | char.pat_kearney 5.7 m;  [14 game s] |  | 2487 |
| 2236 | M7.o6 enter_interior: The Shamrock Rail, 31st & Eighth | PASS | jumped to interior.shamrock_rail (door); HUD "Tell Mayhew yes" [2 game s] |  | 2696 |
| 2258 | M7.o7 dialogue: Tell Mayhew yes | PASS | char.carl_mayhew 2.6 m;  [19 game s] |  | 2338 |
| 2274 | M7.o8 dialogue: Mayhew's gift: your old revolver | PASS | char.carl_mayhew 2.6 m, npc.off_duty_cop 3.3 m;  [13 game s] |  | 2409 |
| 2277 | M7 yes ends | PASS | {"status":"done","act":1} |  | 2419 |
| 2289 | M8 play as delphine_moore | PASS | as the lead picker does |  | 2690 |
| 2354 | M8 back_stairs begins | FAIL | locked, act 1, 1974-07-02 |  | 2495 |
| 2358 | M9 play as teddy_arce | PASS | as the lead picker does |  | 2686 |
