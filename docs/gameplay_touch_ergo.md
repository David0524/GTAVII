# Touch ergonomics on an iPhone 17 Pro: the live TouchLayout (2026-12-02)

**Tool:** `tools/gameplay/touchErgo.cjs <engine checkout> <out>`. It loads the real build (engine 2eed931d) with touch emulation at 874×402 pt in landscape, with iPhone 17 Pro safe areas (62 pt each side, 21 pt bottom).

**Method:**
- Each state is forced through gameplay's own `touchMode` / `armed` / `contextAction`. Fades are disabled for the measurement; they don't change the final positions.
- Every control and HUD rect is measured. Data: `docs/touch_ergo/touch_ergo.json`, with one SVG per state.
- Physical size: 460 ppi at @3x, so 1 pt = 0.166 mm.

**Grip model** (an assumption; I couldn't measure hands):
- Two hands in landscape; each thumb's base joint 6 mm past the screen edge and 22 mm above the bottom.
- Comfortable sweep ≤ 50 mm, a stretch ≤ 65 mm, beyond that the grip shifts. These are adult thumb-zone figures.

## The headline: on touch, the context button never appears on foot or in combat
- **Cause:** `TouchLayout.ts:61` reads `const t = host.touch` once, in the constructor. `bootUi` runs at `main.ts:546`, and gameplay binds only after the title, so `t` stays undefined. `armed()` and `hasCtx()` are then always false.
- **What's lost on a phone:**
  - no **Talk, Door, Pick up, Enter car or Pay off** (no way into a car by touch);
  - no **Weapon** button;
  - no **Shoot** while driving.
- **Driving is spared.** Its Exit shows because of `this.mode === 'drive'`.
- **Fix (UI):** read `this.host.touch` inside the three `when` closures. Every number below is measured with that fix applied in-page (the `+fix` states).

## Per state (with the fix)
| State | Elements incl. stick + look | Brief cap | Controls (size pt · reach mm) |
|---|---|---|---|
| On foot, unarmed, nothing near | 5 | 6 | Jump 80 · 30.5, Menu 44 · 45, Full screen 36 · 38.6 |
| On foot, armed, someone to talk to | **7** | 6 | Jump 80 · 30.5, Context 76 · 36.4, Weapon 62 · 49, Menu, Full screen |
| Combat | **7** | 6 | Fire 96 · 30.5, Cover 66 · 49, Reload 58 · 50.4 *(stretch)*, Menu, Full screen |
| Combat, with a context | **8** | 6 | + Context 76 · 36.4 |
| Driving | **8** | 6 | Gas 82×164 · 30.5, Exit 76 · 36.4, Brake 74×120 · 49, Hand brake 58 · 50.4 *(stretch)*, Menu, Full screen |
| Driving, armed | **9** | 6 | + Shoot 56 · 55.8 *(stretch)* |

What holds:
- **Primary buttons are in the comfortable sweep:** Fire, Gas, Jump, Context and Exit are all ≤ 36.4 mm from the thumb.
- **Stable positions:** no control moves between states. Context, Enter and Exit share one slot, and Fire, Gas and Jump share another.
- **Safe areas:** no control sits outside them, and no two controls overlap.
- **Over the cap:** the states go over the brief's six only because of the **Full screen** button, the Menu, and (while driving) the look area. Full screen is on screen in every state and isn't in the brief.

## Problems, worst first
1. **Exit sits 3 pt (0.5 mm) above the top of the analog gas pedal.**
   - The brief's gas is "slide up for more throttle", so a thumb pushing to full throttle runs straight into Exit, and the player bails out at speed. Similarly, the **hand brake sits 12 pt (2 mm) above the brake pedal**, so pressing hard on the brake pulls the hand brake.
   - **Fix:** keep the slots, which the stable-position rule needs, but end each pedal ≥ 16 pt below the button above it. Also make Exit a 0.3 s hold above 3 m/s; a tap still works at a stop. A swipe that starts on a pedal must never trigger another button (pointer capture already does this; the risk is a fresh touch).
2. **The district card covers the action cluster.** `t74-reveal` sits at 500–716 × 179–231 pt, over **Reload** (2,391 px²), **Hand brake**, the top of **Gas**, and Context and Fire. It's visual only: the HUD layer has `pointer-events: none` and sits below the touch layer. But it appears exactly when you cross a district boundary, which is mid-chase. **Fix:** under `body.touch`, put it top-centre, under the objective, as the clock already moves for touch (`touch.css:49`).
3. **Full screen is 36 pt (6 mm), under the brief's 48 and Apple's 44, and 8 pt from Menu.**
   - On iPhone Safari its route is the install card, so the button never goes away until the game is installed.
   - **Fix:** fold it into the Menu sheet and drop it from the HUD. That also brings every state back near the cap.
4. **Menu is 44 pt.** That passes Apple's minimum but not the brief's 48. Raise it to 48.
5. **Secondary buttons slightly past the comfortable sweep:** Reload and Hand brake at 50.4 mm, Shoot at 55.8 mm. That's acceptable for secondary actions, and these three are the right ones to have the most reach. No change asked for.

**vs GTA V / VI / RDR2:**
- The GTA mobile ports put Exit at the top right, far from the accelerator, and use tap (not slide) pedals. With analog slide pedals, the gap above the pedal is what decides whether a player bails out by accident.
- CoD Mobile and PUBG keep the fire button alone in its corner, as ours does (Fire's nearest neighbour is Cover, 29 pt away).
- None of them shows a full-screen button in play.

## Re-measured on engine 058edc29 (UI's fixes merged), 2026-12-02
Data: `docs/touch_ergo/touch_ergo_058edc29.json`, plus `*_058edc29.svg` for the worst state of each mode.

| Item | Before | 058edc29 | Status |
|---|---|---|---|
| Context, Weapon and Shoot buttons on touch | never shown | shown when needed, with no in-page patch | ✅ |
| Exit to the top of the gas pedal | 3 pt | **15 pt** (gas 82×150) | ⚠️ 1 pt short of UI's 16; UI's 140 pt pedal isn't in this build (150 measured) |
| Hand brake to the top of the brake pedal | 12 pt | ≥ 19 pt (brake 74×114) | ✅ |
| District card over the controls | over Reload, Hand brake, Gas, Context, Fire | top-centre (329–545 × 64–116 pt), touching nothing | ✅ |
| Menu | 44 pt | 48 pt | ✅ |
| Full-screen button | 36 pt, 8 pt from Menu, in every state | still on the play screen, 36 pt, **6 pt** from Menu | ❌ UI's removal isn't in this engine build |
| Elements per state (brief: ≤ 6) | 5 / 7 / 8 / 9 | 5 / 7 / 8 / 9 | ❌ until the full-screen button goes (then 4 / 6 / 7 / 8) |
| Overlaps, safe areas, stable positions | none, inside, stable | none, inside, stable | ✅ |
| Primary reach (Fire, Gas, Jump, Context, Exit) | ≤ 36.4 mm | ≤ 36.4 mm | ✅ |
