/**
 * The deep cornices of the 1890s to 1920s, which close a building against the sky: a molded band, brackets under a slab that stands 0.8 to 2 m out, a curved lip,
 * on some a balustrade over it. And the giant arches two storeys high that go under them. After the Park Service's photographs of the Flatiron, 1979.
 */
import { frame, type Kit, type MatKey } from './kit';
import { watertank, roofvent } from './props';
export interface DeepCornice { /** between bracket centers, m */ pitch?: number; /** a balustrade this high on the lip, a pedestal every `bay` m */ rail?: number; bay?: number }
/** `y` its foot, `h` its height without the balustrade; `e0`, `e1` how much farther the lip runs than the wall at either end (a miter) */
export function deepCornice(k: Kit, L: number, y: number, h: number, proj: number, e0: number, e1: number, M: MatKey, o: DeepCornice, lod: 0 | 1 | 2, short = false) {
  const at = (q: number) => y + h * q, part = (q: number): [number, number] => [-e0 * q, L + e1 * q], slab0 = at(0.6), slab1 = at(0.78), [a, b] = part(1), [f0, f1] = part(0.12 / proj);
  k.grime = 0.85; k.box(M, f0, f1, y, at(0.13), 0, 0.12, ['back'], 1, 0.6); k.grime = 0.72; k.wall(M, 0, L, at(0.13), slab0, 0.02, [0.8, 0.8, 0.5, 0.5]);
  // the slab, its underside in its own shade, the lip
  k.grime = 0.95; k.box(M, a, b, slab0, slab1, 0, proj, ['back', 'bottom'], 1, 0.8); k.poly(M, [[0, slab0, 0], [L, slab0, 0], [b, slab0, proj], [a, slab0, proj]], [0, -1, 0], [0.3, 0.3, 0.42, 0.42]);
  const lip = 0.16 * proj, x0 = -e0 * (1 + lip / proj), x1 = L + e1 * (1 + lip / proj);
  k.grime = 0.9; k.poly(M, [[a, slab1, proj], [b, slab1, proj], [x1, at(1), proj + lip], [x0, at(1), proj + lip]], [0, -0.35, 0.94]); k.grime = 0.8; k.poly(M, [[x0, at(1), proj + lip], [x1, at(1), proj + lip], [L, at(1), 0], [0, at(1), 0]], [0, 1, 0]);
  if (lod < 2) {
    const n = short ? 1 : Math.max(1, Math.round(L / (o.pitch ?? 1.15))), w = short ? Math.min(0.26, L * 0.5) : 0.34;
    for (let i = 0; i < n; i++) { const s = ((i + 0.5) * L) / n; k.grime = 0.72; k.box(M, s - w / 2, s + w / 2, at(0.42), slab0, 0.02, proj * 0.82, ['back', 'top'], 0.9, 0.5); k.box(M, s - w / 2, s + w / 2, at(0.2), at(0.42), 0.02, proj * 0.36, ['back', 'top'], 0.8, 0.55); }
    if (!short) for (let s = 0.2; s < L - 0.2; s += lod ? 0.8 : 0.4) { k.grime = 0.85; k.box(M, s, s + (lod ? 0.4 : 0.2), at(0.145), at(0.2), 0.02, 0.16, ['back', 'top'], 1, 0.6); } // dentils
  }
  if (o.rail) {
    const d1 = proj * 0.86, d0 = d1 - 0.42, t = at(1), H = o.rail, q0 = -e0 * (d1 / proj), q1 = L + e1 * (d1 / proj), N = short ? 0 : Math.max(1, Math.round(L / (o.bay ?? 5)));
    k.grime = 0.92; k.box(M, q0, q1, t, t + H * 0.2, d0, d1, ['bottom'], 1, 0.8); k.box(M, q0, q1, t + H * 0.8, t + H, d0 - 0.04, d1 + 0.05, [], 1, 0.7);
    if (short) k.box(M, q0, q1, t + H * 0.2, t + H * 0.8, d0 + 0.04, d1 - 0.04, ['top', 'bottom'], 0.95, 0.85);
    else {
      for (let i = 0; i <= N; i++) { const s = Math.min(q1 - 0.5, Math.max(q0 + 0.5, q0 + ((q1 - q0) * i) / N)); k.box(M, s - 0.5, s + 0.5, t + H * 0.2, t + H + 0.06, d0 - 0.06, d1 + 0.08, ['bottom'], 1, 0.85); }
      if (lod === 2) { k.grime = 0.5; k.box(M, q0, q1, t + H * 0.2, t + H * 0.8, d1 - 0.3, d1 - 0.1, ['top', 'bottom', 'left', 'right'], 0.5, 0.5); } // (from afar the balusters are a gray band)
      else for (let i = 0; i < N; i++) { const s0 = q0 + ((q1 - q0) * i) / N + 0.6, s1 = q0 + ((q1 - q0) * (i + 1)) / N - 0.6, c = Math.max(1, Math.round((s1 - s0) / 0.4)); for (let j = 0; j < c; j++) { const s = s0 + ((j + 0.5) * (s1 - s0)) / c; k.grime = 0.85; k.box(M, s - 0.1, s + 0.1, t + H * 0.2, t + H * 0.8, d1 - 0.3, d1 - 0.1, ['top', 'bottom'], 0.9, 0.75); } }
    }
  }
  k.grime = 1;
}
/** between giant arches: a pilaster with a capital, a round medallion and a cartouche under it. `s` its middle, `w` its width */
export function giantPier(k: Kit, s: number, w: number, y0: number, y1: number, M: MatKey, lod: 0 | 1 | 2) {
  const H = y1 - y0, d = 0.24; k.grime = 0.95; k.box(M, s - w / 2, s + w / 2, y0, y1, 0, d, ['back', 'top', 'bottom'], 1, 0.85); if (lod === 2) return;
  k.grime = 0.9; k.box(M, s - w / 2 - 0.1, s + w / 2 + 0.1, y1 - H * 0.07, y1, 0, d + 0.12, ['back', 'top'], 1, 0.5); k.box(M, s - w / 2 - 0.06, s + w / 2 + 0.06, y0, y0 + H * 0.05, 0, d + 0.08, ['back', 'bottom'], 1, 0.7);
  k.grime = 0.8; k.lathe(M, [s, y0 + H * 0.66, d], [0, 0, 1], [[w * 0.36, 0], [w * 0.36, 0.07], [w * 0.27, 0.1], [w * 0.24, 0.05], [w * 0.1, 0.12]], lod ? 10 : 16, [false, true]);
  k.box(M, s - w * 0.26, s + w * 0.26, y0 + H * 0.2, y0 + H * 0.46, d, d + 0.08, ['back'], 0.95, 0.6); k.box(M, s - w * 0.14, s + w * 0.14, y0 + H * 0.12, y0 + H * 0.2, d, d + 0.06, ['back'], 0.9, 0.6);
}
/** the metalwork of a giant arch: two mullions and a dark panel where the floor between its two storeys is */
export function giantSash(k: Kit, s0: number, s1: number, y0: number, spring: number, d: number, lod: 0 | 1 | 2) {
  const w = s1 - s0, m = (y0 + spring) / 2 + 0.35, r = w / 2; k.col = [0.05, 0.05, 0.048]; k.grime = 0.95;
  k.wall('paint', s0, s1, m - 0.55, m + 0.55, d); k.wall('paint', s0, s1, spring - 0.09, spring + 0.09, d + 0.01);
  for (const q of [1 / 3, 2 / 3]) { const s = s0 + w * q, h = spring + Math.sqrt(Math.max(0, r * r - (s - (s0 + r)) ** 2)) - 0.02; if (lod < 2) k.box('paint', s - 0.06, s + 0.06, y0, h, d - 0.02, d + 0.05, ['back', 'top', 'bottom']); else k.wall('paint', s - 0.06, s + 0.06, y0, h, d + 0.01); }
  k.col = null; k.grime = 1;
}

