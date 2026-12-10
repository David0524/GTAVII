/**
 * Street prop kits for the slice (pure data). Local frame: x across, y up, z = the prop's front (the engine's
 * StreetFurniture convention: items [type, x, z, yaw] rotate local +z by yaw). Each builder writes into a Kit whose
 * frame the caller places; LOD 0 Ultra / 1 High / 2 Low.
 *
 *   newsstand  the 1974 sidewalk kiosk: green-painted sheet metal on a timber frame, a deep roof overhang, the front
 *              flap propped up as an awning, a counter of folded papers in stacks, magazines clipped up the sides and
 *              across the back, a hand-lettered fascia, a milk-crate stool and a bundle of tomorrow's papers
 *   hydrant    the squat NYC pattern: barrel, bonnet, operating nut, two side nozzles with caps and chains, base flange
 *   trash      the wire litter basket: rim rings and vertical wires round a cone, a little litter in it
 *   mailbox    the domed street collection box on legs, painted (1971 postal blue), a pull-down chute
 * Printed matter is an atlas (tools/exteriors/papers.py, the game's parody mastheads and headlines).
 */
import { Kit, frame } from './kit';

/** papers atlas tile (4×4): u0, v0 of tile k (row-major from the top), flipY-aware (v up) */
const tile = (k: number): [number, number] => [(k % 4) / 4, 1 - (Math.floor(k / 4) + 1) / 4];

export function newsstand(k: Kit, lod: 0 | 1 | 2) {
  const W = 2.5, D = 1.45, H = 2.15, x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2;
  // body: back and sides solid; the front open above the counter
  k.grime = 0.8; k.box('kiosk', x0, x1, 0, H, z0, z0 + 0.05, []);
  k.box('kiosk', x0, x0 + 0.05, 0, H, z0, z1, []); k.box('kiosk', x1 - 0.05, x1, 0, H, z0, z1, []);
  k.box('kiosk', x0, x1, 0, 0.95, z1 - 0.05, z1, []); // counter front
  k.box('kiosk', x0 - 0.02, x1 + 0.02, 0.95, 1.0, z0, z1 + 0.25, []); // counter top, out over the sidewalk
  // roof: slab + fascia with hand lettering, overhang
  k.grime = 0.7; k.box('kiosk', x0 - 0.15, x1 + 0.15, H, H + 0.08, z0 - 0.1, z1 + 0.55, []);
  k.grime = 0.85; k.box('kiosk', x0 - 0.15, x1 + 0.15, H + 0.08, H + 0.36, z1 + 0.5, z1 + 0.55, []);
  // front flap propped up as an awning on two struts
  k.grime = 0.75; k.strip('kiosk', [[x0, H - 0.05, z1 + 0.55], [x1, H - 0.05, z1 + 0.55]], [[x0, H - 0.35, z1 + 1.15], [x1, H - 0.35, z1 + 1.15]], true);
  if (lod < 2) { k.bar('iron', [x0 + 0.1, 1.0, z1 + 0.2], [x0 + 0.1, H - 0.33, z1 + 1.1], 0.03); k.bar('iron', [x1 - 0.1, 1.0, z1 + 0.2], [x1 - 0.1, H - 0.33, z1 + 1.1], 0.03); }
  // papers: stacks on the counter (top face shows a folded front page)
  const stacks = lod === 2 ? 3 : 6;
  for (let i = 0; i < stacks; i++) {
    const sw = (W - 0.2) / stacks, sx = x0 + 0.1 + i * sw + 0.03, ex = sx + sw - 0.06, h = 0.05 + ((i * 37) % 5) * 0.02;
    const [u0, v0] = tile(i % 8);
    k.grime = 0.9; k.box('papers', sx, ex, 1.0, 1.0 + h, z1 - 0.15, z1 + 0.2, ['back', 'bottom', 'top']);
    k.rgb = [1, 1, 1]; k.uvMap = (s, _y, d) => [u0 + ((s - sx) / (ex - sx)) * 0.25, v0 + ((d - (z1 - 0.15)) / 0.35) * 0.25];
    k.poly('papers', [[sx, 1.0 + h, z1 + 0.2], [ex, 1.0 + h, z1 + 0.2], [ex, 1.0 + h, z1 - 0.15], [sx, 1.0 + h, z1 - 0.15]], [0, 1, 0]);
    k.rgb = null; k.uvMap = null;
  }
  // magazines: rows clipped across the back wall inside and up the outside of both sides
  const mag = (mx: number, my: number, mz: number, side: -1 | 0 | 1, t: number) => {
    const [u0, v0] = tile(8 + (t % 8)), w = 0.26, h = 0.34;
    k.rgb = [1, 1, 1];
    if (side === 0) { k.uvMap = (s, y) => [u0 + ((s - mx) / w) * 0.25, v0 + ((y - my) / h) * 0.25]; k.poly('papers', [[mx, my, mz], [mx + w, my, mz], [mx + w, my + h, mz], [mx, my + h, mz]], [0, 0, 1]); }
    else { const z = mz; k.uvMap = (_s, y, d) => [u0 + ((side > 0 ? (z + w - d) : (d - z)) / w) * 0.25, v0 + ((y - my) / h) * 0.25];
      const xs = mx; if (side > 0) k.poly('papers', [[xs, my, z + w], [xs, my, z], [xs, my + h, z], [xs, my + h, z + w]], [1, 0, 0]); else k.poly('papers', [[xs, my, z], [xs, my, z + w], [xs, my + h, z + w], [xs, my + h, z]], [-1, 0, 0]); }
    k.rgb = null; k.uvMap = null;
  };
  if (lod < 2) {
    let t = 0;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) mag(x0 + 0.1 + c * 0.29, 1.08 + r * 0.36, z0 + 0.06, 0, t++);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { mag(x1 + 0.006, 0.55 + r * 0.37, z0 + 0.06 + c * 0.33, 1, t++); mag(x0 - 0.006, 0.55 + r * 0.37, z0 + 0.06 + c * 0.33, -1, t++); }
  }
  // a milk crate stool and a tied bundle of papers on the sidewalk
  if (lod === 0) { k.grime = 0.6; k.box('mailbox', x1 + 0.2, x1 + 0.55, 0, 0.32, z1 - 0.2, z1 + 0.15, ['bottom']); k.box('papers', x0 - 0.6, x0 - 0.15, 0, 0.18, z1 - 0.1, z1 + 0.22, ['bottom']); }
  k.grime = 1;
}

