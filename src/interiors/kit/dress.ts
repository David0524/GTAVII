/**
 * Dressing kit: reusable period clutter sets (bar, garment loft and workshop, dock, office, transit, plant rooms) for every
 * hero and Tier B room. All pieces are built from bevelled boxes, lofts and tubes and merge into their cell's single
 * mesh, so they cost triangles, not draw calls. Phone budget: a dressed room should stay under ~25k extra triangles on
 * Low (k.low trims segment counts and repeats). Random choices draw from Kit.wr so layouts stay stable across grades.
 * References: Gottscho-Schleisner and NYWTS bar and loft interiors, Hine/NCLC garment shops (references/contact/pass2_loft.jpg),
 * DOCUMERICA 1973-74 streets and stations.
 */
import { type Kit, type V3 } from './Kit';
import { Pat, M, type Mat, tint } from './materials';
import { toWorld, type Frame } from './props';
import { bb } from './propsGap';
import { ashDish } from './lunchCounter';
import { W as WM } from './wear';

const lowN = (k: Kit, n: number) => (k.low ? Math.max(1, Math.round(n * 0.5)) : n);
const W = (f: Frame, x: number, y: number, z: number): V3 => { const [wx, wz] = toWorld(f, x, z); return [wx, y, wz]; };
export const GLASS_COLS: Mat[] = [tint(M.glass, '#3a5a2a'), tint(M.glass, '#5a3a1a'), tint(M.glass, '#b08a4a'), tint(M.glass, '#8a9a8a'), tint(M.glass, '#6a2a1a'), tint(M.glass, '#2a3a2a'), tint(M.glass, '#c9cfca'), tint(M.glass, '#a8672a'), tint(M.glass, '#1f4a34'), tint(M.glass, '#7a4a20'), tint(M.glass, '#c4cfc9'), tint(M.glass, '#8f2418')];

