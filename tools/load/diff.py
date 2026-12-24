"""Compare two picture folders: python3 tools/load/diff.py A B [NOISE] : mean and p99.9 difference (0-255), share of pixels off by more than 8; NOISE is A again, for the floor."""
import sys, os
import numpy as np
from PIL import Image
L = lambda p: np.asarray(Image.open(p).convert('RGB')).astype(int)
a, b, *n = sys.argv[1:]
for f in sorted(os.listdir(a)):
    if not f.endswith('.png') or not os.path.exists(f'{b}/{f}'): continue
    s = lambda x, y: (lambda d: f"mean {d.mean():5.2f}  p99.9 {np.percentile(d, 99.9):5.0f}  >8: {(d > 8).mean() * 100:5.2f}%")(np.abs(L(x) - L(y)).max(axis=2))
    print(f"{f:12s} {s(f'{a}/{f}', f'{b}/{f}')}" + (f"   | noise {s(f'{a}/{f}', f'{n[0]}/{f}')}" if n else ''))