/** What stands on the Flatiron's roof, seen from the air in the opening's first picture: three sawtooth skylights over the studios of the penthouse, the elevators'
 *  machine room with the water tank beside it, a stair head toward the prow, vents, patches in the tar. `y` the big roof, `top` the penthouse's own height */
export function flatironRoof(k: Kit, y: number, top: number, lod: 0 | 1 | 2, shadow: boolean) {
  const M: MatKey = lod === 2 ? 'paint' : 'roofkit', at = (x: number, h: number, z: number) => { k.f = frame(x, y + h, z, 1, 0, 0, 1); }, tar: [number, number, number] = [0.06, 0.057, 0.054], wall: [number, number, number] = [0.36, 0.32, 0.26];
  const house = (x: number, h: number, z: number, w: number, d: number, H: number) => { at(x, h, z); k.col = wall; k.grime = 0.85; k.box(M, -w / 2, w / 2, 0, H, -d / 2, d / 2, ['bottom', 'top'], 1, 0.75); k.col = tar; k.box(M, -w / 2 - 0.12, w / 2 + 0.12, H, H + 0.16, -d / 2 - 0.12, d / 2 + 0.12, [], 1, 1); if (shadow) k.box('shadow', -w / 2, w / 2, 0, H + 0.16, -d / 2, d / 2, ['bottom']); };
  house(9.6, top, 36, 11, 6.5, 3.2); house(1.2, 0, -1.5, 2.8, 3.4, 2.5);
  for (const z of [9.5, 14.5, 19.5]) { // steep glass to the north, a tarred slope to the south
    const w = 3.2 + (z - 9.5) * 0.36, x = 2.35 + (z - 9.5) * 0.2; at(x, top, z); k.grime = 0.9;
    k.col = [0.2, 0.235, 0.24]; k.poly(M, [[w / 2, 0, -0.9], [-w / 2, 0, -0.9], [-w / 2, 1.5, -0.1], [w / 2, 1.5, -0.1]], [0, 0.47, -0.88]); k.col = tar; k.poly(M, [[-w / 2, 0, 2], [w / 2, 0, 2], [w / 2, 1.5, -0.1], [-w / 2, 1.5, -0.1]], [0, 0.81, 0.58]);
    k.col = wall; for (const q of [-1, 1]) k.poly(M, q < 0 ? [[-w / 2, 0, -0.9], [-w / 2, 0, 2], [-w / 2, 1.5, -0.1]] : [[w / 2, 0, 2], [w / 2, 0, -0.9], [w / 2, 1.5, -0.1]], [q, 0, 0]);
    if (lod < 2) { k.col = [0.1, 0.11, 0.1]; const n = Math.round(w / 0.8); for (let i = 0; i <= n; i++) { const s = -w / 2 + (i * w) / n; k.bar(M, [s, 0.03, -0.92], [s, 1.52, -0.12], 0.05); } }
  }
  at(8, top, 27.5); if (lod < 2) watertank(k, lod, 1, { r: 2.3, legH: 3.4, tankH: 4 });
  else { k.col = [0.13, 0.12, 0.11]; k.box(M, -1.4, 1.4, 0, 3.4, -1.4, 1.4, ['bottom'], 0.5, 0.5); k.col = [0.26, 0.2, 0.14]; k.lathe(M, [0, 3.4, 0], [0, 1, 0], [[2.3, 0], [2.3, 4]], 8, [true, false]); k.col = [0.18, 0.14, 0.1]; k.lathe(M, [0, 7.4, 0], [0, 1, 0], [[2.45, 0], [0.08, 1.4]], 8, [true, false]); }
  if (shadow) { at(8, top, 27.5); k.box('shadow', -1.7, 1.7, 3.2, 8, -1.7, 1.7, ['bottom']); }
  if (lod < 2) {
    [[-1.9, 12], [-2, 27], [15.5, 32], [11.2, 19], [5.6, 2.5], [21, 43]].forEach(([x, z], i) => { at(x, 0, z); roofvent(k, lod, i); });
    [[0.6, 2, 3.4, 2.2], [-2.1, 19, 1.8, 5], [-2, 36, 1.7, 3.2], [12.2, 23, 2, 4.4], [9, 43.2, 5, 1.8]].forEach(([x, z, w, d], i) => { at(x, 0.02, z); k.col = i % 2 ? [0.035, 0.033, 0.032] : [0.1, 0.096, 0.09]; k.poly(M, [[-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2]], [0, 1, 0]); });
  }
  k.col = null; k.grime = 1;
}
/** a small balcony under a window: a slab on two scrolled brackets, a rail of iron bars */
export function balconet(k: Kit, s0: number, s1: number, y: number, M: MatKey, lod: 0 | 1 | 2) {
  const a = s0 - 0.28, b = s1 + 0.28, D = 0.7; k.grime = 0.9; k.box(M, a, b, y - 0.24, y, 0, D, ['back'], 1, 0.45); k.col = [0.045, 0.045, 0.045];
  if (lod === 2) { k.box('paint', a + 0.04, b - 0.04, y + 0.78, y + 0.86, D - 0.1, D - 0.04, ['back']); k.col = null; return; }
  k.col = null; for (const s of [a + 0.24, b - 0.24]) { k.grime = 0.75; k.box(M, s - 0.11, s + 0.11, y - 0.52, y - 0.24, 0, D * 0.72, ['back', 'top'], 0.9, 0.5); k.box(M, s - 0.1, s + 0.1, y - 0.85, y - 0.52, 0, D * 0.32, ['back', 'top'], 0.85, 0.5); }
  k.col = [0.045, 0.045, 0.045]; k.grime = 1; const p = [a + 0.05, b - 0.05], d = D - 0.07; k.box('paint', p[0], p[1], y + 0.82, y + 0.87, d - 0.03, d + 0.03); for (const s of p) k.box('paint', s - 0.025, s + 0.025, y + 0.82, y + 0.87, 0, d, ['back', 'front']);
  const n = Math.max(3, Math.round((p[1] - p[0]) / (lod ? 0.3 : 0.15))), t = lod ? 0.03 : 0.022; for (let i = 0; i <= n; i++) { const s = p[0] + ((p[1] - p[0]) * i) / n; k.box('paint', s - t / 2, s + t / 2, y, y + 0.82, d - t / 2, d + t / 2, ['back', 'top', 'bottom']); }
  if (!lod) for (const s of p) for (const q of [0.2, 0.4]) k.box('paint', s - t / 2, s + t / 2, y, y + 0.82, q - t / 2, q + t / 2, ['top', 'bottom']);
  k.col = null;
}
/** what stands on a big flat roof, in map coordinates: 'h' a brick machine house (w, d, height), 't' a water tank (its radius), 'c' a boiler stack (its side, _, height), 'v' a vent,
 *  'd' a run of duct (w, d, height), 'p' a patch in the tar (w, d) */
