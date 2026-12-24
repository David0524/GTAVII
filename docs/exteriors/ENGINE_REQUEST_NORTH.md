# Request to engine: 42nd Street's shapes, one change

Outlines and heights are in `north_massing.json`, in the form of `herald_massing.json`. Please change drawn shell (near and far), collision, roof
surface, map outline and skyline in one step.

| Place | Now | 1974 | How sure |
|---|---|---|---|
| Bus terminal, 3842 | One block from W 40th to W 42nd, built over W 41st St | The 1950 terminal ends at W 41st. W 41st is open. A low row of three on Eighth Ave, a parking lot behind it along 42nd | The cut is sourced: the 42nd St wing opened in 1979. **The row and the lot are assumed**; no photograph found |
| Madison to Vanderbilt, 485 and 486 | One-storey shops | Towers of 23 and 14 storeys on Madison, 18 on Vanderbilt | Storeys sourced; metres mostly worked out from them |
| The Velvet Moon, 3839 | 54.6 m | 26 m | Six storeys, sourced |
| The Gilded Lyre, 795 | 32.7 m stand-in | 21.5 m | Assumed |
| The Palisade, 813 | 50.2 m stand-in | 18 m | Assumed |
| Fifth Ave & W 40th, 4246, 4247, 4251 | The 122 m bank tower of 1984 | Knox Building 45 m; older houses of about 28 m beside it | The tower's date is sourced ([Wikipedia](https://en.wikipedia.org/wiki/452_Fifth_Avenue)); **the 28 m are assumed** |
| Bryant Park: 394, 4081, 4082, 4083 and six kiosks | A 1990s restaurant and three blocks up to 40 m inside the park | Gone (`"remove": true`) | Restaurant and kiosks: from memory; **the blocks are assumed** to be data errors |
| Broadway & 42nd, northeast corner | Empty black lot, 60 by 61 m | Three buildings: 47 m on the corner, 9.4 m on 42nd, 22 m on 43rd (`"new": true`, with outlines) | **Assumed**: an office building of about twelve storeys is remembered there, no page found that confirms it |

**Mind these**
- The Royal Cafeteria is a room inside 3842 today. Its door is at x -897.52, z -1502.03. After the cut it stands in the part `eighth_cafeteria`,
  which needs a building id that interiors can move the room to.
- Interiors' ordinary garage door on W 40th St (x -1039.64, z -1394.18) can stay: that side does not change. Interiors offered to remove it.
- No mission or side job in `content/` was found that uses the 42nd St wing.
- Please drop the placeholder marquee flag from the doors of 42nd St between Seventh and Eighth (buildings 84, 279, 280, 416, 782, 794, 796, 813,
  1356, 2876, 3963). The houses bring their own marquees and the old bulb bands show through.
- `tools/exteriors/north_massing.ts` makes the height changes and drops the flags in a built copy, for testing.
