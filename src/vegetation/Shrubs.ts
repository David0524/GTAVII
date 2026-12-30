/**
 * Shrub borders (vegetation stream, eye-level pass): clipped privet-like clumps on the lawn side of the Madison Square
 * rails, inside the hoop fences, 1974 Parks Department planting.
 *   shrub    (2026-12-23) a dark leafy core at 72% size inside two depths of privet sprigs (leaf_privet atlas: 4-5 cm leaves on
 *            upright shoots, 0.45 m cards): some lie on the clipped face, some stand out of it as shoots. The form is a rounded
 *            box (a clipped hedge), built in metres so the instance scale does not stretch the leaves
 *   detail   full sprigs within NEAR_M, fewer and larger ones beyond; one set of materials
 *   layout   per lawn-side rail run in the Madison slice: a clump every ~4.5 m with gaps, kept 1.5 m clear of run ends
 *            (the walks), 0.45-0.8 m in from the fence line (clear of the hoop feet), 0.7-1.1 m tall
 *   draws    3: soil, cores, leaves (TreeBatch: every clump and both details in one draw per material), picked on a 0.5 s tick
 * ?novegshrubs turns it off.
 */
import * as THREE from 'three/webgpu';
import { perPass, setCounts, type ViewSet } from './view';
import { abs, cross, dFdx, dFdy, normalize, positionView, step, texture, uv, vec2, fract, dot, length, vec3, normalViewGeometry, positionLocal, sin, attribute, float, mix, smoothstep, mx_noise_float, positionWorld, varying } from 'three/tsl';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { stairClearance } from '../world/exteriors/props';
import { applyLampLight } from '../render/lampLight';
import type { QualityName } from '../render/textureTiers';
import { LEAF_HULLS } from './gen/hulls';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { vegUniforms } from './TreeKit';
import { natural } from './foliage';
import { leafShine, soak } from './wet';
import { TreeBatch } from './TreeBatch';

const SHRUB_FLATCORE = typeof location !== 'undefined' && location.search.includes('vegshrubold'); // ?vegshrubold: flat dark core (A/B)
const SLICE = { minX: -20, maxX: 140, minZ: -280, maxZ: -30 }; // Madison Square
const RADIUS: Record<QualityName, number> = { ultra: 140, high: 90, medium: 60, low: 35 };
/** sprigs per clump up close (Low has no near set) and beyond NEAR_M; far sprigs are larger, for the same cover */
const NEAR: Record<QualityName, number> = { ultra: 260, high: 210, medium: 160, low: 0 }, FAR: Record<QualityName, number> = { ultra: 72, high: 64, medium: 56, low: 88 }; // Low has only these, even at arm's length
const NEAR_M = 20;
/** build size (m) per kind: privet, privet, box/yew, lilac-like specimen; sprig size (m); how boxy the clipped form is */
const PROP = [[1.95, 0.83, 0.92], [1.95, 0.83, 0.92], [1.4, 0.6, 0.8], [1.7, 2.05, 1.55]], SPRIG = [0.44, 0.44, 0.3, 0.46], BOXY = [3.6, 3.2, 3, 2.2];
const DIRT_MEAN = 0.208; // the dirt scan's mean luminance, set from the master
const mul = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export interface Placed { x: number; y: number; z: number; yaw: number; sx: number; sy: number; sz: number; v: number }

/**
 * Where the clipped shrubs stand: base point (y on the park surface), yaw, and full size in metres (sx along the fence, sy tall,
 * sz deep); v 0/1 privet, 2 box/yew, 3 tall corner specimen. No textures or scene needed, so the light bake can read it too.
 * overgrown: any map area, privet only, unclipped for years: 1.3-1.9 m tall. trunks: [x, z] of the trees that stand (after TreeField.thinPark); lawnAt: Lawns.lawnAt.
 */
