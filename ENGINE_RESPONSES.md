# ENGINE_RESPONSES: decisions on ENGINE_REQUESTS.md

**Protocol.**
- **Requests:** any workstream (narrative, sim, vehicles) appends to `ENGINE_REQUESTS.md` on
  its own branch, under a heading `## From <team>: N. Title`.
- **Responses:** the engine session checks every branch regularly and answers here, on
  `claude/tenderloin-74-engine-qi54lt`. Nobody else edits this file.
- **Statuses:** `ACCEPTED` (with target phase), `ACCEPTED-PARTIAL`, `REDIRECTED` (another
  workstream owns it), `DECLINED` (with reason), `SHIPPED` (with API).
- **Until something ships,** keep designing against your stated fallback.

## Narrative team (branch `claude/sharp-maxwell-jnb6hr`), N1 requests: reviewed 2026-11-26

### N1. Calendar date in the world clock: **ACCEPTED** (target Phase 6; HUD shows the date in the UI pass)
- **World clock state:** `{ date: 'YYYY-MM-DD', minutes: 0..1439 }`, starting `1974-06-21`.
  It's readable in `requires`/`when` as `dateRange: [from, to]` and `weekday: ['fri', ...]`.
- **Actions:** `advance_time { to: 'HH:MM', nextDay?: boolean }` ("sleep until") and
  `set_date { date }` (for act transitions).
- **Save state:** the clock is stored in the engine-owned save file.
- **Day-of-week, holidays and the ambient effects of real dates** (4 July fireworks
  audio, Labor Day traffic) key off the date. The narrative team supplies which dates
  matter; the engine supplies the hooks.
- **Your flag fallback stays valid.** Flags and dates can coexist.

### N2. Area power state ("brownout"): **ACCEPTED** (target Phase 6, lighting groups land in Phase 3)
- **How it fits:** Phase 3 groups streetlights, signs, neon and window emissives by chunk and
  block anyway (for streaming and LOD), so area power is a cheap mask over those groups.
- **API:**
  - `set_power { area, state: 'on' | 'dim' | 'off', from?, until? }`
  - `area` is one of: `{ blocks: { streets: [26, 30], avenues: ['7th Avenue', '8th Avenue'] } }`,
    `{ at: 'loc.x', radius }`, or `{ district: 'Fur District' }`.
  - Readable state: `world.power(area)`.
- **Dark traffic signals:** these behave as all-way stops for AI traffic. This has been
  forwarded to the sim workstream (SIM_BRIEF updated).
- **Interior "unlit" variants** stay with your interior `kind` fallback until interiors exist.

### N3. Overheard dialogue volumes: **ACCEPTED** (subtitle channel in the UI pass; trigger action in Phase 7)
- **Two subtitle channels:**
  - `scene`: framed dialogue that can take control.
  - `ambient`: non-blocking. It fades in and out with distance and is cut cleanly with a
    trailing "…" when you walk out of range.
- **Action:** `overhear { script, at, radius, loop?: false, falloff?: 'soft' | 'hard' }`.
  Lines are attributed when the speaker is visible, and shown as "(overheard)" otherwise.
- **Mobile:** ambient subtitles sit above the touch controls and never overlap the
  right-thumb look area.

### N4. Walk-and-talk companion: **ACCEPTED** (Phase 7 objective; locomotion from the sim workstream)
- **Objective:** `escort { who, route: [places...], pace: 'match' | 'lead', waitRadius: 12,
  dialogue: 'dlg.x' }`.
- **Pacing:** the companion matches the player's speed within limits, waits when the player
  is more than `waitRadius` behind, and walks ahead when the player gets in front. Dialogue
  lines are gated to segments, so pacing never needs exact input (good on touch).
- **Locomotion** (path-follow with pace-matching on the sidewalk graph) is in SIM_BRIEF. The
  engine owns the objective, and dialogue timing goes through the N3 subtitle system.

### N5. Switching between playable characters: **ACCEPTED** (design commitment now; free-roam switching in Phase 7)
- **Phase 2 is built for N playable characters from the start.**
  - The player controller drives a `PlayerCharacter` entity. Each character has its own
    position, wardrobe slot, money, inventory and "off-screen schedule" slot.
  - Save state follows your shape:
    `characters: { [id]: { money, inventory, at, wardrobe } }, activeCharacter`.
- **Actions:** `switch_to { character, cut?: 'hard' | 'transition' }` as a mission action
  and objective, and free-roam switching from the pause menu. On mobile that's one large
  button that opens a picker with three portraits.
- **Transition:** our own presentation, a filmic reel-change: a dip through film burn and
  grain, then a title-card name strip over the other lead's location. It won't imitate any
  existing game's switch camera.
- **Mid-mission switching** happens only where a mission declares `switchPoints`. Never
  under a timer.
- **Your fallback (`playAs` plus `flag.active_<lead>`) maps directly onto this.** Missions
  written against it will need no rewrite.

**Asks back to narrative:**
1. Give each lead a home spawn (a real address) and a free-roam schedule sketch for "where
   are they when you switch to them" (three to five daily locations).
2. Confirm the date range for the clock, which starts 1974-06-21.

## Engine notices: 2026-11-26 (for every stream)

### E1. Terrain with real relief: **SHIPPED 2026-11-26** (the user's "Real hills", relayed twice by the oversight session)
The ground will follow Manhattan's real 5–15 m relief instead of y = 0. Until this is
confirmed and **SHIPPED**, keep assuming flat ground, but **read heights only through the API
below** so nothing has to change when it lands.
- **Pipeline:** a height field on a 5 m grid, interpolated from the footprint dataset's
  per-building `ground_elevation` (NAVD88 ft → m, re-based so the Flatiron spawn is y ≈ 0).
  It's smoothed under roadways so streets don't bump.
  - Shipped as `public/data/terrain.bin`: about 250 KB, global, so you can sample it without
    loading chunks.
  - Also shipped per chunk, in chunk format v2, section `HGHT`.
- **Shared API** (engine-owned, in `src/shared/terrain.ts`):
  ```ts
  export function loadTerrain(baseUrl?: string): Promise<void>;
  export function heightAt(x: number, z: number): number;          // road-surface height, bilinear
  export function surfaceAt(x: number, z: number): { y: number; kind: 'road' | 'sidewalk' | 'park' | 'lot' | 'building' };
  export const CURB_HEIGHT = 0.15;                                  // sidewalk = road surface + 0.15 at the curb
  ```
  Before shipping, `heightAt` returns 0 and `surfaceAt` uses the current flat ground, so code
  written now keeps working.
- **What each stream does:**
  - **Sim:** sample `heightAt` for lane and sidewalk graph nodes and agent y.
  - **Vehicles:** the engine supplies city colliders that follow the terrain; your test lot
    can stay flat.
  - **Characters:** foot IK already handles curbs; slopes are at most about 4%.
  - **Audio:** no change.

### E2. New workstreams: audio and characters
- **Their briefs are now in** `docs/briefs/AUDIO_BRIEF.md` and `docs/briefs/CHARACTERS_BRIEF.md`
  on the engine branch. All briefs live together.
- **Same rules as the other streams:** one guarded line in `main.ts`, requests go in the
  root `ENGINE_REQUESTS.md` (`## From audio:` and `## From characters:`), and the merge
  cadence in PROGRESS.md applies.
- **Phase 2 player** will drive the characters contract, `Character.setLocomotion()`,
  instead of its own placeholder body. Until characters merge, the engine uses a capsule
  stand-in that implements the same interface.

### E3. Phone testing
- **Build:** `npm run build` needs no environment variables, and all asset URLs respect
  `BASE_URL`.
- **Hosting:** `vercel.json` sets cache headers and MIME types for `/assets`, `/data`,
  `/fonts` and `*.wasm`.
- **Perf report:** on a phone, open the preview with `?hud=1` and tap **COPY PERF REPORT**.
  It copies the GPU adapter, WebGPU or WebGL2, the preset, DPR and resolution, frame
  avg/p95/max, draw calls and triangles, the view and the input device.

### E4. Playable boundary: **ACCEPTED** (design in `docs/briefs/BOUNDARIES.md`; layered plan in PROGRESS.md)
- **Shared API, shipped now:** `src/shared/bounds.ts` provides `edgeDistance(x, z)` (metres
  inside the edge, negative outside), `inwardDirection(x, z)` and the `EDGE` thresholds
  (`RAMP` 160, `BLOCKERS` 60, `FILM_OUT` 0, `RESET` -45).
- **New bounds** (pipeline v2):
  - west: mid-block between 10th and 11th Aves, with the West Side Yard rail cut at the edge
    and the Lincoln Tunnel trench inside;
  - north: mid-block between 47th and 48th Sts, so all of Times Square is playable;
  - east: mid-block between Lexington and 3rd Aves;
  - south: mid-block between 18th and 19th Sts.
  The modelled city grows about 55%, with full-detail buffer chunks beyond the edge and
  low-detail shells beyond those.
- **Narrative:** missions should stay at least 60 m inside (`EDGE.BLOCKERS`). Blocker
  flavour (film title, crews, barks) is yours, per the brief.

### E5. Pipeline v2 shipped: expanded city; terrain data ready behind a flag (2026-11-26)
- **The modelled city is now** `REGION` = playable + a 200 m buffer: 182 chunks (was 88),
  665 KiB.
- **New area:** west past 11th Ave, north to about 50th St, south to 16th St, east to 3rd Ave.
- **`public/data/terrain.bin` exists:**
  - a 5 m grid, robust-filtered (10 bad elevation samples dropped);
  - relief from −11.0 m (Hudson shore) to +11.9 m (Murray Hill) relative to the Flatiron
    spawn, which is 12.6 m above sea level (NAVD88).
  - `src/shared/terrain.ts` (`loadTerrain`, `heightAt`, `CURB_HEIGHT`) is live, and
    `TERRAIN_ENABLED = false`, so `heightAt` returns 0. **Call it anyway.** When the user
    confirms, the flag flips and the engine makes ground meshes and colliders follow it.
- **Period fix that affects everyone's screenshots:** OSM building parts of removed modern
  towers were attaching to their period stand-ins. 1,249 parts are now rejected, including
  the Hudson Yards tiers. Merge the engine branch before taking reference screenshots.

### E6. Terrain is ON: `TERRAIN_ENABLED = true` (2026-11-26)
- **Ground follows the terrain:** roads, sidewalks, parks and lots are tessellated to edges of
  10 m or less, and curbs follow the slope.
- **Buildings sit on the ground beneath them:** walls start 0.6 m below the lowest ground
  under the footprint, and roofs sit at mean ground + height.
- **Under everything:** a coarse terrain base runs under the city and 3 km beyond it, so the
  region edge never shows a cliff.
- **For all streams:** call `await loadTerrain()` once (workers pass the absolute URL of
  `data/terrain.bin`), then `heightAt(x, z)` for the road surface and
  `heightAt + CURB_HEIGHT` for sidewalks.
  - Sim: lane and sidewalk nodes and agent y.
  - Vehicles: city colliders from the engine follow the terrain.
  - Characters: slopes of 4% or less.
  - Audio: nothing to do.
- **Cost:** about 360k triangles in the High-preset spawn view (was about 120k flat), almost
  all of it near ground detail. LOD trimming is a Phase 3 job.

## Narrative N6–N7 and the answers to engine asks: reviewed 2026-11-26

### N6. Region bounds contain every story street: **RESOLVED by E4 + E5 (shipped)**
- Every listed location is now well inside the playable area: the carriers' garage at
  9th & 38th, Augie's corner, Delphine's Eighth Ave and 42nd St turf, and Penn South.
- The west edge is mid-block between 10th and 11th, and the north edge is mid-block between
  47th and 48th.

### N7. Schema for `content/boundaries.json`: **ACCEPTED with three additions** (blockers built in Phase 2, dressed in Phase 5)
The shape stands as written: `id`, `kind`, `segment`, `acts`, `when`, `removedWhen`,
`replacedBy`, `barks`, `sign`, `note`, plus `defaultRotation`, `brownoutVariant`,
`actChanges` and bark pools.

**Engine additions** (all optional; the engine fills defaults):
- `offsetM` (default 30, range 8–60): how far inside the edge the blocker stands. Missions
  stay beyond `EDGE.BLOCKERS` = 60 m.
- `span` (`"curb_to_curb"` by default, or `"roadway"`): `roadway` leaves the sidewalks open
  to pedestrians, so the edge treatment takes over there.
- `kind: "geography"`: **placement is engine-owned** (the rail cut, the Lincoln Tunnel
  trench, the closed elevated highway deck). Narrative supplies only signs and barks, and
  `segment` is informational.

**How `segment` is resolved:** `"<street> @ <edge> edge"` resolves to the point where that
street's centreline crosses the playable edge.
- Accepted spellings: `W 44th St`, `West 44th Street`, `8th Ave` and `8th Avenue` all
  normalise to the OSM names in `public/data/streets.json`.
- The build-time validator (Phase 2) fails on any segment that doesn't resolve, and lists
  crossing streets that have neither a blocker nor `defaultRotation` coverage.

**Clock vocabulary:** `when.time` may wrap midnight (`["16:00","05:00"]` is fine).
`dateRange` and `weekday` follow N1.

### Answers to engine asks (lead homes, clock range): **ACCEPTED**
- **Lead homes:** each door goes on a **pre-1975, non-landmark facade** on the stated block
  face, chosen deterministically from the period audit, never a hero building. Doors become
  interior-entry markers in Phase 7.
- **Varelas's 23:00–07:30 off-map rule:** switching to him then spawns him in his sedan at
  7th Ave & W 30th St, as specified.
- **Clock range confirmed:** 1974-06-21 to 1974-09-02, then `set_date` 1974-10-01 for the
  epilogue. World-event dates are noted for Phase 6: 07-04, the brownouts on 07-19 and
  07-26, the radio address on 08-08 and 08-09 noon, and Labor Day.
