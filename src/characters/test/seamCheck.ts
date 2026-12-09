/**
 * Neck-seam check (oversight, board 97: "jagged, torn skin edges where the head meets the body ... a seam test that
 * fails on any open boundary edge visible from 8 camera angles"). For one character in its current pose:
 *   edges: the open (boundary) edges of the substituted head's skin and of our body within 14 cm of the neck,
 *   cameras: 8 around the neck at 0.9 m (every 45°, alternately 12 cm above and 6 cm below the neck),
 *   visible: an edge midpoint that a ray from the camera reaches with nothing (body, garments, head; not hair) in front.
 * CPU skinning of every occluder triangle near the neck; plain ray/triangle tests (no BVH: a few thousand rays).
 */
import * as THREE from 'three/webgpu';

export interface SeamResult { edges: number; welded: number; visible: number; visibleHead: number; visibleBody: number; visibleMm: number; perCam: number[]; worst: [number, number, number][]; /** visible edges as line segments (debug overlay): the head's, our body's */ lines?: number[]; linesBody?: number[]; /** tone probes (with `view`): world points across the head's bottom edge seen from the view, 6 mm above/below it, and a control pair on the head 12/24 mm up */ probes?: number[][] }

export function seamCheck(object: THREE.Object3D, meshes: THREE.SkinnedMesh[], neck: THREE.Vector3, view?: THREE.Vector3): SeamResult {
  object.updateMatrixWorld(true);
  for (const m of meshes) m.skeleton?.update(); // bone matrices are refreshed at render time otherwise (stale after ticks)
  const R = 0.3, v = new THREE.Vector3();
  const near = (p: THREE.Vector3) => p.distanceTo(neck) < R;
  const world = (m: THREE.SkinnedMesh, i: number, out = new THREE.Vector3()) => { m.getVertexPosition(i, out); return out.applyMatrix4(m.matrixWorld); };
  // occluders: triangles near the neck, CPU-skinned
  const tris: number[] = [], triMesh: number[] = [], triSkin: number[] = [];
  let headMinY = Infinity;
  const edges: [THREE.Vector3, THREE.Vector3, boolean, number][] = [];
  for (const [mi, m] of meshes.entries()) {
    if (/^hair/.test(m.name) || !m.visible) continue;
    const g = m.geometry, idx = g.index; if (!idx) continue;
    const n = g.attributes.position.count, P = new Float32Array(n * 3), keep = new Uint8Array(n);
    for (let i = 0; i < n; i++) { world(m, i, v); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; keep[i] = near(v) ? 1 : 0; }
    const hk = g.attributes.hkind as THREE.BufferAttribute | undefined;
    const isHead = !!hk, isMain = m === meshes[0];
    // our body draw also carries our garment pieces: only skin edges count (a lapel's edge is cloth, not a seam)
    const m1 = g.attributes.m1 as THREE.BufferAttribute | undefined, skinV = (i: number) => !m1 || m1.getX(i) === 0 || m1.getX(i) === 8;
    if (isHead) for (let i = 0; i < n; i++) if (!hk!.getX(i)) headMinY = Math.min(headMinY, P[i * 3 + 1]);
    // weld by position (0.1 mm): UV seams split vertices, and a split is not an opening
    const wid = new Int32Array(n), seen = new Map<string, number>();
    for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 1e4)},${Math.round(P[i * 3 + 1] * 1e4)},${Math.round(P[i * 3 + 2] * 1e4)}`; let w = seen.get(k); if (w === undefined) { w = i; seen.set(k, i); } wid[i] = w; }
    const ec = new Map<number, number>();
    for (let t = 0; t < idx.count; t += 3) {
      const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2);
      if (!(keep[a] || keep[b] || keep[c])) continue;
      tris.push(P[a * 3], P[a * 3 + 1], P[a * 3 + 2], P[b * 3], P[b * 3 + 1], P[b * 3 + 2], P[c * 3], P[c * 3 + 1], P[c * 3 + 2]); triMesh.push(mi); triSkin.push(isHead ? (!hk!.getX(a) && !hk!.getX(b) && !hk!.getX(c) ? 1 : 0) : isMain && skinV(a) && skinV(b) && skinV(c) ? 1 : 0);
      if ((isHead && !hk!.getX(a) && !hk!.getX(b) && !hk!.getX(c)) || (isMain && skinV(a) && skinV(b) && skinV(c))) for (const [x0, y0] of [[a, b], [b, c], [c, a]]) { const x = wid[x0], y = wid[y0]; if (x === y) continue; const k = Math.min(x, y) * n + Math.max(x, y); ec.set(k, (ec.get(k) ?? 0) + 1); }
    }
    for (const [k, cnt] of ec) {
      if (cnt !== 1) continue;
      const a = Math.floor(k / n), b = k % n;
      const pa = new THREE.Vector3(P[a * 3], P[a * 3 + 1], P[a * 3 + 2]), pb = new THREE.Vector3(P[b * 3], P[b * 3 + 1], P[b * 3 + 2]);
      // the seam zone only: head skin below the jaw line and our neck/collar region (not the eye openings or the mouth)
      const mid = pa.clone().add(pb).multiplyScalar(0.5);
      if (mid.distanceTo(neck) > 0.14 || mid.y > neck.y + 0.06) continue;
      edges.push([pa, pb, isHead, mi]);
    }
  }
  // the seam zone: within 5 cm above the head skin's lowest point (its neck edge); the eye, mouth and nostril openings
  // are far above it
  if (headMinY < Infinity) for (let i = edges.length - 1; i >= 0; i--) { const [a, b] = edges[i]; if ((a.y + b.y) / 2 > headMinY + 0.05) edges.splice(i, 1); }
  const T = Float32Array.from(tris), nt = T.length / 9;
  const ray = (o: THREE.Vector3, p: THREE.Vector3) => {
    const d = p.clone().sub(o), L = d.length(); d.divideScalar(L);
    for (let t = 0; t < nt; t++) {
      const i = t * 9;
      const e1x = T[i + 3] - T[i], e1y = T[i + 4] - T[i + 1], e1z = T[i + 5] - T[i + 2], e2x = T[i + 6] - T[i], e2y = T[i + 7] - T[i + 1], e2z = T[i + 8] - T[i + 2];
      const px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x, det = e1x * px + e1y * py + e1z * pz;
      if (Math.abs(det) < 1e-12) continue;
      const inv = 1 / det, sx = o.x - T[i], sy = o.y - T[i + 1], sz = o.z - T[i + 2], u = (sx * px + sy * py + sz * pz) * inv;
      if (u < 0 || u > 1) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = (d.x * qx + d.y * qy + d.z * qz) * inv;
      if (w < 0 || u + w > 1) continue;
      const tt = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (tt > 1e-4 && tt < L - 0.0015) return false; // something in front
    }
    return true;
  };
  // welded: another mesh's surface within 1.2 mm of the edge (the head's neck edge lying on our neck): a join, not an opening
  const triDist = (p: THREE.Vector3, i: number) => {
    const a = new THREE.Vector3(T[i], T[i + 1], T[i + 2]), b = new THREE.Vector3(T[i + 3], T[i + 4], T[i + 5]), c = new THREE.Vector3(T[i + 6], T[i + 7], T[i + 8]);
    return new THREE.Triangle(a, b, c).closestPointToPoint(p, new THREE.Vector3()).distanceTo(p);
  };
  const welded = (p: THREE.Vector3, own: number) => {
    for (let t = 0; t < nt; t++) {
      if (triMesh[t] === own) continue;
      const i = t * 9; if (Math.abs(T[i] - p.x) > 0.03 || Math.abs(T[i + 1] - p.y) > 0.03 || Math.abs(T[i + 2] - p.z) > 0.03) continue;
      if (triDist(p, i) < 0.0012) return true;
    }
    return false;
  };
  const cams = Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; return new THREE.Vector3(neck.x + Math.sin(a) * 0.9, neck.y + (k % 2 ? -0.06 : 0.12), neck.z + Math.cos(a) * 0.9); });
  const lines: number[] = [];
  const perCam = cams.map(() => 0); let visible = 0, visibleMm = 0, visibleHead = 0, visibleBody = 0; const worst: [number, number, number][] = [];
  const linesBody: number[] = [];
  let weldedN = 0;
  for (const [a, b, fromHead, own] of edges) {
    const mid = a.clone().add(b).multiplyScalar(0.5);
    if (welded(mid, own)) { weldedN++; continue; }
    let seen = false;
    cams.forEach((c, k) => { if (ray(c, mid)) { perCam[k]++; seen = true; } });
    if (seen) { (fromHead ? lines : linesBody).push(a.x, a.y, a.z, b.x, b.y, b.z); if (fromHead) visibleHead++; else visibleBody++; visible++; visibleMm += a.distanceTo(b) * 1000; if (worst.length < 12) worst.push([+mid.x.toFixed(3), +mid.y.toFixed(3), +mid.z.toFixed(3)]); }
  }
  // the first surface a ray from o toward p meets: is it skin?
  const firstSkin = (o: THREE.Vector3, p: THREE.Vector3) => {
    const d = p.clone().sub(o), L = d.length(); d.divideScalar(L);
    let best = Infinity, skin = 0;
    for (let t = 0; t < nt; t++) {
      const i = t * 9;
      const e1x = T[i + 3] - T[i], e1y = T[i + 4] - T[i + 1], e1z = T[i + 5] - T[i + 2], e2x = T[i + 6] - T[i], e2y = T[i + 7] - T[i + 1], e2z = T[i + 8] - T[i + 2];
      const px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x, det = e1x * px + e1y * py + e1z * pz;
      if (Math.abs(det) < 1e-12) continue;
      const inv = 1 / det, sx = o.x - T[i], sy = o.y - T[i + 1], sz = o.z - T[i + 2], u = (sx * px + sy * py + sz * pz) * inv;
      if (u < 0 || u > 1) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = (d.x * qx + d.y * qy + d.z * qz) * inv;
      if (w < 0 || u + w > 1) continue;
      const tt = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (tt > 1e-4 && tt < best) { best = tt; skin = triSkin[t]; }
    }
    return best < L + 0.01 && skin === 1;
  };
  // tone probes along the head's bottom edge, kept where the edge itself is seen from the view camera (welded or not)
  const probes: number[][] = [];
  if (view) for (let i = 0; i < edges.length; i += 2) {
    const [a, b, fromHead] = edges[i]; if (!fromHead) continue;
    const m = a.clone().add(b).multiplyScalar(0.5);
    // seen: nothing in front of a point 1 mm out from the edge toward the camera
    if (!ray(view, m.clone().add(view.clone().sub(m).normalize().multiplyScalar(0.001)))) continue;
    // only where skin is what the camera sees 4 and 12 mm either side (not a collar)
    if (![0.004, 0.008, -0.004, -0.008].every((dy) => firstSkin(view, new THREE.Vector3(m.x, m.y + dy, m.z)))) continue;
    // pairs: across the seam (+4/-4 mm), on the head (+4/+12), on our neck (-4/-12); then the seam point itself
    // controls run ALONG the seam (6 mm above and below it, ±8 mm along the edge): across it a jaw shadow or the neck's
    // own lit/shaded gradient masked the step
    const tg = b.clone().sub(a).setY(0).normalize().multiplyScalar(0.008);
    probes.push([m.x, m.y + 0.005, m.z, m.x, m.y - 0.005, m.z, m.x + tg.x, m.y + 0.006, m.z + tg.z, m.x - tg.x, m.y + 0.006, m.z - tg.z, m.x + tg.x, m.y - 0.006, m.z + tg.z, m.x - tg.x, m.y - 0.006, m.z - tg.z, m.x, m.y, m.z]);
  }
  return { probes, edges: edges.length, welded: weldedN, visible, visibleHead, visibleBody, visibleMm: Math.round(visibleMm), perCam, worst, lines, linesBody };
}
