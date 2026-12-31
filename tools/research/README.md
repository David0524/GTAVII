# Building research tools

| Command | Does |
|---|---|
| `npm ci && npx tsx tools/research/lot.ts 859` | One block: tax lots today, every building in the city's records (standing or demolished) with outline, year, height and demolition year, the game buildings on the same ground, filings, landmark records, photograph links. Add lot numbers for only those lots, `--json` for data. The first run loads all records for both areas (about 20 MB, `data/raw/research/`), later runs are offline. |
| `... lot.ts 859 --photos` | Also fetches the 1980s photographs into `data/raw/research/photos/<block>/`, one at a time. Reference only: never commit them. |
| `python3 tools/research/sheet.py 859` | Contact sheets of those photographs, to look at. |
| `npx tsx tools/research/suspects.ts` | The ranked list of invented or doubtful buildings and gaps in both areas: `docs/research/buildings/SUSPECTS.md` and `.csv`. Run `fronts_built.py` first to mark fronts already built on the exteriors branches. |
| `python3 tools/research/undrawn.py <branches>` | Researched houses no builder draws yet (`UNDRAWN.md`), most seen first. |
| `npx tsx tools/research/grew.ts` | Buildings that were raised after 1989, with the height before (`GREW.md`). `lot.ts` shows the same per block. |
| `npx tsx tools/research/game_fronts.ts <area> > f.json`, then `python3 tools/research/compare_built.py <area>=f.json` | Built fronts against the records, worst first (run the first on the branch to be judged; then look at every photograph) |
| `npx tsx tools/research/game_view.ts <dist> <views.json> <outDir>` | Pictures of the running game from the spot of a reference photograph; the eastern spots are in `views_east.json`, the results in `IN_GAME.md` (about three minutes a view; build the branch first with `npx vite build`). |
| `python3 tools/research/raise.py <list.json>` | Enter dated old pictures (OldNYC ids) into the records as the 'before' of grade B |
| `python3 tools/research/alterations.py <report.txt> <blocks>` | Every filing and every sentence on later change for each house of a district report. A house with a 1980s photograph and no change of its upper front after 1974 is grade B; read the flagged ones yourself |
| `python3 tools/research/district.py <2097.txt> <out.json>` | Entries of the Madison Square North report as data, beside our records |
| `python3 tools/research/people.py [file]` | Shares from the street clothes counts (`docs/research/people`) |
| `python3 tools/research/new_houses.py <research.json> <commit>` | Sheets for the builders: houses the engine added, redrew or lowered (`NEW_HOUSES_EAST.md`) |
| `python3 tools/research/walls.py <out.json> [--west=<folder>] [<area>=<fronts.json> ...]` | Wall family (white, tan, gray, red, brown, glass ...) of every recorded building against what the game draws (`WALLS.md`, `WALLS.json`). Needs `data/raw/research/model.json`: { id: style } of `gameBuildings()`. |
| `python3 tools/research/oldnyc.py <x> <z>`, `commons.py find "..."`, `color.py` | Library photographs of 1900 to 1945 near a point; present-day photographs; wall color as a ratio to a known surface. |

## What to know before trusting it
- **Look up old lot numbers too.** A lot rebuilt since the 1980s has its photograph under the old number, listed in the last line of `lot.ts <block>`. Compare that list with the lots in the records: 16 buildings here were first missed that way. Condominiums (lots 7501 and up) hide theirs as well: `dob_jobs.json`, `dob_alterations.json` and the landmark reports name the old lot beside the street address; 24 more photographs came from there without guessing.
- **`1974: yes / no / ?` is the records' word only.** Check it against a photograph before calling it a find.
- **Demolished buildings are only listed if they went in 1996 or later.** A building lost between 1974 and 1995 is not in
  the city's footprints. Signs of one: a modern building of 1975 to 1995, an empty lot, or a 1980s photograph that shows
  something else than the records.
