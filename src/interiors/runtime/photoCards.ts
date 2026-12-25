/**
 * Framed photographs for 'photo' art slots that name no picture (bar walls, dressers, offices: they drew as empty boards).
 * Each is an invented subject painted small in grays and enlarged, so it reads as a soft old print behind glass, never as a
 * likeness: a fighter under ring lights, a crew in two rows, a liner in harbor, an elevated avenue, a portrait in a hat,
 * a racehorse, a storefront with its owner. No real person or place. Few variants, shared by all rooms.
 */
import * as THREE from 'three/webgpu';

type G = CanvasRenderingContext2D;
const KINDS = 7, SEEDS = 3;
const rnd = (seed: number) => { let h = seed * 2654435761 >>> 0; return () => { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return h / 4294967296; }; };
const gray = (v: number, a = 1) => { const q = Math.round(Math.max(0, Math.min(255, v))); return `rgba(${q},${q},${q},${a})`; };
const blob = (g: G, x: number, y: number, rx: number, ry: number, c: string, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); };
const limb = (g: G, p: number[], w: number, c: string) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.stroke(); };
const grad = (g: G, w: number, h: number, a: number, b: number) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, gray(a)); q.addColorStop(1, gray(b)); g.fillStyle = q; g.fillRect(0, 0, w, h); };
const head = (g: G, x: number, y: number, r: number, tone: number, hat: number) => { blob(g, x, y, r * 0.78, r, gray(tone)); blob(g, x + r * 0.25, y + r * 0.1, r * 0.5, r * 0.85, gray(tone - 45, 0.55)); if (hat > 0.45) { blob(g, x, y - r * 0.62, r * 1.45, r * 0.24, gray(50)); g.fillStyle = gray(58); g.fillRect(x - r * 0.8, y - r * 1.4, r * 1.6, r * 0.8); } else blob(g, x, y - r * 0.6, r * 0.82, r * 0.5, gray(48)); };

