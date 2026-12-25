# The shared mission set (branch claude/gameplay-74-set)

One set for everybody who plays missions. Gameplay keeps it: send shared-code changes as small patches, do not commit here.
A new set is a new row at the top; nothing is rebased, so `git merge origin/claude/gameplay-74-set` is enough.

## Set 9, 25 December: films wait for their people, days that wait, and a stool at the counter

Merged: missions 1 (1223bdd24), 2 (585918c99, with interiors' newest), 3 (a7f243216), narrative (36ad4e984), food's models (to 5671a73e8), UI's film hold and opening card (788efcfa6, 0c4874092). It also restores the lead sitting for a talk, which set 8 had lost, and has the regulars and daily specials.

- **Films.** Black holds until everything in the first framing is drawn (UI) and every person of the film has their shaders, wherever they stand. In M2's film with Mr. Hollis he was missing for up to four shots.
- **Calendar.** The hour always runs. The date waits for six days of the story: `content/calendar.json`, `src/world/calendar.ts`.
- **M1's robber** says so 14 s before he acts, 24 s in all.
- **Sitting down to eat.** Any free stool at a lunch counter: E, the plate comes and empties by itself, any movement gets up. `src/engine/sitMeal.ts`. A diner without a till in shops.json sells the plate at the same price.
- **Light on who speaks** comes only from a source one can see. In a room it is the room's own main light, stronger on a dark face; in a street without a lamp there is none.
- **The police come (playtest B26).** Officers get out of the car at the scene, the beat cops of the street are police, and one test runs from the blow to the arrest at six corners, day and night (`tests/policeChain.test.ts`).
- **The calendar** repeats only the evening before a dated job; the job opens on that evening, brings its own day along, and leaves the evening behind it when it is lost or left.
- **Black before a film** lasts 8 s at most (longer only on a machine that draws a picture a second), and the next film's people load while he walks to it.
- **Corner shops** without an entry of their own sell what their kind does (`for` in shops.json). The route box says which way back. Companions speak up on the wrong way and when strangers are hit (`content/companions.json`).
- `tools/gameplay/cuts.cjs <port> <out>` takes a picture of every shot of the talk camera while a bot plays.

Not in it: UI's merge with integration (238dc180d), movement's and the characters' newest.

## Set 8, 25 December: enemies who hurt, a guard, police who come in

- **Fights (playtest B24).** Nobody is afraid without a reason, and nobody is frightened by his own shots: the muggers went behind a parked car and back for three minutes, the stick-up man gave up after a slap. A hold-up ends by itself in M1 too (35 s, 20 s elsewhere; blows at the air shorten it). Nobody fires through a partner. `tests/fightsHurt.test.ts`: every fight of M1 to M4 and of the small jobs, a player who does nothing, at 60, 20, 10 and 5 frames a second.
- **Guard and step aside.** Without a gun the aim button is the guard (mission play 3), jump in a fist fight is a step out of the way, and there is a help card for both. Until now nobody could block in the game. The wall costs a lead a third of a slam.
- **Police** come in by the street door of the place they were told about, look about, go up to him or leave; no case goes cold before that.
- **Clock and calendar always run on.** The story's jobs wait for the player; `worldClock.nextPinnedDate` is gone.
- **M1:** Mayhew stops when the player leaves the walk, says four lines and goes on alone (`stray`). The first picture of the game is clear of the column. No vendor on the first ground.
- **Talks:** light on the speaker's face in play too (the films' lights); who sits is seen from standing height, over what is on the desk; the lens stays on his side of shop glass (playtest); a voice on the telephone is nobody in the room, so the caller's own face is shown; cuts run by the real clock.
- **Street:** the sim's people react (its 8f3c1a3ca, f1acd60db, b2e3cbbe0, 4917aca63), the phoned cab comes, and the dispatcher says when none can. Two bystanders talk about it afterwards (`content/after_talk.json`). Running into people is one complaint, not an assault. `lanes.bin` is rebuilt from this set's own streets.
- A drive is saved too. Random events can have a day or a range of days (`when.date`, `when.dateRange`).
- From others: mission play 1 (a051958b0: the car camera from 5 m up, since set 7, is mended), 2 (09816235a), 3 (171332835), narrative 2f4e24070, UI 4fa0a02cf (not yet its merge of integration, 238dc180d and later), interiors fc295417f, engine 96d9fc5e6, playtest 86f12065d.
- Checked: 1329 of 1330 tests (left: the shirt 11 mm through a suit), 138 of 141 rooms and 161 of 170 street scenes without a fault. Not yet played.

## Set 7, 24 December: engine 9.4.2 and everybody's newest work

