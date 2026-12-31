# Side street houses from building research's table

One row of the table becomes one front of the kit: storeys, bays, wall, window kind, crown, trim, heads, fire escape, stoop and shop from the house's record; height and outline from the map. The tool is
exteriors 7's (`tools/exteriors/chelsea/`), with the area as a settings file. First block built with it: 1055 (W 45th to W 46th, Ninth to Tenth Avenue), 41 houses.

## A new block

1. Fetch the rows: `docs/research/buildings/kit/rows.json` on `claude/building-research-74-west` (west side) or `claude/building-research-74` (east side), as `{ "rows": [...] }`.
2. Write `tools/exteriors/side/<block>.json`: `block` (start of the rows' `record`), `mid` (the x of the avenues' middles), `lines` (z of the street's building lines and the way they look: 1 = +z), `chunks` (x0, x1, z0, z1),
   `not` (ids never to be drawn).
3. `npx tsx tools/exteriors/chelsea/side_faces.ts rows.json --area=tools/exteriors/side/<block>.json > src/world/exteriors/side/<block>.json`. What is left out, and why, goes to the screen: read it.
4. Name the table in `src/world/exteriors/side/index.ts`. A house that already has a front elsewhere is skipped by itself.
5. Look at it beside its photographs before it counts as right.

## Rules

- Never edit a table by hand: mend the record or the reader.
- `blank` names what the record leaves open; there the builder chooses by the house's own number, so it is always the same and differs from the neighbor's. `guess` marks what was changed to fit the map.
- Colors and shops are those of the 1980s photographs, as the records say.
- Not from a row: turrets, domes, higher middle parts, sculpture. The record's `note` says so; those are drawn by hand.

## Cost, block 1055, all 41 houses

High 140,000 triangles, Low 11,000, Ultra 224,000 (counted from the builder, not in the game). Draws, memory and frame time in the game: not measured yet.
