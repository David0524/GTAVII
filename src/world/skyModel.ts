/**
 * CPU port of the Preetham sky that three's SkyMesh draws (no clouds, no sun disc), used to read the analytic sky's
 * brightness without a GPU readback: the HDRI keyframes (HdriSky) take their colour and structure from photographs and
 * their level from this, so exposure tuned against the analytic sky still holds.
 */
export interface PreethamParams { turbidity: number; rayleigh: number; mieCoefficient: number; mieDirectionalG: number }

const TOTAL_RAYLEIGH = [5.804542996261093e-6, 1.3562911419845635e-5, 3.0265902468824876e-5];
const MIE_CONST = [1.8399918514433978e14, 2.7798023919660528e14, 4.0790479543861094e14];

/** Radiance (linear, SkyMesh units) towards unit `dir` (y up) for unit sun direction `sun`. Writes `out`. */
export function preetham(dx: number, dy: number, dz: number, sx: number, sy: number, sz: number, p: PreethamParams, out: number[]) {
  const sunE = 1000 * Math.max(0, 1 - Math.exp(-(1.6110731556870734 - Math.acos(Math.max(-1, Math.min(1, sy)))) / 1.5));
  // sunfade uses sunPosition.y unnormalised in the shader; Atmosphere sets a unit vector, so this is ~1 - (1 - e^(y/450000)) ~ 1
  const sunfade = 1 - Math.min(1, Math.max(0, 1 - Math.exp(sy / 450000)));
  const rc = p.rayleigh - (1 - sunfade);
  const c = 0.2 * p.turbidity * 10e-18;
  const zen = Math.acos(Math.max(0, dy));
  const inv = 1 / (Math.cos(zen) + 0.15 * Math.pow(93.885 - (zen * 180) / Math.PI, -1.253));
  const sR = 8.4e3 * inv, sM = 1.25e3 * inv;
  const cosT = dx * sx + dy * sy + dz * sz;
  const rPhase = 0.05968310365946075 * (1 + Math.pow(cosT * 0.5 + 0.5, 2));
  const g = p.mieDirectionalG, g2 = g * g;
  const mPhase = 0.07957747154594767 * (1 - g2) / Math.pow(1 - 2 * g * cosT + g2, 1.5);
  const k = Math.min(1, Math.max(0, Math.pow(1 - sy, 5)));
  for (let i = 0; i < 3; i++) {
    const bR = TOTAL_RAYLEIGH[i] * rc, bM = 0.434 * c * MIE_CONST[i] * p.mieCoefficient;
    const fex = Math.exp(-(bR * sR + bM * sM));
    const ratio = (bR * rPhase + bM * mPhase) / (bR + bM);
    let lin = Math.pow(Math.max(0, sunE * ratio * (1 - fex)), 1.5);
    lin *= 1 + (Math.sqrt(Math.max(0, sunE * ratio * fex)) - 1) * k;
    out[i] = (lin + 0.1 * fex) * 0.04 + (i === 1 ? 0.0003 : i === 2 ? 0.00075 : 0);
  }
  return out;
}

/** Cosine-weighted mean radiance of the upper hemisphere (the same weighting tools/textures/hdri.py records). */
export function hemisphereMean(sample: (dx: number, dy: number, dz: number, out: number[]) => number[], out = [0, 0, 0]) {
  const c = [0, 0, 0];
  let wsum = 0;
  out[0] = out[1] = out[2] = 0;
  const NT = 10, NP = 24;
  for (let i = 0; i < NT; i++) {
    const th = ((i + 0.5) / NT) * (Math.PI / 2), w = Math.cos(th) * Math.sin(th);
    for (let j = 0; j < NP; j++) {
      const ph = ((j + 0.5) / NP) * Math.PI * 2;
      sample(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph), c);
      out[0] += c[0] * w; out[1] += c[1] * w; out[2] += c[2] * w; wsum += w;
    }
  }
  out[0] /= wsum; out[1] /= wsum; out[2] /= wsum;
  return out;
}

export const luminance = (c: ArrayLike<number>) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;

/**
 * The eye takes sunlit ground at midday for white: with a high sun the sun loses a little red and gains a little blue (asphalt read pinkish brown,
 * 2026-12-24). Low sun stays as warm as it is, and the sky's light is left alone: shade would turn to ice. [red, blue] factors.
 */
export function daylightWhite(el: number): [number, number] { const k = ramp(12, 35, el); return [1 - 0.035 * k, 1 + 0.035 * k]; }
/**
 * Direct sunlight's colour (linear, red = 1) with the sun `el` degrees up: noon's slightly warm white, reddened by the extra
 * air it crosses (Kasten-Young air mass; a hazy 1974 summer's extinction, less red than green than blue). 19:00 in June, 15
 * deg up: (1, 0.77, 0.43), as published clear-sky spectra give it for an ordinary summer day, aerosol depth 0.2 (tools/look/sunColor.py). Held below 10 air masses, about 5 deg, so the last light stays orange and not pure red.
 */