export type RoofThing = ['h' | 't' | 'c' | 'v' | 'd' | 'p', number, number, number?, number?, number?];
export function roofLife(k: Kit, y: number, things: RoofThing[], lod: 0 | 1 | 2, shadow: boolean) {
  const M: MatKey = lod === 2 ? 'paint' : 'roofkit', tar: [number, number, number] = [0.06, 0.057, 0.054];
  things.forEach(([t, x, z, a = 2, b = 2, c = 3], i) => {
    k.f = frame(x, y, z, 1, 0, 0, 1); k.col = null; k.grime = 0.9;
    if (t === 'h') { k.col = i % 2 ? [0.29, 0.2, 0.15] : [0.33, 0.3, 0.25]; k.box(M, -a / 2, a / 2, 0, c, -b / 2, b / 2, ['bottom', 'top'], 1, 0.75); k.col = tar; k.box(M, -a / 2 - 0.15, a / 2 + 0.15, c, c + 0.22, -b / 2 - 0.15, b / 2 + 0.15, [], 1, 0.9);
      if (lod < 2) { k.col = [0.05, 0.052, 0.055]; for (const e of [-1, 1]) for (let q = 0; q < Math.floor(a / 3.2); q++) { const s = (q + 0.5 - Math.floor(a / 3.2) / 2) * 3; k.box(M, s - 0.6, s + 0.6, c * 0.42, c * 0.78, e * b / 2 - 0.02, e * b / 2 + 0.02, []); } } if (shadow) k.box('shadow', -a / 2, a / 2, 0, c + 0.2, -b / 2, b / 2, ['bottom']); }
    else if (t === 't') { if (lod < 2) watertank(k, lod, i, { r: a, legH: 3.6, tankH: 4.3 }); else { k.col = [0.13, 0.12, 0.11]; k.box(M, -a * 0.6, a * 0.6, 0, 3.6, -a * 0.6, a * 0.6, ['bottom'], 0.5, 0.5); k.col = [0.26, 0.2, 0.14]; k.lathe(M, [0, 3.6, 0], [0, 1, 0], [[a, 0], [a, 4.3]], 8, [true, false]); k.lathe(M, [0, 7.9, 0], [0, 1, 0], [[a * 1.08, 0], [0.08, 1.45]], 8, [true, false]); } if (shadow) k.box('shadow', -a * 0.75, a * 0.75, 3.4, 8.4, -a * 0.75, a * 0.75, ['bottom']); }
    else if (t === 'c') { k.col = [0.3, 0.19, 0.14]; k.box(M, -a / 2, a / 2, 0, c, -a / 2, a / 2, ['bottom'], 0.5, 0.95); k.col = [0.4, 0.38, 0.34]; k.box(M, -a / 2 - 0.12, a / 2 + 0.12, c, c + 0.25, -a / 2 - 0.12, a / 2 + 0.12, [], 0.6, 0.6); if (shadow) k.box('shadow', -a / 2, a / 2, 0, c, -a / 2, a / 2, ['bottom']); }
    else if (t === 'd') { k.col = [0.36, 0.37, 0.36]; k.box(M, -a / 2, a / 2, 0.35, 0.35 + c, -b / 2, b / 2, ['bottom'], 0.9, 0.6); }
    else if (lod < 2 && t === 'v') roofvent(k, lod, i);
    else if (lod < 2 && t === 'p') { k.col = i % 2 ? [0.035, 0.033, 0.032] : [0.1, 0.096, 0.09]; k.poly(M, [[-a / 2, 0.03, b / 2], [a / 2, 0.03, b / 2], [a / 2, 0.03, -b / 2], [-a / 2, 0.03, -b / 2]], [0, 1, 0]); }
  }); k.col = null; k.grime = 1;
}
/** The Fifth Avenue middle of 200 Fifth: three bays that stand forward two storeys high between granite half-columns, an arch over the entrance in the middle one. `s` are the columns' places
 *  along the wall (on the shop storey's own piers), `H` the height of the two storeys */
