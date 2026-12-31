/**
 * Mercy's five show-window scenes, summer 1974: a rooftop beach, the leisure suit, a trip, an evening, a tennis club. Three windows of the
 * store are dressed in full (`fine`): deeper, with folds in the cloth, props in front of props and light in fine steps. The rest use the
 * same scenes, figures and lights with fewer pieces.
 */
import { Stagecraft, mannequin, mul, FINISH, type Figure, type Outfit, type Pose, type Post, type V3 } from '../stage';

export type Scene = 'roof' | 'suit' | 'trip' | 'evening' | 'tennis';
/** cloth: cream, tomato, avocado, harvest gold, sky, chocolate, white, navy, coral, sand */
export const CLOTH: V3[] = [[0.62, 0.55, 0.42], [0.5, 0.09, 0.05], [0.2, 0.24, 0.07], [0.55, 0.33, 0.06], [0.2, 0.36, 0.52], [0.16, 0.085, 0.05], [0.7, 0.68, 0.62], [0.04, 0.06, 0.16], [0.6, 0.22, 0.14], [0.45, 0.34, 0.2]];
const C = { cream: CLOTH[0], tomato: CLOTH[1], gold: CLOTH[3], brown: CLOTH[5], white: CLOTH[6], navy: CLOTH[7], coral: CLOTH[8], sand: CLOTH[9], steel: [0.42, 0.44, 0.46] as V3, black: [0.035, 0.035, 0.04] as V3 };

export interface Box { s0: number; s1: number; y0: number; f0: number; y1: number; d0: number; back: number; w: number; mid: number; fine: boolean; hue: number }
/** share of the width, share of the depth, turn, outfit, cloth numbers, pose, finish, print */
type Cast = [number, number, number, Outfit, number, number, Pose, number, number?];
const CAST: Record<Scene, Cast[]> = {
  roof: [[0.2, 0.52, 0.5, 'halter', 1, 6, 'hip', 0, 6], [0.44, 0.68, -0.15, 'maxi', 8, 3, 'stride', 2, 0], [0.64, 0.4, -0.55, 'sundress', 6, 7, 'turn', 0]],
  suit: [[0.31, 0.45, 0.45, 'leisure', 4, 4, 'lean', 1, 0], [0.63, 0.6, -0.4, 'leisure', 9, 5, 'stride', 2, 8]],
  trip: [[0.2, 0.5, 0.45, 'flares', 1, 6, 'stride', 0, 6], [0.45, 0.62, -0.25, 'sportshirt', 3, 5, 'hip', 1]],
  evening: [[0.3, 0.45, 0.35, 'gown', 6, 3, 'hip', 2], [0.55, 0.6, -0.35, 'dinner', 6, 7, 'lean', 0]],
  tennis: [[0.24, 0.48, 0.5, 'halter', 6, 1, 'turn', 1], [0.48, 0.66, 0.05, 'sportshirt', 6, 6, 'lean', 2], [0.72, 0.5, -0.45, 'flares', 6, 3, 'hip', 0, 2]],
};
/** backdrop and floor */
const PAINT: Record<Scene, [V3, V3]> = { roof: [[0.62, 0.36, 0.2], [0.2, 0.17, 0.145]], suit: [[0.23, 0.125, 0.06], [0.42, 0.32, 0.2]], trip: [[0.5, 0.44, 0.33], [0.3, 0.13, 0.07]], evening: [[0.2, 0.022, 0.035], [0.05, 0.045, 0.045]], tennis: [[0.13, 0.27, 0.17], [0.34, 0.12, 0.07]] };