// ---------------------------------------------------------------- bar
const PAPERS = ['#ded2b0', '#cfc6b2', '#e6dfcc', '#d8c9a0', '#c9b48a', '#d9d6cc', '#b8b39c', '#d9b25a'].map((c) => tint(M.paper, c)), SEAL = ['#8a2a20', '#b8923e', '#2c2a28', '#3e5a3a', '#c9c2ae', '#2f3f63'].map((c) => tint(M.paper, c));
const CAPS: Mat[] = [M.black, M.chrome, tint(M.chrome, '#a8884a'), tint(M.enamelWhite, '#d8d2c0'), tint(M.paintRed, '#7a2018'), tint(M.wood, '#a8845a')];
/** Bottle shapes: rings as [radius, height] shares of r and h; the straight part a label sits on; seal height; cap [radius, height]; sides (0 the caller's). */
const SHAPES: { rings: [number, number][]; lab: [number, number, number]; seal?: [number, number, number]; cap: [number, number, number]; sides?: number }[] = [
  { rings: [[1, 0], [1, 0.62], [0.45, 0.78], [0.32, 0.95]], lab: [0.1, 0.56, 1], seal: [0.84, 0.93, 0.37], cap: [0.36, 0.95, 0.05] },                                       // 0 a fifth
  { rings: [[1.25, 0], [1.25, 0.5], [0.5, 0.59], [0.375, 0.685]], lab: [0.07, 0.45, 1.25], cap: [0.42, 0.685, 0.045] },                                                   // 1 squat rye
  { rings: [[0.78, 0], [0.78, 0.6], [0.235, 0.865], [0.2, 1.15]], lab: [0.12, 0.52, 0.78], seal: [1.02, 1.13, 0.24], cap: [0.235, 1.15, 0.05] },                             // 2 tall liqueur
  { rings: [[1.05, 0], [1.1, 0.55], [0.6, 0.66], [0.3, 0.8], [0.3, 0.92]], lab: [0.12, 0.46, 1.11], seal: [0.82, 0.9, 0.33], cap: [0.34, 0.92, 0.05] },                       // 3 round-shouldered gin
  { rings: [[1.12, 0], [1.12, 0.52], [0.42, 0.62], [0.34, 0.84]], lab: [0.06, 0.48, 1.12], seal: [0.7, 0.82, 0.41], cap: [0.4, 0.84, 0.07], sides: 4 },                       // 4 square Tennessee
  { rings: [[0.8, 0], [1.4, 0.13], [1.3, 0.3], [0.5, 0.46], [0.3, 0.6], [0.42, 0.68]], lab: [0, 0, 0], cap: [0.46, 0.68, 0.13] },                                         // 5 decanter with its stopper
  { rings: [[0.92, 0], [0.92, 0.5], [0.4, 0.62], [0.5, 0.72], [0.34, 0.84], [0.32, 0.95]], lab: [0.1, 0.44, 0.92], seal: [0.86, 0.94, 0.35], cap: [0.36, 0.95, 0.05] },     // 6 bulb-necked amaro
];
const LABEL_HALF = [0.33, 0.26, 0.4, 0.5, 0.22, 0.3];
/** One bottle (lofted body, shoulder, neck, cap) standing at (x,y,z); `face` is the way its label looks (radians, x = cos, z = -sin), else it stands turned anyhow. */
export function bottle(k: Kit, x: number, y: number, z: number, h = 0.3, r = 0.04, mat?: Mat, kind = 0, /** sides on High */ sides = 12, face?: number, o: { /** one number per brand: bottles that share it share label, cap and seal */ brand?: number; /** how full, 0 to 1 */ level?: number; dust?: number } = {}) {
  const S = SHAPES[kind] ?? SHAPES[0], sq = S.sides === 4 && !k.low, seg = k.low ? 5 : sq ? 4 : sides, m0 = mat ?? k.wr.pick(GLASS_COLS), m: Mat = k.low ? m0 : { ...m0, pat: Pat.Bottle, p: o.level === undefined ? 0 : Math.max(0.004, o.level / S.rings.length), wear: o.dust ?? 0 };
  // which label, inks, cap and turn: a hash of where it stands, so the shared random stream stays as it was
  const H = (n: number) => { const v = Math.sin(x * 91.7 + y * 37.3 + z * 63.1 + n * 17.17) * 9187.3; return v - Math.floor(v); }, B = (n: number) => { if (o.brand === undefined) return H(n); const v = Math.sin(o.brand * 311.7 + n * 17.17) * 9187.3; return v - Math.floor(v); };
  const turn = face === undefined ? H(1) * Math.PI * 2 : face + (H(1) - 0.5) * 0.9, off = sq ? turn - Math.PI / 4 : 0, sr = sq ? 1.25 : 1;
  const ring = (rr: number, yy: number): V3[] => Array.from({ length: seg }, (_, i) => { const a = off + (i / seg) * Math.PI * 2; return [x + Math.cos(a) * rr * sr, yy, z - Math.sin(a) * rr * sr] as V3; });
  k.loft(S.rings.map(([rr, yy]) => ring(r * rr, y + h * yy)), m, { capEnd: true });
  k.cyl(x, y + h * S.cap[1], z, r * S.cap[0], h * S.cap[2], kind === 5 ? m : k.low ? M.black : CAPS[Math.floor(B(2) * CAPS.length)], seg);
  if (k.low) return;
  const u = B(3), v = Math.floor(B(4) * 6), [l0, l1, lr] = S.lab;
  if (l1 > 0 && u < 0.94) {
    const full = !sq && u < 0.14, mid = (l0 + l1) / 2 + (B(5) - 0.5) * 0.06, hh = Math.min(l1 - l0, LABEL_HALF[v]) * (0.72 + B(6) * 0.28), y0 = y + h * Math.max(l0, mid - hh / 2), y1 = y + h * Math.min(l1, mid + hh / 2);
    const lm: Mat = { ...PAPERS[Math.floor(B(7) * PAPERS.length)], pat: Pat.Label, p: v + 0.02 + B(8) * 0.94, wear: 0.15 };
    if (sq) k.wrapLabel(x, y0, y1, z, r * lr * sr * 1.012 + 0.0005, 4, (off / (Math.PI * 2)) * 4, 1, lm);
    else { const n = full ? seg : Math.max(3, Math.round(seg * (0.34 + H(9) * 0.16))), i0 = Math.round((turn / (Math.PI * 2)) * seg - n / 2); k.wrapLabel(x, y0, y1, z, r * lr * 1.012 + 0.0005, seg, i0, n, lm); }
  }
  if (S.seal && B(10) > 0.45) { const [s0, s1, s2] = S.seal; k.wrapLabel(x, y + h * s0, y + h * s1, z, r * s2 * 1.04 + 0.0005, seg, 0, seg, SEAL[Math.floor(B(11) * SEAL.length)]); }
}
/** Who stands next to whom on a shelf of n places: brands in clumps of one to four, a place left empty here and there, somebody's half-gone bottle at the front of a clump. */
export function shelfRow(n: number, seed: number): ({ brand: number; pull: number; level?: number } | null)[] {
  const h = (a: number) => { const v = Math.sin(seed * 12.9898 + a * 78.233) * 43758.5453; return v - Math.floor(v); }, out: ({ brand: number; pull: number; level?: number } | null)[] = [];
  for (let g = 0; out.length < n; g++) { const m = 1 + Math.floor(h(g * 5 + 1) ** 1.9 * 4), brand = Math.floor(h(g * 5 + 2) * 997) + 1;
    for (let j = 0; j < m && out.length < n; j++) { const q = h(g * 31 + j * 7 + 3); out.push({ brand, pull: ((m - 1) / 2 - j) * 0.07 + (q - 0.5) * 0.12, level: q < 0.42 ? undefined : 0.12 + (q - 0.42) * 1.5 }); }
    if (h(g * 5 + 4) < 0.34 && out.length < n) out.push(null); }
  return out;
}
/** A back-bar run: tiered shelves of bottles along frame x (wall at +z), under-lit. */
export function backBar(k: Kit, f: Frame, len: number, tiers = 3) {
  for (let t = 0; t < tiers; t++) {
    const y = 1.1 + t * 0.36;
    bb(k, f, 0, y - 0.03, -0.05, len, y, 0.2, M.woodDark, 0.006);
    const n = lowN(k, Math.floor(len / 0.09));
    const row = shelfRow(n, t * 7.3 + f.x * 1.7 + f.z * 0.9);
    for (let q = 0; q < n; q++) {
      const pick = row[q], j = k.wr.range(-0.01, 0.01), lz = 0.05 + k.wr.range(0, 0.08), h1 = k.wr.range(0.24, 0.34), r1 = k.wr.range(0.03, 0.045); if (!pick || k.low) k.wr.pick(GLASS_COLS);   // (the shared stream draws as before)
      if (!pick) continue; else if (!k.low) k.wr.pick(GLASS_COLS);
      const B = (c: number) => { const v = Math.sin(pick.brand * 57.31 + c * 13.7) * 9187.3; return v - Math.floor(v); }, lx = 0.06 + ((q + pick.pull) / n) * (len - 0.12) + j * 0.4, [wx, wz] = toWorld(f, lx, lz);
      const v = B(1), kind = v < 0.2 ? 1 : v < 0.34 ? 2 : v < 0.46 ? 3 : v < 0.6 ? 4 : v < 0.64 ? 5 : v < 0.75 ? 6 : 0, h0 = k.low ? h1 : 0.25 + B(2) * 0.08, r0 = k.low ? r1 : 0.031 + B(3) * 0.011, h = kind === 2 && t < tiers - 1 ? Math.min(h0, 0.265) : h0;
      bottle(k, wx, y, wz, h, r0, GLASS_COLS[Math.floor(B(4) * GLASS_COLS.length)], kind, 12, f.yaw + Math.PI / 2, { brand: pick.brand, level: pick.level, dust: t === tiers - 1 ? 0.35 : 0.05 });
      // pour spouts on the shelf the bartender works from
      if (t === 0 && kind !== 5 && pick.level !== undefined && !k.low) { const top = y + h * (SHAPES[kind].cap[1] + SHAPES[kind].cap[2]); k.tube([wx, top - 0.004, wz], [wx, top + 0.018, wz], 0.007, M.black, 7); k.tube([wx, top + 0.016, wz], [wx + Math.cos(f.yaw) * 0.022, top + 0.055, wz - Math.sin(f.yaw) * 0.022], 0.0038, M.chrome, 6); }
    }
  }
  const [lx, lz] = toWorld(f, len / 2, 0.1); k.light(lx, 1.15, lz, [1, 0.85, 0.6], 0.5, 'neon');  // the warm under-shelf glow
}
/** Glasses upside down on a bar mat, a few ashtrays and a bowl of matches along a bar top (frame x along the bar). */
export function barTopClutter(k: Kit, f: Frame, len: number, y: number) {
  for (let x = 0.3; x < len - 0.2; x += k.wr.range(0.6, 1.2)) {
    const r = k.wr.next();
    const [wx, wz] = toWorld(f, x, k.wr.range(0.05, 0.25));
    if (r < 0.4) { ashDish(k, wx, y, wz, 3); for (let q = 0; q < 6; q++) k.wr.next(); }       // ashtray
    else if (r < 0.8) { for (let q = 0; q < 3; q++) k.cyl(wx + q * 0.08, y, wz, 0.035, 0.1, M.glass, 7, { glass: true, r1: 0.03 }); }    // shot and rocks glasses
    else { k.cyl(wx, y, wz, 0.05, 0.02, M.paintRed, 8); k.box(wx - 0.04, y + 0.02, wz - 0.02, wx + 0.04, y + 0.025, wz + 0.02, M.paper, { occlude: false }); } // matchbook dish
  }
}
/** A wooden telephone booth with a folding glazed door, a dome light and the phone inside (front toward -z). */
export function phoneBooth(k: Kit, f: Frame, label = 'phone booth') {
  // a 1940s oak booth, hollow (oversight Arden v3: "a black box"): panelled sides and back, glazed upper sides, a bifold glass
  // door on the front, the roof with a lit bulb, a shelf, the payphone and a directory on its chain
  const OAK = tint(M.woodDark, '#5a3a22'), FR = tint(M.woodDark, '#3a2414'), PANE = tint(M.glass, '#3a3e3a');   // dim, smoky panes (the bulb shows behind)
  k.collider({ c: [...(() => { const [cx, cz] = toWorld(f, 0, 0); return [cx, 1.1, cz] as [number, number, number]; })()], h: [0.45, 1.1, 0.45], yaw: f.yaw });
  bb(k, f, -0.45, 0, 0.4, 0.45, 2.2, 0.45, OAK, 0.01);                                    // back
  for (const sx of [-1, 1]) { bb(k, f, sx * 0.45 - 0.025, 0, -0.45, sx * 0.45 + 0.025, 1.0, 0.45, OAK, 0.01); bb(k, f, sx * 0.45 - 0.025, 1.0, -0.45, sx * 0.45 + 0.025, 1.06, 0.45, FR, 0.005);
    bb(k, f, sx * 0.45 - 0.012, 1.06, -0.4, sx * 0.45 + 0.012, 1.95, 0.4, PANE, 0.003, { glass: true }); bb(k, f, sx * 0.45 - 0.025, 1.95, -0.45, sx * 0.45 + 0.025, 2.2, 0.45, OAK, 0.01); }
  bb(k, f, -0.47, 2.2, -0.47, 0.47, 2.28, 0.47, FR, 0.015);                               // roof
  bb(k, f, -0.45, 0, -0.45, 0.45, 0.03, 0.45, FR, 0.005);                                  // floor
  for (const sx of [-1, 1]) {   // the bifold door: two leaves, wood rails and stiles round glass, one leaf folded in a little
    const ang = sx > 0 ? 0.25 : 0; const lf = { x: toWorld(f, sx * 0.21, -0.45)[0], z: toWorld(f, sx * 0.21, -0.45)[1], yaw: f.yaw + ang * sx };
    bb(k, lf, -0.2, 0.05, -0.02, 0.2, 0.9, 0.02, OAK, 0.006); bb(k, lf, -0.2, 0.9, -0.02, -0.17, 2.1, 0.02, FR, 0.004); bb(k, lf, 0.17, 0.9, -0.02, 0.2, 2.1, 0.02, FR, 0.004);
    bb(k, lf, -0.2, 2.07, -0.02, 0.2, 2.15, 0.02, FR, 0.004); bb(k, lf, -0.17, 0.9, -0.006, 0.17, 2.07, 0.006, PANE, 0.002, { glass: true });
  }
  bb(k, f, -0.12, 2.12, -0.05, 0.12, 2.2, 0.05, tint(M.bulb, '#fff0c8', { e: 1.4 }), 0.02);   // the bulb's frosted shade
  bb(k, f, -0.3, 0.95, 0.2, 0.3, 0.98, 0.4, OAK, 0.005);                                  // shelf
  bb(k, f, -0.12, 1.2, 0.34, 0.12, 1.6, 0.4, tint(M.chrome, '#6a6a62'), 0.02);            // the payphone
  bb(k, f, -0.04, 1.38, 0.31, 0.04, 1.58, 0.34, M.black, 0.015);                          // its handset
  bb(k, f, -0.12, 0.985, 0.22, 0.1, 1.05, 0.36, tint(M.paper, '#c8b070'), 0.008);         // the directory on the shelf
  const [lx, lz] = toWorld(f, 0, 0); k.light(lx, 2.05, lz, [1, 0.9, 0.7], 0.4, 'bulb');
  const [mx, mz] = toWorld(f, 0, 0.05), [hx, hz] = toWorld(f, 0, 0.38); k.payphoneMarker(mx, mz, f.yaw + Math.PI, [hx, 1.4, hz], label);   // inside the booth, facing the phone
}
/** Framed photos and a letter menu board on a wall (frame x along the wall, wall at +z). */
export function wallFrames(k: Kit, f: Frame, len: number, y = 1.6, n = 4) {
  for (let q = 0; q < n; q++) {
    const w = k.wr.range(0.22, 0.42), h = w * k.wr.range(0.75, 1.3), x = (q + 0.5) * (len / n) + k.wr.range(-0.1, 0.1), yy = y + k.wr.range(-0.12, 0.12);
    bb(k, f, x - w / 2, yy - h / 2, -0.03, x + w / 2, yy + h / 2, 0, k.wr.pick([M.woodDark, tint(M.chrome, '#9a8458'), M.black]), 0.006);
    bb(k, f, x - w / 2 + 0.03, yy - h / 2 + 0.03, -0.035, x + w / 2 - 0.03, yy + h / 2 - 0.03, -0.03, tint(M.paper, '#b8ad90'), 0.002);
    const [ax, az] = toWorld(f, x, -0.04); k.artSlot('photo', ax, yy, az, w - 0.06, h - 0.06, -Math.sin(f.yaw), -Math.cos(f.yaw));
  }
}
export function letterBoard(k: Kit, f: Frame, w = 0.9, h = 0.6, y = 1.8) {
  bb(k, f, -w / 2, y - h / 2, -0.04, w / 2, y + h / 2, 0, M.woodDark, 0.01);
  bb(k, f, -w / 2 + 0.04, y - h / 2 + 0.04, -0.045, w / 2 - 0.04, y + h / 2 - 0.04, -0.04, tint(M.black, '#1a1a1a'), 0.002);
  const [ax, az] = toWorld(f, 0, -0.05); k.artSlot('menu', ax, y, az, w - 0.1, h - 0.1, -Math.sin(f.yaw), -Math.cos(f.yaw));
}

