# Main-mission variety pass vs GTA V / RDR2 (2 Dec 2026)

**Method:** for each of the 32 missions, I reduced the objectives to the gameplay verb loop: talking, walking and entering are left out, and combat is counted with its mode. Neighbouring missions are then compared against each other and against the references' set-piece spread.

## The headline finding
**29 of 32 missions now contain combat, and 27 end on it.** The 26 Nov combat rework ("Full open world and missions like a GTA game") added a fight to nearly every mission. Each fight is reasonable on its own, but together they flatten the rhythm.
- **GTA V** spreads its 69 story missions across heists, getaway drives, chases, sniping, flying, stealth, setups, comedy and quiet character missions. Roughly a third have no gunfight.
- **RDR2** deliberately places quiet missions after heavy ones (fishing with Jack, the Braithwaite dinner) and lets grief missions stay quiet.

## Collisions: consecutive missions with the same loop

| # | Missions | Shared loop | Proposed fix | Needs |
|---|---|---|---|---|
| 1 | **M10 Five A.M. → M11 Tax Day** | Both are melee-centred (collection, refusal, brawl) | **M10 becomes a driving set piece:** a dawn flower-truck race through the Flower District, beating the Carriers' truck to Moretti's dock. Keep the dialogue and drop the melee. | Existing driving; narrative rewrite |
| 2 | **M16 Margin Call ↔ M20 Partners' Meeting** (both Nick, both "chase" only) | Chase-only Nick missions, four apart | **M20 becomes stealth:** Nick slips out of the meeting to Lisle's records room while Marjorie keeps the partners talking. Get caught and it becomes a social bluff, not a fight. | **A stealth verb** (gameplay): `sneak` objective with sight cones and a bluff fallback |
| 3 | **M24 Flip → M25 The Car** | Talk, then a firefight, twice in a row | **M25 loses its firefight.** It's the truth scene about 1971, in the rain, in the same car. It ends on the drive away, not a shootout, like RDR2's quiet missions after big ones. | None (narrative-only removal) |
| 4 | **M19 Rewiring** (grief) | Melee inserted into the mission where Hollis dies off screen | **No combat.** Teddy climbs the dead elevator shaft and the fire escape to restore the Corwin's power, a traversal set piece with no enemy. The grief stays quiet. | Traversal (exists) |
| 5 | **M29 Ledger → M30 Closing → M31 Lease** | Three resolution missions, all combat | **M30 loses its combat.** Nick's resolution is the lobby-chair scene with Odessa (cut.m30_lobby_chair). M29 keeps its firefight (Branch B is a showdown) and M31 keeps its melee (Lonnie's last stand). | None (narrative-only removal) |
| 6 | **M21 → M22** (firefight, then melee) | Two Act 2/3 hinge missions that both end on a fight | M22 stays a fight, but its Act 3 opener gets a **radio-crowd set piece**: the resignation broadcast while the syndicate panics, with three short scenes, one per lead, and only one ending in melee. | Narrative rewrite of the COMBAT insert |

## Missing verbs relative to the references
- **Stealth:** none in 32 missions. GTA V has it in heist setups; RDR2 in camp raids. A request to gameplay is attached to collision 2.
- **A getaway drive set piece** (heat from the start, a chase by police cars): only M18 and M32 have vehicle segments. Proposal: M18's exit becomes a full getaway through the brownout with no traffic lights.
- **A comedy mission:** GTA V's "Hood Safari" and RDR2's drunk night are examples. Proposal: a lighter beat for **M7 Yes**, a dinner at Carmen's that goes sideways, with the firefight cut and the Shamrock Rail tension kept.
- **Infiltration in disguise:** M15 Brownout could put Nick in a dinner jacket among the ice men. The existing "dinner jacket, sleeves rolled" scene is a natural fit.

## Spread after the proposed fixes
- Combat drops from 29 of 32 to 24 of 32 (M7, M10, M19, M25 and M30 lose it).
- New loops: a driving race (M10), stealth (M20), a traversal set piece (M19), a quiet drive (M25), a quiet resolution (M30) and a comedy dinner (M7).
- No two consecutive missions share a primary loop.

## What's needed to apply
Collisions 3, 4 and 5 and the M7 change are **narrative-only**: edit the COMBAT inserts in the mission builders, and the M19 shaft climb uses existing traversal. Collision 1 needs only existing driving. Collision 2 needs a **stealth verb** from gameplay. **Oversight decides** whether to apply. This trims the user-approved combat rework, so I haven't changed the missions yet.
