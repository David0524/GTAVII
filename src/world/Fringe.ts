import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { REGION_RECTS, inModelled } from '../shared/geo';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { facadeUniforms } from '../render/FacadeMaterial';
import { towerMaterial, WALLS } from './Skyline';
import { inNorth, NORTH } from './streets/northGround';

/**
 * The city past the map's edge. The modelled streets stop at REGION_RECTS; from there the avenues and side streets go on for five blocks between
 * street walls of 4 to 12 floors, with sidewalks, parked cars and lamps, until the haze takes them. Nobody gets there (the playable edge is 200 m
 * inside), so nothing here is solid, casts a shadow or streams: four edges, up to four draws each, and an edge is drawn only within REACH of the eye.
 * One tool for every edge; the avenues and streets are the real grid's.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const REACH = 750;
/** avenues: x, half the way from its middle to the building line, how far north and south it runs here */
const AVENUES: { x: number; half: number }[] = [{ x: -1980, half: 16 }, { x: -1704, half: 15 }, { x: -1431, half: 14 }, { x: -1156, half: 15 }, { x: -881, half: 15 }, { x: -607, half: 15 }, { x: -334, half: 15 }, { x: -23, half: 13.5 }, { x: 131, half: 12.5 }, { x: 292, half: 21 }, { x: 445, half: 12.5 }, { x: 597, half: 14 }, { x: 815, half: 14 }, { x: 1030, half: 15 }];
/** side streets: z of the middle; past the last mapped one every 79.2 m */
const STREETS = [-1873, -1793.5, -1713.5, -1634.5, -1547.5, -1463.5, -1385, -1306.5, -1226, -1149, -1071, -992, -907, -822.5, -744, -665, -587, -509, -429, -351, -273.5, -193.5, -110, -31, 54, 132.5, 207.5, 281.5, 356.5];
const PITCH = 79.2, HALF = 8.2, WIDE = 14; // 14th, 23rd, 34th, 42nd and 57th Streets are twice as wide
/** Broadway's middle: the way it leaves the mapped streets at either end */
export const broadwayAt = (z: number) => (z < -1870 ? -632 + (z + 1865) * 0.24 : z > 280 ? 121 + (z - 281) * 0.31 : -1e6);
const wide = (z: number) => [-31, -907, -1547.5].includes(z);
export interface SkyBox { cx: number; cz: number; sx: number; sz: number; h: number }
interface Lot { x: number; z: number; sx: number; sz: number; h: number }

const rng = (a: number) => { let s = a >>> 0; return () => { s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; }; };

/** every block between two avenues and two streets that lies outside the modelled city, cut off where that begins */
export function fringeBlocks() {
  const zs = [...STREETS]; for (let i = 0; i < 6; i++) { zs.unshift(zs[0] - PITCH); zs.push(zs[zs.length - 1] + PITCH); }
  const out: { x0: number; x1: number; z0: number; z1: number; /** how many blocks from the edge */ row: number; edge: 'n' | 's' | 'e' | 'w'; cutX: -1 | 0 | 1 }[] = [], [core, annex] = REGION_RECTS;
  for (let i = 0; i + 1 < AVENUES.length; i++) for (let j = 0; j + 1 < zs.length; j++) {
    const A = AVENUES[i], B = AVENUES[i + 1]; let x0 = A.x + A.half, x1 = B.x - B.half; const z0 = zs[j] + (wide(zs[j]) ? WIDE : HALF), z1 = zs[j + 1] - (wide(zs[j + 1]) ? WIDE : HALF), cz = (z0 + z1) / 2; let cutX: -1 | 0 | 1 = 0;
    for (const R of [core, annex]) if (cz > R.minZ - 6 && cz < R.maxZ + 6) { if (x0 < R.maxX && x1 > R.minX) { if (x0 < R.minX) { x1 = R.minX; cutX = 1; } else if (x1 > R.maxX) { x0 = R.maxX; cutX = -1; } else { x1 = x0; } } }
    if (x1 - x0 < 12 || inModelled((x0 + x1) / 2, cz, -4)) continue;
    const cx = (x0 + x1) / 2, top = cx > annex.minX && cx < annex.maxX ? annex.minZ : core.minZ, right = cz < annex.maxZ && cz > annex.minZ ? annex.maxX : core.maxX;
    const dn = top - cz, ds = cz - core.maxZ, dw = core.minX - cx, de = cx - right, m = Math.max(dn, ds, dw, de), edge = m === dn ? 'n' : m === ds ? 's' : m === dw ? 'w' : 'e';
    const row = edge === 'n' || edge === 's' ? Math.max(0, Math.round((m - PITCH / 2) / PITCH)) : m < 260 ? 0 : 2; if (row > 5) continue; out.push({ x0, x1, z0, z1, row, edge, cutX });
  }
  return out;
}

