/**
 * A feral pigeon, about 33 cm bill to tail, built at three levels (vegetation stream, 2026-12-24). Model space: metres, y up, facing
 * -z, feet at the origin, standing with wings folded. Each vertex also carries its place in flight (pos2, nrm2) and what moves it.
 *   aPart  x neck (0 body .. 1 head) · y wing: signed distance out along it (-1..1, 0 not wing) · z leg: -1 left, 1 right, 0 none · w tail
 *   aSkin  x material: 0 plumage, 1 bill, 2 cere and bare skin, 3 eye, 4 leg · y,z wing pattern place (out along the wing, back across it)
 */
import * as THREE from 'three/webgpu';

type P3 = [number, number, number];
interface Ring { y: number; z: number; rx: number; ry: number; neck: number }
/** spine from the tail root over the breast to the crown of the head: centre, half width, half depth */
const SPINE: Ring[] = [
  { y: 0.101, z: 0.104, rx: 0.014, ry: 0.007, neck: 0 }, { y: 0.106, z: 0.074, rx: 0.029, ry: 0.022, neck: 0 }, { y: 0.112, z: 0.042, rx: 0.045, ry: 0.042, neck: 0 },
  { y: 0.12, z: 0.008, rx: 0.055, ry: 0.055, neck: 0 }, { y: 0.131, z: -0.024, rx: 0.059, ry: 0.06, neck: 0 }, { y: 0.147, z: -0.052, rx: 0.055, ry: 0.055, neck: 0.05 },
  { y: 0.168, z: -0.07, rx: 0.0435, ry: 0.0435, neck: 0.25 }, { y: 0.19, z: -0.078, rx: 0.031, ry: 0.0315, neck: 0.55 }, { y: 0.21, z: -0.08, rx: 0.0235, ry: 0.0245, neck: 0.82 },
  { y: 0.226, z: -0.083, rx: 0.0185, ry: 0.0205, neck: 1 }, { y: 0.24, z: -0.0885, rx: 0.0165, ry: 0.0185, neck: 1 }, { y: 0.2505, z: -0.093, rx: 0.011, ry: 0.012, neck: 1 }, { y: 0.2545, z: -0.095, rx: 0.003, ry: 0.003, neck: 1 },
];
const TOP = 0.012; // the back's feathers over the folded wings' roots

class B {
  pos: number[] = []; pos2: number[] = []; part: number[] = []; skin: number[] = []; idx: number[] = [];
  v(p: P3, q: P3, part: [number, number, number, number], skin: P3) { this.pos.push(...p); this.pos2.push(...q); this.part.push(...part); this.skin.push(...skin); return this.pos.length / 3 - 1; }
  quad(a: number, b: number, c: number, d: number) { this.idx.push(a, b, c, a, c, d); }
  done() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos2, 3)); g.setIndex(this.idx); g.computeVertexNormals(); const n2 = (g.attributes.normal as THREE.BufferAttribute).array.slice();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.computeVertexNormals();
    g.setAttribute('pos2', new THREE.Float32BufferAttribute(this.pos2, 3)); g.setAttribute('nrm2', new THREE.BufferAttribute(n2, 3));
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(this.part, 4)); g.setAttribute('aSkin', new THREE.Float32BufferAttribute(this.skin, 3));
    return g;
  }
}