export function hedgePlan(rails: number[][], lawnAt: (x: number, z: number) => boolean, trunks: number[][] = [], overgrown = false): Placed[] {
  const items: Placed[] = [];
  // nothing at a subway stair's mouth: furniture keeps 1.2 m off the well (exteriors' rule), a bush needs its own radius on top
  const blocked = (x: number, z: number, r: number) => stairClearance(x, z) < 1.2 + r;
  const nearTrunk = (x: number, z: number) => trunks.some(([tx, tz]) => Math.abs(tx - x) < 1.3 && Math.abs(tz - z) < 1.3 && Math.hypot(tx - x, tz - z) < 1.2);
  rails.forEach(([ax, az, bx, bz], k) => {
    const L = Math.hypot(bx - ax, bz - az); if (L < 3) return;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if (!overgrown && (mx < SLICE.minX || mx > SLICE.maxX || mz < SLICE.minZ || mz > SLICE.maxZ)) return;
    const dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx;
    const side = lawnAt(mx + nx, mz + nz) ? 1 : lawnAt(mx - nx, mz - nz) ? -1 : 0; if (!side) return;
    const rnd = mul(k * 911 + 5);
    // continuous hedge masses (oversight: ~90-100% fill): overlapping clumps every 1.1-1.6 m, gaps only at bed ends and
    // trunks; privet (v 0/1) with runs of low dark box/yew (v 2); taller lilac/forsythia-like specimens at the corners (v 3)
    const boxRun = rnd() < 0.35 && !overgrown;
    for (let s = 1.0 + rnd() * 0.4; s < L - 0.9; s += 1.1 + rnd() * 0.5) {
      const off = 0.6 + rnd() * 0.2, x = ax + dx * s + nx * off * side, z = az + dz * s + nz * off * side;
      if (!lawnAt(x, z) || nearTrunk(x, z) || blocked(x, z, 0.8)) continue;
      const box = boxRun ? rnd() < 0.85 : rnd() < 0.12 && !overgrown;
      const w = box ? 1.1 + rnd() * 0.6 : 1.5 + rnd() * 0.9;
      const v = box ? 2 : rnd() < 0.5 ? 0 : 1;
      if (overgrown) {
        // years without shears: the top wanders 1-2.1 m, stretches have died back low, and people have pushed gaps through
        const wave = Math.sin(s * 0.55 + k * 2.1) * 0.5 + Math.sin(s * 0.21 + k * 5.3) * 0.5, low = rnd() < 0.16;
        if (rnd() < 0.05 || Math.sin(s * 0.37 + k * 3.7) > 0.965) continue;
        items.push({ x, y: heightAt(x, z) + CURB_HEIGHT + 0.02, z, yaw: Math.atan2(-dz, dx) + (rnd() - 0.5) * 0.5, sx: w * (0.95 + rnd() * 0.25), sy: low ? 0.7 + rnd() * 0.35 : 1.5 + wave * 0.35 + (rnd() - 0.5) * 0.45, sz: (low ? 0.8 : 1.1) + rnd() * 0.5, v });
        continue;
      }
      items.push({ x, y: heightAt(x, z) + CURB_HEIGHT + 0.02, z, yaw: Math.atan2(-dz, dx) + (rnd() - 0.5) * 0.3, sx: w, sy: box ? 0.5 + rnd() * 0.2 : 0.65 + rnd() * 0.35, sz: box ? 0.7 + rnd() * 0.2 : 0.8 + rnd() * 0.25, v });
    }
    for (const s of [0.9, L - 0.9]) {
      if (rnd() > 0.6 || overgrown) continue;
      const x = ax + dx * s + nx * 0.9 * side, z = az + dz * s + nz * 0.9 * side;
      if (!lawnAt(x, z) || nearTrunk(x, z) || blocked(x, z, 1)) continue;
      items.push({ x, y: heightAt(x, z) + CURB_HEIGHT + 0.02, z, yaw: rnd() * 6.28, sx: 1.4 + rnd() * 0.6, sy: 1.7 + rnd() * 0.7, sz: 1.3 + rnd() * 0.5, v: 3 });
    }
  });
  return items;
}

export class Shrubs {
  readonly root = new THREE.Group();
  private items: Placed[] = [];
  /** every clump twice: near shape (number i), far shape (number i + items.length); one batch for the cores, one for the leaves */
  private batches: TreeBatch[] = [];
  private t = 0;
  private mulch: THREE.InstancedMesh | null = null;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private s = new THREE.Vector3();
  tris = 0;
  constructor(private quality: QualityName) { this.root.name = 'vegetation:shrubs'; }

