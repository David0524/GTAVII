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