export function forwardBays(k: Kit, s: [number, number, number, number], H: number, M: MatKey, lod: 0 | 1 | 2) {
  const D = 0.55, r = 0.42, G: [number, number, number] = [0.33, 0.32, 0.31], seg = lod === 2 ? 6 : lod ? 10 : 16; k.resetState();
  for (const c of s) { k.grime = 0.95; k.box(M, c - 0.62, c + 0.62, -0.5, 1.0, 0, D + 0.32, ['back', 'bottom'], 1, 0.75); k.col = G; k.lathe('paint', [c, 1.0, D - 0.12], [0, 1, 0], [[r * 1.18, 0], [r * 1.18, 0.12], [r, 0.3], [r * 0.98, H * 0.35], [r * 0.85, H - 2.75]], seg, [false, false]); k.col = null; k.grime = 0.95; k.box(M, c - 0.56, c + 0.56, H - 1.75, H - 1.25, 0, D + 0.36, ['back'], 1, 0.6); if (lod < 2) k.box(M, c - 0.48, c + 0.48, H - 2.0, H - 1.75, 0, D + 0.24, ['back', 'top'], 0.95, 0.6); }
  const a = s[0] - 0.7, b = s[3] + 0.7; k.grime = 0.95; k.box(M, a, b, H - 1.25, H - 0.35, 0, D + 0.28, ['back'], 1, 0.55); k.box(M, a - 0.15, b + 0.15, H - 0.35, H, 0, D + 0.6, ['back'], 1, 0.45); if (lod < 2) for (let q = a + 0.1; q < b - 0.2; q += 0.55) k.box(M, q, q + 0.28, H - 0.55, H - 0.35, 0, D + 0.46, ['back', 'top'], 0.95, 0.6);
  if (lod === 2) return; const c = (s[1] + s[2]) / 2, R = (s[2] - s[1]) / 2 - 0.55, y = H - 2.0 - R - 0.35, N = 12, arc = (q: number, d: number): [number, number, number][] => [[c - q, y - 1.5, d], ...Array.from({ length: N + 1 }, (_, v): [number, number, number] => [c - q * Math.cos((v / N) * Math.PI), y + q * Math.sin((v / N) * Math.PI), d]), [c + q, y - 1.5, d]];
  k.grime = 0.98; k.strip(M, arc(R, 0.3), arc(R + 0.38, 0.3)); k.grime = 0.8; k.strip(M, arc(R + 0.38, 0.3), arc(R + 0.38, 0)); k.grime = 0.5; k.strip(M, arc(R, 0), arc(R, 0.3)); k.grime = 1; k.box(M, c - 0.24, c + 0.24, y + R - 0.1, y + R + 0.75, 0, 0.46, ['back'], 1, 0.65);
}
/** The domed corner tower of the Sohmer building, 170 Fifth (photograph of 1979): a square stage with paired windows, an open eight-sided lantern of arches between columns, a ribbed gold dome.
 *  `x`, `z` its middle in map coordinates, `y` the roof it stands on; about 21 m high */
