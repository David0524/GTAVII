# Herald Square, W 34th St, Penn and Broadway: the plan

Area: Herald Square and W 34th St (Sixth to Eighth), Seventh Ave and Penn (31st to 35th), Broadway from W 27th St up.
Proposed border with the first exteriors chat: the W 27th St roadway (z = -351).

**How it was ranked.** 167 eye points on the sidewalks and crossings, 2D rays, weighted by hand toward the places missions use
(`tools/exteriors/herald_rank.ts`). Percentages are shares of all the wall seen from those points. It ignores building parts that start
above the street, so the McAlpin's tower is undercounted. None of the area's fronts are exteriors' yet.

**What is there now** (`shots/exteriors/herald/before/`, engine d8ce430, High, WebGL2, noon): flat walls with black windows. The worst
error is massing: the department store is one 98 m block over its whole site.

## Named buildings, in build order (about 40% of the wall seen)

| # | Building (game id) | Share | What it needs |
|---|---|---|---|
| 1 | Mercy's (1948) and the corner holdout (2519) | 13.6% | The 1978 National Register form gives 10 storeys on about 400 ft at the Broadway end; 20 storeys to the west, stepping back above the 13th. Grey stone base, red brick, a stone band of arched windows, hexagonal bays over Broadway, marble 34th St entrance with clock and figures, metal canopies. 35th St is plain brick and freight doors. The holdout carries the big store sign |
| 2 | The old Saks store, SW corner of 34th (4380) | 5.3% | A discount store by 1974, nine storeys, refaced in marble strips and glass in 1967. Name: Corsette's |
| 3 | Hotel McAlpin (5652, 5661 and the parts above) | 5.3%+ | Base, brick shaft, light courts, arcaded top; shops along Broadway |
| 4 | Penn Plaza, the Garden, station doors (5588, 5589, 4187 to 4198) | 5.7% | The office slab, the round precast drum, marquee and entrances; the 8th Ave canopy exists already |
| 5 | One Penn Plaza (4199 to 4202) | 4.7% | Dark 1972 slab on a low retail base |
| 6 | Hotel Pennsylvania (4138) | 3.8% | Four-storey limestone base, six-column portico, four brick wings open to the south, roof sign |
| 7 | Gambles (402) | 1.6% | Full-block store on Sixth, 32nd to 33rd |

Heights are now measured, not inferred: see `herald_massing.json` and `ENGINE_REQUEST_MASSING.md`. The 10-storey half of Mercy's reaches
x = -506, 61% of the 34th St front (the 400 ft in the Register form is the first land purchase).

## Row kit

- **Works today:** the Marbridge building at 1328 Broadway (457, 5.0%), and the lofts, tenements and low shops of 34th, Seventh and
  Broadway.
- **Needs two new types, as patches to the shared kit:** setback **towers** (450, 370, 371 and 393 Seventh, 225 W 34th, the New Yorker) and
  postwar **slabs** (1240 Broadway, 112 W 34th). About 18% of the wall seen.
- The 130 highest-ranked buildings make 95% of the wall. The rest stays engine's shell.

## Weight

Whole game frame now, shadows included: Herald Square 3,164k triangles and 512 draws; W 34th 2,880k and 487; Seventh and 34th 2,920k
and 520; Penn 3,078k and 492.

Estimated facade triangles at High, before culling. One generic front stands in for each named building, and buildings without a usable
street face (One Penn, the Penn Plaza slab, most of the New Yorker) are missing, so real figures will differ:

| View | Kit as it is | With the swap below | Of which facing the camera |
|---|---|---|---|
| Herald Square | 609k | 387k | 259k |
| W 34th, mid-block | 720k | 362k | 248k |
| Seventh and 34th | 653k | 407k | 303k |
| Penn, Seventh and 33rd | 373k | 272k | 142k |
| Broadway and 32nd | 413k | 322k | 151k |
| Broadway and 29th | 257k | 222k | 145k |

- **The swap:** the kit changes detail per whole building, which fails on a 219 m store (232k triangles alone). I propose choosing detail per
  face, with a cheaper window above 25 m (18 triangles is the target; the kit now spends 47 to 56 per window, walls and trim included). Ultra adds 5 to 22k a view.
- **Targets a view:** at most 300k triangles drawn at High and 325k on Ultra; at most 35 facade draws, one per material across all fronts;
  at most 3k shadow-caster triangles (the generic fronts come to about 2k). No new material, program or texture.

## What I need

1. **Engine:** merge `exteriors_heroes.patch` first; then the store's lower Broadway half in the shell and collision.
2. **Interiors:** which doors open. Known rooms: Mercy's lunch counter, the Garden lobby, the hotel ballroom, the telegraph office on W 34th,
   the license bureau on W 33rd, both stations.
3. **Narrative:** done. Corsette's; Hotel McAlpin stays; Mercy's emblem is a red price ticket, never a star or burst.
4. **First exteriors chat:** the border, one merge point for a second data file, and the tower, slab and swap patches.

## Order

1. Herald Square: Mercy's, the holdout, the old Saks store, the McAlpin, Marbridge. Boards.
2. W 34th to Seventh, with the tower type. Boards.
3. Penn: hotel, Garden, station, slabs. Boards.
4. 34th to Eighth, then Broadway down to 27th. Boards.
