# The shared mission set (branch claude/gameplay-74-set)

One set for everybody who plays missions. Gameplay keeps it: send shared-code changes as small patches, do not commit here.
A new set is a new row at the top; nothing is rebased, so `git merge origin/claude/gameplay-74-set` is enough.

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
