# The Tenderloin, W 27th to W 33rd, Fifth to Seventh: the plan

**Proposed borders.** South: the W 27th St roadway; on its south side only the fronts west of Broadway and 228 Fifth, unless the first chat wants them.
North: the south side of W 33rd St. The second chat keeps Gambles (402), everything west of Seventh from W 31st up, and the McAlpin.
East: the west side of Fifth. West: both sides of Seventh up to W 31st.

**How it was ranked.** 230 eye points on sidewalks and crossings, 2D rays, weighted by hand toward the missions
(`tools/exteriors/tenderloin_walks.json`, run through the second chat's `herald_rank.ts`). Shares are of all wall seen from those points; the
weights are a judgment. The heaviest are the first mission's walk up Broadway from W 27th to W 31st at dusk and the Corwin's corner (the offer
cutscene, the stick-up, the run to the call box, the march, the fire watch). Then W 28th between Sixth and Seventh (flower market) and W 30th
(the Varelas vaults).

## Named buildings, in build order (about 24% of the wall seen)

| # | Building (game id) | Share | What it needs |
|---|---|---|---|
| 1 | Hotel Corwin (1385), NW corner of 31st | 6.4% | Canopy, red vertical neon with dead letters, steps and lobby door at interiors' position, upper windows on interiors' grid, shops on Broadway |
| 2 | Office tower of 1968 (470), across Broadway | 5.5% | The new thing on the street: one plain slab over an old corner |
| 3 | Old Grand Hotel (3743), SE corner of 31st | 2.8% | Mansard and pavilions, painted, a cheap hotel over shops |
| 4 | Hotel Breslin (3348), SE corner of 29th | 2.5% | Corner hotel |
| 5 | Hotel Martinique (3690), 32nd to 33rd | 2.3% | Mansard, dormers, roof sign |
| 6 | Johnston Building (1153), SE corner of 28th | 1.9% | Round corner and cupola |
| 7 | Gilsey House (3313), NE corner of 29th | 1.7% | Cast iron, mansard, corner clock |
| 8 | Baudouine Building (3781), SW corner of 28th | 1.0% | The little temple on the roof |

The real buildings' facts are being checked now; names go to narrative.

## Row kit

About 160 more fronts take the total to roughly 92% of the wall seen. By the kit's own rule, among 164 fronts: 79 lofts, 40 tenements, 22 towers,
19 low shops, 2 rowhouses, 2 slabs (this count still includes the eight above). The rest stays engine's shell. Trades by street: flowers on W 28th, furs around Seventh, novelties,
jewelry and wigs on Broadway.

## Heights

Compared with the USGS laser survey (`tools/exteriors/lidar_check.py`, 110 highest-ranked): the named buildings agree within about 5 m, except
the old Grand Hotel, which is 31 m over half its footprint and about 46 m at its top level. 25 lesser ones disagree, some because the site
has been cleared since. The low buildings facing the Corwin (3978 to 3980) are gone from the survey, so they need another source.

## Weight at High (corrected Dec 24)

The first version of this page promised 158k to 263k triangles a view from skipping fronts turned away from the camera. **That was wrong:** a run
of houses also has blank side walls, so almost none can be skipped. Estimates from the built geometry, all three areas and all my runs in,
within 700 m:

| View | As the loader works today | Turned-away runs skipped | Only runs a sight line reaches |
|---|---|---|---|
| Corwin | 591k | 569k | 377k |
| Broadway and 28th | 577k | 557k | 358k |
| Broadway and 29th | 565k | 548k | 334k |
| Broadway and 30th | 542k | 533k | 314k |
| Sixth and 31st | 554k | 513k | 285k |
| Broadway and 33rd | 452k | 441k | 304k |
| Broadway and 27th | 523k | 511k | 312k |

- **The 300k target is not met.** A baked table of which runs each stretch of sidewalk can see saves about a third to a half; it covers eye level
  only, so roofs and high cameras need the full set. Leaving out runs behind the camera would do the rest, at the cost of rewriting the shared index as the
  player turns. That is a choice for the first chat and PERF.
- **Shadow casters:** 250k to 290k triangles in the local build against a target of 3k. The light stand-ins exist for street fronts but engine doesn't use them yet.
- Measured in the local build with the Corwin's block only: 276k to 314k exteriors triangles a view on High. Ultra isn't measured.
- No new material, program or texture so far.

## Order

1. The Corwin's block: both sides of W 31st from Broadway to Sixth, both Broadway corners. First board.
2. Broadway from W 27th to W 31st, the opening walk. Boards.
3. W 28th flower market, then W 30th. Boards.
4. W 32nd and the Martinique, W 29th, Sixth, Seventh, Fifth. Boards.
