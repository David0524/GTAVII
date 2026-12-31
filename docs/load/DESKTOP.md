# Loading on the desktop

For docs/PLAN.md: our own engine in the desktop shell, all files on the player's disk, no download limit. **T** = tested here (no graphics card, 4 slow
cores), **C** = calculated, **G** = goal, never measured. Agreed with own engine on 30 Dec 2026. Rule for all of it: never black or still for more than 3 s.

## What decides the time: work, not reading
- Files as from a disk instead of 100 Mbit: menu after 13.6 to 14.2 s instead of 14.0 to 17.0; click to play 44.7, 47.5, 48.3 s instead of 46.2, 39.5, 41.3. **No gain** (T).
- Until control High reads 116 MB in 627 files (T). That is about 0.3 s from an SSD; from a hard disk about 1 s of reading and 6 s of seeking (C).
- Where an 87 s start went (T, 25 Dec): linking programs 14 s, building people 13, three's shader graphs 10, the rest of three 8, garbage 4.

So, in this order: **1.** do it at build time, **2.** do it once at first start and keep it, **3.** do it at the menu, **4.** only then behind the card.

## What is read when
| When | What | Who waits |
|---|---|---|
| Window opens | the shell shows our black and the title's mark at once, before the game's code runs | nobody |
| Until the menu | code, city data, the title's view | the player |
| At the menu | the lead, the opening's cast, the street round the start with its **full** textures, that block's light, the start's programs | nobody |
| After the click | what the menu had no time for, in that order; the card stays until the street in view is complete | the player |
| In play | the next blocks along the avenue in the direction of travel: houses, then light and lamp shadows, then textures by distance; rooms when their door is near | nobody |
| Saved game | the same, round the saved place; the menu knows the last save and starts with it | the player |

- **Small first files** go once a full texture from disk is as quick; they stay for jumps across the city and for hard disks.
- **Textures** should lie on disk as the card reads them (BC7, BC5): no transcoding at start. Bigger on disk, sharper than today's. To be tested: size of the whole game, time saved.
- **Files stay loose** for now. One pack for a block's files only if a hard disk really needs it (6 s of seeking is a calculation). Steam updates favor files that change alone.

- **One order for each block**, handed out by engine's streaming: houses, then lamp shadows (they are drawn from the houses, and again when a house changes), light links
  and the tracing tree (files made at build time), textures. Own engine reads no files by itself.

## Shaders: prepared once, kept
- **Held is what counts.** The game's 187 real pipelines (High, New game and 20 s of play) take 34 s to make here. Made ahead on the same graphics device and held in
  memory, the game then gets all of them in 0.3 s; let go of, 32 to 33 s again (T, 3 starts each, 30 Dec; src/engine/preparePipelines.ts).
- What the shell keeps on disk between starts brought little here: 37 s, then 32 (33 MB). The software card cannot show what a real driver keeps; not to be counted on.
- **It moves the work, it does not take it away** (T, 30 Dec, WebGPU, High, two rounds; seconds to the menu, then from click to play):

  | | clicked at once | after 10 s at the menu |
  |---|---|---|
  | without the list | 16 + 49, 15 + 34 | 16 + 47, 16 + 65 |
  | first start, waits for it | 49 + 26, 45 + 26 | 47 + 16, 47 + 16 |
  | later start, prepares alongside | 17 + 45, 16 + 35 | 19 + 51, 16 + 64 |

  On four slow cores and a software card the compiling is the bottleneck, whoever asks for it. A real driver may keep its work; nobody has measured that.
- **In the desktop shell** (T, 31 Dec, WebGPU, High, 10 s at the menu, draw calls off, one profile folder, three starts in a row; seconds to the menu + from click to play):

  | | first | second | third |
  |---|---|---|---|
  | without the list | 15.8 + 27.2 | 15.7 + 30.2 | 15.3 + 24.2 |
  | list, later starts prepare alongside | 45.0 + 11.8 | 17.1 + 38.8 | 16.5 + 37.4 |
  | list, later starts prepare nothing | 46.8 + 11.6 | 15.4 + 28.1 | 14.9 + 24.7 |

  One series each. What the shell keeps on disk (27 to 29 MB) gives no clear gain between starts here.
- So **only the first start** of a version prepares, behind a card that says so and shows how far it is (firstStart.ts). Alongside, the list has no order of need and goes
  ahead of what the player waits for; that was dropped on 31 Dec.
- **The list does not go into integration yet**: with it the first start is about 15 s longer in sum (58 s against 43). Oversight's condition is that it is no longer.
- Time at the menu shortens the wait after the click since the programs are made in order of need (30 Dec, 4bd3a5bba): 27 and 29 s clicked at once, 18 and 22 after 10 s, 15 and 16 after 30 s.
- What would really shorten it: fewer and shorter shaders (180; half their texts are under 7,500 characters, the largest, the rooms', has 685,000), and those the opening needs first in the list.
- The list is recorded from the game, not typed (tools/load/pipelines.ts). Shader texts are the same word for word in every start: 310 of 310 (T). It must be recorded
  anew for each version and tier; a stale list does no harm, the game makes what is missing.
- **Own engine's shaders should be finished text files.** three builds a graph for every material at every start, and no cache helps that. Each part own engine takes over
  removes its share: nothing yet from its first step, the large part with the houses. It keeps one list of all its pipelines from its first own pass on.
- A full-screen pass never waits in a queue (EMPTY_FRAME.md).

## Memory ceiling
| | Low | High | Ultra |
|---|---|---|---|
| Textures on the card | 0.5 GB (now 0.1) | 2 GB (now 0.6) | 3.5 GB |
| Everything on the card, own engine's lamp maps and light included | 1 GB | 3.5 GB | 6 GB |
| The game's own memory, peak (PERF's budget) | 1 GB | 1 GB | 1.5 GB |

Own engine's share on High: at most 300 MB, picture buffers not counted (lamp maps 62 MB, 74 on Ultra; light links about 20, estimated; the tree for
tracing 82 for a stretch of 700 x 290 m).
Reached: the farthest textures go first, down to their smaller levels, never off. Which cards players have, we have not looked up yet.

## Times
| | now, here (T) | goal on an ordinary gaming PC with an SSD (G) |
|---|---|---|
| Start to menu | 14 s | 5 s |
| Click to control, after 10 s at the menu | 20 to 22 s, draw calls off | 5 s |
| Click to control, at once | 40 to 48 s | 10 s |
| First start, shaders | 34 s for 187 | 60 s at most, with a card that moves |
| Jump across the city | not tested for the desktop | 3 s |

Nobody has measured this game on a real card. The goals are wishes until somebody does; nothing is asked of the owner's laptop.

## Order of work
1. The lead and the opening's cast first (done, with engine) and 11 triangles for the warm-up's people (with characters).
2. The list of all pipelines, and the first-start card with it (loading; own engine and the owners of each kind).
3. People, cars and rooms of the start prepared at build time instead of at start (loading with characters, vehicles, interiors).
4. Textures in the card's own format; full textures at the menu (loading with engine).
5. Loading ahead along the avenue, one budget for houses, light and textures (engine and own engine).

## Not proven
The shell was started here on Linux only, never on Windows or with Steam. Its start took 78 to 90 s with the overlay switch, but its window is four times
the browser test's, so that says nothing about the switch. Without the switch the page started over by itself in 3 of 5 starts on this software
machine (not looked into; own engine saw the same when the browser's graphics
process died, and the game then restarts itself on WebGL2 on purpose); with it, in none of 6.
