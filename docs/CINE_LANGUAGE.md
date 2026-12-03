# Cutscene camera language

Owner: UI & cinematics. Applies to every layout in `content/cutscenes/layout/`, and is enforced by `tools/ui/cineLint.ts` (a test runs it).

**References** (behaviour only, nothing copied): RDR2's cutscene pacing and GTA V's in-engine transitions.
- **RDR2:** long holds, few cuts, people allowed to finish a thought on screen.
- **GTA V:** the gameplay camera flies into the first set-up and back out of the last, with no black frame either way.

Our period source is 1970s New York street cinema shot on 35 mm. It means long lenses on real streets, zooms rather than dollies, handheld only when something is wrong, and available light.

## 1. The frame
- **Aspect 2.39:1.** The letterbox animates in over the first 0.6 s and out over the last 0.6 s, as part of the blend.
  - The setting "Cutscene letterbox: off" shows the full 16:9 frame. Compose for 2.39 and protect 16:9: nothing important sits in the bands.
- **Lenses:** 35 mm-film focal lengths only. Each shot type has a home range, checked by the linter:

| Type | Lens | Use |
|---|---|---|
| establishing / wide | 24–35 mm | Where we are, who is there, and the light. Hold ≥ 4 s. |
| medium / two-shot | 35–50 mm | Two people in one frame, the relationship. |
| over-the-shoulder | 50–65 mm | The listener's shoulder in the near third; the speaker's eyes on the far third line. |
| close | 75–100 mm | One face. Use these sparingly: one per scene beat, not one per line. |
| insert | 85–135 mm | Hands, money, a photograph. The object, not the face. |
| choice hold | 50–85 mm | The face that decides, with room on the frame-left for the choice list (it sits there). |

- **Height:** eye level (1.55–1.70 m) by default.
  - High angles are for the city, not for people.
  - Low angles are for one moment of power per scene at most.
- **Dutch roll:** none, unless the scene's notes ask for it.

## 2. Continuity
- **The 180° line.** For each pair of actors sharing a scene, the camera stays on one side of the line between them. The linter computes the side per shot and flags a cross.
  - A deliberate cross needs a neutral shot between, on the line or in a wide with movement, or `"cross": true` on the shot with a note.
- **Eye-lines match across a cut:** the speaker looks frame-left, then the reverse looks frame-right. That follows from the 180° line when the look track targets the other actor.
- **Thirds:** a single sits on a third line, looking across the frame (lead room), never centred, except on an insert or a choice hold.
- **Cut on action or on a line ending.** Never cut in the middle of a word.
  - Cuts land 4–8 frames after a line ends (the reaction), or on a gesture key in a performance track.
- **Shot length** (RDR2 pacing):
  - singles last at least 2.5 s;
  - wides and establishing shots at least 4 s;
  - nothing over 14 s without camera movement.
  - The linter flags anything shorter, and a run of three or more cuts under 3 s.

## 3. Movement
- **Static by default.**
  - Pushes are slow: at most 0.4 m/s on a 50 mm, eased.
  - Zooms are the period move: lens changes of at most 1.6× over the shot.
  - Cranes only on establishing and closing shots.
- **Handheld** (the `handheld` amount) only when the scene's notes call for unease, with a cap of 0.4.

## 4. In and out of gameplay (GTA V's lesson)
- **In:** the first shot starts `fromGameplay`. The camera blends from the gameplay orbit pose into the first set-up over 0.8–1.4 s, with no cut and no black.
  - A scene may open on a cut only when it changes place or time, and then on a title or lower-third card.
- **Out:** the last shot ends `toGameplay`. The camera lands behind the player at the orbit's distance and height, facing where the player will walk.
  - The gameplay camera takes over with no pop: it is the same pose.
  - The cast hands off in place (`after`).
- **Skip:** hold for 1 s (keyboard Enter/Space, pad A/✕, or the touch button). The hint shows in the lower band with an amber hairline that fills. Skipping still fires every remaining cue, so state ends up the same as watching.
- **Pause:** in the hub's style.

## 5. Type in the frame (DESIGN_A)
- **Subtitles:** always available. Text face 600, at most two lines, centred over the lower band; the speaker in amber caps (Heros Cn) before the line. A plate only if the setting asks for one.
- **Cards** use the mission-band grammar:
  - `mission`: an amber label (MISSION 1), the title in Franklin, a caps line (FRIDAY, JUNE 21, 1974 · BROADWAY & 31ST).
  - `lower`: a place or time stamp with an amber tick.
  - The opening shows the constructed wordmark, not set type.
- Cards enter on a mask wipe and never sit over a face. They stay at least 7 vw from the left edge, inside the bands.

## 6. Faces (with characters)
- Every speaking line gets lips: `"lips": "auto"` reads the line's lip-sync file. Characters generates estimates from text until there is audio.
- Every close and choice hold gets a look target (the other actor or a point) and at least one expression key.
- Blinks always run.

## Film pipeline (RENDER_TARGET_GTA6 film row: engine + UI)
The engine's post stack is the 1974 film look (bloom, halation, the grade by time of day, vignette, grain). Under a cutscene, cinematics drives it through `host.post.set()` every frame and `reset()` at the end:
- **Lens:** `focalMm` and `fStop` from the camera key, with a physical circle of confusion around `dofFocusM` (the key's focus distance, or the subject's). Closes at f/2.8 fall off fast; wides at f/4–5.6 hold the street. Racks are focus keys, not cuts.
- **Exposure:** `exposureEV` biases the engine's metered exposure per scene or shot. Interiors at night sit at −0.5 to −0.7 EV so one lamp reads as one lamp. Never ride exposure inside a shot.
- **Bloom, vignette, flare, halation:** multipliers on the time-of-day defaults. Flares only where a practical or the sun is in frame.
- **Grade:** `auto` (time of day) or a source look: `dawn`, `day`, `dusk`, `night`, `tungsten` (lamps), `fluorescent` (shops, the concourse), `neon`.
- **Scene film** sits in the layout (`film`), and a shot's own `film` overrides it.

Per scene: m10 dawn −0.3 EV · m17 day, the window gold (bloom 1.2, flare 0.4) · m21/m22 tungsten −0.7/−0.5 EV, heavier vignette · m30 day · m31 fluorescent · m32 dusk (bloom 1.3, flare 0.6, halation 0.8).

vs GTA VI: their presentation pass (exposure, bloom, flares, DoF, vignette) runs in gameplay too; ours runs the same controls but lets cutscenes own them shot by shot, which is how RDR2 grades its interiors against its exteriors.
