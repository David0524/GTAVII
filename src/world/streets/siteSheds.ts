/** The sidewalk sheds in the game (sidewalkShed.ts has their shape), Duffy Square's island and the old twin lamps: one mesh a material near by, two plain ones from afar, nothing beyond FAR. */
import * as THREE from 'three/webgpu';
import { heightAt, CURB_HEIGHT } from '../../shared/terrain';
import { Kit, type MatKey } from '../exteriors/kit';
import { plywood } from './plywood';
import { DECK, SHEDS, shedLamps, shedPosts, sidewalkShed } from './sidewalkShed';
import type { Lamp } from '../lampField';
import { duffyIsland } from './duffyIsland';
import { TWIN_LAMPS, twinBulbs, twinLamp, twinPosts } from './twinLamps';
import { SQUARE_LAMPS, squareBulbs, squareLamp, squarePosts } from './squareLamp';

const NEAR = 75, FAR = 420, ground = (x: number, z: number) => heightAt(x, z) + CURB_HEIGHT;
export const shedObstacles = (): { x: number; z: number; r: number }[] => [...SHEDS.flatMap(shedPosts), ...[...twinPosts(), ...squarePosts()].map(({ x, z, r }) => ({ x, z, r }))];
export const shedSolids = (): { x: number; y: number; z: number; r: number; h: number }[] => [...SHEDS.flatMap(shedPosts).map((p) => ({ ...p, y: ground(p.x, p.z), h: DECK })), ...[...twinPosts(), ...squarePosts()].map((p) => ({ ...p, y: ground(p.x, p.z) }))];

/** for the shared lamp list (render/lampLight.ts), as dim warm lamps of the parks' kind; they come on with the first street lamps */
export const shedLampList = (): Lamp[] => [...SHEDS.flatMap(shedLamps), ...twinBulbs()].map((l) => ({ x: l.x, y: ground(l.x, l.z) + l.up, z: l.z, ax: 1, az: 0, kind: 2 as Lamp['kind'], jitter: 0.05 })).concat(squareBulbs().map((l, i) => ({ x: l.x, y: ground(l.x, l.z) + l.up, z: l.z, ax: l.ax, az: l.az, kind: 0 as const, jitter: 0.1 + i * 0.17 })));

export class SiteSheds {
  readonly root = new THREE.Group();
  private wood: THREE.Material | null = null;
  private readonly all: { near: THREE.Group; far: THREE.Group; line: [number, number][] }[] = [];
  constructor(private readonly material: (key: MatKey) => Promise<THREE.Material>, private readonly low: boolean) { this.root.name = 'siteSheds'; }
  async load() {
    /** Duffy Square's island goes the same way: one model, seen from afar only */
    const pieces: { id: string; line: [number, number][]; build(k: Kit, g: (x: number, z: number) => number, near: boolean): void }[] = [...SHEDS.map((q) => ({ id: q.id, line: q.line, build: (k: Kit, g: (x: number, z: number) => number, near: boolean) => sidewalkShed(k, q, g, near) })), { id: 'duffy', line: [[-628, -1885], [-630, -1944]], build: (k, g) => duffyIsland(k, g) }, ...SQUARE_LAMPS.map((q) => ({ id: `square_${q.id}`, line: [[q.x, q.z], [q.x, q.z + 0.1]] as [number, number][], build: (k: Kit, g: (x: number, z: number) => number, near: boolean) => squareLamp(k, q, g, near) })), ...TWIN_LAMPS.map((q) => ({ id: `twin_${q.id}`, line: [[q.x, q.z], [q.x, q.z + 0.1]] as [number, number][], build: (k: Kit, g: (x: number, z: number) => number, near: boolean) => twinLamp(k, q, g, near) }))];
    for (const shed of pieces) {
      const y0 = ground(...shed.line[0]), step = async (near: boolean) => {
        const k = new Kit(), g = new THREE.Group(); shed.build(k, (x, z) => ground(x, z) - y0, near); g.position.y = y0; g.visible = false; g.name = `shed.${shed.id}.${near ? 'near' : 'far'}`;
        for (const [key, a] of Object.entries(k.finish()) as [MatKey, NonNullable<ReturnType<Kit['finish']>[MatKey]>][]) {
          const b = new THREE.BufferGeometry(); for (const [n, d, size] of [['position', a.position, 3], ['normal', a.normal, 3], ['uv', a.uv, 2], ['color', a.color, 3]] as const) b.setAttribute(n, new THREE.BufferAttribute(d, size)); b.setIndex(new THREE.BufferAttribute(a.index, 1)); b.computeBoundingSphere();
          const m = new THREE.Mesh(b, key === 'woodpaint' ? (this.wood ??= plywood()) : await this.material(key)); m.receiveShadow = true; m.castShadow = key === 'paint' || key === 'woodpaint'; m.name = `${g.name}.${key}`; g.add(m);
        }
        this.root.add(g); return g;
      };
      this.all.push({ near: await step(!this.low), far: await step(false), line: shed.line });
    }
  }
  update(cam: THREE.Vector3) {
    for (const s of this.all) {
      let d = Infinity; for (let i = 1; i < s.line.length; i++) { const [ax, az] = s.line[i - 1], [bx, bz] = s.line[i], ux = bx - ax, uz = bz - az, t = Math.min(1, Math.max(0, ((cam.x - ax) * ux + (cam.z - az) * uz) / (ux * ux + uz * uz))); d = Math.min(d, Math.hypot(cam.x - ax - ux * t, cam.z - az - uz * t)); }
      s.near.visible = d < NEAR; s.far.visible = d >= NEAR && d < FAR;
    }
  }
  /** one of each mesh's geometry and material, for the programs' warm pass */
  get meshes(): THREE.Mesh[] { return this.all.flatMap((s) => [...s.near.children, ...s.far.children] as THREE.Mesh[]); }
}