/** a tube through rings, each at right angles to the path */
function loft(b: B, rings: Ring[], seg: number) {
  const starts: number[] = [];
  rings.forEach((r, i) => {
    const a = rings[Math.max(0, i - 1)], c = rings[Math.min(rings.length - 1, i + 1)], ty = c.y - a.y, tz = c.z - a.z, l = Math.hypot(ty, tz), uy = -tz / l, uz = ty / l; // up across the path
    starts.push(b.pos.length / 3);
    for (let k = 0; k <= seg; k++) {
      const t = (k / seg) * Math.PI * 2, x = Math.sin(t) * r.rx, h = Math.cos(t) * r.ry, p: P3 = [x, r.y + uy * h, r.z + uz * h];
      b.v(p, p, [r.neck, 0, 0, 0], [0, 0, 0]);
    }
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < seg; k++) { const a = starts[i] + k, c = starts[i + 1] + k; b.quad(a, a + 1, c + 1, c); }
}

/** half width of the body at z, for the wing to lie on */
const girth = (z: number) => { for (let i = 0; i + 1 < SPINE.length; i++) { const a = SPINE[i], c = SPINE[i + 1]; if (z <= a.z && z >= c.z) { const t = (a.z - z) / (a.z - c.z); return [a.rx + (c.rx - a.rx) * t, a.y + (c.y - a.y) * t]; } } return z > 0 ? [0.012 * Math.max(0, 1 - (z - 0.09) * 8), 0.1] : [0.049, 0.147]; };

function wing(b: B, side: 1 | -1, nu: number, nv: number) {
  const at: number[][] = [];
  for (let i = 0; i <= nu; i++) {
    const u = i / nu; at.push([]);
    for (let j = 0; j <= nv; j++) {
      const v = j / nv;
      // folded: a long shell on the flank, from the shoulder to a point over the tail
      const len = 0.205 * (0.82 + 0.18 * (1 - v)), z = -0.048 + u * len, [gx, gy] = girth(z), h = 0.07 * Math.pow(1 - u, 0.5) + 0.006, drop = v * h;
      const top = Math.max(gy + 0.047 - u * 0.058 + TOP * (1 - u), 0.102), across = Math.min(1, v * 1.25), x = Math.max(0.006, gx * (0.6 + 0.5 * Math.sin(across * Math.PI * 0.6)) + 0.006 * (1 - u * 0.5));
      const p: P3 = [side * x, top - drop, z];
      // spread: 31 cm from shoulder to tip (66 cm across), arm then swept hand, the tip rounded to a few primaries
      const span = 0.31 * u, lead = -0.05 - 0.028 * Math.sin(Math.min(1, u / 0.45) * Math.PI * 0.5) + 0.11 * Math.pow(Math.max(0, u - 0.4) / 0.6, 1.7), chord = 0.118 * (1 - 0.72 * Math.pow(u, 2.6));
      const q: P3 = [side * (0.03 + span), 0.153 + 0.012 * Math.sin(v * Math.PI) - 0.008 * v, lead + chord * v + (nv > 2 && i === nu ? 0.012 * (v - 0.5) : 0)];
      at[i].push(b.v(p, q, [0, side * Math.max(0.001, u), 0, 0], [0, Math.max(0.001, u), v]));
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = at[i][j], c = at[i + 1][j], d = at[i + 1][j + 1], e = at[i][j + 1]; if (side > 0) b.quad(a, e, d, c); else b.quad(a, c, d, e); }
}

function tail(b: B, n: number) {
  const at: number[][] = [];
  for (let i = 0; i <= 2; i++) {
    const t = i / 2; at.push([]);
    for (let k = 0; k <= n; k++) {
      const s = (k / n) * 2 - 1, z = 0.062 + t * 0.128 - s * s * 0.006 * t, y = 0.112 - t * 0.036 + (1 - s * s) * 0.005;
      at[i].push(b.v([s * (0.015 + 0.011 * t), y, z], [s * (0.016 + 0.045 * t), 0.112 - t * 0.012 + (1 - s * s) * 0.004, z + 0.004 * t], [0, 0, 0, Math.max(0.01, t)], [0, 0, 0]));
    }
  }
  for (let i = 0; i < 2; i++) for (let k = 0; k < n; k++) b.quad(at[i][k], at[i + 1][k], at[i + 1][k + 1], at[i][k + 1]);
}

/** a thin tapering stick */
function stick(b: B, a: P3, c: P3, ra: number, rc: number, seg: number, part: [number, number, number, number], mat: number) {
  const d = new THREE.Vector3(...c).sub(new THREE.Vector3(...a)).normalize(), s = new THREE.Vector3(Math.abs(d.y) < 0.9 ? 0 : 1, Math.abs(d.y) < 0.9 ? 1 : 0, 0).cross(d).normalize(), t = new THREE.Vector3().crossVectors(d, s), st = b.pos.length / 3;
  for (const [o, r] of [[a, ra], [c, rc]] as const) for (let k = 0; k <= seg; k++) { const w = (k / seg) * Math.PI * 2, p: P3 = [o[0] + (s.x * Math.cos(w) + t.x * Math.sin(w)) * r, o[1] + (s.y * Math.cos(w) + t.y * Math.sin(w)) * r, o[2] + (s.z * Math.cos(w) + t.z * Math.sin(w)) * r]; b.v(p, p, part, [mat, 0, 0]); }
  for (let k = 0; k < seg; k++) b.quad(st + k, st + k + 1, st + seg + 2 + k, st + seg + 1 + k);
}

export function pigeonGeometry(level: 0 | 1 | 2): THREE.BufferGeometry {
  const b = new B(), seg = [14, 8, 5][level], rings = level === 2 ? SPINE.filter((_, i) => [0, 2, 4, 6, 8, 10, 12].includes(i)) : level === 1 ? SPINE.filter((_, i) => i !== 1 && i !== 10) : SPINE;
  loft(b, rings, seg);
  for (const s of [1, -1] as const) {
    wing(b, s, [9, 5, 2][level], [4, 2, 1][level]);
    // leg: feathered thigh is in the body; bare shank, three toes forward, one back
    const hip: P3 = [s * 0.019, 0.078, 0.004], foot: P3 = [s * 0.021, 0.006, -0.004], part: [number, number, number, number] = [0, 0, s, 0];
    stick(b, hip, [s * 0.02, 0.036, 0.01], 0.014, 0.0045, level ? 3 : 6, part, 0); stick(b, [s * 0.02, 0.041, 0.01], foot, 0.0032, 0.0028, level ? 3 : 5, part, 4);
    if (level < 2) for (const [dx, dz] of [[0, -0.034], [0.016, -0.027], [-0.016, -0.027], [0, 0.017]] as const) stick(b, foot, [foot[0] + dx, 0.0022, foot[2] + dz], 0.0027, 0.0012, 3, part, 4);
    if (level === 0) { const e = new THREE.IcosahedronGeometry(0.0033, 1), p = e.attributes.position, st = b.pos.length / 3; for (let i = 0; i < p.count; i++) { const q: P3 = [s * 0.0158 + p.getX(i) * 0.6, 0.2375 + p.getY(i), -0.0945 + p.getZ(i)]; b.v(q, q, [1, 0, 0, 0], [3, Math.hypot(p.getY(i), p.getZ(i)) / 0.0033, 0]); } for (let i = 0; i < p.count; i += 3) b.idx.push(st + i, st + i + 1, st + i + 2); }
  }
  tail(b, [6, 3, 2][level]);
  stick(b, [0, 0.2335, -0.1035], [0, 0.2275, -0.1275], 0.0052, 0.0014, level === 0 ? 6 : 3, [1, 0, 0, 0], 1);
  if (level === 0) for (const s of [1, -1]) stick(b, [s * 0.002, 0.2375, -0.106], [s * 0.0014, 0.2345, -0.114], 0.0029, 0.0017, 5, [1, 0, 0, 0], 2);
  return b.done();
}