- Engine 9.4.2 (60d39b9a3) is in. Its headless-cast and seated-shot changes sit beside the talk camera; nothing of either was dropped.
- On a telephone the caller's own face is in the picture. Nobody holds his fists up while he talks to a man who has not hit him yet.
- Help cards are UI's new judge (`src/ui/lessons.ts`): one at a time, 20 s apart, danger first, never over a voice, with moments for all of narrative's cards. A new step takes the last step's card with it (`Judge.step`).
- The game is saved within two seconds at every new step of a job. The gun goes away when a scene begins (`Gameplay.putAway`). Steps can put a zone's lights out (`power`).
- Nobody in a fight steps onto a counter or a desk; nobody of a scene is walked into, and a change of lead sets nobody down inside somebody. A person is at a scene once only.
- The driving camera stays out of vans, trucks and buses. A dialogue can run while following somebody. The man of a chase can be tackled with the last breath.
- The goal line gives way at once to a spoken line. The day's paper, the credits and the page after the last October visit are UI's new ones.
- Two versions of the same change arrived twice (saving at a step, staying off counters): mission play 3's are kept, with mission play 2's way round a blocked path.
- From others: mission play 1 (ce217ab76), 2 (227594cb1), 3 (f1c267ae9), narrative e8b447345 (food talk), UI 794410f65, interiors 957e6ca07.
- Known: `tests/layers.test.ts` (a shirt 11 mm through a suit), the phoned cab (sim), M23 o4 and the two faces in M14 o4 and M18 o10.

## Set 6, 24 December: after M4 passed on set 5

- M4 is passed (docs/bot_runs/pl29_m4_set5). From that run: who speaks stays in sight until his body for the scene is there; cuts follow the speaker sooner; fighters keep a body's width apart.
- Talk camera: a seated speaker turns his head on his chair, and the shot does not show the standing one without a head.
- The camera comes into a shop after him instead of looking through its window from the street. After a film, the view of play is chosen while it still runs.
- Shops serve during the quiet steps of a job (`MissionRuntime.maySpare`): not in a talk, a fight, a chase, a tail or against the clock.
- "Drop it" works, and what is dropped can be picked up; food, drink and smokes can be used; gauze is not spent on a whole man; rounds are counted one by one.
- The goal line leads to the elevator when the goal is on another floor (`wayByElevator`).
- Help cards use narrative's words (`content/ui/lessons.json`); bleeding, an empty gun and cover are taught when they matter.
- The police look for what each lead really wears, by act. An officer who sees him strike the first blow of a story fight calls it an assault.
- The street talks the next day about jobs done and about his deeds (`content/next_day.json`, `src/gameplay/meta/cityAnswers.ts`): two passers-by, from the next morning, for three days.
- People in the story's rooms talk to each other while he looks about (`content/room_talk.json`, `src/engine/RoomTalk.ts`).
- Overheard talks have a place again. The engine gave audio `{x, y, z}` where it takes `[x, y, z]`, behind a cast; the real type is used now.
- For sim: `street(e)` is called for shots, blows and drawn guns, if the simulation has it (`src/engine/streetSees.ts`).
- From others: mission play 1 (91bba4529), 2 (1ef928c62) and 3 (47e533cab), narrative 1c3078d7a, interiors, UI, and playtest's 98796cbf (nobody wakes inside the sidewalk).
- Known: a phoned cab often does not come (`tests/cabLive.test.ts`, with sim).

Checked: typecheck clean; suite 1179 of 1181 (interiorsReach and neck-seam not run). The two: the 11 mm shirt fault from set 5, and sim's cab, marked to do. After that run came the shot
from above his shoulder down to a seated speaker, and help cards that go with their step; their own tests or the typecheck pass. Scenes: rooms 127 of 130 without a fault (new: M23 o4, Brannock
is 7.6 m away at best), street 143 of 151. In the browser: M1 up to the lobby (docs to follow); most of the list above has not been seen there yet.

## Set 5, 24 December: the talk camera, fights that take turns, nobody hurt behind a black screen

- Talks on foot are cut to whoever speaks (`src/engine/talkShot.ts`): over the listener's shoulder where there is room, else the speaker alone, 1.35 to 3.3 m from the face, always from the same
  side of the two, at least 1.2 s a shot. Passers-by in the way are not drawn. The camera is the player's again when he looks round or walks. Telephone and car talks keep their own cameras.
