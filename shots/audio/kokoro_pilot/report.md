# Kokoro pilot: M1 cast (58 lines)

Mean machine-listener word error: **Kokoro 8%**, eSpeak 28% (58 lines with an eSpeak render). Kokoro render speed 0.28x real time (CPU, fp32). Lexicon: 32 entries, all symbols known to Kokoro.

| Scene | Speaker | Emotion | Line | Voice, speed, pitch | Lexicon | eSpeak WER | Kokoro WER | Kokoro heard as |
|---|---|---|---|---|---|---|---|---|
| dlg.m01_lobby | char.odessa_pruitt | dry | Mr. Arce. You're early, and you've been with a policeman. I smell the cigar. | `af_sarah` 0.92 -1 st | Arce | 7% | 7% | Mr. Arse, you're early and you've been with a policeman. I smell the cigar. |
| dlg.m01_lobby | char.teddy_arce | tired | Old friend, Mrs. Pruitt. Why are you still up? | `am_michael` 0.90 | Pruitt | 11% | 0% | Old friend Mrs. Pruitt, why are you still up? |
| dlg.m01_lobby | char.odessa_pruitt | worried | Somebody taped a paper on the mailboxes. It says 'new management.' | `af_sarah` 0.92 -1 st |  | 17% | 17% | Somebody taped a paper on the mailboxes. It says New Management. |
| dlg.m01_lobby | char.odessa_pruitt | proud | I came here in fifty-six. Nobody ever needed to manage me. | `af_sarah` 0.92 -1 st |  | 17% | 17% | I came here in 56. Nobody ever needed to manage me. |
| dlg.m01_lobby | char.teddy_arce | gentle | I'll read it on my shift. Go on up, por favor. I got the desk. | `am_michael` 1.00 |  | 27% | 7% | I'll read it on my shift. Go on up poor favor. I got the desk. |
| dlg.m01_lobby | char.odessa_pruitt | firm | Good night, Mr. Arce. Eleven-oh-four is still mine. Write that in your book. | `af_sarah` 0.92 -1 st | Arce | 40% | 27% | Good night, Mr. Arse. 1104 is still mine. Write that in your book. |
| dlg.m01_offer | char.carl_mayhew | serious | Here's the thing. People still gotta pay. But since Knapp, no cop touches it by hand. | `am_fenrir` 0.96 -1 st |  | 13% | 6% | Here's the thing people still gotta pay, but since NAP, no cop touches it by hand. |
| dlg.m01_offer | char.carl_mayhew | serious | So we need a civilian. Knows every door. Nobody looks at him twice. | `am_fenrir` 0.96 -1 st |  | 8% | 8% | So we need a civilian, nose every door, nobody looks at him twice. |
| dlg.m01_offer | char.teddy_arce | flat | A bagman. | `am_michael` 1.00 |  | 200% | 0% | A Bagman |
| dlg.m01_offer | char.carl_mayhew | warm | A courier. Two hundred a week, cash. Bagman's an ugly word, Teddy. | `am_fenrir` 0.93 -1 st |  | 50% | 17% | A courier 200 a week cash, bagman's an ugly word, Teddy. |
| dlg.m01_offer | char.carl_mayhew | wry | And kid? Your hotel just got sold. Ask who's buying. Then call me. | `am_fenrir` 0.96 -1 st |  | 15% | 0% | And kid, your hotel just got sold. Ask who's buying, then call me. |
| dlg.m01_offer | char.teddy_arce | cold | No. I stopped carrying for you when I stopped carrying a gun. | `am_michael` 1.00 |  | 8% | 8% | No, I stopped caring for you when I stopped carrying a gun. |
| dlg.m01_offer | char.carl_mayhew | wry | You never stopped, kid. You just stopped getting paid. | `am_fenrir` 0.96 -1 st |  | 0% | 0% | You never stopped, kid. You just stopped getting paid. |
| dlg.m01_offer | char.teddy_arce | tired | Not tonight, Carl. I got a shift. | `am_michael` 0.90 |  | 14% | 0% | Not tonight, Carl. I got a shift. |
| dlg.m01_offer | char.carl_mayhew | warm | Sure. Nights are long. Think about it in the elevator. | `am_fenrir` 0.93 -1 st |  | 50% | 0% | Sure, nights are long. Think about it in the elevator. |
| dlg.m01_offer | char.carl_mayhew | wry | Read the notice. Lawyers love a notice. Then think about my offer. | `am_fenrir` 0.96 -1 st |  | 58% | 8% | Read the notice, Lawyer's love a notice, then think about my offer. |
| dlg.m01_offer | char.teddy_arce | flat | The answer's still no. | `am_michael` 1.00 |  | 50% | 50% | The answer is still no. |
| dlg.m01_offer | char.carl_mayhew | warm | Go on. Your old men are waiting. I'll find you. | `am_fenrir` 0.93 -1 st |  | 10% | 0% | Go on, your old men are waiting, I'll find you. |
| dlg.m01_prow | char.carl_mayhew | warm | Look at you. Same corner. You stood there so long the dogs knew you by name. | `am_fenrir` 0.93 -1 st |  | 6% | 0% | Look at you same corner. You stood there so long the dogs knew you by name. |
| dlg.m01_prow | char.teddy_arce | flat | For the record, Carl, I start at eleven. | `am_michael` 1.00 |  | 25% | 25% | For the record call, I start at 11. |
| dlg.m01_prow | char.carl_mayhew | wry | Eleven. Behind glass, minding a hotel full of old men. Some career. | `am_fenrir` 0.96 -1 st |  | 8% | 8% | 11. Behind Glass, minding a hotel full of old men, some career. |
| dlg.m01_prow | char.teddy_arce | dry | It's a job. Name me one other place hiring ex-cops with a file. | `am_michael` 1.00 |  | 14% | 7% | It's a job. Name me one other place hiring ex-gops with a file. |
| dlg.m01_prow | char.carl_mayhew | warm | Walk with me. Broadway, uptown, nice and slow. Like we're still on the clock. | `am_fenrir` 0.93 -1 st |  | 14% | 0% | Walk with me Broadway uptown nice and slow, like we're still on the clock. |
| dlg.m01_stickup_after | char.odessa_pruitt | shaken | Mr. Lefkowitz made the call box. In his slippers. He's proud of himself. | `af_sarah` 0.92 -1 st | Lefkowitz | 23% | 8% | Mr. Leftgowitz made the call box. In his slippers, he's proud of himself. |
| dlg.m01_stickup_after | char.teddy_arce | inner | Call box means a description. Description means a report. With my name in it. | `am_michael` 0.94 |  | 14% | 0% | Call box means a description. Description means a report with my name in it. |
| dlg.m01_stickup_after | char.odessa_pruitt | dry | You caught Mr. Lefkowitz in his slippers. He'll tell it at breakfast instead. | `af_sarah` 0.92 -1 st | Lefkowitz | 15% | 8% | You caught Mr. Leftgowitz in his slippers. He'll tell it at breakfast instead. |
| dlg.m01_stickup_after | char.teddy_arce | inner | No call box, no description, no report. For the record, there is no record. | `am_michael` 0.94 |  | 0% | 0% | No call box, no description, no report. For the record, there is no record. |
| dlg.m01_stickup_after | char.teddy_arce | flat | He was a trucker out of work, Mrs. Pruitt. He'll sleep it off at Midtown Central. | `am_michael` 1.00 | Pruitt | 6% | 0% | He was a trucker out of work, Mrs. Pruitt. He'll sleep it off at Midtown Central. |
| dlg.m01_stickup_after | char.teddy_arce | flat | He was a trucker out of work, Mrs. Pruitt. I put him on the crosstown bus. Minus the gun. | `am_michael` 1.00 | Pruitt | 16% | 11% | He was a trucker out of work, Mrs. Pruitt. I put him on the cross-down bus. Minus the gun. |
| dlg.m01_stickup_after | char.odessa_pruitt | dry | And you'll sleep it off behind the glass. Here. The master keys. Manny forgot them. | `af_sarah` 0.92 -1 st |  | 20% | 0% | And you'll sleep it off behind the glass. Here, the master keys, Manny forgot them. |
| dlg.m01_walk_a | char.carl_mayhew | nostalgic | Park's full of guys on benches. Ten years ago we'd have rousted 'em. | `am_fenrir` 0.96 -1 st |  | 38% | 31% | Parks full of guys on benches, ten years ago we'd have roused it in. |
| dlg.m01_walk_a | char.teddy_arce | flat | Ten years ago they had rooms. | `am_michael` 1.00 |  | 33% | 0% | Ten years ago they had rooms. |
| dlg.m01_walk_a | char.carl_mayhew | wry | See, that's your problem. You think about where people sleep. | `am_fenrir` 0.96 -1 st |  | 20% | 0% | See, that's your problem. You think about where people sleep. |
| dlg.m01_walk_a | char.carl_mayhew | nostalgic | Remember the toy fellas on Fifth? Christmas, they'd fill the car with dolls. | `am_fenrir` 0.96 -1 st |  | 31% | 8% | Remember the toy fellas on 5th, Christmas they'd fill the car with dolls. |
| dlg.m01_walk_a | char.teddy_arce | dry | I remember what was under the dolls. | `am_michael` 1.00 |  | 29% | 0% | I remember what was under the dolls. |
| dlg.m01_walk_b | char.carl_mayhew | wry | Smell that? Flower guys hose the street all morning. Funeral smell till dark. | `am_fenrir` 0.96 -1 st |  | 31% | 8% | Smell that, flower guys hoes the street all morning, funeral smell till dark. |
| dlg.m01_walk_b | char.teddy_arce | flat | Florists west of Sixth. Furs past Seventh. I know the map, Carl. | `am_michael` 1.00 |  | 50% | 17% | Florist's West of Sixth, FERS past seventh. I know the map, Carl. |
| dlg.m01_walk_b | char.carl_mayhew | serious | Sure you do. Question is who owns the map now. The Commission blew it up. | `am_fenrir` 0.96 -1 st |  | 0% | 0% | Sure you do, question is who owns the map now, the commission blew it up. |
| dlg.m01_walk_b | char.carl_mayhew | serious | Somebody's redrawing it. Quiet. With a nice pen. | `am_fenrir` 0.96 -1 st |  | 88% | 0% | Somebody's redrawing it, quiet with a nice pen. |
| dlg.m01_walk_b | char.teddy_arce | flat | Not me. | `am_michael` 1.00 |  | 50% | 0% | Not me. |
| dlg.m01_walk_c | char.carl_mayhew | warm | There she is. Lights come on, she looks rich. Like the rest of us. | `am_fenrir` 0.93 -1 st |  | 0% | 0% | There she is, lights come on, she looks rich like the rest of us. |
| dlg.m01_walk_c | char.teddy_arce | probing | You still park on Thirty-Fifth, Carl? | `am_michael` 1.00 |  | 71% | 29% | You still park on 35th Carl. |
| dlg.m01_walk_c | char.carl_mayhew | uneasy | Not anymore. Not since… Just walk, kid. | `am_fenrir` 0.96 -1 st |  | 0% | 0% | Not anymore, not since just Walk Kid. |
| dlg.m01_walk_c | char.carl_mayhew | serious | City's broke. Department's scared. And the money? It didn't go anywhere. | `am_fenrir` 0.96 -1 st |  | 18% | 18% | Cities broke, departments scared, and the money, it didn't go anywhere. |
| dlg.m01_walk_c | char.carl_mayhew | serious | It's just waiting for somebody to pick it up. | `am_fenrir` 0.96 -1 st |  | 33% | 0% | It's just waiting for somebody to pick it up. |
| dlg.side_cart_racket_2 | npc.stickup_man | desperate | Don't tell her. Please. I owe Lonnie's people two hundred. They'd break my hands. | `am_puck` 1.05 |  | 21% | 14% | Don't tell her, "Please, I owe Lonnie's people 200. They'd break my hands." |
| dlg.side_cart_racket_2 | npc.stickup_man | broken | Then she'll know. Maybe that's right. | `am_puck` 1.05 |  | 17% | 0% | Then she'll know maybe that's right. |
| dlg.side_cart_racket_2 | npc.stickup_man | stunned | Two hundred? For me? Why would you do that? | `am_puck` 1.05 |  | 22% | 22% | 200 for me, why would you do that? |
| dlg.side_cart_racket_2 | npc.stickup_man | grudging | Push the cart? All summer? In this heat? …Okay. Okay. | `am_puck` 1.05 |  | 0% | 0% | Push the cart all summer in this heat. Okay, okay. |
| dlg.side_cart_racket_2 | npc.stickup_man | low | Ten a week. That's all it ever was. Ten a week and a lie. | `am_puck` 0.98 |  | 14% | 14% | 10 a week, that's all it ever was, 10 a week and a lie. |
| dlg.side_chop_list_1 | npc.stickup_man | flat | List's on the board. Color, make, condition. No cabs. Cabbies are family. | `am_puck` 1.05 |  | 17% | 25% | Lists on the board, color make, condition, no cabs, cabs or family. |
| dlg.side_chop_list_1 | npc.stickup_man | wry | And no doctors' cars. Bad luck. We tried once. | `am_puck` 1.05 |  | 22% | 22% | No doctors cars, bad luck we tried once. |
| dlg.side_vito_again | npc.stickup_man | steady | She told me to look you in the eye and say thanks. Thanks. I mean it. | `am_puck` 1.05 |  | 0% | 0% | She told me to look you in the eye and say thanks. Thanks, I mean it. |
| dlg.side_vito_again | npc.stickup_man | awkward | I've got forty of your two hundred. Forty more by Labor Day. I keep a list. | `am_puck` 1.05 |  | 25% | 25% | I've got 40 of your 240 more by Labor Day. I keep a list. |
| dlg.side_vito_again | npc.stickup_man | sunburned | Rainbow ice? On the house. I'm good at this. Don't tell her I said so. | `am_puck` 1.05 |  | 33% | 0% | Rainbow ice on the house, I'm good at this. Don't tell her I said so. |
| dlg.side_vito_again | npc.stickup_man | low | Lonnie's boys came round last week. I told 'em I'm out. They laughed. I'm still out. | `am_puck` 0.98 |  | 25% | 13% | Lonnie's boys came around last week. I told him I'm out. They laughed. I'm still out. |
| barks.garment | npc.garment | friendly | Hey, you new? You look new. Everybody looks new at seven. | `am_fenrir` 1.02 +1 st |  | 127% | 9% | Hey you new, you look new, everybody looks new at 7. |
| barks.deuce | npc.deuce | wry | Hey, man. Hey. You want to see a movie? Three features, one dollar. | `af_nicole` 1.00 |  | 23% | 0% | Hey man, hey, you want to see a movie? Three features, one dollar. |

## Proper nouns in the pilot, as Kokoro says them (after the lexicon)

| Word | Count | Phonemes |
|---|---|---|
| Carl | 4 | kˈɑːɹl |
| Mrs | 3 | mˈɪsɪz |
| Mr | 2 | mˈɪstɚ |
| Fifth | 2 | fˈɪfθ |
| Knapp | 1 | nˈæp |
| Teddy | 1 | tˈɛdi |
| Midtown | 1 | mˈɪdtaʊn |
| Central | 1 | sˈɛntɹəl |
| Sixth | 1 | sˈɪksθ |
| Seventh | 1 | sˈɛvənθ |
| Commission | 1 | kəmˈɪʃən |
| Thirty | 1 | θˈɜːɾi |
| Just | 1 | dʒˈʌst |
| Lonnie's | 1 | lˈɑːniz |
| Okay | 1 | oʊkˈeɪ |
| Labor | 1 | lˈeɪbɚ |
| Day | 1 | dˈeɪ |
| I'm | 1 | ˈaɪm |
