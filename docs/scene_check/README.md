# Scene check: every indoor scene of the story, headless

`node --import tsx tools/gameplay/sceneCheck.ts all out.json docs/scene_check/known.json`, from a tree with the rooms and the content. It takes about 15 s.
It ends with an error if a scene that is not in `known.json` has a fault. What it looks for is written at the top of the tool.

| Set | Scenes | Clean | Neighbours' boxes in story rooms |
|---|---|---|---|
| interiors a47533dd, narrative 0207065b, UI adcd77f9, crowd c3077b8a, sim 430f47a6 (23 Dec) | 124 | 124 | 0 |
| the older set of run pl11 (gameplay patch 68), checked again with the neighbours | 124 | 117 | 312 |

Since 23 Dec it also builds the units round each story room and puts the walls that reach into it there, with interiors' own `standIn`. The second row
is the proof that this part sees something.

`known.json` is empty: no scene may have a fault. `2026-12-23_faults.json` is the first list, kept for the record.

It does not see scenes out of doors, people who move, what a body looks like, or light. A clean check is no picture: a mission passes only when every
scene has been looked at.

## In the street

`node --import tsx tools/gameplay/outdoorCheck.ts all out.json docs/scene_check/known_outdoor.json`. On narrative 4b8440e94 with gameplay 75: 135 scenes,
133 clean. Left: M25 o4 (Mayhew at the wheel of his car needs a seat in it) and M26 o7 (Gus Wilkie mostly out of the picture when the lead comes from
one of the four sides).
