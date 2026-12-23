# Mission walk: can the story be played to the end?

23 December. Narrative walked all 32 main missions and 72 side pieces through gameplay's real `MissionRuntime` (first 9d89772e7, then 2c00437c7) with a simulated player who does what each step asks. No browser, graphics, combat, driving or real doors were tested: a "yes" here means the mission logic allows it.

**Update, 23 Dec, on gameplay's 74d78d50 with this content: all 32 finish in order**, for each of the four endings and with 0, 3 or 40 idle days between missions. Gameplay's own `tests/storyWalk.test.ts` passes on it too. Fixed there: B1, B2, B3, B5 (switches with a `cut` happen by themselves; every `switch_to` now has an `at`), the choice locks and mission order. A date now means "not before". Still open: B3a until engine merges the seeds, B4, B5a, B6. The tables below describe the first runner checked, 9d89772e7; the patch they mention is retired. All of this is simulated, not played in a browser.

To repeat: `narrative/tools/mission_walk/run.sh <runner branch>`.

## Blockers

| # | Blocker | Effect | Owner | Fix |
|---|---|---|---|---|
| B1 | Nothing reads `rewards.act` | The act stays 1. M10 to M32 never open | Gameplay (runner) | Fixed in 2c00437c7 |
| B2 | Nothing sets `worldClock.nextPinnedDate` | 26 missions open on one date only, for 3 to 18 real minutes. Miss one and the story is over. A failed mission the player walks away from is lost the same way | Gameplay (runner) and Engine (main.ts) | Patch adds `pinnedDate()`. Engine sets `worldClock.nextPinnedDate = missions.pinnedDate()` on load and whenever a mission ends |
| B3 | Nothing reads `onComplete` or `rewards.relationships` | Now that choices lock, three can never be picked: M29 "The tenants and the paper", M31 "Take the lease", M31 "Merge with the kye" | Gameplay (runner) | Fixed in 2c00437c7 |
| B3a | A new game starts with empty `relationships` | The Yiannis branch in M18 and the Gus branch in M26 can't be reached, and M31's locks are off by one. `content/relationship_seeds.json` (new) has the starting values | Engine (main.ts, new game) | Copy `seeds` into `narrativeState.relationships`. Not in the patch |
| B4 | Named speakers are never placed | Scenes play to an empty spot. `content/scene_staging.json` lists who goes where | Gameplay, Characters | Not in the patch |
| B5 | `switch_to` ignores its `cut`, and nobody is moved to the next scene | The player must open the lead picker by hand, then appears wherever that lead was last left | Gameplay, Engine | Not in the patch. The step now reads "Switch to Delphine"; it used to read "(Delphine)" |
| B5a | Only the opening cutscene ever starts | The other 20 mission cutscenes never play. `content/cutscene_triggers.json` (new) maps each one to its step and the dialogue it replaces | UI (cinematics), Gameplay | Not in the patch |
| B5b | The cutscene player ignores line conditions, choice locks and choice effects | Harmless until B5a is wired. Then M32's finale would play the lines of all four endings, M18 would play both versions, and a choice made in a cutscene would lose its effects | UI (cinematics) | Use the runner's `linePlays`, `meets` and `apply` |
| B6 | Nothing starts the 9 side pieces of start type `system` | Bulldog Scoop, OTB Tips, Brownout Relief, Hollis Postcards, Garment Rush, Cardiac Fare, Desk Requests, Collections (Marked) and Club Crisis never begin | Gameplay (activities) | Not in the patch |

## Fixed in content today

