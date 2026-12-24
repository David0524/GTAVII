# Mission play: M3 and M5 to M12

Branch `claude/mission-play-74`. Split (oversight, 24 Dec): gameplay has M1, M2, M4 and the shared mission code; this chat M3 and M5 to M12; `claude/mission-play-74-b` M13 to M22; `claude/mission-play-74-c` M23 to the end and the side missions.
"Passed" means one single run with no skipped step, no jump, and every picture looked at and right.

## The set that is played

Since 24 Dec, 11:30 UTC: gameplay's set 3b, plus the fixes made here: who comes along after somebody is followed (99a18fc4a), a refuge right beside
the start of a chase stays shut until 60 m away (7ace834d1), Teddy's head (characters 65f1d0c5), "Navarro" for "Ptl." in subtitles.
M3 run 6 and M5 run 4 play c59787eb; M6 and M7 run 1 play set 4 (gameplay af0c1c457, on engine 619a1846) with narrative 21fd4fa63 on top.
Verdicts reached before set 4 get a short repeat on it.
Before that: set 1 (5913740a), and a368d8d9 on this branch, which M3's run 3 played.

## Checks of a368d8d9 (those of the shared set are in SET.md)

| Check | Result |
|---|---|
| `tsc --noEmit` | clean |
| Scene check, all | 124 of 124 indoor scenes clean |
| Street scene check, all | 133 of 135 street scenes clean. M25 o4: Mayhew is to sit in his car and stands. M26 o7: Gus Wilkie out of the picture from one side of four |
| `src/gameplay/tests` (before patches 81 and 82) | 398 of 398 |
| `tests/` (before patches 81 and 82) | 578 of 580, no failures; the other two are listed TODOs |

## The bot

`BOT_PLAY=1 BOT_FAIR=1 node tools/gameplay/storyRun.cjs <tree> <out> 3 3 90`. Without `BOT_FAIR` it jumps to the finish of a race.
Changed here on 23 Dec, because these jumps were not written down and a mission could end as "PLAYED" with them:
- `enter_vehicle`: it walks to the car's door and presses F. It was put beside the car.
- the mission's giver: it walks the last 14 m to them. It was put beside them.
- `photo`: it walks to the place and round the subject. It was put 11 m from it.
If the walk fails, the old way is used and written as JUMPED.
Gameplay took this and made the way to a mission's start walked too (55031563). Cars are driven by the sim's debug driver, not by a player's hands.

## Missions

| Mission | Verdict | What is wrong or missing | Record |
|---|---|---|---|
| M3 Hack | plays through, **not passed** | Run 8: 13 of 13 steps in one run, no jump, no Retry; the race won; the new talk with the fare runs over both legs of the way. Quit and Continue in the race: run 7. Pictures: Navarro and Delroy small and turned away while he talks out of the cab (lens and turning fixed, not yet seen); Navarro hardly lit at night (gameplay told). The sim's own driver stood over two minutes in the turn from 31st into Eighth, then went on | run 8, `m03_r8` |
| M5 Contact Sheet | plays through, **not passed** | Run 9: every step, no jump; Lisle walks up to Mayhew in 12 s and both are in the picture; caught once in the escape, Retry back at its start, then won in 31 s; both new thoughts heard. Quit and Continue in the tail: run 8. Pictures: the hotel photograph counts from 16 m over car roofs (narrative asked for 12 m; the shutter now refuses a bus or van in between, not yet seen); Lisle can hardly be seen at lunch (no window counter, interiors); in the jam on Seventh the camera on foot sits against a car's roof | run 9, `m05_r9` |
| M6 The Club | **not passed** | Run 2 with the second answer: she came to the job with a heavy bleeding wound and no gauze (9 health) and lost the fight; Retry gives full health back at its start, lost again, the bot was moved past it. The rest played. Pictures: a big black box in the opening shot (UI told); Claudette nearly black; Tina unseen and the camera inside a shop window behind the salamis (o5c); Marcus a silhouette (o7); the razor stayed in her hand through three scenes (mission play 2 has fixed that, not yet seen here) | run 2, `m06_r2`; run 3 waits |
| M7 Yes | plays through, **not passed** | Run 2 with the second answer: every step in one run, no jump, no Retry. Vic is seen and lit now. Pictures: Mayhew is not in the shot of his own first line (cutscene s2, UI told); a box of cards hides Kearney while he talks (gameplay told), his hair is speckled (hair told). Third answer, quit and Retry still to play | run 2, `m07_r2` |
| M8 Back Stairs | not played | The roof chase cannot be climbed yet; list with engine and interiors since 24 Dec, 11:46 UTC | |
| M9 Independence Day | plays through, **not passed** | Run 2: every step in one run, no jump, no Retry; the shootout is won with the gun. Pictures: faces nearly black in the night talks (o2, o7); Delphine hidden behind the booth's back (o4); Lonnie stood at Delphine's elbow in the scene she watches from afar (fixed, waits for content's `watch`, not yet seen); the last scene's card says 10:40 P.M. at 4:37 in the morning. Second answers, quit and Retry still to play | run 2, `m09_r2` |
| M10 Five A.M. | **not passed** | Checked from the van on (run 4, not a full run): the van stands 2 m from where he needs it and the camera is behind it, not inside (both seen); lost brawl, Retry back at its start with the money as it was; to the end. Two Mrs. Baeks at the shop, and faces tiny when he talks out of the van (both fixed, not yet seen). A full run, and winning the race, still to play | run 3, `m10_r3`; `m10_r4_van` |
| M11 Tax Day | **not passed** | Run 2: Lonnie caught her twice on the new long way to Seventh: he never tired, and began beside the way she had to run (both fixed: in the sim now 79 s over two long blocks, 15 to 25 m behind at first; standing still is still caught; not yet seen). Twice a Retry, back at its start. The rest played, pictures good: Bauer and Marcus in frame and lit | run 2, `m11_r2`; run 3 waits |
| M12 Lunch Counter | plays through, **not passed** | Run 2: all steps, with one Retry: Delphine was knocked out on the walk, cause unknown. Calloway's hair (hair chat); camera behind her while she speaks at the curb. The other answer not played | run 2, `m12_r2` |
