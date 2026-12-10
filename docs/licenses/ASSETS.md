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
