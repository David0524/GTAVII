# Request to engine: three buildings with the wrong shape (after 9.4)

The game draws each of these as one block at one height. The outlines and measured heights are in `herald_massing.json`, ready to extrude.

| Building | Now | Should be | Typical (median) error now | With the parts |
|---|---|---|---|---|
| Mercy's, 1948 | 97.7 m over the whole site | East 61%: 51 m. West: 61 m at the street, stepping back to 98 m | 41.5 m | 1.1 m |
| Hotel Pennsylvania, 4138 | 86 m solid box | 18 m base, four wings of 78 to 90 m open to W 32nd St, a 22 m annex at the east end | 4.2 m | 0.5 m |
| Gambles, 402 | 57.2 m | 51 m at the street, 57 m set back about 7 to 21 m | 2.6 m | 0.1 m |

**Change in one step:** drawn shell (near and far), collision, roof surface, minimap outline, skyline layer if they are in it, baked wall occlusion.
Keep building ids 1948, 4138 and 402 on the ground-level part, so doors, interiors and my fronts still find them.

**Other notes**
- The hotel's real footprint (BIN 1015191) is in the city dataset today; DATA_SOURCES.md says it is not. The game's box runs from x = -590.3 to
  -470.3; the real walls stand at -586.8 and -468.4. **Check the ballroom entrance after the move.**
- Two small neighbors stay as they are: the corner building 2519 (22 m) and 680 at Seventh and 35th (8 m).
- Overlapping parts: the highest wins. Inner parts may start at the roof below them.

**Checked and fine:** the old Saks store (4380), Hotel McAlpin (5652 to 5661), the Garden and Penn Plaza (4187 to 4198, 5588), One Penn Plaza
(4199 to 4202). They already have several parts; roof levels agree with the survey to about 6 m or better.

**How it was measured:** USGS laser survey, highest return in each 1 m cell, metres above the city's ground elevation for each building.
Second sources: the 1978 National Register form (10 storeys east, 20 west) and the 2010 environmental review for 15 Penn Plaza (the older
section is about 60% of the 34th St front; hotel 22 storeys, Gimbels 10).

**Not certain:** the survey is recent, not 1974. Gambles was rebuilt as a mall in the 1980s, so its set-back 57 m level may be later than 1974.