export function hydrant(k: Kit, lod: 0 | 1 | 2) {
  const seg = lod === 2 ? 8 : 14;
  k.grime = 0.75; k.cyl('hydrant', 0, 0, 0, 0.06, 0.2, 0.2, seg, [false, true]); // base flange
  k.grime = 0.9; k.cyl('hydrant', 0, 0, 0.06, 0.55, 0.13, 0.12, seg, [false, false]); // barrel
  k.cyl('hydrant', 0, 0, 0.55, 0.6, 0.16, 0.16, seg, [true, true]); // bonnet ring
  k.cyl('hydrant', 0, 0, 0.6, 0.72, 0.14, 0.06, seg, [false, true]); // dome
  k.cyl('hydrant', 0, 0, 0.72, 0.78, 0.035, 0.03, 5, [false, true]); // operating nut (pentagonal)
  if (lod < 2) for (const sx of [-1, 1]) { // side nozzles with caps
    k.box('hydrant', sx > 0 ? 0.1 : -0.21, sx > 0 ? 0.21 : -0.1, 0.33, 0.45, -0.055, 0.055, []);
    k.box('hydrant', sx > 0 ? 0.21 : -0.24, sx > 0 ? 0.24 : -0.21, 0.32, 0.46, -0.07, 0.07, []);
  }
  if (lod === 0) k.box('hydrant', -0.06, 0.06, 0.3, 0.48, 0.1, 0.2, []); // pumper nozzle to the street
  k.grime = 1;
}

