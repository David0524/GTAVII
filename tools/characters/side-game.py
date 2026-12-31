"""The side film from the running game with the captured performer drawn beside: python3 side-game.py <frames dir> <sticks.json> <out.mp4> [title,title,...] (90 frames a person, 30 a second)"""
import json, os, subprocess, sys
from PIL import Image, ImageDraw
D, S = sys.argv[1], json.load(open(sys.argv[2])); N = sorted(f for f in os.listdir(D) if f.endswith('.jpg')); T = sys.argv[4].split(',') if len(sys.argv) > 4 else []; O = D + '/out'; os.makedirs(O, exist_ok=True); W, H, K, gy = 420, 540, 205, 492
for i, f in enumerate(N[:len(S)]):
    im = Image.new('RGB', ((960 + W) * 1, H), '#e9e6de'); im.paste(Image.open(f'{D}/{f}').convert('RGB'), (W, 0)); L = Image.new('RGB', (W * 3, H * 3), '#e9e6de'); d = ImageDraw.Draw(L); d.rectangle([0, gy * 3, W * 3, H * 3], fill='#bdb9ae'); s = S[i]['s']; cx = W / 2
    P = lambda z, y: ((cx - z * K) * 3, (gy - y * K) * 3)  # the walkers go left
    for j in range(0, len(s), 4):
        b = j // 4; d.line([P(s[j], s[j + 1]), P(s[j + 2], s[j + 3])], fill='#222' if b < 5 else '#c0392b' if b < 12 else '#2456a6', width=15)
    x, y = P(s[0], s[1]); r = 0.1 * K * 3; d.ellipse([x - r * .8 - 9, y - 1.7 * r, x + r * .8 - 9, y + .3 * r], outline='#222', width=10)
    im.paste(L.resize((W, H), Image.LANCZOS), (0, 0)); d = ImageDraw.Draw(im); d.text((12, 8), 'the captured performer, same moment', fill='#222', font_size=18); d.text((12, 32), S[i]['src'], fill='#666', font_size=16)
    if i // 90 < len(T): d.text((W + 12, 8), T[i // 90], fill='#fff', font_size=20, stroke_width=2, stroke_fill='#222')
    im.save(f'{O}/{i:04d}.jpg', quality=92)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', f'{O}/%04d.jpg', '-c:v', 'libx264', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', sys.argv[3]], check=True)
