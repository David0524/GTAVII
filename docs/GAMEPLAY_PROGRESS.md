# GAMEPLAY_PROGRESS: combat, damage, police, items, economy

This is the source of truth for the gameplay stream: branch `claude/gameplay-74`, brief
`docs/briefs/GAMEPLAY_BRIEF.md`. The oversight session also assigned `CORE_SYSTEMS.md`,
`ECONOMY.md`, `FEATURE_AUDIT.md` (gameplay lines), `HOMES_AND_CARS.md` and `TIME.md`, all copied
into `docs/briefs/`. Read this first each session and update it last.

## How to run
| What | Command |
|---|---|
| Headless suite (104 tests, about 60 s) | `npx tsx --test src/gameplay/tests/*.test.ts` |
| CPU bench (writes `shots/gameplay/bench.json`) | `npx tsx tools/gameplay/bench.ts` |
| Test scene | `npm run dev`, then `/?gameplay=1` (`&station=lot\|yard\|block\|shop`, `&lead=teddy\|delphine\|nick`, `&touch=1`, `&overlays=0`) |
| Recorded frames | `npm run build && npx tsx tools/gameplay/record.ts [--only a,b] [--skip c]` → `shots/gameplay/*.png` plus `frames.json` (a note and the live game state per frame) |

`ENGINE_REQUESTS.md` lists the engine requests (12 so far, including relays to sim, characters,
vehicles and audio).

## Architecture
`src/gameplay/` is a **headless core** (no three.js or DOM; deterministic with a seeded `Rng`)
plus a thin test scene.

