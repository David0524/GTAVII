"""NVIDIA SimReady scans of fruit and vegetables (CC-BY 4.0, docs/CREDITS.md) -> clouds of colored points for produceArt.py. The scans themselves stay out of the repository.
  <python with usd-core, numpy, pillow> tools/streets/scanPoints.py <folder of packages> <out.npz>      (huggingface.co/datasets/nvidia/simready-assets: payloads/geometries.usd and the 512 px color picture of each)"""
import glob, os, sys
import numpy as np
from PIL import Image
from pxr import Usd, UsdGeom
src, out = sys.argv[1:3]; rng = np.random.default_rng(1); R = {}
for d in sorted(glob.glob(f'{src}/food_produce_*')):
    name = os.path.basename(d)[13:]; st = Usd.Stage.Open(f'{d}/simready_usd/payloads/geometries.usd'); m = next(p for p in st.TraverseAll() if p.IsA(UsdGeom.Mesh)); g = UsdGeom.Mesh(m)
    P = np.array(g.GetPointsAttr().Get(), float); cnt = np.array(g.GetFaceVertexCountsAttr().Get()); idx = np.array(g.GetFaceVertexIndicesAttr().Get()); pv = UsdGeom.PrimvarsAPI(m).GetPrimvar('st'); uv = np.array(pv.ComputeFlattened(), float); a0 = np.concatenate([[0], np.cumsum(cnt)[:-1]])
    T = np.array([(s, s + i, s + i + 1) for s, c in zip(a0, cnt) for i in range(1, c - 1)]); A, B, C = (P[idx[T[:, k]]] for k in range(3)); ar = np.linalg.norm(np.cross(B - A, C - A), axis=1); f = rng.choice(len(T), 260000, p=ar / ar.sum()); u, v = rng.random(len(f)), rng.random(len(f)); w = u + v > 1; u[w], v[w] = 1 - u[w], 1 - v[w]
    q = A[f] + (B - A)[f] * u[:, None] + (C - A)[f] * v[:, None]; t = uv[T[f, 0]] * (1 - u - v)[:, None] + uv[T[f, 1]] * u[:, None] + uv[T[f, 2]] * v[:, None]
    im = np.asarray(Image.open(glob.glob(f'{d}/simready_usd/Textures/.thumbs/512x512/*_alb.png.png')[0]).convert('RGB'), float) / 255; h, wd = im.shape[:2]; c = im[np.clip(((1 - t[:, 1] % 1) * h).astype(int), 0, h - 1), np.clip((t[:, 0] % 1 * wd).astype(int), 0, wd - 1)]
    q -= (q.max(0) + q.min(0)) / 2; o = np.argsort(q.max(0) - q.min(0)); q = q[:, [o[0], o[2], o[1]]]; R[name + '.p'] = q.astype('f4'); R[name + '.c'] = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype('f4'); print(name, (q.max(0) - q.min(0)).round(3), R[name + '.c'].mean(0).round(3)) # its longest way along y
np.savez_compressed(out, **R)
