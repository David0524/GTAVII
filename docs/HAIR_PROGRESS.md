# HAIR_PROGRESS

## 31 December

- Hairlines: finer hairs over a faint shade of cut hairs in the skin; no whole lock runs along the line. Short hair ends on the ear's upper edge.
- Moustaches follow the lip and taper; heavy ones by name (Character.ts). Nick's stubble is patches of clipped hair (mark 0.47 in `hA.w`), the same patches shade hairlines and sideburns.
- Afros: from 3 m off the shape under the tufts is as big as the hair (loose black flakes, seed 400389912).
- The nearest version is DETAIL 0.8: about 19,000 to 21,000 triangles by style, measured offline.
- Older card hair: characters' shared material (`render/perObject.ts`), test in tests/hairSharedMaterial.test.ts. On High only a braided or bald head could still ask for it.
- Ultra: a new noise threshold each frame, averaged by TRAA (`setHairHashed`); three's alphaHash stood still and left dots. Before and after: shots/hair/U1. A slight grain stays at the edge in stills after 26 frames; not seen in motion.
- Seen on WebGPU High and on Low: Nick, Delphine, Claudette, Jimmy (30 December's state).

- Bald leads (mission play, Low, over the shoulder): the hair's arrays were freed before they were uploaded, when the first draw had been put off;
  the card held buffers of 0 bytes. `src/characters/render/releaseCpu.ts` frees each array only once its buffer is there; tests/hairRelease.test.ts.
- The player's own body on Low has a nearer version (`DETAIL_LEAD` 0.31: 3,500 to 4,400 triangles) in place of the 3 m one.
- Bald heads grow no sideburns (`underBald`); a passer-by's afro is filled up to its tufts.
- After a body is first built, one frame can still show the far version close up; seen once on Medium, gone in the next picture.

Open: the sideburns of Jimmy and Lonnie look a little speckled at 0.6 m; frame time needs a machine with a GPU; Teddy (M12, Low) and Delphine (M8, Medium) not looked at again since the cure.


## 30 December: the whole written cast looked at, 0.6-0.7 m, noon, High

- Nick: stubble as single 2 mm hairs (4,712 triangles at 1 m, about 1,500 at 3 m, none beyond). Every hair moves with the skin at its root (`FaceRig.ride(mesh, from)`). The painted shadow under it is the faces chat's.
- Sideburns on heads with grown hair: grown (`beard.ts`), placed from the measured front of the ear.
- Claudette: cornrows, plaited row by row (`groom.ts` `rows`). 16,592 triangles close up.
- Tightly coiled hair: atlas tile 7 is now small curls in loose tufts, always shown in true proportion; flat flakes are gone.
- Light and red hair: darker strands and roots (`material.ts` `fair`); white hair is unchanged.
- Sets: soft round curls. Balding men: a full ring above the ears. Hairline hairs are 13-28 mm and run into the hair behind.
- Pictures: shots/hair/ C1, D1, E1, F1, G1-G3, N3.

Known faults:
- Anna and Tina (borrowed heads): the head's own blond hair is painted on the skin before the ear.
- Manny: a few dark strands across the top of the ear.
- Jimmy's moustache (older cards) has a saw-toothed edge.

Not checked: WebGPU and Ultra for anything new in this list; frame time (no GPU here); wind seen in motion.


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
- Four distances of one haircut, switched by how much of the head a pixel covers; tips trail the head on a spring.
- `rocketbox.ts` `bareScalp`: the painted crop goes back to skin, only on heads with grown hair.
- `?oldhair` leaves the grown hair out (the faces chat's cut, or the old hair where there is none); `?hairlod=0|1|2` holds one distance.

## Cost (triangles; one draw at a time; a shadow pass draws the 3 m version, from 7 m the far one)
| | close-up | about 3 m | about 10 m | about 30 m |
|---|---|---|---|---|
| Teddy, parted | 21,130 | 1,834 | 392 | 66 |
| Mi-sook, perm | 20,042 | 2,022 | 400 | 66 |
| Delphine, crop | 17,344 | 2,460 | 554 | 74 |
| Nick, combed back | 20,358 | 1,870 | 366 | 66 |
| Ostrow, fringe | 7,934 | 862 | 162 | 26 |
| Mayhew, comb-over | 14,808 | 1,386 | 328 | 62 |

Vertex and index data (KB, measured): Teddy 842 / 71 / 14 / 2, Mi-sook 778 / 76 / 14 / 2, Delphine 789 / 112 / 22 / 2. 32 bytes a vertex.
All steps of a head are built together (0.05-0.2 s here, in slices). The atlas is one WebP download, not yet KTX2.
Positions are 16-bit fractions put back by the bind matrix: whoever reads them (the crowd's bake) must apply `mesh.bindMatrix`.

## Tools
- `tools/hair/film.ts`: a 10 s film at play speed, drawn frame by frame on a film clock (`__filmTime`).
- `tools/hair/lab.ts`: the characters test page, many views a minute (`--webgpu`, `--atmo night`, `--fov 40 --dist 3`).
- The boards come from the real game: `tools/faces/rig.ts`.

## Not done
- Only six people have grown hair (the pilots, Teddy, Mayhew). The other generated heads wear the faces chat's first cuts (`src/characters/face/cuts.ts`) until
  theirs is grown; then those scalp cuts and the `cutOn` block in `Character.ts` go. Brows and beards there stay.
- Hats: checked on the test page (flat cap on Teddy and Mayhew, headscarf shape on Delphine and Mi-sook): no hair comes through. Other hats not yet.
- Ultra's hashed alpha looked at without its temporal AA only (`?hairhash`): right shape, grainy edges; the AA has to smooth them, not yet seen.
- Movement is being filmed.
- **Delroy (M3 "Hack", film `cut.m03_the_rules`, s2 and s4-s6, Low):** grey hair through the side of his cap over the ear, and a pale strip
  from behind the ear to the collar (mission play chat; picture on `claude/mission-play-74`, `docs/bot_runs/m03_dbg2/delroy_cap_low.jpg`).
  He is first after the pilots: a cropped coil cut that stops at the cap's band. Check on Low, which draws other hair paths.

## 24 December, evening: the front edge (board H3)
- **The method** (`styles.ts` `edge`, `fill`; `groom.ts` `mark`, tone): single tapering hairs at the line; a band of longer ones behind; locks only from
  about 6-24 mm in, their roots broken up; the scalp's tone fades evenly to the eye. Single hairs root just above the tone (they were buried in it).
  Coils differ: in photographs the mass comes right to the line, so their tone fades within a centimetre and no curl stands alone.
- Lock paths are smoothed (hooks beside Teddy's ears are gone). Turning lag works on the film's clock: Teddy's tips trail up to 18.5 mm, still in half a second.
- Seen in the real game at noon: Nick, Delphine, Teddy (0.5 m and 1 m), Ostrow and Mayhew (1 m). Mi-sook's line was fixed after that, seen on the test page only.
- Drafts, only with `?hairdraft`: Delroy, Lisle, Prentiss, Jimmy. Wurtz waits for his own head (`crew` is written).
- Open: verdict on H3; Teddy's parting still a seam at 0.5 m; Delphine's coils a little leafy from behind; close-up cost up to about 22,400 triangles
  (budget 20,000); Ultra edges; Low frame time; WebGPU on this version.