export function domeTower(k: Kit, x: number, y: number, z: number, lod: 0 | 1 | 2, shadow: boolean) {
  const M: MatKey = 'limestone_smooth', seg = lod === 2 ? 8 : 16, N = lod === 2 ? 6 : 10, A = 3.7, R = 3.1; k.resetState();
  for (const [tx, tz, nx, nz] of [[1, 0, 0, 1], [0, -1, 1, 0], [-1, 0, 0, -1], [0, 1, -1, 0]] as const) { // the square stage, side by side
    k.f = frame(x - tx * A + nx * A, y, z - tz * A + nz * A, tx, tz, nx, nz); k.grime = 0.95; k.wall(M, 0, 2 * A, 0, 6.6); k.col = [0.05, 0.05, 0.052]; k.grime = 1; for (const s of [A - 1.35, A + 1.35]) k.wall('paint', s - 0.8, s + 0.8, 1.2, 4.9, 0.02); k.col = null;
    if (lod < 2) for (const s of [0.45, A, 2 * A - 0.45]) { k.grime = 0.95; k.box(M, s - 0.32, s + 0.32, 0.4, 5.8, 0, 0.28, ['back'], 1, 0.75); } k.grime = 0.9; k.box(M, -0.55, 2 * A + 0.55, 5.8, 6.6, 0, 0.6, ['back'], 1, 0.5); k.grime = 0.8; k.poly(M, [[-0.55, 6.6, 0.6], [2 * A + 0.55, 6.6, 0.6], [A, 6.6, -A]], [0, 1, 0]); }
  k.f = frame(x, y, z, 1, 0, 0, 1); k.grime = 0.95; k.cyl(M, 0, 0, 6.6, 7.5, R + 0.35, R + 0.25, 8, [false, true]); k.grime = 0.35; k.cyl(M, 0, 0, 7.5, 12, R * 0.6, R * 0.6, 8, [false, false]); // (dark behind the arches)
  const at = (q: number, i: number): [number, number] => [Math.cos((i / 8) * Math.PI * 2 + Math.PI / 8) * q, Math.sin((i / 8) * Math.PI * 2 + Math.PI / 8) * q];
  for (let i = 0; i < 8; i++) { const [a, b] = at(R, i), [c, d] = at(R, i + 1); k.f = frame(x, y, z, 1, 0, 0, 1); k.grime = 0.95; k.cyl(M, a, b, 7.5, 11.9, 0.36, 0.3, lod === 2 ? 4 : 8, [false, false]); if (lod < 2) { k.box(M, a * 1.13 - 0.35, a * 1.13 + 0.35, 11.6, 12.7, b * 1.13 - 0.35, b * 1.13 + 0.35, [], 1, 0.6); }
    // the arch between two columns: a wall over a half round
    const w = Math.hypot(c - a, d - b), tx = (a - c) / w, tz = (b - d) / w, mx = (a + c) / 2, mz = (b + d) / 2, l = Math.hypot(mx, mz), r = w / 2 - 0.3; k.f = frame(x + c, y, z + d, tx, tz, mx / l, mz / l); k.grime = 0.93;
    const arc = Array.from({ length: N + 1 }, (_, v): [number, number, number] => [w / 2 - r * Math.cos((v / N) * Math.PI), 10.2 + r * Math.sin((v / N) * Math.PI), 0.1]); k.strip(M, arc, arc.map(([s]): [number, number, number] => [s, 12.4, 0.1])); k.wall(M, 0, w / 2 - r, 7.5, 12.4, 0.1); k.wall(M, w / 2 + r, w, 7.5, 12.4, 0.1); }
  k.f = frame(x, y, z, 1, 0, 0, 1); k.grime = 0.92; k.cyl(M, 0, 0, 12.4, 13.2, R + 0.45, R + 0.6, 8, [true, true]);
  k.col = [0.62, 0.45, 0.17]; k.grime = 1; const prof: [number, number][] = [[R * 0.98, 0], [R * 1.0, 1.0], [R * 0.95, 2.2], [R * 0.82, 3.6], [R * 0.6, 4.9], [R * 0.32, 5.7], [0.16, 6.1], [0.2, 6.6], [0.05, 7.6]]; k.lathe('paint', [0, 13.2, 0], [0, 1, 0], prof, seg, [false, true]);
  if (lod < 2) for (let i = 0; i < 8; i++) for (let p = 0; p < 5; p++) { const [q0, y0] = prof[p], [q1, y1] = prof[p + 1], [a, b] = at(q0 * 1.005, i), [c, d] = at(q1 * 1.005, i); k.col = [0.42, 0.3, 0.11]; k.bar('paint', [a, 13.2 + y0, b], [c, 13.2 + y1, d], 0.13); }
  k.col = null; if (shadow) { k.box('shadow', -A + 0.2, A - 0.2, 0, 6.6, -A + 0.2, A - 0.2, ['bottom']); k.cyl('shadow', 0, 0, 6.6, 17, R * 0.9, R * 0.9, 8, [false, false]); k.cyl('shadow', 0, 0, 17, 19.5, R * 0.8, 0.2, 8, [false, false]); } k.resetState();
}

