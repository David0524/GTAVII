/**
 * The rooms seen through a modelled front's clear glass while the real ones are not there: a unit streams in within 30 m of its
 * door, the glass turns clear from 45 to 32 m of the camera, and a player on wheels outruns the loading. In between one looked
 * through the house to the street behind it (exteriors Herald, the McAlpin's shops, 25 Dec). Behind each such front stands one flat
 * panel with the mapped shop room of its trade (windowRooms.ts); the live room takes its place. One mesh for the whole map, one draw:
 * two triangles a unit. The generated fronts have engine's plugs for this and are not in it.
 */
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, clamp, cross, dot, float, mix, normalWorldGeometry, normalize, positionWorld, smoothstep, step, uv, vec3, max, min, toneMappingExposure } from 'three/tsl';
import { facadeUniforms } from '../../render/FacadeMaterial';
import { streetLightUniforms } from '../../world/StreetLights';
import { powerAt } from '../../world/PowerGrid';
import { SHOP_KIND_ID, shopRoomNode } from '../windowRooms';
import { SLICE, STORY_BAY_UNITS, sliceUnit, unitSpan, type SliceFace } from '../slice';
import type { UnitRec } from '../indexFormat';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
/** how far behind the front's line the panel stands (their glass is 0.35 m back; deeper: a hotel's own entrance, which opens in a front that is not in SLICE) and how high it goes */
const BACK = 0.43, DEEP = new Map([['interior.mcalpin_lobby', 0.7]]), TOP = 4.6, SILL = 0.55;
const lobby = (k: string) => /lobby|hall|station|concourse|ballroom|bank|hotel|theater|garden|penn_|grand_central/.test(k);
const kindId = (u: UnitRec) => { const k = (u as { hero?: string }).hero ?? u.kind; return SHOP_KIND_ID[k] ?? (/lunch|coffee|automat|counter|oyster/.test(k) ? SHOP_KIND_ID.coffee_shop : lobby(k) ? SHOP_KIND_ID.office_lobby : 0); };
const minutes = (h: string) => { const [a, b] = h.split(':'); return +a * 60 + +b; };

export interface FarQuad { id: string; /** the end on the left seen from the street, and the other */ a: [number, number]; b: [number, number]; /** out to the street */ n: [number, number]; y: number; kind: number; seed: number; hours: [number, number] }

/** One panel a front for every unit behind a modelled front (and for the side windows of a corner room). */
export function farQuads(units: Iterable<UnitRec>): FarQuad[] {
  const out: FarQuad[] = [];
  for (const u of units) {
    const s = sliceUnit(u); if (!s && !STORY_BAY_UNITS.has(u.id) && !DEEP.has(u.id)) continue;
    const hours: [number, number] = u.hours ? [minutes(u.hours[0]), minutes(u.hours[1])] : [0, 1440], back = DEEP.get(u.id) ?? BACK, base = { id: u.id, y: u.y, kind: kindId(u), seed: ((u.seed * 0.61803) % 1 + 1) % 1, hours };
    const put = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number) => { // left to right as the street sees it: t = up x n
      const right = (x1 - x0) * nz - (z1 - z0) * nx > 0, p: [number, number] = [x0 - nx * back, z0 - nz * back], q: [number, number] = [x1 - nx * back, z1 - nz * back];
      out.push({ ...base, a: right ? p : q, b: right ? q : p, n: [nx, nz] }); };
    put(u.ox, u.oz, u.ox + u.ux * u.w, u.oz + u.uz * u.w, -u.nx, -u.nz);
    for (const e of s?.def.sees ?? []) { const f: SliceFace | undefined = SLICE[s!.hero].faces[e.face]; if (!f) continue;
      const [s0, s1] = unitSpan(f, e), L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), tx = (f.b[0] - f.a[0]) / L, tz = (f.b[1] - f.a[1]) / L, cx = u.ox + u.ux * u.w / 2 + u.nx * u.d / 2, cz = u.oz + u.uz * u.w / 2 + u.nz * u.d / 2;
      const side = (cx - f.a[0]) * -tz + (cz - f.a[1]) * tx > 0 ? -1 : 1; // away from the room
      put(f.a[0] + tx * s0, f.a[1] + tz * s0, f.a[0] + tx * s1, f.a[1] + tz * s1, -tz * side, tx * side); }
  }
  return out;
}

