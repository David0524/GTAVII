/**
 * Baked dishes (tools/food/foodlib.py writes them): one file per dish, three detail steps, 24 bytes a vertex.
 * a = open to above, open all round, wetness, light passing through; b = open toward +x, +z, -x, -z (so food throws soft
 * shadows on itself and its plate for whatever direction the room's light has, without a shadow map).
 */
export interface DishStep { n: number; pos: Float32Array; nrm: Int8Array; uv: Uint16Array; a: Uint8Array; b: Uint8Array; index: Uint16Array }
export interface Dish { name: string; sheet: string; /** what stands on the table, for its shadow: middle and half size in x and z (m), and its own height where the dish has taller things */ feet: number[][]; min: number[]; max: number[]; steps: DishStep[] }

export function readDish(buf: ArrayBuffer): Dish {
  const dv = new DataView(buf), hl = dv.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))) as { name: string; sheet: string; scale: number; min: number[]; max: number[]; feet?: number[][]; steps: { verts: number; index: number; at: number }[] };
  const steps = h.steps.map((s) => {
    const at = 4 + hl + s.at, n = s.verts, pos = new Float32Array(n * 3), nrm = new Int8Array(n * 3), uv = new Uint16Array(n * 2), a = new Uint8Array(n * 4), b = new Uint8Array(n * 4), u8 = new Uint8Array(buf);
    for (let i = 0; i < n; i++) {
      const o = at + i * 24;
      for (let c = 0; c < 3; c++) { pos[i * 3 + c] = dv.getInt16(o + c * 2, true) * h.scale; nrm[i * 3 + c] = dv.getInt8(o + 8 + c); }
      uv[i * 2] = dv.getUint16(o + 12, true); uv[i * 2 + 1] = dv.getUint16(o + 14, true);
      for (let c = 0; c < 4; c++) { a[i * 4 + c] = u8[o + 16 + c]; b[i * 4 + c] = u8[o + 20 + c]; }
    }
    return { n, pos, nrm, uv, a, b, index: new Uint16Array(buf.slice(at + n * 24, at + n * 24 + s.index * 2)) };
  });
  return { name: h.name, sheet: h.sheet, feet: h.feet ?? [[(h.min[0] + h.max[0]) / 2, (h.min[2] + h.max[2]) / 2, (h.max[0] - h.min[0]) / 2, (h.max[2] - h.min[2]) / 2]], min: h.min, max: h.max, steps };
}

/** Where a dish stands: metres in the frame of the set, yaw 0 = the eater is at +z. tilt: it lies on a slab that rises away from him by so much (radians). */
export interface Placed { dish: string; x: number; y: number; z: number; yaw: number; tilt?: number }

export interface Merged { pos: Float32Array; nrm: Int8Array; uv: Uint16Array; a: Uint8Array; b: Uint8Array; index: Uint32Array }
/** All dishes of a set in one mesh, each at its own detail step (-1: left out). nrm.w = the dish's row in the light table. */
export function mergeDishes(list: readonly { d: Dish; p: Placed; step: number }[]): Merged {
  let nv = 0, ni = 0; for (const q of list) if (q.step >= 0) { const s = q.d.steps[Math.min(q.step, q.d.steps.length - 1)]; nv += s.n; ni += s.index.length; }
  const m: Merged = { pos: new Float32Array(nv * 3), nrm: new Int8Array(nv * 4), uv: new Uint16Array(nv * 2), a: new Uint8Array(nv * 4), b: new Uint8Array(nv * 4), index: new Uint32Array(ni) };
  let v = 0, t = 0;
  list.forEach(({ d, p, step }, row) => {
    if (step < 0) return; const s = d.steps[Math.min(step, d.steps.length - 1)], c = Math.cos(p.yaw), k = Math.sin(p.yaw), ct = Math.cos(p.tilt ?? 0), st = Math.sin(p.tilt ?? 0);
    // the four side values turn with the dish: room side q is seen by the dish at angle q - yaw
    const turn = p.yaw / (Math.PI / 2), base = Math.floor(turn), f = turn - base;
    for (let i = 0; i < s.n; i++) {
      const j = v + i, x = s.pos[i * 3], y0 = s.pos[i * 3 + 1], z0 = s.pos[i * 3 + 2], y = y0 * ct - z0 * st, z = y0 * st + z0 * ct, nx = s.nrm[i * 3], ny0 = s.nrm[i * 3 + 1], nz0 = s.nrm[i * 3 + 2], ny = ny0 * ct - nz0 * st, nz = ny0 * st + nz0 * ct;
      m.pos[j * 3] = p.x + x * c + z * k; m.pos[j * 3 + 1] = p.y + y; m.pos[j * 3 + 2] = p.z - x * k + z * c;
      m.nrm[j * 4] = Math.round(nx * c + nz * k); m.nrm[j * 4 + 1] = Math.round(ny); m.nrm[j * 4 + 2] = Math.round(-nx * k + nz * c); m.nrm[j * 4 + 3] = row;
      for (let q = 0; q < 4; q++) { const lo = (((q + base) % 4) + 4) % 4, hi = (lo + 1) % 4; m.b[j * 4 + q] = Math.round(s.b[i * 4 + lo] * (1 - f) + s.b[i * 4 + hi] * f); }
    }
    m.uv.set(s.uv, v * 2); m.a.set(s.a, v * 4); for (let i = 0; i < s.index.length; i++) m.index[t + i] = s.index[i] + v;
    v += s.n; t += s.index.length;
  });
  return m;
}
