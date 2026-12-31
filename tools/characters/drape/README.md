# Clothes cut flat, sewn and hung

1. `export.ts --who <lead | char.id | seed> [--set act1] [--kit id] --out DIR`: body, old kit, weights and poses of the wearer.
2. `shirt.py DIR out.npz 6 [style]` (tie, long, longtie, rolled, polo, tee, out; `shirt_kit.py ... [triangles] [bow]`) / `jacket.py DIR out.npz 7`: flat pieces, sewn with the arms raised (`cloth.py`), arms let down, hung in the idle pose. About a minute. Try 12 mm first.
3. `look.py DIR out.npz pic.png [angles] [all]`: a flat-shaded look at it.
4. `shirt_kit.py` / `jacket_kit.py DIR out.npz <kit id>`: collar, buttons, belt, reduced mesh, weights, folds in the normal map, hide list; writes `public/characters/rbg/<kit id>.*` (`KITTEX=1024` for shared kits).
5. `../ktx2-garments.ts <kit id> --force`.
6. `wardrobe/kits.ts` `hungKit`: which outfit wears it. A kit is bound to body vertices, so one hanging fits every build.

`../layers.ts char.id`: what comes through what, standing, walking, seated. Python: numpy, scipy, numba, pillow, matplotlib, bpy (ray casting only).
Vertices marked `hung` keep the shape they are bound with (garmentFit.ts); slots: 1 top, 2 bottom, 3 outer, 4 keeps the texture's own colour (belt, buttons), 5 tie.

Trousers: `trousers.py DIR tr.npz 7` (DIR exported with `--q oldrest`, standing square), then `trousers_kit.py tr.npz DIR trp.npz`; `TROUSERS=trp.npz shirt_kit.py ...` puts them in a kit. All pieces of one kit must be hung on the same export.

Coats: `jacket.py DIR out.npz 7 <cut>` (cuts.py: suit, sportcoat, blouson, cardigan, smock, overcoat), `jacket_kit.py DIR out.npz <kit id>`, both with `TROUSERS=trp.npz`. DIR is exported with the kit whose shirt shows (`--kit mh_nick_suit` shirt front and tie, `--kit mh_teddy_khaki` open-necked shirt and belt). Outfits wear them with `style: { skirt: 1 }`: the hem swings on the skirt bones.

Pantsuit (`mh_h_wsuit_slacks`): DIR exported with `--kit mh_h_blouse_slacks`; `women.py DIR out.npz jacket 7 --ease 0.03 --hem 0.005`, `women_kit.py DIR mh_h_wsuit_slacks out.npz --inner --under 9`, `under.ts mh_h_wsuit_slacks 3 0.015 0.004 follow`. Its hem takes the slacks' bone weights. The other women's coats: `under.ts <kit> 3 0.035 0.004`.

Nick's suit is `mh_nick_suit74` (cut `belly`, on his own body); street men's is `mh_nick_navy` (cut `suit`, on an average man's: his body before 25 Dec, weight 0.66): a coat hung over a belly winged at the armpits of a slim man. DIR for both: `--kit mh_h_longshirt_tie`. Mid-grey base colour: the shader divides by it.

All of the shirts with a tie and the two suits (`mh_nick_suit74`, `mh_nick_navy`) from nothing: `rebuild_ties.sh <work dir> <python> [keep]`, about 25 minutes (`keep`: cloth already hung, only the kits). The shared shirts hang on Teddy: his neck is as long as Nick's. Delphine's dress: `export.ts --who char.delphine_moore --kit mh_h_shirtwaist --out DIR`, `women.py DIR dress.npz shirtwaist 7`, `women_kit.py DIR mh_delphine_dress74 dress.npz`, `ktx2-garments.ts mh_delphine_dress74 --force`. Then `tests/layers.test.ts`.

Delphine's pantsuit and trench: `export.ts --who char.delphine_moore --kit mh_h_blouse_slacks --out DIR`; the suit: `UNDER=trousers jacket.py DIR jk.npz 6 pantsuit` (hung over a rounded chest form and the slacks alone), `NOCOLLAR=1 jacket_kit.py DIR jk.npz mh_delphine_suit74 5500`; the trench: `women.py DIR coat.npz coat 7`, `women_kit.py DIR mh_delphine_trench74 coat.npz --inner --nocollar`, `under.ts mh_delphine_trench74 3 0.035 0.004`. The blouse under both is worn as a collarless shell.
