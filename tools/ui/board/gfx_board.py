"""Settings → Graphics (oversight 9.3), the lab: 1080p | iPhone.
  npx tsx tools/ui/gfxLab.ts;  UI_SHA=<sha> python3 tools/ui/board/gfx_board.py
Writes docs/research/ui_audit/graphics_settings.jpg."""
import os, textwrap
from PIL import Image, ImageDraw, ImageFont
root = os.environ.get('ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))  # ROOT: the checkout the shots were filmed in
out_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
F = '/usr/share/fonts/truetype/liberation/LiberationSans-'
f_h, f_s = ImageFont.truetype(F + 'Bold.ttf', 30), ImageFont.truetype(F + 'Regular.ttf', 17)
f_n = ImageFont.truetype(F + 'Regular.ttf', 21); f_l = ImageFont.truetype(F + 'Bold.ttf', 22)
W = 2720; pad = 32; cw = (W - pad * 3) // 2; hh = int(cw * 9 / 16); c3 = (W - pad * 4) // 3
def wrap(d, x, y, text, font, width, fill):
    for line in textwrap.wrap(text, width=width):
        d.text((x, y), line, font=font, fill=fill); y += font.size + 7
    return y


P = [('1_auto', 'Auto, holding the full level: what it chose (High), the size the picture is drawn at and the backend, then the tier as five plates with Auto lit and its pick under it'),
     ('2_stepped', 'Auto on a heavy street: "Stepped down 2 of 9: shadow distance 60%", Medium, 70% of the screen. The player sees why it looks softer'),
     ('3_picked', 'A tier picked by hand (a tap on Medium): Auto unlit, "Set by you"; the rows under it are the scale, motion blur, film grain (On/Off), the frame cap'),
     ('4_bench_running', 'Run benchmark: hold still, step 5 of 12 and what it changed, a rule that fills. Engine\'s developer strip is hidden under it'),
     ('5_bench_done', 'Done: each case\'s frame time, the worst 5% and what it saves against how you play; Copy results (stays on screen on iPhone) and Close')]
rowh = hh + 52
page = Image.new('RGB', (W, 140 + len(P) * rowh + 560), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 30), 'Settings: Graphics, in the lab: 1080p | iPhone', font=f_h, fill=(240, 240, 240))
d.text((pad, 74), f'UI {os.environ.get("UI_SHA", "")}, the mock host standing in for engine\'s host.graphics() and host.benchmark (a simulated 12-step run). tools/ui/gfxLab.ts.', font=f_s, fill=(160, 160, 160))
d.text((pad, 104), '1080p', font=f_l, fill=(240, 194, 58)); d.text((pad * 2 + cw, 104), 'iPhone landscape', font=f_l, fill=(240, 194, 58))
for k, (n, label) in enumerate(P):
    y = 140 + k * rowh
    for j, sz in enumerate(('hd', 'phone')):
        f = os.path.join(root, 'shots/gfx', f'{sz}_{n}.png')
        if not os.path.exists(f): continue
        im = Image.open(f).convert('RGB'); im = im.resize((cw, int(im.height * cw / im.width)))
        page.paste(im.crop((0, 0, cw, min(hh, im.height))), (pad + j * (cw + pad), y))
    d.text((pad, y + hh + 10), label, font=f_l, fill=(240, 194, 58))
y1 = 140 + len(P) * rowh + 10
for k, (hd, txt) in enumerate([
    ('What the page does', 'Display becomes Graphics. On top, one plate says what is running: the tier Auto chose (or "Set by you"), how far its ladder has stepped down and why, the size the picture is drawn at against the screen, and WebGL or WebGPU. Picture quality is five plates, Auto first; a tap picks one, and Auto shows its pick under it. Then resolution scale, motion blur, film grain (now On/Off), the frame cap, brightness, the screen margin, and Run benchmark. Rows the engine does not honor yet still say "Takes effect in a later update".'),
    ('vs GTA VI (primary), GTA V, RDR2', 'GTA V and RDR2 on PC: a long Graphics list with a VRAM meter, and RDR2 a quality preset slider that sets everything under it; console GTA offers Fidelity or Performance and nothing more. Ours sits between: one honest plate of what is running and why (no other game tells you its auto mode stepped down), the tier as five plates instead of a slider, and a handful of rows that matter on a phone. The benchmark is GTA V\'s built-in test, but the result is a table you copy and paste back to us, not a score.'),
    ('For engine (keys and hooks)', 'Settings keys: qualityPreset (auto | low | medium | high | ultra), resolutionScale (0.5-1), motionBlur (bool), filmGrain (0 | 1), fpsCap, brightness. Host: graphics() returns {tier, auto, autoStep {level, of, name}, width, height, scale, backend, adapter?, restartToApply?, applies[]}; benchmark {start(), state() -> {running, done, i, n, step, rows, report}}. Until benchmark exists the button reloads into ?bench=1. Filmed in the lab; the real-game pass follows engine\'s hooks.')]):
    x = pad + k * (c3 + pad); d.text((x, y1), hd, font=f_l, fill=(240, 194, 58)); wrap(d, x, y1 + 34, txt, f_n, 72, (215, 215, 215))
out = os.path.join(out_root, 'docs/research/ui_audit', 'graphics_settings.jpg'); page.save(out, quality=82); print(out)
