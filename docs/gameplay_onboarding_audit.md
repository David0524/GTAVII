# First-hour onboarding on a phone, against GTA V's and RDR2's openings (2026-12-02)

**Sources:**
- Narrative's missions, snapshot at 8b997fd (M1–M12 objectives, `tutorial`, `hint` and `mobile` fields).
- The live engine build 5ca71c72: what `MissionRuntime`, `TouchLayout`, `GameHud` and `Input` actually do with them.
- Gameplay's own verbs.

**Minutes** are narrative's authored `durationMin`, added up. The first hour is M1 Dusk on Broadway (0–15), M2 Night Desk (15–28), M3 Hack (28–44), M4 Surcharge (44–61), and the opening of M5 Contact Sheet.

**The reference openings:**
- **GTA V.** The prologue teaches movement, the camera, cover, aiming and shooting, and a police shootout inside about 10 minutes. Driving, a race and a foot chase follow with "Franklin and Lamar" by about 25 minutes, and melee with "Repossession".
- **RDR2.** Chapter 1 is slower. Walking and the camera come first, then riding (following Dutch through the snow), then talking, then shooting inside the first hour.
- **How both teach:**
  - a help box in a corner at the moment of need;
  - one verb at a time;
  - it stays until the player does the thing;
  - never during dialogue;
  - it comes back if the player forgets.

