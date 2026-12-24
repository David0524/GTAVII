# Movement plan (one page)

24 December 2026. References: `docs/refs/movement.md` and the three files it links.

**Finding.** Everybody walks on one stylized stock clip, held upright by five layers of correction (spine, hips, knees, swing, arms). The sameness and the stiffness both come from that. Captured walks need none of those layers.

**Sources we ship from.** 100STYLE (CC BY 4.0), Rocketbox (MIT), ACCAD (CC BY 3.0), Quaternius (CC0). CMU covers much of the rest, but its license page could not be opened from here and we only have it quoted by others, so **nothing from CMU ships until someone has read the page itself** (https://mocap.cs.cmu.edu).

**The 40, by how often a player sees them.** Today: S = stock, K = keyed by hand, R = Rocketbox capture already in. "Today" is judged from the clips' source and measurements, not yet from film; the before/after films will settle it.

| # | Movement | Today | New source |
|---|---|---|---|
| 1 | Walk, 21 kinds | S, one for all | 100STYLE: **built** |
| 2 | Stand at ease | K | Rocketbox idles, 100STYLE idles |
| 3, 4 | Start, stop | none (fade) | ACCAD, 100STYLE transitions |
| 5 | Turn while walking | body rotates | ACCAD 45 to 180 degrees |
| 6 | Turn on the spot | procedural steps | ACCAD; the stepper stays for small angles |
| 7 | Curb up and down | foot IK | IK with footstep prediction (captures are CMU) |
| 8 | Look around, glance | IK | IK, eyes first, then head, then chest |
| 9 | Wait at a light | K | Rocketbox waiting |
| 10, 11 | Talk, listen, standing | K / R | Rocketbox, strokes timed to speech |
| 12 | Walk with a bag | S | 100STYLE legs, arm on the load |
| 13 | Jog, run for a bus | S | 100STYLE, ACCAD |
| 14 | Pass someone in a crowd | none | 100STYLE CrowdAvoidance |
| 15 | Smoke | K | K on a captured idle |
| 16 | Lean on a wall | K | K: no free capture found |
| 17, 18 | Sit, sit and talk | S / R | Rocketbox |
| 19 | Sit down, stand up | S | S for now (captures are CMU) |
| 20 | Stairs, slopes | IK | IK (captures are CMU) |
| 21 | Hail a cab | K | Rocketbox wave, reshaped |
| 22 | Pay phone | S / R | Rocketbox talk and listen |
| 23, 24 | Vendor works, calls out | K | K on a captured idle |
| 25 | Push a cart | S | 100STYLE legs, hands on the bar |
| 26 | Carry a box | S | ACCAD |
| 27 | Argue | K | Rocketbox angry talk |
| 28 | Read a paper | K / R | Rocketbox |
| 29 | Eat, drink | K | K, Rocketbox for drinking |
| 30 | Old, limp, cane | none | 100STYLE: **built**, cane needs its prop |
| 31 | Drunk | K | Rocketbox, 100STYLE |
| 32 | Cop on patrol | S | 100STYLE proud, shoulders |
| 33 | Bump, stumble | K | K, with steps that catch the fall |
| 34 | Punch, block | S | ACCAD boxing |
| 35 | Take a hit | S | S, with a spring layer by direction and force |
| 36, 37 | Fall, get up | K | K for now (captures are CMU) |
| 38 | Shove | K | K: no free capture found |
| 39 | Aim, shoot, reload | S | S |
| 40 | Get in and out of a car | K | K |

**Order.** (1) Walks, first film. (2) Starts, stops, turns, better transitions. (3) Standing, talking, gestures. (4) Sit, lean, smoke, phone, hail, cart. (5) Hits, falls, fights, with gameplay. (6) A trial of motion matching for the player against (2), decided on film and cost.

**Cost.** 21 walks, each a loop of four different strides, are 252 KB with Brotli, about 12 KB each. They load with the core clips; later sets load after first control. Working out a pose costs 4 to 8 µs per person; the whole character update costs 66 to 75 µs (Node on a server CPU, not a browser), so savings must come from the work around the pose. Browser figures at 90 and 167 people follow with the films.
Distance steps: full pose near; baked poses from 8 to 50 m, where each person's own walk replaces the three shared ones at no extra memory; two bones a vertex beyond. Low keeps its present path, except that it also loads the walks.