/** sloping hoods of red barrel tile across a front (18 W 23rd St), one at each height of `at`, and the low peak of the parapet over the last. `L` is the front's width */
export function tileHoods(k: Kit, f: Kit['f'], L: number, at: number[], top: number, wall: [number, number, number]) {
  k.f = f; k.resetState(); const red: [number, number, number] = [0.36, 0.12, 0.065], N = Math.round(L / 0.24);
  for (const y of at) { const y1 = y + 0.42, out = 0.55;
    // each tile a ridge: two slopes, light and dark by turns
    k.col = red; for (let i = 0; i < N; i++) { const a = 0.05 + ((L - 0.1) * i) / N, b = 0.05 + ((L - 0.1) * (i + 1)) / N, c = (a + b) / 2, g = 0.8 + ((i * 7) % 5) * 0.06; for (const [p, q, hp, hq] of [[a, c, 0, 0.07], [c, b, 0.07, 0]]) k.poly('paint', [[p, y + hp, out], [q, y + hq, out], [q, y1 + hq, 0.02], [p, y1 + hp, 0.02]], [p === a ? -0.4 : 0.4, 0.7, 0.55], g); }
    k.col = [0.1, 0.07, 0.05]; k.poly('paint', [[0.05, y, 0.02], [L - 0.05, y, 0.02], [L - 0.05, y, out], [0.05, y, out]], [0, -1, 0], 0.5); for (let s = 0.3; s < L - 0.2; s += (L - 0.6) / 5) k.box('paint', s - 0.05, s + 0.05, y - 0.22, y, 0, 0.38, ['back', 'top'], 0.8, 0.6); }
  k.col = null; k.resetState(); k.tint = { ...k.tint, brick_paint: wall }; const m = L / 2; k.poly('brick_paint', [[m - 1.7, top - 0.02, 0.05], [m + 1.7, top - 0.02, 0.05], [m, top + 0.75, 0.05]], [0, 0, 1], 0.9); k.poly('brick_paint', [[m + 1.7, top - 0.02, -0.25], [m - 1.7, top - 0.02, -0.25], [m, top + 0.75, -0.25]], [0, 0, -1], 0.8);
  k.poly('brick_paint', [[m - 1.7, top - 0.02, 0.05], [m, top + 0.75, 0.05], [m, top + 0.75, -0.25], [m - 1.7, top - 0.02, -0.25]], [-0.4, 0.9, 0], 0.9); k.poly('brick_paint', [[m, top + 0.75, 0.05], [m + 1.7, top - 0.02, 0.05], [m + 1.7, top - 0.02, -0.25], [m, top + 0.75, -0.25]], [0.4, 0.9, 0], 0.9);
}

