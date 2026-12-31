/**
 * Traffic and pedestrian signals driven by the sim (wiring step 5, sim request 9). They replace the
 * OSM-placed poles in StreetFurniture, whose lenses ran on a clock the cars didn't obey. Every lit head
 * here is one the sim's cars and pedestrians obey.
 *
 *  - vehicle heads: dark-olive steel pole, a yellow three-lens head (red over amber over green) facing the
 *    approach. One-way avenues also get the far-left head (altX/altZ), as in 1974.
 *  - pedestrian heads: a two-panel box at the crosswalk end (DONT WALK orange over WALK white), with the
 *    flashing DONT WALK clearance phase.
 * The poles with their housings are streets/poleKit models, one mesh per kind and distance step (streets/poleSet); all
 * lenses of a kind are one more InstancedMesh each. Each lens reads its head's state from a per-instance attribute that is
 * re-uploaded only when some state changed.
 */
import * as THREE from 'three/webgpu';
import { attribute, vec3, float, select, mix, fract, texture, uv } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import type { SignalHead } from '../sim';
import { ARM_OUT, ARM_UP, buildPedSignal, buildSignalArm, buildVehicleSignal, darkHeads, LENS_R, LENS_Y, LENS_Z, PANEL_H, PANEL_W, PANEL_Y, PANEL_Z } from './streets/poleKit';
import { PoleSet, poleMatrices } from './streets/poleSet';
import { pedWordMask } from './streets/pedWords';

export const signalUniforms = { time: frameUniform(0) };
import { frameUniform } from '../render/frameUniform';
import { lampUniforms } from '../render/lampLight';

type FNode = THREE.Node<'float'>;
/** the same value on every vertex */
const fill = (g: THREE.BufferGeometry, name: string, v: number[]) => { const n = g.attributes.position.count, a = new Float32Array(n * v.length); for (let i = 0; i < n; i++) a.set(v, i * v.length); g.setAttribute(name, new THREE.BufferAttribute(a, v.length)); return g; };
interface Mount { head: number; x: number; z: number; yaw: number }

export class SignalHeads {
  readonly root = new THREE.Group();
  private state!: THREE.InstancedBufferAttribute; // per vehicle-mount state
  private pedState!: THREE.InstancedBufferAttribute;
  private arms: (Mount & { side: 1 | -1 })[] = [];
  private veh: Mount[] = []; private ped: Mount[] = [];
  private last = new Uint8Array(0);
  private poles: PoleSet[] = [];

  constructor(heads: readonly SignalHead[]) {
    this.root.name = 'signalHeads';
    for (const h of heads) {
      const list = h.kind === 'vehicle' ? this.veh : this.ped;
      list.push({ head: h.index, x: h.x, z: h.z, yaw: h.faceYaw });
      // at Fifth, Broadway and 23rd a second head hangs over the road on a long arm, on the side its own lanes lie
      if (h.kind === 'vehicle' && h.stopX !== undefined && h.stopZ !== undefined && darkHeads(h.x, h.z)) { const across = (h.stopX - h.x) * Math.cos(h.faceYaw) - (h.stopZ - h.z) * Math.sin(h.faceYaw); if (Math.abs(across) > 3.6) this.arms.push({ head: h.index, x: h.x, z: h.z, yaw: h.faceYaw, side: across > 0 ? 1 : -1 }); }
      if (h.kind === 'vehicle' && h.altX !== undefined && h.altZ !== undefined) list.push({ head: h.index, x: h.altX, z: h.altZ, yaw: h.faceYaw });
    }
    this.state = new THREE.InstancedBufferAttribute(new Float32Array(this.veh.length + this.arms.length), 1);
    this.pedState = new THREE.InstancedBufferAttribute(new Float32Array(this.ped.length), 1);
    this.build();
  }

  private place(name: string, geo: THREE.BufferGeometry, mat: THREE.Material, matrices: Float32Array) {
    const mesh = new THREE.InstancedMesh(geo, mat, matrices.length / 16); mesh.name = name;
    (mesh.instanceMatrix.array as Float32Array).set(matrices); mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
    this.root.add(mesh);
  }
  private mounts(list: Mount[]) { return poleMatrices(list.map((s) => ({ x: s.x, y: heightAt(s.x, s.z) + CURB_HEIGHT, z: s.z, yaw: s.yaw }))); }

