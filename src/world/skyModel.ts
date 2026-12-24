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
 * Direct sunlight's colour (linear, red = 1) with the sun `el` degrees up: noon's slightly warm white, reddened by the extra
 * air it crosses (Kasten-Young air mass; a hazy 1974 summer's extinction, less red than green than blue). 19:00 in June, 15
 * deg up: (1, 0.80, 0.50). Held below 10 air masses, about 5 deg, so the last light stays orange and not pure red.
 */
export function sunTint(el: number, out: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const e = Math.max(0.5, el), m = Math.min(10, 1 / (Math.sin((e * Math.PI) / 180) + 0.50572 * Math.pow(e + 6.07995, -1.6364))) - 1.07;
  out[0] = 1; out[1] = 0.95 * Math.exp(-0.06 * Math.max(0, m)); out[2] = 0.86 * Math.exp(-0.19 * Math.max(0, m)); return out;
}
