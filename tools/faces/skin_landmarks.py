"""Where the features lie on each Rocketbox head map (MIT) and on the common head's face map, found with MediaPipe FaceMesh (Apache-2.0,
a tool only: nothing of it ships). Run once; the points are kept in skin_landmarks.json, so the transfer (skins.py) needs no MediaPipe.
   python -I skin_landmarks.py <Rocketbox Adults dir> <ICT landmark json> <out.json>"""
import sys, glob, os, json, numpy as np, cv2
import mediapipe as mp
from PIL import Image
R, ICT, OUT = sys.argv[1:4]
fm = mp.solutions.face_mesh.FaceMesh(static_image_mode=True, refine_landmarks=True, min_detection_confidence=0.1)
out = {'ict': json.load(open(ICT))}
for f in sorted(glob.glob(R + '/*/Textures/*head_color.tga')):
    n = f.split('/')[-3]; im = np.asarray(Image.open(f).convert('RGB')); x0, y0, w = 524, 370, 1000; im = im[y0:y0 + w, x0:x0 + w]; L = None
    for g in (1.0, 1.6, 2.6):
        q = np.clip((im / 255.) ** (1 / g) * 255, 0, 255).astype(np.uint8); q = cv2.copyMakeBorder(cv2.resize(q, (768, 960)), 150, 150, 150, 150, cv2.BORDER_REPLICATE); r = fm.process(q)
        if r.multi_face_landmarks:
            L = np.array([[(l.x * q.shape[1] - 150) * w / 768 + x0, (l.y * q.shape[0] - 150) * w / 960 + y0] for l in r.multi_face_landmarks[0].landmark]) / 2048; break
    print(n, L is not None)
    if L is not None: out[n] = np.round(L, 5).tolist()
json.dump(out, open(OUT, 'w'))
