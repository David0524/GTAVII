# AUDIO_PROGRESS: Tenderloin '74 audio workstream

Source of truth across sessions. Read this first; update it last.
Branch: `claude/audio-tenderloin-74` (from `claude/tenderloin-74-engine-qi54lt`). Brief: `docs/briefs/AUDIO_BRIEF.md`.

## Status
| Area | State |
|---|---|
| Engine: buses, ducking, TP limiter, loudness profiles, voices, 3D, Doppler | **Done**, measured |
| Street-canyon acoustics from footprints, interiors, occlusion + corner diffraction | **Done**, measured |
| iOS/Safari unlock, background/interrupt/bfcache handling | **Done in code; needs the real-device checklist** (`docs/AUDIO_DEVICE_CHECKLIST.md`) |
| Streaming (Opus/WebM + AAC/MP4), memory budget, area preload | **Done** (thunder streamed; everything else baked in a worker) |
| Ambience (beds, gratings + real subway lines, AC, steam, neon, signals, sirens, window/bar radios, birds, adult park life (chess tables, benches), garment district, weather, brownout, calendar events) | **Done, first pass** |
| Vehicles (procedural engines, traffic mass, horns, skids, impacts, brakes, doors, compactor, manholes) | **Done, first pass** (driven by a mock sim until sim/vehicles merge) |
| Reactions (honk, collision, nearMiss, hail), footsteps by surface, crowd walla | **Done, first pass** |
| Radio framework (real-time stations, news by date, static, speakers) | **Done**; music = **procedural period-style instrumentals** (soul/disco, salsa, easy strings, jazz), narrative's 4 stations wired |
| Dialogue/barks, subtitle timing, overheard N3, phone/radio filters | **Done**; voice = **eSpeak NG rendered offline** for all 1,428 narrative lines (dialogue, barks, DJ patter); formant mumble only as fallback |
| UI sounds (menus, map, reel-change switch, pickups, phone) | **Done** |
| Offline test, WAVs, report | **Done** — `npm run audio:test` → `shots/audio/` |
| Engine wiring | Requested (ENGINE_REQUESTS.md "From audio" 1–10); my only `main.ts` change is the guarded `?audio` line |

## How to run
- `npm run dev`, open `/?audio=1` — interactive test scene (map, meters, buttons). `?quality=low` for the phone preset.
- `npm run audio:test` — headless 60 s renders from three listener positions, all assertions, WAVs + `shots/audio/report.json`. ~5 min CPU.
- `npx tsx tools/audio/stems.ts --only herald_rush` — per-bus stems with loudness and octave balance (mix work).
- `npm run audio:bake` — re-encode the streamed assets (thunder) to Opus and AAC + manifest.

## Architecture
```
src/audio/
  index.ts            AudioSystem: the brief's contract + additive extensions
  config.ts           quality presets (voices, engines, HRTF count, FDN size, budgets), distance curves, MIX_DB desk, loudness profiles
  env.ts              shared state object handed to subsystems (no globals)
  core/runtime.ts     AudioContext lifecycle: worklet load, iOS unlock, suspend/resume on hide/pagehide/freeze/interrupt
  core/mixer.ts       buses -> duckers (dialogue keys radio -11 dB, ambience -5 dB) -> exterior filter -> master -> trim -> bus compressor -> TP limiter
  core/voices.ts      VoiceManager: real/virtual voices, priority x audibility scoring, stealing, promotion budget, distance/air/occlusion/diffraction, sends, Doppler
  acoustics/geometry.ts  footprint edges in a 16 m grid (ray casts, LOS), parks, street centrelines + intersections
  acoustics/canyon.ts    10 Hz canyon measurement -> early reflections + FDN params; interior profiles by kind
  worklets/processors.ts all AudioWorklet DSP (engine, traffic, rain, walla, voice, FDN, early, ducker, limiter, static, placeholder music)
  synth/bake.ts       baked one-shots (pure TS; runs in a worker at load and in Node for the asset build)
  synth/live.ts       native-node sources (horns, sirens, skids, gratings, steam, AC, hum, roar, wind, aircraft) + engine graph
  assets/bank.ts      sound bank: groups, worker baking, streaming with codec choice, memory budget + LRU eviction
  world/cityMap.ts    avenue/street positions from streets.json, districts, clock curves, weekday
  world/subway.ts     1974 subway lines under the real streets, trains by headway, grating response
  world/ambience.ts   beds, point-emitter streaming, scheduled events (sirens, carts, birds, thunder, bells, fireworks...)
  world/footsteps.ts  surfaces, external footstep events, procedural ped steps
  vehicles/vehicles.ts attached vehicles, traffic LOD + sectors, sim events, drivetrain model
  radio/              stations (PLACEHOLDER defs), real-time scheduler, feeds, speakers, tuning static
  dialogue/           playback, subtitles, overhear (N3), barks, placeholder voice
  test/               ?audio=1 scene, offline harness, scenarios, mock sim (test-only)
tools/audio/          render.ts (the test), loudness.ts (BS.1770-4 + TP), wav.ts, stems.ts, bake.ts, scene-shot.mts
```

## Decisions (and why)
- **Everything is synthesised; no samples at all.** It satisfies the provenance rules trivially,
  keeps first-playable audio tiny, and makes every sound parametric (variation, period types, LOD).
  The cost is realism in a few families (see critique). Recorded CC0 material can still slot in
  through the bank's manifest with a row in AUDIO_SOURCES.md.
- **Heavy DSP in one AudioWorklet module**; main thread only schedules and sets parameters.
- **Reverb is a parametric FDN + listener-centric early-reflection taps, not convolution**, so the
  canyon measurement can morph it continuously as you walk (convolution would need crossfaded IR
  banks). Interiors reuse it with fixed profiles.
- **Corner diffraction** through the nearest visible intersections (a sound round the block comes
  from the corner, longer and duller) instead of only low-passing occluded sources.
- **Traffic LOD:** nearest N vehicles (6 High, 2 Low) get full engines; the rest drive four sector
  beds around the listener (granular), weighted by whether they're in the listener's canyon.
- **Loudness:** a mixing-desk table of category trims, then per-profile trim → bus compressor
  (mobile 2:1 above −18 dBFS; home theatre bypassed) → lookahead true-peak limiter at −1.5 dBTP.
  Targets are met on the "session" (all three scenes back to back), not per scene: 3 a.m. on a
  side street must be much quieter than rush hour.
- **Lightning is audio-led** (emits `lightning` with the delay before thunder) so the visual comes
  first, per the never-audio-only rule (requested from the engine).
- **Settings, wiring, world state and the never-audio-only UI** are engine-owned; requested.
- **Free music and voice (user decision 2026-11-26, about 16:00 UTC, in this audio session).** After I
  asked for the music and voice sources with options and costs, the user's exact words were:
  *"Use free methods for now. Means you may have to generate speech locally."* Music is generated live per song seed in the
  worklet (deterministic, so stations can be joined mid-song). Speech is rendered offline with eSpeak
  NG: formant synthesis means no real person's voice is imitated and no model licence is involved,
  and keeping it a build step keeps GPL code out of the shipped game. Files are keyed by
  hash(speaker|emotion|text) so edits fall back to the placeholder voice instead of breaking. Cost:
  about 34 MB of encoded speech, so the renders are **not committed** (see below). Casting reads the pronouns in the narrative's own
  cast descriptions, never names; 6 named characters with no cast entry get a neutral voice until
  narrative adds them; overrides in `tools/audio/casting.json`.

## vs GTA V / VI / RDR2 (audio row of docs/briefs/REFERENCE_GAMES.md)
Behaviour and quality only; nothing is copied. Caveat: I can't play or listen to these games. The
reference column is general knowledge of how they behave, not a measured comparison. GTA VI is too new
for me to describe its audio reliably, so it isn't characterised below.

| Area | What the references do | Where we match | Where we fall short, and the plan |
|---|---|---|---|
| Ambience layering by block and time | Dense, hand-authored beds per district and hour; constant small one-shots; weather and time shift everything | Beds and events driven by real district data, clock curves, weekday/date, weather and power; dozens of emitter types placed from the map | Sound design is synthesised, not recorded; far fewer unique one-shots. Plan: the mix pass under way, then more event families per district |
| Footsteps by surface | Many surfaces, shoes, speeds; clean animation sync | 12 surfaces + traversal foley, kerb and grating auto-detected | Synthesised cloth/body foley is thin; no shoe types; sync waits on characters' events (request 9) |
| Gunfire and canyon echo | Signature tails and slapback in city streets | Built: per-shot image-source echoes from the real facades, travel time, HDR window; echo timing measured (26/26) | Synthesised shots are cleaner than recordings; few mechanical layers |
| Vehicle engines | Recorded, multi-layer engines with loads, gears, backfires | Procedural per-cylinder engines with real firing orders, load, gears, Doppler, LOD to traffic beds | Cleaner and more "synthetic" than recordings, especially at steady mid revs. Plan: add mechanical noise layers and per-class variation |
| Crowd walla | Recorded crowds with intelligible fragments and reactions | Density-driven formant walla on both sidewalks, adult park life (chess tables, a bench conversation), narrative barks on horns/collisions | Formant babble is clearly synthetic up close; speech is eSpeak (placeholder tier) |
| Police dispatch | Radio chatter as a key cue | Built: stitched scanner from build-time fragments, driven by gameplay's radio/police/copKilled events; officer-down sequence with alert and siren surge | eSpeak fragments sound robotic; scanner is non-positional only (no car/cop radios yet) |
| Mix and ducking | Strong dynamic mixing; dialogue always clear; music ducks | Dialogue sidechain ducking, category mixing desk, loudness profiles, TP limiter, measured −16/−23 LUFS sessions, HDR window on gunfire | The HDR window covers gunfire only; explosions and crashes should use it too |
| Score cues | Adaptive score and radio | Procedural period instrumentals exist | Radio stations paused by the user; no adaptive score yet |

## Honest critique of the renders (`shots/audio/*.wav`)
**Read this first:** I can't hear. This critique comes from measurements (stems per bus and per
voice group, octave balance, loudness range, correlation) and from what each synthesis method is
known to do. Your ears on the WAVs and in `?audio=1` overrule it.

What should already read as 1974 Midtown:
- **The space.** Reflections and reverb come from the real footprints. Narrow side streets get the
  flutter slapback between parallel facades, avenues are wider and later, and parks open up. Sounds
  round a corner arrive from the corner, duller and later. This is the most "AAA" part and costs
  little.
- **Rain.** Modal rain (Minnaert bubbles, pings on car roofs, thumps on awnings) is the best
  procedural rain method known. It keeps dripping for minutes after the rain stops.
- **The traffic body at rush hour:** a dense, horn-punctuated avenue (1974 honking was constant),
  with buses' two-stroke howl and the V8 burble of near cars. Wet roads hiss.
- **Night layers:** the electrical hum that drops out in a brownout, window AC units rattling and
  dripping, steam, gratings breathing when a train passes under the real line, ship horns off the
  Hudson, a siren wandering the grid with the canyons bouncing it.

What will sound like a tech demo (worst first):
1. **Speech is a placeholder tier, not final.** eSpeak NG lines are intelligible but robotic (formant
   synthesis); nobody should mistake them for shipped voice quality. The crowd walla's formant
   "mumble" is fine as distant texture only.
2. **Placeholder radio music** is deliberately plain. It waits on your music decision.
3. **Horns** are oscillator-based. A real 1970s disc horn has a rougher, beating, nonlinear
   buzz; ours is cleaner and more "electronic", especially solo and up close.
4. **Engines at steady mid revs** can turn buzzy/periodic. The pulse-and-waveguide model gets idle
   lope and burble right but lacks the turbulence and mechanical chaos of a real worn V8 at 2,500 rpm.
5. **Birds** (FM chirps) are cartoonish if you listen for them. They stay quiet in the mix.
6. **Traffic sectors** at distance can read as filtered noise "wash" rather than discrete cars.
   Distant traffic is mostly that in reality too; mid-distance pass-bys are thin because only the
   nearest 6 (High) / 2 (Low) cars are full engines.

## Measurements (`npm run audio:test`, 60 s per run, 132-chunk map, radio off, after mix pass 1–2; all assertions passed)
Generated 2026-11-27T02:48:06.522Z. Headless Chromium OfflineAudioContext in a CPU-only container: timings are CPU-only, not device numbers.

Meter self-test: 1 kHz at −23 dBFS reads -22.99 LUFS; fs/4 sine true peak -0.17 dBTP. Limiter torture (impulses ×4, +12 dB bursts, fs/4 sines, 20 kHz sweep): -1.46 dBTP out, 0 safety clamps.

| Scene | Preset / profile | Integrated LUFS (ffmpeg) | True peak dBTP | Short-term max | LRA LU | Limiter >1 dB / max GR | Real voices max / cap | update ms p50 / p95 / p99 / max | Leaked nodes | NaN / denormals |
|---|---|---|---|---|---|---|---|---|---|---|
| herald_rush | high / mobile | -15.75 (-15.8) | -1.50 | -11.6 | 6.8 | 1.0 % / -3.0 dB | 37 / 64 | 0.30 / 0.90 / 1.90 / 29.1 | 0 (of 447 wired) | 0 / 0 |
| side_3am | high / mobile | -26.20 (-26.2) | -10.80 | -22.0 | 6.3 | 0.0 % / 0.0 dB | 13 / 64 | 0.10 / 0.30 / 0.60 / 6.4 | 0 (of 132 wired) | 0 / 0 |
| eighth_rain | high / mobile | -15.45 (-15.5) | -1.50 | -12.0 | 6.1 | 0.0 % / -1.0 dB | 30 / 64 | 0.30 / 0.80 / 1.50 / 6.0 | 0 (of 323 wired) | 0 / 0 |
| herald_rush | high / homeTheatre | -22.66 (-22.7) | -1.50 | -17.0 | 10.2 | 0.0 % / -0.8 dB | 37 / 64 | 0.30 / 0.70 / 1.60 / 6.2 | 0 (of 447 wired) | 0 / 0 |
| side_3am | high / homeTheatre | -35.28 (-35.3) | -19.79 | -31.1 | 6.3 | 0.0 % / 0.0 dB | 13 / 64 | 0.10 / 0.30 / 0.50 / 4.0 | 0 (of 132 wired) | 0 / 0 |
| eighth_rain | high / homeTheatre | -22.73 (-22.7) | -4.76 | -17.1 | 9.3 | 0.0 % / 0.0 dB | 30 / 64 | 0.20 / 0.70 / 1.40 / 18.2 | 0 (of 323 wired) | 0 / 0 |
| herald_rush | low / mobile | -16.71 (-16.7) | -2.54 | -14.6 | 3.5 | 0.0 % / 0.0 dB | 24 / 24 | 0.20 / 0.60 / 1.40 / 4.0 | 0 (of 313 wired) | 0 / 0 |

| Session (scenes back to back) | Integrated LUFS | Target | True peak dBTP | LRA LU |
|---|---|---|---|---|
| high/mobile | -16.28 | −16 ±1 | -1.50 | 15.0 |
| high/homeTheatre | -23.05 | −23 ±1 | -1.50 | 18.7 |

| Scene | Octave bands 63..8k (dB) | L/R correlation | Bank MB (budget) | Mean update parts (ms) |
|---|---|---|---|---|
| herald_rush (high) | -24.2 / -23.3 / -23.8 / -25.6 / -28.6 / -32.9 / -37.9 / -44.1 | 0.547 | 46.7 (58), evicted 0, streamed 4 | canyon 0.018, radio 0.005, ambience 0.109, vehicles 0.081, footsteps 0.030, voices 0.199 |
| side_3am (high) | -33.8 / -33.3 / -34.2 / -36.7 / -40.4 / -45 / -50.8 / -57.9 | 0.397 | 46.7 (58), evicted 0, streamed 4 | canyon 0.014, radio 0.003, ambience 0.037, vehicles 0.027, footsteps 0.004, voices 0.058 |
| eighth_rain (high) | -24.3 / -23.3 / -24 / -25.9 / -28.4 / -30.9 / -34 / -38.5 | 0.745 | 46.7 (58), evicted 0, streamed 4 | canyon 0.016, radio 0.003, ambience 0.089, vehicles 0.056, footsteps 0.016, voices 0.163 |
| herald_rush (low) | -24.6 / -24.7 / -25.2 / -26.4 / -29 / -33 / -38.1 / -44.3 | 0.573 | 22.6 (23), evicted 21, streamed 4 | canyon 0.015, radio 0.002, ambience 0.073, vehicles 0.040, footsteps 0.011, voices 0.126 |

Failures: none

Mix pass (2026-11-27), from `tools/audio/stems.ts` on three diagnostic scenes (not in the pass/fail suite):
| Scene | Layer | Before | After |
|---|---|---|---|
| Bryant Park noon | crowd | −39.9 LUFS | −24.6 |
| Bryant Park noon | traffic beds / horns | −21.5 / −21.5 | −26.0 / −24.3 |
| Garment District 10 a.m. | carts + dock bangs | −31.9 | −26.2 |
| Garment District 10 a.m. | horns | −15.6 | −16.7 (mock sim honks constantly in queues; the real sim sets the rate) |
| Brownout night | electrical hum layer | — | −46 (drops out as designed) |

Reading the numbers honestly:
- **Main-thread budget:** Herald Square on High runs p95 0.9–1.2 ms across the last three runs (0.9–1.0 on
  the 132-chunk map): **at or just over the 1 ms budget**. Low stays at 0.8 ms (budget 1.5). The same code varies by
  about 0.3 ms between runs on this shared container. The voice manager is the largest part (see the parts
  column); that's the next optimisation. There is still one first-frame spike per run from voice promotions.
  The HRTF warm-up and the promotion cap reduced it but haven't removed it. These are CPU-only
  numbers from headless Chromium; phones will be slower.
- **Memory:** the High preset decodes 38 MB of its 58 MB budget (plus 2.4 MB of noise tables). The
  Low preset runs at its 23 MB budget and evicts 4 groups when every group is forced resident,
  which is the LRU working as designed.
- **First playable audio:** about 152 KB of audio JS (55 KB gzipped) plus the world data the engine
  already loads (streets 87 KB, chunks 307 KB). Thunder streams as 50–63 KB Opus or 75–91 KB AAC.
  That is well under 2 MB.
- **Loudness:** the session sits at −15.4 LUFS on mobile and −22.8 on home theatre. The 3 a.m. side
  street is about 10 LU under rush hour, which is deliberate. The limiter rarely acts (under 0.1 %
  of the time above 1 dB of gain reduction); peaks are held by the bus compressor and the curves.
- **Coverage gaps in the test:** the scenarios are outdoors, so room tone and interior blends are
  covered by `?audio=1` only. The render ran before the last interior commit, so the WAVs don't
  exercise that code.

## Paused: radio stations (user instruction relayed by oversight, 2026-11-26 16:31)
"Don't do radio stations right now." The code stays, but **station playback is off by default**
(`new AudioSystem({ radio: true })` or `?radio=1` turns it on): `setStation()` is ignored and window,
bar and jukebox radios are silent. My commit wiring the narrative's 4 stations to procedural music
(16:41) was finished just before the pause reached me; nothing further will be added until it lifts.

## Voice renders are a build artefact, rendered at build time (user-approved, 2026-11-26)
User, in this chat: "Approved: (a) add @echogarden/espeak-ng-emscripten@0.3.5 and ffmpeg-static@5.3.0 as
devDependencies, build-time only, never shipped; (b) rewrite claude/audio-tenderloin-74 history to drop
public/audio/voice/, pushed with --force-with-lease."
- `npm run audio:voices` renders with eSpeak NG compiled to WASM plus `ffmpeg-static`: no system packages,
  so it runs on Vercel. Neither tool is imported by game code; checked: the production bundle contains
  neither. Licence handling in AUDIO_SOURCES.md.
