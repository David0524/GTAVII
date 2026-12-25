# Screens, keys and files (December 25, 2026)

For the UI design chat. Written from the code (src/ui, src/input/Input.ts), not from play. Every screen works with mouse, keys, controller and touch.

## 1. Which files are looks, which are logic

| pure looks: yours | logic: tell UI logic first |
|---|---|
| src/ui/gta.css, a-screens.css, ui.css, a.css, theme.css, cine-a.css | src/ui/index.ts: which screen opens when, New Game, the cards |
| src/ui/icons.ts, weaponGlyphs.ts, map/pictograms.ts, map/ink.ts, screens/carProfile.ts | src/ui/screens/*.ts: the HTML and what each button does are in the same file; change markup freely, but keep `items.push({ el, activate })`, or a controller cannot reach the button |
| public/ui, public/fonts | src/ui/MenuNav.ts, screens/Modal.ts (focus, back, who holds the mouse), said.ts (refusals in words), goodsArt.ts (which picture for which goods) |
| | src/cinematics/**, src/ui/veilCard.ts, map/Route.ts, map/Explored.ts, map/Discovery.ts |

gta.css is loaded last and overrides the others, often with `!important`; much of ui.css is no longer seen.
Lab, no city needed: `npx vite`, then `/uilab.html?screen=shop&shop=newsstand`. All names and sizes: tools/ui/shotList.ts. Pictures: `npx tsx tools/ui/shots.ts --only shop_news`.

## 2. Screens

**Always there in play:** minimap with route and next turn; objective line; help box; context prompt; place name on arrival; weapon and rounds (only when armed); health (only when hurt); police search (only when wanted); subtitles; mission title, pass and fail; money when it changes.

| screen | opens | shows | does |
|---|---|---|---|
| Title | start | wordmark, city | New game, Continue, Saves, Settings, Credits |
| Loading card | New game, Continue | year, day, place, a clock, one line at a time | nothing; after 10 s "Press any key to go on" |
| Film | story | letterbox, subtitles, "Hold … to skip" | hold to skip, choices |
| Pause: Map | pause or map | city, places found, story starts, route | mark a way, zoom, filters |
| Pause: Pockets | inventory | what you carry, notebook | use, drop, read |
| Pause: Paper, Business, Record, Saves, Settings | tabs | the day's paper and number; firms you own; statistics; saves; options | bet, improve, save and load, set keys |
| Weapon wheel | hold weapon key | what you hold, rounds, what the coat hides | let go to draw; time slows |
| Choices | in talk | two to four answers, sometimes a time limit | pick |
| Shop counter | E at a counter | goods with prices, picture, your money | buy; sell to a fence or pawnbroker |
| Street cart | E at a cart | three or four goods, small, beside the cart | buy |
| Clothes store | E inside | pieces, colors, your lead in them | buy, wear out |
| Car dealer | the dealer's door | cars, condition, price | haggle (used), buy |
| Garage, My cars | garage; pause | work on a car; where each car is, summonses | improve, respray, pay |
| Home, Sleep, Wait | at home, bed, chair | furniture; clock dial | improve, sleep, let time pass |
| Phone booth, Slips | E at a phone | numbers known, what is said | dial; read |
| Travel | subway stairs, bus stop, cab | lines and stops, fare, time | go |
| Elevator dial | in an elevator | floors | pick a floor |
| Lead picker | later in the story | the three leads, where each is | switch |
| In custody, Hospital | arrest, defeat | what it costs, ways out | pick one |
| Later that week | no job today | the day of the next job | skip to it or stay |
| End roll | after the ending | credits | hold to skip |

## 3. Keys

| | keyboard and mouse | controller, standard |
|---|---|---|
| walk, look | WASD, mouse | left stick, right stick |
| run, jump | Shift, Space | L3, A |
| use, get in | E, F | Y for both |
| aim, fire | right button, left button | LT, RT |
| reload, hit | R, V | X, B |
| cover, crouch | Q, Ctrl | RB, D-pad right |
| lock on, look behind, shoulder | T, B, C | none, none, D-pad right |
| weapon wheel | hold Tab | hold LB |
| pockets, map, pause | I, M, Esc | D-pad down, View, Menu |
| photo, waypoint | P, X | R3, X |
| menus | arrows, Enter, Backspace, [ ] for tabs | D-pad or stick, A, B, LB and RB |
| skip a film | hold Enter or Space | hold A |

All keys but the menus' can be changed. There are three controller layouts: standard, classic, left-handed.

**Open for Steam, seen while writing this list:**
- D-pad right is both crouch and change shoulder. In "classic", D-pad down is both cover and pockets; in "left-handed", LB is both cover and the weapon wheel.
- Lock on and look behind have no controller button.
- Text on a Steam Deck (1280x800): not looked at yet.