export function sunTint(el: number, out: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const e = Math.max(0.5, el), m = Math.min(10, 1 / (Math.sin((e * Math.PI) / 180) + 0.50572 * Math.pow(e + 6.07995, -1.6364))) - 1.07;
  const [r, b] = daylightWhite(el); out[0] = r; out[1] = 0.95 * Math.exp(-0.075 * Math.max(0, m)); out[2] = 0.86 * b * Math.exp(-0.25 * Math.max(0, m)); return out;
}

/** Sunlight on a surface that faces the sun against the sky's light on open ground, by the sun's height (look critic's clear-sky model, Bird and Riordan 1986,
 *  tools/look/lux.py): very clear air (aerosol depth 0.1), and an ordinary summer day (0.2). Under 1 degree by hand: the model is weakest there. */
const SUN_OVER_SKY: [el: number, clear: number, ordinary: number][] = [[-0.6, 0, 0], [0.3, 1, 0.12], [1, 1.5, 0.2], [1.75, 2, 0.4], [2.5, 2.7, 0.7], [4, 4.1, 1.4], [6, 5.4, 2.4], [9, 6.5, 3.3]];
/** `clear` 1: very clear air, 0: an ordinary day */
export function sunOverSky(el: number, clear: number): number {
  const t = SUN_OVER_SKY, of = (r: (typeof t)[number]) => r[2] + (r[1] - r[2]) * clear; if (el <= t[0][0]) return 0; if (el >= t[t.length - 1][0]) return of(t[t.length - 1]);
  let i = 1; while (el > t[i][0]) i++; const a = t[i - 1], b = t[i]; return of(a) + (of(b) - of(a)) * (el - a[0]) / (b[0] - a[0]);
}
/** 0..1 the sun up and under some 4 degrees: at such a slant dry asphalt throws a dull streak of it towards the eye */
export const grazing = (el: number): number => ramp(-0.4, 0.5, el) * (1 - ramp(2, 4.5, el));

/**
 * How bright the clear sky stands on screen (its mean, after exposure) from a low sun to night, and how far this curve holds (1: fully).
 * The analytic sky goes black at sunset, the twilight dome came up only after it and the exposure opens on top, so the evening went dark
 * by 20:28 and four times brighter by 21:00 (playtest, 2026-12-24). It falls all the way now, slowly first, as it does to an eye that adapts.
 */
export function duskSky(el: number): { level: number; hold: number } {
  const t = Math.min(1, Math.max(0, (4.5 - el) / 15.5));
  return { level: 0.3 * Math.exp(Math.log(0.0246 / 0.3) * Math.pow(t, 1.4)), hold: 1 - ramp(3.5, 5.5, el) };
}

const ramp = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/**
 * HDR look: the clear sky's light on open ground, colour and level, by the sun's height (deg). The hand-made curve it replaces fell to its lowest AT
 * sunset and rose again into blue hour, twice as bright 45 minutes later, and it turned blue only after sunset: walls stood gray under a blue
 * sky just when the lamps came on (weather's numbers, 2026-12-24). It falls all the way now, and turns blue as the sky does.
 */
export function clearSkyFill(el: number): { rgb: [number, number, number]; level: number } {
  const old = (e: number) => {
    const day = ramp(-4, 12, e), golden = 1 - ramp(2, 18, e), night = ramp(3, -7, e), late = ramp(-0.5, -3, e) * (1 - ramp(-7, -11, e)), hue = ramp(-0.5, -5, e) * (1 - ramp(-7, -11, e));
    const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t), base = mix(mix([0.6, 0.69, 0.84], [0.36, 0.41, 0.56], golden), [0.13, 0.136, 0.15], night), lum = (c: number[]) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
    // the light as it was (colour x intensity), and the colour as it should be
    const was = lum(mix(base, [0.22, 0.3, 0.55], late * 0.85)) * (1.5 * day + 0.9 * night + 0.2 + 1.1 * late + 1.4 * golden * day), c = mix(base, [0.22, 0.3, 0.55], hue * 0.85); return { c, y: lum(c), was };
  };
  // while the sun is up the light on open ground in its shade is a cool gray, blue against red 1.38 (calculated from the daylight colours for some 8,200 K, not a measured spectrum; what warm walls add is in the baked light, not here); it was 1.8 at
  // sunset, and the sidewalks lay blue under a gold sky. The blue hour comes when the sun is down (oversight, 2026-12-30)
  const o = old(el), gray = ramp(12, 5, el) * ramp(-4.5, -0.5, el), y0 = o.y; o.c = o.c.map((v, i) => v + ([0.86, 0.985, 1.16][i] * y0 - v) * gray * 0.85);
  const top = 7, end = -11; let E = o.was;
  if (el < top && el > end) { const t = (top - el) / (top - end); E = Math.exp(Math.log(old(top).was) * (1 - t) + Math.log(old(end).was) * t); } // an even fall in stops from late sun to full night: ending it at blue hour's level (-8) kept walls as bright at 21:00 as at 20:28, the exposure opening as fast (weather, 2026-12-24)
  return { rgb: o.c as [number, number, number], level: E / o.y };
}
