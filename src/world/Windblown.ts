/**
 * What the wind moves (weather, 2026-12-24): sheets of newspaper tumbling along the streets round the player, and American flags on angled poles over
 * some avenue fronts (1974: fifty stars). Two instanced draws; the papers move on the CPU, the flags in their vertex shader.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Fn, attribute, float, fract, instanceIndex, mix, mx_noise_float, positionGeometry, sin, smoothstep, step, texture, uniform, uv, vec3 } from 'three/tsl';
import { heightAt } from '../shared/terrain';
import { applyLampLight } from '../render/lampLight';
import type { PlannedSign } from './storefrontText';
import { gustAt, stepPaper, type Paper } from './gusts';

const REACH = 48, FLAG_REACH = 170, FLAGS = 28, POLE = 2.6, FLY = 1.52, HOIST = 0.91, UPV = new THREE.Vector3(0, 1, 0);
interface Street { p: number[]; w: number }

function usFlag(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 380; c.height = 200; const g = c.getContext('2d')!, sh = 200 / 13;
  for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#e9e4d8' : '#a3202e'; g.fillRect(0, i * sh, 380, sh + 1); }
  g.fillStyle = '#26305c'; g.fillRect(0, 0, 152, sh * 7); g.fillStyle = '#e9e4d8';
  for (let r = 0; r < 9; r++) for (let k = 0; k < (r % 2 ? 5 : 6); k++) { const x = (r % 2 ? 25.3 : 12.7) + k * 25.3, y = (r + 1) * (sh * 7) / 10; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, R = i % 2 ? 1.9 : 4.7; g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.name = 'flag'; return t;
}

export class Windblown {
  readonly object = new THREE.Group();
  readonly papers: Paper[] = [];
  private still: number[] = []; // frames each has lain
  private paperMesh: THREE.InstancedMesh; private flagMesh: THREE.Mesh; private iPos = new THREE.InstancedBufferAttribute(new Float32Array(FLAGS * 3), 3); private iOut = new THREE.InstancedBufferAttribute(new Float32Array(FLAGS * 2), 2); private poles: THREE.InstancedMesh; private t = 0; private flagT = 0; private segs: number[] = [];
  private lift = uniform(0); private time = uniform(0); private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private at = new THREE.Vector3(); private one = new THREE.Vector3(1, 1, 1);
  constructor(streets: readonly Street[], count: number, private signs: () => readonly PlannedSign[]) {
    for (const s of streets) if (s.w >= 7) for (let i = 0; i + 3 < s.p.length; i += 2) if (Math.hypot(s.p[i + 2] - s.p[i], s.p[i + 3] - s.p[i + 1]) > 20) this.segs.push(s.p[i], s.p[i + 1], s.p[i + 2], s.p[i + 3], s.w);
    // a half sheet, curled along its length
    const pg = new THREE.PlaneGeometry(0.29, 0.23, 5, 3).rotateX(-Math.PI / 2), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i) / 0.145, z = pp.getZ(i) / 0.115; pp.setY(i, 0.012 + 0.05 * x * x * (0.6 + 0.4 * z)); } pg.computeVertexNormals();
    const pm = new THREE.MeshStandardNodeMaterial({ roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
    const ink: any = Fn(() => { // columns of grey type, a headline, a picture; no words
      const u: any = uv(), seed: any = float(instanceIndex as any).mul(0.37), col: any = fract(u.x.mul(4)), text: any = smoothstep(0.08, 0.14, col).mul(smoothstep(0.96, 0.9, col)).mul(step(0.45, fract(u.y.mul(34)))).mul(step(0.2, fract(sin(u.y.mul(34).floor().mul(12.9).add(u.x.mul(4).floor().mul(7.3)).add(seed)).mul(437.5))));
      const head: any = step(0.8, u.y).mul(step(0.35, fract(u.x.mul(9).add(seed)))).mul(step(u.y, 0.93)), pic: any = step(0.5, u.x).mul(step(u.x, 0.98)).mul(step(0.42, u.y)).mul(step(u.y, 0.74));
      return mix(vec3(0.34, 0.315, 0.26), vec3(0.09, 0.09, 0.09), text.mul(0.42).mul(pic.oneMinus()).mul(step(u.y, 0.78)).add(head.mul(0.75)).add(pic.mul((mx_noise_float as any)(vec3(u.mul(9), seed)).mul(0.4).add(0.45))).clamp(0, 1));
    })();
    pm.colorNode = ink; applyLampLight(pm, ink);
    this.paperMesh = new THREE.InstancedMesh(pg, pm, count); this.paperMesh.name = 'wind:papers'; this.paperMesh.frustumCulled = false; this.paperMesh.receiveShadow = true; this.paperMesh.count = 0;
    for (let i = 0; i < count; i++) this.still.push(0), this.papers.push({ x: 1e6, y: 0, z: 1e6, dx: 1, dz: 0, v: 0, vy: 0, side: 0, roll: 0, yaw: 0, seed: (i * 0.618) % 1 });

    // flag space: x out from the wall, y up, z along the wall. The hoist runs down the outer end of a pole at 45 degrees
    // (its own instance attributes: a positionNode replaces the place three's InstancedMesh gives a vertex)
    const plane = new THREE.PlaneGeometry(1, 1, 18, 8).translate(0.5, -0.5, 0), fg = new THREE.InstancedBufferGeometry(); fg.index = plane.index; for (const k of ['position', 'normal', 'uv']) fg.setAttribute(k, plane.attributes[k]);
    fg.setAttribute('iPos', this.iPos); fg.setAttribute('iOut', this.iOut); fg.instanceCount = 0; const fm = new THREE.MeshStandardNodeMaterial({ roughness: 0.85, metalness: 0, side: THREE.DoubleSide, flatShading: true });
    const tex = usFlag(), cloth: any = (texture as any)(tex, uv()).rgb.mul(0.8); fm.colorNode = cloth; applyLampLight(fm, cloth);
    fm.positionNode = Fn(() => {
      const p: any = positionGeometry, at: any = attribute('iPos', 'vec3'), out: any = attribute('iOut', 'vec2'), u: any = p.x, v: any = p.y.negate(), phase: any = float(instanceIndex as any).mul(1.7), L: any = this.lift, t: any = this.time;
      const dir = 0.7071, hoist: any = vec3(float(POLE - 0.05).sub(v.mul(HOIST)).mul(dir), float(POLE - 0.05).sub(v.mul(HOIST)).mul(dir), 0);
      // limp it hangs in folds off the pole; a gust lifts it along the wall
      const air: any = L.mul(sin(t.mul(0.7).add(phase)).mul(0.18).add(0.9)).clamp(0, 1).toVar(), run: any = u.mul(FLY), a: any = mix(float(1.42), float(0.12), air);
      const w: any = sin(u.mul(7.5).sub(t.mul(mix(float(1.2), float(8), air))).add(phase).add(v.mul(1.3))).mul(u).mul(mix(float(0.035), float(0.13), air)), fold: any = sin(v.mul(9).add(phase).add(u.mul(3))).mul(0.07).mul(air.oneMinus()).mul(smoothstep(0, 0.4, u));
      const q: any = hoist.add(vec3(w.add(fold), a.sin().mul(run).negate().add(w.mul(0.3)), a.cos().mul(run).add(fold))).toVar();
      return at.add(vec3(out.x.mul(q.x).sub(out.y.mul(q.z)), q.y, out.y.mul(q.x).add(out.x.mul(q.z))));
    })();
    this.flagMesh = new THREE.Mesh(fg, fm); this.flagMesh.name = 'wind:flags'; this.flagMesh.frustumCulled = false; 
    const pole = mergeGeometries([new THREE.CylinderGeometry(0.02, 0.028, POLE, 8).translate(0, POLE / 2, 0), new THREE.SphereGeometry(0.05, 8, 6).translate(0, POLE, 0), new THREE.CylinderGeometry(0.07, 0.07, 0.12, 8)])!.rotateZ(-Math.PI / 4);
    const sm = new THREE.MeshStandardNodeMaterial({ color: 0x8a7a55, roughness: 0.45, metalness: 0.5 }); applyLampLight(sm, vec3(0.25, 0.2, 0.11));
    this.poles = new THREE.InstancedMesh(pole, sm, FLAGS); this.poles.name = 'wind:poles'; this.poles.frustumCulled = false; this.poles.count = 0;
    this.object.add(this.paperMesh, this.flagMesh, this.poles); this.object.name = 'windblown';
  }
  private place(p: Paper, eye: THREE.Vector3, r: () => number, anywhere: boolean) {
    const S = this.segs; for (let tries = 0; tries < 30; tries++) {
      const k = Math.floor(r() * (S.length / 5)) * 5, L = Math.hypot(S[k + 2] - S[k], S[k + 3] - S[k + 1]), dx = (S[k + 2] - S[k]) / L, dz = (S[k + 3] - S[k + 1]) / L;
      const s0 = (eye.x - S[k]) * dx + (eye.z - S[k + 1]) * dz, off = Math.abs(-(eye.x - S[k]) * dz + (eye.z - S[k + 1]) * dx); if (off > REACH || s0 < -REACH || s0 > L + REACH) continue;
      const s = Math.max(0, Math.min(L, s0 + (r() * 2 - 1) * REACH)), gutter = r() < 0.7, /* most lie where the wind leaves them, along the kerb */ side = gutter ? (r() < 0.5 ? -1 : 1) * (S[k + 4] * 0.5 - 0.15 - 0.9 * r() * r()) : (r() * 2 - 1) * (S[k + 4] * 0.5 + 2.2), x = S[k] + dx * s - dz * side, z = S[k + 1] + dz * s + dx * side, d = Math.hypot(x - eye.x, z - eye.z); if (d > REACH || (!anywhere && d < REACH * 0.55)) continue;
      Object.assign(p, { x, z, y: heightAt(x, z) + 0.02, dx, dz, v: 0, vy: 0, side, roll: 0, yaw: r() * 6.28 }); return;
    }
    p.x = 1e6;
  }
  /** the segments near the eye are few: look them up through a short list, renewed now and then */
  update(dt: number, eye: THREE.Vector3, wind: THREE.Vector2, strength: number, wet: number, outside: boolean) {
    this.object.visible = outside; if (!outside) return; const first = this.t === 0; this.t += dt; this.time.value = this.t % 3600; dt = Math.min(dt, 0.05);
    const all = this.segs; if ((this.flagT -= dt) <= 0) { this.flagT = 1.5; this.near = []; for (let k = 0; k < all.length; k += 5) { const L = Math.hypot(all[k + 2] - all[k], all[k + 3] - all[k + 1]) || 1, dx = (all[k + 2] - all[k]) / L, dz = (all[k + 3] - all[k + 1]) / L, s = (eye.x - all[k]) * dx + (eye.z - all[k + 1]) * dz, o = Math.abs(-(eye.x - all[k]) * dz + (eye.z - all[k + 1]) * dx); if (o < REACH && s > -REACH && s < L + REACH) this.near.push(all[k], all[k + 1], all[k + 2], all[k + 3], all[k + 4]); } this.layFlags(eye); }
    this.segs = this.near; const r = Math.random; let moved = first;
    if (this.near.length) for (let i = 0; i < this.papers.length; i++) { const p = this.papers[i];
      if (Math.hypot(p.x - eye.x, p.z - eye.z) > REACH * 1.15) { this.place(p, eye, r, first || p.x > 9e5); this.still[i] = 0; }
      if (p.x > 9e5) { if (this.still[i] < 9) { this.still[i] = 9; this.paperMesh.setMatrixAt(i, this.m.makeScale(0, 0, 0)); moved = true; } continue; }
      const gust = gustAt(this.t, p.x, p.z, strength); if (this.still[i] > 20 && gust < 0.42 + 0.35 * p.seed + wet * 3) continue; // a sheet that lies costs a gust's sine and a compare
      const g = heightAt(p.x, p.z) + 0.02; stepPaper(p, dt, gust, wet, g, { x: wind.x, z: wind.y }); this.still[i] = Math.abs(p.v) < 0.02 && p.y - g < 0.02 ? this.still[i] + 1 : 0; moved = true;
      this.e.set(0, p.yaw, p.roll, 'YXZ'); this.paperMesh.setMatrixAt(i, this.m.compose(this.at.set(p.x, p.y + Math.abs(Math.sin(p.roll)) * 0.16, p.z), this.q.setFromEuler(this.e), this.one));
    }
    this.segs = all; this.paperMesh.count = this.near.length ? this.papers.length : 0; if (moved) this.paperMesh.instanceMatrix.needsUpdate = true;
    const g = this.gust = gustAt(this.t, eye.x, eye.z, strength); this.lift.value += (Math.min(1, g * (1 - wet * 0.45)) - this.lift.value) * Math.min(1, dt * 1.4);
  }
  /** the gust at the eye now, 0..1.6 (the sound of the wind follows it) */
  gust = 0;
  private near: number[] = [];
  private layFlags(eye: THREE.Vector3) {
    let n = 0; const X = new THREE.Vector3(), Z = new THREE.Vector3();
    for (const s of this.signs()) {
      if (n >= FLAGS) break; if (Math.abs(s.x - eye.x) > FLAG_REACH || Math.abs(s.z - eye.z) > FLAG_REACH) continue;
      const h = Math.abs(Math.sin(s.x * 12.9898 + s.z * 78.233) * 43758.5453) % 1, avenue = Math.abs(s.ox) > 0.8; if (h > (avenue ? 0.09 : 0.03)) continue;
      X.set(s.ox, 0, s.oz).normalize(); Z.crossVectors(X, UPV); this.m.makeBasis(X, UPV, Z).setPosition(s.x + s.ox * 0.02, s.y + 1.9 + (h * 100 % 1) * 0.6, s.z + s.oz * 0.02);
      this.iPos.setXYZ(n, this.m.elements[12], this.m.elements[13], this.m.elements[14]); this.iOut.setXY(n, X.x, X.z); this.poles.setMatrixAt(n++, this.m);
    }
    (this.flagMesh.geometry as THREE.InstancedBufferGeometry).instanceCount = this.poles.count = n; this.flagMesh.visible = n > 0; this.iPos.needsUpdate = this.iOut.needsUpdate = this.poles.instanceMatrix.needsUpdate = true;
  }
}
