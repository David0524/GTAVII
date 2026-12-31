# SIM_PROGRESS: ambient traffic and pedestrian simulation

Source of truth for the sim workstream (brief: `docs/briefs/SIM_BRIEF.md`). Read it first; update it last.


## Nobody stands waiting for the other (31 Dec)

Three ways two parties could stand nose to nose for a minute, all found by seeds 23 and 99:

- **A radio car going the wrong way round a queue** came back into line before it had passed the first car at the light, and each waited for the other. It now comes back past the stop line. Flatiron, seed 23: first unit after 32 s instead of 105 s.
- **People on a crosswalk in front of a car leaning on its horn** ran for the farther end, across its bumper, and stood there against it. They now leave by the near side. The fleeing car stood still up to 59 s on seed 99 and 46 s on seed 64; now 4.5 and 2.9 s.
- **A walker behind someone planted on the sidewalk next to a mailbox**: the way round the one led back to the other, and he walked on the spot. If the first side is taken he goes by the other. Held 3.8 s instead of 8.7 on seed 99.

Against GTA V, VI and RDR2: in GTA V drivers and walkers do lock up like this and are quietly removed out of sight; here they have to solve it, because the player may be watching.

## Feet at the curb, and rooms before the street (31 Dec)

- People stepped down to the roadway a fixed 0.9 m from a crosswalk's end, while the drawn curb stands about 2 m in, so for a step they stood sunk in the sidewalk. `lanes.bin` now holds the drawn curb for each end of all 611 crosswalks, every 10 cm across, and people step where it is. tests/curbStep.test.ts walks all 1,222 ends in 5 cm steps at nine places across: none off the ground (before: all 1,222 somewhere across their width). Within 7 cm of the curb line itself the test does not judge.
- Rooms that are ready before the street sim is are kept and filled once it is (tests/interiorsEarly.test.ts, page and worker).
- Evenings: people per 30 m at 21:30 on Broadway between W 28th and W 31st 4 to 8 (three seeds; was 1), Herald's W 34th 7 to 11 (was 7). Trucks on the move after 19:00: 3 of some 400 vehicles at 20:00, none at 21:30, so nothing to change.
- The called cab that never came to Madison Square stood four minutes behind a driver turning left from Fifth onto W 23rd. That turn ends on a 3 m stub before Broadway's light, which is never green at the same time, so whoever wanted it blocked the lane for good. Turns like that are closed now (one on the map), and the two lights at Park Avenue and E 42nd, 8.2 m apart, are timed together (they let one car through a green). tests/stubs.test.ts, tests/cabLive.test.ts: the cab is there after 17 s.
- vs GTA V / VI / RDR2: there feet are placed on the curb by leg IK, so the leg bends for the step. Ours now change height at the right place, but still in one go; the bend is movement's.

## The police come (25 Dec)

Playtest B26: reported and described on the radio, he stood still for an hour of the clock and nobody came. Reproduced without a browser with gameplay's own police on the real streets (`tools/gameplay/policeChain.ts`, in `docs/patches/police_chain.patch`): at 4 of 6 places he was never taken. What was wrong, and what is so now:

- Nobody got out of a radio car. It "walked up" to a man by driving past him and round the block. Now it pulls in and its officer gets out (`officerOut(carId, x, z)` gives his id; event `carDoor`), and he does the looking and the arresting. Called off (`policeLeave(id)`) he walks back, gets in and the car drives away; it is taken off the street only out of sight.
- `setPoliceGoal(id, {kind: 'stand', x, z})`: an officer stands and faces a man. Before, he spotted him and looked away again.
- `police` also lists the officers of the sim's own street (mode `idle`, id = ped id), with `arrived` and `done`; a goal takes one on, `policeLeave` gives him back.
- A radio car keeps to the side of its next turn. One lane out, it missed W 37th and drove 2 km round. If it is past the turn, or creeping behind trucks for 25 s, the officer goes the rest on foot.
- **Anyone** sent to a place on their own block (`setGoal goto`) walked to the corner first and came back, up to 250 m; now straight there. Witnesses on their way to a phone or a call box were slowed by this too.
- In gameplay's files, as a patch for them: no case is closed while officers are on their way or walking up to him; the street's own cops become units within 45 m of him; a blow within 8 m of an officer is noticed whichever way he looks.

Measured with the patch: taken in every place on seeds 1974, 7, 23 (six places each and a blow behind an officer's back). `tools/sim/police.ts` tests the sim's own part and passes on seeds 1974, 7, 23, 5, 11, 3. Car chases in gameplay's bench get away 1 of 4 times, as on their build before. Not covered: a lobby, and the browser.

Also in this push: a man stopped in the road 5 cm outside the distance at which he would have walked round a double-parked truck, and held up W 37th for minutes; people crossing between queued cars now go along to the bumper and through. A walker nose to nose with a garment rack steps round its end.

**vs GTA V / VI / RDR2.** GTA V's police arrive within seconds, out of nowhere, and get out of every car; ours are slower and come from somewhere, which is right for 1974, and they now walk back to their car and leave, which GTA V's do not. We still have one officer to a car where the city had two, no foot search in pairs, and he walks through a room only as gameplay moves him.

## Status
| Scope item | State |
|---|---|
| 1. Lane graph build step (`npm run data:lanes` → `public/data/lanes.bin`) | **Done** |
| 2. Traffic: lanes, 1974 one-ways, signals + green wave, no right on red, IDM, lane changes, gap acceptance, ped yielding, period behaviour, spawn ring, density hooks | **Done** (first pass; see critique) |
| 3. Pedestrians: walk graph, local avoidance, crosswalks, jaywalking, loiter spots, subway entrances, flee/cower | **Done** (first pass) |
| 4. Archetype runtime for `content/npc_archetypes/*.json` + 10 neutral built-ins | **Done**; `npm run sim:validate` checks content |
| 5. External actors (player on foot/driving, scripted vehicles) | **Done**: brake, honk, swerve-by-lane-change, dodge, flee, collision/nearMiss events |
| Integration contract (`src/sim/index.ts`) | **Done** on the engine's shared contracts: `vehicles: TrafficVehicleView[]` (vclass, variant, lights) from `src/shared/traffic.ts`, `peds: PedView[]`, y from `src/shared/terrain.ts` `heightAt` (+ `CURB_HEIGHT` on sidewalks), lanes and spawns only inside `src/shared/bounds.ts` |
| Brief 5. Escort / companion locomotion (`escort(agentId, route, opts)`) | **Done** (pace-matching, `escortProgress`/`escortDone` events) |
| Brief 6. Dark signals (brownout → all-way stop) | **Done** (`setSignalPower(area, powered)`) |
| Boundaries layer 3 (city thickens at the edge) | **First pass**: spawn density ramps up over the last `EDGE.RAMP` m; traffic crawls bumper-to-bumper inside `EDGE.BLOCKERS`; no lanes/walk graph beyond the playable edge. Rubbernecking at blockers and chase roadblocks: not yet |
| Gameplay hooks | **First pass**: `perceive()`, `setGoal()` (goto/follow/escort/flee/flagDownCar), `emit({type:'gunfire'})` with distance-scaled panic, civilians pull over for `siren` actors. Police pursuit/foot-cop AI: not yet |
| Economy hook | `blockAt(x,z)` + `footTraffic(blockId)` rolling peds/min |
| Police agents (Gameplay spec) | **First pass**: `spawnPolice`, `setPoliceGoal` (patrol / goto / search / pursue / boxIn / roadblock), `setSiren`, `despawnPolice`, `police: PoliceView[]`, events `policeArrived`, `policeBlocked`. Plus `setGoal({kind:'act'})`, `nerve` on PedView, `kill()`, `takeVehicle()` → `vehicleStolen` |
| Emergency & service traffic, player cab rides | **First pass**: `dispatch('ambulance'|'fire', x, z)` (+ ambient ambulance runs), mail trucks, soft-serve truck; `callCab` / `boardCab` / `leaveCab` with `cabReady`, `cabTurnAhead`, `cabRideArrived`; left-kerb pickups on one-way streets |
| Parking enforcement, tows, street cleaning | **Done (first pass)**: `parkingRule(x,z,minute?,dow?)`, `hydrantsNear`, `setDay`, `registerParkedCar`/`unregisterParkedCar`; traffic agents ticket (`ticketIssued`), tow trucks tow (`towDispatched`, `vehicleTowed`), street sweepers run alternate-side windows (`sweeperOut`) |
| Subway schedule and platform crowds | **Done (first pass)**: 15 stations (narrative's canonical 1974 list + PATH 33rd St), `complex` for Herald Sq / Times Sq; deterministic timetable; `subwayStations`, `nextTrains`, `platformCrowd`, `stationNear`, `boardSubway`; events `trainArriving`, `trainDeparted`; riders surface from the stairs |
| Interiors door hand-off | **Done (first pass)**: `setDoors`/`clearDoors` (engine feeds interiors' `doorsForChunk`), passers-by step in (`pedEnteredDoor`), occupants come out (`pedExitedDoor`), `exitFromDoor(doorId, archetype?)`, `enterDoor(pedId, doorId)`; opening hours honoured; per-kind rates (`DOOR_RATES`, `setDoorRates`) |
| Signal heads for the engine's props (Phase 3 block A) | `signalHeads()` (static: vehicle heads per signalised approach, WALK/DON'T WALK heads at crosswalk ends) + `signalStates(out)` (one byte per head per frame); docs/requests/sim.md item 9 |
| Visual bar "Life": density near the camera | Density-targeted spawning + `setView`; test asserts agents within 60 m (rush hour Herald Square: High 30 vehicles / 97 peds, Low 13 / 56) |
| Movement brief (sim part) | Bump reactions (brush/stumble/knockdown, angry/frightened/annoyed), crowds part for a running player, `setObstacles` + hydrants, `PedView.onRoad`; adults only (test asserts no child archetype or pedestrian) |
| Cutscene → play hand-off | `handOff({cast, x, z, yaw, speed?, after: companion|stay|ambient})`: a live ped at exactly the cutscene's last pose, then companion follow / hold / ambient; `actorHandedOff`; test asserts pose error 0 and the follow (requests item 11) |
| Street vendors (STREET_VENDORS.md) | **First pass**: 11 narrative types placed by spot kind, district, hour and weather; carts pushed in/out; queues, sales, calls, litter; reactions (gunfire, reckless drivers, police move peddlers on, monte lookouts scatter the crew); gameplay commands/notices; `vendorViews`; test asserts per place and hour |
| Hand a ped to gameplay (brawls) | `releasePed` / `moveReleasedPed` / `reclaimPed` (`pedCalmed`) |
| Parked cars on every kerb | **Done**: `parkedCars(x, z, r)` (static, rule-aware, deterministic per place and day); traffic uses only the gaps; test asserts no vehicle ever touches a parked car |
| Street graph queries | `nearestIntersections(x, z, radius, max?)`: real junctions (2+ named streets) nearest first, with street names, signal flag and approach yaws (gameplay chokepoints) |
| Wildlife: pigeons and rats | **Done (first pass)**: `sim.wildlife: WildlifeView[]`, flocks/swarms near the focus only (LOD), driven by `npc.pigeon_flock` / `npc.rat_swarm` (behaviour `critter`) |
| Mission agents: quarry, tail, pursuer, driver (`startAgent`, `agentStates`, `stopAgent`) | **First pass**: on foot and by car; see the last section |
| Debug view `?sim=1` (`src/sim/debug/SimDebugView.ts`), one guarded line in `src/main.ts` | **Done** |
| Headless 10-minute deterministic test (`npm run test:sim`) | **Passing** (report: `docs/sim_test_report.json`) |
| Playwright screenshots (`npm run build && npm run shots:sim -- --webgl`) | **Done** (`shots/sim/`) |

## How to run
```bash
npm run data:lanes                 # rebuild public/data/lanes.bin from streets.json + chunks (~1 s, deterministic)
npm run test:sim                   # 10 sim-minutes at High + 2 at Low + determinism check (~4 min CPU)
npm run test:sim -- --minutes 2 --seed 7
npm run sim:validate               # validate content/npc_archetypes/*.json against the runtime
npm run dev   # then open  /?sim=1   (also ?simclock=08:15  ?simweather=rain  ?simlanes=0  ?simseed=N  ?quality=low)
npm run build && npm run shots:sim -- --webgl
```

## Architecture
```
tools/pipeline/lanes.ts      build step -> public/data/lanes.bin (T74L, 371 KiB)
src/sim/laneFormat.ts        T74L reader/writer + record types (shared by pipeline and runtime)
src/sim/geom.ts              polyline math, point-in-polygon, seeded PRNG (sfc32)
src/sim/network.ts           runtime graph: arc lengths, signal timing, adjacency, spatial cells, AgentGrid
src/sim/archetypes.ts        archetype schema, validation, built-ins, district/intersection area resolver, spawn weights
src/sim/state.ts             internal Vehicle / Ped / SimCore types, time-of-day density curves
src/sim/traffic.ts           vehicles: IDM, junction permission, lane changes, period behaviour, honks, contacts
src/sim/peds.ts              pedestrians: walking + avoidance, crosswalks, jaywalking, spots, hails, flee/dodge
src/sim/index.ts             Simulation facade (the integration contract)
src/sim/debug/SimDebugView.ts  ?sim=1 instanced boxes/capsules, lane + walk lines, signal heads, HUD
tools/sim/headless.ts        deterministic headless test with independent geometric checks
tools/sim/validateArchetypes.ts  narrative content validator
tools/shots/simShots.ts      Playwright screenshots of ?sim=1
```

### Lane graph (`lanes.bin`)
Built only from committed data (`streets.json` 1974 directions, chunk ground polygons, Signal and
SubwayEntrance POIs). Steps (all deterministic; per-place choices hash coordinates):
1. Split centrelines at shared vertices; keep only edges on the streamed ground (inside REGION).
2. Cluster intersection nodes joined by edges < 13 m (span ≤ 24 m) into one junction (divided Park
   Ave, Herald/Madison Square complexes); merge plain continuations of the same street.
3. Arms sorted by angle; sidewalk corners = intersection of the two kerb-offset lines (bisector
   fallback for near-straight, capped for acute wedges like the Flatiron); stop lines set back behind
   the crosswalk (corner projection + 2.5 m).
4. Lanes from roadway width: 2.4 m parking lane per kerb on named streets, travel lanes ≥ 3.0 m
   (avenues 5, Fifth 4, Broadway 3, 100-ft crosstown streets 2+2, side streets one 5.6 m lane).
   Lane 0 = kerb lane. Speeds: avenues 12.5 m/s, streets 9.5.
5. Connectors (cubic curves, validated to stay on roadway ground): straight i→min(i, n-1), right
   turns kerb→kerb, left turns from the leftmost lane. Conflicts precomputed: crossings, merges and
   "zones" where two paths come within 2.6 m (including diverging paths from the same lane).
6. Signals: OSM `traffic_signals` POIs snapped to junctions within 30 m (201), plus 4 synthesized at
   real named-street crossings with no POI. Arms grouped into phases by axis; 90 s cycle, avenue
   phase weighted 1.3×, 3 s yellow + 2 s all-red. **Green wave**: phase-0 offset = ∓z / 10 m/s along
   the one-way avenue of the junction (northbound avenues progress uptown, southbound downtown).
7. Walk graph: kerbside paths along both sides of every road, crosswalks between corners; every
   corner, path sample (0.25 m) and the usable lateral band (±half) is validated against chunk
   ground (no building, no roadway), at the stored int16-dm precision; largest component kept.
8. Spots: storefronts (avenues/commercial), stoops (residential side streets), corners, subway
   entrances (moved to the kerbside path if mapped on an island), bus stops (every other block on
   1974 bus streets, far side, kerb lane).
9. Traffic graph pruned to its largest strongly connected component at lane-group level; every
   surviving lane is guaranteed an exit (no dead ends anywhere).

Result (small story-core map, engine E8 `PLAYABLE`): 198 junctions (150 signalized: 148 from OSM POIs,
3 synthesized), 826 lanes, 1072 connectors, 1327 conflicts, 556 walk nodes, 972 walk edges (484
crosswalks), 2894 spots, 66 bus stops, plus wildlife places (248 park, 254 corner, 139 ledge, 95 coop
for pigeons; 629 kerbside trash, 108 subway for rats); lanes.bin 318 KiB.
Rebuild with `npm run data:lanes` whenever `bounds.ts`, `streets.json` or the chunks change.

### Traffic
- Fixed 1/30 s step, `update(dt)` accumulates (≤ 6 steps per call) and writes interpolated views.
- IDM car-following along the planned path (lane → connector → exit lane), including vehicles still
  blending out of a lane mid lane-change. Hard position limits make red-light running and overlap
  impossible even with numerical overshoot.
- **No right on red**: a red stops every movement from that approach; yellow = stop if comfortable.
- Junction permission at the stop line: signal, conflicting vehicles inside the junction (before
  the conflict zone end), pedestrians on crossed crosswalks, yield to higher-priority approaching
  vehicles that are moving or free to go (permissive lefts yield to oncoming; unsignalized:
  class rank, then waiting time, then id), and don't-block-the-box (room on the exit lane).
- Lane changes: mandatory (route turn lane, kerb lane for cab/bus stops), discretionary around slow
  or stopped vehicles; gap acceptance on target lane and vehicles about to enter it from the
  junction; cabs and aggressive archetypes accept tight gaps and the cut-off driver brakes + honks.
- Period behaviour: **double-parked delivery trucks** (kerb lane, 25–80 s; on single wide side-street
  lanes cars squeeze past at walking pace, narrow lanes queue and honk), **cabs** answer pedestrian
  hails on their block, cut to the kerb lane and into the parking lane to load, and drop fares off
  later, **buses** pull into stops and board waiting pedestrians/alight new ones, **horns** for
  queues, slow starters at green, cut-offs, pedestrians/player in the road (events only).
- Long vehicles (buses, trucks over 7 m) swing wide on tight turns: they treat neighbouring turn paths
  through the same junction (within 4.8 m) as conflicts and don't start a turn with someone at the line
  in the next lane; nobody changes lanes into the last 14 m beside a vehicle still turning out.
- Density-targeted spawning (VISUAL_BAR "Life"): the budget is spread at a target density around the
  focus, one vehicle per ~13 m of lane and a pedestrian per ~2 m of sidewalk at full density (× time of
  day × weather × optional `setDensityHook`). The populated radius is where the lane/sidewalk metres hold
  the budget (Herald Square on High: ~150 m for traffic, ~120 m for people; floors 110 m / 75 m), so a
  smaller budget shrinks the disc instead of thinning the street. Spawns go into under-filled 15–20 m
  bands, at the rim or anywhere beyond 20–30 m that the camera isn't looking (`setView`); despawn beyond
  the disc. Budget-neutral view bias: the fill target is ×1.4 inside the camera's cone, ×0.45 behind it, and
  with the pool full a car or person far behind the camera (out of sight) is recycled now and then so spawning
  can put it in view; in view, nothing appears closer than the fade distance (`setView(..., fovDeg, fadeDist)`,
  default 60 m: the engine should pass the distance its fade-in hides). Spawning is capped per block as well as
  per ring, so one long queue can't take a ring's whole share while the next avenue stands empty. Through
  routes cut off by the map edge (7th Avenue above 43rd, the crosstown ends) are fed as entries, and the
  build keeps edge entry blocks the strong-connectivity prune used to drop (`edge entries revived`).
  Measured at 42nd & 7th, noon, Low 90/240, cars 15–80 m in the view cone: looking north ~22, south ~22,
  east ~9 (with a 60 m fade). gridlock fallback:
  a vehicle stationary > 60 s while not at a red (and > 70 m from the focus, or > 150 s anywhere)
  is despawned. Signals are a pure function of time (no state), so the sim is deterministic.

### Pedestrians
- Edge-following with lateral offset inside the validated band; ORCA-lite in path space: keep
  right, sidestep oncoming, slow behind slower walkers, separation push; handcarts are wider.
- Crosswalks: WALK only when the arm's traffic is red and there is time to finish; unsignalized
  crossings need a traffic gap. **Jaywalking**: against the light when traffic allows (archetype
  tendency, more in rain, none near a beat cop) and mid-block across side streets.
- Peds in the roadway stop rather than step into a vehicle; vehicles see peds alongside their hood.
- Loiterers/commuters pick goal spots; vendors hold a storefront/corner; beat cops pause at corners;
  commuters emerge from and disappear into subway entrances; walkers hail cabs and wait at bus stops.
- `threat` → flee along the graph away from the point (never into moving traffic) or cower; fast
  external vehicles make peds dodge.

### Wildlife (`src/sim/wildlife.ts`)
- Places come from the build step: park ground (grid inside park polygons, 3.2 m clear all round),
  sidewalk corners, street-facing cornices of 9–40 m buildings (ledges), tenement rooftop coops,
  kerbside trash in front of shops/stoops, subway entrances.
- Groups activate within 110 m (pigeons) / 55 m (rats) of the focus, sized and rolled deterministically
  per place and hour from the archetype weight (density day/night × schedule; rain halves it).
  Caps: birds 0.5 × maxPeds, rats 0.15 × maxPeds (High 200/60, Low 60/18).
- Pigeons peck and shuffle; anyone running within ~4 m, the player close by, a fast car at the kerb,
  gunfire or a threat makes the flock burst up and arc (Bézier, staggered take-off) to the nearest
  ledge/coop 15–120 m away, perch 25–90 s and drift back down when it's quiet. Old men
  (`npc.pigeon_feeder`) sit by park flocks by day and the birds crowd their feet. Event `flockStartle`.
- Rats dash around trash and subway entrances, mostly at night, and vanish from footsteps and
  headlights, re-emerging later. Event `ratScatter`. Startle, never damage.
- Strays: lone cats at kerbside trash (rolled per place and hour, ~30% at night, 5% by day; they share
  the rat cap and the rat scurry/flee states, species `cat`). Stray dogs (max 3 on High, 1 on Low) trot
  the sidewalk graph, stop to sniff, and flee from runners, gunfire and the player; species `dog`.
- Mounted police: `npc.mounted_officer` (props `horse`) patrols Times Square, Herald Square and Penn
  Station 10:00–22:00 as a beat cop with a 1.1 m avoidance radius so crowds part around the horse.

### Siren priority and response times
Units with sirens (police, ambulance, fire) now get real priority, the way 1970s radio cars drove:
- **Gutter run:** past any queue they drive the empty parking lane, on the left kerb on one-way streets
  (traffic pulls to the right) and the right kerb on two-way streets; lane traffic stops and leans away.
- **Reds:** they slow to ~4 m/s and cross whenever nothing is physically in the way (crossing traffic,
  pedestrians on the crosswalk); no don't-block-the-box or yield rules; pedestrians don't step off the
  kerb with a siren within 40 m. They turn straight out of the gutter across stopped traffic.
- **Routing by expected time** (length at speed, queued cars, signals), not distance.
- **Starts** from "a unit already on patrol nearby": dispatch (and `spawnPolice({respondTo})`) picks a
  free lane spot ~24 s of siren driving away (32 s for the ladder truck).
- **On scene** within 45 m of the scene (scenes inside parks/blocks count from the nearest kerb).
- **Test assertion** (`docs/sim_test_report.json` `response`): first unit on scene after dispatch,
  rush hour (17:30) Herald Square 14.3 s and 42nd St & 7th Ave 15.0 s (target <= 60 s); off-peak
  (11:00) Herald Square 24.3 s and Flatiron 8.3 s (target <= 40 s). Also checked on seed 7.
- Gameplay owns pacing; numbers sent to them for confirmation.

### Police (`src/sim/police.ts`)
Gameplay keeps every decision (reports, recognition, bribes, arrests, stamina); the sim moves the agents.
- **Cars** route over lane groups (Dijkstra) and never drive against a one-way (the lane graph has no
  wrong-way lanes), so pursuits read as legal 1974 driving. With the siren on they crawl up to a red
  and go only when no crossing traffic or pedestrians are in the way (exempt from the red-light check
  only with the siren on); civilians ahead move right: kerb-lane cars pull into the parking lane and
  stop, others slow and change lanes right. A siren that isn't moving is ignored, so a stuck police
  car doesn't freeze the block.
- **Modes**: patrol/search pick points inside a radius (search cruises at 60 %); goto stops at the kerb
  with hazards (`onScene`); pursue keeps re-routing to the target's position; boxIn closes and stops
  next to the target; roadblock stops broadside on the middle lane and closes every lane of that
  direction 4 m behind it.
- **Foot cops** walk the sidewalk graph; urgent goals cross against the light when traffic allows;
  pursue = follow the target at `maxSpeed` (Gameplay's stamina cap).
- Response times: see "Siren priority" above (fixed; was minutes at rush hour).

### Emergency, service traffic and cab rides (`src/sim/service.ts`)
- **Responders** (`dispatch`): ambulance, or fire engine + ladder truck, spawn 150-250 m out on a free
  lane, run with sirens using police routing (careful reds, civilians pull over), work the scene with
  hazards (ambulance 40-80 s, fire 120-240 s), then leave with the siren off and despawn out of range.
  An ambient ambulance run happens every 2.5-5 sim-minutes. Events: dispatched, responderArrived,
  responderLeft. Honest: at rush hour a responder can need 3-6 minutes for a few blocks (one-way
  detours, heavy crossing traffic at Herald Square); Gameplay accepted this as period-true for police.
- **Mail trucks** (08:00-17:30) stop mid-block at the kerb with hazards, 15-30 s, block after block.
  **Soft-serve** (12:00-21:00) crawls side streets chiming every 15 s (`iceCreamChime`), pulls in where
  there are people and a few walkers and loiterers stroll over (`iceCreamStop`).
- **Player cab rides**: `callCab(x,z)` picks the free cab with the shortest *legal* drive (one-way loops
  make straight-line distance useless), routes it to the lane along the caller's kerb, and if the
  one-ways won't bring it there it pulls over at the nearest reachable kerb within ~60 m (`cabReady`
  reports where). `boardCab(id, dest)` drives the shortest legal route, emitting `cabTurnAhead {dir,
  street, distance}` at each turn (for "Call Your Turns"), and `cabRideArrived` at the kerb.
  Routed vehicles (ride cabs, police, responders) hold at the line to merge into their turn lane
  instead of missing the turn (up to 20 s of green), then take the long way round.
- **Hails**: cabs now also pick up from the left kerb on one-way streets (leftmost lane, pulls left).
- **Crosswalk starvation fix**: a car that has waited at the line more than 6 s gets a gap; pedestrians
  hold back for it (the Flatiron crossing could otherwise block turning cars for minutes).

### Parking, enforcement, tows, street cleaning (`src/sim/parking.ts`)
Period-typical rules derived deterministically from the street graph (block-level 1974 signage isn't
documented, so these are plausible rather than historical claims):
- alternate-side cleaning on side streets: each kerb gets two days (Mon/Thu, Tue/Fri, Wed/Sat) and a
  window (08-11 or 11-14) by hashing street and side; avenues have none (swept at night);
- avenues: no standing 07-10 and 16-19 on weekdays (tow-away); bus stops: no standing within 15 m
  (tow-away); hydrants every ~70 m of kerb, no parking within 4.6 m (tow-away), with
  `hydrantsNear(x, z, r)` so the engine places the props where the rules are; corners: no standing within 6 m.
- Fines are tiers ('minor' | 'major'); the Economy stream owns the money. Day of week via `setDay`
  (default Friday, 21 June 1974).
- A registered car in violation for 20 s gets a traffic agent walking down the same sidewalk to write a
  ticket; tow-away violations left 5 minutes (or any violation 30 minutes after a ticket) bring a tow
  truck that routes there, hooks up for 20-30 s and leaves (`vehicleTowed`). Street sweepers work kerbs
  whose cleaning window is on. The tow truck and sweeper use the `box_truck` / `garbage` classes until
  the vehicles stream adds `tow_truck` / `street_sweeper` (request below).
- Kerb room: the build step now checks that each kerb-side lane's parking lane is on roadway ground
  (577 of 590 are); siren gutter runs, pull-overs, cab pickups/drop-offs and service stops only use those.
- Pedestrian `goto` now walks to the exact kerb spot along the target sidewalk (not just the nearest
  corner), and crosswalk fairness compares how long the pedestrian and the waiting car have waited.

### Subway (`src/sim/subway.ts`)
A logical layer over the street entrances (underground geometry belongs to the engine/interiors).
- Stations: the 108 mapped entrances in bounds clustered by the avenue they sit on (within 140 m along
  it): 20 stations on the Eighth Avenue, Seventh Avenue, Sixth Avenue, Broadway and Lexington lines,
  then snapped to narrative's canonical 1974 stops (`CANON`, joined on line + cross street, within 2
  streets): fragments of long platforms merge (Penn, Times Square, 42nd St), 6th Avenue entrances at
  29th–33rd become PATH 33rd St (its own line, separate fare). 15 stations; `complex` marks the free
  transfers (`herald_sq`: Sixth + Broadway, `times_sq`: Seventh + Broadway). Lexington stops have no
  entrances inside the bounds. Each station carries `crossStreet` (number) and narrative's `contentId` (e.g. `station.herald_sq`, shared by a complex's lines).
- Timetable: a pure function of the clock. Headway 4 min at the rush hours, 6 midday, 8 evening,
  12-20 at night; run time between stations from distance at ~10 m/s plus 25 s dwell; both directions
  staggered. `trainTravel(from, to)` gives the exact ride time and direction (uptown = -z; `order` counts
  from the downtown end). `nextTrains(station)` answers instantly (cops can be sent to the next station ahead).
- Platforms: per station and direction, riders accumulate (people who go down the stairs plus an
  ambient rate by time of day) and board each train; alighting riders (more at rush hour) surface at
  the station's entrances near the focus (`subwayExit`). `boardSubway(pedId)` walks a ped to the
  nearest entrance and down. In the 10-min test: 76 train calls, 117 riders up the stairs.

