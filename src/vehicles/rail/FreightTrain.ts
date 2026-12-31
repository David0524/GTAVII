import * as THREE from 'three/webgpu';
import { attribute, uniform } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../gen/rng';
import { GOTHIC } from '../gen/fleetSide';

/**
 * The slow freight on the High Line (mission.side_high_line, subject `prop.freight_train`): a switcher, three boxcars and a
 * caboose at walking pace over the end of W 30th St, 110 m and more away. A far thing: one painted sheet, one material, five
 * draws while it passes and none otherwise, no physics. The road is narrative's Penn Continental; cars face -z like all others.
 * Heights are above the rail. References: docs/refs/vehicles.md.
 */
export type RailCar = 'switcher' | 'box' | 'caboose';
const SHEET = 1024;
/** Painted regions of the sheet in px: x, y, w, h. */
const R = {
  box0: [0, 0, 1024, 222], box1: [0, 222, 1024, 222], box2: [0, 444, 1024, 222], caboose: [0, 666, 760, 184], end: [764, 666, 256, 184], switcher: [0, 852, 1024, 156], plain: [4, 1012, 8, 8],
} as const;
type Region = keyof typeof R;
/** length over the body, over the couplers, truck centers' half distance, floor and eaves */
export const RAIL_CARS: Record<RailCar, { body: number; over: number; truck: number }> = {
  switcher: { body: 13.2, over: 13.9, truck: 3.4 }, box: { body: 12.4, over: 13.5, truck: 4.7 }, caboose: { body: 9.2, over: 11.0, truck: 3.3 },
};
/** The three boxcar paints of 1974: oxide red, the road's new green, an older faded brown. */
const BOX = [
  { paint: '#754536', ink: '#d6cfbe', name: 'PENN CONTINENTAL', no: '268114' },
  { paint: '#456359', ink: '#dcd8c8', name: 'PENN CONTINENTAL', no: '165530' },
  { paint: '#6e5444', ink: '#b3a68e', name: '', no: '87042' },
] as const;