// ---------------------------------------------------------------- garment loft / fur
/** A coat on a hanger: hook and bar, sloped shoulders, a tapered body (lofted), optional garment bag and paper tag. */
export function hangingCoat(k: Kit, x: number, rodY: number, z: number, yaw: number, o: { fur?: boolean; bag?: boolean; mat?: Mat } = {}) {
  const f: Frame = { x, z, yaw }, seg = k.low ? 5 : 10;
  const fur: Mat = o.mat ?? (o.fur ? k.wr.pick([tint(WM.ticking, '#5a4232'), tint(WM.ticking, '#3a2a20'), tint(WM.ticking, '#8a7a6a'), tint(WM.ticking, '#c8b8a0'), tint(WM.ticking, '#2a2420')]) : k.wr.pick([M.fabricBrown, M.fabricCamel, M.fabricOlive, tint(M.fabricDenim, '#3a3a4a'), M.fabricRust]));
  const furMat: Mat = o.fur ? { ...fur, pat: 24, p: 2, wear: 0.15 } : fur;                   // pattern 24 variant 2: the fur sheen
  k.tube(W(f, 0, rodY + 0.06, 0), W(f, 0, rodY - 0.02, 0), 0.006, M.chrome, 4);                 // hook
  k.tube(W(f, -0.2, rodY - 0.06, 0), W(f, 0.2, rodY - 0.06, 0), 0.008, M.woodDark, k.low ? 3 : 5);   // hanger bar
  const L = o.fur ? 1.05 : 0.95, rings: V3[][] = [];
  const prof: [number, number, number][] = [[0.0, 0.07, 0.05], [0.04, 0.2, 0.07], [0.12, 0.24, 0.1], [0.45, 0.22, 0.11], [L * 0.8, 0.25, 0.12], [L, 0.27, 0.12]]; // [drop, half-width, half-depth]
  for (const [dy, hw, hd] of k.low ? [prof[0], prof[2], prof[5]] : prof) {   // Low: neck, shoulder, hem
 const rg: V3[] = []; for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2; rg.push(W(f, Math.cos(a) * hw * (o.fur ? 1.1 : 1), rodY - 0.07 - dy, -Math.sin(a) * hd * (o.fur ? 1.25 : 1))); } rings.push(rg); }
  k.loft(rings, furMat, { capEnd: true });
  if (!o.bag) for (const sx of [-1, 1]) {                                                    // sleeves: shoulder seam to cuff, hanging slightly forward
    const sw = o.fur ? 1.1 : 1;
    if (k.low) { k.tube(W(f, sx * 0.21 * sw, rodY - 0.13, 0), W(f, sx * 0.25 * sw, rodY - 0.78, -0.06), (o.fur ? 0.068 : 0.052), furMat, 4); continue; }   // Low: one straight sleeve
    k.tube(W(f, sx * 0.21 * sw, rodY - 0.13, 0), W(f, sx * 0.26 * sw, rodY - 0.5, -0.03), (o.fur ? 0.065 : 0.05), furMat, 7);
    k.tube(W(f, sx * 0.26 * sw, rodY - 0.5, -0.03), W(f, sx * 0.25 * sw, rodY - 0.78, -0.06), (o.fur ? 0.07 : 0.055), furMat, 7);
  }
  if (o.bag) {                                                                                // translucent garment bag over it
    const bag: V3[][] = (k.low ? [[0.0, 0.1, 0.07], [L + 0.05, 0.31, 0.16]] : [[0.0, 0.1, 0.07], [0.1, 0.3, 0.16], [L + 0.05, 0.31, 0.16]]).map(([dy, hw, hd]) => Array.from({ length: seg }, (_, i) => { const a = (i / seg) * Math.PI * 2; return W(f, Math.cos(a) * hw, rodY - 0.05 - dy, -Math.sin(a) * hd); }));
    k.loft(bag, { c: [0.75, 0.76, 0.74], pat: 0, p: 0, wear: 0.2 } as Mat, { capEnd: true });
  }
  if (k.wr.chance(0.7) && !k.low) { const [tx, tz] = toWorld(f, 0.18, -0.12); k.box(tx - 0.025, rodY - 0.4, tz - 0.002, tx + 0.025, rodY - 0.34, tz + 0.002, M.paper, { occlude: false }); } // paper tag
}
/** A rail of coats: two posts, a rod, and coats every ~0.18 m (frame x along the rail). */
export function coatRail(k: Kit, f: Frame, len: number, o: { fur?: boolean; bagChance?: number; fill?: number; rodY?: number } = {}) {
  const rodY = o.rodY ?? 1.75;
  for (const lx of [0, len]) { k.tube(W(f, lx, 0, 0), W(f, lx, rodY + 0.05, 0), 0.02, M.chrome, 6); k.cyl(...([...toWorld(f, lx, 0)] as [number, number]).flatMap((v, i) => (i === 0 ? [v, 0] : [v])) as [number, number, number], 0.18, 0.03, M.steel, 6); }
  k.tube(W(f, 0, rodY, 0), W(f, len, rodY, 0), 0.016, M.chrome, 6);
  const n = lowN(k, Math.floor((len - 0.1) / 0.18) + 1);
  for (let q = 0; q < n; q++) { if (!k.wr.chance(o.fill ?? 0.9)) continue; const [wx, wz] = toWorld(f, 0.08 + (q / Math.max(1, n - 1)) * (len - 0.16), 0); hangingCoat(k, wx, rodY, wz, f.yaw + Math.PI / 2 + k.wr.range(-0.15, 0.15), { fur: o.fur, bag: k.wr.chance(o.bagChance ?? 0) }); }
  const [cx, cz] = toWorld(f, len / 2, 0); k.collider({ c: [cx, 0.9, cz], h: [len / 2, 0.9, 0.3], yaw: f.yaw, cover: true });
}
/** Bolts of fabric on a shelf run (rolled cylinders lying along frame z), and a roll of pattern paper. */
export function fabricBolts(k: Kit, f: Frame, len: number, y: number) {
  const n = lowN(k, Math.floor(len / 0.2));
  for (let q = 0; q < n; q++) { const x = 0.1 + (q / n) * (len - 0.2); k.tube(W(f, x, y + 0.09, 0), W(f, x, y + 0.09, 0.55), 0.085, k.wr.pick([M.fabricOlive, M.fabricRust, M.fabricDenim, M.fabricCamel, tint(M.fabricBrown, '#2a2a2a'), tint(M.paper, '#d8d0c0')]), k.low ? 6 : 9); }
}
/** Cutting-table dressing: a spread of pattern paper, chalk, shears, a stack of cut pieces (frame x along the table). */
export function cuttingTableTop(k: Kit, f: Frame, len: number, y: number) {
  bb(k, f, 0.2, y, -0.45, len - 0.3, y + 0.004, 0.45, tint(M.paper, '#d8cfb4'), 0.001);
  k.tube(W(f, len - 0.2, y + 0.07, -0.5), W(f, len - 0.2, y + 0.07, 0.5), 0.065, tint(M.paper, '#e0d8c4'), 10);   // pattern paper roll
  for (let q = 0; q < 3; q++) { const x = k.wr.range(0.4, len - 0.6); bb(k, f, x, y + 0.004, -0.2, x + 0.45, y + 0.03, 0.15, k.wr.pick([M.fabricOlive, M.fabricBrown, M.fabricRust]), 0.003); }
  const sx = k.wr.range(0.5, len - 0.8); bb(k, f, sx, y + 0.004, 0.25, sx + 0.25, y + 0.015, 0.29, M.chrome, 0.003);   // shears
  bb(k, f, sx + 0.35, y + 0.004, 0.25, sx + 0.4, y + 0.012, 0.28, M.enamelWhite, 0.002);                                  // tailor's chalk
}
/** Steam press: a padded buck on a cast base, the head on a hinge arm, a hose and a pedal. */
export function steamPress(k: Kit, f: Frame) {
  bb(k, f, -0.35, 0, -0.3, 0.35, 0.8, 0.3, tint(M.paintGrey, '#5a5a5a'), 0.03, { collide: 'cover' });
  bb(k, f, -0.55, 0.8, -0.2, 0.55, 0.92, 0.2, tint(M.fabricCamel, '#c8bca0'), 0.05);
  bb(k, f, -0.55, 1.1, -0.2, 0.55, 1.2, 0.2, M.chrome, 0.04);
  k.tube(W(f, 0.3, 1.2, 0.15), W(f, 0.3, 1.5, 0.25), 0.03, M.steel, 6); k.tube(W(f, 0.3, 1.5, 0.25), W(f, 0.3, 0.8, 0.35), 0.03, M.steel, 6);
  k.tube(W(f, -0.3, 1.15, 0.2), W(f, -0.6, 2.2, 0.5), 0.015, M.rubber, 5);                    // steam hose up to the line
  k.tube(W(f, -0.24, 1.24, -0.26), W(f, 0.24, 1.24, -0.26), 0.014, M.steel, 6); for (const x of [-0.24, 0.24]) k.tube(W(f, x, 1.24, -0.26), W(f, x, 1.17, -0.18), 0.012, M.steel, 5);   // the bar the presser pulls the head down by
  bb(k, f, -0.16, 0.05, -0.46, 0.16, 0.08, -0.3, M.steel, 0.008);                              // the pedal
}
/** Exposed sprinkler and steam lines across a ceiling (rect in world x/z), with heads every ~3 m. */
export function ceilingPipes(k: Kit, x0: number, z0: number, x1: number, z1: number, ceil: number) {
  const zA = z0 + (z1 - z0) * 0.3, zB = z0 + (z1 - z0) * 0.7;
  for (const z of [zA, zB]) {
    k.tube([x0 + 0.1, ceil - 0.25, z], [x1 - 0.1, ceil - 0.25, z], 0.03, tint(M.paintRed, '#8a3a2a'), k.low ? 5 : 8);
    for (let x = x0 + 1.5; x < x1 - 0.5; x += 3) { k.tube([x, ceil - 0.25, z], [x, ceil - 0.38, z], 0.012, M.chrome, 5); k.cyl(x, ceil - 0.42, z, 0.03, 0.04, tint(M.chrome, '#a08850'), 6); }
    for (let x = x0 + 0.8; x < x1; x += 2.4) k.tube([x, ceil - 0.25, z], [x, ceil, z], 0.008, M.steel, 4);   // hangers
  }
  k.tube([x0 + 0.1, ceil - 0.15, z1 - 0.15], [x1 - 0.1, ceil - 0.15, z1 - 0.15], 0.05, tint(M.paintGrey, '#7a7468'), k.low ? 5 : 8); // steam main
}
/** Red fire buckets on a wall rack (frame x along the wall). */
export function fireBuckets(k: Kit, f: Frame, n = 3) {
  bb(k, f, -0.05, 1.45, -0.08, n * 0.32 + 0.05, 1.5, 0, M.woodDark, 0.005);
  for (let q = 0; q < n; q++) { const [wx, wz] = toWorld(f, 0.16 + q * 0.32, -0.12); k.cyl(wx, 1.05, wz, 0.1, 0.32, M.paintRed, 8, { r1: 0.14 }); }
  const [ax, az] = toWorld(f, n * 0.16, -0.05); k.artSlot('sign', ax, 1.62, az, 0.5, 0.12, -Math.sin(f.yaw), -Math.cos(f.yaw)); // FIRE
}
/** Time clock and card racks by the door (frame: wall at +z). */
export function timeClock(k: Kit, f: Frame, /** the slat racks at its sides (leave them out where a timeCardRack hangs beside it) */ racks = true) {
  bb(k, f, -0.18, 1.2, -0.18, 0.18, 1.6, 0, tint(M.paintGrey, '#6a6a5a'), 0.02);
  if (k.low) { const [cx, cz] = toWorld(f, 0, -0.185); k.cyl(cx, 1.48, cz, 0.08, 0.005, M.enamelWhite, 12); }
  else {   // the dial with its hands, the card slot under it, the punch lever, the maker's plate
    const P = (x: number, y: number, z: number): [number, number, number] => { const [wx, wz] = toWorld(f, x, z); return [wx, y, wz]; }, INK = tint(M.black, '#1c1a18'), CH = tint(M.chrome, '#a8a294');
    k.tube(P(0, 1.47, -0.18), P(0, 1.47, -0.192), 0.108, CH, 20); k.tube(P(0, 1.47, -0.19), P(0, 1.47, -0.194), 0.096, tint(M.enamelWhite, '#e2dcc8'), 20);
    for (let q = 0; q < 12; q++) { const t = q * Math.PI / 6; k.tube(P(Math.sin(t) * 0.078, 1.47 + Math.cos(t) * 0.078, -0.1945), P(Math.sin(t) * 0.09, 1.47 + Math.cos(t) * 0.09, -0.1945), 0.0022, INK, 3); }
    k.tube(P(0, 1.47, -0.196), P(-0.052, 1.488, -0.196), 0.0035, INK, 3); k.tube(P(0, 1.47, -0.197), P(0.03, 1.542, -0.197), 0.0025, INK, 3);
    bb(k, f, -0.07, 1.285, -0.225, 0.07, 1.33, -0.175, CH, 0.006); bb(k, f, -0.055, 1.329, -0.205, 0.055, 1.332, -0.195, INK, 0.001); bb(k, f, 0.115, 1.27, -0.235, 0.14, 1.295, -0.175, INK, 0.005); bb(k, f, -0.05, 1.225, -0.183, 0.05, 1.25, -0.179, tint(M.chrome, '#8a7440'), 0.002); }
  if (racks) for (const sx of [-0.5, 0.5]) { if (k.low) { bb(k, f, sx - 0.15, 0.9, -0.04, sx + 0.15, 1.72, 0, M.steel, 0.003); continue; } for (let q = 0; q < 8; q++) bb(k, f, sx - 0.15, 0.9 + q * 0.11, -0.04, sx + 0.15, 0.95 + q * 0.11, 0, M.steel, 0.003); }   // Low: one rack face per side
  const [mx, mz] = toWorld(f, 0, -0.5); k.marker('prop', mx, 1.4, mz, 'time clock (punch cards)');
}

