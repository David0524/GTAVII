/**
 * Street-lamp field (streetlight pass, 2026-12-03): every fixture's head as data, plus a coarse grid over the city
 * listing, per 8 m cell, the four lamps that light it most. World materials (ground, facades, props) sum those four
 * per fragment (src/render/lampLight.ts), so 2,000+ lamps light the street with a real cobra-head distribution
 * (tight hotspot under the head, fast inverse-square falloff, more throw over the roadway than back at the wall) on
 * whatever they land on: asphalt, sidewalk, curb faces, facades and street furniture, at a constant cost.
 *
 * Pure (no three): tests/lampField.test.ts checks the grid picks the nearest lamps and leaves far cells empty.
 */

export interface Lamp {
  /** head (the refractor bowl), world metres */
  x: number; y: number; z: number;
  /** unit vector of the arm, pointing out over the roadway */
  ax: number; az: number;
  /** 0 mercury vapour, 1 high-pressure sodium, 2 incandescent park globe (vegetation 3: dim, warm, all round) */
  kind: 0 | 1 | 2;
  /** 0..1, when this fixture's photocell trips in the dusk wave */
  jitter: number;
}

/** reach of one fixture (m): the shader's window falls to zero here */
export const LAMP_RANGE = 20;
/** a park globe against a cobra head (a ~150 W lamp in an acorn refractor vs 400 W mercury) */
export const INCANDESCENT_GAIN = 0.18;
/** a park globe's reach (m): a pool round the post, not a street's worth */
export const INCANDESCENT_RANGE = 17;
export const LAMP_CELL = 8;
export const LAMP_SLOTS = 4;
/** lamp texture width (lamps per row); each lamp takes two texels */
export const LAMP_ROW = 64;

export interface LampGrid {
  ox: number; oz: number; nx: number; nz: number; cell: number;
  /** nx*nz*4 lamp indices, -1 empty, row-major (z rows) */
  cells: Float32Array;
  /** two RGBA texels per lamp, LAMP_ROW lamps per row: [x, y, z, kind], [ax, az, jitter, 0] */
  lamps: Float32Array; lampRows: number;
}

/** rough strength of a lamp at a ground point: the shader's distribution without the normal term */
export function lampWeight(l: Lamp, x: number, z: number) {
  const dx = x - l.x, dz = z - l.z, h = Math.max(1, l.y), d2 = dx * dx + dz * dz + h * h, d = Math.sqrt(d2);
  if (d > LAMP_RANGE + 8) return 0;
  const c = h / d;
  if (l.kind === 2) return d > INCANDESCENT_RANGE + 4 ? 0 : INCANDESCENT_GAIN * (0.5 + 0.5 * c * c) * c / d2;
  return (0.05 + 0.95 * c * c) * c / d2;
}

export function buildLampGrid(lamps: Lamp[], cell = LAMP_CELL): LampGrid {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const l of lamps) { x0 = Math.min(x0, l.x); z0 = Math.min(z0, l.z); x1 = Math.max(x1, l.x); z1 = Math.max(z1, l.z); }
  if (!lamps.length) { x0 = z0 = 0; x1 = z1 = cell; }
  const pad = LAMP_RANGE + cell;
  const ox = Math.floor((x0 - pad) / cell) * cell, oz = Math.floor((z0 - pad) / cell) * cell;
  const nx = Math.ceil((x1 + pad - ox) / cell), nz = Math.ceil((z1 + pad - oz) / cell);
  const cells = new Float32Array(nx * nz * LAMP_SLOTS).fill(-1);
  // bin lamps by cell, then score each cell's neighbourhood
  const reach = Math.ceil((LAMP_RANGE + cell) / cell);
  const bins = new Map<number, number[]>();
  lamps.forEach((l, i) => { const k = Math.floor((l.z - oz) / cell) * nx + Math.floor((l.x - ox) / cell); (bins.get(k) ?? bins.set(k, []).get(k)!).push(i); });
  const best: { i: number; w: number }[] = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    best.length = 0;
    const cx = ox + (i + 0.5) * cell, cz = oz + (j + 0.5) * cell;
    for (let dj = -reach; dj <= reach; dj++) for (let di = -reach; di <= reach; di++) {
      const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
      const b = bins.get(jj * nx + ii); if (!b) continue;
      for (const li of b) {
        const l = lamps[li];
        // score at the cell's nearest point to the lamp, so a lamp just over the border still ranks
        const px = Math.min(Math.max(l.x, cx - cell / 2), cx + cell / 2), pz = Math.min(Math.max(l.z, cz - cell / 2), cz + cell / 2);
        const w = lampWeight(l, px, pz); if (w > 0) best.push({ i: li, w });
      }
    }
    best.sort((a, b) => b.w - a.w);
    const o = (j * nx + i) * LAMP_SLOTS;
    for (let s = 0; s < Math.min(LAMP_SLOTS, best.length); s++) cells[o + s] = best[s].i;
  }
  const lampRows = Math.max(1, Math.ceil(lamps.length / LAMP_ROW));
  const data = new Float32Array(LAMP_ROW * 2 * lampRows * 4);
  lamps.forEach((l, i) => {
    const o = ((Math.floor(i / LAMP_ROW) * LAMP_ROW * 2) + (i % LAMP_ROW) * 2) * 4;
    data.set([l.x, l.y, l.z, l.kind, l.ax, l.az, l.jitter, 0], o);
  });
  return { ox, oz, nx, nz, cell, cells, lamps: data, lampRows };
}
