import json, sys, numpy as np
from PIL import Image, ImageDraw
D = json.load(open(sys.argv[1])); n = max(len(d['frames']) for d in D); per = int(sys.argv[3]) if len(sys.argv) > 3 else 1
S = 230; CW, CH = int(1.1 * S), int(2.02 * S); A = 2; rows = -(-len(D) // per); im = Image.new('RGB', (CW * n * per * A, (CH + 14) * rows * A), '#efece4'); dr = ImageDraw.Draw(im)
L = np.array([-0.35, 0.5, 0.8]); L /= np.linalg.norm(L)
for i, d in enumerate(D):
    for j, f in enumerate(d['frames']):
        x0 = ((i % per) * n + j) * CW * A; y0 = (i // per) * (CH + 14) * A; P = np.array(f['p']).reshape(-1, 3); T = np.array(f['t']).reshape(-1, 3); K = np.array(f['k']).reshape(-1, 3); V = P[T]; N = np.cross(V[:, 1] - V[:, 0], V[:, 2] - V[:, 0]); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
        s = 0.45 + 0.55 * np.clip(np.abs(N @ L), 0, 1); o = np.argsort(V[:, :, 2].mean(1)); C = (255 * np.clip(np.sqrt(np.clip(K, 0, 1)) * 0.8 + 0.18, 0, 1) * s[:, None]).astype(int)
        X = x0 + (V[:, :, 0] + 0.55) * S * A; Y = y0 + (14 + CH - 6 - V[:, :, 1] * S) * A
        dr.line([(x0, y0 + (14 + CH - 6) * A), (x0 + CW * A, y0 + (14 + CH - 6) * A)], fill='#999'); dr.line([(x0 + 0.55 * S * A, y0 + 14 * A), (x0 + 0.55 * S * A, y0 + (14 + CH) * A)], fill='#d5d0c4')
        for q in o: dr.polygon([(X[q, 0], Y[q, 0]), (X[q, 1], Y[q, 1]), (X[q, 2], Y[q, 2])], fill=tuple(C[q]))
        if j == 0: dr.text((x0 + 6, y0 + 4), d['title'], fill='#222', font_size=20)
im.resize((im.width // A, im.height // A), Image.LANCZOS).save(sys.argv[2])
