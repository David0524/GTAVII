/**
 * What the marchers of M28 carry (content/march_signs.json, content/street_text.json's bedsheet): house paint on cardboard and cloth, drawn once on one
 * canvas, one draw for all of them, held up on poles over their heads and turned the way they walk. The sim says who carries what (Ped.carry).
 */
import * as THREE from 'three/webgpu';
import SIGNS from '../../content/march_signs.json';

export interface Bearer { x: number; y: number; z: number; yaw: number; carry?: string }
interface Board { id: string; text: string[]; w: number; h: number; cloth: boolean }
/** the sheet two of them carry past Nick (content/street_text.json) */
const SHEET: Board = { id: 'march.sheet', text: ['THE CORWIN', 'IS OUR HOME'], w: 2.2, h: 1.1, cloth: true };
export const BOARDS: Board[] = [{ id: SIGNS.banner.id, text: SIGNS.banner.text, w: SIGNS.banner.sizeM[0], h: SIGNS.banner.sizeM[1], cloth: true }, SHEET, ...SIGNS.signs.map((s) => ({ id: s.id, text: s.text, w: s.sizeM[0], h: s.sizeM[1], cloth: false }))];
export interface Held { board: Board; /** middle of it */ x: number; y: number; z: number; yaw: number }
/** how high its middle is over the pavement (m) */
const UP = 2.25, CLOTH_UP = 1.35, OUT = 0.32;
/** where each thing is, from those who walk: a sign over its bearer, a cloth between its two; `row` the second row's middle pair, who carry the sheet */
export function held(walkers: readonly Bearer[], sheet: readonly [Bearer, Bearer] | null): Held[] {
  const out: Held[] = [], pair: Bearer[] = []; const fwd = (b: Bearer) => ({ x: -Math.sin(b.yaw) * OUT, z: -Math.cos(b.yaw) * OUT });
  const cloth = (board: Board, a: Bearer, b: Bearer) => { const f = fwd(a); out.push({ board, x: (a.x + b.x) / 2 + f.x, y: (a.y + b.y) / 2 + CLOTH_UP, z: (a.z + b.z) / 2 + f.z, yaw: a.yaw }); };
  for (const w of walkers) { if (w.carry === SIGNS.banner.id) { pair.push(w); continue; } const board = w.carry ? BOARDS.find((q) => q.id === w.carry) : undefined; if (!board) continue; const f = fwd(w); out.push({ board, x: w.x + f.x, y: w.y + UP, z: w.z + f.z, yaw: w.yaw }); }
  if (pair.length === 2 && Math.hypot(pair[0].x - pair[1].x, pair[0].z - pair[1].z) < 4.5) cloth(BOARDS[0], pair[0], pair[1]);
  if (sheet && Math.hypot(sheet[0].x - sheet[1].x, sheet[0].z - sheet[1].z) < 4) cloth(SHEET, sheet[0], sheet[1]);
  return out;
}

