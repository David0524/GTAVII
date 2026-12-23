# Side-content audit: twist shapes and missing systems (2 Dec 2026)

This covers 60 side pieces: 52 ranked pieces, plus the vendor, Grand Central, systemic-encounter and follow-up specs. The rule, from oversight: **no two stranger stories share a twist shape**. The audit also flags every payoff that needs a system that doesn't exist yet.

## 1. Twist-shape collisions found and fixed

| Collision | The shared shape | Fix applied |
|---|---|---|
| **The Water-Tank Voice** vs **Sundays with Sully** (and The Three A.M. Phone) | "A hidden watcher who has seen everything on the block tells you what he saw." | The Water-Tank Voice is reshaped into a **love story**: an out-of-work set painter is painting a mural inside the tank for a woman across the air shaft who has never seen him. Deliver his invitation, or don't. Sully keeps the watcher shape; the Phone is an **insider leak** (Marjorie). |
| **The Pigeon Commodore** vs **Who Took the Champion?** (systemic) | The same premise twice: someone steals the old man's champion birds. | **Merged.** The coop-thief encounter requires the Commodore arc to have started and is framed as the thief striking again, so it never fires as a standalone duplicate. |
| **Leg Bands** vs **Hollis's Postcards** | "Collect N items; each unlocks a piece of an old man's life story." | Leg Bands is reshaped into a **mystery**: the band numbers, read together, map where the thief releases stolen birds and point to who he is. Hollis keeps the memoir shape. |
| **Snatch on Thirty-Fourth** / **Tar Beach Thief** / **The Dip at Rush Hour** | "A thief grabs something; chase, tackle, return it." | Each now carries a different point:<ul><li>**Purse snatch:** stays the plain good deed, with the positive-witness payoff.</li><li>**Tar Beach:** the thief is the sunbather's own husband, who hates the ballgame, so it plays as marital comedy.</li><li>**The Dip:** three variant rolls, a plain wallet, a plainclothes cop's pad money, or a victim lifting it back from a con man, so the moral payload changes each time.</li></ul> |
| **Which Way's Up?** | "A family from Ohio" broke the no-child rule. | Changed to **a couple from Ohio** (already done in the dialogue; now fixed in the roster too). |

## 2. Near-overlaps checked and kept (different shapes)
- **Mrs. Cho's Late Husband vs The Whispering Corner:** both are about an absent person. Cho's turns out to be **a ghost on film** (a dead husband in an old picture); Ida is a **living voice you stand in for**. One is a reveal; the other is an act.
- **Ten a Week vs The Three A.M. Phone:** both reveal "who's behind it". Vito is **family hurting family**; Marjorie is **an insider turning**. Different stakes and different relationships.
- **Whose Corner Is It? vs Four Pianos:** both have two brothers. Cyrus and Dominick are **estrangement and reconciliation**; the piano brothers are **comic labour, plus Nick's piano**. If both read as "brothers" in play, Four Pianos could become a father and son team; that's flagged for oversight's taste call.
- **Club's Emergencies / Rent Day / Own a Business:** all three are trouble-event ladders, but tied to different leads and economies (Delphine's club, Nick's tenants, any lead's business). They're a system pattern, not a stranger twist.

## 3. Payoffs that need systems that don't exist yet (route these)

| Piece | What its payoff needs | Owner to route to |
|---|---|---|
| Four Pianos | Carrying a heavy physics prop up stairwells with rope; a swinging piano | Vehicles/physics + characters (carry animation) |
| The Practice Chair | A gentle rhythm minigame (cut, wash, set) | Gameplay + UI |
| Corner Pocket | A pool minigame (aim-assisted), with betting | Gameplay |
| Between Floors | Elevator machine room, plus a hand-crank timing prompt | Interiors + gameplay |
| The Runaway from the Garden | A loose horse: animal AI that spooks and herds, plus a sugar lure | Sim + characters |
| RIZO 147 | Visible moving subway cars carrying a whole-car art slot, timed to stations | Sim (trains) + engine + narrative (art prompt) |
| Night Rate: Stunt Driver | Director's shot-list judging (marks, skids on cue, camera car) | Gameplay |
| Pigeon Commodore / Leg Bands | Following a bird's flight line; banded pigeons in the ambient flocks | Sim (pigeons) |
| The Man Who Sells the Weather | Rooftop gauges, plus a prediction of which blocks go dark | Engine (brownout zones) + gameplay |
| Which Way's Up? | NPCs actually walking the directions given; a letter in a later paper | Sim + UI (newspapers) |
| Bulldog Edition | Weekly front pages that include news the player made | UI (newspapers) |
| The Last Telegrams | Bicycle riding | Vehicles (Wexford bicycles) |
| Mrs. Cho's Late Husband | A film screening on a cinema screen (a cutscene inside an interior) | UI & cinematics + interiors |
| Teletrack Tip / Fight Night / Earl's Runner / Murray Hill Wagers | A betting system (odds, stakes, payouts) | Gameplay |
| The Buyers' Banquet | Social stealth (table management, spotting the saboteur) | Gameplay |
| Corner Pocket / Three-Card Monte / Buyers' Banquet | "Read the Room" tells | Gameplay (Delphine's special) |
| The Three A.M. Phone | Answerable ringing payphones on a schedule | Interiors (phone markers) + gameplay |
| Hydrant War | A spray-cap prop and a water-spray effect | Engine/VFX + props |
| Runaway Rack / Garment Rush | A rack as a physics vehicle on slopes | Vehicles/physics |
| Marquee Letters | A player-chosen message on the marquee via the sign renderer | Engine (sign slots) |
| Sundays with Sully | Dialogue rotation per weekly visit (`repeatable.rotate`) | Gameplay (side runtime) |
| Whose Corner Is It? | Conditional objectives o3, o5 and o6 driven by a dialogue choice (currently a `note`) | Gameplay (side runtime: choice-gated objectives) |

Everything else uses systems that exist or are confirmed: chase, tackle, restrain, traversal, witnesses, heat, dialogue choices, flags, schedules, photo mode, map discovery, interiors and the subway.
