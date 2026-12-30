"""Board 188: the M4 shove, eight moments from the side. python board_188.py <folder with sv_0..7.png>"""
import sys; from PIL import Image, ImageDraw, ImageFont
S = sys.argv[1]; F = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', n); T = ['-0.10', '0.02', '0.15', '0.35', '0.60', '0.95', '1.30', '2.00']; w, h = 760, 660; o = Image.new('RGB', (4 * w, 2 * h + 120), '#15130f'); d = ImageDraw.Draw(o)
for i, t in enumerate(['188  M4: Nick shoves a runner (shove_run, fall_run). Seconds from the touch; the runner at 4.5 m/s, a 47-year-old street man', 'Test page, Medium, WebGL2. Not yet triggered by the game. No side-by-side with GTA V, GTA VI or RDR2 done. Not checked on a real GPU.']): d.text((10, 10 + i * 42), t, font=F(28 if i == 0 else 23), fill='#e8e0cc')
for i, t in enumerate(T): im = Image.open(f'{S}/sv_{i}.png').convert('RGB').crop((130, 170, 890, 830)); x, y = (i % 4) * w, 120 + (i // 4) * h; o.paste(im, (x, y)); d.text((x + 12, y + 10), t + ' s', font=F(30), fill='#e8e0cc')
o.save('shots/characters/board_188_shove.jpg', quality=88); print(o.size)