/** a pediment on top of a cornice between s0 and s1: a triangle, or a flat arch (`curved`), its field set back behind a molded edge, in the paint `col` */
export function pediment(k: Kit, f: Kit['f'], s0: number, s1: number, y: number, rise: number, curved: boolean, col: [number, number, number], lod: 0 | 1 | 2) {
  k.f = f; k.resetState(); k.col = col; const n = curved ? (lod === 2 ? 4 : 10) : 2, F = 0.12, B = -0.25, E = 0.45, T = 0.16, top = (i: number): [number, number] => [s0 + ((s1 - s0) * i) / n, y + rise * (curved ? Math.sin((Math.PI * i) / n) ** 0.8 : 1 - Math.abs(1 - i))];
  for (let i = 0; i < n; i++) { const [a, ya] = top(i), [b, yb] = top(i + 1), l = Math.hypot(b - a, yb - ya), nl: [number, number, number] = [-(yb - ya) / l, (b - a) / l, 0];
    k.poly('paint', [[a, y, F], [b, y, F], [b, yb, F], [a, ya, F]], [0, 0, 1], 0.75); k.poly('paint', [[b, y, B], [a, y, B], [a, ya, B], [b, yb, B]], [0, 0, -1], 0.7);
    k.poly('paint', [[a, ya + T, E], [b, yb + T, E], [b, yb + T, B], [a, ya + T, B]], nl, 0.95); k.poly('paint', [[a, ya, E], [b, yb, E], [b, yb + T, E], [a, ya + T, E]], [0, 0, 1], 0.9); k.poly('paint', [[a, ya, F], [b, yb, F], [b, yb, E], [a, ya, E]], [-nl[0], -nl[1], 0], 0.4); k.poly('paint', [[b, yb, B], [a, ya, B], [a, ya + T, B], [b, yb + T, B]], [0, 0, -1], 0.7); }
  for (const [s, d] of [[s0, -1], [s1, 1]] as const) k.poly('paint', d < 0 ? [[s, y, B], [s, y, E], [s, y + T, E], [s, y + T, B]] : [[s, y, E], [s, y, B], [s, y + T, B], [s, y + T, E]], [d, 0, 0], 0.8);
  k.col = null; k.resetState();
}