export function mercysWindow(st: Stagecraft, b: Box, scene: Scene) {
  const { s0, s1, y0, f0, y1, d0, back, w, mid, fine, hue } = b, [wall, floor] = PAINT[scene], deep = d0 - back, S = (u: number) => s0 + w * u, D = (v: number) => d0 - deep * v, shift = (c: number) => CLOTH[(c + (c < 6 ? hue * 2 : 0)) % 10];
  const cast = (fine || hue === 0 ? CAST[scene] : CAST[scene].slice(0, 2)).map(([u, v, turn, outfit, a, c, pose, fin, pr]): Figure => ({ s: S(u), y: f0 + (fine && scene === 'suit' && u > 0.5 ? 0.22 : 0), d: D(v), turn, outfit, a: shift(a), b: shift(c), print: pr === undefined ? undefined : CLOTH[pr], finish: FINISH[(fin + hue) % 3], pose, fine, hat: outfit === 'sundress' ? C.sand : undefined }));
  // one can for each figure, close and high at the glass, crossed from the side; one on the set and one on the card
  const posts: Post[] = cast.map((m) => ({ x: m.s, z: m.d, r: 0.17, y0: m.y, y1: m.y + 1.7 })); st.posts.push(...posts);
  cast.forEach((m, i) => { const sd = i % 2 ? -1 : 1, x = Math.min(s1 - 0.2, Math.max(s0 + 0.2, m.s + sd * 0.75)); st.spots.push({ p: [x, y1 - 0.2, d0 - 0.22], to: [m.s, m.y + 1.12, m.d], e: 5.4 }); });
  st.spots.push({ p: [S(0.86), y1 - 0.2, d0 - 0.5], to: [S(0.8), f0 + 0.6, back + 0.3], e: 3.2 }, { p: [S(0.12), y1 - 0.2, d0 - 0.5], to: [S(0.16), f0 + 1.2, back], e: 2.4 }); st.fill = scene === 'evening' ? 0.085 : 0.13;

  // the box
  const nx = fine ? 20 : 7, ny = fine ? 12 : 5, nz = fine ? 9 : 3;
  if (scene === 'evening') { // a full drape, floor to ceiling, hung in deep folds
    const pl = fine ? 22 : 9, seg = fine ? 6 : 2; st.surf(pl * seg, fine ? 8 : 4, (u, v) => { const wv = Math.cos(u * pl * 6.2832) * 0.055 + Math.cos(u * pl * 2.1 + 1) * 0.02; return [s0 + w * u, y0 + (y1 - y0) * v, back + 0.09 + wv * (1 - 0.35 * v)]; }, wall);
  } else st.sheet([s0, y0, back], [w, 0, 0], [0, y1 - y0, 0], nx, ny, scene === 'roof' ? (_, v): V3 => { const t = Math.min(1, v * 1.15); return [0.72 - 0.5 * t, 0.36 - 0.02 * t, 0.15 + 0.3 * t]; } : wall);
  st.sheet([s0, y0, d0], [0, 0, back - d0], [0, y1 - y0, 0], fine ? 5 : 2, fine ? ny : 3, mul(wall, 0.9)); st.sheet([s1, y0, back], [0, 0, d0 - back], [0, y1 - y0, 0], fine ? 5 : 2, fine ? ny : 3, mul(wall, 0.9));
  const checks = scene === 'evening' && fine; st.sheet([s0, f0, d0], [w, 0, 0], [0, 0, back - d0], checks ? 18 : nx, checks ? 8 : nz, checks ? (u, v) => ((Math.floor(u * 18) + Math.floor(v * 8)) % 2 ? [0.5, 0.47, 0.42] : floor) : floor);
  st.face([[s0, y0, d0], [s1, y0, d0], [s1, f0, d0], [s0, f0, d0]], [0, 0, 1], mul(floor, 0.6)); st.face([[s0, y1, d0], [s0, y1, back], [s1, y1, back], [s1, y1, d0]], [0, -1, 0], [0.09, 0.085, 0.08]);
  // a pelmet hides the cans' cords and shades the ceiling
  st.face([[s0, y1 - 0.12, d0 - 0.01], [s1, y1 - 0.12, d0 - 0.01], [s1, y1, d0 - 0.01], [s0, y1, d0 - 0.01]], [0, 0, 1], mul(wall, 0.35));

  const flat = (a: number, c: number, u: number, v: number, col: V3, z: number) => st.face([[a, u, z], [c, u, z], [c, v, z], [a, v, z]], [0, 0, 1], col);
  /** painted bands that run along the wall and turn a corner in quarter rings, the supergraphics of the day */
  const bands = (cx: number, cy: number, r0: number, cols: V3[], from: number, to: number) => cols.forEach((col, i) => { const r = r0 + i * 0.17, n = fine ? 14 : 6; st.surf(n, 1, (u, v) => { const t = from + (to - from) * u, q = r + v * 0.155; return [cx - Math.cos(t) * q, cy + Math.sin(t) * q, back + 0.006]; }, col); });

  if (scene === 'roof') {
    // two rows of painted roofs, the nearer one cut out and standing free of the wall, a water tank on it
    const far = mul(wall, 0.42), near: V3 = [0.075, 0.05, 0.06]; [1.35, 1.9, 1.55, 2.1, 1.7, 1.45].forEach((h, i) => flat(S(i / 6), S((i + 1) / 6), f0, y0 + h, mul(far, 0.85 + (i % 3) * 0.2), back + 0.01));
    const z = back + 0.24; [0.95, 1.25, 0.8, 1.1, 1.5].forEach((h, i) => { flat(S(i / 5), S((i + 1) / 5), f0, y0 + h, near, z); if (fine) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if ((i * 5 + r * 3 + c * 7) % 4) { const x = S((i + 0.18 + c * 0.27) / 5), y = y0 + h - 0.22 - r * 0.24; if (y > f0 + 0.1) flat(x, x + 0.08, y, y + 0.13, [0.85, 0.52, 0.16], z + 0.004); } });
    const t = S(0.9), ty = y0 + 1.5; st.tube([[t, ty + 0.16, z], [t, ty + 0.58, z]], [0.2, 0.2], [0.22, 0.12, 0.06], fine ? 12 : 6); st.tube([[t, ty + 0.58, z], [t, ty + 0.76, z]], [0.23, 0.005], [0.1, 0.07, 0.06], fine ? 12 : 6); for (const x of [-0.14, 0.14]) st.tube([[t + x, ty, z + 0.06], [t + x * 0.9, ty + 0.17, z + 0.06]], [0.014, 0.014], near, 4);
    // the beach umbrella, tilted, in eight gores with a scalloped hem
    const top: V3 = [S(0.8), f0 + 2.12, D(0.56)], foot: V3 = [S(0.74), f0, D(0.6)], R = Math.min(0.98, w * 0.22); st.tube([foot, top], [0.018, 0.018], C.white, 6);
    const lx = 0.13; st.surf(fine ? 32 : 16, fine ? 3 : 1, (u, v) => { const a = u * 6.2832, r = R * (1 - v), sag = fine ? 0.05 * Math.abs(Math.sin(a * 4)) * (1 - v) : 0; const x = Math.sin(a) * r, zz = Math.cos(a) * r; return [Math.min(s1 - 0.03, top[0] + x), top[1] - 0.46 * (1 - v) ** 1.7 + sag + x * lx, top[2] + Math.max(back - top[2] + 0.3, zz)]; }, (i) => (Math.floor(i / (fine ? 4 : 2)) % 2 ? C.tomato : C.white), { closed: true, both: true });
    // a folding aluminum chair, webbed in green and white; a portable radio; a beach ball
    const cx = S(0.77), cz = D(0.36), cw = 0.52, yS = f0 + 0.34, bt = (q: number, h: number): V3 => [cx + q * cw, yS + h, cz - 0.26 - h * 0.42];
    for (const q of [0, 1]) { st.tube([[cx + q * cw, f0, cz - 0.36], [cx + q * cw, yS, cz + 0.22]], [0.012, 0.012], C.steel, 5, { gloss: 1 }); st.tube([[cx + q * cw, f0, cz + 0.24], [cx + q * cw, yS, cz - 0.26], bt(q, 0.6)], [0.012, 0.012, 0.012], C.steel, 5, { gloss: 1 }); st.tube([[cx + q * cw, yS + 0.22, cz + 0.2], [cx + q * cw, yS + 0.22, cz - 0.34]], [0.016, 0.016], C.white, 5); st.tube([[cx + q * cw, yS, cz + 0.2], [cx + q * cw, yS + 0.22, cz + 0.2]], [0.01, 0.01], C.steel, 4); }
    const web = fine ? 7 : 4; for (let i = 0; i < web; i++) { const a = (i + 0.08) / web, e = (i + 0.9) / web, col = i % 2 ? C.white : [0.1, 0.32, 0.14] as V3; st.face([[cx + a * cw, yS, cz + 0.22], [cx + e * cw, yS, cz + 0.22], [cx + e * cw, yS, cz - 0.26], [cx + a * cw, yS, cz - 0.26]], [0, 1, 0], col); st.face([bt(a, 0.03), bt(e, 0.03), bt(e, 0.6), bt(a, 0.6)], [0, 0.4, 0.92], col); }
    const br = 0.17, bc: V3 = [S(0.34), f0 + br, D(0.24)]; st.surf(fine ? 18 : 12, fine ? 8 : 5, (u, v) => { const a = u * 6.2832, p = v * Math.PI, h = -Math.cos(p) * br, r = Math.sin(p) * br; return [bc[0] + Math.sin(a) * r + h * 0.35, bc[1] + h * 0.94, bc[2] + Math.cos(a) * r]; }, (i) => [C.tomato, C.white, C.gold, C.white, [0.08, 0.2, 0.42] as V3, C.white][Math.floor(i / (fine ? 3 : 2)) % 6], { closed: true, gloss: 0.6 });
    const rx = S(0.02) + 0.06, rz = D(0.3); st.block(rx, rx + 0.3, f0, f0 + 0.19, rz - 0.08, rz, C.black, 0.4); flat(rx + 0.02, rx + 0.17, f0 + 0.03, f0 + 0.16, C.steel, rz + 0.003); flat(rx + 0.19, rx + 0.28, f0 + 0.1, f0 + 0.15, [0.7, 0.45, 0.15], rz + 0.003); st.tube([[rx + 0.27, f0 + 0.19, rz - 0.04], [rx + 0.42, f0 + 0.62, rz - 0.04]], [0.005, 0.003], C.steel, 4);
  } else if (scene === 'suit') {
    bands(S(0.5), y0 + 0.55, 0.55, [C.brown, C.tomato, C.coral, C.gold, C.cream], 0, Math.PI);
    const pl = (a: number, e: number, h: number, v: number, dp: number, c: V3) => st.block(S(a), S(e), f0, f0 + h, D(v) - dp, D(v), c); pl(0.5, 0.76, 0.22, 0.32, Math.min(0.8, deep * 0.55), C.cream); pl(0.04, 0.17, 0.62, 0.42, 0.42, C.gold);
    // folded shirts on the block, a pair of loafers on the step
    for (let i = 0; i < (fine ? 6 : 3); i++) st.block(S(0.04) + 0.05, S(0.04) + 0.41, f0 + 0.62 + i * 0.045, f0 + 0.66 + i * 0.045, D(0.42) - 0.36, D(0.42) - 0.06, [C.white, C.coral, CLOTH[4], C.cream, C.gold, CLOTH[2]][i]);
    if (fine) { const hx = S(0.105), hz = D(0.42) - 0.2, hy = f0 + 0.9; st.tube([[hx, hy, hz], [hx, hy + 0.11, hz]], [[0.09, 0.11], [0.07, 0.09]], C.sand, 12); st.surf(16, 1, (u, v) => { const a = u * 6.2832, r = v < 0.5 ? 0.17 : 0.09; return [hx + Math.sin(a) * r, hy + (v < 0.5 ? 0.01 : 0.015), hz + Math.cos(a) * r]; }, C.sand, { closed: true, both: true }); st.face([[hx - 0.07, hy + 0.11, hz + 0.07], [hx + 0.07, hy + 0.11, hz + 0.07], [hx + 0.07, hy + 0.11, hz - 0.08], [hx - 0.07, hy + 0.11, hz - 0.08]], [0, 1, 0], C.sand); }
  } else if (scene === 'trip') {
    bands(S(0.62), y0 + 0.2, 0.85, [C.tomato, C.coral, C.gold, [0.16, 0.36, 0.38], C.navy], 0, Math.PI * 0.62);
    // the luggage: three sizes in one color, straps, locks, handles and a paper tag
    const lug = [C.tomato, [0.1, 0.24, 0.32] as V3, C.gold][hue % 3], z = D(0.5), bag = (x: number, y: number, bw: number, bh: number, bd: number, dz: number, handle: boolean) => {
      st.block(x, x + bw, y, y + bh, z + dz - bd, z + dz, lug, 0.35); for (const q of [0.2, 0.74]) flat(x + bw * q, x + bw * q + 0.035, y, y + bh, C.brown, z + dz + 0.004); flat(x, x + bw, y + bh * 0.5 - 0.008, y + bh * 0.5 + 0.008, C.steel, z + dz + 0.006);
      if (fine) for (const q of [0.33, 0.62]) flat(x + bw * q, x + bw * q + 0.05, y + bh * 0.5 - 0.03, y + bh * 0.5 + 0.03, [0.62, 0.48, 0.2], z + dz + 0.009);
      if (handle) st.tube([[x + bw * 0.4, y + bh, z + dz - bd / 2], [x + bw * 0.42, y + bh + 0.055, z + dz - bd / 2], [x + bw * 0.58, y + bh + 0.055, z + dz - bd / 2], [x + bw * 0.6, y + bh, z + dz - bd / 2]], [0.012, 0.013, 0.013, 0.012], C.brown, 5); };
    const lx = S(0.66); bag(lx, f0, 0.86, 0.3, 0.52, -0.06, false); bag(lx + 0.09, f0 + 0.3, 0.68, 0.25, 0.44, -0.1, false); bag(lx + 0.18, f0 + 0.55, 0.42, 0.3, 0.24, -0.16, true); bag(S(0.55), f0, 0.4, 0.52, 0.18, 0.26, true); st.posts.push({ x: lx + 0.42, z: z - 0.3, r: 0.36, y0: f0, y1: f0 + 0.85 });
    if (fine) { const tx = lx + 0.44, ty = f0 + 0.83; st.face([[tx, ty - 0.2, z - 0.14], [tx + 0.09, ty - 0.2, z - 0.14], [tx + 0.09, ty - 0.06, z - 0.14], [tx, ty - 0.06, z - 0.14]], [0, 0, 1], C.white);
      // a cut-out jet on wires, climbing out of the bands
      const jx = S(0.3), jy = f0 + 2.12, jz = D(0.72), J = (l: number, h: number, o = 0): V3 => [jx + l * 0.95 - h * 0.3, jy + l * 0.3 + h * 0.95, jz + o]; st.tube([J(-0.62, 0.05), J(-0.45, 0), J(0.3, 0), J(0.48, -0.01), J(0.56, -0.03)], [0.012, 0.055, 0.065, 0.045, 0.004], C.white, 10, { gloss: 0.7 }); st.face([J(0.12, -0.02, 0.05), J(-0.12, -0.02, 0.05), J(-0.34, -0.1, 0.5), J(-0.24, -0.1, 0.5)], [0, 0.6, 0.8], C.steel); st.face([J(-0.6, 0.05), J(-0.42, 0.05), J(-0.56, 0.27), J(-0.66, 0.27)], [0, 0, 1], C.tomato);
      for (const l of [-0.4, 0.25]) st.tube([J(l, 0.05), [J(l, 0)[0], y1, jz]], [0.003, 0.003], C.steel, 3); }
  } else if (scene === 'evening') {
    // a round table with a cloth to the floor, two glasses and a bottle; a white plinth with lilies; a string of paper moons
    const tx = S(0.78), tz = D(0.5), tr = 0.36, th = 0.74, N = fine ? 40 : 16; st.surf(N, fine ? 4 : 2, (u, v) => { const a = u * 6.2832, r = tr * (1 + (1 - v) * (0.12 + 0.13 * Math.cos(a * 8))); return [tx + Math.sin(a) * r, f0 + th * v, tz + Math.cos(a) * r]; }, C.white, { closed: true }); st.surf(N / 2, 1, (u, v) => { const a = u * 6.2832, r = tr * (1 - v); return [tx + Math.sin(a) * r, f0 + th, tz + Math.cos(a) * r]; }, C.white, { closed: true }); st.posts.push({ x: tx, z: tz, r: 0.38, y0: f0, y1: f0 + th });
    const G = fine ? 10 : 6, glass: V3 = [0.42, 0.45, 0.44]; for (const [x, zz] of [[-0.14, 0.12], [0.1, 0.16]]) { const y = f0 + th; st.tube([[tx + x, y, tz + zz], [tx + x, y + 0.008, tz + zz], [tx + x, y + 0.1, tz + zz], [tx + x, y + 0.125, tz + zz], [tx + x, y + 0.155, tz + zz]], [0.03, 0.006, 0.005, 0.034, 0.045], glass, G, { gloss: 1.6 }); }
    st.tube([0, 0.17, 0.23, 0.3, 0.315].map((h): V3 => [tx + 0.02, f0 + th + h, tz - 0.08]), [0.042, 0.042, 0.017, 0.015, 0.002], [0.03, 0.09, 0.04], G, { gloss: 1.4 });
    const px = S(0.1), pz = D(0.62); st.block(px - 0.17, px + 0.17, f0, f0 + 0.95, pz - 0.17, pz + 0.17, C.white); st.tube([0, 0.05, 0.2, 0.3].map((h): V3 => [px, f0 + 0.95 + h, pz]), [0.05, 0.085, 0.06, 0.075], C.black, G, { gloss: 1.3 });
    for (let i = 0; i < (fine ? 7 : 4); i++) { const a = i * 2.4, l = 0.12 + (i % 3) * 0.06, e: V3 = [px + Math.sin(a) * l * 1.3, f0 + 1.5 + (i % 4) * 0.08, pz + Math.cos(a) * l]; st.tube([[px, f0 + 1.2, pz], e], [0.006, 0.006], [0.06, 0.16, 0.05], 4); const o: V3 = [e[0] + Math.sin(a) * 0.1, e[1] + 0.07, e[2] + Math.cos(a) * 0.1]; st.tube([e, [(e[0] + o[0]) / 2, (e[1] + o[1]) / 2, (e[2] + o[2]) / 2], o], [0.008, 0.024, 0.06], C.white, 6); }
    [[0.42, 0.5, 0.17], [0.66, 0.36, 0.12], [0.88, 0.62, 0.15]].slice(0, fine ? 3 : 2).forEach(([u, dn, r]) => { const c: V3 = [S(u), y1 - dn, back + 0.42], n = fine ? 16 : 8; st.tube([[c[0], y1, c[2]], [c[0], c[1] + r, c[2]]], [0.004, 0.004], C.black, 3); lantern(st, c, r, n); });
  } else {
    // a tennis net across the back, a wire basket of balls, two rackets, the club's white fence
    const z = back + 0.42, yn = f0 + 0.86, nn = fine ? 30 : 10, rows = fine ? 8 : 3; for (let i = 0; i <= nn; i++) flat(S(i / nn) - 0.004, S(i / nn) + 0.004, f0 + 0.06, yn, C.black, z); for (let j = 1; j < rows; j++) { const y = f0 + 0.06 + ((yn - f0) * j) / rows; flat(s0, s1, y - 0.004, y + 0.004, C.black, z); } flat(s0, s1, yn, yn + 0.07, C.white, z + 0.004); flat(mid - 0.03, mid + 0.03, f0, yn, C.white, z + 0.005);
    for (let i = 0; i < (fine ? 14 : 7); i++) { const a = S((i + 0.15) / (fine ? 14 : 7)); flat(a, a + (w / (fine ? 14 : 7)) * 0.7, y0 + 0.2, y0 + 1.75, C.white, back + 0.03); } for (const h of [0.55, 1.45]) flat(s0, s1, y0 + h, y0 + h + 0.09, C.cream, back + 0.034);
    const line: V3 = C.white; st.face([[s0, f0 + 0.003, D(0.2)], [s1, f0 + 0.003, D(0.2)], [s1, f0 + 0.003, D(0.2) - 0.06], [s0, f0 + 0.003, D(0.2) - 0.06]], [0, 1, 0], line);
    for (const [u, v] of [[0.36, 0.3], [0.4, 0.2], [0.58, 0.26], [0.33, 0.16]]) { const r = 0.034, c: V3 = [S(u), f0 + r, D(v)]; st.surf(8, 4, (x, y) => { const a = x * 6.2832, p = y * Math.PI; return [c[0] + Math.sin(a) * Math.sin(p) * r, c[1] - Math.cos(p) * r, c[2] + Math.cos(a) * Math.sin(p) * r]; }, [0.62, 0.62, 0.16], { closed: true }); }
    const rk = (x: number, lean: number) => { const zz = D(0.34), P = (h: number, o: number): V3 => [x + o + h * lean, f0 + h, zz - h * 0.3]; st.tube([P(0, 0), P(0.32, 0)], [0.016, 0.012], C.brown, 6); const n = fine ? 16 : 8, hoop = Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / n) * 6.2832; return P(0.5 - Math.cos(a) * 0.18, Math.sin(a) * 0.125); }); st.tube(hoop, hoop.map(() => 0.011), C.sand, 5); if (fine) for (let i = -3; i <= 3; i++) { const o = i * 0.032, h = 0.18 * Math.sqrt(1 - (o / 0.125) ** 2); st.face([P(0.5 - h, o - 0.0015), P(0.5 - h, o + 0.0015), P(0.5 + h, o + 0.0015), P(0.5 + h, o - 0.0015)], [0, 0.3, 0.95], C.white); const q = i * 0.046, wq = 0.125 * Math.sqrt(1 - (q / 0.18) ** 2); st.face([P(0.5 + q - 0.0015, -wq), P(0.5 + q - 0.0015, wq), P(0.5 + q + 0.0015, wq), P(0.5 + q + 0.0015, -wq)], [0, 0.3, 0.95], C.white); } };
    rk(S(0.86), -0.12); if (fine) rk(S(0.9), 0.14);
  }
  cast.forEach((m, i) => mannequin(st, m, posts[i]));
}

/** a paper lantern: it is its own light, brightest in the middle */
function lantern(st: Stagecraft, c: V3, r: number, n: number) {
  const s = new Lit(st); s.surf(n, n / 2, (u, v) => { const a = u * 6.2832, p = v * Math.PI; return [c[0] + Math.sin(a) * Math.sin(p) * r, c[1] - Math.cos(p) * r, c[2] + Math.cos(a) * Math.sin(p) * r]; }, (_, j) => (j % 2 ? [1.0, 0.72, 0.4] : [0.92, 0.64, 0.34]), { closed: true });
}
class Lit extends Stagecraft { constructor(o: Stagecraft) { super(o.k, o.box); } override at(_p: V3, n: V3): [number, number, number, number] { const g = 0.55 + 0.5 * Math.max(0, n[2]); return [g, g, g, 0]; } }
