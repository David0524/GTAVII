import sys, numpy as np
from PIL import Image, ImageFilter
def alpha(plain, mag):
    a=np.asarray(Image.open(plain).convert('RGB'),float); b=np.asarray(Image.open(mag).convert('RGB'),float)
    k=lambda q: np.minimum(q[...,0],q[...,2])-q[...,1]
    d=k(b)-k(a); t=np.percentile(d[d>60],70) if (d>60).any() else 200
    return np.clip((d-.12*t)/(.76*t),0,1), a
