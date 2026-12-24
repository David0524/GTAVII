# HAIR_PROGRESS

Branch `claude/characters-74-hair` (from `claude/characters-74-faces` 43804e7d). Hair of the head only: brows, lashes and beards
belong to the faces chat (`docs/FACES_PROGRESS.md`), hats and clothes to the first characters chat.

## What was wrong
- **The grey cap band had two causes.** (1) Borrowed MakeHuman hair was moved onto a new head only outward or inward from its
  centre (`conformHairSteps`), so its hairline stayed where the first head had it, while the opaque cap under it ran to this
  head's own hairline: the gap was the band. (2) `tools/characters/ict_tex.py` paints a close crop with a hard edge into the
  skin map of every generated head (`hairM`), Ostrow's bald one too.
- **Wrong styles come from reading the sheet by keyword** (`cast.ts` hairFrom, `greyOf`): Ruth's "natural afro on weekends, never
  seen at work" matches afro before pressed; Rita's "her own grey hair cropped under it" greys her black wig; and ten 1974 cuts
  share one MakeHuman hair (`hairMap.ts`: set curls, pressed curls and buns are all `short01`).
- **Grey hair at night:** on black hair the white highlight was several times the hair's own colour at grazing angles, with little
  of the light lost to the hair in front of it.
- **Every hair edge was a hard cut-out.** Alpha to coverage was on and the frame has 4 samples, but three.js turns everything just over
  `alphaTest` fully solid when a material sets both (`NodeMaterial.setupDiffuseColor`), so part cover never reached the samples.
  Grown hair uses `alphaTest = 0` with `maskNode` / `maskShadowNode`. The same applies to any other material that sets both
  (brows, lashes, leaves).

## How it works now (`src/characters/hair/`)
- `scalp.ts` measures the head: skull and ear radius in every direction, the ear's place, a hairline drawn from its eyes and ears.
- `groom.ts` grows a style on it: a scalp tone that thins toward the hairline, layers of strand cards along a comb direction,
  root hairs and wisps at the edge, flyaways. Same seed, same hair. `styles.ts` holds the haircuts.
- `material.ts`: one material, one 1024 atlas (`tools/hair/atlas.py`, our own). Colour, grey, shine and curl are per head.
- Three distances of one haircut, switched by how much of the head a pixel covers; tips trail the head on a spring.
- `rocketbox.ts` `bareScalp`: the painted crop goes back to skin, only on heads with grown hair.
- `?oldhair` leaves the grown hair out (the faces chat's cut, or the old hair where there is none); `?hairlod=0|1|2` holds one distance.

## Cost (triangles; one draw at a time)
| | close-up | about 3 m | about 10 m |
|---|---|---|---|
| Mi-sook, perm | 18,906 | 1,978 | 392 |
| Delphine, crop | 15,354 | 2,272 | 506 |
| Nick, combed back | 18,906 | 1,870 | 350 |
| Ostrow, fringe | 7,320 | 842 | 158 |

Building all three takes about 0.05-0.12 s a head here, in slices. The atlas is one WebP download, not yet KTX2.
Memory, vertex and index data per head, close-up / 3 m / 10 m (KB): Mi-sook 882 / 91 / 16, Delphine 833 / 124 / 24, Nick 900 / 87 / 15,
Ostrow 455 / 56 / 11 (40 bytes a vertex; about twice that before packing). All three are held at once.

## Tools
- `tools/hair/film.ts`: a 10 s film at play speed, drawn frame by frame on a film clock (`__filmTime`).
- `tools/hair/lab.ts`: the characters test page, many views a minute (`--webgpu`, `--atmo night`, `--fov 40 --dist 3`).
- The boards come from the real game: `tools/faces/rig.ts`.

## Not done
- Only the four pilots have grown hair. The other generated heads wear the faces chat's first cuts (`src/characters/face/cuts.ts`) until
  theirs is grown; then those scalp cuts and the `cutOn` block in `Character.ts` go. Brows and beards there stay.
- Hats: hair is pressed under them by the old `pressUnderHat`; not yet checked on a hatted pilot.
- Ultra's hashed alpha is wired (`setHairHashed`) but not looked at. Movement has not been filmed yet.
- **Delroy (M3 "Hack", film `cut.m03_the_rules`, s2 and s4-s6, Low):** grey hair through the side of his cap over the ear, and a pale strip
  from behind the ear to the collar (mission play chat; picture on `claude/mission-play-74`, `docs/bot_runs/m03_dbg2/delroy_cap_low.jpg`).
  He is first after the pilots: a cropped coil cut that stops at the cap's band. Check on Low, which draws other hair paths.
