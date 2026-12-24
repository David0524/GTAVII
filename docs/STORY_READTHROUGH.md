# Story read-through (24 Dec 2026)

One reader, the whole script, in the order a player meets it: the 32 main missions with every branch, all side jobs, strangers and random events, overheard talk, the repeatable activities, the mission-failure lines, phone calls and messages, the radio, the newspapers and the leads' notebook. The street and shop lines (about 2,200) were read only where they mention the story. The text read was the narrative branch at f65b47b77; gameplay's shared set holds an older copy of the same writing. Room papers, shop signs and collectibles were not re-read. Nothing here was judged by playing the game.

**Verdict.** The story works. Each act has its own lead-in and its own ending, the three leads sound like three people, and the best scenes (Hollis's door, the car on 35th Street, Odessa and Nick) should not be touched. The weak points were facts that contradict each other, a notebook that had drifted from the story, and too many missions built as talk, fight, get paid.

"Fixed" means the text is changed on the narrative branch. "Staging" means a team has to do something.

## 1. Broken: the story contradicted itself

| Where | Problem | State |
|---|---|---|
| M19 Rewiring | The player climbed the shaft and restored the power, then went back and asked Gus to restore the power. | Fixed: Gus first, and he sends Teddy up the shaft. **Staging: steps now run o2, o3, o2b, o4** |
| M11 and M23 | M11 told the player Lonnie is Tina's cousin and took the money. M23 then reveals it. | Fixed: M11 only makes you suspicious |
| M14 and M15 | Teddy collected Nick's monthly envelope, then came for "the monthly" the next night. | Fixed: Wurtz wants a second one |
| M13 | Ricky warned of Brannock (the sneakers) and Wurtz walked in. | Fixed |
| M19 | Feld left last night and his postcard had already arrived. | Fixed: a note, one word |
| M25, M29 | Calloway's car was at Fifth & 36th in the text and at Fifth & 33rd on the map. | Fixed: 33rd. **Staging: M29 o3a now goes to `loc.calloway_car`** |
| M32 | Nick takes a call on W 30th, and his car was seven blocks away on 37th, so he drove back past his own door. | Fixed: 30th & Seventh. **Staging: the drive is shorter; see section 6** |
| M9 | Delphine, who counts everything, counted seven blocks. It is six. | Fixed |
| M23, a side job, all five club rounds | Delphine called rule two "rule one". | Fixed |
| Failure lines | July heat on 20 August; Moretti's cash box called "the old man's envelope". | Fixed |
| M6 | "In July", on 30 June. | Fixed |
| M23 | Mrs. Baek's cabinet came from nowhere. | Fixed: Claudette knows her |
| Overheard | Feld moved to "Carolina" (it is Ponce); Prentiss wore Kallis's white suit. | Fixed |
| Side jobs | Nora raced her own paper's truck; Hanyang House on W 35th (it is 32nd); two errands named the wrong street. | Fixed |

## 2. Broken: the notebook and messages

Sixteen notes and messages disagreed with the missions. The worst: "Still all there: counted" when $1,100 is missing, "Paid out $380" from a $98 pot, "Lonnie's crew took it" when they did not, Calloway at the lunch counter instead of Grand Central, and a real power company's name. All fixed. The name scan now catches that company.

## 3. Planted and never paid off

| Planted | Paid off now |
|---|---|
| Officer Navarro: "Paperwork is a weapon" (M3) | He files the march permit and holds the street (M28) |
| Earl's thirty-year book (M13) | An exhibit on Bernard's table (M29): "He wants it back" |
| What was in Lisle's briefcase (M5) | Teddy asks Mayhew outright (M14), so the answer in M25 is one he has been waiting for |
| Who pulled the fire box (M26) | Mrs. Pruitt: "In July I waited to be sure. Not this time." |
| Wurtz and Brannock (all game) | The finale never said what became of them. Wurtz now has a line in each of the four endings, and locker 418 gets a last joke |
| Lisle's 7:15 dinner (M21) | Planted a mission earlier by the waiter (M20) |

## 4. Repetition

- **22 of 32 missions have a fight, and most run talk, fight, payment.** Five are quiet (7, 19, 22, 25, 30) and they are among the best. No more fights should be added.
- **Lonnie and his crew are the enemy in M6, M8, M9, M17 and M31.** M31 is now different (section 5).
- **Almost every mission ends with someone naming a sum.** The payouts are the user's decision and stay. The wording varies enough to read, but it will be noticed by the third act.
- "Everybody gets paid" is Nick's line six times. That is his limit.
- Mission 31 was called "Lease" and Mission 17 "The Lease". **M31 is now "The Vote".** Its id is unchanged.
- First names used twice: Walter (Hollis, and the Grand Central clerk, now Leonard), Augie (Lomax, and a sign painter), Gus, and Harold (now Norman the tourist). Fixed.

## 5. Five surprises

1. **M20, the free lunch.** Nick asks for the check and learns he has been buying Lisle's dinner every night since March. New step o5a, new scene, new waiter.
2. **M26, the alarm.** The player thinks the firebug or a crank pulled it. It was Mrs. Pruitt.
3. **M28, the street.** Navarro, who seemed to be a one-scene cop, is the reason Broadway is closed.
4. **M31, the brawl that isn't.** Lonnie waits with two men. Twenty women come round the corner. His men go home, and the fight is one against one. New step o2a, new scene.
5. **M32, the locker.** Brannock's men are sent after film that isn't there.

## 6. Staging, by team

- **M20:** the waiter beside Nick's table; Nick has eaten; no bill.
- **M28:** Navarro in uniform at the barricade near W 33rd as the march passes.
- **M31:** Lonnie and two men in the shop doorway; about twenty women behind Delphine; the two men walk away before the fight and must not be targets.
- **M32:** Nick's car at 30th & Seventh. From there to 23rd is seven blocks, half the old drive. If the run feels short, let the pursuit force a turn or two; don't move the car back.
- **M8:** `dlg.m08_stairwell` (Lonnie and Delphine, two lines) is started by nothing. It belongs in the fight at o3b.
- **M1:** three lines need `flag.m01_witness_stopped`, set when the player catches Mr. Lefkowitz. The simulated player never sets it, so please confirm the game does.

## 7. Objectives that could be misread

Eighteen were rewritten. Examples: "Carl. With Lisle." is now "See who Lisle came to meet"; "Getaway: the money to the Arden" is now "Lose any tail. Money to the Arden"; "Go inside. For once." now names the Corwin lobby.

## 8. Side jobs: what was said and what was paid

Eight jobs named a small sum and paid a large one (a $20 bet that paid $5,000). The spoken stakes now match. The Teletrack clerk no longer names the stake.

"Four Minutes to the Showing" never played its ending. It does now (new step o4).

## 9. Left alone on purpose

- `radio.json` is frozen, and nothing in it contradicts the story.
- "Nobody told me there were people in it" comes back in M15, M28 and M30. It is Nick's whole story, so it stays.
- Delphine's rules, Teddy's "For the record", Nick's Kastoria: within their limits.
