# Asset and tool licences

Licence gate: docs/briefs/FREE_ASSETS.md. Each stream appends its own section. For every entry, the
licence was checked by reading the actual LICENSE/COPYING file, not a badge or listing.

## Audio (audio stream, branch claude/audio-tenderloin-74)
Checked 2026-11-27; updated 2026-12-02. Every shipped sound is self-made synthesis (per-file ledger:
docs/AUDIO_SOURCES.md and docs/AUDIO_SOURCES_VOICES.md) **except three CC0 engine recordings from Freesound**
(rows below), used as the recorded layer of the hybrid player-car engine. No Sonniss, BBC or other library files
are in the build. If any are adopted later, each gets a row here first (Freesound: CC0 or CC-BY 4.0 only,
credited; Sonniss GDC bundles: only after reading the bundle licence for game use and web-build redistribution).

| What | Source | Licence (file read) | Files / where | Shipped to players? | Attribution |
|---|---|---|---|---|---|
| All baked one-shots, loops, engines, ambience, music, weather, vendor, crowd and combat sounds | Own procedural synthesis (`src/audio/synth`, `src/audio/worklets`) | Project's own work | Generated in the browser at load; `public/audio/thunder.*` (own bakes, encoded) | Yes | None needed |
| Rendered speech (`public/audio/voice/`, build output, not in git) | Generated at build time by eSpeak NG from narrative's own lines | The audio is program output from our own text. eSpeak NG's code and voice data are GPL-3.0 and are **not** shipped (see next row). | `npm run audio:voices:build` | Yes (the audio only) | None needed; eSpeak NG credited in Credits as a courtesy |
| `@echogarden/espeak-ng-emscripten` 0.3.5 (eSpeak NG, WASM) | npm; source github.com/echogarden-project/espeak-ng | GPL-3.0 (`COPYING` in the package, read) | `tools/audio/voices.ts`, Node, build time only | **No.** Gate allows GPL tools at build time only; no `src/` import, absent from the production bundle (verified) | n/a |
| `ffmpeg-static` 5.3.0 (static ffmpeg binary) | npm | Wrapper `LICENSE` GPL-3.0; binary `ffmpeg.LICENSE` GPL-3.0 (both read) | `tools/audio/voices.ts`, `tools/audio/bake.ts`, `tools/audio/*-check.ts` (listening montages), separate process at build/dev time | **No** | n/a |

| Kokoro-82M v1.0 text-to-speech model (`onnx-community/Kokoro-82M-v1.0-ONNX`, fp32 `model.onnx`, sha256 `8fbea51ea711f2af382e88c833d9e288c6dc82ce5e98421ea61c058ce21a34cb`), run by `kokoro-js` 1.2.1 | huggingface.co/hexgrad/Kokoro-82M (model card read 2026-12-09) | **Apache-2.0** weights; `kokoro-js` Apache-2.0. Model card: trained on permissive/non-copyrighted audio, which includes synthetic audio from closed commercial TTS (the providers' terms are the model author's matter; flagged to oversight, who approved the use 2026-12-09) | `tools/audio/kokoro/` (own npm install), build time only | **No** (only its audio output, in `public/audio/voice_kokoro/`) | None required; credited as a courtesy |
| Kokoro stock voice packs: am_michael, am_fenrir, am_puck, af_heart, af_bella, af_nicole, af_sarah, af_kore, af_aoede | same model repo (`voices/*.bin`) | Apache-2.0 (part of the model) | used by name in `tools/audio/kokoro/cast.json` | No (only the audio) | n/a. Stock voices only, no cloning or imitation of any real person; voices named after commercial TTS stock voices (alloy, nova, sky, echo, onyx, fable) and `am_santa` excluded |

### Freesound CC0 recordings (hybrid player-car engines, 2026-12-02)
Licence read on each sound's own Freesound page on 2026-12-02: the page links creativecommons.org/publicdomain/zero/1.0
(CC0 1.0 Universal, public domain dedication: no attribution required, commercial use and redistribution allowed).
We use Freesound's HQ preview (128 kbit/s MP3), not the original file, because originals need a Freesound login; the
preview is the same recording. Each is cut to the excerpt below, high-passed at 25 Hz, level-flattened (0.25 s
envelope), normalised and re-encoded (Opus 96k and AAC 128k) by `tools/audio/engine-grains.ts --build`. The vehicle
makes in the titles are the recordists' descriptions of what they recorded; nothing in the game names them.

