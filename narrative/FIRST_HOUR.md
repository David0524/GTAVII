# The first hour, lesson by lesson

Built by `narrative/tools/build_first_hour.py`. The words live in `content/ui/lessons.json`. Sources: the mission files, the game code at gameplay-74-set af0c1c457, and playtest's notes of 24 Dec (M1 start by hand, the rest of M1 and M2 up to the fight by a bot, M3 not played). Minutes are the planned mission lengths, not measured play.

**35 lessons, 13 never taught today:** save, wound, bribe, surrender, elevator, shop, phone, cab, subway, reload, weapons, sleep, lead.

| Minute | Lesson | First needed when | Keyboard words | Today |
|---|---|---|---|---|
| 0 | move | the player has control for 4 s and has not moved | {move} to walk. | taught late: 25 s in, after the player is already walking (playtest) |
| 0 | look | the player has moved, and the view has not turned for 4 s | Move the mouse to look around. | taught late: 30 s in, same (playtest) |
| 1 | talk | somebody to talk to is within reach, and no car | Press {use} to talk. | taught at 10 s; also shows while driving (playtest) |
| 2 | sprint | 20 m walked without running | Hold {sprint} to run. | taught, by gameplay |
| 3 | alt_talk | a passer-by is within reach, no mission talk within 20 s | Hold {use} to mouth off. *New Yorkers mouth back.* | taught at 40 s, during the walk with Mayhew |
| 4 | map | the first walk ends, or 30 s without getting nearer the goal | Press {map} for the map. *Streets cross avenues. Uptown counts higher.* | not taught; a key strip shows the word Map |
| 10 | wait | a step waits for an hour | Press {use} at the desk to wait. *Shops close. Streets change.* | taught; keys and pads get the touch words, 'Tap Wait' |
| 11 | melee | somebody hostile within 4 m | Press {melee} to punch. | taught, but in a pile of three cards (now fixed in M1) |
| 12 | disarm | a gun is held on the player within 5 m | Hold {melee}: a heavy blow frees the gun. *Stagger them first.* | taught, in the same pile (fixed) |
| 12 | heavy | two light blows have landed | Hold {melee} for a heavy blow. *It opens a guard.* | taught, in the same pile (fixed) |
| 12 | guard | the second blow taken with hands down | Hold {aim} to guard. {jump} to sidestep. *A big swing goes through a guard.* | new (gameplay, set 8) |
| 13 | witness | a witness sets off for a call box | A witness is running for the police call box. *The red box on a post. Stop them or pay them.* | taught, with two more cards behind it (fixed) |
| 14 | heat | the police are looking for the player for the first time | Get out of their sight. Stay out. *Corners, doorways, a change of clothes.* | taught; the card points at the subway, which cannot be entered |
| 15 | save | the first mission has ended and its card is gone | The game saves itself as you go. *Your own copy: pause, System, Saves.* | NOT TAUGHT. The game saves itself every 90 s and never says so |
| 16 | wound | bleeding, and no fight for 3 s | You're bleeding. Use the gauze: {inventory}. *No gauze? A hot plate at a diner does it.* | NOT TAUGHT. Teddy starts with two gauze rolls and is never told (playtest: 'nothing said what to do') |
| 17 | bribe | an officer has stopped the player, who has $10 | Press {use} to offer the cop money. *Some take it. Some take offense.* | NOT TAUGHT. Only the button 'Pay off' appears |
| 17 | surrender | an officer has stopped the player, who has less than $10 | Press {use} to put your hands up. *A night in the tank. Not the river.* | NOT TAUGHT. Only the button 'Hands up' appears |
| 20 | elevator | at an elevator door, a step leads upstairs | Press {use} at the elevator. *It gets there. Don't rush it.* | NOT TAUGHT. A playtest bot found no prompt at the Corwin's elevator |
| 22 | pick_up | a gun on the ground within 4 m | Press {use} to pick up the gun. *Before somebody else does.* | taught |
| 29 | enter_car | a step needs a car, and one is near | Press {vehicle} by the door to get in. | taught, M3 |
| 29 | drive | in the driver's seat for the first time | W for gas. S to brake, then reverse. *Avenues run one way. Check the arrows.* | taught; a keyboard player reads pad words, 'Squeeze to drive' (playtest) |
| 32 | exit | the car stops where a step ends on foot | Press {vehicle} to get out. | words exist, nothing calls them |
| 40 | shop | outside an open shop with money in hand, no mission step close | Go in and talk to the counter to buy. *Cash only. Hours on the door.* | NOT TAUGHT. Nearest working shop is 730 m from the start (playtest) |
| 45 | follow | a step says follow | Keep them in sight. Not too close. *Let the crowd hide you.* | taught, M4 |
| 60 | crouch | a step says stay unseen | Press {crouch} to stay low. *Hang back. Let them lead.* | taught, M5 |
| 62 | photo | a step asks for a picture | Turn to frame it, then press {use}. *Too far is a blur. Too close is caught.* | taught, M5 |
| later | phone | at a payphone with a dime, no mission step close | Press {use} at a phone booth. A dime. *Only people whose number you have.* | NOT TAUGHT. Only the button 'Phone 10¢' appears |
| later | cab | a cab phoned for has stopped | Your cab is at the curb, light on. *It won't wait all night.* | NOT TAUGHT, and does not work: nobody can get in |
| later | subway | at a subway entrance, no mission step close | Take the stairs. A token is 35 cents. *Nobody looks for you down there.* | NOT TAUGHT, and does not work: no entrance opens |
| later | lock_on | a gun in the player's hand | Hold {aim} to aim. Then {fire}. *Everybody hears a gun.* | taught when a gun is in hand |
| later | reload | the gun is empty | Press {reload} to reload. *Six shots. Count them.* | NOT TAUGHT |
| later | cover | shot at, on foot, a wall or car within 2 m | Press {cover} to take cover. *Brick stops bullets. Glass doesn't.* | taught by standing near any wall; shown in a car (playtest) |
| later | weapons | a second weapon is in the player's pockets | Hold {weaponSelect} to change what you hold. | NOT TAUGHT |
| later | sleep | at the lead's own bed | Press {use} at your bed to sleep. *It heals you. You pick the hour.* | NOT TAUGHT |
| later | lead | the first time another lead may be played freely | Pause to change who you play. *They get on with their lives without you.* | NOT TAUGHT |

## Rules for the cards

- One card at a time. The next waits until the last has been gone 20 s, unless it is about danger (witness, heat, wound, bribe, surrender, disarm).
- Never while anybody in a scene or on the phone is speaking, a choice is open, or the police radio line is up.
- Never for a control the player has already used. Using it closes the card.
- At most three times each, never twice in a row. A card whose moment has passed is dropped, not kept for later.
- On foot: no driving card. In a car: no cover, talk, phone, shop or crouch card.
- A card shows the player's own key. If there is no key for it, show the touch line, never a control the player does not have.

## What has to be fixed first, by team

- **Engine:** `newspaper: () => null` in main.ts: the player never gets a paper, neither the weekly front pages nor the news they made. No code sends UI's `travel` event, so the subway never opens.
- **Gameplay:** a phoned cab cannot be boarded (`boardCab` has no caller). First-need calls for the untaught lessons above. Cover only when shot at on foot, not beside every wall. After an arrest in M1: no Retry, and nothing says the mission comes back at 8:15 the next evening (playtest has a patch).
- **UI:** read the words from lessons.json. Key names print raw: 'ShiftLeft', 'ControlLeft'. Keyboard needs its own words, apart from the pad's. The queue has no gap between cards. Phone talk and police radio do not hold a card back.
