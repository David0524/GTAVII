/** Runs in the game's page (vite serves it): measures the frame a cutscene is showing. Used by tools/ui/cineCheck.ts. */
import * as THREE from 'three/webgpu';
import { asDrawn, inCrown, leavesBetween, type Tree } from './treesInShot';

const TREES: Tree[] = asDrawn((await fetch('/data/parks.json').then((r) => r.json()).catch(() => ({ trees: [] }))).trees ?? []);

type V = [number, number, number];
interface Sample { shot: string; t: number; type?: string; line?: string; speaker?: string; faults: string[]; m: Record<string, unknown> }
const SCOPE = 2.39;
const a = new THREE.Vector3();

/** Does the segment pass through a standing person (0.2 m round, feet to crown)? */
const throughBody = (from: THREE.Vector3, to: THREE.Vector3, p: { x: number; z: number; head: number }) => {
  const dx = to.x - from.x, dz = to.z - from.z, L2 = dx * dx + dz * dz || 1e-6, u = ((p.x - from.x) * dx + (p.z - from.z) * dz) / L2; if (u < 0.02 || u > 0.98) return false;
  return Math.hypot(from.x + dx * u - p.x, from.z + dz * u - p.z) < (from.y + (to.y - from.y) * u > p.head - 0.12 ? 0.12 : 0.2) && from.y + (to.y - from.y) * u < p.head + 0.14;
};