### Doors (`src/sim/doors.ts`)
- Door records come from the engine (interiors' `doorsForChunk`); the sim doesn't import the
  interiors stream. Each door attaches to the nearest sidewalk band (within 10 m); peds walk to the
  kerb spot in front of it and step to a threshold 0.4 m in front of the door.
- Rates by interior kind (`DOOR_RATES`, from the interiors session; `setDoorRates` overrides): mean
  seconds between occupants coming out (rush-hour and evening variants), chance a passer-by within 5 m
  steps in, bursts (cinema screenings, church services, union meetings) and archetype hints for who
  comes out. Residential kinds (tenement, apartment lobby, SRO) never take strangers in. Locked doors and doors
  outside their hours are skipped.
- Interiors/characters can hand occupants over in both directions (`exitFromDoor`, `enterDoor`) to fill
  their slots. Test (40 stand-in doors of mixed kinds from storefront spots): 112 went in, 306 came out in 10 min.

### Archetypes
Runtime for the NARRATIVE_BRIEF slot schema. Built-ins: `npc.commuter`, `npc.worker_handcart`,
`npc.shopper`, `npc.loiterer`, `npc.beat_cop`, `npc.vendor` (peds) and `npc.driver_private`,
`npc.cab_driver`, `npc.delivery_driver`, `npc.bus_driver` (drivers). Content archetypes override
built-ins by id. Spawn weight = density(day 06–20 / night) × schedule (active window: 1 inside its
area, 0.15 outside; no window active: 0). Areas: named districts (Garment, Flower, Fur, Herald
Square, Times Square, 42nd Street, Eighth Avenue strip, Madison Square, Flatiron, Penn Station,
Chelsea, Koreatown, Bryant Park, Murray Hill, Tenderloin) resolved from real street/avenue
positions, or an intersection (`"W 34th St & 6th Ave"`, 100 m box). Optional `params`
(walkSpeed, jaywalk, hail, patience, aggression) and `vehicle` are honoured if present; drivers'
vehicle kind is otherwise taken from props (`cab`/`truck`/`bus`). `barks` ids are passed through on
events (`archetype` field) for the audio/dialogue side.

## Integration contract
As in the updated brief (`vehicles: TrafficVehicleView[]`, `peds: PedView[]`; `AgentView` kept as a
deprecated alias of `PedView`). Hooks: `perceive({x,z,loudness,visibility})`, `setGoal(pedId, goal)`,
`escort(pedId, route, {waitRadius,maxSpeed,target})`, `setSignalPower(area, powered)`,
`blockAt(x,z)`, `footTraffic(blockId)`, `emit({type:'gunfire', x, z, loudness})`, and actors with
`siren: true`. Optional extras: `SimOptions.archetypes`,
`SimOptions.fetchBinary` (Node), `time`, `stats`, `lastUpdateMs`, `graph`, `network`,
`registerArchetypes()`, `setDensityHook()`, `signalStates()`, `debugAgents()`, `archetypeWarnings`.
Events: `honk {id,x,z,kind,archetype,reason,intensity}`, `collision`, `nearMiss`, `hail`, plus
`jaywalk`, `doubleParked`, `pickup`, `dropoff`, `cabAlight`, `busStop`, `busDepart`, `alight`,
`subwayExit`, `subwayEnter`, `dodge`, `hailAnswered`, `escortProgress`, `escortDone`, `goalReached`. `emit({type:'blockLane'|'closeStreet', until})`
takes `until` in sim seconds (`sim.time`); default now + 60 s.

## Test results (`docs/sim_test_report.json`, seed 1974; earlier build also passed seed 7)
10 simulated minutes on the merged engine data (terrain on, E8 small story-core bounds), focus touring Flatiron →
Herald Square → 42nd St & 7th Ave. Scripted: a threat, a blocked lane, a closed street, a brownout
(dark signals for 130 s), gunfire, the player walking a sidewalk, a scripted car driving through
everything with its **siren on** for the middle third, and escort + goto goals on nearby peds.
Checked every other step against geometry independent of the sim:

| Check | Result |
|---|---|
| vehicles off roadway ground / off their lane band | 0 / 0 |
| wrong-way (lane vs 1974 one-way, heading vs lane) | 0 |
| red-light running (stop line crossed on red) | 0 |
| vehicle-vehicle overlap (oriented boxes) | 0 |
| peds inside buildings / on roadway when not crossing | 0 / 0 |
| peds inside a moving vehicle | 0 |
| any agent beyond the playable edge / non-finite or wild y | 0 / 0 |
| deadlock: longest non-dwelling stop | 93 s (limit 180 s) |
| network-wide flow | moving fraction ≥ 0.17 always, 0.48 average |
| wildlife: ground pigeons/rats inside buildings / on the roadway | 0 / 0 (peak 180 animals visible; 164 flock take-offs, 10 rat scatters, 2 park feeders) |
| determinism (two runs, same seed) | identical hashes |
| hooks | 3 escorts (3 waypoint progress events), 3 goto goals (2 reached in time), 142 witnesses returned by `perceive()` for the gunfire |

Activity in 10 min: 2037 lane changes, 1407 crosswalk crossings, 135 jaywalks, 11 double-parks,
43 hails → 5 pickups, 13 drop-offs, 1 bus stop served, 3770 honks, 59 gridlock-fallback despawns.

## Performance (honest)
Headless Node 22, **CPU only, single thread, this container** (no GPU), per fixed step:
- **High (150 vehicles + 400 peds + up to 200 birds/60 rats): 0.77 ms avg, 1.10 ms p95**, 22 ms max (the max is the
  full-ring refill when the focus teleports between tour stops).
- **Mobile Low (40 + 120 + wildlife): 0.17 ms avg, 0.31 ms p95.**
- In the headless browser (`shots/sim/report.json`) the HUD reads ~2.4–3.4 ms per `update()` call,
  but that is Chrome sharing the CPU with the SwiftShader software rasteriser, and up to three
  fixed steps per frame at ~100 ms frames. Needs a real-device measurement; if High exceeds 2 ms
  there, the sim is self-contained (no DOM, no three.js) and can move to a worker as-is.

## Decisions (and why)
- **Merged the engine branch (merge commit) and moved to its shared contracts** as requested via the
  control-panel chat: vehicle classes are picked sim-side (`sedan` most, `hardtop`/`wagon`/`compact`,
  `taxi` for cabs, `box_truck`/`step_van`/early-morning `garbage` for deliveries, `bus`); `lights`
  carries head (dusk/night/rain), brake (decelerating or stopped), indicators (turns, lane changes,
  kerb pulls, pull-over), hazards (double-parked, cab loading) and the vacant-taxi roof light.
- **Edge ramp is spawn-acceptance based**, so it redistributes the same budget toward the edge
  rather than adding agents; the last block crawls (desired speed × edgeDistance/BLOCKERS, ≥ 12 %).
- **Dark signals are an all-way stop**: full stop at the line, then first-stopped-goes-first.
- **Peds step around standing people** instead of queueing behind them (fixed corner pile-ups that
  also held turning cars); a stopped car only blocks a ped who would walk into it.
- **Very short lanes between close junctions** (e.g. W 44th St at Seventh/Broadway) count as part of the
  junction for don't-block-the-box: room is measured through them when the next light is green.
- **Signals synthesized where OSM has none** at real named-street crossings (4). Midtown grid
  intersections were all signalized in 1974; unsignalized junctions use priority rules.
- **Graph pruned to the strongly connected core** instead of edge sources/sinks: no dead ends,
  vehicles never need to vanish in view; spawning happens in a ring around the focus anyway.
- **Signals as a pure function of time** (cycle, offset, phase splits): deterministic, free to
  query for the debug view and for peds' WALK decisions, no per-junction state.
- **Peds in path space** (edge + lateral offset within a validated band) rather than free 2D
  steering: off-sidewalk is impossible by construction, avoidance is cheap.
- **Parking lane is not populated** with parked cars (that's rendering/props), but kerb stops use it.
- Did not use a worker yet: measured cost is under budget on this CPU.

## Critique (screenshots `shots/sim/`, WebGL2 via SwiftShader)
What works:
- Herald Square / 42nd & 7th: platoons queue at red heads and discharge on green; the green wave
  is visible as waves of moving traffic up Sixth and down Seventh; crosswalks and kerb paths line
  up with the streamed sidewalks; signal heads read clearly.
- The Flatiron spawn view shows the Broadway/Fifth/23rd complex with sensible connectors and
  pedestrians on both kerbs.

What doesn't (yet):
- **Placeholder bodies** are deliberately crude (boxes/capsules); vehicle off-tracking is a rigid
  chord between axles, which reads fine from above but a bus corner looks stiff at street level.
- **Cabs and buses (improved).** Cabs now answer hails on their block or route up to two blocks toward
  one, re-checking at each block; a cab already on the hail's block can take over a fare from one still
  approaching. Hailers wait 45–100 s. Buses favour the kerb lane, push in to reach their stop, stops sit
  18–40 m into the block, and there are more buses (density 0.35 day). Fixed-focus probe at Herald
  Square, 400 s: 52 hails → 31 claimed → 15 fares; 12 bus stops served by ~4 buses. In the 10-minute
  touring test (camera jumps, gunfire and threats cancel hails): 74 hails → 3 fares, 8 bus stops.
  Still thin: cabs only stop at the kerb on their right, so one-way streets lose half their hails.
- **Horns are frequent** (~3.4 per vehicle per minute in heavy 17:30 traffic). Period-plausible,
  but the audio side should rate-limit spatially; the sim emits intensity/reason to help.
- **Spill-back jams at Madison Square** (Broadway/Fifth split) at peak density are realistic but
  heavy; the gridlock fallback quietly despawns far-away stuck queues (71 in 10 min).
- **Walk graph gaps**: 160 corner candidates and 44 kerb paths fail validation (buildings flush to
  the kerb, Park Ave median, plazas), so a few blocks have a sidewalk only on one side.
- **Region edge**: streets are clipped at the REGION boundary, so edge blocks have fewer exits.
- Permissive left turns only; no turn-arrow phases. Side streets are not coordinated, only avenues.
- Street-level shot shows a truck right at the camera: the camera rig stands in the roadway.

## Movement (MOVEMENT.md, 2026-11-27): the sim's part
The engine owns bodies, stepping and ragdolls; characters own animation and IK; the sim decides where
NPCs go and how they react.
- **Done (no merge needed):**
  - Bump reactions to the player (`src/sim/bump.ts`): contact severity from closing speed × how head-on it
    is: **brush** (nudged aside, a check in their stride), **stumble** (pushed ~0.5 m, ~1 s), **knockdown**
    (down 2.5–4 s, then `getUp`). Response from nerve and aggression: **angry** (turns on the player and
    holds there 2–3.5 s; gameplay decides shove or fight), **frightened** (backs off at a jog) or
    **annoyed** (a look, carries on). They stay on the sidewalk band throughout. Events `pedBumped
    {id, kind, response, dirX, dirZ, by}` and `pedGotUp`; PedView.state shows `stumble`/`down`/`getUp`/`angry`.
  - Crowds part for a running player: pedestrians look further ahead the faster the player closes
    (3 m walking, up to 8 m at a sprint), so a sprint opens a lane and a careless one still clips people.
  - Obstacles: `setObstacles([{x, z, r}])` for the engine's street furniture (mailboxes, newsstands,
    trash baskets, call boxes, sign posts); the sim's own hydrants are always in. Pedestrians pick the
    nearer side that fits in the band and pass without stopping.
  - `PedView.onRoad`: flips at every kerb step (crosswalk entry/exit, jaywalking), for foot IK and the
    stair/kerb gait.
  - Test: the headless player now alternates walking and sprinting along a sidewalk; the test asserts
    brushes and stumbles/knockdowns happen, and every sidewalk/roadway check still holds.
- **Waits on the merge / other teams:**
  - Same stepping as the player: NPC heights already follow `heightAt` + `CURB_HEIGHT`; the visible step
    (foot IK, body dip) is characters' layer on the same controller rules. Stoops and subway stairs need
    the engine's stair geometry: peds currently vanish at the top step of a subway entrance and
    appear from doors at the threshold.
  - Ragdoll for knockdowns and vehicle hits: the engine's ragdoll; the sim holds the ped in `down` and
    gives the push direction.
  - NPC-on-NPC bumps in crushes (rush-hour corners): avoidance prevents overlap today; shoulder-brush
    animation between NPCs is a characters layer on `speed` + proximity.

- Junction safety under density: every vehicle checks its turn path is physically clear (catches odd
  junction geometry the build step's conflict zones miss); siren units keep their gutter line straight on
  until their rear clears the queue head, wait to turn across it, and cross traffic holds at the line for
  a waiting siren unit; nobody swings back from the kerb or gutter beside someone; cars never spawn on a
  pedestrian in the roadway; jaywalkers read a moving car's next 1.5 s. Lanes funnelling into fewer at
  one approach zipper (nearer the line goes first). Pedestrians with a goal pick the shorter way round
  from mid-block and walk straight to a target on the same block; followers ease in to ~2.5 m.

## vs GTA V / GTA VI / RDR2 (reference games; behaviour and quality only, nothing copied)
| Area | What the reference does | Where we match | Where we fall short | Plan |
|---|---|---|---|---|
| Ambient density | Streets full in every shot; budgets concentrate near the camera; far traffic via LOD | Density-targeted spawning around the camera, out-of-view spawns; ~30 cars / ~97 people within 60 m at rush hour on High | No far-field traffic beyond ~150 m; parked cars missing; Low is thinner | `parkedCars()`; engine impostor traffic for long avenues; ask for Low 90/240 |
| Pedestrian life | Scenarios (smokers, phone calls, vendors, arguments), varied routines, reacting to weather | Commuters, shoppers, loiterers, vendors, pigeon feeders, hailing cabs, bus and subway riders, door traffic by shop type, jaywalking | Few scenario variations; no rain behaviour beyond density (umbrellas, shelter in doorways) | Scenario spots from content (stoop sitters, card games, street preachers); rain: shelter under awnings |
| Reactions to the player | Bumps, insults, flee/fight, filming (VI), recognising repeat offences (RDR2 memory and greetings) | Bumps with brush/stumble/knockdown + angry/frightened/annoyed; witnesses, flee from gunfire, nerve | No memory of the player; no greetings; no escalating confrontations | Per-ped memory of recent incidents (who, what, where) for gameplay; greeting/insult barks on proximity by archetype |
| Traffic behaviour | Lane discipline, honking, impatience, crashes, road rage, emergency vehicles | Period one-ways, green waves, no right on red, honking, cabs cutting in, double-parking, buses, siren priority with gutter runs | No crashes/fender-benders or road rage; no motorcycles weaving | Minor collisions between NPC cars with argue-at-the-curb scenario; road-rage escalation tied to aggression |
| Police AI and pursuit | Units converge, box in, roadblocks, helicopters (V), search patterns | Pursue/boxIn/roadblock/search goals, cut-off at real intersections, subway stakeouts, first unit 13–28 s in the test | No helicopters (period: fewer), no PIT, foot chases simple | Foot-chase tactics (corner, cut through), radio-car relay timing with gameplay |

## Visual bar ("Life") gaps
VISUAL_BAR.md: dense traffic and pedestrians, parked cars on every kerb, a street must never look empty.
- **Near field:** met on High (see the density test). Low (40/120) is thinner (13 vehicles within 60 m
  at rush hour vs 34); asked the engine for 90/240 on phones if the frame budget allows.
- **Parked cars:** not yet. The kerb lanes are empty; the sim offers `parkedCars(x, z, r)` (rule-aware
  static instances) and will then move kerb uses (cab pickups, siren gutter runs) into the gaps.
- **Far field:** long avenue views beyond the populated disc (~150 m) are empty in the sim; that needs
  impostor/LOD traffic on the engine side.
- **Night:** 3 a.m. is deliberately thin (period-true), floor raised to 40% of peak traffic.
- **Cost:** denser near-field traffic made siren units wait at busy junctions; fixed by cross traffic
  holding for a waiting siren unit and dispatch costing a stopped queue head. First unit on scene in the
  test: 13–28 s on both seeds (caps 60 s rush hour / 40 s off-peak).

## Street vendors (STREET_VENDORS.md; sim leads the cross-stream plan)
Types, hours and places come from narrative's `content/vendors.json` (`VENDOR_KINDS` in `src/sim/vendors.ts`
mirrors them; brands and menus stay in content). Adults only.
- **Placement:** every sidewalk spot (corner, storefront, subway mouth) gets, per day, a deterministic chance
  of one vendor type from its spot kind and district: hot dogs at hotspot corners (Herald Sq, Penn, the
  Deuce, Madison Sq, Bryant Park), pretzels and newsstands at subway mouths, nut roasters around Times Sq and
  34th, coffee carts in the Garment and Flower Districts at dawn, ices by the parks and in Chelsea, fruit
  stands on the Eighth Avenue strip, flowers by Madison Sq and Penn, shoeshine near Penn and the Deuce,
  peddlers and three-card monte on the Deuce, Times Sq and 34th. Hours ±20 min per stall. Rain closes ices,
  flowers, shoeshine and monte, puts umbrellas up, and turns peddlers into umbrella sellers.
- **Life cycle:** carts are pushed in along the sidewalk in the first minutes of a shift and pushed away
  at closing; a stall met mid-shift is simply there. Carts are sidewalk obstacles everyone steps around.
- **Trade:** passers-by on the same stretch of sidewalk join a short queue (lunch ×2.5, coffee at dawn ×3),
  are served one at a time (`vendorServed`), walk on carrying it (`PedView.carry`) and sometimes drop the
  wrapper (`litter`). Vendors call out when people are about (`vendorCall`, bark set `barks.vendor_calls`).
- **Reactions:** gunfire/threats: the vendor ducks behind the cart (`vendorCower`) or runs (`vendorFled`,
  the stall shuts for 30 min); a car tearing past the cart: `vendorShout`; a cop lingering near an
  unlicensed peddler: packs up and moves on (`peddlerMovedOn`); a cop within ~25 m of a monte lookout: the
  crew bolts and the crowd breaks up (`monteScatter`). Nobody sets up a game under a foot cop's nose.
- **Monte crew:** dealer behind a cardboard box mid-sidewalk, two shills either side, a lookout up the
  block watching the street, and a loose crowd of passers-by drawn in (`watch` state).
- **Measured (test, seed 1974):** Herald Sq at lunch 6 types (hot dog, pretzel, newsstand, shoeshine,
  peddler, monte), ~70 sales in 3 min, queues up to 5, monte crowds up to ~8 and 4 scatters; the Deuce:
  monte, peddlers, pretzels; Garment District at 07:00: coffee carts with queues of 6, ~85 sales;
  nothing at 23:30.

**Interfaces agreed / proposed**
- **Gameplay** (proposal from gameplay, adopted): events `vendorSpawned {id, kind, pedId, crew, x, z, cart:
  {prop, x, z, yaw}, licensed, goods, variant}` and `vendorGone {id, kind, reason: closed | movedOn | police |
  fled | folded | gone}`; `kind` uses narrative's types. Vendor ids are stable strings (`vendor:<spot>`),
  with `pedId` (and `crew` for monte) for commands. Gameplay → sim: `vendorCommand(id, {type: flee|cower})`
  (robbed), `vendorNotice({kind: cartOverturned | vendorSale | monteFolded, vendor})`. `cartHit` comes from
  vehicles/engine physics to gameplay (sim carts are only props). Brawlers: `releasePed(pedId)` hands the
  ped's movement to gameplay (`moveReleasedPed` each frame) until `reclaimPed` (emits `pedCalmed`).
- **Engine / vehicles** (requests item 13): render `sim.vendorViews` (prop id, cart x/z/yaw, `open`,
  `umbrella`, `variant` → brand panel); carts as pushable / knock-over physics props when the player hits
  them (then gameplay's `cartOverturned`). Prop ids: cart_hot_dog, cart_pretzel, cart_ices, cart_nuts,
  cart_coffee, stand_fruit, stand_flowers, stand_news, stand_shoeshine, peddler_case, monte_box.
- **Characters:** vendor wardrobes (archetypes `npc.cart_vendor`, `npc.grocer`, `npc.flower_seller`,
  `npc.news_vendor`, `npc.shoeshine`, `npc.peddler`, `npc.monte_dealer`, `npc.monte_shill`,
  `npc.monte_lookout`) and work animations keyed on PedView.state and events: `vendor` (idle at the cart),
  push cart (state `vendor` while moving), serve and make change (`vendorServed`, `vendorAct serve`), call
  out (`vendorCall`), duck (`cower`), right the cart (`vendorAct right_cart`), shine shoes, deal cards;
  customers `queue` (wait, pay), `watch` (monte crowd), eating on the go (`carry`).
- **Narrative:** names, brands and barks already in content; the sim passes `variant` and `bark` ids.
- **Audio:** `vendorCall`, cart bell/sizzle near open carts, `monteScatter` shout, `vendorShout`.

**vs GTA V / GTA VI / RDR2**
- *Reference:* GTA V has hot-dog and burger stands you can buy from and blow up, but they're static props
  with a clerk; RDR2's camp and town vendors have routines, greet you and react to theft; GTA VI's trailers
  show dense, busy street commerce.
- *Where we match:* vendors that arrive, trade, queue customers, call out, react to danger and police, and
  leave on a schedule; a three-card monte crew with a working lookout (RDR2-like routine depth).
- *Where we fall short:* no vendor memory of the player (RDR2 greets and remembers), customers don't eat
  standing at the cart, no haggling, carts aren't physics props until vehicles/engine land them.
- *Plan:* per-vendor memory of the player (served, robbed, tipped) for barks; stand-and-eat scenarios at
  hot-dog carts; physics carts and spills via vehicles; protection-racket and permit beats with gameplay.

## Parked cars (VISUAL_BAR "parked cars on every kerb"; requests item 5)
- `sim.parkedCars(x, z, r)` → `{x, z, yaw, vclass, variant, len, wid, lane, s, side}[]`: a slot every ~6.3 m
  along each kerb whose parking lane is on roadway ground (both kerbs of one-lane one-way streets), clear of
  the corners; empty where `Parking.rule` says no; otherwise ~86% full by day, ~93% at night,
  deterministic per slot and day. The engine instances them through the traffic renderer and refreshes when
  the focus moves ~100 m or on the quarter hour (rules change with time).
- **Kerb rules (period):** Midtown avenues and the major crosstown streets (14th, 23rd, 34th, 42nd, 57th)
  are "No Standing 7 AM – 7 PM" on weekdays; side streets park solid; everything parks at night and at
  weekends; hydrants, bus stops and corners stay clear; alternate-side cleaning empties one side in its
  window. The same rules ticket and tow the player's car.
- **Traffic uses the gaps:** siren gutter runs only where the gutter is clear to the end of the block;
  civilians pull over for a siren only into a gap (otherwise they keep moving so it can follow); cab and
  service stops pull into a gap, or stop at the lane edge beside the parked cars (double-parked, 1974-style);
  anything out in the parking lane treats the parked cars as obstacles.
- **Emergency response with parked kerbs:** units on patrol start on the open corridors; side streets cost
  more to route through (nobody can get out of the way); a unit heading for a side-street scene stops on
  the nearest corridor within ~75 m; a unit stuck in traffic within sight of the scene (90 m; a block if
  it's wedged in a parked side street) stops and the crew goes on foot. First unit on scene in the test:
  13–28 s on both seeds.
- **Counts (Herald Square, 150 m):** ~75 by day (side streets), ~180 at night (every kerb).

## Grand Central (user decision; after the merge sprint)
The east edge moves to include Grand Central Terminal. Plan (requests item 12): the Park Avenue viaduct and
ramps as their own lane level (streets with grade `g` ≠ 0 are left out of the ground graph today, so they
can't make false junctions), taxi stands by the terminal, and rush-hour concourse crowds (adults only)
on the timetable, once the engine posts the new PLAYABLE and the concourse walkable area.

## Pedestrian separation (characters' crowd: no interpenetration)
- People waiting to cross stand in slots on the sidewalk they arrived along: rows starting a step back from
  the corner, up to four abreast (two shallow rows at the end of the crosswalk on a traffic island). On WALK
  they walk up to the kerb and onto that crosswalk; they cross spread over its width, not in single file.
- Walkers held up at the kerb join the waiting crowd instead of pressing in single file.
- A separation pass after each step pushes any two people closer than 0.5 m apart (half the crowd each
  step): walkers within their band (corner taper kept), others snapped to the nearest sidewalk band; stall
  vendors, people in the road and reaction states hold their place.
- Test: sampled pairs closer than 0.25 m average 0.4–0.6 per sample on High at rush hour (was ~150 at busy
  corners); walkers passing within 0.2 m are brief transients at corner nodes (≤5 sampled per 10-min run).
- Cost: High ~2.3–2.5 ms per step in this container (Low ~0.5 ms): over the 2 ms desktop budget, so the
  sim should move to a worker on desktop (requests item 7; it has no DOM or three.js dependency).

## Running in a Web Worker (`src/sim/remote.ts`, `src/sim/sim.worker.ts`)
- `new RemoteSimulation(new Worker(new URL('./sim/sim.worker.ts', import.meta.url), { type: 'module' }), opts)`;
  `await sim.load()`; per frame `setView`, `setExternalActors`, `update(dt, focus)`; read `vehicles`, `peds`,
  `wildlife`, `police`, `vendorViews`, `signals` (the last snapshot: one frame behind) and `on(type, cb)`
  for events. Setters: `cmd('setClock', m)`; queries: `await call('parkedCars', x, z, r)`.
- Views travel as transferred typed arrays plus a string table; a busy worker drops a frame's post rather
  than queueing them. `setDensityAreas(boxes)` replaces the function hook across the worker boundary.
- Test: the same seed behind an in-memory port matches the direct sim (max view error 1e-4 m, same events).

## NPC memory and greetings (`src/sim/memory.ts`; oversight gap list item 2)
- **Block reputation:** each block (`blockAt`) keeps a decaying score of the player (half-life 15 sim minutes):
  helped +3, tipped +1.5, bumped -0.4, knockdown -1.2, reckless -1, theft -2, robbed/assault -4, gunfire -3,
  killed -6. Query with `sim.reputation(x, z)` -> `{score, last, ago}`.
- **Witnesses:** peds within the kind's radius (8 m for a bump up to 70 m for gunfire) remember it personally
  for 10 minutes; the worst thing they saw sticks.
- **Sources:** player bumps (automatic), `kill(id, secs, byPlayer)`, `emit({type:'gunfire'|'threat', byPlayer})`,
  and gameplay's `sim.remember(kind, x, z, {witnessR?, pedId?})` for everything else (helped, tipped, robbed...).
- **Greetings:** as the player passes within 3.5 m, every 0.5 s, with a 45 s per-ped cooldown, people may react:
  `greet_known` (recall a favour), `antagonize` (saw something bad, steady nerves) or `fear` (shaky nerves:
  they hesitate), `complain`/`fear` on a block with a bad reputation, `player_running`, or a passing `greet`
  (8%, more on a friendly block). Most New Yorkers say nothing.
  Event `pedGreets {id, pool, context, mood, recall, archetype, x, z}`; `pool` is narrative's bark set
  (`barks.<archetype>`), audio picks the line by `context`.
- **`insulted`** (−0.6, 6 m witnesses): gameplay's antagonize verb writes it; NPCs who remember it greet coldly (`antagonize`/`complain`). `recallTag` (helped | robbed | violence) on `pedGreets` picks narrative's matching line variants.
- **Grudge (0–3), per person:**
  - Raised by: insults to their face (`remember('insulted', x, z, {pedId})`) add 1; assault, robbery or a knockdown sets 3.
  - Lowered by: time (one level per 5 min); a tip (−1) or a favour (−2).
  - Greeting by level, via narrative's `grudge` lines:
    - 1: a cold `greet_known`;
    - 2: `antagonize`;
    - 3: `last_straw`, then they shove the player (`act:shove`, event `pedConfronts {id, act:'shove', target:'player'}`) and drop to 2. Gameplay decides whether it becomes a fight.
  - When kindness clears it to 0: `forgiven`, once.
  - Events and queries: `pedGrudge {id, grudge}` on every change; `sim.grudge(pedId)`.
- **Test:** a favour is recalled (greet_known), a robbery on another block draws complain/fear/antagonize, and
  reputations have the right sign (seed 7: greet_known 8, fear 1; robbed -4, helped +2.7).
- **vs RDR2 / GTA V / VI:** RDR2's per-town honour and greet/antagonise is the model; we key it to the city
  block rather than a town, which suits Manhattan's density. GTA V NPCs only react in the moment. Not yet:
  a player-initiated greet/antagonise button (gameplay input -> `remember`), and a reputation that spreads
  between neighbouring blocks.

## Ambient traffic incidents (`src/sim/incidents.ts`; oversight gap list item 3)
- **Fender-benders:**
  - In stop-and-go traffic a follower taps the car ahead, in the kerb lane of a multi-lane street, 35–140 m from the focus. It happens between 07:00 and 22:00, about every 150 s near the player (`setIncidentRate(s)`, 0 = off; `stageFenderBender(x, z)` for missions).
  - Both cars stop with hazards on (vehicle state `incident`, not passable). Traffic queues and lane-changes past.
  - The two drivers get out and stand between the bumpers on the kerb side: `inspect`, then `argue`, then sometimes `shove`/`stagger` with hot heads, then `argue`/`exchangeDetails`. After 40–75 s they `enterCar` and the cars drive on, the leader first.
  - Back to the cars: each driver walks along the kerb side to his car's passenger door (`act:walkToCar`, 1.6 s; the driver's door faces traffic). He then plays `act:enterCar` for 1.5 s, with `incidentAct {act:'enterCar', vehicle, door:'passenger', duration}`, before he's removed and the cars drive off.
  - Events: `fenderBender {incident, a, b, x, z, drivers, until}`, `incidentAct {incident, id, act}` and `fenderBenderEnd`. Drivers are ordinary peds in `act:<name>`.
- **Road rage:** an aggressive driver (aggression ≥ 0.55) stuck 9 s or more behind a double-parker, an accident, a kerb stop or a lane block reacts. He leans on the horn, shouts, gestures, or forces into the next lane. Event `roadRage {id, x, z, act, target}`.
- **Horn chains:**
  - A start: a honk at a green light, at a block, in rage, or after 12 s or more in a queue.
  - Joining in: waiting drivers up to 26 m behind in the same street join, a beat apart (up to 6 deep).
  - Every `honk` now carries `chain` and `chainDepth`. `hornChain {chain, x, z, length}` fires once 3 have joined, so audio can play one chorus.
- **Double-parked delivery trucks:** already in traffic.ts. They block the kerb lane (narrow streets fully) and now feed road rage and horn chains.
- **Test:** at 17:30 with the rate at 25 s, fender-benders play out completely (drivers out, argue, back in, cars move again), with at least one horn chain and at least one road rage. Seed 1974: 5 benders, 10 chains, 3 rages in 4 minutes.
- **vs GTA V / VI / RDR2:** GTA V has scripted fender-benders where drivers get out and fight. We add the 1970s Manhattan texture: horn choruses behind a double-parker, and arguments that end in exchanging details. Not yet:
  - a cop stopping by an accident;
  - visible damage on the cars (vehicles stream).

## Ambient scenarios (`src/sim/scenarios.ts`; oversight gap list item 4)
Small vignettes are placed out of sight 35–160 m from the focus, by time of day and weather. They end on their own and the people walk off. Out of sight and far away, they are cleared.

| Scenario | When | Who and what | Prop |
|---|---|---|---|
| stoop | 11:00–22:30, dry | 1–3 neighbours, `act:sitStoop` (up to 5 on warm evenings) | – |
| cards | 13:00–22:00, dry | 3–4 players round a crate, `act:playCards`, plus a watcher `act:watch` | `card_crate` |
| hydrant | 11:30–20:00, clear, ≥ 85 °F (`setTemperature(f)`) | 2–4 adults `act:cooloff` plus a watcher, on the sidewalk in the spray | `hydrant_spray`, aimed at the street |
| drunk | 22:00–04:00 | a walker weaves slowly home (PedView state `drunk`), or someone slumps in a doorway (`act:slumped`) | – |
| sweep | 06:30–10:00 | a shop owner sweeps back and forth in front of the store, `act:sweep` | `broom` |

- **Adults only:** the spawn tables have no child archetypes, and the test checks that no child appears.
- **Views and events:** `scenarioViews {id, kind, x, z, heading, prop, peds}` (also in the worker snapshot) and `scenarioStart` / `scenarioEnd`.
- **Test:** runs at 08:00, at 15:30 / 92 °F and at 23:30. Every kind must start, props must be visible, and nobody may be inside a building.
- **vs RDR2 / GTA V:** RDR2's ambient vignettes (porch sitters, card tables, drunks) are the bar. GTA V's scenario points are the mechanism. Ours are 1974 Manhattan's own: stoops, the summer hydrant, the morning shop broom.
- **Not yet:** domino tables, radio-on-the-stoop music (audio), and kids are out by design.

## Main-thread budget on High (oversight ruling: stay on the main thread, trim to 2 ms)
Nothing in view is thinned.
- **Update LOD:**
  - Pedestrians 45 m+ away and civilian cars 60 m+ away step every other frame at twice the step when they're well off the camera cone. Police, scripted, acting and lane-changing agents always run at full rate.
  - The renderer never sees them, so their half-rate motion doesn't show.
  - The parity comes from sim time, so it's deterministic per sim.
- **Turn checks:** the turn-clearance samples are cached per connector. Siren units check the whole turn plus the start of the exit lane, because tight junctions like Flatiron let a fast turn swing into a waiting car.
- **Responders never start on a loop:** a start whose legal route is more than 2.5× the straight-line distance (or 350 m) is rejected. Rush queues had made long one-way loops look "fast".
- **Crowd fixes found on the way:**
  - Commuters coming up a subway stair are spread abreast, and wait while someone is still on the top step.
  - People leaving a door aim for different points on the sidewalk.
  - Scenario people walking off spread out.
  - A walker turning at a corner is put on the tapered band.
- **Test:** the main High run now sets a camera view every step, as the engine does: at the focus, turning once every ~105 s.
- **Measured** (container CPU, High 150/400, rush): step avg 1.96–1.98 ms (was 2.37), p95 about 2.6 ms; test:sim green on seeds 1974 and 7.
- **vs GTA V / VI / RDR2:** all three run ambient agents at reduced rates out of view. The rule here is GTA's: nobody ever thins what the camera sees.

## Grand Central annex lanes (E17 stage 1; engine 99177f0 bounds)
- **lanes.bin regenerated for the union of core and annex:** 841 lanes, up from 825. The Park Ave viaduct stays filtered until the engine provides deck elevation.
- **Why the annex needed special treatment:** it's a thin appendix whose ground streets are cut 26–45 m short of its edge, so nothing in it was strongly connected and the SCC prune dropped it all.
- **Pipeline changes:**
  - Annex edge entries count from 45 m (25 m elsewhere): Lexington coming down from 44th, 42nd St westbound from Lexington.
  - Annex groups that lead off the edge are kept as **exit lanes**, the only lanes with no successor.
- **Exit lanes in the sim:** a car reaching the end of one carries straight on and is removed at the edge (or 45 m on). Signals still hold it at the line, it never stops once over the line, and no lane changes.
- **Annex density:** at rush on 42nd near Lexington, about 14 vehicles and 90 peds within 60 m.
- **Fixes found with the new graph and seeds 42/1000:**
  - Siren units choose where to stop per scene: route metres plus 3× the walk in, among the corridors within 70 m. The block of 7th Ave between 43rd and 42nd is only reachable by a loop; 42nd St 60 m away is a straight run.
  - Starts are checked against that goal, with a loop start kept only as a last resort.
  - Siren units never enter a junction without room beyond it; no unit goes on scene or stops with its tail in a junction.
  - Idle responders don't lane-wait.
  - Walkers on top of each other at a corner taper also split along the path.
  - The update LOD stays off for anyone with a neighbour within 1.8 m.
- **Budget:** step avg about 2.1 ms on this container. The engine merge alone added about 0.17 ms (1.77 → 1.94 ms at the pre-merge commit on the same machine): edgeDistance is now a polygon distance. Car edge distance is now cached at 2 Hz, spawn ramps use a 10 m grid, and neighbour searches reject far candidates early. Still about 0.1 ms over: next trim item.
- **test:sim:** green on seeds 1974, 7 and 42.
- **vs GTA V / VI / RDR2:** all three hide map seams with traffic that leaves past the playable edge. Ours drive on through the junction and out of the playable area.

## Gameplay hooks (P1)
- **`memoryKinds`:** the kinds `remember()` accepts, so gameplay can check before writing a new one. Unknown kinds are now ignored (no NaN reputation). `insulted` sends `recallTag: 'insulted'`, so narrative's insulted lines play.
- **`setGoal(id, {act: 'look', x, z, duration?})`:** head and body turn toward the point (a noise, a glimpse) for 2.5 s. PedView shows `act:look`, and a `pedAct {act:'look', x, z}` event fires. The ped then carries on. Gameplay's stealth suspicion drives it.
- **`pedAct(id, 'hands_up', secs)`:** for carjack victims who comply, robbery targets and bluffed watchers. They turn to face the player, hands up, for the duration, then back away briskly (flee at 2.4 m/s), and `pedWitness {id, after:'hands_up'}` fires. Gameplay files the theft report.
- **`setVehicleSpeedMul(id, mul)`:** race pace (M10). Scales that car's desired speed, clamped to 0.75..1.35.
- **`setSignalsDark(dark)`:** citywide brownout (M18). Every signal goes dark, so every signalled junction becomes an all-way stop, or all come back on. `setSignalPower(area, on)` still does a local outage.
- **Test:** all four checked in test:sim.
- **vs GTA V / VI / RDR2:** GTA V's stealth has peds turn to investigate noises, which is what `look` gives gameplay. RDR2 adds the head-look as people pass; characters can drive that from the same event.

## Wrong-way runs in siren pursuits (`src/sim/contraflow.ts`; oversight decision)
- **When:** a car in `pursue` with its siren on, within 22 m of the end of its lane, checks the one-way groups ending at the junction ahead, once per lane. It takes one when:
  - the group is one block (30–260 m) long;
  - its far end is at least 20 m closer to the target;
  - the legal route on from that far end is at least 80 m shorter than the legal way round;
  - one of its lanes is clear at our end.
- **How:** the car leaves the lane graph for a precomputed path: a curve into that lane, up it against traffic, and a curve into a lane leaving the far junction, where it rejoins traffic. State `contraflow`; events `policeWrongWay {id, street, saved}` and `policeWrongWayEnd`.
  - It runs at up to 12 m/s, 6 m/s through both junctions, and slows or stops for any car, person in the road or the player on its path.
  - Everyone else treats it as an obstacle in lookAhead and pulls over for its siren as usual.
- **Outside siren pursuits police obey one-ways.** `core.allowContraflow = false` turns it off.
- **Test:** 6 seeded chases of a kinematic target at 11 m/s, with and without wrong-way runs. Seed 1974: 3 runs; mean tail 312 → 282 m; 0 overlaps. Seed 7: 297 → 272 m. The test target ignores lights, so the gaps are large; gameplay's pursuitHeadless gives the real-streets figure.
- **vs GTA V / VI / RDR2:** GTA V cops drive against traffic freely and plough through. Ours do it the 1974 radio-car way: one block, siren on, slow at the cross streets, traffic yielding.

## Pigeons: coop flights and banded birds (VISUAL_BAR "Life"; foreshadow mission.side_pigeon_bands)
- **Rooftop coops:** coop flocks (14–25 birds) activate out to 320 m, because a flock wheeling over the roofs shows from far off. They have their own bird allowance on top of the street flocks.
- **Coop flights:** mornings (06:30–09:00) and evenings (16:30–19:30), when it isn't raining, the keeper flies his birds. The flock climbs out and wheels round the coop at about 12 m/s on a 28–45 m radius, 15–20 m above the roof, each bird a little ahead or behind and above or below. After 1–2 minutes it drops back in. Event `coopFlight {x, z, y, count, radius}`; birds show state `fly`.
- **Banded pigeons (foreshadow):** a few pigeons (1 in 9) on the West Side between 29th and 38th wear bright leg bands. `WildlifeView.banded`, also in the worker snapshot. Photo mode highlights them.
- **Density:** High at rush peaks at about 230 animals visible (pigeons, rats, a dog), with 10 startles and 28 rat scatters in 10 minutes. Feeders in the parks.
- **Test:** at 07:30 around Herald Square, coop flights happen and banded birds are seen.
- **vs GTA V / VI / RDR2:** GTA V's pigeons are street dressing that scatters. RDR2's birds fly real routes and react. Ours add the period detail: rooftop coops flown by their keepers, the sight over 1970s Manhattan tenements.

## Vendors: the coffee van, Grand Central, quest dressing (STREET_VENDORS pass)
- **Coffee van (`coffee_van`, vehicles' `van_coffee`):**
  - Where and when: 05:30–10:30 in the Garment, Fur and Flower districts and by Penn Station.
  - It parks in the kerb lane with its serving hatch (+x side) to the kerb. The vendor stands inside at the hatch (`pedId`, onRoad, facing the sidewalk), and the queue of up to 6 forms on the sidewalk beside the hatch.
  - Its kerb space is reserved (`Parking.reserve`), so no parked car sits under it, and freed when it leaves. VendorView: `prop: 'van_coffee'`, `cartX/Z/Yaw` = the van.
- **Grand Central:** a new district (Vanderbilt to Lexington, 41st–45th) brings shoeshine stands and flower stands to the terminal block; newsstands were already everywhere.
- **Quest dressing:** `setVendorDress(vendorId, dress, variant?)` puts vehicles' VendorDressing on the view (`dress`), with an optional brand-variant override. This covers foreshadow states such as Whose Corner's half-carts and Vito Again's second apron. `null` clears it.
- **Audit against the brief:** types, schedules, arrival and departure, weather, queues, calls, change-making, wrappers, gunfire ducking and fleeing, shouting at reckless drivers, police moving peddlers on, and monte crews bolting are all live.
  - Not yet: the soft-pretzel man walking with a basket, and an argument between two vendors over a corner (narrative's permit-fight beats).
- **Test:** dawn in the Garment District has a coffee van (with sales) and no parked car under it.
- **vs GTA V / VI / RDR2:** GTA V's food carts are static props with a buy prompt. RDR2's stores and camp vendors keep hours. Ours keep hours, arrive and leave, queue, and react, and the coffee van serves the garment workers at dawn.

## PIT runs (`ram` goal; gameplay's pursuit role)
- **Behaviour:** `setPoliceGoal(id, {kind:'ram', target})` tails like `pursue`, wrong-way runs included.
  - Trigger: the target is fast (> 6 m/s), 8–22 m ahead on roughly the same line (heading within about 40°), and nothing else (cars, people in the road) is between. One try per 10 s.
  - The car then leaves its lane (state `ramming`) and drives for the target's rear quarter on its own side. Its turn rate is limited, so it comes in at a shallow angle, closing at 3–5 m/s.
- **Events:**
  - `policeRamStart`.
  - On contact, `policeRam {id, target, x, z, relSpeed, angleDeg, side}`. Gameplay's carCollision classifies it; the spin is physics.
  - `policeRamEnd {why: contact | timeout | blocked | lost | rejoin}`.
- **Rejoining:** the car rejoins the nearest lane running its way, keeping its true sideways offset (which eases out), so there's no teleport. It gives up after 4 s, or the moment anything else gets in the way.
- **Test:** 6 chases with `ram`. Seeds 1974 and 7: 1 try → 1 contact each, 0 overlaps with traffic. My kinematic target rarely lets the unit get close; gameplay's pursuitHeadless gives real counts.
- **vs GTA V / VI / RDR2:** GTA V's cops PIT freely. Ours only when the way is clear and the suspect is fast, then back into the lane: a 1974 radio car's desperate move, not a routine one.

## Loose horses (`src/sim/horse.ts`; side quest "The Runaway from the Garden")
- **API:** `spawnHorse(x, z, variant?)`, `horseLure(id, {x,z} | null)`, `horseLead(id, actorId | null)`, `removeHorse(id)`, `horseStates`.
- **Views:** with the wildlife (`species: 'horse'`; states stand, graze, walk, trot, bolt, eat, led), so it's in the worker snapshot too.
- **Spooking:**
  - Triggers: gunfire or threats, a horn right beside it (8 m: Midtown honks all day), a car brushing past fast, someone running at it.
  - Below calm 0.3 it bolts at 8 m/s away from the fright for 3–6 s, along the streets. A new fright while bolting just turns it.
  - Calm recovers when nothing troubles it.
- **Herding:** someone walking up within 8 m moves it on, away from them (a trot inside 4 m), so the player steers it by where they stand.
- **Sugar lure:** a horse within 18 m that has stopped bolting (calm above 0.25) walks to the sugar, as close as the ground allows, and eats; calm climbs fast. Sugar beats being herded. `horseLead` then has it follow the player at a walk.
- **Ground:** it stays on open ground, roads and sidewalks, turning off a wall rather than into it.
- **Others:** drivers and pedestrians treat it as a large actor (stop, step aside), and pigeons scatter from it.
- **Events:** horseSpooked (at most every 3 s), horseBolt, horseLured, horseLed, horseCalm.
- **Test:** the player sprints at it (bolt), stands off, holds out sugar (it eats), then leads it; never inside a building.
- **vs GTA V / VI / RDR2:** RDR2's horses are the gold standard (bonding, fear, calming). Ours is the loose-horse slice of that: fear, herding, the sugar lure, being led. The mounted-police archetype stays a rider on the sidewalk, without horse physics.

## Personal space at corners (engine screenshot: people piled on the player)
- **The player is a body in the separation pass:** nobody stands within 0.3 m of his radius.
  - If the corner taper pins someone against the edge of the band, they step back along the sidewalk instead of sideways.
  - Waiting slots skip the spot he stands on.
  - Walkers who can't get round him yet wait for the gap.
- **Waiting crowds leave a walkway:** people waiting to cross stand two abreast on the kerb half of the sidewalk, in rows back from the corner. The building side stays free for people walking past; the old four-abreast slots blocked narrow sidewalks completely.
- **Two people stopped face to face sidestep and ease past.** Same-direction queues still wait; a pure stop had frozen standoffs in dense crowds.
- **Arrival at an edge end counts only in the direction of travel.** Standing at the start of an edge isn't arriving back at the corner, which had put people following a route into `hold`.
- **Test (dense corner):** the player stands 90 s at the busiest crosswalk corner by Herald Square at 17:30, with 30–50 people within 8 m. Results:

  | Seed | Close pairs (< 0.4 m) per sample | Samples with someone within 0.55 m of the player | Closest to the player |
  |---|---|---|---|
  | 1974 | 0.09 | 1 | 0.5 m |
  | 7 | 0.01 | 0 | 0.65 m |

  Before the fix: 543 samples with someone on the player, closest 0.04 m.
- **vs GTA V / VI / RDR2:** GTA V and RDR2 crowds keep a personal radius and part round the player. This now holds at crowded corners too.

## Walking given directions (narrative "Which Way's Up?")
- **API:** `walkDirections(pedId, [{turn:'straight'|'left'|'right', blocks}])`.
  - The person walks exactly that route from where they stand and the way they face, right or wrong: turns at the corner, crosses streets as needed, and counts block faces.
  - It returns the end point; `directionsDone {id, x, z, steps, walked}` fires on arrival. A dead end cuts the route short, so `walked` is less than `steps`.
  - Someone following directions waits out a stubborn crosswalk (400 s) instead of wandering off.
- **Test:** straight 1, left 1, right 1 from a walker near Herald Square. They arrive: 514 s on seed 1974; 1000 s on seed 7, where a crosstown block is 250 m.

## Horns (user: "too loud and constant") and ambient lines (narrative)
- **Horns, GTA V-style occasional:**
  - Impatience honks (queue, green light, cut-off, pedestrians) sound only within 120 m of the player, from a shared budget of about one per 10 s (bursts of 2). The follow-on honks of a chain join without spending it.
  - Collisions, near misses, road rage and gunfire always honk, but gunfire and threats now get only the nearest 2–3 cars, not every car in earshot.
  - Result: about 8 honks a minute near the player, down from about 1,000; about 190 citywide in 10 minutes, down from about 6,000. The test caps it at 12 a minute.
- **Ambient lines:** every 1.5–3 min, someone standing or walking within 12 m of the player says a line, and the context picks itself:
  - `brownout` when a signal near them is dark;
  - `rain`;
  - `heat` at 90 °F or more;
  - `night` after 22:00;
  - `idle` otherwise.

  Event: `pedGreets {ambient: true, ...}`. About 4–5 lines in 10 minutes.

## Responders: more fixes found with the new traffic
- Fender-benders never happen within 35 m of a lane's start, so they don't block a junction's exit.
- **Gridlock tie-break:** two vehicles at their lines, each waiting for the other's body to clear its turn path, let the lower id go first.
- A bus that has waited 15 s may enter behind a slowly moving queue with a start of room; it never gets a whole bus-length.
- A responder stuck in a junction within 90 m of the scene sends its crew out on foot.
- Responders never start on lanes that begin beyond the playable edge.
- Off-peak Flatiron response on seed 7: from never to 16 s.

## Cutoff cars, narrative events, RIZO 147
- **Cutoff cars:**
  - `goto {block: true}`: on arrival the car parks across the lanes like a roadblock. Gameplay sends it on every cutoff goto.
  - Wrong-way runs now also apply to urgent siren `goto` (police only, more than 40 m out: the cutoff role) and to `boxIn`, as well as `pursue`/`ram`.
- **Vendors:** `vendorClosedDays(id, n)` (ev_cart_fire lost: the stall stays away n game days, counted by midnights) and `vendorFreeDays(id, n)` (saved: `VendorView.free`).
- **Block goodwill:** `addBlockGoodwill(x, z, n)` shifts the block's standing in the memory module (narrative's ev_stoop_opera).
- **Tourist crowds:** scenario `tourists` (a new `npc.tourist`: camera and street map), 4–7 people looking up, taking photos and reading the map. Placed 10:00–19:00, dry, out of sight, at:
  - the library steps (42nd & 5th);
  - the Empire State corner (34th & 5th);
  - 43rd & 6th;
  - Madison Square Park.

  They're the crowd for ev_light_fingers.
- **RIZO 147 (moving subway cars):**
  - `subwayTrains()`: every train on the lines now, straight from the timetable. Each has an id (line:dir:cycle, stable for the run), its position interpolated between stations (y −9), heading, `atStation` while dwelling, cars, and `art`.
  - `paintTrain(line, dir, artId, car)` puts whole-car art on the next train to start that run and returns its station times, so narrative can time it to the player.
  - Interiors and the engine show it at platforms.
- **Crowd jams:** a jaywalker lands at a jittered point on the far kerb (two crossing together don't converge). Someone stopped who isn't queueing our way (face to face, or turned to the crossing) is stepped round at 0.3 m/s instead of frozen behind.
- **Tests:** painted train (at all 3 stations on time, art carried), tourist crowd (5–6 people), vendor closed for days, goto block.
- **vs GTA V / VI / RDR2:** GTA V's subway is a timetable you ride; ours is timetable-true too, with a painted car narrative can cue. RDR2's tourists and onlookers gather at landmarks; so do ours, for the pickpocket event.

## Step budget, round 2 (oversight: comfortably under 1.7 ms, CPU-profiled)
- **Profile (bundled build, per-line ticks):** the hot spots were the agent-grid `Map` lookups (walkers' neighbour search, lookAhead, separation, queries) and `Math.hypot` in the inner loops.
- **Changes:**
  - `AgentGrid` is a flat array of cells over a fixed box around the city (points outside clamp to the border cells; callers already filter by distance).
  - The walkers' neighbour scan is a plain loop over the cells instead of a callback.
  - A two-argument `hyp()` (a square root) replaces `Math.hypot` across the sim; it's several times faster in V8.
  - Squared distances in the per-step despawn checks.
  - The update LOD now treats someone as crowded only within 1.0 m (was 1.8 m), so more out-of-sight walkers step at half rate.
- **Result:** test:sim High step avg 1.63–1.67 ms (was 1.9–2.1), p95 about 2.3 ms; profiling bench about 1.55 ms.
- **Gridlocks found on the way:**
  - Cross traffic held its line for an ambulance parked on scene (siren on, still within 40 m of its line), freezing 7th Avenue at 42nd. Now only a driving siren unit that's moving, or only just stopped, claims a junction.
  - Riders surfacing from the subway wait below while 5 or more people are on the top step.
  - A unit on scene with room to spare pulls toward the kerb so traffic can squeeze by.
- **Known:** the corner of 34th & 7th by Penn Station mills slowly at the late-morning peak. Walkers get through, but slowly (the directions test's walker takes about 20 min there on seed 7). Next on the crowd list. (Round 1 of the fix: see "Corner milling at Herald Sq / 34th St".)

## Subway ridership and car loading (oversight queue 2)
- **Loads:** each train run (id line:dir:cycle) carries riders.
  - It arrives at the first station in the modelled stretch with a through-load from beyond the map that scales with the time of day.
  - At each call a share alights (more at the rush), then the platform boards up to the train's crush capacity (10 cars × 180; PATH 6 × 140). Anyone left behind waits for the next train.
- **Views:** `subwayTrains()` has `riders`, `loadFactor` (riders over the nominal 60% of crush) and `carLoads` (the middle cars, by the stairs, fill first).
- **Events:** `trainArriving` adds `train`, `riders` and `leftBehind`.
- **Test:** the painted train is carrying riders (seed 1974: up to 724) with one load per car.

## More fixes found with the new timings
- **Flatiron lane data:** Broadway's connector 1819 runs about 0.8 m from Fifth Avenue's kerb lane 547 for 8 m.
  - Cars don't pull over into a kerb strip that another movement's path crosses; this is static per lane and cached.
  - Cars don't start a lane change within 45 m of a siren.
  - Siren units in a junction brake for any other vehicle's body on their path.
- **On-scene arrival:** a unit that stops just past a junction mouth (half its length plus 0.5 m) still counts as arrived. A cutoff car had stopped a few centimetres short of the old threshold and never parked.
- **Known:** a lanes.ts pass should split or drop connectors that overlap a lane (no conflict data covers connector against lane).

## Sidewalks: no more conga lines (spawn camera, Madison Square)
Oversight's report: in the deployed preview, the new-game spawn showed crowds marching in single file.
- **Cause:** the walking band was symmetric about a path placed nearer the kerb, so most of the building half of every sidewalk was never walked on.
  - Band width ran from 1.4 m (p10) to 3.0 m (p90), on sidewalks up to 6 m wide.
- **lanes.bin** gets a new `WBND` section: for each sidewalk edge, the walkable reach toward the kerb and toward the buildings.
  - It is validated against building and roadway polygons along the whole edge.
  - The total band now runs 2.1 / 3.0 / 5.0 m (p10 / p50 / p90).
  - Old readers skip the section; old files keep the symmetric band.
- **Where people walk:**
  - Slow walkers and window shoppers keep to the building side.
  - About 1 in 10 keeps to the kerb.
  - The rest keep right, which gives two-way flow.
  - Fast walkers keep nearer the middle, where they can pass.
  - Walking speeds now vary by ±22%.
- **Groups:** couples and friends walk 2–3 abreast and pick the same turns at corners.
  - The share depends on the hour: 32% in the evening, 10% at rush hour.
- **Personal space:** each walker keeps their own distance, 0.7–0.95 m.
- **Corners:** people wait in a loose staggered cluster, 3 abreast with jittered spots and the building side left free. They then cross as a spread group, not in ranks.
- **Measured at the spawn camera** (18:00, seed 1974, 60 s). Bins run from the curb to the building, as % of walkers:
  - Before: `0 9 26 18 24 17 3 2 0 1`.
  - After: `2 5 13 16 18 19 9 7 6 4`.
  - Mid-block nearest neighbour, 10th percentile: 0.60 → 0.77 m.
- **Round 2 (live build: about 40 people nose to tail on the park side of 23rd, most in the same pink shirt):**
  - **Outfits:** `PedView.variant` had only 8 values, and the crowd renderer dresses people from `hash(variant, k)`, so there were 8 looks per archetype.
    - Variants now come from about 16 million values.
    - At spawn the sim mirrors the renderer's hash and picks the candidate whose outfit template and clothing hue differ from same-archetype people within 12 m. No more matching shirts in one group.
  - **Overtaking:** a faster walker used to trail a slower one at 1.3 m forever, which formed the files. Now they pull out and pass on the left, mid-block only, never in a corner's taper.
  - **Spawn spacing:** the first frame keeps 0.8 m between everyone placed.
  - **Corner crowds:** people waiting to cross keep 0.68 m apart, which gives a loose cluster.
  - **Give-way:** two walkers about to pass through each other (corners funnel everyone through one point): the one with the higher id slows.
  - **Dead-end stubs:** nobody strolls into one just to turn round. This cleared a 50-person jam on Broadway's stub at 42nd.
  - **Perf:** every ped is created with the same object shape, so the hot loops stay monomorphic. High step time: 1.65 → 1.02 ms on seed 1974, 1.07 ms on seed 7.
  - **Before/after** from the new-game spawn camera (local build, headless Chromium, 18:47): `docs/conga_spawn_before_after.jpg`. Top-down plot: `docs/conga_before_after.png`.
- **Test:** `sidewalkSpread` checks:
  - the curb third and the building third each hold at least 12% of walkers;
  - the middle third holds at most 70%;
  - flow runs both ways;
  - the crosswalk outer thirds each hold at least 15%;
  - companions make up at least 8%;
  - the mid-block nearest neighbour p10 is at least 0.68 m.
- **vs GTA V / VI / RDR2:**
  - GTA V's sidewalks spread people by "wander" nodes but rarely show groups walking abreast.
  - RDR2's towns have companions and window shoppers on the boardwalks.
  - We now get lane-by-pace flow, browsers on the building side, and couples abreast on 1974 Manhattan sidewalks.
  - Still missing against GTA VI's dense crowds: chatting pairs that stop together, and corner crowds that spill around the corner's full area. Corners are still a point in the walk graph.

## Corner milling at Herald Sq / 34th St (round 1): the Walk is used again; the corner itself is next

**Measured:**
- The directions-test walker on seed 7 was at 797 s at 11:00. Its corner trace:
  - 138 s waiting at one corner, then 95 s shuffling within 0.8 m of the kerb.
  - It went back to waiting, then 126 s at the next corner.
- An area probe (`scratchpad/prof/mill.mts`, everyone within 110 m of Herald Sq, 5 min at 11:00):
  - 46–51% of walker samples were stalled (v < 0.1).
  - 618 stalls lasted over 10 s.
  - Crossing waits: p90 98–111 s.

**Root causes found, in order of size:**
1. **People never used the Walk.**
   - On the walk signal, waiters were still held back for any car anywhere in a conflicting junction connector, any
     car within 35 m on the approach, and any turning car within 25 m.
   - At Herald Sq's long junction connectors that is nearly always: about 160k blocked waiter-frames during Walk vs
     638 clear ones.
   - Now, on the walk signal (`trafficClearForCrosswalk(…, walkPhase)`), they wait only for:
     - a car in the junction that hasn't yet passed this crosswalk;
     - an approaching car that can't stop short at 3 m/s²;
     - a turning car that is about 1.5 s out.
   - Drivers short of the junction already yield to people on a crosswalk (traffic.ts), and a car already in the
     box keeps the crosswalk until it's past (letting people out in front of it gridlocked the network:
     moving fraction 0.03).
2. **The corner is one point.**
   - Every turn and crossing has to reach the walk node. The band tapered to ±0.3 m there, so a two-way crowd
     (people stepping up to cross vs people stepping off the crosswalk) met head-on in a 0.6 m throat.
   - The throat is now ±0.75 m (`CORNER_MIN`).
3. **Stopping dead behind anyone standing.**
   - Someone standing and facing your way stopped you completely, so stalled walkers stopped the walkers behind
     them.
   - Now only a queue, or the crowd waiting at the corner you're heading to, stops you. Anyone else standing is
     stepped round and edged past (0.3 m/s once you're aside). Behind a moving person you drop to half their pace
     instead of 0.
4. **Crush spawn.**
   - Two blocks by the Herald Sq subway exits held 144 of the 271 people on sidewalks in the area (edge 441:
     65 people on 29 m × 3 m, 0.75/m²).
   - They pile in at the corner and stay; this is the dynamic in 2, not where people spawn.

**Results** (Herald Sq, 11:00, seeds 7 / 1974):

| Metric | Before | After |
| --- | --- | --- |
| Crossing wait, mean | 48 s / 37 s | 35 s / 32 s |
| Crossing wait, p90 | 111 s / 98 s | 63 s / 64 s |
| Crossings completed in 5 min | 373 / 318 | 383 / 339 |
| Directions walker, seed 7 | 797 s | 639 s |
| Directions walker, seed 1974 | 186 s | 185 s |

test:sim passes on both seeds.

**Not fixed yet: the corner deadlock itself.** Stalled walkers are still about 43–46%. Probes showed that letting a
walker stuck within 2.5 m of a corner hand off to its next edge from where it stands (with the body gliding onto the
new path over 0.4 s instead of jumping) drops that to 22–30%, with corner stalls at about 1%. That variant isn't in
yet: it made the corner-crowding test, off-sidewalk check and network flow swing too much between runs to call it
green. It needs:
- a corner-area model, where the hand-off projects onto the next edge so no glide crosses a kerb radius;
- a longer, multi-seed corner-crowding test window. HEAD itself scores 0.11–0.60 tight pairs across seeds
  1974/7/42/99 against a 0.5 limit.

**Test change:** the fender-bender check now runs until an incident that has started has played out (up to 420 s).
When one starts depends on the traffic; on seed 1974 it began at 204 s and was due to end at 253 s.

**vs GTA V / VI / RDR2.**
- GTA V's peds cross on the Walk and cars nudge through turning; its corners are open navmesh polygons, not graph
  nodes, which is the model our corner hand-off is moving toward.
- RDR2 handles dense crowds (Saint Denis) with per-ped patience and shoulder-checks; our edging past standing people
  is the first step of that.
- What we have that they don't: the walk-phase gate is tied to the same signal timing the cars obey. A NYC Walk
  phase empties a 50-person corner crowd onto the crosswalk while turning traffic waits at the line.

## Corner milling at Herald Sq (round 2): the corner is open pavement; walkers stop standing in files

Probe: Herald Sq, 11:00, 6 sim-minutes (1 warm-up), walkers on sidewalks within 110 m, mean of seeds 7 / 1974 / 42 / 99.

| | cc75afb4 (round 1) | round 2 |
|---|---|---|
| walkers standing still (v < 0.1) | 43.1 % | 19.6 % |
| walkers mean speed | 0.38 m/s | 0.66 m/s |
| stalls longer than 10 s (per seed) | 449-514 | 65-117 |
| crossing wait mean / p90 | 34 / 65 s | 34 / 67 s |
| corner test, tight pairs per sample (8 seeds x 180 s) | 0.69 | 0.61 |

What was wrong (traced by following each stalled walker to the head of their file):
- **Sidestep targets were in the wrong frame.** "Step 0.7 m aside of the person ahead" used their offset relative to me as an absolute band position, so people often stepped back into the line. Fixed for the standing, slow-walker, back-of-person, oncoming and player-avoid rules.
- **Face-offs.** Two people stopped nose to nose each waited on the other: 27 % of stalled files ended in a cycle. Now each steps to its open side and eases by. Oncoming walkers pass on the side that's already open instead of always crossing over to the right.
- **One crowded block.** Spawns and the "stay near the focus" routing left 57 people on the 29 m block by Herald (0.66/m²) with 0.02/m² round the corner. Route choice now steers away from a block above 0.15 people/m², as people do.
- **The corner was a single 1 m throat.** Everyone had to pass the corner point. At a block corner (two sidewalks meet; 433 nodes) the building side is now open pavement, and a walker turning the corner is handed on from where they stand (projection onto the next sidewalk, no jump). People heading over a crosswalk choose their way 3.5 m out and line up with it. Stub ends narrow on both sides.
- **The waiting crowd walled the corner.** Someone not waiting for the light now eases through people waiting ("excuse me"; they shift) instead of stopping behind them. Walkers held up behind that crowd and going over too join it where they stand. Waiters aren't jostled into the corner square.

Tests: the corner-crowding test now runs 4 sims (seed, +101, +202, +303) x 180 s and checks touching pairs per person, pooled. One 90 s run swung 0.1-1.1 pairs per sample by seed, and cc75afb4 itself failed seed 99 (and a 0.14 m player distance on 2277). Threshold 0.035 against 0.017-0.024 measured. Road rage and the grudge's "forgiven" greeting get up to 420 s / 40 s, rather than passing or failing by chance.

Found on the way (traffic): a car following a vehicle into a link picked the nearest centre, not the nearest tail, so it drove 0.7 m into a 12 m bus with a cab's centre nearer (397 overlap samples on seed 7). It now takes the smallest bumper gap among the next vehicles.

Strip: docs/herald_corner_round2_strip.jpg, street level by the subway rail, before/after, 6 frames 2 s apart. In-browser, after about a minute of sim, the frames differ less than the numbers. The browser corner hasn't built up the 10-minute crowd yet.

vs GTA V / VI / RDR2: GTA V's ambient peds never queue at corners at all (they spawn round you and wander); RDR2's Saint Denis crowds do push past each other with shoulder checks, which is what "excuse me" approximates. Herald now reads as a moving crowd that waits at the kerb, closer to RDR2 than GTA V. GTA VI's dense Vice City crowds are the bar: we still have one walking line per sidewalk side and no shoulder-turn animation when easing past.

## W 22nd St at 15:00: the sidewalk walked one way

Oversight flagged characters' board 110b: on W 22nd St the far crowd walked in single-file lines hugging the kerb,
evenly spaced, with people passing through each other. It asked for spread across the sidewalk, zero
interpenetration over 60 s at 400 people, 20–30% in groups of 2–3, and some idlers.

**Board 110b isn't the sim.** It comes from characters' `StreetTest` scene. That scene places its own stand-in
walkers along fixed lines with no avoidance, "until the sim's AgentView feed is merged".

**The sim had its own problem at that spot.** Measured from the board's camera (on the sidewalk, looking east down
the block), 60 s at 15:00, 400 people:
- **Direction:** 100% of walkers within 60 m walked toward the camera.
- **Lateral spread** (kerb / middle / building): 0.52 / 0.39 / 0.10.
- **Groups:** 26% after 2 minutes, falling to 2% by 6 minutes.
- **Overlaps:** none under 0.4 m.

**Causes.**
1. **The block is fed from one end.** W 22nd is a 286 m block. Its west end lies outside the 150 m ped field, and
   new walkers never appear in view inside the fade distance. So the block near the camera fills only with people
   entering from the east end, walking west toward the camera.
2. **The cull removed the other direction.** `cullPedsBehindView` despawned walkers behind the camera, including the
   ones walking away from it, which are the only ones who could turn back.
3. **Groups drained away.** Groups only formed at spawn. Once the crowd reaches its target, few new walkers appear,
   so groups that left the field were never replaced.

**Fixes (src/sim/peds.ts).**
- **Recycling at the field edge** (`recyclePedsAtEdge`, GTA-style). A plain walker heading out past the field radius,
  out of sight, turns round and walks back instead of walking off to be despawned. A group turns with its leader.
- **Turning instead of culling.** Behind the camera and out of sight, a walker heading away is turned round rather
  than despawned. One already heading the way the camera looks is left alone. Groups are never culled.
- **Spawns behind the camera** mostly face into the view (80%).
- **Company forms on the street.** A single walker who turns round out of sight may fall in with another single
  going the same way within 8 m, at the hour's group rate. Off-peak group rates are raised to 0.26 (lunch 0.30,
  evening 0.34).

**After, same camera.**

| | Seed 1974, 6 min | Seeds 7 / 42 / 101, 3 min |
| --- | --- | --- |
| Walking away / toward the camera | 51–63% / 37–49% | 40–45% / 55–60% |
| Kerb / middle / building thirds | 0.33–0.41 / 0.40–0.49 / 0.15–0.27 | 0.29–0.40 / 0.41–0.50 / 0.09–0.25 |
| In groups of 2–3 | 0.14–0.23, holding | 0.10–0.22 |
| Idlers | 11–19% (queues, hailing, vendors) | 15–22% |
| Overlaps under 0.4 m in 60 s | 0 | 0 |
| People within 60 m | 31–38 (was 22–25) | |

Board: docs/w22_sidewalk_flow_1500.jpg. Real game, local build, the sim fast-forwarded 4 minutes at the camera,
before and after.

**Still open.**
- Groups at 10–23% against the 20–30% asked; seed 7 at 3 minutes is 13%.
- The building-side third is still thin on some seeds (0.09).
- People don't stop to look in windows yet. Storefront spots are used by loiterers only.

**vs GTA V / VI / RDR2.** GTA V recycles ambient peds at the edge of its population zone and spawns them heading into
view. That is why its sidewalks read as two-way however long you stand still, and it is what the sim now does.
RDR2's Saint Denis adds window-shopping stops and conversations that form between strangers; we have the pairing,
not the stops yet. GTA VI's crowds are denser, with more cross-traffic in and out of doorways. Doors here already
take people in and out (doors.ts), but rarely on a plain block like W 22nd.

## W 22nd St at 15:00, part 2: the second sidewalk, a fuller near street, High at 650

**The missing sidewalk.** W 22nd's far-side sidewalk from 6th Ave to Broadway is back: 289 m, a walk edge of its own.
- Both of its corners sit on the open side of a T-junction where the avenue is cut at the playable edge. The avenue's
  road polygon runs on past the cut, so the kerb-line corner fell inside it, and the validator dropped the whole block.
- **Pipeline fix:** a straight-through corner (about 180° between the arms) that lands in a roadway now slides out along
  its arm's kerb line to the first point with 0.9 m of sidewalk all round. 33 corners moved.
- A crosswalk over the arm the corner did not slide along is dropped; it would cut across the junction. Crosswalks
  that touch a slid corner are ±0.6 m wide, not ±1.2.
- Walk graph: 1,024 edges, was 975.

**The near street.** At this camera, inside the cone, the 30 m bands held 9, 13, 97 and 133 people: a sevenfold jump at
60 m, the fade distance, since no one appears in view nearer than that.
- **Shop doors:** walkers the behind-camera cull removes (about 60% of them, within 120 m) come back out of a shop in
  view instead, at the building line and 15 m or more from the camera. The pool size is unchanged; people move from
  where nobody looks to the street the camera sees. GTA V feeds a street from its doorways the same way.
- **Doors:** a door exit with the pool full takes the place of a plain walker out of sight. At peak the pool sits at
  its cap, and door exits had stopped.

**High pool 400 → 650** (main.ts, sim and crowd renderer), on characters' crowd perf work (1a1a55b7 / 02f39288).
- The ped field is now sized for 400 and fills denser as the pool grows (0.45 per metre × pool / 400), not wider.
  Before, 650 just pushed the field out to 165 m.
- Sim cost at this camera: 2.1 ms a step at 650, against 1.1 ms at 400.

| W 22nd, 15:00, in-cone within 60 m | 400 pool, before | 400, now | 650, now |
|---|---|---|---|
| people (headless, mean of 120 s) | 22.3 (14.6 with one sidewalk) | 29.2 | 34.8 |
| sim people in frustum within 60 m (browser) | 15–26 | – | 32 |

**Re-shot board:** `docs/w22_1500_reshot2_0.jpg` and `_1.jpg`. The crowd renderer draws 293 instances. Frame 0 shows
about 16 people (8 within about 20 m, then down the block and on the far sidewalk); frame 1 about 13.

**Also fixed on the way, each surfaced by the new walk graph:**
- An exit lane that runs on past the playable edge (E 23rd, 23 m beyond) now drops its cars at the edge, not at the
  lane's end.
- A follower in `hold` whose target was on the same block never walked back to them. It now walks.
- A wrong-way police run met a truck head-on and stopped inside it.
  - The unit now counts the oncoming car's closing speed in its gap and looks 20 m further ahead.
  - Ordinary traffic sees a closing wrong-way unit 2.5 s ahead.
- Test harness only:
  - The PIT chase starts with the target pulling away from a standstill and the unit 14 m behind, so it tests the
    manoeuvre, not where the RNG put them.
  - The hand-off test now picks its reference walker on a sidewalk, not a crosswalk.

**vs GTA V / VI / RDR2.** GTA V spawns peds into view at doorways and alley mouths, and never mid-pavement; ours now
does the doorway half. Its density at a Vinewood side street reads at about 0.3 people per metre; this block is now at
0.28–0.31 within 60 m (about 0.52 within 120 m at 650). GTA VI's trailer streets are denser still, which is the
Herald / 34th St district profile still to come. RDR2 adds the stop-and-look-in-the-window beat; that is the next
crowd item with groups.

## W 22nd St at 15:00: the empty frame, measured at the board's camera

Oversight's frame at W 22nd and 5th Ave (cam −116.3, 47.2, yaw −96°, Friday in June, 15:00) showed nobody at t and
three people at t+6 s, with no moving cars. That was three separate problems, each measured at this camera.

**1. People: simulated, but not drawn yet.** In the browser build (High, 400 people), after 4 min at this view:
- 200–203 sim people are inside the camera frustum. Within 60 m: 36, of which 24–26 are in the frustum (14–20 within 30 m).
- The crowd renderer drew **0** instances for the first seconds after load: the mid/far stand-in templates are still
  baking, and until then only the near ring of 8–10 full Characters is visible. Ten seconds later it draws 198–200
  instances in 42–44 meshes. There is no cap or pool limit below the sim count.
- The empty "t" frame was taken in that window. The new capture polls `crowdInstancesDrawn` before shooting. In the game,
  the first seconds after a load or teleport can show only the near ring (characters: bake before reveal).

**2. Density against the hour profile.** 15:00 is 0.85 of the peak hour profile, so the pool target is 340 of 400,
and the sim holds 340. At this camera, 120–240 s after arrival:
- 0.29 people per sidewalk metre within 60 m (about 33 people) and 0.24 within 120 m.
- The design fill is 0.45 × 0.85 = 0.38, so the 150 m field holds 63–76% of it: pool-limited, not empty.
- About one person every 3.5 m of sidewalk is a plausible figure for a Ladies' Mile side street in 1974. By then the
  district's shopping had moved uptown, and a Fifth Avenue peak runs about 0.8 per metre.
- Weighting spawns harder toward the view (cone 1.4 → 1.8) did not raise the near count: walkers never spawn in view
  inside the fade distance, so the near field fills only by walking in. Reverted.
- **Found:** the walk graph has **no north sidewalk on W 22nd** between 6th Ave and Broadway (286 m). Both corner nodes
  on that side sit inside the cross streets' roadway raster, at skewed junctions, so the validator drops the whole edge.
  Moving bad corners up to 4 m did not reach good ground and destabilised door traffic, so that change is reverted.
  It is the next pipeline item. In this framing the far side is mostly hidden behind parked trucks anyway.

**3. No cars: the lane graph pruned the block.** `tools/pipeline/lanes.ts` keeps only the strongly connected road
network. The cluster at the southern playable edge (W 22nd east of 6th Ave, 5th Ave below 23rd, E 22nd, Broadway near
23rd) drains out of the map and has no way back in, so the prune treated it as a sink and deleted it. That left no lane,
and so no kerb for parked cars, within 40 m of this camera.
- **Fix:** any lane group ending within 60 m of the playable edge and reachable from the kept network is now an
  **exit**, as the annex edge already was. Groups feeding those exits are revived too.
- Result: 873 lanes (was 841), 20 exit lanes, 39 dropped (was 71).
- At this camera now: 7.9 cars on average on W 22nd's lane in view, 21 different cars in 4 min, and 68 parked
  cars within 150 m (24 in the frustum).
- The sim already drives a car straight past the end of an exit lane and removes it at the edge. The headless
  off-lane check now measures from the extended last segment there.

**Tests touched by the new graph, fixed rather than loosened:**
- **The test's scripted car ran every red light.** Its loop now crosses the reconnected junctions, so it collected
  near-miss honks: 13–15 a minute against a cap of 12. It now stops at red and yellow like a driver, and horns are at
  9.7–9.9.
- **The PIT test passed on one lucky contact in 6 chases.** The target ran every light and went 0 → 11 m/s in a frame,
  so the unit was never 8–22 m behind a fast target.
  - The target now stops at lights and pulls away at 3 m/s². PIT chases run in light traffic (20 cars), so they test
    the manoeuvre rather than the queues.
  - In the sim, a ram may now start from 5 m behind, not 8: a unit right on his bumper goes for the quarter too.
  - The closing speed scales with distance, 3–7 m/s, so a try from 22 m lands inside its 4 s window. Before, it timed
    out at 3 m/s.
- **A walker rounding a corner snapped 2.4 m sideways onto the standing player.** This was found by the corner test
  on seed 7, at 0.21 m against a floor of 0.3.
  - Cause: the player's body push reads the people grid from before the step, so the push missed the walker.
  - It now queries 3 m wider, for the player only, and also moves people stepping off a crosswalk onto his corner.

**Re-shot board:** `docs/w22_1500_reshot_0.jpg` and `docs/w22_1500_reshot_1.jpg`, 6 s apart. They show taxis, a
moving box truck and parked cars along both kerbs. On the near sidewalk there are 12–15 people at 2–60 m, including
two passing the camera, with more figures toward 5th Ave.

**vs GTA V / VI / RDR2.**
- **GTA V's road network** has no dead blocks at the map edge: every street is driven, because traffic paths are
  authored, not derived. Ours is derived from OSM, so the edge needed an explicit exit rule. It now matches.
- **Crowd reveal:** GTA V hides LOD swaps behind distance and never shows an empty street after a load, because the
  population is streamed in before the fade-in. Ours must bake crowd templates before the reveal (characters).
- **Density:** GTA VI's trailer streets look like about 0.4–0.6 people per metre, and ours is 0.29. RDR2's Saint Denis
  runs about 0.2–0.3 and feels busy because people stop, talk and shop. Windows, groups and the missing north sidewalk
  are the next levers.

## Street-crowd lag: measured at peak, then LOD

Oversight asked for numbers rather than guesses: sim, traffic and crowd cost per frame at the busiest hour and spot,
the top 5 costs, then LOD, with a budget of sim plus traffic under 3 ms per frame on desktop.

**How it was measured.**
- 17:30, the evening peak (pedDensity 1.0), at Herald Square and Madison Square, on the High (150 cars / 400 people)
  and Low (90 / 240) tiers.
- Node: 60 s of warm-up, then 60 s at 60 fps with the camera fixed. `Simulation.startProfile()` / `takeProfile()`
  time each section of `step()`.
- Browser: a local production build with the same hooks plus timers round the traffic and crowd renderers, in
  headless Chromium. That uses swiftshader (software GL), so it runs at 1–4 fps and the numbers are pessimistic.

**Before LOD, top 5 per frame at 60 fps.**

| Spot / tier | Total | p95 | Max | Top 5 costs (ms) |
| --- | --- | --- | --- | --- |
| Herald, High (Node) | 0.57 | 1.60 | 3.7 | peds 0.208, traffic 0.176, grids 0.030, separate 0.029, cull 0.017 |
| Madison, High (Node) | 0.61 | 1.77 | 5.0 | peds 0.286, traffic 0.111, separate 0.07, grids 0.03, cull 0.02 |
| Herald, High (browser) | ~0.73 sim | | | peds 0.57, traffic 0.39, grids 0.13, cull 0.06, vendors 0.05 (per 1/30 s step) |

In the browser at Herald High, rendering costs 0.34 ms per frame for traffic and 0.79 ms for the crowd (max 3.3). So
sim plus traffic was already about 1.1 ms per frame, under budget. The crowd renderer is the largest single cost; it
belongs to the engine.

**LOD.** Walkers go in `pedLod()` in peds.ts, cars in `lodV()` in traffic.ts. These tiers always get full rate and
full steering: anyone police, anyone on an errand, anyone not just walking, and anyone with someone within 1 m.

| Tier | Walkers | Cars |
| --- | --- | --- |
| near | within 40 m of the camera: full rate, full steering (2.4 m look-ahead, passing, giving way) | within 60 m, or in view: full rate |
| far, in view | beyond 40 m: full rate (no judder on screen), path-follow with contact avoidance only (neighbours within 1.1 m) | full rate |
| off screen, near | within 70 m: every 2nd step at 2 × dt | 60–150 m: every 2nd step |
| off screen, far | beyond 70 m: every 4th step at 4 × dt | beyond 150 m: every 4th step |

Off-screen walkers are thin at peak because `cullPedsBehindView` already moves the crowd in front of the camera.
About 65–80% of walkers are in the near tier, 10–25% in the far-in-view tier and about 6–10% rate-limited.

A first try dropped all neighbour checks for the far-in-view tier. test:sim then caught 215–259 sampled pairs walking
through each other, against a limit of 5. Keeping a 1.1 m contact ring fixed that.

**After LOD (Node, 17:30, 60 fps).**

| Spot / tier | Sim + traffic per frame | p95 | Max | Top 5 costs (ms) |
| --- | --- | --- | --- | --- |
| Herald, High | 0.52 | 1.62 | 3.0 | peds 0.232, traffic 0.132, separate 0.026, grids 0.024, cull 0.015 |
| Herald, Low | 0.32 | 0.89 | 2.6 | peds 0.108, traffic 0.102, grids 0.017, separate 0.012, cull 0.010 |
| Madison, High | 0.59 | 1.33 | 2.7 | peds 0.308, traffic 0.088, separate 0.040, grids 0.026, cull 0.015 |
| Madison, Low | 0.32 | 0.68 | 2.6 | peds 0.140, traffic 0.073, separate 0.017, grids 0.015, cull 0.009 |

All four are well under 3 ms. The worst single frame is now 3.0 ms, down from 5.0 (and a 14 ms outlier on Low).
Those were frames running 2 sim steps plus a GC pause; no single section causes them.

**Reading it honestly.**
- The sim was never the main source of the street lag: about 0.5 ms of a 16.7 ms frame.
- LOD mostly trims traffic (0.18 → 0.13 ms at Herald) and the worst-case frames.
- Peds barely move, because the near tier is where the crowd is.
- The next cost is in rendering: the crowd renderer (0.8 ms, spikes to 3 ms in swiftshader) and draw count. That is
  engine work; the sim can feed it a "far" flag per agent if the engine wants cheaper skinning beyond 40 m.
- Real-desktop numbers (rather than swiftshader) still need a device pass.

**vs GTA V / VI / RDR2.** GTA V and RDR2 use the same pattern: full AI near the player, simplified "dummy"
pedestrians and cars beyond a radius, low-rate updates out of view. Our tier radii (40 m / 70 m for walkers,
60 m / 150 m for cars) sit in the same range. GTA VI's dense Vice City crowds push much more onto GPU crowd
rendering than we can yet. Our sim budget is about 0.6 ms of 3 ms, so there is room to raise density when the
renderer can draw it.

## Hero doors: the kerb in front stays clear

Gameplay's first-hour bot found a parked car standing lengthwise in front of the Corwin's door (W 31st St), walling
off M1's entrance. It was legal, but the camera framed a car door instead of the hotel.

**Fix.** At load, the sim reads the 28 hero street doors from interiors' `interiors/index.json` (kind 'hero', via
its own `decodeIndex` / `unitDoor`). `setHeroDoors()` can replace them. At each door's kerb, no slot is filled
within 3 m either side of the opening:
- "at the kerb" means the slot lies out from the facade, within 12 m;
- "within 3 m" means along the facade, by half the car's length plus half the door plus 3 m.

The rule doesn't touch the kerb across the street.

**Result.**
- At the Corwin, the three near-kerb cars go, including `parked:-282115163` at (-282.1, -670.0); the cars across
  the street stay.
- Within 30 m of the 28 doors, cars go from 179 to 153.
- test:sim checks every hero door at 09:00, 14:00 and 22:00: no parked car in front.

**vs GTA V / VI / RDR2.** GTA V keeps mission-entrance kerbs clear with no-parking scenario zones. Same idea here,
driven by interiors' own hero door list, so a new hero gets a clear kerb with no extra authoring.

## Hero interior occupancy: people in the precinct, the ER, the bank, the lobbies, the cinema

**Contract.** Interiors lays role slots at full capacity (interiors bee9a79b: precinct 28, ER 32, bank 23, Arden 21,
Velvet Moon 517). The sim fills them for the hour and shows the most relevant few. The code is
`src/sim/occupancy.ts`; the Simulation API is:
- `interiorShown(id, worldSlots, streetDoors)` and `interiorHidden(id)`;
- `setInteriorTier('low' | 'medium' | 'high')`, `setCalendar(day, weekday)` and `setCameraHeight(y)`;
- `sim.occupants`, AgentView-shaped, also carried over the worker port.

**Who.** Staff (`staff_*`) and residents fill their slots whenever their hours say open:
- bank tellers 09:00–15:00;
- cinema house staff 12:00–01:00 by default;
- the precinct, the ER and the hotel desk all night.

Staff are the same people for the whole shift (06–14, 14–22, 22–06). The public fills by the hour:

| Role | Fill by time |
| --- | --- |
| ER waiting room | 30% at 4 am, 60% in the evening |
| Bank line | longest at lunch, and longest on a Friday |
| Precinct (desk line, complainants, detainees) | busiest at night |
| Cinema audience | by its showings (none at 10:00, the house at 21:00) |
| Bar stools | evening |

Other rules:
- Relatives stand only beside an occupied bed.
- The faces are a hash of (seed, slot, hour): leaving and coming back within the hour finds the same people.
- Story slots (Whitlock, Marcus, Rita, the screening leads), vehicle slots and the kerb ambulance are never filled.
- Adults only: no role describing a child is ever filled; the test checks every hero slot.

**How many are drawn.** The budget is separate from the street crowd: Low 10 (8–12 asked), Medium 20, High 40.
1. Priority-1 roles are always drawn (desk sergeant, triage nurse, head teller, guard, hotel clerk, cinema cashier).
2. The rest are ranked by camera relevance: distance, people in front of the camera count more, and people on the
   camera's floor count more.
3. A queue is drawn from its head backwards.
4. Hysteresis stops people swapping in and out as the camera turns.
5. People who change at the hour stay until nobody is looking.

**Life.**
- Queues are served by the slots that `serve` them.
  - Bank: the head goes up to the nearest free window. They step sideways out of the line first, then the line
    shuffles up.
  - Precinct: the head is at the desk already, so they're served where they stand.
- Service takes 1–3 minutes (35 customers in 10 minutes across 8 windows on a Friday at lunch).
- Served people walk out of the nearest street door. Newcomers join the back only where the camera isn't looking.
- Staff with `walk` make rounds: the charge nurse visits the bays, and the ushers move between the aisle heads. They
  stand beside a bed, not along it, on a spot that keeps clear of everyone else's post, and walk round people in the
  way.

**Test** (`tools/sim/occupancy.ts`, in test:sim; the fixture is interiors' hero slots dumped from bee9a79b).

For every hero, on Low and High, at 04:00, Friday 12:30 and 20:30:
- the tier's budget is never exceeded;
- every priority-1 role that is open is drawn;
- no non-person slot is filled;
- each queue is drawn from its head;
- no two occupants stand closer than 0.35 m.

Plus:
- the bank is shut at night, and its Friday lunch line is at least 4 long with at least 3 served in 10 minutes;
- ER relatives only stand beside occupied beds, and the waiting room is busier at 20:30 than at 04:00 (7 vs 3);
- the cinema is empty at 10:00 and its budget is full at the 21:00 show;
- the same faces return within the hour, and staff are the same within a shift.

Passes on seeds 1974, 7, 42 and 101.

**Waiting on.** Until these land, occupants appear only through the API (headless):
- **Engine** (`src/main.ts`): call `sim.interiorShown(id, it.slots(id), doors)` on `onBuilt`, `sim.interiorHidden` on
  `onUnloaded`, and `setInteriorTier` from quality, and draw `[...sim.peds, ...sim.occupants]` through the crowd.
- **Interiors:** `Interiors.slots()` should pass the new SlotOut fields through, and a world-space street-door query
  is needed.
- **Characters:** poses for `act:sitstoop` (seated) and a bed pose. `lie` uses the `down` clip for now.

**vs GTA V / VI / RDR2.**
- **GTA V:** interiors are mostly empty shells, with a few scripted peds in stores. The precinct and hospital
  interiors here have a working front desk and a waiting room that fills by the hour.
- **GTA VI (as shown):** busy interiors (clubs, stores) built from scenario points. This is the same model: authored
  slots and roles, with a budget and camera relevance deciding who is drawn.
- **RDR2:** a bank or saloon has staff on fixed hours and regulars who come back. This matches: the staff work
  shifts, the bank shuts at 15:00, the faces stay for the hour, and the line is served and moves up.

## Madison Sq at 20:20: the "parade line" was a deadlock, not a queue

**What it was.** Seed 7, 20:20, crosswalk 589 (park side of Madison Sq): the line along the park-edge sidewalk
(edge 366) grew to 59 waiting with a 108 s longest wait, and the Walk phase didn't drain it. Two causes:
1. **A cab stuck across the crosswalk for 107 s.** Its turning path (connector 1045) runs alongside the crosswalk
   for about 8 m, at a shallow angle. People stepped out after it entered. It stopped for them, and they stopped
   for it, with its nose half a metre from them. Both sides waited for ever.
2. **Crosswalk starvation.** In the Walk phase, any car on a turning path over the crosswalk that hadn't
   passed it yet held everyone at the kerb. With a steady stream of turning traffic, the Walk sign came and went
   with nobody crossing.

**Fixes (src/sim/peds.ts):**
- People in the road facing a car stopped in the intersection (stopped more than 1.5 s, on a turning path,
  not at the very end of the crosswalk) step out round the near end of it, then back onto the crosswalk.
  Cars at the kerb don't count.
- In the Walk phase, a car on the turning path now holds people back only if it is on the crosswalk or can't stop
  short of it. A slow turner further back yields and stops at the crossing (it already stopped for people within
  3.2 m of the crossing).
- **Queue cap.** People waiting per crosswalk are counted each step (`S.cwWait`). From the 7th waiter on, each
  extra one costs the crosswalk 1.0 in the choice of way. People stalled behind the crowd choose again every
  second, so newcomers go on round the block instead of joining a line 50 deep. Errands that need that
  crosswalk still go.
- **Population governor.** Subway exits, bus and cab drop-offs, and scenes all added people without checking the
  hour's target, and nobody ever left. At 23:00 there were 276 people against a target of 140. Now:
  - over 108% of the target, ordinary walkers out of sight (more than 30 m away, out of the view cone) go home;
  - drop-off spawns stop at 115%.

**Numbers (seed 7, 20:20, `prof/mad2`, 200 s; crosswalk 589):**

| | c749195d | now |
|---|---|---|
| longest line waiting | 59 | 16 |
| longest wait | 108 s | ~80 s (one full Don't Walk) |
| Walk phase drains the line | no (stuck cab; then 0 crossing on a Walk) | yes, every cycle |
| cab stopped on the crosswalk | 107 s | none |

**Crowd by hour** (seed 7, people within 60 m of the Madison Sq spawn, mean of samples from 60–120 s):

| hour | 08:00 | 12:30 | 17:30 | 20:20 | 23:00 |
|---|---|---|---|---|---|
| all people / hour's target (c749195d) | | 340/340 | | 285/260 | 276/140 |
| all people / hour's target (now) | 400/400 | 340/340 | 400/400 | 260/260 | 145/140 |
| within 60 m (c749195d) | 217 | 182 | 197 | 178 | 157 |
| within 60 m (now) | 217 | 171 | 197 | 132 | 107 |

**Red tops.** The sim hands out outfit variants evenly: 17–29 archetype/state mixes and about 250 distinct variants
within 60 m, with no variant more than 7 times. Garment colour is set in the crowd renderer: `crowdMaterial` rotates
each template's base colour by only ±0.45 rad (`iC.x`). So a template with a red base top always reads red-ish,
whatever the variant. Passed to characters: widen the top's hue range, or pick tops from a period palette per
variant.

**Before/after (same camera, 20:20 + 70 s):** `docs/madison_queue_before_after.jpg`. In the before frame, a car
is stopped across the crosswalk in the foreground. The 3x crops show the park-edge line.

**vs GTA V / VI / RDR2.**
- **GTA V:** peds and cars do mutually block at junctions; the game hides it by despawning stuck cars out of view.
  Here nothing is despawned in view: the people walk round the car, the way people do.
- **GTA VI (as shown):** its crowds read as dense but self-clearing. The queue cap gives the same read here: a
  corner crowd of about a dozen, then people go the other way.
- **RDR2:** town density follows the time of day strongly (Saint Denis empties at night). The governor now makes
  11 pm here a third of rush hour across the whole crowd, and about half near the camera, which is weighted to
  stay fuller.

## Pose census: the "fallen" walkers were eating (spawn camera, 18:45)

Oversight's frames showed one ped tipped nearly horizontal mid-walk and two folded double at the crosswalk.
The census decides between a sim state (stumble, shove, sit with no seat) and a clip problem.

**Method.**
- Every crowd clip was played through the crowd baker's own Animator and forward kinematics. The hip-to-head
  axis angle from vertical was measured on 3 body seeds (`scratchpad/prof/tilt.mts`).
- Separately, the sim ran at the spawn camera (seeds 1974 and 7, 18:45). Every ped within 90 m was mapped to its
  crowd clip using the renderer's own `stateAction`/`pickClip` rules: 60 snapshots, 2 s apart, ~16.7k ped-samples
  per seed.

**Clip tilt** (max, degrees off vertical):

| Clip | Before | After |
| --- | --- | --- |
| idle | 7.7 | 7.7 |
| idle_heat | 18.7 | 18.7 |
| walk_slow / walk / walk_brisk | ~25 | ~25 |
| lean | 3.1 | 3.1 |
| queue | 8.9 | 8.9 |
| watch | 22 | 22 |
| **walk_eat** | **49.3** | 25.7 |
| **walk_sip** | **49.3** | 25.7 |
| **walk_drunk** | **61.5** | ~12 |

Deliberate poses, not flagged: run 48, sprint 59, sit 29, cower 61, push (cart) 60, inspect 48, fall/down 83,
get_up 49, cards 46, slumped 32.

Sideways tilt (roll) is under 5° in every clip. No crowd clip leans a ped sideways.

**State → clip census**

Seed 1974, top rows, of 16,577 samples:

| Samples | State → clip |
| --- | --- |
| 2,946 | walk → walk |
| 2,873 | walk → walk_slow |
| 2,870 | waitCross → lean |
| 2,623 | waitCross → idle |
| 1,319 | walk (stopped) → idle |
| 596 | walk (stopped) → idle_heat |
| 574 | queue → queue |
| 357 | walk → walk_brisk |
| 301 | crossing → walk |
| 240 | vendor → idle |
| 221 | hail → hail |
| … | walk/crossing/stepping + pretzel or knish → **walk_eat** |

Bump states (down, stumble, get_up) did not occur, and neither did sit or cower: zero near the camera on either seed.

**Flagged** (over 30° while not ragdolled or deliberately crouched):
- Seed 1974: 244 samples (1.5%).
- Seed 7: 148 samples (0.9%).
- In both seeds the flagged peds are all `walk_eat`: shoppers and commuters walking or crossing with a hot pretzel
  or knish from a vendor. The only exception is 4 `act:inspect` samples, which are a deliberate bend over a dented
  car.

**Cause.** The eat/sip overlays are upper-body actions masked to `MASKS.upper`, which includes spine_01–03 and
replaces the walk clip's spine with the relaxed standing spine. The stock walk carries its pelvis pitched forward
and counters it in spine_01, so swapping that spine out folds the walker forward to about 49°. Seen from the side
that looks like a ped falling over, and on a crosswalk it looks like a ped folded double (the yellow and pink pair in
the BEFORE frame were crossing with food).

**Fix** (`src/characters/anim/authored.ts`, three masks; characters own this file and have been told):
- `eat_walk` and `sip_walk` are masked to the right arm plus head.
- `drunk_sway` keeps the walk's spine_01 and still sways spine_02/03 and the neck.
- After the fix, no everyday clip exceeds 26°, and the flagged count at the spawn camera drops to the 4 deliberate
  `inspect` samples.
- The near character uses the same overlays, so it gets the fix too.
- Before/after stick figures: `docs/pose_census_sticks.png`.
- New test `tests/crowdPoses.test.ts` (0.6 s, part of `npm test`): every everyday crowd clip must stay within 30°
  of upright. It fails on the old masks with walk_eat 48°, walk_sip 48° and walk_drunk 60°.

**Handed to characters, not fixed here:**
- The stock walk clips already sit at about 20–24° hip-to-head (head well forward of the pelvis), and run is at
  about 42°. Both read as a hunched gait.
- `waitCross`, `loiter` and `waitBus` map to `lean` (`lean_wall`) for odd variants. The clip is upright (3°), but it
  is a back-to-the-wall pose played in the open at the kerb.
- Workers' walking `push` clip (60°) relies on the cart being drawn.

**vs GTA V / VI / RDR2.**
- GTA V's ambient eaters and drinkers use an additive upper-body layer over the walk: the spine never leaves the
  locomotion pose. That is what this fix restores.
- RDR2 goes further with per-bone additive blends, so a drunk sways around the walk instead of replacing it. Our
  drunk overlay still replaces spine_02/03; moving it to additive is a characters item.
- What we have that they don't: a census tool that maps every live sim state to its clip at a given camera, plus a
  pose-angle test in CI, so a clip change can't silently fold walkers again.

## Narrative's open sim events
- **window_neighbor:**
  - `sim.setWindowSource(fn)`: the engine passes `world.windowsNear`. Entries can be objects `{x,y,z,yaw,buildingId,floor}` or arrays `[x,y,z,yaw,id,floor]`.
  - `sim.placeAtWindow({cast, x, z, radius?=25, floors?=[2,5]})` picks the nearest window on floors 2–5 that faces the event. Yaw faces out, with forward = (-sin yaw, -cos yaw).
  - She leans on the sill as `act:leanOut`. Her PedView.y is the window's y, and she stays put until `sim.releaseWindow(id)` ("after the last line").
  - With no window source, or no window found, she stands in the nearest stoop or storefront doorway as `act:doorway`.
  - Emits `windowNeighbor`. Test: `windowNeighbor`.
- **Districts:**
  - New keys: `hell's kitchen` (11th–9th Avenue, 34th–45th) and `broadway wholesale` (6th–5th Avenue, 26th–31st).
  - Numbered avenues outside the data are placed about 285 m per avenue from the nearest one in the data.
  - This also moves garment district's west edge to the real 9th Avenue line. A fallback had put it about 400 m too far east.
- **US spelling in messages:**
  - parking.ts: "not at a curb".
  - archetype validation: "behavior must be one of". The JSON key `behaviour` stays.
- **vs GTA V / VI / RDR2:** RDR2 has townsfolk calling down from balconies. GTA V's windows are dead facades. A neighbor leaning out over the stoop opera is RDR2-level street theatre.

## Oversight queue (10 Dec): cast spawns, cab stands, fuller rooms, groups, window-shoppers
- **Scripted cast (engine M1.7 witness):** `sim.spawnPedAt(x, z, { id, castId, facing?, after?: 'stay'|'ambient'|'companion' })`
  puts a named adult at an exact spot. It emits `castSpawned` and is never culled, recycled or made room for.
  `despawnPedById(id)` removes it. `scriptedPed(id)` returns it. `PedView.cast` carries the cast id to the renderer
  (remote worker: PI_ is 7). The test spawns 'lefkowitz', checks the pose, checks the cast id is still alive after 60 s,
  checks one ped per id, then despawns.
- **Parked variety:** `sim.setParkedVariety(fn)` runs each parked slot through the vehicles stream's `distinctVariant`
  with the previous slot as neighbour, so no two cars in a row match.
- **Hotel cab stand:** a 12 m stand past the clear zone at hotel / lobby hero doors. It holds taxis 90% of the time
  from 07:00 to 02:00 and carries `stand: true` (Corwin 1, Velvet 4, Arden 2). Double-parked delivery trucks run at
  0.14/s per eligible car from 07:00 to 11:00, and 0.06 otherwise. W 22nd between 5th and 6th has 65 parked cars.
- **Rooms at 40–70%:**
  - ER waiting room: 65% in the evening.
  - Bank queue: 55% at lunch, ×1.27 on Fridays (payday), capped at 70%.
  - Customer desks: 60% at lunch.
  - Precinct detainees and public queue: 55% at night.
  - Bars: 70% at night, 55% otherwise.
  - Sit slots' y is the floor, and `seat` (height) is passed through unchanged to the occupant view.
  - The renderer gets street peds and interior occupants in one feed. Renderer capacity is the pool plus 40.
- **Groups and window-shoppers:** Groups of 2–3 make up 38% of off-peak spawns, 36% at lunch and 16% at the rush
  peaks. Groups were 20–28% of the people at W 22nd 15:00 (seeds 1974 / 7 / 42).
  Window-shoppers stop at a storefront for 4–11 s facing the glass (`act: windowShop`, event `windowShop`). This
  happens from 10:00 to 20:00, never within 5 m of a corner, and not for commuters 16:30–18:00. That gives about
  4–5 within 60 m of the camera.
- **Jams clear:** walkers stalled more than 6 s (two-way traffic in a narrow throat) squeeze past at 0.3 m/s unless
  someone is right on their nose. The body push keeps them apart. This fixed a 6-person knot at a 1.2 m corner by
  7th Ave / W 33rd.
- **Lane graph:** the unnamed Broadway link at the Flatiron lies inside 5th Avenue's roadway. Its west lane ran 1 m
  from 5th Ave's through path with no conflict, so a siren unit drove through a car. The pipeline now drops any lane
  laid over another road's junction path when its road keeps another lane. That is the only one city-wide (2003 → 1999
  links). Runtime lane groups are compacted.
- **Wrong-way runs** keep the unit's gutter offset until it swings out. Before, it snapped onto the lane line beside the
  car it was passing.
- **vs GTA V / VI / RDR2:**
  - Cab ranks at hotel doors are GTA IV/V staples, and V's crowds walk in pairs and stop at shop windows. We now do
    both, by time of day.
  - Rooms that fill by hour and weekday (payday bank queue, evening ER) go past GTA V, where interiors are mostly
    empty sets. They are closer to RDR2's saloons and stores.
  - The scripted cast spawn is the same contract as RDR2's mission peds: exact placement, never culled, and handed
    back to ambient life afterwards.

## Perf gate: High pool 500, and far walkers off full rate
- perf measured the 650 High pool doubling crowd p95, which failed the gate. High is now 500. `?peds=N` (100–800)
  overrides the pool on High so perf can re-test 650 on their harness. Renderer capacity follows the pool (+40 for
  interior occupants).
- Why far walkers cost so much: `crowded` (anyone within 1 m) forced full-rate stepping. On a dense sidewalk that is
  half the crowd, 230 walkers 70–120 m away at 650. Now:
  - crowded walkers beyond 70 m step every 2nd frame, with full avoidance;
  - a companion abreast doesn't count as a crowd, and groups step on their leader's beat;
  - walkers in view beyond 80 m step every 3rd frame, path-follow only.
  - The separation pass still runs every frame for everyone.
- W 22nd 15:00 in Node (sim step incl. 150 cars, peds share in brackets):

  | Pool | Before | After | In cone within 60 m |
  |---|---|---|---|
  | 400 | 1.40 ms | 1.25 ms (0.57) | 30 |
  | 500 | 1.56 ms | 1.47 ms (0.71) | 30–36 |
  | 650 | 2.38 ms (1.50) | 1.96 ms (1.04) | 40 |

- **vs GTA V / VI / RDR2:** GTA V steps far peds coarsely and fakes the far field with scenario props. This is the
  same idea, and a dense far block still keeps its bodies apart.

## Low heap: AgentGrid in typed arrays
- perf's Low heap P0. The agent grids (people 4 m, vehicles 8 m, obstacles 4 m) were flat arrays over the whole city
  box, 1.3M slots per 4 m grid, and they kept every touched cell's JS array.
- Now each grid is a pending list of (cell, id) in Int32Arrays. The first query after a change counting-sorts it
  behind an open-addressed cell table. Cell order and insertion order are unchanged, so runs are bit-identical (seed 7
  state hashes 14b27a7a / 463850e1 before and after).
- Node, Low pool (90 cars / 240 people), retained after a 60 s drive: 33.8 MB → 9.8 MB. This includes the lane graph.
- **vs GTA V / VI / RDR2:** console open worlds budget their ped/vehicle spatial structures in fixed pools. This
  is the same discipline, so a phone tab doesn't pay for a city-sized grid.

## Madison Square slice: park benches, dog walkers, the Flatiron's wind, the 23rd St crossing
![heatmap](madison_slice_heatmap.png)
![15:00](madison_slice_1500.jpg) ![20:50](madison_slice_2050.jpg)

- **Park benches** (`park.ts`):
  - Benches come from parks.json (480 benches). 21 that lie on a carriageway, such as Broadway through the Flatiron
    triangle, are dropped.
  - Benches within 110 m of the focus fill toward a share of seats by hour:

    | Time | Seats taken |
    |---|---|
    | 07–10 | 15% |
    | 10–12 | 30% |
    | Lunch | 45% |
    | 14–17 | 30% |
    | Dusk to 20:30 | 45% |
    | To 22:30 | 35% |
    | Then | 8% |
    | After midnight | 4% (lone `npc.loiterer`s) |

  - Sitters stay 3–15 min, ×1.6 in the evening. At night nobody shares a bench with a stranger.
  - A bench out of view is filled by seating someone directly. A bench in view gets a walk-in from a sidewalk point
    with a clear straight path, never across a road.
  - State `bench`; PedView `pose: 'sit'`, `seat: 0.45` (y stays the ground, as for interior occupants). Events
    `benchSit` and `benchLeave`.
  - 23rd St edge of the park: 28 seated at 13:00 and 19:00, 22 at 21:30, 5 at 23:00, 2 at 01:00. Over 20 min at
    22:20 there were 42 sits and 24 leaves.
- **Dog walkers:**
  - `npc.dog_walker` (adult) on the park-side sidewalks: 3 in the morning and evening, 1 at midday, none 01:00–06:00.
  - The dog is on a leash and treads the owner's own track 1.2 m behind, so it never swings out over the kerb.
    WildlifeView `leashedTo` gives the owner's ped id.
- **Flatiron prow wind:**
  - Gusts every 15–40 s, lasting 3–6 s, blowing south off 23rd St with a swirl, within 70 m of the prow (3, −25).
  - Walkers into the gust slow by up to 30%; walkers with it hurry.
  - PedView `brace` is 'hat' for 1 in 5 and 'coat' for 2 in 5 while a gust blows. It is packed over the worker too.
  - Event `windGust {x, z, strength, seconds}` for audio.
- **The 23rd St crossing:**
  - Crosswalk platoons come from the signal cycle: about 40 waiting in frame at 15:00.
  - The newsstand is pinned at the 23rd St BMT stairs by Broadway every day.
  - Riders now surface 20–40 s after a train stops, not 8 s, so they come up after audio's train sound.
- **Storefront dwell:** window-shopping in the Madison Square area is 1.8× the street rate. `sim.setShopBays([{id, x, z}])`
  maps storefront spots to exteriors / interiors bay ids, and `windowShop` events then carry `bay`.
- **Fixes found on the way:**
  - A contraflow unit now checks its curving path 2–10 m ahead, not just straight ahead of the bonnet.
  - Cars don't pull out from the kerb sideways into a wrong-way unit alongside.
  - Leashed dogs are exempt from the animal-on-road check while within 3 m of their owner.
- **vs GTA V / VI / RDR2:**
  - GTA V's park benches are scenario points, filled the same way by hour.
  - RDR2's Saint Denis has dog walkers and leans into weather. The Flatiron's corner wind, with hats held on and pace
    changed by the gust, is the kind of local, place-specific behaviour RDR2 is praised for.
  - Train-timed surfacing ties sound to crowd, which GTA V doesn't do: its subway exits are a flat trickle.

## Known issues / next
- [ ] Rush-hour gridlock margin: the longest standstill in the test is ~160 s at Herald Square / 34th St
      (deadlock cap 180 s) since the near field got denser; watch it after the integration pass.
- [ ] Park Avenue's divided carriageways get a default 3 m kerb band on both sides, including the mall
      side; the mall itself (planted medians, crossings at the cross streets) isn't modelled yet.
- [ ] Police vehicle agents (pursuit, box-in, roadblocks), foot cops on the walk graph, car-owner
      reactions, plate/description recognition: Gameplay will request these through ENGINE_REQUESTS.
- [ ] Edge layer 3 extras: rubbernecking at edge blockers, chase roadblocks; retune when bounds shrink.
- [x] Coordinator's order complete (police, responders + cabs, siren priority, parking/tow/sweepers,
      subway, Interiors doors, mounted police + strays). Next: the engine's integration pass.
- [ ] Mounted officer renders as a ped with a `horse` prop until the engine has a horse rig.
- [ ] Wildlife: rats on actual subway tracks need the engine's track geometry; pigeons don't yet react
      to the player's car specifically (only generic external vehicles).
- [ ] Real-hardware timing (desktop + phone); move to a worker if High > 2 ms on device. Node/swiftshader at peak: 0.3–0.6 ms/frame after LOD (see Street-crowd lag).
- [ ] Cab dispatch over the next 2–3 blocks; bus route ids and denser stop service.
- [x] Parked cars (sim supplies them; engine instances).
- [ ] Rush-hour gridlock at Herald Square / West 34th: longest standstill in the test is up to ~179 s on seed 7 (cap 180).
- [ ] Flatiron cluster (Broadway / 5th Ave at 23rd–24th, junctions 37 → 164 → 182): signals joined by 3–5 m stubs.
      Broadway's green at 164 lines up with 182's red, so it passes about one car per lane per cycle and queues stand
      60–110 s (stuck removals from Broadway 467–469). Tried 9 Dec: (a) choosing 182's offset to share its green
      between both feeding phases, plus 24th St trimmed to 20 s: Broadway moves, but 5th Ave below 182 fills and
      24th St stands 70 s+ (stuck removals 32 → 48); (b) the offset alone: worst standstill 172.6 s (cap 180).
      Reverted both. It needs the cluster run as one controller with a 3-phase plan (5th Ave, Broadway, 24th St) and a
      look at the 23rd St junction below, not per-junction offsets.
- [ ] Walk graph: fall back to a narrower band or a kerb-hugging path where buildings meet the kerb.
- [ ] Turn-arrow phases where 1974 practice had them; pedestrian countdown is implicit.
- [ ] Clock-driven schedules once the engine clock exists (`setClock` already honoured).
- [ ] Spatial-hash spot lookup (spots are sampled randomly, fine at current counts).

## Madison slice interiors: role occupants

Board: `docs/madison_interiors_occupants.jpg` (12:30 weekday, seed 1974, High, real pipeline with the interiors' slice anchors).

- Telegraph office, 186 Fifth: two clerks behind the cage, plus customers at the counter (0–2; half the customer slots fill at lunch, about a third from 09 to 18).
- Cigar store, 171 Fifth: the proprietor at the register. The 1–2 browsers at the magazine rack are waiting on interiors to add `browser` slots there; the role already fills at 55–75%.
- Toy Center lobby, 1107 Broadway: a guard at the desk, plus 0–3 buyers (interiors' `commuter` / `buyer` / `visitor` slots).
- occupancy.ts: `guard`, `commuter`, `browser`, `buyer` and `visitor` are now generic adult roles. The public roles count as non-staff and fill by hour.
- Known issue, on the renderer side: standing figures are drawn turned 180°. The cigar clerk, the Toy Center guard and the telegraph customer all show it. Sim yaw has forward = (−sin, −cos), while the Animator's heading faces (sin, cos), and CrowdRenderer passes yaw through unconverted. Reported to characters. The slots and the sim are consistent.

**vs GTA V / VI / RDR2:** GTA V's shop interiors hold one clerk and no customers. RDR2's stores keep a clerk plus the occasional browsing customer, scripted by time of day. This slice matches RDR2's shape: staff are always present, and customers come and go by hour, so the telegraph counter is busier at lunch than at 20:00. What it lacks next to RDR2 is the interaction: customers don't yet transact with the clerk (approach, wait, leave).

## Slice regulars: the newsstand, the shoeshine, the 23rd St patrolman

`src/sim/regulars.ts`. These are the same named people every day, each on a routine. `sim.regularViews` gives each one's {id, name, role, pedId, activity, x, z, shift}, and `PedView.regular` tags their bodies. Events: `regularActivity`, `regularGreet`, `regularShift` and `callBox`.

- **Sal Ferrante, newsstand at the 23rd St BMT** (pinned stand). He cuts the twine on the bundles first thing, eats a sandwich at 12:45–13:05 when nobody's buying, and reads the afternoon paper in the 14:30–16:00 lull. He has a word with the patrolman on each lap.
- **Earl Tibbs, shoeshine at the Flatiron prow, by the cigar store** (a new pin). He calls "Shine, mister?" when idle and shines while serving. Hours are 07–20, and he's closed in rain.
- **The 23rd St post, three shifts**: Ptl. Stan Wojcik 00–08, Ptl. Dennis Garrity 08–16, Ptl. Ray Ortiz 16–24.
  - Each has the same face every shift.
  - The beat runs along the park side from the newsstand to Madison, back along the south side past the prow, then west toward 6th and back.
  - He rings in at the prow call box (`use_callbox`) about every 4 real minutes, which is 2 game hours at the engine's 0.5 game min a second.
  - He takes lunch at the stand: 12:30 on days, 20:30 on evenings, 04:30 overnight.
  - At the change of shift the relief walks up to him wherever he is. They talk for 18 s, the old man goes down the subway, and the relief rings in.
  - His spawn draws from his own rng, so the street's random stream is unchanged by him. The seed 7 wrong-way chase test caught that it wasn't.
  - If gameplay hands him a goal, he works it and comes back to the post.
- Probe at 11:30–21:30, seed 1974: 1 lunch, 1 newsstand chat, 2 rings, a handover at 16:00, 5 nods between regulars. Overnight, seed 7, 03:00–08:50: a ring, lunch, and the 08:00 handover at the prow.
- Also in this batch:
  - interiors' `slice_bays.json` loads at load(). `windowShop` now carries `bay` and `unit` (472 of 1,296 stops near the slice have a bay, 435 have an interior behind them).
  - `trainArriving` carries the station's x/z.
  - New `dogBark {id, x, z, cause: 'dog' | 'startle', at, leashedTo}` event (cooldown per dog, no rng draws).
- Known issues:
  - Overnight door checks rarely fire, because the call-box cut-throughs skip the plain waypoints.
  - A walker mid-crossing waits behind a vehicle stopped on its own lane across the crosswalk (the cop once waited 2 min behind a service truck). Letting walkers go round it, and letting urgent walkers cross against the light, both broke the seed tests (a bus deadlock, and walkers passing through each other), so both are backed out and need a careful second pass.
  - The 5th / Broadway crossings at the prow can keep walkers waiting 90–120 s against a 90 s cycle: turning cars that have waited more than 6 s nudge through the walk phase. This is a crossing-tuning follow-up.

**vs GTA V / VI / RDR2:** GTA V's street is anonymous; nobody is the same person tomorrow. RDR2's towns are where named regulars live: the Valentine doctor, the general store clerk, the sheriff's deputies on their rounds, each on a schedule. This brings that to one slice: a newsie who knows the cop's name, a shoeshine who calls out, and a patrolman who rings in, takes lunch at the stand and hands over at the change of shift. What RDR2 has that this lacks: regulars who remember the player (memory.ts can key on `regular` next), and spoken lines, which are audio's and narrative's.

## Low allocation churn, pass 1 (perf 9.3)

Perf measured 364–446 MB of sim allocation per Low route against a ≤ 50 MB target; the top items were peds.walk at 113 MB and traffic.lookAhead at 70 MB. This pass halves it, and runs stay bit-identical: a seed 7, 17:00, 90 s run hashes 4d50c562 before and after.

Measured with V8's sampling heap profiler, garbage included, on a Low-sized sim (240 peds, 90 vehicles, 15:00, seed 1974), 60 s after a 10 s warm-up:

| route | HEAD 82e7b08e | this pass |
|---|---|---|
| straight along W 22nd (the old probe) | 572 MB | 287 MB |
| sweeping back and forth over 150 m (busier) | 1,142 MB | 434 MB |
| `walk` on the sweep | 424 MB | 169 MB |
| `lookAhead` on the sweep | 71 MB | 12 MB |

What was allocating:
- **Closures in hot functions.**
  - Sites: walk's obstacle `query` callback, `fits`, `.some(([e]) => …)` and `vehicles.find(v => …)`; lookAhead's `consider` and its two grid queries; separatePeds' `nudge` and per-person query callback; pathObstructed's query; the `.find` in trafficClearForCrosswalk.
  - Cost: any closure moves the captured locals (`p`, `goalR`, `myRight`, `speed`, …) into a heap context allocated on every call, and every number written to them allocates a HeapNumber.
  - Fix: plain `cellsNear` loops (the same cells in the same order) and module-level helpers.
- **Hidden-class splits.**
  - Peds came in 4 shapes (`turnTo`/`turnNode`, `bench` and `regular` were added late), and new vehicles lacked `edgeD`/`edgeT`.
  - Cost: wrong-map deopts sent walk back to unoptimized code, where every double operation allocates.
  - Fix: every field is declared up front, so now one shape each. `jamT` is a real field now, not `(p as any)`.
- **A module `let` holding doubles**: bandAt's `bLo`/`bHi`, written per walker per step, now a Float64Array.
- **Per-step array rebuilds.**
  - `rebuildOcc` sorted each lane with Array.sort, which allocates scratch; it's now an in-place insertion sort with the same total order.
  - `S.sirens` / `S.contraActors` / `S.lcList` were rebuilt by filter/map every step; they're now reused and compacted in place.
  - Every ped despawn rebuilt `S.peds` and every sidewalk's `onWalk` list; that's now in-place compaction.
  - Per-vehicle `[...S.actors, ...S.sirens]` spreads are now indexed loops.
- **View strings**: `` `act:${name}` `` per acting ped per frame is now cached. Ped views are declared with `pose`/`seat`/`brace` up front.

Still open, about 290–430 MB a minute against 50 MB:
- `walk` still accounts for about 160 MB a minute in optimized code. The likely cause is doubles loaded unboxed from Ped fields (`p.s`, `p.x`, `p.z`) being boxed again as arguments to non-inlined calls (`sampleAt`, `bandAt`, `cellsNear`, `vehicleInWay`), at about 23 per call.
- Pass 2 is to change those call signatures to take the agent or a typed scratch, then `step`'s per-step loops, `periodBehaviour`'s closures (`stopHere`, `.find`, `.some`), and pathSamples.
- Perf should re-measure its route on this head: their numbers and mine come from different routes.

**vs GTA V / VI / RDR2:** churn is invisible when it works. GTA V on PC is known for frame-time spikes during heavy crowd and traffic scenes, and RDR2 does its ambient population on a fixed-pool job system with no per-frame allocation. A browser game's GC pauses are the equivalent spike; this pass moves the sim toward that fixed-pool style without changing any behaviour.

## Low allocation churn, pass 2

The sweep route drops from 434 to about 176 MB a minute (1,142 before pass 1). Runs stay bit-identical: the seed 7, 17:00, 90 s hash is still 4d50c562.

| measured the same way as pass 1 (sweep, 60 s after 10 s) | pass 1 | pass 2 |
|---|---|---|
| total | 434 MB | 176 MB |
| `walk` (now `walk` + `crowdAround`) | 169 MB | 38 MB |
| `index.step` (now `step` + `despawnFar`) | 43 MB | 6 MB |
| iterator `next` / `values` | 37 MB | 11 MB |
| `periodBehaviour` | 17 MB | under 2 MB |
| `pathObstructed` | 11 MB | under 2 MB |
| `stepPeds` | 17 MB | 2 MB |

What pass 1's guess got wrong, and what was really going on:
- **Most of the churn was deopt warm-up, not optimized code.**
  - The hot functions (`walk`, `stepPeds`, `index.step`, `stepVehicles`) are big, and a branch they had never taken before deoptimizes them: walk deopted about 16 times in 70 s.
  - After each deopt the function runs unoptimized for a while. At 240 walkers × 30 Hz that is thousands of calls, each allocating a HeapNumber for every double and an iterator result for every `for…of`.
  - The proof: run with V8 tuned to re-optimize at once, and lookAhead / stepVehicles drop to a few MB.
  - The fix is structural: split the big functions so a rare branch deoptimizes only its own small piece, which is optimized again sooner.
    - `walk` → `walk` + `crowdAround` (the neighbour loop) + `decideCorner` + `kerbHold` + `walkChoices` (hail, jaywalk, goals).
    - `stepPeds`' switch → `stepAct` / `stepHold` / `stepStanding` / `stepWaitCross` / `stepFree` / `stepBumped`.
    - `index.step` → `step` + `buildGrids` + `despawnFar`.
- **`arr.length = 0` frees the array's storage** in V8, so the next push allocates a new backing store.
  - It was used on every reused scratch list: every lane's occupancy list in `rebuildOcc`, `pathObstructed`'s points and candidates, sirens, contra actors, view lists and more.
  - A microbenchmark shows it plainly: about 1,050 scavenges against 1 for the same work.
  - New `empty(a)` (geom.ts) pops to empty and keeps the storage.
- **Closures capturing a function's locals.**
  - `periodBehaviour`'s `stopHere` and `.some(w => …)` put `v`, `L` and `len` in a heap context allocated on every call, for every vehicle; the hail loop's `vehicles.find(w => … h …)` did the same for each hail.
  - They are now module functions (`cabHails`, `stopHere`, `stopTaken`) and a plain loop.
- **Numbers passed as arguments to calls that aren't inlined are boxed.**
  - `sampleAt`, `AgentGrid.cellsNear`, `vehicleInWay`, `walk(dt)`, `lookAhead(t)` and `periodBehaviour(dt)` now take their numbers through typed scratch: `SA`, `GQ`, `VW`, `CW`, `DTS[every]`, `VDT[every]`, or read `S.t` themselves.
  - The old signatures remain for other callers.
- **`for…of` over arrays** in the hot functions is now an indexed loop (the same live length and order). Map entries are walked with `forEach` instead of `[k, v]` destructuring, and `const [, rV] = S.ringV` is now plain indexing.

Still open, about 176 MB a minute in Node:
- This Node build runs without Maglev; desktop Chrome has it on. The game's own number should come from perf's in-browser route.
- What remains is spread thin: walk 24, lookAhead 10–18, crowdAround 11, writeViews 10, openCorner 6, and a long tail under 4 MB each.
- Next steps:
  - Split lookAhead (its siren / crosswalk / actor sections) the same way.
  - Pre-size `writeViews`' views.
  - Find what openCorner's 6 MB is: it allocates nothing itself, so it's probably being charged for its inlined caller's boxing.

**vs GTA V / VI / RDR2:** churn is invisible when it works. GTA V on PC is known for frame-time spikes during heavy crowd and traffic scenes, and RDR2 does its ambient population on a fixed-pool job system with no per-frame allocation. This pass gets the sim most of the way to that fixed-pool style without changing any behaviour. The rest of the gap is the JS engine's tiering, which a native engine doesn't have.

## Kerb waiters: a loose clump, not a rank

Oversight flagged the corner crowds on exteriors' prow_plaza and wu_facade boards, which stand in a straight shoulder-to-shoulder rank along the kerb. (Those boards date from 10 Dec, before slot stagger landed. HEAD had already broken up the rows but still had everyone looking the same way.)

- **Where they stand:**
  - `waitSlot` lays a jittered grid of candidate spots: rows back from the corner and columns across the band, with the building side still kept free on wide sidewalks.
  - Each person takes the free spot nearest the crosswalk's mouth, with their own ±0.45 m jitter on that distance.
  - The crowd therefore grows outward from the mouth as a ragged half-disc, 2–3 deep, on whichever side the crosswalk leaves from. Before, rows filled back along the sidewalk edge, which became a strip along the kerb when the crosswalk leaves sideways.
- **Where they look** (`kerbLook`, re-chosen every ~9 s per person, turning at 2.5 rad/s):

  | share | where they look |
  |---|---|
  | 55% | across, at the far kerb |
  | 22% | up the street at oncoming traffic |
  | 12% | at the signal |
  | 11% | back at someone in the crowd |

  At the prow corner (seed 1974, 17:00) the spread of facings within a group goes from 0 (all one way) to 0.76 rad.
- **Stepping up early:** after 7–15 s, the impatient (45% of high-jaywalk archetypes, 12% of the rest) step up to the kerb lip by the crosswalk, if nobody is standing there.
- No draws on the shared rng: per-person hashes only. Seeds 1974 and 7 PASS.
- Prow corner group shape (groups of 6 or more): spread along the kerb divided by depth, median 1.74 → 1.40.

**vs GTA V / VI / RDR2:** GTA V's corner crowds are known for standing in tidy lines that all face the road. RDR2's town crowds look around, turn to each other and step forward impatiently, and that is the model here: same density, more life.

## Daytime traffic density: avenue weighting, trucks loading, vehicle budget

Oversight flagged Fifth Ave at 15:00 on the flatiron_wedge_hook board: 1–2 cars where the 1974 reference shows a jam.

- **Why it was thin:**
  - The total vehicle count sits at the High budget (150 × 0.85 = 128 live) all day, spread evenly across every block in range.
  - The business-day "No Standing 7 AM – 7 PM Except Trucks Loading" rule cleared every avenue kerb, so nothing was parked on Fifth at all.
- **Avenues get the cars** (07:00–19:00): the per-block spawn cap is weighted ×1.45 on avenues and ×0.8 on side streets, so the same budget fills the avenues and thins the side streets.
- **Trucks loading:** the "except trucks loading" half of the sign.
  - About 60% of free right-kerb slots on one-way avenues and major streets hold a step van (48%), box truck (40%) or the odd cab (12%) through the business day.
  - `ParkedCar.loading = true` is the hook for rear doors open and a hand truck.
  - Left kerbs stay clear because they are the siren gutter.
  - The delivery driver's schedule adds Madison Square (the toy and wholesale blocks) 06:00–18:30.
- **Siren fixes found on the way:**
  - Responder starts and arrival lanes no longer skip a street just because a truck is loading on it. `occupied(..., parkedOnly)` ignores loading slots; before, every avenue near a scene was ruled out and units started on the wrong side of the grid.
  - A siren unit in the gutter turning toward its own side (a right turn from a right gutter) no longer waits for the car at the line beside it.
  - Leashed dogs keep up with an owner hurrying over a crossing (hard 2.4 m leash).
- **Vehicle budget, sim cost** (headless, update ms mean / p95):

  | vehicles / peds | mean | p95 |
  |---|---|---|
  | 90 / 240 | 0.30 | 0.43 |
  | 150 / 500 | 0.75 | 0.93 |
  | 200 / 500 | 0.88 | 1.19 |
  | 250 / 500 | 0.94 | 1.24 |

  Traffic is about 1.4 µs per vehicle, so the sim can afford 250. The proposal to engine and perf is Low 90 → 110 and High 150 → 220, pending perf's render cost. `src/main.ts` is engine's file.
- **Board camera** (15:00, seed 1974, in the view cone):

  | budget | in view | on Fifth |
  |---|---|---|
  | 150 | 42–51 | 4–10 |
  | 220 | 58–77 | 7–19 |

  Plus 6 trucks loading at the kerbs.
- Seeds 1974 and 7 PASS. All four response runs arrive in 14–31 s.

**vs GTA V / VI / RDR2:** GTA V's Los Santos daytime traffic is dense on boulevards and thin on side streets, which is the same split as here, and its delivery vans double-park with hazards on. GTA VI's trailers show Vice City avenues gridlocked. This pass gets the shape right (full avenues, trucks at the kerb, emptier side streets). Matching the 1974 reference also needs the higher budget, which is a render-cost call.

## Low allocation churn, pass 3 (measured in Chromium)

Perf's in-browser re-measure of pass 2 found the sim stream down 60% (368 → 147 MB over 137 s) but above the 50 MB target. Node's profile had drifted from Chrome's, so this pass profiles in the pre-installed Chromium with the CDP sampling heap profiler (Low, seed 1974, fixed route, 60 s), the same engine perf measures with.

- **Closures:** an arrow anywhere in a function that captures its locals makes V8 allocate a context on every call, even when that branch never runs.
  - `openCorner` (inlined into `bandAt`, 12 MB) and `stepWaitCross`: the rare callbacks moved into their own functions.
  - Wildlife, subway and regulars: the grid-query closures became module callbacks.
- **Boxed numbers at call boundaries:**
  - `bandAtP(S, p)` reads `p.s` itself;
  - `laneSignalAt(l, S)` and `walkAllowedQ` read the clock from the object;
  - the crossing wait goes through `PW`, idm through `YA`, and the grid rebuild through `GQ` + `addQ`;
  - `kerbLook` and `sirenYield` take the LOD beat instead of `dt`.
- **Strings per pair:** `vehicleContacts` built a `${v.id}:${a.id}` key for every vehicle × actor every step. Now it does the geometry first.
- **Splits:**
  - stepVehicles' per-vehicle body is its own function, with `sirenYield` and `advanceLinks` split out of it;
  - lookAhead is split into `laJunction`, `laConnector` and `laCorridor`;
  - walk's tail is now `walkOn` / `carInWay`.

  Rare branches still deoptimize after minutes of play (sirens, detours, goals), so each piece now re-optimizes on its own.
- **View writers** (wildlife, vendors, regulars, police, vehicles, peds) reuse their objects in place with every field up front, using indexed loops.
- **Result:** Chromium, MB per 60 s:

  | window | before | after |
  |---|---|---|
  | after 10 s warm-up | 128 | 84 |
  | steady, after 60 s | 69 | 44 |

  No behaviour change: the det hashes are identical (6b6abf36 for peds and vehicles; 1966ca95 with wildlife, vendors, regulars, police and rng state). Seeds 1974 and 7 PASS.
- **Left:** a long tail of 1–3 MB sites (spawnVehicles, crowdAround, projectOnPoly, placeVehicle, the `heightAt` call in the view writers, rng draws returning doubles), plus deopt warm-up in the first minute.

**vs GTA V / VI / RDR2:** the native engines allocate their ambient population from fixed pools and never touch a garbage collector. This pass removes most of what's left of per-frame allocation in steady play. The first minute's deopt warm-up is a JS engine cost with no native equivalent.

## Regulars follow-ups: prow crossings, walking round queued cars, hurried crossers, overnight door checks

Oversight's order: the 5th / Broadway crossing starvation, walking round a car stopped across a crosswalk, hurried walkers against the light, then the overnight door checks.

- **Prow crossings** (13:00, seed 1974, 8 min). A per-crossing timeline of edge 612 showed 12 people waiting through a whole Walk with nothing on the turning paths. There were three causes:
  - **Each walker timed the Walk at their own pace** (down to 0.8 m/s), while the signal head times it at 1.3 m/s. On the 20–25 m Broadway / Fifth crossings a slow walker could be standing under a lit Walk and still not go. Now people go when their head shows Walk (`PED_SPEED` is shared with signals.ts). Turning cars still stop for anyone still out there.
  - **Any siren within 40 m held the kerb**, including a unit parked on scene with its lights going, which covered an entire Walk. Now only a moving siren (> 2 m/s) holds it.
  - **The "car has waited 6 s, it goes first" nudge** held walkers for car #6 for over two minutes. That car was turning across the opposing stream and couldn't go anyway (`box` / `conflict` / `yield`). Now it only holds them for a car waiting on the walkers alone.
  - **A whole crowd stepping off at once** into the one coming the other way made people pass through each other at the far kerb (seed 7: 6 pairs, failing). Each person now steps off 0–2.5 s after the Walk comes up (per-person hash, no rng draw).
  - **Result:**

    | | before | after |
    |---|---|---|
    | worst wait per crossing | 52–120 s | 50–76 s, all inside the 90 s cycle |
    | median wait | 21–55 s | 15–52 s |
- **Round a car queued on its lane over the crosswalk.** The detour now covers a car stopped on its own lane (more than 3 s) as well as one in the junction.
  - Walkers always pass its front, into the empty box, never the rear where the next car in the queue is. This is what deadlocked the bus the first time.
  - A long vehicle that would take them more than 3 m off the crosswalk line: they wait.
  - The step back onto the crosswalk is now always finished before the far kerb (one walker reached the end 1.6 m off a 0.6 m band).
- **Hurried walkers against the light:** someone with an urgent goal (gameplay errands, the beat cop on his post) who is already waiting at the kerb crosses against the light after 3–6 s, but only in a clear gap. That means the strict check: nothing moving within 35 m on the approach and nothing turning across. They count as jaywalkers, so the walk code still stops them for a car in their way. Before, urgency was only checked when they reached the corner, which is how the cop once stood two minutes behind a truck.
- **Overnight door checks:**
  - They were tied to the beat's plain corners, which the call-box cut-across skips, and corners have no doors. Now the overnight man tries the shop doors along each long leg of the beat (one set midway, two on blocks over 75 m).
  - Diagonal cuts get none: their midpoint is out in the junction, and his walk to it is what sent him wandering over the prow crosswalks.
  - Overnight 03:00–08:00 on seeds 7 and 1974: 2 door checks, a ring, lunch and a chat each, against 0–1 checks before. The longest walking stall went from 512 to 108–131 s.
- Det hashes change: these are behaviour changes. Seeds 1974 and 7 PASS (walkers passing through each other: 1 and 3, limit 5).

**vs GTA V / VI / RDR2:** GTA V's peds famously wait at lights forever or cross straight into traffic. RDR2's town folk weave round wagons stopped in the street and hurry across between them. Here walkers go when the Walk shows, don't wait out a car that can't move, step round a car queued over the crosswalk, and only someone in a hurry takes a gap against the light. The patrolman now rattles doors along the block on the overnight, the way a 1974 foot post was actually walked.

## The street-people limit counts everyone (9.4)

Interiors' High reshoot raised this. `sim.peds` went past `maxPeds` by about 7%: 535 on High's 500 pool and 265 on Low's 240. The cause was two things:
- regulars, police, vendors, scene people and cab or bus drop-offs were added on top of the limit;
- the over-target trim only took one random walker out of sight at a time.

The crowd renderer is sized pool + occupant budget, so that excess could push interior occupants out of it.
- **Hard limit (`shedOverCap`, peds.ts).** `maxPeds` now covers everyone in `S.peds`. While over it, one ordinary walker goes each step: the farthest one out of sight, or, once 3 over, the farthest one at all.
  - Never removed: cast, scripted people, cops, vendors, regulars, incident drivers, anyone on an errand or using a door, anyone mid-crossing, and dog walkers (the dog leaves with them).
  - Interior occupants aren't in `S.peds` at all.
- **Drop-off cap.** Cab and bus drop-offs (`spawnPedAt`) now also stop at `maxPeds`.
- **Measured** on seed 1974, 2 minutes per run, at 08:30, 15:00, 18:00 and 22:00. The peak is now 243 on Low and 504 on High, a few people over during a burst for at most a second or two. It was up to 7% over before.
- **Engine side.** Occupants go ahead of the street peds in `crowdFeed`, so any overflow in the renderer drops street walkers, never occupants.
- **Det hash** (det.mts, seed 7, 17:00): 37e193f6. It changes because the population is trimmed at the limit. Seeds 1974 and 7 PASS.

**vs GTA V / VI / RDR2:** this is the same population-budget approach as those games: one ped budget shared by ambient and scripted people, with ambient peds culled first and far from the camera. Mission and story people are never culled.

## Benches and subway wells are solid (engine asks after the subway shot)

In the review of `shots/engine/propkits_subway_low.jpg`, a walker passed through a park bench, and people stood inside the railing of a 23rd St BMT well. Engine's `furniture.obstacles()` now carries each well as 3 circles of r 1.0. Measured headless over 4 minutes at the three wells, 08:30, cycling the camera between them: 1,085 walker samples landed inside a well before the changes (60 people, all at the Broadway / 23rd well).

There were three causes:
- **One obstacle at a time.** The step-around handled each obstacle in turn, and the last one checked won. At Broadway, Sal's pinned newsstand sits kerbside beside the well, leaving one gap on the building side. Stepping round the well put walkers in the newsstand's circle, and stepping round the newsstand put them back in the well.
- **Overrides after the step.** The corner taper, the crowd and the crosswalk queue could move a walker sideways after the obstacle step had run.
- **Free walking ignored furniture.** People walking off the walk graph (to a vendor's queue, back to the sidewalk, to a stoop) never looked at furniture.

Fixes (peds.ts, index.ts, vendors.ts, regulars.ts):
- **All obstacles together (`clearOfObstacles`).** Every obstacle in the look-ahead blocks its stretch of the sidewalk. The walker heads for the nearest point no obstacle covers, and stops short if the sidewalk is blocked all the way across.
  - Solid ones (r ≥ 0.4: wells, newsstands, benches, mailboxes) are stepped round twice as fast.
  - After everything else has had its say, a final check makes sure nobody ends up inside one.
- **Free walking (`freeAround`).** People walking off the graph steer past the near side of big street furniture (r > 0.6: wells, engine's newsstands), never through it. A target that lands inside one moves out to its edge.
  - Vendors' own carts are left out: their customers queue at them.
- **Benches are obstacles.** Each 1.8 × 0.5 m seat is two r 0.4 circles along its local x. Sitters ('bench') and people walking over to sit ('free') don't step round obstacles, so there's no exclusion list.
- **Standing spots.** Any standing spot within an obstacle's radius + 0.5 m (r ≥ 0.3) is marked taken by the furniture (`SPOT_FURNITURE`), so loiterers, vendors, scenes and bus waits skip it.
  - The slice's pinned newsstand is the exception: Sal sets it out beside the BMT stairs, as at the real corner.
- **The beat cop's newsstand stop** was the well's own centre (40.4, -43.6). It's now at the stand's west end (37.3, -42.6).

Results:

| | before | after |
|---|---|---|
| walker samples inside a well (seed 1974) | 1,085 | 1 |
| walker samples inside a well (seed 7) | not measured | 4 |
| walker samples inside a bench footprint (Madison Square, 12:30, 480 benches, 4 min) | 229 | 0 |

- What's left at the wells is people clipping the corners of the railed rectangle, which the circles don't cover.
- Seeds 1974 and 7 PASS.
- **Det hash** (seed 7, 17:00): 57566595. It changes because walkers now step round benches and furniture differently.

**vs GTA V / VI / RDR2:** this matches the props-as-navmesh-blockers approach: those peds never clip benches or stair railings, and they wait when a pavement is blocked. RDR2's townsfolk also queue up neatly beside a stall without standing in the doorway. The well-with-newsstand gap at Broadway is the kind of tight corner those games handle with a navmesh, and the gap search gives the same result on our graph.

## Churn pass 4: walk and the obstacle helpers

PERF's pass 3 result: the sim's allocation stream went from 167.8 to 116.2 MB per run (−68% over the three passes), with walk still the top site at 19.6 MB.

Measured locally in Chromium on Low (seed 1974, 60 s after a 10 s warm-up):
- **walk: 13.8 → 5.9 MB.** The new obstacle helpers (`clearOfObstacles`, `freeAround`) took their doubles as arguments, and every call boxed them. Their numbers now go through scratch arrays (OB, FA).
- **pathObstructed:** its sample points are a typed buffer instead of a pushed array.
- **Grid queries:** three `cellsNear(x, z, r)` calls in traffic now use GQ + `cellsNearQ`.
- **projectOnPoly:** the hot callers (lane mapping, nearest sidewalk, the near-lane test) use `projectOnPolyQ`, which returns one shared result. projectOnPoly fell from 2.9 to 1.7 MB.
- **Total:** 94.5 → 87–88 MB per 60 s (run-to-run noise is about ±1 MB).
- No behaviour change: the det hash is still 57566595, and seeds 1974 and 7 PASS.
- **What's left** is the long tail: stepVehicle, spawnVehicles and placeVehicle, the rng's `next` (a returned double that isn't inlined), and the view writers.

## Wells clean with engine's 5-circle footprint, and Flatiron's two lights in step

Engine replaced each subway well's 3 circles with 5 (r 1.0, every 0.92 m along the railing), so the well is covered end to end. A few gaps were still letting people stand inside one:
- **Spawning:** a new ped is never placed inside a solid (r ≥ 0.4) piece of furniture.
- **After a load or a jump:** `evictFromSolids` runs once the crowd has spawned.
  - Ordinary people found inside furniture are removed (this happens before the first frame is drawn).
  - Cast, regulars and cops step along their sidewalk, 1.5 m at a time, until they're clear.
- **Waiting to cross:** a crowd waiting at the kerb doesn't form inside a well or on a bench. A waiting slot inside one isn't used. A waiter pushed into one goes back to walking.
- **Waiters on a hairline band:** a waiter who stopped a few centimetres past the kerb line of a very narrow sidewalk band (5 cm wide on the kerb side) is clamped back onto the sidewalk.

| | before | after |
|---|---|---|
| walker samples inside a well, 4 min at 08:30 (seed 1974) | 1 (3 circles) | about 0 |
| walker samples inside a well, 4 min at 08:30 (seed 7) | 4 (3 circles) | 2, first frame only |

**Flatiron signals.** These changes shifted the random stream, and seed 7's off-peak Flatiron response failed: the first unit took 64 s against a 40 s target. The police car hadn't been slowed by pedestrians. It was parked in a Broadway queue that hadn't moved for 35 s.
- **The cause:** Broadway and Fifth cross at J164 and meet West 24th at J182, with only a 3 m lane between the two lights.
  - J164 feeds that lane in both of its phases, but J182's Fifth Avenue green overlapped Broadway's green for only about 6 s of each 90 s cycle.
  - A car let in on green had nowhere to go past J182, so the "don't block the box" rule held the whole Broadway queue.
- **The fix:** `Network.coordinateShortLinks()`.
  - It applies wherever a lane under 8 m joins two signalled junctions. There are 4 in the map.
  - The downstream light's green for that arm is timed off the upstream phases that feed it:
    - fed by one phase: the downstream green starts with it;
    - fed by two phases: the downstream green is centred on the changeover between them, so each gets roughly half.
  - Broadway now gets about 16 s of overlap at Flatiron and Fifth about 23 s.
  - Engine's signal heads come from the sim's phase state, so the lights you see match.
- **Results:** seed 7's Flatiron response is back under target, and seeds 1974 and 7 PASS.
- **Det hash** (seed 7, 17:00): a21fdb72. It changes because of the new signal timing and because spawns are now kept out of furniture.

**vs GTA V / VI / RDR2:** GTA's junction groups treat closely spaced intersections as one controller. Traffic never gets a green into a box it can't leave, which is why Rockstar's city doesn't lock up at short merges like Flatiron. RDR2 has no signals, but its townsfolk likewise never spawn inside props. Both now hold here.

## Delivery stops: box trucks double-parked at the shops, a driver with a hand truck

The reference is exteriors' DOCUMERICA frame (`shots/exteriors/wu_facade.jpg`): box trucks and step vans stand in the kerb lane with hazards on, the driver wheels cartons to a shop door, and traffic squeezes past. The plan is in `docs/DELIVERY_STOPS.md`; the code is in `src/sim/deliveries.ts`.

- **Picking the stop:**
  - Box trucks and step vans only (never garbage trucks), driving in the kerb lane within 300 m of the camera.
  - The truck claims a free storefront spot on its kerb side, 20–70 m ahead on the same block, brakes beside it and double-parks with hazards on.
  - The spot is marked taken (`SPOT_DELIVERY`).
  - No stop in a bus zone or within 15–18 m of a corner. The siren-gutter kerb is never used: it's the far side of the parking lane, and +lat only.
- **Time of day** (chance per truck per second): 0.16 from 07:00 to 11:00, 0.11 from 11:00 to 15:00, 0.04 from 05:00 to 07:00 and from 15:00 to 19:00, nothing at night.
  - Further out, trucks keep the plain timed double-park.
- **Limits:**
  - per block: at most 1 stop on a street with 2 lanes or fewer, at most 2 on wider ones, and never two within 25 m;
  - per tier: at most 3 active stops on Low (110 vehicles or fewer) and 8 on High, counted within 300 m of the camera.
- **The driver** (`npc.delivery_driver`, only within 120 m of the camera; further out the stop is a timed 30–90 s dwell):
  - He steps out behind the truck and makes 2–4 trips: tailgate → kerb → shop door (`carry 'hand_truck_loaded'`), 3–6 s at the door (state `deliver`), back with `carry 'hand_truck'`, then 4–7 s stacking the next load at the tailgate.
  - After the last trip he walks to the kerb-side cab door and gets in, and the truck pulls out.
  - The trips are capped at 150 s (45 s on a one-lane street).
  - In the road beside the truck he is `onRoad`, so passing traffic treats him as a person in the road. On the sidewalk he free-steers round furniture, benches and wells.
  - If he's scared off, culled or killed, the truck leaves 20 s later.
  - He is never shed for the ped cap, culled or evicted. His `carry` doesn't time out like a shopping bag.
- **Traffic** (existing logic): on a wide lane the truck hugs the parking lane and is passable; a narrow lane means a lane change, or a queue with horns and road rage.
- **What the renderers get:**
  - `TrafficVehicleView.rearOpen` (new, optional; carried through the worker as well);
  - state `doublePark` with the hazard bit on;
  - ped `carry` and state `deliver`;
  - events `deliveryStart {id, x, z, spot}` and `deliveryEnd {id}`;
  - `Simulation.deliveries()` for tests.
- **Measured** (headless, 6 min at Madison Square, 10:00):
  - seed 1974: 6 stops, up to 5 at once, a driver out on each near the camera;
  - Low (90 vehicles): 4 stops, at most 3 at once.
  - Sim step about 0.8–0.9 ms either way; the stop logic itself is a handful of records.
- **New test assertion** (Madison Square, 10:00, 6 min): stops happen, drivers come out and stand at the door, the per-block limit is never broken, and no more than 8 are active. Seed 1974: 4 stops, 2 drivers, 58 samples of a driver standing at the door or tailgate, 0 per-block breaks.

Fixes found on the way. Each was surfaced because the random stream shifted:
- **A bus clipping the Flatiron island:** on a turn connector, a long vehicle's chord centre cut 0.55 m inside the curve, onto the kerb of the island that Broadway's left turn skirts. That turn was rare before the light fix.
  - Buses and trucks in a junction now have their body centre on the path, blended in over the turn and none at either end.
- **A siren unit clipping a truck's nose:** coming out of the gutter at a junction, the unit snapped back across in 0.5 s, faster than the 6 m swing that pathObstructed had checked. That cut in past the nose of a truck standing at the line.
  - The swing now goes with speed.
- **Walkers crossing at a corner node** from different sidewalks close in from the side, outside the look-ahead box. From 0.45 m the higher id eases off.
- **Det hash** (seed 7, 17:00): f73d4246. Seeds 1974 and 7 PASS.

**vs GTA V / VI / RDR2:** GTA V's delivery vans (Post Op, Gruppe 6, the Pißwasser beer trucks) double-park with hazards and a driver walks a hand truck to a shop door. That's the same beat, and our version ties it to real shopfronts, hours and block limits. RDR2's wagons unload at the general store with a worker carrying crates. In GTA VI's footage, delivery trucks block Vice City lanes and drivers swerve round them. Ours does the swerve, lane change and horn, and caps the stops so a block never jams.

## Walkers no longer walk through each other: four hand-offs that teleported people onto one another

Oversight asked why 2–7 "walking through" pairs show up at all (target 0–1). A probe logged the last 0.4 s of both people for every moving pair under 0.2 m, at rush hour over four seeds × 600 s. Almost none of the pairs were people walking into each other. Each case was a state change that moved someone half a metre or more in one step, onto someone already there. separatePeds can't undo that at a corner node, because s is clamped at the node and lat at the taper.

- **Corner hand-off** (`enterEdge` → new `spreadOnEntry`):
  - The new edge's own frame (the crosswalk's ×0.85 spread with jitter, the 0.3 m corner taper) could put a walker 0.4–0.9 m from where they stood. Two rounding the corner in the same step both clamped to the same point, e.g. lat −0.30 at s 65.70.
  - Now the entry point is checked in world space against everyone near. That includes people still on the old edge, and people handed on the same step (their position comes from s and lat, since x/z isn't updated yet).
  - On a clash the walker goes on from where they actually stand, or beside, or a step on.
- **Off-path arrivals** (`free` → walk/loiter, new `reproject`): attaching back to the sidewalk snapped them to the stored toS at lat 0, and arriving to loiter snapped them back to their old s. Jumps were up to 1.7 m, because the target had been nudged meanwhile. Now s and lat come from where they actually are.
- **Kerb crowd let go:** at Walk, a 2–3 deep crowd all closed onto the crosswalk's approach line at once, three of them on one point. Now whoever would land on someone there holds back for a moment (up to 2.5 s), so they step off in a file.
- **Posts in a jam:** squeezed into a lamp post's clearance, a walker was snapped out by up to 0.8 m in one step, onto whoever stood beside. Now they move out at a sidestep's pace (2 m/s).
- **Free walkers** (to a vendor's queue, back onto the sidewalk) slow behind anyone in their way instead of going through at full pace. A first version also steered round, but with no walls to go by it steered people into a shopfront, so it only slows now.
- Tried and dropped: easing walkers into the band on the building side. That side of the band isn't always open pavement; at (20, 45.7) it's a wall.
- **Result:** walking-through pairs (High, 600 s) went from 4/3/0/2 to **0/0/1/0** on seeds 1974/7/11/23. Probe events per run went from 21–26 to 4–9, mostly flee pairs and passing groups lasting a frame. The limit stays 5.
- **Corner crowding** was already pooled over four seeds × 180 s. It's 0.0275 per person now (limit 0.035, unchanged).
- Sim step on High is about 0.83 ms. Det hash (seed 7, 17:00): 23b22d4b. Seeds 1974 and 7 PASS.
- Not in the gate, noted: seed 23 fails `handOff` (companion 38 m behind; it did before this change too) and a narrative vendor-closure check.

**vs GTA V / VI / RDR2:** GTA V's crowds pass through each other at corners and doorways all the time; its peds are capsules resolved after the fact, and a pair often clips for a frame or two. RDR2 is far cleaner: people shoulder past, stop and step aside, at a much higher CPU cost per ped. We're now at RDR2's standard of "nobody walks through anybody" (0–1 sampled pairs in 10 minutes of 500 people at rush hour) for less than a millisecond a step. What GTA VI shows of dense crowds (Vice City beach, nightlife) has people brushing shoulders without clipping. Our remaining gap to that is in the animation: someone held back at the kerb just waits, with no half-step or shoulder turn. That's for characters.

## Companions find the player again; the vendor-closure check was reading a recycled view; kerb vectors for engine

- **Companion 38 m away (seed 23, `handOff`)**: the pose landed 0.5 m from a corner, so the companion was handed onto the next block (e12), facing away. Its follow goal had been planned before the player existed as an actor, so it aimed at itself: empty path, carry on. Two root causes:
  - A follower in `walk` only re-planned at a node. The 2 s re-plan ran only while holding, so it walked the whole 285 m block away from the player. Followers now look again every 2 s while walking too.
  - A follow re-plan routed to the node nearest the target, not onto the target's own sidewalk. With the player 15 m along the next block, it "arrived" at the corner and held. It now routes onto the target's sidewalk (as goto does), then walks up to them on the same block and eases in to 2.5 m.
  - Seed 23 hand-off now ends 2.5 m from the player. This affects every escort mission's companion, and police foot pursuits use the same follow goal.
- **Narrative vendor-closure check (seed 23)**: a test bug, not narrative content and not the sim. The test kept `vendorViews[0]` by reference; view objects are reused, so after vendor:92 closed, that object described vendor:1414 and the check read "still open". vendor:92 did stay closed (closedDays). The test now copies the id. Nothing for narrative.
- **Kerb vectors (engine)**: `parkedCars()` entries now carry `kerbX, kerbZ` (unit vector from the car's centre to the kerb) and `kerbOff` (distance to the kerb line along it), on top of the existing `wid`. Engine can place by its own model width: kerb line − (W/2 + gap).
  - Checked against the road polygons, stepping out along the vector from 771 parked cars: the kerb line falls within −0.02/0.00/+0.04 m (p10/p50/p90) of `kerbOff`.
  - Delivery stops don't need it: they are double-parked in the kerb lane beside the parked row, never at the kerb.
- Seeds 1974, 7 and 23 all PASS; walking-through is 0 on all three. Det hash (seed 7, 17:00) 23b22d4b, unchanged: no followers in that run.

**vs GTA V / VI / RDR2:** GTA V's mission companions (Lamar, Franklin on foot) re-path constantly toward the player and teleport when they fall too far behind; RDR2's companions re-path and catch up at a jog, never teleporting. Ours now re-path every 2 s and catch up at up to 2.4 m/s, ending beside the player, which is RDR2's behaviour without the teleport. A catch-up jog animation for the 2.4 m/s pace is for characters.

## Escort and foot-pursuit regression: no corner jitter from the 2 s re-plan

Oversight asked whether af371c54's 2 s follow re-plan makes companions and foot cops jitter or oscillate at corners. The new probe `tools/sim/followProbe.ts` records a real walker's 150 s route (corners, crossings, waits at the kerb), replays it as the player, and runs a companion (`follow`) and a foot cop (`pursue`) behind it on seeds 1974, 7 and 23. It reports:
- max lateral wobble: deviation from the 1 s chord while moving;
- about-turns: heading flips over 120° within a second while moving;
- the gap to the player.

The first pass found four real oscillations. All are fixed:
- **Past the corner** (the player just round it, or on the crosswalk): the "same block, walk straight to them" rule fired because the projection clamped to the edge's end. The follower walked to the node and back every re-plan. Same block now needs the target to project inside the edge.
- **Onto the target's sidewalk**: a sidewalk only counts as theirs if they stand within 3 m of it, and never the follower's own edge. Otherwise the route goes to the corner node nearest them. With the player across the street or out in the road, it had chosen the follower's own sidewalk and bounced along it.
- **Abreast but out of reach**: a target across the kerb can be more than 2.5 m away while level with the follower, so the follower crept past and was turned back (a ±0.5 m shuffle every 2 s). On the same block it now stops abreast of the target's point, refreshed every 0.5 s.
- **Standing still on purpose**: the jam unstick (under 0.3 m/s for 6 s, push to 0.3) made a companion waiting beside the player creep off, and the next re-plan turned it back. Now it applies only to someone who wants to move.
- Also: no about-turn when the two ways round differ by less than 4 m.

| seed | player's own about-turns | escort wobble / about-turns / mean gap | foot pursuit wobble / about-turns / mean gap | before af371c54 (mean gap escort / pursuit) |
|---|---|---|---|---|
| 1974 | 2 | 0.79 m / 3 / 2.8 m | 1.32 m / 4 / 3.1 m | 117 m / 114 m (lost the player) |
| 7 | 3 | 0.63 m / 10 / 3.8 m | 0.73 m / 8 / 4.1 m | 41 m / 24 m |
| 23 | 2 | 0.97 m / 6 / 5.1 m | 1.13 m / 4 / 3.9 m | 18 m / 12 m |

- **Max lateral wobble is 1.32 m**: a foot cop rounding a corner at 2.4 m/s, which is the turn's own geometry against a 1 s chord. Before the change it was 0.24–1.48 m.
- The remaining about-turns are each explained: meeting the player head-on and turning to fall in behind; stepping back 2 m from the corner square to take the crosswalk; starting across after waiting for Walk while the player jaywalked.
- Before af371c54, followers had fewer about-turns only because they walked away and lost the player.
- Seeds 1974, 7 and 23 PASS (hand-off: 2.5 m). Det hash (seed 7, 17:00) 23b22d4b.

**vs GTA V / VI / RDR2:** GTA V's escorts hug the player with frequent stop-start micro-corrections and teleport when out of sight; RDR2's companions turn smoothly and stop abreast of where you stand. Ours now catch up and stop abreast, with no shuffle at corners. Still missing: an escort that jaywalks with the player when the player jaywalks (it waits for the Walk sign).

## Followers cross mid-block: foot cops with the target, escorts when there's a gap

Oversight's rule:
- A foot cop crosses mid-block whenever the target does, after a traffic-gap check, accepting near-misses.
- An escort crosses only when waiting for Walk would leave them more than ~8 m behind, and only with a real gap. Otherwise they wait for Walk.
- Nobody steps into a car's stopping distance.

- `followAcross` runs at each follow re-plan, walking or holding. It triggers when the target has stepped off the follower's sidewalk into the street between, or is on the far one, and only 4 m or more from the block's end; nearer the corner they take the crosswalk. The follower then crosses on a slant toward the target, landing on the opposite sidewalk, and re-plans the moment it's over.
- **Never into stopping distance** (`noCarWithinStopping`): every car on the street that is approaching or alongside must be farther than v·0.75 s + v²/(2·7 m/s²) + 3 m. While on the road the follower also stops for any car in its way (the jaywalkers' check).
- **Foot cop**: the stopping-distance check only, so near-misses are possible.
- **Escort**: also needs nothing to arrive before they'd be over plus 1.5 s (road width / 1.6 m/s + 1.5 s, about 8 s on a 10 m street). The "more than 8 m behind" condition is applied as a prediction: mid-block, at 4 m or more from the corner, the way round is at least 8 m longer than straight over.
- `followProbe` has a scripted track (`TRACK=mid`): 12 m along a sidewalk, straight over mid-block, 40 m on along the far side. It also counts the follower's mid-block crossings and near-miss frames (the follower in the road within 2.2 m of a car doing over 1 m/s).

| seed (TRACK=mid) | escort: crossed / mean gap / max gap | foot cop: crossed / mean gap / max gap | near-miss frames |
|---|---|---|---|
| 1974 | no gap in traffic → waited for Walk / 32.7 m / 49.6 m | 1 / 2.9 m / 4.8 m | 0 |
| 7 | 1 / 2.4 m / 4.3 m | 1 / 3.0 m / 4.3 m | 0 |
| 23 | no gap in traffic → waited for Walk / 33.7 m / 51.7 m | 1 / 3.0 m / 4.3 m | 0 |

- Before this change the foot cop went round by the corner every time: mean gap 6–18 m, max up to 40 m.
- On the recorded routes (crosswalks only) nothing changed: the same table as the regression above, with 0 mid-block crossings, since the walkers used crosswalks.
- Seeds 1974, 7 and 23 PASS (hand-off 2.5 m). Det hash (seed 7, 17:00) 23b22d4b.

**vs GTA V / VI / RDR2:** GTA V's foot cops run straight at you across traffic and get clipped by cars; RDR2's lawmen cut across streets mid-block when chasing and stop for wagons. Ours cross with the target but never step inside a car's stopping distance, so a chase across 23rd Street looks bold without anyone throwing themselves under a cab. Escorts waiting for the Walk sign in heavy traffic is a 1974 touch neither game has.

## Delivery stops from the kerb, with the open rear (and evening drops)

Oversight's ask: reshoot the delivery board from a kerb angle now that engine draws the open rear (vehicles 3e1d09a0a, engine 6ffedc55), at 15:00 and 20:50 on High and Low, hazards on and the driver larger in frame.

- **Evening drops.** Delivery trucks used to stop at 18:30–19:00 (the delivery driver's schedule) and no stop started after 19:00, so there was nothing to shoot at 20:50. The driver now has a third window, 19:00–21:30, on Madison Square, and stops start at 0.04 per eligible truck-second (the late-afternoon rate). These are beer, linen and produce drops to the bars and restaurants on 23rd. In a headless run at 20:50 near the Flatiron there are now 3–7 trucks within 300 m and 4 stops with a driver in 6 minutes. Before: 0 trucks.
- **Board** (`docs/shots/delivery_kerb_*.jpg`). The camera stands at eye height on the sidewalk, 5–7 m behind the tailgate on the kerb side. The script picks the first spot whose sightline to the open rear clears every parked car and stopped vehicle, and shoots once the driver is within 3.5 m of the rear doors.
  - `high_1500`: The Daily Ticker box truck, cartons visible, the driver at the tailgate. `high_1500_hazard` is the frame with the amber lamp lit.
  - `low_1500`: a Kaplowitz Hangers box truck, the driver walking back from the door.
  - `low_2038`: a Komodo Color box truck at dusk, the amber hazard lit, the driver at the tailgate. At 20:50 on Low no stop came up near the camera in 25 sim minutes (Low runs about half the traffic and only 3 stops at once), so this run starts at 20:35 and the frame lands at about 20:38.
  - `high_2050`: a step van at dusk on 23rd, rear open and lit, cartons, the driver at the tailgate; shot from the street side behind it (the kerb spots behind the stop are taken by a parked box truck). Correction: the "doors drawn shut" frame I first reported was that parked truck, not the delivery; the delivery's rear draws open (engine 6ffedc55 + vehicles 259722c5f, which also fixes promoted trucks).
- Seeds 1974, 7 and 23 PASS. The det hash (seed 7, 17:00) is now ff4749f7: the extra schedule window changes the archetype draw.

**vs GTA V / VI / RDR2:** GTA V's delivery vans double-park with their doors shut and nobody unloading; its "box truck with a guy and a hand truck" is a scenario prop placed at fixed spots. RDR2's freight wagons do unload at stores, by day only. Ours stop on any commercial block near the player from early morning to 21:30, hazards blinking, rear open, the driver going between tailgate and shop door. Still missing: the hand truck (the driver carries a carton until characters' prop and clips land) and a worker outfit for the driver (requested from characters).

## Subway railings, delivery slot clearances, wide vehicles side by side in dual turns

**Peds through the 23rd St BMT railing** (exteriors, boards 6/6b). Engine already passes each railed well as five r 1.0 circles (`StreetFurniture.obstacles`), and the look-ahead (`clearOfObstacles`) steers round them. People still ended up inside the rail in two ways:
- walking along its long side, drifting in as their lateral eased toward the corner;
- shoved in by the crowd push (`nudge`).

New `outOfSolidLat` is the last word on a sidewalk, run after the walk step and after every crowd push. The footprints of big furniture (r > 0.6: wells, engine's newsstand), plus 0.25 m of body, block an interval of lateral at this s. If the walker is in one, it moves to the nearest free lateral inside the band. Probe (`well7`), 4 minutes at the two BMT entrances, a person counted inside the 1.8 × 4.7 m rect:

| seed | before | after |
|---|---|---|
| 1974, 15:00 | 110 samples, 29 people | 0 |
| 7, 15:00 | — | 0 |
| 23, 08:30 | — | 0 |

**Delivery slots** (oversight: never on a crosswalk, a hydrant zone or a bus stop). New `slotClear` in `tryDelivery` checks the truck's footprint where it will stand. It rejects the stop if:
- a crosswalk stripe is within 5 m;
- a kerb hydrant is within 15 ft (4.6 m) of the truck's ends along the kerb;
- a bus-stop zone is within 3 m.

Measured over 79 stops (3 seeds × 4 places, 15 min each), from the truck outline:
- crosswalk stripes: min 20.4 m, p10 25.1 m;
- hydrants: min 5.3 m (was 2.6 m: trucks stood beside hydrants);
- bus-stop zones: min 24.3 m.

The sim never put a truck over a crosswalk, before or after. Parked cars are 9.0 m or more from stripes, kerb loading trucks 8.4 m or more, parked trucks 8.4 m or more (all 4,446 map-wide). So vehicles' test frame with a box truck on the stripes wasn't sim placement.

**Wide vehicles side by side in a dual turn** (seed 7 after the change above). Off Broadway's diagonal at 23rd (−20, −127), the lane-1 turn ends in a 2.9 m stub lane. A truck stopped at s 0.1 of that stub still has its tail across the junction, and a step van on the parallel lane-2 turn ran into it. The wide-swing check (`wideOf`) only looked at vehicles on the neighbouring connectors. New `wideTail` also counts anyone on the lane(s) just after a neighbouring connector whose body is still over the box. It applies when either vehicle is long, or both are wide, and never to a siren unit.

- Seeds 1974, 7 and 23 PASS. Det hash (seed 7, 17:00) 98739299.

**vs GTA V / VI / RDR2:** GTA V's peds are pushed through railings and phone booths by crowds and recover by clipping; RDR2 is strict, so people walk round hitching posts. Ours now never end a step inside a stair well's railing. Delivery trucks keep hydrant and crosswalk clearances. GTA V's scripted vans park anywhere, hydrants included.

## 15× pass: sim CPU per frame, simulation LOD, the worker path

Oversight's ask: 15× less sim CPU on the main thread, with no visible change in view.

**Baseline** (Node, Madison Sq walk loop at 60 fps, 120 s after a 20 s warm-up, 12:30, seed 1974; two runs each):

| tier | agents | sim ms/frame | p95 | p99 | peds | traffic | separate | GC |
|---|---|---|---|---|---|---|---|---|
| High | 500 peds / 150 cars | 0.414–0.418 | 0.95 | 1.4 | 0.33 ms/step | 0.23 | 0.06 | 1.8% of CPU |
| Low | 240 / 90 | 0.190 | 0.46 | 0.76 | 0.13 | 0.12 | 0.02 | — |

The profile is flat. The biggest self-time functions are crowdAround 9%, stepPeds 6.5%, walk 4.8%, clearOfObstacles 4.1% and writePedViews 3.6%; the rest are 3% or less.

**Simulation LOD: tried, mostly not kept.** Off-screen walkers at 5 Hz and 2.5 Hz with contact avoidance only, in-view walkers 20–40 m at 15 Hz, and off-screen cars at 10/5 Hz cut ped time about 10%. Traffic time did not drop: most cars at Madison Sq are within 40 m or in view. The gate also failed with these settings:
- 405 pairs of walkers passing through each other, with the separation pass skipped for 5 Hz walkers;
- 56 such pairs with separation kept;
- sidewalk spacing p10 at 0.67 m against a 0.68 m limit;
- 6 car overlaps on seed 23 with the in-view car rates.

Each failure was a real visible defect, so the tests stay as they are. A version that passed all three seeds (crossers at full rate, crowded walkers every 2nd step) measured 0.415–0.421 ms/frame, no better than the baseline. Most walkers within 70 m of a camera at Madison Sq are near, crowded or crossing, so there is little left to thin out. The tier changes are dropped and the sim's behaviour is as at 6f57d24a.

**Kept:**
- **Views interpolate over each agent's own LOD beat.** The existing every-2nd/3rd/4th-step walkers and cars used to lerp over one 33 ms step and then hold, so they moved in small jumps. Now they glide. This changes views only, not the sim (`lodN`/`lodT` on Ped and Vehicle).
- **`onSidewalk` (bump nudges) reuses its Set and tuple.**
- **The worker host packs views with direct indexed writes.** It used to build an array literal per agent per frame; pack time went from 0.21 to 0.14 ms/frame on High.

**Allocation audit** (V8 sampling heap profiler including collected objects, High, 60 s): about 4 MB/s, or 64 KB/frame. Nearly all of it is boxed doubles from number-valued fields and the `Math.*` returns in stepVehicle, walk, writePedViews, nudge, separatePeds and crowdAround. That is spread over hundreds of sites. Young-generation GC costs 1.8% of sim CPU, so going to zero allocations (struct-of-arrays in typed arrays) would save under 2%. It is not worth the rewrite.

**The 15×: run the sim in the worker.** `src/sim/sim.worker.ts` + `RemoteSimulation` (src/sim/remote.ts) have been worker-ready since task 16 and are checked every gate: max view error 7.5e-5 m and the same events on both paths. Measured over an in-process port pair:

| tier | main thread, sim in main (now) | main thread, sim in worker (`apply` only) | worker side: sim + pack |
|---|---|---|---|
| High | 0.414–0.418 ms/frame | **0.025 ms/frame (≈16.6×)** | 0.58 + 0.14 |
| Low | 0.190 | **0.012 (≈15.8×)** | 0.29 + 0.10 |

Nothing changes in view. Total CPU across threads goes up by the pack, about 0.1 ms/frame. The engine side:
- `new Worker(new URL('./sim/sim.worker.ts', import.meta.url), { type: 'module' })` + `new RemoteSimulation(worker, opts)`;
- the setters are fire-and-forget `cmd`s;
- queries (`parkedCars`, `busStopsNear`, `spawnPolice`…) become `call()` promises;
- views arrive one frame late.

That is engine's call; it is recommended to engine and perf.

- Seeds 1974, 7 and 23 PASS. Det hash (seed 7, 17:00) b80645f0. It changed from 98739299 because the hash covers the views, which now interpolate per agent; the sim's own steps are unchanged.

**vs GTA V / VI / RDR2:** GTA V runs its ambient population on worker threads with heavy distance LOD. Off-screen peds are deleted outright, and that shows as cars vanishing when you turn round. RDR2 keeps a small set of fully simulated agents near the player and aggregates the rest. We kept every agent simulated with full steering (crowds don't clip or conga), so the cost moves off the main thread rather than being cut away. That is the same trade GTA VI is expected to make with its denser crowds.

## Penn concourse travellers (interiors M09 slots)

Interiors (61427913) gave the Penn concourse 'traveler' bench and queue slots, a 'penn_lirr' line served by 'ticket_clerk' windows, 'diner' seats and 'browser' places. Both new roles are now filled:
- 'traveler' is public, filled by the hour: 65% at the rush hours, 45% in the day, 30% late at night. Travellers wear the commuter archetype and carry a briefcase or a newspaper, picked per slot; a suitcase carry id is asked of characters.
- 'ticket_clerk' is staff, on all shift.

Synthetic check: the M09 layout's slot counts, 60 s of occupancy at each time.
- 22:40: 4 seated, 1 in the LIRR line, 2 clerks.
- 08:00 on High: 18 seated, 2 in line.
- 03:00: 6 seated, 1 in line.

Diners and browsers keep the default 40% fill within their hours.

**Sleepers** (interiors 4cdf42c1): the role 'sleeper' (pose 'lie', tag 'sleeper', 23:00–05:30) fills every night on the two waiting-row benches (interiors made them prio 1, b032c1e5: both always there, Low included; it was 60%), wearing the loiterer's worn street clothes. At 03:00 the check shows 1 sleeper on Low and 2 on High. At 23:40 on Low the 10-person budget is used up first, so the bench stays empty.

- The occupancy test and seeds 1974, 7 and 23 PASS.

**vs GTA V / VI / RDR2:** RDR2's station waiting rooms seat a few travellers with luggage at night and a crowd in the day. GTA V's interiors are mostly empty. Penn now does the RDR2 thing, filled by the hour.

## Cutscenes: the world keeps living round the anchor, nobody walks through the shot

Oversight: extras froze in cutscenes (engine ran sim.update only in 'play'); engine will keep ticking it. The sim side is the new `Simulation.setCutscene({ anchor, marks, lens } | null)`, also on RemoteSimulation:
- **anchor**: the sim's focus while the cutscene runs, in place of the focus passed to update.
  - Within 150 m of the last focus nothing is respawned. The settled crowd, parked cars and interior occupants stay put.
  - Further off, the world round the anchor fills at once, as on any focus jump.
- **marks** `{x, z, r}`: cast actors' spots.
  - They become solid furniture for walkers.
  - Ambient people standing on them leave at the start, under the cut.
  - Nobody spawns on them.
- **lens** `{ax, az, bx, bz, half}[]`: the camera corridor as capsules.
  - Ambient walkers in it leave at the start, and nobody spawns or steps out of a shop into it.
  - Walkers never about-turn in a frame (oversight: that's the robotic tell). Checking every metre up to 5 m ahead, a walker who meets the corridor:
    - with a corner before it and a way on from there that stays out of the shot, walks on and takes that way (chooseNext weighs shot-bound ways at −50);
    - otherwise stops short with a look in the shop window beside them (solo, hands free, a storefront within 3 m) or a look about (1.4–3.2 s), and turns back over the last 0.9 s of it.
  - Stepping back onto the sidewalk facing away from the way on ('free' → 'walk'), a solo walker goes the way they face and a group member turns over 0.6 s. This is cutscene-only for now: in play it shifts the shared rng stream and two unrelated checks flipped (police response 56 s on seed 23, a ram overlap on 1974). The normal-play snap is a separate follow-up.
  - Crossers on the roadway and cars are left alone (traffic through the background of a shot is life).
- Never touched: cast (castId), goal-driven people (companions, followers, escorts), police, regulars and vendors.

New headless check `cutscene`, run each gate. Madison Sq at 15:00: a lens laid across the busiest sidewalk within 40 m, a mark beside it with a cast actor on it, the player 90 m away, 60 s.

| seed | in the lens | on the mark | cast moved | about-turns in one step near the shot | stop-and-turns (window / look) | settled kept after 60 s |
|---|---|---|---|---|---|---|
| 1974 | 0 | 0 | 0 | 0 | 17 (0 / 17) | 141 / 147 |
| 7 | 0 | 0 | 0 | 0 | 28 (0 / 28) | 151 / 155 |
| 23 | 0 | 0 | 0 | 0 | 34 (1 / 33) | 181 / 183 |

A first version looked only at the point 3 m ahead, and a 3 m-thick corridor slipped between samples; per-metre sampling fixed it. The check now fails on any about-turn in one step near the shot, and if nobody stops and turns.

With the turn-back switched off, the same run had 418 samples in the lens on seed 7, so the check bites.

- Seeds 1974, 7 and 23 PASS. Det hash (seed 7) b80645f0.

**vs GTA V / VI / RDR2:** GTA V and RDR2 freeze or clear the ambient world for most cutscenes and fade it back after. Their bigger scripted scenes hand-place extras and suppress ambient peds in the camera's frustum. Ours keeps the real crowd going round the anchor and steers it off the marks and out of the lens, which is the frustum suppression without a clear-out.

## Robust chaotic checks; walkers never snap round in play

Oversight: make the police-response and ram checks robust to random-stream shifts without loosening their intent, then land the 180° snap fix in play.

**Checks made robust:**
- **Police response:** each of the four scenes now runs over three seeds (the test seed, +101, +202). The median first unit must meet the target (40 s off-peak, 60 s rush) and no run may take over twice it. One seed's single value had swung from 40 to 56 s with an unrelated walker change, which measured luck, not dispatch. Medians now run 9–18 s; the worst single run is 27.9 s.
- **Ram (PIT):** 12 chases instead of 6, so 14–21 ram attempts instead of 8–12. Overlap samples per attempt must be ≤ 0.1, and there must be at least one contact. Now: 1/14, 0/20 and 0/21.
- **Wrong-way pursuit** (also chaotic; it flipped on seed 23): oversight preferred more chases to a wider band. It now runs 12 chases instead of 6, with a 6% band (was 5%) on the mean gap with wrong-way runs against the legal-only mean. Now 162 vs 173, 168 vs 163 and 161 vs 180 m, with 4–6 wrong-way runs per seed. The section takes 35 s of the test's ~290 s, adding about 17 s.

**No snap turns in play:**
- Walkers turn to the way on at up to 7 rad/s (half a turn in 0.45 s) instead of in a frame. That covers leaving a shop window, a stop, or stepping back onto the sidewalk.
- Window shoppers turn to the glass the same way.
- A solo walker stepping back onto the sidewalk facing away goes the way they face; a group member turns over 0.6 s. This is now in play, not just cutscenes.
- New check `playTurns`: Madison Sq at 14:00, 80 s, every walker within 40 m in view. About 60,000 samples per seed and 0 half-turns in one step. Without the rate limit, the same run on seed 1974 had 2.
- **setCutsceneLens(lens)** (engine's ask): moves the lens corridor within a shot (dolly, crane) and removes nobody.

- Seeds 1974, 7 and 23 PASS. Det hash (seed 7) a763d7aa.

**vs GTA V / VI / RDR2:** RDR2's people turn with real foot-planted turns and never snap; GTA V's ambient peds often pivot on the spot in a frame. Ours now turn at a human rate everywhere. The next step to RDR2 is a turn-in-place clip from characters, so the feet step through it.

**PedView.turnTo** (characters' ask, for their turn-in-place 6ce8c49bb): an optional field carrying the heading a ped's turn ends on. It covers walkers turning to the way on, turning to a shop window and turning back short of a cutscene shot, and equals yaw when the ped isn't turning. It is packed on the worker path too (PF 6 → 7). Seeds 1974, 7 and 23 PASS; the worker view error is still 7.5e-5 m.

**Prototype: 20 Hz step on Low** (perf's 15× lever 4; not adopted, oversight to decide). There is a new opt-in `SimOptions.simHz` (default 30, unchanged) and `SIM_HZ=20` for the gate.
- **Saving:** Low goes from 0.353 to 0.285 ms/frame, 19% rather than 33%, because view writes stay per frame.
- **Gate at 20 Hz:** real defects:
  - Low morning cars hit parked cars (15–16; 0 at 30 Hz);
  - corner tight pairs up about 50%;
  - ram bystander overlaps 2/17.
- Not to be enabled without sub-stepped kerb clearance and 30 Hz crowd separation.
- At 30 Hz, seeds 1974, 7 and 23 PASS with det hash a763d7aa, unchanged.
- Oversight dropped 20 Hz (quality loss).

## 15× levers 2 and (c): one hidden class per agent; off-screen walker cut measured and left off

**Lever 2 (allocation):** one fix, the big one.
- Several ped fields (lodN/lodT, goHold, faceYaw, cutTurn, yawGoal, the delivery driver's deliverV/kx/kz/roadLeg) and vehicle lodN/lodT/_chain were added after spawn, in whatever order a ped's life set them.
- Each order is a new V8 hidden class. Over a minute the hot loops (writePedViews, crowdAround, walk, separatePeds, stepPeds) saw more than 4 and went megamorphic, and every number read through a megamorphic load is boxed.
- They are now declared in newPed / the vehicle literal, with values that mean the same (0 where the code tests truthiness or uses `?? 0`, undefined where it tests undefined). Peds now have 1 hidden class (was 4 live, many over time); vehicles have 1.
- Logic is unchanged.

| Node, Madison Sq walk, 60 fps loop | before | after |
|---|---|---|
| High ms/frame | 0.70–0.75 | 0.40–0.41 |
| Low ms/frame | 0.353–0.355 | 0.187–0.193 |
| writePedViews per call (478 peds) | 0.245 ms, 107 KB | 0.023 ms, 2.4 KB |
| sampled allocation, 60 s High | 1376 MB | 183 MB (7.5× less) |

The cutscene and turn work had quietly regressed the sim from the 0.414 ms 15×-pass figure to about 0.72. That regression is gone, and High is back at the 15×-pass figure.

**Lever 3 (off-screen tick LOD):** nothing new. The existing tiers stay: off-screen walkers step every 2nd (under 70 m) or 3rd step, and nothing near or crowded is LOD'd. Wider tiers failed the spacing gate in the 15× pass (patch kept out of the tree). With lever 2, the remaining per-ped cost no longer justifies another try.

**Lever (c): Low's off-screen walker cut.** It is in the tree behind `SimOptions.offscreenCut` (0..0.9, default 0 = off) and `Simulation.setOffscreenCut(f)` (the kill switch; also on RemoteSimulation).
- How it works:
  - The cut zone is out of view, more than 40 m off, and not in the cone the camera is turning toward (its turn rate times 1 s).
  - Walkers there count as 1/(1−cut) in the spawner's band caps, the hour's target and the cull, so the zone thins and nothing else should change.
  - Within 40 m all round, a whip-turn always finds a full street.
- Proof (`npx tsx tools/sim/offcut.ts --cut 0.5` → docs/perf/offcut_proof.json, seed 1974, Low preset, same rig):
  - In frustum within 60 m, 5 frames 3 s apart, median off → on:
    - rush hour: 23rd St 53 → 58, Madison 45 → 40;
    - night: 23rd St 41 → 41, Madison 30 → 22.
  - 360° pan at 60 and 180 °/s: people appearing in view within 50 m who weren't in the sim a frame before: 0 → 0 (one case 0 → 1).
  - CPU: Low 0.143 → 0.136 ms/frame (5%). Off-screen walkers already step at LOD 2–3, and at rush hour Low's pool sits at its 240 cap either way.
- Guard: the gate now checks agentShapes. One key order for peds and one for vehicles across the whole 90 s playTurns run, or FAIL.
- Verdict: it **fails** oversight's "in-view density unchanged" bar. Walkers entering the view come from the thinned sides, so night Madison drops 27%. It saves 5%. It stays off. Recommend not enabling it.

**vs GTA V / VI / RDR2:**
- GTA V and RDR2 cut off-screen population hard on consoles and refill on turn, and the thinning shows when you swing the camera at night.
- We keep the full street, and the sim costs about 0.2 ms a frame on Low (Node) without it.
- GTA VI's dense crowds will need the same honesty: thin only where nobody can ever see, or not at all.

## Mission agents: someone to chase, follow or shake off (gameplay request 31)

31 objectives (chase, tail, escape) used to finish by themselves after 3 s because nobody was there. `src/sim/agents.ts`
puts one person or one car on the street per agent. The sim moves and measures; gameplay decides caught, lost or shaken.

```ts
sim.startAgent({ id: 'o6b', role: 'quarry', body: 'foot', x, z, cast: 'npc.fare_runner', route: [{ x, z }] }); // same id again: replaces
sim.agentStates        // {id, role, body, agentId, x, z, yaw, speed, distance, visible, unseenS, closeS, cornered, notice, state}
sim.setAgentSight(id, true | false | null)            // gameplay's raycast instead of the street-level sight test
sim.stopAgent(id, 'remove' | 'ambient' | 'hold')
// event missionAgent {id, what: 'failed' (+ reason) | 'cornered' | 'noticed' | 'lost' | 'arrived' | 'gone'}
```

| Role | On foot | By car |
|---|---|---|
| quarry | Plans over the sidewalks to corners he reaches before you do. 6.3 m/s for ~6 s, then 4.4 with stops for breath at 2.7 (the player sprints at 6.0 for ~9 s, runs at 3.4); after 35 s he wears down. Crosses through traffic when every car can still stop. `route`: where he'd rather head | Takes the turn that ends furthest from you three blocks on, keeps to the side where it can pass a queue, runs lights when the junction is clear, never leaves the map |
| tail (`oblivious`: never suspects) | Walks `route`, looks back now and then. Too close (9 m) or stared at: suspicion rises, then `noticed`, and he runs | Same by car (14 m) |
| pursuer | After you while he sees you, then to where you went, then gives up (`loseS`, 12 s) | Same (25 s). Sits on your tail 9-15 m back. No siren, no ramming, no wrong-way runs |
| driver | - | An ordinary car on a route (a rival cab). `ghost` needs `enableDebugDriver(true)`: it stands in for the player's cab in the test bot |

A chase car stuck more than 5 s loses the cars in front of it, but only ones the camera can't see. The debug driver
does the same after 15 s with no such limit, so it must stay out of the game.

**Checked** (`npx tsx tools/sim/agents.ts --seed N`; the foot part is in the gate as `missionAgents`): seeds 1974, 7, 23, 5, 11, 8 pm.
- hack o6b: started 7 m downtown of a player at 42nd & 8th and left alone, he runs down Eighth and passes within 7-56 m of 38th St.
- With gameplay's own mission runner, hack o6b plays start to finish headless (gameplay, on c06539af). Their catches at a 12 m
  head start were 13-45 s; the 13 s ones were him stopping at the 41st St kerb for traffic. He now looks a few strides before
  the kerb and turns without stopping. Same chase, seven seeds, catch times by head start:

  | Head start | Caught after (s) |
  |---|---|
  | 8 m | 18-44 |
  | 12 m (what gameplay ships) | 31-46 |
  | 16 m | 44-65 |
  | 22 m | 58-80 |
- One agent adds one person, draws no random number until it starts, and gives the same chase twice for the same seed.
- CPU per agent per step: foot quarry 0.008 ms, foot pursuer 0.003 ms, car quarry 0.004 ms (Node; the agent's own planning).
- Car quarry: 421-725 m in 90 s, no collisions. The debug driver took 217-379 s from 23rd & 7th to 34th & 6th.

**Not good enough yet**
- A car quarry can still sit up to 15 s at a full red in evening traffic.
- On seed 11 the pursuing car was shaken by traffic alone after 60 s, before the player did anything clever.
- Pursuers on foot don't cut you off as a team, and cars don't make U-turns.
- Sight is street-level: it knows building lines, not parked trucks or parks. Gameplay's raycast should override it.

**vs GTA V / VI / RDR2:** GTA V's fleeing targets mostly follow recorded paths, so they look great once and the same every
time. Ours picks its way through the live street, so no two seeds match, at the price of less stage-managed moments. RDR2 is
still ahead on the body language of a chase: stumbles, glances back, shoves. Those need clips from characters.

## Ordinary shops and halls get their people (interiors 42e2ead2)

28 roles interiors lays in everyday units were never filled, so a bodega had nobody behind the counter. They are now:
19 who work there (counterman, beautician, waitress, desk clerk, priest...) and 9 who come in (stools, booths, pews, pool
tables, union hall...). The slots carry no hours, so each has a sensible default: the union local meets 18:30-22:00, shops
keep shop hours, the church fills for Sunday Mass. Named characters' slots stay empty for the real character. Whoever runs
the place is drawn before the customers when a tier's budget is short. Slot heights are used exactly as laid (diner and bar
stools are raised on purpose).

**Checked** in the gate (`occupancy`): 60 real units, two of each kind, at four times of the week on Low and High: staff at
their posts in hours and gone out of them, nobody inside anybody, budgets kept. Not yet seen on screen with real characters.

**vs GTA V / VI / RDR2:** most of GTA V's shopfronts are painted shut. RDR2's shopkeepers work: they sweep, stock and look
up when you come in. Ours are at their posts at the right hours, but they only stand there; that needs work clips.

## Trucks reach the shop they're delivering to (on engine d75fddfd)

About half the delivery trucks that picked a shop never stopped there. A truck slowing for its own stop counted as stuck
behind something, changed lanes to get round it and drove past. Buses and cabs had the same rule. Trucks also picked shops
further out than the sim keeps vehicles. Six seeds, 6 minutes each at Madison Square, 10:00:

| | Picked a shop | Got there |
|---|---|---|
| Before | 35 | 19 |
| After | 22 | 21 (the other was in a fender-bender) |

**vs GTA V / VI / RDR2:** GTA V's vans mostly just drive about. Ours stop at a shop, and a driver carries the boxes in. RDR2's
wagon loading is still better animated than our carton on the shoulder.

## Mission cars: a chase, not a queue

On the merged data the car tests passed on 2 of 5 seeds. The cars spent the chase in 8 pm traffic. Changes, all only while a
mission car is running:

- **Half the usual traffic** while a car chase (or the debug driver) is on. Cars the camera can't see go first, nearest the
  chase; none go in view, and no buses, cabs with a fare or service trucks. Back to normal when it ends.
- **A pursuer stays in the lane of the car it's behind** and turns where it turns. It used to plan its own way and change lanes
  just as the player turned off.
- **No crossing to another lane** for a street its own lane already leads to.

| `tools/sim/agents.ts` with cars | Before | After |
|---|---|---|
| Seeds passing | 2 of 5 | 11 of 12 (all five of 1974, 7, 23, 5, 11) |
| Debug driver, 23rd & 7th to 34th & 6th | 306-420 s (one never arrived) | 174-264 s |
| Fleeing car in 90 s | 324-496 m | 395-510 m |

The failure (seed 99): the pursuer waits at a crosswalk for people and the player gets away. A new check measures whether a
mission car's body reaches into another car: never, on all 12. The fleeing car can still stand up to 16 s at lights. These car
tests are run by hand, not in the gate. Tried and taken out: overtaking across the centre line (rarely possible, and it cut in
on other cars).

**The rival cab** (hack o4, `race: true`): a driver racing the player drives harder when behind, through a red when nothing's
coming, and eases off when well ahead. A scripted player from 23rd & 7th to 34th & 6th, five seeds:

| Player | Player there | Rival before | Rival now |
|---|---|---|---|
| Quick (9 m/s, no stops) | 127 s | 175-274 s | 132-179 s |
| Slow (6 m/s, no stops) | 190 s | 195-207 s | 193-197 s |

So a player who keeps moving wins, with the rival at most 200 m off. One who stops loses.

**vs GTA V / VI / RDR2:** GTA V also thins traffic in missions, and its drivers weave, mount kerbs and ram. Ours obey lights and
lanes, so a chase is slower and tamer than theirs.

## Eleven more roles, and a hot-dog cart at 38th & 6th

Betting parlour, token booth, garment shop, stoops and roofs get their people (interiors 9d8b0f4c, whose shops now carry
their own opening hours). Sunbathers stay in when it rains. Story characters' slots, the bondsman's and Carmen's rooms among
them, stay empty for the real person. If two slots share a spot, only one is filled. A hot-dog cart with its vendor is always
at the NW corner of W 38th & 6th in its hours (about 10:00-22:00) for gameplay's side_hat_wind.

**vs GTA V / VI / RDR2:** GTA V has few people on roofs and stoops. Ours are there by the hour, but they stand or sit still.

## Chases worth watching

`src/sim/chasedrive.ts`. A mission car that's fleeing, hunting or racing leaves the lane rules and drives the whole width of
the street. Ten times a second it predicts where every car and person near it will be over the next 2.6 s, tries every line
across the road, and takes the one with the most room and speed. It works for `quarry` and `pursuer` by car, and for drivers
with `race: true`. No random numbers are drawn from the city, so the same seed gives the same chase.

- **Driving:** weaves between lanes, uses the oncoming side of a two-way street, lifts off and looks at a red and then goes, cuts
  right turns over the kerb when nobody stands there (at 8 pm somebody nearly always does), scrapes along parked cars.
- **Shut in:** backs up and swings out in a three-point turn, or leans on the horn. The drivers in front then go on the red if the
  junction lets them, and cross traffic brakes for them.
- **Mistakes the player can use:** runs wide, brakes too late, stalls (1.3 to 2.2 s).
- **Everyone else:** drivers it bears down on honk and swerve, people in its way jump clear, and a car that hits it stops dead
  and knocks it aside. It stops rather than drive into anyone.
- **City rule kept:** it never takes a one-way street the wrong way. That stays with police siren pursuits.

```ts
sim.startAgent({ id, role: 'quarry', body: 'car', x, z, level: 'easy' | 'normal' | 'hard', temper: 0.6 }) // temper 0..1: how reckless
// event chaseMoment {id, what, x, z}: oncoming, red, nearMiss, nearMissBus, scrape, crash, kerb, brakes, reverse, wide, late, stall
```

Eight seeds, 90 s from 34th & 6th at 8 pm, chased by a scripted car at up to 15 m/s:

| | easy | normal | hard |
|---|---|---|---|
| Top speed | 16 m/s | 19 m/s | 23 m/s |
| Driven in 90 s | 659-1101 m | 894-1263 m | 692-1408 m |
| Seconds within 9 m of the player | 37-53 | 14-46 | 0-44 |
| Longest stand | 3.7 s | 5.8 s | 2.9 s; 43 s once, boxed in at a red |

Before this it drove 395-510 m and stood up to 16 s.

**Pursuer:** stays 8-10 m off a player's tail and takes the corner the player takes, even a few metres into the junction. At a
crosswalk with people on it, it slows, uses the horn and goes when they've cleared. Seed 99, where it used to give up there, passes.
**Rival cab:** a player averaging 9 m/s beats it narrowly on all six seeds. One averaging 6 m/s usually doesn't.

**Checks:** the car tests are in the gate, on six seeds (each of its three runs covers two): 1974, 5, 7, 11, 23, 99. They also check the
three levels, that the same seed repeats, that no chase is dull, and that no body reaches more than 0.3 m into another.

**Halving the traffic isn't visible.** 24 chase starts on Madison and 7th Ave (3 pm and 8 pm, 10 s each, player's camera), every
vanished car checked against the building footprints: 94 went with a clear line to the camera, against 135 in the same views with
no chase. Those listed under 220 m were 170-215 m off: the ordinary edge of the simulated traffic. Filmed in the browser on
Madison: `docs/sim_chase_strip.jpg`.

Fixed on the way: a second simulation in the same process turned its first people round by degrees instead of placing them, so
the same seed drifted apart. It no longer does.

**vs GTA V / VI / RDR2:** This is GTA V's kind of chase now: weaving, oncoming lanes, reds, near misses and mistakes. GTA V's cars still have more:
they ram, spin, take damage and lose parts, and send street furniture flying. Ours don't knock over trash cans, and a crash is a
stop and a shove, with no wreck.

## Tails that get there, and the tackle

Gameplay found M4 stuck: Dwayne walked up to the player and stood there for good. Five faults, in `src/sim/agents.ts` and the walking code:

- **Wrong way round:** the route planner stopped at the nearer end of the destination block and ignored the walk along it. M4 o2 is now
  about 370 m (was 540-830 m). Pursuers use the same planner.
- **Stuck behind the player:** people always stepped to one side of someone in their way, even with no room there. They now take the
  side that has room, which applies to everyone on the street. A tail held up for over a second shoulders through, then tries the other side, then squeezes past.
- **Vanishing:** for one step after each look over his shoulder he had no orders, so he could be thinned out with the crowd, or hail a
  cab and leave in it. Mission people are now exempt from both.
- **Slow:** he walks at 1.55 m/s (was 1.4), about 1.28 m/s with the kerb waits (was about 1.05). Planning his way again every 8 s also
  restarted his patience at the kerb, so one run stood 168 s. He now keeps his place, and after 10 s goes in the first gap.
- **Spotted from too far:** outside his notice distance he only reacts to someone running, or someone straight in front of him for over 3 s.
  Someone standing still more than 4 m away doesn't alarm him, so the player can stop and blend in.

**Tackle:** `setGoal(ped, { act: 'tackled' })` puts anyone on the ground for 4 s, then he gets up. A mission's man then stays where he fell,
state `cornered`, event `missionAgent {what: 'tackled'}`, and `stopAgent(id, 'hold')` straight after doesn't stand him up early.

Checked: 18 tails (3 routes, 6 seeds) all arrive; gameplay's `tailLive` test passes on all six story tails. In the gate: a tail with someone
planted in front of him every 12 s, and the tackle.

**vs GTA V / RDR2:** tailing works as in GTA V, with a longer leash and a way to blend in. A tackled man goes down with a fixed
animation; both of their games use physics for the fall, and he doesn't struggle or try to crawl off.

## The cab chase (hack o6b)

He was caught 3-7 s after the player jumped out of the cab. Now it's 63-71 s on foot, on six seeds, against a scripted player who sprints at
6 m/s until his stamina goes. What changed in `src/sim/agents.ts`:

- **He looks further:** crosstown blocks are 250 m and he only planned 170 m ahead, so with traffic at a crossing he had nowhere to go and stopped.
- **He isn't cut off:** a turn counts against him if the player could cut the corner, and so does any way that runs past the player.
- **Away first:** with someone at his heels, where the mission sends him matters less than getting clear.
- **No dithering:** he keeps to his choice while he rounds a corner.
- **A car drawing level:** he stops short and doubles back, and the car has to turn round (event `missionAgent {what: 'doubledBack'}`).
- **Fresh legs:** 13 s of sprint when the player gets out (was 9).

In the gate: he must last 8 s on foot and be catchable.

**vs GTA V / RDR2:** the length is right for a foot chase in GTA V. Theirs has more in it: fences, alleys, shoved bystanders, a stumble. Ours is
mostly one long run down a crosstown block, and it goes much the same way on every seed. That's the next thing to improve.

**Shut in at a light:** the runner's car could stand for 43-47 s with a way out in front of it. It had decided to back up, its tail touched a cab
as it steered, and it kept trying. Now it backs up straight when steering won't fit, and gives up at once if that fails too. Over 24 chases
(8 seeds, 3 levels) the longest total standing time is 3.7 s.

## The street notices how you look

Narrative wrote 222 lines for people reacting to the player: police after them, bad driving, a beating, good clothes. The sim now decides who says one
and when; audio already picks the line and goes through a whole pool before repeating.

- **Wiring:** `sim.setPlayerLook(look, quiet)`, called when either changes or once a second. `look` is `wanted | bad_driving | bruised | sharp` or null.
  Remarks come out as `pedGreets` with that context and `look: true`, so audio needs no change.
- **Who:** someone within 5 m, looking towards the player, with nothing of their own to say about them (no grudge, nothing they saw). Each person has one
  chance in four, then says nothing for 45 s. Policemen never remark on a wanted man.
- **How often:** one at a time. At least 12 s apart when wanted, 30 s after bad driving, 45 s when beaten up, 2 min for clothes. Walking for three
  minutes at Herald Square or 42nd & 7th gave 3-10, 1-4, 3 and 2 remarks.
- **Scenes:** with `quiet` on, nobody on the street says anything, ordinary greetings included.
- **Shops:** gameplay's `src/engine/ShopTalk.ts` does this indoors, from the people the sim places there.

In the gate: distance, facing, spacing, silence in scenes, and that remarks do come.

**vs RDR2 / GTA V:** RDR2's townspeople comment on blood, dirt and clothes, and GTA V's on damage and outfits, so the four subjects match theirs. RDR2 also
lets you answer back to that very line, and reacts to more: weather on your clothes, what you carry, the smell. Our regular lines are three a
pool per subject, so a long night will repeat them.

## Room between people at the corners

Street crowd's pictures at 23rd & 5th showed knots of 13 people within 2 m. Oversight's aim: no two walkers under 0.6 m, centre to centre, except couples,
and people waiting at the kerb in two or three loose rows. What was wrong, in `src/sim/peds.ts`:

- **Everyone went through one point.** Each corner has a single node by the kerb. People now step onto a crosswalk, off it, and round the corner of the
  block from where they stand.
- **Paths crossed on the crosswalk.** Stepping on put people on the opposite side from where they stood (a wrong sign).
- **Crosswalks were too narrow:** 2.4 m, though they are painted 3 m apart.
- **Waiting people blocked the pavement.** They now line the kerb up to three deep, about 0.8 m apart, and leave the building side free.
- **Walkers keep 0.62 m** (was 0.5), except couples, and anyone stuck in a crush for 1.5 s, who squeezes by at 0.5 m.

Eight runs before and after (six seeds, 14:00 and 17:30, 500 people):

| | 14:00 before | 14:00 now | 17:30 before | 17:30 now |
|---|---|---|---|---|
| Sidewalk walkers under 0.6 m from anyone | 12.4% | 8.2% | 19.0% | 11.0% |
| Walkers under 0.6 m from another walker | 2.8% | 3.2% | 6.3% | 4.3% |
| Average walking speed | 1.09 m/s | 1.05 m/s | 1.04 m/s | 1.03 m/s |

So passing people who stand is clearly better, and rush hour is better. **The aim isn't fully met:** 3-4% of walkers still get closer, mostly in a brief squeeze at
a corner, and the largest knots are about as big as before. Fewer people per light would be the next step.

**vs GTA V / RDR2:** GTA V's pavements hold far fewer people, so they rarely bunch. Ours are denser, as Manhattan should be, but a rush-hour corner still looks tighter
than either game.

**Two missions had to follow.** With people keeping more room, a man being tailed could be held for 10 s when the player stood right on a corner (seeds 1974 and 23;
the limit is 8). After 3 s he now really squeezes past: he and the people beside him accept 0.28 m, and he may step half a metre outside the usual path at the corner.
The longest hold on six seeds is 7.2 s, most are 3-4 s. The easy car chase came out with only three events on two seeds (the minimum is four), so easy
drivers now try something every 8 s instead of 11. Their top speed is unchanged.

## Where people look, and who is together

`PedView` now has `lookX`/`lookZ` (world position, NaN when they look at nothing in particular) and `groupId` (0 when alone). Someone who greets the player or
remarks on them looks at them for 2.5 s. People walking together share a `groupId` and take turns looking at each other, a few seconds in every eleven.
Both come from the clock and the ids, so the sim's random draws, and every seed's street, stay the same.

**vs RDR2 / GTA V:** RDR2's people turn their heads to you as they greet you, and companions look at each other as they talk. The sim now gives the renderer what it needs for both;
it isn't on screen until street crowd turns the heads.

## The packed corner, spread out

Oversight asked for the same number of people, spread out, and for a new measure: walkers whose body overlaps another's (under 0.45 m) for more than half a
second, under 1%. What was wrong at 23rd & 5th:

- **People creeping in a jam never joined those waiting for the light.** They pressed into each other through the whole red. Anyone held up for 2 s now waits with
  the rest. This was the main cause of the big knots.
- **A narrow sidewalk was blocked by those waiting.** They now stand one deep there, leaving room for two to pass.
- **Nobody avoided a sidewalk or a corner until it was packed.** People now choose emptier ones sooner, and new people aren't put on full ones.

Six runs before and after (three seeds, 14:00 and 17:30, within 60 m):

| | before | now |
|---|---|---|
| Biggest knot (within 2 m), average | 18.9 people | 13.8 |
| Biggest knot, worst moment | 35 | 26 |
| Walking speed | 1.09 m/s | 1.13 m/s |
| Walkers overlapping someone | 0.00-0.08% | 0.00-0.15% |

The number of people out is the same (three runs counted: 436-500 in all, before and now), with about a tenth fewer of them within 60 m of the corner. On the
crosswalks people use the full width and 64-73% keep right. The gate now checks the overlap (limit 1%).

**vs GTA V / RDR2:** neither has corners this busy. Ours still bunch at the lights, as real ones do, and a knot of 20 or more still happens at times.

A row of people waiting could now hold up someone chasing the player on foot (seed 99: he hung back at 2.7 m), so he shoulders through them. The mission checks pass
on eight of nine seeds. On seed 2024 the cab-chase runner was caught after 5 s, because he turned across the player's path at the first corner (fixed below).

The gate also caught an older flaw: someone stepping round the back of a truck stopped on the crosswalk could be put back on the crosswalk in a single step, under the
truck as it moved off. They now walk back.

## A tackled runner is carried on by his run

Someone brought down at a run used to stop dead. Their speed now falls evenly to zero over 0.6 s (1.5 m at 5 m/s), straight ahead, heading fixed until they are up.
Walls and kerbs end the slide, and so do cars on the roadway. The same goes for anyone the player knocks down on the sidewalk while they run. In 2,522 random
tackles nobody left the pavement; two ended up overlapping a stopped or creeping car. The gate checks the distance, that he lies still afterwards, and that he doesn't turn.

**vs GTA V / RDR2:** both use a physics ragdoll, which reacts to everything it hits. Ours is one filmed fall with the right momentum: good for a clean tackle on a sidewalk,
plainer when someone is knocked into something.

## The runner doesn't cut across you

On some seeds the cab-chase runner was caught within 3-8 s of the player jumping out: he turned across their path at the first corner. Now:

- **He looks along the first 45 m of each way out** and works out how near someone running straight at him would get. A way that swings back in front of them loses to any
  that doesn't; if every way is bad, he takes the widest gap.
- **Boxed in, he also considers the long crosstown blocks.** He used to see only the next 170 m, so with traffic on the crossing ahead his one idea was to turn back.
- **People give way to someone sprinting.** He used to share every shove equally with those waiting at the corner, and it held him to about 2 m/s.

Caught after, on 69 seeds: 63 s at the soonest, 80 s at the latest (before, three of the first 30 seeds were under 8 s). The gate's limit is now 30 s (was 8). The test's player runs straight at him; one who
reads the street and cuts corners will do better.

**vs GTA V / RDR2:** their runners mostly follow a set route. Ours picks his way by where you are, so it differs every time.

## Cars steer

Cars used to slide sideways with the nose straight ahead, both changing lanes and at the kerb.

- **The body points where it's going**, in the views only; the sim's own heading is still the lane's.
- **A lane change takes about 27 m of driving** (it was a fixed 2.2 s, even standing still), and is finished by the stop line. A car starts one only with room to roll across.
- **Cabs come in to the kerb while still rolling** and stop with the wheels by it, or beside the parked cars where there's no gap. They used to stop in the lane, then slide 2 m.
- Two older flaws came up and are fixed: cars leaving the same lane to opposite sides didn't see each other, and a car changing lanes at the edge of the map stood still for a moment.

| | before | now |
|---|---|---|
| Moving more than 5 degrees off the nose (cars above 2 m/s) | 13-15% of the time | about 1% |
| Sideways slides while stopped at the kerb (5 minutes) | about 1,100 steps | 0 |
| Steepest angle in a lane change, typical | 0 | 11 degrees |

Still open: in thick traffic a car can be caught halfway across by the queue and stand over two lanes. After 8 s held like that it still eases over without rolling.

**vs GTA V:** its cars have real front-wheel steering and suspension. Ours follow the path and turn the body to match, which looks right from the sidewalk; the front wheels
themselves don't turn yet.

## A cart that shut the sidewalk

Gameplay's M26 tail stopped arriving. Replayed from the Hotel Corwin along W 31st by Broadway, he failed 11 times in 12 at busy hours. A hot-dog cart and the man behind it filled the whole
1.5 m walking strip on that side street, and everyone behind them stood there for good, ordinary walkers too. It could happen before, but the packed-corner change made it far more
common. Vendors now set up only where there's room to pass behind them (about one stall in forty was somewhere too narrow). He now arrives in every replay (18 on the final code, in 225-282 s). If a crowd
still stops a tailed man for 12 s within 25 m of a point on his route, that counts as reaching it. The gate walks this route on every seed.

**vs RDR2:** its tails are scripted walks through a crowd that is kept clear of them. Ours goes through the same street as everyone else, so the street itself has to work.

## Room to change lanes, and ambulances

- **A car starts a lane change only with room on the other side:** 14 m behind a slow car, 9 m otherwise. Held up for 6 s or more before a turn it must make, its own length and a metre will do.
- **Drivers let a siren through better.** A cab pulling in to the kerb leaves the gutter free. Drivers near a siren move over at once. If the unit is stuck, the car boxed in ahead of it may
  change lanes, and a double-parked driver runs back and pulls off.

First unit to an off-peak call by the Flatiron, 60 runs or more each: 65 s at worst before the cars learned to steer, 34 s now; the average is about 18 s in both.

Still open: in thick traffic about 2-3% of car time is spent stopped partway across, and a car held like that for 8 s still eases over without rolling (roughly 0.4% of car time).

**vs GTA V:** its traffic mostly stops dead for sirens. Here drivers make room by where they are, as New York drivers do.

## Reasons to be somewhere

Before this, 60-94% of the people within 60 m were simply walking through, and 1-4% had stopped for a reason of their own. `src/sim/linger.ts` gives some of the same people one (nobody is added):

- **At the wall:** reading the paper (`act:readPaper`, mostly mornings), smoking (`act:smoke`), leaning and watching the street (`act:lean`).
- **Waiting for someone** (`act:waitSomeone`), and quite often someone comes: a walker heading their way stops, the two talk (`act:talk`), and they walk on together. Others give up and leave alone.
- **How many:** 5% at night, 8% in the morning rush, 14% at lunch, 15% in the evening. In view they walk over to the wall; out of view they are simply there.
- **Where not:** a sidewalk with less than 2 m to walk on, a doorway, a cutscene's shot, within 8 m of an active mission marker.

The crowd renderer already draws all of these by name.

**In the rain** (`setRain(0..1)`, eased by weather): people without an umbrella walk faster and a few jog; some stand in by the shopfronts (`act:shelter`) and go when it eases. Three people in five own
an umbrella and put it up at their own point (`PedView.umbrella`). Cars drive up to 18% slower. Not done: standing exactly under the awnings (that needs their positions).

**vs RDR2 / GTA V:** RDR2's townspeople each have a day, and GTA V places its loiterers by hand. Ours are passers-by who stop, so it works on every block in the city, but nobody has a whole day of their own yet.

## Smaller things in the same step

- **People hailing a cab stay at the kerb.** Passers-by nudged them inward and they never stepped back, so two or three could wall off a side street. Held-up walkers on W 22nd: 3.1% to 0.7%.
- **A delivery driver** with an ambulance stuck behind his truck now runs to the cab and pulls off. Before, the truck could leave without him, and the ambulance hit him in the road.
- **Customers no longer cut through a building's corner** to join a cart's queue.
- **Feld loft** (interiors): `garment_worker` and `presser`, 08:00-17:30, 18 to 21 of 23 machines worked; within the cap on phones.
- **`setKerbBlocks`** for things standing in a parking lane (weather's steam stacks): no parking and no pulling in within 4 m.
- **E 23rd's fenced lot** (building 2814): no doorways, window shopping or deliveries there.

## One minute of 23rd St, filmed

From the south sidewalk at eye height, 14:00, high quality. Cars pull up in line, wait out the red and move off in order; a truck, a bus and an ice-cream truck pass or stop as they should. In the logged
positions no car within 45 m moved more than 11 degrees off its nose. No cab pulled in to the kerb during that minute, so that move has only been checked in numbers.

## A block that dislikes you shows it (and the tackle, filmed)

- **Talk rate.** An ordinary passer-by speaks one time in twelve (8%), whether the block likes the player, dislikes him or he looks
  wanted, hurt, dressed up or has just driven badly. Never more than two voices near the player within 4 s. Someone who saw the player
  do harm speaks at once if it was in the last 20 s, afterwards one time in four.
- **What the others do.** On a disliked block, or when the player is wanted, people coming his way look, three in four step aside
  (a metre and a half), and a few cross the street in mid-block well before they meet. Each person once a minute. In 5.5 minutes up and
  down 23rd: 74-116 looked, 57-94 stepped aside, 0-3 crossed; 11-25 lines in all.
- **Bumps.** Brushing past someone used to count against the player with the whole block and everyone within 8 m, so an ordinary walk
  through a rush-hour crowd ended at a reputation of -7 to -22. Now only the person bumped minds. Knocking someone down still counts.
- **The tackle with a bag, filmed** (browser, small time steps): the bag falls and stays where it lands, she slides, lies flat, gets
  up. A passer-by no longer stops right up against someone on the ground. She walks off without her bag: open, with crowd.
- **Seen in the pictures of people standing about:** act names reach the bodies near the camera, but there is no newspaper in the
  reader's hands yet (crowd), and `lean` leans on air: the walking strip ends 0.3 m or more short of the wall.

**vs GTA V / VI / RDR2:** GTA V's passers-by insult you at random whatever you did; RDR2's remember, and step aside or lower their
eyes. This is now nearer RDR2: most reactions are seen, few are spoken. Still behind RDR2: no one greets by name, and no one tells
the next person what you did.

## The game's own people, and real cabs

- **The game had no moving cabs.** `content/npc_archetypes/cab_driver.json` replaces my cab driver and names his prop "cab
  (vehicle_role.cab)"; the reader wanted exactly "cab", so every cabbie drove a plain car (exteriors found it too). Props are now
  matched by word ("box truck" gives a truck), and what a game file leaves out stays the built-in's (pace, patience, hailing, vehicle,
  a driver's share of the traffic).
- **The gate runs with the game's 110 people files.** Until now it only ever used the built-ins, so crowd figures above this section
  come from a slightly different crowd. New check: cabs are 12% or more of the traffic at 23rd St and at least three stop in 4 minutes.
- **Share of moving vehicles that are cabs** (seed 7): 29-41% by day and evening, 42-66% at 4 am, when the total falls from about 130
  to 60. Never seen moving on their own: bicycles, motorcycles, patrol cars. Trucks are too many on W 23rd at 23:00 (24%).
- **A bag knocked out of someone's hand** (`sim.bagDropped(pedId, x, z)` from the renderer): back on their feet they step over and
  pick it up (`act:pickUp`, 1.6 s, then `pedPickedUp`); someone running or on a job leaves it (`pedLeftBag`). `PedView.dropped`.
- **The 45 ms frame at the first ambulance is 12 ms:** parking slots' unchanging part is worked out a street a step, ahead of time.
  The street is identical with and without it.
- **Smaller:** always a delivery somewhere near on a working day; a stray dog keeps off the roadway at corners; `lean` is gone (they
  leaned on air); rain clothes only in rain.

**vs GTA V / VI / RDR2:** cabs stopping for hailers, blocking a lane and leaving is what makes GTA V's streets feel used; we had it built
and switched off by a file. Still behind: no patrol cars passing by, no cyclists.

## Getting into a cab, racks in the Garment District, 42nd St at night

- **People get in and out of cabs.** On film the fare stood beside the cab for 7 seconds and was gone. Now they step over to the
  curbside rear door, round the parked cars through a real gap in the row, get in (1.6 s), and the cab pulls out; people paying get
  out the same way and walk off. `carDoor {vehicle, door, ped, act, duration, x, z}` is the cue for the door. Cabs look for a free
  piece of curb within 11 m before stopping in the lane.
- **Racks and hand trucks** (`src/sim/freight.ts`, `sim.setLoadingBays(bays)`, `sim.racks()`): from one freight entrance to another,
  07:00-18:00, not on Sundays. A bay's `load` may also be `cartons` (Broadway's wholesale houses, a few closing up till 21:45) or
  `flowers` (from 04:00). On W 37th a rack has a person's body in it 1-8% of the time by seed. Nothing draws them yet.
- **42nd St in the evening** (`src/sim/marquees.ts`, 18:00-02:00): ticket lines of up to 8 and people about under nine marquees, some
  75 of them at once, on top of the street's own; `ticketSold`.
- **Patrolmen:** 15-17 stood within sight of W 23rd and of 42nd St; now 1-4, and none placed within 70 m of another (exteriors 3 saw
  them in its pictures).
- **Hydrants** are the ones that are drawn (970 of 970; before, 11 of the sim's own 883 matched). **Subway:** a station with drawn
  stairs uses only those.
- **A chase car that froze.** With the player close behind as it took a new block, it counted the player's car as standing in front
  of it, and stood for 57 s. Now at most 5 s over five seeds.
- **Real numbers** next to ours, with sources: docs/refs/behavior.md. The worst difference: traffic averages 2.8 mph where Midtown
  managed about 7 in 1971. Cars roll at a normal speed but too few get across on each green. Three quick remedies made no difference
  and are not in; it is the next big piece of traffic work.

**vs GTA V / VI / RDR2:** GTA V's passengers get into cabs through a door that opens; ours reach the door and get in, but until
vehicles opens it they go through it closed. Porters with a job from door to door are closer to RDR2's working towns. Behind all three:
traffic that flows.

### In the same push: a pinched sidewalk comes apart, cabs go off duty

- **Pinched sidewalk (gameplay's mission 4, W 37th & 7th).** A newsstand 3 m across filled the walking strip and two streams stood before it for good: 22-30 people held over 10 s, the longest 258 s. Now people turn sideways after 3 s (couples too) and after 4 s go by along the curb, never over it. Same newsstand, seeds 1974, 7 and 23: longest hold 3.8-4.0 s, 20-32 people through in 160 s, nobody in the road. In the test gate as `pinch` (limit 10 s).
- **Off-duty cabs** (`VehicleLights.OffDuty = 256`; the lamps are by VEHICLES). About one empty cab in ten, one in three from 15:30 to 17:00 while the day men hand over to the night men, one in five from 01:00 to 05:30. They stop for nobody. These shares are chosen, not taken from a source.
- **Chases.** A driver could draw "takes the corner wide" with no corner coming, and then nothing happened for 7 s; now it misses a gear instead. A chased car no longer freezes when the player is right behind it as it enters a new block.
- **Memory.** A comment in the middle of a line had switched off the code after it: a block forgot what was last done there and when (found by gameplay).

**vs GTA V / VI / RDR2:** all from memory, not measured. In GTA V people jammed at an obstacle tend to push on the spot or turn back; ours find the way round. Its cabs have no off-duty state that I know of. Where they still lead: turning sideways to squeeze by is a position here, not yet an animation.

## Traffic moves better, and nobody walks on the spot

- **Avenues at 17:30** (150 vehicles, own measurement, cars within reach of the camera): 2.4 → 3.7 mph overall, 7th Avenue 4.2.
  With 70 vehicles 2.5 → 4.8. Target: 7.1 mph (Midtown, 1971). **Not there yet.** Cars across per hour of green with a queue
  waiting, 7th Avenue around 42nd St: 336 → about 550, where a real lane manages some 1,800.
- **What held them up:** a truck or bus going straight on stopped the lanes on both sides of it, as if it were turning; a car waited
  for room beyond the junction although the one ahead was already rolling; people stepped off the curb against the light in front of
  cars that were about to get green; and people were turned round out of sight at each end of a crosswalk, so they went to and fro
  across the avenue for minutes.
- **Still in the way:** Fifth and Broadway near W 23rd run into the edge of the map (four lanes into one), so they will stay slow;
  on 7th it is queues beyond the junction, people in front of turning cars, and red (44% of the time).
- **Walking on the spot:** 2.9% of walkers moved their legs without getting anywhere (stuck behind someone standing); now 0.3%.
  In the gate as `onTheSpot` (limit 1%).
- **A bus came down on a man crossing.** Whenever someone far off was removed, the list of who is where was wrong for the rest of
  that step, so new cars and people were placed without seeing who was there. An old fault, now fixed.
- **Police:** a patrol car coming back from the wrong side of the road looks beside it first (it swung into a cab).
- **Chases:** a chase car shut in at a light no longer rocks to and fro behind the cars; it leans on the horn until they let it out.
- **Forgiven means said:** someone who forgives the player tells them, also when others were talking at that moment.

**vs GTA V / VI / RDR2:** from memory, not measured. GTA V's traffic flows more freely than ours because there is far less of it and
hardly anyone on its crosswalks; ours is denser and slower than the real avenue. Behind them: flow. Ahead: people and cars that
really wait for one another at the corner.

**State of the test gate for this push (work in progress):** seeds 7 and 23 pass. Seed 1974 fails two mission-car checks: a chase car
entering a junction beside a cab jumps to and fro and overlaps it by 1.1 m (an older fault, not from this push), and the man being
tailed is held 8.6 s by people planted in his way (limit 8). Both are next.

## People react (24 Dec 2026)

Playtest fired three shots in a hotel lobby and nobody moved. Now the street and the rooms answer (`src/sim/react.ts`,
`src/sim/occupancy.ts`; test `npx tsx tools/sim/reactions.ts --seed N`, in the gate as `reactions`). Seeds 7, 23 and 1974:

| What happens | What people do | Measured |
|---|---|---|
| A shot | Everybody who hears it starts at once; close by they duck, freeze with their hands up or run, farther off they look and leave. Drivers brake or put their foot down. Walkers turn back at the edge of the place; later a few stop and stare. | 15, 40 and 25 people within 25 m: nobody stands or strolls on. After 60 s 0, 0 and 2 are left; people are back after 3.5 min |
| A punch | The person hit holds their face, then shouts, backs off, runs or squares up; shaken for 5 minutes, walks faster, tells someone, remembers the player. | 7 to 16 bystanders stop and stare; in 4 of 5 runs one of them walked up and talked |
| A drawn gun | Whoever sees it backs off and goes. Whoever it points at puts their hands up, for as long as it points at them. | hands up 5.2 s for 5 s of aiming |
| A car on the sidewalk | They jump aside, stare after it, one yells. | 33 of 36 people in its path got out of it, **3 did not** |
| Someone on the ground | Up to seven gather, one kneels. Three in ten only look and walk on. | nobody stands on them |
| A shot indoors | The room starts, ducks or runs for the door and comes out on the street. | six rooms, 4 to 33 people each: nobody carries on |

Words are narrative's (contexts shot, punch, gun, bad_driving, body), spoken through `pedGreets`; `pedReacts` carries the voice.

The body movements are by movement (claude/movement-74), under the names used here; they are not merged on this branch yet;
until then people here show the nearest pose there is. Not filmed yet either. The times above are chosen by
judgment, not taken from footage.

**vs GTA V / VI / RDR2:** from memory, not measured. GTA V's people scatter just as fast, but the street fills up again as soon as you
look away and nobody remembers; ours keeps away for a minute or two, and people come back in ones and twos. RDR2 is ahead in the bodies: its people
have a movement for every one of these moments, ours do not yet.

### In the same push

- **The packed corner at Herald Square.** People in line at the curb squeezed into the back of whoever stood in front. Only the first
  in line squeezes through now, slower when someone is right at their nose.
- **Cabs** look for a gap at the curb with room to swing in behind it, not one with a parked car close behind.
- **A sidewalk to wake on** (`sidewalkSpot`) is always inside the playable city, and every bus stop but one has its sign again.
- **`street(e)`**: the engine's word for what the street sees (gameplay's `streetSees.ts`).
- **Lane builder:** junctions wider than their streets can have their corners, crosswalks and stop lines set by hand (`WIDE`), and a
  street can say it has no room for parking (`np: 1`). Tried on the plan for Madison Square: people cross from W 24th by Worth Square
  to the park, signal poles stand on sidewalks, each channel beside the islands has two lanes. Today's map comes out unchanged.
- **The test itself:** the steering check now runs until it has seen seven cab stops (up to 700 s) and the fender-bender is staged if
  none happens by itself in two minutes. The limits are unchanged.

## A cab called by phone (24 Dec 2026)

Playtest and gameplay: two of five called cabs never came, the others took about two and a half minutes. Goal: at a curb within two
minutes in nine of ten calls, otherwise an honest no on the phone. Measured with `npx tsx tools/sim/cabs.ts --seed N`: ten places,
five hours of the day, four seeds, the caller looking up and down the street.

| | Before | Now |
|---|---|---|
| At a curb within two minutes | 0 of 5 (gameplay's test) | **188 of 200 (94%)** |
| Usual wait | about 2.5 to 4 min | about 40 s |
| Late (over two minutes) | 5 of 5 | 12 of 200; 1 of them had not come after four |
| Waits for the caller | 90 s | 90 s, then `cabGaveUp`; another can be called |

- **What was wrong:** the cab was sent to the caller's block, not to a lane by the curb; it changed out of the curb lane for its next
  turn just before it stopped; and after one missed stop it forgot who had called.
- **How it comes now:** the nearest free cab that can really get there, else one from round the corner, out of the caller's sight. It
  picks any curb the caller can walk to (within 45 m), their own first, and gets the lights and the queues into the estimate.
  Held up where nobody sees it, it comes by a quicker way.
- **An honest no:** `callCab` returns -1 when no cab could be there in about three minutes. None of the 200 calls needed it; before the
  slower cab was allowed to set out, a call at the Corwin at 17:30 got a no in about 7% of all seconds.
- **Still late:** where the queue for the light doesn't move for minutes (Madison Square, W 34th at Fifth). That is the traffic itself.

**vs GTA V / VI / RDR2:** from memory, not measured. GTA V's called cab also comes within a minute or so and appears out of sight;
ours has to get through real queues and lights, and so is sometimes late, as cabs are.

### In the same push

- **A bystander steps in.** On security cameras somebody does in about nine of ten street conflicts (docs/refs/behavior.md); ours only
  stared. Now the steadiest one near goes up to the two, talks, and then has a word with the one who was hit.
- **Horns:** a row of cars no longer blares one after another at the same person in the road; one blast in four seconds.

## Pershing Square and Vanderbilt Avenue drive (24 Dec 2026)

`lanes.bin` and `busstops.json` rebuilt on streets' new corners (f5ab3ee14). The old lanes tool would have dropped Park Avenue's east side
road and E 42nd St westbound from Lexington to Madison: a chain of blocks that starts at the edge of the map was pruned block by block.
It now keeps a chain when cars can drive from the edge into the network (`enter()` in tools/pipeline/lanes.ts).

| Cars in five minutes, seed 7 | Noon | 17:30 |
|---|---|---|
| Vanderbilt, 42nd to 43rd | 15 | 28 |
| Park's west side road | 20 | 24 |
| Park's east side road | 10 | 9 |
| E 42nd St | 76 | 80 |

- **Someone on the ground:** the ring round them keeps its places when people push from behind (one ended up standing on the man), and
  if nobody has knelt after ten seconds the boldest of those standing there does.
- **The test** of cabs stopping at 23rd St watches for twelve minutes instead of four, at the same required rate (three in four minutes):
  the same street gave 2 in one four-minute stretch and 24 in twelve minutes.

**vs GTA V / VI / RDR2:** nothing new to compare: these streets now simply carry traffic like the others. From memory, GTA V's bystanders
film or call for help beside a body; ours gather and one kneels, which fits 1974.

## W 37th St at ten in the morning, and rooms that notice a fight (24 Dec 2026)

**Garment District at work** (exteriors' 223 freight entrances and their proposed numbers; a proposal for the look, not a source).
Between Seventh and Eighth at 10:00, High, seed 7, four minutes; `sim.setLoadingBays(bays)` with exteriors' file switches it on:

| | Before | Now | Exteriors' proposal |
|---|---|---|---|
| Racks and hand trucks moving | 3.3 | 4.6 | 8 |
| Men at the halls and tailgates | 0 | about 10 | 8 |
| Trucks double-parked, being unloaded | 0 | 2 | 2 |
| Cars through to Eighth Ave in 3 min 40 s, six seeds | 9 to 20 (four seeds) | 9 to 18 | |

- **Trucks** stand on the right-hand curb only, tailgate just short of the door, five to thirteen minutes. One man hands down, one wheels
  a hand truck to the door and back. At lunch the racks thin out and more men stand about; after 18:00 and on Sundays nothing.
- `sim.tailgates()` gives exteriors `{vehicle, bay, x, z, yaw, load}` for bales and cartons. New kind in `sim.racks()`: `cloth_cart`.
- **Vans, trucks and buses squeeze past** a double-parked truck at walking pace if they fit. They never did, so the first one to come
  along shut the street. People who cross in mid-block walk round a standing truck instead of stopping against its side.
- Low has one truck a block and two in all.

**Rooms and the street notice other people's trouble** (playtest, Corwin lobby). Until now only the player's gun and a blow against one of
ours counted. Now any fight does: everyone near looks up, the timid by the door leave, more with every blow, the steadiest one standing goes
up to the two and talks, and whoever runs the place calls for help at the second blow. A gun in anyone's hand works like the player's.
Tested in every hero's rooms: nobody within 10 m goes on as before.

**vs GTA V / VI / RDR2:** from memory, not measured. In GTA V a fight indoors empties the room or is ignored; RDR2's saloons are better:
people stand up, back away, some join in. Ours has the stand-back and the one who steps in; nobody joins in yet, and seated people only flinch.

### In the same push: the column at 23rd St, and the film of the shot

- **A crowd crossing no longer moves as one block.** They step off over four seconds instead of 2.5 (half within 1.3), their own speeds
  differ more, and from ten people on they spill up to 0.9 m over the painted lines, as crowds do; cars stop 2 m short of the paint.
  Six busiest crossings at Fifth and 23rd, 18:20 and 19:20, seed 7: the width they use grew by 10 to 25% on most, the fullest moment fell
  from 27 to 26 people at 18:20 and from 32 to 29 at 19:20. Those are single runs, so take the small differences as a direction only.
- **Film:** `docs/films/sim_shot_full_sidewalk.mp4`, 20 s, W 23rd St by day, movement's clips: one shot at 1.3 s. All start, some duck by the
  wall, some freeze and look, then they run; the block is empty after about twelve seconds while the traffic goes on. Filmed at 7.5
  pictures a second, so it looks jerkier than the game. To better: nobody runs into a shop, and most run the same way, toward the camera.

### Small moments on ordinary corners, the subway stairs, and a police car that jumped sideways

- **Narrative's small wonders have a stage** (`src/sim/scenes.ts`): one table says where, when, in what weather, how many days between, and who
  does what, step by step. Seven of the first eleven are in it: the pay phone that rings, the steam in the morning, the bronze smiths,
  the sunset down the street, the tower's quarters, the knife grinder, the falling silk. The other four are for other streams or wait for them
  (the hydrant needs its water and a clip; three have no people of ours). Only the phone, the sunset and the tower run without a
  prop of somebody else's; the others wait for `sim.sceneReady(id)`. One at a time, twenty minutes of play between two, none in a mission,
  a chase or a scare; a shot ends the one under way. Nobody marks them, and nobody waits for the player.
- **How to use it:** `sim.setScenes({ wonders, places, more })`, `sim.sceneState({ date, quiet })`, `sim.sceneReady(id)`, event `scene`
  {id, phase: start | cue | end, cue, ped, line, x, z}. Checked on eight seeds: whoever answers the phone goes round it, not through it, and
  stands at its front.
- **People come up the subway stairs at rush hour.** With the street full, everybody was turned away at the top: none or one in four
  minutes at 17:30. Now 24 to 26, each in place of a walker nobody sees, so the crowd and its cost stay the same.
- **A police car setting off the wrong way beside a queue** jumped 1.6 m sideways into the car next to it. It swings out from where it is.
- **Vs GTA V / VI / RDR2:** RDR2's strength is that strangers do something particular whether or not you look; this is the place for that.
  Behind them still: seven moments against their hundreds, and nobody has seen ours drawn yet, only tested.

### Madison Square's streets, a man in every newsstand, and what people say indoors

- **Lanes and bus stops for Madison Square and the straight Broadway, W 27th to W 32nd**, on streets' 1290c2609. No street lost its lanes,
  W 24th and W 25th included. Speeds at 17:00 on one seed: 3.3 mph around 23rd (3.8 before), 4.2 at 27th (the same), 4.3 at 29th (4.5 before).
- **The newsstands streets draw have their seller**, 5:00 to 23:00, inside the counter and facing out, two customers at a time side by side at it
  (stands that open onto the road sell nothing to walkers). He ducks at a shot. Where a stand is drawn, the sim no longer sets up a second one.
- **Lines at every stall are no longer than they should be:** whoever was still walking over when somebody was served was dropped from the
  line, came all the same and stood about for a minute or two. Up to seven stood at a stand meant for two.
- **Indoors, people have words:** narrative's 36 lines (`barks.indoor_fear`), at most two speakers for a gun or a fight, more than a second apart, and
  one once it is over. Event `pedGreets` with `who: staff | guest`. Homes, hospitals and the station house have none that fit: gasps and shouts there.
- **The sunset down the street, July 11 to 15, 20:05 to 20:26 with a clear sky:** up to nine passers-by stop and look west, one after another.
- **Vs GTA V / VI / RDR2:** GTA's stands are furniture; ours sell. RDR2's shopkeepers know you and say so; ours don't yet.

### After a shot, two officers to a car, and room at the corners (25 Dec, afternoon)

- **After a shot people run away from it.** At 23rd St 19 of 83 used to run toward the sound; now none or one of 70 to 150 at four places (a
  driver who has to cross the street). They look for cover: behind parked cars, in doorways, up to three into shops, up to seven stop round the
  corner and look back. They come out again after a while, the bold ones to stare. Narrative's `barks.shot_street` lines: run, hide, return.
- **Drivers react:** they brake hard and stay, swerve, or put their foot down. One gets out, runs, and comes back for the car when it is quiet. Two
  drivers arguing over a dent drop it and run too. Event `driverReacts` {vehicle, act: duck | bail, seconds, x, z, speed}, `carDoor` for the one who gets out.
- **One police version with gameplay** (their 4a7e1f99a): they decide who gets out, `spawnPolice` at the door of a car that has pulled in lets one of its
  two men out, `despawnPolice` sends him back to it. The one on the road's side goes round the hood; through a row of parked cars they take the
  nearest gap. Orders for a car whose men are out are carried out once they are back in. Nobody vanishes in sight. Our patch to gameplay's code is gone.
  Checked on seven seeds; on the joined code gameplay's own test passes 18 of 19, and the 19th fails because the officer at 23rd St makes the arrest
  himself after 12 s, before anyone is sent. In the car chase bench 8 of 16 get away. Not measured: by number of stars, and on foot.
- **People waiting for the light stand 0.97 m apart at the median (0.80 before)**, and they look at everybody at the corner, not only those on their
  own sidewalk. Who goes by passes behind them along the buildings: at 0.84 m/s (0.71), and 37% come within a meter of someone waiting (47%). Six
  places, noon and 17:30, one seed. Crowd's count of knots hardly moved (27% of people, 28 before), since it also counts people a meter apart.
- **In the test:** `reactions.ts` now checks that nobody runs toward a shot, that some hide, some look back and the cars brake. Its "the block empties" count
  leaves out those hiding, because some are meant to stay.
- **Vs GTA V / VI / RDR2:** GTA V's crowd screams and runs, its drivers floor it or leave the car. Ours do that and also hide, look back and return. Theirs is far
  better acted: more voices, more falls and stumbles, and we have only seen ours in a rough film of an earlier state.

## A march up Broadway, and food on Fifth Avenue (25 Dec, evening)

`sim.march` (src/sim/march.ts), built for M28 (23 August 1974, Broadway from W 31st to W 34th St):

| call | what happens |
|---|---|
| `begin({route, abreast, count})` | the column stands behind the route's first point; at most 150 people with the full crowd, 40 on Low, in place of ordinary walkers |
| `lead(x, z)` each frame | the front keeps 3.5 m behind that point; a jump of more than 25 m (a checkpoint) puts the column there |
| `walk(speed)` | it walks by itself (for a scene that only sees it go by) |
| `gather(x, z, r, yaw)` | a half circle around whoever speaks, 2.7 m away and more, facing them |
| `view()` | front, tail, number and speed, for the sound |
| `end()` | they walk off to the sidewalks as ordinary people, and the street opens |

While it runs, its streets are closed and empty of cars and parked cars. Cross streets wait only while it goes by. Walkers don't step off the curb in front of it, and up to 45 stop to watch. Two officers stand behind where it starts and one where it ends; they don't walk along yet.

Test: `npx tsx tools/sim/march.ts --seed N [--low]`. A leader walks at 1.05 m/s, stops for 25 s and walks on, then the column gathers and breaks up. PASS on seeds 1974, 7, 23, 2, 3, 5, 9, 11 and on Low with 1974: no jumps, no cars among them, nobody walking through, 0.03% of neighbors closer than 0.42 m. Not seen in the game yet: signs, banner, drums and voices come from others, and nobody carries a sign so far.

Fifth Avenue has ten fixed carts now: coffee and rolls 6:00-11:00 at W 28th, 30th, 34th, 38th and 41st, franks 10:30-21:00 at W 30th, 34th, 38th and beside the Library's steps, pretzels at the Library until 20:00.

**vs GTA V / VI / RDR2** (from memory, not looked up). I know of no marching crowd of this size that the player walks with in GTA V or RDR2. What we don't have yet is what makes a march look like one: signs held up, a banner across the front, people who talk to each other while they walk.

## 42nd Street in the evening, and the Garment District's streets (25 Dec, night)

- **W 42nd between Seventh and Eighth is full from 19:00 to 1:00** (oversight: a candidate for the first photoreal picture). While the player is there, up to four in ten of all the people are on that block, and half of the strollers turn at the corner and come back. After three minutes at 21:30 (seed 7): High 194 people on the block, 133 of them within 60 m, and 32 vehicles, 21 of them cabs; Medium 132 and 23; Low 99 and 22. Before: 81 people and 18 vehicles on High. How many are drawn as full bodies stays the renderer's limit.
- People who stopped short of their place in a ticket line, up to 2 m off and right against the next one, now go on to it.
- **Garment District, workdays 7:00-18:00**: the curbs of the cross streets are loading trucks, one behind the other, with gaps at the open freight halls. Six in ten racks and hand trucks go by the road between them, as in the photographs of April 1973 (Documerica 549867, 549850). `setLoadingBays(list, chairs)`: a freight operator sits on his chair in the open hall. Not filmed yet.
- Where two streets start on top of each other behind a junction (Broadway and Fifth past 24th), a car standing across both starts now stops traffic on both.

**vs GTA V / VI / RDR2** (from memory, not looked up): GTA V's Vinewood Boulevard at night has groups and queues, but they don't move up and go in. Ours do. What we still lack beside it: people of the place doing their jobs at the doors, which comes next (content/strip_hours.json).

## Eighth Avenue and Times Square's corner by the hour (25 Dec, late)

`src/sim/strip.ts`, from narrative's content/strip_hours.json (the rows with `step: 1`; our own schedule, not a source):
- On Eighth from W 37th to 42nd St women stand in twos, talk, and stroll a few steps now and then: about eight of them at 21:30 on High, four on Low, fewer in the rain. After closing they walk toward the Royal Cafeteria at W 41st. One pair by the Arden at midday; nobody at 7:00.
- Doormen at every second movie house on 42nd and at a go-go bar, and a barker, call to people going by (`pedGreets`, pool `barks.door_calls`, `house` movie or gogo, every 12 to 20 s). One man with handbills, two plainclothes cops at the curb, a man who sweeps before dawn.
- Everyone is 25 or older and dressed for the street; nothing sexual is shown. Shots or a blow drive them off; the place is taken again later.
- Not built: the sweeps, cashiers, the man on the ladder, sailors, dancers, Marcus.

Test: `npx tsx tools/sim/strip.ts` (seven places and hours, four minutes each).

**vs GTA V / VI / RDR2** (from memory): RDR2's Saint-Denis has people with a post and an hour; now this street does too. Still missing beside it: they don't yet talk back when the player speaks to one of them.

## The new ground, reactions again, and the Hotel McAlpin's door (30 Dec)

On integration's d4fec54a6 (streets' new corners): lanes, bus stops and signs rebuilt.
- **Two block tips on Broadway were dead ends.** The sidewalks that meet there ended 1.2 m and 2.5 m apart. After a shot at Herald Square people went to and fro in the tip, 10 m from the shooter. Now joined. 30 crosswalk ends that reached into the road are on the sidewalk.
- **After shots**: nobody runs toward them or past the shooter (0 of 77 to 135 people on seeds 7, 1974, 23, 3, 5, 11), nobody runs on the spot against a packed corner, and nobody waits out a red light a few steps from them: they cross between cars that can still stop. A card game packs up and leaves.
- **A car on the sidewalk**: people at a corner jumped along the car's path when it came from the other street. Now they jump out of it. Seed 3, the worst: 9 of 21 in its way went under before, 1 of 21 after.
- **Carts face the sidewalk**: the seller stands at the curb, the line on the sidewalk. Where the curb comes in too far for that (172 of 3,355 places) they stay as they were. The newsstand's man sits on his stool behind the counter.
- **Hotel McAlpin, W 34th** (`src/sim/hotel.ts`): a doorman 7:00-15:30 and another until 23:59, a cab at the curb now and then, guests with suitcases who come out to it or walk off, others who arrive by cab or on foot. More leave in the morning, more arrive in the afternoon. These hours are ours, not from a source. Not filmed yet.
- `collision` events carry `own`, the car's own speed, and a man on foot is hit only when touched (mission play's fix).
- **Police escape**: `tools/sim/escape.ts` plays escapes against gameplay's police; it needs gameplay's branch and `docs/patches/police_escape_gameplay.patch`. With the patch, 12 runs each: on foot at one star 6 to 7 get away, at three stars 2 to 5 (6 to 9 before). By car: 8 at one star, 2 at three; nobody was caught in a car, the rest were still hunted after five minutes.

Tests: `npx tsx tools/sim/hotel.ts`, `reactions.ts`, `newsstands.ts`, `strip.ts`, `march.ts`.

**vs GTA V / VI / RDR2** (from memory, not looked up): GTA V's hotel fronts have a valet or a doorman who stands there. Ours works the door, and the guests go somewhere. Still missing: he doesn't carry a bag or open the cab's door.

**Fifth Avenue in the evening**: from seven on it thins out the way narrative's count for it does (content/district_life.json: 73 people at six, 17 at ten), not at the pace of the rest of the city. Within 60 m of W 34th St, seed 7: 136 people before and 104 now at 20:30, 87 before and 67 now at 22:00. That is still more than narrative's figures. Late store hours on some evenings are not in.

**The map against the ground** (30 Dec): every walking edge was checked against the roadway, all 1,247. 35 let people stand 5 to 35 cm (one: 1.2 m) into the road at a rounded corner; the pipeline now trims those widths itself, and the check finds none.
**Cabs**: a called cab stuck in a queue is replaced by one closer by; a cab without the road left to steer over drives a few meters on instead of stopping halfway out.
**How full the sidewalks are** (`tools/sim/density.ts`, beside research 2's SIDEWALK_CROWDS.md; people on one sidewalk per 30 m, seed 7, High; most of the table is advice, not counts). Each cell: before / now / table.

| Place | 9:00 | 13:00 | 18:00 | 21:30 |
|---|---|---|---|---|
| W 34th at Herald | 16 / 28 / 25 | 15 / 27 / 50 | 18 / 26 / 45 | 12 / 7 / 10 |
| W 42nd, Seventh to Eighth | 14 / 27 / 15 | 15 / 19 / 30 | 22 / 28 / 35 | 27 / 34 / 35 |
| Fifth at W 23rd | 12 / 9 / 15 | 10 / 12 / 12 | 11 / 10 / 15 | 10 / 6 / 3 |
| Broadway, W 28th to 31st | 13 / 10 / 8 | 13 / 11 / 6 | 14 / 9 / 6 | 10 / 1 / 1 |
| W 29th | 11 / 6 / 3 | 11 / 9 / 5 | 10 / 6 / 4 | 9 / 4 / 1 |

Each street has its own number by the hour (districts.ts, `sidewalkFull`). Quiet streets no longer fill up with the pool; where the streets want more people than the 500 it holds, they gather within 45 m of the player and thin out past 80 m. Herald at lunch would take about 800 people for its one block, so it stays short of the table.
**Found on the way**: people crossing in mid-block stopped 30 cm from a standing car's bumper and stood in the road for good, with the street behind them (W 37th at 10:00, cars through in 220 s on six seeds: 5, 9, 15, 6, 17, 11 before, 14, 18, 17, 16, 17, 19 now). A police car on the wrong side of the road took itself for somebody alongside and crept the block at 0.4 m/s (the slowest first unit at the Flatiron: 104 s before, 42 s now). Open: in one run on seed 1974 one person walked through a film's picture; twelve seeds since are clean, and the cause isn't found.
**Evening**: no box trucks or vans parked outside the Garment District from seven at night to six in the morning; cars stand in their places. Nobody crosses in mid-block through a march.

**vs GTA V / VI / RDR2** (from memory, not measured): GTA V also fills streets by zone and hour, with far fewer people than a Midtown lunch hour. RDR2's Saint Denis has the contrast between market and back street that we're after, and ours has it now in numbers. It hasn't been watched in the game yet.

**Times Square up to W 47th.** Lanes, signals, crossings and sidewalks go on over streets' ground (their a7114833e is merged in): Seventh in four lanes with parked cars at both curbs, Broadway in four with none, which fits the painted lines to within 0.7 m; Duffy Square is an island people cross to; W 46th and W 47th lead off at the sides. Exteriors 8's house lines keep the sidewalks out of their walls. In five minutes at W 46th about 70 cars come in on each avenue from the north; more than half at 21:30 are cabs. No car overlaps another, nobody stands in the road. Weak: 80 cars crawl at 2.6 mph there, two thirds of them standing; people on the new sidewalks are 11 to 18 per 30 m, where research 2 has about 45 at the corners and 8 between; Broadway's west sidewalk between W 45th and W 46th is cut at z -1835, where a building in the city data reaches the curb.

**Getting away from the police by car** (`tools/sim/escape.ts --ways car`, on gameplay's 82a797134, 12 runs each). The first numbers were wrong: the test's driver ran people over, and the case turned into homicide. A driver who brakes for people but drives through traffic as if it weren't there gets away 11 of 12 at one star and 7 of 12 at three. The sim's own chase driver, in real traffic at 14:30 (6 runs), gets away 1 of 6 and 0 of 6, and 5 and 3 of the 6 were neither away nor taken after five minutes: his car stands in a queue, the patrol car stands 8 m behind, and no officer gets out. A real player is somewhere between the two drivers. On foot: one star 7 to 8 of 12, three stars 0 to 4 of 12 (wanted: 6 to 7, and 1 to 3). `docs/patches/police_crew_out_in_traffic.patch` lets the men out after 6 s; not ready to use: the same car lets out new pairs again and again, and they stop 8 m short of him.

**Broadway below W 44th, and a siren stuck in the jam (31 Dec).** Broadway from W 44th to W 42nd was a dead end in the lanes: its last piece stopped short of W 42nd and was dropped, so every car had to leave by
Seventh. The piece now runs through; in six minutes 54 cars go on down Broadway (none before), and 48 get out of W 45th (33 before). Drivers standing ahead of a radio car on a call that is itself held behind a
queue at a light edge out over the line once the crossing is clear, as people do; they do it only for a car still on its way. Stuck time in 22 test calls: 6.5 -> 3.5 s on seed 7, 8.7 -> 7.6 s on seed 1974. A
turning cab now waits for a bus standing over its own line, and onlookers step down when they leave the curb.

*vs GTA V / VI / RDR2* (from memory, not measured). GTA V's drivers swerve aside for a siren wherever they are, and often into each other or the curb; ours leave the queue only when the crossing is clear, without a collision in the test
calls. Weak still: the square itself crawls at about 2.3 mph with some 70 percent of the cars standing, and a radio car can wait two minutes in it.

**A car on the sidewalk (playtest's B43), and people inside each other (31 Dec).** `src/sim/standingCars.ts`; `Simulation.setStandingCars(list)` takes every car of the player's that stands still. Its body stands among
the walk's obstacles, so people use the gap beside it. Where the gap takes only one stream, those with the curb on their right step round by the gutter and the others keep the gap. Where the car closes the
sidewalk they go round by the gutter, or one in five looks and turns back; on a crosswalk they go round the nearer end; where a parked car shuts the gutter all turn back. Whoever stood where it stopped steps out.
Four places, along and across, four seeds, 90 s each: at most 6 people stand before it (55 before), the longest wait is 14 s (90 before). Test: `tests/standingCar.test.ts`.

Two more causes of people pressed together. Someone held up beside a shop window stopped to look at it in the middle of the sidewalk, and one such knot at Herald held up to 49 people; now only people already
walking along the glass and not in a squeeze stop. And a street that has just been filled had up to 22 pairs standing inside each other (a picture with the clock stopped kept them so); now 0 to 3.

*vs GTA V / VI / RDR2* (from memory, not measured). GTA V's people also walk round a car left on the sidewalk, singly, on streets with a fraction of this crowd; we know of no game where a lunch-hour stream splits
round one and takes to the gutter. Not looked at in a browser yet.

**Lines that don't push, police on foot, heaps of people (31 Dec).** Whoever comes to a theater's line and finds no room to stand gives it up and walks on, instead of standing in somebody's back (10 seeds, none closer than 45 cm). A crew held up behind a standing truck gets out there, and goes back to its car along either sidewalk. After a shot at most three crouch behind one corner; the next ones run on across the street. On ten seeds the police test passes nine; seed 101 is open: at Herald Square an officer never got back to the car (12.5 m short).

**Cars at the curbs beyond the traffic map (31 Dec).** W 20th, W 21st, the next blocks east, west and north had no parked cars, because the traffic map ends before them (its south edge is z 92). `npm run data:edgeparking` measures their curbs on the drawn road into `public/data/edgeparking.json` (about 6,000 places, 30 KB); `src/sim/edgeParking.ts` fills seven of ten by day. They come out of `sim.parkedCars()` with `lane: -1`; nothing drives or walks there. The place behind an 8 m truck now stays empty: before, its bumper stood inside the next car, on the map's own curbs too. `tests/edgeParking.test.ts` checks every car: on the road, none inside another.

*Beside GTA V / VI / RDR2 (from memory, not measured):* GTA V parks cars all over the map, but fewer than a real New York curb of 1974 would hold; our two in three is nearer the photos. Its parked cars can all be driven; so should these, through the same call (not tried in the browser yet).

**Times Square moves (31 Dec).** Broadway, Seventh and the cross streets from W 42nd to W 47th, six minutes, 180 cars, cars at a red counted, seeds 7 and 1974 at 14:00 and 19:30: 3.0 to 3.6 mph before, 4.2 to 4.9 now, with 103 to 110 cars there (114 to 125 before) and about 30% more getting through the lights. The goal of 5 to 7 is not reached. The causes, in the order found:
- W 45th has three phases, so each avenue gets a third of the time there; the lights around gave them half, and Broadway's green came 30 s off. The nine lights from W 47th to W 43rd are one set now (`TIMES_SQ_LIGHTS` in tools/pipeline/lanes.ts, flag `Timed`).
- People had WALK over Seventh's south side at W 45th while Broadway's cars had green through it (`Network.walkToo`).
- Cars and an ambulance drove onto the 3 m pieces of W 44th and W 46th between the two avenues and stood there, across Broadway, for up to two minutes (`stubShut`).
- Tried and dropped: letting cars into the picture only when they'd meet a green. It looked like 5.5 to 6.3 mph, but had emptied the streets by half.
A siren car set down 150 to 245 m away reached a call in the square in 21 to 62 s (12 runs, 19:30 and 21:30; 9 within the 40 s asked for). The slow ones come down Seventh or Broadway and stand behind the queue before W 45th and W 44th.

**Nobody is swept from the side (31 Dec).** A car pulling over to the curb or changing lanes slid over a player standing beside it (missions 2, Penn Station's cab line). It holds its line until it is past (`someoneBeside`); `tests/besideCar.test.ts`: a car over the player in 690 samples before, 0 after.

*Beside GTA V / VI / RDR2 (from memory, not measured):* GTA V's traffic also stops at lights, but its lights aren't timed as a set, and its cars turn up in mid-block. Here the lights from W 47th to W 43rd let a group of cars run down together, as on a real one-way avenue; the cars that appear at the edge still come in at any moment.

**Two carts for the missions (31 Dec).** Pretzels and knishes on Fifth's east side at (-10.7, -1034.8), 20 m from Lisle's door, and coffee across the avenue at (-30.5, -1055.8), both trading 12:00 to 13:00 (M5); coffee on W 28th at (-456.7, -436.2), 23 m from Moretti's, trading from 04:36 at the latest (M10).
