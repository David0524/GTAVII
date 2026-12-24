# Playtest bugs, worst for a player first

Build played: engine `654e2fa9`, seed 1974, WebGL2 Low, 960x540 unless said. Software rendering: speed is never reported here.
"Seen" = times seen / times tried. Patches are on `claude/playtest-74`.

| # | What a player meets | Seen | Owner | State |
|---|---|---|---|---|
| B00 | **Quit during Mission 1, press Continue, and the story is over.** No objective, no Mayhew, no marker; nothing brings it back | 2/2: engine `654e2fa9` + UI patches, and integration `639c6cc7` | engine + gameplay | patched; the broken save itself was opened in the patched build and the mission came back |
| B08 | **There are no taxis in Manhattan.** 20 cab drivers, all in ordinary cars. The payphone's "Radio cab dispatcher" takes 10¢, says "Cab on its way.", and nothing comes; the next try is refused for an hour | 0 cabs in 4 of 4 checks over 20 min; call failed 1/1 | sim | patched `314a2b2d` ; seen fixed in play: 23 of 63 vehicles are cabs. The phone call is still to be tried again |
| B01 | Title menu and logo read straight through Settings and Saves; labels sit on top of each other | 4/4 opens, 2 runs; still there after 14 s | UI | patched, seen fixed |
| B02 | An Xbox pad gets PlayStation symbols (✕ ○ OPTIONS, L1/R1) | 1/1 run, and certain from the code | engine (input) | patched, seen fixed |
| B03 | M does not close the map, I does not close Pockets, and neither goes to the other; only Esc gets out | M 3/3, I 2/2 | UI | patched, seen fixed 5/5 presses |
| B04 | Help box gives touch instructions on a keyboard ("Drag on the left to walk."), and names controls nobody can find ("Press Use"). On a keyboard "Press Use by the door to get in" is wrong: Use is E, cars are F | touch text 1 run; the rest from the code and 2 pictures | UI | patched; "Press E to talk." and "Press Q by a wall or a car." seen on screen |
| B05 | At 960x540 the direction box over the minimap covers the start of the subtitle: "ayhew: Walk with me" | 3/3 pictures with both up | UI | open |
| B06 | Settings that do nothing are offered with "Takes effect in a later update" (Sprint, Aim, Hold delay, Tap assist…) | 2/2 | UI | open; hide them until they work |
| B07 | Settings from the title shows $40.00, a street, a clock and "Esc Resume" before any game exists | 4/4 | UI | open, small |

## Seen once: not reported until a second try confirms them
- Taking a car from its driver bare-handed goes out on the police radio as "a car stolen at gunpoint" (heard once; `police.ts:767` has one phrase for every carjacking). Gameplay.
- "Press E to talk." and "E Take cover" show while driving. UI, gameplay.
- Mayhew follows the stolen car on foot during Mission 1 and does not get in. `img/P_drive_companion_on_foot.jpg`. Gameplay.
- A woman punched in the street runs, then is strolling again within seconds about 5 m away; the woman next to her does not react. Sim, gameplay.
- The evening sky gets brighter after sunset: 36/33/43 at 8:30 PM, 112/102/130 at 8:40 PM and 144/125/153 at 9:03 PM (dark by about 9:30), same camera, standing still (it had been darkening from 8:15 to 8:20). `img/P_sky_830_840.jpg`. Weather, engine.
- Mayhew stands behind the cigar store's window while Teddy is on the sidewalk 2 m away: he may walk through glass and walls when he follows. `img/P_mayhew_behind_glass.jpg`. Gameplay, sim.
- F9 is quick load (UI) and also the developer overlay (engine). From the code, not pressed yet.

- Gridlock at Fifth Ave and 23rd St: a bus, a wagon and a van stand in the crossing from about 8:56 to at least 9:12 PM on the clock (checked by vehicle id from 9:08), the player standing still at the curb. `img/P_gridlock_910.jpg`. Sim.
- Continue while inside a shop: for the first seconds the view is from the street, the front is shut and Mayhew's arm sticks through the door; the room comes later. The same for any save made indoors is likely but not seen. `img/P_continue_indoors_outside_view.jpg`. Engine, interiors.
- No way to ride a taxi (once it has come) or the subway: gameplay has `boardCab`, `enterSubway` and `rideSubwayTo`, and nothing in the UI or engine calls them (from the code; being tried in play). Gameplay, UI, engine.
- The simulation lists a 23rd St subway entrance at (-4, 5) where the street has none; people may walk into a wall there. Sim, exteriors.
- On the payphone list, picking "Radio cab dispatcher" opens "Send a cab" but the highlight jumps back to the first row. UI.

## Steps
- **B08** Payphone outside the Flatiron on Fifth (-4, -1) → Radio cab dispatcher → Send a cab. `content/npc_archetypes/cab_driver.json` gives the prop `"cab (vehicle_role.cab)"`; `src/sim/archetypes.ts` accepted only an exact `"cab"` and fell back to `car`. Test: `tests/cabDrivers.test.ts`. Also wrong: gameplay ignores `hailCab()` returning false for this call (`src/gameplay/index.ts:723`), so with no free cab nearby the caller is still told one is coming. `img/B08_cab_on_its_way.jpg`.
- **B00** New game, skip the scene, Esc → System → Saves → Slot 1 → Save, reload the page, Continue. The save says M1 is `active`; `MissionRuntime` only begins `available` missions and nothing resumes an active one. By the code autosaves carry the same state (every 90 s and on leaving), but only a manual save was tried. Fix: `src/mission/MissionRuntime.ts` (`capture`, `loaded`, `resumeSaved`) and a `mission` save section in `src/main.ts`; test `tests/missionSaved.test.ts`. A main mission resumes at its saved objective, or from the top for an older save. The walk also goes on at the corner it had reached (`0f0af53a`). A sweep that saves and continues at every step of M1 and M2 is running (`tools/playtest/saveHook.cjs`, `saveSweep.cjs`); until it reports, late saves are unproven. Pictures: `img/B00_*`.
- **B01** Title → Settings (or Profiles & saves). The hub is a 34–62% dark sheet and nothing hides the title below it. Fix: `src/ui/theme.css`. Pictures: `img/B01_settings_before.jpg`, `img/B01_settings_after.jpg`.
- **B02** Connect a pad whose id is "Xbox Wireless Controller (… Vendor: 045e …)" (simulated here, no real pad tried). `padFamily` matched "wireless controller" as PlayStation before it looked for Xbox. Fix: `src/input/Gamepad.ts`. Picture: `img/B02_xbox_pad_shows_playstation.jpg`.
- **B03** In play press M, then M again. Fix: `src/ui/screens/PauseHub.ts`.
- **B04** New game on keyboard, skip the scene, wait for the help box. `move` and `look` had no key or pad wording, so the touch line was used. Fix: `src/ui/hud/Onboarding.ts`. Picture: `img/B04_touch_text_on_keyboard.jpg`.
- **B05** Window 960x540, New game, wait for the route box while Mayhew talks. Picture: `img/B05_subtitle_under_map_960.jpg`.