const CELL = 256, COLS = 4;
function paint(): { map: THREE.CanvasTexture; uv: Map<string, [number, number, number, number]> } {
  const rows = Math.ceil((BOARDS.length + 6) / COLS), c = document.createElement('canvas'); c.width = CELL * COLS; c.height = CELL * rows; const g = c.getContext('2d')!, uv = new Map<string, [number, number, number, number]>(); let slot = 0;
  g.fillStyle = '#6b5a45'; g.fillRect(0, 0, c.width, c.height); // (the poles take their brown from the free corner)
  for (const [k, b] of BOARDS.entries()) {
    const span = b.w > 2.5 ? 4 : b.w > 1 ? 2 : 1; if ((slot % COLS) + span > COLS) slot += COLS - (slot % COLS); const x = (slot % COLS) * CELL, y = Math.floor(slot / COLS) * CELL, W = CELL * span, H = Math.min(CELL, Math.round((W * b.h) / b.w)); slot += span;
    g.fillStyle = b.cloth ? '#e6e0d2' : ['#c9a878', '#e9e4d6', '#d8c49a'][k % 3]; g.fillRect(x, y, W, H); const n = b.text.length, line = H / (n + 0.5);
    g.fillStyle = ['#1c1c22', '#7a1a16', '#1d2f5a'][k % 3]; g.textAlign = 'center'; g.textBaseline = 'middle';
    b.text.forEach((t, i) => { // uneven capitals, letter by letter
      let px = line * 0.86; g.font = `400 ${px}px "Patrick Hand", "Comic Sans MS", sans-serif`; const fit = (W * 0.9) / Math.max(1, g.measureText(t).width); if (fit < 1) { px *= fit; g.font = `400 ${px}px "Patrick Hand", "Comic Sans MS", sans-serif`; }
      g.lineWidth = px * 0.07; g.strokeStyle = g.fillStyle as string; let at = x + W / 2 - g.measureText(t).width / 2; const cy = y + line * (i + 0.78);
      for (const [j, ch] of [...t].entries()) { const w = g.measureText(ch).width, r = Math.sin(j * 12.9 + k * 7.3 + i * 3.1); g.save(); g.translate(at + w / 2, cy + r * px * 0.05); g.rotate(r * 0.05); g.fillText(ch, 0, 0); g.strokeText(ch, 0, 0); g.restore(); at += w; }
    });
    uv.set(b.id, [x / c.width, 1 - (y + H) / c.height, (x + W) / c.width, 1 - y / c.height]);
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return { map, uv };
}

/** one mesh for all the boards and their poles, built anew each frame while they march; nothing when they don't */
export class MarchSigns {
  private mesh: THREE.Mesh | null = null; private uv = new Map<string, [number, number, number, number]>(); private asked = false;
  constructor(private scene: THREE.Object3D) {}
  private build() {
    const { map, uv } = paint(); this.uv = uv; const N = 24 * 4 * 5, geo = new THREE.BufferGeometry(); for (const [n, k] of [['position', 3], ['normal', 3], ['uv', 2]] as const) { const a = new THREE.BufferAttribute(new Float32Array(N * k), k); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, a); }
    const ix: number[] = []; for (let q = 0; q < N / 4; q++) ix.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3); geo.setIndex(ix);
    this.mesh = new THREE.Mesh(geo, new THREE.MeshStandardNodeMaterial({ map, roughness: 0.95, metalness: 0, side: THREE.DoubleSide })); this.mesh.name = 'march-signs'; this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.scene.add(this.mesh);
  }
  update(list: readonly Held[]) {
    if (!list.length) { if (this.mesh) this.mesh.visible = false; return; }
    if (!this.mesh) { if (!this.asked) { this.asked = true; void document.fonts.load('400 72px "Patrick Hand"').catch(() => undefined).then(() => this.build()); } return; }
    const G = this.mesh.geometry, P = G.getAttribute('position') as THREE.BufferAttribute, M = G.getAttribute('normal') as THREE.BufferAttribute, U = G.getAttribute('uv') as THREE.BufferAttribute; let n = 0;
    const quad = (c: Held, x0: number, x1: number, y0: number, y1: number, out: number, uv: [number, number, number, number]) => {
      if (n + 4 > P.count) return; const rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw), fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);
      // read from the front: their left is the reader's right
      for (const [x, y, u, v] of [[x1, y0, uv[0], uv[1]], [x0, y0, uv[2], uv[1]], [x0, y1, uv[2], uv[3]], [x1, y1, uv[0], uv[3]]]) { P.setXYZ(n, c.x + rx * x + fx * out, c.y + y, c.z + rz * x + fz * out); M.setXYZ(n, fx, 0, fz); U.setXY(n, u, v); n++; }
    };
    const wood: [number, number, number, number] = [0.99, 0.002, 0.998, 0.01];
    for (const c of list) { const { w, h, cloth } = c.board, uv = this.uv.get(c.board.id)!, foot = cloth ? -0.75 : -1.25;
      quad(c, -w / 2, w / 2, -h / 2, h / 2, 0.02, uv); quad(c, -w / 2, w / 2, -h / 2, h / 2, -0.02, wood);
      for (const x of cloth ? [-w / 2, w / 2] : [0]) quad(c, x - 0.018, x + 0.018, foot, cloth ? h / 2 + 0.08 : h / 2 - 0.05, 0, wood); }
    G.setDrawRange(0, (n / 4) * 6); P.needsUpdate = M.needsUpdate = U.needsUpdate = true; this.mesh.visible = true;
  }
}
