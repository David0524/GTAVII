# Building research: what really stood there in summer 1974

Owner's order (2026-12-24): every building we have gets this research, photo references included. "I know it's a lot of work, but it needs to be done." It comes after 277 Fifth Avenue, where the map held one invented tenement and the city's records showed three real buildings.

## Scope
About 2,350 records of docs/period_audit.csv lie in the playable area (src/shared/bounds.ts), about 2,950 with the 80 m rim one can see into. All of them get a record. Order: landmarks, mission places and corners; avenue fronts; side street fronts; backs, yards and rim.
Suspect first: every lot the audit marks `remove`, `L1`, `L2`, `L3` or fills with a stand-in (its year and shape are invented), and every front whose data is a kit guess.

## One record per real building
File: docs/research/buildings/<block>.json, an array, one entry per building that stood in 1974 (a modern lot may hold several, or none):
`lot` (borough block lot, 1974 and today), `gameId`, `address`, `name`, `built`, `demolished`, `heightM`, `storeys`, `footprint` (if it differs from ours), `use`, `front` (material and color of each part, bays, window type per storey, cornice, fire escape, base, notable ornament), `sides` (party walls, painted signs, water tank), `shops1974` (what is documented, with year), `changes` (altered between the photo and 1974), `photos` (list), `confidence`, `openQuestions`, `verdict` against the game: ok / wrong front / wrong building / missing / should not exist.

`photos`: at least two where they exist, each with link, archive, call number, date, what it shows and its rights. Usual sources: city tax photographs of about 1940 and the 1980s, Library of Congress, New York Public Library, Museum of the City of New York, landmark designation reports, building permits and certificates of occupancy, old atlases, footprints of demolished buildings, dated street views and films of the 1970s.

`confidence`: A = photo within five years of 1974; B = photos before and after show the same; C = one side only; D = records without a photo; E = nothing found, so say so and give the best comparable neighbor. Never pass a guess off as a find.

## Rules
- Photographs are references for shape, material and content. Never commit them, never use them as textures, never take color casts from them. Commit links and our own words and drawings.
- Follow each archive's terms and rate limits; cache locally, one request at a time per site, stop at a refusal and use another source. No names, project or addresses of ours in any request.
- Real business names: record them as found; what hangs in the game is narrative's parody or a trade name.
- No private persons: residents' names in records are left out.
- Helpers (Sonnet or Haiku) may collect. The chat's lead checks every A and B record of a landmark or corner itself and a random tenth of the rest, and reports the error rate.

## Sources (checked 2026-12-24)
Usable: 1980s city tax photographs (80snyc.bdon.org, per block and lot), OldNYC, city lot and historic footprint data, landmark reports (s-media.nyc.gov), National Register forms (npgallery.nps.gov), Library of Congress item pages, Wikipedia and Commons pages.
**Present-day color photographs** (Wikimedia Commons through its API, a few requests at a time) are the first source for every building that still stands: its material, its color, its cornice and windows. This is the owner's wish. Read color by comparing the wall with a known surface in the same picture (white stone, sidewalk), in at least two pictures in different light, never as raw pixel values. What still stands today and is original stood in 1974 too: that raises a record. What does not carry over: ground floors, signs, canopies, new windows, cleaning; in 1974 the stone was sootier. Buildings put up after 1974 do not belong in the game at all.
Not to be used: 1940s.nyc (its robots file bars Claude by name), Museum of the City of New York, the city archive's own site, NYPL Digital Collections, the Buildings Department site and the National Archives catalog (they refuse or bar robots). No detours. Keep a list "to look up by hand" (block, lot, question) instead.
Before release, for the owner: the 1980s tax photographs belong to the Municipal Archives and may not be used commercially without permission. We only look at them and commit links and our own words; have that confirmed if the game is sold.

## Handing over
Per block: the JSON, plus one page docs/research/buildings/<block>.md with the block's list, verdicts, and what must change, worst first. The exteriors chat owning the area builds from it: drawing over the photo, bare geometry beside the photo, materials and wear, shops, neighbors.
A front counts as final only with a record of confidence A, B or C and a side-by-side with its photo.
Status table: docs/research/buildings/STATUS.md (blocks done, records per confidence, wrong ones found, fixed ones).
