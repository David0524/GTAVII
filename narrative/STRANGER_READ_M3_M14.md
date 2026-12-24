# M3 to M14, read as a player who knows nothing (24 Dec 2026)

**What it rests on.** The bot has records for M3 (run 5), M13 (q13j) and M14 (q14j) only. For M4 to M12 this is a reading of the steps and the talks as written, in order, without looking at our own notes. **Written in since (24 Dec):** M12 o3b, one new line for Earl in M13 (which also says who pays), a shorter tail in M5, Dwayne's line in M4 o5c, Teddy's report on the vault in M14 o6, and mission play's five: M3 o6 (the fare talks), M5 o9, M6 o5 and o5b, M11 o1. The rest is unchanged in the content: the mission chats decide on timing, and most new lines would need a voice. New lines are at most 90 characters, objectives at most 40.

Kinds: **why** = the player cannot tell why the lead does this. **talk** = two talks with nothing to do between. **end** = it stops without a word.

## Fix first

| Mission | Kind | What a stranger sees | Shortest fix |
|---|---|---|---|
| M12 o3 | why | The player is suddenly Delphine, at the same counter, photographing Teddy. Nothing says why she is there or what she wants. | One thought of hers as the change of lead ends, before o4: "Rule five again. My money's new collector, at lunch with a woman who doesn't eat." |
| M13 o4 | why | Earl talks about Brannock; the next step is a man called Ricky in Bryant Park. No one has named him. | Earl, last line of dlg.m13_earl, new: "His lieutenant meets a fella in Bryant Park. Ricky. West terrace, by the benches." |
| M13 o2 | why | "His face or his lieutenant's, twelve hundred" does not say who pays whom. | Reword l5: "Brannock never comes before eleven. Get me his face. I'll pay twelve hundred." |
| M6 o4, o5 | why | After the payout she walks to a policeman's car for no reason, and pays him. | Objective o5: "Brannock waves you over, Eighth & 38th". It is his doing, not hers. |
| M6 o5b | why | She has paid, and Lonnie's boys attack. | One more line for Lonnie before the fight: "That was Jimmy's. The rest of the roll is mine. Get her bag, fellas." |
| M5 o8 | end | Lisle's driver is shaken off and the mission is over. Bernard said the Dispatch pays for them, but nobody says what happens to them now, or to the one with Mayhew in it, and M7 offers "Show him the photograph". | A thought at the safe place: "The Dispatch gets Lisle. Carl's picture stays in my pocket. For now." |
| M4 o6, o7 | why | After the brawl Teddy walks back uptown to a man no one has mentioned. | Dwayne, last line of dlg.m04_brawl_after, new: "Augie Lomax runs those trucks. Thirty-Seventh and Seventh. He'll want a look at you." |

## Two talks in a row

| Mission | What a stranger sees | Shortest fix |
|---|---|---|
| M7 o7, o8 | The yes and the gun: two talks with the same man at the same bar, eleven lines and a choice. | Make the gun a thing to do. o8 becomes a pick-up: "Look in the paper bag on the bar". Mayhew's lines play as Teddy lifts it. |
| M7 o2b, o3 | The dinner, then eight more lines at the same table. | A step between: "Open the kitchen window" (the pernil is burning; Carmen has just said so). One press, then the talk. |
| M7 as a whole | Six talks and no other kind of step but walking. It is the slowest mission of the twelve. | The two above are enough. If time is short, cut dlg.m07_kearney to its last three lines: he points to the Rail, and warns. |
| M8 o3, o3a | Brannock shouts, then a second scene with Lonnie, then the fight. The chase feeling is gone. | Play dlg.m08_stairwell as barks during o3b, and drop o3a as a step. Rename o3, since she never talks her way past: "Brannock saw the flash" |
| M9 o5 to o7 | Follow, then a talk that begins with the reason for following. | Move "Rule five: know where your money's going…" to the start of o6, as a thought. o7 then opens on Lonnie's boys. |

## Smaller

| Mission | Kind | What a stranger sees | Shortest fix |
|---|---|---|---|
| M3 o4 | why | A fare is on board, and suddenly it is a race. | The fare, unseen in the back: "Five bucks over the meter if you beat that cab to Herald Square!" |
| M3 o3, o6 | quiet | In run 5 the bot drove about one minute (o3) and three and a half (o6) with no word from anybody. The player has not met the man who steals the cash box. | Two lines for the o6 fare on the way: "Nice cab. Yours?" and, near 38th: "That where you keep the money? Smart." The theft then has a face. |
| M10 o2c | why | Moretti's cash box is "down at Sixth", and it is not clear why both race for it. | Reword l_end2: "That's their truck. My cash box is at the Sixth Avenue stall. Take the van. Beat them!" |
| M11 o4, o5 | why | Bauer is a stranger, and she runs to him. | Add to the end of dlg.m11_tina: "Out through the kitchen. Ray Bauer has an arcade with two doors." |
| M11 o6 | why | "Money to the Arden": she never picked any up. Where has it been? | Reword Rita's l5: "It's been under my bar all week. Take it. And collect the Royal on your way." |
| M12 start | talk | The player finds Calloway in front of the store, talks, walks in, and talks to "the woman at the counter": the same woman, met twice. | Start with the note at the Corwin's desk, as its own text says ("Lunch counter. 12:30. Bring an appetite. R.C."), not with a talk to her. |
| M13 o8 | why | She photographs, walks in, and has prints. | Rita, first: "You were an hour in Marcus's sink room, sugar. Show me." |
| M14 o6 | why | Mayhew asked Teddy to look round the vault. He never reports. | Teddy, after l1: "One door. One compressor. Four hundred coats. Tell your lieutenant." It also sets up M15 and M18. |

## Clear as they are

M3's reason for driving, M4's (his mother set it up; four hundred dollars), M5 up to the hotel, M8's (Tina's cheek), M9's list, M10's first half, and M14's whole line up to the vault. "If it's so fat, why aren't you going?" is the question a stranger asks, at the moment they ask it.

## Seen in the records, for the mission chats

- M13 q13j, o7: after the fight she had several assault reports against her and was 385 m short of the bar after 933 game seconds; `requireNoHeat` keeps the door shut. A player could be stuck there too. Shortest: have the partner's fight raise no report (nobody else is on the terrace), or say it in the objective: "Lose the police, then Rita's bar".
- M14 q14j, start: Mayhew was not in the world. Missions 2 has changed the cause since; not seen yet.
