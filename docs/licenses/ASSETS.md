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

Not allowed for audio (gate): BBC Sound Effects (RemArc licence is non-commercial), any NC/ND or "no raw
redistribution" library, real recorded music, imitations of real voices, stations or jingles.
