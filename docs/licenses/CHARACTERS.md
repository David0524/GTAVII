# People: where every file comes from

Checked 30 December 2026, for a game that is sold. **Not legal advice.** One row for each kind of file in `public/characters`; the first column is the
file name pattern that `tests/characterLicences.test.ts` reads: a file without a row, or a head, haircut or movement whose own source is not one of
the rows here, fails the test. Details and older notes: [ASSETS.md](ASSETS.md), [../CHARACTER_SOURCES.md](../CHARACTER_SOURCES.md).

"Read today" means the licence was opened at its source on that day. "Our notes" means it was read when the file was fetched.

## Heads

| Files | What | Source | Licence | Evidence |
|---|---|---|---|---|
| `rb/ict_*`, `rb/ict_pool_topo.bin`, `rb/face_shapes.bin` | 52 passers-by, the face's movements | ICT-FaceKit Light, USC Institute for Creative Technologies; made-up people, nobody fitted | MIT | [LICENSE](https://github.com/ICT-VGL/ICT-FaceKit/blob/master/LICENSE) read today; notice ships in `rb/LICENSE-ICT-FaceKit.md` |
| `rb/lead_cast_*`, `rb/lead_delphine*`, `rb/lead_teddy_ict_*`, `rb/lead_nick_ict_*` | the written cast | the same; skin detail from MakeHuman's skins (CC0) and measured off Rocketbox's (MIT) | MIT and CC0 1.0 | as above and below |
| `rb/Male_Adult_*`, `rb/Female_Adult_*`, `rb/Female_Party_*`, `rb/lead_teddy.*`, `rb/lead_teddy_[cnol]*`, `rb/lead_nick.*`, `rb/lead_nick_[cnol]*` | photographed heads of adults | Microsoft Rocketbox | MIT | [LICENSE.md](https://github.com/microsoft/Microsoft-Rocketbox/blob/master/LICENSE.md) read today; notice ships in `rb/LICENSE-Rocketbox.md` |

## Hair

| Files | What | Source | Licence | Evidence |
|---|---|---|---|---|
| `hair/*`, `hair_groom.png`, `hair_atlas.webp`, `hair_clumps.png`, `hair_strands.png` | haircuts, brows, beards and their pictures | our own work, made by `tools/hair`, `tools/faces`, `tools/characters/hair_*.py` | our own | the tools draw them from nothing; no outside picture |
| `hair_locks.png`, `rbh/*` | ten haircuts and a sheet of locks cut from one of them (`bob01`) | MakeHuman system assets | CC0 1.0 | each file's header in [the pack](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip), "explicitly released as CC0 in september 2020": read today |

## Movement

| Files | What | Source | Licence | Evidence |
|---|---|---|---|---|
| `anims.bin` | 45 movements | Quaternius, Universal Animation Library 1 and 2 | CC0 1.0 | `License.txt` inside both downloads: [its text](quaternius-universal-animation-library.txt). See note 4 |
| `anims_ambient.bin` | 66 gestures and sitting poses | Rocketbox (MIT), 100STYLE (CC BY 4.0), one keyed by us | MIT, CC BY 4.0, our own | each clip names its source inside the file |
| `moves.bin` | 108 walks, runs, stands and actions: 72 keyed by us | 100STYLE (CC BY 4.0), ACCAD Open Motion Project (CC BY 3.0), Rocketbox (MIT) | CC BY 4.0, CC BY 3.0, MIT, our own | [100STYLE](https://www.ianxmason.com/100style/) and [ACCAD](https://accad.osu.edu/research/motion-lab/mocap-system-and-data) read today; both named in the credits |

## Bodies, skin, cloth, garments

| Files | What | Source | Licence | Evidence |
|---|---|---|---|---|
| `crowd/*` | the passers-by from 13 m on: 194 baked bodies, their pictures, six shadow bodies | baked by `tools/crowd/bake` from the heads, hair, body and clothes listed here; `crowd/pool.json` names each one's head | as those: MIT, CC0 1.0, our own | nothing taken from outside |
| `body.bin`, `body_low.bin`, `skins_hi.webp`, `skins_lo.webp` | the body, its shapes and skin detail | MakeHuman | CC0 1.0 | [LICENSE.md](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md), part C, and the skins' headers: read today |
| `hand_skin.webp` | the skin of hands and forearms: wrinkles, creases, tendons, veins, palms | our own work, painted by rule (tools/characters/hand-skin.py) on the MakeHuman body's skin layout (CC0) | CC0 1.0 | nothing taken from outside |
| `fabric_*` | the weave of six cloths | Poly Haven | CC0 1.0 | [their licence](https://polyhaven.com/license) read today |
| `rbg/mh_h_*`, `rbg/mh_nick_navy*`, `rbg/mh_nick_suit74*`, `rbg/mh_delphine_dress74*`, `rbg/mh_delphine_suit74*`, `rbg/mh_delphine_trench74*`, `rbg/mh_teddy_khaki*` | our draped clothes | our own patterns; a few use trousers or a shirt front by MargaretToigo, MakeHuman community | our own, CC0 1.0 | `rbg/index.json`, kit by kit |
| `rbg/mh_delphine_coat*` | a winter coat | punkduck, MakeHuman community | CC BY 3.0 | the garment's own header in the pack `dress03_cc-by.zip`: read today; named in the credits |
| `rbg/mh_nick_suit*`, `rbg/mh_teddy_*`, `rbg/mh_delphine_*`, `rbg/mh_women_*` | older clothes | MargaretToigo and Namuhekam, MakeHuman community | CC0 1.0 | each of the eleven garments' own header in the packs: read today; `rbg/index.json`, kit by kit |
| `rbg/nick_suit*`, `rbg/teddy_suit*`, `rbg/delphine_coat*` | three early trial garments | Microsoft Rocketbox | MIT | as the heads; notice ships in `rbg/LICENSE-Rocketbox.md` |
| `crowd/*` | 194 walkers, each baked whole from the parts above | our own bake (`tools/crowd/bake`) of the heads, hair, bodies, clothes and cloth listed in this table; nothing else goes in | MIT, CC0 1.0, CC BY 3.0, as the parts | the rows of the parts; their notices and credits cover these too |
| `*/index.json`, `*/LICENSE-*.md`, `*/CREDITS-*.md` | our lists and the notices themselves | our own | our own | |

## What to know before selling

1. **Nothing here bars a sale**, by the licences as read. The one piece without a provable licence, a police shirt, left on 30 December.
2. **Three names must stay in the credits** (CC BY): 100STYLE by Ian Mason, the ACCAD Open Motion Project, and the winter coat by punkduck. A test checks the coat; the two others are in the same text.
3. **Two MIT notices must ship with the game** (Rocketbox and ICT-FaceKit), as they do now.
4. **Quaternius: two texts, both allow the sale.** The downloads carry CC0, and the pack's own page says CC0 today. But since 28 August 2026 the site also
   has [a licence of its own](https://quaternius.com/license.html) (read today): sold games are fine, without credit; passing the movements on *as
   movements* is not. We downloaded by 26 November 2026, so **after** that date, and can't argue that ours are older. For the lawyer: which text
   counts. The safe course is to keep to the stricter one: ship them only inside the game, never as a pack of movements.
5. **For the lawyer:** the CC BY licences against optional copy protection (narrative's BEFORE_SALE.md asks this already).
