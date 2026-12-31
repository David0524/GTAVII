import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { facadeUniforms } from '../render/FacadeMaterial';
import { powerAt } from './PowerGrid';

/**
 * Distant skyline: every pre-1975 tower over 60 m outside the play region, plus the
 * World Trade Center twins, as two InstancedMeshes: plain slabs, and big blocks that step back twice (two draws).
 * Record: cx i16 (2 m units) | cz i16 | sx u16 (dm) | sz u16 | rot i16 (mrad) | h u16 (dm)
 * The surface is drawn by the material: brick, stone or curtain wall by the tower's place, rows of windows that fade to their average once they are
 * too small to see, a dark cap, and after dusk the late offices.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** wall colors as reflectance: red and brown brick, buff brick, limestone, white brick, dark glass (which gets wider windows) */
export const WALLS: [number, number, number][] = [[0.24, 0.13, 0.09], [0.2, 0.13, 0.1], [0.36, 0.29, 0.2], [0.4, 0.36, 0.29], [0.34, 0.31, 0.27], [0.46, 0.45, 0.42], [0.1, 0.1, 0.11]];

/** `shops`: the lowest 4.4 m are shop windows, most of them lit after dusk (the street walls past the map's edge, Fringe.ts) */
export function towerMaterial(shops = false): THREE.Material {
  const { attribute, positionGeometry, normalGeometry, varying, vec3, vec2, float, mix, step, fract, floor, hash, clamp, smoothstep, fwidth, max, abs } = TSL as any;
  const tone: N = varying(attribute('aTone', 'vec4')), size: N = varying(attribute('aSize', 'vec3')), p: N = varying(positionGeometry), n: N = varying(normalGeometry), seed: N = tone.w;
  const wall: N = step(abs(n.y), 0.5), xSide: N = step(0.5, abs(n.x)), s: N = mix(p.x.mul(size.x), p.z.mul(size.z), xSide), y: N = p.y.mul(size.y), glass: N = step(6, seed);
  const bay: N = mix(float(2.7).add(fract(seed.mul(7.3)).mul(0.9)), float(1.55), glass), u: N = vec2(s.div(bay), y.div(3.65)), cell: N = floor(u), f: N = fract(u), fw: N = max(fwidth(u), vec2(1e-4, 1e-4));
  const band = (x: N, a: N, b: N, w: N): N => clamp(x.sub(a).div(w).add(0.5), 0, 1).mul(clamp(float(b).sub(x).div(w).add(0.5), 0, 1));
  const lo: N = mix(vec2(0.27, 0.24), vec2(0.08, 0.34), glass), hi: N = mix(vec2(0.73, 0.78), vec2(0.92, 0.98), glass), avg: N = hi.x.sub(lo.x).mul(hi.y.sub(lo.y));
  // a tower has corners and an end: solid stone at the corners of each of its steps, a cornice and a belt under every roof line, a strip of blank wall at the foot of
  // a step (aPart: half the step's width, its foot and its head as shares of the whole)
  const part: N = shops ? null : varying(attribute('aPart', 'vec3')), across: N = shops ? null : abs(mix(p.x, p.z, xSide)), wide: N = shops ? null : mix(size.x, size.z, xSide);
  const corner: N = shops ? float(0) : float(1).sub(smoothstep(1.0, 1.0 + 0.5, part.x.sub(across).mul(wide).sub(fw.x.mul(0.5)))).mul(step(glass, 0.5)), down: N = shops ? float(99) : part.z.sub(p.y).mul(size.y);
  const cornice: N = band(down, float(0.5), float(1.7), max(fwidth(y), 1e-4)), belt: N = band(down, float(5.1), float(5.7), max(fwidth(y), 1e-4));
  const far: N = smoothstep(0.7, 1.7, max(fw.x, fw.y)), crown: N = step(y, size.y.sub(shops ? 1.6 : 5)), foot: N = step(shops ? 5 : 6, y);
  const win: N = mix(band(f.x, lo.x, hi.x, fw.x).mul(band(f.y, lo.y, hi.y, fw.y)), avg, far).mul(wall).mul(crown).mul(foot).mul(float(1).sub(corner)).mul(shops ? float(1) : step(5.8, down));
  const h: N = hash(cell.x.add(400).mul(7.13).add(cell.y.mul(157.7)).add(seed.mul(31)).add(xSide.mul(911))), // (a blind hangs down as far as somebody left it; whole panes one pale, one dark read as a checkerboard)
    drop: N = fract(h.mul(17.3)).mul(1.5).sub(0.35), up: N = hi.y.sub(f.y).div(hi.y.sub(lo.y)), blind: N = step(up, drop).mul(float(1).sub(far)).mul(0.75).add(far.mul(0.3)), sash: N = band(f.y, float(0.5), float(0.545), fw.y).mul(float(1).sub(glass)).mul(float(1).sub(far));
  const m = new THREE.MeshStandardNodeMaterial() as any, soot: N = float(1).sub(smoothstep(0, 1, y.div(size.y)).oneMinus().mul(0.12)).sub(hash(floor(y.div(14)).add(seed.mul(17))).mul(0.1));
  m.colorNode = mix(mix(vec3(0.07, 0.07, 0.068), tone.rgb.mul(soot), wall), mix(mix(vec3(0.07, 0.075, 0.085), vec3(0.24, 0.23, 0.205), blind), vec3(0.16, 0.14, 0.11), sash), win);
  // a pier's shadow side, a course every few floors, the sill under each window: enough relief for the nearest ring
  const near: N = float(1).sub(far).mul(wall), course: N = band(fract(y.div(3.65 * 4)), float(0), float(0.03), fw.y.div(4)), sill: N = band(f.y, lo.y.sub(0.07), lo.y, fw.y).mul(band(f.x, lo.x.sub(0.06), hi.x.add(0.06), fw.x)), edge: N = band(f.x, hi.x, hi.x.add(0.07), fw.x);
  m.colorNode = m.colorNode.mul(float(1).add(sill.mul(0.28).add(course.mul(0.2)).sub(edge.mul(0.22)).mul(near)));
  // upright piers catch the light, the panels between one window and the next lie back and darker: floors and bays can be counted
  const pier: N = float(1).sub(band(f.x, lo.x.sub(0.02), hi.x.add(0.02), fw.x)).mul(float(1).sub(glass)), panel: N = band(f.x, lo.x, hi.x, fw.x).mul(float(1).sub(win)).mul(crown), slim: N = float(1).sub(smoothstep(0.35, 0.8, max(fw.x, fw.y))).mul(wall);
  const relief: N = shops ? float(1) : float(1).add(pier.mul(0.24).sub(panel.mul(0.2)).mul(slim)).add(corner.mul(0.16).mul(wall)).add(cornice.mul(0.4).sub(belt.mul(0.3)).mul(wall)); m.colorNode = m.colorNode.mul(relief);
  m.roughnessNode = mix(float(0.9), float(0.25), win.mul(float(1).sub(far))); m.metalnessNode = float(0);
  // cleaners work floor by floor: one floor in eleven burns nearly from end to end, others are dark altogether
  const floorH: N = hash(cell.y.mul(13.3).add(seed.mul(71)).add(9)), busy: N = shops ? float(0.12) : mix(mix(float(0.13), float(0.03), step(floorH, 0.3)), float(0.8), step(0.91, floorH));
  const share: N = busy, lit: N = mix(step(h, share), share, far), warm: N = mix(vec3(1, 0.74, 0.42), vec3(0.85, 0.95, 1), step(0.65, fract(h.mul(5.9))));
  m.emissiveNode = warm.mul(win).mul(lit).mul(facadeUniforms.night.mul(powerAt())).mul(0.42);
  // the streets' own light on the masonry, most low down: at night the walls stand against the sky instead of vanishing behind their windows
  if (!shops) m.emissiveNode = m.emissiveNode.add(m.colorNode.mul(vec3(1, 0.77, 0.56)).mul(float(1).sub(win)).mul(y.div(-85).exp().mul(0.075).add(0.012)).mul(facadeUniforms.night).mul(powerAt()));
  if (shops) { const v: N = vec2(s.div(5.2).add(seed), y), sc: N = floor(v.x), sf: N = fract(v.x), sh: N = hash(sc.mul(3.7).add(seed.mul(53))), low: N = step(y, 4.6).mul(wall), pane: N = band(sf, float(0.07), float(0.93), fwidth(v.x)).mul(band(y, float(0.7), float(3.3), fwidth(y))).mul(low), sign: N = band(sf, float(0.05), float(0.95), fwidth(v.x)).mul(band(y, float(3.5), float(4.3), fwidth(y))).mul(low);
    const hue: N = fract(sh.mul(9.7)), tint: N = mix(mix(vec3(0.5, 0.06, 0.05), vec3(0.08, 0.12, 0.3), step(0.35, hue)), mix(vec3(0.06, 0.22, 0.12), vec3(0.55, 0.5, 0.36), step(0.8, hue)), step(0.6, hue)), open: N = step(sh, 0.62);
    m.colorNode = mix(mix(mix(m.colorNode, vec3(0.05, 0.07, 0.06), low), vec3(0.07, 0.07, 0.07), pane), tint, sign);
    m.emissiveNode = m.emissiveNode.add(vec3(1, 0.8, 0.52).mul(pane).mul(open).mul(0.6).add(tint.add(0.05).mul(sign).mul(step(sh, 0.45)).mul(1.5)).mul(facadeUniforms.night).mul(powerAt())); }
  return m;
}

