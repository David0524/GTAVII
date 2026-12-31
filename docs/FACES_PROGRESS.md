# FACES_PROGRESS: faces, skin, eyes, teeth, hair, beards, hands, speech

Branch `claude/characters-74-faces` (based on `characters-74-batch95` + `characters-74` 732a2b8b). Clothes, bodies and body
animation: the first characters chat (`docs/CHARACTERS_PROGRESS.md`). Its terms are agreed: it owns garments, body, anim/,
wardrobe/; this chat owns heads/, face/, skin, eye and hair shading, build/hair*, mhHair. Neck seam: head side here.

## F1: where it stands (2026-12-24), `shots/faces/board_F1_today.jpg`
Ten most-seen by scenes, missions and lines: Teddy, Delphine, Nick, Odessa, Mayhew, Ostrow, Rita, Mi-sook, Eleni, Ruth.
- **Hair**: authored hair lands behind the hairline and the grey "cap" under it shows as a band (Odessa, Mayhew, Rita,
  Mi-sook, Eleni); Ruth's bursts outward (`conformHairSteps`); styles do not match the sheets on most of them.
- **Skin**: fair tones render grey-white (Mayhew, Ostrow), deep tones flat. The scatter pass (`render/skinSSS.ts`) is wired
  only in the characters test page, never in the game.
- **Speech**: `ActorFrame.visemes/expr/blinks` reach `charactersActors.perform` and are dropped there.
- **Sameness**: Ostrow, Rita and Mi-sook share a skull and mouth; three women read as men.
- **Cost today, cutscene body**: Teddy 18k triangles, 3 draws; Ruth 111k triangles, 6 draws (53k of them hair, 35k head).

## Tools
- `tools/faces/rig.ts`: the real game kept open, portraits on request (WebGL2 about 30-75 s a face, WebGPU about 5 min here).
- `tools/faces/build-shapes.ts`: ICT expression shapes -> `public/characters/rb/face_shapes.bin`.
- `tools/faces/wgpuProbe.js`: copy of tools/perf/wgpuProbe.js on claude/perf-74.

## F2: skin colour (`shots/faces/board_F2_skin_colour.jpg`)
Cause: the sheets' skin hexes (skin in a bright picture) were used as reflectance. `face/skinTone.ts` `skinAlbedo()` converts once,
about the colour chart's two skin patches (L* 66 and 38). `?sheettone` = before. Heads take the new tone through `tintFor` (range
0.45-2.6), on skin only: the tint had coloured eyes and teeth. Open: Teddy's Rocketbox face is more orange than his tone.

## Speech and expression (`src/characters/face/`)
- `FaceRig.ts`: the shared ICT shapes added into a head's own positions and normals on the CPU; no new shaders. ICT heads only.
- `FaceActor.ts`: time constants, blinks (about every 4 s), small eye movements, lids that follow the eyes, breath.
- `shapes.ts`: the contract's 15 visemes and 17 expressions. `Character.setFace()`, called by `charactersActors.perform`. `?noface`.
- Seen in the game as held poses (Mayhew, Delphine): aa E O U FF PP SS, smile, brow_furrow, fear, blink. No spoken line filmed yet.
- Teddy and Nick (Rocketbox) do not move their faces yet.

## Haircuts (`face/groom.ts`, `tools/faces/build-grooms.ts`)
Locks grown on ICT's scalp and stored against it, so a cut lands on every identity with its hairline. 14 cuts, brows, moustaches,
beard, sideburns; `face/cuts.ts` says who wears what. `?oldcuts` = before. 9-49k triangles close up; no far version yet.
In progress: seen on the preview page (`tools/faces/preview_server.ts`), only Delphine's in the game.

## Lips
The face map's lips lie at v 0.35-0.51 (measured); `ict_tex.py` had painted them about 0.431, inside the mouth. Fixed there; maps are
repainted with `bake-ict.ts <name> --texonly`, then `head-ktx2.ts <ids>` (the game loads the KTX2 copies).

## A room's light on people (`render/roomLight.ts`, `?roomlight`, off)
Agreed with interiors 2 (24 Dec): `Interiors.lightAt` gives fillUp, fillDown, key, dir in the walls' unit; key is not in the fill. Skin
reads it per object (`userData.room`), in place of the scene's lights. Tried on the preview page with made-up values only. Waiting for
`lightAt` in the game; then `easeRoom` per person (head height for cutscene bodies), the gray ball in the Corwin, and the same hook
offered to clothes, hair and crowd.

## Faces by measure (`tools/faces/identity.py`)
`show` prints a head's measures in mm; `solve <name> nose=+6 ...` finds the ICT identity mix that reaches them. Delphine (read too
young), Teddy and Nick (`?ictleads`) are done so. Next: Rita, Mi-sook, Ostrow.

## 2026-12-24, second session: real skin, lashes, eyes

