# Madison Square at dusk and night: the audio slice

Oversight's item 3, from 10 December 2026. The clips are rendered by `npx tsx tools/audio/madison-slice.ts` and written to:

- `shots/audio/madison_ab.ogg` (2 min 13 s)
- `shots/audio/madison_ab_key.txt` (timings)

Radio is off throughout: it stays paused.

## What you're hearing

There are four spots. Each is played twice, 16 s per take: **A** is the system before this slice, **B** is with it.

1. **The Flatiron's prow at dusk.** Friday 21 June 1974, 8:25 p.m.
2. **The middle of Madison Square Park at dusk.**
3. **The prow at 1:40 a.m.** Saturday.
4. **The park at 1:40 a.m.**

At the prow, a BMT Broadway local is sent toward the 23rd Street station at the start of the take.
- **On B**, it brakes into the station under your feet about 14 s in. You hear it through the sidewalk gratings: rumble, air push, then a squeal for the last few metres per second, then the dwell hum.
- **On A**, the same train runs straight through, because the system had no station stops.

The listener is the world origin: the Flatiron's north tip at Fifth Avenue, Broadway and 23rd Street (`src/shared/geo.ts`).

## How the street is built here

Most of what makes this corner sound like itself comes from systems that work everywhere. At the prow they measure as follows.

**Street canyon (`acoustics/canyon.ts`).**
- Rays from the listener against the real building footprints give:
  - the two facades, one early-reflection tap each, at 2d/c;
  - end walls;
  - between close parallel facades, the flutter taps that make a narrow street slap.
- The late reverb is a Sabine estimate over the canyon segment. Open sky and open ends count as fully absorbing area.
- At the prow the canyon reads "avenue", 149 m wide:
  - the park side is open (no facade within 150 m);
  - the nearest facade is 69 m off, at about 42 m high.
- So you get one late, weak reflection, an end-wall tap from up Fifth, and a short, thin tail: the open square.
- No impulse responses: the reflections are computed from the city geometry. They're not convolved from recordings, and there's no CC0 IR in the chain.

**Air absorption (`config.ts` `airCutoff`).** Each source is low-passed by distance: about 20 kHz × e^(−d/250 m), roughly 6 kHz at 300 m. Traffic up Fifth and Broadway dulls as it recedes.

**Occlusion.** Sources behind buildings are low-passed and attenuated by the acoustic geometry, with diffraction around corners. This slice didn't measure that at this spot.

**Park side vs avenue side.** Walking north from the prow into the park:
- the park weight rises from 0.2 to 0.8 over the first 55 m (measured);
- the leaves bed comes up toward the trees (0.13 → 0.53);
- birds take over: sparrows and grackles at dusk.

At 1:40 a.m., the night hum of transformers and signs sits at 0.47, against 0.13 at dusk.

**1974 sources already in place.** Sidewalk subway gratings over the real 1974 lines: the BMT Broadway line is right under the prow, the IRT Lexington under Park Avenue South. There are also utility steam vents, window AC units, neon buzz and signal relays.

## What this slice adds (the B side)

- **The Flatiron corner wind.** One knob, `FLATIRON_WIND = { strength, radius }` in `src/audio/world/ambience.ts` (strength 1 is what the clip plays; 0 turns it off). Within 70 m of the prow, the canyon gust model gets:
  - faster, deeper gusts (σ +0.55, τ 4 → 2.5 s, mean ×1.6);
  - the corner whistle at lower speeds;
  - +0.25 on the wind bed;
  - a buffeting layer: pink noise under 140 Hz, gated by the gust.

  That's the downdraft the building was famous for ("23 skidoo"). Measured at the prow: +0.7 dB overall at dusk and +1.1 dB at night, +1.4 dB below 150 Hz. The buffeting was halved after the first pass, because buffeting is mostly a microphone effect that ears hear far less of.
- **Subway station stops on every line in the map.** 1974 stations:
  - IND Eighth Ave: 23rd, 34th and 42nd;
  - IRT Seventh Ave: 23rd, 28th and 34th;
  - IND Sixth Ave: 23rd, 34th and 42nd;
  - BMT Broadway: 23rd, 28th and 34th;
  - IRT Lexington: 23rd, 28th and 33rd.

  Expresses run through the local stops. A train brakes at 1.1 m/s² and squeals below 7 m/s. It dwells 15–25 s (the gratings hear compressor and motor-generator hum), then pulls away at 0.9 m/s². This is citywide: anywhere near a station, the gratings now carry arrivals and departures, not only pass-bys.
- **Summer-evening benches.**
  - Before, the park's daytime talk bed went to zero at 8:30 p.m.: an empty park on a June Friday.
  - Now benches stay taken after the chess players go, thinning with the dark (0.55 at 8:30, 0.15 at 10, gone by 11:30). In winter the dark brings the tail forward.
  - At dusk in the middle of the park, the bench bed reads 0.16 (was 0.01). At 1:40 a.m. it's 0, as before.
- **Con Ed steam.** One manhole in 23rd Street off the prow, one on Fifth at 25th Street.

## Following the sim (sim 4cf290e6)

When the game's sim is bound, audio follows its slice events, so sound and sight agree. `tools/audio/sim-sync-check.ts` checks all three.
- **`windGust` {x, z, strength, seconds}** (the walkers brace for those seconds):
  - The audio gust's front jumps to strength at once (reaches 1.8 in 0.2 s), holds with less flutter for the event's seconds, then eases back.
  - Once sim sends gusts, the corner's own random surges step back to 30%, so gusts aren't doubled (between gusts the level averages 1.25).
- **`trainArriving` {line, name, dir}:**
  - A local pulls into that station in that direction (BMT Broadway uptown at 23rd St stops 10.8 s later, northbound), so its brakes and dwell are heard before sim's riders surface 20–40 s later.
  - On lines sim runs, audio's own random trains are expresses running through, at about two in five of the headway.
- **`benchSit` / `benchLeave`:** bench talk comes from the nearest occupied bench, scaled by how many sitters are within 30 m. That replaces the clock curve once sim reports benches.
- **Dog walkers** (wildlife `dog`, `leashedTo`) aren't voiced yet. There's no bark or tag-jingle sound in the bank, and that's a follow-up.

## Per-segment levels

Home theatre, High, dB relative to full scale:

| Segment | A all | B all | A <150 Hz | B <150 Hz | A >2 kHz | B >2 kHz |
|---|---|---|---|---|---|---|
| Prow, dusk | −28.6 | −27.9 | −34.3 | −32.9 | −42.2 | −41.9 |
| Park, dusk | −33.4 | −33.3 | −36.9 | −36.9 | −48.5 | −48.2 |
| Prow, 1:40 a.m. | −30.7 | −29.6 | −34.5 | −33.0 | −49.9 | −48.1 |
| Park, 1:40 a.m. | −35.1 | −35.1 | −39.1 | −39.1 | −52.2 | −52.2 |

The park at 1:40 a.m. is identical on both sides, by design: nothing in the slice applies there at that hour.

## Limits, honestly

- **All of this is synthesis plus the CC0 field-recording layer** already in the mix (`docs/licenses/ASSETS.md`). No new recordings.
- **The corner wind is a model.** It's a hotspot with tuned statistics, not a simulation of flow around the building. Its numbers are judgement, not measurement.
- **Station positions** are the platform centres nearest each street's centreline in our map. They're not surveyed, and trains don't open doors, because 1974 cars had no chimes.
- **Not yet listened to on real headphones by a person.** The numbers above say what changed, not whether it sounds right. That needs the user's ear.
