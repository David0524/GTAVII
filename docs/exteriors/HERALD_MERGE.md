# Merging the Herald Square, W 34th and Penn fronts

Everything below has to land in one merge. Any part alone leaves holes, double walls or shops inside the new fronts.

1. **Kit:** the first exteriors chat's current kit and its heroes patch (`docs/patches/exteriors_heroes.patch`), then this branch through
   `src/world/exteriors/areas.ts`.
2. **Building shapes (engine):** `docs/exteriors/herald_massing.json`, explained in `ENGINE_REQUEST_MASSING.md`. Without them Mercy's, the Hotel
   Pennsylvania, One Penn Plaza and Fumbels show the old walls through the new ones.
3. **Old shops out (interiors):** `tools/interiors/heraldFronts.ts`, then `clearHeroes.ts` and `bakeCuts.ts`. The buildings are listed in
   `docs/exteriors/herald_bays.json` (`noShops`, `fronts`, `towerParts`). Story rooms stay.
4. **Mercy's lunch counter:** when interiors' room is in the index, set `LUNCH_OPEN = true` in `src/world/exteriors/herald/mercys.ts`. Until then the
   middle Broadway entrance has closed doors.
5. **Textures:** all of `public/textures/exteriors/`, including `signs/wallads.*` in every size. A missing file leaves whole blocks on their old
   walls unless the kit's fallback is in.

**Check afterwards**
- `tests/heroCut.test.ts`, `heraldClosed`, `exteriorsClosed`, `drawnKeys`
- in the game: Herald Square, W 34th mid-block, Seventh and 31st, the Garden from Eighth. No old wall colors behind the new fronts, no shop frames
  standing in the windows, every story door open

**Open requests to engine**
- **The General Post Office's steps** (`herald/postoffice.ts`) stand on the sidewalk in front of the building line, 87 m long and about 10 m deep: x from
  -909.3 to about -899, z from -786.8 to -699.7, rising 4.7 m over the base to the portico's floor, with solid blocks at both ends (about 2.5 m wide).
  There is no collider there yet: until there is, people walk through them. Asked of engine on 2026-12-24, in world meters:
  - ramp: z -786.8 to -699.7, from x -899.05, y -2.70 (foot) up to x -908.35, y 2.89 (top); floor behind it to x -912.85 at y 2.89;
  - cheek blocks: z -699.7 to -697.1 and -788.9 to -786.8, top y 2.89 from x -909.25 to -904.0, then y 0.54 to x -898.75;
  - 20 columns, radius 0.75, on x -909.25, the first at z -701.88, then every 4.355 m northward.
 The walk between the steps and the curb stays about 10 m wide.

## The Garden's lobby light

`garden.ts` lays an additive ring of light on the plaza after dusk. When the light bake carries the lobby (`tools/gi/glows/garden.json`, written by
`tools/exteriors/gardenGlow.ts`), take that ring out in the same merge, or the plaza is lit twice.
6. **Hotel McAlpin's lobby:** interiors' walk-in lobby and Mercy's lunch counter come on claude/interiors-herald (b1edfdfee), with an index in which
   both, and the Hotel Pennsylvania's room at x -586.70, stand at the right walls. In the same merge set `LOBBY_LIVE = true` (`herald/lobby.ts`) and
   `LUNCH_OPEN = true` (`herald/mercys.ts`). That index has retired the old generic shops and holds rooms fitted to our bays: flag nothing more in it.
   Without that index leave both false.
7. **The lunch counter** (`interior.herald_lunch_counter`) belongs in Mercy's (oversight, 24 December). The current index still has it in building 5652
   at x -279.2 to -287.2; until it moves, that bay of the hotel keeps a plain luncheonette front around its door.
8. **Clear glass over built rooms:** a pane whose vertex red is raised by 2 never fades to the stocked shop room (`nodes.ts`, 9e3067b8). Mercy's
   windows, the hotel's doors and the Garden's concourse use it; without that line they show shelves from 32 m on.
