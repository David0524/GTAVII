import json, os, subprocess, sys, numpy as np
from multiprocessing import Pool
from PIL import Image, ImageDraw
D = sys.argv[1]; M = json.load(open(D + '/meta.json')); W, H, S, A = 640, 480, 218, 2; L = np.array([-0.35, 0.5, 0.8]); L /= np.linalg.norm(L)
for i, m in enumerate(M): m['P'] = np.fromfile(f'{D}/{i}.bin', np.float32).reshape(-1, m['verts'], 3); m['T'] = np.array(m['tris']).reshape(-1, 3); m['K'] = np.array(m['cols']).reshape(-1, 3)
def frame(f):
    im = Image.new('RGB', (W * 3 * A, H * 2 * A), '#e9e6de'); dr = ImageDraw.Draw(im)
    for i, m in enumerate(M):
        x0, y0 = (i % 3) * W * A, (i // 3) * H * A; gy = y0 + (H - 22) * A; dr.rectangle([x0, gy, x0 + W * A, y0 + H * A], fill='#bdb9ae'); dr.line([(x0, y0), (x0, y0 + H * A)], fill='#fff', width=3); dr.text((x0 + 12, y0 + 8), m['title'], fill='#222', font_size=26); dr.text((x0 + 12, y0 + 40), 'left: the captured performer (' + m['src'] + ')', fill='#666', font_size=20)
        s = np.array(m['sticks'][f]).reshape(-1, 2, 2); cx = x0 + W * 0.27 * A
        for j, (a, b) in enumerate(s):
            c = '#222' if j < 5 else '#c0392b' if j < 12 else '#2456a6'; dr.line([(cx + a[0] * S * A, gy - a[1] * S * A), (cx + b[0] * S * A, gy - b[1] * S * A)], fill=c, width=9)
        h = s[0][0]; r = 0.1 * S * A; dr.ellipse([cx + h[0] * S * A - r * .8 + 6, gy - h[1] * S * A - 1.7 * r, cx + h[0] * S * A + r * .8 + 6, gy - h[1] * S * A + 0.3 * r], outline='#222', width=6)
        V = m['P'][f][m['T']]; N = np.cross(V[:, 1] - V[:, 0], V[:, 2] - V[:, 0]); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; sh = 0.45 + 0.55 * np.abs(N @ L); C = (255 * np.clip(np.sqrt(np.clip(m['K'], 0, 1)) * 0.8 + 0.12, 0, 1) * sh[:, None]).astype(int); o = np.argsort(V[:, :, 2].mean(1)); cx = x0 + W * 0.72 * A; X = cx + V[:, :, 0] * S * A; Y = gy - V[:, :, 1] * S * A
        for q in o: dr.polygon([(X[q, 0], Y[q, 0]), (X[q, 1], Y[q, 1]), (X[q, 2], Y[q, 2])], fill=tuple(C[q]))
    im.resize((W * 3, H * 2), Image.LANCZOS).save(f'{D}/f{f:04d}.jpg', quality=92)
if __name__ == '__main__':
    n = len(M[0]['sticks'])
    with Pool(4) as p: p.map(frame, range(n))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', f'{D}/f%04d.jpg', '-c:v', 'libx264', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', sys.argv[2]], check=True)
