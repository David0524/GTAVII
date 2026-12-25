/**
 * What a strike does to the picture (weather, 2026-12-24); when and where is world/storm.ts.
 *   street   added to the sun or moon light's own colour (cloudShade.ts), so it throws that light's shadows: no new light, no pass
 *   sky      the clouds glow from inside round the strike (HdriSky)
 *   haze     flashes with them, and the drops in it
 *   bolt     one ribbon mesh, drawn only while a ground strike lasts
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { attribute, float, uniform, uv, vec3 } from 'three/tsl';
import { storm } from '../world/storm';
import { additiveLight } from './additive';
import { flashAtSky, flashLight, shelfK, skyK } from './flash';

const COLOR = new THREE.Color(0.78, 0.86, 1);
const RIBS = 260;
export class Lightning {
  readonly object: THREE.Mesh;
  private pos = new Float32Array(RIBS * 4 * 3); private k = new Float32Array(RIBS * 4); private glow = uniform(0); private drawn = 0;
  constructor() {
    const g = new THREE.BufferGeometry(), idx: number[] = [], uvs = new Float32Array(RIBS * 8);
    for (let i = 0; i < RIBS; i++) { const o = i * 4; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); uvs.set([0, 0, 1, 0, 0, 1, 1, 1], i * 8); }
    g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); g.setAttribute('bright', new THREE.BufferAttribute(this.k, 1));
    const m = additiveLight(new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    const across: any = uv().x.sub(0.5).abs().mul(2), core: any = float(1).sub(across).max(0);
    m.colorNode = vec3(COLOR.r, COLOR.g, COLOR.b).mul(this.glow as any).mul(attribute('bright', 'float') as any); m.opacityNode = core.pow(9).add(core.pow(2).mul(0.05));
    this.object = new THREE.Mesh(g, m); this.object.name = 'lightning'; this.object.frustumCulled = false; this.object.visible = false; this.object.renderOrder = 5;
  }
  /** a fresh bolt: a jagged channel from the cloud base to the ground with a few dying branches, as flat ribbons facing the eye */
  private build(eye: THREE.Vector3) {
    const s = storm.strike!; let q = s.seed; const r = () => { q = (Math.imul(q, 1664525) + 1013904223) | 0; return (q >>> 0) / 4294967296; };
    const D = Math.min(s.distance, 4200), sc = D / s.distance, bx = eye.x + Math.cos(s.bearing) * D, bz = eye.z + Math.sin(s.bearing) * D, side = new THREE.Vector2(-Math.sin(s.bearing), Math.cos(s.bearing));
    let n = 0; const wide = Math.max(2.2, D * 0.0075);
    const seg = (a: number[], b: number[], w: number, k: number) => { if (n >= RIBS) return; const o = n * 12, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ox = (-dy / l) * w, oy = (dx / l) * w;
      [[a, -1], [a, 1], [b, -1], [b, 1]].forEach(([p, e], i) => { const P = p as number[], u = P[0] + ox * (e as number); this.pos[o + i * 3] = bx + side.x * u; this.pos[o + i * 3 + 1] = P[1] + oy * (e as number); this.pos[o + i * 3 + 2] = bz + side.y * u; this.k[n * 4 + i] = k; }); n++; };
    const grow = (x: number, y: number, end: number, drift: number, w: number, k: number, depth: number) => {
      const step = 16 * sc * (0.8 + r() * 0.5); let guard = 0;
      while (y > end && guard++ < 120) { const nx = x + (drift + (r() - 0.5) * 2.1) * step, ny = y - step * (0.5 + r() * 0.8); seg([x, y], [nx, ny], w, k); x = nx; y = ny; if (depth < 2 && r() < 0.085) grow(x, y, y - (90 + r() * 230) * sc, (r() - 0.5) * 2.4, w * 0.5, k * 0.35, depth + 1); if (depth) k *= 0.95; }
    };
    grow((r() - 0.5) * 200 * sc, 820 * sc, -5, (r() - 0.5) * 0.35, wide, 1, 0);
    this.k.fill(0, n * 4); this.pos.fill(0, n * 12); const g = this.object.geometry; g.setDrawRange(0, n * 6); g.attributes.position.needsUpdate = true; g.attributes.bright.needsUpdate = true;
  }
  /** per frame, after updateStorm(). `day` 0..1: by day the same strike hardly shows against the sky's own light */
  update(eye: THREE.Vector3, outside: boolean, gentle: boolean) {
    shelfK.value = storm.strength; const f = storm.flash, s = storm.strike; (flashLight.value as THREE.Color).copy(COLOR).multiplyScalar(f * 6); skyK.value = Math.min(0.55, Math.sqrt(f) * 0.55); // (a far one lights its clouds, hardly the street)
    if (s) (flashAtSky.value as THREE.Vector3).set(Math.cos(s.bearing), 0.3, Math.sin(s.bearing)).normalize();
    if (s && s.seed !== this.drawn) { this.drawn = s.seed; if (s.ground) this.build(eye); }
    const near = s ? 1 / (1 + (s.distance / 1000) ** 2) : 1; this.glow.value = s ? 60 * Math.min(1, f / near) : 0;
    this.object.visible = !!s && s.ground && !gentle && outside && s.distance < 6500 && f / near > 0.02;
  }
}
