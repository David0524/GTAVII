# Cinematics board: cutscene frames from the real game (tools/ui/cineShots.ts -> shots/cine/<id>/<frame>_{desktop,phone}.png),
# plus the title and loading screens. Rows: (shot path, group, title, note, vs GTA V / VI / RDR2 note).
TITLE = 'Cinematics, M1 · M6 · M7'
INTRO = ('Cutscene camera language (docs/CINE_LANGUAGE.md, enforced by tools/ui/cineLint.ts), Design A chrome over the film '
         '(subtitles, cards, hold to skip, pause), the real cast through the characters adapter, and the title and loading screens. '
         'Frames are from the game build under a software GPU, so lighting and anti-aliasing are below what a real GPU shows.')
ROWS = [
  ('cine/m01_opening/01b_s1_title', 'M1 · Dusk on Broadway', 'Opening: the wordmark over the city',
   'The opening is the one scene allowed to start on a cut (there is no gameplay before it). The constructed wordmark wipes in low left, inside the 2.39 frame; the crane comes down off the Metropolitan Lifeline Tower toward Madison Square.',
   'GTA V opens on a set-piece; RDR2 on a slow establishing image with a title. Ours is the RDR2 grammar: the city first, then the man.'),
  ('cine/m01_opening/03_s3', 'M1 · Dusk on Broadway', 'Opening: Teddy at the prow',
   'An 85 mm medium close-up, handheld a touch, with the time stamped as a lower third in the Design A tick style.', ''),
  ('cine/m01_opening/06_s6', 'M1 · Dusk on Broadway', 'Opening: the two-shot',
   'A 40 mm profile two-shot, slow dolly left, both men on the same side of the line throughout. Subtitles: text face, speaker in amber caps, no plate.',
   'RDR2 holds a two-shot for most of an exchange instead of cutting singles; so do we (13 s here).'),
  ('cine/m01_offer/02_s1', 'M1 · Dusk on Broadway', 'The offer: from play into the wide',
   'The scene blends in from the gameplay camera (no cut, no black) to a 32 mm wide from across Broadway, tilted to take in the tower over the roofline. Place stamp as a lower third.',
   'GTA V\'s in-engine transition: the play camera flies into the first set-up. Same idea, slower, and it lands on a composed frame.'),
  ('cine/m01_offer/03_s2', 'M1 · Dusk on Broadway', 'The offer: Mayhew over Teddy\'s shoulder',
   'Solved by the grammar: Mayhew on a third with lead room toward Teddy, Teddy\'s shoulder in the near third, a slow push as he lowers his voice.', ''),
  ('cine/m01_offer/04_s3', 'M1 · Dusk on Broadway', 'The offer: Teddy, unblinking',
   'An 85 mm close, the same side of the line, eye-line matching the reverse.', ''),
  ('cine/m01_offer/06_s5', 'M1 · Dusk on Broadway', 'The offer: the choice hold',
   'The frame freezes on Teddy with room on the left for the choice list (the Design A choice screen with Mayhew\'s line as the hero).',
   'RDR2 and GTA V rarely stop a cutscene for a choice; when ours does, the frame is composed for it.'),
  ('cine/m01_offer/07_s6', 'M1 · Dusk on Broadway', 'The offer: crane up, back to play',
   'Mayhew walks off downtown; the camera cranes up looking down W 31st toward the Corwin, then lands on the gameplay camera behind Teddy.', ''),
]