  build(rails: number[][], leafTex: THREE.Texture, lawnAt: ((x: number, z: number) => boolean) | undefined, trunks: number[][], dirt: THREE.Texture | undefined, overgrown: number[][], view: ViewSet) {
    if (!lawnAt) return;
    this.items = [...hedgePlan(rails, lawnAt, trunks), ...hedgePlan(overgrown, lawnAt, trunks, true)];
    if (!this.items.length) return;

    leafTex.wrapS = leafTex.wrapT = THREE.ClampToEdgeWrapping;
    // cards: elm leaf clusters, darkened and cooled toward privet; bent normals (no back-face flip), lamp field at night
    const cardMat = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide, alphaTest: 0.5 });
    const tx = texture(leafTex, uv());
    const lf = attribute('leafv', 'vec3'), tint = lf.x, form = varying(lf.z); // depth in the hedge, the card's own dice, which shrub
    // per-leaf variation (oversight: cards read slightly glossy and uniform): a card-level hash plus leaf-scale noise in
    // atlas space shifts value and hue (yellower / bluer leaves), and the scan's baked highlights are compressed
    const jit = lf.y, ln = mx_noise_float(vec3(uv().mul(14), jit.mul(31)));
    const lum = dot(tx.rgb, vec3(0.2126, 0.7152, 0.0722));
    const sc = natural(tx.rgb, 'privet', true);
    const leaf = SHRUB_FLATCORE ? sc : sc.mul(soak(0.78)).mul(float(1).sub(smoothstep(0.18, 0.5, lum).mul(0.3)))
      .mul(mix(vec3(1.06, 1.04, 0.86), vec3(0.9, 0.97, 1.08), jit.add(ln.mul(0.5)).clamp(0, 1)))
      .mul(float(0.86).add(jit.mul(0.18)).add(ln.mul(0.08)));
    // one material for the three hedges: privet; box/yew darker, bluer, denser; lilac/forsythia-like lighter and looser
    const isBox = step(1.5, form).mul(step(form, 2.5)), isTall = step(2.5, form), of = (a: number, b: number, c: number) => mix(mix(float(a), float(b), isBox), float(c), isTall);
    const hedgeCol = leaf.mul(mix(mix(vec3(1, 1, 1), vec3(0.7, 0.78, 0.82), isBox), vec3(1.22, 1.18, 1.05), isTall)).mul(mix(of(0.42, 0.42, 0.45), of(1.12, 1.05, 1.1), tint));
    // die-back: patches 0.5-1.5 m across where the leaves have thinned and browned to dry twigs (salt, dogs, no water)
    const sick = varying(smoothstep(0.03, 0.32, mx_noise_float(positionWorld.mul(vec3(0.75, 1.1, 0.75))).add(mx_noise_float(positionWorld.mul(2.3)).mul(0.3))), 'v_sick');
    const dryLeaf = (c: THREE.Node) => mix(c as ReturnType<typeof vec3>, vec3(0.115, 0.085, 0.052).mul(lum.mul(3).add(0.45)).mul(mix(float(0.5), float(1.05), tint)), sick.mul(jit.mul(0.7).add(0.35)).min(1));
    cardMat.colorNode = mix(dryLeaf(hedgeCol), hedgeCol, isBox.add(isTall)) as never;
    // edge-on sprigs fade out (they read as needles), as the tree cards do; a little extra alpha keeps cover in the small mips
    const faceN = normalize(cross(dFdx(positionView), dFdy(positionView)));
    cardMat.opacityNode = tx.a.mul(sick.mul(0.75).greaterThan(fract(jit.mul(7.3))).select(float(0), float(1.25))).mul(smoothstep(0.1, 0.34, abs(dot(faceN, normalize(positionView)))));
    cardMat.normalNode = normalViewGeometry;
    // a little sway in the outer cards (shared wind uniforms)
    const sway = sin((vegUniforms.time as never as ReturnType<typeof float>).mul(1.7).add(positionLocal.x.mul(2.3))).mul(0.012).mul(vegUniforms.wind as never as ReturnType<typeof float>).mul(tint);
    cardMat.positionNode = positionLocal.add(vec3(sway, 0, sway.mul(0.6)));
    applyLampLight(cardMat as never);
    const coreMat = new THREE.MeshLambertNodeMaterial();
    // the core reads as leaf mass, not a dark ball: two slanted world-space projections of one atlas tile (slanted, so the flat top does not streak), dark gaps between leaves
    const leafAt = (q: never) => texture(leafTex, fract(q).mul(0.5));
    const la = leafAt(vec2(positionWorld.x.add(positionWorld.z), positionWorld.y.mul(1.2).add(positionWorld.x.sub(positionWorld.z).mul(0.6))).mul(this.quality === 'low' ? 1.9 : 3.4) as never);
    const lb = leafAt(vec2(positionWorld.x.sub(positionWorld.z), positionWorld.y.sub(positionWorld.x.add(positionWorld.z).mul(0.7))).mul(this.quality === 'low' ? 1.6 : 2.9).add(0.37) as never);
    // on Low the core shows between the sprigs up close: lit inner leaves there, near black elsewhere
    const LOWQ = this.quality === 'low', gap = LOWQ ? vec3(0.03, 0.05, 0.017) : vec3(0.02, 0.03, 0.013);
    const leafCol = (t: typeof la) => mix(gap, natural(t.rgb, 'privet').mul(LOWQ ? 0.85 : 0.55), t.a.mul(1.4).min(1));
    coreMat.colorNode = SHRUB_FLATCORE ? gap : leafCol(la).max(leafCol(lb));
    applyLampLight(coreMat as never);

    cardMat.emissiveNode = cardMat.emissiveNode ? (cardMat.emissiveNode as ReturnType<typeof vec3>).add(leafShine(faceN)) : leafShine(faceN);
    // bed soil under every clump: the tree-pit dirt scan toned to the park's earth, crumbs and dead leaf bits, and a ragged rim that
    // breaks into the turf (it was a flat brown disc)
    const mulchMat = new THREE.MeshLambertNodeMaterial({ alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const W2 = positionWorld.xz, fine = mx_noise_float(vec3(W2.x.mul(17), 4.1, W2.y.mul(17))), mid = mx_noise_float(vec3(W2.x.mul(3.2), 9.7, W2.y.mul(3.2)));
    if (dirt) dirt.wrapS = dirt.wrapT = THREE.RepeatWrapping;
    const scan = dirt ? dot(texture(dirt, W2.div(0.9)).rgb, vec3(0.2126, 0.7152, 0.0722)) : float(DIRT_MEAN);
    const earth = mix(vec3(0.062, 0.046, 0.032), vec3(0.108, 0.083, 0.06), mid.mul(0.6).add(0.5).clamp(0, 1)).mul(scan.div(DIRT_MEAN).clamp(0.35, 1.9));
    mulchMat.colorNode = mix(earth, vec3(0.2, 0.155, 0.09), smoothstep(0.42, 0.6, fine).mul(0.7)).mul(soak(0.6));
    mulchMat.opacityNode = float(1.32).sub(length(uv().sub(0.5)).mul(2)).add(mid.mul(0.3)).add(fine.mul(0.16));
    applyLampLight(mulchMat as never);
    this.mulch = new THREE.InstancedMesh(new THREE.CircleGeometry(0.7, 20).rotateX(-Math.PI / 2).translate(0, 0.035, 0), mulchMat, this.items.length);
    this.mulch.count = 0; this.mulch.frustumCulled = false; this.mulch.receiveShadow = true; this.mulch.name = 'vegetation:shrubs:mulch'; this.root.add(this.mulch);
    const casts = this.quality === 'ultra' || this.quality === 'high', N = this.items.length, two = NEAR[this.quality] > 0;
    // 8 shapes: variant v near (v) and far (4 + v); Low has only the far ones
    const T = (near: boolean) => [0, 1, 2, 3].map((v) => Shrubs.template(v, Math.round((near ? NEAR[this.quality] : FAR[this.quality]) * (v === 3 ? 1.6 : v === 2 ? 0.9 : 1)), near ? 1 : 1.6, near ? 2 : 1, this.quality === 'low' ? 0.76 : 0.72));
    const far = T(false), shapes = two ? [...T(true), ...far] : far, off = two ? 4 : 0, n = two ? N * 2 : N, slots = new Uint8Array(n), mats = new Float32Array(n * 16);
    const up = new THREE.Vector3(0, 1, 0);
    this.items.forEach((it, i) => {
      this.m.compose(this.p.set(it.x, it.y, it.z), this.q.setFromAxisAngle(up, it.yaw), this.s.set(it.sx, it.sy, it.sz));
      for (let k = 0; k < n / N; k++) { slots[i + k * N] = k || !two ? off + it.v : it.v; this.m.toArray(mats, (i + k * N) * 16); }

      this.tris += (far[it.v].core.index!.count + far[it.v].cards.index!.count) / 3;
    });
    this.batches = [new TreeBatch('vegetation:shrubs:cores', shapes.map((q) => q.core), slots, mats, coreMat, view), new TreeBatch('vegetation:shrubs:leaves', shapes.map((q) => q.cards), slots, mats, cardMat, view)];
    for (const b of this.batches) { b.castShadow = casts; this.root.add(b); } this.casts = casts;
  }
  private casts = false;

  /** one clump in unit space (instance scale ~ PROP): the clipped form in metres, then divided by PROP */
  private static template(v: number, nCards: number, cardScale: number, detail: number, coreK: number) {
    const rnd = mul(v * 7 + 3), [W, H, D] = PROP[v], e = BOXY[v], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
    const c0 = V(0, H * 0.4, 0), hx = W / 2, hz = D / 2;
    // the rounded box along direction d, with slow bumps where shoots grew unevenly
    const surf = (d: THREE.Vector3) => { const hy = d.y > 0 ? H * 0.6 : H * 0.4, k = Math.pow(Math.abs(d.x / hx) ** e + Math.abs(d.y / hy) ** e + Math.abs(d.z / hz) ** e, -1 / e), b = 1 + 0.05 * Math.sin(d.x * 7 + v) * Math.cos(d.z * 6 + d.y * 5 + v * 2); return d.clone().multiplyScalar(k * b); };
    const core = mergeVertices(new THREE.IcosahedronGeometry(1, detail).deleteAttribute('uv').deleteAttribute('normal')), cp = core.attributes.position;
    for (let i = 0; i < cp.count; i++) { const q = surf(V(cp.getX(i), cp.getY(i), cp.getZ(i)).normalize()).multiplyScalar(coreK).add(c0); cp.setXYZ(i, q.x / W, Math.max(0, q.y) / H, q.z / D); }
    core.computeVertexNormals();
    const pos: number[] = [], nrm: number[] = [], uvs: number[] = [], leafv: number[] = [], idx: number[] = [];
    const hulls = LEAF_HULLS.privet[4], faces = [W * D, H * W, H * W, H * D, H * D], sum = faces.reduce((a, b) => a + b);
    for (let i = 0; i < nCards; i++) {
      // a random point on the box's faces (top and sides, by area), pushed onto the rounded form: even cover
      let f = 0; for (let u = rnd() * sum; f < 4 && u > faces[f]; f++) u -= faces[f];
      const a = rnd() * 2 - 1, b = rnd() * 2 - 1, y = -0.38 + ((b + 1) / 2) * 0.98;
      const box = f === 0 ? V(a * hx, H * 0.6, b * hz) : f < 3 ? V(a * hx, y * H, f === 1 ? hz : -hz) : V(f === 3 ? hx : -hx, y * H, a * hz);
      const s0 = surf(box.normalize()), out = V(s0.x / (hx * hx), s0.y / (H * H * 0.3), s0.z / (hz * hz)).normalize();
      const depth = rnd() ** 1.5, shoot = rnd() < (cardScale > 1 ? 0.25 : 0.55), size = SPRIG[v] * cardScale * (0.8 + rnd() * 0.4);
      const P = s0.clone().multiplyScalar(1.03 - depth * 0.2 + (shoot && rnd() < 0.18 ? 0.06 : 0)).add(c0);
      // tv: along the sprig. Shoots grow out and up through the face; the others lie on it, stems up
      const side = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5), tv = shoot ? out.clone().multiplyScalar(0.8).add(V(0, 0.75, 0)).addScaledVector(side, 0.9).normalize() : V(side.x * 1.4, 1, side.z * 1.4).addScaledVector(out, -out.y * 0.9 + 0.12).normalize();
      const cn = shoot ? V().crossVectors(tv, side).normalize() : out.clone().addScaledVector(side, 0.7).normalize();
      const tu = V().crossVectors(tv, cn).normalize(), c = P.clone().addScaledVector(tv, -size * (shoot ? 0.3 : 0.05));
      const tile = Math.floor(rnd() * 4), tu0 = (tile % 2) * 0.5, tv0 = Math.floor(tile / 2) * 0.5, cj = rnd(), hull = hulls[tile], base = pos.length / 3;
      const sh = Math.max(0, 1 - depth * 0.75) * (0.55 + 0.45 * Math.min(1, P.y / (H * 0.7)));
      for (let k = 0; k < hull.length; k += 2) {
        const u = hull[k], w = hull[k + 1], q = c.clone().addScaledVector(tu, (u - 0.5) * size).addScaledVector(tv, (w - 0.5) * size); q.y = Math.max(0.01, q.y);
        const n = out.clone().multiplyScalar(0.75).addScaledVector(q.clone().sub(c0).normalize(), 0.25).addScaledVector(side, 0.35).normalize();
        pos.push(q.x / W, q.y / H, q.z / D); nrm.push(n.x * W, n.y * H, n.z * D); uvs.push(tu0 + u * 0.5, tv0 + w * 0.5); leafv.push(sh, cj, v);
      }
      for (let k = 1; k + 1 < hull.length / 2; k++) idx.push(base, base + k, base + k + 1);
    }
    const cards = new THREE.BufferGeometry();
    cards.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cards.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    cards.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); cards.setAttribute('leafv', new THREE.Float32BufferAttribute(leafv, 3));
    cards.setIndex(idx); cards.computeBoundingSphere();
    return { core, cards };
  }

  private hooked = false;
  update(dt: number, cam: THREE.Vector3, view: ViewSet, turned = false) {
    if (((this.t -= dt) > 0 && !turned) || !this.batches.length) return;
    if (!this.hooked) { this.hooked = true; if (this.mulch) perPass(this.mulch, view); }
    this.t = 0.5;
    const R = RADIUS[this.quality], N = this.items.length, two = NEAR[this.quality] > 0, main: number[] = [], all: number[] = []; let nm = 0, sm = 0;
    for (const pass of [true, false]) this.items.forEach((it, i) => { // seen first, the rest after (view.ts)
      const d = Math.hypot(it.x - cam.x, it.z - cam.z); if (d > R || view.sees(it.x, it.y + it.sy / 2, it.z, Math.max(it.sx, it.sy) * 0.9 + 0.3) !== pass) return;
      const id = two && d >= NEAR_M ? i + N : i; all.push(id); if (pass) { main.push(id); sm++; }
      this.m.compose(this.p.set(it.x, it.y, it.z), this.q.setFromAxisAngle(this.up, it.yaw), this.s.set(it.sx * 1.05, 1, it.sz * 1.35)); this.mulch!.setMatrixAt(nm++, this.m);
    });
    setCounts(this.mulch!, sm, nm); this.mulch!.instanceMatrix.needsUpdate = true;
    // equal shapes side by side; a waist-high hedge past ~100 m is nothing a far cascade could show
    const by = (a: number, b: number) => (a < N ? 0 : 4) + this.items[a % N].v - (b < N ? 0 : 4) - this.items[b % N].v || a - b; main.sort(by); all.sort(by);
    for (const b of this.batches) b.setLists(main, all, this.casts ? all : []);
  }
  private up = new THREE.Vector3(0, 1, 0);
  get draws() { return this.batches.filter((b) => b.visible).length + (this.mulch?.count ? 1 : 0); }
  get count() { return this.items.length; }
}