type G2 = CanvasRenderingContext2D;
/** Streaks, rust and soot: what fifteen years outdoors leave on a steel side. */
function weather(g: G2, w: number, h: number, r: () => number, heavy: number) {
  for (let i = 0; i < 90 * heavy; i++) {
    const x = r() * w, y = r() * h * 0.7, l = h * (0.1 + r() * 0.5), f = g.createLinearGradient(0, y, 0, y + l), a = 0.05 + r() * 0.13;
    const c = r() < 0.45 ? '92,44,20' : r() < 0.6 ? '18,16,14' : '190,180,160';
    f.addColorStop(0, `rgba(${c},${a})`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; g.fillRect(x, y, 1 + r() * 5, l);
  }
  for (let i = 0; i < 40 * heavy; i++) { g.fillStyle = `rgba(${84 + r() * 30 | 0},${38 + r() * 14 | 0},16,${0.25 + r() * 0.4})`; g.beginPath(); g.ellipse(r() * w, h * (1 - Math.pow(r(), 2.2) * 0.9), 1 + r() * 6, 1 + r() * 3, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h * 0.6, q = 30 + r() * 90, f = g.createRadialGradient(x, y, 0, x, y, q); f.addColorStop(0, `rgba(206,196,180,${0.05 + r() * 0.09})`); f.addColorStop(1, 'rgba(206,196,180,0)'); g.fillStyle = f; g.fillRect(x - q, y - q, q * 2, q * 2); } // chalked by the sun
  const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(20,18,16,0.32)'); d.addColorStop(0.12, 'rgba(20,18,16,0)'); d.addColorStop(0.65, 'rgba(60,48,36,0)'); d.addColorStop(1, 'rgba(60,48,36,0.5)');
  g.fillStyle = d; g.fillRect(0, 0, w, h);
}
function paintBox(g: G2, w: number, h: number, k: number) {
  const b = BOX[k], r = rng(k * 131 + 17), m = w / RAIL_CARS.box.body;
  g.fillStyle = b.paint; g.fillRect(0, 0, w, h);
  // riveted sheets either side of the door, each its own faint shade
  const n = 5, side = (w - 2.1 * m) / 2;
  for (const x0 of [0, w - side]) for (let i = 0; i < n; i++) {
    const x = x0 + (i * side) / n; g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,240,220'},${r() * 0.07})`; g.fillRect(x, 0, side / n, h);
    g.fillStyle = 'rgba(0,0,0,0.38)'; g.fillRect(x + side / n - 2, 0, 2, h); g.fillStyle = 'rgba(255,240,220,0.13)'; g.fillRect(x + side / n, 0, 1.5, h);
  }
  // the lettering, sprayed through stencils: name and number left of the door, weights below and right
  g.fillStyle = b.ink; g.textBaseline = 'middle'; g.textAlign = 'left'; g.globalAlpha = 0.86;
  if (b.name) { const [a, c] = b.name.split(' '); g.font = `700 44px ${GOTHIC}`; g.fillText(a, 34, h * 0.27); g.fillText(c, 34, h * 0.27 + 46, side - 60); g.font = `700 34px ${GOTHIC}`; g.fillText(b.no, 34, h * 0.27 + 92); }
  else { g.font = `700 38px ${GOTHIC}`; g.fillText('PNCT', 40, h * 0.34); g.fillText(b.no, 40, h * 0.34 + 42); }
  g.font = `700 10px ${GOTHIC}`; for (let i = 0; i < 4; i++) { g.fillText(['CAPY 110000', 'LD LMT 121300', 'LT WT 47700', 'NEW 6-57'][i], 36, h * 0.8 + i * 11); g.fillText(['IL 40-6', 'IW 9-2', 'IH 10-6', 'CU FT 3898'][i], w - side + 40, h * 0.74 + i * 11); }
  g.globalAlpha = 1;
  // ladders at both ends
  for (const x of [8, w - 34]) { g.fillStyle = 'rgba(0,0,0,0.4)'; for (let i = 0; i < 8; i++) g.fillRect(x, h * (0.1 + i * 0.115) + 3, 26, 3); g.fillStyle = b.paint; for (let i = 0; i < 8; i++) g.fillRect(x, h * (0.1 + i * 0.115), 26, 3); }
  // chalk marks and tags within a man's reach
  g.strokeStyle = 'rgba(214,210,198,0.55)'; g.lineWidth = 1.6; for (let i = 0; i < 6; i++) { let x = r() * w, y = h * (0.62 + r() * 0.3); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += 3 + r() * 9; y += (r() - 0.5) * 16; g.lineTo(x, y); } g.stroke(); }
  weather(g, w, h, r, k === 2 ? 1.6 : 1);
}
/** The door's own sheet is the middle of the side: three pressed panels and the hasp. */
function paintDoor(g: G2, w: number, h: number, k: number) {
  const m = w / RAIL_CARS.box.body, x0 = w / 2 - 0.95 * m, dw = 1.9 * m;
  for (let i = 0; i < 9; i++) { const y = h * (0.05 + i * 0.103), f = g.createLinearGradient(0, y, 0, y + h * 0.09); f.addColorStop(0, 'rgba(255,240,220,0.16)'); f.addColorStop(0.5, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,0.42)'); g.fillStyle = f; g.fillRect(x0 + 6, y, dw - 12, h * 0.09); }
  g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x0 - 2, 0, 3, h); g.fillRect(x0 + dw - 1, 0, 3, h); g.fillStyle = BOX[k].ink; g.fillRect(x0 + 10, h * 0.6, 5, 26);
}
function paintCaboose(g: G2, w: number, h: number) {
  const r = rng(771); g.fillStyle = '#456359'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += w / 8) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, 0, 2, h); }
  for (const u of [0.13, 0.33, 0.67, 0.87]) { g.fillStyle = '#3b534b'; g.fillRect(u * w - 24, h * 0.24, 48, 54); g.fillStyle = '#0d1012'; g.fillRect(u * w - 19, h * 0.24 + 5, 38, 44); g.fillStyle = 'rgba(180,196,205,0.16)'; g.fillRect(u * w - 19, h * 0.24 + 5, 38, 16); }
  g.fillStyle = '#dcd8c8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 25px ${GOTHIC}`; g.fillText('PENN CONTINENTAL', w / 2, h * 0.74); g.font = `700 20px ${GOTHIC}`; g.fillText('18327', w / 2, h * 0.89);
  weather(g, w, h, r, 0.9);
}
function paintSwitcher(g: G2, w: number, h: number) {
  const r = rng(99), m = w / RAIL_CARS.switcher.body; g.fillStyle = '#17181a'; g.fillRect(0, 0, w, h);
  // the hood from the nose (left) to the cab: doors with louvers, the radiator's shutters at the nose
  for (let i = 0; i < 11; i++) { const x = (1.9 + i * 0.68) * m; g.fillStyle = 'rgba(150,155,160,0.16)'; g.fillRect(x, h * 0.14, 1.5, h * 0.8); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x + 2, h * 0.14, 2, h * 0.8); if (i % 2) for (let j = 0; j < 7; j++) { g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x + 9, h * (0.26 + j * 0.05), 0.5 * m, 3); g.fillStyle = 'rgba(160,165,170,0.14)'; g.fillRect(x + 9, h * (0.26 + j * 0.05) + 3, 0.5 * m, 1.5); } }
  for (let j = 0; j < 16; j++) { g.fillStyle = j % 2 ? '#08090a' : '#2a2c2e'; g.fillRect(0.3 * m, h * (0.12 + j * 0.036), 1.35 * m, h * 0.036); }
  g.fillStyle = '#d9d6cb'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `700 30px ${GOTHIC}`; g.fillText('PENN CONTINENTAL', 3.2 * m, h * 0.78, 5 * m);
  g.fillStyle = '#d9d6cb'; g.font = `700 30px ${GOTHIC}`; g.textAlign = 'center'; g.fillText('8731', 10.9 * m, h * 0.82);
  weather(g, w, h, r, 0.8);
}
function paintEnd(g: G2, w: number, h: number) { // pressed ribs across a boxcar's end; tinted by the car's own color
  g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 11; j++) { const y = h * (0.04 + j * 0.087), f = g.createLinearGradient(0, y, 0, y + h * 0.075); f.addColorStop(0, '#fff'); f.addColorStop(0.5, '#cfcfcf'); f.addColorStop(1, '#6b6b6b'); g.fillStyle = f; g.fillRect(8, y, w - 16, h * 0.075); }
  g.fillStyle = '#777'; g.fillRect(w / 2 - 2, 0, 4, h); weather(g, w, h, rng(5), 0.6);
}
/** Each step paints one region, 1 to 3 ms; `half` for Low. */
const PAINT: [Region, (g: G2, w: number, h: number) => void][] = [
  ...([0, 1, 2] as const).flatMap((k): [Region, (g: G2, w: number, h: number) => void][] => [[`box${k}`, (g, w, h) => paintBox(g, w, h, k)], [`box${k}`, (g, w, h) => paintDoor(g, w, h, k)]]),
  ['caboose', paintCaboose], ['switcher', paintSwitcher], ['end', paintEnd], ['plain', (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(-4, -4, w + 8, h + 8); }],
];

