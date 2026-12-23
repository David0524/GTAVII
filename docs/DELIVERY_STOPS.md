# Delivery stops (plan)

Reference: the DOCUMERICA frame in exteriors' `shots/exteriors/wu_facade.jpg`. Box trucks and step vans stand double-parked in the kerb lane with their hazards on. The driver wheels a hand truck of cartons from the open rear to a shop door, and traffic squeezes past.

## What exists today

- **Random double-parking:** a truck in a kerb lane may double-park at a random point (traffic.ts `periodBehaviour`).
  - Hazards on, dwell 10–80 s; passable when the lane is at least 5 m wide.
  - No destination, nobody gets out, no per-block or per-tier limit.
- **Loading trucks at the kerb:** parked.ts puts "loading" trucks in avenue kerb slots during the business day. They are static, with no driver.

## Design

**1. Picking the stop**
- Applies to box trucks and step vans only (never garbage trucks).
- The truck must be driving in the kerb lane on the parking side. One-way streets use the right kerb only; the left kerb is the siren gutter and stays open.
- The truck claims a storefront spot (`SpotKind.Storefront`) on its own side, 20–70 m ahead on this block, and brakes to a stop beside it (`stopLink`/`stopAt`). It then goes `doubleParked` with `stopKind = 'delivery'`.
  - There is no stop in a bus-stop zone or within 15 m of a corner.
  - A spot already claimed by another stop or by furniture can't be taken.
- **Time-of-day weight** (chance per second):
  - 1.0 from 07:00 to 15:00 (morning peak 07–11);
  - 0.3 from 05:00 to 07:00 and from 15:00 to 19:00;
  - 0 at night.
  - Madison Square and the Garment District get ×1.5, following the delivery-driver schedule.

**2. Limits** (both cheap counters)
- **Per block** (lane group): at most 1 stop on a street with 2 or fewer lanes, at most 2 on wider ones, and never two within 25 m of each other.
- **Per tier:** at most 3 active stops on Low and 8 on High, counted within 300 m of the camera. Off-camera trucks keep today's plain random double-park (no driver, no spot).

**3. The driver** (only within 120 m of the camera, which is what keeps Low cheap)
- An `npc.delivery_driver` ped (adult) steps out at the truck's rear on the kerb side, which is the parking lane, not the traffic lane.
- He makes 2–4 trips between the tailgate and the shop door:
  - out to the door with `carry = 'hand_truck_loaded'`;
  - 3–6 s at the door;
  - back with `carry = 'hand_truck'` (empty).
  - He walks by free-steering on the sidewalk (`stepFree`), so obstacles, benches and wells are respected. Between the parked cars he is flagged `onRoad`, and passing traffic treats him as a person in the road.
- After the last trip he climbs back in (the ped is despawned at the cab), and the truck leaves.
- The dwell is the length of the trips, capped at 150 s. If no driver can be spawned (the ped cap is reached, or the camera is far away), the truck uses a timed dwell of 30–90 s.
- Leaving with the hazards off, the truck indicates and merges back out (the existing logic).

**4. Traffic around the stop** (mostly existing, with tuning)
- On a wide lane the truck hugs the parking lane (`passable`) and cars squeeze past.
- On a narrow lane, followers change lanes (`why = 'doubleParked'` already triggers it), or queue, honk and road-rage on single-lane streets (existing hooks).
- On a single-lane street the dwell is capped at 45 s so the street doesn't lock up.
- Siren units already treat the truck as a passable or lane-change obstacle. The gutter side is never used for stops.

**5. What the renderers get**
- **Vehicle view:** `stopKind: 'delivery'` plus the existing Hazard light bit. The new field `rearOpen: true` (doors open) is for vehicles' box-truck rear-door node (the b60 box truck and step van, livery and LOD1 atlas in 5f117c847).
- **Ped view:**
  - `archetype npc.delivery_driver`;
  - `carry 'hand_truck' | 'hand_truck_loaded'`;
  - `state 'deliver'` while standing at the door or the tailgate (a stack or unstack loop).
  - This is the ask for characters: a hand-truck prop, plus push-walk and load/unload clips.
- **Events:** `deliveryStart {id, x, z, spot}` and `deliveryEnd {id}`, for audio (hazard tick, roll-up door, dolly wheels).

## Checks

- **Headless test, new assertions** for 08:00–15:00 on seeds 1974 and 7:
  - delivery stops happen;
  - the per-block limit is never exceeded;
  - drivers are never flagged off the sidewalk outside the parking lane;
  - no vehicle overlaps;
  - the 4 response runs stay within target.
- **Cost check:** active stop and driver counts on Low and on High, and sim ms before and after.
- **Board:** Madison Square / Fifth at 10:00, a delivery in progress (truck with hazards, driver at the door, traffic passing).