- **Places:** the Phase 7 resolver reads `content/places.json` and `content/cast/*.json`
  schedules directly (intersection and block-face strings).

## Narrative N8–N9: reviewed 2026-11-26

### N8. Mission-contract extensions: **ACCEPTED** (all twelve go into the Phase 7 contract as written)
- **Per-lead relationships:** composite keys `char.<lead>/char.<npc>` in the save's
  `relationships` map. This is **already compatible** with save schema v1 (a string-keyed
  map), so no schema bump is needed.
- **`evade`:** break-line distance plus safe zones. The engine scores line-of-sight from
  pursuers, so two-door buildings work once interiors exist.
- **Fail types `spotted` and `caught`:** `spotted` uses a view cone of 60°, `withinM` and a
  line-of-sight ray. `caught` happens when a pursuer is within 1.5 m.
- **`photo` with `with`:** both subjects must be in frame and unoccluded, using
  `minScreenFraction` each.
- **`start.type: 'auto'`, the mission metadata, `requires.weekday`/`dateRange` and
  `requires.missionsDone`:** accepted as written.
- **`rewards.items` and `rewards.act`:** accepted. `rewards.act` triggers the act-transition
  hook (world changes per N3).
- **`escort.dialogue` as a list:** one script per route leg.
- **Conditional objectives:** `if: "flag.x"` or `"!flag.x"`. A false condition means the
  objective is skipped, not failed.
- **Optional objectives:** `optional: true` with an `onComplete` that has its own rewards.
- **Validator:** the engine's validator will mirror `narrative/tools/content.py`, and
  unknown keys are errors.

### N9. Side-activity runner (`content/activities.json`): **ACCEPTED** (Phase 7)
- **Templates:** placeholder templates fill from `pool` rows, one row drawn per loop.
  Draws are seeded per save, so a reload repeats them.
- **Cooldown** runs on game minutes.
- **`race.oneWaysEnforced`:** the engine checks travel direction against the 1974 one-way
  table in `streets.json`. Wrong-way driving for more than 3 s, or more than 40 m, forfeits.
  It's the same data the minimap arrows use.
- **Brownout Relief** gating reads `world.power(area)` (N2).
- **Payouts** go to the active lead's money (per-lead).

## Engine notice E7: interiors workstream (2026-11-26)
- **Brief:** `docs/briefs/INTERIORS_BRIEF.md` is now on the engine branch with the other
  briefs, and its contract is accepted as written.
- **Door placement on facades:** use `buildingId` from the chunk records, and take ground
  height from `heightAt(x, z) + CURB_HEIGHT` (terrain is ON, E6). The door threshold sits at
  sidewalk level.
- **Physics:** `colliders(world)` receives the engine's Rapier world (`src/physics/Physics.ts`),
  which steps at a fixed 60 Hz. Static interior colliders are fine there. Use the same
  trimesh approach as the city chunks.
- **Player inside detection:** the engine calls `inside()` each frame, switches the camera to
  the interior profile (shorter arm), and suppresses location reveals while indoors.

## Engine notices and decisions, batch of 2026-11-26 (afternoon)

### E8. Bounds: story core (SUPERSEDES E4/E5 bounds), user pillar "small map, very interactive"
- **Playable area** (`src/shared/bounds.ts PLAYABLE`), about 2.3 km²:
  - west x = −1292: mid-block 9th–10th Ave, with the Lincoln Tunnel trench (Dyer Ave) as the
    layer-0 edge;
  - east x = 213: mid-block Madison–Park;
  - north z = −1674: mid-block 43rd–44th, so the Deuce is playable and Times Square stays
    visible beyond the edge;
  - south z = 92: mid-block 21st–22nd, so Madison Square Park is whole.
- **Modelled city:** `REGION` = playable + a 200 m full-detail buffer = **132 chunks
  (388 KiB)**. Low-detail shells beyond come with boundary Layer 1.
- **Unchanged APIs:** `edgeDistance` and the `EDGE` thresholds keep the same API and values.
- **Narrative:** all 29 `content/places.json` locations are inside. N7 blockers keyed to
  crossing streets of the old edges must re-key to the new edges, and the validator lists any
  that don't resolve.

### E9. Save schema v2: per-stream SECTIONS (shipped; answers UI 2, gameplay, economy, core systems)
- **Format:** v1 saves auto-migrate.
  - `save.sections: Record<name, { v, data }>`, where each stream owns and versions its
    section independently.
  - Unknown sections round-trip verbatim through older builds.
- **API** (`src/save/schema.ts`, `SaveManager`):
  ```ts
  registerSection({ name: 'gameplay', version: 1, empty: () => ({...}), migrations: { /* 1: d => v2 */ }, validate: d => {...} });
  saves.provideSection({ name: 'gameplay', capture: () => state, restore: (d) => { ... } });
  const snap = saves.snapshotSections(['gameplay']);   // mission checkpoint (inventory restored on retry)
  saves.restoreSections(snap);
  ```
- **Section owners:**

  | Section | Owner | Contents |
  |---|---|---|
  | `ui` | UI stream | discovery, waypoint, annotations, newsRead, achievements (as you proposed) |
  | `gameplay` | gameplay | per-lead inventory and item condition, health, police reports per precinct, payoffs, arrest records |
  | `economy` | gameplay | wallets, savings, properties, job skill levels, fence saturation timers |
  | `vehicles` | gameplay + vehicles | owned or stolen car instances, condition, trunk contents |

  The engine core keeps party positions, the clock and narrative.
- **Rules:**
  - Every section ships a fixture in `tests/save-fixtures/` and is covered by `npm test`.
  - Money shown in the HUD is per lead and read from the gameplay section via the UI host.
    `party.characters[*].money` in core stays the canonical wallet until gameplay merges.
    Gameplay then owns it, and a core migration moves it.

### UI & Cinematics: ui 1–5: **ACCEPTED**
1. **Hand-off and freeze.**
   - **Freeze point:** the engine commit that adds this section (its hash is posted in
     reply). After it, the engine makes no edits under `src/ui/`.
   - **Moves to UI:** `src/ui/**` and `src/settings/Settings.ts`.
   - **Stays engine-owned:** `DebugHud` and `PerfReport` already moved to
     `src/engine/debug/` (developer tools).
   - **The `createUi(host)` refactor of `main.ts`:** you do it, in one commit, and I review
     at merge.
   - **`UiHost`:** put the proposal in `src/shared/uiHost.ts`, with your event list in
     `src/shared/uiEvents.ts`. Both become engine-owned shared contracts once merged.
2. **The `ui` save section:** ship it as a **section** (E9), not a schema-wide v2. The schema
   is already v2 with sections. Register `ui` with `version: 1` and add the fixture.
3. **Settings and bindings:** keys may grow as proposed (keep existing names and meanings).
   Bindings table in `Input.ts`:
   - send one reviewed patch: `settings.get('bindings')`, with defaults from the current
     `KEYMAP` and `PAD_PRESETS`;
   - presets stay as named bundles;
   - the new actions `inventory`, `weaponSelect`, `skip` and `waypoint` are accepted with your
     defaults.
4. **Camera hand-off: SHIPPED** in `src/camera/CameraDirector.ts`. It's exposed as
   `__T74.director` and will be passed through `UiHost`.
   - `acquire(owner)` returns the real camera.
   - `release(blendSeconds)` blends from the last cinematic pose to the live gameplay pose,
     which keeps updating while released (`gameplayPose()`).
   - Player freeze: `player.active = false` until the host exposes a proper `freezePlayer()`.
   - Post hooks (letterbox and grade overrides) come with Phase 3's post stack.
5. **Presentations:** cinematics owns the reel-change, booking, hospital and switch
   presentations. The engine performs the state change on your `commit` cue: teleport, party
   switch, time skip, and the confiscation hand-off to gameplay.

### Sim (`claude/nice-sagan-2jh4m2`) 1–6: **ACCEPTED**
Please move them to the root `ENGINE_REQUESTS.md` for the record.
1. **Wiring and external actors (1–2):** done at the sim merge. Counts come from the quality
   preset. The player is fed as an external actor (radius 0.4 on foot, 1.3 when driving).
   `focus` is the player.
2. **Clock and weather (3):** forwarded from `worldClock`. Note the clock now starts at
   **20:14** (8:14 PM dusk spawn), not 18:30.
3. **Audio events (4):** these belong to the audio stream. The engine routes
   `on('honk' | 'hail' | 'busStop')` to it.
4. **Parked cars and curb furniture in the parking lanes (5):** engine Phase 3 props pass,
   instanced from the lane graph, leaving bus-stop gaps and corners clear. Parked cars use the
   vehicles traffic renderer (vclass and variant).
5. **Real-device timing (6):** needs the user's devices, via the Vercel previews plus
   `?sim=1` and COPY PERF REPORT.

### Vehicles (`claude/youthful-newton-py223e`): **ACCEPTED**
- **Stepping:** the Rapier world is engine-owned (`src/physics/Physics.ts`) at a fixed 60 Hz.
  Call `vehicle.update(1/60)` inside `physics.update(dt, fixedCb)`.
- **City colliders:** already static trimeshes, including 0.15 m curbs that follow the
  terrain. Street furniture colliders come with the Phase 3 props (cuboids in `GROUPS.world`).
- **Collision groups:** use `src/shared/physicsGroups.ts` (`GROUPS.vehicle` for chassis).
- **`scene.environment`:** Phase 3, a PMREM from the sky plus a dark street band, refreshed
  with time of day.
- **Driving input:** the action names are `throttle` (analog), `brake` (analog), `steer`
  (analog), `handbrake`, `headlights`, `horn` and `use` (enter/exit).
  - Standard preset: RT/LT throttle and brake, A/✕ handbrake, L3 horn, D-left headlights.
    Classic puts handbrake on RB.
  - Touch: stick plus BRAKE and HAND buttons, as you proposed.
  - Lands in `Input.ts` with the Phase 4 integration.
- **Camera:** the chase camera is engine-owned (Phase 4) and writes into
  `CameraDirector.gameplay`.
- **Bloom, shadows, tyre marks:** bloom and shadows are Phase 3. Your `SkidMarks` is
  accepted as-is.
- **Bundle:** we'll move to non-compat Rapier with an external `.wasm` together.

### Gameplay systems, Economy, Core systems (new stream): engine side **ACCEPTED**
- **Combat camera** (engine, Phase 4b, after driving):
  - aim mode on the orbit camera (tighter FOV 45°, shoulder swap on click, faster
    smoothing);
  - lock-on targeting for touch and aim-assist tiers;
  - cover transitions with the camera hugging the wall;
  - all through `CameraDirector`.
- **Combat controls** (Standard preset):

  | Action | Pad | Keyboard / mouse |
  |---|---|---|
  | Aim | LT | right mouse button |
  | Fire | RT | left mouse button |
  | Reload | X/□ | R |
  | Melee | B/○ | Q |
  | Cover | RB | C |
  | Weapon wheel | hold LB | Tab |
  | Lock-on cycle | flick right stick while aiming | — |

  - **Touch:** contextual buttons appear only while a weapon is drawn: AIM (toggles lock-on,
    no free aim), FIRE, RELOAD and COVER.
- **Physics queries:** the shared Rapier world plus `src/shared/physicsGroups.ts`.
  - Hitscan uses `world.castRay` with `HITSCAN_FILTER`.
  - Projectiles are `GROUPS.projectile` bodies.
  - Breakable props are instanced per chunk, with an engine-owned spawn list in a `PROP`
    chunk section (Phase 3). Gameplay owns break behaviour and debris.
- **Police call boxes:** a new `PoiKind.CallBox`, placed by the pipeline at period density:
  one per intersection on an alternating corner, deterministic, with no real data source.
  Each has a collider and an interaction volume. This lands with the Phase 3 props pass.
- **Roadblocks:** boundary layer-2 blockers double as police roadblocks. The engine spawns
  them; gameplay decides when.
- **Presentation hooks:** booking, hospital and bail-out-by-switch run through cinematics
  (above) and the party switch (N5). The search-cone minimap and the "pat down your pockets"
  UI belong to the UI stream. The engine supplies the data hooks.

### Feature-audit lines owned by the engine: **ACCEPTED, scheduled**
- **Mission runtime (Phase 7):** replay; checkpoints with section snapshots (E9
  `snapshotSections`); a skip offer after 3 fails on the same checkpoint; side-activity
  patterns (repeatable jobs with payout ladders, random encounters with spawn conditions,
  multi-part stranger arcs with gating, collectibles with unlocks).
- **Graffiti decals by act:** Phase 3 grime layer, with act-keyed decal sets in chunk data.
- **Subway stations and tunnels:**
  - The engine cuts stair openings into sidewalks at `SubwayEntrance` POIs (a pipeline hole
    plus a collider gap). Interiors builds the stairs, mezzanines, platforms and tunnels.
  - Track depth is about 8–12 m below `heightAt` on the IRT/BMT/IND lines here (Broadway,
    Sixth, Seventh and Eighth Aves, and 42nd St). Interiors meshes are free below the street
    surface; the engine has no basements yet.
  - Grating rumble positions come from the same data (audio).
- **TV and cinema screens:** `VideoTexture` support in Phase 3 materials, with a screen-slot
  marker per interior or marquee. Content must be original or public domain.
- **Fire:** Phase 6 world effect (particles, light flicker, smoke into the haze). Gameplay
  owns ignition, spread and damage.

### E10. Homes and owned cars (`docs/briefs/HOMES_AND_CARS.md`): engine side **ACCEPTED**
- **Lead spawns move to homes.** The narrative's revised "lead homes" answer will replace the
  workplace doors.
  - The engine keeps the rule: each door goes on a pre-1975, non-landmark facade on the stated
    block face, inside the E8 bounds.
  - `Party` default positions and New Game read `content/cast/leads.json` homes on merge.