- Whom a line is said to comes from `content/talk_eyes.json`: the speaker looks at that person, the others at the speaker.
- Fights: one man strikes at a time, the others circle; at most two shoot at once. A player who does nothing against two men goes down after about 13 s on Normal. `src/gameplay/missions/combat.ts`
  has the numbers, `tests/fightPace.test.ts` holds them. Retry gives full health and a first moment without blows.
- Nobody can hurt the player behind a black screen, in an elevator, or under a card or a film, nor 0.8 s after. A death or an arrest ends the street fight that led to it.
- Blows given back are no crime: the men of a story fight, and whoever swung first, are not reported. Killing somebody still is, and so is hitting an officer.
- Mr. Baek's scenes (M4, M10, M16, M30) are at his own shop door. They were at a parking lot down the block.
- From others: mission play 1, 2 and 3, movement (blows, guard and reload as filmed), narrative, interiors, UI, and playtest's gun, gauze, elevator and hospital fixes.
- Stand-in cameras, for UI to replace: M31 `m31_the_vote` s4b, s4ca, s4cb, s4cc; M32 `m32_prow` s4t.

Checked: typecheck clean. Suite 1149 of 1153 (interiorsReach and neck-seam not run); three of the four were tests behind the content and pass now, run by themselves; one stands:
`tests/layers.test.ts`, 11 mm of skin through a street man's shirt while walking, at the limit of 11 mm (characters or movement). Speaker's face to be seen: 99.8% of 16,170 lines in rooms and
99.1% of 66,422 in the street, passers-by not counted; the worst are M14 o4 and M18 o10 in the vault (4 of 12 and 5 of 11 spots). Not yet played in the browser: M4 is next.

## Set 4b, 24 December: from playing M4 on set 4

- Bare fists knock a man out and do not kill him: no homicide after M14's vault fight, nor in M1 and M4.
- Clubs, irons and knives are to be seen in the hand, Teddy's too; nobody fights with his briefcase.
- Staging in the street: people stand a step and a half apart; "on the corner" is a few steps down the block, not among those waiting for the light; who stays for the
  next scene takes its pose; who is not in it walks away. So scenes at a crossing are up to 10 m from where they were.
- Subway ("Subway, 35¢" at an entrance), cabs from the street ("Hail a cab" at the curb, "Get in the back") and by telephone, on UI's screen. Not while somebody of the story is with him.
- No loop of the rules can go on for ever: tests/loopsEnd.test.ts.
- tools/gameplay/eyes.cjs photographs, beside the bot, what the player's camera does not turn to.

Checked: 1082 of 1082 tests (interiorsReach and neck-seam not run), tsc, street scenes 137 of 138 (M25 o4). M4 was played on set 4 (docs/bot_runs/pl26_m4_set4), not yet with these changes.
**Not seen in the browser:** everything in this row.

## Set 4, 24 December: engine's new base and everybody's fixes

