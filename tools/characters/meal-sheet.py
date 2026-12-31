import json, sys, numpy as np
from PIL import Image, ImageDraw
D = json.load(open(sys.argv[1])); cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6
Z = [float(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else None; S = Z[2] if Z else 420; CW, CH = 400, 420; rows = -(-len(D) // cols); im = Image.new('RGB', (CW * cols, CH * rows), '#efece4'); L = np.array([-0.35, 0.5, 0.8]); L /= np.linalg.norm(L)
for i, f in enumerate(D):
    t = Image.new('RGB', (CW, CH), '#efece4'); dr = ImageDraw.Draw(t); P = np.array(f['p']).reshape(-1, 3); T = np.array(f['t']).reshape(-1, 3); K = np.array(f['k']).reshape(-1, 3); V = P[T]
    V = V[(V[:, :, 1].min(1) > 0.75)]; K = K[(P[T][:, :, 1].min(1) > 0.75)]; N = np.cross(V[:, 1] - V[:, 0], V[:, 2] - V[:, 0]); N /= np.maximum(1e-12, np.linalg.norm(N, axis=1, keepdims=True)); s = 0.45 + 0.55 * np.abs(N @ L); C = (255 * np.sqrt(np.clip(K, 0, 1)) * s[:, None]).clip(0, 255).astype(int)
    X = CW * 0.45 + V[:, :, 0] * S; Y = CH - 20 - (V[:, :, 1] - 0.85) * S
    if Z: X = CW / 2 + (V[:, :, 0] - Z[0]) * S; Y = CH / 2 - (V[:, :, 1] - Z[1]) * S  # argument 4: x,y,pixels a meter: a closer look
    for q in np.argsort(V[:, :, 2].mean(1)): dr.polygon([(X[q, 0], Y[q, 0]), (X[q, 1], Y[q, 1]), (X[q, 2], Y[q, 2])], fill=tuple(C[q]))
    dr.text((6, 4), f['s'] + ' s', fill='#222'); im.paste(t, ((i % cols) * CW, (i // cols) * CH))
im.save(sys.argv[2])
