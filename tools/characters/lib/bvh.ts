/** Minimal BVH reader (100STYLE, CMU conversions): hierarchy, channels, and world transforms per frame. */
export interface BvhJoint { name: string; parent: number; offset: [number, number, number]; channels: string[]; ch0: number; end?: [number, number, number] }
export interface Bvh { joints: BvhJoint[]; index: Map<string, number>; frames: number; dt: number; data: Float32Array; stride: number; /** other formats bring their own */ world?: (f: number, Q: Float64Array, P: Float64Array) => void }

/** from/to: keep only these frames; step: every n-th of them (120 fps files are large) */
export function parseBvh(text: string, from = 0, to = Infinity, step = 1): Bvh {
  const m = text.indexOf('MOTION'); if (m < 0) throw new Error('bvh: no MOTION block');
  const joints: BvhJoint[] = [], stack: number[] = []; let cur = -1, end = false, ch = 0;
  for (const raw of text.slice(0, m).split('\n')) {
    const w = raw.trim().split(/\s+/);
    if (w[0] === 'ROOT' || w[0] === 'JOINT') { joints.push({ name: w[1], parent: cur, offset: [0, 0, 0], channels: [], ch0: 0 }); stack.push(cur); cur = joints.length - 1; }
    else if (w[0] === 'End') { end = true; }
    else if (w[0] === 'OFFSET') { const o: [number, number, number] = [+w[1], +w[2], +w[3]]; if (end) joints[cur].end = o; else joints[cur].offset = o; }
    else if (w[0] === 'CHANNELS') { joints[cur].channels = w.slice(2); joints[cur].ch0 = ch; ch += +w[1]; }
    else if (w[0] === '}') { if (end) end = false; else cur = stack.pop()!; }
  }
  const lines = text.slice(m).split('\n').map((l) => l.trim()).filter(Boolean);
  const total = +lines[1].split(/\s+/)[1], dt = +lines[2].split(/\s+/)[2], rows = lines.slice(3, 3 + total);
  const pick: string[] = []; for (let f = from; f < Math.min(to, rows.length); f += step) pick.push(rows[f]);
  const data = new Float32Array(pick.length * ch);
  pick.forEach((r, f) => { const v = r.split(/\s+/); if (v.length !== ch) throw new Error(`bvh: frame ${f} has ${v.length} values, expected ${ch}`); for (let i = 0; i < ch; i++) data[f * ch + i] = +v[i]; });
  return { joints, index: new Map(joints.map((j, i) => [j.name, i])), frames: pick.length, dt: dt * step, data, stride: ch };
}

/** World rotation (xyzw) and position of every joint at frame f. f < 0: the zero pose (all rotations identity). */
export function bvhWorld(b: Bvh, f: number, Q: Float64Array, P: Float64Array) {
  if (b.world) { b.world(f, Q, P); return; }
  const D = Math.PI / 360;
  b.joints.forEach((j, i) => {
    let x = 0, y = 0, z = 0, w = 1; const o = [...j.offset];
    if (f >= 0) j.channels.forEach((c, k) => {
      const v = b.data[f * b.stride + j.ch0 + k];
      if (c[1] === 'p') { const a = c[0] === 'X' ? 0 : c[0] === 'Y' ? 1 : 2; o[a] = v; return; } // root position channels replace the offset
      const s = Math.sin(v * D), cs = Math.cos(v * D), ax = c[0] === 'X' ? s : 0, ay = c[0] === 'Y' ? s : 0, az = c[0] === 'Z' ? s : 0;
      [x, y, z, w] = [w * ax + x * cs + y * az - z * ay, w * ay - x * az + y * cs + z * ax, w * az + x * ay - y * ax + z * cs, w * cs - x * ax - y * ay - z * az];
    });
    if (j.parent < 0) { Q.set([x, y, z, w], i * 4); P.set(o, i * 3); return; }
    const p = j.parent * 4, px = Q[p], py = Q[p + 1], pz = Q[p + 2], pw = Q[p + 3];
    Q.set([pw * x + px * w + py * z - pz * y, pw * y - px * z + py * w + pz * x, pw * z + px * y - py * x + pz * w, pw * w - px * x - py * y - pz * z], i * 4);
    const tx = 2 * (py * o[2] - pz * o[1]), ty = 2 * (pz * o[0] - px * o[2]), tz = 2 * (px * o[1] - py * o[0]), q = j.parent * 3;
    P[i * 3] = P[q] + o[0] + pw * tx + py * tz - pz * ty; P[i * 3 + 1] = P[q + 1] + o[1] + pw * ty + pz * tx - px * tz; P[i * 3 + 2] = P[q + 2] + o[2] + pw * tz + px * ty - py * tx;
  });
}
