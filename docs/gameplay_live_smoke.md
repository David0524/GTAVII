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
