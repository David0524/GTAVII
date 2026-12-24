"""Color and strength of sunlight and skylight by sun height, against the game's curve (Bird and Riordan 1986 clear-sky spectra through pvlib,
CIE 1931 to linear sRGB, white = noon light on the ground). pip install pvlib colour-science"""
import numpy as np, pvlib, colour, math
from pvlib.spectrum import spectrl2
cm=colour.MSDS_CMFS['CIE 1931 2 Degree Standard Observer']; wl=cm.wavelengths; C=cm.values
M=colour.RGB_COLOURSPACES['sRGB'].matrix_XYZ_to_RGB
def rgb(w,s): return M@np.array([np.trapezoid(np.interp(wl,w,s)*C[:,i],wl) for i in range(3)])
L=lambda c: c@[.2126,.7152,.0722]
def tint(el):
    e=max(.5,el); m=min(10,1/(math.sin(math.radians(e))+.50572*(e+6.07995)**-1.6364))-1.07; k=min(1,max(0,(el-12)/23)); k=k*k*(3-2*k)
    return np.array([1-.035*k,.95*math.exp(-.06*max(0,m)),.86*(1+.035*k)*math.exp(-.19*max(0,m))])
def model(el,aod,tcwv=3.,o3=.32,alpha=1.2):
    z=90-el; am=float(pvlib.atmosphere.get_relative_airmass(z,'kastenyoung1989'))
    s=spectrl2(apparent_zenith=z,aoi=z,surface_tilt=0,ground_albedo=.18,surface_pressure=101325.,relative_airmass=am,precipitable_water=tcwv,ozone=o3,aerosol_turbidity_500nm=aod,dayofyear=175,alpha=alpha)
    w=s['wavelength']; return am,rgb(w,s['dni'].ravel()),rgb(w,s['dhi'].ravel())
for aod in (.15,.25,.4):
    am,D,S=model(72,aod); G=D*math.sin(math.radians(72))+S; W=G/L(G); L0=L(D)
    print('aod500',aod,'noon beam',np.round(D/W/(D/W)[0],2),'sky',np.round(S/W/(S/W)[0],2))
    for el in (25,20,15,12,8,5,3):
        am,d,s=model(el,aod); b=d/W; k=s/W
        print(f' el {el:2d} am {am:5.1f} beam/red {np.round(b/b[0],2)} game {np.round(tint(el)/tint(el)[0],2)} | strength vs noon {L(d)/L0:.2f} game {min(1,max(0,(el+4)/16))**2*(3-2*min(1,max(0,(el+4)/16)))*(1-.45*(1-(lambda t:t*t*(3-2*t))(min(1,max(0,(el-2)/16))))):.2f} | sky {np.round(k/L(k),2)} | wall facing sun: beam:sky(half) {L(d)*math.cos(math.radians(el))/(L(s)/2):.1f}')
print('\n== with an eye half adapted (von Kries in LMS, Bradford) to the light on the ground at that hour; aod .3')
B=colour.adaptation.CHROMATIC_ADAPTATION_TRANSFORMS['Bradford']; X=np.linalg.inv(M); T=B@X; Ti=np.linalg.inv(T)
aod=.3; am,D,S=model(72,aod); G=D*math.sin(math.radians(72))+S; W=G/L(G); L0=L(D/W)
for el in (72,45,25,20,15,12,8,5,3):
    am,d,s=model(el,aod); g=(d*math.sin(math.radians(el))+s)/W; g/=L(g)
    out=[]
    for deg in (0,.5):
        f=(T@np.ones(3))/( (1-deg)*(T@np.ones(3))+deg*(T@g)); ad=lambda c: Ti@(f*(T@(c/W)))
        b,k=ad(d),ad(s); out.append(f'beam {np.round(b/b[0],2)} sky/lum {np.round(k/L(k),2)}')
    print(f'{el:2d} raw {out[0]} | half {out[1]} | game {np.round(tint(el)/tint(el)[0],2)} | E_beam_lum {L(d/W)/L0:.2f} skyhoriz/beamnoon {L(s/W)/L0:.2f}')