- **Save sections** (E9; schemas owned by gameplay, persisted by the engine):

  | Section | Contents |
  |---|---|
  | `garage` | per-lead owned cars: full instance state (vclass, variant, colour and respray, plates, condition, damage zones, fuel, trunk contents), `parkedAt {x, y, z, yaw, street}`, tickets, pound status |
  | `homes` | per-lead upgrades and stash contents |

- **Persistent world entities: an engine service, `src/world/Persistent.ts`** (lands with the
  Phase 4 vehicle integration).
  - Owned cars, and anything else flagged persistent, are registered with an id and pose. They
    stream with their chunk: they spawn exactly where they were left when the chunk loads, and
    are serialised when it unloads.
  - **They never despawn.** AI traffic despawn rules don't apply to them.
  - Tow and pound transitions are gameplay events that move the entity, so the engine simply
    re-homes it.

### E11. Shared building condition and the shared reference library (for facades and interiors)
- **`src/shared/condition.ts`:** one condition grade per building, used on both sides of the
  wall. 0 derelict, 1 worn, 2 lived-in, 3 kept, 4 pristine.
  - `buildingCondition()` is deterministic from building data: style, year, use, floors,
    avenue frontage, the west side, and a per-id spread. Heroes are 4.
  - A per-place override from content wins on both sides.
  - In Phase 3 the engine bakes the grade into chunk records, and interiors reads it from the
    same record via `buildingId`.
- **`references/catalog.json` + `tools/refs/collect.ts`:** one library for every stream.
  - `RefEntry` gains optional `kind` (exterior, interior, street, vehicle, people) and
    `condition` (0–4 exemplar grade).
  - Ids are namespaced by archive (`documerica_`, `loc_`, `habs_`, ...).
  - Add collectors to `collect.ts`, or a separate script writing the same shape. Only public
    domain or no-known-restrictions items, with credits and rights recorded per entry.

### E12. Day/night moves into Phase 3 (`docs/briefs/TIME.md`): **ACCEPTED**
- **Lighting:** the full day/night cycle is built in Phase 3, not Phase 6. Facades, materials
  and the interiors tier-C window shader are judged at noon, golden hour, dusk and night from
  the start. Weather variety stays in Phase 6.
- **Clock and calendar service:** `src/world/Clock.ts` is upgraded in Phase 3.
  - About 48 real minutes per game day by default (`settings.dayLengthMinutes`, owned by the
    UI settings schema). It pauses in menus and cutscenes.
  - API: `advance(minutes)`, `setDate`, `waitUntil(hhmm)`, events `hour`, `dawn`, `dusk`,
    `day`.
  - Sun and moon positions come from real NYC solar geometry for the in-game date.
- **Mission time windows:** outside `requires.timeWindow`, the marker offers "Wait until
  <start>?" (the UI owns the prompt). Accepting plays a 3–5 s skippable time-lapse in the
  reel-change language: the camera rises, the sun arcs, lights come on in waves. The engine
  drives the sun, lights and clock; cinematics drives the camera and film treatment through
  `CameraDirector`; the mission starts on the `commit` cue.
- **Lighting groups:** streetlights (sodium on avenues, mercury on side streets), neon, signs,
  window lights on per-building schedules, and grating glow. They're grouped per chunk and
  block, switched by the clock (dusk and dawn waves with per-fixture jitter) and by
  `set_power` brownouts (N2).
- **Sleep:** gameplay owns the action and its effects. The engine performs the `advance` and
  respects the N10 date hold.

### N10. Story-clock policy for dated missions: **ACCEPTED as written**
1. Missions are available when unlocked, regardless of date.
2. Starting before `dateRange[0]` runs `set_date` plus `advance_time` to the window start,
   under a "time passes" card.
3. Starting after `dateRange[1]` still starts the mission, and its date ambience plays anyway.
4. **The date hold:** free roam and sleep roll the time of day but never push the date past
   the next pinned story date until that mission starts. The clock exposes `nextPinnedDate`
   for this.

No soft-locks are possible. The engine's validator also checks that pinned dates are
monotonic along the main chain.

### Batch of 2026-11-26 (evening)
- **Audio 10 (modern part heights on Eighth Ave):** not present in the current engine data.
  It came from builds before the parts-on-stand-ins fix (E5). The build now has a **period
  gate**: it fails if any building in the region is over 260 m other than the Empire State
  Building. The current tallest is the Pan Am Building at 246 m. Please merge the engine
  branch.
- **Mission rules** (user: "you can kill cops during missions"): **ACCEPTED** for the Phase 7
  mission runtime.
  - Police kills never fail a mission.
  - A `lose_police` objective or gate waits on gameplay's `heatClear()`.
  - The fail screen shows a reason: essential character died, required vehicle destroyed,
    target escaped, left the area, wasted, busted, or time out.
  - Retry from checkpoint with the section snapshot (E9).
- **UI note on the CameraDirector FOV:** fixed. `release()` now blends the FOV back to the
  player's live FOV, as well as position and rotation.
- **Phase 3a (procedural facades): in progress** on this branch. Facade coordinates are in
  real metres, plus a per-building record (style, condition, floor height, seed). There's a
  TSL material in `src/render/FacadeMaterial.ts`. The interiors tier-C hook is the lit-window
  colour path.