/** the middle of a long front, one storey higher than its wings and a little forward: `n` windows between posts, a cornice of its own, painted like the front */
export function pavilion(k: Kit, f: Kit['f'], s0: number, s1: number, y: number, h: number, n: number, col: [number, number, number], lod: 0 | 1 | 2, shadow: boolean) {
  void shadow; k.f = f; k.resetState(); k.col = col; k.grime = 0.9; const D = 0.3, y0 = y - 0.2, top = y + h, w = (s1 - s0) / n, sill = y + 0.7, head = top - 1.15;
  k.box('paint', s0, s1, y0, top - 0.5, -9, D - 0.25, ['bottom', 'front'], 0.9, 0.8); k.wall('paint', s0, s1, y0, sill, D); k.wall('paint', s0, s1, head, top - 0.5, D);
  for (let i = 0; i <= n; i++) { const c = Math.min(s1 - 0.22, Math.max(s0 + 0.22, s0 + w * i)); k.wall('paint', c - 0.22, c + 0.22, sill, head, D); if (lod < 2) k.box('paint', c - 0.12, c + 0.12, y0, top - 0.5, D, D + 0.14, ['back', 'bottom'], 1, 0.85); }
  for (const e of [s0, s1]) k.poly('paint', e === s0 ? [[e, y0, D - 0.25], [e, y0, D], [e, top - 0.5, D], [e, top - 0.5, D - 0.25]] : [[e, y0, D], [e, y0, D - 0.25], [e, top - 0.5, D - 0.25], [e, top - 0.5, D]], [e === s0 ? -1 : 1, 0, 0], 0.8);
  k.box('paint', s0 - 0.35, s1 + 0.35, top - 0.5, top, -9, D + 0.55, [], 1, 0.45); k.col = null;
  for (let i = 0; i < n; i++) { const c = s0 + w * (i + 0.5), r = w / 2 - 0.22, sd = ((i * 0.618 + 0.21) % 1) * 0.49; k.rgb = [sd, r, Math.round((head - sill) * 20) + 0.9]; k.uvMap = (s, yy) => [s - c, yy - sill]; k.wall('glass', c - r - 0.01, c + r + 0.01, sill - 0.01, head + 0.01, D - 0.22); k.rgb = null; k.uvMap = null; }
  k.resetState();
}
