"""Clear-sky daylight for the hours of the 24 views in lux, with its color (Bird and Riordan 1986 spectra through pvlib). pip install pvlib colour-science"""
import numpy as np,pvlib,colour,math,warnings; warnings.filterwarnings('ignore')
from pvlib.spectrum import spectrl2
cm=colour.MSDS_CMFS['CIE 1931 2 Degree Standard Observer'];wl=cm.wavelengths;C=cm.values;M=colour.RGB_COLOURSPACES['sRGB'].matrix_XYZ_to_RGB
X=lambda w,s:np.array([np.trapezoid(np.interp(wl,w,s)*C[:,i],wl) for i in range(3)])
def m(el,aod):
    z=90-el;am=float(pvlib.atmosphere.get_relative_airmass(z,'kastenyoung1989'))
    s=spectrl2(apparent_zenith=z,aoi=z,surface_tilt=0,ground_albedo=.18,surface_pressure=101325.,relative_airmass=am,precipitable_water=3.,ozone=.32,aerosol_turbidity_500nm=aod,dayofyear=172,alpha=1.2)
    w=s['wavelength'];return X(w,s['dni'].ravel()),X(w,s['dhi'].ravel())
def cct(xyz): x,y=xyz[0]/xyz.sum(),xyz[1]/xyz.sum(); n=(x-.3320)/(.1858-y); return 449*n**3+3525*n**2+6823.3*n+5520.33
for aod in(.2,.35):
    for t,el in(('13:00',72.7),('11:00',59.9),('17:30',31.3),('19:00',14.8),('19:15',12.),('20:00',4.5)):
        d,s=m(el,aod);rd=M@d;rs=M@s
        print(aod,t,el,'sun_perp_lux',round(683*d[1]/1000)*1000,'sun_on_ground',round(683*d[1]*math.sin(math.radians(el))/100)*100,'sky',round(683*s[1]/100)*100,'sunK',round(cct(d)),'skyK',round(cct(s)),'sunRGB',np.round(rd/rd[0],2),'skyRGB',np.round(rs/rs[2],2))