export function measure(T: any): Sample {
  const c = T.ui.cinema, tl = c.tl, cam = c.cam as THREE.PerspectiveCamera, si = tl.shotIndexAt(c.t), shot = tl.shots[si], A = c.host.actors;
  cam.updateMatrixWorld(); const eye = cam.getWorldPosition(new THREE.Vector3()), faults: string[] = [], m: Record<string, unknown> = {};
  const line = tl.lines.find((l: any) => l.t0 <= c.t && c.t < l.t1), cast = c.scene.cast ?? {};
  const who = line?.speakerId ? tl.actorIds.find((id: string) => id === line.speakerId || cast[id]?.cast === line.speakerId) : undefined;
  const visY = Math.min(1, cam.aspect / SCOPE);
  const people = tl.actorIds.map((id: string) => { const h = A?.joint?.(id, 'Head') as V | null, s = A?.joint?.(id, 'spine_03') as V | null, p = tl.actor(id, c.t); return h && p ? { id, head: h[1] + 0.12, x: s?.[0] ?? h[0], z: s?.[2] ?? h[2], h } : null; }).filter(Boolean) as { id: string; head: number; x: number; z: number; h: V }[];
  // level
  const e = new THREE.Euler().setFromQuaternion(cam.getWorldQuaternion(new THREE.Quaternion()), 'YXZ'), roll = THREE.MathUtils.radToDeg(e.z), pitch = THREE.MathUtils.radToDeg(e.x);
  m.roll = +roll.toFixed(1); m.pitch = +pitch.toFixed(0); if (Math.abs(roll) > 2.5) faults.push(`tilted ${roll.toFixed(1)} deg`);
  m.pulled = +(c.pulledIn ?? 0).toFixed(2); if (Math.abs(c.pulledIn ?? 0) > 0.7) faults.push(`lens moved ${(+c.pulledIn).toFixed(1)} m off its mark`);
  // the world is asked through physics (what the room and the street are made of), not the drawn meshes: shaders place those
  const solid = (from: THREE.Vector3, to: THREE.Vector3, slack = 0): number | null => { const q = to.clone().sub(from), L = q.length(); q.divideScalar(L); if (L <= slack) return null; const h = c.host.cameraRay?.([from.x, from.y, from.z], [q.x, q.y, q.z], L - slack) as number | null | undefined; return h ?? null; };
  const mine = (from: THREE.Vector3, to: THREE.Vector3, d: number) => { const q = to.clone().sub(from).normalize().multiplyScalar(d).add(from); return people.some((r) => Math.hypot(r.x - q.x, r.z - q.z) < 0.5); };
  // the picture
  const cv = T.renderer.domElement as HTMLCanvasElement, W = 480, H = Math.round((480 * cv.height) / cv.width), o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, W, H);
  const lum = (x0: number, y0: number, x1: number, y1: number) => { x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1)); if (x1 - x0 < 1 || y1 - y0 < 1) return -1; const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.21 * d[i] + 0.72 * d[i + 1] + 0.07 * d[i + 2]; return s / (d.length / 4) / 255; };
  const top = ((1 - visY) / 2) * H; m.lum = +lum(0, top, W, H - top).toFixed(3); if ((m.lum as number) < 0.02) faults.push('black frame');
  // near things over the lens
  let near = 0; const names: Record<string, number> = {};
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { a.set(-0.8 + i * 0.4, (-0.7 + j * 0.7) * visY, 0.5).unproject(cam).sub(eye).normalize().multiplyScalar(0.75).add(eye); const to = a.clone(), h = solid(eye, to), body = people.find((p) => throughBody(eye, to, p)); if ((h !== null && !mine(eye, to, h)) || body) { near++; const n = body ? body.id : 'the set'; names[n] = (names[n] ?? 0) + 1; } }
  m.near = near; if (near >= 5 && !/insert|over|ots|close|choice/i.test(shot.type ?? '')) faults.push(`something at the lens covers ${Math.round((near / 15) * 100)}% (${Object.keys(names).join(', ')})`);
  // the people
  const see = (p: { id: string; h: V }) => {
    const n = a.set(p.h[0], p.h[1] + 0.07, p.h[2]).clone(), q = n.clone().project(cam), front = n.clone().sub(eye).dot(cam.getWorldDirection(new THREE.Vector3())) > 0.05;
    const inside = front && Math.abs(q.x) < 0.97 && Math.abs(q.y) < visY * 0.99, d = n.distanceTo(eye), size = 0.24 / (2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * visY);
    let covered = 0, by = ''; if (inside) { const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion); for (const [x, y] of [[0, 0], [-0.06, 0], [0.06, 0], [0, 0.07], [0, -0.07]]) { const to = n.clone().addScaledVector(right, x); to.y += y; const h = solid(eye, to, 0.4), body = people.find((r) => r.id !== p.id && throughBody(eye, to, r)); if ((h !== null && !mine(eye, to, h)) || body) { covered++; by = body ? body.id : 'the set'; } } }
    const px = ((q.x + 1) / 2) * W, py = ((1 - q.y) / 2) * H, r = (0.055 / (2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)))) * H, face = inside ? lum(px - r, py - r * 0.6, px + r, py + r * 1.4) : -1;
    return { inside, x: +q.x.toFixed(2), y: +(q.y / visY).toFixed(2), size: +size.toFixed(2), covered, by, face: +face.toFixed(3), d: +d.toFixed(1) };
  };
  const seen = Object.fromEntries(people.map((p) => [p.id, see(p)])); m.people = seen;
  // where each one looks: the eyes against the middle of the head, and the face of whoever they are turned to
  const gaze = (p: { id: string; h: V }) => { const l = A.joint(p.id, 'eye_l') as V | null, r = A.joint(p.id, 'eye_r') as V | null; if (!l || !r) return null; const ex = l[0] - r[0], ez = l[2] - r[2], el = Math.hypot(ex, ez); if (el < 0.02 || el > 0.12) return null;
    let fx = -ez / el, fz = ex / el; const mx = (l[0] + r[0]) / 2 - p.h[0], mz = (l[2] + r[2]) / 2 - p.h[2]; if (fx * mx + fz * mz < 0) { fx = -fx; fz = -fz; } return { fx, fz, e: [(l[0] + r[0]) / 2, (l[2] + r[2]) / 2] as const }; };
  const off = (p: { id: string; h: V }, to: { h: V } | V) => { const g2 = gaze(p); if (!g2) return null; const t = Array.isArray(to) ? to : to.h, dx = t[0] - g2.e[0], dz = t[2] - g2.e[1], L = Math.hypot(dx, dz); return L < 0.2 ? null : Math.round(THREE.MathUtils.radToDeg(Math.acos(Math.max(-1, Math.min(1, (g2.fx * dx + g2.fz * dz) / L))))); };
  for (const p of people) { const f = tl.perf.has(p.id) ? tl.actorFrame(p.id, c.t, c.perfWorld?.() ?? {}) : null, s = seen[p.id] as any; s.clip = f?.clips?.slice().sort((x: any, y: any) => y.weight - x.weight)[0]?.clip;
    if (f?.look?.at && f.look.weight > 0.6) { s.off = off(p, f.look.at); const at = people.find((q) => q.id !== p.id && Math.hypot(q.h[0] - f.look.at[0], q.h[2] - f.look.at[2]) < 0.35); s.looksAt = at?.id ?? 'a point'; if (s.inside && s.size > 0.1 && s.off !== null && s.off > (at ? 25 : 40)) faults.push(`${p.id}'s head is ${s.off} deg off ${s.looksAt}`); }
    // standing in the furniture: from the chest out, something solid closer than a chest is deep
    if (s.inside && !/sit|drive|driving/i.test(s.clip ?? '')) { const o3 = new THREE.Vector3(p.x, p.head - 0.75, p.z); let n = 0; for (let k = 0; k < 8; k++) { const to = o3.clone().add(new THREE.Vector3(Math.cos(k * 0.785) * 0.3, 0, Math.sin(k * 0.785) * 0.3)), h = c.host.cameraRay?.([o3.x, o3.y, o3.z], [Math.cos(k * 0.785), 0, Math.sin(k * 0.785)], 0.13); void to; if (h !== null && h !== undefined) n++; } s.inSet = n; if (n >= 3) faults.push(`${p.id} stands in something`); } }
  // inside something: a tree, or anything solid within a hand's breadth all round
  const street = (x: number, z: number) => { const h = c.host.cameraRay?.([x, eye.y + 1, z], [0, -1, 0], 200) as number | null | undefined; return h === null || h === undefined ? 0 : Math.min(0.6, eye.y + 1 - h); };
  const leaf = inCrown([eye.x, eye.y, eye.z], TREES, street); if (leaf && !c.scene.interior) faults.push(`the lens is in the tree at ${leaf[0]}, ${leaf[1]}`);
  let shut = 0; for (let k = 0; k < 6; k++) { const d = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]][k]; const h = c.host.cameraRay?.([eye.x, eye.y, eye.z], d, 0.12); if (h !== null && h !== undefined) shut++; } if (shut >= 4) faults.push('the lens is inside something solid');
  // what the shot is of (the layout's camera.sees)
  const at = c.t - tl.shotStart[si];
  for (const q of shot.camera?.sees ?? []) {
    if (at < (q.from ?? 0) - 1e-3 || at > (q.until ?? 1e9)) continue;
    const name = q.name ?? `${q.actor}${q.joint ? `'s ${q.joint}` : ''}`, p = q.at ?? (A?.joint?.(q.actor, q.joint ?? 'Head') as V | null); if (!p) { faults.push(`${name} is not on the set`); continue; }
    const v = new THREE.Vector3(...(p as V)), n = v.clone().project(cam), front = v.clone().sub(eye).dot(cam.getWorldDirection(new THREE.Vector3())) > 0.05;
    if (!front) { faults.push(`${name} is behind the lens`); continue; } if (Math.abs(n.x) > 0.97 || Math.abs(n.y) > visY) { faults.push(`${name} is out of frame (x ${n.x.toFixed(2)}, y ${(n.y / visY).toFixed(2)})`); continue; }
    const h = solid(eye, v, q.at ? 3 : 0.5), body = people.find((r) => r.id !== q.actor && throughBody(eye, v, r)), own = q.actor ? people.find((r) => r.id === q.actor) : null;
    if ((h !== null && !mine(eye, v, h)) || body) faults.push(`${name} is hidden by ${body?.id ?? 'the set'}`); else if (q.joint && own && throughBody(eye, v, { ...own }) && Math.hypot(eye.x - v.x, eye.z - v.z) > Math.hypot(eye.x - own.x, eye.z - own.z)) faults.push(`${name} is behind their own back`);
    const m2 = c.scene.interior ? 0 : leavesBetween([eye.x, eye.y, eye.z], p as V, TREES, street); if (m2 > 2) faults.push(`${name} is behind ${Math.round(m2)} m of leaves`);
  }
  const inner = /inner|v\.?o\.?|thought/i.test(line?.emotion ?? '');
  if (line && !inner) {
    if (!who || shot.camera?.heard?.includes(who)) m.voice = line.speaker; // on the phone, on the radio
    else { const s = seen[who]; if (!s) faults.push(`${who} speaks and is not on the set`); else if (!s.inside) { if (!/insert/i.test(shot.type ?? '')) faults.push(`${who} speaks out of frame (x ${s.x}, y ${s.y})`); } else { if (s.covered >= 4) faults.push(`${who} speaks behind ${s.by}`); if (s.face >= 0 && s.size > 0.08 && s.face < 0.07) faults.push(`${who}'s face is dark (${s.face})`); if (s.size > 0.95) faults.push(`${who}'s head overfills the frame`); if (s.y > 0.86) faults.push(`${who}'s head is cut at the top`); } }
  }
  if (!shot.screen && !people.some((p) => (seen[p.id] as any).inside) && !/insert|wide|choice|establ/i.test(shot.type ?? '')) faults.push('nobody in frame');
  return { shot: shot.id, t: +(c.t - tl.shotStart[si]).toFixed(2), type: shot.type, line: line?.text, speaker: who ?? line?.speaker, faults, m };
}
/** The crowd near the lens a second apart: those who were walking and did not move. */
(window as any).__cineCrowd = () => { const T = (window as any).__T74, e = T.ui.cinema.cam?.position, out: Record<string, number[]> = {}; if (!e || !T.sim) return out; for (const p of T.sim.peds ?? []) if (Math.hypot(p.x - e.x, p.z - e.z) < 45) out[p.id] = [p.x, p.z, Math.hypot(p.vx ?? 0, p.vz ?? 0)]; return out; };
/** The speaker's mouth over the last moments of play: how far its shapes travel (characters' faceWeights). null: a head that can't move yet. */
(window as any).__cineMouth = () => { const T = (window as any).__T74, c = T.ui.cinema, tl = c.tl, l = tl.lines.find((q: any) => q.t0 <= c.t && c.t < q.t1), cast = c.scene.cast ?? {}; if (!l?.speakerId) return undefined;
  const id = tl.actorIds.find((q: string) => q === l.speakerId || cast[q]?.cast === l.speakerId); if (!id) return undefined; const w = c.host.actors.body?.(id)?.faceWeights as Record<string, number> | null | undefined; if (!w) return null;
  return ['jawOpen', 'mouthFunnel', 'mouthPucker', 'mouthLowerDown_L', 'mouthPress_L'].reduce((n, k) => n + (w[k] ?? 0), 0); };
(window as any).__cineCheck = () => measure((window as any).__T74);
