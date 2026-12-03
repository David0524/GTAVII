# Street names, 1974 (narrative → engine, for public/data/streets.json)

Source data: engine branch `claude/tenderloin-74-engine-qi54lt`, `public/data/streets.json` (991 segments, key `n`), read 3 Dec 2026.
Every distinct `n` was checked. Real 1974 Manhattan names only; no brands. Rule for the engine: rename `n` as below, keep geometry and class.
An empty `to` means the street had no public name in 1974; leave it unnamed (UI and route calls then fall back to the nearest named cross street).

## Renames

```json
[
  {"from": "Hudson Boulevard East", "to": "", "segments": 3,
   "why": "Hudson Boulevard (and its park) opened in 2015 over the Hudson Yards. In 1974, 10th–11th Aves at W 33rd–36th was the open Penn Central rail yard: no public street. Keep it unnamed, or drop it from traffic."},
  {"from": "Hudson Boulevard West", "to": "", "segments": 3,
   "why": "Same as above: a 2015 street over what was open rail yard in 1974."},
  {"from": "West 27th Drive", "to": "", "segments": 1,
   "why": "A modern West Chelsea access drive (west of 10th Ave). In 1974 this was warehouse frontage and a freight siding with no named street. Keep it unnamed."},
  {"from": "Lincoln Tunnel Expressway", "to": "Lincoln Tunnel Approach", "segments": 17,
   "why": "Period signs and maps called the Manhattan ramps the tunnel approach. 'Expressway' reads as later highway-department naming. Low risk either way; this is the safer 1974 label."}
]
```

## Kept on purpose (period-correct in 1974)

| Name in streets.json | Why it stays |
|---|---|
| Park Avenue South | Renamed from Fourth Avenue (south of 32nd St) in 1959, so correct for 1974. |
| 6th Avenue | Officially "Avenue of the Americas" since 1945, but everyone said Sixth Avenue. Keep `6th Avenue` as the key (AreaResolver normalizes both). Street-sign art and UI signage may show AVENUE OF THE AMERICAS; dialogue says "Sixth". |
| Dyer Avenue | The tunnel approach street between 9th and 10th Aves, built with the Lincoln Tunnel (1937–57). |
| Galvin Avenue, Tunnel Exit Street | Short Lincoln Tunnel approach streets from the same build-out. **Verify:** I'm confident they existed in 1974, but not of the exact naming date. If engine or oversight has a source saying otherwise, use "Lincoln Tunnel Approach" for both. |
| Park Avenue Tunnel | The old railroad tunnel under Murray Hill, open to cars since 1937. |
| Gramercy Park North/South/East/West, Irving Place, Vanderbilt Avenue, Lexington Avenue, 3rd/5th/7th–11th Avenues, Broadway, Madison Avenue, Park Avenue | Unchanged since the 19th century. |
| East/West 18th–48th Streets | Numbered grid, unchanged. |
| `null` (37 segments) | Unnamed service roads and ramps; leave unnamed. |

## Notes

- Route calls and the folding map should never surface an empty name. Use the nearest named cross street ("off Tenth, by the yards").
- Audio has already rendered the modern names in case the UI called them. Once this lands, those renders can be retired: Hudson Boulevard East/West, West 27th Drive, Lincoln Tunnel Expressway.
