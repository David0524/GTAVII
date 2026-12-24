# Request to engine: four buildings with the wrong shape (after 9.4)

The game draws each of these as one block at one height. The outlines and measured heights are in `herald_massing.json`, ready to extrude.

| Building | Now | Should be | Typical (median) error now | With the parts |
|---|---|---|---|---|
| Mercy's, 1948 | 97.7 m over the whole site | East 61%: 51 m. West: 61 m at the street, stepping back to 98 m | 41.5 m | 1.1 m |
| Hotel Pennsylvania, 4138 | 86 m solid box | 18 m base, four wings of 78 to 90 m open to W 32nd St, a 22 m annex at the east end | 4.2 m | 0.5 m |
| Fumbels, 402 | 57.2 m | 51 m flat (engine's default; the 57 m level has no period source) | 2.6 m | not compared: the survey includes the later level |

| One Penn Plaza, 4199 to 4202 (added Dec 24) | 229, 50, 219 and 30 m; no block on the north side | 223, 47, 210 and 27 m, and a 4 m deep north strip at 210 m | 3.7 m | 0.5 m |

**Change in one step:** drawn shell (near and far), collision, roof surface, minimap outline, skyline layer if they are in it, baked wall occlusion.
Keep building ids 1948, 4138 and 402 on the ground-level part, so doors, interiors and my fronts still find them.

**Other notes**
- One Penn's north strip matters for play: with no record there, nothing stops a player from walking into the tower.
- Hotel Pennsylvania's `north_top` now starts at 77.8 m and ends at z = -785 (Dec 24), so its south wall no longer shares a plane with the block below.
- `tests/massing.ts` cuts the parts into a chunk's records; `docs/patches/herald_heroCut_test.patch` runs the hero test on them.
- The hotel's real footprint (BIN 1015191) is in the city dataset today; DATA_SOURCES.md says it is not. The game's box runs from x = -590.3 to
  -470.3; the real walls stand at -586.8 and -468.4. **Check the ballroom entrance after the move.**
- Two small neighbors stay as they are: the corner building 2519 (22 m) and 680 at Seventh and 35th (8 m).
- Overlapping parts: the highest wins. Inner parts may start at the roof below them.

**Checked and fine:** the old Saks store (4380), Hotel McAlpin (5652 to 5661), the Garden and Penn Plaza (4187 to 4198, 5588). They already have several parts; roof levels agree with the survey to about 6 m or better.

**How it was measured:** USGS laser survey, highest return in each 1 m cell, metres above the city's ground elevation for each building.
Second sources: the 1978 National Register form (10 storeys east, 20 west) and the 2010 environmental review for 15 Penn Plaza (the older
section is about 60% of the 34th St front; hotel 22 storeys, Gimbels 10).

**Not certain:** the survey is recent, not 1974.
