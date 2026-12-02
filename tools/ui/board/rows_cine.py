# Cinematics board: cutscene frames from the real game (tools/ui/cineShots.ts -> shots/cine/<id>/<frame>_desktop.png), the
# title and loading screens, combat feedback, the after-the-fact screens and the touch teaching layer (lab shots).
# Rows: (shot path, group, title, note, vs GTA V / VI / RDR2 note).
TITLE = 'Cinematics, M1 · M2 · M3'
INTRO = ('Cutscene camera language (docs/CINE_LANGUAGE.md, enforced by tools/ui/cineLint.ts), Design A chrome over the film '
         '(subtitles, cards, hold to skip), the real cast built from narrative\'s cast sheets, and the screens around it: title and '
         'loading, combat feedback, the custody and hospital cards, and the touch teaching layer. Cutscene frames are from the game '
         'build under a software GPU (lighting and anti-aliasing are below a real GPU); the last section of each scene says what is still wrong.')
ROWS = [
  # ---------------------------------------------------------------- M1 opening
  ('cine/m01_opening/01b_s1_title', 'M1 · Dusk on Broadway', 'Opening: the wordmark over the city',
   'The one scene allowed to open on a cut (there is no gameplay before it). An aerial crane over Madison Square at dusk with the constructed wordmark inside the 2.39 frame; the crane comes down toward Broadway.',
   '<b>RDR2</b> opens on a slow establishing image before a face; <b>GTA V</b> on a set-piece. Ours is the RDR2 grammar: the city first, then the man. <b>GTA VI</b>\'s trailers lead with dense, lived-in streets: our crowd and traffic are there, our facade detail is not yet.'),
  ('cine/m01_opening/02_s2', 'M1 · Dusk on Broadway', 'Opening: Broadway at street level',
   'Down from the roofline to the avenue: the period bus, the station wagon and the cabs are the live traffic, not set dressing.', ''),
  ('cine/m01_opening/05_s5', 'M1 · Dusk on Broadway', 'Opening: Mayhew over Teddy\'s shoulder',
   'An over-the-shoulder at 50 mm: Teddy\'s shoulder in the near third, the speaker on the far third with lead room. Subtitles in the text face, speaker in amber caps, no plate. Known fault: Mayhew calls this line walking up from 15 m off, and two ambient pedestrians stand in the sightline (the street crowd isn\'t cleared off a cutscene\'s set yet; asked of the engine).',
   '<b>RDR2</b> keeps a speaker\'s line under a steady OTS rather than cutting per sentence; we hold this one 5 s.'),
  ('cine/m01_opening/06_s6', 'M1 · Dusk on Broadway', 'Opening: the corner crowd',
   'The live sidewalk crowd stays in the shot, which is what sells a 1974 evening on Broadway. Known fault: some ambient pedestrians in this frame fall into a broken pose (crowd stream, reported).', ''),
  ('cine/m01_opening/07_s7', 'M1 · Dusk on Broadway', 'Opening: "Walk with me"',
   'The wide that hands to play: Broadway uptown into the low sun, the pair in the crowd. The next frame is the gameplay camera (an in-engine blend, no cut, no black).',
   '<b>GTA V</b>\'s signature in-engine hand-off: the scene camera settles onto the play camera. Same here.'),
  # ---------------------------------------------------------------- M1 offer
  ('cine/m01_offer/03_s3', 'M1 · The offer', 'Mayhew over Teddy\'s shoulder',
   'Mayhew now built from his cast sheet (big, fair, sandy-grey hair; before this pass every supporting character was a random pedestrian). The grammar solver places the reverse on the same side of the line.', ''),
  ('cine/m01_offer/04_s4', 'M1 · The offer', 'Teddy, unblinking',
   'An 85 mm close, eye-line matching the reverse. The face carries the beat; no music sting, no subtitle on the silence.',
   '<b>RDR2</b> lets a face hold in silence for a beat longer than feels safe. We give it the full minimum hold (2.5 s).'),
  ('cine/m01_offer/05_s5', 'M1 · The offer', 'The two-shot and the box',
   'A 40 mm profile two-shot: the bakery box between them is the offer. Still wrong in this scene: the opening wide frames the building above the pair, and the crane-out at the end loses Mayhew (re-blocked, not re-captured).', ''),
  # ---------------------------------------------------------------- M2 crullers
  ('cine/m02_crullers/03_s3', 'M2 · Crullers', 'Teddy behind the desk glass',
   'Inside the Corwin lobby, built for the scene before its first frame (a scene now names its interior). Teddy seated at the desk.', ''),
  ('cine/m02_crullers/05_s5', 'M2 · Crullers', 'Odessa by the window',
   'Odessa from her cast sheet: tall, 67, white hair. She doesn\'t turn her head; the lamp and the lobby\'s amber walls are the interior\'s own lighting.',
   '<b>RDR2</b>\'s interiors are lit by their practicals; ours too. The fill is flatter than theirs under this software GPU.'),
  ('cine/m02_crullers/06_s6', 'M2 · Crullers', 'Prentiss turns to her with a card',
   'A handheld medium down the lobby. Still wrong: Prentiss is half behind the desk bars in two shots and the opening wide looks out through the window at the street.', ''),
  # ---------------------------------------------------------------- M2 shipmate (re-blocked)
  ('cine/m02_shipmate/02_s2', 'M2 · Shipmate', 'Hollis on his bed',
   'Room 1112 is 3 m wide: the solver\'s side angles put the lens through the walls, so the coverage is now hand-placed down the room\'s long axis, door to window. Hollis from his cast sheet.',
   '<b>RDR2</b> shoots its boarding-house rooms down their length for the same reason.'),
  ('cine/m02_shipmate/03_s3', 'M2 · Shipmate', 'Teddy at the stuck window',
   'Down the room from mid-floor, the city behind Teddy as he works the sash (hand IK, released before the cut). The 180° line turns when he crosses; the layout marks that cut as motivated (cross: true). Still wrong: the two closes on seated Hollis frame the crown of his cap (his sitting pose leans him into the lens), and the insert of the cards is too dark.', ''),
  # ---------------------------------------------------------------- M3 rules
  ('cine/m03_the_rules/02_s2', 'M3 · The rules', 'Delroy on the kerb at Penn Station',
   'Delroy from his cast sheet, mid-gesture, Seventh Avenue running downtown behind him into the sun.', ''),
  ('cine/m03_the_rules/05_s5', 'M3 · The rules', 'The two-shot with the routes',
   '"Twenty-Third, Thirty-Fourth, Forty-Second, two-way." The grammar keeps both men on their sides through every cut of the scene.',
   '<b>GTA V</b> would cut this exchange in singles; <b>RDR2</b> holds the two-shot. We hold it.'),
  ('cine/m03_the_rules/07_s7', 'M3 · The rules', 'Insert: the hand',
   'An insert at 100 mm on Delroy\'s hand tapping out the streets (hand IK held for the shot). Still wrong: the opening track starts half on a wall.', ''),
  # ---------------------------------------------------------------- title, loading
  ('ui/title_loading', 'Title & loading', 'Loading: Manhattan from the Hudson',
   'Every tall building in the city data projected as seen from the Jersey shore at dusk, far towers fading, windows lit at random, the skyline reflected in the river. The progress bar is a yellow cab on the riverfront.',
   '<b>GTA VI</b>\'s loading art is painted key art; <b>RDR2</b>\'s are period photographs and lines. Ours is drawn from the game\'s own city, so it can never show a building the game doesn\'t have.'),
  ('ui/title_loading_tip', 'Title & loading', 'Loading: a period line',
   'Lines from content/ui/loading.json alternate with tips; tips you haven\'t earned yet ("X says") stay out.', ''),
  # ---------------------------------------------------------------- combat
  ('ui/combat_marker', 'Combat feedback', 'Hit marker',
   'Four hairline ticks round the aim point, cream, about 140 ms; nothing else on a hit.',
   '<b>RDR2</b>-level restraint: no numbers, no skull, no X. <b>GTA V</b>\'s marker is louder; we stay quieter.'),
  ('ui/combat_kill', 'Combat feedback', 'Kill confirm', 'The ticks close in and turn red once.', ''),
  ('ui/combat_hurt', 'Combat feedback', 'Damage direction', 'A thin red arc at the frame edge toward whoever hit you, fading over 1.2 s.', ''),
  ('ui/combat_stealth', 'Combat feedback', 'Stealth meter',
   'A slim arc under the aim point that fills with the most suspicious watcher\'s meter and turns to face him, with one caps word. Nothing on the radar.',
   'Closer to <b>RDR2</b>\'s noticing ring than <b>GTA V</b>\'s radar cones.'),
  # ---------------------------------------------------------------- outcomes
  ('board/hospitalRetry', 'After it goes wrong', 'The hospital reel card',
   'A projectionist\'s changeover cue flickers twice, then the hospital, the hours lost and the bill. Retry inside a mission.',
   '<b>GTA V</b> shows "Wasted" then a hospital bill toast; <b>RDR2</b> a slow fade. Ours keeps the bill and adds the film-reel grammar the cutscenes use.'),
  ('board/custody', 'After it goes wrong', 'Custody',
   'The ways out of the cell from gameplay: the desk sergeant (with his odds), a lawyer, bail from another lead, or a night in the tank. Each says its cost, the hours and whether you get your things back.', ''),
  ('board/receipt', 'After it goes wrong', 'A receipt', 'Every purchase prints a register tape at the right edge for four seconds, then tears off.', ''),
  # ---------------------------------------------------------------- teaching (touch first)
  ('board/onb_teach', 'Teaching (touch)', 'A help card',
   'One card at a time, at the moment of need (gameplay\'s teach events, narrative\'s objective teach fields), held until the verb is done or 12 s, hushed under dialogue. Line 1 the instruction, line 2 narrative\'s aside.',
   '<b>GTA V</b>\'s and <b>RDR2</b>\'s help boxes are neutral and brief; the voice stays in the world. Same rule here.'),
  ('board/onb_ghost', 'Teaching (touch)', 'The first ten seconds', 'A ghost thumb where the stick lives and a ghost swipe on the look side; each goes when that side is touched.', ''),
  ('board/onb_hint', 'Teaching (touch)', 'The objective\'s hint', 'Narrative\'s period hint under the objective for 8 s ("Seventh runs downtown").', ''),
  ('board/onb_buttons', 'Teaching (touch)', 'Crouch and Photo in their contexts', 'Crouch in a stealth context (lit when crouched), Photo while a photo objective is live; the district card sits clear of every button.', ''),
]
