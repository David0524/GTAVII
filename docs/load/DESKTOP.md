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
- The shell keeps WebGPU's compiled pipelines between starts, with the overlay switch too: 60 pipelines took 1.6 to 1.9 s at the first start, 1.1 to 1.4 at the
  next ones; 5 MB on disk (T, three rounds, tools/load/desktop/pipelinesKept.mjs). The rest is not compiling: building the same 60 again within one start takes as long.
- So at **first start** all kinds are made behind a card that says so and shows how far it is; later starts find them. Made again only when the game, the shell or the
  graphics driver is new. If the player goes on early, the rest follows at the menu. A program that is still missing in play is made alongside, never in the picture's way.
- The list of kinds is read off the game, not typed: people's 11 are done that way (characters' warmLayouts.json); world, cars and rooms need the same.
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
| First start, shaders | not tested | 60 s, with a card that moves |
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