/** the houses of a block: along both side streets in the first two rows, at the avenues in every row */
export function fringeLots(b: ReturnType<typeof fringeBlocks>[number], keepOff: (l: Lot) => boolean): Lot[] {
  const r = rng(Math.imul(Math.round(b.x0 * 7), 73856093) ^ Math.imul(Math.round(b.z0 * 7), 19349663)), out: Lot[] = [], D = (b.z1 - b.z0) / 2;
  const tall = () => { const q = r(); return q < 0.5 ? 13 + r() * 9 : q < 0.85 ? 22 + r() * 14 : 36 + r() * 14; }, put = (x: number, z: number, sx: number, sz: number, h: number) => { // Broadway cuts across: a house gives way to it, or goes
    const bx = broadwayAt(z), half = 12.6 + 0.17 * sz; let x0 = x - sx / 2, x1 = x + sx / 2; if (x1 > bx - half && x0 < bx + half) { if (x < bx) x1 = Math.min(x1, bx - half); else x0 = Math.max(x0, bx + half); if (x1 - x0 < 5) return; }
    const l = { x: (x0 + x1) / 2, z, sx: x1 - x0, sz, h }; if (!keepOff(l)) out.push(l); };
  for (const south of [0, 1]) { const z = south ? b.z1 - D / 2 : b.z0 + D / 2; let x = b.x0;
    while (x < b.x1 - 1) { let w = r() < 0.55 ? 7.6 + r() * 6 : 15 + r() * 14; if (b.x1 - x - w < 7) w = b.x1 - x; const end = x - b.x0 < 4 || b.x1 - x - w < 4, dep = end ? D : D * (0.72 + r() * 0.26); // (the back yards lie in the middle)
      if (b.row < 2 || end) put(x + w / 2, south ? b.z1 - dep / 2 : b.z0 + dep / 2, w - 0.02, dep, tall() * (end ? 1.12 : 1)); else if (r() < 0.3) put(x + w / 2, z, w, D, 24 + r() * 22); x += w; } }
  return out;
}

export class Fringe {
  readonly group = new THREE.Group();
  private edges: { g: THREE.Group; box: THREE.Box3 }[] = [];
  stats = { lots: 0, cars: 0, lamps: 0, tris: 0 };

  /** `low` (phones, Low): four blocks deep, one to the east and west, no roof edges, cars and lamps in the nearest block only */
  constructor(sky: SkyBox[], private low = false) {
    this.group.name = 'fringe'; const mats = { wall: towerMaterial(true), ground: groundMaterial(), lamp: lampMaterial(), car: new THREE.MeshStandardNodeMaterial({ roughness: 0.45, metalness: 0.1 }) }, blocks = fringeBlocks().filter((b) => !low || b.row < 4 && !(b.row === 2 && (b.edge === 'e' || b.edge === 'w')));
    const hit = (l: Lot) => sky.some((b) => Math.abs(b.cx - l.x) < (b.sx + l.sx) / 2 - 1 && Math.abs(b.cz - l.z) < (b.sz + l.sz) / 2 - 1);
    for (const e of ['n', 's', 'e', 'w'] as const) {
      const mine = blocks.filter((b) => b.edge === e); if (!mine.length) continue; const g = new THREE.Group(); g.name = `fringe_${e}`; g.visible = false;
      g.add(this.walls(mine.flatMap((b) => fringeLots(b, hit)), mats.wall), this.ground(mine, mats.ground)); const st = this.furniture(mine, e); if (st.cars.length) g.add(this.cars(st.cars, mats.car)); if (st.lamps.length) g.add(this.lamps(st.lamps, mats.lamp));
      const box = new THREE.Box3(); for (const b of mine) { box.expandByPoint(new THREE.Vector3(b.x0, 0, b.z0)); box.expandByPoint(new THREE.Vector3(b.x1, 30, b.z1)); }
      this.edges.push({ g, box }); this.group.add(g);
    }
  }
  /** every frame: only the edges near the eye are drawn */
  update(eye: THREE.Vector3) { for (const { g, box } of this.edges) g.visible = box.distanceToPoint(eye) < REACH; }

