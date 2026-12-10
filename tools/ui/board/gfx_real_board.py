"""Settings → Graphics in the real game (oversight 9.3, engine 9bc69f4a hooks): 1080p | iPhone.
  npx tsx tools/ui/gfxReal.ts;  ROOT=<checkout> UI_SHA=<sha> python3 tools/ui/board/gfx_real_board.py
Writes docs/research/ui_audit/graphics_settings_real.jpg."""
import os, textwrap
from PIL import Image, ImageDraw, ImageFont
root = os.environ.get('ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))  # ROOT: the checkout the shots were filmed in
out_root = os.environ.get('ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
out_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
F = '/usr/share/fonts/truetype/liberation/LiberationSans-'
f_h, f_s = ImageFont.truetype(F + 'Bold.ttf', 30), ImageFont.truetype(F + 'Regular.ttf', 17)
f_n = ImageFont.truetype(F + 'Regular.ttf', 21); f_l = ImageFont.truetype(F + 'Bold.ttf', 22)
W = 2720; pad = 32; cw = (W - pad * 3) // 2; hh = int(cw * 9 / 16); c3 = (W - pad * 4) // 3
def wrap(d, x, y, text, font, width, fill):
    for line in textwrap.wrap(text, width=width):
        d.text((x, y), line, font=font, fill=fill); y += font.size + 7
    return y


P = [('1_graphics', 'In play, from the pause hub: what\'s running (Low, pinned by the rig\'s ?quality=low, so "Fixed for this session"), the size it\'s drawn at and WebGL, then the tier plates'),
     ('2_picked', 'Medium tapped: the plate lights and the engine says it needs a restart, so the header redraws with the red note; at 1080p the help line is a footer under the rows, never over them'),
     ('3_bench_running', 'Run benchmark, through engine\'s host.benchmark: hold still, step i of 21 and what it changed, a rule that fills; engine\'s own debug strip stays hidden'),
     ('4_bench_done', 'Done (iPhone; at 1080p SwiftShader ran 14 of 21 cases in 15 min): each case\'s frame, worst 5%, what it saves or "costs"; Copy results and Close stay on screen')]
rowh = hh + 52
page = Image.new('RGB', (W, 140 + len(P) * rowh + 520), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 30), 'Settings: Graphics, in the real game: 1080p | iPhone', font=f_h, fill=(240, 240, 240))
d.text((pad, 74), f'Dev server, WebGL (SwiftShader), engine 3efa9b2e (host.graphics 8067ff0a, host.benchmark 9bc69f4a) + UI {os.environ.get("UI_SHA", "")}. tools/ui/gfxReal.ts. SwiftShader frame times (400+ ms) are the software renderer, not a phone.', font=f_s, fill=(160, 160, 160))
d.text((pad, 104), '1080p', font=f_l, fill=(240, 194, 58)); d.text((pad * 2 + cw, 104), 'iPhone landscape', font=f_l, fill=(240, 194, 58))
for k, (n, label) in enumerate(P):
    y = 140 + k * rowh
    for j, sz in enumerate(('hd', 'phone')):
        f = os.path.join(root, 'shots/gfxreal', f'{sz}_{n}.png')
        if not os.path.exists(f): continue
        im = Image.open(f).convert('RGB'); im = im.resize((cw, int(im.height * cw / im.width)))
        page.paste(im.crop((0, 0, cw, min(hh, im.height))), (pad + j * (cw + pad), y))
    d.text((pad, y + hh + 10), label, font=f_l, fill=(240, 194, 58))
y1 = 140 + len(P) * rowh + 10
for k, (hd, txt) in enumerate([
    ('What the real game showed', 'The page reads the engine\'s live state (tier, Auto\'s ladder, the drawn size, the backend, the keys it honors: quality tier everywhere, resolution scale on desktop) and the benchmark runs through engine\'s hook with our panel. Three fixes came out of filming it: the header now redraws after a tier change (the restart note), says "Fixed for this session" when a link pins the tier while Auto stays saved, and slower cases read "costs" rather than a minus sign.'),
    ('vs GTA VI (primary), GTA V, RDR2', 'GTA V and RDR2 on PC: a long graphics list with a VRAM meter and a quality slider that sets everything under it; console GTA offers Fidelity or Performance. Ours: one plate saying what is running and why, five plates for the tier, a handful of rows that matter on a phone, and GTA V\'s built-in benchmark turned into a table you copy and paste back to us.'),
    ('Open', 'Resolution scale is desktop-only in the engine (phones keep their adaptive resolution), so on iPhone it says "Takes effect in a later update"; motion blur and grain are not yet read by the engine. Restart-to-apply is the engine\'s call (a tier change needs a reload).')]):
    x = pad + k * (c3 + pad); d.text((x, y1), hd, font=f_l, fill=(240, 194, 58)); wrap(d, x, y1 + 34, txt, f_n, 72, (215, 215, 215))
out = os.path.join(out_root, 'docs/research/ui_audit', 'graphics_settings_real.jpg'); page.save(out, quality=82); print(out)
