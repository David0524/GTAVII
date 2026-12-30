"""Two boards for oversight:  SHOTS=<dir of b/*.png> python3 tools/ui/board/scene_boards.py   (real M1-M3 run; face light off/on)"""
import os, time
from PIL import Image, ImageDraw, ImageFont
F = '/usr/share/fonts/truetype/liberation/LiberationSans-'; fh, fb, fr = (ImageFont.truetype(F + w, s) for w, s in (('Bold.ttf', 40), ('Bold.ttf', 28), ('Regular.ttf', 23)))
D = os.environ['SHOTS']; W, CW = 1980, 960; Y, G, T = (240, 194, 58), (190, 190, 190), (215, 215, 215)
def pic(n):
    p = f'{D}/{n}.png'; im = Image.open(p).convert('RGB'); return im.resize((CW, im.height * CW // im.width), Image.LANCZOS), time.strftime('%H:%M', time.gmtime(os.path.getmtime(p)))
def board(out, title, intro, cells, gta):
    h = 540; H = 130 + 30 * len(intro) + ((len(cells) + 1) // 2) * (h + 112) + 60 + 32 * len(gta) + 20
    B = Image.new('RGB', (W, H), (18, 18, 18)); g = ImageDraw.Draw(B); g.text((20, 22), title, font=fh, fill=(245, 245, 245)); y = 80
    for l in intro: g.text((20, y), l, font=fr, fill=G); y += 30
    y += 18
    for i, (n, t, d) in enumerate(cells):
        x = 20 + (i % 2) * (CW + 20); im, at = pic(n); g.text((x, y), t, font=fb, fill=Y); g.text((x, y + 34), f'{d}  [{at} UTC]', font=fr, fill=T); B.paste(im, (x, y + 68))
        if i % 2 or i == len(cells) - 1: y += h + 112
    g.text((20, y), 'vs GTA', font=fb, fill=Y); y += 38
    for l in gta: g.text((20, y), l, font=fr, fill=T); y += 32
    B.save(out, quality=84); print(out, B.size)
board('docs/research/cine/real_m1_m3.jpg', 'M1 to M3 in a real game: cutscenes start from their missions',
  ['New Game, then each mission from its own objectives, on tree d6c04ade. Low, 960x540, SwiftShader, the shipped film look, 23 Dec 2026. The driver jumps the player', 'between missions, so the clock stays at 8:15 PM and M3 plays at dusk. Low has no spare light for faces: see the other board for High.'],
  [('r1', 'M1 opening', 'Starts from New Game, with Teddy in close-up detail.'), ('r2', 'M1 opening s4, the medal', 'Re-shot: the old marks were at head height.'), ('r3', 'M1 offer', 'Starts at its objective, under the awning. OPEN: the lamp post.'),
   ('r4', 'M1 offer, the choice', 'Asked in the scene, recorded in the mission.'), ('r5', 'Back in play', 'No repeated line; the next talk is the walk with Mayhew.'),
   ('r6', 'M2 crullers', 'Starts when he walks into the lobby.'), ('r7', 'M2 shipmate s4', 'Starts in room 1112. The postcards instead of the mirror.'),
   ('r8', 'M3 the rules', 'Starts at the cab line.')],
  ['Same structure as GTA V: walk into the marker, the scene takes over, and the camera hands back to play.', 'Below GTA V: faces are dark on this look, and gestures while seated are stiff.'])
board('docs/research/cine/face_light.jpg', 'Face light in close-ups and two-shots, and the new props',
  ["Left: off. Right: on. High, 1600x900, SwiftShader, engine's neutral look (?look=hdr), 23 Dec 2026. Trees 19c1719e to the head; the player stands at the scene.", "A soft key from the side of the set's strongest light and a small fill by the lens, set for the skin and the exposure. No light is added: it borrows two that sit idle."],
  [('p3_0', 'M9 s3, Delphine: off', 'Her face disappears.'), ('p3_1', 'M9 s3, Delphine: on', 'Reads as clearly as Teddy; the wall behind is unchanged.'),
   ('p4_0', 'M9 s4, Teddy: off', 'OPEN (characters): his eyes are not drawn.'), ('p4_1', 'M9 s4, Teddy: on', 'Same shot, same open point.'),
   ('p2_0', 'M9 s2, two-shot: off', ''), ('p2_1', 'M9 s2, two-shot: on', 'Lit for the darker of the two faces.'),
   ('c5_0', 'Corwin, Odessa: off', ''), ('c5_1', 'Corwin, Odessa: on', 'A little softer since this frame.'),
   ('c3_0', 'Corwin counter, Teddy: off', 'OPEN (characters): eyes, and a step at the neck.'), ('c3_1', 'Corwin counter, Teddy: on', ''),
   ('ship4', 'M2 shipmate s4: the postcards', 'No mirror. Eight ports, our own drawings.'), ('ship5', 'M2 shipmate s5', 'He stays by them for the rest of the scene.'),
   ('keys', 'M3 s7: the cab key', "OPEN (characters): blocky pattern on Delroy's hand."), ('medal', 'M1 opening s4: the medal', 'The old marks were at head height.'),
   ('card', "M2 crullers s7: Prentiss's card", ''), ('ship8', 'M2 shipmate s8', 'It used to end outside the building.')],
  ['GTA V and RDR2 light faces in every cutscene. Ours now does the same job without a visible lamp.', 'Below them: no nose or chin shadow from the key, dark skin picks up some gray shine, and Low has no spare light, so phones on Low get none.'])