function subject(g: G, w: number, h: number, kind: number, r: () => number) {
  const u = Math.min(w, h);
  if (kind === 0) {   // a fighter, guard up, ropes behind, one hard light from above
    grad(g, w, h, 26, 60); const L = g.createRadialGradient(w * 0.5, h * 0.05, 2, w * 0.5, h * 0.3, h * 0.8); L.addColorStop(0, gray(210, 0.75)); L.addColorStop(1, gray(60, 0)); g.fillStyle = L; g.fillRect(0, 0, w, h);
    for (const y of [0.55, 0.66, 0.77]) limb(g, [0, h * y, w, h * (y + 0.02)], u * 0.014, gray(170)); g.fillStyle = gray(150); g.fillRect(0, h * 0.9, w, h * 0.1);
    const x = w * (0.46 + r() * 0.08), s = h; limb(g, [x - s * 0.03, s * 0.64, x - s * 0.1, s * 0.78, x - s * 0.09, s * 0.93], s * 0.055, gray(178)); limb(g, [x + s * 0.04, s * 0.64, x + s * 0.1, s * 0.79, x + s * 0.13, s * 0.94], s * 0.055, gray(160));
    blob(g, x, s * 0.43, s * 0.085, s * 0.14, gray(196)); blob(g, x + s * 0.035, s * 0.45, s * 0.045, s * 0.12, gray(135, 0.6)); g.fillStyle = gray(228); g.fillRect(x - s * 0.085, s * 0.55, s * 0.17, s * 0.13);
    limb(g, [x - s * 0.08, s * 0.34, x - s * 0.13, s * 0.45, x - s * 0.06, s * 0.3], s * 0.042, gray(186)); limb(g, [x + s * 0.08, s * 0.34, x + s * 0.12, s * 0.44, x + s * 0.03, s * 0.33], s * 0.042, gray(170)); blob(g, x - s * 0.055, s * 0.285, s * 0.036, s * 0.036, gray(40)); blob(g, x + s * 0.03, s * 0.315, s * 0.036, s * 0.036, gray(46)); head(g, x, s * 0.215, s * 0.055, 200, 0);
  } else if (kind === 1) {   // a crew or a ball team in two rows before a brick wall
    grad(g, w, h, 150, 120); for (let y = 0; y < h * 0.7; y += u * 0.05) limb(g, [0, y, w, y], 0.6, gray(110)); g.fillStyle = gray(140); g.fillRect(0, h * 0.8, w, h * 0.2);
    const n = Math.max(4, Math.round(w / u * 5)), shirt = 90 + r() * 110; for (const [yy, m, sc] of [[0.36, n, 0.9], [0.52, n - 1, 1]] as [number, number, number][]) for (let q = 0; q < m; q++) { const x = w * (q + 0.5 + (m < n ? 0.5 : 0)) / n, s = h * 0.33 * sc; blob(g, x, h * yy + s * 0.62, w / n * 0.42, s * 0.55, gray(shirt + r() * 24)); head(g, x, h * yy, s * 0.17, 188 + r() * 24, r()); }
    g.fillStyle = gray(60); g.fillRect(w * 0.4, h * 0.84, w * 0.2, h * 0.08);
  } else if (kind === 2) {   // a liner in the harbor, tugs, low skyline
    grad(g, w, h, 205, 165); for (let x = 0; x < w; x += u * 0.07) { const t = u * (0.08 + r() * 0.24); g.fillStyle = gray(150 + r() * 14); g.fillRect(x, h * 0.62 - t, u * 0.06, t); }
    g.fillStyle = gray(108); g.fillRect(0, h * 0.62, w, h * 0.38); const y = h * 0.62; g.fillStyle = gray(34); g.beginPath(); g.moveTo(w * 0.12, y - u * 0.1); g.lineTo(w * 0.93, y - u * 0.13); g.lineTo(w * 0.86, y + u * 0.07); g.lineTo(w * 0.17, y + u * 0.07); g.fill();
    g.fillStyle = gray(214); g.fillRect(w * 0.25, y - u * 0.2, w * 0.5, u * 0.09); for (const q of [0.34, 0.47, 0.6]) { g.fillStyle = gray(60); g.fillRect(w * q, y - u * 0.4, u * 0.075, u * 0.21); blob(g, w * q + u * 0.16, y - u * 0.46, u * 0.16, u * 0.05, gray(120, 0.45)); }
    for (let q = 0; q < 26; q++) limb(g, [r() * w, h * (0.7 + r() * 0.3), r() * w, h * (0.7 + r() * 0.3)].map((v, i, a) => (i === 2 ? a[0] + u * 0.12 : i === 3 ? a[1] : v)), 0.8, gray(150, 0.6));
  } else if (kind === 3) {   // under the elevated: the street running away between tenements
    grad(g, w, h, 214, 190); for (const s of [-1, 1]) { g.fillStyle = gray(s < 0 ? 74 : 104); g.beginPath(); g.moveTo(w / 2 + s * w * 0.5, 0); g.lineTo(w / 2 + s * w * 0.09, h * 0.4); g.lineTo(w / 2 + s * w * 0.09, h * 0.58); g.lineTo(w / 2 + s * w * 0.5, h); g.fill(); for (let q = 0; q < 14; q++) { const d = r(), x = w / 2 + s * w * (0.13 + d * 0.36), t = 0.2 + d * 0.8; g.fillStyle = gray(s < 0 ? 38 : 62); g.fillRect(x, h * (0.45 - t * 0.38 * r()), u * 0.035 * t, u * 0.06 * t); } }
    g.fillStyle = gray(150); g.beginPath(); g.moveTo(w * 0.42, h * 0.57); g.lineTo(w * 0.58, h * 0.57); g.lineTo(w * 0.95, h); g.lineTo(w * 0.05, h); g.fill(); g.fillStyle = gray(38); g.beginPath(); g.moveTo(w * 0.44, h * 0.42); g.lineTo(w * 0.56, h * 0.42); g.lineTo(w * 0.86, h * 0.16); g.lineTo(w * 0.14, h * 0.16); g.fill();
    for (const s of [-1, 1]) for (const t of [0.12, 0.2, 0.34]) limb(g, [w / 2 + s * w * t, h * (0.42 - t * 0.6), w / 2 + s * w * t, h * (0.55 + t * 1.1)], u * 0.03 * (t * 4), gray(34)); for (let q = 0; q < 5; q++) { const t = 0.3 + r() * 0.7, x = w * (0.3 + r() * 0.4); blob(g, x, h * (0.6 + t * 0.22), u * 0.05 * t, u * 0.035 * t, gray(40)); }
  } else if (kind === 4) {   // a studio portrait
    grad(g, w, h, 120, 70); const L = g.createRadialGradient(w * 0.4, h * 0.35, 2, w * 0.5, h * 0.45, u * 0.7); L.addColorStop(0, gray(190, 0.7)); L.addColorStop(1, gray(70, 0)); g.fillStyle = L; g.fillRect(0, 0, w, h);
    const x = w * 0.5, s = u; blob(g, x, h * 0.5 + s * 0.42, s * 0.36, s * 0.3, gray(52)); g.fillStyle = gray(214); g.beginPath(); g.moveTo(x - s * 0.07, h * 0.5 + s * 0.14); g.lineTo(x + s * 0.07, h * 0.5 + s * 0.14); g.lineTo(x, h * 0.5 + s * 0.38); g.fill(); limb(g, [x, h * 0.5 + s * 0.17, x, h * 0.5 + s * 0.36], s * 0.03, gray(40)); limb(g, [x, h * 0.5 + s * 0.05, x, h * 0.5 + s * 0.15], s * 0.1, gray(165)); head(g, x, h * 0.5 - s * 0.06, s * 0.17, 206, r());
  } else if (kind === 5) {   // a horse and rider at the rail
    grad(g, w, h, 200, 176); g.fillStyle = gray(120); g.fillRect(0, h * 0.48, w, h * 0.1); g.fillStyle = gray(158); g.fillRect(0, h * 0.58, w, h * 0.42); limb(g, [0, h * 0.52, w, h * 0.52], u * 0.02, gray(236));
    const x = w * 0.5, y = h * 0.54, s = u, c = gray(48 + r() * 40); blob(g, x, y, s * 0.2, s * 0.085, c); limb(g, [x + s * 0.16, y - s * 0.03, x + s * 0.27, y - s * 0.17, x + s * 0.35, y - s * 0.13], s * 0.065, c); limb(g, [x - s * 0.19, y - s * 0.03, x - s * 0.29, y + s * 0.06], s * 0.025, c);
    for (const [a, b, d] of [[-0.15, -0.24, 0.24], [-0.12, -0.07, 0.25], [0.13, 0.2, 0.24], [0.15, 0.28, 0.17]]) limb(g, [x + s * a, y + s * 0.04, x + s * (a + b) / 2, y + s * 0.13, x + s * b, y + s * d], s * 0.026, c); limb(g, [x - s * 0.01, y - s * 0.1, x + s * 0.06, y - s * 0.19], s * 0.065, gray(222)); blob(g, x + s * 0.09, y - s * 0.24, s * 0.034, s * 0.034, gray(60));
  } else {   // a storefront, the owner in an apron in the doorway
    grad(g, w, h, 130, 110); g.fillStyle = gray(52); g.fillRect(w * 0.05, h * 0.18, w * 0.9, h * 0.13); for (let q = 0; q < 9; q++) { g.fillStyle = gray(214); g.fillRect(w * (0.16 + q * 0.077), h * 0.215, w * 0.045, h * 0.06); }
    for (const [a, b] of [[0.08, 0.4], [0.6, 0.92]]) { g.fillStyle = gray(70); g.fillRect(w * a, h * 0.36, w * (b - a), h * 0.42); for (let q = 0; q < 10; q++) { g.fillStyle = gray(110 + r() * 110); g.fillRect(w * (a + 0.02 + (q % 5) * (b - a - 0.04) / 5), h * (0.6 + Math.floor(q / 5) * 0.09), w * 0.04, h * 0.07); } } g.fillStyle = gray(34); g.fillRect(w * 0.42, h * 0.34, w * 0.16, h * 0.55); g.fillStyle = gray(160); g.fillRect(0, h * 0.88, w, h * 0.12);
    const s = h; limb(g, [w * 0.5, s * 0.58, w * 0.5, s * 0.86], s * 0.09, gray(216)); limb(g, [w * 0.5 - s * 0.05, s * 0.56, w * 0.5 + s * 0.05, s * 0.62], s * 0.04, gray(190)); head(g, w * 0.5, s * 0.48, s * 0.045, 196, r());
  }
}