| What | Source (author, Freesound id) | Licence (page read) | Files / where | Shipped to players? | Attribution |
|---|---|---|---|---|---|
| Big-block V8 at cold fast idle, 16 s (17-33 s of the recording) | "1978 Cadillac Eldorado Biarritz - Engine Start, Exhaust Idle, Revving and Shutdown" by inspire153, freesound.org/people/inspire153/sounds/873856/ | CC0 1.0 | `public/audio/engines/v8_big.{webm,m4a}` | Yes | Not required; credited in Credits as a courtesy |
| Small-block V8 at warm idle, 12 s (29-41 s) | "Chevrolet Caprice (motor at different speeds & driving away)" by romanholtwick, freesound.org/people/romanholtwick/sounds/391671/ | CC0 1.0 | `public/audio/engines/v8_small.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Inline six just after start-up, 2.2 s (0.5-2.7 s) | "Inline Six.wav" by dudebrobrodude, freesound.org/people/dudebrobrodude/sounds/466715/ | CC0 1.0 | `public/audio/engines/i6_worn.{webm,m4a}` | Yes | Not required; credited as a courtesy |

### Freesound CC0 field recordings (realism layer, 2026-12-03)
Licence read on each sound's own Freesound page on 2026-12-03 (links creativecommons.org/publicdomain/zero/1.0). HQ
previews (128 kbit/s MP3), cut, high-passed, faded and RMS-normalised (one-shots) or seam-crossfaded into a loop by
`tools/audio/field-recordings.ts --build`; `tools/audio/licence-check.ts` checks every shipped file against
`public/audio/rec/rec.json` and this table. Rejected after listening: #383160 (Eurasian collared dove, not in 1974 New
York), #254069 (a person's voice in the take), #737211 (call too weak over the room).

| What | Source (author, Freesound id) | Licence (page read) | Files / where | Shipped to players? | Attribution |
|---|---|---|---|---|---|
| Sparrows outside a flat (6 cuts: 11.18-11.78 s, 6.84-7.58 s, 1.16-1.8 s, 0.28-0.88 s, 9.74-10.4 s, 8.76-9.34 s) | "House sparrows" by freemaster2, freesound.org/people/freemaster2/sounds/670176/ | CC0 1.0 | `public/audio/rec/rec.bird.sparrow.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Urban dawn song (4 cuts: 114-114.54 s, 88.56-89.28 s, 63.66-64.28 s, 54.92-55.56 s) | "210504 American Robin, dawn song close, roof, urban residential" by TRP, freesound.org/people/TRP/sounds/616969/ | CC0 1.0 | `public/audio/rec/rec.bird.robin.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Urban morning song (2 cuts: 20.98-21.52 s, 8.62-9.2 s) | "120312 American Robin, early morning song, urban residential" by TRP, freesound.org/people/TRP/sounds/616529/ | CC0 1.0 | `public/audio/rec/rec.bird.robin.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Mourning dove coos (5 cuts: 40.18-41.38 s, 56.96-58.8 s, 29.36-30.48 s, 6.14-7.84 s, 19.14-20.96 s) | "mourning_dove _2017-06-06.wav" by nathankwright, freesound.org/people/nathankwright/sounds/456930/ | CC0 1.0 | `public/audio/rec/rec.bird.dove.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| A pigeon cooing (4 cuts: 21.74-22.44 s, 28.86-29.92 s, 34.52-35.76 s, 32.1-33.1 s) | "pigeon walking and cooing.wav" by 5ro4, freesound.org/people/5ro4/sounds/701282/ | CC0 1.0 | `public/audio/rec/rec.bird.pigeon.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Rock pigeons in a dock building (2 cuts: 196.5-197.02 s, 26.68-27.16 s) | "AMBNaut Rock pigeons nesting in an old dock building" by vhio, freesound.org/people/vhio/sounds/811709/ | CC0 1.0 | `public/audio/rec/rec.bird.pigeon.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Starling calls (4 cuts: 141.4-141.8 s, 14.22-14.86 s, 139.34-139.66 s, 43.36-43.84 s) | "starlings / sturnus vulgaris" by ikayuka, freesound.org/people/ikayuka/sounds/264487/ | CC0 1.0 | `public/audio/rec/rec.bird.starling.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Standing under an umbrella in the rain (1 cut: 77-86 s) | "Rain From Under Umbrella.wav" by dannydandanshababaloo, freesound.org/people/dannydandanshababaloo/sounds/593191/ | CC0 1.0 | `public/audio/rec/rec.rain.umbrella.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Room tone of a city apartment (1 cut: 2-11 s) | "Apartment Room Tone.wav" by cMilan, freesound.org/people/cMilan/sounds/426767/ | CC0 1.0 | `public/audio/rec/rec.room.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Distant traffic over a quiet city at night (1 cut: 42.5-51.5 s) | "AMB-Night,Quiet,DistantTraffic,Lisbon,Portugal" by soundandmelodies, freesound.org/people/soundandmelodies/sounds/776263/ | CC0 1.0 | `public/audio/rec/rec.wash.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |

Rain by surface (added 2026-12-03, same process; licence read on each page and checked by `licence-check --online`):

| What | Source (author, Freesound id) | Licence (page read) | Files / where | Shipped to players? | Attribution |
|---|---|---|---|---|---|
| Rain on a city street at night (loop: 41.5-50.5 s) | "Stereo Midnight City Rain 2" by itinerantmonk108, freesound.org/people/itinerantmonk108/sounds/684816/ | CC0 1.0 | `public/audio/rec/rec.rain.pavement.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Rain falling into a puddle (loop: 9.5-18.5 s) | "EXT_RainInPuddle.wav" by jongrubbs, freesound.org/people/jongrubbs/sounds/202898/ | CC0 1.0 | `public/audio/rec/rec.rain.puddle.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Rain on a metal awning (loop: 37.5-46.5 s) | "Rain on Metal Awning.wav" by digimistic, freesound.org/people/digimistic/sounds/684023/ | CC0 1.0 | `public/audio/rec/rec.rain.metal.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Rain on a canvas awning (loop: 40-49 s) | "rain-on-canvas-awning.wav" by 1888software, freesound.org/people/1888software/sounds/554577/ | CC0 1.0 | `public/audio/rec/rec.rain.canvas.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Rain on a car roof, heard inside (loop: 32.5-41.5 s) | "rain_on_car_roof_inside.flac" by JohanHauskater, freesound.org/people/JohanHauskater/sounds/679357/ | CC0 1.0 | `public/audio/rec/rec.rain.carroof.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Big raindrops on fabric (loop: 14-23 s) | "red skirt rain on fabric, big raindrops 08.mp3" by TRP, freesound.org/people/TRP/sounds/575224/ | CC0 1.0 | `public/audio/rec/rec.rain.cloth.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |

More bird species by hour (added 2026-12-03, same process). No CC0 chimney swift recording was found, and the European
swift (a different call) was not used in its place:

| What | Source (author, Freesound id) | Licence (page read) | Files / where | Shipped to players? | Attribution |
|---|---|---|---|---|---|
| Cardinal song from a rooftop (4 cuts: 78.34-79.6 s, 68.04-71.14 s, 74.38-74.8 s, 82.42-82.86 s) | "210218 Cardinal, song, top of tree, pretty close, noisy, roof, 77mel 9am.wav" by TRP, freesound.org/people/TRP/sounds/616883/ | CC0 1.0 | `public/audio/rec/rec.bird.cardinal.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Cardinal close up (2 cuts: 0.3-0.9 s, 1.24-1.94 s) | "Northern Cardinal Closeup" by itinerantmonk108, freesound.org/people/itinerantmonk108/sounds/737543/ | CC0 1.0 | `public/audio/rec/rec.bird.cardinal.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Catbird mews over traffic (4 cuts: 84.58-85.28 s, 35.2-35.96 s, 90.96-91.88 s, 123.06-123.76 s) | "200712 Grey Catbird, calls meows, noisy traffic, PEC 8am.flac" by TRP, freesound.org/people/TRP/sounds/567705/ | CC0 1.0 | `public/audio/rec/rec.bird.catbird.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Blue jay calls, urban roof (4 cuts: 38.68-39.38 s, 54.16-54.9 s, 83.74-84.48 s, 71.14-71.86 s) | "210208 Blue Jay, calls, pretty close, noisy urban, roof, 77mel 9am.wav" by TRP, freesound.org/people/TRP/sounds/616879/ | CC0 1.0 | `public/audio/rec/rec.bird.jay.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Blue jays in an urban backyard (2 cuts: 64.44-65.78 s, 77-78.5 s) | "210913 Blue Jay, calls many, close, urban backyard, TORONTO 9am.wav" by TRP, freesound.org/people/TRP/sounds/616988/ | CC0 1.0 | `public/audio/rec/rec.bird.jay.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Crow caws, urban residential (4 cuts: 9.28-9.8 s, 10.54-11.06 s, 4.76-5.3 s, 7.7-8.26 s) | "American Crow, calls, close and distant, urban residential, 2011.wav" by TRP, freesound.org/people/TRP/sounds/577094/ | CC0 1.0 | `public/audio/rec/rec.bird.crow.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Herring gull over a roof (4 cuts: 9.06-9.74 s, 7.22-7.84 s, 3.94-4.6 s, 10.44-11.02 s) | "Herring Gull passing over roof" by genghisattenborough, freesound.org/people/genghisattenborough/sounds/744592/ | CC0 1.0 | `public/audio/rec/rec.bird.gull.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Mockingbird song phrases (5 cuts: 6.84-8.1 s, 33.12-34.22 s, 166.32-167.64 s, 54.02-55.36 s, 50.36-51.62 s) | "Northern Mockingbird" by may23rd2007, freesound.org/people/may23rd2007/sounds/515108/ | CC0 1.0 | `public/audio/rec/rec.bird.mockingbird.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Common grackle song (5 cuts: 35.9-37.04 s, 23.2-24.2 s, 24.96-25.82 s, 12.72-13.56 s, 1.52-2.48 s) | "Common Grackle song 2pm Stratford b 190419.flac" by TRP, freesound.org/people/TRP/sounds/574258/ | CC0 1.0 | `public/audio/rec/rec.bird.grackle.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Dog bark, one (1.89-2.4 s) | "Street Dog Barking" by Globofonia, freesound.org/people/Globofonia/sounds/698345/ | CC0 1.0 | `public/audio/rec/rec.dog.bark.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Dog bark, one (1.15-1.66 s) | "Street dog barking" by SpinOpel, freesound.org/people/SpinOpel/sounds/772715/ | CC0 1.0 | `public/audio/rec/rec.dog.bark.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Dog bark, a bigger dog (4.29-4.8 s) | "Dogs Barking" by darranambler, freesound.org/people/darranambler/sounds/344955/ | CC0 1.0 | `public/audio/rec/rec.dog.bark.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Dog barks, a small dog (2 cuts: 0.41-0.92 s, 2.36-2.87 s) | "Dog barking in the street.wav" by Wax_vibe, freesound.org/people/Wax_vibe/sounds/638003/ | CC0 1.0 | `public/audio/rec/rec.dog.bark.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| Dog collar and tags jingling (2 cuts: 3.33-3.8 s, 12.39-12.86 s) | "Dog Collar Jingling.mp3" by AKFeniks, freesound.org/people/AKFeniks/sounds/611827/ | CC0 1.0 | `public/audio/rec/rec.dog.tags.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |

Room beds per room type (added 2026-12-09, same process). Every loop was checked for intelligible speech with an offline
recognizer (none). Rejected: #427858 and #427859 (police station takes with music in them, and real recorded music is not
allowed), #640627 (a pediatric hospital; the no-child rule). No CC0 hotel-lobby recording was found:

| What | Source (author, Freesound id) | Licence (page read) | Files / where | Shipped to players? | Attribution |
|---|---|---|---|---|---|
| A long hospital corridor (loop: 47-56 s) | "HOSPITAL - LONG CORRIDOR - ATMO / AMB (01)" by tferrino, freesound.org/people/tferrino/sounds/618354/ | CC0 1.0 | `public/audio/rec/rec.room.hospital.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| An audience murmuring in a theater (loop: 159.5-168.5 s) | "Crowd Ambience - Theater" by ElevatorFan2020, freesound.org/people/ElevatorFan2020/sounds/853576/ | CC0 1.0 | `public/audio/rec/rec.room.cinema_house.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| A movie theater lobby (loop: 49-58 s) | "Movie theater lobby" by ANARKYA, freesound.org/people/ANARKYA/sounds/883181/ | CC0 1.0 | `public/audio/rec/rec.room.cinema_lobby.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |
| A police teletype and the room around it (loop: 62-71 s) | "G16-11-Police Teletype and Ambience.wav" by craigsmith, freesound.org/people/craigsmith/sounds/438135/ | CC0 1.0 | `public/audio/rec/rec.room.precinct.*.{webm,m4a}` | Yes | Not required; credited as a courtesy |

