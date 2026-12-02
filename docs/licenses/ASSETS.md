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

Not allowed for audio (gate): BBC Sound Effects (RemArc licence is non-commercial), any NC/ND or "no raw
redistribution" library, real recorded music, imitations of real voices, stations or jingles.