  private build() {
    const state = float(attribute('sigState', 'float')) as FNode;
    // states are whole numbers, but an interpolated 6 can arrive as 5.9999995: a plain equal() left specks in lit panels
    const is = (k: FNode) => select(state.sub(k).abs().lessThan(0.5), float(1), float(0));
    // vehicle: lenses on the -z face (faces the approach); each disc knows the state that lights it
    if (this.veh.length) {
      for (const side of [1, -1] as const) { const some = this.arms.filter((a) => a.side === side); if (!some.length) continue; const set = new PoleSet(`signalArms:${side}`, buildSignalArm(side), this.mounts(some), 450); this.poles.push(set); this.root.add(set.root); }
      const over = this.mounts(this.arms), M = new Float32Array(this.veh.length * 16 + over.length); M.set(this.mounts(this.veh)); this.arms.forEach((a, i) => { const o = i * 16; over[o + 12] += over[o] * a.side * ARM_OUT; over[o + 13] += ARM_UP; over[o + 14] += over[o + 2] * a.side * ARM_OUT; }); M.set(over, this.veh.length * 16);
      for (const dark of [false, true]) { const some = this.veh.filter((s) => darkHeads(s.x, s.z) === dark); if (!some.length) continue; const set = new PoleSet(dark ? 'signalPoles:olive' : 'signalPoles', buildVehicleSignal(dark), this.mounts(some), 450); this.poles.push(set); this.root.add(set.root); }
      const discs = ([[1, 0.12, 0.05], [1, 0.6, 0.05], [0.25, 1, 0.55]]).map((c, k) => fill(fill(new THREE.CircleGeometry(LENS_R, 16).rotateY(Math.PI).translate(0, LENS_Y[k], LENS_Z), 'lensColor', c), 'lensState', [k + 1]));
      const geo = mergeGeometries(discs); geo.deleteAttribute('uv'); geo.setAttribute('sigState', this.state);
      const lit = is(attribute('lensState', 'float'));
      const mat = new THREE.MeshBasicNodeMaterial(); mat.colorNode = vec3(attribute('lensColor', 'vec3')).mul(lit.mul(mix(float(0.95), float(2.6), lampUniforms.on)).add(0.06));
      this.place('signalLens', geo, mat, M);
    }
    // pedestrian: a two-panel box at 2.65 m, the words cut in black panels
    if (this.ped.length) {
      const M = this.mounts(this.ped), set = new PoleSet('pedPoles', buildPedSignal(), M, 300); this.poles.push(set); this.root.add(set.root);
      const panels = ([[1, 0.42, 0.08], [0.85, 0.9, 0.95]]).map((c, k) => {
        const g = fill(fill(new THREE.PlaneGeometry(PANEL_W, PANEL_H).rotateY(Math.PI).translate(0, PANEL_Y[k], PANEL_Z), 'lensColor', c), 'lensState', [k]);
        const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) / 2 + (k === 0 ? 0.5 : 0)); // DONT WALK is the mask's upper half
        return g;
      });
      const geo = mergeGeometries(panels); geo.setAttribute('sigState', this.pedState);
      const { data, width, height } = pedWordMask(), tex = new THREE.DataTexture(data, width, height, THREE.RedFormat, THREE.UnsignedByteType); tex.name = 'signals:pedWords';
      tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 4; tex.needsUpdate = true;
      const blink = fract(signalUniforms.time.mul(1.0)).lessThan(0.5);
      // 4 DONT WALK steady, 5 DONT WALK flashing (clearance), 6 WALK
      const dont = is(float(4)).max(is(float(5)).mul(select(blink, float(1), float(0))));
      const lit = select(float(attribute('lensState', 'float')).lessThan(0.5), dont, is(float(6)));
      const mat = new THREE.MeshBasicNodeMaterial(); mat.colorNode = vec3(attribute('lensColor', 'vec3')).mul(texture(tex, uv()).r.mul(lit.mul(2.2).add(0.06)).add(0.012));
      this.place('pedPanel', geo, mat, M);
    }
  }

  /** states: Simulation.signalStates() (one byte per head). `cam`: the poles' distance steps follow it. */
  update(dt: number, states: Uint8Array, cam?: THREE.Vector3) {
    signalUniforms.time.value += dt;
    if (cam) for (const p of this.poles) p.update(cam, dt);
    if (states.length === this.last.length) {
      let same = true; for (let i = 0; i < states.length; i++) if (states[i] !== this.last[i]) { same = false; break; }
      if (same) return;
    }
    this.last = Uint8Array.from(states);
    const a = this.state.array as Float32Array, b = this.pedState.array as Float32Array;
    this.veh.forEach((v, i) => { a[i] = states[v.head] ?? 0; });
    this.arms.forEach((v, i) => { a[this.veh.length + i] = states[v.head] ?? 0; });
    this.ped.forEach((v, i) => { b[i] = states[v.head] ?? 0; });
    this.state.needsUpdate = true; this.pedState.needsUpdate = true;
  }

  /** Pole footprints for the sim's pedestrians to step around. */
  obstacles(): { x: number; z: number; r: number }[] {
    return [...this.veh, ...this.ped].map((s) => ({ x: s.x, z: s.z, r: 0.15 }));
  }
}