// ---------------------------------------------------------------- dock / workshop
export function pallet(k: Kit, x: number, y: number, z: number, yaw: number, load = true) {
  const f: Frame = { x, z, yaw };
  for (let q = 0; q < 5; q++) bb(k, f, -0.6, y + 0.12, -0.5 + q * 0.24, 0.6, y + 0.14, -0.4 + q * 0.24, tint(M.planksWorn, '#8a7050'), 0.004);
  for (const sx of [-0.55, 0, 0.55]) bb(k, f, sx - 0.05, y, -0.5, sx + 0.05, y + 0.12, 0.5, tint(M.planksWorn, '#7a6040'), 0.004);
  if (load) for (let q = 0; q < k.wr.int(1, 4); q++) { const s = k.wr.range(0.35, 0.5); const ox = k.wr.range(-0.3, 0.3), oz = k.wr.range(-0.25, 0.25); bb(k, f, ox - s / 2, y + 0.14 + q * 0.42, oz - s / 2, ox + s / 2, y + 0.14 + q * 0.42 + 0.4, oz + s / 2, q % 2 ? WM.cardboard : tint(WM.cardboard, '#8a6a48'), 0.01); }
  k.collider({ c: [x, y + 0.5, z], h: [0.6, 0.5, 0.5], yaw, cover: true });
}
export function crate(k: Kit, x: number, y: number, z: number, s = 0.6) {
  bb(k, { x, z, yaw: k.wr.range(-0.2, 0.2) }, -s / 2, y, -s / 2, s / 2, y + s * 0.8, s / 2, tint(M.planksWorn, '#8a7050'), 0.01, { collide: 'cover' });
  for (const t of [0.15, 0.65]) k.box(x - s / 2 - 0.005, y + s * 0.8 * t, z - s / 2 - 0.005, x + s / 2 + 0.005, y + s * 0.8 * t + 0.04, z + s / 2 + 0.005, tint(M.planksWorn, '#6a5030'), { occlude: false });
}
/** Platform scale (dock): steel deck, column, the round dial. */
export function platformScale(k: Kit, f: Frame) {
  bb(k, f, -0.45, 0, -0.35, 0.45, 0.12, 0.35, M.steel, 0.01, { collide: true });
  k.tube(W(f, 0, 0.12, 0.33), W(f, 0, 1.3, 0.33), 0.03, tint(M.paintGrey, '#5a5a52'), 6);
  const [dx, dz] = toWorld(f, 0, 0.3); k.cyl(dx, 1.3, dz, 0.16, 0.06, M.enamelWhite, 12);
  const [mx, mz] = toWorld(f, 0, -0.6); k.marker('prop', mx, 0.5, mz, 'platform scale');
}