function material(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial(), dat: N = attribute<'vec4'>('room', 'vec4'), hrs: N = attribute<'vec2'>('hours', 'vec2');
  const n: N = normalize(normalWorldGeometry), t: N = cross(vec3(0, 1, 0), n), V: N = normalize(positionWorld.sub(cameraPosition));
  const lights: N = streetLightUniforms.lightsOn, now: N = facadeUniforms.minutes, power: N = powerAt();
  const day: N = mix(min(float(1), float(1.4).div(max(toneMappingExposure as N, 0.01))), float(1), lights); // (as exteriors' own shop glass)
  // open: between the hours, or past midnight for a bar's; a shut shop keeps its window lights at a third
  const late: N = step(hrs.y, hrs.x), open: N = mix(step(hrs.x, now).mul(step(now, hrs.y)), clamp(step(hrs.x, now).add(step(now, hrs.y)), 0, 1), late);
  const lit: N = open.mul(0.7).add(0.3).mul(power).mul(mix(day.mul(0.7), float(1), lights));
  const room: N = shopRoomNode({ px: uv().x, py: uv().y, view: normalize(vec3(dot(V, t), V.y, max(dot(V, n).negate(), 1e-3))), halfW: dat.x, seed: dat.y, kind: dat.z, sill: float(0), top: float(2.6), lit, daylight: float(1).sub(lights).mul(day), glass: float(0) });
  const lum: N = dot(room, vec3(0.3, 0.59, 0.11));
  m.colorNode = room.mul(mix(float(1), mix(float(1.6), float(1), smoothstep(0.7, 2.2, lum)), lights));
  m.name = 'far_rooms';
  return m;
}

export class FarRooms {
  readonly mesh: THREE.Mesh;
  private at = new Map<string, number[]>(); private full: Float32Array;
  constructor(quads: FarQuad[]) {
    const n = quads.length, pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), uvs = new Float32Array(n * 8), room = new Float32Array(n * 16), hours = new Float32Array(n * 8), ix = new Uint32Array(n * 6);
    quads.forEach((q, i) => {
      const hw = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) / 2;
      for (let k = 0; k < 4; k++) { const e = k === 1 || k === 2 ? q.b : q.a, y = k > 1 ? TOP : 0, v = i * 4 + k;
        pos.set([e[0], q.y + y, e[1]], v * 3); nor.set([q.n[0], 0, q.n[1]], v * 3); uvs.set([k === 1 || k === 2 ? hw : -hw, y - SILL], v * 2); room.set([hw, q.seed, q.kind, 0], v * 4); hours.set(q.hours, v * 2); }
      ix.set([0, 1, 2, 0, 2, 3].map((k) => i * 4 + k), i * 6);
      (this.at.get(q.id) ?? this.at.set(q.id, []).get(q.id)!).push(i);
    });
    const g = new THREE.BufferGeometry(); this.full = pos.slice();
    for (const [name, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uvs, 2], ['room', room, 4], ['hours', hours, 2]] as const) g.setAttribute(name, new THREE.BufferAttribute(a, s));
    g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere();
    this.mesh = new THREE.Mesh(g, material()); this.mesh.name = 'far_rooms'; this.mesh.castShadow = this.mesh.receiveShadow = false; this.mesh.matrixAutoUpdate = false;
  }
  /** the real room of a unit came (its panel folds to nothing) or went */
  live(id: string, on: boolean) {
    const p = this.mesh.geometry.getAttribute('position') as THREE.BufferAttribute, P = p.array as Float32Array, list = this.at.get(id); if (!list) return;
    for (const i of list) for (let k = 0; k < 4; k++) for (let c = 0; c < 3; c++) P[(i * 4 + k) * 3 + c] = this.full[(i * 4 + (on ? 0 : k)) * 3 + c];
    p.needsUpdate = true;
  }
}