Not allowed for audio (gate): BBC Sound Effects (RemArc licence is non-commercial), any NC/ND or "no raw
redistribution" library, real recorded music, imitations of real voices, stations or jingles.

## UI, map and cinematics (UI stream, branch claude/ui-cinematics)
The date is the check date. Since 2026-11-27 the vehicle decals and street-sign blades also use the T74 faces and Libre Franklin (engine).

| Asset (shipped files) | Source | Licence | Checked | Attribution / notes |
|---|---|---|---|---|
| T74 Heros, Heros Cn, Schola, Cursor (`public/fonts/T74*.woff2`) | TeX Gyre, CTAN `fonts/tex-gyre` (GUST e-foundry) | GUST Font License (LPPL 1.3c) | 2026-11-26 | Renamed subsets, as the licence asks. **Not OFL**: this conflicts with FREE_ASSETS "OFL only" and is raised with the user for a decision (keep, or swap to OFL/Apache equivalents) |
| Libre Franklin (`public/fonts/LibreFranklin-500-900.woff2`) | github.com/google/fonts `ofl/librefranklin` | SIL OFL 1.1 | 2026-11-26 | Licence text in `public/fonts/OFL-LibreFranklin.txt` |
| Patrick Hand (`public/fonts/PatrickHand-400.woff2`) | github.com/google/fonts `ofl/patrickhand` | SIL OFL 1.1 | 2026-12-09 | Latin subset, name kept (no Reserved Font Name). Licence text in `public/fonts/OFL-PatrickHand.txt`. Teddy's Pocketbook |
| Caveat (`public/fonts/Caveat-400-700.woff2`) | github.com/google/fonts `ofl/caveat` | SIL OFL 1.1 | 2026-12-09 | Latin subset, wght 400–700, name kept. Licence text in `public/fonts/OFL-Caveat.txt`. Delphine's Pocketbook |
| Cedarville Cursive (`public/fonts/CedarvilleCursive-400.woff2`) | github.com/google/fonts `ofl/cedarvillecursive` | SIL OFL 1.1 | 2026-12-09 | Latin subset, name kept. Licence text in `public/fonts/OFL-Cedarville.txt`. Nick's Pocketbook |
| Map pictograms, landmark glyphs, touch and HUD glyphs | Our own, drawn in code (`src/ui/map/pictograms.ts`, `src/ui/Prompts.ts`) | Ours | 2026-11-27 | No third-party icon set yet. If one is adopted, Tabler/Lucide (MIT) or Phosphor (MIT) per FREE_ASSETS, logged here |
| Title wordmark (`public/ui/wordmark.svg`) | Our own constructed lettering (`tools/ui/wordmark.py`) | Ours | 2026-11-26 | Not a font |
| Map street geometry, landmark and subway positions | OpenStreetMap, via the engine's `public/data` | ODbL 1.0 | 2026-11-27 | "Map data © OpenStreetMap contributors, ODbL" on the title footer, the map screen and Credits › Data sources |
| Building footprints and heights (in map renders) | NYC Open Data (Building Footprints, PLUTO), via the engine | NYC Open Data terms of use | 2026-11-27 | "NYC Open Data" beside the OSM credit |
| Map aerial tile pyramid (`public/map/aerial/{0-3}/*.webp`, `manifest.json`) | Our own engine renders (`tools/ui/mapAerial.ts` colour + height passes, graded by `tools/ui/mapComposite.py`) | Ours (derived from OSM and NYC Open Data below) | 2026-11-27 | Underlying geometry: OpenStreetMap contributors (ODbL 1.0) and NYC Open Data (building footprints, heights). Map screen shows "Map data © OpenStreetMap contributors, ODbL" and "NYC Open Data" |
| Map aerial renders (mockups; directions A and C) | Our own engine, rendered by `tools/ui/mapAerial.ts` | Ours (derived from the data above) | 2026-11-27 | Carries the same data credits |
| Regional map land (`public/map/region.json`, baked by `tools/ui/mapRegion.ts`) | NYC Open Data Borough Boundaries `gthc-hcne` (NYC Dept. of City Planning, shoreline-clipped); US Census Bureau cartographic boundaries `cb_2023_us_county_500k` (NJ counties) | NYC Open Data terms of use (free use, no restrictions); US Census data is US Government work, public domain | 2026-11-27 | Projected with the game's geo.project, clipped, simplified (12 m). Credit covered by the map screen's existing "NYC Open Data" line; Census credit added to Credits › Data sources |
| Cutscene and UI sounds | None shipped by this stream | — | — | Audio is the audio stream's |
| Reference images (period print, game UIs) | Listed in `docs/research/UI_REFERENCES.md` | Various ©, and public domain | 2026-11-26 | **Never committed or shipped**: links only |

## Vehicles

All the vehicle textures come from **ambientCG**. The licence was checked on 2026-11-27 at
https://docs.ambientcg.com/license/, which says: "All ambientCG assets are provided under the Creative
Commons CC0 1.0 Universal License… You can include the raw files in your project, for example a video
game."

Each file was converted to greyscale, resized to 512² and re-encoded as JPEG (q88).