/** Gathers boxes and cylinders with a color, a place on the sheet and how much they glow. */
class Parts {
  private gs: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, color: string, m: THREE.Matrix4, glow = 0) {
    const n = g.getAttribute('position').count, c = new THREE.Color(color), col = new Float32Array(n * 3), gl = new Float32Array(n).fill(glow), uv = g.getAttribute('uv') as THREE.BufferAttribute, [x, y, w, h] = R.plain;
    for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); if (!g.userData.sheet) uv.setXY(i, (x + w / 2) / SHEET, 1 - (y + h / 2) / SHEET); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('glow', new THREE.BufferAttribute(gl, 1)); g.applyMatrix4(m); this.gs.push(g); return this;
  }
  box(color: string, x: number, y: number, z: number, w: number, h: number, l: number, glow = 0) { return this.add(new THREE.BoxGeometry(w, h, l), color, new THREE.Matrix4().makeTranslation(x, y, z), glow); }
  cyl(color: string, x: number, y: number, z: number, r: number, l: number, axis: 'x' | 'y', seg = 10, glow = 0) { const m = new THREE.Matrix4().makeTranslation(x, y, z); if (axis === 'x') m.multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)); return this.add(new THREE.CylinderGeometry(r, r, l, seg), color, m, glow); }
  /** A painted face, seen from outside: `u0..u1` of the region from the viewer's left to right, `v0..v1` from its foot up. */
  face(reg: Region, color: string, c: [number, number, number], w: number, h: number, yaw: number, u: [number, number] = [0, 1], v: [number, number] = [0, 1]) {
    const g = new THREE.PlaneGeometry(w, h), uv = g.getAttribute('uv') as THREE.BufferAttribute, [x, y, rw, rh] = R[reg];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 1 + (u[0] + uv.getX(i) * (u[1] - u[0])) * (rw - 2)) / SHEET, 1 - (y + 1 + (1 - (v[0] + uv.getY(i) * (v[1] - v[0]))) * (rh - 2)) / SHEET);
    g.userData.sheet = true; return this.add(g, color, new THREE.Matrix4().makeTranslation(...c).multiply(new THREE.Matrix4().makeRotationY(yaw)));
  }
  /** Four-wheel trucks: cast side frames with their springs, axles and wheels; couplers and hoses at the ends. */
  truck(kind: RailCar, end: -1 | 1) {
    const { truck, over } = RAIL_CARS[kind], wr = kind === 'switcher' ? 0.5 : 0.42, wb = kind === 'switcher' ? 1.22 : 0.86;
    { const z = end * truck;
      for (const s of [-1, 1]) {
        this.box('#221d19', s * 1.02, wr + 0.12, z, 0.14, 0.2, wb * 2 + 0.3).box('#2a2420', s * 1.02, wr - 0.1, z, 0.16, 0.34, 0.62).box('#3a2a20', s * 1.1, wr, z, 0.06, 0.24, 0.34);
        for (const a of [-wb, wb]) this.cyl('#2b2521', s * 0.76, wr, z + a, wr, 0.13, 'x', 16).cyl('#4a3a2c', s * 1.08, wr, z + a, 0.14, 0.12, 'x', 8);
      }
      this.box('#1b1815', 0, wr + 0.15, z, 2, 0.26, 0.4); for (const a of [-wb, wb]) this.cyl('#1b1815', 0, wr, z + a, 0.08, 1.5, 'x', 6);
    }
    { const s = end; this.box('#2e2119', 0, 0.88, s * (over / 2 - 0.35), 0.28, 0.26, 0.7).box('#14110f', 0.42, 0.62, s * (over / 2 - 0.3), 0.05, 0.5, 0.05); }
    return this;
  }
  /** Standing handrail: posts and a top rail along z. */
  rail(color: string, x: number, y: number, z0: number, z1: number, n: number, h = 0.95) { this.box(color, x, y + h, (z0 + z1) / 2, 0.04, 0.04, z1 - z0); for (let i = 0; i < n; i++) this.box(color, x, y + h / 2, z0 + ((z1 - z0) * i) / (n - 1), 0.04, h, 0.04); return this; }
  done() { const g = mergeGeometries(this.gs)!; for (const x of this.gs) x.dispose(); g.computeBoundingSphere(); return g; }
}
export function buildRailCar(kind: RailCar, k = 0): THREE.BufferGeometry { const it = railCarSteps(kind, k); for (;;) { const r = it.next(); if (r.done) return r.value; } }
function* railCarSteps(kind: RailCar, k: number): Generator<void, THREE.BufferGeometry> {
  const p = new Parts(); for (const z of [-1, 1] as const) { p.truck(kind, z); yield; }
  const L = RAIL_CARS[kind].body, H = L / 2, Y = Math.PI / 2, K = '#1a1816';
  if (kind === 'box') {
    const b = BOX[k], w = 1.42, y0 = 1.08, y1 = 4.02, h = y1 - y0, ym = (y0 + y1) / 2;
    p.box(K, 0, 0.95, 0, 2.5, 0.26, L - 0.3).box(K, 0, 0.62, 0, 0.5, 0.5, 3.4);
    for (const s of [-1, 1]) {
      p.face(`box${k}` as Region, '#fff', [s * w, ym, 0], L, h, s * Y);
      const u: [number, number] = [0.5 - 0.95 / L, 0.5 + 0.95 / L]; // the door stands proud on its tracks
      p.face(`box${k}` as Region, '#fff', [s * (w + 0.09), ym - 0.02, 0], 1.9, h - 0.12, s * Y, u);
      for (const e of [-1, 1]) p.box(b.paint, s * (w + 0.045), ym - 0.02, e * 0.95, 0.09, h - 0.12, 0.05);
      p.box(b.paint, s * (w + 0.07), y1 - 0.05, 0.9, 0.12, 0.09, 4).box(b.paint, s * (w + 0.07), y0 + 0.03, 0.9, 0.12, 0.09, 4).box(K, s * (w - 0.02), y0 - 0.1, 0, 0.1, 0.24, 7.6);
      for (const e of [-1, 1]) { p.face('end', b.paint, [0, ym, e * H], w * 2, h, e > 0 ? 0 : Math.PI); p.box(b.paint, s * w, ym, e * (H + 0.01), 0.07, h, 0.07).box(K, s * (w - 0.1), 0.72, e * (H - 0.35), 0.05, 0.5, 0.36); }
      // the roof's two slopes with their seams, and what is left of the running board
      const slope = new THREE.Matrix4().makeTranslation(s * w * 0.5, y1 + 0.1, 0).multiply(new THREE.Matrix4().makeRotationZ(-s * 0.1)); p.add(new THREE.BoxGeometry(w * 1.02, 0.06, L + 0.08), '#5d5a55', slope);
      for (let i = 0; i <= 11; i++) p.add(new THREE.BoxGeometry(w, 0.05, 0.07), '#4c4945', new THREE.Matrix4().makeTranslation(s * w * 0.5, y1 + 0.145, -H + (i * L) / 11).multiply(new THREE.Matrix4().makeRotationZ(-s * 0.1)));
    }
    yield; if (k !== 1) p.box('#6d675d', 0, y1 + 0.27, 0, 0.5, 0.04, L + 0.3);
    p.cyl('#2a2420', 0.72, k === 1 ? 1.9 : 4.3, H + 0.16, 0.28, 0.04, 'y', 12);
  } else if (kind === 'caboose') {
    const w = 1.4, y0 = 1.1, y1 = 3.45, ym = (y0 + y1) / 2, G = '#456359', B = 7.4 / 2;
    p.box(K, 0, 0.95, 0, 2.6, 0.24, 10.2).box('#4c4945', 0, y1 + 0.08, 0, w * 2 + 0.24, 0.12, 9.6);
    yield; for (const s of [-1, 1]) {
      p.face('caboose', '#fff', [s * w, ym, 0], 7.4, y1 - y0, s * Y); p.face('end', G, [0, ym, s * B], w * 2, y1 - y0, s > 0 ? 0 : Math.PI).box('#101314', 0, ym - 0.15, s * (B + 0.02), 0.72, 1.9, 0.04);
      p.box(G, s * 1.12, 3.92, 0.2, 0.05, 0.82, 2.3); for (const z of [-0.45, 0.85]) p.box('#0d1012', s * 1.135, 3.98, z, 0.05, 0.44, 0.62);
      p.box(G, 0, 3.92, 0.2 + s * 1.15, 2.24, 0.82, 0.05).box('#0d1012', 0, 3.98, 0.2 + s * 1.165, 1.5, 0.42, 0.05);
      // end platforms: rails, ladders, steps; the marker lamps at the last car's rear corners
      p.box(K, 0, 1.06, s * 4.35, 2.7, 0.08, 1.3).box('#b9a23a', 0, 2.05, s * 4.95, 2.5, 0.05, 0.05); for (const x of [-1.2, -0.4, 0.4, 1.2]) p.box('#b9a23a', x, 1.55, s * 4.95, 0.04, 1, 0.04);
      p.box(K, s * 1.2, 0.7, 4.3, 0.36, 0.06, 0.7).box(K, s * 1.2, 0.7, -4.3, 0.36, 0.06, 0.7).box('#7a1511', s * 1.3, 2.9, B + 0.12, 0.16, 0.22, 0.16, -1);
    }
    yield; p.box('#4c4945', 0, 4.37, 0.2, 2.5, 0.1, 2.6).cyl('#1a1816', 0.7, 4, 2.4, 0.09, 1, 'y', 8);
  } else {
    // an end-cab switcher: long low hood ahead, the cab at the rear over the last truck
    const w = 0.95, y0 = 1.45, y1 = 3.5, ym = (y0 + y1) / 2, cab = L / 2 - 1.75, hl = L * 0.7, nl = 1.45;
    p.box(K, 0, 1.24, 0, 3, 0.4, L).box('#121212', 0, 0.75, 0, 2.3, 0.6, 2.9);
    for (const s of [-1, 1]) {
      // the shutters at the nose, then the doors: apart, so the name reads the right way round on both sides
      p.face('switcher', '#fff', [s * w, ym, -H + 0.35 + nl / 2], nl, y1 - y0, s * Y, [0.015, 0.13]);
      p.face('switcher', '#fff', [s * w, ym, -H + 0.35 + nl + (hl - nl) / 2], hl - nl, y1 - y0, s * Y, [0.14, 0.7]);
      p.face('switcher', '#fff', [s * 1.42, 2.75, cab], 2.7, 2.6, s * Y, [0.725, 0.925]);
      for (const z of [-0.62, 0.62]) p.box('#0c0f11', s * 1.43, 3.3, cab + z, 0.05, 0.86, 0.9);
      p.rail('#c9c4b4', s * 1.42, 1.44, -H + 0.5, cab - 1.5, 8);
      p.box('#17181a', s * 1.18, 2.75, cab - 1.35, 0.5, 2.6, 0.06).box('#0c0f11', s * 1.18, 3.4, cab - 1.385, 0.36, 0.7, 0.05);
      for (const e of [-1, 1]) { p.box(K, s * 1.2, 0.72, e * (H - 0.35), 0.5, 0.05, 0.55).box(K, s * 1.2, 1.05, e * (H - 0.35), 0.5, 0.05, 0.55); for (let i = 0; i < 4; i++) p.box(i % 2 ? '#d8d2bd' : '#17181a', s * (0.2 + i * 0.37), 1.22, e * (H + 0.02), 0.37, 0.42, 0.04); }
    }
    p.box('#17181a', 0, ym, -H + 0.36, w * 2, y1 - y0, 0.05).box('#17181a', 0, y1 + 0.02, -H + 0.35 + hl / 2, w * 2 + 0.04, 0.06, hl).box('#0b0c0d', 0, 2.4, -H + 0.33, 1.3, 1.5, 0.04);
    p.box('#17181a', 0, 2.75, cab + 1.35, 2.84, 2.6, 0.06).box('#0c0f11', 0, 3.4, cab + 1.385, 1.9, 0.7, 0.05);
    p.box('#1f2022', 0, 4.12, cab, 3.02, 0.12, 2.95).box('#1f2022', 0, 4.24, cab, 1.9, 0.12, 2.9);
    for (const z of [-3.6, -1.7]) p.cyl('#201c19', 0, y1 + 0.3, z, 0.22, 0.6, 'y', 12);
    p.box('#2a2c2e', 0, 3.72, -H + 0.5, 0.5, 0.34, 0.4); for (const x of [-0.12, 0.12]) p.add(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12), '#e8e2cc', new THREE.Matrix4().makeTranslation(x, 3.72, -H + 0.28).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)), 1);
  }
  yield; return p.done();
}