- **Real skin** (`tools/faces/skins.py`, `skin_landmarks.py`, `set_skins.py`): the 2048 px Rocketbox photo heads (MIT) are laid on the common
  head's face map by 468 matched points (MediaPipe, a tool only). Kept: fine colour marks, the wide redness, relief under 8 mm, the shine map. Removed: the
  person's own tone and the light in the photograph. Each written character has a main and a second skin, mirrored and shifted by the seed. The result is
  baked into the maps each head already had: no new textures, draws or shaders. The skins themselves are not in the repo (`data/raw_skins`, ignored):
  rebuild with a sparse clone of microsoft-rocketbox, then `skins.py <Adults dir> data/raw_skins`.
- **Eyelashes**: they had never been drawn on a written character (dropped with the photo heads' hair cards). Now `lashMesh`: one small blended draw on
  the head's own vertices, nearest detail only. `?nolashes`.
- **Lids' shadow** on each eyeball, measured from that eye's own opening (`hage`). `?noeyeshade`. **Where the lips meet** it is dark. `?litlips`.
- **Necks**: Teddy and Nick were cut through the chin (0.125 m under the eyes); now 0.15 and 0.137. Delphine 0.137 (a gap opened when she bowed her head).
- **Likeness between heads** measured as mean distance over the face: the Ferraro, Krause, Wilkie and Kitt group stood about 3 mm apart (the cast's mean pair is 10).
  19 people reshaped toward their sheets with `identity.py`. Jung-ho had a woman's measures.
- **Glasses** by the sheet's words (`glassesFrom` in cast.ts): half-moons, cat-eye, black-framed, thick, tinted.
- Rebuild order: `set_skins.py`, `bake-ict.ts <name>` (whole head) or `--texonly`, then `head-ktx2.ts`. Never run two whole bakes at once without
  restoring `index.json` after: each rewrites it.

## 24 and 25 December: years, zones, colour, acting

- **Under 25: out.** All 31 Rocketbox pool heads looked at side by side; 21 could pass for under 25 and are in `POOL_OUT` (`heads/rocketbox.ts`; `tests/adults-only.test.ts` names the ten that stay). 34 new passers-by (`tools/faces/pool.py`, 31 to 70) take every hairstyle, with the cuts grown on them at 30% (LOD 1) or 50% (LOD 0) of the locks and the hair's colour on the scalp under them.
- **Years** (`old` in `ict_leads.json` / `ict_pool.json`, 0 at 30, 1 at about 65): form in `bake-ict.ts` (bags, hanging outer lid, hollow temples and cheeks, jowls, thinner lips, neck bands), lines in `ict_tex.py`, each person's own.
- **Zones** (`ict_tex.py`): paler forehead, darker sockets, red nose, cheeks and ears, lighter high planes on deep skin, oil in patches, softer uneven lips.
- **Colour maps are UASTC** (`fine` in `tools/textures/ktx2.ts`). ETC1S was up to 11 levels off in blue where Delphine's skin has about 28: violet blotches, green cast. Mean error now 0.8 (was 3.2). 2048: about 1.5 MB a file, 5.3 MB on the GPU (calculated).
- **Size by use** (`grade` in `characters/index.ts`): cast heads stand at 1024 on High and Ultra; the first three people of a film get 2048 colour put under the face on screen, fetched behind the scene, and go back after it. Not yet seen swapping in the running game.
- **Sheen by day** (`skinLighting.ts`, look critic's find): 3.2% facing, from where the reflection points. `?nosheen`, `window.__sheen`.
- **Mouth timing from the voice** (`tools/faces/lips.mjs`, checked by `sync.ts`): needs audio's sound lengths for all lines. **Acting** (`src/cinematics/acting.ts`): brows, lids, blinks, nods and breath from each line's words and emotion; the scene's own gaze always wins.
- Open: WebGPU, Low, hands, beards, Mei-lin's neck, passers-by in a real street, Odessa with the sheen.

## Round of 25 to 30 December: Nick (boards 3, 4) and Delphine (boards 1, 2)

- **Neck**: two cords, a hollow in front of each, a man's Adam's apple, age bands and lines (`face/neck.ts`, `?plainneck`); the body's coarse throat and chest halved twice for the cast, once for passers-by near you (`build/neckDense.ts`, `?coarseneck`), normals eased.
- **The jaw line is measured on each head** (`chinDrop`): chins end 100 to 151 mm under the eyes; 110 was used for all, so jaw shade, beard and cords began across many men's chins.
- **Head and body meet over 26 mm**, not 65: chin, throat and beard keep their skin (`?longfade`). Plain skin over the painted crop no longer reaches down the forehead (`?bare0`).
- **Lips**: the colour runs to the corners and fades (it broke off at three quarters, like a tongue). All 39 heads and the pool.
- **Eyes**: lids follow a raised gaze; the hairline loop round the lashes is gone (edge pixels read past the card).
- **Women**: new `woman` sculpt (ears, jaw, nose, chin, brow ridge, cheekbones), Delphine 1, the other eleven 0.7. Claudette older. Delphine's brows parted into hairs (`browHair`).
- **Low sun**: softer, less red edge of light on deep skin; body skin gets no direct light at the very edge of its own shade (`?facets`).
- **Passers-by**: glasses about 1 man in 4, 1 woman in 6 (crowd chooses who), lenses 46 to 56 mm.
- **Open**: faces dark in open shade (asked baked light for numbers); WebGPU, Low and measured costs not checked since these changes.