| Part | From |
|---|---|
| engine 619a1846 (9.4.1, the story step 7c758713: a scene's own car, people face forward in cars). Where both had changed a file, engine's version of the world files stands and characters' newer files stand | engine |
| sim 3b0688aa (people get past each other, fewer patrolmen, a chased car no longer freezes) | sim |
| narrative 3a9f45735, interiors 3e5f54694, UI a0920be72 (M31's film set again, the subway and cab screen) | their owners |
| the hotel in M5, "Lose him" no longer over as it begins | mission play 1, c59787ebf |
| the new lead no longer sinks into the pavement; jobs open past midnight; Retry not lost to a street encounter; small jobs step back for the story; the furrier's vault; the camera keeps two speakers apart | mission play 2, 29d3cd897 |
| the Arden's back stairs, the dark base open over stairs, Retry beside a street job | mission play 3, 9185a3080 |
| a walk with corners goes on at its corner after Continue; he wakes on a sidewalk after a hospital or an arrest, and a save made indoors waits for the floor | playtest, 0f0af53a and 7577a1cb |
| street talks begin within 3.2 m; no prompts while somebody speaks; one man beaten is one assault; racks pushed and sample bags carried in M4; a blow and a reload on the body last as long as the rules say, opponents reload too; M2's movers start at their marked places | gameplay |

Changed on the way: the stair down in the 7th Avenue sidewalk at Penn Station is open now (engine's version cuts every opening interiors publish).

Checked: 1077 of 1077 tests (interiorsReach and neck-seam not run), tsc clean, indoor scenes 125 of 125, street 136 of 138 (M25 o4: his car is there to use now, the mission does not use it yet; M26 o7: Gus Wilkie).
**Not seen in the browser yet:** all of it together. M4 is being played on it now, M1 and M2 on High come after.
# The shared mission set (branch claude/gameplay-74-set)

## Set 3b, 24 December: a repair, take it over sets 2 and 3

- **gameplay's own fault in sets 2 and 3:** a comment written into the middle of a line had switched off the line that turns Teddy to the person he talks to. Put back.
- The same slip in two other places, found by the new tests/swallowed.test.ts: sim's src/sim/memory.ts (`m.last` and `m.lastT` were never stored) and
  src/audio/index.ts (one statistic only).
- A talk's camera prefers a side from which the speaker is seen from shoulder to shoulder and Teddy down to the waist, among the sides that are clear.

Checked: 1013 tests without interiorsReach and neck-seam (neither was run), 1011 pass, the same 2 fail as in set 3 (M31's film). tsc clean. Indoor scenes 125 of 125,
street 135 of 137. Not seen in the browser yet: set 3's build was used for the run of M4.

## Set 3, 24 December

Base parts: narrative 9be346e1c (nobody under 25; new order in M19, M31, M11), interiors 1f8221b0, sim 42c21ccf; engine 70fa1d27, UI a42eeb91 and crowd c3077b8a as before.

New from gameplay:
- a talk while the player sits in his car, standing still: the camera leaves its place behind the car and shows who speaks (Navarro and Delroy in M3); a man who has
  just been caught is turned to as well (the runaway in M3);
- newsstands: 22 of 77 stood across the sidewalk and left under 1.6 m; 12 turned along the kerb, 10 taken out. M4's man to follow was stuck at one;
- tests/saveEveryStep.test.ts: every step of all 32 missions, saved and loaded, comes back with its words, marker, companion and time. Headless: people of a
  scene and rooms are not in it, so the check in play per mission stays;
- the search for loops that cannot end: only learn() had the fault. Two angle wraps in gameplay were made safe;
- the bot follows a man by its own way-finding, and a lost man is a FAIL.

Checked: 1012 tests, 1010 pass, 2 fail; tests/neck-seam.test.ts was run before the last commits (0 fail), interiorsReach.test.ts not at all. The two that fail are cineGrammar
and cutsceneWalks, both for m31_the_vote: its beauty shop moved, and UI has been asked to set the film's marks again. Indoor scenes 125 of 125, street 135 of 137 (M25 o4, M26 o7).
tsc clean. Not seen in the browser: the talk from the car and the caught man. World coordinates changed for Feld's loft, the beauty shop and the taxi bureau.

## Set 2, 24 December: patches to 90, and the other chats' fixes

Base parts as in set 1 (engine 70fa1d27, UI a42eeb91, interiors 72b2f5e0 with the wall cuts, crowd c3077b8a, sim 750b1cd0, narrative 64a26b11).

| New | From |
|---|---|
| the freeze while sprinting: `learn()` could loop for ever; a park bench by a lamp; "wait until" an hour already past; who faces the player turns to him | mission play 2, bea1dcaa and c4e20580 |
| Continue during a mission goes on at its step | playtest, bffdc7e9 |
| the ground is open over stairs (c7); weather of a story job (c1); fightCheck by place (c2); cancelled bodies (c3); the pencilled route (c4); no Wait prompt in a job (c5); the room a step names (c6, c6b) | mission play 3 |
| a handgun that is put away is seen by nobody, whatever he wears; a drawn one is | oversight's ruling |
| 85 to 89: the desk telephone, the elevator, level camera, no "Phone" in a fight, bumping people, a giver on his own floor, the tackle, witness marks | gameplay |
| `shove_run` | characters, 1b12efdfb |
| a man pushed from behind falls forwards (`CrowdRenderer.pushedForward`) | gameplay, for crowd to take over |
| the story bot: full Chromium (about twice as fast), quit and Continue, saves, picks, slows down for people, stands still = looks what is on the screen | all, except mission play 2's own changes |

**Left out:** characters' late heads (65f1d0c5): with it tests/neck-seam.test.ts finds open necks on char.marjorie_kell and char.odessa_pruitt. Not yet in: narrative, interiors 1f8221b0, sim 42c21ccf (set 3).

Checked: the full suite had 1005 of 1010 pass and 3 fail; all three are dealt with (the turn's commit was missing; the necks came from 65f1d0c5) and the test files concerned pass, but the whole suite was not run again. tsc clean. Indoor scenes 124 of 124, street scenes 133 of 135 as before.
Seen in the browser: M4's first step, the tackle. The rest of the table has not been.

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
# The shared mission set (branch claude/gameplay-74-set)

One set for everybody who plays missions. Gameplay keeps it: send shared-code changes as small patches, do not commit here.
A new set is a new row at the top; nothing is rebased, so `git merge origin/claude/gameplay-74-set` is enough.
