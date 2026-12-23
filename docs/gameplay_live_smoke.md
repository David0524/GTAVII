# Gameplay in the real game: live smoke of engine 2eed931d (2026-12-02)

**Tool:** `tools/gameplay/liveSmoke.cjs <engine checkout> <out.png>`, against `npm run build:fast` at `?title=0`. It runs on headless Chromium with SwiftShader.

**Method:**
- SwiftShader draws the whole city at well under 1 fps: gameplay's clock moved 0.2 s in 21 s of wall time. So for anything time-based, the probe steps the sim and gameplay by hand inside the live page (`sim.update(0.1, focus)`, then `g.update(0.1)`).
- It uses the real world, the real sim peds (412 actors, 57 within 30 m of the spawn) and the real content. Only the frame pacing is synthetic.

**Engine requests:** see `docs/requests/gameplay.md` #23.

| System | Live result | Status |
|---|---|---|
| Gameplay boots after the title | bound in 23–28 s headless | ✅ |
| Wallet | HUD and pockets read gameplay's cents ($239.80 after test deposits); the lead-switch screen read `l.money` ($40) | ⚠️ #23.4 |
| Counter shops | `g.shops.buy` takes 20¢ for a coffee and emits a receipt; `host.shop()` returns null, so no shop screen opens | ❌ #23.2 |
| Clothing store | 28 pieces at Baxter & Lowe in gameplay, but the UI route needs `host.shop(id).kind`, so it never opens | ❌ #23.2 |
| Receipts with brands | emitted (`notice {kind: 'receipt'}`) with the brand name; no listener | ❌ #23.3 |
| Brands, luxury, homes | 100 brands, 19 goods, 6 homes; shop names carry the brands | ✅ |
| Witnesses → police | **before:** 11 witnesses, 0 reports in 90 s (no call boxes in the world) | ❌ → ✅ fixed on gameplay's side |
| | **after:** 410 report points from `furniture.json`; a witness reaches `furn.callbox.100`; a report at ≤15 s; one unit at 30 s, two at 45 s; searching at 90 s | ✅ |
| Cover | **before:** 0 objects; **after:** 92 street props streamed, 72 cover points around the spawn | ✅ (slide and swap not on input: #23.8) |
| Melee | light only (`combat()` never sends heavy, so there is no finisher) | ⚠️ #23.8 |
| Carjack | `Driving.ts` picks the method from gameplay's theft rules and reports the crimes | ✅ (code; not driven headless) |
| Stealth M15/M20 | `MissionGlue` → `stealthFromObjective` + `interiorWatcher` → `beginStealth` | ✅ (code; the missions can't be reached headless) |
| Death | gameplay charges the bill ($14–$25) and emits `wasted`; the player isn't moved, the clock doesn't advance, there is no card and no retry | ❌ #23.1 |
| Arrest | `custodyView()` is present and stays forever; no screen, no release | ❌ #23.1 |
| Tuning panel `?gameplay=1&tune=1` | `?gameplay=1` loads the test scene; the real game never mounts it | ❌ #23.7 |
| Street-prop damage | gameplay breaks props, but the instanced furniture doesn't show it | ❌ #23.6 |
| Traffic and parked cars | known to gameplay only when the player gets in | ❌ #23.9 / #22 |

**vs GTA V / VI / RDR2:**
- **Police.** In GTA V the wanted level appears the instant a cop sees a crime. Ours depends on a witness walking to a box, so the box has to exist. The real city now has 410 of them, all from the pipeline's 1974 placement rules (233 call boxes and 177 payphones). A witness is never more than a block or two from one, the distance the brief's tension needs.
- **Death and arrest.** The single largest gap with GTA V/RDR2 in the live build. Both games cut to the hospital or station with the bill shown. Ours charges the bill and then leaves you standing where you fell. Request #23.1 is a straight port of the test scene's flow, which already does this.

## Re-run on engine 5ca71c72 (request 23 items 1–8), 2026-12-02
**Tool:** `tools/gameplay/liveSmoke23.cjs`, plus two focused probes (melee on a fresh page and after custody; HUD against the wallet over 30 s).

**Gameplay fixes found by this run** (on `claude/gameplay-74`; the engine needs to merge them):
- **The clothing store crashed.** `g.clothingView` returned a bare array priced in cents, but the shared contract (`uiHost.ts` ClothingView) wants `{id, name, keeper?, pieces, tailoring}` in dollars, and `previewLook` should return `string[]`. Both now match the contract (type-checked against the engine's `ClothingHost`).
- **Receipts printed the shop id.** `receipt.shop` is now the printed brand name, and `shopId` is the id.
- **Brands would have been dropped.** The engine's request-19 edit to `narrativeContent.ts` (it passes luxury.json and brands.json) was missing on my branch, so the next merge would have reverted it. I've adopted it.

| # | Item | Engine as shipped | With the gameplay fixes |
|---|---|---|---|
| 0 | Witness → call box → report → units | ✅ (1 report, 1 unit, 410 points) | ✅ |
| 1a | Wasted → hospital, hours pass, bill toast | ✅ Gramercy Infirmary, +360 min, "bill $85.00, paid $14.00, $1.00 still owed" | ✅ |
| 1b | Arrest → custody choices | ✅ lawyer $125, bail $50, night $50, with the notes | ✅ |
| 1c | Choose → released at the precinct | ✅ "Released at Madison Square, fine $50.00" (a choice with a note takes a second press, by design) | ✅ |
| 2 | Counter shop screen | ✅ Royal Cafeteria, prices | ✅ |
| 2 | Clothing store | ❌ crash (`v.pieces` undefined): **gameplay's contract bug** | ✅ "Mercy's", 28 pieces in 6 slots |
| 3 | Receipt shown | ❌ prints "shop.royal_cafeteria: $0.20": **gameplay's field** | ✅ "Royal Cafeteria: $0.20" |
| 4 | HUD cash = wallet; money flash | ✅ $52.34 = $52.34; "+$12.34" flash | ✅ |
| 4 | Lead-switch screen cash | ❌ still $40 (`main.ts:537` reads `cash: l.money`) | ❌ engine |
| 5 | Pockets list gameplay items | ✅ | ✅ |
| 6 | Broken street prop | ✅ broken in gameplay; instance hiding read in the code | ✅ |
| 7 | `?tune=1` panel in the real game | ✅ | ✅ |
| 8 | Hold V → heavy, tap → light | ✅ `["heavy","light"]` on a fresh page, `["heavy"]` after a custody release | ✅ |
| 8 | Cover slide / swap | read in the code (needs a cover piece under the player) | – |
| 9 | Traffic and parked cars registered | not yet (engine's next pass) | – |

## Re-run on engine 058edc29, 2026-12-02: all pass
JSON: `docs/gameplay_live_smoke_058edc29.json`. This build has UI's reel-change cards, the custody screen and the receipt slip.

| # | Item | Result |
|---|---|---|
| 0 | Witness → call box → report → units | ✅ |
| 1a | Wasted | ✅ Gramercy Infirmary card: "Six hours later. Discharged. Bill $85, paid from your pockets $14, written off by the almoner $70, owed to the hospital $1", at the hospital, +360 min |
| 1b | Arrest → custody screen | ✅ Call a lawyer / Bail · Nick comes down / Sit out the night, each with its note |
| 1c | Released | ✅ at the Madison Square desk (0 m), custody closed |
| 2 | Counter shop; clothing store | ✅ Royal Cafeteria; ✅ "Mercy's" (brand), 28 pieces in 6 slots |
| 3 | Receipt | ✅ register-tape slip: "Royal Cafeteria · Coffee, to go .20 · Total .20 · 06-22-74 7:00A · Thank you · Come again" |
| 4 | Cash | ✅ HUD = wallet ($287.14); "+$12.34" flash; the lead-switch screen reads the wallet (`main.ts:521` `cashOf`) |
| 5–7 | Pockets, broken props, `?tune=1` | ✅ |
| 8 | Hold V → heavy | ✅ `meleeAttack:heavy` |

**Not in this build yet:**
- the combat-objective driver (gameplay d005b28a): `combat` objectives still auto-complete;
- traffic and parked cars (#23.9);
- the vehicles hooks (#22).

## Engine 506672a1 (the merge batch), 2026-12-02: GREEN
**Live smoke:** all 14 pass (`docs/gameplay_live_smoke_506672a1.json`). 68 traffic and parked cars and 152 tyres are known to gameplay.

**Mission fights from real play** (`tools/gameplay/liveMissions.cjs`, `docs/gameplay_live_missions_506672a1.json`). Each mission is started at the objective through the engine's MissionRuntime.
- **M1 o7 stick-up:** gameplay spawns the gunman with a snub-nose, holding you up. Once he's down the objective clears, and the mission ends. That's on this build's older narrative content, without o7b's witness beat.
- **M2 o4b movers:** two fist fighters (hp 110). Once they're down the mission moves on to o5.
- **Help cards:** the `teach` events reach UI's card ("Hold to mouth off. New Yorkers mouth back."). Found and fixed: the fight's own `teach` doubled the first-need one. It now goes once per verb (gameplay, after 9ca3b43d).
- **Stats:** this build's fighters still use gameplay's placeholder stats. Narrative's archetype combat blocks arrive with gameplay 9ca3b43d+.

**Touch** (`docs/touch_ergo/touch_ergo_506672a1.json`), all fixed:

| Item | Result |
|---|---|
| Full-screen button | gone from the play screen |
| Pedals | gas 140, brake 104 |
| Exit above the gas | 20 pt (target ≥ 16) |
| Hand brake above the brake | 25 pt |
| Menu | 48 pt |
| Overlaps; collisions with the HUD | none; none |

- **Elements** (stick + look + buttons): 4 / 6 / 6 / 7 / 7 / 8. Over six only by Menu, and the look area while driving, which the brief's own tables don't count.
- **Reach:** every primary control is ≤ 36.4 mm from the thumb.

## Engine 8a33ab50 (506672a1 + gameplay d6fc869f), 2026-12-02: GREEN
- **Live smoke:** 14/14 (`docs/gameplay_live_smoke_8a33ab50.json`).
- **Touch:** no UI or input changes since 506672a1, so those results stand.
- **Mission fights now use narrative's stats:**
  - M1's stick-up man has a .22 parlor pistol (`weapon.boone_22_parlor`), hp 80, and holds you up.
  - M2's movers have crowbars, hp 110. The mission moves on to o5 once they're down (`docs/gameplay_live_missions_8a33ab50_m2.json`, M2 alone).
- **Engine robustness, found by the probe:**
  - Starting M2 while M1's last dialogue was still running made that dialogue's completion advance M2. Its fight was skipped and the mission ended.
  - Real play can hit the same thing when a retry or skip lands mid-dialogue.
  - Fix: `runDialogue(...).then(() => this.next())` should check that the same mission run is still active (a run token).
- **Teach doubles** (melee and disarm sent twice): already fixed in gameplay eda68858, which this build predates.

## VISUAL smoke on engine f2afb341 (2026-12-03): RED on one item
Oversight's lesson: the earlier smokes passed while M1/M2's enemies were invisible. `tools/gameplay/liveVisual.cjs` now asserts that a rendered Character is in the scene graph where gameplay puts each entity, and takes a screenshot looking at it (CDP capture). Results and shots: `docs/visual_f2afb341/`.

| # | Entity | Result |
|---|---|---|
| V1 | the player | ✅ `character:char.teddy_arce` at the player |
| V2 | pedestrians (sim crowd) | ✅ 204 drawn against 179 sim peds within 60 m |
| V3 | M2's movers | ✅ two `npc.prentiss_mover` bodies, each at 0 m from its agent |
| V4 | M1's gunman | ✅ `npc.stickup_man`, gun in hand. The drawn gun is the generic `weapon.pistol`, not gameplay's `weapon.boone_22_parlor` (weapon model fallback). |
| V5 | a brawler taken over from the crowd | ✅ a ped body at the agent |
| V6 | a foot patrolman | ✅ `npc.beat_cop` at the unit (new in f2afb341) |
| V7 | a gun knocked out of a hand (disarm) | ❌ nothing drawn where gameplay drops it. **M1's first-hour disarm lesson asks for a pickup the player can't see.** |

**Logic-only entities found** (gameplay creates them; nothing in the engine draws them):
- **Dropped guns** (`g.droppedGuns`, `{id, weapon, x, z}`): draw the weapon model on the ground, and remove it when it leaves the list (picked up).
- **Fires on props:** a burning newsstand or trash can (`fire` events: ignited, spread, out).
- **Hydrant geysers** (`geyser {id, on}`): already on the engine's effects list.
- **The thrown distraction object** (stealth throw): its flight and landing.
- **The passenger gunner** (`setGunner`): no body seated and posed in the passenger seat.
- **The loose horse** (sim `horseStates`): the vehicles stream is building the body.

## VISUAL smoke on engine 5ce60b10 (2026-12-03): GREEN, 7/7
Shots and JSON: `docs/visual_5ce60b10/`.

| # | Entity | Result |
|---|---|---|
| V1–V6 | player, crowd, M2's movers, M1's gunman, brawler, foot patrolman | ✅ as on f2afb341. The patrolman is `cop10`: the nine boot-time beat posts (registerBeatPosts) took cop1–cop9. |
| V7 | the disarmed gun | ✅ drawn on the ground in `gunplay-fx` at gameplay's drop point (engine GunplayFx) |

- **The gun is hard to see.** In the shot it's a small dark shape in the roadway, so a phone player can easily miss it. UI could mark a dropped gun the way it marks witnesses.
- **The gunman's gun model** is still the generic `weapon.pistol` (the engine has per-weapon models on its list).
- **Since f2afb341**, the engine says GunplayFx also draws prop fires and hydrant geysers.
- **Still logic-only:**
  - the stealth thrown object;
  - the passenger gunner's seated body;
  - the loose horse (vehicles).

## The Runaway from the Garden, live on engine ff8a7cdf (2026-12-03): not playable yet
**Tool:** `tools/gameplay/liveHorse.cjs` (`docs/live_horse_ff8a7cdf/`). It starts the quest at its herd objective through MissionRuntime and puts the player on her north side.

**Result:** no horse and no herd. The engine's wiring is in place (MissionGlue systemPrepare → `bindHorse`, then `beginHerd`). But this build's sim has no `spawnHorse`, because sim's horses (c58fcb72) aren't merged. So `bindHorse` returns null and the objective falls back to its escort. The horse's body (vehicles) is also still to come. Re-run once both are merged.