| Module | What |
|---|---|
| `index.ts` | `Gameplay`: the brief's contract plus the additions in ENGINE_REQUESTS 1. It wires every system, translates events into crimes, batches shots per frame, and does save/load. |
| `health/Health.ts` | Six injury regions, bleeding (clotting, treatment), partial regeneration, a vest, fire, a max-HP penalty, and fall, vehicle and occupant damage curves |
| `combat/weapons.ts`, `ballistics.ts` | Guns (magazine, full or per-round interruptible reload, recoil, bloom, spread). Batched hitscan against capsule hitboxes and the world, with material penetration (car doors yes, brick no), tyres and near-miss suppression. |
| `combat/melee.ts` | Windup, active and recovery phases; light, heavy, kick and grapple (shove, knee, throw); block, parry (with a ×2 counter) and dodge i-frames; poise, stagger and knockdown; environmental slams. NPC telegraphs are 1.2× + 0.22 s, so a phone player can react. |
| `combat/cover.ts`, `aim.ts`, `ai.ts` | Cover points from objects; touch lock-on, pad soft-lock and mouse friction; enemy AI. The AI does utility decisions at 4 Hz and runs on attack tokens (2, +1 per 4 enemies, capped at 4): cover, peek, suppress (including pinning a hidden target), flank, advance, charge, retreat, surrender, flee. It has morale, barks, and aim error that tightens with tracking. |
| `police/witnesses.ts` | Perception: sight cone, LOS and light; hearing by noise × canyon. Witnesses go shock → flee or report → run to a call box, payphone or patrol car → call → file. They can be intimidated or paid, a broken call box reroutes them, and children are never used. |
| `police/description.ts` | Witness memory with per-field confidence, merging, matching, and radio phrasing |
| `police/police.ts` | Per-precinct reports, heat and tiers, decay, the pad (payoffs), and dispatch: foot, radio car, sector cars, plainclothes, roadblocks, helicopter. Units have beat posts, hearing, sight cones and recognition. A unit goes stop → encounter → pursuit → lost → search, and arrests. Bribes have three outcomes: accepted, refused or insulted. Also: officer-down (citywide, unbribable, slow), radio relay delay, foot cops who tire, priors, chase `phase()` and `elapse()`. |
| `items/*` | `inventory.ts`: money in cents, savings, stash, gun states, skills, stamina. Also `shop.ts` (invariant-safe), `wardrobe.ts`, `phone.ts` (payphones, ringing, answering service), `guns.ts` (tiers, condition, jams, concealment) and `registry.ts`. |
| `props/props.ts` | Breakable furniture with stages: a hydrant geyser, papers, glass, coins, call boxes and booths that stop working. Props reset after 10 min when unseen. |
| `police/pursuit.ts` | Pursuit roles across the units chasing one suspect: **tail**, the car with eyes on them; **box**, the second car, only when the suspect is slowed below 4.5 m/s; **cutoff**, the rest, one per intersection ahead of or beside the projected route, never behind. Intersections are real lane-graph junctions (the sim's `nearestIntersections`, more than 60 m out), with roadblocks placed 15 m out on the junction arm that faces the suspect (the sim parks the car broadside on the nearest lane); **foot**; and **search**, spread along the projected route once contact is lost. The facade builds `PoliceMirror` in `bindSim` and feeds it the player's smoothed velocity, so the sim drives these as `pursue` / `boxIn` / urgent `goto` / `search` goals. These are 1974 tactics: no spike strips, no PIT. |
| `arcade/*` | The Deuce arcade (FEATURE_AUDIT "Arcade games"), original machines with no real titles or tables. **Night Owl** is a 1974 electro-mechanical pinball: fixed-step 1/480 s physics, two flippers with surface velocity, three pop bumpers, slingshots that kick only from their rubber face, O-W-L rollovers that light the pops, a drop-target bank for the bonus multiplier, outlanes and inlanes, a tilt (3 nudges in 4 s), and a replay at 60,000. **Dead-Eye Gallery** is an EM rifle gallery: three chain belts, ducks/rabbits/owl, a gold bell for +10 s, 45 s or 30 shots. `Arcade` handles 1974 coins (25¢ pinball, 10¢ gallery), replay credits left on the machine, and a five-line high-score card per machine; it's saved. The scene draws the cabinets as a canvas overlay (`scene/ArcadeOverlay.ts`; F9/F10). Touch: screen halves flip, pull the plunger, swipe to nudge; drag to aim, lift to fire. |
| subway in a chase (`Gameplay.enterSubway` / `rideSubwayTo`, sim's subway layer) | **Seen going underground** (a unit in pursuit or spotting): the radio names the station and line, and free cars race the train to the next two stops each way. A car goes only if its siren-driving ETA beats the train: the sim's `nextTrains` wait, plus a 25 s dwell, plus `trainTravel`, falling back to 95 s a stop. Stops follow the sim's per-line `order`, not z. A complex (Herald Square, Times Square) is staked once, and each car watches the entrance it reaches first. The report gets the chaser's own description. While those cars watch (10 minutes), the report doesn't cool underground. Staked cars park across from the exit, facing the stairs, and stop a suspect who comes up there. **Unseen**, or past the window, the subway stays the escape it was: 3× cooling, and the chasers lose you. A ride now ages the reports without the sleep/wait reset that sent every unit home. Test: `police.test.ts`. |
| parking (sim's `parkingRule`) | When the sim's parking layer is present, the kerb's legality is the sim's: alternate side, hydrants, hours. `exitCar()` registers an owned car left at the kerb (`registerParkedCar`), and `parkingRuleAt(x, z)` gives the UI the rule. The sim's `ticketIssued` (`carId`, with `fine` minor $15 or major $25) and `vehicleTowed` feed gameplay's `Ownership`, which keeps the money side: the fines owed, the boot at three unpaid, the pound ($40 plus $5 a day) and garages. Gameplay's own alternate-side ticketing turns off, so nothing is ticketed twice. Test: `simAdapter.test.ts`. |
| `police/bodies.ts` | **Bodies.** A body left lying gets found and called in as a homicide with no description, unless a witness already reported the killing. Time to discovery: 45 s on a full sidewalk up to 25 min in an empty spot, ×2 at night, ×1.6 indoors. You can carry one (both hands, so the movement rules apply: no gun, no climbing, no car); anyone who sees that reports `body_seen` (severity 3.6). You can put it down somewhere quiet (the clock restarts there; a hiding-spot marker means passers-by never find it), or put it in a trunk (one per car). A trunk body is found when the car is towed or `searchTrunk`ed, and that report carries the car and plate, with the registered owner as the suspect. The context button shows Carry, Put down and Into the trunk. Saved. Test: `bodies.test.ts`. |
| `cars/theft.ts` | Car records: entry methods, owner reports with plate/colour/class, hot cars, plate swaps, respray, trunks |
| `cars/ownership.ts` | Buying cars: a weekly lot and classifieds with hidden condition, inspection, haggling. Also titles, selling, lending, alternate-side tickets, the boot, the pound, garages. |
| `props/fire.ts` | Firebombs, car and prop fires, spread by exposure, burning, arson as a crime, fire engines |
| `meta/stats.ts`, `meta/travel.ts` | Stats and completion feed for the UI chat; cab meter (1973 rates) and the subway (token or jump, breaking contact) |
| `economy/*` | Free-roam money (ECONOMY.md), built by a Sonnet helper against my contracts and reviewed by me: jobs (cab, garment rush, locksmith, photos, bail skips, tow), crime (registers, safes, burglary, pickpocketing, collections, hijacks, the chop list), fences with saturation, gambling (the number, OTB, cards, pool, fights), property with weekly trouble, Nick's loans, and a deterministic 20-hour simulation (`economy_sim.test.ts` → `shots/gameplay/economy_curve.json`) |
| `data/narrativeAdapter.ts` | Narrative's systems content → gameplay schema (dollars → cents, tiers, `precinct.*`, street-range precinct areas), tested on a snapshot |
| `outcomes.ts` | Hospital (capped bill, the attendants' cut, half the loose ammo, a max-HP penalty) and custody (the clerk takes illicit items and 20% of cash; desk, lawyer, bail by another lead, or a night in holding; records and retrieval) |
| `time.ts` | Sleep and wait rules, rest quality (heatwave without AC), world advance (reports cool, restocks, autosave) |
| `player/stamina.ts`, `skills.ts` | Heat-aware stamina with an exhaustion gate, fitness and an unlimited toggle; six skills that grow with use and have diminishing returns |
| `save.ts` | v4 with migrations from v1 (the engine's draft shape, in dollars) through v4; fixtures in `tests/fixtures/` |
| `data/schema.ts`, `defaults.ts` | Content schema plus validator; placeholder content until narrative's files merge (`docs/GAMEPLAY_CONTENT_SCHEMA.md`) |
| `scene/*` | The `?gameplay=1` test scene: Rapier world query, stand-in visuals and FX, HUD and touch layer, debug overlays and radar, director (`window.__GP`) |
| `testing/StandInSim.ts` | Stand-in pedestrians implementing the sim binding, until the sim's behaviour API merges |

## Done (against the brief's "Done means")
- **Headless suite (66 tests)** covering:
  - damage, injury and regeneration maths (`health.test.ts`);
  - the witness → call box → report → response → decay → bribe → clear path (`police.test.ts`,
    `officer.test.ts`);
  - inventory and money through save and load, with v1/v2 migration fixtures
    (`economy.test.ts`);
  - shop buy/sell invariants, fuzzed over 25 seeds × 300 transactions plus a profit-loop check
    on every stocked item;
  - beyond the brief: combat, AI, melee, CORE_SYSTEMS rules, cars, time, and touch-only play.
- **Beyond the brief (oversight docs):**
  - stealth: sneak, footstep noise, suspicion, takedowns;
  - fire;
  - car theft, hot cars and ownership;
  - drive-by arcs;
  - lead abilities: Payroll, Evidence, Disappear, Old Beat;
  - time: sleep, wait, world advance;
  - fast travel; drinking, the barber, the boxing gym;
  - stats and completion;
  - the narrative content adapter.
- **Recorded test-scene frames** in `shots/gameplay/` (SwiftShader, software rendering):
  shootout behind cover, peek-fire, blind fire, morale breaking, melee closing, exchange and
  grapple-shove, a witness running to the call box, a witness on the call box, the report and
  radio line, the patrol response, being stopped, a bribe refused, a bribe accepted, a
  description broken by a change of clothes, a hydrant geyser, and the touch lock-on layout.
  Notes and the live game state per frame are in `frames.json`.
- **Touch-only playthrough notes:** below, backed by `tests/touch.test.ts`, where the camera
  points at the sky the whole time.
- **Honest critique:** below.

## Touch-only playthrough notes
Every combat action has a large button. None needs a precise drag on the look area (the look area
only moves the camera).

| Action | Touch | Why no precise aim is needed |
|---|---|---|
| Lock a target | AIM | Locks the best visible threat in a 160° cone around where the camera faces (pitch ignored), else the best anywhere in range |
| Switch target | ◀ ▶ | Cycles by screen side |
| Pick a limb | HEAD / BODY / LEGS (shown while locked) | Assisted fire goes at the chosen point; spread and lead skill still apply |
| Shoot | hold FIRE | Assisted fire at the locked limb; auto-reload when empty |
| Cover / peek / blind fire | COVER; AIM to peek; hold BLIND | Cover snaps to the nearest point in the stick direction |
| Reload / clear a jam | RELOAD (and one tap on a jam) | — |
| Melee light / heavy | tap / hold FIRE with a melee weapon or fists | Melee auto-faces the nearest opponent in the arc |
| Block / parry / dodge | hold GUARD / press GUARD on the telegraph / tap GUARD | NPC windups are ≥ 0.37 s, so there's time to react |
| Grab, shove, knee | GRAB; stick + GRAB shoves | A shove into a wall, car or booth slams |
| Lean on a witness | THREAT | Within 7 m |
| Interact (shop, payphone, closet) | USE | — |

The headless proof (`touch.test.ts`):
- a three-man gunfight won from cover with lock-on and hold-FIRE only;
- target cycling across all three targets and a limb pick;
- a melee hit, a dodge and a block driven by buttons.

The camera direction is set straight up for all of it.

### Sim services (sim claude/nice-sagan-2jh4m2): responders and the real cab
- **Responders.**
  - A fire's `engines` call becomes `sim.dispatch('fire', x, z)`.
  - A filed report with someone hurt (shooting, homicide, assault with a weapon, officer down or assaulted, hit-and-run) becomes `sim.dispatch('ambulance', x, z)` at the crime. That's one ambulance per 80 m scene, and only after someone has called it in.
  - The sim's `dispatched`, `responderArrived` and `responderLeft` events are forwarded as `notice`.
- **Cab.**
  - `hailCab()` calls the sim's `callCab` and waits for `cabReady` (the UI walks the player to `cab.kerb`).
  - `boardCab(x, z)` starts the meter and sets the vehicle context to `cab:<id>`.
  - On `cabRideArrived`, the fare plus tip for the distance driven is paid. With fare only, the player gets no tip; with nothing, it's a `fare_evasion` crime.
  - `leaveCabNow()` gets out early and pays for the distance so far.
  - Events: `cab {kind: called | ready | boarded | turn | arrived | gaveUp}`. `turn` carries the sim's `cabTurnAhead`, for "Call Your Turns".
  - `cabTo()` (pay, then skip time) stays as the fast-travel fallback.
- **Tests:** `simAdapter.test.ts`.

### UI contract for TOUCH_CONTROLS.md (the UI chat owns the layout; gameplay owns these)
| Need | Query / command | Event |
|---|---|---|
| Tap an enemy to lock | `lockables()` → `{id, chest, head, legs, threat}[]` (world points; UI projects and hit-tests), then `lockTarget(id)` | — |
| Swipe to switch target | `swipeLock(+1 \| -1)` (= `cycleLock`) | — |
| Soft aim assist strength | `setAssist('off'\|'low'\|'standard'\|'strong')` | — |
| Gyro aim | `setContext({ gyro: true })` forces assist off; `setAssist` can't turn it back on while gyro is on | — |
| Fire mode | `setContext({ fireMode: 'auto' \| 'tap' \| 'button' })`. With `auto` (the touch default), a gun out and a visible locked target, it fires by itself. With `tap` or `button`, the UI calls `setFiring` | `shot` |
| One context button | `contextAction()` → `{kind, label, target?}` or null; `doContextAction(moveDir?)` performs it. Priority: surrender/payOff (cop encounter) > exit vehicle > pick up gun > takedown > answer phone > enter vehicle (keys/carjack/slim jim) > payphone > open hydrant > leave/take cover | `context` (fires only when it changes, checked 4×/s; `{kind:null}` when nothing applies) |

| UiHost.touch helpers (UI 425f04e) | `touchMode()` returns 'drive' in a vehicle, and 'combat' with a weapon drawn, when shot at or hit in the last 6 s, or with a hostile in sight within 35 m; otherwise 'foot'. Also: `armed()`, `weaponList()` (wheel), `swapWeapon(±1)`, `drawWeapon()` (toggle, remembers the last gun), `coverLabel()` → Cover/Leave/Roll, `coverOrRoll(moveDir)` | — |

Context labels are kept short enough for a button (≤ 14 chars): Pay off, Hands up, Pick up .38, Takedown, Answer, Get in, Carjack, Steal car, Phone 10¢, Open hydrant, Go in, Knock, Locked, Talk, Cover.

**Talk** and **door** are covered through bindings, ENGINE_REQUESTS 15.
- `bindTalk`: the engine's mission runtime gives named characters, who rank right after the car and phone actions.
- `bindDoors`: Interiors' `doorsForChunk`. An unlocked door gives Go in; a locked one gives Knock during its hours and Locked outside them. Doors rank above cover.
- Fallback: an ordinary sim ped within 2 m gives "Say something" (a bark), ranked last.

Tests: `touch.test.ts` (11 cases; the camera aims at the sky in all of them).

### Movement rules (MOVEMENT.md; `player/movement.ts`, `movement.test.ts`)
The engine detects traversal and moves the body, and characters animate it. Gameplay decides what's allowed, what it costs and what it does to you. The engine calls `g.canMove(action)` before it commits, `g.traversed(action, metres)` after (to pay the stamina), `g.landed(height, rolled)` on landing, and `g.locomotion()` every frame for its multipliers.

**Heights (m).** Up to 0.40 is autostep, no action: granite kerbs (0.15–0.25) and stoop steps. 0.5–1.2 is a vault, taken at speed. 1.2–2.2 is a climb, with a hand plant. Up to 3.6 is a chain-link fence.

**Stamina (points; a fit lead has 60–100).**
- Sprint drains 11/s (more in the heat).
- Each action costs:

  | Action | Cost |
  |---|---|
  | Vault | 6 |
  | Climb | 14 |
  | Fence | 18 |
  | Ladder or fire-escape stairs | 1.6 per metre |
  | Pull down a drop ladder | 4 |
  | Roof jump | 12 |
  | Turnstile vault | 5 |
  | Shoulder barge | 10 |
  | Dodge roll | 5 |
- A hang-drop and a crouch are free.
- An action you can't pay for is refused ("out of breath"); you can always let go of a ledge.

**What's allowed when** (the `reason` greys the UI button):

| State | Can't |
|---|---|
| Carrying a body (both hands) | sprint, vault, climb, fence, ladders, roof jumps, aim/fire, melee, roll, cover, barge, get in a car ("put it in the trunk") |
| Carrying a crate | vault, climb, ladders, aim/fire, melee (it can be set down behind cover) |
| Carrying a bag | roof jumps ("not with the bag"); everything else is fine, and the bag goes over a fence first |
| Broken leg (wear ≥ 1) | sprint, vault, climb, fence, roof jump, turnstile vault (ladders are arms) |
| Limp > 0.3 | roof jumps |
| Crippled arm | climb, fence, ladders |
| Tipsy (intox 0.3) | roof jumps |
| Drunk (0.6) | vault, fence |
| Legless (0.85) | sprint, climb, ladders |
| Hands up | everything but crouch and let go |
| Cuffed | everything but crouch |
| In cover | sprint |
| In a car | everything but aim/fire (drive-by) |

**Locomotion layers.** Speed multiplier:
- limp: 1 − 0.45 × limp;
- carrying: body 0.55, crate 0.75, bag 0.95;
- drink: up to −30% at legless;
- bleeding: 0.92.

Drink also brings sway of 1.5–7.5°, wider turns (up to −35%), longer stops (up to +80%), and a stumble chance per kerb or stair taken at a sprint (up to 60%, from drink, a limp or low breath). The gait layer for characters is normal, limp, drunk, carry_heavy or tired.

**Combat movement** (multiples of run speed):
- strafe while aiming 0.42;
- jog with a pistol, still firing, 0.62;
- cover shuffle 0.32;
- cover-to-cover dash 1.0;
- crouch walk 0.45;
- blind-fire spread ×2.6;
- sprinting drops aim, and there's no firing at a sprint.

**Cover by object** (existing, `cover.ts`): parked cars are low cover, and the engine block stops rounds. Stoop walls are low (masonry), mailboxes and trash cans low, newsstands and phone booths high (thin, penetrable). A kerb is only partial cover (0.3) when you're crouched or down, and AI never picks it.

**Landing** (`landed`):
- free below about 2.9 m;
- a timed roll halves the damage up to 6 m;
- fall damage goes to a leg: unrolled, a limp from about 4.4 m and a broken leg from about 6 m;
- ragdoll from 6 m;
- about 14 m (five storeys) is fatal.

**Doors** (`bargeDoor`): chance per attempt (scaled 0.6–1.4× by strength):

| Door | Chance |
|---|---|
| Interior | 0.6 |
| Apartment (deadbolt and chain) | 0.25 |
| Shop back door | 0.15 |
| Police lock (brace bar), steel | never |

An arm injury cuts the chance to 0.6×, drink to 0.8×. Each attempt takes 1.3 s. Somebody else's door is vandalism, heard at 18–30 m.

**Turnstile** (`vaultTurnstile`): fare evasion, noise 10 m. It's a crime only if seen: the clerk watches their own turnstiles (witness chance 0.9 within 15 m), and a transit cop makes it an immediate stop.

### The tackle (a foot-chase finisher; narrative's `finish: "tackle"`)
- **API:**
  - The mission runtime calls `setChaseTarget(id, {catchDistanceM, lawful})` and `clearChaseTarget(id)`.
  - Within reach of the quarry, the context button shows **Tackle** (top priority after a cop encounter); `tackle()` also works directly.
  - Events: `tackle {target, hit, quarry, chance}` and `notice {kind: 'caught'}`.
- **Values:**
  - Reach 2.4 m in a 60° cone; on touch, auto-align gives 2.9 m and a 120° cone.
  - Costs 12 stamina, hit or miss.
  - Hit chance: 85% at a run (≥ 3 m/s), 45% walking. Minus 25% if the quarry is pulling away (its speed is measured frame to frame, smoothed over 0.3 s; `measuredSpeed(id)`); ±12% for strength; reduced by a limp, drink or exhaustion.
  - Non-lethal: 5 hp, never below 1. The quarry is down 4 s (pinned 3 s). A caught chase quarry stays down for the mission to resolve; anyone else gets up and runs.
  - A miss sprawls you for 0.9 s.
- **Heat:** a lawful quarry (a purse snatcher, a bail skip) is a citizen's arrest, no crime. A bystander is assault; a cop is assault on an officer.
- **Allowed:** not while carrying anything, not with a broken leg, not legless, not in cover.
- **Restrain (the follow-up, for skip_board):**
  - After a tackle, the context button reads **Restrain** within 2 m. It works on a downed chase quarry only, never a bystander.
  - The quarry gets up with hands bound (`surrender`) and walks a pace behind you at up to 2.2 m/s.
  - Near a car, the button reads **In the car** (`loadQuarry`), and the quarry rides with it.
  - Events: `notice {kind: 'restrained' | 'quarryLoaded'}`.
- **Breaking free:**
  - A quarry on foot tries to bolt at about 1.2% a second, scaled by bravery. That's 4× when the escort lags (more than 4 m) and 3× with a gun out or a fight on.
  - The one button becomes **Hold on!**: 4 presses within 1.5 s, the same on touch (a single mashed button, as narrative asked).
  - If you fail, they're loose and running, and a chase target again, so the tackle is back on the button.
  - Events: `notice {kind: 'breakFree' | 'heldOn' | 'brokeFree'}`. A quarry set with `noBolt` (a story walk) never tries.
- **Test:** `movement.test.ts`.

#### vs GTA V / VI / RDR2 (reference-games rule, 2026-11-27)
- **What the references do:**
  - GTA V ends foot chases with a melee press or a tackle when close, with a ragdoll tumble.
  - RDR2 has a dedicated tackle at a sprint and a hogtie or "subdue" follow-up, with a miss stumble, and it's lawful against bounties.
  - GTA VI is expected to keep both.
- **Where we match:** one press at reach ends the chase non-lethally. A miss has a cost (stumble and stamina). Touch gets auto-align. The legality is contextual: a lawful quarry is no crime, a bystander is assault, a cop is assault on an officer, decided by our witness system rather than a meter.
- **Where we fall short:**
  - Restrain, escort and breaking free are in. A bolting prisoner is a short mash rather than RDR2's full struggle-and-chase scene; the chase that follows is ours.
  - The dive and ragdoll are characters' and the engine's work and not built yet.
- **Plan:**
  - Tune the bolt rate in a touch playtest. Characters build the struggle animation from the `breakFree` events.
  - Characters own the dive, the tumble and the stumble animations (events above).

### Sidewalk bumps (sim's `pedBumped`)
- **Brush:** nothing.
- **Angry pedestrian:** shoves back 35% of the time, a 0.5 s stumble for the player (`notice {kind: 'shovedBack'}`).
- **Knockdown:** `reckless` (severity 0.6, a crime only if seen). The third knockdown inside 30 s is `assault`.
- **Ownership:** the sim plays the reactions and the get-up.
- **Brawlers** (sim's `releasePed` hand-off):
  - An angry pedestrian who shoves back twice inside 60 s squares up. So does a robbed vendor with nerve when you're unarmed: hot dog 50%, newsstand 35%, pretzel and fruit 30%, coffee 25%; peddlers and the monte crew run.
  - Gameplay takes the ped over as a 55 hp fist fighter and drives it each frame (`moveReleasedPed`).
  - The brawl ends when someone's down, the brawler runs or gives up, the player walks off (25 m), or after 30 s. Then the ped goes back to the sim (`reclaimPed`), and a vendor returns to their cart.
  - They started it, so fighting back isn't a crime.
- **Test:** `simAdapter.test.ts`.

#### vs GTA V / VI / RDR2
- **References:** GTA V's shoulder-barge sends pedestrians stumbling and swearing, and repeated shoving starts fights. RDR2's jostling is weightier, NPCs remember you, and it can escalate to a brawl or a report.
- **Where we match:** graded contact (brush, stumble, knockdown) with angry pushback, and heat only through witnesses, rising with repetition.
- **Where we fall short:** escalation to a fist fight is in (shoved twice), but there's no longer memory: a ped forgets you after 60 s, and bystanders don't join in, as they can in GTA V.
- **Plan:** a friend joining a brawl (a second release from the same group), and a per-block grudge that lasts the game day.

### Street vendors (STREET_VENDORS.md, user decision 2026-11-27; `economy/vendors.ts`, `vendors.test.ts`)
Sim places and plays the vendors; gameplay owns the interaction. Adults only, invented brands, 1974 prices.

- **Menus and prices are narrative's** (`content/vendors.json`, the single source; gameplay keeps no price list). `loadVendorContent(json)`, or the constructor's `content.vendors`, or the scene with `?content=narrative`. Gameplay owns only what a good does, keyed by `<vendor type>.<item slug>` (`EFFECTS` in `economy/vendors.ts`). `vendors.test.ts` asserts every effects row resolves to a vendors.json entry, and the reverse.
- **Effects** (examples, at narrative's prices):
  - frank 35¢: +6 hp;
  - knish 40¢: +8 hp;
  - small ice 25¢ / large ice 40¢: +12 / +18 stamina, and they cool you (sprint drains as at 80°F for a while on a heatwave day);
  - coffee 20¢: +12 stamina, sobers 0.08; tea: +8 stamina, sobers 0.04;
  - fruit: a little of both.
- **Carried goods:** flowers, the two evening papers and cigarettes; from the peddler, an umbrella (only sold in the rain), sunglasses, the "gold" watch (a mission prop), an 8-track and a pennant.
- **Shoeshine:** the file's 50¢ plus a 25¢ tip; shined shoes for the day (a grooming touch).
- **Robbing a cart:** small change for real heat. A full till is $6–$80 by kind (a hot-dog cart $18), refilling over 6 game hours. It's theft, or `assault_weapon` with a gun out; the vendor flees or cowers.
- **Carts knocked over:** at 3 m/s or more, by the player, a car or a chase. The cart spills (`notice cartOverturned` lists the goods) and is closed for 2 game hours. The player on foot commits vandalism; in a car, reckless.
- **Three-card monte** ("Find the lady"): $2–$20 a hand, and rigged, because the dealer palms the queen on a real bet. Catch the tell, the bent corner of the queen visible for 0.21–0.49 s during the 4 s deal (wider with stealth skill, narrower drunk), and you follow it to an even-money win. After two wins the dealer folds the box.
- **Context button:** "Buy" (the UI gets `notice vendorMenu`), "Shine 50¢" or "Find the lady".
- **Regulars and the sidewalk wire** (narrative's side.vendor_tipsters):
  - Three purchases at a cart make you a regular there; narrative's `flag.sidewalk_wire` makes you one everywhere. `vendorMenu().regular` offers the question.
  - `vendorTip(id)` gives the street's view within 600 m, once per vendor per game hour: beat posts, search cars, roadblocks and subway stakeouts as map hints `{at, kind, text}`.
  - If a report matches how you look, the vendor warns you instead: "They're asking about a man in a white shirt… Sounds a lot like you."
  - Spoken through narrative's barks: a `bark {id, bark, context, vars, at}` event with `barks.vendor_tip_warning {description}`, `barks.vendor_tip_cops` (context = hint kind, `{where}` = the nearest hint's corner) or `barks.vendor_tip_quiet`. Hints are sorted nearest first; the rest stay map hints. `line` is a plain-text fallback.
  - Tips, not money. Saved.
- **Greet / antagonize (the player's side of sim's greetings):**
  - On foot, unarmed, beside a passer-by (2.5 m): the context button reads **Say hello**; its `alt` is **Mouth off** (`doAltContextAction()`: hold on touch, a second key elsewhere). Mission talkers still win the button.
  - Hello: someone you mouthed off at in the last 10 min snaps back (steady, nerve ≥ 0.55) or shies (shaky); a resented block (reputation ≤ -3) complains or keeps clear; a liked block (≥ 2.5) or someone you've greeted before gets `greet_known`; otherwise a nod, and 4 in 10 don't answer. A hello is not remembered.
  - Mouth off: shaky people back away (sim `goto` away). Steady ones give it back, shove you on the second taunt in 30 s, and square up on the third (a brawl they start: no crime on you). With a gun out it's `menacing` and they hurry off. Every taunt is `remember('bumped', pedId)` (sim has no "insulted" kind yet).
  - Events: the player's line `bark {id: player, bark: 'barks.player_greet' (context 'warm' | 'plain') | 'barks.player_antagonize' (context 'first' | 'again'), to}`; the reply `bark {id: 'ped:N', bark/pool: 'barks.<archetype>', context: greet | greet_known | antagonize | fear | complain | ignore, mood, recall}` (sim's pedGreets shape) and `pedReply {id, context, mood, recall, archetype}`.
  - **Apologise** (the defuse): for 8 s after a shove, or in a street fight's first 5 s, the button reads **Apologise** (alt still Mouth off). Accepted about 2 times in 3 from an average passer-by (less from the steadier, after more taunts, on a resented block, or mid-fight): the grudge is forgotten and a fight ends there (`brawlOver how: 'calmed'`). Rejected: a parting shot and they walk off; a fight carries on. Player line `barks.player_apologise` (context `shove` | `fight`); replies `accept_apology` | `reject_apology`. Not held against you by the street.
  - A beat cop (sim's foot police, or a cop archetype) never shoves, fights or runs: the first two taunts get a warning (`antagonize`, mood `warning`), the third, or any with a gun out, is `menacing` in front of an officer: reply context `cop_stop` (mood `stern`; `recall: 'violence'` with a gun out), `escalated: 'stop'`.
  - Ped replies fall back to narrative's `barks.passerby` pool only if a ped has no archetype; brawlers keep theirs.
  - Every player line carries `lead` ('teddy' | 'delphine' | 'nick') for narrative's per-lead variants.
  - vs RDR2: Arthur's greet/antagonize/defuse on a lock-on; ours is the one context button with a hold alternative, escalating through shove and fight the same way, with a defuse window. No lock-on needed. GTA V has no equivalent; GTA VI is expected to add one.
- **Block standing (sim memory.ts, 39af2cb):**
  - Every player crime goes to `sim.remember` through `crime()` (table `MEMORY_OF`): theft → theft, a robbed cart or a carjack → robbed, assaults, arson and hit-and-run → assault, shots → gunfire, homicide or a body seen → killed, vandalism and reckless → reckless. A bribe, a jumped turnstile or a gun on show are the police's business, not the street's. Sim records bumps and knockdowns itself; gameplay never sets `byPlayer`, so nothing counts twice.
  - Kindness: the shoeshine tip → tipped; a lawful chase quarry tackled → helped.
  - Vendors read `sim.reputation(x, z)`: on a well-liked block (≥ 2.5) you're a regular one visit sooner; on a resented one (≤ -4, e.g. a robbery there) the vendor won't serve or talk (`vendorMenu().refuses`, `notice {kind: 'vendorRefuses'}`) until it fades (about half an hour). Prices never change: a 1974 hot dog man refuses, he doesn't gouge.
  - vs RDR2: Arthur's honour changes greetings and shop prices across the map. Ours is per block and decays, which suits a city where nobody knows you two streets over; we don't discount for good standing (yet), and sim's greetings (`pedGreets`) carry the street's side.
- **Saved:** tills and overturned carts.
- **Added 2026-12-02 (the rest of STREET_VENDORS.md's gameplay list):**
  - **Carts on foot.** Sprinting into a cart (≥ 4.5 m/s within 1.1 m) knocks it over (`reckless`), and so does anyone running through one at ≥ 4 m/s (measured speed), e.g. a chase quarry. Newsstands, shoeshine boxes and peddlers don't tip.
  - **Spilled goods.** An overturned cart drops 1–3 of its goods for 90 s (`spills`, and `cartOverturned.spills` with positions). The context button reads "Grab <good>", which eats or pockets it. With the vendor within 6 m it's a petty `theft`.
  - **The monte lookout.** A uniform within 40 m means no new deal and no Monte on the button, and a stake on the table is swept up as the crew scatters (`monteScatter {lost}`, gone for the hour).
  - **Tests:** `vendors.test.ts`.

#### vs GTA V / VI / RDR2
- **References:** GTA V's vendors are mostly ambient (hot-dog stands you can't really use, a few snack machines), and its street scams are scenery. RDR2's camps, stalls and general stores have real menus with stat effects and eating animations, and robbing a store is a full scenario. GTA VI is expected to deepen ambient commerce.
- **Where we match or exceed:** every cart is usable, with period menus and small, meaningful effects (heal, breath, cooling in the 1974 heatwave, sobering). A rigged hustle you can beat by skill is something neither reference has as a playable minigame. Robbing and knocking over carts go through the same witness heat as everything else.
- **Where we fall short:** no eating or shine animations yet (characters). Protection-racket beats and permit fights are narrative's side content and aren't wired yet; nothing in narrative's files defines them. Spilled goods are gameplay records and events: the engine and vehicles draw them, and until they do they're invisible.
- **Plan:** the vendor tipsters are in (regulars and heat hints); next, protection-racket beats on vendors for Nick. The vendor who fights back is in (brawler hand-off); give him the ladle once characters have a prop for it.

### Night Rate: Stunt Driver, shot-list judging (SIDE_AUDIT; `missions/stunt.ts`, `stunt.test.ts`)
- **A take is a shot list of beats, in order:**
  - `mark`: pass within 6 m, optionally under a speed;
  - `skid`: a slide on cue, with the heading 25° or more off the direction of travel near a point (measured from the movement itself, nothing new from the engine);
  - `speed`: hold a band for a few seconds;
  - `stop`: at rest on the final mark.
- **Throughout:** a crash (an occupant hit over 2 m/s) spoils it, and the camera car must keep you in frame (its distance in a band) for a share of the take.
- **The call:** `take {call: 'Print it!' | 'Again!', beats, inFrame, pay}`. A printed take pays (default $50), and retakes are free.
- **API:** `startTake(list, {cameraPos, payCents})`, `takeView()`.
- **vs GTA V / VI / RDR2:** GTA V's stunt jumps and Online's stunt races judge landings and checkpoints. Ours judges a director's shot list (marks, a slide on cue, the camera car), closer to the film-shoot missions' framing but systemic and retakeable.

### The Practice Chair: rhythm (SIDE_AUDIT; `arcade/rhythm.ts`, `rhythm.test.ts`)
- **Thirty seconds in Tina's chair to a 96 BPM song off the radio:**
  - cut: a tap on every beat;
  - wash: two-beat holds, released on the beat;
  - set: rollers on the half beats, with a breath every fourth.
- **Judging:** each input is perfect, good or miss. Touch windows are wider (±70 / ±140 ms, against ±50 / ±110 ms on a pad), and a calibrated input offset fixes a laggy screen.
- **No fail:** the song always ends with a grade A, B or C (85% and 60% of the points) for "the regulars talk".
- **API:** `startRhythm()` returns the chart for UI, then `rhythmPress` / `rhythmRelease` / `rhythmTick(t)`.
- **Measured:** on the beat (±30 ms) grades A with no misses; doing nothing still finishes, as a C.
- **vs GTA V / VI / RDR2:** GTA V's minigames are mostly timing taps (yoga breathing, the strip-club dances); RDR2 has none of this kind. Ours is a gentle, unfailable rhythm piece tied to a character beat.

### Social stealth: the Buyers' Banquet (SIDE_AUDIT; `economy/seating.ts`, `banquet.test.ts`)
- **Seat the buyers:** `beginSeating(guests, tables)`, `seatGuest`, `checkSeating()`.
  - Guests have likes and feuds (a feud counts from either side); tables have seats and one is the host's.
  - The plan is right when everyone's seated, no feud shares a table, and the `key` buyers sit with the host. Likes add to `happiness`.
  - The likes and feuds are found out in the room with Read the Room.
- **Find the man spiking the champagne:** Read the Room, with `truth` on the saboteur.
- **Remove him quietly:** a takedown during a stealth section is a **loud act** (`Stealth.loudAct`). The victim's eyes close, and any other watcher with a clear view spots you at once, even in a public room where walking about draws nothing.
- **vs GTA V / VI / RDR2:** neither reference has a social-stealth room of this kind (GTA V's "blend in" is a disguise outfit). Ours is three shared systems put together (tells, seating and the stealth meter), not a one-off.

### Corner Pocket: eight-ball (SIDE_AUDIT; `arcade/pool.ts`, `pool.test.ts`)
- **Aim-assisted for touch:** pick a ball and a pocket (UI draws the ghost line; `poolView().options` lists the easiest shots with their odds), then stop the power meter (`timing` 1 = the sweet spot).
- **Whether it drops comes from the table:** the cut angle (the cosine to the 1.4th power), the path length (e^(−d/5)), any ball blocking either leg, the meter and skill. A straight-in shot of 1.7 m is about 53% for an average player at perfect timing.
- **Scratches** grow with the cut, a made shot and a poor meter.
- **The opponent** (rating 0–100) takes the easiest shot he sees.
- **Simplified rules:** the first ball potted sets the groups; clear yours, then the eight; the eight early, or scratching on it, loses.
- **Money on it:** `startPool({rating, stake})` puts an even-money side bet in the book that settles on the result.
- **Measured over 60 racks each:** a good player (70) with a steady meter beats a weak opponent (25) in 40+ of 60; a novice (30) with a shaky meter loses to a shark (85) in 40+ of 60.
- **vs GTA V / VI / RDR2:** GTA V has no pool (darts, golf and tennis). RDR2's poker and dominoes are full card and tile games. Ours is a light, honest eight-ball whose odds you can read, made for a phone and a bet.

### Read the Room (SIDE_AUDIT: Corner Pocket, Three-Card Monte, Buyers' Banquet; `economy/tells.ts`, `tells.test.ts`)
- **Scenes:** `beginRoom(scene, subjects)`. Each subject has tells from obvious (0) to very subtle (1), and optionally `truth` (the cop, the saboteur, the sandbagger).
- **Inspect:** `inspect(scene, id)` (a tap) shows what this lead can make out: tells up to their reach.
  - Reach = the lead's **perception** + up to 0.4 for watching (4 s within 6 m) − 0.06 per metre past 3 m.
  - Perception by lead: Delphine 0.9 (her special: the subtle stuff at a glance), Teddy 0.55 (an ex-cop knows the type), Nick 0.4 (he gets there if he watches, close).
- **Guess:** `guessRoom(scene, id)` checks the pick, once.
- **Monte:** the palm's tell window uses the better of stealth and perception, so Delphine's eye shows there too.
- **vs GTA V / VI / RDR2:**
  - Neither reference has an observation minigame of this kind. RDR2's closest are its "inspect" prompts and its poker tells, and GTA V's investigations are scripted.
  - Ours makes noticing a lead's strength with a measurable edge, and it's reused across three side pieces and the monte table.

### Narrative's side data, wired (2026-12-02; `data/sideAdapter.ts`, `side_data.test.ts` on narrative's own files)
- **Markets:** `sideMarkets(spec.markets)` opens races, fights and street bets as written.
  - Race runners become h1..hN in order. A `tip.fixed: true` fixes the market (Second Thoughts); a con (Rainy Thursday) stays unfixed. `fixed.runner` fixes a fight (Cruz).
- **Corner Pocket:** `sidePool(market, stake)` plays the opponent's true rating (85), shows the `shownRating` (55) on the view, and puts his tells in a room (`pool:<market>`).
- **The Banquet:** `sideBanquet(spec.banquet)`. Nick takes a seat at t.nick (the host table), and the waiters' room has Kallis's man as the answer.
- **Read the Room:** `sideRoom(activity, round)`.
  - The answer is narrative's `answers[round]` if given, otherwise the subjects whose `truth` describes a cop. The joke round has several.
  - The saboteur is `target` if given, otherwise the waiter whose truth names Kallis.
- **Rewards:** `sideRewards(rewards, where)`.
  - Vendor perks match a vendor by id or brand. The brand comes from sim's `variant` over narrative's `vendors[type].brands`.
  - `deferred` dated payouts (Vito's Labor Day $40) pay once the clock's date reaches them, if the flag holds.
  - Units: `rewards.*` money is dollars, as with `rewards.money`; choice costs and market pots are cents.
- **Stealth:** `coverBy` / `coverBarks` give Marjorie's lines, `cover` and then `cover_spent`.
- **Spec rooms:** `sideSpecRoom(readRoom, question)` for monte_crowd (shills or the dealer) and pool_hall. **Stunt:** the first A.D.'s `barks.stunt_ad` (context print, crash, the first missed beat's kind, or frame) when a take ends.
- **Audio:** `questState(id, 'discovered' | 'after')`, and `bindAudioQuests`, for the foreshadow barks (ENGINE_REQUESTS 15).

### The betting book (SIDE_AUDIT: Teletrack Tip, Fight Night, Murray Hill Wagers, Corner Pocket; `economy/book.ts`, `book.test.ts`)
- **Markets you watch settle**, on top of the existing odds maths (`gambling.ts`):
  - `openRace`: the Teletrack. Pari-mutuel at a 17% take; the board shows the crowd's odds, and your stake joins the pool.
  - `openFight`: a ringside bookie at an 8% overround.
  - `openStreetBet`: the player's own contest, at odds the mission sets.
- **Betting and settling:** `placeBet(market, runner, cents)`, then `settleMarket(id, winner?)`, which runs the race or bout or takes the contest's result.
- **The mission's tip or fix:** `fixMarket(id, runner)`.
- **Limits per ticket:** OTB window $2–$100, ringside $5–$500, street up to the mission's pot. Missions stay the earner.
- **Measured blind over 4,000 markets each:** OTB ROI in the −5% to −40% band, ringside about −2% to −15%. Both are asserted.
- Saved, with open markets and tickets. The numbers keep their own daily ledger (`placeNumber`).
- **vs GTA V / VI / RDR2:**
  - GTA V's betting is the stock market and Online's horse racing; RDR2 has poker, blackjack and dominoes, not books.
  - Ours is the 1974 street: OTB windows, a fight card and the numbers, all with honest house edges, and a tip only pays because the mission made it real.

### Side-quest hooks: Ten a Week, Whose Corner Is It?, The Sidewalk Wire (narrative 37fe310a / c849da31)
- **Choices that cost money** (Vito's $200, `l_pay`): `g.canAfford(cents)` gates the choice and `g.pay(cents, why)` charges it. The runtime calls them when a choice carries `money`. Narrative is adding that field; today the choice only sets `flag.vito_paid`.
- **Vendor perks** (`addVendorPerk`, saved): goods free or discounted at a set of vendors, chosen by vendor id, area, kind or good, and optionally only while a flag holds.
  - Ten a Week: "the carts on Eighth chip in" is free food in the 23rd–30th St area.
  - `flag.vito_works`: Mama Lucchese's ices are free.
  - The brothers' franks.
  - Menus show `cents` (after the perk), `listCents` and `perk`; a sale notice carries `free`.
- **The Sidewalk Wire:** the flag already makes every vendor a contact (tips; b69b367). Nothing in FLAGS.md gives it a price effect, so there isn't one.

### Mission objectives: `chase.race` and `deliver.getaway` (narrative 76eb5fed; `missions/race.ts`, `objectives.test.ts`)
- **`chase.race`** (M10 o2c), via `beginRace({to, rival, rivalPos?})`:
  - A race to a corner against an NPC vehicle, with no timer. Progress is distance closed toward the destination from each driver's own start.
  - The rival rubber-bands, holding about 10 m ahead: its pace multiplier runs 0.75–1.35 and goes to sim as `setVehicleSpeedMul`. Far ahead, it eases off; passed, it pushes.
  - First within 18 m of the corner settles it: `race {kind: 'raceWon' | 'raceLost'}`, once. Losing is a story beat, not a fail. `raceView()` gives the distances for UI.
- **`deliver.getaway`** (M18 o3), via `startGetaway({heat: 2, cars: 2, brownout: true})`:
  - The objective starts mid-chase: a report at heat 2 and radio cars 70 m+ behind, already in pursuit (`Police.startPursuit`).
  - The brownout darkens every signal (sim `setSignalsDark`); `endBrownout()` brings them back.
  - Delivering with heat on completes the objective.
- **vs GTA V / VI / RDR2:**
  - GTA V's races rubber-band too (catch-up), with checkpoints and a fail on losing. RDR2's mission races are mostly scripted rivals.
  - Ours keeps the catch-up and drops the fail and the checkpoints.
  - The getaway starting mid-chase is GTA's "lose the cops" opener, with 1974 radio cars instead of stars.

### Stealth (2026-12-02; `stealth/stealth.ts`, `stealth.test.ts`; narrative's `sneak` M20 and `disguise` M15)
- **One shared system**, driven by the mission's data through `beginStealth({watchers, zones, disguise, covers, bluffs})`. `stealthFromObjective(objective, watcherByName, zone)` maps narrative's objective fields to it.
- **Watchers:**
  - Each is a post, a patrol, or bound to an actor (an AI agent or a sim ped `ped:N`), with a 110° cone, 22 m sight and ears.
  - Suspicion 0..1 fills while he sees you. Closer, standing (crouch ×0.45), moving faster (still ×0.6, sprint ×2.6), better lit (dark ×0.35) and in a restricted zone (×1.5) all fill it faster.
  - About 1.6 s to spotted walking 8 m off in a restricted room. Inside 2.2 m it's immediate, and a drawn gun is immediate too.
  - Heard footsteps in a restricted room fill it slowly and turn him toward the sound.
  - Unseen, it drains after 2.5 s.
  - Thresholds: 0.35 **curious** (bark `stealth_curious`), 0.7 **searching** (walks to where he saw you), 1.0 **spotted**.
- **Zones:** in a restricted room (Lisle's records) being seen is enough. In a public place, walking about is nothing to see; only odd acts count (running, a gun, crouching in a disguise).
- **Disguise:** a role is passed by wearing one of its outfits or carrying its prop (`holds: 'crate'`, the ice). In role only odd acts count, and a **knower** (Wurtz's man) inspects you inside 4 m.
- **Spotted:**
  - An ally **covers** first: Marjorie turns him away for 6 s, twice.
  - Then a **bluff**: the meter freezes while the mission runs the dialogue, then `resolveBluff(ok)`.
  - Then **detected**: the objective's `onSpotted`.
  - Taking a bound watcher down removes his eyes; finding him is the bodies system's job.
- **Room-wide alerts:**
  - A watcher who starts searching shouts: everyone within 12 m rises to at least curious and turns toward the spot.
  - A guard with a radio (`radio: true`) reaches every watcher in the zone.
  - On detection the same goes out at the searching level.
  - Event `stealth {kind: 'alerted', watcher, by, at}`.
- **A phone at her post** (`phone: {countsAsRadio, delaySec}`; the secretary): when she starts searching she calls security, and the whole zone is alerted after the delay (3 s), unless the player reaches her (within 2 m) or she's taken out first. Events `calling`, `callInterrupted` and `calledIn`.
- **Distraction:** `throwDistraction(at, 'coin' | 'bottle')`, within 15 m.
  - A coin costs 1¢ and is heard 12 m off; the bottle in your hand is heard 18 m off and is used up.
  - Calm watchers in earshot walk over, look about for 4 s, then go back to their post (facing as before) or their patrol.
  - Event `stealth {kind: 'investigating'}`.
- **For UI:** `stealthView()` → `{meter, state, from: {id, x, z}, watchers: [{x, z, yaw, fov, range, suspicion, state, sees}], covers, bluffs, bluffing, detected}`. Events: `stealth {kind: 'curious' | 'searching' | 'lostInterest' | 'spotted' (resolution 'covered' | 'bluff' | 'detected') | 'bluffResolved'}`.
- **vs GTA V / VI / RDR2:**
  - **What the references do:** GTA V has a stealth stance with a noise ring on the minimap, and enemies' awareness shows on the radar. RDR2 has a crouch, line of sight and noise, a "?" over heads and no meter; its disguise is mostly mission-scripted. GTA VI is reported to add more stealth and social cover.
  - **Where we match:** sight and hearing, posture, speed, light, takedowns on the unaware, and a body found raises the alarm.
  - **Where we go further:**
    - Disguise is a system, not a script: a role, its outfit or prop, odd acts, and a knower who looks closely.
    - Allies cover for you and bluffs are a spotted outcome rather than an instant fail.
    - Public places don't treat walking as suspicious.
  - **Where we fall short:**
    - The crouch-sneak animations are characters'.
    - Sim peds as watchers rely on sim's facing.
  - **Plan:** a playtest of the fill rates.

### The downed tier, the touch head nudge and hold progress (2026-12-02, oversight decisions)
- **Downed** (`Gameplay.DOWNED`):
  - A would-be-lethal bullet to the body leaves half the gang's combatants wounded on the pavement instead of dead. Never a head shot, never one hit big enough to kill twice over, never the police, never twice.
  - They drop the gun, crawl away at 0.35 m/s, plead (`bark 'plead'`) and bleed out in 60–120 s.
  - The next hit finishes them, as a homicide like any other (witnesses, memory).
  - **Leave him be** (the context button within 2.5 m) spares him: the bleeding stops, an ambulance is called and he stays out of the fight.
  - Auto-lock and auto-fire never target a downed or surrendered man. Only a deliberate tap (`lockTarget`) can.
  - Events: `hit {downed: true}`, `notice {kind: 'downed' | 'spared'}`.
  - vs RDR2: its wounded crawl and plead, and you can finish or leave them; that's the model. GTA V's peds writhe briefly and die.
- **Touch head shots** (GTA V console-style):
  - The lock sits on the torso. `nudgeLock(dyPx)` while dragging on the look side walks the aim point up toward the head, snapping on at 70% of 24 px; a drag down goes to the legs. `releaseNudge()` on lift returns it to the torso.
  - Never automatic. `setLimb` stays for pads and explicit buttons.
- **Hold progress:** `useHold()` → `{progress 0..1, main, alt}` while `use` is held with an alternate on offer, for UI's radial fill on pad and keys. The alternate fires at 0.4 s.

### Pursuit on real streets (2026-11-27; `tools/gameplay/pursuitHeadless.ts`, `docs/gameplay_pursuit_report.json`)
- **Bench:**
  - Driving landed in the engine, so the chase now runs on the real map: the real sim and lane graph, with gameplay bound through the full SimLike path (police mirror, pursuit roles, chokepoints from real junctions).
  - The player's car follows real lanes at 13 m/s (29 mph), turning at random (seeded). One radio car watches the carjack from 35 m behind on the same lane, and three more are posted at real junctions 150–450 m out.
  - 8 chases × 3 game minutes, same seeds before and after.
  - The browser probe (`tools/gameplay/pursuitProbe.ts`) ran at about 0.02× real time under SwiftShader, so it gives frames only (shots/gameplay/pursuit), not timing.
- **Found and fixed:**
  1. A cop who saw the crime himself never radioed it in, so posted cars never joined; one sat 6 m from the fleeing car on its post. He now radios it in, and his house's posts within 300 m join.
  2. A car's 45 m sight suits picking out a face, not keeping a car in view down an avenue. Now 140 m when tailing, and 80 m to pick out a described car.
  3. One second out of sight flipped every car from chasing to "search", which lost the suspect for good. Contact now survives 4 s (`CORNER_GRACE`).
  4. Cars rolling in on the radio call drove to a stale point. They now get tail or cut-off roles.
  5. A cop who saw a violent crime from a car driving away went into `combat` and stood still. It's now a chase; on foot it's still a gunfight.
  6. An unknown precinct id crashed the frame; it now falls back.
- **Before → after (medians over 8 runs):**

  | | before | after |
  |---|---|---|
  | time a unit sees the car | 4.5% | 23% |
  | runs using cut-offs | 1 of 8 (94 samples) | 6 of 8 (4,168 samples) |
  | intercepts (a unit within 15 m ahead) | 15 | 19 |
  | median time to get away | 62 s | 74 s |
  | still in pursuit at 3 min | 1 of 8 | 1 of 8 |
  | gameplay cost per frame | 0.70 ms | 0.62 ms |

- **Limits, stated plainly:**
  - The bench car is kinematic: it ignores traffic, red lights and pedestrians (17 struck across the runs, each escalating the chase) and never slows for a turn. A player in a physics car is slower through junctions, so these getaway times are an upper bound for skill-free driving.
  - Sim's police cars obey the lane graph and traffic, run at 1.35× the limit with the siren, and can't go the wrong way down a one-way. That costs them most of the tail distance; the tail settles about 60 m back.
- **vs GTA V / VI / RDR2:**
  - **What the references do:** GTA V spawns police near you and they ram and box; losing them at 2–3 stars takes about 30–90 s of breaking line of sight, with the search cones shown. RDR2's lawmen ride you down with no cones, and witnesses matter. GTA VI is expected to add more grounded dispatch.
  - **Where we match:** a 1–2.5 minute chase that ends in a search, with no stars or cones; police that radio and converge; cut-off cars at real junctions ahead.
  - **Where we fall short:** nobody spawns in front of you. That's deliberate: units come from posts and the station, never out of thin air, so a skilled driver gets away 7 times in 8. It isn't playtested yet in the physics car with traffic.
  - **Plan:**
    - Rerun the bench with a sim-driven player car that stops at reds, as a lower bound.
    - Tune VEHICLE_TRACK and CORNER_GRACE in a touch playtest.
    - Ask sim whether a pursuing car may take a one-way the wrong way for a block. NYPD did; the sim lane graph can't.

### Gunplay feel (2026-12-02; `tools/gameplay/gunplayBench.ts`, `docs/gameplay_gunplay_report.json`)
- **Bench:**
  - A standard 100 hp enemy at 8 / 15 / 30 / 50 m, 60 seeded trials per row.
  - **Touch:** lock-on and auto-fire at standard assist (the lock absorbs recoil; spread still applies).
  - **Pad:** a modelled human. 140 ms to react, a 3° first error that settles over 0.25 s, 0.5° jitter, 60% of the camera recoil pulled back down, and a wait for the sights before a single heavy shot.
  - **Enemy fire:** a service-revolver gunman shooting an armed player for 10 s, with and without being hit.
- **Found and fixed:**
  1. AI gunmen only ever fired from cover. With none within 16 m they walked up to an armed player and threw punches, so nobody fired in the open. Now the one holding the attack token stands and fires bursts from up to 70% of his gun's range, and the rest hold 9 m off.
  2. Touch lock range was a flat 45 m, so a hunting rifle couldn't lock past 45 m. It's now 75% of the weapon's range, between 25 and 120 m: snub 34, service 45, pump 26, rifle 120.
  3. The legs lock point sat in the 3 cm gap between the leg hitboxes, so precise weapons missed every leg shot. It's now on the right thigh.
  4. A jammed gun kept auto-firing dry on touch, forever, and touch has no clear-jam button. Auto-fire now waits, and **Reload racks a jam clear** (on every device).
  5. Shotguns were patterned far too wide: the pump's aimed cone was about 2 m across at 15 m against roughly 0.4 m for real buckshot. Pump 4.2°→2.0° aimed, falloff [10, 30 m, 0.3]; sawn-off 7°→4°, falloff [6, 18 m, 0.2].
  6. The SMG's first round was 2.0° with 0.35° of bloom per shot, useless past 15 m. Now 1.1° with 0.25 bloom: short bursts work at 30 m, and a long spray still doesn't.
- **Now (median time to kill to the torso, touch / pad):**

  | weapon | 8 m | 15 m | 30 m | shots to the torso | to the head |
  |---|---|---|---|---|---|
  | service revolver | 0.9 / 1.6 s | 0.9 / 1.6 s | 1.3 / 2.6 s | 3–4 | 1 |
  | pistol | 0.7 / 1.0 s | 0.7 / 1.3 s | 1.0 / 1.9 s | 4–5 | 1 |
  | snub | 0.8 / 1.5 s | 1.2 / 2.0 s | 4.0 / 5.6 s | 3–5 | 1 |
  | pump | 0.15 / 0.65 s | 0.15 / 2.3 s | – / 6.9 s | 1–2 | – |
  | sawn-off | instant / 0.5 s | 2.2 / 2.9 s | – | 1–3 | – |
  | rifle | 1.3 / 1.9 s | 1.3 / 1.9 s | 1.3 / 3.2 s | 2 (2 at 50 m on touch) | 1 |
  | SMG | 0.4 / 0.65 s | 0.4 / 0.65 s | 1.2 / 2.3 s | 4–5 (13–16 at 30 m) | 1 |

  Enemy fire: the gunman hits an armed, standing player with 42% of his shots at 15 m and 33% at 30 m. Hitting him every 1.5 s (his flinch) cuts that to 25% and 8%.
- **vs GTA V / VI / RDR2** (reference numbers are community estimates; no official or tested figures were found):
  - **What the references do:**
    - GTA V: peds go down in about 3 pistol rounds and about 2 shotgun blasts; four targeting modes, from full lock to free aim.
    - RDR2: a revolver kills in about 3–4 torso shots, and head or upper chest in 1. Lock-on is Normal, Narrow or Wide, and Dead Eye slows time.
    - GTA VI (previews, unconfirmed): more recoil, free aim by default, and white / yellow / red hit markers for hit, incapacitated and kill.
  - **Where we match:**
    - Handguns at 3–4 torso shots and 1 to the head, killing in under 1 s on touch and under 2 s on pad.
    - Shotguns that settle it up close and fade by 30 m.
    - Enemies that fire in the open, flinch when hit, and miss early.
    - Recoil and bloom that make bursts better than sprays.
  - **Where we fall short:**
    - No player-side hit marker or kill confirmation yet (UI's), and no directional damage indicator.
    - Enemies don't stumble or fall on leg hits (characters' ragdoll), and there's no Dead Eye–style skill shot. That last is deliberate for now.
    - Touch lock makes a lethal head lock easy (1 shot). Needs a playtest; options include a short head-lock settle time or lower damage to the head at range.
  - **Plan:**
    - Pass `hit {killed, region}` to UI for a period-appropriate hit cue.
    - Playtest the head lock on touch.
    - Rerun this bench after every weapon-data change. It takes about 4 minutes.

## Measured performance (CPU-only, headless Node in this container, no GPU, no rendering)
`shots/gameplay/bench.json` (avg / p95 / p99 / max, ms per frame, about 3,500 frames; rerun on 2026-11-26 after the crowd cache):
| Case | Avg | p95 | p99 | Max | Budget |
|---|---|---|---|---|---|
| 12 combatants, High (gameplay total) | 0.061 | 0.136 | 0.374 | 3.0 | ≤ 1.5 ms ✔ (rare single-frame spikes) |
| 6 combatants, Low (×3 phone estimate) | 0.025 (≈0.07) | 0.052 | 0.136 | 1.5 | ✔ |
| Police and witnesses, 400 peds | 0.020 | 0.078 | 0.231 | 1.0 | ≤ 0.3 ms avg ✔, p99 ✔ |
| Police and witnesses, 120 peds | 0.010 | 0.038 | 0.094 | 0.8 | ✔ |

**The crowd cache.**
- **Why:** `crowdAt` scanned every pedestrian on every `suspect()` call, about 24 µs with 400 peds. The player's crowd cover now refreshes at 4 Hz, which makes `suspect()` about 23 → 2.9 µs.
- **Measured back-to-back on the same machine, police with 400 peds:**
  - avg 0.048 → 0.020 ms;
  - p95 0.123 → 0.078 ms;
  - p99 0.305 → 0.231 ms.
- **Concealment:** I measured it at 0.8 µs a call, so it's left uncached; that waste turned out not to matter.
- **Caveats:**
  - These are desktop-container CPU timings.
  - The ×3 phone factor is an estimate, not a measurement.
  - The rare max spikes are single frames, at warm-up and when a crime's perception pass runs
    LOS rays for up to 24 candidates.
- **Not measured:** real-browser frame cost on a phone. In-browser timings in the scene under
  SwiftShader are dominated by software rendering, so they aren't representative. They're logged
  per frame in `frames.json`.
- The first bench run showed real problems, now fixed:
  - **every one of 400 pedestrians became a tracked witness** (p95 1.2 ms). It's now capped to
    the nearest candidates per crime, with heard-only witnesses limited;
  - **AI stopped shooting at a hidden player** (0.9 shots/s for 11 enemies). They now pin his
    cover.

## Death, arrest and the hospital: the flow pass (2026-12-02)

Audit of `outcomes.ts` and its wiring against what the player actually goes through. Bench: `npx tsx tools/gameplay/outcomesBench.ts` (real facade, 200 runs a row) → `docs/gameplay_outcomes_report.json`. Tests: `outcomes.test.ts` (6).

**What was broken (found by the audit and the bench, now fixed):**
- **Time never passed.** Both events said `hoursLost` (6 h hospital, 1–10 h custody), but nothing advanced the clock, so you woke up with the same report on you and units still converging. Now the facade runs `passTime(hours, 'hospital' | 'custody')`: reports age, units go back to their beats, shops restock, the clock moves. Measured: a street-shooting report is gone after the hospital stay.
- **Hospital debt was never collected.** It was stored and nothing read it. Now the collector takes 50% of incoming cash until the bill is settled. Withdrawals from your own savings and returned property don't count. `payHospital()` settles it at a cashier, and the wasted event carries `debtTotal`.
- **The night in the tank cost more than a lawyer.** The bench showed it: at heat 1 the night cost $125 + 10 h, the lawyer $100 + 3 h. The clerk's 20% cash share was returned on the lawyer route only. Now every route returns the wallet at the desk on the way out, and only the contraband stays.
- **Custody never ended in the test scene.** It showed a fixed "night in the tank" card, and `custody` stayed set. Now `custodyView()` prices every way out (cents, hours, property back, desk odds, which leads can bail you), and the scene shows them as buttons. The night now runs until 07:00 (at least 4 h), and the judge takes the fine out of your pockets: no debt, the rest is time served.
- **No mission retry.** The doc comment promised it, but there was no code. Now `checkpoint()`, `retryCheckpoint()` and `clearCheckpoint()` exist: the runtime snapshots at mission start and at each checkpoint. Wasted inside a mission, the event has `checkpoint: true`, and the scene offers Retry (restores the snapshot, nothing lost) or Give up (the consequences stand).
- **No exit point.** `released` now says where you walk out (`at`, the station steps) and how much of the fine you paid (`finePaid`).

**Measured (bench):**

| Wasted | wallet $10 | wallet $100 | wallet $1,000 |
|---|---|---|---|
| cash lost (bill + the attendants' cut) | $3.50 (35%) + $11.50 owed | $35 (35%) | $220 (22%) |
| loose rounds lost | 37 of 74 | 37 of 74 | 37 of 74 |
| hours | 6 | 6 | 6 |

Arrested with $500 on hand and a revolver, Gramercy house, by heat and pad. Columns are cash lost / hours / gun back:

| heat · pad | envelope | lawyer | bail (Nick pays) | the night |
|---|---|---|---|---|
| 1 · none | — | $100 / 3 h / yes | $0 (+$25 Nick) / 2 h / no | $25 / ~10 h / no |
| 1 · 0.5 | $15 / 1 h / yes | $100 / 3 h / yes | $0 (+$25) / 2 h / yes* | $25 / ~10 h / yes* |
| 3 · none | — | $150 / 3 h / yes | $0 (+$75) / 2 h / no | $75 / ~10 h / no |
| 3 · 0.5 | $135 / 1 h / yes | $150 / 3 h / yes | $0 (+$75) / 2 h / yes* | $75 / ~10 h / yes* |
| 5 · any | — (heat ≥ 4) | $200 / 3 h / yes | $0 (+$125) / 2 h / no* | $125 / ~10 h / no* |

\* A house at pad ≥ 0.5 "loses the paperwork" at booking, so the property comes back whatever the route.

The ~10 h is because the rig's clock reads 21:00 at the arrest; the night always runs to 07:00. A gun left with the clerk costs $15 to retrieve, with a 25% chance some of it "went missing".

The trade-off reads correctly now: money buys time and your property, time is free, and the pad buys both.

**vs GTA V / VI / RDR2:**
- **Where you wake.** GTA puts you at the nearest hospital or station. RDR2 puts you near where you fell, or at a jail, with the bounty still on you. Ours: the nearest of two hospitals (more come with the map), or the house that made the arrest. The time skip is real for the world: in GTA the police simply forget you, and RDR2's bounty persists. Ours is between the two: the report decays over the skipped hours (a street crime is gone, and so is an officer-down report after a 6 h stay, which is more lenient than RDR2), and the arrest record (priors per house, 30 days) is the long memory. That record raises the next fine and the starting heat of the next report.
- **What you lose.** Recent GTA games charge a flat-ish fee and you keep your guns. Ours scales with the wallet (a bill capped at $250 plus a cut of the rest), plus half your loose ammo. Busted, ours loses your contraband (guns are illicit) unless you buy it back with a lawyer or the desk. That is harsher than GTA V and closer to the older GTA games and RDR2's jail.
- **Bribes and choice.** Neither reference gives a choice at the station. Ours has four routes with different money/time/property trades, plus character-switch bail, and a refused envelope is kept, not lost. This is the system's distinctive part.
- **Retry.** Like GTA V and RDR2, death in a mission offers a checkpoint retry with nothing lost. Free roam keeps the consequences.

**Still open (honest):**
- **Death cost cap (oversight's decision, done):** a death takes at most 35% of the cash on hand, bill and the attendants' cut together. The hospital still charges a broke player its $15 floor, which goes to the collector; anything above that is written off (`writtenOff` on the event). Before the cap, a $100 wallet lost 87%; now it loses 35%. Both the cap and the bill are on the tuning panel.
- **Officer down, the description on file (oversight's decision, done):** the active report still clears with the hospital stay. If a witness described you, that description stays on file in the house for three game days. A beat cop of that house who gets within 10 m and sees a match (`stopMatch`) recognises you: the case reopens as officer-down, he stops you, and the full response follows. Three things clear the file: a change of outfit or hat; the desk sergeant's envelope (`g.fixFile(precinct, cents)`, which you keep if he refuses, with odds from corruption and the pad); or a desk release from custody. Otherwise it lapses after three days. Events: `police {kind: 'onFile' | 'recognised' | 'fileCleared'}`. This is RDR2's lasting consequence, carried by our witness, bribe and disguise systems instead of a bounty number.
- Two hospitals only (west, east): uptown needs one when the map grows.
- The test-scene panels (custody, retry) are typechecked but not yet seen in a browser. The smoke tool needs a full production build and timed out here.
- An officer-down report clears over a 6 h hospital stay. Making it outlast skipped time would be a design change, so it's left for oversight to decide.

## Playtest tuning panel (iPhone), 2026-12-02

**Open it:** add `&tune=1` to the test scene URL (`?gameplay=1&tune=1`). A TUNE pill sits top-left inside the safe area. The sheet is 420 px wide, so in landscape the game stays visible beside it. Touches on the sheet never reach the game.

**Knobs** (`src/gameplay/tuning.ts`, read live at the point of use; a test asserts the defaults equal the shipped constants):

| group | knob | default | wired into |
|---|---|---|---|
| Stealth | suspicion fill ×, drain × | 1, 1 | `stealth.ts` meter fill and drain |
| Police | cop recognition × | 1 | `police.ts` description-match recognition rate |
| Police | description match | 0.55 | `STOP_MATCH` (lower = more stops) |
| Police | witness sight × | 1 | `witnesses.ts` day/night sight (48 / 24 m) |
| Touch aim | lock cone °, lock range × | 70, 1 | `aim.ts` lock candidates, `lockRangeFor` |
| Touch aim | nudge drag px, nudge snap | 24, 0.7 | head/leg nudge (touch magnetism) |
| Pad aim | snap ×, magnetism × | 1, 1 | pad soft-lock `assist()` |
| Outcomes | hospital bill | $85 | `Outcomes.hospitalBill` |

Tap a value to reset that knob. Changed values persist on the device (localStorage, best effort), and every change is logged with its time.

**Numbers it records** (`SessionRecorder`, `g.session`, updated live in the sheet):
- **Stealth:** spotted count, median seconds from first "curious" to "spotted", evade rate (curious that went back to calm).
- **Aim:** shots, hits, hit rate, head share, kills, locks, median seconds from a lock to the first hit.
- **Police:** reports, cop sightings, stops, pursuits, times lost.
- **Outcomes:** wasted and busted, with the cash.

MARK drops a timestamped note ("that felt unfair"). SHARE sends `tl74-session-….json` through the iOS share sheet: AirDrop, Messages or Files. It falls back to the clipboard, then to a download. The file holds the values in force, what changed, the summary and up to 20,000 samples.

**First device session, suggested script (≈20 min):**
1. Five minutes of free play at defaults, then MARK.
2. Three sneaks past a watcher (`station=block`). Note whether "spotted" felt fair, and move suspicion fill if not.
3. Two firefights with touch lock. Watch the hit rate and lock-to-hit; adjust the lock cone and nudge snap.
4. Commit a crime in view and walk away. Watch reports → stops; adjust description match and cop recognition.
5. Share the file.

**Verified:**
- 3 tests in `tuning.test.ts`: defaults match the constants; fill ×2 doubles the meter; drain ×2 roughly doubles the drain; lock range and hospital bill take effect live; the recorder counts a real stealth detection and a death, and logs tuning changes.
- The panel rendered at iPhone 13 size (390 px): no page errors, no horizontal scroll, and a tap on a slider changes the value.
- Not verified: the panel inside the live scene. The scene smoke tool doesn't finish under SwiftShader in this container; the device session is the real check.

**vs GTA V / VI / RDR2:** none of them ships a player-facing tuning panel. This is a development tool, comparable to their internal debug menus. What matters for the AAA comparison is that the first device session produces measured numbers for the feel parameters those games tune for months (detection time, aim-assist strength, police response), instead of impressions.

## Economy depth pass (2026-12-02)

**Method:**
- **Inventory:** every income source and money sink in `src/gameplay`, with amounts, frequency and gates.
- **A 10-hour player:** `npx tsx tools/gameplay/economyDepth.ts` runs narrative's story with side content and mixed free roam, 5 seeds, hour by hour, and writes `docs/gameplay_economy_depth.json`.
- **Real catalogue:** each lead's cash is checked against what actually exists to buy (12 weapons, 11 outfits, used and showroom cars, home upgrades, 8 businesses and their upgrades), not against the sim's placeholder purchases.

**Findings:**

| # | finding | measured | status |
|---|---|---|---|
| 1 | **Two wallets.** Story pay goes to `party.active.money` in `main.ts` (dollars), which gameplay never sees. Every gameplay shop, bribe, business and the hospital spend from `g.inv`. | Missions plus side content are ~80% of income in hours 2–10, and none of it is spendable in gameplay as wired. | Engine request 16 (shared file). |
| 2 | **Free roam doesn't pay.** | Jobs, crimes and gambling were ~1% of income in hours 2–10. Full-time probes against missions: best job 0.5%, best crime 8.4% (hijack). | Three mid-tier scores added; crime is now ~6% of hourly income in hours 2–10 (below). Jobs stay at 1974 wages by design. |
| 3 | **The middle of the catalogue is thin.** | 33 personal goods: 16 under $100, 9 at $100–$1k, and only cars and businesses above. By hour 5 every lead can afford 30 of the 33, and outfits top out at $68. | Body-shop respray added (a sink with a use). Content asks below. |
| 4 | **Idle cash late.** | No runaway within 10 h (leads end on $4–6k). The 25 h curve ends with ~$108k cash and only big businesses left. | Content asks below. |
| 5 | **Delphine at $25 until she's played** (~hour 4). | Below "box of ammo plus a gun". The garment floor job and photos are open to her, so it isn't a broke loop. | Noted. |
| 6 | **Exploits.** | Caller-chosen pool opponent rating (0 = a sure win); `startPool` stake uncapped; daily number uncapped and drawn from a fixed seed (the same number in every playthrough); unlimited $20 bout purse. | Fixed: rating clamped to 35–90; a bar game takes ≤ $50 unless a mission market sets the stake; numbers capped at $5 a day per player with a per-save seed; one purse a day per lead. |
| 7 | **Free-roam calls not documented** for the UI (jobs, fences, businesses, numbers). | `buyBusiness` is answered by MockHost. | Engine request 17 (the call table). |

**The scores** (`economy/activities.ts`) sit between a register take ($28–90) and the weekly hijack:
- **Payroll stick-up:** $1.5–4k, armed, once a game week; reported as assault with a weapon and shots fired, 85% witnessed.
- **Sticking up a card game:** $0.8–3k, armed, every 5 game days; menacing.
- **Warehouse job:** $1–3.5k, needs a car, every 4 game days; theft, 30% witnessed.

Full-time probes: 3.7%, 2.3% and 6.7% of the mission rate. In the 10-hour mix, crime went from ~$40 to ~$230 a real hour on average (about 6% of income), all of it reported to the witness system like any crime.

**The respray** (`g.respray(car, colour, 'quick' | 'quality')`): $60 or $180, on your own car or one you're driving hot. Police match against the car's live colour, so a witness's "a green sedan" stops fitting. The plate is still the chop shop's job. It's the first mid-priced purchase that changes how the police system treats you.

**Content asks (sent to oversight, not mine to write):**
- Aspirational personal goods at $100–$1,500: tailored suits, leather and camel coats, a good watch, jewellery (narrative and wardrobe).
- A home step-up: a better apartment with rent, more stash and a wardrobe.
- Car work beyond the respray: tune-up, reinforced bumpers (vehicles).

**vs GTA V / VI / RDR2:**
- **Income split.** GTA V's money is mostly mission and heist pay, with store robberies and armored trucks a small side stream, and businesses and the stock market as the large non-story sinks and sources. RDR2 pays tens to hundreds for bounties, hunting and robberies against mission pay in the hundreds. Ours now has a comparable shape: story ~80%, property 10–20%, free-roam crime ~6%, with a real middle step (the scores) that GTA V's store robberies lack.
- **Gaps.**
  - Clothing and car customisation depth. GTA V and VI clothing runs to thousands, and car mods are a major sink.
  - A mid-priced home ladder. GTA V has safehouses to buy; RDR2 has camp upgrades.
  - These are content asks.
- **Distinctive.** Every free-roam score is a witnessed crime with a description, a call box and a precinct, so the money has a police cost GTA's store robberies don't. The respray ties a purchase directly to that system.

## The shop flow: clothing by the piece, the licensed dealer, car work (2026-12-02)

**What was thin:**
- **Clothing came only as 11 whole outfits ($16–68).** Narrative's two clothing stores ("suit $65", "hat $12", "wig $15"...) were dropped by the adapter, so nothing they listed could be bought.
- **The gun dealer sold to anyone.** The permit law in narrative's note wasn't modelled, so the fence (a 35–50% markup, introduction needed) had no reason to exist for guns.
- **Cars had nothing to buy after the car itself.**

**Clothing by the piece** (`items/clothing.ts` Closet; facade `clothingView`, `buyPiece`, `previewLook`, `wearLook`, `collectTailoring`, `addClothingGoods`, `meshNeeds`):
- **Pieces, not outfits.** A store sells pieces: a garment in a choice of colours, at a price and a tier (street, good, tailored, luxury). Narrative's strings become pieces at their store; gameplay's 22 garments are the everyday stock. Unknown nouns become new garments, flagged for meshes.
- **Looks.** You compose a look from pieces you own, one per slot. A suit or dress takes the place of trousers, and a shirt goes under it. New slots: `hair` (a wig) and `eyes` (dark glasses), both disguise gear with their own witness salience.
- **Where you change.** You wear a look out of the store you bought it in, or at home.
- **What a look is.** It becomes an outfit, so the witness headline, concealment (a coat hides a handgun), the officer-down "description on file" (cleared by the change) and saves all work unchanged. `previewLook` is the try-on mirror: the witness words before you buy.
- **Tailoring.** Paid now, ready in 3 days at the shop that took the order.
- **Narrative's goods list.** `addClothingGoods([{id, name, noun|garment, price, tier?, colours?, shops?, leads?, days?}])` takes the aspirational list when it lands; prices may be cents or "$240".
- **Meshes.** Until characters' garment pipeline lands, a look is drawn with the lead's nearest existing wardrobe set (most shared garments, outer layer and suit counting double). `docs/gameplay_wardrobe_mesh_needs.json` (`tools/gameplay/meshNeeds.ts`) lists the 6 garments the catalogue sells that no set draws yet: suit, dress shirt, shoes, T-shirt, wig, sunglasses.

**The licensed dealer:**
- **Permit gate.** A shop with `permit` (narrative's `guns` type, i.e. Wexler Sporting Arms) sells firearms and ammunition only to a lead holding `flag.gun_permit.<lead>`; melee weapons are not gated.
- **Getting a permit.** `applyForPermit()` costs $20 and is decided in 14 game days. It's refused with an arrest on the record in the last 90 days (narrative's licence-desk line). The desk speaks through `barks.permit_desk` on each notice. `permitStatus()` reports none, pending, held or refused.
- **The trade-off.** List price with a permit, or the fence's markup without one: legal and slow against fast and dear.

**Car work** (`Ownership.mods`; facade `carModsView`, `installMod`, `carEffects`, `addCarMods`):
- **Jobs.** One job per slot on your own car: tune-up $45, heavy-duty suspension $90, reinforced bumpers $120. These are placeholders until vehicles sends its ids.
- **Effects.** Multipliers (`accel`, `topSpeed`, `handling`, `crashDamage`) for the engine's vehicle model to apply. Gameplay sells, stores (in the owned-car record, so saves keep them) and reports them.
- **Respray.** The body-shop respray from the economy pass sits alongside.

**Vehicles' catalogue (4d123f1), integrated:**
- **The 13 jobs.** Ownership sells vehicles' 13 ids (rebuiltV8, policeEngine, fourBarrel, hdSuspension, policeBrakes, radialTyres, tintedGlass, hiddenCompartment, cbRadio, vinylRoof, magWheels, whitewallSwap, plateSwap) at the middle of their 1974 brackets ($85–$1,000), one per slot.
- **Physics** is vehicles': the engine calls `vehicle.installMod(id)` for each id in `g.installedMods(car)`.
- **What gameplay applies:**
  - **Tinted glass:** witnesses can't describe the occupants (`observe` drops sex, face, clothes, hat and gun when the car is tinted).
  - **A plate swap** re-plates the car, so old reports stop matching the plate.
  - **A vinyl roof, mag wheels, whitewalls and a CB antenna** are car features a witness can remember and police match (a new `vfeature` weight).
  - **A CB** lets you hear the police band (`hearsPoliceBand()`).
- **Vehicles' description is the truth.** `g.setVehicleDescription(car, vehicle.description())` replaces gameplay's stand-in words after a garage visit or at spawn.
- **A bug fixed along the way:** the player's appearance now reads the car's live record, so a respray or garage change reaches witnesses without getting out and back in. Before this, the look was a snapshot taken when you got in.
- **Not yet used:** the hidden compartment waits for a police car search; today trunks are searched only for bodies.

**Tests:** `shop_flow.test.ts` (5) runs on narrative's real content through the adapter: pieces from the strings, buy/try/wear and a save round trip, tailoring and the goods list, slot rules, and the permit. Plus `cars.test.ts` for car work.

**vs GTA V / VI / RDR2:**
- **Clothing.** GTA V and RDR2 sell pieces you mix, with try-on in the store. Ours does the same, and each look also changes what witnesses say: a wig and dark glasses are a disguise, a coat hides a gun, and a change clears the description on file.
- **Tailoring.** The 3-day order is RDR2-like (its tailor-made catalogue).
- **Guns.** GTA's Ammu-Nation sells to anyone; RDR2's gunsmiths don't care either. Ours puts the period's permit law in the way, with the fence as the illegal fast route.
- **Cars.** GTA V's car mods are a deep sink (Los Santos Customs). Ours has the frame and three jobs, waiting on vehicles' list.

## Luxury goods and the home ladder (narrative content/luxury.json, 2026-12-02)

`economy/luxury.ts` parses narrative's file (prices in dollars, rent strings such as "$45 a week" or "$2,100 equity share"). The facade sells the goods and runs the ladder: `loadLuxury`, `luxuryView(seller?)`, `buyLuxury(id, colour?)`, `ownsLux`, `wearingLux`, `homeLadder`, `moveIn(home, 'rent' | 'buy', garage?)`.

**Goods:**
- **Outfit goods** are clothing pieces at their seller (shop id `shop.lux.<seller>`): the bespoke suits, the camel and leather coats, the custom shoes, the panama. They have narrative's colours and tailoring days, and are bought, collected and worn through the clothing flow.
- **Everything else** (accessories, home, tools, gifts, experiences) is owned per lead.
- **Flags.** Every purchase sets the flag `<id>.<lead>` (e.g. `lux.watch_steel.char.teddy_arce`) for narrative's runtime, the UI and audio.

**Perks wired to gameplay's systems (measured or tested):**

| good | perk | where |
|---|---|---|
| lux.shoes_custom (worn) | +10% sprint | stamina drain ×1/1.1 (test: time to exhaustion goes up by more than 5%) |
| lux.suit_summer (worn) | no heat stain | concealment's `heatLook` is off |
| lux.hat_panama (worn) | the heat bites less | stamina reads 5°F cooler |
| lux.pinkie_ring (owned) | intimidation +1 in collections | the collections fail chance ×0.7 (test: fewer failures over 400 tries) |

**Perks left to other streams via the flag:**
- **Narrative:** suit_abramowitz's respect line, coat_camel in M24, cufflinks, the typewriter in M27, the gifts and the dinner.
- **UI:** watch_steel's minutes on the clock, watch_gold's engraving.
- **Audio:** coat_leather (no wet barks).
- **Engine:** camera_pro's framing.
- **No system yet:** luggage needs a carry-capacity system, hifi needs a mood system.
- **Not modelled:** the fur's $900 wholesale price from Nick's vault (one price per good for now).

**The home ladder** (all 6 homes taken):
- **Opening.** Each home opens by the story. The default check reads the flags `done:<mission>` and `act.<n>`; the mission runtime can replace `homeRequirementMet`.
- **Renting or buying.** Renting pays the first week or month up front, then rent is charged at each period's start from cash, then savings. Buying pays the price and no rent.
- **Garages.** The garage option adds its monthly price; the Murray Hill townhouse's is included.
- **Stash.** It holds `stash` kinds of thing (`Inventory.stashCap`), and you can't move into a smaller one with more than fits.
- **Eviction.** Two missed periods and the lock is changed (`evicted` notice).
- **Saves** keep the tenancy, the stash cap and the goods.

**Depth, rerun with the goods and homes in the catalogue:**
- **The $100–$1,000 band** went from 9 items to 30.
- **Coverage.** At hour 10 each lead can afford 47–49 of 50–52 personal goods, and the next want is a $7.8k showroom car.
- **Rent.** It's the first recurring cost that scales with the player's choices.

**vs GTA V / VI / RDR2:**
- **GTA V's safehouses** are bought outright, with no rent, and its jewellery and accessories are cosmetic.
- **RDR2's** goods are mostly cosmetic or camp upgrades.
- **Ours.** Rent can evict you, the stash size is a choice with weight (what's safe from a death or an arrest), and a third of the goods change how the systems treat you.

## Brands (NAMING.md, 2026-12-02)
Places keep their real names; every company, product or trade name is a ~75% parody from narrative's coming `content/brands.json`. Gameplay invents no brand strings of its own: `data/brands.ts` reads the table (an array or `{brands}`; entries `{id?, parody|name, real?, kind?, joke?, similarity?, ids|appliesTo}`) and `g.loadBrands(json)` renames by gameplay id:
- shops by id or place (`at`), items, weapons, and luxury sellers and goods (`luxuryView`);
- copy-on-rename, so one game's table never renames another's defaults;
- a similarity outside 0.6–0.85 is warned (NAMING.md: never ~95%);
- `g.displayName(id, fallback)` for anything else the UI shows (vendor brands, receipts).

Every purchase (shop item, clothing piece, luxury good) emits `notice {kind: 'receipt', receipt: {shopName, lines, total, day, minutes}}` with the parody shop name, for the UI to print.

**The real file** (narrative 591f38b, 99 entries with gameplay `ids`) is applied:
- Stores take their brand name in full (Baxter Lowe's menswear shows as Mercy's).
- A product keeps its model name: a maker's brand swaps only the maker inside it, so originals such as Hartwell keep their names.
- Originals (`similarity: null`) are not warned.

Luxury seller ids fold counters into their store: Ludwick Opticians' watch and camera counters become `shop.lux.ludwick_opticians`, and Kallis's jewellery case becomes `shop.lux.kallis_fur_salon`. A good may carry an explicit `sellerId`. Narrative 433c97d set it for the last three, so all 12 luxury sellers now resolve to a brand (the cobbler is Tomasic Custom Shoes).

## Feel benches: melee, cover, vehicle theft (2026-12-02)

Three headless benches, each against the reference feel. Reports: `docs/gameplay_melee_report.json`, `docs/gameplay_cover_report.json`, `docs/gameplay_carjack_report.json` (tools/gameplay/meleeBench.ts, coverBench.ts, carjackBench.ts).

**Melee:**
- **What changed.**
  - A light-punch string: in rhythm, the second punch winds up 15% faster, and the third is a finisher (×1.6 damage, ×2 poise, a push that can slam). The hit event's `combo` gives the step.
  - Heavies slam into what's behind as well as kicks.
  - Hit events now carry `dir` (direction of travel) and `heavy` for characters' `Character.hit(region, {from, heavy})`; ballistic hits are heavy at ≥ 40 damage.
- **Putting down a 90 hp brawler with fists:** 8–9 blows in 2.2–3.1 s (Delphine fastest, Nick slowest). Two or three of those are finishers when you keep pressing.
  - Mashing chains the combo as well as timed presses do: a press is accepted from 60% through the recovery, inside the combo window. That's GTA V's mash-friendliness on a phone, less timing-driven than RDR2.
  - Waiting for a full idle beat is about 20% slower.
- **NPC telegraphs:** light 0.38 s, kick 0.51 s, heavy 0.70 s.
  - A phone player reacting at 0.30 ± 0.08 s parries a light 53–80% of the time (Nick to Delphine) and blocks it 85%.
  - A heavy can't be parried on reaction: the press comes too early, and a heavy breaks a block. Its answer is the dodge, or a timed parry off the windup ring.
  - RDR2 telegraphs its big swings the same way.
- **Slams:** a kick drives someone into a wall up to 1.4 m behind them; a heavy or the finisher up to about 1.1 m.

**Cover:**
- **What changed.**
  - The snap reads the nearest alerted threat and prefers the side that shields you, with the reach raised to 3.2 m.
  - `coverSlide(±1)` moves along a face and round the corner onto the next face.
  - `coverSwapTarget(dir)` picks cover to cover: another object within 10 m in a 45° cone, never one that's open to the threat. `takeCoverAt(id)` takes it on arrival.
  - `coverState()` gives characters' `setCover` the height and side.
- **The shielded-snap rate went from 37% to 74%.** On a street of two cars, a newsstand, a mailbox and a stoop, with a gunman at random 10–25 m, landing on the side that shields you rose from 37% (stick only) to 74% (threat-aware). The rest are spots where nothing within reach shields you from that angle.
- **Sliding** covers a car's whole long side (5 points, 3.6 m) and rounds the corner.
- **Cover to cover** finds a target 99% of the time, all of them shielded, with a median dash of 5 m (GTA V's cover-to-cover is the reference).

**Vehicle theft:**
- **What changed.**
  - A carjacked driver's reaction now depends on your gun, the driver's nerve (sim's ped nerve) and the lead's menace (Nick).
  - A new `comply` reaction: hands up and out, then a witness.
  - A `fight` really starts a brawl (`startBrawl`; it used to do nothing).
  - A hot-wire retry after a stall takes half the time.
  - The hot-wire's time is on the tuning panel.
- **A locked parked car, to driving away** (slim jim at a phone player's timing, then the hot-wire):
  - **Teddy:** 7.2 s; 4.9 s if he smashes the window, which is heard 40 m away against a slim jim's 4 m.
  - **Nick:** 11.2 s, or 7.4 s smashing.
  - **On a 92°F day,** the 90th percentile is 9.9 s for Teddy and 19.6 s for Nick (22.4 s before the half-time retry).
  - GTA V's break-in plus hot-wire is a few seconds. Ours is deliberately slower, the 1974 tension of a dash without an immobiliser but with a stiff ignition. The device session should judge Nick's worst case on the panel.
- **Carjacked drivers:**
  - **At gunpoint:** they comply 36–57% of the time and fight 2–11%.
  - **Against bare hands:** a timid driver fights 13–18% of the time, a nervy one 41–46%.
  - GTA V drivers mostly bolt or get dragged out, and sometimes swing. Ours adds the hands-up witness, who reports once you're gone.

**Requests out:**
- **Sim:** a `hands_up` act for `pedAct` (the complying driver).
- **Characters:** `hit()` can take gameplay's `dir` and `heavy` as they are.
- **UI:** `combo` for the punch-string feedback.
- **Engine:** run the player to `coverSwapTarget`, then call `takeCoverAt`.

## Mission-design audit: all 32 missions against GTA V's mission craft (2026-12-02)

`tools/gameplay/missionAudit.ts` reads narrative's 32 mission files (claude/sharp-maxwell-jnb6hr) and writes `docs/gameplay_mission_audit.json` and the per-mission table `docs/gameplay_mission_audit.md`.

**The duration model (an estimate, stated plainly):**
- **Fights** keep their benched length: about a minute plus 20 s per target for a firefight, under a minute for a brawl.
- **Everything else** (travel, tails, dialogue) is scaled so each mission sums to narrative's own `durationMin`.
- **Branches** (`if`) count once.
- **Replay** is counted only where you can actually fail: a fight, a chase, a tail, a getaway, a sneak, or an escort with something to protect. A walk-and-talk doesn't count. The figure is from the checkpoint to the end of the failing objective, including the drive before it that you'd repeat.
- **Calibration.** Until the device session times real players, read the minutes as relative, not exact.

**Findings:**

| | act 1 | act 2 | act 3 |
|---|---|---|---|
| missions | 9 | 12 | 11 |
| mean worst replay (min) | 2.8 | 4.0 | 1.9 |
| over the 2-minute target | 5 | 8 | 4 |
| mean difficulty | 2.7 | 2.9 | 2.8 |

1. **Checkpoints: 17 of 32 missions make you replay more than 2 minutes after a fail.**
   - **Nearly all the worst cases are one long failable objective:** Lunch Counter's 7-minute tail, Cold Storage's brownout getaway, Surcharge's three tails, and the long chases in Five AM, Margin Call and Partners Meeting. GTA V puts a checkpoint mid-tail and mid-getaway.
   - **Fix (content):** a `checkpointAfterMarker` on each listed objective. The table names them.
   - **Fix (runtime, engine):** a mission runtime that saves a mid-objective checkpoint every ~90 s of a follow, chase, escort or getaway (target position, elapsed time, heat) would cover the rest without content edits.
   - **Skipping on retry:** skipping already-heard dialogue on a retry (GTA V's rule) saves little here, 0.1–0.3 min on average. The cost is in the playing, not the talking.
2. **Fail states: 6 gaps.**
   - **Chases that can't be lost:** Hack o6b, Margin Call o4b and Partners Meeting o5b have no `target_lost`; Five AM's race has no outcome for losing.
   - **A tail that must stay unseen** has no consequence for being seen (Independence Day o6).
   - **A `spotted` fail with nothing marked as the sneak** (Contact Sheet, Contact Prints, Carbon Copy): the runtime can't know when being seen counts. Contact Sheet's tails o3 and o6 need `avoidSpottedM`.
3. **The difficulty curve is flat by act** (2.7 → 2.9 → 2.8), with peaks in the right places:
   - the Act 1 finale (Independence Day, 7.2);
   - the midpoint set piece (Cold Storage, 7.5);
   - Fire Watch;
   - the finale (Labor Day).
   GTA V's acts escalate their baseline as well as their peaks. Here several Act 3 missions have nothing to fail (The Car, Closing, Rewiring). That's a story choice, but it means Act 3's non-finale missions are easier than Act 1's.
   - **The one early spike** is Contact Sheet (#5: two tails, two photos and an evade, 5.4 against 2.0 for the three before it). Consider making one of its tails generous.
4. **Phone clarity: clean.** Every objective line is 42 characters or fewer, and travel lines name the place.
5. **Verb use across the 32:**
   - **Overused:** melee 11 (a third of the story).
   - **Light:** firefight 6, tails 6, photo 7, chase 5, evade 5, stealth 4, cover 4.
   - **Used once:** race (Five AM) and getaway (Cold Storage).
   - **Broken promise:** Five AM's variety note promises a brawl that no objective has.
   - GTA V's variety is in mixing a mission's verbs. Moving two of the eleven brawls to a getaway or a race in Act 2 or 3 (both systems are built and benched) would spread the variety.

**Mid-objective checkpoints, built (oversight's call):** `missions/runtime.ts` RetryState is a pure, tested helper, with the facade wrappers `midCheckpoint`, `retryFromMid`, `dialogueHeard` and `skipDialogue` (engine request 20).
- **When it saves:** every 90 s of a tail, chase, escort, evade or getaway, when it's safe (target within 80% of the leash, hp ≥ 30%).
- **What it saves:** the player and target pose, the heat, the elapsed time and gameplay's whole state.
- **Skip-on-retry:** it remembers heard lines.
- **Effect (the audit's auto column):** missions replaying more than 2 min after a fail drop from **17 to 9**. Mean worst replay goes 2.8 → 2.2 in Act 1, 4.0 → 1.7 in Act 2, and 1.9 → 1.6 in Act 3.
- **What's left:** the 9 remaining are a drive followed by a fight, which needs a scripted checkpoint before the fight.

**Narrative's fixes applied (42f6f41), re-audited:**
- **Checkpoints:** narrative added scripted mid-checkpoints, and gameplay's runtime honours them (`midCheckpoint` with `progress`). With the 90 s auto-checkpoints as well, only **2 of 32** missions still replay more than 2 minutes: five_am, whose new conditional brawl o2d needs a checkpoint, and cold_storage at 2.3 min. That's down from 17.
- **Fail states:** all six gaps closed:
  - chase outcomes via `chaseOutcome`, including inverted chases with a `caught` fail;
  - grace spots in stealth;
  - `avoidSpottedM` marked on the sneaks;
  - Five AM's lost race unlocks the brawl instead of failing.
- **Verbs:** melee 11 → 10, race 1 → 2, getaway 1 → 3.
- **Act 3 baseline:** still at Act 1's level. Narrative kept The Car, Closing and Rewiring as breathers by choice; the raises I suggested for the other Act 3 missions are with narrative.

**Narrative's second round (be5e3c2), re-audited:**
- **Checkpoints** before every fight a drive or tail leads into.
- **Act 3 raised:**
  - harder getaways (The Address, Flip);
  - armed crews (Exposure, Lease, Shoebox);
  - two waves in The March;
  - a 90 s window in The Car.
- **The curve now rises where it should.** Leaving out narrative's deliberate breathers (Yes, Rewiring, Closing), mean difficulty is 3.5 in Act 1, 3.3 in Act 2 and 4.4 in Act 3.
- **Replays:** 3 missions still replay more than 2 min with the automatic checkpoints. five_am (the conditional brawl o2d after the race) and the_car (the new timed run, o3) each need a checkpoint at that objective; cold_storage is at 2.3.
- **Fail-state gaps:** 0.

**Asks out (the first round):**
- **Narrative:**
  - the scripted checkpoints before fights (surcharge, contact_sheet, the_club, tax_day, cold_storage, shoebox, flip, fire_watch, the_ledger);
  - the six fail-state gaps;
  - Five AM's brawl;
  - optionally, one Act 2 or 3 mission per act trading a brawl for a getaway or race;
  - an Act 3 difficulty floor.
- **Engine:**
  - automatic mid-objective checkpoints (follow, chase, escort, getaway) every ~90 s;
  - skip seen dialogue on retry.

## Vehicle combat and 1974 pursuit (2026-12-02)

Bench: `tools/gameplay/vehicleBench.ts` writes `docs/gameplay_vehicle_report.json`. Tests: `vehicle_combat.test.ts` (4).

**Drive-by by seat** (`driveByArc`):
- **The arcs.** A 1974 car is left-hand drive. Each seat shoots out of its own side at 30°–150° off the nose. Across the car (the driver out of the passenger window, or the reverse) it's only 65°–115°, with spread ×1.5. Nothing goes through the windscreen or out of the back.
- **Touch lock-on** only picks what the window can reach.
- **Hit chances, one round on a man, aiming** (service revolver; the SMG is a little worse per round):

| | 8 m | 15 m | 25 m |
|---|---|---|---|
| own side, parked | 100% | 50% | 17–20% |
| own side, 12 m/s | 25% | 7% | 3% |
| across the car, parked | 77% | 22% | 7–9% |
| across the car, 12 m/s | 11% | 3% | 1% |

Shooting on the move is a spray, as in GTA V. The place for it is close and slow, or the passenger's job.

**The passenger gunner** (`setGunner`, `gunnerTarget`):
- **How it works.** A companion riding with you fires in bursts of three (a 0.9 s pause, 0.8 s to settle on a new target), out of the passenger side only. At a car he aims for the tyres; at a person, the chest. Rounds go through ballistics, so tyres, the engine block and bodies all count, and the crimes are his.
- **Measured, time to the first tyre** on a car beside you (single runs, the target not moving itself):
  - parked or close: about 1 s at any skill;
  - at 12 m/s and 15 m: 0.8–1.3 s;
  - at 12 m/s and 25 m: 6.3 s for skill 0.6–0.9, 17 s for skill 0.4.
- GTA V's story partners disable a car in a few seconds; ours lands there at chase range.

**Engine block:** rounds into a car's engine block emit `notice {kind: 'engineHit', vehicleId, damage, shooter}` for vehicles' damage model (steam, then a dead engine). Tyres were already `tyreShot`.

**Rams** (`carCollision` → `ramOutcome`):
- **PIT:** into the target's rear quarter at 10°–50° off its line, closing at 3 m/s or more, with the target doing 8 m/s or more. It spins and stalls 3 s.
- **T-bone:** into the side, closing at 9 m/s or more. A 6 s stall.
- **Shunt:** square from behind, closing at 6 m/s or more. No spin.
- A takedown involving the player is a `takedown` notice, and ramming a police car is assault on an officer.

**1974 pursuit:**
- **No helicopters at any tier**, not even for a dead cop. The top tier is now four sector cars and three roadblocks; officer-down keeps its surge without the helicopter.
- **Ramming.** On a violent case (sector-car heat and up) with the suspect driving fast, the second car's role becomes `ram` instead of tailing. The sim drives a `ram` goal once it sets `supportsRam`; until then it falls back to boxing in. Cutoff cars still run for the corners ahead, and roadblock units close them at tier 4 and up.

**vs GTA V / VI / RDR2:**
- **Drive-by seats:** GTA V limits drive-bys by seat the same way; RDR2 has wagon-seat shooting.
- **Partner shooting:** GTA V's story chases put the partner on the gun, as ours does. Ours aims for tyres, so a chase can end with the car stopped, not just with a body count.
- **No helicopters** is the period, and it moves the escalation onto the street: more radio cars, closed corners and rams. GTA V's PIT is the model for the ram.

**Asks out:**
- **Vehicles:** apply `engineHit` and `tyreShot`; report car-on-car contacts to `g.carCollision` (contact zone on the target, closing speed, heading difference, target speed).
- **Sim:** a `ram` goal (set `supportsRam`).
- **Engine:** the passenger seat in `setContext({vehicle: {…, seat}})`; story chases call `setGunner` and `gunnerTarget`.

## Decisions (and why)

- **No child characters anywhere** (user rule, relayed by oversight 2026-11-27). None exist or spawn: no sim ped, no stand-in ped, no content. Gameplay keeps a `child` guard purely as a safety net (dead code by design): a ped flagged `child` would get no hitbox, no melee, no impact damage, no body and no witness role. `bodies.test.ts` asserts no spawned ped is flagged `child`, and that the guard holds.

- **Money scale, user decision of 2026-11-26, relayed by oversight, verbatim: "Yes, but in GTA VI you can really rack up money. Like 10s of thousands".** Oversight added these terms:
  - everyday 1974 prices stay real;
  - missions pay hundreds to low thousands, and the big jobs $10k–$50k+;
  - street work stays modest, while risky crime scales with its risk;
  - property is re-priced: starters in the low thousands, mid $10–25k, big $50–150k+;
  - premium cars and luxuries are sinks worth chasing.

  Narrative set mission pay (f0a96c9; `rewards.moneyByLead`, with `moneyIf` for choice outcomes). Gameplay reads it through `economy/story.ts` and runs the simulation on it.
- **The headless core has no three.js:** tests run in Node and the engine can wire it into its
  own loop.
- **Money in integer cents:** 10¢ calls and 25¢ coffees; floats drift.
- **The head is lethal for NPCs, doubled for the player:** fair on a phone. Bleeding never kills
  the player (it stops at 10% hp as a warning); NPCs can bleed out.
- **NPC melee telegraphs = 1.2× + 0.22 s:** human reaction time on a touchscreen.
- **Attack tokens:** a squad can't all shoot you at once. The rest suppress or flank, and that's
  readable.
- **A crime counts once per report,** however many people saw it. A report merges accounts;
  severity doesn't multiply.
- **A gun in hand, or one too big for the outfit, is visible** and is reported as menacing. That
  makes clothes matter twice: description and concealment.
- **Officer-down** (user decision: "Fully lethal everywhere"):
  - always discovered after 45 s of radio silence, even unwitnessed (with no description);
  - citywide, can't be bribed or desk-dealt, decays at 0.12× the normal rate;
  - surge response;
  - no mission fail by itself, per the user's clarification. Missions fail on `essentialKilled`.
- **Lead stats:** narrative's proposal accepted (narrative 11) with the 1–10 → schema mapping
  sent to narrative. Payroll gives Nick cheaper bribes and a better roll, never a guarantee;
  honest cops stay honest.
- **Weapon names:**
  - "Tarrant" was renamed because it's too close to the historic maker Tranter;
  - "Ranger" was renamed because Winchester and others use it.

  See `docs/WEAPON_REGISTRY.md`.

## Next (milestone plan, including the oversight docs)
- **Rapier import point (ENGINE_RESPONSES E13).** Once `src/shared/rapier.ts` lands on the engine branch, switch the only two gameplay Rapier imports to it: `scene/GameplayScene.ts` and `scene/RapierWorldQuery.ts`. Two wasm instances can't share a physics world. The headless core imports no Rapier.
- **Swap the `?gameplay=1` touch buttons for the UI's `TouchLayout`.** Wait until the engine branch has merged `claude/ui-cinematics` (touch layer at 8ba6729 or later); merge order is engine → UI → gameplay, so gameplay must not merge the UI branch itself. The adapter is the UI chat's, with two corrections: `lockables: () => g.lockables().map((l) => ({ id: l.id, x: l.chest[0], y: l.chest[1], z: l.chest[2] }))`, because `chest` is a V3 tuple; and `locked: () => g.aimer.locked`, because it is already an id. `configure` maps to `g.setContext({ fireMode, gyro: c.gyro !== 'off' }); g.setAssist(c.aimAssist)`.
1. **Integration with the engine** (ENGINE_REQUESTS 1–3, 7, 12) and merging narrative's
   systems content. That means adapters for `content/items`, `shops.json`,
   `police/precincts.json` (dollars → cents, `precinct.*` ids) and the radio bark templates.
2. **Economy** (ECONOMY.md):
   - jobs, crime, gambling, property and loans runtime (a helper is building the module; I
     review balance);
   - the 20-hour headless money simulation against the hourly targets.
3. **Chases with the sim** (CORE_SYSTEMS §1), against sim's police agent API
   (ENGINE_REQUESTS 8):
   - foot chases on the walk graph, box-in, intersection blocks;
   - fire escapes and interiors (Interiors `markers`/`inside()`);
   - questioning witnesses, searching parked cars.
4. **Arrest presentation:** cuffs → back seat → booking reel-cut; a lawyer from the precinct
   payphone; the bail-out character switch (engine).
5. **Vehicles:** condition and failure modes fed to the vehicles API, shooting from cars
   (drive-by arcs), ramming damage, trunk UI.
6. **HOMES_AND_CARS:** buying cars (lot, classifieds, haggling), titles and plates,
   alternate-side tickets, the pound and the boot, garages, home upgrades (AC → rest quality).
7. **FEATURE_AUDIT lines:**
   - stealth: crouch, noise, takedowns, crowd hiding using `crowdCover`;
   - fire: molotovs, spread to props, fire engines;
   - fast travel: cabs and the subway (fare evasion as a witnessed crime, the third rail);
   - drunk effects, the boxing gym, barbers and tailors;
   - the stats and completion feed to the UI chat;
   - original arcade games last.
8. **Perf:** cut allocations in the AI/police think loops (the rare max spikes), and a
   real-phone measurement with `?gameplay=1&hud=1`.

## Arcade measurements (`arcade.test.ts`, deterministic bots)
- **Night Owl:** a simple flipping bot lasts 52 s and scores 42,060 a game (8 seeds). With no flipping it's 12 s and 861, so skill matters.
- **Drain mix:**
  - The first layout drained 77% of balls down the outlanes, because wall-huggers went straight in.
  - Fixes: an orbit-exit deflector, slanted rubbers above the outlanes, a narrow outlane with an inlane guide to each flipper, and slings that only kick from the face.
  - Now: 23% outlane, 75% between the flippers. That's harsh but fair for an EM table played by a crude bot.
- **Dead-Eye:** aimed play scores 2,425 at a 90% hit rate, against 525 for random shots.
- **Not measured:** feel on a real phone, which needs a playtest. The bot's flipper timing isn't a person's.

## Known issues
- The stand-in sim walks in straight lines; police cars in the test scene drive straight down
  the block. The real sim's lanes and walk graph fix this (ENGINE_REQUESTS 8).
- City colliders have no materials (all brick/asphalt), so storefront glass only exists where
  gameplay places a `storefront_glass` prop (ENGINE_REQUESTS 5).
- The parked radio car's collision box stays where it was parked if the unit drives off (test
  scene only).
- In the test scene the player capsule can clip into a car while sliding along cover. The slide
  pull-in needs a collision check.
- Overlay labels overlap when enemies bunch up (debug only).
- There are no animations: poses are rigid stand-ins (the characters stream owns them;
  ENGINE_REQUESTS 9).

## Honest critique (from the recorded frames and the headless runs, 2026-11-26)

### What already feels like a 2031 open world (the systems)
- **The police are knowledge, not a meter.**
  - Frames 08–11: one shot on W 31st St sends people scattering; one breaks for the call box, and
    you can watch the red line of their run.
  - The report says what they saw ("…male, thirties, medium build, white short-sleeve shirt,
    brown slacks, may be armed…"), and the radio says it back to you.
  - Units come out of the actual station house on that block, with sight cones on the ground.
  - Change the shirt and they walk past you (frame 15).
  - Nothing here is a copied mechanic, and it plays like 1974.
- **Bribes have texture.**
  - $10 for a shots-fired report is refused with a line, and $150 to a cop in a house on the pad
    makes the report vanish (frames 13–14).
  - An honest cop takes offence, and the report gets worse.
  - Nick's Payroll and Delphine's photo of a cop with his hand out are real rules, not flavour
    text.
- **Gunfights have intent.**
  - Frames 01–04: the crew spreads into cover, the non-token shooters suppress the car instead of
    all firing at once, one flanks, and they bark it.
  - Rounds come through the car door (the HUD shows him bleeding behind it), and the engine block
    is the safe spot.
  - Losing two men breaks the rest: one runs ("Forget this!"), one gives up.
- **The rules are consistent.**
  - A gun in hand or too big for your clothes is visible, and is reported as a gun seen.
  - Teddy in shirtsleeves can't hide a service revolver; a windbreaker can.
  - Five witnesses to one shot make one shots-fired report.
  - A dead cop is found by radio silence even when nobody saw it.
  - Several of these came out of bugs the frames exposed, and they're now covered by tests.
- **The fairness work is measurable:**
  - NPC melee telegraphs are long enough to parry on a phone (`ai.test`);
  - first shots from a new angle miss;
  - touch lock-on wins a fight with the camera pointed at the sky (`touch.test`).

### What still looks and feels like a prototype
- **Today's integrations are tested only against fakes.** That covers:
  - the pursuit roles (tail, box, corner cut-offs);
  - the sim's responders and the metered cab;
  - the touch-control hooks;
  - doors and talk.

  Every one passes against stand-ins with the published shapes. None has run with the real sim, UI or interiors code, because those branches aren't merged into the engine branch yet. Corner cut-offs use a ±250 m placeholder for intersections until sim provides real ones.
- **The arcade is played by bots, not people.** Night Owl's physics is plausible and skill shows in the numbers, but the cabinet art is a plain 2D canvas. Flipper feel on a phone (touch latency, flip strength) needs a human playtest.
- **The economy curve meets the user's "small early, big late" decision,** but no single lead reaches a mid-tier business in 20 hours. Whether that's right depends on playtests and narrative's mission pay.
- **Presentation is placeholder:**
  - capsule-and-box people with rigid poses, no animation, no ragdoll;
  - block-out cars; flat-shaded city; WebGL2 in software rendering.
  - Melee in particular reads poorly as stills (frame 06): without the characters stream's
    animations a parry is just a colour change, and *weighty* hits need hit-stop, camera
    impulse, sound and a stagger animation.
- **Locomotion of others is fake:**
  - the stand-in sim walks in straight lines;
  - police cars drive down the middle of the block and through parked cars;
  - foot cops don't use the sidewalk graph.

  Chases are only a centrepiece once the sim's police agents exist (ENGINE_REQUESTS 8).
- **Cameras:** the test scene's camera clips into the player and walls when he faces a cop at
  close range (frames 12–14, 16). The engine's camera work isn't mine, but encounters will need
  a framed two-shot.
- **The HUD is honest but busy:**
  - with debug overlays on, the labels overlap when enemies bunch up;
  - three stacked subtitles ("Someone's running for the call box." twice) should merge;
  - the encounter panel covers the cop it's about.
- **The diegetic police UI is half there:** the radio line and the witness marker work. The
  minimap cones live in a debug radar until the engine's minimap layer exists (ENGINE_REQUESTS 4).
- **The economy runs at the "tens of thousands" scale (user decision, above).** All figures come from the simulation on narrative's story pay (`economy_sim.test.ts` writes `shots/gameplay/economy_curve.json`).
  - **Missions:** $106,300 over an 8.7 h critical path, about $12.2k per real hour of mission play, in lumps:
    - the Cold Storage heist pays Nick $25k;
    - the finale pays each lead $6k;
    - the choice outcomes add up to +$40k.
  - **Free roam, per real hour (sustained, supply-limited):**
    - street work stays 1974-real: cab $65, garment $56, register $56, pickpocket $78;
    - risky crime scales: hijack $1,101, collections $837, burglary $597, safes $495, chop $230;
    - so missions are 11× the best crime (asserted below 0.25×).
  - **Property is priced by payback in real hours of play:**
    - newsstand $1,200 (3.6 h), laundromat $3,500 (6.3 h);
    - pool hall $10k (9.8 h), diner $16k (10.7 h);
    - Deuce arcade $50k (17.7 h), garage $65k (19.4 h), rooming house $90k (21.9 h), and Nick's supper club $150k (25.5 h), the last and dearest.
    - Weekly trouble scales with the business.
  - **Sinks:** a showroom with new cars ($7.8k coupe, $9.5k luxury sedan, $16.5k limousine), the tailor and a gold watch. Rent, clothes, guns and tokens stay at period prices.
  - **The 25 h run (narrative 0912179; seed 1974; asserted across 5 seeds, typical and best-choice play):**
    - Inputs:
      - story pay of $112,300 gross, with Act 1 front-loaded;
      - Brownout's $6k is a debt, repaid automatically from Nick's next income (Cold Storage);
      - 52 one-off side pieces ($42.9k in all; the $5k+ jobs open from Act 2, and their heat sometimes costs a bribe). A side-content player takes about half their free-roam turns on them, about 20–30 pieces in 25 h.
    - Results:
      - the starter at 1.3–3.3 h;
      - mid tier at 8.6 / 8.6 / 8.7 / 8.9 / 11.4 h;
      - with the best-paying choices, the Deuce arcade at 20.2–21.4 h; typical play buys nothing big before 18 h;
      - the story ends at about 22 h;
      - story-end net worth $114–125k in typical play, about $34–49k Teddy, $22–28k Delphine and $42–54k Nick (narrative b5dd122), after a premium car, suits and a watch.
  - **No runaway:** a free-roam-only grinder makes under 25% of what the story pays in the same 25 h.
  - **Wired into `Gameplay`:** `g.economy.attempt(lead, activity)`. Its crimes go through the
    witness system, and it's saved in gameplay's section. It isn't in the test scene's UI yet.
- **Content: placeholders by default; narrative's content on request.** `?gameplay=1&content=narrative` runs the scene on narrative's items, guns, shops and precincts through the adapter. It reads the real `/content` files once narrative's branch is merged, and gameplay's test snapshot until then; both load lazily. The snapshot matched narrative's latest files on 2026-11-26. Frames 18–19 show their shops, names and 1974 prices in the browser. Gameplay's archetype guns stay registered so NPC loadouts resolve. It isn't the default yet, because the recorded scenarios and the director script still use placeholder IDs.
- **Perf is CPU-only and partly contended:**
  - the clean bench meets budgets with margin;
  - rare single-frame spikes (JIT/GC) are unexplained beyond that;
  - there's no phone measurement yet.

## Honest critique, revisited (2026-12-09, from the real engine)
The first-hour bot now plays the real build, rendered: title → M1 → elevator → sleep → M2 → sleep. That changes the picture above in both directions.

### Better than the 11-26 critique said
- **The integrations are real now.** The chase runs on sim's real cruisers and lanes (pursuitHeadless). The engine's doors, interiors, elevators, the bed and sleep, and the mission runtime are all driven by gameplay in the live build. The "tested only against fakes" item is closed.
- **The police and witness model holds up live.** No pass has started wanted. Five escort legs through Herald Square crowds raised no false reports, and the per-precinct reports read correctly in the HUD.
- **Failures are contained.** A bad report used to black out the iPhone. Now one malformed field just gives a vaguer description, and a frame error is counted and noticed without stopping the frame. Engine added the same guard around every stream.

### Worse than it said, found only by playing the real build
- **Melee never connected in the real engine until today.** Engine bodies stop about 1.6 m apart, and fists reach 1.45 m. Every headless melee test placed the fighters closer than real bodies can get. The lock-on lunge (adc969d5) fixes it, but it shows how far the unit tests' geometry had drifted from the real one.
- **Interiors broke assumptions made for streets.**
  - Fights spawned behind walls and counters.
  - The AI walked through walls when cornered, and picked cover on the street outside.
  - A held-up gunman wandered out of the door.
  - All of this is fixed and tested now (4e6aa0ee, 26b8359a, 3383a6c5, 6d3c5c01, a1f2d375), but these were first-hour blockers that no headless scene caught.
- **The leak.** Every pedestrian ever seen stayed in gameplay's tables, so the frame cost grew for the whole session. It's fixed (bf95c19e), but an hour of play would have shown it on any phone.
- **Feel is still unproven on a person.**
  - All the evidence is bots at 2 fps under software rendering.
  - Nobody has yet thrown a punch on a phone and judged the lunge, the stagger or the hold-up timing.
  - The tuning panel is wired for that playtest.
- **The chase lost its 1974 signature.** After sim's traffic changes, cruisers no longer run the one-ways: 0/6 wrong-way runs (it was 3/6). The get-away time hasn't moved, but the chase reads more generic. It's with sim.

### The bar
The systems are where a 2031 game needs them. The real gap is the same as on 11-26, now measured: whether it feels right in a player's hands, plus presentation (animation weight, the camera in tight rooms, voice timing). Those need a human playtest on device and the characters and camera streams, not more gameplay code.

## Live smoke of the real game, and street furniture (2026-12-02)
- **The smoke.** Engine build 2eed931d, run headless by `tools/gameplay/liveSmoke.cjs`; report in `docs/gameplay_live_smoke.md`.
  - The biggest find: the police were dead in the real game. Witnesses saw crimes but had no call box to run to.
  - Fixed on gameplay's side: `loadNarrativeContent` reads `data/furniture.json`, and `Gameplay` binds it on its first update (`props/furniture.ts`, `bindFurniture`, `removeProp`).
  - Call boxes and payphones (410) are report points city-wide. Breakable props and cover stream in within 150 m and drop past 210 m.
  - Live: a report at ≤15 s, units at 30–45 s. Tests: `furniture.test.ts` (3). 272 pass in all.
- **Still dead in the real game:** death and arrest (no hospital, custody or retry), shop screens, receipts, the lead-switch cash, the tuning panel, prop damage visuals, heavy melee and cover slide, and traffic cars. All are filed as engine request #23 with the exact calls.
- **vs GTA V / RDR2:** both cut to the hospital or the station with the bill. Ours does the accounting but not the presentation until #23.1.

## Touch ergonomics on an iPhone 17 Pro (2026-12-02)
- **The measurement.** `tools/gameplay/touchErgo.cjs` measures the live TouchLayout per state, with sizes in pt and mm, thumb reach from a grip model, the safe areas, overlaps, and HUD collisions. Report: `docs/gameplay_touch_ergo.md`; diagrams: `docs/touch_ergo/`.
- **Blocker, sent to UI:** the context, weapon and drive-by buttons never appear on touch. `TouchLayout.ts:61` reads `host.touch` before gameplay exists, so a phone player can't talk, open doors or get into a car.
- **Worst ergonomics:**
  - Exit sits 3 pt above the slide-up gas pedal, and the hand brake 12 pt above the brake.
  - The district card covers the action cluster.
  - The full-screen button is 36 pt and the reason every state is over the brief's six elements.
- **What holds:**
  - stable positions;
  - no overlaps;
  - everything inside the safe areas;
  - primary buttons within 36 mm of the thumb.

## First-hour onboarding: the audit, combat objectives played, disarm, first-need teaching (2026-12-02)
- **The audit** is `docs/gameplay_onboarding_audit.md`: a verb table against GTA V's and RDR2's openings, with fixes sent to narrative, UI and engine. The headline: on a phone the first hour can't teach anything today:
  - there is no help layer on touch;
  - the engine auto-completes combat and photo objectives;
  - disarm, crouch and photo don't exist on touch.
- **Combat objectives** (`missions/combat.ts`; facade `beginCombatObjective(o, anchor, yaw)`, `combatObjectiveState()`, `endCombatObjective()`). One of narrative's objectives becomes spawned fighters:
  - modes melee, takedown, firefight, survive and defend;
  - waves;
  - `protect`;
  - the player gets the objective's `weapons`.
  - Archetypes for the 10 named in the missions live in a gameplay table until narrative's data carries them.
- **Takedown (M1's stick-up):**
  - The gunman holds you up: gun on you, no shot, until you hit him, he's hit, or you draw.
  - A heavy blow or a counter **disarms** him. The gun lands a metre off, and he's left with his fists, shaken.
  - The gun is picked up through the context button, then `loot()`.
- **Teaching** (`meta/teach.ts`): `teach {verb}` once at the first need, `taught {verb}` once at the first use, persisted in the save.
  - Verbs: sprint (after 20 m walked), alt_talk, melee, heavy (after two light blows land), disarm, lock_on, cover, drive, witness (a witness heading for a box), heat, crouch, pick_up.
  - UI's help cards read them.
- **Tests:** `combat_objective.test.ts` (6). 278 pass in all.
- **vs GTA V / RDR2:**
  - Both teach at the moment of need and hold the box until the verb is done. `teach` and `taught` give UI exactly that pair.
  - RDR2 has disarm; GTA V doesn't. Ours fits the period: a 1974 stick-up is a gun at arm's length, so the lesson is to close the distance and take it.

## Pursuit bench on sim's wrong-way runs (sim 4005aaf vs 1e294c7), 2026-12-02
- **Setup:** `tools/gameplay/pursuitHeadless.ts`, 6 chases × 4 min per seed (1974 and 7). Each run is the real sim on the real lane graph, with gameplay's pursuit roles, a kinematic stolen car at 13 m/s and 4 radio cars. Reports: `docs/pursuit/`.
- **Bench fixes:** a dead-end lane no longer crashes a run (the car continues on the nearest lane starting within 40 m). New metrics: mean tail (the nearest unit during a pursuit) and wrong-way runs.

| Sim | Seed | Mean tail | Wrong-way runs | Seen share | Intercepts | Got away (median) |
|---|---|---|---|---|---|---|
| before (1e294c7) | 1974 | 89 m | 0 | 0.22 | 15 | 5/6 (56 s) |
| wrong-way (4005aaf) | 1974 | 89 m | 1 | 0.22 | 15 | 5/6 (56 s) |
| before | 7 | 96 m | 0 | 0.16 | 9 | 5/6 (56 s) |
| wrong-way | 7 | 96 m | 0 | 0.16 | 9 | 5/6 (56 s) |

- **Result: no measurable change on real streets** (1 run in 12 chases; role counts identical). Sim's own bench showed 312 → 282 m with a target that ignores lights.
- **Why, from the data:**
  - Contraflow is only considered in `mode === 'pursue'`. Gameplay sends `pursue` only to tails, and chases go to `search` quickly (median getaway 56 s).
  - The cutoff cars race to corners with `goto urgent` and the siren on. There, a one-block wrong-way run pays most, and it's excluded.
  - Cutoff time was 4,081 role-frames against 4,337 for tails on seed 1974, so it isn't a small share.
- **Ask to sim:** consider contraflow for `goto` with `urgent` and the siren on (the cutoff role), and for `boxIn`.

## Integration round: rams, witnesses on screen, narrative's fight stats (2026-12-02)
- **Police rams** (sim 4a6ec45):
  - `supportsRam` is on. The violent-case second car gets the sim's `ram` goal.
  - The sim's `policeRam` contact runs through `carCollision`, so a PIT or a T-bone on the player's car is a takedown notice.
  - Cutoff cars now ask the sim to park across the lanes on arrival (`goto {block: true}`).
- **Witnesses for UI:**
  - `g.witnessMarks()` lists each man heading to report you (or on the phone), where he is, and the box, payphone or radio car he's heading for.
  - Closing on one, the context button offers **Lean on him** (intimidate); held, **Pay him off, $20**. These are narrative M1 o7b's verbs.
- **Fight stats from narrative:** the content loader reads `content/npc_archetypes/*.json`, and each archetype's `combat` block {weapon, hp, nerve, surrender} wins over gameplay's table.
  - Weapon items resolve through the registry.
  - Nerve sets bravery.
  - `surrender: false` means he runs at the end of his nerve; he never puts his hands up.
- **Tests:** `witness_ui.test.ts` (2), plus one each in combat_objective and simAdapter. 283 pass in all.

## Beat cops, no helicopters, The Runaway from the Garden (2026-12-03)
- **No helicopters at all.** The `helicopter` unit kind is gone; before, no tier dispatched one, but the kind still existed and could be added. A test escalates a chase to the top tier, with an officer down, and asserts nothing is in the air.
- **Beat posts:** `registerBeatPosts(resolve)` puts nine men on foot through the engine's corner resolver (`BEAT_POSTS`).
  - Four fixed posts: Herald Square, Penn Station, Times Square and Madison Square.
  - Five walking beats: 8th Ave 34th–42nd, 7th Ave 23rd–31st, 6th Ave 35th–42nd, Broadway 26th–33rd and 5th Ave 26th–36th. They walk out and back at a stroll, pausing at each end, and the sim walks them through `goto` when it drives the police.
  - Before this, the live game had no street cop until a report came in.
- **The Runaway from the Garden** (narrative `garden_runaway.json`, sim c58fcb72), in `missions/horse.ts` and the facade:
  - **Herd** (`bindHorse`, `beginHerd`, `herdState`): she walks away from the player. Within 6 m she's lured 5 m directly away, kept inside the avenue's lane box with soft walls. She pauses 3 s at each cross street (the cue to get to her north side). Done within 15 m of 33rd. Bolts never fail.
  - **Soothe** (`beginSoothe`, `sootheState`, and the context button "Soothe her"): 12 s beside her at a walk, or 24 s without the counter sugar (`item.sugar_cubes`, used up). Gunfire, a horn within 15 m or a sprint halves the progress.
  - **Lead** (`leadHorse`, and the context button "Take the halter"): she follows at a walk; a sprint drops the halter.
  - **Barks** use narrative's keys (start, bolt, corner, rack, cab, done) in pool `horse`.
- **Tests:** `beat_posts.test.ts` (2), `horse.test.ts` (2), and the helicopter check. 292 pass in all.
- **vs RDR2:** the same three verbs as RDR2's horse handling (approach slow, soothe, lead by the halter), without riding: in 1974 Manhattan she's a problem on Seventh Avenue, not a mount.

## Gunplay asks, collectibles (2026-12-03)
- **Ballistics:** a shooter's rounds skip only his own car (body, engine block, tyres). AI rounds now hit the car the player drives, and him through the shell. `impact` events carry the surface `normal`. Test: `own_vehicle.test.ts` (2).
- **Collectibles** (`meta/collectibles.ts`; facade `addCollectibles`, `collectibleGlints`, and the context button "Pick up the …"):
  - Hollis's 20 postcards (narrative content/collectibles/hollis_postcards.json) and a goto's scattered `collect` items.
  - The engine resolves narrative's `at` to positions.
  - A spot glints within 6 m and is picked up within 1.5 m. It gives the item (unknown quest items are registered on the fly), and a `collected` notice carries narrative's line and speaker.
  - What's been picked up is saved and never comes back. Test: `collectibles.test.ts`. 295 pass in all.
- **Visual smoke** on engine 5ce60b10: 7/7, with dropped guns drawn.

## Narrative's random events: the director, outcomes, the cart fire (2026-12-03)
- **The director** (`meta/randomEvents.ts`; facade `loadEventTriggers`, `setStory`, `randomEventEnded`, notice `randomEvent {id, spec, spot}`):
  - Gameplay decides when and where one of narrative's six repeatable events fires. The engine resolves the spots.
  - A spot must be within `radius`, inside the time window (which can wrap midnight). The player must have no heat and not be in a story mission, and the story must be at act `minActs` or later.
  - Each event has its own cooldown. The group allows one live event at a time, 6 min between any two, and never within 150 m of the last one's spot.
  - Cooldowns are saved.
- **Outcomes** (`applyEventOutcome`, narrative's `outcomes.<choice>`):
  - tip or cash ranges;
  - a fence's price;
  - a kept item as a witnessed theft (the witness system decides whether anyone saw);
  - heat −1 when the wallets go to a cop;
  - vendor free days, which expire, and vendor closed days;
  - block goodwill (the street remembers you helped).
- **The hot-dog cart fire:** a real gameplay fire. With the extinguisher, "Put it out" on the context button empties it in about 8 s of spray. Left 40 s, the cart is lost. Fire's new `douse` verb.
- **`sneakedUpOn(ped)`:** crouched within 3 m, behind him. This is the radio thief's "caught in the act".
- **`latePay`:** deliver's `softTimerS`. Full pay on time, a quarter less per soft-timer's worth late, never below half.
- **Quest items:**
  - The loader now reads narrative's `items/quest.json`. Before this, a pick-up of the sugar, the extinguisher or a postcard would have thrown "unknown item".
  - `giveItem` registers any undeclared id instead of throwing.
- **Tests:** `random_events.test.ts` (5). 301 pass in all.

## Wanted level and chase feel: search, escalation, hiding, escape times (2026-12-03)
- **The search, for the UI** (`Gameplay.searchView()`, `police.searchView`; no stars):
  - `phase`: none / spotted / pursuit / lost / searching / cooling.
  - `tier` and `tierName` in 1974 words: the beat cop, radio cars, sector cars converging, roadblocks, the precinct surge.
  - `ghost`: the "last known position" the radio has, with its age in seconds. It is null while someone has eyes on him.
  - `radius`: the circle the cars are combing (`searchRadius`). It starts at 25 m when he's lost, grows 1.2 m a second, and caps at 150 m. The units' search points use the same function, so the circle on the minimap is the real one.
  - `cones`: every unit on the report or on a post, with position, facing, sight range and field of view. The range is the real one for him right now, so it is halved when he's in an alley.
  - `roadblocks`: each with its props (below).
  - `coolingS`: a projection of how long until the report is gone if he stays as he is. It is integrated over the real cooling rules, tier changes included.
- **Roadblocks you can see** (`roadblockLayout`):
  - two radio cars angled nose to nose in a shallow V across the middle;
  - wooden sawhorses (2.4 m) from the cars' ends to each kerb, overlapping ones staggered;
  - one 1.2 m walk gap by the right kerb, where the patrolman stands.
  - World positions are given for the engine's props.
- **Escalation, verified by the bench** (the unit kinds that actually turned out per level):

  | Level | Units that turned out |
  |---|---|
  | L1 | the beat cop |
  | L2 | the beat cop and a radio car |
  | L3 | the above plus sector cars (5 units at peak) |
  | L4 | the above plus plainclothes and roadblocks (8 at peak) |
  | L5 | the surge (9 at peak) |

  No helicopter kind exists.
- **Fix: dispatch re-checks the tier when a car comes due.** Before, a radio car queued at tier 2 still rolled out after heat had dropped back to the beat cop. L1 used to bring a radio car.
- **Fix: a cop who turns suspicious and then loses sight of him cools off.** Before, suspicion only decayed while the suspect was still in view and didn't fit. A cop who looked away stayed "suspicious" forever, and the phase stayed "spotted".
- **Hiding** (`HIDE`, `hideFactor`, `TIER_DECAY` in police.ts):
  - **Cooling multipliers:** subway ×3, a bar or lobby (indoors) ×2, an alley ×1.5. An alley is new: `setContext({ alley })`, in shadow with sight ×0.5.
  - **Canvassing:** from roadblocks up the precinct walks the bars and asks at the token booths. Hiding keeps 75% of its edge at tier 4 and 60% at the surge.
  - **A change of clothes:** once the description on the air stops fitting (match < 0.5; face and build still match, about 0.4), the report cools ×1.6 wherever he is.
  - **Tiers 4–5 hold on longer:** cooling ×0.8 and ×0.65.
  - **Cooling rate:** now one function, `coolRate`, shared by the update and the projection.
- **Escape times, headless** (`tools/gameplay/escapeSim.ts`, table runner `escapeBench.ts`, results in `docs/gameplay_escape_report.json`):
  - **World:** a Manhattan grid of brick blocks (avenues 250 m apart, streets 80 m) that blocks sight, over the three default precincts.
  - **Police:** gameplay's own reports, dispatch, sight, search and cooling. The bench only moves the units along the streets at gameplay's pace.
  - **Player:** runs at 5 m/s while seen, walks at 1.4 m/s otherwise, and at corners turns away from the nearest unit.
  - **Setup:** a beat cop 25 m away sees an assault, then the report is set to the level's heat.
  - **Escape** means the report is gone. There are 3 seeded starts per cell, and the median is shown.

  | Level | Target (run) | Run | Alley | Bar/lobby | Subway | Change clothes |
  |---|---|---|---|---|---|---|
  | 1 | 30–75 s | 63 s | 49 s | 42 s | 63 s | 47 s |
  | 2 | 60–150 s | 117 s | 90 s | 77 s | 117 s | 87 s |
  | 3 | 100–240 s | 157 s | 117 s | 97 s | 136 s | 112 s |
  | 4 | 160–360 s | 237 s | 148 s | 121 s | 220 s | 140 s |
  | 5 | 240–540 s | 286 s | 186 s | 151 s | 245 s | 195 s |

  - **Running:** in the target band at every level.
  - **Tactics** (as a fraction of the run time): an alley 0.63–0.78, a bar 0.51–0.67, new clothes 0.59–0.75, the subway 0.86–1.0. All fall inside the 0.45–0.95 tactic band except the subway at L1 and L2.
  - **Why the subway misses at L1–L2:** the stairs are only at corners, and at a walk from mid-block the low report has cooled before he gets there.
  - **Honest limits:**
    - Nobody was caught in 75 runs. The bench player knows where every unit is, so these are skilled-player times, not average ones.
    - The grid has no crowds, traffic or interiors. Alleys and doorways are idealised as one step away.
    - The test suite runs a slice of the bench, L1 and L3 run vs bar, from `chase_feel.test.ts`.
- **vs GTA V / VI / RDR2:**
  - **GTA V:** stars, a flashing search radius and vision cones on the radar. At 1–2 stars you lose them in about 30–90 s. At 4–5 stars it's minutes, and helicopters make hiding mostly a matter of being under cover.
  - **Ours:** the same legible loop (seen, lost, a circle that grows, cool-off) without stars. The ghost and the circle are the radio's real knowledge, and the escalation is cars and sawhorses, not air units. Hiding is richer than V's "get out of the circle": the bar, the subway and the alley each have their own weight, and the surge blunts them.
  - **RDR2:** a witness-driven bounty and a "wanted" search zone, plus the bandana and changing clothes to break recognition. Our change of clothes works on the actual description (garments and hat), not a mask toggle. It speeds the cooling instead of instantly clearing.
  - **GTA VI:** shown with a more systemic, witness-driven police. We already file reports per precinct from witnesses and call boxes.
  - **Behind those games:** chase music and VO stings, and real crowds and traffic in the sim. That is the engine's and audio's side.
- **Tests:** `chase_feel.test.ts` (6) covers escalation, hiding factors, roadblock layout, `searchView` (ghost, widening circle, cones, cooling shortened by each kind of hiding), the suspicion fix and the bench slice. 307 pass in all.

## Interaction prompts: one query for UI, one key (2026-12-03, user playtest P0)
- **The playtest problem:** "I don't know how to interact with items. Real GTA shows the buttons on screen."
- **`g.nearestInteractable()`** returns `{ id, verb, label, kind, keyAction: 'use', alt, worldPos }` or null:
  - It is a thin, anchored wrapper over `contextAction()`, so the prompt can never disagree with what the button does.
  - `kind` is one of item, door, vendor, vehicle, person, police, fire, phone, prop, body, cover, horse, self.
  - `worldPos` is where to pin the chip: a gun on the ground, a car's roof, a phone, a fire, a vendor's cart, a person's head, a door. It is null for things about the player himself (get out, put down).
- **Tables UI can read:**
  - `INTERACT_VERBS`: all 33 verbs and their kind.
  - `INTERACT_PRIORITY`: who wins when two things are in reach. A cop stopping you, then your own car, then a fight's loose ends, guns on the ground, phones, cars, talkers, doors, vendors, passers-by, cover.
  - `INTERACT_KEYS`: one key for everything. That is the engine's `use` action: F on keyboard, Y on pad, the context button on touch, rebindable. Holding it 0.45 s fires the alternate (Mouth off, Pay him off), with `useHold()` giving the radial progress.
- **Binding gap found:**
  - The engine's glue calls `doContext()` on the `use` press, so the hold alternates are unreachable on desktop and pad.
  - Asked the engine to drive `g.useButton(isHeld('use'), dt)` and show `g.contextPrompt()`.
  - The `?gameplay=1` scene now takes F as well as E.
- **vs GTA V / RDR2:**
  - **GTA V:** a top-left help box ("Press E to enter") plus a world marker for pickups.
  - **RDR2:** contextual prompts bottom-right, with hold-to-confirm for weighty verbs.
  - **Ours:** an RDR2-style chip anchored in the world, one key, and hold for the alternate. The verbs are 1974 verbs (Phone 10¢, Find the lady, Shine 25¢).
- **Brand rename** (narrative 09a2da85):
  - In the fixtures, Mercer is now Halvorsen and Delacorte is now Valmonde.
  - The fence formerly shown as "Mercer" is now "Halloran". Its id `fence.mercer` is unchanged.
- **Tests:** `interactable.test.ts` (3). The verb tables are checked against `contextAction`'s own type, so a new verb can't ship without a prompt kind. 310 pass in all.

## Escape bench: a naive player, stamina, being run down (2026-12-03, oversight follow-up)
- **The naive variant** (`escapeRun(..., naive)`): he only knows the units he can see from the corner (60 m, clear line). The skilled player knows them all.
- **Bench fixes** (the old table flattered the player):
  - An arrest clears the report, and the bench checked "report gone" first, so an arrest would have been scored as an escape. Arrests now come from the `arrested` event.
  - Only the cuffs count as caught. A stop he bolts from does not.
  - The fugitive now runs on the game's own stamina: a 5 m/s sprint while he has the wind, then a 3.2 m/s jog. Before, he sprinted forever.
- **Game fixes the naive runs exposed:**
  - **Resisting is now one charge per report.** Before, each bolt from a stop added +0.8 heat. A naive L5 runner who blundered into three cars was pinned at the 6.5 cap for five minutes.
  - **Run down** (`CATCH`, event `runDown`). A cop on foot within 1.5 m of a man who's only jogging (under 4.2 m/s) tackles him. A radio car that pulls within 3.5 m puts two officers on him. A full sprint still slips them. Before, nobody could arrest a man who wasn't nearly stopped, so a chase with cars could run forever.
- **Results** (median of 3 seeded starts; "caught" = arrested, "cap" = 900 s with no result):

  **Skilled player:**

  | Level | Target (run) | Run | Alley | Bar | Subway | Change |
  |---|---|---|---|---|---|---|
  | 1 | 30–75 s | 65 s | 51 s | 44 s | 65 s | 49 s |
  | 2 | 60–150 s | 119 s | 92 s, 1 caught | 79 s | 119 s | 89 s |
  | 3 | 100–240 s | 159 s | 119 s, 1 caught | 99 s | 146 s | 114 s |
  | 4 | 160–360 s | 226 s | 150 s, 1 caught | 123 s | 161 s | 142 s |
  | 5 | 240–540 s | 286 s | 187 s, 2 caught | 153 s | 260 s, 1 cap | 192 s |

  **Naive player:**

  | Level | Run | Alley | Bar | Subway | Change |
  |---|---|---|---|---|---|
  | 1 | 65 s | 51 s | 44 s | 65 s | 49 s |
  | 2 | 119 s | 92 s, 1 caught | 79 s | 119 s | 89 s |
  | 3 | 159 s | 119 s, 1 caught | 99 s | 146 s | 114 s |
  | 4 | 258 s, 1 caught | 150 s, 1 caught | 123 s | 161 s, 1 caught | 142 s |
  | 5 | 309 s, 2 caught | 187 s, 2 caught | 153 s | 2 caught, 1 cap | 192 s |
- **Reading the results:**
  - **L1–L3 are the same for both players.** A fleeing man never meets a second unit before the report cools, so knowing where they are doesn't matter.
  - **At L4–L5 a naive player who just keeps moving gets caught** (2 of 3 at L5). The ones who escape take 1.1–1.15× the skilled time.
  - **Getting off the street** (a bar, or new clothes) never got anyone caught at any level, skilled or naive. That is the intended lesson of the top tiers: you can't simply outrun the surge.
  - **An alley is a gamble.** Half sight means the cop who does see him is close. Five of 15 skilled alley runs ended in cuffs.
  - **One L5 subway run hit the 900 s cap.** It is not diagnosed yet.
- **Tests:** `chase_feel.test.ts` now has 7 tests, including run-down and one resisting charge. 311 pass in all.

## The L5 subway cap was a stuck state: a visible gun re-filed every tick (2026-12-03)
- **Symptom:** two L5 subway runs (the same start, skilled and naive) hit 900 s. He was underground, yet heat sat frozen at 2.60, the last sighting reset to 0 every tick, and every car sat "enroute" for 12 minutes.
- **Cause.** The police's "a drawn gun in plain sight needs no description" check:
  - It skipped a suspect who was indoors but not one in the subway, so the cops on the street above "saw" the revolver Teddy carries in shirt-sleeves (84°F, so it shows) through the ground.
  - A cop who was already on his report re-filed a fresh `menacing` report on every think tick. Each re-file floored the heat at the report's severity and reset the last sighting. The report could never cool.
  - The same loop explains the earlier alley "catches": a cop who spotted the gun from the alley mouth kept the report hot.
- **Fix:**
  - The subway is skipped like indoors.
  - Sight for the gun check uses `sightFor`, so the alley halving applies.
  - A cop already on his report treats the gun as a sighting and moves in. He does not file again.
- **Regression test:** in `chase_feel.test.ts`. It fails on the old code (checked) and passes now.
- **Bench after the fix:**
  - No caps anywhere.
  - Skilled: zero caught.
  - Naive: caught only at L4–L5, and only when he keeps moving (run, subway walk, alley at L5).
  - Skilled L5: alley 216 s, subway 247 s. Naive L5: subway 164 s (1 of 3 escaped).
- **Key map follows the engine:**
  - Each verb now names its action (`INTERACT_ACTION`): getting in or out of a car is `vehicle`, everything else is `use`. That matches oversight's GTA V-on-PC split (E interact, F car).
  - The engine calls `g.bindKeyGlyphs((action, device) => glyph)` with its live, rebindable bindings. `nearestInteractable().key` and `contextPrompt()` then show the key the player actually has.
  - Until the engine binds, the fallback mirrors today's single F `use` key, so the prompt is never wrong in either state.
- **Tests:** 313 pass.

## US spelling in everything the player reads (2026-12-03, narrative 72f313ef)
- **`core/usText.ts`:**
  - `US_WORDS` is narrative's shared British → US list (`narrative/tools/usspell.py`).
  - `us()` converts whole words and keeps case.
- **Data ids stay as they are.** A colour id `grey`, the `apologise` verb, the `recognised` event and the `licence` ledger tag are what the renderer, saves and other sessions key on. Text is converted where it is built for the player:
  - the radio and HUD description (`describeText`);
  - the look's witness words;
  - the try-on mirror (`previewLook`);
  - receipts and tailoring labels.
- **Description matching** normalizes both sides, so older content that says "grey coat" still fits a man the witness saw in a "gray coat".
- **Plain labels fixed:** Apologize, Beer license, Canopy to the curb, Steel-belted radial tires, a jewelry box, soft body armor, the tuning panel's "off-center", caliber.
- **Fixtures:** Tire iron, and "A rumor about tonight".
- **Lint test:** `us_spelling.test.ts` fails the suite on any British word in a gameplay string literal. The only exceptions are the listed ids. 315 pass.

## 2026-12-09: first-hour bot, passes 8 and 9 (M1 end to end)
- **Pass 8** (engine ec7165d1), in docs/first_hour/pass8_ec7165d1/:
  - Mayhew is at the hand-off, 1.6 m from the lead and in frame.
  - M1 needed two labelled debug skips: the Corwin door, and the stick-up.
- **Pass 9** (engine b7c9e1b5, interiors db81bd5e, gameplay 6138d612), in docs/first_hour/pass9_b7c9e1b5/: M1 plays end to end in 12.7 min with no fallbacks. The door now enters on E.
- **Gameplay fixes found by the bot:**
  - **Fight spawn** (4e6aa0ee): a fight anchored on the player starts in front of him, on his floor, short of walls.
  - **Walls** (26b8359a): the AI stands still instead of walking through a wall, and doesn't take cover beyond one (reachability is checked at 1.7 m).
  - **Stick-up stagger** (de98f696): the first blow staggers a gunman who is holding the player up, and staggered, downed or grappled AI doesn't fire. Light then heavy disarms him with the player unhurt.
- **Still open:**
  - M2 is unreachable after M1 without about 43 real minutes of play. Nothing skips time into the engine clock: engine request 24.
  - The lead's feet are out of frame indoors.

## 2026-12-09 (evening): rendered passes, the ped-churn leak, chase re-bench
- **Rendered passes** (WebGL2 Low on SwiftShader, about 2 fps): the black-view FAIL is gone.
  - Pass 11 (gl3) is the leak baseline.
  - Pass 12 (gl4) is after the fix: 40.5 min with no stall, and actors flat.
  - Pass 12 also plays M1 → elevator → sleep → M2 → sleep.
- **Ped-churn leak** (bf95c19e): every sim ped ever seen stayed an actor, a health record and a melee fighter. Peds the sim no longer has are now pruned once a second, and the sim port's `ped(id)` reads an id map.
  - Before: actors +40/min (344 → 1,174).
  - After: actors -1.2/min, and the heap is flat after 25 min.
  - The heap's 631 MB baseline at minute 1 belongs to engine, world and content.
- **Fixes found by the rendered passes:**
  - 3383a6c5: the hold-up check comes before the morale checks, so a held-up gunman no longer wanders out of the door.
  - adc969d5: the melee lock-on lunge reaches up to 0.8 m. Bodies stop 1.6 m apart and fists reach 1.45 m, so before this no punch landed.
  - a1f2d375: player-anchored fights spawn in the room with him.
  - 0a130eeb (P0): descriptions are validated everywhere, and a frame error can't escape `update()`.
- **Open: M1 dialogue freeze on engine e5684d87.** `host.say` waits on `audioPlay()`, which never settles headless. Engine has the repro and a suggested cap.
- **Chase re-bench on sim's latest** (cc75afb4, 5a7cc7d1):
  - Got away in 6/6 runs, median about 55 s (was 53).
  - 11 intercepts (was 13).
  - Wrong-way cuts 0/6 (was 3/6): the ownLaneAhead and notCloser guards now refuse all 916 cases considered. The trade-off has gone to sim.
- **Chase, sim d333264f (later the same evening):** the tail-role cars take a one-way when it saves 25 m. Wrong-way cuts are back: 3, in 2 of 6 chases. He got away in 6/6, median 62.8 s; the longest chase was 200 s, with two cuts. 13 intercepts. The 1974 signature is back, kept rare.