## Three things that make the first hour unteachable on a phone today
1. **On touch there is no teaching layer at all:**
   - `GameHud` blanks the prompt strip when `promptStyle === 'touch'`.
   - Objective `hint` fields (M3's "Seventh runs downtown") are never shown.
   - Objective `tutorial` fields are design notes that nothing implements.
   - The only words a phone player gets are the objective line and the context button's label.
2. **The first hour's fights don't happen.** `MissionRuntime` lists `combat` and `photo` as `PLACEHOLDER`: they complete on their own after a short notice. So:
   - M1's stick-up, the designed melee lesson, is skipped.
   - M2's corridor fight ("melee combos") is skipped.
   - M4's tire-iron brawl is skipped.
   - M5's two photos are skipped.
3. **Verbs the first hour asks for that the phone can't do:**
   - **Disarm** (M1's tutorial note): gameplay has no such verb.
   - **Photo** (M5): no touch control, and the objective is a placeholder.
   - **Crouch** for the M5 tail (`avoidSpottedM`): there is no `crouch` input action anywhere, so stealth can't be entered on any device.
   - **Dealing with a witness** (M1 o8, "Deal with the witness and the call box"): it's a dialogue. Gameplay's `intimidate` and `payWitness` exist, but nothing offers them.

## Verb by verb
| Verb | GTA V / RDR2 | Ours: first met (authored min) | Taught today on a phone | Gap | Fix (owner) |
|---|---|---|---|---|---|
| Move (floating stick) | first seconds, help box | M1 o2 escort, 0:01 | nothing; the stick appears where the thumb lands | the stick is invisible until touched | ghost thumb on the left half for the first 10 s, gone at first move (UI) |
| Sprint (stick to the rim) | first minute ("hold to sprint") | M1 escort, which matches pace, so it's never needed | nothing | rim-sprint is undiscoverable | card "Push to the rim to run" the first time the player walks 20 m continuously (UI on gameplay `teach`) |
| Look / camera | first seconds | M1 0:01 | nothing | drag-to-look untaught | ghost swipe on the right half after the move card (UI) |
| Talk (context button) | first minute | M1 o1, 0:00 (auto start) and o3 / o5 | the button's label ("Say hello") | fine once UI's `host.touch` fix ships (it was hidden on touch) | – |
| Talk, alternate (hold: mouth off) | RDR2: greet / antagonize, chapter 2 | any ped, 0:01 | a second line on the button | – | card on the first ped with an alternate: "Hold to mouth off" (UI on gameplay `teach`) |
| Wait for a time | RDR2: camp; GTA: none | M1 o6, 0:10 ("Take the night desk at 11 p.m.") | wait screen | – | the objective line should say how: "Use the desk to wait for 11 p.m." (narrative) |
| Melee: light | GTA V: Repossession, about 25 min | M1 o7, 0:12 | **nothing: the fight auto-completes** | the lesson is skipped | run combat objectives through gameplay (`beginCombatObjective`, below) (engine); card "Tap to punch" (UI on `teach`) |
| Melee: heavy, combo, finisher | GTA V: shown with melee | M2 o4b, 0:22 (tutorial: combos) | nothing: auto-completes | – | card at the first fight's second exchange: "Hold for a heavy blow · three quick taps chain" (UI) |
| Disarm | GTA V: none (RDR2 has disarm) | M1 o7 note: "melee + disarm" | – | **the verb doesn't exist** | gameplay adds disarm: a heavy into a staggered gunman knocks the gun out (gameplay) |
| Police: witness → call box | GTA V: wanted stars at about 8 min (prologue) | M1 o7/o8, 0:13 | **a dialogue**; nothing on screen shows the witness or the box | the core mechanic is told, never seen | make o8 played: the witness runs for the box, marked; stop him (intimidate / pay / catch) or let him call (narrative + UI marker on gameplay `witness heading`) |
| Heat / "lose the police" | GTA V: break line of sight, 8–10 min | M1 o4 `requireNoHeat`, 0:08: **before** the police intro | the HUD heat cones | gated before it's taught | drop `requireNoHeat` from M1 o4, or move the intro first (narrative) |
| Get in a car (context) | GTA V: about 15 min | M3 o2, 0:29 | the context label "Get in" | fine with the `host.touch` fix | – |
| Drive (analog pedals) | GTA V: about 15 min, help box "slide…"; RDR2: horse in the first minutes | M3 o3, 0:29 | the pedals themselves | analog slide-up gas untaught; driving comes 15–20 min later than GTA V | card at first drive: "Slide up the pedal for more gas · hold Brake at a stop to reverse" (UI); consider a 60 s drive in M1 (Mayhew's car) (narrative, optional) |
| One-way streets | – | M3 hints | **hints never shown** | M3's whole design rests on them | show objective `hint` under the objective line for 8 s at objective start (engine runtime + UI) |
| Chase / race | GTA V: Franklin vs Lamar, about 20 min | M3 o4, 0:33 | objective line | – | – |
| Follow and tail | RDR2: follow Dutch | M4 o2, 0:45; M5 o3, 1:05 | objective line | M5's "don't be spotted" can't be done (no crouch) | add a `crouch` input action and a touch control in the stealth context (engine + UI); card "Hang back · crouch" (UI on `teach`) |
| Pushing a rack | – | M4 o3 (mobile: "one held button") | – | no such control exists | narrative: `deliver` works without it; drop the line, or engine adds it |
| Photo | – | M5 o4, 1:05 | **placeholder; no touch control** | unplayable as designed | a photo control in the touch layout while a `photo` objective is active (UI); a real photo objective (engine; gameplay has `photographCop`-style framing it can share) |
| Aim, lock-on, shoot | GTA V: prologue, about 3 min | M9, **2:18** (`survive` with a revolver) | – | outside the first hour, but a gun bought earlier meets the player untaught | card on the first draw: "Tap a target to lock · Fire" (UI on gameplay `teach: 'armed'`) |
| Cover | GTA V: prologue | no first-hour objective | – | untaught until needed | card the first time the context button reads "Cover" (UI on `teach`) |
| Money, shops, receipts | GTA V: about 30 min (Franklin's first purchase) | M4 pay ($20), 1:01 | toasts and receipts | – | – |

## Wording and timing
- **Our objective lines are good:** real corners, plain verbs ("Get to the Corwin, W 31st St"). Keep them.
- **Hints are written in period voice** ("Sixth runs uptown. Cut over on 23rd, it's two-way."). That's better than GTA's mechanical hints, but they never reach the screen.
- **Rule for help cards** (both reference games):
  - one card at a time;
  - shown at the moment of need;
  - held until the verb is performed (or 12 s, then it returns at the next need);
  - never over dialogue, and never stacked with an objective change in the same second;
  - two lines at most;
  - a verb taught once is never retaught unless the player fails it twice.
- **Card wording (UI), in the game's voice:**
  - "Push to the rim to run."
  - "Tap to punch. Hold for a heavy blow."
  - "Slide up the pedal for more gas."
  - "Tap a man to lock on."
  - "He's running for the call box."

## Fixes by owner
**Narrative:**
1. M1 o8: make the call box played. The witness runs for the Broadway box. "Stop him or let him call", with intimidate, pay or catch, or let him go, and the consequence shows: a radio car rolls by.
2. M1 o4: drop `requireNoHeat`, which comes before the police are taught.
3. M1 o7: the stick-up man's archetype `npc.stickup_man` isn't in M1's `archetypes` list. Add it (and `npc.prentiss_mover` in M2, `npc.carrier_muscle` in M4).
4. M1 o6: say how to wait ("Use the desk to wait for 11 p.m.").
5. M4: drop "pushing a rack is one held button", or ask the engine for it.
6. Optional: a 60-second drive in M1 or M2, so driving lands near GTA V's 15 minutes, not at 29.
7. A `teach: [verb]` field on objectives that introduce a verb, so UI can key cards to the story beat rather than to gameplay's first-use guess.

**UI:**
1. A help-card system on touch following the rules above, fed by gameplay's `teach` events and narrative's `teach` fields.
2. A ghost thumb and swipe for move and look in the first 10 s.
3. Show the objective `hint` for 8 s under the objective line.
4. Mark a fleeing witness and the call box he's heading for (gameplay `witness {kind: 'heading', id, to}`), at least through Act 1.
5. A photo control while a `photo` objective is active, and a crouch control in stealth contexts.

**Engine:**
1. Run `combat` objectives through gameplay instead of the placeholder: `g.beginCombatObjective(o, anchor)`, then poll `g.combatObjectiveState()` (gameplay is building these now).
2. A real `photo` objective.
3. A `crouch` input action.
4. Show `hint`.

**Gameplay (mine):**
1. `beginCombatObjective` / `combatObjectiveState`: narrative's combat objective (targets, mode takedown / melee / survive / defend, `nonLethalAllowed`, weapons) to spawned combatants, with completion.
2. Disarm.
3. `teach` events at first need: move, sprint, melee, armed, cover, drive, witness running, heat.