- M23 o1, Four Pianos o3 and Tar Beach o4 waited for `interior.arden_back_stairs`, which no built room carries, so they could never finish. They now complete in the Arden lobby until Interiors tags the room.
- M31 o4 (the Hanyang House scene, when Delphine doesn't take the shop) never played: the runner's objective `if` can't say "not". It uses `when` now.
- Nothing kept missions in order; most opened on their date with nothing before them done. Every mission after M1 now lists `requires.missionsDone`. The runner must read it (in the patch).
- Two trust gates were wrong once starting trust is counted. The council ending (M30) needed more goodwill than the story gives, so walking with the tenants in M28 now earns 3, not 2. Gus always betrayed Teddy in M26, and Yiannis never told the truth in M18, so M19 and M15 each have a new two-way choice (no new voiced lines).
- M25's cutscene had no shots for the replies to its choice. It has two now.

## Not blockers, but the player will see them

- Every fight without its own place shows the toast "(combat scene not playable yet: skipped)", and then the fight runs. M1's stick-up does it. `MissionRuntime.enter()`; owner Gameplay.
- Night missions (21:00 to 01:00) also opened in the hour after midnight a day early. Fixed in the patch.
- M10's race never sets `flag.five_am_race_lost`, so its fight (o2d) never happens. Owner Gameplay.
- The pocketbook announces a mission only while its window is open, so there is no earlier notice. Owner Gameplay.

## Main missions

"Passes by itself or on arrival" comes from gameplay's own debt list: the step doesn't yet ask the player to do anything.

"No step takes the player into the room": where the room is built, that dialogue now has a `marker`, and gameplay will hold the lines until the player is inside. Three rooms aren't built, so their scenes have none: Feld's loft (M4 o1), Hanyang House (M23 o10, M31 o4) and Bauer's arcade (M11 o5).

| Mission | Can it start? | Can every step finish? | Can it fail as written? | Does it end and open the next? | Who or what is missing |
|---|---|---|---|---|---|
| M1 Dusk on Broadway | Yes (New Game sets the date and time) | Yes | Yes | Yes; M2 | 4 scenes need people (B4) |
| M2 Night Desk | Yes | Yes | Yes | Yes; M3 | 4 scenes need people (B4); no step takes the player into the room for o1, o2 |
| M3 Hack | Yes | Yes; passes by itself or on arrival: o4 chase, o6b chase | Not by target_lost | Yes; M4 | 4 scenes need people (B4) |
| M4 Surcharge | Yes | Yes; passes by itself or on arrival: o2 follow | Not by target_lost | Yes; M5 | 4 scenes need people (B4); no step takes the player into the room for o1 |
| M5 Contact Sheet | Yes | Yes; passes by itself or on arrival: o3 follow, o4 photo, o6 follow, o7 photo, o8 evade | Not by spotted, target_lost | Yes; M6 | 0 scenes need people (B4) |
| M6 The Club | Once B2 is fixed | Yes | Yes | Yes; M7 | 5 scenes need people (B4); no step takes the player into the room for o1 |
| M7 Yes | Yes | Yes | Yes | Yes; M8 | 6 scenes need people (B4); no step takes the player into the room for o1 |
| M8 Back Stairs | Yes | Yes; passes by itself or on arrival: o2 photo, o4 evade | Yes | Yes; M9 | 2 scenes need people (B4) |
| M9 Independence Day | Once B2 is fixed | Yes; the player must switch by hand at o5, o8 (B5); passes by itself or on arrival: o6 follow, o9 evade | Not by spotted, target_lost | Yes, but Act 2 never opens (B1) | 4 scenes need people (B4); no step takes the player into the room for o10 |
| M10 Five A.M. | Once B1, B2 are fixed | Yes; passes by itself or on arrival: o2c chase | Yes | Yes; M11 | 3 scenes need people (B4) |
| M11 Tax Day | Once B1, B2 are fixed | Yes; passes by itself or on arrival: o4 evade | Yes | Yes; M12 | 3 scenes need people (B4); no step takes the player into the room for o1 |
| M12 Lunch Counter | Once B1, B2 are fixed | Yes; the player must switch by hand at o3 (B5); passes by itself or on arrival: o4 photo, o5 follow | Not by target_lost | Yes; M13 | 2 scenes need people (B4) |
| M13 Contact Prints | Once B1, B2 are fixed | Yes; passes by itself or on arrival: o3 photo, o6 photo | Not by spotted | Yes; M14 | 3 scenes need people (B4) |
| M14 Cold Room | Once B1, B2 are fixed | Yes | Yes | Yes; M15 | 3 scenes need people (B4) |
| M15 Brownout | Once B1, B2 are fixed | Yes; passes by itself or on arrival: o7 follow | Not by target_lost | Yes; M16 | 3 scenes need people (B4); no step takes the player into the room for o1, o4 |
| M16 Margin Call | Once B1, B2 are fixed | Yes; passes by itself or on arrival: o4b chase | Not by caught | Yes; M17 | 4 scenes need people (B4) |
| M17 The Lease | Once B1, B2 are fixed | Yes; the player must switch by hand at o5 (B5) | Yes | Yes; M18 | 4 scenes need people (B4) |
| M18 Cold Storage | Once B1, B2 are fixed | Yes; the player must switch by hand at o4, o7, o9 (B5); passes by itself or on arrival: o8 photo | Not by target_lost | Yes; M19 | 3 scenes need people (B4); no step takes the player into the room for o1, o10 |
| M19 Rewiring | Once B1, B2 are fixed | Yes | Yes | Yes; M20 | 4 scenes need people (B4); no step takes the player into the room for o1, o3 |
| M20 Partners' Meeting | Once B1, B2 are fixed | Yes; passes by itself or on arrival: o5b chase | Not by caught | Yes; M21 | 2 scenes need people (B4) |
| M21 Carbon Copy | Once B1, B2 are fixed | Yes; the player must switch by hand at o4, o6 (B5) | Not by spotted | Yes, but Act 3 never opens (B1) | 5 scenes need people (B4); no step takes the player into the room for o1, o5, o10 |
| M22 The Address | Once B1, B2 are fixed | Yes; the player must switch by hand at o4, o7 (B5) | Yes | Yes; M23, M24, M25 | 4 scenes need people (B4); no step takes the player into the room for o1 |
| M23 Below Thirty-Fourth | Once B1, B2 are fixed | Yes, since today (o1 waited for a room id that does not exist); passes by itself or on arrival: o6 evade | Yes | Yes; M26 | 4 scenes need people (B4); no step takes the player into the room for o10 |
| M24 Flip | Once B1, B2 are fixed | Yes | Yes | Yes; M26 | 3 scenes need people (B4); whispering gallery not built (concourse used) |
| M25 The Car | Once B1, B2 are fixed | Yes | Yes | Yes; M26 | 2 scenes need people (B4) |
| M26 Fire Watch | Once B1, B2 are fixed | Yes; the player must switch by hand at o3, o6 (B5); passes by itself or on arrival: o5 photo, o8 follow, o8c chase | Not by target_lost | Yes; M27 | 3 scenes need people (B4); no step takes the player into the room for o1 |
| M27 Exposure | Once B1, B2 are fixed | Yes; the player must switch by hand at o2, o5 (B5); passes by itself or on arrival: o8 photo | Yes | Yes; M28 | 4 scenes need people (B4); no step takes the player into the room for o1, o3 |
| M28 The March | Once B1, B2 are fixed | Yes; the player must switch by hand at o3, o5 (B5) | Yes | Yes; M29 | 3 scenes need people (B4); no step takes the player into the room for o1 |
| M29 The Ledger | Once B1, B2 are fixed | Yes | Yes | Yes; M30, M31 | 3 scenes need people (B4); no step takes the player into the room for o1, o2 |
| M30 Closing | Once B1, B2 are fixed | Yes | Yes | Yes; M32 | 3 scenes need people (B4); no step takes the player into the room for o1 |
| M31 Lease | Once B1, B2 are fixed | Yes | Yes | Yes; M32 | 2 scenes need people (B4); no step takes the player into the room for o1, o4 |
| M32 Labor Day | Once B1, B2 are fixed | Yes; the player must switch by hand at o3, o6 (B5) | Yes | Yes; its epilogue date (`setDate`) is not read | 1 scene needs people (B4) |

## Side pieces

- Pigeon Commodore and Rizo 147 are now `blockedOn` too: nothing draws the flying bird or the painted subway car. Coop Thief follows Pigeon Commodore, so it waits as well.
- 72 of 81 begin and finish, for every choice tried. The two that couldn't (Four Pianos, Tar Beach) are fixed above.
- The other 9 never begin (B6).
- High Line can start before its freight train exists: nothing reads `blockedOn` yet. Owner Gameplay.
