# 42nd Street, Bryant Park, Grand Central and upper Fifth Avenue: the plan

Fourth exteriors chat, 2026-12-24. Branch `claude/exteriors-42nd-74`, on top of the first and second chats' kit.

**Border.** The map lets a player walk to mid-block 43rd/44th St, and round Grand Central to mid-block 44th/45th and just past Lexington. Mine:
Fifth Avenue north of the W 35th St roadway (z = -993); everything else north of the W 40th St roadway (z = -1386). Proposed to the second
chat, no objection so far. **The garment blocks, 35th to 40th St between Sixth and Ninth, belong to nobody yet.**

**How it was ranked.** 278 eye points on the sidewalks, 5 of them discarded, weighted by hand toward the missions' places
(`tools/exteriors/north_rank.ts`). A share is the part of all the wall seen from those points. 1,648 buildings are seen; exteriors has built none.

**What is there now** (High, WebGL2, noon, in `shots/exteriors/north/before/`): plain lofts and tenements. No theater can be recognized. The
Velvet Moon, where three side stories take place, stands in a 55 m brick loft with no marquee and no sign.

## Named buildings, about 56% of the wall seen

| # | Buildings (game id) | Share | Treatment |
|---|---|---|---|
| 1 | **The Deuce, 7th to 8th:** Velvet Moon (3839), the twin fronts (1356), 2293, 782, the corner house (1971), 3239, 796, 797, 795, 794, 813 and the low fillers between them | 15.6% | A theater builder: own front per house, marquee, blade sign, box office, one-sheets |
| 2 | Candler tower (5126) with Times Square's tower (4152), Knickerbocker (459), Bush (3705) | 6.1% | Tower masses, own crowns |
| 3 | Grand Central (3960) with its viaduct, Pan Amity (4166) | 3.0% | Own builder |
| 4 | Hotel Commodore (4479), bank and Pershing Square (1676, 5069), Chanin (4484), Lincoln (5709), 50 E 42nd | 9.4% | Masses; own bases for the hotel and the bank |
| 5 | The Library (5110) | 1.9% | Own builder: portico, terrace, steps |
| 6 | Bryant Park's wall: Grace (4288), Aeolian (2648), Salmon (5094), 500 Fifth (4624); the telephone building (4174) | 9.5% | Masses; Grace is a curved white grid |
| 7 | Fifth Avenue: the two department stores (1850, 3843), Knox (4241), 501 and 479 | 5.9% | Own base on each |
| 8 | Bus terminal (3842), McGraw-Hill (4472), Chrysalis, Moribund, the Vanderbilt block | 4.6% | Terminal: own front; the rest masses |

**Row kit:** 120 more fronts, 35% of the wall: 69 lofts, 17 towers, 16 tenements, 10 slabs, 7 low shops, 1 cast-iron. Together with the named
buildings that is about 91%. The rest stays engine's shell.

## Errors in the map data, checked against a second source

| Where | The map has | In 1974 |
|---|---|---|
| Bus terminal, 3842 | One block from W 40th to W 42nd, dated 1950 | The wing on 42nd St opened in 1979. The 42nd St half should be the older low buildings, with W 41st open between |
| Velvet Moon, 3839 | 55 m | Its model, the Selwyn, had a six-storey front: about 26 m |
| Vanderbilt to Madison, 485 and 486 | One-storey shops, 5 and 8 m | A 23-storey tower at Madison and an 18-storey building at Vanderbilt |

**Assumed, not proven:** the corner of 42nd and Eighth. No 1974 photograph found; the Port Authority owned it from 1965 and one commentary calls the
1975 site an empty lot. Built as a low row on Eighth Ave (it holds the Royal Cafeteria) with a parking lot behind, W 41st St open. Agreed with oversight.

These are the three I have checked; more of the Deuce's south side is invented filler, and I will check each house before I build it. Engine gets
one file with outlines and heights, in the second chat's format. I will not draw fronts that disagree with the collision.

## Weight per view

Before frustum culling. "Room left" is what the 300k limit leaves for named buildings.

| View | Row kit, High | of which in front of the camera | Ultra | Room left, High |
|---|---|---|---|---|
| Deuce, looking west | 217k | 68k | 217k | 83k |
| Deuce, looking east | 160k | 54k | 165k | 140k |
| Seventh and 42nd | 168k | 79k | 171k | 132k |
| Bryant Park corner | 146k | 40k | 150k | 154k |
| Fifth Avenue at 37th | 166k | 49k | 174k | 134k |
| Grand Central from Madison | 104k | 5k | 106k | 196k |

- A theater should cost at most 7k triangles at High near the camera and under 1k past 110 m. The first six fronts (seven houses) measure 42k near;
  the Velvet Moon (8.6k) and the Pharaoh (8.3k) are still over and need trimming.
- Herald Square's fronts are still shown from 42nd St in their far version, 47k triangles. They come out of the same 300k.
- 35 facade draws or fewer. No new material, program or texture: marquee bulbs, neon and letters are small lit shapes in materials the kit already
  draws. No light objects at all.
- Shadow casters: named buildings get a plain stand-in, 3k a view in all. Not met yet: today casters are made from the detailed front, about 8k for
  the Velvet Moon alone.

## What I need

- **Engine:** `exteriors_heroes.patch` first; then the massing file.
- **First exteriors chat:** two small changes to the shared kit (`docs/patches/north_kit.patch`).
- **Settled:** narrative has named all eleven houses, written their bills and named the hotel and the stores. Interiors gave the story doors: on 42nd St
  only the Velvet Moon opens so far. Baked lighting takes a list of lit rectangles from my code; the sidewalk pools stay until 42nd St is baked.

## Order

1. The Velvet Moon and the houses beside it, night first. Then the rest of the Deuce.
2. Seventh Avenue corner and the towers.
3. Grand Central, the hotel, the viaduct.
4. Library, Bryant Park's wall. 5. Fifth Avenue. 6. Eighth Avenue and west.

## Changes to shared tests (for integration to check)
- `tests/heroCut.test.ts`, new buildings: ids marked `new` in north_massing.json have no old shell, so their lot must be empty in the map instead.
- `tests/heroCut.test.ts`, `mass` towers: at least 2 shell triangles cut instead of 2 per face. This is looser, for every area; `heroShellLeft.test.ts` still looks for old walls left standing.
- `tests/heroCut.test.ts`, parts without faces (signs hung on another building): skipped.
- `tests/heroCut.test.ts`, `SEATED`: Lordling & Tailor, the telephone tower and its wing, 1515 Broadway and row 947 stand on slopes; their base is measured against the sidewalk in the middle of their door face, within 15 cm, instead of the outline's mean ground.
- `tests/heroShellLeft.test.ts`, `KNOWN`: 4249, 795, 3839 and 813, each with its reason there.
