# Playtest bugs, worst for a player first

Build played: engine `654e2fa9`, seed 1974, WebGL2 Low, 960x540 unless said. Software rendering: speed is never reported here.
"Seen" = times seen / times tried. Patches are on `claude/playtest-74`.

| # | What a player meets | Seen | Owner | State |
|---|---|---|---|---|
| B01 | Title menu and logo read straight through Settings and Saves; labels sit on top of each other | 4/4 opens, 2 runs; still there after 14 s | UI | patched, seen fixed |
| B02 | An Xbox pad gets PlayStation symbols (✕ ○ OPTIONS, L1/R1) | 1/1 run, and certain from the code | engine (input) | patched, seen fixed |
| B03 | M does not close the map, I does not close Pockets, and neither goes to the other; only Esc gets out | M 3/3, I 2/2 | UI | patched, seen fixed 5/5 presses |
| B04 | Help box gives touch instructions on a keyboard ("Drag on the left to walk."), and names controls nobody can find ("Press Use"). On a keyboard "Press Use by the door to get in" is wrong: Use is E, cars are F | touch text 1 run; the rest from the code and 2 pictures | UI | patched; new text not yet seen on screen |
| B05 | At 960x540 the direction box over the minimap covers the start of the subtitle: "ayhew: Walk with me" | 3/3 pictures with both up | UI | open |
| B06 | Settings that do nothing are offered with "Takes effect in a later update" (Sprint, Aim, Hold delay, Tap assist…) | 2/2 | UI | open; hide them until they work |
| B07 | Settings from the title shows $40.00, a street, a clock and "Esc Resume" before any game exists | 4/4 | UI | open, small |

## Steps
- **B01** Title → Settings (or Profiles & saves). The hub is a 34–62% dark sheet and nothing hides the title below it. Fix: `src/ui/theme.css`. Pictures: `img/B01_settings_before.jpg`, `img/B01_settings_after.jpg`.
- **B02** Connect a pad whose id is "Xbox Wireless Controller (… Vendor: 045e …)" (simulated here, no real pad tried). `padFamily` matched "wireless controller" as PlayStation before it looked for Xbox. Fix: `src/input/Gamepad.ts`. Picture: `img/B02_xbox_pad_shows_playstation.jpg`.
- **B03** In play press M, then M again. Fix: `src/ui/screens/PauseHub.ts`.
- **B04** New game on keyboard, skip the scene, wait for the help box. `move` and `look` had no key or pad wording, so the touch line was used. Fix: `src/ui/hud/Onboarding.ts`. Picture: `img/B04_touch_text_on_keyboard.jpg`.
- **B05** Window 960x540, New game, wait for the route box while Mayhew talks. Picture: `img/B05_subtitle_under_map_960.jpg`.
