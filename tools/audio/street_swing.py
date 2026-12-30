"""How far a street swings between its quiet and its loud tenth (dB(A), eighths of a second), for real recordings and ours: python3 -I street_swing.py a.wav b.wav"""
import sys,wave,struct,json,numpy as np
def rd(p):
    b=open(p,'rb').read(); i=12; fmt=None
    while i<len(b):
        k=b[i:i+4]; n=struct.unpack('<I',b[i+4:i+8])[0]
        if k==b'fmt ': fmt=struct.unpack('<HHIIHH',b[i+8:i+24])
        if k==b'data': d=b[i+8:i+8+n]; break
        i+=8+n+(n&1)
    x=np.frombuffer(d,np.float32 if fmt[5]==32 else np.int16).astype(float)
    if fmt[5]==16:x/=32768
    return x.reshape(-1,fmt[1]),fmt[2]
def A(f):
    f=np.maximum(f,1e-3);return (12194**2*f**4)/((f**2+20.6**2)*np.sqrt((f**2+107.7**2)*(f**2+737.9**2))*(f**2+12194**2))*1.2589
def lev(x,sr,win=.125,band=None):
    n=int(win*sr); k=len(x)//n; X=np.fft.rfft(x[:k*n].reshape(k,n,-1),axis=1); f=np.fft.rfftfreq(n,1/sr); w=A(f)**2
    if band is not None: w=w*((f>=band[0])&(f<band[1]))
    return 10*np.log10((np.abs(X)**2*w[None,:,None]).sum((1,2))/n/n*2+1e-14)
if __name__=='__main__':
  for p in sys.argv[1:]:
    x,sr=rd(p); L=lev(x,sr); q=lambda a:np.percentile(L,a)
    L5=lev(x,sr,3); 
    print(f"{p.split('/')[-1]:22s} {len(x)/sr:5.0f}s L1 {q(99):6.1f} L10 {q(90):6.1f} L50 {q(50):6.1f} L90 {q(10):6.1f}  L10-L90 {q(90)-q(10):4.1f}  L1-L99 {q(99)-q(1):4.1f}  3s swing {np.percentile(L5,90)-np.percentile(L5,10):4.1f}  bands " + ' '.join(f"{b[0]}:{np.percentile(lev(x,sr,.125,b),90)-np.percentile(lev(x,sr,.125,b),10):.1f}" for b in [(60,250),(250,1000),(1000,4000),(4000,10000)]))