- City years such as 1900, 1910, 1920 and 1925 are often estimates.
- The 1980s photographs are filed under the lot numbers of that time. A tower's lot (75xx) has none: use the old lots
  (they show up as demolished buildings and in the demolition filings).
- **Which archives let us in** (checked 2026-12-24 from the chat's machine; a refusal is final, do not try another way in):

| Archive | Access |
|---|---|
| 80s.nyc (1980s tax photographs) | open; one at a time, half a second apart |
| City open data; landmark reports as PDF (`s-media.nyc.gov/agencies/lpc/lp/<number>.pdf`) | open. Ladies' Mile is 1609 (every building described). The number of Madison Square North is not found yet |
| New York Public Library street photographs through OldNYC (`oldnyc.py`) | open; about 3,800 at the corners of our area, mostly 1900 to 1945, but some of 1968, 1979 and 1981 to 1983: search with `--from 1955` |
| Library of Congress (loc.gov) | open; robots.txt asks for 5 seconds between requests. Little of our area after 1950 so far |
| 1940s.nyc (1940s tax photographs) | shuts out AI agents, Claude by name: never fetch, under any name. A plain link for a person is fine |
| Museum of the City of New York (collections.mcny.org) | shuts out AI agents, Claude by name. It holds Edmund Gillon's street photographs of about 1975 to 1979: for a person to look at |
| New York Public Library digital collections | bot block. It holds Fifth Avenue 1911, block by block: for a person to look at |
| National Archives catalog | robots.txt closes the whole site |
| City archive site (Preservica), building information site (BIS) | answer 403 |

- The city's building information site (BIS) also refuses us (403); its filings since about 1989 are in the tool.

## Making a block's record
1. `lot.ts <block> --photos`, `sheet.py <block>`, then `crop.py <block> <lots>` for a closer look (at most four narrow ones at a time).
2. Write what you see to `docs/research/buildings/seen/<block>.json` (fields: see the head of `record.py`; `859.json` is the
   example). One entry per building; several on one lot are `"32#1"`, `"32#2"` with their `bins`.
3. `python3 tools/research/record.py <block> docs/research/buildings/seen/<block>.json` joins it with the city's records and writes
   `<block>.json`, `<block>.md` and `STATUS.md`. It lists lots you have not covered.

`record.py` also writes `masses/<block>.json`: real outlines and heights of the wrong and missing buildings, in the form the exteriors
kit takes. Then run `npx tsx tools/research/masscheck.ts <block>`: it finds masses that overlap each other or a kept building.
The list `remove` in a masses file names game buildings to take away. `certain: false` means the lot is known to be open only from a
1980s photograph. `npx tsx tools/research/toohigh.ts` lists kept buildings whose game parts stand much higher than the measured roof:
that is how the 2020s tower on 1 Madison Avenue was found.

**A trap:** a footprint "demolished 2007" with no year can be a shop built in 1990. Compare the storeys in the filings and in the
photograph with it (block 995, W 42nd St). Lots known only from a filing are fetched too.

Never edit `<block>.json` or `<block>.md` by hand: change the `seen` file and run it again.

## Where dated photographs of the 1970s were found

- National Park Service files, `https://npgallery.nps.gov/NRHP/GetAsset/NRHP/<number>_photos` (and `_text`): sharp black and white views with printed dates, mostly 1975 to 1979. In: Flatiron 79001603,
  Metropolitan Life 78001874, New York Life 78001876, Tiffany (Fifth and 37th) 78001886, Public Library 66000546, Morgan Library 66000544, Grand Central 75001206, Macy's 78001873. Most other New York
  numbers answer with one page "not yet digitized". One request at a time.
- The city's landmark reports of 1974 to 1980, `https://s-media.nyc.gov/agencies/lpc/lp/<number>.pdf`: Gilsey House 1039, Grand Hotel 1041, Knox Building 1091, Church of the Incarnation 1046.
- Look at the edges: these pictures also show the neighbors and their shop signs.
| `python3 tools/research/kit_table.py`, `kit_rows.py` | One row a house for the exteriors kit, and the same in the form exteriors 7's tool reads. |