| File (public/vehicles/tex/) | Source asset | Source map | Licence | Used for |
| --- | --- | --- | --- | --- |
| rubber_h.jpg | [Rubber004](https://ambientcg.com/view?id=Rubber004) | Displacement (1K-JPG) | CC0 1.0 | tyre micro-texture (bump) |
| rubber_r.jpg | Rubber004 | Roughness | CC0 1.0 | tyre roughness |
| leather_h.jpg | [Leather026](https://ambientcg.com/view?id=Leather026) | Displacement | CC0 1.0 | vinyl roof and seat grain (bump) |
| leather_r.jpg | Leather026 | Roughness | CC0 1.0 | vinyl and seat roughness |
| metal_r.jpg | [Metal009](https://ambientcg.com/view?id=Metal009) | Roughness | CC0 1.0 | chrome wear in the roughness |
| grime.jpg | [SurfaceImperfections003](https://ambientcg.com/view?id=SurfaceImperfections003) | Color | CC0 1.0 | dirt and rain-streak mask on paint and glass |
| rust.jpg (also tex2k/) | [PaintedMetal008](https://ambientcg.com/view?id=PaintedMetal008) | Displacement (2K-JPG) | CC0 1.0 | rust chip field: the chips (relief below the paint) as a signed distance, 0.5 on the edge, plus the scan's pitting; added 2026-12-17 (licence re-checked at https://docs.ambientcg.com/license/) |

Optional credit (CC0 needs none): "Created using Rubber004, Leather026, Metal009 and
SurfaceImperfections003 from ambientCG.com, licensed under CC0 1.0 Universal."

Period photographs in `references/` are reference only (shape and colour) and are not shipped.

## Interiors: prop models (tools/interiors/fetchProps.ts)

| Key | Asset | Source | Licence | Checked | Files | Authors / attribution |
|---|---|---|---|---|---|---|
| kitchen_chair | Painted Wooden Chair 02 | https://polyhaven.com/a/painted_wooden_chair_02 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/kitchen_chair.glb | Kirill Sannikov (no attribution required) |
| kitchen_chair_b | Painted Wooden Chair 01 | https://polyhaven.com/a/painted_wooden_chair_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/kitchen_chair_b.glb | Kuutti Siitonen (no attribution required) |
| kitchen_table | Painted Wooden Table | https://polyhaven.com/a/painted_wooden_table | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/kitchen_table.glb | Kirill Sannikov (no attribution required) |
| cloth_table | Dining Table | https://polyhaven.com/a/dining_table | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/cloth_table.glb | Aron Łyczek (no attribution required) |
| kitchen_cabinet | Painted Wooden Cabinet | https://polyhaven.com/a/painted_wooden_cabinet | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/kitchen_cabinet.glb | Kirill Sannikov (no attribution required) |
| club_sofa | Sofa 02 | https://polyhaven.com/a/sofa_02 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/club_sofa.glb | Kirill Sannikov (no attribution required) |
| parlour_armchair | Arm Chair 01 | https://polyhaven.com/a/ArmChair_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/parlour_armchair.glb | Kirill Sannikov (no attribution required) |
| settle_bench | Painted Wooden Bench | https://polyhaven.com/a/painted_wooden_bench | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/settle_bench.glb | Kirill Sannikov (no attribution required) |
| cafe_table | Round Wooden Table 01 | https://polyhaven.com/a/round_wooden_table_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/cafe_table.glb | Ulan Cabanilla (no attribution required) |
| bar_stool | Metal Stool 01 | https://polyhaven.com/a/metal_stool_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/bar_stool.glb | Ulan Cabanilla (no attribution required) |
| steel_desk | Metal Office Desk | https://polyhaven.com/a/metal_office_desk | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/steel_desk.glb | Ulan Cabanilla (no attribution required) |
| steel_rack | Worn Metal Rack | https://polyhaven.com/a/worn_metal_rack | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/steel_rack.glb | Luca B (no attribution required) |
| barber_chair | Barber Shop Chair 01 | https://polyhaven.com/a/BarberShopChair_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/barber_chair.glb | Fernando Quinn (no attribution required) |
| bulb_socket | Pull Chain Light Socket | https://polyhaven.com/a/pull_chain_light_socket | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/bulb_socket.glb | Josh Dean (no attribution required) |
| bulb | Lightbulb 01 | https://polyhaven.com/a/lightbulb_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/bulb.glb | Josh Dean (no attribution required) |
| enamel_pendant | Hanging Industrial Lamp | https://polyhaven.com/a/hanging_industrial_lamp | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/enamel_pendant.glb | Kuutti Siitonen (no attribution required) |
| suitcase | Vintage Suitcase | https://polyhaven.com/a/vintage_suitcase | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/suitcase.glb | Maximilian Schuster (no attribution required) |
| toolbox | Metal Toolbox | https://polyhaven.com/a/metal_toolbox | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/toolbox.glb | Mateusz Sadek (no attribution required) |
| old_tyre | Old Tyre | https://polyhaven.com/a/old_tyre | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/old_tyre.glb | MP (no attribution required) |
| oil_drum | Barrel 03 | https://polyhaven.com/a/barrel_03 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/oil_drum.glb | Serhii Khromov (no attribution required) |
| jerrycan | Metal Jerrycan Green | https://polyhaven.com/a/metal_jerrycan_green | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/jerrycan.glb | Ulan Cabanilla (no attribution required) |
| bench_vice | Bench Vice 01 | https://polyhaven.com/a/bench_vice_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/bench_vice.glb | Yann Kervran, Antanas Kep (no attribution required) |
| tool_chest | Metal Tool Chest | https://polyhaven.com/a/metal_tool_chest | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/tool_chest.glb | Yann Kervran, John Hutcheson (no attribution required) |
| ladder | Wooden Ladder 02 | https://polyhaven.com/a/wooden_ladder_02 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/ladder.glb | JN_3DPRINTINGNERD (no attribution required) |
| oil_tin | Oil Tin | https://polyhaven.com/a/oil_tin | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/oil_tin.glb | Niklas (no attribution required) |
| wooden_crate | Wooden Crate 01 | https://polyhaven.com/a/wooden_crate_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/wooden_crate.glb | James Ray Cock (no attribution required) |
| potted_plant | Potted Plant 04 | https://polyhaven.com/a/potted_plant_04 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-03 | public/models/interiors/potted_plant.glb | James Ray Cock (no attribution required) |
| calathea | Calathea Orbifolia 01 | https://polyhaven.com/a/calathea_orbifolia_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-03 | public/models/interiors/calathea.glb | Rob Tuytel, Rico Cilliers (no attribution required) |
| fern | Fern 02 | https://polyhaven.com/a/fern_02 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-03 | public/models/interiors/fern.glb | Rob Tuytel, Rico Cilliers (no attribution required) |
| fern_small | Fern 02 | https://polyhaven.com/a/fern_02 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-03 | public/models/interiors/fern_small.glb | Rob Tuytel, Rico Cilliers (no attribution required) |
| cash_register | Cash Register 01 | https://polyhaven.com/a/CashRegister_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/cash_register.glb | Joe Seabuhr (no attribution required) |
| wall_clock | Wall Clock | https://polyhaven.com/a/wall_clock | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/wall_clock.glb | PierreB3D (no attribution required) |
| lighter | Vintage Lighter | https://polyhaven.com/a/vintage_lighter | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/lighter.glb | Slinc (no attribution required) |
| notepads | Office Notepads | https://polyhaven.com/a/office_notepads | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/notepads.glb | Ulan Cabanilla (no attribution required) |
| stationery | Stationery Supplies | https://polyhaven.com/a/stationery_supplies | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/stationery.glb | Mateusz Sadek (no attribution required) |
| stapler | Vintage Stapler | https://polyhaven.com/a/vintage_stapler | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/stapler.glb | Mateusz Sadek (no attribution required) |
| display_shelves | Wooden Display Shelves 01 | https://polyhaven.com/a/wooden_display_shelves_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/display_shelves.glb | James Ray Cock (no attribution required) |
| wooden_drawer | Vintage Wooden Drawer 01 | https://polyhaven.com/a/vintage_wooden_drawer_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/wooden_drawer.glb | James Ray Cock (no attribution required) |
| toy_duck | Rubber Duck Toy | https://polyhaven.com/a/rubber_duck_toy | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/toy_duck.glb | Plat251 (no attribution required) |
| toy_elephant | Carved Wooden Elephant | https://polyhaven.com/a/carved_wooden_elephant | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/toy_elephant.glb | Greg Zaal (no attribution required) |
| baseball | Baseball 01 | https://polyhaven.com/a/baseball_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/baseball.glb | Rico Cilliers (no attribution required) |
| baseball_bat | Baseball Bat | https://polyhaven.com/a/baseball_bat | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/baseball_bat.glb | Enrique Martín (no attribution required) |
| football | American Football | https://polyhaven.com/a/american_football | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/football.glb | Riley Queen (no attribution required) |
| ukulele | Ukulele 01 | https://polyhaven.com/a/Ukulele_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/ukulele.glb | Joseph Burgan (no attribution required) |
| picture_frame | Fancy Picture Frame 01 | https://polyhaven.com/a/fancy_picture_frame_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/picture_frame.glb | Rob Tuytel, Rico Cilliers (no attribution required) |
| magnifier | Magnifying Glass 01 | https://polyhaven.com/a/magnifying_glass_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/magnifier.glb | Nazar Borodavka (no attribution required) |
| clipboard | Clipboard | https://polyhaven.com/a/clipboard | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/clipboard.glb | ProgrammerOnCoffee (no attribution required) |
| postcards | Postcard Set 01 | https://polyhaven.com/a/postcard_set_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/postcards.glb | James Ray Cock, Jurita Burger (no attribution required) |
## Characters (claude/characters-74)
Full records with edits are in `docs/CHARACTER_SOURCES.md`; the head-source research is in `docs/research/HEAD_SOURCES.md`.

### In use

| Asset | Licence | Key clause (source) | Used for |
|---|---|---|---|
| MakeHuman system assets (base mesh, targets, rig, weights, 18 default skins, eyes and teeth) | CC0 1.0 | each .mhmat: "explicitly released as CC0 in september 2020"; makehumancommunity.org asset pages list CC0 | every body; skin detail for all tiers; Delphine's face micro-detail (the high-pass of `skins/young_african_female`, mapped onto her ICT head by 3 landmarks; the Teddy/Nick ICT candidates use `skins/young_caucasian_male` and `skins/middleage_caucasian_male` the same way, both .mhmat files read 2026-11-27: "explicitly released as CC0 in september 2020"; licence re-verified 2026-11-27 in the .mhmat: "explicitly released as CC0 in september 2020") |
| Quaternius Universal Animation Library 1 and 2 | CC0 1.0 | quaternius.com: "CC0" | locomotion and action clips |
| Poly Haven fabric scans (6) | CC0 1.0 | polyhaven.com/license: "CC0" | cloth relief maps |
| ICT-FaceKit "Light" (USC ICT) | MIT | github.com/ICT-VGL/ICT-FaceKit LICENSE: "Permission is hereby granted, free of charge... to use, copy, modify, merge, publish, distribute, sublicense, and/or sell"; notice shipped in `public/characters/rb/LICENSE-ICT-FaceKit.md` | Delphine's head (`lead_delphine`, plus its lighter `lead_delphine_l1`) and the near-ring pool (`ict_*`, `ict_pool_topo.bin`: 10 synthesised adult identities, `tools/characters/ict_pool.json`): baked by `tools/characters/bake-ict.ts` / `bake-ict-pool.ts`; the basis is dev-only and never ships; textures are procedural (ours). Synthesised identities only, never fitted to photos of real people. The separately licensed "Full ICT Face Model" is not used. |
| Basis Universal transcoder (`public/characters/basis/` and the shared `public/basis/`, copied from three's `examples/jsm/libs/basis`) | Apache-2.0 | Binomial LLC; redistribution permitted with the licence notice | decoding KTX2 textures at runtime (characters' heads; every stream via src/render/Textures.ts) |

| Basis Universal transcoder (`public/basis/`, shared with the engine; copied from three's `examples/jsm/libs/basis`) | Apache-2.0 | Binomial LLC; redistribution permitted with the licence notice | decoding KTX2 head and garment textures at runtime |
| Microsoft Rocketbox (adult heads) | MIT | repo LICENSE.md "Permission is hereby granted, free of charge... to deal in the Software without restriction"; notice shipped in `public/characters/rb/LICENSE-Rocketbox.md` | Teddy and Nick heads, near-ring heads |
| Microsoft Rocketbox (adult clothed bodies, Professions/Business_*) | MIT | same repo LICENSE.md; notice shipped in `public/characters/rbg/LICENSE-Rocketbox.md` | garment-pipeline prototype (`public/characters/rbg/{nick_suit,teddy_suit,delphine_coat}`, built by `tools/characters/build-rb-garments.ts`); hands and bare skin dropped, textures recoloured. Adults only: the Children folder is never read |
| MakeHuman community clothes: MargaretToigo "suits01" pack (`toigo_male_suit_3`, `toigo_male_double-breasted_suit`, others downloaded for evaluation) | CC0 | each .mhclo header: "# license CC0" (read 2026-12-02); pack zip files.makehumancommunity.org/asset_packs/suits01/suits01_cc0.zip | garment-pipeline prototype (`mh_nick_suit`, `mh_teddy_suit`, `tools/characters/build-mh-garments.ts`) |
| MakeHuman community clothes: punkduck "Winter coat" (dress03 pack) | CC BY 3.0 (attribution: punkduck) | .mhclo header "# author punkduck / # license CC BY 3.0" (read 2026-12-02); files.makehumancommunity.org/asset_packs/dress03/dress03_cc-by.zip | garment-pipeline prototype (`mh_delphine_coat`); credit line required if shipped |
| MakeHuman community clothes, lead kits (2026-12-02): Toigo `toigo_male_suit_tie_and_jacket` (suits01), `toigo_shift_dress` (dress01), `toigo_female_suit_2` (suits01); Namuhekam `namuhekam_male_polo_shirt` (shirts01) | CC0 | each .mhclo header "# license CC0" / "# license: CC0" (read 2026-12-02); packs at files.makehumancommunity.org/asset_packs/<pack>/<pack>_cc0.zip | `mh_teddy_sportcoat`, `mh_teddy_shirtsleeves`, `mh_teddy_white_shirt`, `mh_delphine_dress`, `mh_delphine_suit` (tools/characters/mhg_specs.json) |
| MakeHuman community clothes, women's everyday kits (2026-12-03): Toigo (MRT) `toigo_basic_tucked_t-shirt`, `toigo_wool_pants`, `toigo_long_full_skirt`, `toigo_fisherman_sweater` | CC0 | each .mhclo header "# author MRT / # license CC0" (read 2026-12-03). Rejected by the build's licence gate: `elvs_ruffle_sleeve_peasant_blouse_1` ("# license CC-by", no version) | `mh_women_top_slacks`, `mh_women_top_skirt`, `mh_women_knit_slacks` (tools/characters/mhg_specs.json) |
| MakeHuman community clothes, women's jacket + skirt (2026-12-03): Toigo (MRT) `toigo_female_suit` (suits01: jacket, blouse, pencil skirt, cameo brooch) | CC0 | .mhclo header "# author MRT / # license CC0" (read 2026-12-03) | `mh_women_jacket_skirt`, `mh_women_knit_jacket_skirt` (tools/characters/mhg_specs.json) |
| Microsoft Rocketbox mocap (Assets/Animations, `all_animations_max_motextr_static`) | MIT | same repo LICENSE.md; notice in `public/characters/rbg/LICENSE-Rocketbox.md` | ambient clips `rb_*` in `public/characters/anims.bin` (tools/characters/build-anims.ts), adult clips only |
| Salon portrait prints (`public/textures/interiors/salon/portraits.webp`) | MIT (derived from Microsoft Rocketbox) | derived work: renders of eight Rocketbox pool heads, graded as faded 1974 prints by `tools/interiors/salon_prints.py`; same notice, `public/characters/rb/LICENSE-Rocketbox.md` | framed prints in the beauty salons. Heads: Female_Adult_01, 04, 05, 13, 14, 17, Female_Party_01, Male_Adult_04 (none worn by a named character) |

### Approved to adopt (passes the gate)

| Asset | Licence | Key clause (source) | Plan |
|---|---|---|---|
| CMU Graphics Lab Motion Capture Database | free use | mocap.cs.cmu.edu FAQ: "may be copied, modified, or redistributed without permission"; home: "may include this data in commercially-sold products, but you may not resell this data directly" | cutscene body performance (retargeted); never sold as an animation pack |
| 100STYLE | CC BY 4.0 | ianxmason.com/100style: "licensed under a Creative Commons Attribution 4.0 International License" | locomotion styles; credit required |
| ACCAD Open Motion Project files | CC BY 3.0 | accad.osu.edu motion-lab system-data page | supplementary mocap; credit required |

### To verify before use

- Quaternius Universal Base Characters (free Standard pack, evaluated 2026-12-02): `License_Standard.txt` says "CC0 1.0 Universal"; quaternius.com/license.html adds a clause against redistributing the assets as a standalone pack. Not adopted (stylised hair); this needs a read before any use.

| Asset | Status |
|---|---|
| Blender Human Base Meshes | listed CC0; page not readable by our tools, so verify on blender.org |
| "Hair Galore" alpha textures (OpenGameArt) | listed CC0; verify on the page. No tight-coil textures |
| FLAME 2023 Open | CC-BY with extra content clauses (no pornographic, defamatory or misleading use); needs a legal read; low-poly, no teeth or textures |
| Rokoko free mocap | commercial use OK; raw redistribution unverified |
| MetaHuman | **not used** (user may check the EULA); proprietary terms |

### Rejected (one line each)
- FLAME (pre-Open), Basel Face Model, LYHM, FaceScape, HiFi3D++, NPHM: research or non-commercial only.
- SFU MoCap, Bandai Namco motion sets, LAFAN1, AMASS, Motorica: non-commercial or no redistribution.
- Mixamo: raw redistribution barred.
- Lee Perry-Smith head and Sketchfab CC-BY scans: identifiable real people with no game release.
- Renderpeople, Human Generator, Reallusion: anti-extraction clauses.
- 3D Scan Store: paid (user: $0).
| Cast identities `lead_cast_{marjorie_kell,mi_sook_baek,mei_lin_chow,albertine_cho,odessa_pruitt}` (public/characters/rb) | MIT (ICT-FaceKit Light, © 2020 USC ICT) + CC0 1.0 (MakeHuman skins) | Synthesised ICT-FaceKit identities: hand-set coefficients in tools/characters/ict_leads.json, never fitted to photographs. Face micro-detail is the high-pass of MakeHuman system-asset skins `middleage_caucasian_female`, `middleage_asian_female` (×2), `old_asian_female` and `old_african_female`, from makehuman_system_assets_cc0.zip (files.makehumancommunity.org, downloaded 2026-12-03). Each .mhmat read 2026-12-03: "This asset was explicitly released as CC0 in september 2020." | The cast's own heads (oversight: doll faces) |
| Cine-tier head maps `public/characters/rb/<head>_{c,n,o}.1024.ktx2` (+ `.json` sidecars) for lead_teddy, lead_nick, lead_delphine and the nine ICT cast heads in cutscenes | Same as each source head (Rocketbox MIT for lead_teddy/lead_nick; ICT-FaceKit synthesised identities with MakeHuman CC0 skin detail for the rest) | Re-encodes of the committed `_c/_n/_o.webp` maps (tools/textures/ktx2.ts, tier 1024; the ICT `_o` maps through tools/characters/cine-omaps.ts, alpha 255 outside the card triangles), 2026-12-17 | Cutscene cast on Low (cine LOD, board 153) |

## Interiors: surface textures (tools/interiors/fetchTextures.ts)

| Key | Asset | Source | Licence | Checked | Files | Authors / attribution |
|---|---|---|---|---|---|---|
| plaster_painted | PaintedPlaster017 | https://ambientcg.com/a/PaintedPlaster017 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/plaster_painted/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| plaster_peeling | PaintedPlaster009 | https://ambientcg.com/a/PaintedPlaster009 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/plaster_peeling/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| tile_subway_white | Tiles136A | https://ambientcg.com/a/Tiles136A | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/tile_subway_white/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| tile_hex_mosaic | Tiles071 | https://ambientcg.com/a/Tiles071 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/tile_hex_mosaic/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| terrazzo | Terrazzo011 | https://ambientcg.com/a/Terrazzo011 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/terrazzo/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| terrazzo_lobby | Terrazzo019M | https://ambientcg.com/a/Terrazzo019M | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-16 | public/textures/interiors/terrazzo_lobby/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| linoleum | linoleum_brown | https://polyhaven.com/a/linoleum_brown | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/textures/interiors/linoleum/ | Rob Tuytel (Poly Haven) (no attribution required) |
| wood_planks_worn | Planks012 | https://ambientcg.com/a/Planks012 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/wood_planks_worn/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| wood_planks_good | Planks035A | https://ambientcg.com/a/Planks035A | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/wood_planks_good/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| parquet | WoodFloor053 | https://ambientcg.com/a/WoodFloor053 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/parquet/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| carpet_patterned_or_plain | Carpet013 | https://ambientcg.com/a/Carpet013 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/carpet_patterned_or_plain/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| brick_painted | Bricks048 | https://ambientcg.com/a/Bricks048 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/brick_painted/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| concrete_floor_grimy | Concrete036 | https://ambientcg.com/a/Concrete036 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/concrete_floor_grimy/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| pressed_tin_ceiling | CorrugatedSteel003 | https://ambientcg.com/a/CorrugatedSteel003 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/pressed_tin_ceiling/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| wood_paneling | Wood026 | https://ambientcg.com/a/Wood026 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/wood_paneling/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| fabric_upholstery | Fabric040 | https://ambientcg.com/a/Fabric040 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/fabric_upholstery/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| fur_or_fleece | curly_teddy_natural | https://polyhaven.com/a/curly_teddy_natural | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/textures/interiors/fur_or_fleece/ | colormass, Rico Cilliers (Poly Haven) (no attribution required) |
| metal_painted_scratched | PaintedMetal006 | https://ambientcg.com/a/PaintedMetal006 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/metal_painted_scratched/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| metal_brushed | Metal011 | https://ambientcg.com/a/Metal011 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/metal_brushed/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| formica_or_laminate_speckle | Terrazzo001 | https://ambientcg.com/a/Terrazzo001 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/formica_or_laminate_speckle/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| leather_worn | Leather033B | https://ambientcg.com/a/Leather033B | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/leather_worn/ | ambientCG (Lennart Demes and contributors) (no attribution required) |

### 2048² tier (ultra quality), added 2026-12-02
Same four ambientCG assets, from their **2K-JPG** downloads (CC0 1.0, licence re-checked at https://docs.ambientcg.com/license/).
Converted to greyscale and saved at JPEG q82 in `public/vehicles/tex2k/`: `rubber_h`, `rubber_r` (Rubber004 Displacement
and Roughness), `leather_h`, `leather_r` (Leather026), `metal_r` (Metal009 Roughness) and `grime` (SurfaceImperfections003
Color). Total about 4.6 MB, loaded only on ultra quality.
The metallic-flake map for that tier is generated at runtime in `src/vehicles/gen/materials.ts`; it is ours and has no licence.

### Compressed (KTX2) copies, added 2026-12-02
`public/vehicles/ktx2/{rubber,leather,surface}.{512,1024,2048}.ktx2` are the same CC0 maps packed two per texture
(rubber: R Rubber004 displacement, G roughness; leather: R Leather026 displacement, G roughness; surface: R Metal009
roughness, G SurfaceImperfections003 colour). They were encoded with the engine's shared `tools/textures/ktx2.ts`
(UASTC data, Basis Universal). The licence is unchanged: CC0 1.0.

### Horse (2026-12-03): sources scouted, none shipped
The horse is generated (`src/vehicles/horse/`), so it is ours and carries no third-party licence. The CC0 sources checked
first:
- **Quaternius, *Ultimate Animated Animals*** (quaternius.com): CC0 1.0. Not downloaded, because the Google Drive copy was
  over its quota.
- **Quaternius, *Farm Animals*** (opengameart.org/content/lowpoly-animated-farm-animal-pack): CC0 1.0, licence file read.
  The horse is 690 triangles with walk, run, idle, jump and death clips, and no trot, graze or eat clips. Inspected but not
  used (below the look bar, and missing the sim's gaits).
- **"Rigged Horse"** (opengameart.org/content/rigged-horse): CC0, a Blender file only. Not used.
- **"Horse lowpoly"** (opengameart.org/content/horse-lowpoly): CC-BY 3.0. Excluded (CC0 only).
- **Poly Haven** (API listing of 522 models): only `horse_head` and `horse_statue_01`, which are statues with no rigged animal. Poly Pizza refused the fetch.

`public/vehicles/ktx2/coat.{512,1024}.ktx2` is our generated coat-grain map (hair strokes), encoded with the engine's
`tools/textures/ktx2.ts` (UASTC data). No licence applies.
| MakeHuman system hair `afro01, bob01, bob02, braid01, long01, ponytail01, short01-04` (public/characters/rbh) | CC0 1.0 | makehuman_system_assets_cc0.zip (files.makehumancommunity.org, downloaded 2026-12-03), hair/*: each .mhclo header read 2026-12-09: "This asset was explicitly released as CC0 in september 2020"; textures resized to 1024² RGBA by tools/characters/build-mh-hair.ts | Authored card hair for the cast with baked heads (oversight boards 99-101: procedural cards read as straw/cut paper), and since board 135 for near NPCs with generated heads at LOD 0-1. Derived files: `<id>_c.{512,1024,2048}.ktx2` (ETC1S with alpha, tools/textures/ktx2.ts) from the same CC0 masters, 2026-12-16 |
| Hair clump card texture `public/characters/hair_clumps.png` | CC0 1.0 (our own work) | Generated by tools/characters/hair_clumps.py (numpy/PIL, seeded); no source image | Layered clump cards for card hair (`?clumps`, board 111 work) |

## Interiors: Ultra-tier surface textures (tools/interiors/fetchTextures.ts --set ultra)

| Key | Asset | Source | Licence | Checked | Files | Authors / attribution |
|---|---|---|---|---|---|---|
| marble_veined | Marble012 | https://ambientcg.com/a/Marble012 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-10 | public/textures/interiors/marble_veined/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| marble_beige | Marble014 | https://ambientcg.com/a/Marble014 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-10 | public/textures/interiors/marble_beige/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| wallpaper_base | Wallpaper001A | https://ambientcg.com/a/Wallpaper001A | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-10 | public/textures/interiors/wallpaper_base/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| metal_brass | Metal048B | https://ambientcg.com/a/Metal048B | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-10 | public/textures/interiors/metal_brass/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| metal_chrome | Metal049A | https://ambientcg.com/a/Metal049A | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-10 | public/textures/interiors/metal_chrome/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| enamel_paint | beige_wall_001 | https://polyhaven.com/a/beige_wall_001 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/textures/interiors/enamel_paint/ | Dimitrios Savva, Rico Cilliers (Poly Haven) (no attribution required) |
| vinyl_shiny | Leather024 | https://ambientcg.com/a/Leather024 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-10 | public/textures/interiors/vinyl_shiny/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| tile_quarry | Tiles139 | https://ambientcg.com/a/Tiles139 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-10 | public/textures/interiors/tile_quarry/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| Men's shirt with tie, tucked: `elvs_male_shirt_tie_tucked1` by Elvaerwyn, MakeHuman community repository nid 1799 (http://www.makehumancommunity.org, asset metadata https://files.makehumancommunity.org/sites/default/files/assets.json), in the patrol uniform kit `mh_uniform_patrol` with Toigo's (MRT, CC0) suit trousers | CC BY, version unstated (.mhclo header "# license CC_by"; repository metadata "CC-BY"); accepted for this asset only by oversight 2026-12-10 under the user's policy (CC0, or CC-BY with credit, no NC). Allowlisted by file hash in tools/characters/build-mh-garments.ts (sha256 3dd4b9f0c132435bc3431efb89c844030a538e8c2f06ef6ff575ef7d420a68dc); not a general unversioned-CC-BY path | Modified: refitted to our bodies, recoloured per uniform (shirt, trousers, tie), merged with the trousers into one kit, simplified for the crowd LODs. Attribution in public/characters/rbg/CREDITS-MakeHuman.md (credit, link, changes indicated, no endorsement implied: CC BY 3.0 and 4.0 terms) | `mh_uniform_patrol` (police and guards, men) |
| Cine-tier head maps `public/characters/rb/<head>_{c,n,o}.1024.ktx2` (+ `.json` sidecars) for lead_teddy, lead_nick, lead_delphine and the nine ICT cast heads in cutscenes | Same as each source head (Rocketbox MIT for lead_teddy/lead_nick; ICT-FaceKit synthesised identities with MakeHuman CC0 skin detail for the rest) | Re-encodes of the committed `_c/_n/_o.webp` maps (tools/textures/ktx2.ts, tier 1024; the ICT `_o` maps through tools/characters/cine-omaps.ts, alpha 255 outside the card triangles), 2026-12-17 | Cutscene cast on Low (cine LOD, board 153) |

## Interiors: magazine cover photographs (public/textures/interiors/covers)

Poly Haven HDRI preview images, CC0 1.0 (https://polyhaven.com/license), cropped and downsized for the cigar store magazine covers (artCards paper cards). Checked 2026-12-10. No attribution required.

| File | Source |
|---|---|
| c0.jpg | https://polyhaven.com/a/aarfontein_sunrise |
| c1.jpg | https://polyhaven.com/a/autumn_field |
| c2.jpg | https://polyhaven.com/a/approaching_storm |
| c3.jpg | https://polyhaven.com/a/autumn_forest_04 |
| c4.jpg | https://polyhaven.com/a/aristea_wreck |
| c5.jpg | https://polyhaven.com/a/arboretum |
| c6.jpg | https://polyhaven.com/a/aviation_museum |
| c7.jpg | https://polyhaven.com/a/aarfontein_dusk |
| Head map KTX2 quality tiers `public/characters/rb/<head>_{c,n,o}.{512,1024,2048}.ktx2` (+ `.json` sidecars) for the 39 heads with 2048 masters (the ICT cast, lead_delphine, the ICT Teddy/Nick variants) | Same as each source head (ICT-FaceKit synthesised identities with MakeHuman CC0 skin detail; MIT/CC0) | Re-encodes of the committed `_c/_n/_o.webp` maps by tools/characters/head-ktx2.ts (tools/textures/ktx2.ts; packed `_o` with alpha 255 outside the card triangles), 2026-12-17 | Loaded by quality tier instead of the WebP masters (9.4 texture blocker) |

### Clothes cut and draped here (tools/characters/drape)
`mh_teddy_khaki`: the shirt, collar, buttons and belt are our own flat pattern hung on Teddy's body by our own cloth solver; no outside asset in them. Its trousers are Toigo's (`toigo_male_suit_tie_and_jacket`, CC0). `mh_nick_navy`: the coat, its lapels, collar, pockets and buttons and the shirt cuffs are ours in the same way; shirt front, tie and trousers are Toigo's (`toigo_male_suit_3`, CC0). Tools used offline only, none of them shipped: numpy, scipy, numba (BSD), Pillow (HPND), Blender's `bpy` package for ray casting (GPL; a tool, its output is ours).

## Food (food stream, branch claude/food-74): NVIDIA SimReady assets
Checked 2026-12-30. The file `.metadata/LICENSE.txt` in each package was opened: its heading is "Attribution 4.0 International" (Creative Commons). Changed by us: reduced to three steps, pictures shrunk and
placed on one sheet, a printed maker's name removed from the coffee pot, two pink casts taken out, plates added. The originals are not in the repository. Tool: tools/food/found.py.

| What | Source | Licence (file read) | Files / where | Shipped to players? | Attribution |
|---|---|---|---|---|---|
| Baked bagel | huggingface.co/datasets/nvidia/simready-assets, package `food_prepared_bagel_h01` | CC-BY 4.0 | public/food/bagel.bin, deli_bagels.bin, bakery.webp | yes | NVIDIA, docs/CREDITS.md |
| Glazed doughnut | huggingface.co/datasets/nvidia/simready-assets, package `food_prepared_donut_p01` | CC-BY 4.0 | public/food/doughnut.bin, bakery.webp | yes, once sold | NVIDIA, docs/CREDITS.md |
| Sesame bagel | huggingface.co/datasets/nvidia/simready-assets, package `food_prepared_bagel_b01` | CC-BY 4.0 | public/food/deli_bagels.bin, bakery.webp | yes | NVIDIA, docs/CREDITS.md |
| Seeded knot roll | huggingface.co/datasets/nvidia/simready-assets, package `food_packaged_bread_danish_c01` | CC-BY 4.0 | public/food/deli_rolls.bin, bakery.webp | yes | NVIDIA, docs/CREDITS.md |
| Rye loaf | huggingface.co/datasets/nvidia/simready-assets, package `grocery_bakery_bread_a01` | CC-BY 4.0 | public/food/deli_loaves.bin, bakery.webp | yes | NVIDIA, docs/CREDITS.md |
| Half a pumpernickel | huggingface.co/datasets/nvidia/simready-assets, package `grocery_bakery_bread_cutted_b01` | CC-BY 4.0 | public/food/deli_loaves.bin, bakery.webp | yes | NVIDIA, docs/CREDITS.md |
| Dried sausages | huggingface.co/datasets/nvidia/simready-assets, package `food_sausage_cured_a01` | CC-BY 4.0 | public/food/deli_sausages.bin, bakery.webp | yes | NVIDIA, docs/CREDITS.md |
| Striped bass | huggingface.co/datasets/nvidia/simready-assets, package `food_fish_stripedBass_a01` | CC-BY 4.0 | public/food/market_fish.bin, market.webp | yes, once the food shops of Ninth Avenue have them | NVIDIA, docs/CREDITS.md |
| Sardines | huggingface.co/datasets/nvidia/simready-assets, package `food_fish_spottedSardine_a01` | CC-BY 4.0 | public/food/market_fish_b.bin, market.webp | yes, once the food shops of Ninth Avenue have them | NVIDIA, docs/CREDITS.md |
| Trout | huggingface.co/datasets/nvidia/simready-assets, package `food_fish_rainbowTrout_a01` | CC-BY 4.0 | public/food/market_fish_b.bin, market.webp | yes, once the food shops of Ninth Avenue have them | NVIDIA, docs/CREDITS.md |
| Chops | huggingface.co/datasets/nvidia/simready-assets, package `food_prepared_steak_c01` | CC-BY 4.0 | public/food/market_cuts.bin, market.webp | yes, once the food shops of Ninth Avenue have them | NVIDIA, docs/CREDITS.md |
| Steaks | huggingface.co/datasets/nvidia/simready-assets, package `food_prepared_steak_h01` | CC-BY 4.0 | public/food/market_cuts.bin, market.webp | yes, once the food shops of Ninth Avenue have them | NVIDIA, docs/CREDITS.md |
| Long loaves | huggingface.co/datasets/nvidia/simready-assets, package `food_prepared_baguette_d01` | CC-BY 4.0 | public/food/market_loaves.bin, market.webp; roll_held.bin, roll_held_half.bin, bakery.webp (its crust, recolored, on the roll for the hand) | yes, once the food shops of Ninth Avenue have them | NVIDIA, docs/CREDITS.md |
| Round floured loaves | huggingface.co/datasets/nvidia/simready-assets, package `food_prepared_bread_panDiCasa_a01` | CC-BY 4.0 | public/food/market_loaves.bin, market.webp; roll_held.bin, roll_held_half.bin, bakery.webp (its crust, recolored, on the roll for the hand) | yes, once the food shops of Ninth Avenue have them | NVIDIA, docs/CREDITS.md |
| Salt shaker | huggingface.co/datasets/nvidia/simready-assets, package `kitchenware_shaker_c01` | CC-BY 4.0 | public/food/found_shaker.bin, found.webp | yes | NVIDIA, docs/CREDITS.md |
| Steel coffee pot | huggingface.co/datasets/nvidia/simready-assets, package `kitchenware_kettle_v01` | CC-BY 4.0 | public/food/found_pot.bin, found.webp | yes | NVIDIA, docs/CREDITS.md |
| Worn frying pan | huggingface.co/datasets/nvidia/simready-assets, package `cookware_pan_aged_a01` | CC-BY 4.0 | public/food/found_pan.bin, found.webp | yes | NVIDIA, docs/CREDITS.md |
| Enamel colander | huggingface.co/datasets/nvidia/simready-assets, package `cookware_colander_enamel_old_a02` | CC-BY 4.0 | public/food/found_colander.bin, found.webp | yes | NVIDIA, docs/CREDITS.md |