export interface FreightOptions { /** Track center line at the top of the rail, in the direction of travel. */ track: readonly { x: number; y: number; z: number }[]; /** m/s; walking pace. */ speed?: number; /** seconds between trains */ every?: number; half?: boolean }
const CONSIST: [RailCar, number][] = [['switcher', 0], ['box', 0], ['box', 1], ['box', 2], ['caboose', 0]];

export class FreightTrain {
  readonly object = new THREE.Group();
  private pts: THREE.Vector3[]; private cum = [0]; private total: number; private length = 0; private at0: number[] = [];
  private speed: number; private every: number;
  /** how far the front coupler is along the track; Infinity: between trains */
  private s = Infinity; private wait: number; private step = 0; private canvas: HTMLCanvasElement | null = null; private tex: THREE.CanvasTexture | null = null; private mat: THREE.MeshStandardNodeMaterial | null = null;
  private car: Generator<void, THREE.BufferGeometry> | null = null; private lights = uniform(0); private a = new THREE.Vector3(); private b = new THREE.Vector3();
  constructor(scene: THREE.Object3D, private o: FreightOptions) {
    this.pts = o.track.map((p) => new THREE.Vector3(p.x, p.y, p.z)); for (let i = 1; i < this.pts.length; i++) this.cum.push(this.cum[i - 1] + this.pts[i].distanceTo(this.pts[i - 1]));
    this.total = this.cum[this.cum.length - 1]; this.speed = o.speed ?? 1.7; this.every = o.every ?? 900; this.wait = this.every * 0.4;
    for (const [kind] of CONSIST) { const l = RAIL_CARS[kind].over; this.at0.push(this.length + l / 2); this.length += l; }
    this.object.name = 'prop.freight_train'; this.object.visible = false; scene.add(this.object);
  }
  /** On the viaduct now, any of it. */
  get running() { return this.s < Infinity; }
  /** Bring the next train now (the rail buff's photograph); `head`: meters of track its front already has behind it. */
  call(head = 0) { if (!this.running) { this.wait = 0; this.s = head; } }
  /** Middle of the train, for the camera, the photo's subject and the sound; null between trains. */
  center(out = new THREE.Vector3()): THREE.Vector3 | null { return this.running ? this.point(THREE.MathUtils.clamp(this.s - this.length / 2, 0, this.total), out) : null; }
  private point(s: number, out: THREE.Vector3) {
    let i = 1; while (i < this.cum.length - 1 && this.cum[i] < s) i++;
    return out.lerpVectors(this.pts[i - 1], this.pts[i], (s - this.cum[i - 1]) / Math.max(1e-6, this.cum[i] - this.cum[i - 1])); // past the ends: straight on
  }
  /** One region of the sheet, then one car, a frame. True when it is whole. */
  private build(): boolean {
    const i = this.step, n = PAINT.length; if (i >= n + CONSIST.length) return true; this.step++;
    if (i < n) {
      if (typeof document === 'undefined') return false;
      const S = this.o.half ? 512 : SHEET, c = (this.canvas ??= Object.assign(document.createElement('canvas'), { width: S, height: S })), g = c.getContext('2d')!, [reg, paint] = PAINT[i], [x, y, w, h] = R[reg];
      g.save(); g.scale(S / SHEET, S / SHEET); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); paint(g, w, h); g.restore(); return false;
    }
    if (!this.mat) {
      const m = (this.mat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 })); m.name = 'freight';
      if (this.canvas) { const t = (this.tex = new THREE.CanvasTexture(this.canvas)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = this.o.half ? 2 : 8; m.map = t; }
      // glow +1: the headlight by day and night; -1: the caboose's red markers, lit after dark
      const gl = attribute<'float'>('glow', 'float'); m.emissiveNode = gl.greaterThan(0.5).select(new THREE.Color(1, 0.86, 0.6) as never, new THREE.Color(1, 0.04, 0.02) as never).mul(gl.abs()).mul(gl.greaterThan(0.5).select(this.lights.mul(26).add(4), this.lights.mul(3)));
      this.step--; return false;
    }
    const [kind, k] = CONSIST[i - n], it = (this.car ??= railCarSteps(kind, k)), r = it.next(); if (!r.done) { this.step--; return false; }
    this.car = null; const mesh = new THREE.Mesh(r.value, this.mat); mesh.name = `freight-${kind}${k}`; mesh.receiveShadow = true; mesh.visible = false; this.object.add(mesh); return false;
  }
  /** Each frame. `near`: someone could see it (within some 400 m); far away it neither builds nor draws. `lightsOn` 0..1. */
  update(dt: number, near = true, lightsOn = 0) {
    this.lights.value = lightsOn;
    const whole = near ? this.build() : this.step >= PAINT.length + CONSIST.length;
    if (!this.running) { this.object.visible = false; if ((this.wait -= dt) > 0 || !whole) return; this.s = 0; }
    this.s += dt * this.speed; this.object.visible = near && whole;
    if (this.s - this.length > this.total) { this.s = Infinity; this.wait = this.every; this.object.visible = false; return; }
    if (!this.object.visible) return;
    this.object.children.forEach((m, i) => {
      const { over, truck } = RAIL_CARS[CONSIST[i][0]], c = this.s - this.at0[i];
      m.visible = c - over / 2 > 0 && c + over / 2 < this.total; if (!m.visible) return;
      this.point(c + truck, this.a); this.point(c - truck, this.b); m.position.addVectors(this.a, this.b).multiplyScalar(0.5);
      m.rotation.y = Math.atan2(this.b.x - this.a.x, this.b.z - this.a.z); // faces -z
    });
  }
  dispose() { this.object.removeFromParent(); for (const m of this.object.children) (m as THREE.Mesh).geometry.dispose(); this.tex?.dispose(); this.mat?.dispose(); }
}

/** The west track of the viaduct as exteriors builds it (world/exteriors/tenderloin/highline.ts), north and then west; `y`: the ground there. */
export function highLineTrack(y: number, side: -1 | 1 = 1): { x: number; y: number; z: number }[] {
  const line: [number, number][] = [[-1478, -440], [-1478, -480]]; for (let i = 0; i <= 24; i++) { const a = (i / 24) * (Math.PI / 2); line.push([-1478 - 62 * (1 - Math.cos(a)), -520 - 84 * Math.sin(a)]); } line.push([-1598, -604]);
  return line.map(([x, z], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: x + (side * 2 * (b[1] - a[1])) / l, y: y + 8.76, z: z - (side * 2 * (b[0] - a[0])) / l }; });
}
