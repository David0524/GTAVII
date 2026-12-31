# One row a house, for the exteriors kit

Made from the records by `tools/research/kit_table.py`; run it again after a record changes. `<block>.json`: key = lot, or `lot#n` when a lot has several houses. **Blank (null) = not known: fill it from TYPICAL_FRONTS.md and mark it assumed.**
Values put in by hand or read from a photograph stand in `hand/<block>.json` ({key: {field: value}}, `grade.<field>` for a grade) and always win.
The readings in `hand/` of December 31, 2026 were made by helpers from the tax photographs of about 1982-87 and checked by the research lead in a tenth of the houses. Colors never better than C, dark gray and black D (shade can deceive); window counts on tall or wide fronts D.

| Field | Meaning |
|---|---|
| ids | game numbers, a list |
| covers | the same number stands for other rows too: `sharedWith`, and `from`/`to` along the front in metres from the west or south end, if known |
| kind | house; open ground (parking lot, yard, gas station; with `fence`); own model (church, theater, school: not for the kit) |
| storeysNote | the count is only a lower limit |
| storeys, height | height in metres above the sidewalk; the later one of two records is never taken |
| bays, window | how many openings a floor on the street, and their kind: single, paired, triple, band (glass from side to side), arched, deck (open parking deck), blank panels (no windows upstairs) |
| windowSome | seen on some floors only: arched, bay window, wide, many panes |
| second | second floor, where it differs: show window, blank, bay window |
| wall, painted, color, shade | wall: brick, limestone (any pale or dark dressed stone), brownstone, terracotta, stucco, cast iron, concrete, glass, metal (ribbed sheets, by hand only), masonry (cannot be told). color: white, cream, buff, tan, light gray, mid gray, dark gray, blue-gray, black, red, red-brown, brown, green. shade alone when only light or dark is known |
| colorFrom | "photograph of today": the old picture gave no color; never better than C |
| crown, crownColor | bracketed cornice, plain cornice, plain parapet, shaped parapet, mansard |
| heads | window heads: hood, arch, lintel |
| fireEscape, stoop, airConditioners | true if named; null does not mean there was none |
| setback, steps, stepsBack | metres behind the street line; floors at which the front steps back, up to four; true if it steps back but the floor is not known |
| ground | shops, garage door, loading, lobby, house door |
| sideWall | bare brick, sign painted on it |
| front | the record's own words, always the last judge |
| newestPicture, pictures | years of the pictures seen; tax photographs of the 1980s count as 1982 |
| grade, grades | A to E as in the records; for paint the color is never better than C |
| assumed | names of the fields filled without evidence; empty here, for whoever fills them |

Not read by the script, for hand files: `truckDoors` (number), `platform`, `hoist`, `coveredFront` ({kind, from, to}: years between which a screen came), `areaRailing`, `garden`, `stoopSteps`, `fence`, `note` (free words).

## rows.json

The houses nobody draws yet, in the row form of exteriors 7's `side.py` (claude/exteriors-chelsea-74), made by `tools/research/kit_rows.py` from the fields above and not from free words. Nothing is filled in: what is not known is left out and named in `blank`; the front tool fills it and marks it as a guess. `note` names what a row cannot draw. `left` lists the houses that are not in it, with the reason:
garages, own shapes, houses without a described front, one number for several houses, houses that need the outline from `masses/` first.