// ---------------------------------------------------------------- plant room (boiler)
/** A riveted fire-tube boiler on brick piers, axis along frame x: shell bands with rivet rows, front plate with firebox
 *  and ash doors, gauge glass and pressure gauges, safety valve, flue, a feed-water line with valve wheels. */
/** `flue`: height of the stack over the shell. `cold`: no fire, no glow. `openIf`: a story flag that swings the firebox door
 *  open on a bed of coals (else it is shut). */
export function boiler(k: Kit, f: Frame, L = 2.6, R = 0.8, y0 = 0, o: { flue?: number; cold?: boolean; openIf?: string } = {}) {
  const seg = k.low ? 12 : 18, cy = y0 + 0.35 + R;
  k.tube(W(f, -L / 2, cy, 0), W(f, L / 2, cy, 0), R, tint(M.steel, '#76746a'), seg);
  for (let q = 0; q <= 4; q++) {                                                            // shell plate seams and rivets
    const x = -L / 2 + (q / 4) * L; k.tube(W(f, x - 0.02, cy, 0), W(f, x + 0.02, cy, 0), R + 0.012, tint(M.steel, '#55524a'), seg);
    if (!k.low) for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; const [wx, wz] = toWorld(f, x, Math.sin(a) * (R + 0.015)); k.cyl(wx, cy + Math.cos(a) * (R + 0.015) - 0.008, wz, 0.012, 0.016, tint(M.steel, '#8a867a'), 4); }
  }
  for (const px of [-L / 2 + 0.4, L / 2 - 0.4]) bb(k, f, px - 0.25, y0, -0.6, px + 0.25, y0 + 0.38, 0.6, M.brick, 0.01, { collide: true });
  // front plate: firebox and ash doors, the glow
  bb(k, f, -L / 2 - 0.06, cy - R, -R, -L / 2, cy + R * 0.9, R, tint(M.steel, '#3a3630'), 0.02);
  const firebox = () => bb(k, f, -L / 2 - 0.1, cy - 0.45, -0.3, -L / 2 - 0.06, cy + 0.05, 0.3, tint(M.black, '#2a1a10'), 0.02);
  if (!o.openIf) firebox(); else {
    k.variant(`${o.openIf}_shut`, { none: [o.openIf], show: 'before' }, firebox);
    k.variant(`${o.openIf}_open`, { all: [o.openIf], show: 'after' }, () => {   // the mouth: a brick throat, coals banked to the back, flames; the leaf swung back on its hinge
      const X = -L / 2 - 0.062, face = (y0f: number, y1f: number, za: number, zb: number, d: number, m: Mat) => bb(k, f, X - d, y0f, za, X - d + 0.002, y1f, zb, m, 0);
      face(cy - 0.43, cy + 0.03, -0.27, 0.27, 0.001, tint(M.bulb, '#1c0502', { e: 0.5 }));
      for (let q = 0; q < 9; q++) face(cy - 0.43, cy - 0.03 - q * 0.026, -0.265 + q * 0.008, 0.265 - q * 0.008, 0.002 + q * 0.0005, tint(M.bulb, ['#260602', '#320802', '#420b03', '#560f03', '#6e1504', '#861c05', '#9c2406', '#b22e08', '#c4380a'][q], { e: 0.6 + q * 0.09 }));   // the glow falling off up the throat
      const h = (q: number, t: number) => { const v = Math.sin(q * 12.99 + t * 78.23) * 43758.55; return v - Math.floor(v); };
      for (let q = 0; q < (k.low ? 14 : 60); q++) { const z = -0.25 + h(q, 1) * 0.5, y = cy - 0.43 + h(q, 2) * (0.13 - Math.abs(z) * 0.28), r = 0.01 + h(q, 3) * 0.014, hot = h(q, 4) * (1 - Math.abs(z) * 1.6), [wx, wz] = toWorld(f, X - 0.006 - h(q, 5) * 0.012, z); k.obox(wx, y + r, wz, r, r * 0.8, r * 1.1, h(q, 6) * 3, tint(M.bulb, hot < 0.3 ? '#3a0f06' : hot < 0.6 ? '#b8380c' : '#ee7a26', { e: 0.6 + hot * 1.7 }), { occlude: false }); }   // the bed of coals
      for (const [a, b, c2, d] of [[cy - 0.47, cy - 0.43, -0.31, 0.31], [cy + 0.03, cy + 0.07, -0.31, 0.31], [cy - 0.43, cy + 0.03, -0.31, -0.27], [cy - 0.43, cy + 0.03, 0.27, 0.31]]) bb(k, f, -L / 2 - 0.1, a, c2, -L / 2 - 0.06, b, d, tint(M.steel, '#4a443c'), 0.005);
      bb(k, f, -L / 2 - 0.62, cy - 0.45, 0.3, -L / 2 - 0.1, cy + 0.05, 0.34, tint(M.black, '#2a1a10'), 0.015);
    });
  }
  bb(k, f, -L / 2 - 0.1, y0 + 0.4, -0.35, -L / 2 - 0.06, y0 + 0.7, 0.35, tint(M.black, '#1a1410'), 0.02);
  if (!o.cold) { const [gx, gz] = toWorld(f, -L / 2 - 0.5, 0); k.light(gx, cy - 0.2, gz, [1, 0.45, 0.15], 0.8, 'neon', 2); }
  // gauges, gauge glass, safety valve, flue
  for (const lz of [-0.35, 0.35]) { const [wx, wz] = toWorld(f, -L / 2 - 0.08, lz); k.cyl(wx, cy + R * 0.6, wz, 0.08, 0.04, M.enamelWhite, 12); }
  k.tube(W(f, -L / 2 - 0.1, cy + 0.1, 0.55), W(f, -L / 2 - 0.1, cy + 0.6, 0.55), 0.02, M.glass, 6);
  k.tube(W(f, 0.3, cy + R, 0), W(f, 0.3, cy + R + 0.35, 0), 0.06, tint(M.chrome, '#a08850'), 8);
  k.tube(W(f, L / 2 - 0.3, cy + R, 0), W(f, L / 2 - 0.3, cy + R + (o.flue ?? 2.0), 0), 0.18, tint(M.steel, '#3a3630'), 10);
  // feed-water line along the shell crown, off-centre, on short saddle straps (oversight v3: the old line hung 0.2 m out with
  // long diagonal brackets that read as stray rods); valves on it: a bonnet, the gland nut, a short vertical stem and a
  // horizontal handwheel with four spokes
  const fz = R * 0.45, fy = cy + Math.sqrt(R * R - fz * fz) + 0.07;
  k.tube(W(f, -L / 2 + 0.2, fy, fz), W(f, L / 2 - 0.05, fy, fz), 0.04, tint(M.paintGrey, '#5a544a'), 8);
  for (const bx of [-L / 2 + 0.4, 0.1, L / 2 - 0.55]) { const [sx, sz] = toWorld(f, bx, fz); k.box(sx - 0.03, fy - 0.1, sz - 0.03, sx + 0.03, fy - 0.03, sz + 0.03, tint(M.steel, '#3a3630'), { occlude: false }); k.tube(W(f, bx, fy + 0.045, fz - 0.05), W(f, bx, fy + 0.045, fz + 0.05), 0.008, tint(M.steel, '#3a3630'), 4); }
  for (const vx of [-0.4, 0.6]) {
    const lp = W(f, vx, fy, fz), IRON = tint(M.steel, '#3a3630'), y0v = lp[1] + 0.03;
    k.cyl(lp[0], y0v, lp[2], 0.04, 0.08, IRON, 8); k.cyl(lp[0], y0v + 0.08, lp[2], 0.026, 0.035, tint(M.chrome, '#a08850'), 6); k.cyl(lp[0], y0v + 0.115, lp[2], 0.009, 0.1, M.steel, 5);
    const wy = y0v + 0.2, rr = 0.1;
    for (let q = 0; q < 8; q++) { const a0 = (q / 8) * Math.PI * 2, a1 = ((q + 1) / 8) * Math.PI * 2; k.tube([lp[0] + Math.cos(a0) * rr, wy, lp[2] + Math.sin(a0) * rr], [lp[0] + Math.cos(a1) * rr, wy, lp[2] + Math.sin(a1) * rr], 0.011, M.paintRed, 4); if (q % 2 === 0) k.tube([lp[0], wy, lp[2]], [lp[0] + Math.cos(a0) * rr, wy, lp[2] + Math.sin(a0) * rr], 0.007, M.paintRed, 4); }
    k.cyl(lp[0], wy - 0.015, lp[2], 0.018, 0.03, M.paintRed, 6);
  }
  const [cx, cz] = toWorld(f, 0, 0); k.collider({ c: [cx, cy, cz], h: [L / 2 + 0.1, R, R], yaw: f.yaw, cover: true });
}
/** Coal bunker with a chute from the sidewalk hatch, a shovel and a scatter of coal (frame x along the bin). */
export function coalBunker(k: Kit, f: Frame, w = 1.2, d = 1.1) {
  bb(k, f, 0, 0, 0, w, 0.9, d, tint(M.planksWorn, '#3a3028'), 0.01, { collide: true });
  bb(k, f, 0.05, 0.6, 0.05, w - 0.05, 0.86, d - 0.05, M.black, 0.03);
  k.tube(W(f, w / 2, 0.95, d / 2), W(f, w / 2 + 0.4, 2.8, d + 0.6), 0.22, tint(M.steel, '#3a3630'), 8);       // chute up to the street hatch
  k.tube(W(f, -0.25, 0, 0.2), W(f, -0.15, 1.3, 0.35), 0.015, M.wood, 5);                                       // shovel handle
  bb(k, f, -0.4, 0, 0.1, -0.15, 0.02, 0.4, M.steel, 0.005);
  for (let q = 0; q < lowN(k, 16); q++) { const x = k.wr.range(-0.6, w + 0.3), z = k.wr.range(-0.5, -0.05); const [wx, wz] = toWorld(f, x, z); k.box(wx, 0, wz, wx + 0.08, 0.05, wz + 0.07, M.black, { occlude: false }); }
}
/** Caged work light hanging on its cord: a bright pool. */
export function workLight(k: Kit, x: number, z: number, ceil: number, drop = 1.2, intensity = 2.2) {
  k.tube([x, ceil, z], [x, ceil - drop, z], 0.004, M.black, 4);
  k.cyl(x, ceil - drop - 0.14, z, 0.07, 0.14, M.steel, 8, { top: false });
  k.cyl(x, ceil - drop - 0.12, z, 0.035, 0.08, M.bulb, 6);
  k.light(x, ceil - drop - 0.12, z, [1, 0.85, 0.6], intensity, 'shade');
}

