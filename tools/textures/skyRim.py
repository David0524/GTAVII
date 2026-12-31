#!/usr/bin/env python3
"""
The haze's colour by the angle to the sun, read from the sky photographs (weather, 2026-12-24).

Over the last 8 degrees above the horizon each keyframe's light is fitted, by azimuth from its sun, as
    away + (toward - away) * ((1 + cos) / 2)^4
which src/render/haze.ts evaluates for every ray. Both colours are written to index.json next to `horizon` and in the same units.
Reads the baked pictures, needs no download; hdri.py runs it after a bake.      python3 tools/textures/skyRim.py
"""
import json, os
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'textures', 'sky')
DEFAULT_SUN_U = 0.6  # as HdriSky.ts


def rim(k):
    a = (np.asarray(Image.open(os.path.join(OUT, k['file'])).convert('RGB')) / 255.0) ** 2.2 * k['scale']
    h, w, _ = a.shape
    band = a[int(h * (1 - 8 / 90)):int(h * (1 - 1 / 90))].mean(axis=0)
    phi = ((np.arange(w) + 0.5) / w - (k['sun']['u'] if k['sun']['found'] else DEFAULT_SUN_U)) * 2 * np.pi
    s = ((1 + np.cos(phi)) / 2) ** 4
    (slope, away), *_ = np.linalg.lstsq(np.stack([s, np.ones(w)], 1), band, rcond=None)
    # a cloud on the photograph's horizon must not turn into a black or a glowing side of the town
    mean = band.mean(axis=0)
    away = np.clip(away, 0.3 * mean, 1.3 * mean)
    toward = np.clip(away + slope, 0.6 * mean, 4 * mean)
    # around the horizon the two average to `horizon`: Atmosphere's fog colour stays the mean, whoever sets its level
    fix = np.array(k['horizon']) / (away + (toward - away) * s.mean())
    return away * fix, toward * fix


def main():
    p = os.path.join(OUT, 'index.json'); index = json.load(open(p))
    for name, k in index['keyframes'].items():
        away, toward = rim(k)
        k['away'], k['toward'] = [round(float(v), 5) for v in away], [round(float(v), 5) for v in toward]
        m = np.array(k['horizon'])
        print(f'{name:40s} away/mean {np.round(away / m, 2)}  toward/mean {np.round(toward / m, 2)}')
    json.dump(index, open(p, 'w'), indent=1)


if __name__ == '__main__':
    main()
