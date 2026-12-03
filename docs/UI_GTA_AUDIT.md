# HUD in GTA VI's language: audit and rebuild (user playtest, 3 Dec 2026)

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

## The reference: GTA VI first, then GTA V and RDR2

The user added: "UI should also redo it against GTA6." GTA VI is now the primary reference. We take its design language only. No Rockstar assets, fonts, logos or exact layouts are used; the type and palette are ours, in a 1974 key. What the public material says about GTA VI's HUD:
- Rockstar's VP of 2D/UI design, Stuart Petri, says the HUD "should be there when you need it, but at the same time is not distracting". He names the heritage pieces as the Pricedown font, the minimap, the wanted stars and the Wasted screen (TechRadar, Nov 2026).
- The default HUD mode fades. A D-pad tap brings back the minimap, cash and status bars, and an active route keeps the map up. Classic mode keeps the map on, and a compass mode also exists (GTA BOOM, Sep 2026).
- The minimap is a rounded square at bottom left. In a chase it becomes a red search area rather than individual units, with an edge indicator toward the police (GTA BOOM).
- The weapon and item wheels use colorful icons, which is where fans pushed back. The bars read as minimal (Kotaku, Aug 2026).
- The phone is held in the hand on screen (Creative Bloq, Nov 2026).

Sources:
- https://www.techradar.com/gaming/gta-6-dev-says-rockstar-evolved-the-hud-by-pushing-the-design-language-forward-keeping-the-player-immersed-while-keeping-the-heritage-of-gta-the-game-is-what-matters-most-and-the-ui-is-there-to-serve-that-experience
- https://www.gtaboom.com/gta-6-minimap-c6d7
- https://kotaku.com/fans-online-are-debating-if-gta-6s-ui-is-too-simple-and-boring-looks-undercooked-2000729307
- https://creativebloq.com/news/how-gta-6s-interface-kept-the-classic-pricedown-font-but-still-managed-to-feel-modern

| | GTA VI (primary) | GTA V / RDR2 | Tenderloin '74 now |
|---|---|---|---|
| Subtitles | Restrained, bottom of screen. Speaker names, size and background are settings. | V: white with a dark outline, protagonists in colour. RDR2: the speaker is named. | White with a black outline, bottom centre, no plate. "Name:" appears in the speaker's colour: the leads are fixed (Teddy gold, Delphine coral, Nick blue) and everyone else gets a stable colour by name. A background stays available as a setting. |
| Prompts | Contextual and small, "there when you need it". | V: "Press [E] to …" in the top-left help box. RDR2: key + verb near the object. | Key + verb **on the object** with a white marker, as soon as it is the nearest thing (gameplay's `nearestInteractable`). It falls back to bottom right when the thing has no position. An alt verb shows as "Hold [F] …". The key follows the player's bindings. On touch, the marker shows and the button says the verb. |
| Help | Not described publicly. | V/RDR2: a black box at top left. | A square black box at top left, holding teaching and the objective's period hint. |
| Objective | Not described publicly. | Given once in the subtitle slot, the place in yellow. | Same, for 7 s, and a subtitle takes the slot first. |
| Minimap | A rounded square at bottom left that fades by default; a route, a D-pad tap or Classic mode keeps it. A chase shows as a red search area. | V: always on, with health and armour bars. | A rounded square at bottom left, faded unless there's a route, a chase, a car, a wound or the HUD key is held (Settings On = Classic). It stays up on touch, where there's no key. The health and stamina bars sit inside its bottom edge. A chase shows as a red search area (gameplay's search circle). |
| Wanted | Stars kept as heritage. | Stars top right. | **No stars** (gameplay's brief: witness-based police; we don't copy Rockstar's motif): our own five-step dispatch meter driven by gameplay's tier, with the tier in words ("radio cars", "roadblocks"), red while they're on you, grey while they search. |
| Cash | Shown with the D-pad tap and on change. | V: on change. | On a change, or while the HUD key is held. |
| Transient | | | Weapon while armed, the clock on the hour or a timed objective, the area name at bottom right (top centre on a phone), and radio, notes and route as plain black-box lines. |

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
