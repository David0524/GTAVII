# References: cutscenes, menus and map

Collected 2026-12-24. Two kinds, never mixed (docs/briefs/PHOTOREAL_STANDARD.md): what people really do when they talk decides how a scene should *look*; films of the period only decide where the camera stands and when it cuts. No film's picture quality is copied: no grain, flare, vignette, fringing or heavy blur.

"Read" means the page itself was read. "Abstract" means only a search summary was seen; check the figure before relying on it.

## 1. How people really talk

| Source | Kind | What it gives | Used for |
|---|---|---|---|
| Ijuin et al. 2017, [PMC5816126](https://pmc.ncbi.nlm.nih.gov/articles/PMC5816126) | paper, read in part | three people talking: the speaker looks at a listener 27.9% of the time, a listener at the speaker 45.4%; 1.6 times more while listening | nobody stares through a whole line |
| Ho, Foulsham, Kingstone 2015, [PMC4550266](https://pmc.ncbi.nlm.nih.gov/articles/PMC4550266) | paper, read in part | a turn is usually begun looking away and ended looking at the partner; the speaker's eyes arrive about 0.7 s after the first word; the next speaker starts about 0.4 s after being looked at | the gaze rule below |
| Two-person eye tracking, 4-minute first meetings, [PMC5844880 and others](https://pmc.ncbi.nlm.nih.gov/articles/PMC5844880) | abstract | mutual face gaze about 60% of the time, in stretches of about 2.2 s | upper bound for two people who hold each other's eye |
| Stivers et al. 2009, [ten languages](https://pubmed.ncbi.nlm.nih.gov/19553212/); Levinson and Torreira 2015, [PMC4464110](https://pmc.ncbi.nlm.nih.gov/articles/PMC4464110) | abstract | the usual gap between turns is about 0.2 s | lines answer quickly; a longer gap means something |
| ter Bekke, Drijvers, Holler 2024, [Cognitive Science 48, e13407](https://pure.mpg.de/pubman/item/item_3565972_2/component/file_3565973/TerBekke_Drijvers_Holler_2024_hand%20gestures%20have....pdf) | abstract | a hand gesture starts before the word it goes with: about 0.8 s for the whole gesture, 0.45 s for its stroke, in earlier studies it reviews | hands lead the words, never follow |
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) `talk_*`, `listen_*` | captured motion, MIT | people standing and talking | the movement stream's clips; see section 4 |

Still missing: freely licensed modern footage of two people talking at a table, at a counter and in a car. A search of Commons found none worth using.

### Rules taken from it
1. A speaker starts a line looking slightly away (eyes first, 5 to 12 degrees, down or to the side) and is back on the listener within about 0.7 s, and stays on them for the last word.
2. A listener looks at the speaker, with a short break every 2 to 4 s. Two people locked on each other for more than about 3 s is a threat or a romance, and is used only for that (Mayhew does it; Teddy looks away first).
3. An answer comes 0.2 s after the question. 0.7 s or more is a beat, and a shot has to be holding on the person who is late.
4. A gesture begins 0.4 to 0.8 s before its word. Someone who isn't speaking still shifts weight, breathes and looks where the noise is.

## 2. How films of the time staged talk (staging only)

| Source | Kind | What it gives |
|---|---|---|
| Gordon Willis at the AFI, part II, [American Cinematographer](https://theasc.com/articles/flashback-gordon-willis-asc-interview-at-afi-part-ii) | interview, read in part | focal lengths are chosen in advance; a close-up taken long against a wide taken short does not match: "the backgrounds won't match, the perspectives won't match" |
| Steven Benedict's essay on Willis | abstract | a preference for the 40 mm lens, and for letting people place themselves in the frame |
| Dog Day Afternoon (1975), [AFI catalog](https://catalog.afi.com/Film/55464-DOG-DAY-AFTERNOON) and [notes](https://www.deepfocusreview.com/definitives/dog-day-afternoon) | abstract | the bank is lit by the bank's own fluorescents; Lumet called it as close to documentary as a scripted film gets |
| Welfare (Frederick Wiseman, 1975), [film page](https://en.wikipedia.org/wiki/Welfare_(film)) | film, not viewed here | real New Yorkers arguing across desks in this city, one year later: the best single model for our counters and lobbies |
| David Bordwell, "Intensified Continuity" (2002) | abstract | most films of the 1970s average 5 to 8 s a shot |

### Rules taken from them
1. **One family of lenses per scene.** 28 or 32 for the room, 40 for two people, 50 to 65 for one. The camera walks closer; the lens does not get longer. 85 is kept for the one face that matters.
2. **Two people in one frame first.** Singles are earned by the turn in the scene. A three-person scene has one shot that shows where everybody is, and comes back to it.
3. **Eye height of the person who matters.** Seated scenes are shot from a seated eye.
4. **One side of the line**, crossed only when somebody walks across it.
5. **The room's own lamps** light the face. If a face is dark, move the person or the lamp.
6. **Cut on the listener's change, not on the period.** Hold after the last word.
7. **Focus is gentle**: f/4 to f/5.6 as a rule, so the room behind is still a room.

## 3. Our 22 scenes against that (measured, tree 66319ea2d)
- 6.1 s average shot, 5 s median: inside the 1970s range. M2's crullers scene (4.3 s) and M17 (4.4 s) are the quick ones; both are arguments. M32's average is high because it opens on the long crane.
- **Lenses are too long.** 46 of 159 shots are on 85 mm, against 32 on 40 mm. Our closes flatten the room and read as portraits. *Done:* closes are the same size from nearer, on 65; one face a scene may keep 85 (`LONG` in tools/ui/cineBlock.ts). Inserts stay long.
- **Focus is too shallow.** 123 of 159 shots are at f/2.8. The engine draws no focus blur yet, so nobody sees it today, but it would on the day it does. *Change:* f/4 as the default.
- **Everyone stares.** Looks are locked on the other person from the first frame to the last. *Done:* rules 1 and 2 above, src/cinematics/gaze.ts; Mayhew alone still stares (M1, M7).
- **Hands are still** in most lines. *Change:* section 4.

## 4. Gestures the scenes need first (for the movement stream)
Standing: a small open-hand "here's the thing" (Mayhew, M1, M7); hands in pockets, weight changing legs (Teddy, everywhere); the salesman's open arms (Prentiss, M2); arms folded, listening (Odessa, Anna). Seated: forearms on the table, one hand lifting from the wrist (Delphine, M6; Mayhew at the bar, M7); an old man's hands on his knees (Hollis, M2); a turn of the head and shoulders to a third person. In a car seat: hands resting, a look across and back to the street (M25). Each needs a rest, a start, a stroke and a return, 1.5 to 3 s, upper body only, so it can lie over the seat or the stance.

## 5. Menus, map and signs

| Source | Kind | What it gives | Used for |
|---|---|---|---|
| [NYCTA Graphics Standards Manual](https://archive.org/details/nycta-gs-manual), Unimark, 1970 | primary, text read in part | "black on a white background"; a 1 5/8 in. black band across the top of every panel; Standard Medium, upper and lower case | the subway screen (screens/Travel.ts) |
| [Paul Shaw's dated photographs](https://paulshawletterdesign.blogspot.com/2010/04/blue-pencil-no7bhelvetica-and-new-york.html) | abstract | black on white still going up in May 1973; white on black seen by 1975 | which way round our signs are in summer 1974: black on white |
| [Hagstrom maps](https://en.wikipedia.org/wiki/Hagstrom_Map) | read | streets drawn too wide so that their names fit; one hand-kept master from 1941 to 2002 | why our map widens streets under their names |
| docs/research/UI_REFERENCES.md, TYPE_DIRECTIONS.md, MAP_DIRECTIONS.md | ours | the earlier boards | everything else on screen |
