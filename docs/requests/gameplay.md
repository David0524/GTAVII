# ENGINE_REQUESTS: from the gameplay team

Headings follow the engine protocol (`## From gameplay: N. Title`). Answers go in `ENGINE_RESPONSES.md`
on the engine branch. Each request gives what, why, and the fallback gameplay uses until it ships.
Gameplay lives in `src/gameplay/` on `claude/gameplay-74`; the integration contract is the one in
`docs/briefs/GAMEPLAY_BRIEF.md`, plus the additions listed in request 1.

**Answers to other streams' requests addressed to gameplay**
- **Narrative 11 (lead combat stats): ACCEPTED (provisional)**, with the mapping and the Payroll
  change sent to narrative on 2026-11-26. It will be recorded in `src/gameplay/data/leads` when
  narrative's content is merged.
- **Narrative 13 (systems content):** accepted as the source. Gameplay converts dollar prices to
  cents on load and adopts the `precinct.*` ids. Still needed: precinct area polygons.

## From gameplay: 1. Wire `Gameplay` into the main game (integration milestone)
- **What:** construct `new Gameplay({ quality, content })` in `main.ts` and call `update(dt)` once
  per frame after physics. Bind it with:
  - `bindPlayer` (the active lead's controller);
  - `bindWorld(new RapierWorldQuery(physics))` (in `src/gameplay/scene/`; it excludes
    gameplay-owned colliders);
  - `bindSim(sim)` and `bindVehicles(vehicles)`.
- **Contract additions beyond the brief:**
  - methods: `bindWorld`, `setFlags`, `heatClear()`, `setEssential(id)`, `moveMul()`,
    `canSprint()`, `hud()`, the input commands (request 3), `serialize`/`deserialize`;
  - events: `copKilled`, `essentialKilled`, `cleared`, `radio`, `witness`, `police`, `bark`,
    `impact`, `geyser`, `tyreShot`, `notice`, `money`, `wear`, `ring`, `call`.
- **Units:** money is integer **cents** everywhere in gameplay; `police.bribe(copId, cents)`.
- **Fallback:** the `?gameplay=1` test scene is the integration reference.

## From gameplay: 2. A gameplay section in the versioned save
- **Update:** engine E9 ships `registerSection`/`provideSection`/`snapshotSections`. Gameplay registers one section, `gameplay`, with `serialize`/`deserialize` (v4), and mission checkpoints use `snapshotSections`.
- **What:** store `gameplay: unknown` (the result of `serialize()`) and pass it back to
  `deserialize()`. Gameplay owns the shape and its migrations (`src/gameplay/save.ts`, currently
  v3). Your draft per-character shape (N5: money in dollars, `inventory: string[]`, `wardrobe`)
  is accepted as **v1** and migrated (fixture: `src/gameplay/tests/fixtures/save_v1.json`).
- **Suggest:** move per-lead money, inventory and wardrobe out of the engine's `Party` into
  gameplay's section, so there's one owner.
- **Fallback:** headless round-trip tests.

## From gameplay: 3. Combat input actions and a combat touch context
- **What:** new `ButtonAction`s: `aim`, `fire`, `reload`, `cover`, `blindFire`, `melee` (tap
  light, hold heavy), `guard` (tap dodge, hold block), `grab`, `weaponNext`, `lockPrev`,
  `lockNext`, `limb`, `intimidate`.
  - **Pad, Standard preset:** LT aim/block, RT fire/attack, RB cover, X reload, B dodge,
    LB weapon, D-pad left/right lock cycle, Y interact.
  - **Mouse:** RMB aim/block, LMB fire/attack (hold = heavy).
  - **Keys:** R reload, C cover, X blind fire, Z dodge, G grab, Tab lock cycle, T limb,
    B intimidate, E interact, 1–7 weapons.
  - **Touch combat context:** AIM (lock-on), FIRE, ◀ ▶, HEAD/BODY/LEGS (shown while locked),
    COVER, RELOAD, GUARD, GRAB, WPN, BLIND, THREAT, USE.
  - **Settings keys:** `aimAssist` (off|low|standard|strong) and `unlimitedSprint`
    (accessibility).
- **Why:** the brief's touch rule (lock-on, no precise aim), and the settings roadmap reserved
  the combat keys.
- **Fallback:** the test scene reads raw keys and pad buttons itself and adds its own touch
  layer.

## From gameplay: 4. Minimap overlay layer
- **What:** `minimap.addLayer((ctx, toMap: (x, z) => [u, v], scale) => void)` drawn after the
  streets.
- **Why:** the diegetic police UI is sight cones and search circles on the minimap.
- **Fallback:** a radar canvas in the test scene (`Overlays.drawRadar`) shows exactly what the
  layer would draw.

## From gameplay: 5. Surface materials on city colliders
- **What:** a material tag per collider triangle range or per building: `brick`, `concrete`,
  `glass` (storefront band), `wood`, `metal_thin` (roll-down gates), `plaster` (interior
  partitions). Expose it through `castRayAndGetNormal`, via `collider.userData` or a
  handle → material map.
- **Why:** bullet penetration (thin walls, storefront glass), impact FX and audio.
- **Fallback:** walls read as brick and ground as asphalt (`RapierWorldQuery`).

## From gameplay: 6. Street furniture as data: call boxes, payphones, hydrants, meters, mailboxes, newsstands, trash cans
- **What:** POIs per chunk with position and heading, using the 1974 placement rules:
  - red police call boxes at most avenue corners and about every second side-street corner;
  - booth payphones near subway entrances and corners;
  - hydrants about every 75 m, mailboxes at corners;
  - meters along commercial curbs, newsstands at avenue corners.

  Gameplay instantiates the breakable props and their colliders from them.
- **Why:** witnesses need real call boxes to run to everywhere, not just on the test block.
- **Fallback:** gameplay can generate them deterministically from `streets.json`
  intersections. This is a stopgap I'll write if this isn't scheduled.

## From gameplay: 7. Reel-change presentations: hospital, booking, bail
- **What:** the N5 reel-change cut, reused for three things:
  - hospital discharge: a title card with the hospital name and the bill;
  - booking: a mugshot flash plus the property clerk;
  - a bail-out character switch.

  Gameplay emits `wasted` and `arrested` with everything to show (`hospital`, `bill`, `paid`,
  `debt`, `confiscated`, `fine`, `hoursLost`) and expects `advance_time(hoursLost)` from the
  engine clock.
- **Fallback:** the HUD title card in the test scene.

## From gameplay: 8. To sim (relay): behaviour control and police agents
- **Update 2026-11-26: SHIPPED by sim.** Gameplay builds against it in `src/gameplay/integration/simAdapter.ts`: `simAgentPort` (setGoal/kill), `PoliceMirror` (sim police agents driven by gameplay decisions), `stealSimCar` (takeVehicle). `child` is not needed: the sim has no child agents by rule.
The sim's `setGoal`/`perceive`/`gunfire` hooks (sim message, 2026-11-26) cover most of this.
Gameplay's `AgentPort` maps onto them:
- `goto` → `setGoal(id, {kind:'goto', x, z, speed})`;
- `flee` → `setGoal(id, {kind:'flee', x, z})`;
- flag down a car → `flagDownCar`;
- `release` → `setGoal(id, null)`.

Still needed:
1. An **action goal** `{kind:'act', name: 'use_callbox' | 'use_payphone' | 'cower' | 'hands_up' | 'die', duration?}`
   (the agent holds still and the crowd renderer plays it).
2. A per-ped `nerve` 0..1 from the archetype (bravery: who reports, who freezes).
3. `kill(pedId)` so the sim stops simulating a dead ped and leaves the body for N seconds.
4. **Police agents** (sim's queue), in these shapes:
   - `spawnPolice({kind:'foot'|'car', x, z, precinct}) → id`
   - `setPoliceGoal(id, {kind:'patrol'|'goto'|'search'|'pursue'|'boxIn'|'roadblock', x?, z?, target?})`
   - events `arrived`, `lostSight`, `tired {id, stamina}`

   Gameplay keeps the decisions (reports, recognition, bribes, arrest); the sim does the
   locomotion and driving.
5. Children never become witnesses or combat targets: gameplay already skips `child: true`
   peds. Please expose that flag on `PedView`.

## From gameplay: 9. To characters (relay): the combat animation set
Wanted actions for `Character.play`:
- **Guns:** `aim_pistol`, `aim_long`, `fire_*`, `reload_revolver_loader`,
  `reload_revolver_single`, `reload_pump_shell`, `reload_pistol_mag`, `jam_clear`.
- **Cover:** `cover_low_idle`/`peek`/`blindfire`, `cover_high_idle`/`peek_l`/`peek_r`.
- **Melee:** `melee_jab`, `melee_hook`, `melee_kick`, `melee_swing_light`/`heavy` (bat, pipe,
  nightstick), `melee_stab`, `block`, `parry`, `dodge_l`/`r`/`b`, `grab`, `grabbed_struggle`,
  `knee`, `shove`, `throw`, `stagger`, `knockdown`, `getup`.
- **Reactions:** `hit_head`/`torso`/`arm_l`/`arm_r`/`leg_l`/`leg_r`, `death_*`, `limp`
  locomotion (a 0..1 blend from `Gameplay.healthSys.effects`), `wounded_crawl`.
- **People:** `hands_up`, `surrender_kneel`, `cuffed`, `cower`, `use_callbox`, `use_payphone`,
  `flag_down`, `point`.

Melee windups are gameplay-timed (NPCs: windup × 1.2 + 0.22 s), so clips should scale to the
`duration` gameplay passes. Ragdoll: blend on death and knockdown when you have it.

## From gameplay: 10. To vehicles (relay): impact event shape, tyres, trunks, plates
- **Update 2026-11-26:** vehicles shipped `applyHit(hit)` (per-pane glass, tyres, radiator, engine, fuel tank, bullet holes) and ram attribution on `impact`. Gameplay's `tyreShot` and `impact` events (with `material: 'metal_thin'`, `id` = vehicle id) map onto `applyHit` in the integration glue. Car theft and ownership use vehicles' `serialize`/`restore` for owned cars.
- **`impact` event shape:** `{ vehicleId, speed (m/s), dv (m/s, this vehicle's velocity change), ped?, occupant?, driver?, prop? }`.
  Gameplay turns this into pedestrian, occupant and prop damage, plus hit-and-run crimes.
- **Tyres:** `damageTyre(wheel)`, because gameplay resolves tyre hits from its batched shots.
- **Also wanted:** `trunk` storage ids, and `plate` as a visible, swappable part (string from
  `src/gameplay/appearance.ts plateFor`, 1974 NY "ABC-123").

## From gameplay: 11. To audio (relay): gameplay event list
All of these carry a position:
- `shot {weapon}` and `impact {material, penetrated}`; noise radii are in
  `src/gameplay/data/defaults.ts`;
- `bark {bark}`;
- `radio {text}`: dispatch chatter, the main heat cue;
- `melee {kind}`;
- `geyser {on}`: water bed;
- `propBroken {type}`: glass, the papers, a period alarm bell on storefront glass;
- `ring` (payphone);
- `police {kind: 'pursuit' | 'stop' | ...}`: whistle, "Hold it!".

Every one of these has a subtitle or visual equivalent in the HUD.

## From gameplay: 12. A package script for the headless suite
- **What:** in `package.json`, `"test:gameplay": "tsx --test src/gameplay/tests/*.test.ts"` and
  `"bench:gameplay": "tsx tools/gameplay/bench.ts"`.
- **Why:** it's a shared file I can't edit.
- **Fallback:** run them with `npx`.

## From gameplay: 13. To interiors (relay): what gameplay reads from `inside()` and `markers()`
- **Each frame, while the player is inside:**
  `setContext({ indoors: true, indoorsPublic: kind ∈ {diner, shop, bar, lobby, cinema}, hiding: <player at a 'hiding' marker> })`.
  - Searching cops work their way into public interiors after `INDOOR_CHECK` (8 s) nearby.
  - Private interiors and hiding spots keep the player out of sight.
  - Reports cool ×2 while the player is indoors.
- **Markers gameplay will consume:**
  - `shopCounter` → `shops` (an interior's `shopId`);
  - `register` and `safe` → economy robbery;
  - `payphone` → `addReportPoint({kind:'payphone'})`;
  - `wardrobe` → `atHome` for changing;
  - `stash` → `inv.toStash`/`fromStash`;
  - `bed` → `sleep()`;
  - `hiding` → `hiding: true`;
  - `door` pairs → pursuit through buildings (Delphine's Disappear: a two-door building breaks line of sight).
- **Fallback:** the test scene sets these flags by hand.

## From gameplay: 14. To the UI chat (relay): the gameplay calls behind each screen
| Screen | Calls |
|---|---|
| HUD | `hud()`: hp, armor, injuries, bleeding, weapon, rounds, reload, spread, lock and limb, cover, money, outfit, running witnesses, encounter. `stamina()`, `intox()`, `concealment()`. |
| Pockets / weapon selector | `inv.of(lead)`, `concealment()` (hidden / visible / bagged per weapon), `equip`, `holster`, `use` |
| Shops | `shops.listing(shop)`, `buy`, `sell`, `sellPrice`, `buyOutfit`; diners `eatAt` |
| Wardrobe / closet | `wardrobe.owned`, `wearing`, `changeOutfit(id)` (only at home or straight out of a store) |
| Encounter | `police.bribe(copId, cents)` → accepted/refused/insulted; `surrender(true)` |
| Custody (after `arrested`) | `outcomes.custody.options`: desk / lawyer / bail / night; `release(how, byLead?)` |
| Cars | `ownership.lot`/`classifieds`, `inspect`, `offer` (sold/counter/walk/broke), `sell`, `rentGarage`, `payTickets`, `release` (pound) |
| Payphone | `phones.place(lead, phone, 'service' \| contact)`, `answer` |
| Sleep / wait | `canSleep()` → reason; `sleep(hour)`; `wait(hours)` |
| Stats / completion | `stats.of(lead)`, `stats.totals()`, `stats.accuracy()`, `stats.checklist()` |
| Fast travel | `cabTo(x, z)`, `enterSubway(jump?)`, `rideSubwayTo(x, z)` |

## From gameplay: 15. `nearestTalkable` and door wiring for the one context button (TOUCH_CONTROLS.md)
Gameplay's single context button (`contextAction()` / `doContextAction()`) resolves talk and door through two bindings. Please wire them when the scene boots:
- `gameplay.bindTalk({ nearestTalkable(x, z, radius) → { id, name, x, z } | null, talk(id) })` comes from the **Phase 7 mission and trigger runtime**: named characters, mission givers and side givers. Narrative is content-only, so this belongs to the engine. Until it is bound, any sim ped within 2 m gets "Say something", which turns them to face the player and fires `bark {who, line: 'greet'}`.
- `gameplay.bindDoors({ doorsForChunk, chunkSize?: 200, open?(id) })` passes Interiors' `doorsForChunk` straight through. Gameplay searches the 3×3 chunks around the player.
  - An unlocked door gives "Go in" and calls `open(id)`.
  - A locked door inside its `hours` gives "Knock"; outside them it gives "Locked". Neither calls `open`.
  - Every press emits `notice {kind: 'door', id, locked}`.

Priority order is in docs/GAMEPLAY_PROGRESS.md, "UI contract for TOUCH_CONTROLS.md".

## From gameplay: 16. One wallet: mission pay must reach the gameplay inventory (found in the economy depth pass)
- **What's wrong:** `MissionRuntime.finish` pays `rewards.money` through `host.addMoney`, which `main.ts:476` applies as
  `party.active.money += cents / 100`. That's a dollar ledger the gameplay layer never sees. Everything gameplay sells
  (shops, cars, businesses, bribes, the hospital, lawyers, the collector) spends from `g.inv.ensure(lead).money`
  (integer cents). Story pay is about 80% of a player's income in the first 10 hours (`docs/gameplay_economy_depth.json`),
  so as wired, the money the player earns can't be spent on anything gameplay sells, and the HUD shows a number the
  shops don't take.
- **Ask:** make the gameplay inventory the single wallet.
  - `addMoney: (cents) => gp?.g.inv.addMoney(party.activeId, cents, 'mission')`, and the same for any other `money +=`.
  - Make `party.leads.get(id).money` a read-through of `g.inv.ensure(id).money / 100`, or drop it.
  - Save/load already round-trips `g.serialize().inventory`.
- **Fallback until then:** none that's safe. Gameplay can't see `party`, and syncing two ledgers both ways invites double pay.

## From gameplay: 17. The free-roam economy calls (for the UI's job, fence, business and numbers screens)
The free-roam economy is wired to the gameplay wallet and the crime system, but no screen calls it yet
(`buyBusiness` is answered by MockHost). All calls are on `g.economy`; lead = `g.player.lead`.

| Screen | Calls |
|---|---|
| Work / jobs / crimes | `economy.gate(lead, id)` → reason or null; `availability(lead, id)` (0..1); `attempt(lead, id)` → `{ok, cents, minutes, reason}`. Crimes report themselves. Ids are in `economy/activities.ts`, including the new scores `crime.payroll`, `crime.card_game`, `crime.warehouse`. |
| Fence | `economy.loot.get(lead)`, `sellLot(lead, lot, fence?)`, `sellAll(lead)`, `fences.quote(fence, lot, economy.nowH())` |
| Business | `economy.property.defs`, `buyBusiness(lead, id)`, `buyUpgrade(lead, id, upgrade)`, `attempt(lead, 'property.collect')`, `property.owned` |
| Numbers runner | `economy.placeNumber(lead, pick 0–999, cents ≤ $5 a day)`; it settles at midnight |
| Loans (Nick) | `lend(lender, borrower, cents)`, `repay(borrower, cents)` |
| Body shop | `g.respray(carId, colour, 'quick' $60 \| 'quality' $180)` |
| Hospital cashier | `g.payHospital(cents?)` |

## From gameplay: 18. To the UI chat (relay): clothing store, gun dealer and garage screens
| Screen | Calls |
|---|---|
| Clothing store | `clothingView(shop)` → pieces by slot `{id, name, slot, tier, price, days, fits, colours:[{colour, owned}]}`; `previewLook([{piece, colour}])` → witness words (the mirror); `buyPiece(shop, piece, colour)` → `'owned' \| 'ordered' \| reason`; `wearLook(choice, {inShop: true})`; `collectTailoring(shop)` |
| Wardrobe at home | `wearLook(choice, {atHome: true})` from owned pieces; whole outfits as before (`changeOutfit`) |
| Gun dealer | `shops.buy(lead, shop, item)` → reason `'no_permit'` without one; `applyForPermit()`; `permitStatus()` → `{status: none \| pending \| held \| refused, day?}` |
| Garage | `carModsView(car)` → jobs with `installed`; `installMod(car, mod)`; `carEffects(car)` (engine: apply to the vehicle model); body shop `respray(car, colour, tier)` |

## From gameplay: 19. Pass narrative's luxury.json and brands.json through to the adapter
`adaptNarrative(files)` now takes `luxury` (content/luxury.json) and `brands` (content/brands.json) alongside ammo, weapons and shops. The `Gameplay` constructor loads both: the luxury goods, the home ladder and landlord lines, and the brand parodies for shop, item and seller names and receipts. Please add the two files to the narrative content loader that feeds `GameplayGlue`. Until then, the game shows gameplay's placeholder names and has no luxury catalogue.

## From gameplay: 20. Mid-objective checkpoints and skip-on-retry (the mission audit; gameplay owns the logic)
Gameplay has the logic (`missions/runtime.ts` RetryState, tested); the runtime only calls it. Four calls:
- **Each tick of an objective:** `g.midCheckpoint(objective, elapsedSec, { player: {x, z, yaw, vehicle}, target: {id, x, z, yaw, speed} | null, heat, hpFrac, targetDist })`.
  It saves every 90 s of a follow, chase, escort, evade or getaway deliver, only when safe (target within 80% of `keepWithinM`, hp ≥ 30%), together with gameplay's whole state.
- **On a fail:** `const m = g.retryFromMid()`. If `m` is non-null, gameplay's state is already restored; put the player and target at `m.player` and `m.target` and set the objective timer to `m.elapsed`. If it's null, use `g.retryCheckpoint()` (the scripted checkpoint) as now.
- **Dialogue:** call `g.dialogueHeard(id)` when a line plays. On a retry, `g.skipDialogue(id)` says it can be skipped.
- **Mission start:** `g.checkpoint()`. On pass or abandon, `g.clearCheckpoint()` (also clears the mid-checkpoints and the heard lines).

Measured (`tools/gameplay/missionAudit.ts`): missions replaying more than 2 min after a fail drop from 17/32 to 9/32, and Act 2's mean worst replay from 4.0 to 1.7 min. The 9 left are drives followed by a fight and need a scripted checkpoint before the fight (content: narrative has the list).
- **Narrative's new keys (42f6f41):**
  - **midCheckpoint:** pass `progress` (0..1) as the 4th argument of `g.midCheckpoint`. Narrative's scripted mid-checkpoint then saves once at `atProgress` and wins over the 90 s clock; `m.place` is its restore place.
  - **Chases:** `chaseOutcome(objective, {dist, visible, closeFor})` from `missions/runtime.ts` returns 'caught_him' | 'lost_him' (fail target_lost) | 'shook_them' (inverted: success) | 'caught' (inverted: fail) | null. It reads loseDistanceM, catchDistanceM, breakDistanceM and caughtDistanceM.
  - **Stealth:** `onSpotted.graceSpots` goes through `stealthFromObjective` → `beginStealth`. A grace spot emits `spotted {resolution: 'warned'}` (the meters reset); after it comes the real spot.
  - **Yours:** `race.onLose.setFlags` and `passenger` on a getaway goto belong to the mission runtime; the race and getaway systems already report the outcome.

## From gameplay: 21. Car work: vehicles' mods through gameplay's garage
- **Garage screen:** `g.carModsView(car)` lists vehicles' 13 ids with price and installed state; `g.installMod(car, id)` takes the money.
- **After a garage visit (and at spawn for owned cars):**
  - for each id in `g.installedMods(car)`, call `vehicle.installMod(id)`, then `factory.restore(...)` for the roof and wheels;
  - call `g.setVehicleDescription(car, vehicle.description())` so witnesses describe what's really there.
- **CB:** `g.hearsPoliceBand()` is true while you drive a car with a CB; show the `radio` events then.

## From gameplay: 22. Vehicle combat wiring
- **Seat:** `setContext({ vehicle: { id, vclass, colour, seat: 'driver' | 'passenger' }, vehicleYaw })`. Drive-by arcs depend on the seat (left-hand drive).
- **Story chases:** `g.setGunner({ id, weapon, skill })` while a companion rides with you, and `g.gunnerTarget(carOrActorId)`. Clear both with `setGunner(null)`.
- **Vehicles' damage model:** listen for `tyreShot` and `notice {kind: 'engineHit'}`.
- **Car-on-car contacts:** call `g.carCollision({ attacker, target, contact: 'rear_quarter' | 'rear' | 'side' | 'front', closing, angleDeg, targetSpeed })`. It returns the takedown (pit, tbone or shunt, with stall seconds) for the AI to play.

## From gameplay: 23. Live-build smoke (engine 2eed931d): what is dead in the real game
Measured by `tools/gameplay/liveSmoke.cjs` against `npm run build:fast` of engine 2eed931d at `?title=0`. Report: `docs/gameplay_live_smoke.md`. Each item names the place to fix and the gameplay call that already exists.

**Fixed on gameplay's side, no engine change:** the police were dead city-wide. Nothing gave gameplay any call boxes or payphones, so witnesses had nowhere to report: 11 witnesses, 0 reports in 90 s. Gameplay's content loader now reads `data/furniture.json` itself, and `GameplayGlue` already passes the loader's output into `new Gameplay`. Live result: 410 report points; witness → call box → report in about 15 s; two units dispatched.

Still dead, highest impact first:

1. **Death and arrest outside a mission do nothing.**
   - Where: `main.ts:333`, which only does `M.fail(...)`. In free roam the player stays where they fell, and custody never ends: `custodyView()` stays non-null for good.
   - On `wasted`: teleport the player to `e.hospital` (it carries name and x/z). Advance the engine clock by `e.hoursLost`. Play the reel card from request 7 with `bill`, `paid`, `debt` and `writtenOff`. When `e.checkpoint` is true, offer **Retry** → `g.retryCheckpoint()`.
   - On `arrested`: open a custody screen from `g.custodyView()`; each option is `{how, cents, ok}`, and choosing one calls `g.release(how)`.
   - On `released`: teleport the player to `e.at` (the precinct desk) and advance the clock by `e.hoursLost`.
2. **No shop can open.**
   - Where: `host.shop` is `() => null` (`main.ts:504`). The UI's shop route opens the clothing store only if `host.shop(id)?.kind === 'clothes'` (`ui/index.ts:132`), so the clothing store is dead too, even though `host.clothing` is wired.
   - Fix: map `g.reg.shops.get(id)`, which has `name` (already the brand name), `kind` and `stock`. Prices come from `g.shops.price(shop, item)` (cents).
   - Buying: `g.shops.buy(lead, shop, item, qty)`, or `g.eatAt(shop, item)` at a diner counter. Live, `g.shops.buy` takes the money (20¢ coffee) and emits the receipt.
3. **Receipts are never shown.** Every purchase emits `notice {kind: 'receipt', receipt}`, with the shop's brand name, lines, total, day and time. Nothing listens. Forward it to a UI receipt card (UI request).
4. **Two cash figures disagree.**
   - `host.party()` uses `l.money` (`main.ts:481`). Live it showed $40 while the wallet and the HUD showed $239.80. Use `cashOf(l.id, l.money)` there, as `inventory()` already does.
   - Gameplay's `money` events (`{lead, delta, reason}`) aren't forwarded to `uiEvents.emit('money')`, so the HUD's cash-delta flash never plays.
5. **Pockets are empty.** `inventory().items` is `[]` and the outfit is a placeholder. Map `g.inv.of(lead).items` (`[{id, qty}]`; names via `g.displayName(id, g.reg.items.get(id).name)`), and take the outfit from `g.closet` (worn look, and `hides` from its concealment).
6. **Street furniture shows no damage.** Gameplay now owns breakable call boxes, payphones, hydrants and other props near the player. `propBroken {id, type}` and `geyser {id, on}` should hide or swap the matching `StreetFurniture` instance; the id is `furn.<type>.<index in furniture.json items>`.
7. **The tuning panel never mounts in the real game.** `?gameplay=1` routes to the test scene (`main.ts:68`), so `&tune=1` never reaches the live build. Fix: `if (params.get('tune') === '1') import('./gameplay/scene/TuningPanel').then((m) => m.mountTuningPanel(gp.g, say))` once `gp` binds. `say` is any toast function.
8. **Combat input is one verb deep.**
   - `combat()` only ever calls `meleeAttack('light')`. A hold or second button should call `meleeAttack('heavy')`; the finisher slam needs it.
   - Cover is enter and leave only. While in cover, stick left/right → `g.coverSlide(-1 | 1)`; the aim button pointed at another piece → `g.coverSwapTarget(move)`, then `g.takeCoverAt(pointId)`.
9. **Cars are known to gameplay only once you take one.** `Driving.ts:128` registers a car on entry. Parked and traffic cars aren't cover and can't be shot (tyres, engine block), and there are no gunner targets. Register them as they stream in with `g.addCar(id, x, y, z, yaw, size)` (cover and ballistics) plus `g.cars.add({id, vclass, colour, …})`, as `Driving.ts` already does. This is the rest of request 22.

Wired and working live: the wallet in the HUD and pockets; `g.shops.buy`; the clothing catalogue (28 pieces at Baxter & Lowe), with brands applied to shop names; the luxury goods and homes; the carjack, which picks its method through gameplay's theft rules; the stealth objectives, through `stealthFromObjective` / `interiorWatcher` (read in the code but not played: M15 and M20 can't be reached headless); and the garage and the permit desk host.

## 2026-12-03: chase feel (fb6acc88)
- **Roadblock props:** spawn 2 radio cars and the sawhorses at `searchView().roadblocks[].cruisers` / `.sawhorses` when the `roadblock` police event fires, and remove them when the unit leaves. `roadblockLayout(x, z, yaw, width)` takes your street width.
- **Alley volumes:** call `g.setContext({ alley: true | false })` as the player enters or leaves one. It halves police sight on him and cools heat ×1.5.
- **UI:** the minimap reads `searchView()` for the ghost, the search circle, the cones and the cooling time. This was sent to the UI session.

## 2026-12-03: world slow-motion (UI's weapon wheel)
- `g.setTimeScale(scale, reason)` / `g.clearTimeScale(reason)`, stackable by reason (the slowest wins). `g.timeScale()` gives the effective rate. A `notice {kind:'timeScale', scale, reasons}` fires on every change.
- Gameplay already runs its own update on the scaled clock. **Engine:** multiply the sim, physics and animation dt by `gp.g.timeScale()`, and keep UI, input and UI audio on real time. Audio may pitch-duck the world bus from the notice.

## 2026-12-09: 24. Skipped time must reach the world clock (found by first-hour bot pass 8)
After M1 ends (about 23:40 on 21 June), M2 `night_desk` is locked until its window, 21:00–23:30 from 22 June. A player can only get there by playing about 43 real minutes, because nothing in the live build skips time:
- **Sleep and wait:** nothing in the engine calls `g.sleep(hour)` or `g.wait(hours)`. Bed markers and lobby or bench waits have no route to them. A bed or wait button should call these: `canSleep()` gives the refusal reason for the UI.
- **The clock goes one way only:** gameplay's `sleep`/`wait`/custody/hospital skips advance gameplay's own clock (`passTime` → `TimeKeeper.advance`), but the engine's `worldClock` never hears of it.
  - The next `setClock` feed then sends the old engine time, and gameplay stays a day ahead of the world.
  - Missions read the engine clock, so their windows never open.
- **Fix, one listener:** `gp.g.clock.on('timeAdvanced', (e) => { if (e.how !== 'live' && e.how !== 'hospital' && e.how !== 'custody') advanceClock(e.hours * 60); })`.
  - Hospital and custody already advance the engine clock through `respawnAt`. Keep one owner for each, so leave those two out or drop them from `respawnAt`.
  - Everything else (`sleep`, `wait`, `mission`) has no other path.
- **Test:** after M1, sleep in bed to 19:00. `missions.status('mission.night_desk')` should read `available` at 21:00 on 22 June.

## 2026-12-09: 25. Run narrative's trigger files (content/triggers: 24 encounters, 8 overheard conversations)
Nothing in the live build reads `content/triggers/*.json`, so no random encounter and no overheard street talk ever fires. Gameplay now runs them as written:
- **Load:** `g.loadContentTriggers(list, resolve)`. `list` is the parsed files. `resolve(ref)` returns world `[x, z]` for a place ref (`MissionRuntime.resolve` / `places.resolve`).
- **Conditions:** `g.bindTriggerState({ flag: (f) => missionState.flags[f], weather: () => worldClock.weather })` for `when.flags` and `when.weather`.
- **Firing:** each firing raises `notice {kind:'randomEvent', id, spec, spot, do}`.
  - For `do[i].type === 'encounter'`, start it (as for `enc_ev`), then call `g.randomEventEnded(id)` when it's done.
  - For `'overhear'`, call `audio.dialogue.overhear({ script, at: spot, radius, falloff })`, then `g.randomEventEnded(id)` when the line ends.
- **Cooldowns:** gameplay enforces `cooldownMin` in game minutes, plus a real-time floor for repeatable overhears: 20 minutes of unpaused play, or `cooldownRealMinMin` on the trigger.
  - It counts real time from the `update()` calls, so pauses don't count.
  - The floor survives save and load.

## 2026-12-09: 26. "Carry on" after a failed mission must leave the job (UI board 15, oversight batch 9)
After M1 fails, "Carry on" leaves the mission `available`. `MissionRuntime.update` then auto-begins it within about 0.5 s, because `start.type === 'auto' && d < 40` and the player is still standing there. GTA's convention: the marker comes back, and the player has to walk back into it.
- **Fix in `MissionRuntime`** (engine-owned):
  - `fail()` records `this.declined = { id, x, z, minutes }` from the player's position and the clock.
  - In `update()`, an `auto` or `enter_interior` start for that id is skipped until the player has been more than 30 m from the fail spot, or 120 game minutes have passed.
  - Re-entering the start radius after that begins it as usual.
  - "Retry" (`retry()`) clears `declined` and restarts at once, as today.
- **Talk starts** aren't affected: the giver stays, and the player has to talk again.
- **Test:** fail M1, choose Carry on, stand still: no restart within 10 s. Walk 35 m away and back: it begins.

## 2026-12-10: 27. One seed per run, and an optional fixed logic step (oversight: every bug report carries its seed)

- **Today:**
  - Sim spawns use `seed: 1974`, hard-coded in `main.ts`.
  - Gameplay's shared `Rng(0x1974)` is fixed.
  - The numbers-game seed comes from `Math.random`.
  - Logic steps on the real frame time, so two runs with the same seed still diverge (2 fps headless vs 60 fps).
- **Ask (main.ts, three lines; approved by oversight 2026-12-10, low priority behind the Mayhew reset and the Kokoro run):**
  - `const seed = Number(params.get('seed') ?? 1974) >>> 0;`
  - Pass it to `sim.start({ seed, … })` and `new Gameplay({ seed, … })`, which seeds its Rng and the economy.
  - Expose `window.__T74.seed = seed`.
- **Optional, `?fixedStep=1` (bot and test runs only; real play stays on frame time, per oversight):**
  - Logic (sim, gameplay, missions) steps at a fixed 1/30 s, accumulated from frame time. Rendering stays per-frame.
  - Expose `__T74.fixedStep = true`.
  - Without it, a seed reproduces spawns and rolls but not timing.
- **Bot:**
  - `firstHourBot.cjs` already passes `?seed=` (BOT_SEED, default 1974).
  - It writes `seed=N build=sha step=fixed|real seedHonoured=yes|no` as the first line of steps.md.
- **Cosmetic `Math.random`** (particles, shards, paint, animator jitter, UI card words) can stay. It doesn't touch logic.

## 2026-12-10: 28. Dialogue branches play every option (narrative pass13, P1)

- `MissionRuntime.runDialogue` ignores line-level `goto`: 188 uses in 39 scripts.
- It also reads `if` as a bare flag key, so narrative's `"!flag.x"` is always skipped.
- The patch, plus a tested pure helper, is in `docs/patches/28_dialogue_goto.md` and `src/gameplay/meta/dialogueWalk.ts`.

## 2026-12-10: 29. Witness chases resolve to one outcome (M1 o7b, Mr. Lefkowitz; narrative pass13 item 2)

- **Today:** `MissionRuntime` treats a `chase` with no live target as done after 3 s. Neither `onStopped` nor `onCalled` is ever set, so the stick-up aftermath loses its lines.
- **Gameplay now provides two calls:**
  - `g.missionWitness(key, { ped, to, catchDistanceM, timeoutS })` sends the scripted ped to the named call box as a real witness.
  - `g.missionWitnessOutcome(key)` returns `'pending' | 'stopped' | 'called'`. A catch within range, intimidation, a payoff or his death count as stopped. A filed report or a timeout (default 40 s) counts as called, and he still files.
  - Tested in `mission_witness.test.ts`.
- **Ask (engine, in the objective tick):**
  - When a `chase` with `o.witness` begins, spawn `o.target` at `o.witness.from` and call `missionWitness(\`${mission}.${o.id}\`, { ped, to: <the call box's report-point id>, catchDistanceM: o.catchDistanceM })`.
  - Each tick, read the outcome. On `stopped`, set `o.witness.onStopped.setFlags`; on `called`, set `onCalled.setFlags`. Either way the objective is done.
  - Heat and the report come from the filing itself, so don't apply `onCalled.heat` a second time.

## 2026-12-10: 30. The bed always says why (oversight: never a silent no)

- `g.restRefusal()` returns `{ why, line, untilS } | null`:
  - **Police near:** "Cops downstairs asking about you. Not tonight."
  - **Police elsewhere:** "They're still out looking for you. Lie low a while."
  - **Pursuit:** "Not with the law on your tail."
  - **Job:** "Not now. There's work to finish."
  - **Not home:** "This isn't your bed."
  - `untilS` estimates how long a police search still blocks: a unit's remaining search time, or a stake-out's watch.
- **Ask (engine, Rest action):** when `canSleep()` refuses, show `restRefusal().line` as the bed's toast instead of the generic CANT_REST text. Add "(give it a few minutes)" when `untilS` is set.
- **Searches end on their own:** units stand down after SPEC.search (45–240 s) once he's out of sight, and a stake-out's watch ends. Staying at the scene can still get him found first, which then reads as a pursuit. Tested in `rest_refusal.test.ts`.
- **Sim's answer to request 27 (bf6be212, 2026-12-10):**
  - All sim randomness comes from `S.rng = new Rng(opts.seed)`. There's no `Math.random` in src/sim, and wall time never feeds state.
  - `update(dt)` already steps a fixed SIM_DT = 1/30, at most 6 steps per call, with dt clamped to 0.25 s.
  - So `?fixedStep=1` means calling `sim.update(1/30)` once a frame. Sim offers `stepOnce()` if a pure stepper is wanted.
  - A run reproduces only if the calls into sim do too: setView, setExternalActors, spawn requests and the dt order.

## 2026-12-23: 31. Mission cars: needed on the drive, and losing one fails the mission (oversight, bugs 1-3)

- **Patch:** `docs/requests/patches/31_mission_vehicle.patch`, made on 83fe5015. Apply with `git am`. It touches MissionRuntime, Driving, MissionGlue, one line of main.ts, and adds `tests/missionVehicle.test.ts`.
- **What changes:**
  - Goto, deliver and race legs after `enter_vehicle` count only from inside the bound car. On foot, the HUD says "Get back in the cab" and points at it.
  - The mission fails if a car it still needs is wrecked ("The cab is wrecked"), or can't run for 8 s ("The cab won't run any more"): no fuel, flat battery, dead engine, or on its roof.
  - Retry places a new car by the player at the checkpoint, and a wreck lets the player out.
  - `use` takes a mission car in reach before a nearer traffic car.
- **Applies to every mission with a bound car,** not only the four that declare `vehicle_destroyed`. Otherwise a dead car would be a dead end in the rest.
- **For narrative:** a foot chase never needs the car, and a character switch ends the need. To let a drive leg be walked, set `vehicleOptional: true` on it. Please check brownout o5 (the ice house), which now needs Nick's car.
- **Tested headless only.** Not yet played in the built game.

### Fail types declared in content/missions (83fe5015)

| Type | Missions | Read by the game? |
|---|---|---|
| `player_down`, `busted` | 32 each | Yes (wasted, arrested) |
| `vehicle_destroyed` | 4 | No; yes with this patch |
| `essential_died` | 32 | No. Gameplay emits `essentialKilled`, but main.ts doesn't listen and nothing calls `setEssential`. Combat objectives do fail when their `protect` character dies. |
| `spotted` | 4 | Partly: only in sneak and disguise objectives. The declared `by` and `withinM` are not read. |
| `target_lost` | 8 | No |
| `caught` | 2 (margin_call, partners_meeting) | No |
| `timer` | 1 (the_car) | No, and no objective there has a time limit |

### Not in the patch: 31 chases, tails and escapes finish by themselves

- These objectives name no `to`, `at`, `marker`, `route` or `witness`, so MissionRuntime completes them after 3 s (`a.t > 3`).
- **Missions (16):** back_stairs o4, contact_sheet o3 o6 o8, fire_watch o8 o8c, five_am o2c, hack o6b, independence_day o6 o9, lunch_counter o5, margin_call o4b, partners_meeting o5b, shoebox o6, surcharge o2, tax_day o4.
- **Side pieces (15):** cart_racket o3, coop_thief o2, ev_bike_snatch o1, ev_light_fingers o2 o3, ev_no_radio o2, hat_wind o2, lost_tourists o3, numbers_runner o4, overdue o2, pigeon_commodore o3, platform_dip o2, purse_snatch o2, runaway_rack o2, tar_beach o3.
- Gameplay's `chaseOutcome` already decides caught, lost and boxed in, but nothing calls it. It needs a live quarry or pursuer to measure. That work also covers `target_lost` and `caught`.
- the_address o6b names `vehicle_role.cab` with no `enter_vehicle` before it, so no cab is placed.

## 2026-12-23: 32. Story characters can die (`essential_died`), and a gate against silent passes (oversight)

- **Patch:** `docs/requests/patches/32_essential_died.patch`. Apply after patch 31, with `git am -3`. Made on d75fddfd. Its `src/gameplay` part is also on claude/gameplay-74, so a later merge brings the same lines.
- **Why nobody could die:** companions and givers were drawn by the engine but unknown to gameplay. Bullets and cars passed through them.
- **What changes:**
  - Story characters have health and a hitbox, react to hits, and lie down when killed. The player's lock-on and fists skip them; bullets, cars and fire do not.
  - One killed in the running mission fails it: "<Name> died", then the usual checkpoint retry.
  - A giver killed before the job can't be talked to until the player has gone 220 m away and come back.
  - A combat objective's `protect` character is now present, and the enemy goes for her. Before, Mrs. Pruitt was missing from the fight in the_march.
- **The gate:** `tests/missionGate.test.ts` runs every objective through the real MissionRuntime: doing nothing, with the spawn refused, and standing on the marker. It also lists declared fail types nothing reads. `tests/fixtures/mission_debt.json` must match exactly, so the list can only shrink.
- **Found: 150 entries. After this patch: 118** (103 objectives, 15 fail rules).

| Objective type | Main | Side | What happens today |
|---|---|---|---|
| chase, follow, evade | 16 | 15 | finish by themselves after 3 s |
| photo | 9 | 11 | finish by themselves after 3 s |
| wait | 0 | 15 | `seconds` is ignored, so they end at once |
| deliver, rhythm | 0 | 2 | finish by themselves after 3 s |
| combat | 22 | 8 | finish after 3 s if the squad can't spawn |
| chase with a witness, calm wait, escort | 1 | 2 | finish without the player if the spawn is refused |
| chase and follow with a place (hack o4, brownout o7) | 2 | 0 | finish on reaching the marker, with no rival or truck |

- Unread fail rules: `target_lost` 8, `spotted` 4, `caught` 2, `timer` 1.
- **Not done:** the note on `essential_died` also asks for a skip after repeated failures. That is not built.
- **Tested headless only.** Not yet played in the built game.

## 2026-12-23: 33. Waits, fights with nobody in them, timers, and a skip after three fails (oversight)

- **Patch:** `docs/requests/patches/33_waits_spawns_skip.patch`, after 31 and 32. The whole stack is also the branch `claude/gameplay-74-missions`, on d75fddfd.
- **Waits:** `seconds` was ignored. A wait now runs while the player stays within 25 m of where it began, stands still while he is away, and shows what is left.
- **Fights:** an enemy over the quality budget was dropped, and a wave with nobody in it counted as won. It now retries for 4 s and then brings them in over the budget. If the fight can't start at all, the runtime tries other spots for 14 s and then fails the job with "They never showed".
- **Timers:** `{ "type": "timer", "objective"?, "seconds" }` now works. the_car's has no `seconds` yet (narrative).
- **Skip:** after three fails in a row at one objective, `missionEnd` carries `canSkip: true` and `UiHost.skipObjective()` carries on from the next objective. **UI still has to draw the button,** on the mission card and on the hospital and custody cards.
- **Gate:** 118 entries down to 71. One named exception: M1's witness. If he can't be placed it counts as the call being made, the worse outcome for the player, and is logged.
- **Tested headless only.** Not yet played in the built game.
- **Left, 71:** photo 20, chase/follow/evade 33, fail rules 15 (`target_lost` 8, `spotted` 4, `caught` 2, the_car's timer), deliver 1, escort 1, rhythm 1.

## 2026-12-23: 34. Dialogue conditions and effects were ignored; M29 played all four endings (P1)

- **Patch:** `docs/requests/patches/34_dialogue_conditions.patch`, after 31 to 33. Also on `claude/gameplay-74-missions`.
- **What was wrong:** the mission runner read only `if` and `goto` on a line, and only `goto` and `setFlags` on a choice.
  - `requires` on 40 lines in 7 scenes was ignored. In M29's hand-over all four endings played one after another, and M32's last scene said every version of each line.
  - `requires` on 8 choices was ignored, so an ending could be picked without earning it.
  - Changes in how characters feel about each other (55 choices, 8 lines) and flags set by lines (9) never happened.
- **Now:** all of these are read. A closed choice stays on screen, greyed, with narrative's reason. A test fails if content uses a condition the runner doesn't know.
- **Also fixed:** after a failed retry, the next job didn't save its own checkpoint.
- **Not read yet:** `bluffOk` on M20's washroom choices. `ifGrade` plays the "B" lines until the rhythm game has a screen.
- **For whoever wires cutscenes into missions:** CinematicPlayer shows choices without their `requires`. Today the game itself starts only m01_opening, so nothing is affected yet, but m29_the_choice would let the player pick any ending.
- **Tested headless only,** on the shipped dialogue files.

## 2026-12-23: 35. P0: the story could not get past Act 1; rewards and objective effects were ignored

- **Patch:** `docs/requests/patches/35_acts_rewards_effects.patch`, after 31 to 34. Also on `claude/gameplay-74-missions`.
- **P0, the act:** independence_day and carbon_copy move the story to Acts 2 and 3 with `rewards.act`. Nothing read it, and nothing else raised the act, so 23 of the 32 main missions could never start. `tests/campaign.test.ts` now walks the story day by day and reaches all 32. With the fix off, exactly those 23 fail.
- **Pay:** the lead being played at the end got the whole sum. Each lead now gets his own share (`moneyByLead`, `moneyIf`).
- **Never handed over before, now read:** reward items (Teddy's service revolver, the photographs), `onComplete` items and flags (`flag.editor_neutralised`, which the press ending needs), relationships, vendor perks, dated payouts, and the jump to 1 October after Labor Day.
- **`requireNoHeat`** (47 objectives): arriving with the police after you doesn't count, and nobody talks until they give up. The HUD says "Lose the police first".
- **For cutscenes (UI):** `MissionHost.scene(mission, objective, script)` may play a cutscene instead of a dialogue objective. `MissionRuntime.choiceSet('dlg.x#c1')` gives its options with the same locks, reasons and effects.
- **Corrects patch 34:** a choice that costs money would have thrown in the game, because `inv.addMoney` refuses negative amounts.
- **The gate:** `tests/contentFields.test.ts` fails on any lock or effect field nothing reads. 45 field names are left in `tests/fixtures/field_debt.json`, most of them for photos, chases and traversal. Also there: `reward.debt` (brownout).
- **Tested headless only.** Not yet played in the built game.

## 2026-12-23: 36. The story is playable to every ending; lead switches; the calendar waits (oversight; narrative's mission walk)

- **Patch:** `docs/requests/patches/36_story_walk_leads.patch`, after 31 to 35. Also on `claude/gameplay-74-missions`.
- **The definition of a playable story:** `tests/storyWalk.test.ts` plays all 32 main missions through the real runtime, clock and dialogue. It covers all four endings, 0, 3 and 40 idle days between missions, and old saves. It passes on engine's content and on narrative's (3ec3e8c70). Fights, chases, driving and doors are taken as done.
- **Rewritten from narrative's `runner.patch`,** not applied as it was. Two differences: a mission stays open after its date (an old save already past the date would still have been stuck), and saves that finished Act 1 move on by themselves.
- **Dates:** the first date means "not before". `worldClock.nextPinnedDate` is now set from `missions.pinnedDate()`.
- **Lead switches:** a `switch_to` with a `cut` happens by itself. `MissionHost.switchLead` in main.ts fades, changes over, and waits for the street to load. UI's lead picker uses the same function.
- **Each lead keeps his own health and wanted state.** Before, Delphine would have taken over Teddy's injuries and the police after him.
- **Rooms:** a dialogue with an interior `marker` waits until the player is inside.
- **When content is merged:** the two gate lists must match content exactly. Rewrite them with `MISSION_DEBT=write` and `FIELD_DEBT=write` (see the tests' headers) and look at the difference.
- **Not played yet in the built game,** main.ts's `switchLead` in particular.

## 2026-12-23: 37. People in their scenes, and photographs that have to be taken

- **Patch:** `docs/requests/patches/37_people_photos.patch`, after 31 to 36. Also on `claude/gameplay-74-missions`.
- **People:** `src/engine/CastStage.ts` brings the people of the next dialogue or photo before the player gets there. Indoors they take the slot named for them, or stand by the door. Outdoors they stand on a sidewalk, never in the road. It reads narrative's `scene_staging.json` when content has it.
- **Photos:** 20 objectives passed by themselves. The subject now has to be in frame, large enough, in plain sight, and the shutter pressed.
- **The gate** has a second test: every dialogue has its speakers present. It passes on engine's content and on narrative's 3ec3e8c70.
- **Left on the mission gate: 47.** Chases, tails and escapes 33; fail rules 11 (`target_lost` 8, `caught` 2, the_car's timer); deliver, escort and rhythm 1 each.
- **Known limits:** without a slot, a person who should sit stands instead. `spot` words ("under the awning") are not read. Talk givers inside rooms still stand at the street address.
- **Tested headless only.** How people look standing in these scenes has not been seen yet.

## 2026-12-23: 38. Chases, tails, escapes and races

- **Patch:** `docs/requests/patches/38_chases.patch` and the one-line test fix `39_test_rhythm.patch`, after 31 to 37. Also on `claude/gameplay-74-missions`.
- **Needs sim's mission agents** (c06539af on claude/nice-sagan-2jh4m2). Without them these objectives behave as before, finishing by themselves.
- **What it does:** `src/mission/chase.ts` reads content's fields and makes each of the 33 objectives a catch, a tail, a shake-off or a race. The sim moves him; the runner decides caught, lost, noticed or shaken.
- **hack o6b in the real sim, headless** (`tests/chaseLive.test.ts`): a scripted player with gameplay's stamina catches him on seeds 1974, 7, 23, 5 and 11, in 13 to 45 s. A player who stands still loses him after about 40 s.
- **Mission gate: 5 left,** 4 of them already fixed in narrative's content. The last is hat_wind o2: nothing in the game can be a hat blowing down the street.
- **UI:** `photo: { ok, reason? }` is in UiEvents. The Practice Chair waits until `MissionHost.rhythmState` exists.
- **Not done:** `finish: 'tackle'` and `then` (catching is by reach), chasing him in the cab, and gameplay's own line of sight for the agents.

## 2026-12-23: 40. The repeatable jobs, and the nine side pieces that never started

- **Patch:** `docs/requests/patches/40_jobs.patch`, after 31 to 39. Also on `claude/gameplay-74-missions`.
- **What was wrong:** nothing in the game read `content/activities.json`. The 20 jobs (cab fares, bulldog run, club rounds and so on) and the nine side pieces with start type `system` could never begin.
- **What it does:** `src/mission/activities.ts` turns each job into a mission, with a new shift drawn each time. A side piece begins where its job does, in the job's place, once the job has been done before.
- **People:** a giver can stand inside a room, which 12 other side pieces also needed. One without a name is built from his archetype. Two at one door stand side by side.
- **Also new:** payphones that ring with a job, photographs of landmarks, and brownout nights in July and August, when the signals go dark.
- **Pay fix (affects patch 35):** a job's dollars were paid a second time as cents, 1% too much on every job with one payout.
- **Tested headless:** `tests/activities.test.ts` plays all 20 jobs twice and all nine side pieces, on engine's content and on narrative's. Not seen in the built game yet.
- **Known limits:** on brownout nights the street lamps stay lit. A ringing payphone shows a notice and a prompt but makes no sound. Fares do not get into the cab. The people named for jobs without a giver (`WHO` in activities.ts) are my choice, for narrative to change.

## 2026-12-23: 41. People upstairs

- **Patch:** `docs/requests/patches/41_upstairs_people.patch`, after 40.
- **Found by playing mission 2 in the built game** (`tools/gameplay/storyRun.cjs`): Mr. Hollis was missing from the 11th floor. The stage asked whether the player was in any room of the building, so it placed him in the lobby.
- **Now:** a scene in a room waits until the player is in that room. People without a slot get clear floor near him, not a wall. A room of a larger building uses only its own doors and slots.

## 2026-12-23: 42. The mission card's pay, and speakers without a name

- **Patch:** `docs/requests/patches/42_card_labels.patch`, after 41. Both bugs were seen in the built game, and both are older than this stack.
- **The card showed 100 times the pay:** "Your cut $38,000" for M3's $380. The runtime sends cents and the card reads dollars. The wallet was right. The fix is the `missionEnd` line in `src/engine/MissionGlue.ts` and can be taken by itself.
- **Speakers:** people without a name showed as "NPC.FARE". `roleName` in `src/cinematics/content.ts` now gives all 84 a label ("Fare", "Truck driver").
- **Weather:** content lists weather for main missions too. Patch 40 read it for every mission; now only side work waits for it.

## 2026-12-23: 43. A player who is ahead of the calendar

- **Patch:** `docs/requests/patches/43_story_gap.patch`, after 42.
- **For UI's "later that week" card** (WS9 builds it): `UiHost.storyGap()` gives the day the story goes on when nothing of it is open today. `UiHost.skipToStory()` moves the calendar there.
- **Tails that do not mind being followed** use sim's `oblivious` (cd626033).
- **In the built game, for M1 to M9,** one step uses a mission car: M3's race against a rival cab. Losing it does not fail the mission.

## 2026-12-23: 44. Side pieces with their own first place

- **Patch:** `docs/requests/patches/44_piece_start.patch`, after 43. A side piece that belongs to a job begins at its own first step's place when it names one (Calloway's car in `collections_marked`).
- **With narrative's content 94856d127** the mission gate is empty. When that content is merged, rewrite the list with `MISSION_DEBT=write`.

## 2026-12-23: 45. Story rooms at their real doors; tackles; the rival cab

- **Patch:** `docs/requests/patches/45_story_rooms_tackle.patch`, after 44. The stack merges cleanly with engine 1ac82792.
- **Markers for rooms were in the wrong place.** The runtime read the written address, but interiors put each room at a real door. The two were up to 122 m apart (Royal Cafeteria), 67 m for Feld's loft, and 416 m for Carmen's flat in Penn South. The marker is now at the room's street door.
- **The wrong room counted.** In M4 a diner at Feld's address passed as his ninth-floor loft, and the scene played there. A room this build has is now matched by its own id.
- **interiors' file touched:** `Interiors.entrance(id)`, a new read-only method.
- **Tackles:** the chases content marks `finish: "tackle"` now need gameplay's tackle (the context button). Tested headless only.
- **Rival cab:** the race passes sim's `race: true` (96d01965). The older sim ignores it.
- **`tests/storyRooms.test.ts`** checks every story room against the interiors index the game ships.

## 2026-12-23: 46. Walking on stairs

- **Patch:** `docs/requests/patches/46_stairs.patch`, after 45 (it applies by itself too). Not for 9.4. It changes engine's `src/player/PlayerController.ts`.
- **Asked for by characters,** through oversight. On a 36 degree flight the lead now walks up at 0.97 m/s and down at 1.13, and runs up at 2.2. On flat ground nothing changes (1.50). It starts at about 16 degrees and is in full at 20. A kerb or a 10 degree hill does not slow him.
- **Before,** in the same test: 0.84 up and 1.50 down. The capsule loses speed on a climb by itself, so the patch sets the speed he reaches, not the speed asked for.
- **Also fixed:** one stray physics contact halved the walking speed for a step, even on flat pavement. It now takes three steps in a row, as a wall gives.

## 2026-12-23: 47. What is said on a fail and on a retry

- **Patch:** `docs/requests/patches/47_fail_lines.patch`, after 46. It does nothing until content has `fails.json` (narrative bb6e3e2f1 or later).
- **Lines:** a step's own come first, one for the first fail and one for the second, then the lead's pool. No pool line comes again until all have been heard, and the save remembers which. Retrying into a dialogue says nothing extra.
- **The card** shows narrative's reasons ("You lost them."). `Wasted` and `Arrested` go through unchanged, because the hospital and custody cards tell those.
- **People without a loaded sheet:** `cast_service.json` and `cast_side.json` were never loaded, so four people in the story had no face or name of their own (the bondsman, Dr. Osei, Maureen Kehoe, Ida Lorne). `tests/castSheets.test.ts` holds this.
- **Slots:** `bondsman` is now found for `char.bondsman_rizzo`.
- **Tested headless only.** Shop-role lines are not in this patch.
- **`docs/ECONOMY_TABLES.md`** lists every price and payment (`tools/gameplay/economyTable.ts` makes it).

## 2026-12-23: 48. The people in shops talk

- **Patch:** `docs/requests/patches/48_shop_talk.patch`, after 47. It needs narrative's `content/barks/shops.json` (bb6e3e2f1 or later) and uses the sim's existing `occupants`.
- **What it does:** `src/engine/ShopTalk.ts`. Someone who serves greets the player once as they come up. Somebody near says something every 16 to 34 s. If the player is wanted, hurt, well dressed or has just driven a wreck, they get those lines first. Nobody talks over a scene or a fight. No line of a bag repeats until all have been heard, and the save remembers.
- **`tests/tailLive.test.ts`** walks every foot tail of the main story in the real sim. It skips without mission agents. With sim 96d01965, M4 o2 can stop dead: Dwayne stands in front of the player for good. Sim has the details.
- **Tested headless only.**

## 2026-12-23: 49. Nobody talks across an avenue

- **Patch:** `docs/requests/patches/49_scene_near.patch`, after 48.
- **Seen in the built game (M4 o7):** a step ends within 20 m of a crossing's centre, so the scene after it began with Teddy in the roadway and Augie on the far sidewalk.
- **Now:** a scene on the street waits until the player is within 6.5 m of one of its people (11 m in a car), with the marker on that person. It plays anyway after 60 s close by, or after 12 s if nobody could be placed.

## 2026-12-23: 50. Out of the car before the hospital

- **Patch:** `docs/requests/patches/50_respawn_out_of_car.patch`. One word in `src/main.ts`, and it applies by itself.
- **Seen in the built game:** after a crash and Retry, Teddy stood waist-deep in the street with his arms at a steering wheel. `respawnAt` asked `tryExit()`, which refuses above walking pace, so he was moved while still driving. It is now `tryExit(true)`. Arrests used the same code.
- **The fix has not been seen in the browser yet.**
- `51_test_rooms.patch` goes with it: `tests/storyRooms.test.ts` now holds with and without interiors f26acecf.

## 2026-12-23: 52. What belongs in a room happens in it

- **Patch:** `docs/requests/patches/52_in_the_room.patch`, after 51.
- **Found by looking at the pictures of M1 and M2,** which the bot had passed: the stick-up "at the desk", the scene after it and the wait at the desk played on the sidewalk. "Back to the desk, lobby" ticked itself off on the 11th floor, because the Corwin's building and its lobby share an id.
- **Now:** a scene, a fight or a wait that belongs in a room holds until the player is in that room, also where content does not name it (48 steps of the main story). The marker leads there, and the HUD says "Go into ...". A room on another floor is not the lobby.
- **Givers:** someone who gives a job at an address and tells it in a room there now waits in the room (Mr. Feld).
- **Closed doors** say "Closed. Opens 8 a.m." instead of "Locked".
- **Tested headless only.**

## 2026-12-23: 53. The right floor

- **The stack now contains engine 66a9ef85** (merge 184e0a00; one conflict in `newGame`, both sides kept). Patches 31 to 52 were made on d75fddfd, so take the branch rather than the files.
- **Patch:** `docs/requests/patches/53_right_floor.patch`, on top of that merge. Some story rooms are whole buildings (Feld's loft, Varelas & Co., Lisle's office), so standing in the street hall counted as being in them. A scene now waits until the player is within 2.5 m of its people's height, and the HUD says "Go up to ...". After ten minutes it plays anyway.
- **`tools/gameplay/roomCheck.ts`** checks every indoor story step against the room the build really has, headless. With interiors f26acecf and narrative ba679f275, 167 of 178 are right; interiors has the other 11.

## 2026-12-23: 54. In the room, up to somebody, and in the picture

- **Patch:** `docs/requests/patches/54_named_rooms.patch`, after 53 (staging branch 16ca48be).
- **Found by looking at the pictures of the first run that really played M1 and M2:** the lobby scenes started while Teddy was still in the street doorway, with Mrs. Pruitt, Bernard and Prentiss behind the glass. The wait for 11 p.m. was played on the sidewalk after a minute there. People stood in armchairs. An arm filled the picture when the camera was close.
- **Rooms by name:** `place` and `room` on an objective are read (narrative ead7e1e1). A step that names a room inside a floor, such as Mr. Hollis's 1112, waits for that room and not its corridor.
- **When an indoor scene begins:** once the player is past the street door and within 4.2 m of one of its people, with the marker on that person. After 45 s in the room it plays anyway. A fight only waits until he is past the door.
- **Outside the door:** the "played outside" fallback now takes ten minutes where the build has the room, one minute where it does not, and warns once.
- **People without a place of their own** stand on bare floor, clear of furniture, the street door and each other.
- **The speaker is in view:** the lead turns to whoever he talks with and the camera comes round gently. Moving the camera or walking stops it. The player's body is left out of the picture when the lens is within about 0.8 m of him (the camera reported that, but nothing used it).
- **Doors** the story needs are open whatever the hour. Chases are easy up to M9 and hard from M24.
- **Checked:** 840 tests, 834 pass, 0 fail; tsc clean. **Not seen in the browser yet.**

## 2026-12-23: 55. Side by side

- **Patch:** `docs/requests/patches/55_side_by_side.patch`, after 54.
- **Found in the pictures of the first M1 run with no skipped step** (seed 1974, patch 54, sim 23703d97, narrative ead7e1e1):
  - Mayhew vanished at 31st St and a second one stood on the corner 15 m off. Whoever walks somewhere with the player now stays at his side for the scene there.
  - In conversations both men faced away and one hid the other. The one spoken to turns to the lead, the camera swings further round when they stand close, and the arm is about 40% shorter.
  - Mrs. Pruitt sat in the same seat as a lobby resident of sim's. An occupant whose place a scene's person takes is not drawn.
  - Residents stood in the sofas. `CrowdRenderer` kept the old body's action when it built a near body again, so the new one was never told to sit. **One line in characters' file; characters should check it.**
  - The stick-up man appeared 3 m in front of the player, in a sofa. A takedown in a room now starts on open floor near its desk or counter.
- **Checked:** 843 tests, 837 pass, 0 fail; tsc clean. **Not seen in the browser yet.**

## 2026-12-23: 56 and 57. The street's remarks, and people nine floors down

- **`56_street_look.patch`** calls sim's coming `sim.setPlayerLook(look, quiet)` when the look or `quiet` changes, indoors, outdoors and in a car. `quiet` is true while a story scene or line plays. It does nothing until sim has the function.
- **`57_upstairs_together.patch`**: M4 could not be started properly. Mr. Feld was waiting in his 9th-floor loft, but Carmen and Dwayne were put at the building's street door, and the scene then waited for the player to go down to them. People without a place of their own now stand with whoever is already in the room, or on the storey where that room's places are.
- **Checked:** 844 tests, 838 pass, 0 fail; tsc clean. **Not seen in the browser yet.**

## 2026-12-23: 58. Out first

- **Patch:** `docs/requests/patches/58_out_first.patch`, after 57.
- **Seen in the built game (M4 o2, seed 1974, sim 5f1e2e14):** Dwayne set off on the street while Teddy was still in the 9th-floor loft, and the mission failed with "You lost them" within 40 s, twice. A player would have the same.
- **Now:** a chase, tail or race waits while the player is inside a building, with "Down to the street" (or "Out to the street") on the HUD and the marker on its door. After five minutes it starts anyway.
- **Checked:** 845 tests, 839 pass, 0 fail; tsc clean. **Not seen in the browser yet.**

## 2026-12-23: 59. The stick-up man

- **Patch:** `docs/requests/patches/59_stick_up_man.patch`, after 58 and a merge of engine b24863fa.
- **Seen in the built game (M1 o6 to the end, seed 1974, patch 58):** the stick-up "man" was a woman in a dotted blouse standing inside Teddy, feet on his shoulders, and stayed there.
  - Patch 55 gave the fight a spot 3 m from the player, and a takedown sets its man 3 m from its spot towards the player. He now stands on the spot itself.
  - A body's sex follows from its seed. Parts whose name says it (man, husband, wife, doorman, mover ...) now get a fitting seed (`src/engine/npcSeed.ts`).
- **Seen fixed in the same run:** Mayhew stays at Teddy's side for the talk at 31st St and both are in the picture (55). Lobby scenes start with Teddy in front of Mrs. Pruitt, who has her seat to herself (54, 55).
- **Checked:** 847 tests, 841 pass, 0 fail; tsc clean. **59 itself has not been seen in the browser yet.**

## 2026-12-23: 60 and 61. Room for the lens, and a beaten man

- **`60_room_for_the_lens.patch`:** in a scene the camera takes the side of the speaker where there is room for it. It had been against the lobby wall, showing the sofa and not Mrs. Pruitt. A hold-up in a room turns the player towards the man as it begins, because he now stands at the desk and that can be behind the player.
- **`61_beaten_man.patch`:** a man who gives up backs off a step or two with his hands up, then goes down on the floor. The stick-up man had stood 0.4 m from Teddy to the end of M1. A man running away with nobody after him no longer runs on the spot.
- **From street crowd:** 74e01d4e on `claude/crowd-74` makes `sit` a core clip. With that line and patch 55, everybody in the Corwin lobby sits.
- **Seen in the browser:** 59, 60 and the crowd line, in a debugging run that began at M1 o4 (seed 1974). 61 has not been seen yet.
- **Checked:** 848 tests, 842 pass, 0 fail; tsc clean.

## 2026-12-23: 62 and 63. A clear lens

- **`62_clear_lens.patch`:** if the scene camera is still jammed after it has turned (a pillar, an open door), it tries the other side. Somebody of the street who stands within 0.8 m of the lens is left out of that frame.
- **`63_line_of_sight.patch`:** the camera prefers a side from which nothing stands between it and the person it shows.
- **Seen in the browser:** 61 and 62 in a full run of M1 (seed 1974), played without a skipped step or a jump. 63 is being played now.
- **Checked:** 848 tests, 842 pass, 0 fail; tsc clean.
- **On the combined set** (engine b24863fa, interiors 5af3a4cc, sim 56bc8efe, narrative 12e1a61a) four tests still fail: the two debt lists, which shrink when the content is merged, and two cutscene tests that UI has been asked about.

## 2026-12-23: 64. Chairs, and a check of every indoor scene

- **`tools/gameplay/sceneCheck.ts`** stages every indoor scene of the story with the game's own code in the rooms the build really has, headless, in a few seconds. It looks for people on the wrong floor, inside furniture or each other, more than 3 m from the lead, or not visible to the scene camera. It does not see scenes out of doors, moving people or crowds, and a pass is not a picture.
- **`64_places_and_chairs.patch`** fixes what it found on our side: people stood in chairs (Lisle, Marjorie, Marcus and others), and two ladies had one seat in M19. A scene person who sits now uses the chair that is there, one who stands steps beside furniture, and nobody shares a seat. An indoor talk begins within 3 m (was 4.2).
- **Result** on engine b24863fa, interiors 5af3a4cc, narrative 12e1a61a: 121 indoor scenes with people, 109 without a fault. The other 12 are in `docs/scene_check/2026-12-23_faults.json`.
- **Checked:** 849 tests, 843 pass, 0 fail; tsc clean. **Not seen in the browser yet.**

## 2026-12-23: 65 and 66. In the frame, at the desk

- **`65_glance_game_time.patch`:** the turn towards a hold-up lasts 2.5 s of game time. On a slow machine 2.5 s of real time was half a turn.
- **`66_in_the_frame.patch`:** the scene camera only counts a side as good if the speaker is also well inside the picture. In room 1112 it had turned past Mr. Hollis. The desk telephone and "use the desk to wait" start at the desk, on the side people come to, with the marker there. A step that names another room of the same floor (the movers in the corridor) puts the marker on that room.
- **Scene check** on engine 70fa1d27, UI 4c021527 + 174513b7, interiors e0fe3e1d, narrative 3c748339, gameplay 66: 124 indoor scenes, 110 without a fault.
- **Merging with UI's `claude/ui-cutscene-triggers`** conflicts in one line of `src/main.ts` (the mission host). Keep UI's `scene:` line and my newest `stage:` line.
- **Checked:** 853 tests, 847 pass, 0 fail; tsc clean. **Not seen in the browser yet.**

## 2026-12-23: 67 and 68. Fights that can be won, and a retry in the right place

- **Seen in the built game (M2 o4b, seed 1974, UI's cutscenes in, gameplay 66):** Prentiss's two movers knocked Teddy out within 6 s of game time. Retry then left him outside the hospital on 9th Ave, and the fight on the 11th floor went on there.
- **`68_levels_and_retry.patch`:**
  - Mission fists have the same levels as the chases (easy up to M9, hard from M24). Measured headless, two movers: on easy a man standing still lasts 17 s and one who hits back wins in 9 s; on hard he lasts under 4 s, and loses even when he hits back.
  - Every step remembers where the player stood when it began, his floor included. Retry and Skip put him back there and hold him until that floor is built.
  - Whoever was beaten in the last job's fight is gone when the next job begins. M1's stick-up man was in the back of M2's cutscene.
- **`67_cornered.patch`:** a man running away who gets nowhere for 2 s with the player close by gives up. The stick-up man jogged on the spot in the corner of the lobby.
- **Checked:** 856 tests, 850 pass, 0 fail; tsc clean. **Not seen in the browser yet.**

## 2026-12-23: 69, and the scene check as a standing check

- **`69_pause.patch`:** a dialogue line's `pause` (seconds) is kept as silence after it where no voice was heard, before the next line, the mission's end or its card. Narrative uses it on M7's "That's not the gun, kid."
- **Standing check for every story set:** `node --import tsx tools/gameplay/sceneCheck.ts all out.json docs/scene_check/known.json` ends with an error if a scene that was clean has a fault.
- **Two rules corrected:** a close-up with the lead left out of the picture counts as good (the camera's shortest arm is 0.6 m), and the floor is taken from the lowest of the people, not from a bar stool.
- **Result** on engine 70fa1d27, interiors 6c7fa941, narrative bca2e07d, gameplay 68: 120 of 124 indoor scenes clean. The other four are in the Velvet Moon and wait for narrative to use interiors' new places.
- **Checked:** 856 tests, 850 pass, 0 fail; tsc clean.

## 2026-12-23: 70 and 71. In sight, and at his door

- **`70_in_sight.patch`:** a talk indoors begins once the player is within 3 m **and** the camera can show the other person. Mrs. Pruitt had spoken from behind the lobby's pillar.
- **`71_to_his_door.patch`:** somebody whose next scene is in another room of the same floor goes there, to the point nearest to where he was. Mr. Hollis had stayed on his bed while his scene was in the corridor.
- **Seen in the browser (seed 1974, gameplay 68, with crowd 8acbce5f):** M1 played with no skipped step, no jump and no fault in a step. M2 played with no skipped step: he lost to the movers once, Retry put him back on the 11th floor (68), and he won. Not yet right in the pictures: Mrs. Pruitt's first talk (70) and Mr. Hollis after the fight (71).
- **Checked:** 858 tests, 852 pass, 0 fail; tsc clean. **70 and 71 have not been seen in the browser yet.**

## 2026-12-23: 72, 73, 74. The street, the robber, the desk

- **`72_clear_sidewalk.patch`:** people of a scene in the street no longer stand in a mailbox, a newsstand, a lamp post or a wall. The street furniture is drawn but has no collider, and the placing code did not know of it. Somebody who is to lean gets a wall at his back, or stands. New file `src/engine/streetSpot.ts`; `StreetFurniture.obstacles` can include the hydrants.
- **`73_robber_on_open_floor.patch`:** the man in a hold-up always gets open floor.
  - Cause: from 18 of 399 standing spots in the Corwin's lobby, those by the pillar, the search for his place found none. The fallback then put him 1.6 m ahead, and that was inside the counter, where no blow reaches (run pl12, 362 blows).
  - Now all 399 give him a place, and the fallback turns to a side with room.
- **`74_at_the_desk.patch`:**
  - On the telephone at the desk, or waiting there, the camera takes a side with room; it had nobody to turn to.
  - The end card counts a report by a witness the story names. After Mr. Lefkowitz's call it said "Witnesses: None".
- **New tool, `tools/gameplay/outdoorCheck.ts`:** the scene check for the street, on the chunks' own meshes, with the furniture and the sim's parked cars. 135 scenes, the lead coming from four sides. With 72, 127 are clean. Seven seat somebody where there is nothing to sit on (narrative told), one has a person mostly out of the picture from one side. Known faults: `docs/scene_check/known_outdoor.json`.
- **Checked:** 72: 862 tests, 856 pass. 73: 864, 858 pass. 74: 866, 860 pass. No failures; tsc clean. **73 seen in the browser in a trial that began at step o5: he stood on open floor and was beaten in 2 blows. 72 has not been seen in the browser.**

## 2026-12-23: 75. The camera beside a wall

- **`75_camera_beside_a_wall.patch`** (`src/camera/ThirdPersonCamera.ts`):
  - Cause: the shoulder stops 5 cm short of a wall, but the probe beside the lens reaches further out. It began inside the wall, was always blocked, and the arm fell to 0.6 m with open floor behind him.
  - The probe now starts on his side of the wall.
  - Where the arm from the shoulder is under 1.8 m, the camera glides over his head or to the other shoulder if that is at least 0.4 m longer, and back again in the open. Not while aiming or looking back.
  - The turn away from something at the edge of the frame, in the first second after a placement, no longer turns the lens into a pillar (it leapt 1.67 m in a step).
- **Measured** with the new `tools/gameplay/cameraCheck.ts`, the real camera in the story's rooms, 1,836 views: jammed (arm under 1.3 m) 15.2% before, 4.2% after. The arm is 4.08 m on average, before 3.56 m. (Corrected 24 Dec: the check first built upper floors with a layout that is not the game's, and gave 14.4% and 4.1%.)
- **Checked:** 867 tests, 861 pass, 0 fail; tsc clean. **Not seen in the browser yet**: the run now playing has it.

## 2026-12-23: the bot's unwritten jumps

- `storyRun.cjs` jumped in four places without writing it down: to a mission's start, to its giver, to the mission's car, and to the subject of a photograph. The mission play chat found three of them; the fourth, the start, was in M2 of runs pl10, pl11 and pl12.
- With BOT_PLAY it now walks. A walk that fails is written as JUMPED and counts against the verdict, a jump at the start too. A clock set by the bot is written down as well.

## 2026-12-23: 76. Every fight on open floor

- **`76_open_floor_for_every_fight.patch`:**
  - Whoever starts within 8 m of the player in a story fight starts on floor the player can walk to, clear of walls, furniture, the player and each other. A place that is not is changed for the nearest that is.
  - They face the player and know he is there. M2's movers stood with their backs to him and never came for a player who stood still.
  - The net: an opponent who takes nothing from the player's blows for 20 s, or has been after him with his fists for 20 s without getting anywhere, is set on open floor, out of sight where there is any (notice `fighterFreed`).
- **Measured** with the new `tools/gameplay/fightCheck.ts` (every indoor fight of the story, from up to 400 spots, looking four ways). Starts with an opponent inside a wall or furniture, before and after: M2 51.8% and 1.4%, M14 50.0% and 0, M21 13.7% and 0, M24 30.1% and 0, M28 24.3% and 1.9%, M29 28.7% and 2.2%, M32 10.1% and at most 0.5%. Left: in 2.5% of M2's starts a mover is where the player cannot walk to. (Corrected 24 Dec: the check first built upper floors with a layout that is not the game's, and showed less left over than there is: M2 0.3%, M28 and M29 0.) It does not cover fights that begin in the street, or arrests.
- **Checked:** 869 tests, 863 pass, 0 fail; tsc clean. **Not seen in the browser yet**: the run now playing has it.

## 2026-12-23: 77. Retry goes back to the step

- **`77_retry_the_step.patch`:** the whole gameplay state is saved as each step begins (0.05 ms, 4 KB), and Retry goes back to that. Money, pockets, rounds in the gun and health come back as they were then, after a knockout and after an arrest. It went back to the start of the job, though the place was the step's.
  - Nobody starts again on his last legs: at least 60% of his health.
  - A step first reached after a retry now has a place and a save of its own. It had neither, and a second Retry left him at the hospital.
  - Skip starts from the save of the step that was failed.
- **Not checked:** the companions of a step after a Retry.
- **Checked:** 872 tests, 866 pass, 0 fail; tsc clean. **Not seen in the browser.**

## 2026-12-24: 78. The robber in full view

- **`78_robber_in_full_view.patch`:** the man of a hold-up gets a place where the camera can show all of him, before one nearer the desk. He stood half behind the Corwin's pillar. Measured in the lobby from 174 spots: hidden in 36.8% of starts before, 2.3% after.
- The camera waits 0.4 s, not 2 s, after the player's last touch before it frames him at the desk's wait, which is over in two seconds.
- **Checked:** 874 tests, 868 pass, 0 fail; tsc clean. **Not seen in the browser yet**: run pl16, now playing, has it.

## 2026-12-24: 79. Fights in turns

- **`79_fights_in_turns.patch`:**
  - After one man of a story fight has swung, the others wait (easy 1.4 s, normal 0.9 s, hard 0.6 s; longer the more they are). Pauses are longer and damage is lower at each level than before.
  - In a story fight no blow lands on somebody of the scene who is not in it, except on the one the job says to protect. The movers' swings at Teddy had killed Mr. Hollis ("Walter is dead").
- **Measured** with the new `tools/gameplay/fightTable.ts`, 40 fights each, on an open floor. Fights won against two of Prentiss's movers:

| Level | Slow (3 s to react, one blow a second) | Punches twice a second | Blocks and answers |
|---|---|---|---|
| easy (M1 to M9) | 98% | 100% | 100% |
| normal | 18% | 100% | 98% |
| hard (from M24) | 0% | 75% | 65% |

- Two carrier men with pipes, as in M4, at easy: 55%, 100%, 90%. Four men at normal or hard are still mostly lost with bare fists.
- **Checked:** 876 tests, 870 pass, 0 fail; tsc clean. **Not seen in the browser yet**: run pl16, now playing, has it.

## 2026-12-24: 80. Retry gives back the hour

- **`80_retry_the_hour.patch`:** Retry and Skip set the clock and the date to when that step began. After the hospital's six hours, M2's "wait for 11 p.m." had begun at four in the morning (run pl15).
- **Checked:** 876 tests, 870 pass, 0 fail; tsc clean. **Not seen in the browser.**

## 2026-12-24: 81. A job's car is the lead's

- **`81_jobs_car.patch`:** the car placed for a job belongs to whoever leads, with the keys in, and to nobody when the job is over. Getting into Delroy's cab was a theft, and M3 went on with the police after the player. Found and fixed by the mission play session (32816657); one line added here: if the lead has changed by the time he gets in (M22), the keys are the new lead's.
- **Checked:** 877 tests, 871 pass, 0 fail; tsc clean. The added line is only type-checked: no test covers it, and it has not been seen in the browser.

## 2026-12-24: the checks now build the real floors

- `fightCheck.ts`, `cameraCheck.ts` and the new `shellCheck.ts` built interiors without the building's outline, so upper floors had a layout that does not exist in play (room 1112 stood 20 m off). They now take it from `ringOf.ts`. The figures under 75 and 76 are measured again and corrected. `sceneCheck.ts` was already right.
- `shellCheck.ts` looks for a building's own walls standing inside the 35 story rooms: 8 rooms without interiors' wall cuts, none with them.

## 2026-12-24: 82. The men of a fight are solid

- **`82_men_are_solid.patch`:** the player cannot walk into a man of a fight who is on his feet. He stops 0.7 m from his middle or slides round him; someone already inside is eased apart. Walls still come first. Men who are down, crawling, held, or on the player's side do not block. Seen in run pl17, picture 026: the robber's back came out of Teddy's shirt.
- It covers the men of fights only, not passers-by or the people of a scene.
- **Checked:** 880 tests, 874 pass, 0 fail; tsc clean. **Not seen in the browser yet.**

## 2026-12-24: 83. A tail ends in sight

- **`83_tail_in_sight.patch`:** following somebody is over when he has stood still for 1.5 s where he was going and the player sees him, or is within 12 m. It ended 14 m short, with him still walking, and also round a corner. It cannot hang: 12 s at the place counts as stopped, 25 s as seen.
- **Checked:** 881 tests, 875 pass, 0 fail; tsc clean. **Not seen in the browser.**

## 2026-12-24: 84. One of him

- **`84_one_of_him.patch`:** in a tail the man to follow was spawned twice, ahead of the player and at his shoulder as his companion. This concerns the tails of a person on foot: M4, M5, M9, M12, M26 and several side jobs. A test fails without the fix.
- After a Retry on the spot, the companion who was let go no longer walks away beside the new one. That line is type-checked only.
- **Checked:** 882 tests, 876 pass, 0 fail; tsc clean. **Not seen in the browser.**

## 2026-12-24: 85. On the telephone, out of the elevator, level walls

- **`85_phone_elevator_level.patch`**, most of it from oversight's list for M1 and M2:
  - A scene on a fixed telephone ("Answer the desk phone"): he steps up to the set with the receiver at his ear, and the camera stands beside him about two metres off. Uses characters' `phone` act and handset, and interiors' `payphone` markers.
  - Set down by an elevator, the camera looks where there is room to show him.
  - In close quarters the camera tilts down 7° at most, not 20°. Jammed views stay the same: 4.3% of 1,836, before 4.2%.
  - With a man on him the context button offers no telephone, counter or stranger. A street booth is no longer offered on the floors above it.
  - Nobody chats from behind a counter during a wait: the clerk's "Room's nine dollars" stood on the screen with a gun on Teddy.
  - One or two people knocked over in passing are no crime; three in 30 s are reckless, six an assault. It was reckless from the first and assault from the third, and the story bot had the police after it for running down the sidewalk.
- **Checked:** 886 tests, 880 pass, 0 fail; tsc clean. **Not seen in the browser.**

## 2026-12-24: 86. A giver on his own floor

- **`86_giver_on_his_floor.patch`:** somebody who gives a job is offered to talk to only on his floor. "Talk" for Mr. Feld on the ninth stood in the diner below (seen in run pl19).
- **Checked:** 887 tests, 881 pass, 0 fail; tsc clean. **Not seen in the browser.**

## 2026-12-24: 87. The tackle is seen

- **`87_tackle_seen.patch`:** a tackle was rules only: the man fell where he was, and the player's body did nothing. Now the player runs up to his back, the man falls when he is touched (0.2 to 0.4 s later), and the player stumbles two steps and stops at his feet. The stick has no say meanwhile, walls do. A miss is the same run with a stumble at the end.
- Needs characters' `shove_run` (1b12efdfb). Without it the run is there and the hands are not.
- New notice `tackleLanded`; a mission's "bring him down" counts from there.
- **Checked:** 888 tests, 882 pass, 0 fail; tsc clean. **Not seen in the browser.**
- **Sim's answer to request 27 (bf6be212, 2026-12-10):**
  - All sim randomness comes from `S.rng = new Rng(opts.seed)`. There's no `Math.random` in src/sim, and wall time never feeds state.
  - `update(dt)` already steps a fixed SIM_DT = 1/30, at most 6 steps per call, with dt clamped to 0.25 s.
  - So `?fixedStep=1` means calling `sim.update(1/30)` once a frame. Sim offers `stepOnce()` if a pure stepper is wanted.
  - A run reproduces only if the calls into sim do too: setView, setExternalActors, spawn requests and the dt order.

## 2026-12-23: 31. Mission cars: needed on the drive, and losing one fails the mission (oversight, bugs 1-3)

- **Patch:** `docs/requests/patches/31_mission_vehicle.patch`, made on 83fe5015. Apply with `git am`. It touches MissionRuntime, Driving, MissionGlue, one line of main.ts, and adds `tests/missionVehicle.test.ts`.
- **What changes:**
  - Goto, deliver and race legs after `enter_vehicle` count only from inside the bound car. On foot, the HUD says "Get back in the cab" and points at it.
  - The mission fails if a car it still needs is wrecked ("The cab is wrecked"), or can't run for 8 s ("The cab won't run any more"): no fuel, flat battery, dead engine, or on its roof.
  - Retry places a new car by the player at the checkpoint, and a wreck lets the player out.
  - `use` takes a mission car in reach before a nearer traffic car.
- **Applies to every mission with a bound car,** not only the four that declare `vehicle_destroyed`. Otherwise a dead car would be a dead end in the rest.
- **For narrative:** a foot chase never needs the car, and a character switch ends the need. To let a drive leg be walked, set `vehicleOptional: true` on it. Please check brownout o5 (the ice house), which now needs Nick's car.
- **Tested headless only.** Not yet played in the built game.

### Fail types declared in content/missions (83fe5015)

| Type | Missions | Read by the game? |
|---|---|---|
| `player_down`, `busted` | 32 each | Yes (wasted, arrested) |
| `vehicle_destroyed` | 4 | No; yes with this patch |
| `essential_died` | 32 | No. Gameplay emits `essentialKilled`, but main.ts doesn't listen and nothing calls `setEssential`. Combat objectives do fail when their `protect` character dies. |
| `spotted` | 4 | Partly: only in sneak and disguise objectives. The declared `by` and `withinM` are not read. |
| `target_lost` | 8 | No |
| `caught` | 2 (margin_call, partners_meeting) | No |
| `timer` | 1 (the_car) | No, and no objective there has a time limit |

### Not in the patch: 31 chases, tails and escapes finish by themselves

- These objectives name no `to`, `at`, `marker`, `route` or `witness`, so MissionRuntime completes them after 3 s (`a.t > 3`).
- **Missions (16):** back_stairs o4, contact_sheet o3 o6 o8, fire_watch o8 o8c, five_am o2c, hack o6b, independence_day o6 o9, lunch_counter o5, margin_call o4b, partners_meeting o5b, shoebox o6, surcharge o2, tax_day o4.
- **Side pieces (15):** cart_racket o3, coop_thief o2, ev_bike_snatch o1, ev_light_fingers o2 o3, ev_no_radio o2, hat_wind o2, lost_tourists o3, numbers_runner o4, overdue o2, pigeon_commodore o3, platform_dip o2, purse_snatch o2, runaway_rack o2, tar_beach o3.
- Gameplay's `chaseOutcome` already decides caught, lost and boxed in, but nothing calls it. It needs a live quarry or pursuer to measure. That work also covers `target_lost` and `caught`.
- the_address o6b names `vehicle_role.cab` with no `enter_vehicle` before it, so no cab is placed.

## 2026-12-23: 32. Story characters can die (`essential_died`), and a gate against silent passes (oversight)

- **Patch:** `docs/requests/patches/32_essential_died.patch`. Apply after patch 31, with `git am -3`. Made on d75fddfd. Its `src/gameplay` part is also on claude/gameplay-74, so a later merge brings the same lines.
- **Why nobody could die:** companions and givers were drawn by the engine but unknown to gameplay. Bullets and cars passed through them.
- **What changes:**
  - Story characters have health and a hitbox, react to hits, and lie down when killed. The player's lock-on and fists skip them; bullets, cars and fire do not.
  - One killed in the running mission fails it: "<Name> died", then the usual checkpoint retry.
  - A giver killed before the job can't be talked to until the player has gone 220 m away and come back.
  - A combat objective's `protect` character is now present, and the enemy goes for her. Before, Mrs. Pruitt was missing from the fight in the_march.
- **The gate:** `tests/missionGate.test.ts` runs every objective through the real MissionRuntime: doing nothing, with the spawn refused, and standing on the marker. It also lists declared fail types nothing reads. `tests/fixtures/mission_debt.json` must match exactly, so the list can only shrink.
- **Found: 150 entries. After this patch: 118** (103 objectives, 15 fail rules).

| Objective type | Main | Side | What happens today |
|---|---|---|---|
| chase, follow, evade | 16 | 15 | finish by themselves after 3 s |
| photo | 9 | 11 | finish by themselves after 3 s |
| wait | 0 | 15 | `seconds` is ignored, so they end at once |
| deliver, rhythm | 0 | 2 | finish by themselves after 3 s |
| combat | 22 | 8 | finish after 3 s if the squad can't spawn |
| chase with a witness, calm wait, escort | 1 | 2 | finish without the player if the spawn is refused |
| chase and follow with a place (hack o4, brownout o7) | 2 | 0 | finish on reaching the marker, with no rival or truck |

- Unread fail rules: `target_lost` 8, `spotted` 4, `caught` 2, `timer` 1.
- **Not done:** the note on `essential_died` also asks for a skip after repeated failures. That is not built.
- **Tested headless only.** Not yet played in the built game.

## 2026-12-23: 33. Waits, fights with nobody in them, timers, and a skip after three fails (oversight)

- **Patch:** `docs/requests/patches/33_waits_spawns_skip.patch`, after 31 and 32. The whole stack is also the branch `claude/gameplay-74-missions`, on d75fddfd.
- **Waits:** `seconds` was ignored. A wait now runs while the player stays within 25 m of where it began, stands still while he is away, and shows what is left.
- **Fights:** an enemy over the quality budget was dropped, and a wave with nobody in it counted as won. It now retries for 4 s and then brings them in over the budget. If the fight can't start at all, the runtime tries other spots for 14 s and then fails the job with "They never showed".
- **Timers:** `{ "type": "timer", "objective"?, "seconds" }` now works. the_car's has no `seconds` yet (narrative).
- **Skip:** after three fails in a row at one objective, `missionEnd` carries `canSkip: true` and `UiHost.skipObjective()` carries on from the next objective. **UI still has to draw the button,** on the mission card and on the hospital and custody cards.
- **Gate:** 118 entries down to 71. One named exception: M1's witness. If he can't be placed it counts as the call being made, the worse outcome for the player, and is logged.
- **Tested headless only.** Not yet played in the built game.
- **Left, 71:** photo 20, chase/follow/evade 33, fail rules 15 (`target_lost` 8, `spotted` 4, `caught` 2, the_car's timer), deliver 1, escort 1, rhythm 1.

## 2026-12-23: 34. Dialogue conditions and effects were ignored; M29 played all four endings (P1)

- **Patch:** `docs/requests/patches/34_dialogue_conditions.patch`, after 31 to 33. Also on `claude/gameplay-74-missions`.
- **What was wrong:** the mission runner read only `if` and `goto` on a line, and only `goto` and `setFlags` on a choice.
  - `requires` on 40 lines in 7 scenes was ignored. In M29's hand-over all four endings played one after another, and M32's last scene said every version of each line.
  - `requires` on 8 choices was ignored, so an ending could be picked without earning it.
  - Changes in how characters feel about each other (55 choices, 8 lines) and flags set by lines (9) never happened.
- **Now:** all of these are read. A closed choice stays on screen, greyed, with narrative's reason. A test fails if content uses a condition the runner doesn't know.
- **Also fixed:** after a failed retry, the next job didn't save its own checkpoint.
- **Not read yet:** `bluffOk` on M20's washroom choices. `ifGrade` plays the "B" lines until the rhythm game has a screen.
- **For whoever wires cutscenes into missions:** CinematicPlayer shows choices without their `requires`. Today the game itself starts only m01_opening, so nothing is affected yet, but m29_the_choice would let the player pick any ending.
- **Tested headless only,** on the shipped dialogue files.

## 2026-12-23: 35. P0: the story could not get past Act 1; rewards and objective effects were ignored

- **Patch:** `docs/requests/patches/35_acts_rewards_effects.patch`, after 31 to 34. Also on `claude/gameplay-74-missions`.
- **P0, the act:** independence_day and carbon_copy move the story to Acts 2 and 3 with `rewards.act`. Nothing read it, and nothing else raised the act, so 23 of the 32 main missions could never start. `tests/campaign.test.ts` now walks the story day by day and reaches all 32. With the fix off, exactly those 23 fail.
- **Pay:** the lead being played at the end got the whole sum. Each lead now gets his own share (`moneyByLead`, `moneyIf`).
- **Never handed over before, now read:** reward items (Teddy's service revolver, the photographs), `onComplete` items and flags (`flag.editor_neutralised`, which the press ending needs), relationships, vendor perks, dated payouts, and the jump to 1 October after Labor Day.
- **`requireNoHeat`** (47 objectives): arriving with the police after you doesn't count, and nobody talks until they give up. The HUD says "Lose the police first".
- **For cutscenes (UI):** `MissionHost.scene(mission, objective, script)` may play a cutscene instead of a dialogue objective. `MissionRuntime.choiceSet('dlg.x#c1')` gives its options with the same locks, reasons and effects.
- **Corrects patch 34:** a choice that costs money would have thrown in the game, because `inv.addMoney` refuses negative amounts.
- **The gate:** `tests/contentFields.test.ts` fails on any lock or effect field nothing reads. 45 field names are left in `tests/fixtures/field_debt.json`, most of them for photos, chases and traversal. Also there: `reward.debt` (brownout).
- **Tested headless only.** Not yet played in the built game.

## 2026-12-23: 36. The story is playable to every ending; lead switches; the calendar waits (oversight; narrative's mission walk)

- **Patch:** `docs/requests/patches/36_story_walk_leads.patch`, after 31 to 35. Also on `claude/gameplay-74-missions`.
- **The definition of a playable story:** `tests/storyWalk.test.ts` plays all 32 main missions through the real runtime, clock and dialogue. It covers all four endings, 0, 3 and 40 idle days between missions, and old saves. It passes on engine's content and on narrative's (3ec3e8c70). Fights, chases, driving and doors are taken as done.
- **Rewritten from narrative's `runner.patch`,** not applied as it was. Two differences: a mission stays open after its date (an old save already past the date would still have been stuck), and saves that finished Act 1 move on by themselves.
- **Dates:** the first date means "not before". `worldClock.nextPinnedDate` is now set from `missions.pinnedDate()`.
- **Lead switches:** a `switch_to` with a `cut` happens by itself. `MissionHost.switchLead` in main.ts fades, changes over, and waits for the street to load. UI's lead picker uses the same function.
- **Each lead keeps his own health and wanted state.** Before, Delphine would have taken over Teddy's injuries and the police after him.
- **Rooms:** a dialogue with an interior `marker` waits until the player is inside.
- **When content is merged:** the two gate lists must match content exactly. Rewrite them with `MISSION_DEBT=write` and `FIELD_DEBT=write` (see the tests' headers) and look at the difference.
- **Not played yet in the built game,** main.ts's `switchLead` in particular.

## 2026-12-23: 37. People in their scenes, and photographs that have to be taken

- **Patch:** `docs/requests/patches/37_people_photos.patch`, after 31 to 36. Also on `claude/gameplay-74-missions`.
- **People:** `src/engine/CastStage.ts` brings the people of the next dialogue or photo before the player gets there. Indoors they take the slot named for them, or stand by the door. Outdoors they stand on a sidewalk, never in the road. It reads narrative's `scene_staging.json` when content has it.
- **Photos:** 20 objectives passed by themselves. The subject now has to be in frame, large enough, in plain sight, and the shutter pressed.
- **The gate** has a second test: every dialogue has its speakers present. It passes on engine's content and on narrative's 3ec3e8c70.
- **Left on the mission gate: 47.** Chases, tails and escapes 33; fail rules 11 (`target_lost` 8, `caught` 2, the_car's timer); deliver, escort and rhythm 1 each.
- **Known limits:** without a slot, a person who should sit stands instead. `spot` words ("under the awning") are not read. Talk givers inside rooms still stand at the street address.
- **Tested headless only.** How people look standing in these scenes has not been seen yet.

## 2026-12-23: 38. Chases, tails, escapes and races

- **Patch:** `docs/requests/patches/38_chases.patch` and the one-line test fix `39_test_rhythm.patch`, after 31 to 37. Also on `claude/gameplay-74-missions`.
- **Needs sim's mission agents** (c06539af on claude/nice-sagan-2jh4m2). Without them these objectives behave as before, finishing by themselves.
- **What it does:** `src/mission/chase.ts` reads content's fields and makes each of the 33 objectives a catch, a tail, a shake-off or a race. The sim moves him; the runner decides caught, lost, noticed or shaken.
- **hack o6b in the real sim, headless** (`tests/chaseLive.test.ts`): a scripted player with gameplay's stamina catches him on seeds 1974, 7, 23, 5 and 11, in 13 to 45 s. A player who stands still loses him after about 40 s.
- **Mission gate: 5 left,** 4 of them already fixed in narrative's content. The last is hat_wind o2: nothing in the game can be a hat blowing down the street.
- **UI:** `photo: { ok, reason? }` is in UiEvents. The Practice Chair waits until `MissionHost.rhythmState` exists.
- **Not done:** `finish: 'tackle'` and `then` (catching is by reach), chasing him in the cab, and gameplay's own line of sight for the agents.

## 2026-12-23: 40. The repeatable jobs, and the nine side pieces that never started

- **Patch:** `docs/requests/patches/40_jobs.patch`, after 31 to 39. Also on `claude/gameplay-74-missions`.
- **What was wrong:** nothing in the game read `content/activities.json`. The 20 jobs (cab fares, bulldog run, club rounds and so on) and the nine side pieces with start type `system` could never begin.
- **What it does:** `src/mission/activities.ts` turns each job into a mission, with a new shift drawn each time. A side piece begins where its job does, in the job's place, once the job has been done before.
- **People:** a giver can stand inside a room, which 12 other side pieces also needed. One without a name is built from his archetype. Two at one door stand side by side.
- **Also new:** payphones that ring with a job, photographs of landmarks, and brownout nights in July and August, when the signals go dark.
- **Pay fix (affects patch 35):** a job's dollars were paid a second time as cents, 1% too much on every job with one payout.
- **Tested headless:** `tests/activities.test.ts` plays all 20 jobs twice and all nine side pieces, on engine's content and on narrative's. Not seen in the built game yet.
- **Known limits:** on brownout nights the street lamps stay lit. A ringing payphone shows a notice and a prompt but makes no sound. Fares do not get into the cab. The people named for jobs without a giver (`WHO` in activities.ts) are my choice, for narrative to change.

## 2026-12-23: 41. People upstairs

- **Patch:** `docs/requests/patches/41_upstairs_people.patch`, after 40.
- **Found by playing mission 2 in the built game** (`tools/gameplay/storyRun.cjs`): Mr. Hollis was missing from the 11th floor. The stage asked whether the player was in any room of the building, so it placed him in the lobby.
- **Now:** a scene in a room waits until the player is in that room. People without a slot get clear floor near him, not a wall. A room of a larger building uses only its own doors and slots.

## 2026-12-23: 42. The mission card's pay, and speakers without a name

- **Patch:** `docs/requests/patches/42_card_labels.patch`, after 41. Both bugs were seen in the built game, and both are older than this stack.
- **The card showed 100 times the pay:** "Your cut $38,000" for M3's $380. The runtime sends cents and the card reads dollars. The wallet was right. The fix is the `missionEnd` line in `src/engine/MissionGlue.ts` and can be taken by itself.
- **Speakers:** people without a name showed as "NPC.FARE". `roleName` in `src/cinematics/content.ts` now gives all 84 a label ("Fare", "Truck driver").
- **Weather:** content lists weather for main missions too. Patch 40 read it for every mission; now only side work waits for it.

## 2026-12-23: 43. A player who is ahead of the calendar

- **Patch:** `docs/requests/patches/43_story_gap.patch`, after 42.
- **For UI's "later that week" card** (WS9 builds it): `UiHost.storyGap()` gives the day the story goes on when nothing of it is open today. `UiHost.skipToStory()` moves the calendar there.
- **Tails that do not mind being followed** use sim's `oblivious` (cd626033).
- **In the built game, for M1 to M9,** one step uses a mission car: M3's race against a rival cab. Losing it does not fail the mission.

## 2026-12-23: 44. Side pieces with their own first place

- **Patch:** `docs/requests/patches/44_piece_start.patch`, after 43. A side piece that belongs to a job begins at its own first step's place when it names one (Calloway's car in `collections_marked`).
- **With narrative's content 94856d127** the mission gate is empty. When that content is merged, rewrite the list with `MISSION_DEBT=write`.

## 2026-12-23: 45. Story rooms at their real doors; tackles; the rival cab

- **Patch:** `docs/requests/patches/45_story_rooms_tackle.patch`, after 44. The stack merges cleanly with engine 1ac82792.
- **Markers for rooms were in the wrong place.** The runtime read the written address, but interiors put each room at a real door. The two were up to 122 m apart (Royal Cafeteria), 67 m for Feld's loft, and 416 m for Carmen's flat in Penn South. The marker is now at the room's street door.
- **The wrong room counted.** In M4 a diner at Feld's address passed as his ninth-floor loft, and the scene played there. A room this build has is now matched by its own id.
- **interiors' file touched:** `Interiors.entrance(id)`, a new read-only method.
- **Tackles:** the chases content marks `finish: "tackle"` now need gameplay's tackle (the context button). Tested headless only.
- **Rival cab:** the race passes sim's `race: true` (96d01965). The older sim ignores it.
- **`tests/storyRooms.test.ts`** checks every story room against the interiors index the game ships.

## 2026-12-23: 46. Walking on stairs

- **Patch:** `docs/requests/patches/46_stairs.patch`, after 45 (it applies by itself too). Not for 9.4. It changes engine's `src/player/PlayerController.ts`.
- **Asked for by characters,** through oversight. On a 36 degree flight the lead now walks up at 0.97 m/s and down at 1.13, and runs up at 2.2. On flat ground nothing changes (1.50). It starts at about 16 degrees and is in full at 20. A kerb or a 10 degree hill does not slow him.
- **Before,** in the same test: 0.84 up and 1.50 down. The capsule loses speed on a climb by itself, so the patch sets the speed he reaches, not the speed asked for.
- **Also fixed:** one stray physics contact halved the walking speed for a step, even on flat pavement. It now takes three steps in a row, as a wall gives.

## 2026-12-23: 47. What is said on a fail and on a retry

- **Patch:** `docs/requests/patches/47_fail_lines.patch`, after 46. It does nothing until content has `fails.json` (narrative bb6e3e2f1 or later).
- **Lines:** a step's own come first, one for the first fail and one for the second, then the lead's pool. No pool line comes again until all have been heard, and the save remembers which. Retrying into a dialogue says nothing extra.
- **The card** shows narrative's reasons ("You lost them."). `Wasted` and `Arrested` go through unchanged, because the hospital and custody cards tell those.
- **People without a loaded sheet:** `cast_service.json` and `cast_side.json` were never loaded, so four people in the story had no face or name of their own (the bondsman, Dr. Osei, Maureen Kehoe, Ida Lorne). `tests/castSheets.test.ts` holds this.
- **Slots:** `bondsman` is now found for `char.bondsman_rizzo`.
- **Tested headless only.** Shop-role lines are not in this patch.
- **`docs/ECONOMY_TABLES.md`** lists every price and payment (`tools/gameplay/economyTable.ts` makes it).

## 2026-12-23: 48. The people in shops talk

- **Patch:** `docs/requests/patches/48_shop_talk.patch`, after 47. It needs narrative's `content/barks/shops.json` (bb6e3e2f1 or later) and uses the sim's existing `occupants`.
- **What it does:** `src/engine/ShopTalk.ts`. Someone who serves greets the player once as they come up. Somebody near says something every 16 to 34 s. If the player is wanted, hurt, well dressed or has just driven a wreck, they get those lines first. Nobody talks over a scene or a fight. No line of a bag repeats until all have been heard, and the save remembers.
- **`tests/tailLive.test.ts`** walks every foot tail of the main story in the real sim. It skips without mission agents. With sim 96d01965, M4 o2 can stop dead: Dwayne stands in front of the player for good. Sim has the details.
- **Tested headless only.**

## 2026-12-23: 49. Nobody talks across an avenue

- **Patch:** `docs/requests/patches/49_scene_near.patch`, after 48.
- **Seen in the built game (M4 o7):** a step ends within 20 m of a crossing's centre, so the scene after it began with Teddy in the roadway and Augie on the far sidewalk.
- **Now:** a scene on the street waits until the player is within 6.5 m of one of its people (11 m in a car), with the marker on that person. It plays anyway after 60 s close by, or after 12 s if nobody could be placed.

## 2026-12-23: 50. Out of the car before the hospital

- **Patch:** `docs/requests/patches/50_respawn_out_of_car.patch`. One word in `src/main.ts`, and it applies by itself.
- **Seen in the built game:** after a crash and Retry, Teddy stood waist-deep in the street with his arms at a steering wheel. `respawnAt` asked `tryExit()`, which refuses above walking pace, so he was moved while still driving. It is now `tryExit(true)`. Arrests used the same code.
- **The fix has not been seen in the browser yet.**
- `51_test_rooms.patch` goes with it: `tests/storyRooms.test.ts` now holds with and without interiors f26acecf.

## 2026-12-23: 52. What belongs in a room happens in it

- **Patch:** `docs/requests/patches/52_in_the_room.patch`, after 51.
- **Found by looking at the pictures of M1 and M2,** which the bot had passed: the stick-up "at the desk", the scene after it and the wait at the desk played on the sidewalk. "Back to the desk, lobby" ticked itself off on the 11th floor, because the Corwin's building and its lobby share an id.
- **Now:** a scene, a fight or a wait that belongs in a room holds until the player is in that room, also where content does not name it (48 steps of the main story). The marker leads there, and the HUD says "Go into ...". A room on another floor is not the lobby.
- **Givers:** someone who gives a job at an address and tells it in a room there now waits in the room (Mr. Feld).
- **Closed doors** say "Closed. Opens 8 a.m." instead of "Locked".
- **Tested headless only.**

## 2026-12-23: 53. The right floor

- **The stack now contains engine 66a9ef85** (merge 184e0a00; one conflict in `newGame`, both sides kept). Patches 31 to 52 were made on d75fddfd, so take the branch rather than the files.
- **Patch:** `docs/requests/patches/53_right_floor.patch`, on top of that merge. Some story rooms are whole buildings (Feld's loft, Varelas & Co., Lisle's office), so standing in the street hall counted as being in them. A scene now waits until the player is within 2.5 m of its people's height, and the HUD says "Go up to ...". After ten minutes it plays anyway.
- **`tools/gameplay/roomCheck.ts`** checks every indoor story step against the room the build really has, headless. With interiors f26acecf and narrative ba679f275, 167 of 178 are right; interiors has the other 11.

## 2026-12-23: 54. In the room, up to somebody, and in the picture

- **Patch:** `docs/requests/patches/54_named_rooms.patch`, after 53 (staging branch 16ca48be).
- **Found by looking at the pictures of the first run that really played M1 and M2:** the lobby scenes started while Teddy was still in the street doorway, with Mrs. Pruitt, Bernard and Prentiss behind the glass. The wait for 11 p.m. was played on the sidewalk after a minute there. People stood in armchairs. An arm filled the picture when the camera was close.
- **Rooms by name:** `place` and `room` on an objective are read (narrative ead7e1e1). A step that names a room inside a floor, such as Mr. Hollis's 1112, waits for that room and not its corridor.
- **When an indoor scene begins:** once the player is past the street door and within 4.2 m of one of its people, with the marker on that person. After 45 s in the room it plays anyway. A fight only waits until he is past the door.
- **Outside the door:** the "played outside" fallback now takes ten minutes where the build has the room, one minute where it does not, and warns once.
- **People without a place of their own** stand on bare floor, clear of furniture, the street door and each other.
- **The speaker is in view:** the lead turns to whoever he talks with and the camera comes round gently. Moving the camera or walking stops it. The player's body is left out of the picture when the lens is within about 0.8 m of him (the camera reported that, but nothing used it).
- **Doors** the story needs are open whatever the hour. Chases are easy up to M9 and hard from M24.
- **Checked:** 840 tests, 834 pass, 0 fail; tsc clean. **Not seen in the browser yet.**

## 2026-12-23: 55. Side by side

- **Patch:** `docs/requests/patches/55_side_by_side.patch`, after 54.
- **Found in the pictures of the first M1 run with no skipped step** (seed 1974, patch 54, sim 23703d97, narrative ead7e1e1):
  - Mayhew vanished at 31st St and a second one stood on the corner 15 m off. Whoever walks somewhere with the player now stays at his side for the scene there.
  - In conversations both men faced away and one hid the other. The one spoken to turns to the lead, the camera swings further round when they stand close, and the arm is about 40% shorter.
  - Mrs. Pruitt sat in the same seat as a lobby resident of sim's. An occupant whose place a scene's person takes is not drawn.
  - Residents stood in the sofas. `CrowdRenderer` kept the old body's action when it built a near body again, so the new one was never told to sit. **One line in characters' file; characters should check it.**
  - The stick-up man appeared 3 m in front of the player, in a sofa. A takedown in a room now starts on open floor near its desk or counter.
- **Checked:** 843 tests, 837 pass, 0 fail; tsc clean. **Not seen in the browser yet.**

## 2026-12-23: 56 and 57. The street's remarks, and people nine floors down

- **`56_street_look.patch`** calls sim's coming `sim.setPlayerLook(look, quiet)` when the look or `quiet` changes, indoors, outdoors and in a car. `quiet` is true while a story scene or line plays. It does nothing until sim has the function.
- **`57_upstairs_together.patch`**: M4 could not be started properly. Mr. Feld was waiting in his 9th-floor loft, but Carmen and Dwayne were put at the building's street door, and the scene then waited for the player to go down to them. People without a place of their own now stand with whoever is already in the room, or on the storey where that room's places are.
- **Checked:** 844 tests, 838 pass, 0 fail; tsc clean. **Not seen in the browser yet.**

## 2026-12-23: 58. Out first

- **Patch:** `docs/requests/patches/58_out_first.patch`, after 57.
- **Seen in the built game (M4 o2, seed 1974, sim 5f1e2e14):** Dwayne set off on the street while Teddy was still in the 9th-floor loft, and the mission failed with "You lost them" within 40 s, twice. A player would have the same.
- **Now:** a chase, tail or race waits while the player is inside a building, with "Down to the street" (or "Out to the street") on the HUD and the marker on its door. After five minutes it starts anyway.
- **Checked:** 845 tests, 839 pass, 0 fail; tsc clean. **Not seen in the browser yet.**

## 2026-12-23: 59. The stick-up man

- **Patch:** `docs/requests/patches/59_stick_up_man.patch`, after 58 and a merge of engine b24863fa.
- **Seen in the built game (M1 o6 to the end, seed 1974, patch 58):** the stick-up "man" was a woman in a dotted blouse standing inside Teddy, feet on his shoulders, and stayed there.
  - Patch 55 gave the fight a spot 3 m from the player, and a takedown sets its man 3 m from its spot towards the player. He now stands on the spot itself.
  - A body's sex follows from its seed. Parts whose name says it (man, husband, wife, doorman, mover ...) now get a fitting seed (`src/engine/npcSeed.ts`).
- **Seen fixed in the same run:** Mayhew stays at Teddy's side for the talk at 31st St and both are in the picture (55). Lobby scenes start with Teddy in front of Mrs. Pruitt, who has her seat to herself (54, 55).
- **Checked:** 847 tests, 841 pass, 0 fail; tsc clean. **59 itself has not been seen in the browser yet.**

## 2026-12-23: 60 and 61. Room for the lens, and a beaten man

- **`60_room_for_the_lens.patch`:** in a scene the camera takes the side of the speaker where there is room for it. It had been against the lobby wall, showing the sofa and not Mrs. Pruitt. A hold-up in a room turns the player towards the man as it begins, because he now stands at the desk and that can be behind the player.
- **`61_beaten_man.patch`:** a man who gives up backs off a step or two with his hands up, then goes down on the floor. The stick-up man had stood 0.4 m from Teddy to the end of M1. A man running away with nobody after him no longer runs on the spot.
- **From street crowd:** 74e01d4e on `claude/crowd-74` makes `sit` a core clip. With that line and patch 55, everybody in the Corwin lobby sits.
- **Seen in the browser:** 59, 60 and the crowd line, in a debugging run that began at M1 o4 (seed 1974). 61 has not been seen yet.
- **Checked:** 848 tests, 842 pass, 0 fail; tsc clean.

## 2026-12-23: 62 and 63. A clear lens

- **`62_clear_lens.patch`:** if the scene camera is still jammed after it has turned (a pillar, an open door), it tries the other side. Somebody of the street who stands within 0.8 m of the lens is left out of that frame.
- **`63_line_of_sight.patch`:** the camera prefers a side from which nothing stands between it and the person it shows.
- **Seen in the browser:** 61 and 62 in a full run of M1 (seed 1974), played without a skipped step or a jump. 63 is being played now.
- **Checked:** 848 tests, 842 pass, 0 fail; tsc clean.
- **On the combined set** (engine b24863fa, interiors 5af3a4cc, sim 56bc8efe, narrative 12e1a61a) four tests still fail: the two debt lists, which shrink when the content is merged, and two cutscene tests that UI has been asked about.

## 2026-12-23: 64. Chairs, and a check of every indoor scene

- **`tools/gameplay/sceneCheck.ts`** stages every indoor scene of the story with the game's own code in the rooms the build really has, headless, in a few seconds. It looks for people on the wrong floor, inside furniture or each other, more than 3 m from the lead, or not visible to the scene camera. It does not see scenes out of doors, moving people or crowds, and a pass is not a picture.
- **`64_places_and_chairs.patch`** fixes what it found on our side: people stood in chairs (Lisle, Marjorie, Marcus and others), and two ladies had one seat in M19. A scene person who sits now uses the chair that is there, one who stands steps beside furniture, and nobody shares a seat. An indoor talk begins within 3 m (was 4.2).
- **Result** on engine b24863fa, interiors 5af3a4cc, narrative 12e1a61a: 121 indoor scenes with people, 109 without a fault. The other 12 are in `docs/scene_check/2026-12-23_faults.json`.
- **Checked:** 849 tests, 843 pass, 0 fail; tsc clean. **Not seen in the browser yet.**

## 2026-12-23: 65 and 66. In the frame, at the desk

- **`65_glance_game_time.patch`:** the turn towards a hold-up lasts 2.5 s of game time. On a slow machine 2.5 s of real time was half a turn.
- **`66_in_the_frame.patch`:** the scene camera only counts a side as good if the speaker is also well inside the picture. In room 1112 it had turned past Mr. Hollis. The desk telephone and "use the desk to wait" start at the desk, on the side people come to, with the marker there. A step that names another room of the same floor (the movers in the corridor) puts the marker on that room.
- **Scene check** on engine 70fa1d27, UI 4c021527 + 174513b7, interiors e0fe3e1d, narrative 3c748339, gameplay 66: 124 indoor scenes, 110 without a fault.
- **Merging with UI's `claude/ui-cutscene-triggers`** conflicts in one line of `src/main.ts` (the mission host). Keep UI's `scene:` line and my newest `stage:` line.
- **Checked:** 853 tests, 847 pass, 0 fail; tsc clean. **Not seen in the browser yet.**

## 2026-12-23: 67 and 68. Fights that can be won, and a retry in the right place

- **Seen in the built game (M2 o4b, seed 1974, UI's cutscenes in, gameplay 66):** Prentiss's two movers knocked Teddy out within 6 s of game time. Retry then left him outside the hospital on 9th Ave, and the fight on the 11th floor went on there.
- **`68_levels_and_retry.patch`:**
  - Mission fists have the same levels as the chases (easy up to M9, hard from M24). Measured headless, two movers: on easy a man standing still lasts 17 s and one who hits back wins in 9 s; on hard he lasts under 4 s, and loses even when he hits back.
  - Every step remembers where the player stood when it began, his floor included. Retry and Skip put him back there and hold him until that floor is built.
  - Whoever was beaten in the last job's fight is gone when the next job begins. M1's stick-up man was in the back of M2's cutscene.
- **`67_cornered.patch`:** a man running away who gets nowhere for 2 s with the player close by gives up. The stick-up man jogged on the spot in the corner of the lobby.
- **Checked:** 856 tests, 850 pass, 0 fail; tsc clean. **Not seen in the browser yet.**

## 2026-12-23: 69, and the scene check as a standing check

- **`69_pause.patch`:** a dialogue line's `pause` (seconds) is kept as silence after it where no voice was heard, before the next line, the mission's end or its card. Narrative uses it on M7's "That's not the gun, kid."
- **Standing check for every story set:** `node --import tsx tools/gameplay/sceneCheck.ts all out.json docs/scene_check/known.json` ends with an error if a scene that was clean has a fault.
- **Two rules corrected:** a close-up with the lead left out of the picture counts as good (the camera's shortest arm is 0.6 m), and the floor is taken from the lowest of the people, not from a bar stool.
- **Result** on engine 70fa1d27, interiors 6c7fa941, narrative bca2e07d, gameplay 68: 120 of 124 indoor scenes clean. The other four are in the Velvet Moon and wait for narrative to use interiors' new places.
- **Checked:** 856 tests, 850 pass, 0 fail; tsc clean.

## 2026-12-23: 70 and 71. In sight, and at his door

- **`70_in_sight.patch`:** a talk indoors begins once the player is within 3 m **and** the camera can show the other person. Mrs. Pruitt had spoken from behind the lobby's pillar.
- **`71_to_his_door.patch`:** somebody whose next scene is in another room of the same floor goes there, to the point nearest to where he was. Mr. Hollis had stayed on his bed while his scene was in the corridor.
- **Seen in the browser (seed 1974, gameplay 68, with crowd 8acbce5f):** M1 played with no skipped step, no jump and no fault in a step. M2 played with no skipped step: he lost to the movers once, Retry put him back on the 11th floor (68), and he won. Not yet right in the pictures: Mrs. Pruitt's first talk (70) and Mr. Hollis after the fight (71).
- **Checked:** 858 tests, 852 pass, 0 fail; tsc clean. **70 and 71 have not been seen in the browser yet.**

## 2026-12-23: 72, 73, 74. The street, the robber, the desk

- **`72_clear_sidewalk.patch`:** people of a scene in the street no longer stand in a mailbox, a newsstand, a lamp post or a wall. The street furniture is drawn but has no collider, and the placing code did not know of it. Somebody who is to lean gets a wall at his back, or stands. New file `src/engine/streetSpot.ts`; `StreetFurniture.obstacles` can include the hydrants.
- **`73_robber_on_open_floor.patch`:** the man in a hold-up always gets open floor.
  - Cause: from 18 of 399 standing spots in the Corwin's lobby, those by the pillar, the search for his place found none. The fallback then put him 1.6 m ahead, and that was inside the counter, where no blow reaches (run pl12, 362 blows).
  - Now all 399 give him a place, and the fallback turns to a side with room.
- **`74_at_the_desk.patch`:**
  - On the telephone at the desk, or waiting there, the camera takes a side with room; it had nobody to turn to.
  - The end card counts a report by a witness the story names. After Mr. Lefkowitz's call it said "Witnesses: None".
- **New tool, `tools/gameplay/outdoorCheck.ts`:** the scene check for the street, on the chunks' own meshes, with the furniture and the sim's parked cars. 135 scenes, the lead coming from four sides. With 72, 127 are clean. Seven seat somebody where there is nothing to sit on (narrative told), one has a person mostly out of the picture from one side. Known faults: `docs/scene_check/known_outdoor.json`.
- **Checked:** 72: 862 tests, 856 pass. 73: 864, 858 pass. 74: 866, 860 pass. No failures; tsc clean. **73 seen in the browser in a trial that began at step o5: he stood on open floor and was beaten in 2 blows. 72 has not been seen in the browser.**

## 2026-12-23: 75. The camera beside a wall

- **`75_camera_beside_a_wall.patch`** (`src/camera/ThirdPersonCamera.ts`):
  - Cause: the shoulder stops 5 cm short of a wall, but the probe beside the lens reaches further out. It began inside the wall, was always blocked, and the arm fell to 0.6 m with open floor behind him.
  - The probe now starts on his side of the wall.
  - Where the arm from the shoulder is under 1.8 m, the camera glides over his head or to the other shoulder if that is at least 0.4 m longer, and back again in the open. Not while aiming or looking back.
  - The turn away from something at the edge of the frame, in the first second after a placement, no longer turns the lens into a pillar (it leapt 1.67 m in a step).
- **Measured** with the new `tools/gameplay/cameraCheck.ts`, the real camera in the story's rooms, 1,836 views: jammed (arm under 1.3 m) 15.2% before, 4.2% after. The arm is 4.08 m on average, before 3.56 m. (Corrected 24 Dec: the check first built upper floors with a layout that is not the game's, and gave 14.4% and 4.1%.)
- **Checked:** 867 tests, 861 pass, 0 fail; tsc clean. **Not seen in the browser yet**: the run now playing has it.

## 2026-12-23: the bot's unwritten jumps

- `storyRun.cjs` jumped in four places without writing it down: to a mission's start, to its giver, to the mission's car, and to the subject of a photograph. The mission play chat found three of them; the fourth, the start, was in M2 of runs pl10, pl11 and pl12.
- With BOT_PLAY it now walks. A walk that fails is written as JUMPED and counts against the verdict, a jump at the start too. A clock set by the bot is written down as well.

## 2026-12-23: 76. Every fight on open floor

- **`76_open_floor_for_every_fight.patch`:**
  - Whoever starts within 8 m of the player in a story fight starts on floor the player can walk to, clear of walls, furniture, the player and each other. A place that is not is changed for the nearest that is.
  - They face the player and know he is there. M2's movers stood with their backs to him and never came for a player who stood still.
  - The net: an opponent who takes nothing from the player's blows for 20 s, or has been after him with his fists for 20 s without getting anywhere, is set on open floor, out of sight where there is any (notice `fighterFreed`).
- **Measured** with the new `tools/gameplay/fightCheck.ts` (every indoor fight of the story, from up to 400 spots, looking four ways). Starts with an opponent inside a wall or furniture, before and after: M2 51.8% and 1.4%, M14 50.0% and 0, M21 13.7% and 0, M24 30.1% and 0, M28 24.3% and 1.9%, M29 28.7% and 2.2%, M32 10.1% and at most 0.5%. Left: in 2.5% of M2's starts a mover is where the player cannot walk to. (Corrected 24 Dec: the check first built upper floors with a layout that is not the game's, and showed less left over than there is: M2 0.3%, M28 and M29 0.) It does not cover fights that begin in the street, or arrests.
- **Checked:** 869 tests, 863 pass, 0 fail; tsc clean. **Not seen in the browser yet**: the run now playing has it.

## 2026-12-23: 77. Retry goes back to the step

- **`77_retry_the_step.patch`:** the whole gameplay state is saved as each step begins (0.05 ms, 4 KB), and Retry goes back to that. Money, pockets, rounds in the gun and health come back as they were then, after a knockout and after an arrest. It went back to the start of the job, though the place was the step's.
  - Nobody starts again on his last legs: at least 60% of his health.
  - A step first reached after a retry now has a place and a save of its own. It had neither, and a second Retry left him at the hospital.
  - Skip starts from the save of the step that was failed.
- **Not checked:** the companions of a step after a Retry.
- **Checked:** 872 tests, 866 pass, 0 fail; tsc clean. **Not seen in the browser.**

## 2026-12-24: 78. The robber in full view

- **`78_robber_in_full_view.patch`:** the man of a hold-up gets a place where the camera can show all of him, before one nearer the desk. He stood half behind the Corwin's pillar. Measured in the lobby from 174 spots: hidden in 36.8% of starts before, 2.3% after.
- The camera waits 0.4 s, not 2 s, after the player's last touch before it frames him at the desk's wait, which is over in two seconds.
- **Checked:** 874 tests, 868 pass, 0 fail; tsc clean. **Not seen in the browser yet**: run pl16, now playing, has it.

## 2026-12-24: 79. Fights in turns

- **`79_fights_in_turns.patch`:**
  - After one man of a story fight has swung, the others wait (easy 1.4 s, normal 0.9 s, hard 0.6 s; longer the more they are). Pauses are longer and damage is lower at each level than before.
  - In a story fight no blow lands on somebody of the scene who is not in it, except on the one the job says to protect. The movers' swings at Teddy had killed Mr. Hollis ("Walter is dead").
- **Measured** with the new `tools/gameplay/fightTable.ts`, 40 fights each, on an open floor. Fights won against two of Prentiss's movers:

| Level | Slow (3 s to react, one blow a second) | Punches twice a second | Blocks and answers |
|---|---|---|---|
| easy (M1 to M9) | 98% | 100% | 100% |
| normal | 18% | 100% | 98% |
| hard (from M24) | 0% | 75% | 65% |

- Two carrier men with pipes, as in M4, at easy: 55%, 100%, 90%. Four men at normal or hard are still mostly lost with bare fists.
- **Checked:** 876 tests, 870 pass, 0 fail; tsc clean. **Not seen in the browser yet**: run pl16, now playing, has it.

## 2026-12-24: 80. Retry gives back the hour

- **`80_retry_the_hour.patch`:** Retry and Skip set the clock and the date to when that step began. After the hospital's six hours, M2's "wait for 11 p.m." had begun at four in the morning (run pl15).
- **Checked:** 876 tests, 870 pass, 0 fail; tsc clean. **Not seen in the browser.**

## 2026-12-24: 81. A job's car is the lead's

- **`81_jobs_car.patch`:** the car placed for a job belongs to whoever leads, with the keys in, and to nobody when the job is over. Getting into Delroy's cab was a theft, and M3 went on with the police after the player. Found and fixed by the mission play session (32816657); one line added here: if the lead has changed by the time he gets in (M22), the keys are the new lead's.
- **Checked:** 877 tests, 871 pass, 0 fail; tsc clean. The added line is only type-checked: no test covers it, and it has not been seen in the browser.

## 2026-12-24: the checks now build the real floors

- `fightCheck.ts`, `cameraCheck.ts` and the new `shellCheck.ts` built interiors without the building's outline, so upper floors had a layout that does not exist in play (room 1112 stood 20 m off). They now take it from `ringOf.ts`. The figures under 75 and 76 are measured again and corrected. `sceneCheck.ts` was already right.
- `shellCheck.ts` looks for a building's own walls standing inside the 35 story rooms: 8 rooms without interiors' wall cuts, none with them.

## 2026-12-24: 82. The men of a fight are solid

- **`82_men_are_solid.patch`:** the player cannot walk into a man of a fight who is on his feet. He stops 0.7 m from his middle or slides round him; someone already inside is eased apart. Walls still come first. Men who are down, crawling, held, or on the player's side do not block. Seen in run pl17, picture 026: the robber's back came out of Teddy's shirt.
- It covers the men of fights only, not passers-by or the people of a scene.
- **Checked:** 880 tests, 874 pass, 0 fail; tsc clean. **Not seen in the browser yet.**

## 2026-12-24: 83. A tail ends in sight

- **`83_tail_in_sight.patch`:** following somebody is over when he has stood still for 1.5 s where he was going and the player sees him, or is within 12 m. It ended 14 m short, with him still walking, and also round a corner. It cannot hang: 12 s at the place counts as stopped, 25 s as seen.
- **Checked:** 881 tests, 875 pass, 0 fail; tsc clean. **Not seen in the browser.**

## 2026-12-24: 84. One of him

- **`84_one_of_him.patch`:** in a tail the man to follow was spawned twice, ahead of the player and at his shoulder as his companion. This concerns the tails of a person on foot: M4, M5, M9, M12, M26 and several side jobs. A test fails without the fix.
- After a Retry on the spot, the companion who was let go no longer walks away beside the new one. That line is type-checked only.
- **Checked:** 882 tests, 876 pass, 0 fail; tsc clean. **Not seen in the browser.**

## 2026-12-24: 85. On the telephone, out of the elevator, level walls

- **`85_phone_elevator_level.patch`**, most of it from oversight's list for M1 and M2:
  - A scene on a fixed telephone ("Answer the desk phone"): he steps up to the set with the receiver at his ear, and the camera stands beside him about two metres off. Uses characters' `phone` act and handset, and interiors' `payphone` markers.
  - Set down by an elevator, the camera looks where there is room to show him.
  - In close quarters the camera tilts down 7° at most, not 20°. Jammed views stay the same: 4.3% of 1,836, before 4.2%.
  - With a man on him the context button offers no telephone, counter or stranger. A street booth is no longer offered on the floors above it.
  - Nobody chats from behind a counter during a wait: the clerk's "Room's nine dollars" stood on the screen with a gun on Teddy.
  - One or two people knocked over in passing are no crime; three in 30 s are reckless, six an assault. It was reckless from the first and assault from the third, and the story bot had the police after it for running down the sidewalk.
- **Checked:** 886 tests, 880 pass, 0 fail; tsc clean. **Not seen in the browser.**

## 2026-12-24: 86. A giver on his own floor

- **`86_giver_on_his_floor.patch`:** somebody who gives a job is offered to talk to only on his floor. "Talk" for Mr. Feld on the ninth stood in the diner below (seen in run pl19).
- **Checked:** 887 tests, 881 pass, 0 fail; tsc clean. **Not seen in the browser.**

## 2026-12-24: 87. The tackle is seen

- **`87_tackle_seen.patch`:** a tackle was rules only: the man fell where he was, and the player's body did nothing. Now the player runs up to his back, the man falls when he is touched (0.2 to 0.4 s later), and the player stumbles two steps and stops at his feet. The stick has no say meanwhile, walls do. A miss is the same run with a stumble at the end.
- Needs characters' `shove_run` (1b12efdfb). Without it the run is there and the hands are not.
- New notice `tackleLanded`; a mission's "bring him down" counts from there.
- **Checked:** 888 tests, 882 pass, 0 fail; tsc clean. **Not seen in the browser.**