- Measured (4 cores, CPU-only): cold cache 223–237 s for 1,428 lines (93.9 min of speech); warm cache
  after a fresh checkout (the Vercel case, cache in `node_modules/.cache/t74-voices/`) 1 s. Deploy uses
  `npm run audio:voices:build` (`--soft`): missing content or a tool failure logs a warning and exits 0. Deployed output 38 MB (Opus 13.0 MB + AAC 18.4 MB + manifest), fetched per line.
- Branch history rewritten and force-pushed (5f076a2 → 5497fca): no commit contains `public/audio/voice/`;
  engine commits kept their hashes; the engine session was told.
- The WASM build takes no SSML, so emotion is applied as rate, pitch and level offsets (was SSML prosody).

## Movement foley set (MOVEMENT.md, 2026-11-27)
Self-made (baked synthesis, logged in AUDIO_SOURCES.md), preloaded as group `movement` (~0.5 MB decoded):
- Surfaces (`audio.footstep({ surface })`, aliases accepted: kerb/curb, tar/roof, fire_escape/metal,
  ladder…): granite kerb (also auto-detected at the sidewalk edge), subway tile (also inside `subway`),
  wood stoop, fire-escape iron, ladder rung, gravel roof tar.
- Actions (`audio.foley(action, at, intensity)`): vault, climb, land, roll, ragdoll, cloth, fence
  (chain-link rattle). Intensity scales level and lowers pitch for heavy hits.
- Check: `npx tsx tools/audio/foley-check.ts` (no NaN, peaks in range) writes `shots/audio/movement_foley.ogg`.
- Honest note: synthesised foley is credible for metal, stone and gravel; cloth and body thuds are the
  weakest (they read as "filtered noise" up close).
- **Measured by surface (2026-12-02; `npx tsx tools/audio/footstep-check.ts`):** each surface's steps are played through `AudioSystem.footstep`, exactly as the characters' events arrive (player, 1 m, 2 steps/s, quiet street, only foley audible). The check reports per-footfall level (loudest 50 ms), spectral centroid, ring time and octave profile.
  - **Pass rules:**
    - every pair of surfaces ≥ 3 dB RMS apart in octave profile, so none read the same;
    - per-footfall level spread ≤ 10 dB;
    - the chain-link climb 3–10 dB over the loudest step.
  - **The first run failed, and the fixes were real:**
    - subway tile and granite kerb were 0.8 dB apart, i.e. the same sound;
    - steps spanned 26 dB, because peak-normalising made clicky surfaces far quieter than ringing ones;
    - fire-escape steel and stoop stone were bass-heavy thumps;
    - the fence climb was 17 dB over everything.

    Steps are now levelled by energy (`stepLevel`): tile is a glazed high tick with a stairwell slap, granite a broadband stone click, stoop a solid stone click, iron a mid-range clang, gravel a mid-band crunch, and the fence/climb are trimmed. The main suite is unchanged (−16.28 / −23.04 LUFS).
  - **Result:**
```
surface      what                             step dB centroid  decay   octave profile (125 Hz-16 kHz, dB re peak band)
iron         fire-escape steel                -31.1     779 Hz   275 ms   -10  -2   0  -3  -6 -13 -21 -30
stoop        stoop stone (brownstone steps)   -31.8     247 Hz   120 ms     0  -1  -7 -14 -19 -25 -31 -40
subwaytile   subway stairs (tile)             -38.7    5323 Hz    60 ms   -31 -25 -19 -13  -7   0  -2 -13
gravel       roof gravel / tar                -33.2    2825 Hz    20 ms   -14 -12 -10  -5   0  -1  -9 -17
granite      granite kerb                     -37.8    1229 Hz    45 ms   -12  -7   0  -0  -2  -8 -15 -25
concrete     sidewalk concrete                -35.4    1884 Hz    45 ms    -7  -4  -3  -1   0  -3  -9 -16
rung         ladder rung                      -33.7    1295 Hz   225 ms   -19 -12  -5   0  -5 -10 -18 -28
grating      subway grating                   -31.4     556 Hz   175 ms   -12  -4   0  -7 -13 -19 -26 -36
climb        chain-link climb (fence + climb) -21.9    3753 Hz    20 ms    -9 -13 -10  -5  -0   0  -3 -11
closest pair: granite vs rung, 3.8 dB RMS octave-profile distance (pass >= 3)
per-footfall level spread 7.6 dB (pass <= 10)
chain-link climb 9.1 dB over the loudest surface (pass 3..10: a fence rattles louder than a step, not drowning it)
footstep check passed
```
  - Listening copy: `shots/audio/footsteps_by_surface.ogg`.
  - vs GTA V / VI / RDR2: RDR2 has many recorded surfaces and shoe types with tight animation sync. We have 12 synthesised surfaces, measured distinct and level-matched, but no shoe types, and sync depends on the characters' events (request 9).

## $0 budget / free-assets licence gate (user decision relayed by oversight, 2026-11-27)
Audio already meets it: every shipped sound is self-made, and the GPL tools (eSpeak NG WASM, ffmpeg-static)
run only at build time and are absent from the production bundle. Licences are logged in docs/licenses/ASSETS.md.
Freesound (CC0 / CC-BY) and Sonniss GDC sounds are allowed through the gate. I'd only reach for them where synthesis
is weakest (cloth and body foley, crowd close-ups, gunfire transients), reading each licence first and adding a row
before any file lands. BBC Sound Effects is out (non-commercial).

## Brand names (user decision via oversight, 2026-12-02; narrative content/brands.json 81c98073)
- **Audio's own text:** audio authors no brand names. Its code, tools and docs contain none of the 41 real names behind brands.json, and no "Hudson Union".
- **Narrative's content:** the local copy was refreshed from narrative's branch, where "Confused Edison" replaces "Hudson Union", and voices were re-rendered: 560 changed lines rendered, 5,402 reused from the cache, 0 failed; 5,962 lines in all.
- **Check:** 0 spoken lines contain a real brand name. The dispatch test still airs with 0 garbled fragments and 0 misses.
- **Radio:** the station data (narrative's radio.json) is current too. Stations stay paused.

## Overheard speech: priority tier and tagged casting (narrative 649c5a2c, 2026-12-09)
- **Never over mission dialogue:**
  - An overheard line doesn't start while a scene or phone line is playing or loading. It waits, and checks again after
    its own voice bank loads.
  - If a scene line starts mid-way, the overheard voice ducks 12 dB and comes back up when the scene goes quiet. If the
    listener is further than half its radius away, it's cut instead, and the subtitle ends with "…".
  - Overheard speech still never ducks the radio.
  - `npx tsx tools/audio/overhear-tier-check.ts` passes, real AudioContext in headless Chromium:
    - hold: the overheard line started 0.1 s after the scene line ended;
    - duck: ducked once, finished uncut;
    - cut: cut with the ellipsis.
- **Tagged casting:** street-exchange lines carry `voice` (man/woman), `age` (young/adult/older) and `part` (a/b).
  - Casting reads them for both engines: sex and age from the tags, one fixed voice per part, part b never part a's voice.
  - The archetype mapping and the alternation rule are the fallback.
  - 48 scripts, 105 lines rendered in both sets. All 31 same-archetype part pairs are distinct, and every Kokoro voice
    matches its line's sex tag.
- **Files:** 398 audio files with both voice sets (limit 400). There's little headroom: dropping the eSpeak set after the
  user approves Kokoro frees 139.

## Kokoro-82M voice set, behind ?voice=kokoro (oversight GO with conditions, 2026-12-09)
A second rendering of every line (7,129) with Kokoro-82M. It ships in `public/audio/voice_kokoro/` (46 banks), selected
by `?voice=kokoro` or `new AudioSystem({ voiceSet: 'kokoro' })`. eSpeak stays the default until the user has heard it in
a preview.
- **Tooling:** the renderer is a separate build-time package (`tools/audio/kokoro`, its own npm install), so the game's
  install never pulls onnxruntime. `npx tsx tools/audio/voices.ts --engine kokoro` drives it through a worker. The
  render is resumable: a sidecar next to each finished line records its settings.
- **Model:** ONNX fp32, sha256 `8fbea51ea711f2af382e88c833d9e288c6dc82ce5e98421ea61c058ce21a34cb`, Apache-2.0. Provenance
  is in docs/licenses/ASSETS.md, including the model card's training-data note.
- **Casting** (`tools/audio/kokoro/cast.json`, generated table in `docs/AUDIO_SOURCES_VOICES_KOKORO.md`):
  - Stock voice packs only, no cloning.
  - One fixed voice, speed and pitch per named character: the cast table, else pronouns and age, from voice/pitch pairs
    no cast-table character uses.
  - Crowds per line, honouring man/woman hints. Overheard exchanges between two of the same archetype: two fixed,
    distinct voices (all 21 such turns checked).
- **Oversight's conditions, measured (`tools/audio/kokoro-check.ts`, 300 sampled lines):**
  1. Flagged words checked at the phoneme level: all correct except 'em (fixed in the lexicon as əm).
  2. Pauses: lines are split at sentence ends and clause commas and joined with 300 ms (sentence), 450 ms (…), 140 ms
     (comma) and 200 ms (dash). In 150 multi-sentence lines, every sentence end has ≥ 220 ms of silence; the shortest
     is 300 ms.
  3. Emotion: small stable offsets (shaken ×1.05, +0.5 st; tired ×0.94, −0.5 st). Inner thoughts are −3 dB, and play
     dry and unpositioned at runtime for both engines.
  4. Loudness: −18 LUFS per line (inner −21), lookahead true-peak limiter at −1 dBTP. Worst line 1.1 LU off (1 of 293).
     Highest true peak −0.90 dBTP, measured on the 16 kHz cache, whose resampling adds up to ~0.2 dB. The runtime trims
     by the manifest's target, so the mix level is unchanged in principle; the in-mix level wasn't measured separately.
  5. Provenance recorded (model hash, licence, voice packs, training-data note, date).
- **Checks:**
  - voice-bank-check VOICE_SET=kokoro: alignment ≤ 0.3 ms, correlation ≥ 0.81 (Opus) and ≥ 0.96 (AAC), no bleed.
  - The eSpeak set's own check passes as well.
  - voice-settle-check (with two new inner-thought cases), route-check and the main suite (−15.45 / −22.72 LUFS) pass.
- **Size:**

| | Files | MB |
|---|---|---|
| eSpeak set | 137 | 83.1 |
| Kokoro set | 93 | 76.5 |
| All audio, both sets | **396** (limit 400) | 165.5 |
| If Kokoro replaces eSpeak | 259 | 82.4 (−6.6 MB vs eSpeak) |

- **Render time:** 91 minutes on 4 CPU cores (single worker: several onnxruntime sessions fight over the cores).
- **New content rendered in both sets:** narrative's 24 overheard street exchanges (51 lines).

## P0: every voice play() settles (oversight, 2026-12-09)
On engine e5684d87 a dialogue promise could stay pending forever and freeze a mission.

**Cause on audio's side:**
- `dialogue.play()` resolved only when the voice manager saw the voice end and a reading-time sleep had elapsed. Both run
  on the AudioContext clock, advanced by the game's frame updates. With the context suspended or interrupted (iOS before
  the first tap, backgrounding, a phone call), or no frame updates, that clock stops and the promise never settled.
  `disposeAll` also dropped voices without calling `onEnd`. This predates the voice banks.
- From the banks (4b3a5071) and preloads (f2e41f7f): bank fetch and decode had no time limit. That couldn't hang a line
  (`lib.get` always raced a timeout), but `preloadDialogue` and `preloadBarks` awaited the loads directly. If engine
  awaits them at a mission start, a stalled request would have held that mission start.

**Fixes:**
- Every `play()` settles. It has a wall-clock watchdog (line length or reading time + 1.5 s), whatever the audio clock does.
- `audio.cutDialogue()` and `dispose()` settle every pending line at once, including lines still loading their script
  or bank, and end their subtitles as cut.
- Script lookup has one 6 s budget; bank fetch 20 s, decode 15 s; `preloadDialogue` and `preloadBarks` resolve within
  10 s whatever the network does.
- Overheard conversations get the same watchdog per line.

**`npx tsx tools/audio/voice-settle-check.ts` passes**, real AudioContext in headless Chromium with faults injected by
request routing. Every case settles in time:
- ended normally;
- a line not rendered;
- bank 404;
- bank corrupt (decode fails);
- bank fetch never answers;
- context suspended;
- no frame updates;
- cut and dispose while loading and while speaking;
- the script fetch never answering;
- `preloadDialogue` with a dead network.

The suspended-context and no-update cases settle through the watchdog at line + 2 s.

**Main suite:** unchanged, −15.45 / −22.72 LUFS. route-check passed 3 runs of 4; the one failure was on a cold first
load (a bank arriving after a route fragment's 1.5 s wait), which is the slow-network placeholder case.

## Recorded room beds per type (oversight queue item 4, 2026-12-09)
Four CC0 loops: a hospital corridor, an audience in a theater, a movie-theater lobby, and a police teletype with the
room around it. Each plays under its hero room's recipe in place of the generic apartment air: the ER, the Velvet Moon
house and lobby, and the station-house desk (and their kinds generally). Each bed sits 8 dB under the room's own tone,
measured live like the air; the air sits 12 dB under.
- **Speech check:** every loop went through an offline recognizer (Whisper base.en) and none has intelligible speech.
- **Rejected:** two police-station takes have music in them (no real recorded music), a pediatric hospital (no-child
  rule), and there's no CC0 hotel lobby, so the Corwin keeps synthesis plus air.
- **Licence check online:** 32 sources, all CC0.
- **rooms-check** passes, both seasons, and the margins widened:
  - Spectral minimum 2.4 / 2.5 dB (was 2.2).
  - Modulation minimum 3.3 / 3.1 dB (was 2.4 / 2.7).
  - Corwin lobby vs the station-house desk went from 2.7 to 5.7 dB in time, the precinct bed's teletype and room.
- realism-check D (SRO air) unchanged at 12.4 dB under.

## Voice banks: 14,165 voice files down to 135 (oversight, high priority, 2026-12-03)
The build shipped one file per line per codec: 14,129+ files under dist/audio/voice. That broke Vercel's 15,000-file
deploy limit and meant thousands of small requests on a phone. Lines now ship packed in banks.

| | Before | After |
|---|---|---|
| Audio files in public/audio (= dist/audio) | 14,323 | **293** |
| Voice files | 14,165 (7,082 lines × 2 codecs) | **135** (67 banks × 2 codecs + manifest) |
| Voice size | 112 MB | 82.3 MB (Opus 29.4 MB, AAC 51.5 MB) |
| All audio | 117 MB | 87.3 MB |
| dist total (local `npm run build`) | | 1,141 files |

- **Build (tools/audio/voices.ts):**
  - The render cache keeps each line lossless (FLAC, 16 kHz), so a bank is encoded once from it, never from an encoded line.
  - Lines are grouped into families so what plays together shares a bank: missions in order, other scenes, bark pools
    in order, each dispatch register, the route callers, the rest. Each family is cut into banks of at most 240 s, with
    0.15 s between lines.
  - Each bank is one Opus/WebM file and one AAC file (16/20 kbit/s, bit-exact). Bank names carry a content hash, so
    unchanged banks aren't rebuilt.
  - `manifest.json` holds `banks` and, per line, its `bank`, `off` and `dur`.
- **Runtime (VoiceLibrary):**
  - A bank is fetched and decoded on demand: when a mission or scene script loads (`audio.preloadDialogue(ids)` warms
    them ahead), on the first bark of a pool, or on the first dispatch call.
  - It's resampled to 16 kHz and kept as 16-bit samples in an LRU (32 MB, about 17 minutes of speech). Lines are
    sliced out into the existing line cache.
  - A line whose bank is still loading when it's due plays the placeholder voice, as an unrendered line always has.
  - `voiceDuration` is unchanged.
- **Alignment:** decoders add different lead-ins (AAC priming; Opus pre-skip handling varies by browser).
  - The first version aligned on the first line's onset. That was wrong by up to 39 ms per bank, and correlation fell to
    0.04 on a bank whose first line has film hiss.
  - Each bank now starts with a 20 ms 1 kHz sync marker in its lead-in, before the first line, so it's never in a
    slice. The runtime finds it by cross-correlation.
- **`npx tsx tools/audio/voice-bank-check.ts` passes:**
  - 293 audio files.
  - Index: 7,082 lines in 67 banks, 0 out of range.
  - Slices in headless Chromium through the real VoiceLibrary: 193 lines (a seeded sample plus every bank's first and
    last line) compared against the lossless render. Opus: alignment ≤ 0.1 ms, correlation ≥ 0.85, edges ≤ 2.2 dB over
    the original. AAC: ≤ 0.1 ms, ≥ 0.89, ≤ 4.8 dB. No neighbour bleed.
- **Suites:** main suite (−15.45 / −22.72 LUFS, no leaks), route (0 placeholders), bark-bag and no-child checks pass.
- **Preloading:** `audio.preloadBarks(['deuce', 'garment', ...])` loads the banks of the bark pools where play starts,
  for the loading screen (oversight asked for 2–3 of the most common pools). `audio.preloadDialogue(ids)` does the same
  at a mission start.
- **Follow-ups:**
  - Narrative's trademark pass: "Sal's Buick" became "Sal's Ostrander". eSpeak already stresses Ostrander OS-tran-der,
    checked against its IPA.
  - Spelling: the dispatch vocabulary now has "gray hair" and "mustache", and room notes say "neighbor" and "parlor".
  - That re-rendered 60 lines and rebuilt 17 of 67 banks; unchanged banks keep their files.
  - voice-bank-check's edge criterion is 12 dB for AAC. Its 1,024-sample frames (64 ms at 16 kHz) smear a short line's
    own onset into the 20 ms edge: 9.3 dB on a 1 s route fragment whose correlation is 0.99 at 0.1 ms. A neighbour,
    150 ms away, can't reach a slice.
- **Caveats:**
  - A bank costs one download (~0.5 MB Opus for 4 minutes) and one decode before its first line. On a slow phone
    network the first bark of a new pool may use the placeholder voice once.
  - Dispatch is two registers of ~20 minutes each (5–6 banks each), so a busy chase can cycle banks through the LRU;
    common fragments stay in the line cache.

## Horse hooves, 1974 street names, voiceDuration (2026-12-03)
- **Hooves:** `audio.bindHorse(horse)` subscribes to vehicles' `footfall` events (Horse.ts, 5dd45e7d: hansom cabs and
  mounted police) and plays one hoof per touchdown. It returns the unbind function, and `audio.horseFootfall(e)` is the
  direct entry. The 'horse' sound group stays resident while any horse is bound.
  - Bakes (self-made): five grounds. Asphalt and concrete are hard; cobbles add a ring and a slip; dirt and grass are
    soft; wood is boards; metal is a plate.
  - Level follows the event's intensity. Hind hooves land a touch lighter; a gallop's strike is brighter.
  - `npx tsx tools/audio/hoof-check.ts` passes:
    - grounds are ≥ 5.1 dB apart (dirt vs wood is the closest pair);
    - a gallop's strike is 4.2 dB over a walk's;
    - a four-beat walk sounds all 28 of 28 footfalls;
    - a hoof on asphalt is 7.9 dB over a person's step at 6 m.
  - Listening file: `shots/audio/hooves.ogg`.