export function trash(k: Kit, lod: 0 | 1 | 2) {
  const r0 = 0.22, r1 = 0.29, h = 0.82, n = lod === 0 ? 20 : lod === 1 ? 12 : 0;
  k.grime = 0.8;
  if (lod === 2) { k.cyl('wire', 0, 0, 0, h, r0, r1, 10, [true, false]); k.grime = 1; return; }
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; k.bar('wire', [Math.cos(a) * r0, 0.02, Math.sin(a) * r0], [Math.cos(a) * r1, h, Math.sin(a) * r1], 0.008); }
  for (const [y, r] of [[0.03, r0], [h * 0.5, (r0 + r1) / 2], [h, r1]] as const) {
    const N = 16; for (let i = 0; i < N; i++) { const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2; k.bar('wire', [Math.cos(a0) * r, y, Math.sin(a0) * r], [Math.cos(a1) * r, y, Math.sin(a1) * r], y === h ? 0.022 : 0.012); }
  }
  k.cyl('wire', 0, 0, 0.0, 0.02, r0, r0, 12, [false, true]); // bottom plate
  // litter: crumpled paper and a carton inside, a bag poking over the rim
  if (lod === 0) { k.grime = 1; k.box('papers', -0.12, 0.1, 0.02, 0.5, -0.1, 0.12, ['bottom']); k.box('papers', -0.05, 0.16, 0.5, 0.86, -0.15, 0.05, ['bottom']); }
  k.grime = 1;
}

export function mailbox(k: Kit, lod: 0 | 1 | 2) {
  const w = 0.5, d = 0.45, h = 1.05;
  k.grime = 0.85;
  if (lod < 2) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box('mailbox', sx * (w / 2 - 0.05) - 0.025, sx * (w / 2 - 0.05) + 0.025, 0, 0.12, sz * (d / 2 - 0.05) - 0.025, sz * (d / 2 - 0.05) + 0.025, []); // legs
  k.box('mailbox', -w / 2, w / 2, 0.12, h, -d / 2, d / 2, []);
  // domed top: a half cylinder along x
  const N = lod === 2 ? 4 : 8, arc: [number, number, number][] = [], arcB: [number, number, number][] = [];
  for (let i = 0; i <= N; i++) { const a = Math.PI * (1 - i / N); arc.push([-w / 2, h + Math.sin(a) * d * 0.5 * 0.6, Math.cos(a) * d / 2]); arcB.push([w / 2, h + Math.sin(a) * d * 0.5 * 0.6, Math.cos(a) * d / 2]); }
  k.strip('mailbox', arcB, arc);
  k.poly('mailbox', arc.slice().reverse(), [-1, 0, 0]); k.poly('mailbox', arcB, [1, 0, 0]);
  if (lod < 2) { k.grime = 0.6; k.box('iron', -0.16, 0.16, h - 0.22, h - 0.06, d / 2, d / 2 + 0.05, []); } // pull-down chute
  k.grime = 1;
}

export const PROP_BUILDERS: Record<string, (k: Kit, lod: 0 | 1 | 2) => void> = { newsstand, hydrant, trash, mailbox };

/** Build every slice prop of a known type at its furniture position (world), one Kit (merged per material). */
export function buildSliceProps(items: [string, number, number, number][], hf: (x: number, z: number) => number, bbox: [number, number, number, number], lod: 0 | 1 | 2, kerb = 0.15) {
  const k = new Kit(); let n = 0;
  for (const [type, x, z, yaw] of items) {
    const b = PROP_BUILDERS[type]; if (!b) continue;
    if (x < bbox[0] || x > bbox[1] || z < bbox[2] || z > bbox[3]) continue;
    // local +z (front) rotated by yaw about +y: three's rotation maps z → (sin yaw, cos yaw); s axis = (cos yaw, -sin yaw)
    const c = Math.cos(yaw), s = Math.sin(yaw);
    k.f = frame(x, hf(x, z) + kerb, z, c, -s, s, c);
    b(k, lod); n++;
  }
  return { kit: k, count: n };
}