/** three boxes in one unit cube: the block to 58 % of its height, a step to 78 %, the tower; and a tank house on every roof */
function shape(steps: boolean): THREE.BufferGeometry {
  const box = (w: number, y0: number, y1: number, x = 0, z = 0) => new THREE.BoxGeometry(w, y1 - y0, w).translate(x, (y0 + y1) / 2, z);
  const parts = steps ? [box(1, 0, 0.58), box(0.78, 0.58, 0.78), box(0.56, 0.78, 1), box(0.2, 1, 1.035, 0.08, -0.05)] : [box(1, 0, 1), box(0.34, 1, 1.03, 0.12, 0.1)];
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], part: number[] = []; for (const g of parts) { const b = pos.length / 3; pos.push(...g.attributes.position.array); g.computeBoundingBox(); const q = g.boundingBox!; for (let i = 0; i < g.attributes.position.count; i++) part.push((q.max.x - q.min.x) / 2, q.min.y, q.max.y); nor.push(...g.attributes.normal.array); idx.push(...Array.from(g.index!.array, (i) => i + b)); g.dispose(); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 3)); o.setIndex(idx); return o;
}

export async function loadSkyline(url: string): Promise<THREE.Group> {
  const dv = new DataView(await (await fetch(url)).arrayBuffer()), n = dv.getUint32(0, true), all: { cx: number; cz: number; sx: number; sz: number; rot: number; h: number }[] = [];
  for (let k = 0, o = 4; k < n; k++, o += 12) all.push({ cx: dv.getInt16(o, true) * 2, cz: dv.getInt16(o + 2, true) * 2, sx: Math.max(4, dv.getUint16(o + 4, true) / 10), sz: Math.max(4, dv.getUint16(o + 6, true) / 10), rot: dv.getInt16(o + 8, true) / 1000, h: dv.getUint16(o + 10, true) / 10 });
  const group = new THREE.Group(), mat = towerMaterial(), up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion(); group.name = 'skyline';
  const stepped = (b: (typeof all)[number]) => Math.min(b.sx, b.sz) > 26 && b.h > 75 && b.h < 380 && (b.cx * 7 + b.cz * 13) % 5 !== 0;
  for (const steps of [false, true]) {
    const list = all.filter((b) => stepped(b) === steps); if (!list.length) continue;
    const geo = shape(steps), mesh = new THREE.InstancedMesh(geo, mat, list.length), tone = new Float32Array(list.length * 4), size = new Float32Array(list.length * 3);
    list.forEach((b, k) => {
      const r = Math.abs(Math.sin(b.cx * 12.9898 + b.cz * 78.233) * 43758.5453) % 1, w = b.h > 380 ? 5 : steps ? Math.floor(r * 5) : Math.floor(r * 7), v = 0.88 + ((r * 97) % 1) * 0.24, c = WALLS[w];
      tone.set([c[0] * v, c[1] * v, c[2] * v, w + ((r * 31) % 1) * 0.99], k * 4); size.set([b.sx, b.h, b.sz], k * 3);
      mesh.setMatrixAt(k, m.compose(new THREE.Vector3(b.cx, -0.5, b.cz), q.setFromAxisAngle(up, -b.rot), new THREE.Vector3(b.sx, b.h, b.sz)));
    });
    geo.setAttribute('aTone', new THREE.InstancedBufferAttribute(tone, 4)); geo.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 3));
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); mesh.name = steps ? 'skyline_steps' : 'skyline_slabs'; mesh.frustumCulled = false; group.add(mesh);
  }
  group.userData.boxes = all; // (Fringe.ts keeps clear of them)
  return group;
}
