/** The moon over Manhattan by the calendar (weather, 2026-12-30): where it stands, how much of it is lit, and what light it gives.
 *  The largest terms of the lunar theory (Meeus, Astronomical Algorithms, chapter 47): a few tenths of a degree. */
import { NYC, UTC_OFFSET_HOURS_1974 } from './Clock';
const RAD = Math.PI / 180, S = (d: number) => Math.sin(d * RAD), C = (d: number) => Math.cos(d * RAD);
export interface Moon { azimuth: number; /** degrees, as seen from the street */ elevation: number; /** 0 new .. 1 full */ lit: number; /** on a surface facing it, clear sky */ lux: number }
export function moonAt(date: string, localMinutes: number, lat = NYC.lat, lon = NYC.lon): Moon {
  const d = new Date(`${date}T00:00:00Z`); d.setUTCSeconds(Math.round((localMinutes - UTC_OFFSET_HOURS_1974 * 60) * 60));
  const n = d.getTime() / 86400000 + 2440587.5 - 2451545.0, T = n / 36525;
  const Lp = 218.3164477 + 481267.88123421 * T, D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, Mp = 134.9633964 + 477198.8675055 * T, F = 93.272095 + 483202.0175233 * T;
  const lam = Lp + 6.289 * S(Mp) + 1.274 * S(2 * D - Mp) + 0.658 * S(2 * D) + 0.214 * S(2 * Mp) - 0.186 * S(M) - 0.114 * S(2 * F) + 0.059 * S(2 * D - 2 * Mp) + 0.057 * S(2 * D - M - Mp) + 0.053 * S(2 * D + Mp) + 0.046 * S(2 * D - M) - 0.041 * S(M - Mp) - 0.035 * S(D) - 0.031 * S(M + Mp);
  const bet = 5.128 * S(F) + 0.281 * S(Mp + F) + 0.278 * S(Mp - F) + 0.173 * S(2 * D - F) + 0.055 * S(2 * D + F - Mp) + 0.046 * S(2 * D - F - Mp) + 0.033 * S(2 * D + F);
  const par = 0.9508 + 0.0518 * C(Mp) + 0.0095 * C(2 * D - Mp) + 0.0078 * C(2 * D) + 0.0028 * C(2 * Mp);
  const eps = 23.439 - 0.0000004 * n, dec = Math.asin(S(bet) * C(eps) + C(bet) * S(eps) * S(lam)), ra = Math.atan2(S(lam) * C(eps) - Math.tan(bet * RAD) * S(eps), C(lam));
  const ha = ((18.697374558 + 24.06570982441908 * n) % 24) * 15 * RAD + lon * RAD - ra, phi = lat * RAD;
  const high = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha)), el = high / RAD - par * Math.cos(high); // (it is near enough that the street sees it a degree lower than the earth's middle does)
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(ha));
  const sun = 280.46 + 0.9856474 * n + 1.915 * S(M) + 0.02 * S(2 * M), i = 180 - Math.acos(Math.max(-1, Math.min(1, C(bet) * C(lam - sun)))) / RAD; // phase angle: 0 at full moon
  // its brightness falls far faster than its lit part (Allen's phase law), and near the horizon the air takes most of it
  const air = el > -0.5 ? Math.min(38, 1 / (Math.sin(Math.max(el, 0) * RAD) + 0.50572 * Math.pow(Math.max(el, 0) + 6.07995, -1.6364))) : 99;
  return { azimuth: (az / RAD + 360) % 360, elevation: el, lit: (1 + C(i)) / 2, lux: el > -0.5 ? 0.27 * Math.pow(10, -0.4 * (0.026 * i + 4e-9 * i ** 4)) * Math.pow(10, -0.4 * 0.3 * air) : 0 };
}