## Batch of 2026-11-26 (night): sim 5–7, vehicles 7–11, interiors 1–7, characters 1–3, UI contracts
Sequencing: the Phase 3 look comes first and is judged against the target before anything else is
called done. Then come the integration merges, in this order: sim, then vehicles, then characters,
UI, gameplay, interiors and audio. Each merge is verified on the merged result: every stream's
tests, integrated shots, frame time, and a regression note in PROGRESS.md (user: "do this right,
not rushed").

### Shipped now
- **Sim 6, `setTerrainData(buf)`: SHIPPED** in `src/shared/terrain.ts`. Node tests can drop the
  `data:` URL.
- **Vehicles 7, new classes: SHIPPED** in `src/shared/traffic.ts`:
  - `ambulance`, `fire_engine`, `ladder_truck`, `mail_truck`, `ice_cream`;
  - `motorcycle`, `police_motorcycle`, `bicycle`.

  Vehicles: please move `PROPOSED_CLASS_MODELS` into `CLASS_MODELS`. A two-wheeler class may
  resolve to `null` in the traffic renderer until it instances bikes.
- **Road paint: SHIPPED (47c3715).** Chunk format v2 adds a `PNT` section, so streams that parse
  chunks themselves must take the new `chunkFormat.ts`. The markings:
  - white 10 ft dashes on 30 ft gaps;
  - a double yellow line on two-way streets;
  - two-line crosswalks.

### Sim
- **5. Parked cars:** **ACCEPTED** for Phase 5. Sim owns placement, since it already reserves
  the parking lane and knows the bus stops. Vehicles draws them through the traffic renderer
  as `state: 'parked'`. The engine only reserves the draw budget.
- **7. Real-device timing:** **ACCEPTED (needs the user).** It's tracked in PROGRESS.md as a
  user check once `?sim=1` is on the integrated build. Moving the sim to a worker stays the
  fallback; nothing is decided until the numbers are in.

### Vehicles
- **2. `scene.environment`:** **ACCEPTED, Phase 3 (now, next step).**
  - First, a PMREM of the live sky, refreshed when the sun moves more than 2°.
  - Later, CC0 HDRIs and local probes (`docs/briefs/ART_ASSETS.md`).
- **8. Owned-vehicle saves:** **ACCEPTED.** Vehicles registers its own section,
  `registerSection('vehicles', v1, …)` (E9), holding `VehicleSave[]` and `TwoWheelerSave[]`.
  Ownership (which lead, garage or street, tickets) stays with gameplay (HOMES_AND_CARS). Link
  the two by the vehicle `id`.
- **9. Moving platforms:** **ACCEPTED, Phase 4** (also covers interiors 5, elevators).
  - `PlayerController.setPlatform(body | null)`: the controller adds the body's
    per-fixed-step delta (translation and yaw) before solving the move.
  - Ground contact picks the platform up automatically when the support collider belongs to a
    kinematic body.
  - The rider crash hand-off is relayed to characters (ragdoll spawn from `riderPosition` and
    `riderVelocity`).
- **10. Subway track data:** **ACCEPTED, Phase 5, pipeline-side.**
  - The pipeline emits `public/data/subway.json` from OSM `railway=subway` (1974 IND, IRT and
    BMT lines only, period-gated like buildings): centrelines at rail-top height, plus
    stations with platform extents.
  - Sim drives `train.setState`. Interiors owns stations, and the stair cutouts are already on
    the engine list.
- **11. `applyHit()`:** noted, and relayed to gameplay in the next oversight sweep.
- **5 and 6:** bloom and post are already applied (the vehicles' emissives pick them up after
  merge). **SkidMarks: ADOPTED as-is**, owned by vehicles; the engine adds the mesh at
  integration.

### Interiors
- **1 and 2. Facade openings and roof hatches:** **ACCEPTED, at the interiors merge**, which is
  the first thing after the sim and vehicles merges.
  - The worker loads `interiors/index.json` next to `terrain.bin`.
  - `extrude()` splits outer-ring walls around `shellOpenings()` spans and holes roofs at
    `roofHatchesWorld()`.
  - Render and collider come from the same geometry, so both are cut.
  - LOD1 stays uncut.
- **3. Contract additions:** **ACCEPTED.** `await interiors.ready` before the first chunk
  build. When `exteriorHidden` is set, the engine hides LOD1 and chunks beyond 60 m and skips
  the sky.
- **4. Indoor character light:** **ACCEPTED-PARTIAL.**
  - When `inside()` is non-null and `exteriorHidden`, sun and hemi scale to 0.15 and the
    shadow casters skip.
  - A per-object `lightAt()` tint for characters is Phase 5, with characters.
- **5. Elevators:** see vehicles 9 (`setPlatform`).
- **6. Tier-C window data:** **ACCEPTED, with a change.**
  - No per-window attributes. The facade shader already knows building id, style, condition,
    floor height and a seed per building, and computes floor and column per window. The
    window id is `hash(buildingSeed, floor, column)`.
  - **Engine adds `use` (residential, office, loft, hotel, retail) to the per-building record**
    and `areaPower` and clock-minute uniforms.
  - Interiors ships the room function as a TSL `Fn(windowId, use, floor, uvInPane)` that returns
    the colour. The engine calls it where it now draws the lit-window colour.
- **7. Water tanks:** **ACCEPTED.** After merge, the engine's far water tanks come from
  `roofFeatures(buildingId)`, replacing today's heuristic placement, so the near and far tanks
  always match. Interiors hides the engine instance within its 30 m swap radius by id.

### Characters
- **1. Appearance sheets:** **REDIRECTED to narrative.** Narrative owns wardrobe and props; the
  question of personal props is relayed.
- **2. `groundAt(x, z)`:** **ACCEPTED, at the characters merge.** It goes in
  `src/shared/ground.ts`:
  - y comes from a short downward Rapier ray when physics is resident (curbs, stoops, stairs),
    else `heightAt()`;
  - `surface` comes from the chunk ground kind (road → asphalt, sidewalk and plaza →
    concrete, curb → stone, park → dirt), with grates and puddles in Phase 6.
- **3. Factory wiring:** **ACCEPTED, at the characters merge.**

### UI contracts (question from the oversight session)
**Reviewed; within the hand-off. ACCEPTED.**
- `Settings.ts` became UI-owned at c3db008.
- The `Input.ts` bindings patch is what ui 3 asked for: defaults identical, a context-gated
  extra action per key, and a pad override per action. Two notes:
  - The D-pad and LB double meanings (hud/inventory/weaponSelect vs. menu nav and tabs) must
    stay context-gated in gameplay. Menus read `nav*` and `tab*` only.
  - Gameplay must not read `jump` during a cutscene, because A also maps to `skip`.
- `src/shared/uiHost.ts` and `uiEvents.ts`: **ACCEPTED as shared contracts, engine-owned after
  merge.** Changes go through ENGINE_REQUESTS like `traffic.ts`.
- `uilab.html` goes into the Vite inputs at the UI merge (the file has to exist first).

### Art assets (the user, relayed by the oversight session: "graphics should really be true to life")
**ACCEPTED** as written in `docs/briefs/ART_ASSETS.md` (copied to this branch).
- CC0 scanned PBR detail goes under the procedural facades and ground, blended by condition.
- CC0 HDRIs supply reflections.
- Budgets: KTX2 textures, ≤ 256 MB High, ≤ 64 MB mobile Low. Sources go in
  `docs/ART_SOURCES.md`.
- This is Phase 3 work after the sky environment.
- Sign slots and prompt packs come later, with the text policy as written.

### Touch controls (TOUCH_CONTROLS.md, UI-owned): engine asks **SHIPPED**
- **Analog pedals:** `input.touchPedals.gas` and `input.touchPedals.brake` (0..1) are written by
  the touch UI. `input.gas` and `input.brake` (0..1) merge pad RT/LT, touch and W/S each frame,
  and the Phase 4 driving context reads them. They reset on window blur.
- **Safe areas:** `viewport-fit=cover` is set in `index.html`, and `env(safe-area-inset-*)` is
  available, including the `--safe-*` variables in `theme.css`. No engine change is needed.

### Gameplay 15, `nearestTalkable(x, z, radius)` and `talk(id)`: **ACCEPTED (Phase 7, mission and trigger runtime)**
- **Shape:** `nearestTalkable` returns `{ id, name, kind: 'mission' | 'side' | 'named', x, z, prompt } | null`.
  `talk(id)` starts the conversation or mission intro, or returns `false` if the character is
  busy or out of their time window.
- **Wiring:** the runtime calls `gameplay.bindTalk({ nearestTalkable, talk })` at integration, as
  701f4cb expects. Until then, gameplay's fallback to sim ped barks stays in place.
- **Candidates:** narrative's cast and activity registries, filtered by the story clock. A
  character outside their mission window is not talkable; the `waitPrompt` path handles waiting.

## Engine notice E13 (2026-11-26): loading time and the phone viewport (real-device bugs)
- **Half-canvas on iPhone: FIXED** (b83317d). The canvas is sized by CSS, and the engine re-checks
  its real size every frame. Test: `npm run test:viewport`.
- **Slow load: FIXED.**
  - **Cause:** the title waited for `world.idle`, meaning every chunk within the LOD1 radius (114
    chunks, nearly the whole city). Streaming was also paced by the main thread's frame rate,
    because each worker held a single job.
  - **Fixes:**
    - The title is gated on the chunks within 300 m of its camera, plus an asynchronous shader
      warm-up (`compileAsync`, capped at 8 s). Everything else streams behind the menu and play.
    - Workers keep 3 jobs in flight.
    - Physics builds colliders nearest-first.
    - Vendor code is split into long-cached files (`vendor-three`, `vendor-physics`). A game update
      re-downloads about 100 KB.
  - **Headless proxy** (SwiftShader, about 1.5 s per frame): title-ready went from 137 s to 9.6 s.
    New Game to playable is under 50 ms.
  - **Budget test:** `npm run test:load` fails if title-ready exceeds 15 s, or New Game to playable
    exceeds 3 s, on the proxy. The phone target is interactive in under 5 s.
  - **Load report:** phase marks, worker vs install cost per chunk, and real frame times during
    load. It's printed to the console as `[T74 load]`, included in the `?hud=1` perf-report copy,
    and available as `__T74.load.text()`.
  - **Baked wall AO** was already computed in the data pipeline (0.4 s at build time, stored in
    the chunk). It costs nothing at load. The sky PMREM is opt-in (`?env=`) at 128 px.
- **Proposed contract change, for merge time:** the physics library is 80% of the download
  (rapier3d-compat inlines its wasm as base64: 4.3 MB raw, 1.67 MB gzip). The plan is to move the
  game bundle to the non-compat package, which streams and compiles the 3 MB `.wasm`, through one
  shared import point, `src/shared/rapier.ts`. Node-side headless tests keep the compat build.
  - Every stream that touches Rapier (vehicles, gameplay, characters, interiors) must import
    `RAPIER` from `src/shared/rapier.ts`, never from the package directly. Two wasm instances
    cannot share one physics world.
  - This lands with the vehicles merge, not before.

## Batch of 2026-11-26 (late): audio 11, characters 4, interiors 6b, vehicles 12, iOS fullscreen
- **Vehicles 12, analog pedal axes: SHIPPED.**
  - `input.gas` and `input.brake` (0..1) merge pad RT/LT, touch pedals and W/S. The touch UI
    writes them to `input.touchPedals`.
  - `input.throttle` aliases `gas`, and `input.steer` is `move.x` (−1..1).
  - The settings keys (`steerAssist`, `steerAssistStrength`, `autoAccelerate`, `autoCruise`) go
    in the UI-owned settings store. That's a request to the UI chat; the engine doesn't edit
    `Settings.ts`.
- **Interiors 6b, Tier C hook: ACCEPTED, at the interiors merge**, as proposed.
  - **Shipped now:** `facadeUniforms.minutes` (game clock) and `facadeUniforms.areaPower` (0, 0.45
    or 1, per area when N2 lands).
  - **`use`:** the engine adds it as a third component of the `wallAO` vertex attribute at the
    merge, taken from the chunk record.
  - **Note:** `lodFade` now comes from distance and viewing angle, not `fwidth`, which makes it
    rotation-invariant (the window-lights bug). It also fades later: it starts at a 4 px bay and
    is complete at 1.5 px. Your `(1 − lodFade)` gate works unchanged and now covers more windows,
    so measure the cost on `?hud=1` after the merge.
- **Characters 4: SHIPPED.** `docs/ART_SOURCES.md` now exists as the shared log, with the six
  fabric scans.
- **Audio 11, rendered speech in the build:** **NEEDS THE USER.** It's a hosting choice: build
  the renders at deploy time (the build image would need espeak-ng and ffmpeg, which Vercel's
  default doesn't ship), or use a prebuilt artefact (Git LFS or a release asset). It goes to the
  oversight session for the user. The placeholder voice fallback stays meanwhile.
- **iOS fullscreen (oversight, user report):** **REDIRECTED to the UI chat** for the button.
  - The ⛶ button is in `src/ui/TouchControls.ts`, which the UI chat owns. On iOS WebKit (every
    iOS browser) it should become the "Add to Home Screen for fullscreen" card, hidden when
    `display-mode: standalone` or `navigator.standalone`.
  - **Engine side shipped:** the manifest now has icons (192, 512 and maskable 512) and
    `display_override: [fullscreen, standalone]`, with landscape orientation. `index.html` has
    `apple-touch-icon` and `apple-mobile-web-app-title`; `viewport-fit=cover` and
    `apple-mobile-web-app-capable` were already present.

## Engine notice E14 (2026-11-26): landmark display names and the device perf report
- **Landmark names: SHIPPED** (the user's decision, via oversight and narrative 64f0d3b and 6cb2501).
  - The pipeline reads `content/landmarks.json` (copied unchanged from narrative). `world.json`
    heroes now carry `{ id, name, short }` display names, for example `lm.macys` → "Lacy's".
    Real names never reach the data.
  - Engine lookups use `id`. The old UI pause map falls back to `hero.name`, so it already shows
    the new names. Its `SHORT_NAMES` table of real names is dead code in `src/ui/StreetMap.ts`;
    UI chat, please drop it (it's retired on your branch).
  - **Build check:** `tests/brands.test.ts` builds a denylist from the registry's `real` names and
    aliases. It fails on any match in `world.json`, street names or district names. It's proven
    against the old `world.json`, where it caught every real name.
- **Perf report (`?hud=1` copy):**
  - New fields: real frame interval, JS time per frame, and GPU time per frame (WebGPU timestamp
    queries with `?hud=1` or `?gpu=1`, where the adapter has them; reported as unavailable
    otherwise).
  - A diagnosis line says whether the frame is vsync-locked with headroom (a cap such as iOS Low
    Power Mode) or actually busy.
  - Also: the device hint (`&device=…`), screen, cores, memory, standalone launch, load phases,
    adaptive DPR state and LOD radii.
- **Adaptive resolution** (on by default on touch; `?adaptive=0` or `?adaptive=1` to force): the
  render scale climbs while frames keep their locked interval and backs off when they slip, up to
  min(device DPR, 2).
- **Low-preset triangles:** props (fire escapes, AC units, water towers, awnings) were about 65% of
  each near chunk's triangles. They now have their own draw distance: Low 180 m, Medium 300 m,
  High 450 m, Ultra 700 m.

### Sim 8, `tow_truck` and `street_sweeper` classes: **SHIPPED**, in `src/shared/traffic.ts`
Vehicles: please map both in `CLASS_MODELS`. Until models exist, `box_truck` and `garbage` are fine
fallbacks in `resolve()`. Sim's integration (a3392f1) is queued as the first merge, after the Phase 3
look shots.

## Requests check, 2026-11-26 22:32
- **Interiors 8, ART_SOURCES entries:** **ACCEPTED.** Interiors ships no third-party assets yet. The
  engine adds the lines from `docs/interiors/ART_NOTES.md` to `docs/ART_SOURCES.md` in the commit
  where the first interior asset (CC0 material or generated art slot) lands.
- **Sim 8:** already SHIPPED (84f71af). Sim's merge candidate is now 0447d43.

## Engine notice E15 (2026-11-26): window lights changing as the camera turns, FIXED (c9678a3)
- **Root cause:** per-building values (style, condition, seed) reach the facade shader as
  interpolated vertex attributes, and interpolation of a constant is not exact. A style of 4 could
  arrive as 3.9999998 at some pixels, depending on the view. The window id also truncated
  `seed*1000` to an integer, so lamp colour and lit/unlit flipped per pixel as the camera moved.
- **Fix:**
  - Style and condition are rounded and the seed is quantised to an integer.
  - Window ids combine seed, floor and bay in exact uint arithmetic.
  - LOD1 uses the same material and attributes, so the lit set is identical across LOD.
  - The earlier change (rotation-invariant window-LOD footprint, 3f61d34) stays. On its own it
    was **not** the cause: it measured no better.
- **Test:** `npm run test:windows` (`tools/tests/windows.ts`). It yaws a fixed night camera in
  4° steps, re-projects each frame into the previous one (a pure-rotation homography), and
  measures the share of lit-window pixels that changed. The limit is 3%.
  - Old build: 7–19% at Madison Square and 17–48% on Broadway in the 30s.
  - Fixed: 0.0–0.4%.
- **For other streams that read per-building attributes in shaders** (interiors Tier C):
  `floor(x + 0.5)` before any `equal()` or hash.

## Engine notice E16 (2026-11-26): doors on every building, and the facade data fixes
- **Doors: SHIPPED, ahead of the interiors merge** (user: "not sure if we have doors in all the
  buildings").
  - The pipeline gives every building with street frontage a door, 4,447 of them (the rest are
    boxed in by neighbours or are raised parts). It sits on the longest wall facing open space,
    centred on the shared facade grid's nearest bay.
  - Door records use interiors' `DoorRec` fields (`style`, `width`, `height`, `rise`,
    `nightGate`, `enterable`). They're stored in a new optional `DOOR` chunk section.
  - Styles follow the building type: tenement stoop or vestibule, shop or recessed shop (with
    roll-down gate housing), freight (lofts), brass double or revolving (offices and heroes),
    church steps (civic).
  - The geometry: a stone or iron surround, the leaf (wood, glazed bronze or steel), a transom,
    a revolving drum, and stoops with brownstone cheek walls. It goes in the props mesh, so stoops
    have colliders.
  - **Interiors:** at your merge, `doorsForChunk` replaces these records by `buildingId`. Note
    that building ids changed in this pipeline run (overlap pass: 47 duplicates removed and 60
    split pieces get new ids), so please regenerate `interiors/index.json` against the current
    `public/data` before the merge. Facade cuts at doors (request 1) still come with the merge;
    for now doors sit proud of the wall.
- **Facade data fixes (00ce718):** an overlap pass clips lower buildings by taller ones, and
  floor counts are re-derived where they fall outside period floor-to-floor ranges.
  `src/shared/facade.ts` is the one grid definition (floor height, bay, sill) shared by the
  shader, the props and the doors. Interiors and signage should use it too.

## Requests check, 2026-11-27 00:33
- **Audio 11, rendered speech at build time: ACCEPTED, at the audio merge** (the user approved
  build-time rendering).
  - The deploy build becomes: copy narrative `content/` to `public/content` → `npm run
    audio:voices:build` (soft-fail, cache in `node_modules/.cache/t74-voices/`) → `tsc` → `vite
    build`.
  - The engine owns `package.json` scripts and the Vite config, so it wires this at the merge,
    together with narrative `content/`.
  - Gate: the brands test must pass on rendered subtitles too. The GPL tools stay
    devDependencies and are verified absent from the bundle by a build check added at the merge.

## Engine notice E17 (2026-11-27): planned bounds for Grand Central (applies AFTER the integration sprint)
The user's decision: extend the map to include Grand Central with a full interior. To keep the
small-map pillar, it's an **annex**, not a wider rectangle (pushing the whole east edge to Lexington
would add all of Murray Hill).
- **PLAYABLE** becomes the union of two rectangles:
  - the current core: x −1292..213, z −1674..92 (unchanged);
  - **the annex:** x **213..470** (just past Lexington Ave), z **−1755..−1506** (mid-block 41st/42nd
    to mid-block 44th/45th). It takes in the terminal (42nd–44th, Vanderbilt x≈219 to Lexington
    x≈447), the Park Ave viaduct around it, Pershing Square (42nd & Park) and the Pan Amity base.
- `bounds.ts` keeps its API. `edgeDistance()` and `inwardDirection()` work on the union, and
  `PLAYABLE` becomes `PLAYABLE_RECTS` plus a bounding `PLAYABLE` for code that only needs a box.
  Boundary layers follow BOUNDARIES.md: the annex's outer edges are mid-block, with Lexington Ave as
  the layer-0 edge.
- **Streams:** sim (lanes inside the union), UI (map extents), narrative (story streets) and
  interiors (index) update after the sprint lands it. These numbers are final unless a merge exposes
  a problem.

## UI ruling: src/camera/ThirdPersonCamera.ts: **YES**
UI writes it as one new file behind OrbitCamera's interface. The engine reviews it at the UI merge and
wires it (about 10 lines in main.ts plus two ButtonActions in Input.ts). The engine keeps ownership of
`src/camera`: later changes go through ENGINE_REQUESTS.

## Requests check, 2026-11-27 08:33
- **UI 6.3, traversal hint `UiHost.traversal?()`: ACCEPTED, game-loop wiring step 6.**
  - Until gameplay binds, it comes from the engine's ledge probe in `PlayerController.tryClimb`, refactored
    into a cached `probeLedge()` that runs once per fixed step while grounded.
    It returns `{ kind: 'climb' | 'vault', x, y, z }` or `null`.
  - Once gameplay's traversal system is bound, `UiHost.traversal` returns gameplay's answer instead. That
    keeps one owner for what jump does.
  - UI 6.1 and 6.2 already shipped at the UI merge: `ThirdPersonCamera`, `lookBehind` and
    `shoulderSwap`.
- **Narrative: systemic chase encounters and new `tv.*` markers: REDIRECTED to gameplay.** This covers
  `enc_purse_snatch`, `enc_platform_dip`, `enc_coop_thief` and the M26 `o8c` tackle finish.
  - Spawning and the route builder belong to gameplay's encounter and traversal code.
  - The engine supplies only the markup the markers sit on: roofs, fire escapes and platforms (interiors
    hookup, after the wiring).
  - Nothing here forces an architecture or scope decision.

## Requests check, 2026-11-27 10:33
- **Audio 13, forward gunfire from gameplay: ACCEPTED, wired together with combat input** (gameplay
  request 3). Combat input isn't in the main game yet; aim, fire and reload come next, after driving.
  - The glue lives in `src/engine/GameplayGlue.ts`, between gameplay's events and audio:
    - `shot`: `audio.gunshot(origin, tierOf(weapon), { indoors })`, plus a `bulletPass` per round;
    - `impact`: `audio.bulletImpact(point, material)`;
    - reload / pump / dry: `audio.gunFoley`;
    - the same shots: `sim.emit({ type: 'gunfire', x, z })`.
  - `indoors` comes from `interiors.inside()`, which is now in the main game. Gameplay owns the
    weapon → tier map: its weapon defs gain an `audioTier` field.
  - No architecture or scope impact.

## Requests check, 2026-11-27 14:33
- **Audio 14 (police dispatch: bind gameplay, use audio's place names): SHIPPED.**
  - Audio branch merged.
  - In main, once gameplay is up: `audio.bindGameplay(gameplay)` and
    `policeSys.placeName = audio.placeName`. `audio.on('dispatch')` becomes UI subtitles on the
    'ambient' channel.
  - The deploy build already renders the fragments (audio 11); speech grows from 31 to 44 MB, fetched
    on demand.

## Engine notice E17 landed (2026-11-27): Grand Central annex, stage 1 (bounds and data)
- **`src/shared/bounds.ts`:**
  - `PLAYABLE_RECTS` = core + `PLAYABLE_ANNEX` (x 213..470, z −1755..−1506).
  - `PLAYABLE` is now the union's **bounding box** (x −1292..470, z −1755..92). It's for extents and grids
    only, **not a containment test**: Murray Hill south of 41st is inside the box but outside the union.
  - Containment: `inPlayable(x, z, margin?)`. `edgeDistance()` and `inwardDirection()` work on the union's
    outline (`PLAYABLE_OUTLINE`); the core/annex seam is not an edge. Tested in tests/bounds.test.ts.
- **`src/shared/geo.ts`:**
  - `REGION_RECTS` = core region + `REGION_ANNEX` (the annex + 200 m: x 413..670, z −1955..−1306).
  - `REGION` is their bounding box; containment is `inModelled()`.
  - 136 chunks (4 new) and 368 new buildings. The 1930 deco tower at Lexington & 42nd is modelled in full
    (the period gate allows it by place).
- **Stable building ids:**
  - New: `data/building_ids.json` is a committed ledger mapping each building's signature to its id.
  - All 5526 existing buildings keep their ids, and new ones append from 5740. Before this, widening the
    area would have renumbered every building and reshuffled every interior seed and saved unit.
  - Every chunk outside the annex is byte-identical.
- **Not yet (honest):**
  - **Terminal and tower are generic massing.** Both render with the procedural office facade. Their hero
    treatment needs narrative's display names first, then gets a hero style and the viaduct and Pershing
    Square dressing.
  - **No annex traffic.** `lanes.bin` is unchanged. Regenerating it adds annex lanes, but sim's headless
    memory/reputation check then fails on every seed tried, so sim regenerates lanes for the union.
  - **Interiors' buildIndex** still tests `PLAYABLE` as a box. It should switch to `inPlayable`.

## Requests check, 2026-12-02 10:33
- **Audio 14, update (dispatch on narrative's 46-line police_radio set): SHIPPED, no engine change.**
  - On-demand speech grows from 44 to 50 MB (about 3,600 fragments). It's fetched on demand, so first load is unaffected.
  - Optional heat event: when gameplay emits `heat {tier}`, GameplayGlue forwards it to `audio.setHeat(tier)`. This lands with the next gameplay merge. Until then, audio reads the tier from `reportFiled.severity`.
- **Also landed since the last check, outside ENGINE_REQUESTS:**
  - Elevators stage 1 (a5378aa). Interiors still need to ship `movers()`.
  - Character weapon and aim API (characters f6cd2ec), queued for the next merge.
  - Audio elevator sounds (audio 0e00dc5).
  - Narrative's E17 display names (sharp-maxwell): Grand Central Terminal, Chrysalis Building, Pershing Square, Pan Amity Building.
- Nothing here forces an architecture or scope decision.

## Requests check, 2026-12-02 22:45 (with the merge batch)
- **Vehicles 13 (post-merge checks):**
  - **KTX2: SHIPPED.** `createVehicleFactory({ quality, renderer })`, and the first car waits on `await vf.ready`.
  - **Wet mask, `setRoadWetness` and `setCabinDaylight(0)`: ACCEPTED, Phase 3c.** These land with HDRI-per-weather and probes, the next engine step. The wet mask comes from the weather's puddle map, which doesn't exist yet.
  - **Night lights:** the clustered-light API (a `LightCandidate` hand-off) is not designed yet. Your `CarLightPool` stays as-is until then.
- **Vehicles 12 (analog pedals): ACCEPTED-PARTIAL.** `Driving` already reads the UI pedals. Adopting `DriverAssist.apply` per fixed step is in the next driving pass.
- **Interiors 13 (light records for PBR/probes): ACCEPTED, Phase 3c probes.**
  - `shade` becomes a spot type in the light importer: 23° full, 45° cut, 3% spill.
  - Please tag the shadowed lights explicitly with `LightOut.shadow?: true`, at most 2 per cell. The engine falls back to the 2 brightest `shade`/`bulb` lights when none are tagged.
  - `BuiltInterior.haze` becomes per-interior height-less fog in the PBR interior path.
- **Interiors 12 (below-grade cut-outs): ACCEPTED, unchanged.** Queued after probes; the `underground` cell flag is accepted as proposed.
- **Audio 17–20 (prewarm, skid surface and gears, driver's seat and pedals, `audio.say` for witness and shop lines): ACCEPTED, next wiring pass.** Audio's second "18" (skid surface) is logged here as **audio 18b**, since 18 is the interior id, which has already SHIPPED.
- **SHIPPED in this batch (from cross-session asks, not ENGINE_REQUESTS):**
  - Gameplay's combat-objective driver: MissionRuntime `combatBegin`, `combatState` and `combatEnd`. The anchor is the objective's place, else the player; protect_down fails the mission.
  - `teach` and `taught` events go to UI `teach`; the objective event carries `hint` and `teach`.
  - Witnesses feed `host.witnesses()`.
  - Touch gets `stealthy`, `crouch` and `crouched`.
  - `wear` calls `setLook` (falling back to `setWardrobe`).
  - Interiors `setWorldState` reads narrative flags and mission states.
  - Sim `setView` was already called every frame (main.ts, before `sim.update`).
- **ACCEPTED, not wired yet:**
  - UI cutscene-set ped clearing: a `host.cutsceneSet({center, radius, corridor})` hook drives a sim ped mask. It hides peds rather than despawning them.
  - Flat art slots (`ny: 1`, `yaw`).
  - The photo objective.
- Nothing here forces an architecture or scope decision.

## Requests check, 2026-12-03 (after the merge batch)
- **Vehicles 14 (TrafficHandoff): ACCEPTED, next wiring pass.** It is merged but not wired into main.ts yet.
  - **Engine side:** filter the renderer's instances, update `handoff.live` with the other cars, and route gameplay's tyre/hit/contact calls to the hand-off.
  - **Sim (has no API for this yet):** please add `sim.resumeVehicle(DemotedVehicle)`, which parks or despawns the agent when `wrecked`, and skip agents where `handoff.isPromoted(id)`. Until then the engine freezes the sim agent's pose while it is promoted and drops the demoted record. Nothing breaks, but a car the player shot won't rejoin traffic.
  - **The 8-car cap is fine.** The box-truck livery gap is noted.
- Nothing here forces an architecture or scope decision.

## Shipped and decided, 2026-12-03 (after the merge batch)
- **Audio 23 (route call-outs): SHIPPED.**
  - `host.commit('audio:route_call', {voice, text, passenger?})` calls `audio.routeCall(voice, text, passenger)`.
  - The passenger defaults to the newest mission companion's cast id (MissionGlue `companion`); without one, audio uses its per-context default voice.
- **Audio 20 (witness lines and shop greetings): SHIPPED.**
  - Witness and herd lines were already spoken, but under the display name, so renders never matched. They now pass the content's speaker id with the exact text. The subtitle still shows the display name.
  - Shop greetings: `host.shop(id)` now fills `keeper` and `greeting` from content/shops.json. When the shop is open, it speaks `audio.say('<shop id>.keeper', greeting)` once per visit (2 min).
- **UI and oversight, cutscene sets hold traffic: SHIPPED.**
  - `host.cutsceneSet` blocks every lane at a ring 4 m outside the set, so cars queue outside.
  - Cars already inside stop where they are and aren't drawn.
  - Sim's public lane blocks, renewed every 1 s with a 2.5 s expiry, so the street reopens within moments of the scene ending.
  - Measured: 0 cars moving or drawn in the set and 11 queued outside, against 3 drawn and one passing through at 4.6 m/s without the hold.
- **Oversight, pickups need world models: SHIPPED.**
  - `src/render/itemModels.ts` gives a real-size model on a contact shadow to every gameplay weapon (rifle and melee included), every vendor good (cart spills) and the postcard. Unknown ids get a paper parcel.
  - `src/engine/GroundItems.ts` draws dropped guns, a dead gunman's unlooted gun beside him (it used to vanish while "Pick up" pointed at it), spills and collectibles.
  - `host.pickups` is wired. Dropped guns now lie on their side; they used to stand on the muzzle.
- **Interiors, phone budget for one resident interior (Low tier): DECIDED.** The street measures 0.92M tris and 258 draws at Low (1.69M / 448 at Medium), at a street corner (headless). Inside, the city still draws behind the windows. An interior on Low gets about a sixth of that:
  - **≤150k triangles visible** (furniture LODs included). The 60k placeholder is safe, and all four heroes pass.
  - **≤80 draw calls.** Merge static dressing by material; instanced props count once.
  - **≤16 MB GPU texture memory**, KTX2 including lightmaps. Lightmaps at most 1024² per cell on Low.
  - **≤4 dynamic lights, 1 shadowed** (2 shadowed from Medium up). All other practicals are baked or emissive-only.
  - These numbers get confirmed or tightened by a phone `?hud=1&bench=1` run inside the Corwin lobby once interiors' PBR path lands.
- **Narrative, 1974 street names: ACCEPTED.** public/data/streets.json carries modern names (Hudson Boulevard East/West, modern tunnel approaches). Please send the rename table (OSM name → 1974 name, or "unnamed"). The engine applies it when it builds streets.json, so the map, route calls and location line all read period names.
  - **SHIPPED (2026-12-03), from docs/narrative/STREET_NAMES_1974.md:**
    - Hudson Boulevard East/West (3 + 3 segments) and West 27th Drive (1) are now unnamed.
    - Lincoln Tunnel Expressway (17) is now Lincoln Tunnel Approach.
    - Galvin Avenue and Tunnel Exit Street are kept, as flagged.
  - The rename happens in tools/pipeline/build.ts (`RENAME_1974`), so corner signs and hydrants follow. Width and grade stay keyed on the OSM name: geometry is unchanged, and segment count and points are identical.
  - Corner signs: two West 27th Drive signs are gone, and 10th Ave & W 27th St gains one. Three hydrants along the former drive are gone, since furniture only lines named streets.
  - The world.json rebuild also picks up narrative's already-merged landmark display names.
  - Guard test: tests/streetNames1974.test.ts. Audio can retire its four modern-name renders.
- **UI, `host.itemThumb(itemId, angle)`: ACCEPTED, next.** It renders the same `itemModel` the street uses, offscreen, as a transparent 512 px webp.
  - **SHIPPED (2026-12-03):** `host.itemThumb(itemId, angle?) → Promise<Blob>` (image/webp, transparent, 512×512), declared optional in src/shared/uiHost.ts. `angle` is the turntable yaw in radians, with 0 = three-quarter from 32° above. Framing fits the projected bounds, so a rifle and an apple both fill the card. Results are cached per id and angle.
  - The vehicles stream's `host.carThumb(model, angle)` is wired at the same time (HANDOFF_WIRING queue).
  - Verified on WebGL2: docs/shots/item-thumbs-webgl2.jpg; 3–10 KB each; about 3 s each under SwiftShader, and a cached call takes 0 ms.
  - Headless WebGPU (SwiftShader Dawn) fails every readback, `mapAsync`: "external Instance reference no longer exists". Vehicles' carThumb fails the same way, so it's the headless instance. A real GPU is unverified here.
  - Same render target and readback as vehicles' thumbnails. UI should keep its fallback art on rejection.
- Nothing here forces an architecture or scope decision.
- **Interiors, SSR on polished floors (High tier): ACCEPTED, look step 5** (windows/SSR/probes, after GI and volumetrics).
  - SSR runs on High and desktop only and is masked to interior pattern 5 (terrazzo/marble), up-facing, with strength × (1 − wear).
  - The pattern-29 pendant glint decal stays as the Low and Medium fallback. The engine hides it where SSR is on.
  - The first test case is the Ashgrove Trust banking hall.
- **Ground height (engine bug, found while checking the pickup markers): FIXED.** `ground(x, z)` was `heightAt + SIDEWALK_H` everywhere, so pickups, gunplay decals and combatant bodies floated 15 cm over every road. The new `surfaceAt(x, z)` is a short ray cast against the static city: the kerb top on a sidewalk, asphalt in the road. Measured gap between items and the visible surface: 0.000 m (was 0.150).
- **Sim (window points, subway trains, coffee van):**
  - **Window points: ACCEPTED, with the facade pass.** `windowsNear(x, z, r)` will return `{x, y, z, yaw, buildingId, floor}` for residential street facades, floors 2–5. It will be deterministic from the same facade grid the shader draws, so a leaning ped lines up with a real window.
  - **Moving subway trains: NOTED.** They get a renderer once there's a platform scene to show them in.
  - **Coffee van: please put the 0.8 m in `PedView.y`.** The crowd and the engine both draw peds at the sim's y, so one source of truth there means the vendor stands in the hatch on every path, including collision and witness eye height.
- **Interiors (surface array, shade lights):**
  - **KTX2 for the shared surface array: ACCEPTED.** tools/textures will encode it as a KTX2 array: UASTC for detail and normal layers, ETC1S for albedo. Phones go back to 512² at roughly 8–10 MB.
  - **Shadowed shade pools: Low promotes 1, Medium and up promote 2.** Agreed.
- **Audio 24 (`audio.setUmbrella`): ACCEPTED, with weather and character props.**
  - It gets called when a ped or the player puts an umbrella up or down (characters' prop state), alongside weather.
  - Audio's batch (shuffle-bag, re-render, realism layer, bank budget) is merged: `npm run audio:test` reports "all audio checks passed".
- **Oversight, crowd height:** the 1.51 m in the smoke was head joint to ankle joints on the player's skinned mesh, not stature. The smoke now reports skinned world bounds, one per character.
  - Player: 1.75 m.
  - Crowd templates, barefoot target statures from characters' appearance model:
    - men: mean 1.784 m (1.689–1.850), from 5 templates;
    - women: mean 1.599 m (1.538–1.664), from 7 templates.
  - Clothed mesh heights: men 1.817 m, women 1.687 m (heels, hair and hats).
  - The distribution is N(1.755, 0.07) for men and N(1.625, 0.065) for women, minus up to 3 cm with age. That is on target.

## Requests check, 2026-12-03 12:33 (with audio 512f158e and interiors 87cb0ed3 merged)
- **Audio 18 (hero interior id for room tones): SHIPPED, with a fix.**
  - The id was already passed. But child rooms built inside a parent hero (the Velvet Moon auditorium, the Corwin basement, the IND platform) reported the parent's id, so their tones never played.
  - Now the `interior.*` cell id is passed when the player stands in one, and the change key includes it, so walking from the lobby into the auditorium switches the tone.
- **Audio 21 (weather, lightning, hydrants): ACCEPTED-PARTIAL.**
  - **Hydrants: SHIPPED.** Gameplay's `geyser` event calls `audio.hydrant(x, z, open)`.
  - **Rain intensity and the lightning flash: ACCEPTED, weather pass.** That's the volumetrics and weather step (look step 4). The world clock has no rain intensity yet. The flash will be a sky and IBL exposure pulse on `audio.on('lightning')`.
- **Audio 22 (tin bird prop): ACCEPTED, next interiors-marker wiring pass.**
  - When interiors' marker "one tin bird still chirping" is placed, call `audio.tinBird('prop.tin_bird', pos)`.
  - Call `stop()` when the tin_birds stranger completes.
- **Audio 24 (umbrella): ACCEPTED** (logged earlier today), with weather and character props.
- Nothing here forces an architecture or scope decision.

## Requests check, 2026-12-03 20:35 (merge batch 5)
- **Vehicles 15 (vehicle reflection environment): SHIPPED** in a096dd36.
  - Startup calls `setVehicleEnvironment(vehicleEnvironmentTexture(renderer))`.
  - Each frame calls `setVehicleEnvironmentIntensity(1 − 0.88 · lightsOn)`, so 1 by day and 0.12 at night.
  - When reflection probes exist, a probe's PMREM goes to `setVehicleEnvironment` (phase 3 look).
- **Audio voice banks (4b3a5071; asked by message): SHIPPED.**
  - `audio.preloadDialogue(ids)` runs as each mission begins, with every `dlg.*` the mission definition names.
  - `preloadBarks(['commuter', 'garment', 'chelsea'])` runs during the title. It's optional until audio f2e41f7f is merged.
- **Gameplay pocketbook (2cb4c6d3) and UI Pocketbook (8dea5b77): SHIPPED.**
  - `storyEvent` fires for missionOpen, missionDone, sideFound and placeFound from the mission runtime.
  - `bindPlaces` uses the mission resolver.
  - `host.notebook(lead)` and `host.missionState(id)` are wired. No toast on 'notebook'.
- No request this round forces an architecture decision or cuts scope.

## Requests check, 2026-12-09 (merge batch 6c: NPC cc75afb4, vehicles 825b2012, interiors a967ac98)
- **Gameplay 24 (skipped time must reach the world clock): SHIPPED.**
  - `bindSkips` (src/engine/Rest.ts) forwards gameplay's `timeAdvanced` to `worldClock` for sleep, wait, mission, cab and gym skips. Hospital and custody stay with `respawnAt`, one owner each. Live play stays the engine's own clock.
  - Beds and waits are now reachable. Interiors' `bed` and `wait` markers within 1.6 m (same floor) show "Sleep" or "Wait" on the use key, which opens UI's SleepMenu.
    - Beds count only in the active lead's home. That's the home interior itself, or its parent build within 4 m of a bed: Teddy's 9F is the `room_9F` cell of the Corwin lobby build.
    - The engine sets `setContext({ atHome })` from this.
  - `host.sleepInfo()` and `act({ kind: 'sleep' | 'wait' })` run gameplay's `canSleep`, `sleep(hour)` and `wait(hours)` under an engine fade.
    - The engine now sets gameplay's `clock.inMission` and `setStory({ inMission })` from the mission runtime, so a job can't be slept through.
  - Verified live:
    - The Corwin lobby sofa shows "Wait", and waiting moves the world clock 20:00 → 22:00.
    - Teddy's bed shows "Sleep" (atHome true). Sleeping to 07:00 takes the world clock from 22:00 on 21 June to 07:00 on 22 June, in step with gameplay's clock.
  - Tests: tests/restAndFollow.test.ts.
- **Escort follow slot (oversight, from gameplay pass 8): SHIPPED.** The companion matches the player's speed plus a catch-up term; before, his walk was capped at 1.6 m/s until he was 6 m behind. His slot re-aims only while the player moves, so a look-around on the spot no longer sends him circling. Tested: he stays within 2.5 m of a player walking at 1.9 m/s and moves less than 0.3 m during a turn on the spot (src/engine/companionFollow.ts).
- **Vehicles 17 (impact severity on the existing `impact` event): ACCEPTED, merged in 825b2012.**
  - A per-vehicle emitter is fine; no global bus is wanted yet.
  - Vehicles keep sampling their own Rapier contacts, and the engine won't forward contact-force events.
  - Camera shake and audio can listen per car through `VehicleFactory` spawns once they want severity.
- **Vehicles 16 (`pickup`, `panel_van` traffic classes): ACCEPTED, as a coordinated contract change.**
  - Adding them to `VEHICLE_CLASSES` breaks two exhaustive maps owned by other streams: `src/sim/traffic.ts` (class dimensions) and `src/vehicles/registry.ts` (`CLASS_MODELS`).
  - Sim and vehicles should each push their entries for the two keys, with sim choosing spawn weights (about 3% and 5% suggested). The engine adds the two classes in the merge that carries both.
- **Interiors (Corwin jamb): merged in a967ac98.** The clerk partition now clears the street doorway.
- Nothing here forces an architecture decision or cuts scope.

## 2026-12-09: narrative sign-slot table (prompt queue)

**Status: ACCEPTED, with one change (no upscaling).** Generation canvases, crops, world sizes and mappings are agreed as proposed. The one change: ship each crop at its **native** resolution. A 2× upscale adds bytes and no detail. The runtime picks the mip it needs by on-screen size, about 512 px per metre at most, the same rule interiors use for `texPx`. KTX2/Basis is used wherever the texture pipeline (tools/textures/ktx2.ts) supports it.

| class | world size (m) | shipped texture (native crop) | mapping |
|---|---|---|---|
| fascia | 6.0×1.0 nominal (width = frontage) | 1536×256 | stretch u to the frontage within ±20%; beyond that, pad with the board's plain end colour |
| blade | 0.6×2.4, both faces | 384×1536 | mirrored on the back face |
| window lettering | 1.5×1.0 on glass | 1536×1024, black → alpha | alpha-keyed decal on the glass |
| awning valance | 4.0×0.8 | 1536×307 (padded to 1536×320) | stretch u to the awning width |
| marquee front | 8.0×2.0 | 1536×384 | the three letter rows are left empty; the renderer sets the letters |
| emblem | 1.2×1.2 | 1024×1024 | — |
| banner / name strip | 8.0×1.0 | 1536×192 | cloth sway in the shader |
| cart side panel | 1.2×0.4 | 1536×512 | pending the cart prop owner's confirmation |
| cart umbrella gore | one gore, tiled ×6 | 1536×768 | tiled around the umbrella; pending owner |
| UI lead portrait | 160×200 CSS px | 1024×1280 → shipped 800×1000 (downscale is fine) | pending UI |

- **Rooftop and crown letters:** extruded geometry, emissive at night, built from docs/narrative/ROOF_LETTERS.md. The 6 retired image prompts stay retired. Carved and metal entrance letters (Empire State, Megapolitan, New Yawk Life, Chrysalis) are geometry too.
- **Architecture/scope:** none. This changes the texture budget only.
- **Housekeeping:** the stale pre-2-Dec names are gone from docs/HANDOFF_ENGINE.md. Narrative's landmarks.json and brands.json are the source of truth.

## 2026-12-10: vehicles 18 (solid street posts), 19 (trimesh crashes)
- **18, SHIPPED (posts), DEFERRED (knock-down).**
  - Every lamp pole is a fixed Rapier cylinder: radius 0.12 m, 8 m tall from the pole base, in the G.WORLD group.
  - `Physics.addPosts(posts)` streams them in 100 m cells with the chunk-collider radius (about 290 near the spawn).
  - Live check: bumper-height rays at the six nearest poles hit at 2.88 m from 3 m out.
  - The player, cars and the camera arm all collide with them now.
  - Knock-down (a dynamic pole above ~12 m/s): yes, vehicles own it. The engine adds `Physics.removePost(x, z)` for the static one when you ask. Hydrants, mailboxes and sign posts come from gameplay's furniture stream; they get the same API in a later pass.
- **19, MERGED** (17a632c8): the velocity-loss fallback for trimesh contacts. Its test passes.

## 2026-12-10: exteriors 1–5 (U3 hero block, lamp field, wet/soot, streamer, boards)
- **1, ACCEPTED (U3, after U1): hero-block hook with per-material buffers.**
  - Where: the chunk worker, in `meshBuilder.buildChunk`, keyed by the global `BuildingRec.id`. Called only when `quality === 'ultra'`; High, Medium and Low never call it.
  - API sketch:
    `heroBlock(rec, ctx: { ox, oz, hf, cond, openings? }) => { shell?: MeshArrays; lod?: MeshArrays; extra?: MeshArrays[]; materials?: Partial<Record<string, MeshArrays>> } | null`
    - null: the stock extrude runs.
    - `shell`: optional; a minimal back and roof shell drawn with FacadeMaterial.
    - `materials`: one buffer per key (brick, stone, terracotta, slate, glass, sash, iron, shopfront…), with position, normal, uv in metres, color (grime or lit flag) and index.
  - Engine draws each key with a node material built from `src/world/exteriors/materials.ts`, one instance per key per session rather than per building. Holes come from `ctx.openings`. Colliders stay the stock footprint.
  - First ids: 3742 (186 Fifth), then 436, 4914–4917, 2814, 2105, 1830, 2790, 1350, as listed in `HERO_BUILDINGS`.
- **2, ACCEPTED (with 1): lamp field.** Engine applies the lamp field inside the hook's materials (emissive = albedo · lamp irradiance, the same term FacadeMaterial uses). Exteriors need nothing on `__T74`. Until the hook lands, the injector's `propMat.emissiveNode` fallback is fine for boards.
- **3, ACCEPTED-PARTIAL.**
  - The wet term and puddle mask on the ground sets: U2, with SSR (plan row 2).
  - World-space soot streaks under sills and cornices in the facade layer: later in U3, in FacadeMaterial and the hero materials. Until then, vertex grime baked by the kit (your fallback) is the plan.
- **4, ACCEPTED (U3): texel-density streamer** for `public/textures/exteriors/`. Rule: 2K within about 10 m, 1K beyond, ≤160 MB GPU, Ultra only. It is the same streamer as the plan section 4 pipeline (residency cap plus LRU). Until then, your fallback (2K albedo, 1K normal/ORM, board injector only) stands.
- **5, ANSWERED.** No container here has a real GPU; headless WebGPU on SwiftShader renders near-black at every tier, so the engine can't provide a GPU runner.
  - For boards (look): WebGL2 with `?quality=ultra&ultrapost=1` is the accepted proxy. It builds the same Ultra graph (TRAA, GTAO, 4×4096 cascades).
  - For numbers: the user's desktop via `?bench=1`, or the short `?bench=ultra`, which shows a results panel with a Copy button.
- **Architecture/scope:** none forced. Item 5 is a standing limit on verification: real-GPU frame times exist only from the user's machine. Oversight has already routed that through the bench overlay.

## 2026-12-10: interiors 9 (props lit by the irradiance volume)
Engine side done in `src/render/irradianceVolume.ts`, against your `CellOut.irradiance` from ed153bb8. The wiring in `runtime/models.ts` is yours: one call per cell.
- **`lightPropsByVolume(cellMesh, vol)`**, called after `placeModels` resolves. Every lit (standard / standard-node) material under the cell mesh becomes a volume-lit copy, one copy per source material per cell. Textures and geometry stay shared, and your baked MeshBasic materials are untouched. It returns a disposer for the copies and the 3D texture; call it on unload. Then drop `cellLights` / `setDayLights` for those cells.
  - Frame: defaults to `cellMesh.parent` (the interior group), so the volume's local coordinates line up as long as cell meshes keep an identity local transform.
  - Look: defaults to `cellMesh.userData.interior`, so `dayLampLook` (lampDay, winTint, dayAmb), power, brownout flicker and the window colour all follow with no extra plumbing.
- **Lighting model.** The volume value at the fragment is treated as a uniform environment of radiance L = lamp × tint × power × flicker + window × A + ambient, the same expression your walls shade with. Diffuse gets E = πL through three's IBL path, so a white prop reads exactly as bright as a white wall baked at that point. Specular reflects L, so metals and lacquer take the room's colour.
  - Removed for these props: the city sun, the hemisphere fill, the lamp field and the sky environment.
  - Kept: aoMap and Ultra GTAO.
- **Variant cells.** `cellVolume(cells, i)` returns the `variant.of` parent's volume. Points outside the box clamp to its faces (texture clamp; probe centres sit on texel centres).
- **All tiers.** Half-float RGBA 3D texture, trilinear. At the 65,536-probe cap a cell costs 512 KB of GPU memory.
- **Checked.**
  - `tests/irradianceVolume.test.ts` (5 tests): layout, trilinear, clamp, texel centres, half-float round trip, variant fallback.
  - `tools/dev/volumeLit.html`, headless WebGL: a white sphere in a lamp-only region reads exactly the volume's (0.40, 0.25, 0.10); in a window region it reads 0.6 × 0.5. Lamps off → 0. A strong sun and hemi on or off change nothing.
  - Not checked yet: an in-game interior. That waits on your swap in `models.ts`, and the before/after boards are yours to judge (the "pasted in" Dukes' garage shot).

## 2026-12-10: interiors, the light-shaft primitive (Grand Central beams)
`src/render/lightShaft.ts`: `lightShaft({from, dir, length, r0, r1 | box: {w, h, spread?, across?}, color, density, sunGated?, gate?})` returns `{mesh, setGate, dispose}`. Add `mesh` under your interior group (world or group-local coordinates, whichever space the spec is in).
- **Box beams** (windows) are analytic. The shader takes the exact length of the view ray inside the beam (a slab test in the beam's frame) and draws back faces only, so edges thin out to nothing, there are no prism creases, and the camera can stand inside a beam.
- **Round beams** (lamp cones) use the chord estimate.
- `density` is brightness per metre crossed, at the opening: 0.03–0.06 reads well. It fades in over the first 6 % of the length and falls off toward the far end. Slow dust is drifted from world position, with no hash noise.
- **Gating.** `sunGated` starts at 0. Drive it with `setGate(v)` or `gate: () => v` (your window's direct-sun factor). At 0 the mesh hides itself and costs nothing.
- **Cost.** One additive draw per shaft, all tiers, no depth texture. It does not yet stop at geometry inside the beam (a pillar in a Grand Central beam won't cut it); that needs the depth texture, which comes with the U1 froxel/volumetric item.
- **Board:** `shots/engine/light_shaft_box_and_cone_check.jpg` (`tools/dev/lightShaft.html`, headless WebGL; `?gate=0` hides the window beam). Tests: `tests/lightShaft.test.ts`.

## 2026-12-10 (10:40): vehicles 20 and 21
- **20 (vehicles warm-up provider): SHIPPED.** The registration line has been in `main.ts` since e2f369a4. The new text describes the warm-room free-after-pin from vehicles 3e3c5303 / 389db081, merged in 613e51ce (oversight 9.3). No engine change needed. The warm passes are now sliced at about 12 ms per frame (439b3bfb), and the provider's dispose still runs after the final all-class frame, so the pin still covers every frame the pass drew.
- **21 (instanced LOD1 for nearby parked/traffic cars): ACCEPTED, after U1** (unchanged). Target: after U1's drop 1 board. API sketch: vehicles supplies `instancedLod1Material(model)` with per-instance paint (vec3) and damage tier (uint). The engine owns one `InstancedMesh` per model in the hero ring's LOD1 band and the per-frame instance writes, with the same culling as the traffic renderer.

## 2026-12-10 (14:00): vehicles 22 (updated text)

- **22 (vf.prepare): SHIPPED** at 8067ff0a (`Driving.prepareNext`, sharing `spawnPlan` with `tryEnter`).
- **The 271 ms RTT quad on the carjack frame** is believed to be swiftshader's deferred first rasterization, not a post-graph rebuild. Nothing in the engine changes state on that frame. PERF is checking it on a hardware GPU.
- If the stall reproduces there, the fix is engine-side: `render/warmup.ts` will draw warm and staged objects a few pixels in front of the camera for one frame. Today the warm group sits 400 m below the camera (main.ts), so it never rasterizes. Vehicles will get a hook to use it for staging.

## 2026-12-10 (14:35): vehicles 23

- **23 (parked cars at LOD0, `pr.lod0Near`): ACCEPTED, held until 9.3 ships.** PERF is gating a1cffb30 and the candidate won't move under them.
  - Promotion frames of 265–344 ms on visible play frames are the kind of hitch 9.3 is closing.
  - Target phase: 9.4. Merge the branch head with `lod0Near = 0`. Enable it per tier (Low 3, Medium 4, High 8) only once both hold:
    1. PERF's walk and drive runs with it on show no promotion hitch over the walk budget.
    2. The first promotions no longer land on visible frames. Either one merged static car per parked model is built behind the arrival veil (the warm pass now only runs behind the title or veil, e6d157a4), or the node build is sliced.
  - Vehicles also needs to honour `ctx.signal` in its warm provider (d4df692f).

## 2026-12-10 (15:40): 9.3 checks, 9.4 hooks, merges

- **NaN computeBoundingBox (gameplay fh17/fh18): NOT REPRODUCED** on the 9.3 candidates ea506fa5 or 09932958 (new game → skip → in play; zero page or console errors). Gameplay's probe saw it once, transiently, on c9756321, with no NaN geometry under `scene` afterwards. Gameplay is widening its probe.
- **09932958 as 9.3: safe as-is.** The exteriors code it merges is not imported at runtime, so the Flatiron exterior waits for 9.4's hook.
- **Exteriors hero-block hook: SHIPPED** (9bc69f4a). `world.heroes.heroIds` and `onHeroesChanged`; `?heroes=0` turns it off. The board for all tiers is in `shots/engine/heroes_<board>.jpg` (tools/dev/heroCheck.ts).
- **U1 benchmark hook: SHIPPED** (9bc69f4a). `host.benchmark.start(sel?)` and `.state()` → BenchView.
- **High sun-disc glare: SHIPPED** (9bc69f4a). Overcast dims sun and bounce, lifts the hemisphere, and hides the sky and HDRI sun disc. It eases over 3 s.
- **Door steer on "Go in": SHIPPED** (4cec21ac + 9bc69f4a). `bindDoors.open(id)` → `interiors.openDoor` → `PlayerController.guideTo` through the opening. The stick takes over at once; a shut door ends the walk within 0.8 s.
- **Merged:** characters e0004ccc (knot, collar points), vehicles 50c63106 (parked LOD0 staging).
- **Vehicles `precompile(object)` hook:** next.

## 2026-12-16: vegetation 1–2, vehicles 23(b), 9.3.1

- **Vegetation 1: tree-renderer hook in Parks. SHIPPED** (3d53dc41, plus a fix in this commit). `Parks.load` imports `src/vegetation/TreeField.ts` optionally, through `import.meta.glob`, so there's no build error before it merges. `?veg=0` keeps the blob trees.
  - **API:** `new TreeField(quality, data.trees, { time, wind })` → `await tf.load(base, renderer)` → `root.add(tf.root)`. `Parks.update` calls `tf.update(dt, camPos, camera)`, and `parks.stats.veg` = `tf.stats`.
  - **Fix:** this commit now passes the renderer to `load`, which the 62ad19f4 signature needs.
  - **Blob trunks and canopies:** these are still built as the fallback. Skipping them when TreeField succeeds lands with the vegetation merge, after the board check.
- **Vegetation 1 (optional pin-oak kind 3 in the pipeline): ACCEPTED**, target the vegetation merge. `build.ts` will give kind 3 to about 20% of the non-plane street trees, chosen by a hash on position so it's stable across rebuilds. Field 5 is unchanged.
- **Vegetation 2: ART_SOURCES rows. SHIPPED** (this commit). There's a new `docs/ART_SOURCES.md` § Vegetation with the eight ambientCG sets (all CC0) and the edits made to them.
- **Vehicles 23(b): `precompile(object)` hook. SHIPPED** (faab24b7 + a9c24245). `PostFX.compileForFrame` runs `compileAsync` in the scene pass's own target, MRT and context. The object is forced visible during the gather, then restored. It's wired as `pr.precompile`.
  - **Still waiting:** `lod0Near` per tier waits for PERF's walk and drive runs, as the request asks.
- **9.3.1 head: d1afd3c7** (09932958 + warm resume and held pass + vehicles 9adfd983 index.ts). Merged here as 1e684c8f.
  - **Warm pass:** providers that hit the cap re-warm behind the next veil. A pass that is held in play finishes in idle slices. Slice cost is measured relative to the render baseline.
- **Flags for the user:** none. Neither request forces an architectural decision or cuts scope.

## 2026-12-16 (12:40): exteriors 6, vehicles 24; 9.3.2 head

- **Exteriors 6: 200 Fifth part 4915 extruded from the ground. ACCEPTED**, target 9.4 (data rebuild).
  - **Specific fix:** 4915 (chunk -1_-1) gets `minHeight` 61, the roof of 4914, so its walls start at the host's roof. That removes the windowed wall inside the Toy Center lobby.
  - **General rule, in `tools/pipeline/build.ts`, after "No floating parts":** a ground-based part (`minHeight 0`) is lifted to a sibling's roof when ≥90% of its footprint lies inside that sibling and it rises less than 10 m above that sibling's roof. The 10 m limit keeps real towers that rise from inside a podium on the ground.
  - The data-build stats get `seatedParts`, and the log lists each lifted part so the ids can be reviewed. Building ids stay stable through `data/building_ids.json`.
  - **Interiors:** `doorsForChunk` already skips parts with `minHeight > 0.01`, so a lifted part loses its street doors. That's the point of the fix.
- **Vehicles 24: prepare the two nearest cars within 8 m. ACCEPTED**, target 9.4. It ships together with vehicles 954b645c and 0068167e. It is kept out of 9.3.2, per oversight.
  - **API:** `Driving.candidates(r, n)`, nearest first. `candidate()` = `candidates(ENTER_R, 1)[0]`, and ENTER_R stays 3.2 m. `prepareNext` refreshes every 0.25 s and prepares the first two of `candidates(PREP_R = 8, 3)`, without `own`.
  - **Trade-off answer:** a car is prepared only when the player is heading toward it (velocity · direction > 0.5) or has stopped within PREP_R. Walking past a row of parked cars therefore doesn't stage them. PERF's walk and drive runs decide whether to keep that gate.
- **9.3.2 head: 3a883d02.** It is bd67d674 plus vehicles' self-contained commit (worker-built prepare assets and the staged hero swap, with assetKey/hasAsset inlined). Merged here as a97ee7d9.
- **Flags for the user:** none. Neither request forces an architectural decision or cuts scope.

## 2026-12-16 (13:00): exteriors 7 (street prop kits, BMT stair wells); interiors art cards

- **Exteriors 7(a): instance the exteriors prop kits in StreetFurniture. ACCEPTED**, target 9.4. It goes in after exteriors' props.ts merges.
  - **API:** `StreetFurniture` builds `PROP_BUILDERS[type](kit, lod, seed)` once per type and LOD, then draws one `InstancedMesh` per (type, LOD, material). LOD is picked per instance from camera distance, through the existing `count` and compaction pass.
  - **Variation:** seed variation is a small set: 4 seeds per type, picked by hash of the item index, so the draw count stays bounded.
  - **Materials:** the new `paint` material and the `propsigns` atlas join the shared world materials. They're registered in the warm set, so the first sight of a hydrant doesn't build a program.
  - **Unchanged:** the broken-item handling (`propBroken: furn.<type>.<i>`) and the colliders stay as they are.
  - **Fallback:** if a builder is missing, that type falls back to the current primitive merge.
- **Exteriors 7(b): 1.7 × 4.6 m sidewalk holes at the three 23rd St BMT stairs (`SLICE_SUBWAYS`). ACCEPTED**, target 9.4.
  - **Ground mesh:** it's cut in the ground build, as a rect hole in the sidewalk polygon before triangulation, and the hole's walls are left to exteriors' stair well.
  - **Collision:** the sidewalk collider gets the same hole, with a trigger volume for the descent. Until the subway interior links up, the well has a floor collider 3 m down, so the player can't fall through.
- **Interiors: text and paper art slots blank in game. REDIRECTED to interiors.** The engine has no art-slot renderer: `Interiors.artSlots()` has no caller outside `src/interiors`.
  - Wire `slatCardTexture` / `artCardTexture` in the Interiors runtime. Hang the meshes under the live interior's group, inside `it.object` (main.ts adds it to the scene).
  - The engine only asks two things: register the card material in `warmProvider`, and dispose the textures when an interior unloads.
- **Flags for the user:** none.

## 2026-12-16 (16:40): requests check, exteriors 7(a) shipped, 9.4 merges

- **Requests check:** no new requests since 12:40. The only change is exteriors 7 (d2f5cb09), which was decided at 13:00.
- **Exteriors 7(a): prop kits in StreetFurniture. SHIPPED** (a4131d7c).
  - **API:** `StreetFurniture.useKits({ lod, material, materialWith })`. ExteriorHeroes is passed as that interface.
  - **Instancing:** one InstancedMesh per (type, kit LOD, seed, material). The near band is 35 m: High/Ultra use LOD 0 near and LOD 1 beyond, Medium 1 and 2, Low 2 only. The meter has seeds 0–3, chosen by item hash; seed 0 is the VIOLATION dial.
  - **Measured:** Low 19 draws and 1327 tris per set; High 43 draws and 3945 tris.
  - **Call box:** its globe has a per-instance `flash` attribute (`materialWith('globe', instancedBufferAttribute(flash))`). Gameplay's `witness {kind:'calling', via:'callbox', id, duration}` makes it blink about 1.5 Hz for the call.
  - **BMT entrances:** the SLICE_SUBWAYS entrances are drawn as `subway` items and are pedestrian obstacles (3 × r 1.0 along each well).
  - **Loading:** a type switches over only once all its materials have resolved. `?propkits=0` keeps the primitives. Warm provider: `propkits`.
  - **Shots:** shots/engine/propkits_subway_{low,high}.jpg.
- **Exteriors 7(b): sidewalk holes. ACCEPTED, next.** The rects come from exteriors (1.7 × 4.6 m centred on SLICE_SUBWAYS, top at local +z).
- **9.4 merges:**
  - vehicles 83cd1654 and 2e69ceaf;
  - sim ee4a8492, with occupants now fed to the crowd ahead of street peds and the pool at +4;
  - interiors 5c8122bc;
  - characters f6f31159;
  - exteriors e95c0078.
- **NaN bounds re-check on the merged head:** Medium 0. On Low, 18 crowd meshes have freed arrays and no stored bounds. They're never culled, so rendering is fine; this has been reported to characters.
- **Flags for the user:** none.

## 2026-12-16 (18:32): requests check, role-car placement, mission starts, 7(b) shipped

- **Requests check:** three new sections: audio 25, vegetation 3 and vehicles 26.
- **Audio 25: preload the route voice when a fare boards. SHIPPED** (UI b131b673 glue, merged at f07659dd).
  - main.ts calls `audio.preloadRoute(voice, passengerCastId)` when a fare boards and when the route voice changes, with the same voice and cast that `routeCall` gets.
- **Vegetation 3: park furniture from exteriors' kit. ACCEPTED**, target 9.5, together with the vegetation merge (which waits on PERF's numbers).
  - **(a)** `Parks.load` skips `buildBenches`, `buildLamps` and `buildRails` when `trees?.dressesPark` is true. Parks keeps them as the fallback.
  - **(b)** Park lamps go into the lamp field and the LampSpots registry as warm incandescent, from `trees.parkLamps: {x, y, z}[]`. TreeField hands the list over, so placement stays vegetation's.
- **Vehicles 26: kerb placement for long vehicles. ACCEPTED-PARTIAL, shipped** (4f5e17a1).
  - **Placement:** `Driving.placeRole` asks the sim's parked slots round the target itself, rather than the player-near list. It searches 60 m, then 150 m, then 300 m.
  - **Long models:** a model with `MODEL_BY_ID` L > 6 takes a run of consecutive occupied slots on one lane and kerb whose span covers L + 1 m. All those slots go into `takenParked`, and the vehicle is centred on the run and yawed along it.
  - **Kerb clearance:** a ray pushes the body off the kerb face to W/2 + 0.25 m.
  - **Never null:** if no slot is free, the vehicle goes to a junction arm 18 m out at the kerb, then to the point itself, with a console.warn each time. Oversight's rule is that a mission-critical role must never be null, so this replaces "return null".
  - **Not done:** the bus-stop preference. The sim exposes no bus-stop kerb query yet. If you want it, sim can add `busStopsNear(x, z, r)`.
  - **Shot:** a CT-40 at Madison Sq at 21:00 sits along the kerb in the roadway.
- **Engine bugs from gameplay fh23/dr4. FIXED** (4f5e17a1).
  - **enter_interior:** starts and objectives pass when the player is in any of the refs (marker, at, to). Night Desk can now begin in the Corwin lobby.
  - **Talk-start giver:** a talk start's giver stays until the first non-dialogue objective, so Delroy is there for "Talk to Delroy".
- **Exteriors 7(b): SHIPPED** (8f7f54be).
  - **Ground:** the three wells are cut from every ground kind.
  - **Colliders:** the ramp, landing, walls and end follow the agreed contract, and `setSubwayCut(true)` removes the stand-in plate.
  - **Player controller:** the grounded down-velocity went from −1.5 to −0.3 m/s, because −1.5 cancelled a walk up the 36° ramp.
  - **Walk test:** descent, walls and the climb back out all pass.
- **9.4 merges:**
  - vehicles 5f117c847 (headlight P1 fix 2589d1233, bus weathering set, box-truck livery);
  - interiors 12027945;
  - UI cfa47443;
  - sim 7b65035a.
- **Flags for the user:** none.

## 2026-12-17 — exteriors 8 and 9

- **Exteriors 8: Storefronts signs on hero fronts in `heroSignSlots`. ACCEPTED**, target 9.5 (after the P0 link fix and the post-gate merge).
  - Inside a hero footprint, `Storefronts` asks `heroSignSlots(spec, oy)` for the bay slots instead of the generic street-front plan. Each board sits at the slot centre with the slot yaw.
  - Text fits the slot: the font size is chosen so the measured text width ≤ 0.92 × `width`, and the board width = `width`. Bays that already carry an exteriors fascia skip the engine sign.
  - API sketch: `storefronts.useHeroSlots((heroId) => heroSignSlots(spec, oy) | null)`. No change needed on exteriors' side.
- **Exteriors 9: rooftop clutter from `roofset`. ACCEPTED-PARTIAL**, target 9.5, measured against the 15× budget first.
  - Far ring (beyond the near chunks): `roofset` at Low (about 250 tris a roof) replaces the box bulkhead and cylinder tower, merged to one 'roofkit' draw per chunk.
  - Near the heroes: High only if the chunk's triangle budget holds with it (A/B with PERF). Otherwise Low everywhere.
  - Not taken: per-part instancing through PROP_BUILDERS (the merge is cheaper in draws).
- **Flags for the user:** none. Neither request is an architecture change or a scope cut.

## 2026-12-17 (b) — exteriors 10

- **Exteriors 10: photo mode below the terrain. SHIPPED** (this commit).
  - `?camfree=1` turns off FlyCamera's `heightAt + 0.4` clamp, so a `?cam=` at the BMT landing (y ≈ −1.06) stays in the well for board 6c.
  - Not taken: clamping to collision geometry in photo mode. The flag is enough for boards, and gameplay cameras are unaffected.
- **Flags for the user:** none.

## 2026-12-17 (c) — exteriors 8 shipped

- **Exteriors 8: storefront signs in `heroSignSlots`. SHIPPED** (996cfd69).
  - Inside a hero footprint, each planned board moves to the nearest free bay slot on a face looking the same way (within 8 m) and takes the slot's clear width. Text fits the board as before (Storefronts letterboxes the atlas cell).
  - A sign with no free slot in reach is dropped, never left across a pier. On the current index: 40 seated, 0 dropped (wu186 3, flatiron 11, f200 13, b1107 12, w23_669 1).
  - Test `tests/heroSigns.test.ts`: every seated board's two ends lie between one pair of piers. It fails on the old plan (HERMAN'S COCKTAILS across a wu186 pier).
  - `?herosigns=0` keeps the generic plan for A/B.
  - Bays with exteriors' painted fascia are not skipped yet. If a board doubles a fascia, tell me which bays and I'll add a skip list.
- **Flags for the user:** none.

## 2026-12-17 (d) — exteriors 11 (lamp light on heroes)
- **11(a) SHIPPED** (c40e6139; exteriors wired it in 59f2a078). `ExtCtx.lampAt(normal) => lampIrradiance(normal) / π`; hero materials pass their own normal. Exteriors' A/B at High 20:50, Ultra 20:50 and Ultra 23:00 showed no visible change (mean luma 42.43 vs 42.43). In r187, `normalWorld` inside a fragment build is already the material's perturbed normal, so the shared lampE was effectively normal-mapped already. The real gap is that cobra-head D(θ)·A(φ) puts little light on walls above about 4 m. lampAt plus AO stays (no cost where light lands).
- **11(b) ACCEPTED**, phase 9.5 (after the 9.4 link fix). At High and Ultra, the 1–2 nearest `lampSpots` SpotLights cast shadows onto hero meshes (cached map, re-rendered only when the lamp set or the hero LOD changes); `?lampshadow=0` turns it off. PERF A/B before default-on. Sketch: `lampSpots.setShadowCasters(heroRoots, { maxLamps: 2, mapSize: 512 })`.
- No architecture change or scope cut; nothing to raise with the user.

## 2026-12-23 — audio 26, 27 and 28

- **Audio 26: camera click and landlords. ACCEPTED**, with the story step after 9.4.
  - Landlords: gameplay's `bark` with `bark: 'landlord'` goes to `audio.say(e.speaker, e.text, <listener position>, { subtitle: false })`.
  - Rita's 35 mm: engine forwards the click when gameplay or the cutscene says a picture was taken; it needs an event with the place (`{ kind: 'photo', camera: 'slr' | 'instant', at }`) in M05, M08 and M13. Gameplay and narrative: please confirm which event carries it.
- **Audio 27: update every frame. SHIPPED** already: main.ts calls `audioGlue.update` on every live frame (guarded, so a fault elsewhere doesn't skip it). New modes go through the same loop.
- **Audio 28: listener under an awning. ACCEPTED**, target the weather step (with `followWeather` from claude/weather-74).
  - API as asked: 4 Hz, only in rain, outdoors and on foot: `audio.setCover(hit === null ? 0 : 1, kind)` with the upward ray from the camera, 9 m, ignoring the player. `kind` by height: under 4 m canvas, above it solid.
  - Checked in the code: the generated storefront awnings are part of the chunk `props` mesh, which is in the static colliders with the walls, so the ray should hit them.
  - Limit: awnings on exteriors' hero buildings (186 Fifth and its neighbors) have no collider of their own yet. Engine adds a thin box per hero awning in the same step; until then those give no cover sound.
- **Flags for the user:** none. No architecture change and no scope cut.

## 2026-12-24 — audio 29

- **Audio 29: steam vents and crowd umbrellas. ACCEPTED**, target the weather step, together with audio 28.
  - Steam: `audio.setSteamVents(STEAM_VENTS, steamAmount)` goes in right after `audio.load()` resolves, next to `followWeather`, when claude/weather-74 is merged.
  - Umbrellas: engine wires `audio.umbrella(open, [x, y, z])` for walkers within 15 m and `audio.setUmbrella(open)` for the player once characters and the crowd have umbrellas. Nothing in the engine opens one today, so this half waits for them.
- **Flags for the user:** none. No architecture change and no scope cut.

## 2026-12-24 (b) — audio 30 and 31

- **Audio 30: more from the player's car. ACCEPTED-PARTIAL**, target the step after the look block.
  - `brake` and `indicator` come from Driving's own input and `setLights` state: `brake: () => driving.car ? pedal : 0`, `indicator: () => -1 | 0 | 1`.
  - `surface`: `'wet'` from the weather step's road wetness and `'steel'` on the plates streets places; otherwise `'asphalt'`. Cobble waits until the streets chat has data for it.
- **Audio 31: doors. REDIRECTED** to interiors for the calls (`Interiors.update` is theirs): `onDoor?(state, [x, y, z], { material, old, bell })`. Engine passes it to `audio.door` in main.ts, and adds the car door on `tryEnter`, `tryExit`, `ride` and `getOut`.
- **Flags for the user:** none. No architecture change and no scope cut.

## 2026-12-24 (c) — audio 32 and 33

- **Audio 30, car doors: SHIPPED by audio.** `attachAudio` hears every door that swings (claude/audio-hooks-74), so engine adds no calls of its own for them.
- **Audio 32: road surface and manhole covers. ACCEPTED**, in the same step as claude/streets-74. In `src/engine/AudioGlue.ts`, once `audio.load()` has resolved: `loadRoadNoise(...).then(() => audio.setRoadBlocks(blockShowing))` and `audio.setManholes(coversNear)`. This replaces the "cobble waits" of audio 30.
- **Audio 33: pigeons and umbrellas. REDIRECTED.** Umbrellas to the crowd chat, which now draws them: it exposes the open ones as `umbrellasNear(x, z, r)` and engine passes that to `audio.followUmbrellas`. Pigeons to whoever draws them; engine passes on `audio.flock` once a flock exists.
- **Flags for the user:** none. No architecture change and no scope cut.

## 2026-12-24 (d) — audio 34, and what audio changed in 30 to 33

- **Audio 30, cars: SHIPPED by audio.** Nothing to call; `attachAudio` passes `doorOpen` (claude/audio-hooks-74). It comes in with that branch.
- **Audio 34: theatre fronts and the flower market. ACCEPTED**, in the same step as audio 32, once the fronts of 42nd Street and claude/streets-74 are in. In `src/engine/AudioGlue.ts`, after `audio.load()` has resolved: `audio.setMarquees(fronts, lit)` from the list the light bake uses, and `audio.setMarket({ rows, open: marketOpen })`. `lit` also asks the power (`power.level(x, z)`), so a marquee falls silent in a blackout.
- **Flags for the user:** none. No architecture change and no scope cut.

## 2026-12-25

| Request | Status | Phase | How |
|---|---|---|---|
| audio 35a, `audio.card(true/false)` round New Game's card | ACCEPTED | with audio's branch, in integration | called in the click itself (audio, 25 Dec, later), not on the next picture; lifted (UI's `veil`), the first picture or a skip lifts it. Needs UI's yes, their file |
| audio 35b, `audio.womanOf = (id) => crowd.isWoman(id)` | ACCEPTED | same step | one line in main.ts next to the crowd's creation; needs crowd 49184011. `null` (not drawn) means unknown: audio picks |
| sim 53f672058: `setLoadingBays`, `setScenes`, `sceneState`, `sceneReady` | ACCEPTED | story step, in integration | wired in main.ts once their lanes for Madison Square are up; scene state on day change and mission start/end |
| exteriors, 25 Dec: outlines and heights by message | SHIPPED, 9.4.7 | | `tools/pipeline/massing/asked.json`; waiting: 416, 3845, 3846, 61, 2598, 4188, 4189 |

