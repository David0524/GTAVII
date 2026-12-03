# HUD in GTA's language: audit and rebuild (user playtest, 3 Dec 2026)

User playtest, relayed by oversight:

> "UI feels super AI and not like GTA at all. Particularly captions."
> "I don't know how to interact with items. Real GTA shows the buttons on screen."

Board: `docs/research/ui_audit/gta_audit_01..03.jpg`. Each page shows before (desktop), after (desktop) and after (phone), plus the GTA V / RDR2 comparison. Shots come from `npx tsx tools/ui/auditShots.ts --port 5231 --out shots/audit/<before|after>`; the board is built by `python3 tools/ui/board/audit_board.py`.

## What read as "AI"

- **Captions.** The speaker was in small amber caps with wide letter-spacing, the same colour for everyone. It was set as a typographic flourish rather than as game subtitles.
- **Permanent cards.** An "OBJECTIVE" label with an amber rule, a clock, and a big district title with an amber bar. These are three design-system cards that GTA would never keep on screen.
- **Panels.** The radio was a red-bordered panel with an icon, and notes had an amber left border. These are "UI kit" tells.
- **No prompt where it mattered.** Next to a gun on the ground the player saw a diamond and nothing else. The prompt strip only faded in after 3 s of standing still (`hudPrompts: dynamic`), and never appeared on touch. It also showed every action at once (Sprint, Jump, Map, Pockets) instead of the one thing you can do here.
- **No health, no wanted level.** Neither was on screen. Heat lived only as cones on the minimap.

## What GTA V and RDR2 do (the language, not the art)

| | GTA V | RDR2 | Tenderloin '74 now |
|---|---|---|---|
| Subtitles | White, thin dark outline, bottom centre, no plate. Protagonists are colour-coded. | Same, with the speaker named. | White with a black outline, bottom centre, no plate. "Name:" appears in the speaker's colour: the leads are fixed (Teddy gold, Delphine coral, Nick blue) and everyone else gets a stable colour by name. |
| Help | A black box at top left, square corners, short text, key glyphs inline. | Similar, at top left. | The same box. Teaching cards and the objective's period hint go there. |
| Context | "Press [E] to …" in the help box. | Key + verb at bottom right, plus a marker on the object. | Key + verb **beside the object**, with a white marker, whenever it is the nearest actionable thing. It falls back to bottom right when the position is unknown. An alt verb shows on a second line ("Hold [F] Mouth off"). The key follows the player's bindings. On touch, only the marker shows, because the context button already says the verb. |
| Objective | Given once in the subtitle slot, with the place in yellow, then gone. | Same. | Same: shown for 7 s, and a subtitle takes the slot first. The destination is in yellow. |
| Permanent HUD | The radar with health/armour bars, plus stars and cash at top right when relevant. | Radar and cores. | The minimap (always up) with health and stamina bars; stamina takes the armour slot. Wanted stars and cash sit top right. |
| Transient | Weapon/ammo on change, area name at bottom right, feed above the radar. | Similar. | Weapon under the cash while armed. Area name in plain type at bottom right (top centre on a phone). Radio, notes and the route are plain black-box lines above the minimap. The clock shows when the hour turns or an objective is timed. |

Wanted stars come from the heat model:
- spotted → 1 star;
- pursuit → 2 stars, plus one per extra unit with eyes on you, plus one if more than three units are out;
- lost, searching or cooling → the same stars, grey and blinking, as in GTA.

## Interaction verbs covered (gameplay `contextAction()`)

sootheHorse, takeHalter, leanOnWitness, shoveBack, surrender, payOff, pickUp, enterVehicle, exitVehicle (touch only, as in GTA), answerPhone, usePhone, openHydrant, takedown, cover, leaveCover, talk, door, carryBody, dropBody, stowBody, tackle, restrain, loadQuarry, holdOn, buy, shine, monte, greet (alt: antagonize), apologise, grabSpill, spare.

Every verb shows as `[use] <gameplay's label>`. When gameplay's context has no position, the prompt sits bottom right. **Engine ask:** fill `TouchContext.at` (`src/shared/uiHost.ts`) from `contextAction().target` (the ped, vehicle door, pickup, door or counter). Until then, pick-ups already anchor to the nearest gun.

## Still to do

- The menus (pause, map, shops) still carry Design A's cards and amber rules. They are not HUD, so the playtest didn't hit them, but the same restraint should apply. That is the next pass.
- Keyboard glyphs are keycaps. Mouse buttons read LMB/RMB, which could be drawn as mouse icons.