// ---------------------------------------------------------------- office / transit
export function paperStacks(k: Kit, x: number, y: number, z: number, n = 3) {
  for (let q = 0; q < n; q++) { const h = k.wr.range(0.03, 0.12); const ox = k.wr.range(-0.15, 0.15), oz = k.wr.range(-0.1, 0.1); k.obox(x + ox, y + h / 2, z + oz, 0.11, h / 2, 0.15, k.wr.range(-0.3, 0.3), q % 2 ? M.paper : M.newsprint); }
}
export function typewriter(k: Kit, x: number, y: number, z: number, yaw: number) {
  const f: Frame = { x, z, yaw };
  bb(k, f, -0.2, y, -0.15, 0.2, y + 0.1, 0.15, M.black, 0.02);
  bb(k, f, -0.24, y + 0.1, 0.05, 0.24, y + 0.16, 0.12, M.black, 0.03);
  k.tube(W(f, -0.22, y + 0.17, 0.09), W(f, 0.22, y + 0.17, 0.09), 0.025, M.rubber, 8);
  bb(k, f, -0.1, y + 0.17, 0.07, 0.1, y + 0.32, 0.075, M.paper, 0.001);
}
export function litter(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, n: number) {
  for (let q = 0; q < lowN(k, n); q++) { const x = k.wr.range(x0, x1), z = k.wr.range(z0, z1), r = k.wr.next(); if (r < 0.5) {
      // oversight (Penn v3: "flat white squares"): the same three rolls, but a sheet folded in half with one leaf lifted off
      // the crease (newsprint), or a crumpled ball of three wads (paper), never a flat square
      const hx = k.wr.range(0.05, 0.14), hz = k.wr.range(0.04, 0.1), yaw = k.wr.range(0, 3), c = Math.cos(yaw), s = Math.sin(yaw);
      if (r < 0.25) { const ox = c * hx * 0.5, oz = -s * hx * 0.5; k.obox(x - ox, y + 0.003, z - oz, hx * 0.5, 0.0025, hz, yaw, tint(M.newsprint, '#cfc8b4')); k.obox(x + ox * 0.9, y + 0.012, z + oz * 0.9, hx * 0.45, 0.0025, hz * 0.96, yaw + 0.06, tint(M.newsprint, '#e0dacb')); }
      else { const w = 0.011 + hz * 0.1; for (let i = 0; i < 5; i++) { const a = yaw + i * 1.3, d = w * (i ? 0.9 : 0); k.obox(x + Math.cos(a) * d, y + w * (i ? 0.45 : 0.75), z - Math.sin(a) * d, w * (i ? 0.8 : 1.0), w * (i ? 0.45 : 0.75), w * (i ? 0.5 : 0.9), a * 1.7, tint(M.paper, ['#d8d2c4', '#bdb5a4', '#cac2b0', '#e2dccf', '#b0a894'][i]), { occlude: false }); } }
    } else if (r < 0.75) k.cyl(x, y, z, 0.03, 0.11, k.wr.pick([M.paintRed, M.chrome, M.enamelWhite]), 6); else k.box(x, y, z, x + 0.015, y + 0.005, z + 0.04, WM.stuffing, { occlude: false }); }
}

