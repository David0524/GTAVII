"""The sun's and the clear sky's colour as an eye adapted to their mix sees them (weather, 2026-12-31). Calculated, not measured: a 5778 K sun
through Rayleigh air, haze (aerosol depth at 500 nm, Angstrom 1.3) and ozone's Chappuis band; what is scattered out and comes down is the sky.
CIE 1931 by Wyman's fit; adaptation: Bradford, from the mix on open level ground to D65."""
import numpy as np
W=np.arange(380,781,5.); g=lambda m,a,b:np.exp(-.5*((W-m)*np.where(W<m,a,b))**2)
X=1.056*g(599.8,.0264,.0323)+.362*g(442,.0624,.0374)-.065*g(501.1,.049,.0382); Y=.821*g(568.8,.0213,.0247)+.286*g(530.9,.0613,.0322); Z=1.217*g(437,.0845,.0278)+.681*g(459,.0385,.0725)
M=np.array([[3.2406,-1.5372,-.4986],[-.9689,1.8758,.0415],[.0557,-.204,1.057]]); B=np.array([[.8951,.2664,-.1614],[-.7502,1.7135,.0367],[.0389,-.0685,1.0296]]); D65=np.array([.95047,1,1.08883])
xyz=lambda s:np.array([(s*c).sum() for c in (X,Y,Z)])
sun=1/W**5/(np.exp(1.4388e7/(W*5778))-1); sun/=sun.max()
def rgb(v,white,adapt=1.):
    a=B@white/white[1]; k=(B@D65/a)*adapt+(1-adapt); return M@(np.linalg.inv(B)@(k*(B@v)))
def run(el,aod,adapt=1.):
    m=1/(np.sin(np.radians(el))+.50572*(el+6.07995)**-1.6364); l=W/1000
    tr=.008735*l**(-4.08); ta=aod*(l/.5)**-1.3; to=.04*np.exp(-.5*((W-600)/55)**2)
    dirn=sun*np.exp(-m*(tr+ta+to)); up=np.sin(np.radians(el))
    lost=sun*up*np.exp(-m*to)*(1-np.exp(-m*tr)); sky=.5*lost*np.exp(-m*ta*.5)+.75*sun*up*np.exp(-m*to)*np.exp(-m*tr*.5)*(1-np.exp(-m*ta*.95))
    mix=xyz(dirn*up+sky); a=rgb(xyz(dirn),mix,adapt); b=rgb(xyz(sky),mix,adapt); t=rgb(mix,mix,adapt)
    f=lambda v:f"r/g {v[0]/v[1]:.3f} b/g {v[2]/v[1]:.3f} r/b {v[0]/v[2]:.3f}"
    print(f"el {el} aod {aod} adapt {adapt}: sun {f(a)} | sky {f(b)} | sunlit ground {f(t)} | sky share {xyz(sky)[1]/mix[1]:.2f}")
if __name__=='__main__':
    for el in (70,27,15): 
        for aod in (.2,.35): run(el,aod)
    run(70,.35,.0)
