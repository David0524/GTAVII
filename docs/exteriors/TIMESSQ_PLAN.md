# Times Square, W 42nd to W 47th: the plan

Eighth exteriors chat, 2026-12-25. Branch `claude/exteriors-timessq-74`, started from exteriors 4's 09261bf39.

**What stood there:** docs/research/buildings/timessq.md, with dated photographs. **Masses the map lacks:** timessq_massing.json (tools/exteriors/timessq_massing.py).

**Where a player can stand today:** up to z = -1674, halfway from W 43rd to W 44th. The modelled city ends at z = -1874 (W 46th); beyond it stand made-up blocks (src/world/Fringe.ts). Asked oversight on 25 December whether the edge moves.

## What the sidewalks show
Share of the picture, eye 1.65 m, three views at each street, sky and street are the rest (`tools/exteriors/timessq_rank.ts`; signs above the roofs not counted, the views are chosen by hand).

| id | house | mean | 42nd | 43rd | 45th | 47th | of all wall |
|---|---|---|---|---|---|---|---|
| 4888 | 1501 Broadway | 7.2% | 5.4 | 20.4 | 2.4 | 0.7 | 13% |
| 4152 | the tower | 7.2% | 24.1 | 4.0 | 0.5 | 0.2 | 26% |
| 920201 | Loew's State building, lower part with the columns | 5.2% | 0.6 | 1.1 | 16.1 | 3.0 | 36% |
| 4285 | 1500 Broadway | 5.0% | 6.5 | 11.9 | 1.2 | 0.2 | 45% |
| 1971 | Rialto corner (42nd) | 3.7% | 13.6 | 1.3 | 0.0 | 0.0 | 52% |
| 920113 | Astor Theatre (closed) | 3.6% | 0.0 | 0.0 | 14.0 | 0.2 | 58% |
| 4256 | 1515 Broadway | 3.3% | 0.5 | 1.1 | 5.9 | 5.8 | 65% |
| 1440 | clothier and Criterion | 2.7% | 0.3 | 1.7 | 8.7 | 0.0 | 69% |
| 3966 |  | 2.6% | 0.3 | 10.3 | 0.0 | 0.0 | 74% |
| 920206 | Seventh Avenue and W 47th, corner | 1.9% | 0.0 | 0.0 | 0.1 | 7.6 | 78% |
| 920204 | 1560 Broadway | 1.6% | 0.0 | 0.1 | 0.8 | 5.4 | 81% |
| 920205 | Palace Theatre, office wing | 1.5% | 0.0 | 0.0 | 0.1 | 5.8 | 83% |
| 920114 | Victoria Theatre (built as the Gaiety; later called Embassy 5) | 1.2% | 0.0 | 0.1 | 1.3 | 3.2 | 85% |
| 3857 |  | 0.9% | 3.3 | 0.0 | 0.2 | 0.0 | 87% |
| 920213 | Dark slab of 48 storeys, W 50th to 51st | 0.8% | 0.2 | 0.2 | 0.9 | 1.8 | 89% |
| 920119 | Hotel Piccadilly | 0.8% | 0.0 | 0.0 | 0.8 | 2.2 | 90% |
| 920209 | Broadway, NW corner of W 46th | 0.7% | 0.0 | 0.0 | 0.0 | 2.7 | 91% |
| 920210 | Broadway, W 46th to 47th, west side, second | 0.6% | 0.0 | 0.0 | 0.0 | 2.4 | 92% |
| 1970 | 1485-1491 Broadway | 0.4% | 1.7 | 0.0 | 0.0 | 0.0 | 93% |
| 3910 | 1472 Broadway | 0.4% | 1.5 | 0.0 | 0.0 | 0.0 | 94% |
| 920208 | 1600 Broadway | 0.4% | 0.2 | 0.2 | 0.4 | 0.7 | 94% |
| 3705 |  | 0.3% | 0.0 | 1.3 | 0.0 | 0.0 | 95% |
| 920207 | North end, low wedge with the showroom | 0.3% | 0.0 | 0.1 | 0.2 | 0.8 | 96% |
| 920212 | Broadway, SW corner of W 47th | 0.3% | 0.0 | 0.0 | 0.0 | 1.1 | 96% |

## Order
1. Rough board at dusk: all masses, the ten largest signs.
2. Front by front in the order of the list; the Rialto corner and the Knickerbocker are exteriors 4's.
3. Emitters for the baked light; sidewalk life with streets and sim.

## Where it stands (25 December, evening)
- All houses from W 42nd to W 49th that these views show have a front of 1974; the great signs hang in their places; both booths and both bronzes stand. Closed-shell check: every house and sign closed (`tools/exteriors/timessq_gaps.ts`).
- Boards take their light from lamps on arms along the edge; neon is a metal letter with a tube along its edge and a glow on the wall behind. No painted faces until pictures are made (TIMESSQ_BOARD_ART.md).

## Known faults
- Duffy Square has no island yet: flat asphalt under the bronzes and the booth (streets builds it). No roadway, lamps or walkers of the real city past z = -1874.
- The size of the ticket booth's frame and the spots on Duffy Square are by eye.
- The police trailer before the clothier's block is missing until the island there is settled with streets.
- Signs lit in summer 1974: well supported for the whisky script, the Palace marquee and the clock at W 46th, all burning by day in dated pictures (research 2, TIMES_SQUARE_SIGNS_1972_1976.md). The day they came back, and whether the television sign burned, are not known.
- The cigarette board blew rings of steam about 1,000 times a day around 1974; ours does not yet.
- North of W 46th outlines and heights are by eye where the records say so.
- The light bake does not hold these signs yet: glow on street and sidewalk is missing until baked light runs with tools/gi/glows/timessq.json.