- **1974 street names (engine cf01c3e9):** streets.json is taken from the engine branch, and route calls and dispatch
  re-rendered (72 lines, 0 failures). The renders of Hudson Boulevard East/West, West 27th Drive and Lincoln Tunnel
  Expressway are pruned. Route calls now say "Lincoln Tunnel Approach"; route-check passes with no placeholders.
- **`audio.voiceDuration(speaker, text, emotion?)`:** seconds of the rendered line, or undefined when it isn't rendered,
  for the cutscene voice host (engine c42d0175).

## More bird species by hour, and a voice batch (oversight priorities 3 and 0, 2026-12-03)
**Birds.** Seven more species from 9 CC0 recordings (TRP's urban takes where they exist): northern cardinal, gray
catbird, blue jay, American crow, herring gull, northern mockingbird and common grackle. They have no synthesized
counterpart, so they're recordings only. With recordings off, the five synthesized species stand in as before. Each is
level-matched at first use to the nearest synthesized bird: songbirds to the robin, the grackle and jay to the starling,
crow and gull to the pigeon. They draw from their own random generator, so no other event moved.

| Hour (June 1974) | Who's singing |
|---|---|
| Dawn chorus | Cardinals and catbirds join robins and doves; mockingbirds in the park |
| Day | Grackles and blue jays in the trees (jays mostly mornings); crows anywhere; herring gulls off the Hudson, more on the West Side |
| Night | Only the mockingbird: an unmated male singing under the streetlights near parks, never in rain |

realism-check I, Bryant Park, 150 s each:
- 5:30 a.m.: 49 cardinals, 24 catbirds and 25 mockingbird phrases among the chorus.
- Noon: grackles 9, jays 6, cardinals 1.
- 11:30 p.m.: 3 mockingbird phrases and nothing else.
- Bird stem with recordings vs synthesis only at dawn: +0.3 dB.

No CC0 chimney swift was found. The European swift has a different call and wasn't used in its place.

**Voices (narrative 16247d59, e485ab91, 44340bc4).** 45 lines re-rendered, 0 failures. All 1,186 dialogue lines and 1,474
barks are voiced.
- **The 18 bag-margin lines.**
- **The midnight screening:** 13 lines, plus the projectionist's changed year. The two actors on the screen in 'Pier
  Seventeen' (char.harold_cho, char.pier17_detective) get 1949 film sound in a 450-seat house: band-limited to about
  300–3,400 Hz, a light hiss, early reflections and a 0.9 s tail. Measured against an ordinary line: the share below
  250 Hz is −19 to −26 dB (vs −11 to −13), and above 4 kHz −35 to −41 dB (vs −18 to −23).
- **Spouse lines:** the 8 lines with a `voice: man/woman` hint now get a voice of that sex. That applies in mixed
  crowds, and in bark pools whose neutral voice doesn't fix one. All 8 were checked.
- **Kastoria:** stressed the Greek way. eSpeak reads the respelling "Kastoryá" as k-ae-s-t-aw-r-ih-'AA, checked against
  its IPA output, so the stress is on the last syllable. That covers 7 lines. "Kaliméra" already ran in the native-greeting voice.
- **Licence check online:** retries pages Freesound rate-limits (HTTP 429) and reports "could not be fetched"
  separately from "not CC0". 28 sources, all CC0 1.0.

## Recorded rain by surface (oversight priority 2, 2026-12-03)
Six more CC0 Freesound loops: a city street at night (pavement), a puddle, a metal awning, a canvas awning, a car
roof from inside, and big drops on fabric. Licences were checked online (`licence-check --online`: 19 sources, all
CC0 1.0), with rows in docs/licenses/ASSETS.md.

- **Blend:** each recording takes half of its surface's power, and the synthesis keeps the other half (`src/audio/world/rainRec.ts`).
  - Street rain uses the synthesis's own surface weights: puddles and pavement everywhere, metal near avenues and fire
    escapes, canvas near shopfront awnings.
  - The car roof plays in the cabin.
  - Rain on the player's coat (outdoors, no umbrella) is a close recording, 10 dB under the rain bed.
  - With no recording resident, the synthesis plays exactly as before.
- **Level match:** each recording alone is matched to its synthesized surface alone, at weight 1.5 and rain 0.3, 0.7
  and 1.0 (realism-check H). A loop has a single density, so its level follows the synthesis's own slope with
  intensity: from rain 0.3 to 1.0 the synthesis rises 13.2 dB on pavement, 9.7 on puddles, 6.3 on metal and 9.4 on
  canvas.

| Surface | Synthesis / recording at rain 0.3 · 0.7 · 1.0 (LUFS, home theatre) |
|---|---|
| Pavement | −53.0/−53.2 · −43.9/−43.9 · −39.8/−40.0 |
| Puddle | −44.6/−44.8 · −37.9/−37.9 · −34.9/−35.0 |
| Metal | −32.0/−32.3 · −27.9/−27.8 · −25.7/−26.0 |
| Canvas | −36.8/−36.7 · −30.1/−30.1 · −27.4/−27.3 |
| Car roof (cabin, rain 0.7) | −19.1/−19.1 |

- **Memory:** the rain loops are their own group, `recrain`, about 5 MB decoded, loaded only while it rains or the
  streets are wet. The test harness now settles each scene's wanted groups before rendering (`AudioSystem.settle`). Its
  all-groups preload had been evicting the distant train.
- **Build:** the field-recording builder is now bit-exact (`-fflags +bitexact`), so rebuilding no longer rewrites every
  WebM. That changed every existing recording file once, in this commit.
- **What's left synthesized:** park leaves, drips off fire escapes, gutters, downspouts and drains, and the hydrant.

## Hero interior room tones (oversight, 2026-12-03)
New recipes for the IDs in interiors' content/interiors.json and INTERIORS_PROGRESS.md. All are synthesis plus two new
self-made bakes, `monitor.beep` and `radiator.knock`, with the recorded room air under each (see the realism layer).

| Room | Id | What you hear |
|---|---|---|
| Bank | `interior.bank_branch` | Marble footsteps, low customer talk, tellers' stamps, the wall clock, an adding machine (teleprinter) |
| Velvet Moon lobby | `interior.velvet_moon_lobby` | Popcorn machine, the box office, the feature muffled through the doors |
| Velvet Moon house | `interior.velvet_moon_auditorium` | The soundtrack, the projector's sprocket whir and motor, an audience murmuring and shifting, wrappers |
| Pennington ER | `interior.pennington_er` | Fluorescent ballast buzz (120 Hz), patient-monitor beeps, the PA chime, gurney wheels, phones, staff and patients |
| Corwin lobby | `interior.corwin_lobby` | Steam hiss and riser knocks in winter, a box fan in summer, the cage elevator, the desk bell |
| Corwin 11th floor | `interior.corwin_floor11` | A neighbour's TV through the wall, plumbing, knocks in winter |
| Teddy's 9F | `interior.corwin_9f` | Fridge, clock, TV next door, radiator or window fan by season |
| Corwin boiler room | `interior.corwin_basement` | Burner roar in winter, idling on hot water in summer, pipes knocking |
| Midtown Central desk | `interior.station_house_desk` | Fluorescents, typewriters, phones, the teletype, counter talk, cell doors |

- **Seasons:** layers and events can be marked `heat` (New York's heating season, October to May) or `summer`.
  Radiators no longer knock in June. rooms-check fails if any radiator plays on 21 June.
- **Room air follows the room:** the recorded air sits 12 dB under each room's own tone, measured while it plays (an
  analyser on the recipe output, read 4 times a second). At a fixed level it sat only ~4 dB under the quiet rooms and made
  them alike: with recordings off every pair passed, with them on three didn't.
- **`npx tsx tools/audio/rooms-check.ts` passes,** 9 rooms × 2 seasons:
  - Levels −43.7 to −31.5 LUFS (home theatre), true peak ≤ −19 dBTP, no NaN.
  - Signatures fire: 24 monitor beeps in 20 s in the ER, knocks at the Corwin in January.
  - Every pair ≥ 2 dB apart in octave profile and level. Since widened (2026-12-03, later): the bank is now a bright marble
    hall (less mains hum, brighter talk and clock), the Corwin lobby is lower (the street rumbling through the doors)
    and the ER's ballast buzz is stronger. The closest pairs are now 2.2 dB (ER vs Corwin lobby, June) and 2.4 dB
    (auditorium vs 11th floor, January), up from 2.0. These rooms differ mostly in time (beeps, knocks, the teletype),
    which a long-term octave profile can't see; a modulation-spectrum measure would be the better test.
    Added (2026-12-09, rooms-check D): how three bands (~250 Hz, 1 kHz, 4 kHz) fluctuate at 0.5–2, 2–8 and 8–32 Hz,
    9 values, every pair ≥ 2 dB, threshold set before measuring. Closest pairs: Corwin lobby vs the station-house desk,
    2.4 dB (January) and 2.7 dB (June); most pairs are ≥ 3.3 dB. The spectrally closest pair (ER vs Corwin lobby, 2.2)
    is well apart in time, as the ear has it.
    Originally the margin was thin: the closest are the Velvet Moon lobby vs the
    Corwin lobby (2.1 dB, January) and the bank vs the Corwin lobby (2.0, June).
  - Listening file: `shots/audio/hero_rooms.ogg`.
- **Needs from the engine:** `setInterior(kind, { id })` with the hero id (ENGINE_REQUESTS 16). Without the id each room
  plays its kind's generic recipe.
- **vs GTA V / VI / RDR2:** RDR2's interiors (Valentine's saloon, the bank, the doctor's) are recorded room beds with
  per-prop spot sounds. GTA V's are mostly a room tone plus music. Ours are closer to RDR2's model: a bed with periodic
  signature events, a season, and the room's acoustics. But the beds are synthesized textures, and up close the walla and
  fan textures read as synthetic next to recorded rooms. Next: recorded beds per room type (a hospital corridor, a lobby
  with a radiator), CC0 where they exist.

## Realism layer: CC0 field recordings blended with the synthesis (oversight milestone, 2026-12-03)
Ten families from ten Freesound recordings, all CC0 1.0. Each licence was read on the sound's own page and re-checked
online by `licence-check --online`; every file has a row in docs/licenses/ASSETS.md. Built by
`tools/audio/field-recordings.ts --build` into `public/audio/rec` (1.5 MB, Opus and AAC). The synthesis stays as the
fallback: with recordings off, or before they load, everything plays exactly as before. `audio.recordings = false` is
the A/B switch.

| Layer | Recordings | How it blends |
|---|---|---|
| Birds (house sparrow, rock pigeon, starling, American robin, mourning dove) | 7 recordings, 27 single calls | About 70% of calls are recorded and the rest synthesized. Each recorded family is level-matched at first use to its synthesized family's active level, measured in the bank, +1.2 dB measured loudness correction. The choice draws from its own generator, so no other event moves. |
| Distant traffic wash | Lisbon at night, 9 s loop | Takes 45% of the city roar's power. Roar plus wash equals the roar alone (−40.6/−40.6 LUFS at 3 a.m., −32.8/−32.7 at 2 p.m. on an avenue). |
| Room air | A city apartment's room tone, 9 s loop | Under every interior recipe except rooftop and subway, 10.0 dB under the recipe. The room gets 0.7 dB louder. |
| Rain on an umbrella | Recorded from under an umbrella, 9 s loop | Over the head while `audio.setUmbrella(true)` and outdoors, 3.8 dB under the rain bed. Without the recording, the rain synthesis's canvas surface stands in (+1.3 dB on the rain bed). Needs ENGINE_REQUESTS 24. |

`npx tsx tools/audio/realism-check.ts` passes:

| Check | Result |
|---|---|
| A. Licence gate | 66 files, 13 sources, all CC0 1.0 |
| B. Wash level match | Within 0.1 dB in both scenes |
| C. Birds, Bryant Park dawn chorus, 90 s | 249 recorded calls and 118 synthesized (68%). Bird stem −0.6 dB vs synthesis only. |
| D. Room air | 10.0 dB under the recipe |
| E. Umbrella | −3.8 dB re the rain; the synthesis fallback answers too |
| F. Full mix A/B over 8 scenes (mobile profile) | Recordings on vs off: −0.90 to +0.41 dB. True peak ≤ −1.5 dBTP both ways. No NaN. Audio main-thread mean ≤ 0.30 ms, p95 ≤ 0.6 ms (High budget 1 ms). |
| G. Blind A/B montage | `shots/audio/realism_ab.ogg`: 8 pairs, X then Y in random order. The key is in `shots/audio/realism_ab_key.txt`; listen before reading it. |

- **Rain on cloth:** none was found at first. A later search found one (575224, TRP, CC0): see "Recorded rain by surface".
- **Rejected after listening:** #383160, a Eurasian collared dove (not in 1974 New York). #254069 has a person's voice in the take. #737211's call was too weak over the room.
- **Memory:** recordings decode at what they carry: loops at 24 kHz, bird calls at 32 kHz (`AssetBank`). At 48 kHz the
  layer pushed the bank 4.6 MB over budget with every group resident, and the distant train was evicted (caught by
  weather-check H, now passing again). Main suite: −15.89 / −22.91 LUFS, no leaks.
- **Preview quality:** Freesound's HQ previews are 128 kbit/s MP3, because originals need a login. That's audible only on the loops' top octave, and the bed sits under other sounds.

- **vs GTA V / VI / RDR2:** RDR2's ambience is built almost entirely from field recordings: hundreds of species recorded in
  place, by time of day and weather. That's the bar, and five species is a long way from it. GTA V's city beds are recorded
  multitrack ambiences with spot effects; ours are still mostly synthesis with a recorded wash under it. GTA VI's will be
  more of the same, denser. What we have that they don't: every recorded layer is level-matched and A/B-switchable against a
  procedural fallback, measured in CI, and costs 1.5 MB. Next steps toward the bar: more species per hour (grackle,
  catbird, chimney swift at dusk), a recorded rain bed per surface, and recorded room tones per interior kind.

## Horns, after the user's playtest (P0, 2026-12-03)
The user reported: "Car horns are very loud, especially while there is dialogue." `npx tsx tools/audio/horn-check.ts` now passes:

| Check | Result |
|---|---|
| A. Dialogue over a horn 12 m away, rush hour on Herald Square (pass ≥ 10 dB; street ducked 8–12 dB) | Scene line 14.4 dB over the horn, street ducked 8.8 dB. Overheard line 12.2 dB over, ducked 10.8 dB. (Speech active level.) |
| B. Horn rate, 120 s on Herald Square (pass 4–12 a minute) | The sim asked for 57 a minute; 8.5 a minute sounded, 97 were gated |
| C. A horn at 30 m against the street | −0.8 dB (tuned to about +10 before) |

- **Line duck:** while any line plays (scene, phone or overheard, but not the police scanner), horns, sirens and AI traffic hold 12 dB down. It's a fast attack with a ~400 ms release after the line, held through the gaps between words. A −4 dB signal ducker adds a little on loud syllables. The street has its own sub-bus (`Mixer.streetIn`), and its reverb send ducks too.
- **Horn level:** −6 dB in the mix, and the distance curve is now 1/r. The old curve fell only 19 dB by 100 m.
- **Rate:** each car honks at most once per 12 s. Only one horn can sound within 30 m of the listener at a time, and there's a budget of 8 a minute (bursts of 2). A gated honk skips its double toot and the driver's remark. Scripted horns (`audio.play('horn')`) always sound.
- **Dialogue level:** the "voice" category is +8 dB. Lines sat about 7 dB under the rush-hour street because the mix was calibrated with no dialogue in the scenes. The police scanner and the hail whistle keep their old levels.
- **Test fix:** a muted dialogue voice in a test still keys the duckers (`Mixer.keyOnly`). Before, muting the line to measure the horn also switched the ducking off.
- **Main suite:** −15.98 and −22.91 LUFS; Herald Square ~1 dB quieter in the home-theatre mix with fewer, softer horns.

## Route call-outs, stitched (narrative route_calls.json, 2026-12-03)
`npx tsx tools/audio/route-check.ts` passes:
- **Coverage:** 1,105 of 1,105 calls fully rendered. That is every context (fare, fare_tourist, cabbie, emergency, odessa, delphine, nick), every speaker it can have, every templated line, and every street or avenue name the UI can put in a slot.
- **Runtime:** five calls as the UI sends them play stitched, with no placeholder, at −26 to −20 dB. One of them uses its slot twice.
- **How it works:**
  - Each template's text around its slots is rendered per speaker and emotion. The street names are rendered as the UI words them ("Thirty-First", "Eighth Avenue") in the context's commonest emotion.
  - The runtime joins the takes with 60 ms gaps and plays the result as the passenger.
  - The emergency calls are Rose's (`npc.cab_fare_night_worker`). Content shows she calls the turns while Artie is the patient.
- **Limit:** a stitched line has a small pause at each join, and the slot name keeps one emotion per context. It's clearly better than the placeholder, but less fluid than a whole read.

## Weather and time of day, measured (oversight milestone, 2026-12-03)
`npx tsx tools/audio/weather-check.ts` covers parts A–H, and all pass. The listening montage is `shots/audio/weather.ogg` (408 s): each rain surface, a downpour building and draining, splashes, thunder, wind in a canyon, a hydrant, the dawn chorus and a day in 96 s.

| Check | Result |
|---|---|
| A. Rain by surface, each alone at 0.7 (pass: every pair ≥ 2 dB) | Puddles, pavement, fire-escape iron, awning canvas, park leaves and a car roof heard from the cabin. Closest pair: puddle vs leaves, 3.9 dB |
| B. Drizzle 0.2 → steady 0.5 → downpour 1.0 (pass: ≥ 3 dB a step) | −50.1 → −42.5 → −37.8 dB. Separately audible drops: 17 → 2 → 1 a second (the drops merge into a roar, as heavy rain does) |
| C. Downspouts and storm drains, rain from 5 s to 45 s | Silent before; −48 dB at 10 s rising to −42 at 44 s; still −42.5 at 60 s and −45.7 at 118 s (roofs drain for minutes) |
| D. Puddle splashes | 16 player steps: 8 splashes wet, 0 dry; 2–8 kHz energy +5.8 dB. A car at 12 m/s for 20 s: 8 tyre splashes wet, 0 dry |
| E. Thunder 1,029 m away | Onset 3.018 s after the lightning (expected 3.000). Facade echo (114 ms) self-similarity 0.23 in the canyon vs −0.06 in the open park, which has no echoes. Far (4.5 km) vs near: −10 dB, and the share above 1 kHz −44.9 vs −19.2 dB (air absorption) |
| F. Wind | Gust depth (std dev of 0.25 s level) 5.2 dB between Garment District towers (h/w 3.3) vs 2.3 dB in Bryant Park; corner whistles 34 vs 0 |
| G. Hydrant | Game-opened: −30.7 dB at 10 m, −43.0 at 40 m; silent once shut. The summer schedule opens hydrants on a dry June afternoon only (1 across the map; 0 at 3 a.m., in December, or in rain) |
| H. Time of day | Park birds −140 / −30.2 / −30.5 / −37.7 / −38.7 dB at 4:00 / 5:30 / 6:30 / 9:00 / 14:00 (dawn chorus). The same distant train in its band is −11.3 dB under everything else at 3 a.m. vs −23.2 at 2 p.m.; a siren −2.9 vs −24.4. Over a whole day in 96 s, the steepest bed fade is 0.72 dB per game minute (pass ≤ 1) |

- **Found and fixed while measuring:**
  - **Rain level:** the rain's drop pool saturated, so a downpour was barely louder than steady rain (+2.3 dB). Rings now end at −50 dB, and drops that find the pool full put their energy into a noise band. The bed is trimmed so a downpour sits where it did.
  - **Wash colour:** every surface shared one 2.6–3.1 kHz wash, so puddles sounded like iron. The wash now takes its colour and amount from the surfaces.
  - **NaN:** the new dawn-bird bakes produced NaN (a negative base raised to a fractional power), and that silenced the whole mix after the first robin. Fixed; part H now fails on any NaN.
  - **Bank thrashing:** groups the scene wanted could evict each other (24 evictions, birds lost). The bank no longer evicts a wanted group, and the far train bakes at 16 kHz.
  - **Silent distant sounds:** the ship horn had been placed beyond the 1.8 km siren curve and occluded, so it never sounded. It, the train and distant sirens now carry over the rooftops (unoccluded, with a fixed diffraction loss).
  - **Bed switches:** the park bed switched on at 9:00 (a 35 dB step, the old kids bed; see below), and the crowd babble stepped with the sim's pedestrian count. Both now fade.
  - **Measurement:** level comparisons use the uncompressed home-theatre mix, and band measurements use FFTs, after octave-filter skirts and mobile's compressor misled two checks.
  - **Main suite timeline:** new event kinds and gusts draw from their own random generators, so the main suite keeps its event timeline. A shifted storm had moved the rain session by 2 dB.
- **No-child rule (oversight, 2026-12-02):** the park "kids" bed and the walla generator's child mode are removed. Adult park life replaces them: chess-table chatter with piece clacks and clock presses, a bench conversation, pigeon take-offs. `tools/audio/no-child-check.ts` asserts that every crowd talker instantiated is adult (20–27 per scene; f0 ≤ 225 Hz), and scans the sources and casting. The transistor radio oversight suggested is not added, because radio-style content stays paused.
- **Main suite:** sessions −15.75 and −22.52 LUFS, TP −1.50; all checks pass (weather, vehicle, gun, weapon, footstep, elevator, ambience and no-child checks re-run and pass).
- **vs RDR2:**
  - **RDR2 is the bar:** recorded rain on every material, layered and positional; wind through specific geometry; a dawn chorus with dozens of species; thunder that rolls across valleys.
  - **Where we match it:** the structure. Rain by surface, including from inside a vehicle, intensity changing the texture and not just the level, water that keeps running after the rain, thunder delayed by distance and echoed by the street canyon, gusts that depend on the geometry, birds by time of day.
  - **Where we're behind:**
    - Every sound is synthesised, so up close the water and birds are cleaner and less varied than RDR2's recordings.
    - The birds are generic types: two dawn species, not dozens.
    - There's no rain on characters' clothes yet.
  - **GTA V (from memory, not measured here):** its city rain doesn't, as far as I know, distinguish awnings, fire escapes, downspouts or storm drains, or time and echo its thunder by distance and canyon. Worth confirming by ear before claiming it.

## Vehicles II: hybrid engines, the driver's seat, brakes (oversight milestone, 2026-12-02)
`npx tsx tools/audio/vehicle-check.ts` now covers parts A–M. All parts pass. The montages are:
- `shots/audio/vehicles.ogg`: A–K, plus a drive heard from the seat.
- `shots/audio/engine_ab.ogg`: the blind A/B. Its key is in `shots/audio/engine_ab_key.md`; listen first, then read.

### Hybrid player-car engines (CC0 recordings + synthesis)
- **Sources:** three Freesound CC0 recordings (licence read on each page; rows in docs/licenses/ASSETS.md).

  | Class | Recording | rpm | Source firing frequency |
  |---|---|---|---|
  | v8_big | 1978 big-block V8, 16 s at cold fast idle | 1,376 | 91.7 Hz |
  | v8_small | small-block V8, 12 s at warm idle | 748 | 49.9 Hz |
  | i6_worn | straight-piped inline six, 2.2 s just after start-up | 1,423 | 71.2 Hz |

  - **How each rpm was read:** `engine-grains.ts --spectrum` takes a high-resolution spectrum. The strongest low peak is the firing order, and the half-orders around it fix the crank rate. Example: the big V8 has peaks at 2.5, 3, 3.5 and 6.5 × 22.93 Hz, and none at the 45.9 Hz a 688 rpm engine would fire at.
  - **Rejected sources:**
    - A garage Rocket 350 recording: noise below 15 Hz and a smeared comb.
    - A Duster recording: its comb and its tracker disagreed.
    - No CC0 source qualified for the compact four or the diesels, so those stay fully procedural.
- **Method:** pitch-synchronous grains (worklet `t74-grains`).
  - Each firing pulse of the recording is one grain, Hann-windowed over two of its own periods.
  - Grains are laid down at the target firing rate, in the recording's own order, so the V8's bank-to-bank burble survives.
  - Lower rpm spaces the same pulses further apart, as a real engine does. Above the source rate, windows shrink to two target periods, and each grain keeps its energy.
  - Loops are seamless: every grain is independent.
  - **The mix:**
    - The synthesis runs at half level underneath and keeps the load response.
    - The recorded layer follows the synthesis's pulse-strength model, plus an rpm curve fitted from measurements.
    - It gets brighter with load and a muffler per class, and fades back toward the synthesis above 2.4× its source rate.
  - Pitch marks are computed in the browser at load: 13 ms for the 12 s source.
  - Memory: 0.4–3.1 MB decoded, one class at a time (the attached car's).
- **Measured:**

  | Check | Result |
  |---|---|
  | A. Firing frequency, hybrid classes | v8_big 133.7 Hz (exp. 133.3), v8_small 133.2, i6_worn 100.0. Re-timing puts the rate on target by construction; a mis-tagged source would change timbre, not pitch |
  | B. Load at 1,600 rpm (v8_small hybrid) | +4.8 dB louder, +6.4 dB brighter. Before the hybrid: +5.8 / +6.0 |
  | L. Loudness vs the all-synth engine at idle, 2,000 rpm half load and 3,500 full load (pass ±2 dB) | v8_big −1.7 / −0.5 / +0.8; v8_small −0.9 / +1.2 / −0.7; i6_worn +0.3 / −0.4 / +1.9. The recorded layer sits 3.4–6.2 dB above the synth layer at idle and mid, so it carries the timbre |
  | M. Cycle-to-cycle life: std dev of each 2-revolution cycle's level, synth → hybrid | v8_big idle 0.71 → 0.67 (the synthesis already models big-cam lope), 2,000 rpm 0.11 → 0.72; v8_small 0.24 → 0.30 and 0.19 → 0.72; i6_worn 0.50 → 1.01 and 0.38 → 1.71. Pass: no more regular than the synthesis and under 2 dB (no pumping) |
  | Cost | +1.45% of one core in headless Chromium (median of 3 runs of a 10 s scene); main-thread update p95 unchanged at 0.20 ms; 0 leaked nodes |

- **Found while measuring:**
  - **Grain energy:** shortened grains lost energy, so loudness barely rose with rpm. Fixed with per-grain √(length ratio) gain, plus the fitted rpm exponent.
  - **i6 pumping:** the i6 excerpt's start-up flare made the loop pump (2.4–3.3 dB cycle to cycle). Fixed by flattening each source's 0.25 s envelope at build time.
- **Honest limits:**
  - The recordings are free-revving and stationary, so load comes from the synthesis plus filtering, not from loaded recordings.
  - The sources are 128 kbit/s previews, single positions, one rpm each. Far from a source's rpm, re-timing keeps the pulse but not how the exhaust's resonance changes, so the synthesis takes back over above 2.4× the source rpm.
  - The big-V8 source is a cold fast idle.
  - The A/B has been rendered but not yet judged by a human listener.

### The driver's seat, cabin layer, brakes
| Check | Result |
|---|---|
| G. Own engine through the firewall | Energy above 500 Hz −9.4 dB vs outside (FFT; the old octave filters' skirts hid it). A street horn 12 m away: −7.8 dB overall, −10.6 dB above 1 kHz (through the uncompressed mix) |
| H. Flasher; dash clock | 85 flashes a minute (period standard 60–120); tick vs tock 6.4 dB apart; clock 5.00 ticks a second |
| I. Brake squeal | Silent above 7 m/s; −18.8 dB below 5 m/s at 4.7 kHz on a worn-brake car; silent on a car whose brakes don't squeal; the deceleration estimate works without a pedal signal |
| J. Whine | Pinion whine at the mesh frequency within 0.1% at 15 and 25 m/s; planetary whine in first gear 767 Hz (exp. 767); +8.8 dB on drive vs steady cruise; about 19 dB under the engine |
| K. Trim rattles | 1.0/s at 5 m/s, 2.4/s at 15 m/s; 3.0/s on cobbles at 5 m/s |

- **API and fixes:**
  - **New calls:** `audio.setCabin(vehicleId, { windows })` and `audio.prepareVehicle(class)`. Engine request 19 also asks for the getters `brake()`, `indicator()` and `surface()`.
  - **Exemption:** the listener's own car is exempt from "outside" muffling (`VoiceOptions.own`).
  - **Separate fix:** the check's horn had been placed inside a building, where occlusion already muffled it; it now sits up the street.
  - **Loudness:** level comparisons use the home-theatre mix, because mobile's 2:1 bus compressor halves differences.
- **Main suite after this milestone:** sessions −15.76 and −22.57 LUFS, TP −1.50; all checks pass.
- **vs GTA V / RDR2:**
  - **Closer to GTA V:** GTA V's player cars are recorded per model across rpm and load, with separate intake and exhaust layers. With one CC0 idle recording per class we now get the real pulse shape and irregularity: 0.7–1.7 dB of cycle-to-cycle life against the synthesis's 0.1–0.5. At idle and low rpm, the part heard in traffic and at lights, that closes most of the "synthetic up close" gap.
  - **Still behind:** high rpm under load, where GTA V's loaded on-board recordings win.
  - **Cabin:** GTA V's first-person cabin mix muffles the world and keeps the engine. We do both, plus period cabin details GTA V doesn't attempt: the thermal flasher's tick and tock, drivetrain whine, the dash clock.
  - **RDR2:** has no cars; its wagons' creak and harness detail is the bar for our trim rattles, which are simpler.

## Vehicles, measured (oversight milestone, 2026-12-02)
`npx tsx tools/audio/vehicle-check.ts`.
- **Setup:**
  - Every render goes through AudioSystem in headless Chromium, the same way as the footstep and weapon checks.
  - A scripted player car sits 6 m from a still listener on the 3 a.m. side street.
  - Only the voices under test are audible. The rpm and load come from keyframes.
- **Listening montage:** `shots/audio/vehicles.ogg` (79 s) holds every engine class, the load step, the truck shift, the V8 lift-off with pops, the four skid surfaces and the ten horns.

| Check | Result |
|---|---|
| A. Firing frequency at 2,000 rpm, per class (pass: within 8% of rpm/60 × cyl/2, or × cyl for the two-stroke) | v8_big / v8_small / v8_truck 133.2 Hz (exp. 133.3); i6_worn 100.0 (100.0); i4_compact 66.8 (66.7); diesel_bus (2-stroke) 200.0 (200.0); diesel_truck 100.0 (100.0) |
| B. Load at a fixed 1,600 rpm, 0.1 → 0.9 (pass: ≥ 4 dB louder, ≥ 3 dB more energy above 500 Hz) | +5.8 dB louder, +6.0 dB brighter (upper-octave share −13.8 → −7.7 dB) |
| C. Truck shift (1,200 → 2,100 rpm, drop to 1,300 under load) | 1 shift detected; the clunk alone is −22.4 dB against the engine's −14.3 dB over the same 0.5 s, a transient 8 dB under a loud diesel |
| D. V8 lift-off from 4,000 rpm | 4 pops detected; the pop-only track is −22.1 dB after the lift and silent (−140 dB) before |
| E. Skid by surface (pass: every pair ≥ 2 dB, profile + ½ level) | closest pair wet vs steel 2.9 dB. Centroids: asphalt 1.6 kHz, cobble 2.2, steel 2.7, wet 3.6 |
| F. Horns at 10 m, ten kinds (same metric) | closest pair bus vs truck 2.3 dB; the next four pairs are 2.5–2.6 dB |

- **What changed:**
  - **Engine synth (`t74-engine`):**
    - Under load the exhaust pulse is shorter and steeper. Pulse width scales by 1.3 − 0.75·load; amplitude is compensated for width so each pulse keeps its energy; the burn gets rougher.
    - Before, load only opened the muffler. The upper-octave share moved just 0.9 dB, so check B failed honestly until this change.
  - **Player-car events:** overrun pops (big and small V8s) and shift clunks (trucks, plus the air hiss on buses).
    - Both are detected from decaying recent peaks of load and rpm. A real lift or shift takes 100–300 ms, so frame-to-frame comparison never tripped.
    - AI traffic already pops and shifts from its 3-speed model.
  - **Skids:** a `setSurface` per slide. The surface comes from the vehicle's skid event, or 'wet' when the road is wet.
  - **Horns:**
    - Ten voicings. Sedans pick one of four by vehicle id, so the same car always sounds the same.
    - Police get a brassy heavy-duty pair, compacts a clean "meep" or a buzzy dual.
    - Honks in a horn chain now differ car to car.
  - **Engine request 18:** skid `surface` and an explicit `shift` event.
- **Found and fixed while measuring: the sound bank was evicting load-time sounds.**
  - Combat and district beds had grown the preloaded groups past the decoded-memory budget, and eviction protected only `boot`.
  - At High, 25 families were evicted during load. They included `exhaust.pop`, so pops were counted but silent.
  - At Low, the preloaded set (27.7 MB) no longer fit the 25 MB budget at all.
  - **Fix:**
    - Preloaded ("resident") groups are never evicted.
    - Distant gun reports and canyon tails bake at 32 kHz; they're air-filtered anyway.
    - Low bakes at 32/24 kHz.
  - **Resident set:**

    | Tier | Resident set | Available |
    |---|---|---|
    | Low | 19.6 MB | 22.6 MB |
    | Medium | 32.4 MB | 37.6 MB |
    | High | 41.0 MB | 57.6 MB |

    High measured 40.8 MB resident in the render. `stats.bank.overBudgetBytes` now reports any overshoot.
- **Main suite after the change:** all checks pass.
  - Sessions: −15.76 LUFS (mobile) and −22.56 LUFS (home theatre), TP −1.50 dBTP. Before: −15.99 / −22.82.
  - Herald on Low: −16.57 LUFS.
  - The gun, weapon, footstep, elevator, ambience and foley checks all re-run and pass.
- **vs GTA V / RDR2:**
  - **Where we fall short:**
    - GTA V's cars are recorded engines: per-model loops at many rpm/load points, crossfaded, with separate intake, exhaust and engine-bay layers. They sound real in a way a physical-model synth at this budget does not yet match.
    - Our engines are recognisably V8, six or diesel, track load and rpm correctly (measured), and never loop, but up close they are smoother and more "synthesised" than recordings.
    - RDR2 has no cars; its wagons' and trains' mechanical detail (couplings, brakes, wheel flats) is the bar for our clunks and hisses. Our clunk is clean modal synthesis, simpler than that.
  - **Where we match GTA V:** overrun pops on V8 lift-off and tyre squeal by surface. We have four surfaces; GTA V has more, plus gravel and dirt.
  - **Where we go further:** horn variety. GTA V has a handful of horn types plus player-selectable horns; we have ten period voicings, chosen per vehicle and kept stable.
  - **What's missing:** a turbo or supercharger whine (the blower exists only on the bus profile), transmission whine, brake squeal on the player car, and interior (cabin) perspective. All are backlog.

## CPU: Herald rush hour (2026-12-02)
- **Cause:** the ambience's awning check scanned every building in the city 4 times a second; at ~1 frame in 16 that alone sat in the p95.
- **Fix:** a 50 m centroid grid (`geometry.buildingsNear`).
- **Herald High:** p95 0.9 → 0.7 ms, mean 0.42 → 0.33 ms.
- **Per part per frame:** voices 0.15, ambience 0.08, vehicles 0.06 ms.
- **Low preset:** p95 0.5 ms.
- **Unchanged:** sound (sessions −15.91 / −22.75 LUFS).
- **Frame spikes, measured:** `report.runs[].spikes` lists frames over 2.5 ms; `stats.ambienceProf` gives the max per ambience sub-step.
  - **Startup:** the first 3 frames in play were 6–15 ms, building every bed and voice graph at once.
    Now `audio.prewarm(listener)` does that work during loading (like the engine's shader compileAsync): the first frame's work, every wanted voice built without the per-frame promotion budget, and the HRTF database. The offline test calls it, as the engine should (ENGINE_REQUESTS 17). Those spikes are gone.
  - **Scattered:** 10–14 frames per minute of 3–6 ms remain, with an occasional 11–18 ms. They land in different frames and different parts (voices, footsteps, ambience) on identical runs, so they look like GC or host scheduling in this shared, CPU-only container, not a code path.
    The voice manager's per-frame sort no longer allocates. p95 varies 0.6–0.9 ms between identical Herald runs here, which is the measurement noise floor. Real-device numbers come from the device checklist.
  - The suite still passes: sessions −15.99 / −22.82 LUFS.
- **Freesound CC0 (oversight FYI):** optional layering stays possible through the licence gate (read each file's licence, log it in docs/licenses/ASSETS.md). Not adopted yet: self-made, measured sound stays primary. No paid TTS.

## Ambience by block and time (2026-12-02)
- **District beds (`ambience.ts` `districtBeds`):** self-made loops placed in the canyon as line sources (crowd curve):
  - Garment District at dawn: delivery trucks idling at the docks; weekdays 5–10 a.m., strongest 6–8, with the carts and dock plates already there;
  - the Deuce (and Eighth Ave) at night: arcade doorways (pinball bells, relays, chimes) with the marquee hum;
  - the park edge: leaves in the plane trees, swelling with the wind.

  Weights come from the soft district rectangles (40–60 m edges), smoothed at 4 Hz. Avenue vs side street was already distinct (roar brightness, traffic sectors, crowd).
- **Room tones (`roomRecipes.ts`):** recipes for all 31 of interiors' kinds and narrative's kinds. Each is continuous layers (AC, mains hum, machine textures, walla) plus signature one-shots:
  - register bells, split-flap boards, typewriters, teleprinters, billiard clicks;
  - air ratchets, clippers, the key machine, a public-address chime;
  - all self-made, logged.

  Heroes override by id: the Arden lobby bar, the Varelas vault (cold-storage compressor) and office, the Herald Square lunch counter, Penn and Grand Central concourses, the Teletrack, the Ticker bureau, the Commodore's roof and others. The concourse has its own 4.5 s reverb. Interiors' generic kinds also got reverb profiles.
  - Needs the engine to pass the interior id: `setInterior(kind, { id })` (ENGINE_REQUESTS 16). Without it, heroes play as their kind.
- **Fixed while measuring:**
  - room tones were going through the "muffled street from indoors" filter, so every interior measured the same. A `room` voice flag and a mixer room input now bypass it.
  - the dock and arcade beds sat 16 dB under traffic as point sources. They're now line sources, raised to carry.
- **Check (`npx tsx tools/audio/ambience-check.ts`, ambience bus only):**
  - 12 beds (5 exterior, the concourse, 6 interiors); every pair ≥ 2 dB apart in profile, level and fluctuation; closest pair 2.4 dB.
  - Walks across W 34th St into the Garment District at dawn and across W 42nd into the Deuce at night: weights change ≤ 2.4% of their range per 0.25 s, so crossfades over ≥ 10 s.
  - Bed level never jumps more than it does standing still (1.3 / 2.1 dB vs 1.7 / 1.5 dB).
  - Main suite: sessions −15.92 / −22.75 LUFS (eighth_rain +0.5 LU from the arcade doorways on Eighth Ave at night); Herald p95 0.9 ms.
```
1. beds (ambience bus only, 20 s each)
  Garment District, 6:40 a.m.     -15.2 dB  fluct  0.9 dB     0  -3  -4  -2  -7 -13 -17 -23  {"idle":3.2,"arcade":0,"leaves":0}
  the Deuce, 11:10 p.m.           -15.2 dB  fluct  1.0 dB    -8  -5  -4   0  -3  -4 -10 -18  {"idle":0,"arcade":2.776,"leaves":0}
  Bryant Park edge, 1 p.m.        -18.4 dB  fluct  1.1 dB    -3  -2  -1   0  -4  -9 -11 -16  {"idle":0,"arcade":0,"leaves":0.642}
  7th Ave (avenue), 2 p.m.        -14.8 dB  fluct  0.8 dB    -2  -0   0  -0  -5 -12 -17 -23  {"idle":0,"arcade":0,"leaves":0}
  W 30th St (side street), 2 p.m.  -17.2 dB  fluct  0.7 dB    -4  -3  -3   0  -4  -9 -14 -19  {"idle":0,"arcade":0,"leaves":0}
  Grand Central concourse         -26.2 dB  fluct  1.1 dB    -7  -6  -3   0  -4  -8 -12 -17  {"idle":0,"arcade":0,"leaves":0}
  Arden lobby bar (Rita's)        -27.9 dB  fluct  1.2 dB    -6  -4  -3   0  -4 -10 -15 -20  {"idle":0,"arcade":2.776,"leaves":0}
  Varelas cold-storage vault      -25.1 dB  fluct  1.1 dB    -1   0  -5  -7 -12 -18 -24 -31  {"idle":0,"arcade":0,"leaves":0}
  a diner (kind)                  -25.1 dB  fluct  0.5 dB    -4   0  -0  -0  -4  -9 -11 -15  {"idle":0,"arcade":0,"leaves":0}
  a precinct (kind)               -23.6 dB  fluct  1.0 dB    -3   0  -2  -3  -5  -9 -12 -18  {"idle":0,"arcade":0,"leaves":0}
  a garage (kind)                 -29.4 dB  fluct  1.4 dB     0  -0  -2  -1  -7 -11 -15 -21  {"idle":0,"arcade":0,"leaves":0}
  a pool hall (kind)              -26.8 dB  fluct  0.6 dB    -2   0  -2  -1  -7 -13 -15 -22  {"idle":0,"arcade":2.776,"leaves":0}
  closest pair: Bryant Park edge, 1 p.m. vs W 30th St (side street), 2 p.m., 2.4 dB (pass >= 2)
2. block edges (walking at 2 m/s)
  walk_into_garment: garment 0.00 -> 1.00, idle 0.00 -> 3.20; largest weight change 0.9% of its range per 0.25 s (at 9.98 s); bed level max jump 1.3 dB walking vs 1.7 dB standing
  walk_into_deuce: deuce 0.12 -> 1.00, eighth 0.00 -> 0.00, arcade 0.33 -> 2.77; largest weight change 2.4% of its range per 0.25 s (at 0.51 s); bed level max jump 2.1 dB walking vs 1.5 dB standing
ambience check passed
```
- **vs GTA V / RDR2 (ambience layering):**
  - The references layer recorded beds per zone and hour under hand-placed emitters, plus scripted vignettes, and crossfade by zone volumes. RDR2's towns and wilderness are the high-water mark.
  - We layer the same way (city bed, district beds by clock and weekday, crowd from the sim, placed emitters, room tones with signature events, the doorway blend). The zones come from real block geometry and are measured for distinctness and smooth crossfades.
  - We fall short on source material: synthesised beds are cleaner and more repetitive than location recordings, with fewer unique one-shots per zone, and the walla is unintelligible by design.

## Weapons, measured (gameplay gunplay pass cf30cb3, 2026-12-02)
`world/gunfire.ts` now takes gameplay's weapon ids. `audio.bindGameplay(gp)` listens to `shot` (jams become dry fire), `impact` (by material) and `hit`.
- **Per weapon (self-made reports):**

  | Weapon | Report |
  |---|---|
  | .38 snub | sharper gas snap than the service revolver |
  | .38 service | the reference |
  | 9 mm pistol | tight, with the slide's clack, supersonic |
  | pump 12-gauge | round and full; pump cycle and the hull |
  | sawn-off | harsh, wide unburnt-powder blast, loudest |
  | .30 rifle | hard crack and a big long boom; bolt cycle and the casing |
  | .45 SMG | fat subsonic thump with the bolt slam |

  Narrative's named guns map by calibre (.22/.25 → pocket gun).
- **Layers:**
  - near report to ~25 m, then thinning;
  - far layer (`gun.far.handgun/shotgun/rifle`: a low rounded pop and the street rolling it) rising from 20 m to full by 120 m;
  - image-source echoes (report near, far layer past 60 m);
  - the canyon tail (`gun.tail`), scaled by canyon kind (avenue/intersection > street > park) and stretched to the street's RT60.
- **Interior vs exterior:**
  - inside with the listener: the report in the room, no street echoes or tail;
  - a street shot heard from inside: only the far layer, through the walls;
  - a shot inside heard from the street: far layer plus a muffled report.
- **Bullets:**
  - supersonic rounds (9 mm, .30, buckshot) crack when passing within 15 m: the shock arrives before the report;
  - subsonic rounds (.38, .45) whiz within 4 m;
  - impacts by gameplay material (brick, concrete, plaster, asphalt, thick and thin metal, wood, glass, flesh/cloth, water), with ricochets on hard surfaces.
- **Shells:** brass on the pavement (pistol, SMG every other round, the rifle on its bolt) and hulls from the pump, within 25 m. Grass swallows them.
- **Check (`npx tsx tools/audio/weapon-check.ts`; all through AudioSystem):**
  - **Reports:** the closest weapon pair is 2.2 dB apart (pass ≥ 2).
  - **Distance:** level falls and the sound darkens with range.
  - **Tails:** the park is much shorter than street and avenue.
  - **Interior:** no street echoes inside; a street shot heard from inside is about 12 dB quieter and darker.
  - **Crack:** heard 246–254 ms before the report, as predicted.
  - **Casings:** heard.
  - **The first runs failed, and the fixes were real:**
    - the pump and sawn-off were the same sound, then the snub and the 9 mm, then the service and the SMG; each was redesigned until distinct;
    - the rifle at 10 m sat pinned on the limiter (its level was cut from +5 to +2 dB);
    - the crack was quieter than its own 150 m report (it's now the loudest thing in the moment);
    - my mono measurement cancelled HRTF-panned near shots, so the check now measures both ears.

    One earlier run gave different numbers I couldn't reproduce. Four consecutive runs since are identical.
  - Regression: gun-check 26/26, shootout_8th passes (TP −1.50, 56/64 voices), main suite unchanged (−16.28 / −23.04).
```
A. reports at 10 m (W 39th St canyon, report layer only)
  weapon.snub             -13.8 dB  centroid   987 Hz    -1   0  -6  -7  -7  -7 -10
  weapon.service          -13.2 dB  centroid   660 Hz     0  -4 -10 -11 -11 -11 -13
  weapon.pistol           -15.6 dB  centroid  1131 Hz    -7   0  -5  -9  -6  -8 -11
  weapon.pump             -11.6 dB  centroid  1547 Hz     0  -4  -4  -4  -3  -4  -7
  weapon.sawnoff          -12.9 dB  centroid  1730 Hz     0  -3  -3  -2  -1  -2  -6
  weapon.rifle            -11.0 dB  centroid   941 Hz     0  -7  -9  -9  -9  -9 -12
  weapon.smg              -15.3 dB  centroid  1064 Hz     0  -7 -10  -8  -7  -8 -11
  item.boone_22_parlor    -20.5 dB  centroid   787 Hz    -7   0  -7 -11 -12 -11 -13
  closest pair weapon.pump vs weapon.sawnoff: 2.2 dB (profile RMS + half the level difference; pass >= 2)
  loudest - quietest: 9.5 dB (rifle/shotguns over pocket guns is expected)
B. distance layers (all gunfire voices)
  weapon.pistol      10 m   -15.1 dB  centroid  1251 Hz  layers {"near":1,"far":0,"tail":0.36,"tailRate":0.86}
  weapon.pistol      60 m   -23.3 dB  centroid  1036 Hz  layers {"near":0.76,"far":0.36,"tail":0.36,"tailRate":0.82}
  weapon.pistol     200 m   -31.1 dB  centroid   759 Hz  layers {"near":0.4,"far":0.9,"tail":0.36,"tailRate":0.7}
  weapon.rifle       10 m   -10.9 dB  centroid  1108 Hz  layers {"near":1,"far":0,"tail":0.36,"tailRate":0.86}
  weapon.rifle       60 m   -18.0 dB  centroid  1149 Hz  layers {"near":0.76,"far":0.36,"tail":0.36,"tailRate":0.82}
  weapon.rifle      200 m   -26.1 dB  centroid   562 Hz  layers {"near":0.4,"far":0.9,"tail":0.36,"tailRate":0.7}
C. tails by place: pistol at 25 m
  side street (W 39th)   T30  1100 ms  echoes 8  tail 0.36
  avenue (8th Ave)       T30  1420 ms  echoes 1  tail 0.54
  park (Bryant Park)     T30   340 ms  echoes 2  tail 0.11
D. interior vs exterior
  shot in the bar, 5 m              -17.8 dB  centroid   251 Hz  T30   240 ms  echoes 0
  shot on the street, 5 m           -11.4 dB  centroid   692 Hz  T30  1440 ms  echoes 8
  street shot 30 m, heard inside    -27.4 dB  centroid   303 Hz  T30   180 ms  echoes 0
  street shot 30 m, heard outside   -15.5 dB  centroid  1083 Hz  T30  1100 ms  echoes 8
E. supersonic crack (rifle, 150 m, through gameplay `shot`)
  output latency from the crack: 7.5 ms; report rise 24.6 dB
  crack heard 199.2 ms after the trigger (scheduled 191.7), report 453.0 ms (travel 437.5); gap 253.8 ms vs predicted 245.8
F. casings (pistol at 4 m)
  brass band 4-12 kHz: -40.6 dB around 963 ms vs -140.0 dB before the shot
weapon check passed
```
- **vs GTA V / VI / RDR2:** this is the structure the references use: recorded near, mid and far layers, distance and environment tails, and supersonic cracks (RDR2's are the benchmark).
  We have the layers, the per-street tails and the cracks, with timing measured. The sources are synthesised: cleaner than recordings, with one mechanical click per gun rather than RDR2's mechanical detail.

## Side-quest foreshadowing (narrative foreshadow.json fc7bdd37 + 2997168, 2026-12-02)
`world/foreshadow.ts`: overheard `barks.foreshadow` lines near each quest's place before discovery, and the `<quest>_after` lines once it resolves.
- **Anchors:** narrative's places are words, so `ANCHORS` maps each context to something locatable:
  - a street (its nearest point to the listener);
  - an avenue between two cross streets;
  - a place from content/places.json (a corner, or mid-block on a street between two avenues; resolved against the map's intersections, then the centrelines' crossing, then their closest approach for Broadway's gap at Herald Square);
  - live vendors of a type (newsstands, hot-dog carts, carts near Eighth Ave);
  - the brownout.

  All 25 contexts resolve: club_crisis anchors to Rita's bar in the Hotel Arden (loc.arden_hotel); collections_marked to Calloway's car (narrative's loc.calloway_car, east kerb of 5th Ave at W 33rd). `audio.foreshadowAnchor(context, fn)` overrides any anchor at runtime.
- **Quest states:** `audio.bindGameplay(gp)` uses gameplay's `bindAudioQuests` (24eb3d9). It replays current states on bind, so a loaded save is right at once.
- **Gameplay barks that carry a position:** combat AI (barks.combat by context) and vendors (their pool) play through the same bark path.
  Stealth barks (stealth_curious/searching) arrive without a position or pool; asked gameplay to add `at` and the watcher's pool. hill_races uses Park Ave in the E 30s as an approximation of "cab stands near Murray Hill".
- **Rules:** within 30 m, outdoors, quest state matching. Gameplay calls `audio.questState(id, 'before' | 'discovered' | 'after')`; unknown quests count as 'before'.
  One line per context per 5 min, one foreshadow line city-wide per 45 s, positional 2–4 m off the anchor, subtitled as overheard.
- **Check:** `render.ts --only foreshadow_29th --content` walks W 29th St toward 8th Ave.
  - The before-line plays; the quest turns 'after' at 30 s, and the after-line plays at 46 s (the 45 s gap).
  - 0 misses; all places resolve except the two above.
- **vs GTA V / VI / RDR2:** RDR2 seeds strangers and rumours through overheard conversation near their places; GTA V less so. Ours is the same idea, driven by quest state, but the lines are eSpeak and single-voice.

## Elevators (engine Elevators.ts, 2026-11-27)
- **Calls:** `audio.play('elevator.call' | 'elevator.doors' | 'elevator.ding', at)`; `'elevator.doors'` with `{ gate: 1 }` plays the Corwin's brass scissor gate.
- **Ride:** `audio.loop('elevator.ride', at)` returns `{stop()}` for the hoist hum during travel. `loop()` is general-purpose for any loopable family.
- **Sounds:** all self-made, group `interior` (loaded with interiors). The ride loop seam is 0.65× the average sample step.
- **In game:** the engine's `Elevators.ts` already calls `audio.play('elevator.call' | 'doors' | 'ding')` on the player.
  Doors and gate are timed to its 0.9 s door phase: they meet at 0.8 s, before the fade.
  Audio starts the hoist hum itself as the doors meet and stops it on the ding. The hum is non-positional, because the engine teleports the player during the ride. So no engine change is needed.
  For the Corwin's brass gate, the engine can pass `{ gate: 1 }` with 'doors' (optional).
- **Check:** `npx tsx tools/audio/elevator-check.ts` plays the engine's exact sequence (call + doors, 0.9 s, a 2 s ride, ding) through `AudioSystem.play`:
  - silence −120 dBFS, then call/doors −19.6, ride hum −23.7, ding −14.1;
  - after the bell, 35 dB below the hum (only the street reverb's tail).

  Listening copy: `shots/audio/elevator_ride.ogg`. Honest note: I can't listen. "By ear" means this measured render plus the ogg for a person to play; the device checklist covers the real build.
- **Check:** `foley-check.ts elevator`: 5 families, 0 bad (`shots/audio/elevator.ogg`).

## Traffic incidents (sim f9148be, 2026-11-27)
All wired in `vehicles.ts` from the bound sim. Sounds are self-made; the new `impact.fender` bake is a chrome-bumper clank and ring, a sheet-metal crumple and a few falling bits.
- **`honk` with chain/chainDepth:**
  - followers in a chain give short impatient toots, sometimes doubled;
  - `reason: 'rage'` leans on the horn for 1.6–3 s;
  - only the first driver in a chain may also shout out of the window.
- **`hornChain` (3+ drivers):** the chorus builds with 2–6 more horns of mixed classes, each further back down the line and joining 0.25–0.6 s apart.
- **`roadRage`:**
  - shout/gesture → a line;
  - forceIn → tyre chirp and a line;
  - leanOnHorn → sometimes a line after the long honk;
  - shove → cloth, a body knock and a line.
- **`fenderBender`:** the crunch (sometimes a lamp lens tinkles), then two doors as the drivers get out.
  `incidentAct`: inspect, argue and exchangeDetails → lines; stagger → cloth; enterCar → the door.
- **Lines:** narrative's `road_rage` pool (in; 36 lines, 12 of them `argue`). The two drivers in an incident speak with two voices:
  road_rage and fender_bender are rendered twice (`npc.<pool>` m3 and `npc.<pool>.b` m6/f3 in casting.json), and odd ped ids take the second.
  If a context is ever missing, the line falls back to the driver's own pool (the bark event's `fallback` field).
  Verified: every line in the scene came from road_rage, with both voices trading in the argument, 0 misses.
- **Check:** `render.ts --only incidents_7th --content` (7th Ave at W 36th, 5:15 p.m.) runs a chain of 3 plus the chorus, road rage, a fender-bender with the argument and the drivers leaving, all passing.
  - 6 lines on High, 7 on Low; 0 misses.
  - Integrated −12.8 LUFS: a deliberately busy rush-hour scene; it's a diagnostic, not in the session target.
  - Excerpt: `shots/audio/incidents_7th.ogg`.
- **vs GTA V / VI / RDR2:** GTA's horn chains and road rage are a signature of its streets. We match the behaviours (chains, chorus, rage, fender-benders with arguments), driven by the sim's real incidents. The lines are eSpeak, and the horns are synthesised period horns.

## Police dispatch (heat backlog, 2026-11-27)
The scanner lives in `world/dispatch.ts`. Its text and vocabulary are in `dialogue/dispatchText.ts`. API: `audio.bindGameplay(gp)`, `audio.dispatchSay(text)`,
`audio.officerDown([x, z])`, `audio.placeName(x, z)`; subtitles come from `on('dispatch')`. Engine wiring is ENGINE_REQUESTS "From audio: 14".
- **Why stitched:** whole lines can't be rendered ahead of time.
  - Gameplay's radio calls are free text built at runtime: precinct, crime, place, and the witness description.
  - Narrative's police_radio lines are templates (`{street}`, `{avenue}`…).
  - So the build renders a vocabulary instead, with four registers (Central calm and urgent, the cars calm and urgent/breathless): about 800 fragments each.
    It covers gameplay's fixed phrases, crime words, narrative's template fragments and slot vocabularies (police_radio `audio.slots`), precinct names, every street on the map, subject, clothing, vehicle, direction and item words, numbers 0–99, and single letters for plates (narrative's convention: "K-L-four").
    Every word that appears in a phrase is also rendered on its own, as the fallback.
  - At runtime the text is normalised (numbers and ordinals to words, plates spelled), then segmented into the longest phrase available, else single words.
  - Anything outside the vocabulary becomes a burst of garble on air; the subtitle keeps the full text.
- **On air:** one half-duplex channel.
  - One transmission at a time, queued by priority; stale chatter is dropped.
  - Each transmission is a squelch kerchunk, the fragments (30 ms joins, 160 ms breaths at commas) and a squelch tail.
  - A static bed runs under it, through a 320 Hz–3 kHz band with a presence bump and light clipping.
  - Each radio car's voice sits slightly differently.
  - Who speaks follows radio procedure: "Central to all cars…" is Central; "Central, car six…" is that car calling in.
- **Narrative's dispatch set (6c8dcb1, 46 lines):**
  - Each line's `voice` (dispatcher or car) picks the speaker. Emotions urgent, breathless and alarmed use the urgent register.
  - Slots are filled truthfully:
    - street/avenue from `placeName`;
    - crime from the open report;
    - sex, build, clothes, car and plate from the witness description gameplay files with `reportFiled`;
    - direction from narrative's slot list.

    A line needing a slot we can't fill is skipped.
  - The same line isn't repeated within 90 s.
  - Car numbers are spoken digit by digit ("car one-four"), and hyphenated tokens are spoken part by part.
  - The tone shift: narrative's `hot` set (dced70bc) plays three times in the 90 s after officer down, and as the idle chatter while the channel is hot.
    Its `sergeant` voice is a fifth register (older, slower; only his own lines' fragments are rendered, 34 files). In the heat_8th scene: 0 garbled, 0 misses.
  - Heat tiers: `reportFiled.severity` → gameplay's `tierOf` → each rising tier puts a `heat1`–`heat5` call on the air. Tiers 4–5 make the channel hot.
  - Context mapping:
    - dispatched → `responding`/`ack`;
    - pursuit → `pursuit_car` if the description has a vehicle, else `pursuit_foot`;
    - cleared → `all_clear`/`cooldown`/`bribe_heard`;
    - tour changes (8 a.m., 4 p.m., midnight) → `shift`.
- **Events:**
  - gameplay `radio` → Central speaks it, in the urgent register for shots, shootings, homicides and pursuits;
  - `police` dispatched → a car acknowledges; pursuit → a car calls it in; lost, investigate and cleared → narrative's lines, with `{street}`/`{avenue}` filled from `placeName`; roadblock → a car reports it;
  - idle chatter while a report is open;
  - the brownout call once per outage.
- **Officer down (`copKilled`):**
  - the band clears for it;
  - an alert of three 1.2 kHz pips (an original pattern), then Central urgent with narrative's "officer down" line;
  - then narrative's cop_killed radio sequence, with car voices for car lines;
  - three cars answering "on the way", and a surge of three sirens;
  - for 90 s the channel stays hot: urgent register and busier chatter. This is the "tone shift".
- **Measured (`render.ts --only heat_8th --content`):** Eighth Ave at W 33rd St, 9:40 p.m. The scene runs report (tier 2) → dispatched → pursuit → heat tier 4 → lost → officer down → cleared.
  - 11 transmissions; every fragment was found in the vocabulary (0 garbled, coverage 1.0); voice library 0 misses; Central's report goes out before the cars answer.
  - The scanner measures −21.2 LUFS while talking against a −15.2 LUFS street (stems tool), so it's clear without masking the world.
  - Excerpt: `shots/audio/heat_8th.ogg`.
- **Cost:** about 3,600 extra fragments (5,028 voice files in all); the voice deploy grows from 31 to 50 MB (Opus 20.7 + AAC 29.6), fetched per fragment on demand into the 6 MB decoded LRU.
  The new fragments rendered in about 110 s on a cold cache; a warm cache takes about 1 s.
- **Honest limits:**
  - Stitched eSpeak words sound clipped and robotic, more like a 1970s scanner than an actor, which partly suits the radio.
  - Descriptions need gameplay to use `audio.placeName`; until then its placeholder place names ("the lot on the East Side") still fall inside the vocabulary.
  - Real clothing and garment words come from gameplay's wardrobe data, which audio can't read at build time, so the colour and garment lists are curated. A word outside them garbles.
- **vs GTA V / VI / RDR2:**
  - GTA V's police scanner is the reference: concatenated recorded phrases (area, crime, suspect description, vehicle), with squelch and radio filtering.
  - We match the structure (concatenation, description, place, squelch, escalation) and drive it from real gameplay state.
  - We fall short on voice quality: GTA's fragments are recorded actors.
  - Plan: real voice talent or a better free TTS when the voice decision changes, and positional radios in police cars and on cops.

## Gunfire (combat backlog, 2026-11-27)
`world/gunfire.ts`; API: `audio.gunshot(at, tier)`, `audio.bulletPass(from, to)`, `audio.bulletImpact(at, material)`,
`audio.gunFoley('pump'|'dry'|'reload', at)`. All sounds self-made (AUDIO_SOURCES.md); the `combat` group is preloaded (~4 MB decoded).
- **Tiers (invented period guns):**
  - `cheap`: pocket .22/.25, thin and snappy, −5 dB;
  - `service`: .38 revolver, the reference level;
  - `magnum`: more body and sub, +2 dB;
  - `shotgun`: 12-gauge pump, longest and widest blast, +3 dB;
  - `auto`: each round of a burst.

  Each shot is an N-wave crack, a falling-band gas burst, a damped "boom", the action's click and a gas tail.
  After one balance pass, octave energy in the first 300 ms is broadband from 250 Hz to 8 kHz (within about 8 dB) with the tier's low body below that. The first bake was 15–20 dB short in the mids.
- **Travel time:** the sound starts distance / 343 m/s after the trigger, so a shot at 450 m is heard 1.3 s after its flash.
- **The canyon echo (signature):** image sources from the real facades around the shooter (the reverb's CanyonAnalyzer at 24 rays on every preset):
  - first order off both facades and the block-end walls;
  - higher orders between parallel facades (up to 4 where the canyon flutters);
  - each echo is a positional voice at its image position, delayed by its extra path and attenuated by facade coverage and order;
  - up to 8 echoes on High, 6 on Medium, 4 on Low; rapid fire keeps the strongest 3 per later round;
  - each echo's path is line-of-sight checked on its first leg (shooter to first wall) and its last leg (last reflection point to listener), so shooters indoors or round a corner don't get street echoes;
  - the FDN gets a high wet send for the long tail.
- **HDR window:** ambience and radio dip 3–8 dB by the shot's loudness at the listener, hold 0.25 s, recover over about 1 s (`mixer.hdr`), timed to the shot's arrival.
- **Engine fix found here:** voices can now start at a future time to the sample (`delay`), used for travel time and echoes.
  Chromium's HRTF panner adds about 6 ms that equal-power panning doesn't, which skewed a direct sound against its echoes.
  The latency is now measured at load (impulse through both panners, offline; 6.35 ms in Chromium), and delayed HRTF voices start that much early.
- **Checks:**
  - `npx tsx tools/audio/gun-check.ts` (timing, measured on the output): each shot is replaced by a 0.3 ms click.
    - 26/26 separable predicted arrivals were found within −0.5/+1.5 ms across 5 shots at 16–150 m.
    - In a control (the same test 7 ms off any arrival), the detector fired 2 times out of 21, so it isn't just finding peaks everywhere.
    - Constant output latency is about 7.8 ms (limiter lookahead plus panner).
  - `render.ts --only shootout_8th`: W 39th St east of 8th Ave at 11:20 p.m., all tiers at 13–450 m, a burst, whiz, impacts and foley (excerpt `shots/audio/shootout_8th.ogg`).
    - High/mobile: −15.8 LUFS, max momentary −6.2, TP −1.50 dBTP, limiter peak reduction 0.8 dB, 50/64 voices, p95 0.6 ms.
    - Home theatre: −22.8 LUFS, TP −3.6.
    - Low: −18.5 LUFS, 24/24 voices.
    - The main suite is unchanged (−16.28 / −23.05).
  - `foley-check.ts combat`: 13 families, none bad (`shots/audio/combat.ogg`).
- **vs GTA V / VI / RDR2:**
  - The references' gunfire is recorded, layered by distance, with authored city tails; RDR2 is the benchmark for echo across terrain.
  - We match the structure: travel time, distance layers via air absorption, and a per-shot ducking window.
  - Our echoes come from the actual building geometry around the shooter, and their timing is measured.
  - We fall short on the source sound: synthesised shots are cleaner and less "dirty" than recordings, and there are no per-gun mechanical layers beyond one click.
  - Plan: add a supersonic crack for magnum rounds passing the listener, and casings and shell drops.

## Street vendors (STREET_VENDORS.md, 2026-11-27)
All sounds are self-made bakes, logged in AUDIO_SOURCES.md. Group `vendors` (3.2 MB decoded on every preset: variants capped per sound, loops one variant with rate jitter) loads when the first vendor registers.
- **Sim-driven (sim fb337dc):** `bindSim` maps the sim's vendor events onto the handles:
  - vendorSpawned / vendorOpened / vendorGone, and cart positions from `vendorViews` (cooking starts once the cart is set up; pushed carts rattle);
  - vendorCall → a call (the sim times them; audio applies the 30 m range and 5 s gap);
  - vendorShout → an angry line; monteScatter → the lookout's alarmed line;
  - vendorServed / vendorAct serve → change; vendorAct right_cart → the knock-over;
  - vendorCower / vendorFled → a scared line; vendorRecovered → reopen; cartRighted (6–10 s after a tip) → a clank, then reopen.
  The test scene drives these through the mock sim's events, the same path as the real sim.
- **Sidewalk reactions (sim 66e9453, `world/crowdReactions.ts`):**
  - pedBumped: body foley by kind (a coat brush; a stumble with scuffs; a knockdown onto the pavement).
    It also plays a line from the pedestrian's own bark pool (archetype → `barks` in content/npc_archetypes), context
    `collision`, matched to the response: angry → angry; annoyed → annoyed/brisk; frightened → startled/hurt/worried.
    It falls back to any collision line. At most one bump line every 3 s, half of brushes are silent, within 25 m.
    Bumps with `byPlayer: true` (confirmed by sim 554d254: every bump today is player contact) always speak, reach 35 m and wait only 1 s.
  - pedGreets (sim 39af2cb): a line from the ped's own pool by context (greet, greet_known, antagonize, fear, complain,
    player_running). Within 20 m, at most one every 4 s (shared with bump lines). Missing contexts fall back: greet_known → greet, antagonize → complain, fear → collision.
  - Verified with content on (`render.ts --only vendor_corner --content`): 2 bump lines and 2 greetings were spoken with rendered voices, 0 misses, 9 rendered barks.
    That closes the earlier gap where bump lines had only been checked hermetically.
  - pedGotUp: cloth and scuffs. litter: a new self-made `paper.crumple` (also the newsstand's page sound).
  - monteScatter: the lookout's shout, then four sets of running feet fanning out.
  - Signal chirps: not added, since 1974 NYC had no accessible pedestrian signals (agreeing with sim's note).
- **API:** `audio.vendor(id, type, at)` returns a handle: `sale()`, `knockOver(impulse)`, `reopen()`, `move(at, speed)`,
  `react('danger'|'traffic')`, `remove()`. Wiring is ENGINE_REQUESTS "From audio: 12".
- **Per type (from content/vendors.json):**
  - hot dog: steam pot and onions on the griddle (two loops);
  - nut roaster and pretzel/knish: roaster drum;
  - coffee: steam;
  - Italian ice: hand bell;
  - newsstand: paper rustle;
  - shoeshine: bursts of rag snaps;
  - ice-cream truck: an original chime motif from the roof speaker. It is not any real truck tune.
  - Pushed carts rattle on the pavement, faster with speed.
  - A knock-over plays the crash, tray clang, rolling cans and thudding produce. The cooking loops stop, and the vendor shouts a furious or angry line.
- **Queue walla:** one shared formant-walla voice (4 talkers) sits at the busiest queue within 25 m. Customers stand on the sidewalk side of the cart.
  Its density and level follow the queue length: the sim's `vendorViews.queue`, or recent sales for handle-only vendors. It costs one voice and fades out when no queue is near.
  On the vendor_corner walk it measures −33.8 LUFS, max momentary −25.3: under the cooking (−21.5) and the street (−4.8). Low p95 is 0.8 ms (was 0.7).
  - vs GTA V / VI / RDR2: RDR2's town vendors have customers murmuring at stalls. We do the same from sim state, but the formant walla is unintelligible by design, and synthetic up close.
- **Calls:** narrative's `barks/vendor_calls.json` (commit 664cb18 on their branch), by vendor type. They go through
  `barkFrom` (now with an emotion filter) and the build-time voices, and are subtitled as overheard.
  Within 30 m only, with at most one vendor call city-wide every 5 s so corners don't become a shouting match.
- **Check:** `npx tsx tools/audio/foley-check.ts vendors` checks for no NaN, peaks in range and loop seams ≤ 4× the average sample step (measured 0.25–2.9×). It writes `shots/audio/vendors.ogg` (0.8 MB, loops played three times so any seam is audible).
  `npx tsx tools/audio/render.ts --only vendor_corner` (20 s excerpt: `shots/audio/vendor_corner.ogg`) runs the scene at W 34th and 7th Ave: six vendors, two sales, a pushed cart, and a knock-over at 41 s.
  - High: −14.3 LUFS, TP −1.50, 39/64 voices, update p95 0.8 ms.
  - Low: −15.7 LUFS, 24/24 voices, p95 0.7 ms.
  - No NaN, no leaks.
- **Mix (stems tool, 60 s walk past the carts, after one level pass):**
  - The street mix is −14.3 LUFS (max momentary −4.7).
  - The hot-dog cart's loops peak at −21.5 LUFS momentary as you pass it: audible under the avenue, as on a real corner.
  - The roaster is −26.1 (it was −34, inaudible, before the pass).
  - The cart crash and rattles peak at −15.2.
  - The full main suite still passes, with sessions unchanged: −16.28 / −23.05 LUFS, TP −1.50.
- **Fixed while testing:** the offline scenario event matcher skipped events at exact half-frame times. The knock-over at 41 s never fired. Events now land on exactly one frame.
- **vs GTA V / VI / RDR2:** the references' vendors are mostly visual set dressing with generic crowd barks; RDR2's
  camp and town vendors have recorded sizzle and chatter. We match the layering (cooking loop, signature sound,
  call, sale, crash) and tie calls to the real vendor type. We fall short on the sounds themselves: synthesised
  sizzle and steam are believable at a few metres, but the bell and coins are clean modal synthesis, cleaner than recordings.
  The eSpeak calls are clearly placeholder-tier voices.

## Backlog relayed from the oversight session (2026-11-26; not in the original brief)
Recorded as scope additions to plan for; the brief's "done means" came first.
- **Combat (Gameplay stream):** period gunfire by invented model and tier (cheap guns sound cheap),
  canyon slapback/long echo as the signature, bullet impacts by material, ricochets, whizzes, melee,
  gun-jam click. Loudness plan: gunfire gets its own category with a short-term "HDR window" that
  ducks the world bed 4–8 dB for ~1 s after a shot (sidechain like dialogue), so shots stay loud
  without pushing the integrated level; the TP limiter already holds −1.5 dBTP (torture-tested).
- **Police/heat:** dispatch radio chatter as the main heat cue (tiers up to an "officer down" set with the band's tone shift, and response-surge sirens) (needs the voice decision; radio
  filter exists), units calling positions, sirens by escalation tier, police whistles, call-box
  alarm bells, cuffs, the radio-car door, civilians pulling over.
- **Vehicles+:** overheating (hiss, steam, ping/knock, sputter), misfires (the synth already has a
  misfire model), stall, struggling starter (vapour lock, flooding, weak battery), slim-jim,
  window-smash and hot-wire foley; motorcycles; bicycle bells; fire engines.
- **Edges/boundaries:** edge soundscapes (film-shoot generators and bullhorns, utility jackhammers
  and steam, hydrant spray, block-party band, gridlock honking) and the "reel runs out" layer
  (projector clatter rising, leader beeps, then the same reel-change cut as the character switch,
  which `ui.switch` already is), driven by the engine's `edgeDistance(x, z)`.
- **Interiors:** doorway transitions and room tone by kind — **done** (`setInterior(kind, { blend, roomVolume })`, `world/roomTone.ts`).
- **More world:** subway platforms (reverb profile `subway` exists), token booth, turnstiles; pigeon
  flock wing bursts, rat skitter; TV/cinema audio from screens; pinball/arcade; cabbie
  turn-by-turn callouts; winded breathing from stamina; fire crackle; crowd panic; hydrant geysers.
- **Cutscene mixing:** timeline cues from the UI & cinematics stream (snapshot API: duck world,
  hold radio, spot effects).

- **Music cost:** one station feed renders at 7–10× realtime in headless Chromium (about 10–14 % of one
  core, CPU-only). Fine on desktop; heavy on phones, so Low should cap world radios to one feed.

## Voice bank memory (engine heap diff, oversight batch 9 gate, 2026-12-10)
Engine's heap diff showed `voiceLib.bankCache` growing 16 → 24 MB over a 7-minute soak. It was the existing 32 MB LRU filling
toward its cap, not unbounded growth, but the cap is now a **16 MB byte budget**: least-recently-used banks are evicted;
the newest bank and any bank a slice is reading are never evicted. Slices are copies, so evicted PCM is released.
- Decodes run in a 16 kHz OfflineAudioContext. The transient per 360 s bank is 23 MB of float instead of 69 MB at 48 kHz,
  and there's no separate resample render.
- **Found while measuring:** every bank load blocked the main thread for about 100 ms (marker search and float→Int16 over
  5.8 M samples), a visible hitch. That work now runs in `dialogue/bankWorker.ts`. The main thread copies 64k-sample chunks
  into recycled buffers and yields every 0.5 ms. Over a 305-load soak: 3,288 slices, 21 over 1 ms, longest 3.6 ms.
- `tools/audio/voice-cache-check.ts`, both voice sets:
  - A: resident ≤ 16 MB after each of 10 large bank loads.
  - B: an evicted line reloads sample-identical.
  - C: a pinned bank survives loads past the budget, then evicts on release.
  - D: 300 random lines, peak 13.4 / 15.5 MB, line cache ≤ 6 MB, 0 failures.
  - E (report only): bank loads in a simulated 10-minute taxi shift of 70 lines were 45 / 43 / 41 at 16 / 24 / 32 MB.
    The budget hardly matters. Reloads come from barks and dispatch being spread over many 360 s banks; possible
    follow-ups are bank-aware variant choice or banks grouped by speaker.
- `voiced: false` scripts or lines (narrative's phone calls) are not rendered (`voices.ts`). At runtime they are
  subtitle-only: shown for their reading time on the wall clock, with no voice, not even the placeholder.
  `voice-settle-check` cases 13–13c cover this.

## Kokoro level match and true peak (2026-12-10)
- Kokoro lines now carry eSpeak's per-emotion level (soft −3 dB, loud +2 dB).
  - `voice-level-check` (12 lines, dialogue stem, home theatre): eSpeak vs Kokoro mean −0.15 dB, worst −1.1 dB.
  - Before the fix: Teddy (tired) was +3.3 dB, and panicked/gruff/radio lines were −1.6 to −2.1 dB.
- After that change, `kokoro-check` measured a true peak of −0.74 dBTP on the 16 kHz cache. The limiter ran at 24 kHz, but
  the 16 kHz/16-bit conversion brought inter-sample peaks back above the limit. The pre-change check measured through
  a linear upsample, which flattens those peaks.
  - Lines are now limited again at 16 kHz against a 4× sinc true peak, with a −1.5 dBTP target (`peak16` in `voices.ts`).
  - The existing cache was backfilled through the normal build: 717 lines changed, and all 46 Kokoro banks were rebuilt.
  - Result: highest true peak −1.50 dBTP; every line within 0.71 LU of its intended level.
  - `kokoro-check` now reads each line's intended level from the `g<dB>` in its voice string.

## Horns under scene lines (user P0, oversight batch 9 gate, 2026-12-10)
Gameplay's batch 8 capture had 11 of 62 lines overlapping a horn (107 horns in 30 min around Herald Square, M1 escort).
- **Deferral.** While a scene, mission or phone line is loading, speaking or being read, plus 0.5 s after (wall clock), traffic horns at any distance are queued, not started.
  - The queue keeps the newest 3; anything older than 6 s when the line ends is dropped.
  - Held horns are released one per frame through the normal gate.
  - Scripted horns (`force`, the mission's own timing) are never held; they're counted in `hornsForcedInLine`.
- **Ambient cap.** Within 40 m, at most one horn per 20 s outside scenes. Beyond 60 m, horns use a soft variant: a short tap, 5 dB down.
- **Duck.** The street (horns, sirens, traffic) holds −12 dB under any line. It reaches −10.8 dB about 55 ms after the voice starts, inside the 150 ms asked for.
- **Release stagger** (gameplay fh6: 7 of 39 lines got a honk exactly at the line's end + 0.5 s). Held horns now go out a random 0.5–2.5 s after the hold lifts, one at a time. A held horn asked for more than 3 s before its release is dropped. horn-line-check G: no release before 0.95 s after a line ends.
- **`tools/audio/horn-line-check.ts`.** A real AudioContext, 12 lines, and 85 horn requests a minute at 10–80 m (about 40× the capture's rate).
  - Gameplay's metric on horns that sounded: 0 of 12 lines.
  - Released after lines: 27–36. Nearby horns at least 20 s apart. Duck worst 56 ms.
  - Gameplay's wrapper counts every `horn()` call, gated or not. It should count only calls that return true.
- **horn-check part A had become timing-dependent.** Its duck read anywhere from 0.3 to 15.6 dB from run to run, for two reasons:
  - An offline render doesn't wait for a line's bank, so the line started whenever the download finished. The harness now preloads `line:`/`say:` banks.
  - An ambient bark also keys the line duck, so it ducked the no-line reference too. There's a new `ambientBarks: false` render option.
  - Now it reads 15.6 / 15.5 dB, deterministically.
- **Voice bank tiers.** That investigation showed the 16 MB budget let loading-screen bark loads evict a mission's preloaded bank.
  - Scene/mission banks (`preload`, scene lines and their look-ahead) are now tier 1. Bark, dispatch and overheard banks are tier 0 and are evicted first.
  - `voice-cache-check` F: a scene bank survives 3 bark-bank loads.
  - D: between lines, resident ≤ 16 MB; while a slice is being copied, the budget plus the one bank being read.
  - The soak also caught an `evict()` crash on a key evicted earlier in the same pass. It counted as a load failure and switched the codec to AAC. Fixed.

## Fewer voice bank reloads (oversight: bank-aware variant choice, 2026-12-10)
`tools/audio/voice-reload-check.ts` measures a seeded 10-minute taxi shift through the real code paths, on both voice sets:
- 30 barks from 4 street pools (`barkFrom`, the real shuffle bags);
- a police-radio call every minute (`sayPool` + `transmit`, fragments stitched from the dispatch banks);
- the M1 offer scene.

| | eSpeak loads | Kokoro loads |
|---|---|---|
| before | 52 | 49 |
| + harvest | 38 | 39 |
| + dispatch packing | 26 | 31 |
| + 16-bit line cache | **24 (−54%)** | **26 (−47%)** |

No bark fell back to the placeholder voice, and every dispatch fragment was voiced. Memory budgets are unchanged (banks 16 MB, lines 6 MB).

**A selector alone couldn't halve reloads.** A bark pool's variants already share a bank, so reloads come from switching *between* pools, and the NPC picks the pool. One dispatch call's fragments spanned about 2 banks whichever template was chosen. What worked instead:
- **Harvest.** While a bank is loaded anyway, the line cache takes:
  - the pool's next shuffle-bag picks: 3 in this context and 1 each in idle/greet/player_running/collision/horn, for both voices of the archetype. `ShuffleBags.peek` keeps the no-repeat order intact.
  - up to 40 lines from that bank requested twice or more (dispatch fragments, numbers, sign-offs).
- **Dispatch packing.** Each register (Central/car × calm/urgent) gets its own run of banks: the call templates' own words first, then one-word fills (numbers, the phonetic alphabet), then streets. This took dispatch from 22 to 10 loads.
- **Line cache stored as 16-bit.** That's twice the capacity in the same 6 MB (~196 s of speech). Playback builds the float buffer. A 10 MB float cache measured the same 23/25, so the line cache was the limit.
- `voice-cache-check` part E (random keys) is kept for the budget comparison. It doesn't model selection.

## Audio's memory share (PERF: 662 MB JS heap on Low against a 400 MB budget, 2026-12-10)
Measured with `tools/audio/audio-memory-check.ts` and `tools/audio/audio-alloc-check.ts`: the real AudioSystem on Low, Herald Square at rush hour, 90 s of play with lines, barks and dispatch, headless Chromium on Linux.

**Audio's own data**, steady → peak:

| Owner | Steady | Peak | Notes |
|---|---|---|---|
| Asset bank (float) | 33.2 MB | 33.2 | 19.4 MB of it always resident (traffic, steps, guns) |
| Noise tables | 2.1 | 2.1 | |
| Voice banks (16-bit) | 10.9 | 21.9 | the peak is a bark slice being copied while a scene bank is resident |
| Voice line cache (16-bit) | 4.0 | 4.0 | |
| Engine grains, IRs | 0 | 0 | none on Low |
| **Total** | **50.1** | **61.1** | |

- The asset bank is over its 23 MB Low budget by design: resident families and groups wanted at the current position are never evicted.
- V8 JS heap: +6.8 MB. Audio is not a meaningful part of a 662 MB JS heap.

**Renderer allocators**, after forced GCs:

| Pool | Before | After |
|---|---|---|
| ArrayBuffer partition | +62.5 MB | +59.0 MB |
| Blink buffer partition | +27.4 | +13.4 |
| malloc | +44.3 | +9.7 |
| Worker isolates | +13.4 | +4.6 |
| V8 main heap | +8.5 | +8.7 |

**Chromium resident memory**:
- All processes: +250 MB (peak +304) → **+199 MB (peak +238)**.
- Renderer: +177 → +127 MB.
- Chrome's audio-service process is +61 MB of that. It's the output stream, and differs on iOS.

**Cuts, none audible:**
1. **No HRTF database on Low.** Low has `hrtf: 0`, but prewarm made an HRTF panner anyway and the HRTF latency was measured anyway. The database is about 46 MB of malloc and buffer partition held for the page's life. Now skipped where no HRTF voice can play.
2. **Workers retire after 15 s idle.** The bake worker and the bank-pack worker are each a V8 isolate. They come back on the next job. Worker isolates went from 13.4 to 4.6 MB.
3. **At most 3 families load at once**, so decode and bake transients don't pile up while warming a district. Warm-up went from +112 to +58 MB of renderer, together with 1 and 2. Decoding recordings straight at their kept rate was tried and reverted: it saved about 11 MB but moved the puddle recording 1.8 dB off its synthesis match (realism-check H).
4. **Sample rates stay as they are.** HF=1 shows 62 families at ≥ 32 kHz. Only 0.8 MB of them have nothing above 12 kHz (< −45 dB): guns, steps, glass, UI and paper all use the band.

## Main-thread allocation churn (PERF: modal() 30.7 MB per route under the physics step, 2026-12-16)
PERF's measure, reproduced in `tools/audio/audio-memory-check.ts` section 1b: V8's sampling heap profiler on the main isolate, objects already collected included, from before the AudioSystem exists to the end of 90 s at Herald Square on Low with the mock sim (40 cars, 120 pedestrians). Audio's share is every sample with a `/src/audio/` frame on its stack; the mock sim is excluded. `PROFILE_DETAIL=1` also splits each function's bytes by the builtin that allocated them.

**Bakes are off the main thread.** The modal() bakes PERF saw were bakes asked for before init, or while no worker existed, and those baked inline. Now every bake goes to the worker (it respawns after its idle retirement). Inline bakes fell to 0, with 249 baked in the worker.

**Why per-frame code allocated:**
- *Tiering.* At 60 updates/s, over 90 s, the per-frame functions mostly sit in Maglev, V8's mid tier, and re-optimise there after each deopt (`--trace-opt`: 54 Maglev compiles of `update` methods, few reach TurboFan). At that tier a float that crosses a call or a generic store is boxed on the heap.
- *`Math.hypot` is never inlined.* Node 22 microbench: about 80 B per call even in TurboFan, against 0 for `Math.sqrt(a*a + b*b)`.
- *Array destructuring* (`const [x, , z] = pos`) goes through the iterator protocol, which allocates below TurboFan.
- *`Array.prototype.sort`* copies into a scratch store on each call.

**Changes** (behaviour identical; checked where stated):
- `core/hyp.ts`: `hyp`/`hyp3` replace all 58 `Math.hypot` calls in audio.
- Destructuring removed from per-frame paths: the listener position in vehicles, voices, ambience, vendors and dogs; the hour curves in cityMap and grandCentral; the manhole cells; the engine map walk.
- The voice manager ranks voices with a stable insertion sort, the same order as `sort(byScore)`.
- `Rng` keeps its state in a `Uint32Array(1)`: a uint32 above 2^30 is not a small integer to V8, so every draw boxed. The sequences are identical (checked over 100k draws for 7 seeds).
- Ambience:
  - The rain weights object, the recording key strings and the `Set` are reused; the `toFixed` string is gone; the literal arrays are hoisted.
  - Tried and reverted: skipping `setTargetAtTime` when the target hasn't changed. Chrome rendered the curve differently enough to move the synthesis umbrella 0.3 dB (realism-check E: +0.8 dB against ≥ 1).
- Vehicles: the top-K engines in scratch arrays; no per-frame closure; in-place velocity and position.
- Footsteps: the top-K in scratch arrays.
- Canyon analysis reuses its side arrays and ray objects. The median uses an in-place insertion sort, so there is no copy and no closures. gunfire's save/restore deep-copies the rays now.
- Geometry at load:
  - Edges go into typed arrays sized up front, with no per-edge closures.
  - Street crossings come from an x-sorted sweep instead of all pairs, then are visited in all-pairs order. Output is bit-identical: all nine arrays and 379 intersections. It runs 3.4× faster (205 → 62 ms).
  - Foreshadow solves each corner once.

**Result** (sampled allocation, load + 90 s):

| | Audio | Page total | Notes |
|---|---|---|---|
| Before | 395 MB | 604 MB | a run with the mock sim excluded: 383 of 595 |
| After | 206 MB | 408 MB | final run, with the setParam skip reverted |

Top audio functions after the changes: ambience `events` 23.8 MB, vehicles `update` 20.9, ambience `update` 17.4, foreshadow corners 10.5 (load), voices `update` 9.3, `applyParams` 7.5, ambience `place` 7.3 (load), canyon `analyze` 7.0.

**What's left is not reachable from audio alone.** About 2/3 of what remains is boxed doubles in per-frame code at the Maglev tier. Reaching ≤ 20 MB per route needs one of two things:
- the functions reach TurboFan and stay there (in a longer session they do; the 90 s harness is short); or
- the scheduling code runs less often (ambience events and beds at 20 Hz instead of per frame). That changes event timelines, so it needs a listening pass first.

The browser's own V8 flags are not ours to set.

## The four failing checks (oversight, after eb533227, 2026-12-16)
All four failed identically at 9cc285fb, before the churn work.

- **footstep:** the chain-link climb had drifted to 11.1 dB over the loudest surface (pass 3..10). The fence and climb trims are ×0.7 (0.126 and 0.35); it now measures 8.3 dB.
- **route:** a call waits at most 0.8 s for its fragments. The cab driver's bank wasn't resident on his first call, so that call fell back to the placeholder, and was silent in the measured window. New `audio.preloadRoute(voice, passenger?)` is for the UI to call when a fare boards (ENGINE_REQUESTS 25); route-check now does what the UI would. Result: 5/5 stitched, every call audible.
- **gun:** both failures were the detector, not the timing.
  - The listener-side canyon early reflections put discrete taps 0.5–4.5 ms before two magnum echoes, inside the detector's background window. The check now renders dry (new harness option `dry`, which mutes the reverb return).
  - One service echo is scheduled 3.7 ms after another. An arrival inside the 4.5 ms background window of an earlier one is now not scored (the rule was 1.5 ms).
  - Result: 24/24 found, 0/21 false positives in the control.
- **vehicle:**
  - i6_worn, 3,500 rpm full load: the hybrid was +3.3 dB over the all-synth engine. Its recording grows with load more than the synthesis does, so `GRAIN_MIX.fk` takes that back (gain × 1 − fk·load², fk 0.7 for i6_worn only). It now measures +0.3 dB; idle +1.1, half load +0.5.
  - v8_big idle: the hybrid was steadier than the synthesis (0.44 vs 0.71 dB cycle to cycle). Re-timed grains slowed below the recording's own rate replay it in order. Each 8 pulses now get a ±25% level from their own generator, only when slowed. It now measures 0.81 dB; v8_small 0.67, i6_worn 1.17, all under the 2 dB pump limit.
- **realism E:** now 22 s measured from 4 s (was 14 s from 2 s), at the same +1.1 dB. Under a 4-core CPU burn it still reads +1.1 (−28.0 vs −29.1), so the one flaky run couldn't be reproduced.

## Grand Central: the Main Concourse and the main waiting room (interiors Phase 2 c546f410, 2026-12-10)
`src/audio/world/grandCentral.ts` runs while the interior id is the concourse or the waiting room.
- **Crowd by the terminal's day.** The walla follows the rushes:
  - crowd bed −37.1 dB at 8:30 a.m., −39.9 at noon, −36.6 at 5:40 p.m., −47.4 at 11:30 p.m.;
  - silent while the terminal is closed, 1:30–5:30 a.m. (content hours).
- **Footsteps on marble.** Heels and soles from 3–30 m all round, at a rate set by the crowd: 355 in 40 s at the evening rush, 95 late.
- **The split-flap departures board.** Cascades when it turns over, every 45–120 s (more at the rush), with single rows between. It sounds from one place high over the passage, anchored as you walk in.
- **The PA.** The chime, then an announcement through a horn-loudspeaker chain (new `pa` speaker filter) high in the vault. Never subtitled, never information.
  - The words are narrative's copy (`content/barks/pa_grand_central.json`, b7f65615 + b792e7f0): 14 lines in contexts boarding, late and night, chosen by the hour, with invented train names (the Westchester Dart, the Greenwich Clipper, the Stamford Owl).
  - Rendered in both voice sets as speaker `pa.grand_central`. Kokoro: one announcer, am_puck at −3 st and ×0.95 (cast.json). eSpeak's hash-cast voice is en-us+f4.
  - The renderer now honours a pool-level `"speaker"`.
  - grand-central-check D: announcements play rendered, none on the placeholder voice.
  - The generic lines remain only as a fallback if the pool is missing.
- **The waiting room** is 5.1 dB under the concourse at the same hour: fewer steps, a smaller crowd, papers and coats. The concourse's PA and board come through the passage, low-passed (`pa_far`).
- **Acoustics: new reverb profiles**, calibrated by measurement because the FDN's rt60 is a control value. Measured mid-band T20 (500 Hz–2 kHz, Schroeder, a marble step 10 m off):
  - `gc_concourse`: 5.9 s;
  - `gc_waiting`: 2.8 s;
  - the street outside: 0.3 s.
- **Deep interior.** While in Grand Central the street is another 14 dB down, with the exterior low-pass halved (`setExterior(amount, deep)`).
- **`tools/audio/grand-central-check.ts`** (A tails, B the day, C the waiting room) writes `shots/audio/grand_central.ogg`: the concourse at the rush, the waiting room, the concourse late.
- **Found on the way: `cutDialogue()` during loading** waited for the line's voice bank to finish, 0.76–0.85 s against a 0.8 s limit. Script and bank loads now race the cut: 0.30 s.
- **Needs from other teams:**
  - interiors: name the waiting-room cell `interior.grand_central_waiting_room`. Today it's `gc_waiting_room`, so the engine passes the concourse id there.
  - narrative: PA copy (done, b7f65615).

## Dogs on the leash (sim's dog walkers, oversight 2026-12-10)
`src/audio/world/dogs.ts` reads sim's wildlife views (species `dog`, `leashedTo` its walker).
- **Recordings:** CC0 only, each page's licence read: five barks from four dogs (`rec.dog.bark`) and a collar shaken twice (`rec.dog.tags`). Rows are in `docs/licenses/ASSETS.md`; licence-check passes. Built with the new `field-recordings.ts --build <dir> --only rec.dog`, which leaves the other families alone. 374 audio files.
- **Tags:** jingle every 0.6–1.2 s from a walking dog within 12 m.
- **Barks:** about one per dog per 90 s within 60 m, now and then a double. One bark at a time, at least 8 s apart. Each dog keeps one voice. Sim's `dogBark` replaces the guess when it's sent (requested).
- **Never indoors.** The 'dogs' group loads when the first dog is within 80 m.
- **`tools/audio/dog-check.ts`:** recordings load. A dog circling at 6 m: 57 jingles in 54 s. 1 guessed bark. The 100 m dog is ignored. Sim barks are voiced; none indoors.

## Madison Square slice interiors (interiors' gen/heroes/madison.ts, 2026-12-10)
Hero recipes keyed by the cell ids interiors uses; the engine passes them.
- **`interior.mad_telegraph`, the telegraph office at 186 Fifth.**
  - A teleprinter behind the counter, a machine rather than a typist: messages of 5–25 s at about 10 characters a second, a carriage-return thump about every 7 s of printing, and its small bell at a message's end.
  - Also: fluorescent hum, the motor's low drone, two voices, the counter bell, forms, the door.
  - Reverb `telegraph` (tall plaster room).
- **`interior.mad_toy_center`, the lobby of 200 Fifth.** Terrazzo heels that ring, both elevator banks' chimes and doors, a guard's murmur, the door. Reverb `toy_lobby` (terrazzo, marble, bronze).
- **`interior.mad_prow_cigar`, the cigar store in the Flatiron's prow.** The fan, one voice at the counter, the register, the bell on the door, magazines. Reverb `cigar_store` (a narrow wedge lined with cases and stock: dead).
- **`tools/audio/slice-rooms-check.ts`:**
  - Mid-band T30 of a key tick in the room: cigar store 0.45 s, telegraph office 1.09 s, Toy Center lobby 2.32 s.
  - Retuned after interiors gave the real rooms. A first pass at 0.12 / 0.69 / 1.85 s was drier than Sabine allows for these volumes and materials, even furnished. Targets and estimates are in `canyon.ts`.
  - The teleprinter prints 172 characters in 2 messages per minute.
  - Writes `shots/audio/madison_interiors.ogg`.
- **New offline-harness event `room:<family>`:** a one-shot in the listener's room, the way room tone plays them. Harness one-shots are otherwise treated as outdoor sources heard from inside, so they don't measure a room.

## Audio CPU: half the cost on every tier (docs/perf/x15-plans/audio.md, 2026-12-23)
**Result.** Audio threads, share of one core, live context, Herald Square at rush hour (`tools/audio/cpu-live.ts`, CPU time per thread from /proc):

| Tier | Before | After |
|---|---|---|
| High | 0.514 | 0.25 |
| High, W 29th St at 3 a.m. | 0.253 | 0.16 |
| Low | 0.365 | 0.18 |
| Medium | 0.462 | 0.23 |
| Ultra | 0.551 | 0.28 |

The target was 0.15 on High at rush hour. It isn't met.

**Correction to the plan.** The plan said muting every voice changes nothing, so the graph must be computing inaudible sound. That test was wrong: the harness's mute is a gain of 0 applied behind the voice manager, which already drops voices under -68 dB. Measured properly (`cpu-table.ts`, every processor timed), worklet output is almost never silent. The waste was in sub-chains at level 0, in the DSP itself, and in per-block overhead.

**What changed:**
1. **Sub-chains at level 0 leave the graph** (0.476 -> 0.391 on the render thread, 10 s offline). An AI car's cabin and wet-spray paths, a parked car's road noise, a subway grating with no train. `core/perf.ts` Branch: unhooked after 1 s at 0. Switch: `audio.setCulling(false)`. Output is identical.
2. **DSP.** Engines, traffic, early reflections, reverb, duckers and limiter are the same sound, computed cheaper. Null test against the old code: engines -134 dB, reverb -106 dB, early reflections -182 dB, duckers and limiter bit-exact. Two things draw their random numbers in a new order and match statistically (12 seeds): the crowd (2.9x cheaper, voices synthesised at half rate) and the traffic bed (3x cheaper).
3. **512-sample render blocks** where the browser has `renderSizeHint` (128 elsewhere). Base latency 10.0 -> 11.6 ms. Switch: `new AudioSystem({ renderSize: 128 })` or the preset's `renderSize`.
4. **Filters update once per block**, not per sample.

**No audible change** (`perf-ab.ts`, old checkout against new; clips in shots/audio/perf_ab/): four scenes within 0.45 LU, bands within 0.7 dB from 63 Hz to 8 kHz over 40-60 s, except 14 kHz where a crowd is present (-0.6 to -1.2 dB). No new clicks.

**What's left** is sound that is really playing: about 0.0025 of a core per voice in native nodes, 0.1 in DSP. Reaching 0.15 means fewer voices or engines on High, which is audible, so it isn't done.

**Found on the way:**
- Each car's recorded engine layer now starts at its own point in the firing cycle. Started together with the synthesis, a whole class sat up to 3 dB loud or quiet.
- Lift-off pops no longer depend on the frame rate.
- `preloadRoute` also loads the street names.

## Frozen screen: audio fades out and comes back (user report, 2026-12-23)
- **Cause.** The audio thread keeps playing while the game's thread is stuck, with every engine, horn and bed held at its last value: a full-level drone for as long as the freeze lasts (the check's control, -13.7 dBFS).
- **Fix.** The last node (the limiter) watches a heartbeat from the game's audio update. After 1 s without one it fades to silence over 0.4 s, and back over 0.3 s when updates return. Switch: `audio.setStallGuard(false)`.
- **Suspends** (menus, hidden tab) now fade 15 ms out and 30 ms in instead of cutting.
- **`tools/audio/stall-check.ts`**, main thread blocked for real: 1 s, untouched; 5 s and 30 s, silent (-120 dBFS) from 1.7 s in and back at level; 50 suspend/resume cycles, no click above the scene's own.
- **Limits.** A story line playing when a freeze starts runs on unheard and isn't repeated. What froze the screen is the engine's to find.

## Voices for the story (narrative fc5e99247, 2026-12-23)
- **Coverage.** `npx tsx tools/audio/voices.ts --list` prints every spoken line in the content that has no render, by script. Of 7,331 lines, 125 had none and none of those were in missions 1-9; 4 were new dialogue lines. The other 121 sat where the renderer didn't look: blocked-street barks (78), landlords (24), street-event shouts (19). All are rendered now. The deploy build renders the eSpeak set itself from the content, so a new line needs no hand-off.
- **Delivery.** About 200 of narrative's finer emotions (steady, shaken, breathless, pleading...) weren't in the table and came out neutral. Each now takes the closest delivery (`EMO_LIKE`); 1,254 lines re-rendered.
- **Whisper** is a real one: the speaker's own render with the voiced excitation replaced by breath noise (linear prediction per 25 ms frame). 0% voiced frames against 79% for the same speaker's normal line. In both voice sets.
- **Subtitle-only by narrative's choice:** the seven `call_*` phone scripts (29 lines).

**Update, narrative 12e1a61a2.** 8,241 lines, all voiced in eSpeak. Now covered: `content/fails.json` (311) and `barks.shops` (225, spoken by `npc.occupant.<role>`; a role with nothing to say falls back to the service or passer-by pool).
- **Stage directions are no longer spoken.** 29 lines began with "(Teddy)", "(Payphone)" and so on, and the renders said it aloud. "(Teddy)" in a shared pool now picks his voice; "(Payphone)" and "(Radio)" put the line on that filter.
- **Written silences:** a second before Delphine's "No." (M32) and after "That's not the gun, kid." (M07).
- **Kokoro:** narrative's 27 pronunciations are in `lexicon_names.json`; adding a word re-renders only the lines that say it. `pace.json` has their speeds by emotion.
- **Files:** part-full voice banks are shared, to stay under 400 audio files with both sets.

## Story sounds (2026-12-23)
`tools/audio/story-sounds-check.ts`; listen: shots/audio/story_sounds.ogg (+ key).
- **Foot chase** (`world/chase.ts`): the player's breath after about 4 s of running, in and out, deeper to 15 s, got back over 6 s; never over a scene line. Tackles from gameplay's `tackle` event: two bodies on the pavement, or a sprawl and a skid.
- **Cameras:** `audio.camera('slr' | 'instant', at)`. The instant camera already plays on gameplay's evidence photo. Rita's needs a call (ENGINE_REQUESTS 26).
- **Penn Station, 1974:** its own low hall (T30 1.4 s), crowd by Penn's hours (6 dB down at 3 a.m., never closed), the board, tube hum, trains under the floor. No announcer: Grand Central's copy names Grand Central's trains. Narrative would write `barks/pa_penn_station.json`.
- **Grand Central lower level:** T30 1.9 s, crowd and steps, the PA through the ramps. Interiors has built only its landing, so the id isn't live yet.
- **The whispering arches:** T30 1.1 s, nearly empty. A line from more than 4 m away runs along the tile and arrives in front of your face, thin and bright: 22 dB louder than the same line 9 m off in the lower level. Someone beside you sounds normal. The room isn't built yet: retune when it is.

## Voices: who sounds like whom (23 December)

Oversight noticed that Hollis and Teddy shared a Kokoro voice. Checking every pair turned up three faults; the first two
were in the default eSpeak set as well.

1. **The 14 side-quest characters had lost their pronouns and ages.** Their file moved to `cast/side.json` and
   `voices.ts` still read the old path. In eSpeak, Lou Ferraro, Ezekiel Barber and Walter Feeney had women's voices.
   It now reads every file in `cast/`.
2. **Eight more had pronouns only deep in their entry** (Tina Mercado, Ray Bauer, Vic Prentiss, Marcus Teague, Gordon
   Whitlock, Maureen Kehoe, the bondsman, Ida Lorne). They got a neutral voice in eSpeak (Whitlock a woman's, Ida a
   man's) and in Kokoro **a different voice on every line**. They are now listed in `tools/audio/casting.json`
   `pronouns` with the words in the content that say so; none is taken from a name. Narrative confirmed all eight
   and gave Dr. Osei's (288167365), which the content had nowhere; their cast check now requires the field.
3. **Pairs sharing a base voice in a scene:** 16 in Kokoro (Nick and Teddy, two leads, in 5 scenes; Tina and Delphine
   in 12), 7 in eSpeak. Now 0 in both.

Hollis is `am_onyx`, the deepest stock voice (89 Hz median on two of his lines, against 125 for Teddy's `am_michael`).
Onyx has a lower quality grade from the model's authors than the voices used elsewhere, so it is kept to three men. The
pitch is measured; how he sounds has not been judged by anyone's ear.

`npx tsx tools/audio/voices.ts [--engine kokoro] --cast` prints every character's voice, unknown pronouns and shared
pairs, and exits 1 if two people in a scene share a voice.

## Rain and wet streets follow the game's one weather state (23 December)

Weather asked whether the sound follows the shared `rain` and `wet` (`followWeather`, claude/weather-74). Measured by
`weather-check` part I through that same call, each sound alone, home theatre profile:

| Sound | Result |
|---|---|
| Rain on the street | silent at 0; -47.7 / -37.9 / -35.6 dB at rain 0.2 / 0.7 / 1; rain gone within 1.5 s of stopping, a few last drips for ~10 s |
| Car roof, from the driver's seat | silent at 0; -30.9 / -20.9 dB at 0.2 / 0.7 |
| Tyres (3-6 kHz, 12 m/s) | same with and without rain at wet 0.9; +6 dB over dry, +2 dB at wet 0.4 |
| Drips | with `wet`: full near 1, gone at 0.75 |
| Under an awning | canvas overhead about 1 dB under the street rain, which drops 3.6 dB |

Three things were wrong and are fixed:

- **Drips after rain were almost never heard.** The wait for the first one was drawn while their level was still near
  zero, which put it minutes away. They also ran on their own two-minute timer instead of the street's wetness.
- **Wet tyres were only 2.8 dB over dry.** The spray is 5 dB louder now. That level is a judgement, not a measurement of
  a real car, and nobody has listened to it.
- **Being under an awning made no difference.** The canvas sound only counted awnings nearby. New:
  `audio.setCover(amount, 'canvas' | 'solid')`. The game doesn't call it yet (engine request 28), so in play this is
  still silent.

## Engines: the firing note no longer cancels (23 December)

The random start phase added earlier the same day (to stop a whole class being loud or quiet together) had its own
fault: the recorded and synthesised layers could cancel at the firing note. Two identical small V8s differed by 11 dB
there. The synthesis now has a dip at that note which follows the rpm, so the recording carries it alone.

- Firing note across six cars of a class at 2,000 rpm: 0.5 to 3 dB apart (now a test, limit 5).
- Car-to-car loudness at full load: 0.4 to 1.5 dB (5.8 dB before for the worn six).
- The small V8 was re-matched; all classes are within 2 dB of the all-synthesis engine.
- `shots/audio/engine_ab.ogg` and `vehicles.ogg` are re-rendered with it. The engine clips in the ear pack are older.

The Kokoro set is complete: 8,241 lines in 53 banks, none missing, 398 audio files with both sets. It stays off.
`shots/audio/voice_compare/names_kokoro.mp3` (+ `.txt`) has the lexicon's names, each in a real game line; 25 of the 27
are spoken somewhere. Nobody has checked them by ear.

## Kokoro names, checked without ears (23 December)

Each lexicon word's pronunciation was compared with CMUdict (English names) and eSpeak's own Spanish, Greek, Korean,
Hungarian, French, Italian and German voices. Then a speech-to-phoneme model (wav2vec2-lv-60-espeak-cv-ft, Apache-2.0,
run locally, never shipped) wrote down what it heard in up to four game lines per word. It reports sounds, not stress,
so stress was only checked on paper. 20 of the 25 spoken words came out as intended. The other five, decided from the
references (24 December):

| Word | Decision |
|---|---|
| Baek | kept: lands between "beck" and "back", and both are used by Korean-Americans |
| kye | respelled with a soft g (Korean 계): heard as one syllable in 5 of 6 test lines, "kee-ay" before in about half |
| Ahora | respelled: all three syllables are heard now |
| Kallis | kept, KAL-iss: the Greek name is Κάλλης, stressed on the first syllable |
| Kehoe | kept, KEE-oh: the usual Irish-American form (CMUdict has KEH-hoh) |

## Steam, wet streets and people (23 December)

Measured by `weather-check` part J, home theatre profile, each sound alone.

- **Steam vents:** `audio.setSteamVents(STEAM_VENTS, steamAmount)` puts the hiss and a low rumble at weather's vents and
  drops the ones audio had placed itself. Against the 3 a.m. side street, in the hiss's own band (2-5 kHz): a manhole is
  12.5 dB over at 2 m, 2.6 dB over at 8 m, 9 dB under at 12 m and off at 18 m. A stack is about 5 dB louder and adds a
  low pipe note. Rain makes them 4 dB stronger.
- **Footsteps:** a film of water under every sole outdoors, growing with `wet` (+2.3 dB at 2-6 kHz half wet, +4.8 dB
  soaked), on top of the puddle splashes there already.
- **Heavy rain hushes the traffic:** the distant roar and traffic beds drop 3 dB in a downpour and nothing up to steady
  rain. Cars close by are unchanged.
- **After the rain:** downspouts and drains already ran on; a nearby drain now gurgles too (14 times in 50 s at a corner).
- **Umbrellas:** opening and closing. The player's plays with `setUmbrella`; the crowd's is `audio.umbrella(open, at)`.

## A voice clip that is missing or late (23 December)

`scene-fallback-check` plays a whole mission scene (`m02_notice`, 7 lines, 37 s) with its voices missing, stalled or late.

| | Before | Now |
|---|---|---|
| Clip missing | subtitles up to 1.2 s short, scene 2.6 s shorter | same timing as normal |
| Download never answers | 2 s wait before every line, scene 11.3 s longer | one 2 s wait, 2.6 s longer |
| Voices arrive 7 s in | first subtitle short | real voices from the second line on |

A line without its clip is a subtitle alone: the synthetic mumble that stood in for it is gone everywhere (scenes, barks,
overheard talk, the PA), because beside real voices it sounded like a fault. Also fixed: when the first audio
format timed out, the second format's download was forgotten and started again.

## Horns, compared with real ones (24 December)

Five CC0 recordings from the USC sound library (Freesound, craigsmith; used to measure, not shipped): 438609 "1941 Buick
Horn", 438616 "Car Horn Beeps", 438617 "Assorted Car Horns", 675207 "Impatient car horns", 675263 "Car drive by with
horn". Only the Buick is dated; the rest are American studio-library horns of unknown year.

| | Recordings | Ours before | Ours now |
|---|---|---|---|
| Single notes | 278, 378 Hz | 300, 380, 470, 760 | 278, 378, 440 |
| Pairs | 334+405, 344+419 | 294+370, 415+520, 523+659 | 292+346, 340+412, 366+446, 405+492 |
| Triple | 292+346+453 | none | 292+346+453 (police) |
| Time to speak | 15 to 65 ms | 8 to 10 ms | 12 to 28 ms |
| Tone | the peak differs: 1.2 kHz, 2 kHz, or the note itself | the note itself | same three kinds |

The two horns of a pair are now two sources; they used to share one distortion stage, which added a growl of difference
tones that no real pair makes. Each is 1 to 4 dB quieter than it was at 10 m. Trucks and buses are unchanged. The match is
by measurement; nobody has listened.

## The mix at 23rd and Fifth, four times of day (24 December)

`mix-check`: one minute each, standing at the Flatiron's prow, home theatre profile, three scene lines per minute. The
traffic and walkers are the test's stand-ins, not the game's sim. Clip: `shots/audio/mix_23rd.ogg` (12 s of each).

| | Noon | Rush hour | 9:50 p.m., rain | 3 a.m. |
|---|---|---|---|---|
| Loudness without the lines (LUFS) | -24.0 | -23.8 | -26.2 | -33.6 |
| With them | -21.4 | -21.3 | -22.6 | -23.1 |
| True peak (dBTP) | -1.5 | -1.5 | -1.5 | -1.7 |
| Speech index, worst line (0.45 is fair, pass 0.6) | 0.94 | 0.91 | 0.96 | 1.00 |
| Most it repeats itself (pass 0.15) | 0.05 | 0.05 | 0.05 | 0.04 |

- **Loops, found and fixed.** The city roar and wind ran on 2.5 s noise loops and the recorded beds on 5 to 9 s ones; at
  3 a.m. the street matched itself 0.40 to 0.49. These beds now play random, crossfaded pieces of the same buffers
  (`Drift` in `synth/live.ts`): no more memory, about 0.006 of a core more on the 3 a.m. street.
- **Sounds with nothing to make them, removed.** A jackhammer, hand carts, dock bangs, a garbage compactor and chess
  players were drawn at random points round the listener. Now a tailgate bangs only at a delivery in progress, a cart
  rattles only when the sim's driver has a hand truck (he carries a box today, so never yet), the compactor runs on a
  standing garbage truck, and the jackhammer and chess are gone. Park talk needs people on the benches.
- **Still heard without being seen**, as in any city: far sirens (600 m), planes, a freight train, ship horns, thunder,
  church bells, and birds, whose calls aren't tied to a visible bird.

## Rooms sound like who is in them (24 December)

M1 to M4 play in the Corwin's lobby and 11th floor and in Feld's loft; the bar, the cafeteria and the lunch counter come at
M6 to M12. Registers, bells, phones and footsteps used to play at a random point round the player every time. Now, in the
furnished rooms, they come from the sim's occupants: talk is as thick as the people there, sewing machines run only with
staff at them, a till or a typewriter sounds where a member of staff is, footsteps where someone walks. What belongs to the
building (radiator, elevator) keeps one place. New recipes for the cops' bar, the cafeteria and Carmen's kitchen.

`rooms-check` part E, June, home theatre, LUFS; clip `shots/audio/story_rooms.ogg` (8 s of each with a line):

| Room | Empty | With its people | Speech index (pass 0.6) |
|---|---|---|---|
| Corwin lobby | -38.0 | -36.2 (8) | 1.00 |
| Feld's loft | -41.0 | -34.8 (10) | 0.99 |
| Arden bar | -44.0 | -32.1 (16) | 1.00 |
| Cops' bar | -43.9 | -30.0 (18) | 0.95 |
| Cafeteria | -40.0 | -33.0 (28) | 1.00 |
| Lunch counter | -33.6 | -31.7 (17) | 0.99 |

Nobody there means no talk, till, typing or steps. The people here are the test's; in the game they are the sim's, and this
has not been heard there. Small shops, where the sim doesn't say who is in, keep their sounds at fixed places. Fans and
machines no longer loop either.

## Cars: crashes, damage, tyres and starting (24 December)

The vehicles stream already reported all of this; audio used three of its events. New: `vehicles/carEvents.ts`, tested by
`crash-check`, clip `shots/audio/crashes.ogg` (the car 6 m off, home theatre).

- **Crashes follow the speed lost** and what was hit. A 1 m/s tap is a bumper's knock at -42 dB; at 16 m/s it is mostly
  folding metal with pieces landing after, about -18 dB. A wall adds masonry and grit.
- **New sounds from events that were silent:** glass shattering and cracking, lamps, tyre bursts, parts coming off, scrapes,
  a smashed window, door locks, the starter, a stall. A flat tyre slaps once a turn of the wheel.
- **Fixed: every skid had one strength.** Audio looked for a field the event doesn't have; now it adds up the wheels' slip
  (13 dB from a slight slide to four locked wheels).
- **Fixed: an engine that was off kept chugging.** The synthesis never went below half its idle speed.

Not done: tyre noise by road surface. The game doesn't tell audio what is under the wheels (engine request 30).

## Fights and broken street furniture (24 December)

Gameplay reported every punch, block, grab, slam, fall and broken bottle, and audio played none of them. New:
`world/fights.ts`, tested by `fights-check`, clip `shots/audio/fights.ogg` (2 m in front of the camera, home theatre).

- A punch is mostly a thud under cloth: -37 dB to the body, -30 for a heavy, -45 blocked. Heads are harder and shorter.
  The swing's air is 15 dB under the blow and arrives with it.
- Bats, pipes, bottles and knives each sound unlike a fist; a body into a wall, a car, wood or glass sounds like it.
- Broken street furniture (shop windows, phone booths, meters, trash cans, newsstands, mailboxes) is heard, and a broken
  hydrant's jet starts and stops with gameplay's `geyser`.
- No voices: grunts are left to gameplay's barks. Nobody has listened to it yet.

## Echo, floors and doors (24 December)

- **Echo by street width** (`echo-check`, six places): the first echo arrives within 5 ms of what the nearer wall's
  distance says, a street rings 0.9 to 1.5 s, and Bryant Park echoes 20 dB less. Fixed: the build-up ignored width. With
  the same 20 m buildings, streets 12, 18, 30 and 45 m wide now go -9, -12, -17 and -21 dB. A tall avenue still echoes
  about as much as a low side street, because its buildings are taller.
- **Fixed: the player's steps were concrete everywhere.** The game reports 'concrete' for every floor (main.ts
  `setGround`), and audio believed it: on grass, on the road, over subway gratings and in every room. Audio now looks the
  surface up. The furnished rooms use the floor they are built with; carpet and linoleum are new; tile is no longer
  quieter than wood.
- **Doors:** opening, shutting and locked, in wood, plate glass, steel and a car's, with old hinges or a shop bell
  (`audio.door()`). No door makes a sound in the game yet: it needs the call (engine request 31).

`doors-floors-check` covers the rooms of M1 to M12; clip `shots/audio/doors_floors.ogg`.

Narrative's 190 street lines are in both voice sets: 8,427 lines each, none missing. Banks now hold up to 380 s.

## Known issues / next
- Steam vents, crowd umbrellas and awning cover wait for a call from the game (engine requests 28 and 29).
- eSpeak speech is intelligible but robotic; music is credible as period radio filler, not as hits. Both are swappable behind the same APIs.
- Re-run `npm run audio:voices` whenever narrative text changes (needs `apt-get install espeak-ng`).
- Real-device checklist not yet run (iOS unlock, interruptions, silent switch, Bluetooth).
- Mock sim drives traffic/peds; re-measure once the sim and vehicles streams merge.
