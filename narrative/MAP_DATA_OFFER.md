# Map data offer (draft, 24 Dec 2026)

**A draft for the owner. Nothing here is published.** It is a reading of the license by the narrative team, not legal advice; have a lawyer look before release.

Why: the city is built from OpenStreetMap, whose license (ODbL 1.0) asks two things of a public game: credit, which we give, and that a changed copy of the database be offered to everyone under the same license. The simple way is a page with a download. Pictures of the map and the game itself do not come under that license.

## The page

> ### Map data
>
> The streets of this game began as OpenStreetMap, made by volunteers all over the world. We changed them: 2020s Manhattan had to become 1974 Manhattan again. Buildings that came later were taken out, and streets run the way they ran then.
>
> The changed map data is yours to download, use, change and share under the Open Database License 1.0 (https://opendatacommons.org/licenses/odbl/1-0/). If you publish something made with it, credit OpenStreetMap, and offer your own changes to the data under the same license.
>
> **Download:** [file name, size, date]
>
> Contains information from OpenStreetMap, © OpenStreetMap contributors, made available under the Open Database License (https://www.openstreetmap.org/copyright). Also contains building footprints, PLUTO and borough boundaries from the City of New York, NYC Open Data.
>
> The data comes as it is, with no promise that it is right. It is a map of a game's 1974, not of today. Do not find your way with it.
>
> The game's own art, writing, characters, sound and program are not part of this download, and this license does not cover them.

A line for the credits, once the page is up: "Our changed map data can be downloaded at [address], under the same license."

## What the download would contain

From `public/data/` of the released build, so that it matches the game. OSM = taken from OpenStreetMap directly; "through" = worked out from a file that was.

| File | What is in it | From |
|---|---|---|
| `streets.json` | street lines, names, classes, one-way in 1974 | OSM |
| `chunks/*.bin` | buildings (outlines are the City's; tower parts, some names and dates are OSM), ground, subway entrances | OSM and City |
| `furniture.json` | traffic lights and signs (OSM), lamps and street furniture (ours, placed along the streets) | OSM and ours |
| `parks.json` | park outlines | OSM |
| `world.json` | landmarks, the grid and a list of the chunks | OSM, City and ours |
| `skyline.bin` | distant buildings, dated in part by OSM | City and OSM |
| `lanes.bin` | traffic lanes | through `streets.json` and the chunks |
| `ui/places.json` (subway stations only) | station names and places | through the chunks |
| `curbtrash.json`, and `shopwork.json` and `roadnoise.bin` on newer branches | our own things, placed along the streets | through the streets; see question 2 |

Add `src/shared/chunkFormat.ts` and the short description of the `lanes.bin` and `skyline.bin` formats, so that the binary files can be read, and a README with the credit lines above and the license text.

Left out: `terrain.bin` (City heights only), `gi/` (baked light), `interiors/` (our own rooms), `public/map/aerial/` (a picture), and everything outside `public/data/`.

## Questions for the lawyer and the engine team

1. Is it enough to offer the files above, or do we also have to offer the steps that made them? The license lets us give either the whole changed database or a file of all the changes. The tools are in `tools/pipeline/`.
2. Do our own things placed along OSM streets (trash, shop work, rooms) count as part of the changed database? If in doubt, include the first two; `interiors/` is the real question, since its index ties our rooms to the buildings.
3. The City's data sits in the same files. Our notes say it may be used freely, but the page they point to no longer states terms (see CREDITS_AUDIT.md). Settle that before offering it under another license.
4. The list was read from the build tools' code, not from the files' contents. The engine team should confirm it.