// ---------------------------------------------------------------- garment-district carts and floor (Arden/Varelas v3)
/** Two-wheel hand truck leaning back on its wheels (frame -z = the nose plate side): rails, cross bars, nose plate, wheels, grips. */
export function handTruck(k: Kit, f: Frame, lean = 0.32, mat: Mat = tint(M.paintRed, '#7a1e18')) {
  const H = 1.3;
  const P = (x: number, h: number) => W(f, x, 0.12 + h * Math.cos(lean), -0.05 + h * Math.sin(lean)); // rails rise from the axle, leaning back (+z)
  for (const x of [-0.2, 0.2]) { k.tube(P(x, 0), P(x, H), 0.016, mat, 6); k.tube(P(x, H), P(x * 0.7, H + 0.12), 0.014, M.rubber, 5); }
  for (const h of [0.35, 0.75, 1.1]) k.tube(P(-0.2, h), P(0.2, h), 0.01, mat, 4);
  bb(k, f, -0.2, 0.0, -0.32, 0.2, 0.02, -0.05, M.steel, 0.004);                                             // nose plate on the floor
  for (const x of [-0.27, 0.27]) { const [cx, cz] = toWorld(f, x, 0.02); k.tube([cx - Math.cos(f.yaw) * 0.03, 0.12, cz + Math.sin(f.yaw) * 0.03], [cx + Math.cos(f.yaw) * 0.03, 0.12, cz - Math.sin(f.yaw) * 0.03], 0.12, M.rubber, k.low ? 8 : 12); }
  k.tube(W(f, -0.27, 0.12, 0.02), W(f, 0.27, 0.12, 0.02), 0.012, M.steel, 4);                              // axle
  const [cx, cz] = toWorld(f, 0, 0.2); k.collider({ c: [cx, 0.6, cz], h: [0.3, 0.6, 0.3], yaw: f.yaw, cover: false });
}
/** A bolt cart like the 1973 reference: a steel-frame cart on casters, fabric bolts standing in it, a rope over the top. */
export function boltCart(k: Kit, f: Frame) {
  const fr = tint(M.steel, '#5a5a56');
  bb(k, f, -0.45, 0.14, -0.3, 0.45, 0.18, 0.3, fr, 0.005, { collide: 'cover' });
  for (const [x, z] of [[-0.42, -0.27], [0.42, -0.27], [-0.42, 0.27], [0.42, 0.27]]) { k.tube(W(f, x, 0.16, z), W(f, x, 1.05, z), 0.012, fr, 4); k.cyl(...(W(f, x, 0, z) as [number, number, number]), 0.05, 0.1, M.rubber, 6); }
  for (const z of [-0.27, 0.27]) k.tube(W(f, -0.42, 1.05, z), W(f, 0.42, 1.05, z), 0.01, fr, 4);
  for (const x of [-0.42, 0.42]) k.tube(W(f, x, 1.05, -0.27), W(f, x, 1.05, 0.27), 0.01, fr, 4);
  const cols = [M.fabricOlive, M.fabricRust, M.fabricDenim, M.fabricCamel, tint(M.paper, '#d8d0c0'), tint(M.fabricBrown, '#5a3a2a'), M.fabricPlaid];
  const n = lowN(k, 9);
  for (let q = 0; q < n; q++) { const x = -0.33 + (q % 3) * 0.33 + k.wr.range(-0.04, 0.04), z = -0.18 + Math.floor(q / 3) * 0.18; const h = k.wr.range(1.0, 1.35); k.tube(W(f, x, 0.18, z), W(f, x + k.wr.range(-0.05, 0.05), 0.18 + h, z + k.wr.range(-0.05, 0.05)), 0.075, k.wr.pick(cols), k.low ? 6 : 9); }
  k.tube(W(f, -0.45, 1.25, 0), W(f, 0.45, 1.3, 0.05), 0.008, tint(M.paper, '#c8b890'), 4);                  // rope
}
/** Cartons queued for delivery along a wall (frame x along the wall): stacks of 1-3 with paper labels. */
export function cartonQueue(k: Kit, f: Frame, len: number) {
  const cols = [tint(M.paper, '#a08060'), tint(M.paper, '#8a6a48'), tint(M.paper, '#b89a70')];
  for (let x = 0.3; x < len - 0.3; x += k.wr.range(0.55, 0.75)) {
    const h = 1 + k.wr.int(0, 2); let y = 0;
    for (let q = 0; q < h; q++) { const s = k.wr.range(0.4, 0.55), hh = k.wr.range(0.3, 0.45); bb(k, { ...f, yaw: f.yaw + k.wr.range(-0.08, 0.08) }, x - s / 2, y, 0.05, x + s / 2, y + hh, 0.05 + s, k.wr.pick(cols), 0.008, { collide: q === 0 ? 'cover' : undefined }); bb(k, f, x - 0.08, y + hh * 0.4, 0.04, x + 0.08, y + hh * 0.7, 0.05, M.paper, 0.001); y += hh; }
  }
}
/** Cutting scraps on the floor around tables: little offcuts of cloth and pattern paper. */
export function scraps(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, n: number) {
  const cols = [M.fabricOlive, M.fabricRust, M.fabricDenim, M.fabricCamel, tint(M.paper, '#d8cfb4'), tint(M.fabricBrown, '#5a3a2a')];
  for (let q = 0; q < lowN(k, n); q++) { const x = k.wr.range(x0, x1), z = k.wr.range(z0, z1), s = k.wr.range(0.05, 0.18); const yaw = k.wr.range(0, Math.PI), m = k.wr.pick(cols);
    // a flat offcut, cut crooked: five or six corners (a rounded slab cost 130 vertices and read as a tile)
    const n2 = 5 + (q % 2), ring: number[] = []; for (let i = 0; i < n2; i++) { const a = i / n2 * Math.PI * 2, h = Math.sin((x + i * 3.7) * 91.7 + z * 47.3 + i) * 0.5 + 0.5, r = s * (0.55 + h * 0.6), u = Math.cos(a) * r, v = Math.sin(a) * r * 0.55; ring.push(x + u * Math.cos(yaw) - v * Math.sin(yaw), z + u * Math.sin(yaw) + v * Math.cos(yaw)); }
    k.polyFloor(ring, y + 0.002 + (q % 5) * 0.0006, m); }
}
/** A canvas scrap bin on casters (cutting floor). */
export function scrapBin(k: Kit, x: number, z: number) {
  const f: Frame = { x, z, yaw: k.wr.range(-0.3, 0.3) };
  bb(k, f, -0.4, 0.1, -0.3, 0.4, 0.75, 0.3, tint(M.fabricCamel, '#8a7a5a'), 0.04, { collide: 'cover' });
  scraps(k, x - 0.3, z - 0.2, x + 0.3, z + 0.2, 0.75, 8); for (const [a, b] of [[-0.32, -0.22], [0.32, -0.22], [-0.32, 0.22], [0.32, 0.22]]) k.cyl(x + a, 0, z + b, 0.035, 0.1, M.rubber, 6);
}
/** Time card rack beside the clock: a slotted board with cards. */
export function timeCardRack(k: Kit, f: Frame, rows = 10) {
  bb(k, f, -0.25, 1.0, -0.03, 0.25, 1.0 + rows * 0.05 + 0.06, 0, tint(M.woodDark, '#5a4030'), 0.004);
  if (k.low) { for (let q = 0; q < rows * 2; q++) k.wr.chance(0.8); bb(k, f, -0.2, 1.03, -0.045, 0.2, 1.03 + rows * 0.05, -0.03, tint(M.paper, '#e8e0c8'), 0.001); return; }   // Low: the cards as one block
  // each card stands in a steel pocket, its top third showing: a printed head line, the odd salmon one of the night shift
  const TONE = ['#e8e0c8', '#e2d8bc', '#ddd2b4', '#d9a98c'];
  for (let q = 0; q < rows * 2; q++) { const has = k.wr.chance(0.8), x = q % 2 ? 0.025 : -0.215, y = 1.03 + Math.floor(q / 2) * 0.05, up = 0.028 + ((q * 7) % 5) * 0.003, lean = ((q * 5) % 3 - 1) * 0.004;
    bb(k, f, x, y - 0.004, -0.05, x + 0.19, y + 0.014, -0.03, tint(M.steel, '#6a675c'), 0.002); if (!has) continue;
    bb(k, f, x + 0.012 + lean, y, -0.042, x + 0.176 + lean, y + 0.012 + up, -0.038, tint(M.paper, TONE[(q * 11) % 13 === 0 ? 3 : (q * 3) % 3]), 0.0005); bb(k, f, x + 0.025 + lean, y + up, -0.0428, x + 0.12 + lean, y + up + 0.004, -0.042, tint(M.paper, '#4a4a5a'), 0.0003); }
}