const cache = new Map<string, THREE.CanvasTexture>();
/** The print for a slot: subject and print chosen from its id, shape rounded to portrait, square or landscape. */
export function photoTexture(id: string, aspect: number): THREE.Texture {
  let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  const shape = aspect < 0.88 ? 0 : aspect > 1.14 ? 2 : 1, kind = h % KINDS, seed = (h >>> 8) % SEEDS, key = `photo:${kind}:${seed}:${shape}`, hit = cache.get(key); if (hit) return hit;
  const [W, H] = [[192, 256], [224, 224], [256, 192]][shape], cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!, r = rnd(kind * 31 + seed * 7 + shape + 1);
  const sw = Math.round(W * 0.42), sh = Math.round(H * 0.42), sm = document.createElement('canvas'); sm.width = sw; sm.height = sh; subject(sm.getContext('2d')!, sw, sh, kind, r);
  const mat = seed === 2 ? 0 : Math.round(Math.min(W, H) * 0.07); g.fillStyle = '#cfc4a6'; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(sm, mat, mat, W - 2 * mat, H - 2 * mat);
  const im = g.getImageData(mat, mat, W - 2 * mat, H - 2 * mat), d = im.data, iw = im.width, ih = im.height;   // an old print: lifted blacks, yellowed whites, grain, darker corners
  for (let k = 0; k < d.length; k += 4) { const x = (k / 4) % iw / iw - 0.5, y = Math.floor(k / 4 / iw) / ih - 0.5, v = Math.max(0, Math.min(1, d[k] / 255 * (1 - (x * x + y * y) * 0.55) + (r() - 0.5) * 0.07)), t = 0.1 + v * 0.8; d[k] = 255 * t * 0.97; d[k + 1] = 255 * t * 0.9; d[k + 2] = 255 * t * 0.74; }
  g.putImageData(im, mat, mat); if (seed === 1 && (kind === 0 || kind === 4 || kind === 5)) { g.strokeStyle = 'rgba(28,30,60,0.8)'; g.lineWidth = 1.6; g.beginPath(); let x = W * 0.5, y = H * 0.85; g.moveTo(x, y); for (let q = 0; q < 16; q++) { const nx = x + W * 0.022, ny = H * 0.85 + (r() - 0.6) * H * 0.07; g.quadraticCurveTo(x + W * 0.02, y - H * 0.03, nx, ny); x = nx; y = ny; } g.stroke(); }   // signed across the corner
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.name = key; cache.set(key, t); return t;
}
export const releasePhotos = (t: THREE.Texture) => { for (const [k, v] of cache) if (v === t) cache.delete(k); };
