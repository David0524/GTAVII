# The Line: what it needs from the logic

UI logic, 30 Dec. Read against UI design's moving prototype (`docs/ui/design/prototype/index.html`, claude/ui-design-74 at 867e8b838) and our own
`src/ui`. Nothing here is built. It starts when the owner has approved the prototype; looks, letters and materials stay UI design's.

## What the prototype settles
One line of 240 points, each with a place and a width. Every screen is another pose of the same line; a change runs from the shape it has at that moment, so it
can be cut short at any time. A key is answered on the next frame and the movement follows. That model fits the game and I would keep it as it is.

## What we have, and what is missing
| Need | Today | To build |
|---|---|---|
| One line over all screens | Title, hub, map, shops and HUD are separate layers, each shown and hidden by itself (`src/ui/index.ts`) | One `LineStage` on the root: a canvas under the words and over the pictures, which asks the screen in front for its pose |
| Which screen is in front | `state` knows title, play, paused, cutscene. Hub tabs, shops, cards and questions are kept elsewhere | One function `front()` that names it, from what is there already. The line and the key hints both read it |
| A pose per screen | none | Each screen gives `pose(): Point[]`, asked every frame while it moves, because the map pans and the health ring falls |
| Moving about with a controller | `MenuNav` is one list: up and down, left and right only change a value, and it wraps round | Neighbors by place (the map's stops, the dishes on a counter), a place on the line for each item, the last choice remembered per screen. Lists stay as they are |
| Reduced motion | A setting `reduceMotion`; some styles ask only the system instead | One `calm()` that is true for either; the line then stands in its new pose at once and the words fade. The prototype asks only the system |
| Key names | `input.activeDevice` | Nothing new. The hints change on the frame the device does |

## Cases the prototype does not have yet
1. **Films and loading.** No line there. After a film or a load it has nothing to come from: it draws itself in along its length, as on the title.
2. **The lens lands behind the player first.** The HUD waits for that (`camera.landing`), so the line's last stretch into the health ring waits too.
3. **The map moves.** The way is on the ground, the tabs' stretch is on the screen. While the player pans, the pose has to follow without the ease, or it swims behind his hand.
4. **No goal, or a goal off the screen.** A pose for a map with no way on it, and for a way that leaves the picture.
5. **A question or a shop over a screen that already has the line.** Proposal: whoever is in front has the line, and it goes back when he closes.
6. **Death, custody, a job failed.** They cut in from play at any moment, sometimes twice within a second. From the present shape, no queue.
7. **Other shapes of screen.** The prototype is one 1920 x 1080 sheet, made smaller to fit. A Steam Deck is 1280 x 800, so there it would have bars above and below, and 24 px letters become 16. Poses should hang on edges and corners and on `safeZone`, not on fixed places.
8. **Text size and high contrast.** `textScale` moves the words, so the stops have to follow the words, not the other way round.

## Cost
Not measured. The line is drawn only in frames where it or its screen moves; at rest it stands still on its canvas. In play only the health ring's arc is drawn again,
and only when health changes. I measure at 1280 x 800 before it goes in.

## Order of work after approval
1. `front()`, `calm()` and `LineStage` with title and play; tests: a change cut short has no jump, and calm gives the end pose at once.
2. Map: the way as a pose, focus by place.
3. Shops and the lunch counter, then the hub's tabs.
4. Cards, questions, phone, paper; then the old layers' own transitions go.

## Questions to UI design
- Shop: is the counter a picture, as in the prototype, or the real room through a fixed lens? For the real room I need a lens place per shop, and the line has to go behind plates and hands.
- Does the line stay the health ring in a fight, in a car and at a call, or does it leave the screen there?
- What does the line do on a map without a goal?
