/** Runs in the game's page (vite serves it): measures the frame a cutscene is showing. Used by tools/ui/cineCheck.ts. */
import * as THREE from 'three/webgpu';

type V = [number, number, number];
interface Sample { shot: string; t: number; type?: string; line?: string; speaker?: string; faults: string[]; m: Record<string, unknown> }
const SCOPE = 2.39;
const ray = new THREE.Raycaster(), a = new THREE.Vector3(), b = new THREE.Vector3(), sph = new THREE.Sphere();

/** Solid things a lens can't see through: not people (they are measured by their joints), glass, vapor or the sky. */
function solids(scene: THREE.Object3D, eye: THREE.Vector3, far: number): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  scene.traverseVisible((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh || m.userData.fx || /^(buildings|plugs|terrain|ground|props|roads?|sidewalk)/.test(m.name || m.parent?.name || '')) return; // the city's meshes are placed by their shaders: the physics ray stands in for them
    const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material & { opacityNode?: unknown }; if (!mat || mat.transparent || mat.side === THREE.BackSide || mat.depthWrite === false) return;
    const pos = m.geometry?.attributes?.position as THREE.BufferAttribute | undefined; if (!pos || pos.normalized || !(pos.array instanceof Float32Array)) return;
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    if (!(m as unknown as THREE.InstancedMesh).isInstancedMesh && m.geometry.boundingSphere) { sph.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld); if (sph.distanceToPoint(eye) > far) return; }
    out.push(m);
  });
  return out;
}
const hit = (list: THREE.Mesh[], from: THREE.Vector3, to: THREE.Vector3, slack: number) => {
  b.copy(to).sub(from); const L = b.length(); ray.set(from, b.divideScalar(L)); ray.near = 0.02; ray.far = Math.max(0.03, L - slack); ray.layers.enableAll();
  for (const m of list) { let h: THREE.Intersection[] = []; try { h = ray.intersectObject(m, false); } catch { continue; } if (h.length) return { d: h[0].distance, name: m.name || m.parent?.name || (Array.isArray(m.material) ? m.material[0] : m.material)?.name || '?' }; }
  return null;
};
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
  const list = solids(T.scene, eye, 60);
  // the picture
  const cv = T.renderer.domElement as HTMLCanvasElement, W = 480, H = Math.round((480 * cv.height) / cv.width), o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, W, H);
  const lum = (x0: number, y0: number, x1: number, y1: number) => { x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1)); if (x1 - x0 < 1 || y1 - y0 < 1) return -1; const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.21 * d[i] + 0.72 * d[i + 1] + 0.07 * d[i + 2]; return s / (d.length / 4) / 255; };
  const top = ((1 - visY) / 2) * H; m.lum = +lum(0, top, W, H - top).toFixed(3); if ((m.lum as number) < 0.02) faults.push('black frame');
  // near things over the lens
  let near = 0; const names: Record<string, number> = {};
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { a.set(-0.8 + i * 0.4, (-0.7 + j * 0.7) * visY, 0.5).unproject(cam).sub(eye).normalize().multiplyScalar(0.75).add(eye); const to = a.clone(), h = hit(list, eye, to, 0), body = people.find((p) => throughBody(eye, to, p)); if (h || body) { near++; const n = body ? body.id : h!.name; names[n] = (names[n] ?? 0) + 1; } }
  m.near = near; if (near >= 5 && !/insert|over|ots|close|choice/i.test(shot.type ?? '')) faults.push(`something at the lens covers ${Math.round((near / 15) * 100)}% (${Object.keys(names).join(', ')})`);
  const wall = (to: THREE.Vector3) => { const L = to.distanceTo(eye), q = to.clone().sub(eye).divideScalar(L), h = c.host.cameraRay?.([eye.x, eye.y, eye.z], [q.x, q.y, q.z], L - 0.35) as number | null; return h !== null && h !== undefined && h > 0 ? h : null; };
  // the people
  const see = (p: { id: string; h: V }) => {
    const n = a.set(p.h[0], p.h[1] + 0.07, p.h[2]).clone(), q = n.clone().project(cam), front = n.clone().sub(eye).dot(cam.getWorldDirection(new THREE.Vector3())) > 0.05;
    const inside = front && Math.abs(q.x) < 0.97 && Math.abs(q.y) < visY * 0.99, d = n.distanceTo(eye), size = 0.24 / (2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * visY);
    let covered = 0, by = ''; if (inside) { const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion); for (const [x, y] of [[0, 0], [-0.06, 0], [0.06, 0], [0, 0.07], [0, -0.07]]) { const to = n.clone().addScaledVector(right, x); to.y += y; const h = hit(list, eye, to, 0.16), body = people.find((r) => r.id !== p.id && throughBody(eye, to, r)); if (h || body) { covered++; by = body ? body.id : h!.name; } } }
    const px = ((q.x + 1) / 2) * W, py = ((1 - q.y) / 2) * H, r = (0.055 / (2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)))) * H, face = inside ? lum(px - r, py - r * 0.6, px + r, py + r * 1.4) : -1;
    if (inside && covered < 4) { const w = wall(n); if (w !== null) { const p1 = n.clone().sub(eye).normalize().multiplyScalar(w).add(eye); if (!people.some((r) => Math.hypot(r.x - p1.x, r.z - p1.z) < 0.45)) m.solid = `${p.id}: something solid ${w.toFixed(1)} m from the lens`; } }
    return { inside, x: +q.x.toFixed(2), y: +(q.y / visY).toFixed(2), size: +size.toFixed(2), covered, by, face: +face.toFixed(3), d: +d.toFixed(1) };
  };
  const seen = Object.fromEntries(people.map((p) => [p.id, see(p)])); m.people = seen;
  const inner = /inner|v\.?o\.?|thought/i.test(line?.emotion ?? '');
  if (line && !inner) {
    if (!who) m.voice = line.speaker; // on the phone, on the radio
    else { const s = seen[who]; if (!s) faults.push(`${who} speaks and is not on the set`); else if (!s.inside) faults.push(`${who} speaks out of frame (x ${s.x}, y ${s.y})`); else { if (s.covered >= 4) faults.push(`${who} speaks behind ${s.by}`); if (s.face >= 0 && s.size > 0.08 && s.face < 0.07) faults.push(`${who}'s face is dark (${s.face})`); if (s.size > 0.95) faults.push(`${who}'s head overfills the frame`); if (s.y > 0.86) faults.push(`${who}'s head is cut at the top`); } }
  }
  if (!people.some((p) => (seen[p.id] as any).inside) && !/insert|wide|choice|establ/i.test(shot.type ?? '')) faults.push('nobody in frame');
  return { shot: shot.id, t: +(c.t - tl.shotStart[si]).toFixed(2), type: shot.type, line: line?.text, speaker: who ?? line?.speaker, faults, m };
}
(window as any).__cineCheck = () => measure((window as any).__T74);
