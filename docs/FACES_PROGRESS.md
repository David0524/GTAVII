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