  private walls(lots: Lot[], mat: THREE.Material): THREE.Mesh {
    const body = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), lip = new THREE.BoxGeometry(1.035, 0.035, 1.035).translate(0, 0.965, 0), geo = join(this.low ? [dropFace(body, 1, -1)] : [dropFace(body, 1, -1), lip]), n = lots.length, mesh = new THREE.InstancedMesh(geo, mat, n), tone = new Float32Array(n * 4), size = new Float32Array(n * 3), m = new THREE.Matrix4(), r = rng(1974);
    lots.forEach((l, i) => { const w = Math.floor(r() * 5.4), c = WALLS[w], v = 0.82 + r() * 0.34; tone.set([c[0] * v, c[1] * v, c[2] * v, w + r() * 0.99], i * 4); size.set([l.sx, l.h, l.sz], i * 3); m.makeScale(l.sx, l.h, l.sz).setPosition(l.x, heightAt(l.x, l.z) + CURB_HEIGHT - 0.3, l.z); mesh.setMatrixAt(i, m); });
    geo.setAttribute('aTone', new THREE.InstancedBufferAttribute(tone, 4)); geo.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 3)); this.stats.lots += n; return this.done(mesh, 'fringe_walls');
  }
  /** a sheet of asphalt under everything, a raised slab of sidewalk under each block */
  private ground(blocks: ReturnType<typeof fringeBlocks>, mat: THREE.Material): THREE.Mesh {
    const pos: number[] = [], col: number[] = [], idx: number[] = []; const quad = (x0: number, x1: number, z0: number, z1: number, up: number, c: number) => { const b = pos.length / 3, nx = Math.max(1, Math.round((x1 - x0) / 90)); for (let i = 0; i <= nx; i++) for (const z of [z0, z1]) { const x = x0 + ((x1 - x0) * i) / nx; pos.push(x, heightAt(x, z) + up, z); col.push(c, c, c); } for (let i = 0; i < nx; i++) { const a = b + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } };
    const slab = (a0: number, a1: number, b0: number, b1: number, za: number, zb: number) => { const b = pos.length / 3, nx = Math.max(1, Math.round((a1 - a0) / 90)); for (let i = 0; i <= nx; i++) for (const [x, z] of [[a0 + ((a1 - a0) * i) / nx, za], [b0 + ((b1 - b0) * i) / nx, zb]]) { pos.push(x, heightAt(x, z) + (inNorth(x, z, 12) ? -0.25 /* the real ground lies there (streets/northGround.ts) */ : CURB_HEIGHT), z); col.push(0.3, 0.3, 0.3); } for (let i = 0; i < nx; i++) { const a = b + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } };
    // (none where real ground lies: this sheet knows the ground's height only every 90 m and stood up to 24 cm over road and curbs at W 46th and W 47th)
    const floor = (x0: number, x1: number, z0: number, z1: number, up: number) => { const [X0, X1, Z0] = NORTH; if (x1 <= X0 || x0 >= X1 || z1 <= Z0 || z0 >= NORTH[3]) { quad(x0, x1, z0, z1, up, 0.085); return; }
      if (x0 < X0) quad(x0, X0, z0, z1, up, 0.085); if (x1 > X1) quad(X1, x1, z0, z1, up, 0.085); if (z0 < Z0) quad(Math.max(x0, X0), Math.min(x1, X1), z0, Z0, up, 0.085); };
    for (const b of blocks) { floor(b.x0 - 24, b.x1 + 24, b.z0 - WIDE - 2, b.z1 + WIDE + 2, b.row * 0.001 - 0.02); const i = 4.6, s = 3.2; const l = b.cutX === -1 ? b.x0 : b.x0 - i, e = b.cutX === 1 ? b.x1 : b.x1 + i, za = b.z0 - s, zb = b.z1 + s, ba = broadwayAt(za), bb = broadwayAt(zb);
      if (Math.max(ba, bb) + 8 < l || Math.min(ba, bb) - 8 > e) slab(l, e, l, e, za, zb); else { if (Math.min(ba, bb) - 8 > l + 1) slab(l, ba - 8, l, bb - 8, za, zb); if (Math.max(ba, bb) + 8 < e - 1 && !(zb > -1965 && e < -600)) slab(ba + 8, e, bb + 8, e, za, zb); /* (not between Broadway and Seventh from W 46th to 47th: Duffy Square has an island of its own) */ } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return this.done(new THREE.Mesh(geo, mat), 'fringe_ground');
  }
  /** lamps and parked cars along the avenues (north, south) or the side streets (east, west), past what the mapped streets already have */
  private furniture(blocks: ReturnType<typeof fringeBlocks>, e: string) {
    const cars: number[][] = [], lamps: number[][] = [], r = rng(e.charCodeAt(0) * 977), ns = e === 'n' || e === 's';
    for (const b of blocks) { if (b.row > (this.low ? 0 : 3)) continue;
      if (ns) for (const [x, sg, cut] of [[b.x0 - 4.6, -1, b.cutX === -1], [b.x1 + 4.6, 1, b.cutX === 1]] as [number, number, boolean][]) { if (cut) continue; for (let z = b.z0 + 4 + r() * 3; z < b.z1 - 5; z += 6.1 + r() * 1.2) if (r() < 0.72) cars.push([x + sg * 1.15, z, sg > 0 ? 0 : Math.PI, r()]); if (b.z0 < -2036 || b.z1 > 432) for (const z of [b.z0 + 12, b.z0 + 39]) lamps.push([x - sg * 0.6, z, sg > 0 ? Math.PI / 2 : -Math.PI / 2]); }
      else for (const [z, sg] of [[b.z0 - 3.2, -1], [b.z1 + 3.2, 1]]) { for (let x = b.x0 + 4 + r() * 3; x < b.x1 - 5; x += 6.1 + r() * 1.4) if (b.row === 0 && r() < (this.low ? 0.35 : 0.7) && (e === 'e' ? x - b.x0 : b.x1 - x) < (this.low ? 50 : 160)) cars.push([x, z + sg * 1.1, sg > 0 ? Math.PI / 2 : -Math.PI / 2, r()]); if (!this.low && (b.x1 < -1704 || b.x0 > 820)) for (let x = b.x0 + 15; x < b.x1; x += 40) lamps.push([x, z - sg * 0.6, sg > 0 ? 0 : Math.PI]); } }
    const clear = ([x, z]: number[]) => Math.abs(x - broadwayAt(z)) > 9.5; cars.splice(0, cars.length, ...cars.filter(clear)); lamps.splice(0, lamps.length, ...lamps.filter(clear));
    if (ns) for (let z = e === 'n' ? -2036 : 432, i = 0; i < (this.low ? 1 : 4) * 13; i++, z += (e === 'n' ? -1 : 1) * 6.3) for (const sg of [-1, 1]) { if (r() < 0.7) cars.push([broadwayAt(z) + sg * 6.7, z, (e === 'n' ? 0.236 : 0.3) + (sg > 0 ? 0 : Math.PI), r()]); if (i % 5 === 0) lamps.push([broadwayAt(z) + sg * 9, z, sg > 0 ? -Math.PI / 2 : Math.PI / 2]); } // Broadway's own
    this.stats.cars += cars.length; this.stats.lamps += lamps.length; return { cars, lamps };
  }
  private cars(list: number[][], mat: THREE.Material): THREE.Mesh {
    const geo = join([dropFace(new THREE.BoxGeometry(1.9, 0.62, 5.1).translate(0, 0.62, 0), 1, -1), dropFace(new THREE.BoxGeometry(1.55, 0.5, 2.5).translate(0, 1.16, 0.2), 1, -1)]), n = geo.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.fill(i < 20 ? 1 : 0.16, i * 3, i * 3 + 3); geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); mat.vertexColors = true;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length), m = new THREE.Matrix4(), P = [0x8a7a4e, 0x5b2a22, 0x2c3a4e, 0x9a958a, 0x3d4a38, 0x1c1c1e, 0x74513a, 0xb5ae9c, 0xb08a1e]; list.forEach(([x, z, yaw, q], i) => { m.makeRotationY(yaw).setPosition(x, heightAt(x, z), z); mesh.setMatrixAt(i, m); mesh.setColorAt(i, new THREE.Color(P[Math.floor(q * P.length)])); }); return this.done(mesh, 'fringe_cars');
  }
  private lamps(list: number[][], mat: THREE.Material): THREE.Mesh {
    const pole = new THREE.BoxGeometry(0.16, 8.2, 0.16).translate(0, 4.1, 0), arm = new THREE.BoxGeometry(0.1, 0.1, 2).translate(0, 8.1, 1), head = new THREE.BoxGeometry(0.34, 0.16, 0.75).translate(0, 8.05, 2.2), geo = join([pole, arm, head]), n = geo.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(i >= 48 ? [1, 1, 1] : [0, 0, 0], i * 3); geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const mesh = new THREE.InstancedMesh(geo, mat, list.length), m = new THREE.Matrix4(); list.forEach(([x, z, yaw], i) => { m.makeRotationY(yaw).setPosition(x, heightAt(x, z) + CURB_HEIGHT, z); mesh.setMatrixAt(i, m); }); return this.done(mesh, 'fringe_lamps');
  }
  private done<T extends THREE.Mesh>(mesh: T, name: string): T { mesh.name = name; mesh.castShadow = mesh.receiveShadow = false; if ((mesh as unknown as THREE.InstancedMesh).isInstancedMesh) (mesh as unknown as THREE.InstancedMesh).computeBoundingSphere(); else mesh.geometry.computeBoundingSphere(); this.stats.tris += (mesh.geometry.index!.count / 3) * ((mesh as unknown as THREE.InstancedMesh).count ?? 1); return mesh; }
}
/** asphalt and sidewalk in one: the vertex color says which; cracks and patches by the meter, crown lines on the asphalt, a pool under every lamp's place after dusk */
function groundMaterial(): THREE.Material {
  const { attribute, positionWorld, vec3, vec2, float, mix, step, fract, floor, hash } = TSL as any, m = new THREE.MeshStandardNodeMaterial({ roughness: 0.92 }) as any, c: N = attribute('color', 'vec3').x, walk: N = step(0.2, c), P: N = positionWorld;
  const flag: N = hash(floor(P.x.div(1.5)).mul(17.1).add(floor(P.z.div(1.5)).mul(3.3))).mul(0.14).add(0.9), patch: N = hash(floor(P.x.div(7)).mul(5.1).add(floor(P.z.div(11)).mul(23.7))).mul(0.3).add(0.85), seam: N = step(fract(P.x.div(1.5)), 0.02).max(step(fract(P.z.div(1.5)), 0.02)).mul(walk).mul(0.35); void vec2;
  m.colorNode = vec3(c, c.mul(0.98), c.mul(0.94)).mul(mix(patch, flag, walk)).mul(float(1).sub(seam)); m.emissiveNode = vec3(0.62, 0.72, 0.62).mul(c).mul(facadeUniforms.night).mul(0.09); return m;
}
function lampMaterial(): THREE.Material { const { attribute, vec3, mix } = TSL as any, m = new THREE.MeshStandardNodeMaterial({ roughness: 0.7 }) as any, h: N = attribute('color', 'vec3').x; m.colorNode = mix(vec3(0.05, 0.06, 0.05), vec3(0.5, 0.5, 0.48), h); m.emissiveNode = vec3(0.72, 0.95, 0.86).mul(h).mul(facadeUniforms.night).mul(4); return m; }
/** a geometry without the faces that look along an axis (undersides nobody sees) */
function dropFace(g: THREE.BufferGeometry, axis: 0 | 1 | 2, sign: 1 | -1): THREE.BufferGeometry { const n = g.attributes.normal, keep: number[] = [], i = g.index!; for (let k = 0; k < i.count; k += 3) if (n.getComponent(i.getX(k), axis) * sign < 0.5) keep.push(i.getX(k), i.getX(k + 1), i.getX(k + 2)); const map = new Map<number, number>(), pos: number[] = [], nor: number[] = [], idx = keep.map((v) => { let q = map.get(v); if (q === undefined) { q = map.size; map.set(v, q); pos.push(g.attributes.position.getX(v), g.attributes.position.getY(v), g.attributes.position.getZ(v)); nor.push(n.getX(v), n.getY(v), n.getZ(v)); } return q; }); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setIndex(idx); return o; }
function join(parts: THREE.BufferGeometry[]): THREE.BufferGeometry { const pos: number[] = [], nor: number[] = [], idx: number[] = []; for (const g of parts) { const b = pos.length / 3; pos.push(...(g.attributes.position.array as Float32Array)); nor.push(...(g.attributes.normal.array as Float32Array)); idx.push(...Array.from(g.index!.array, (i) => i + b)); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setIndex(idx); return o; }
