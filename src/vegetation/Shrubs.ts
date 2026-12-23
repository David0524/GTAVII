/**
 * Shrub borders (vegetation stream, eye-level pass): clipped privet-like clumps on the lawn side of the Madison Square
 * rails, inside the hoop fences, 1974 Parks Department planting.
 *   shrub    a dark core (squashed icosphere, so the clump never reads see-through) wrapped in outward leaf cards cut
 *            to the elm atlas hulls (small leaves, privet-like), bent normals for volume shading; 2 template variants
 *   layout   per lawn-side rail run in the Madison slice: a clump every ~4.5 m with gaps, kept 1.5 m clear of run ends
 *            (the walks), 0.45-0.8 m in from the fence line (clear of the hoop feet), 0.7-1.1 m tall
 *   draws    4 InstancedMeshes (2 variants x core/cards), refilled within the tier's radius on a 0.5 s tick
 * ?novegshrubs turns it off.
 */
import * as THREE from 'three/webgpu';
import { uniform, texture, uv, vec2, fract, dot, vec3, normalViewGeometry, positionLocal, sin, attribute, float, mix, smoothstep, mx_noise_float, positionWorld } from 'three/tsl';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { applyLampLight } from '../render/lampLight';
import type { QualityName } from '../render/textureTiers';
import { LEAF_HULLS } from './gen/hulls';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { vegUniforms } from './TreeKit';
import { natural, LEAF_OLD } from './foliage';

const SHRUB_FLATCORE = typeof location !== 'undefined' && location.search.includes('vegshrubold'); // ?vegshrubold: flat dark core (A/B)
const SLICE = { minX: -20, maxX: 140, minZ: -280, maxZ: -30 }; // Madison Square
const RADIUS: Record<QualityName, number> = { ultra: 140, high: 90, medium: 60, low: 35 };
const CARDS: Record<QualityName, number> = { ultra: 112, high: 90, medium: 68, low: 44 }; // smaller cards, ~1.7x as many (leaves read at privet scale)
const mul = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

interface Placed { x: number; y: number; z: number; yaw: number; sx: number; sy: number; sz: number; v: number }

export class Shrubs {
  readonly root = new THREE.Group();
  private items: Placed[] = [];
  private meshes: { core: THREE.InstancedMesh; cards: THREE.InstancedMesh }[] = [];
  private t = 0;
  private mulch: THREE.InstancedMesh | null = null;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private s = new THREE.Vector3();
  tris = 0;
  constructor(private quality: QualityName) { this.root.name = 'vegetation:shrubs'; }

  build(rails: number[][], leafTex: THREE.Texture, lawnAt?: (x: number, z: number) => boolean, trunks: number[][] = []) {
    if (!lawnAt) return;
    const nearTrunk = (x: number, z: number) => trunks.some(([tx, tz]) => Math.abs(tx - x) < 1.3 && Math.abs(tz - z) < 1.3 && Math.hypot(tx - x, tz - z) < 1.2);
    rails.forEach(([ax, az, bx, bz], k) => {
      const L = Math.hypot(bx - ax, bz - az); if (L < 3) return;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (mx < SLICE.minX || mx > SLICE.maxX || mz < SLICE.minZ || mz > SLICE.maxZ) return;
      const dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx;
      const side = lawnAt(mx + nx, mz + nz) ? 1 : lawnAt(mx - nx, mz - nz) ? -1 : 0; if (!side) return;
      const rnd = mul(k * 911 + 5);
      // continuous hedge masses (oversight: ~90-100% fill): overlapping clumps every 1.1-1.6 m, gaps only at bed ends and
      // trunks; privet (v 0/1) with runs of low dark box/yew (v 2); taller lilac/forsythia-like specimens at the corners (v 3)
      const boxRun = rnd() < 0.35;
      for (let s = 1.0 + rnd() * 0.4; s < L - 0.9; s += 1.1 + rnd() * 0.5) {
        const off = 0.6 + rnd() * 0.2, x = ax + dx * s + nx * off * side, z = az + dz * s + nz * off * side;
        if (!lawnAt(x, z) || nearTrunk(x, z)) continue;
        const box = boxRun ? rnd() < 0.85 : rnd() < 0.12;
        const w = box ? 1.1 + rnd() * 0.6 : 1.5 + rnd() * 0.9;
        const v = box ? 2 : rnd() < 0.5 ? 0 : 1;
        this.items.push({ x, y: heightAt(x, z) + CURB_HEIGHT + 0.02, z, yaw: Math.atan2(-dz, dx) + (rnd() - 0.5) * 0.3, sx: w, sy: box ? 0.5 + rnd() * 0.2 : 0.65 + rnd() * 0.35, sz: box ? 0.7 + rnd() * 0.2 : 0.8 + rnd() * 0.25, v });
      }
      for (const s of [0.9, L - 0.9]) {
        if (rnd() > 0.6) continue;
        const x = ax + dx * s + nx * 0.9 * side, z = az + dz * s + nz * 0.9 * side;
        if (!lawnAt(x, z) || nearTrunk(x, z)) continue;
        this.items.push({ x, y: heightAt(x, z) + CURB_HEIGHT + 0.02, z, yaw: rnd() * 6.28, sx: 1.4 + rnd() * 0.6, sy: 1.7 + rnd() * 0.7, sz: 1.3 + rnd() * 0.5, v: 3 });
      }
    });
    if (!this.items.length) return;

    leafTex.wrapS = leafTex.wrapT = THREE.ClampToEdgeWrapping;
    // cards: elm leaf clusters, darkened and cooled toward privet; bent normals (no back-face flip), lamp field at night
    const cardMat = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide, alphaTest: 0.5 });
    const tx = texture(leafTex, uv());
    const tint = attribute('shade', 'float');
    // per-leaf variation (oversight: cards read slightly glossy and uniform): a card-level hash plus leaf-scale noise in
    // atlas space shifts value and hue (yellower / bluer leaves), and the scan's baked highlights are compressed
    const jit = attribute('jit', 'float'), ln = mx_noise_float(vec3(uv().mul(14), jit.mul(31)));
    const lum = dot(tx.rgb, vec3(0.2126, 0.7152, 0.0722));
    const sc = natural(tx.rgb, 'elm'), PRIVET = LEAF_OLD ? vec3(0.62, 0.74, 0.5) : vec3(0.68, 0.72, 0.66);
    const leaf = SHRUB_FLATCORE ? sc : sc.mul(float(1).sub(smoothstep(0.18, 0.5, lum).mul(0.3)))
      .mul(mix(vec3(1.06, 1.04, 0.86), vec3(0.9, 0.97, 1.08), jit.add(ln.mul(0.5)).clamp(0, 1)))
      .mul(float(0.86).add(jit.mul(0.18)).add(ln.mul(0.08)));
    // tint and depth range as uniforms: the three hedge materials share one program
    const hedge = (c: [number, number, number], lo: number, hi: number) => leaf.mul(uniform(new THREE.Vector3(...c))).mul(mix(uniform(lo), uniform(hi), tint)) as never;
    cardMat.colorNode = hedge(LEAF_OLD ? [0.62, 0.74, 0.5] : [0.68, 0.72, 0.66], 0.7, 1.05);
    cardMat.opacityNode = tx.a;
    cardMat.normalNode = normalViewGeometry;
    // a little sway in the outer cards (shared wind uniforms)
    const sway = sin((vegUniforms.time as never as ReturnType<typeof float>).mul(1.7).add(positionLocal.x.mul(2.3))).mul(0.012).mul(vegUniforms.wind as never as ReturnType<typeof float>).mul(tint);
    cardMat.positionNode = positionLocal.add(vec3(sway, 0, sway.mul(0.6)));
    applyLampLight(cardMat as never);
    const coreMat = new THREE.MeshLambertNodeMaterial();
    // the core reads as leaf mass, not a dark ball: two world-space projections of one atlas tile, dark gaps between leaves
    const leafAt = (q: never) => texture(leafTex, fract(q).mul(0.5));
    const la = leafAt(vec2(positionWorld.x.add(positionWorld.z), positionWorld.y.mul(1.2)).mul(2.6) as never);
    const lb = leafAt(vec2(positionWorld.x.sub(positionWorld.z), positionWorld.y).mul(2.2).add(0.37) as never);
    const gap = vec3(0.03, 0.042, 0.022);
    const leafCol = (t: typeof la) => mix(gap, natural(t.rgb, 'elm').mul(PRIVET).mul(0.62), t.a);
    coreMat.colorNode = SHRUB_FLATCORE ? gap : leafCol(la).max(leafCol(lb));
    applyLampLight(coreMat as never);

    // box/yew: darker, bluer, denser; lilac/forsythia-like: lighter and looser
    const boxMat = cardMat.clone(); boxMat.colorNode = hedge(LEAF_OLD ? [0.42, 0.55, 0.4] : [0.46, 0.54, 0.52], 0.65, 1);
    const tallMat = cardMat.clone(); tallMat.colorNode = hedge(LEAF_OLD ? [0.75, 0.86, 0.6] : [0.82, 0.85, 0.74], 0.7, 1.05);
    const mats = [cardMat, cardMat, boxMat, tallMat];
    // mulch under every clump: dark bed soil with leaf flecks, so the clumps sit in the ground (oversight)
    const mulchMat = new THREE.MeshLambertNodeMaterial({ polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const fleck = smoothstep(0.55, 0.75, mx_noise_float(vec3(positionWorld.x.mul(9), 4.1, positionWorld.z.mul(9))));
    mulchMat.colorNode = mix(vec3(0.05, 0.038, 0.027), vec3(0.16, 0.12, 0.07), fleck.mul(0.6));
    applyLampLight(mulchMat as never);
    this.mulch = new THREE.InstancedMesh(new THREE.CircleGeometry(0.62, 16).rotateX(-Math.PI / 2).translate(0, 0.035, 0), mulchMat, this.items.length);
    this.mulch.count = 0; this.mulch.frustumCulled = false; this.mulch.receiveShadow = true; this.mulch.name = 'vegetation:shrubs:mulch'; this.root.add(this.mulch);
    const counts = [0, 0, 0, 0]; for (const it of this.items) counts[it.v]++;
    const cap = Math.max(1, ...counts); // one capacity, one program per material kind (the count is part of the shader, see TreeField)
    for (let v = 0; v < 4; v++) {
      const { core, cards } = Shrubs.template(v, v === 2 ? Math.round(CARDS[this.quality] * 1.3) : v === 3 ? Math.round(CARDS[this.quality] * 0.8) : CARDS[this.quality], v === 2 ? 0.7 : v === 3 ? 1.35 : 1);
      const c = new THREE.InstancedMesh(core, coreMat, cap), d = new THREE.InstancedMesh(cards, mats[v], cap);
      for (const im of [c, d]) { im.count = 0; im.frustumCulled = false; im.receiveShadow = true; im.castShadow = this.quality === 'ultra' || this.quality === 'high'; im.name = `vegetation:shrubs:${v}`; this.root.add(im); }
      this.meshes.push({ core: c, cards: d });
      this.tris += counts[v] * ((core.index!.count + cards.index!.count) / 3);
    }
  }

  /** a unit clump (1 m wide, 1 m tall, 1 m deep before instance scale): core + outward cards */
  private static template(seed: number, nCards: number, cardScale = 1) {
    const rnd = mul(seed * 7 + 3);
    const core = mergeVertices(new THREE.IcosahedronGeometry(0.5, 1).deleteAttribute('uv').scale(0.92, 0.85, 0.88).translate(0, 0.45, 0)); core.computeVertexNormals();
    const pos: number[] = [], nrm: number[] = [], uvs: number[] = [], shade: number[] = [], jits: number[] = [], idx: number[] = [];
    const hulls = LEAF_HULLS.elm[4];
    for (let i = 0; i < nCards; i++) {
      // Fibonacci points on the upper ~85% of an ellipsoid shell, jittered; flat bottom stays tucked into the core
      const t = (i + 0.5) / nCards, phi = Math.acos(1 - 1.7 * t), th = i * 2.39996 + rnd() * 0.4;
      const r = 0.5 * (0.92 + rnd() * 0.16);
      const c = new THREE.Vector3(Math.sin(phi) * Math.cos(th) * r, Math.cos(phi) * r * 0.85 + 0.45, Math.sin(phi) * Math.sin(th) * r);
      const out = new THREE.Vector3(c.x, (c.y - 0.45) * 1.2, c.z).normalize();
      const cn = out.clone().multiplyScalar(0.8).add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5 + 0.3, rnd() - 0.5)).normalize();
      let tu = new THREE.Vector3().crossVectors(cn, Math.abs(cn.y) < 0.95 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize();
      const roll = rnd() * Math.PI * 2, bu = new THREE.Vector3().crossVectors(cn, tu);
      tu = tu.multiplyScalar(Math.cos(roll)).add(bu.multiplyScalar(Math.sin(roll))).normalize();
      const tv = new THREE.Vector3().crossVectors(cn, tu);
      const size = (0.22 + rnd() * 0.09) * cardScale, tile = Math.floor(rnd() * 4), tu0 = (tile % 2) * 0.5, tv0 = Math.floor(tile / 2) * 0.5;
      const cj = rnd();
      const hull = hulls[tile], base = pos.length / 3, sh = 0.4 + 0.6 * Math.max(0, out.y * 0.5 + 0.5);
      for (let k = 0; k < hull.length; k += 2) {
        const u = hull[k], vv = hull[k + 1];
        const p = c.clone().addScaledVector(tu, (u - 0.5) * size).addScaledVector(tv, (vv - 0.5) * size);
        const vn = cn.clone().multiplyScalar(0.35).add(p.clone().sub(new THREE.Vector3(0, 0.45, 0)).normalize().multiplyScalar(0.65)).normalize();
        pos.push(p.x, p.y, p.z); nrm.push(vn.x, vn.y, vn.z); uvs.push(tu0 + u * 0.5, tv0 + vv * 0.5); shade.push(sh); jits.push(cj);
      }
      for (let k = 1; k + 1 < hull.length / 2; k++) idx.push(base, base + k, base + k + 1);
    }
    const cards = new THREE.BufferGeometry();
    cards.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    cards.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    cards.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    cards.setAttribute('shade', new THREE.Float32BufferAttribute(shade, 1));
    cards.setAttribute('jit', new THREE.Float32BufferAttribute(jits, 1));
    cards.setIndex(idx); cards.computeBoundingSphere();
    return { core, cards };
  }

  update(dt: number, cam: THREE.Vector3) {
    if ((this.t -= dt) > 0 || !this.meshes.length) return;
    this.t = 0.5;
    const R = RADIUS[this.quality], up = new THREE.Vector3(0, 1, 0), n = [0, 0, 0, 0]; let nm = 0;
    for (const it of this.items) {
      if (Math.hypot(it.x - cam.x, it.z - cam.z) > R) continue;
      this.m.compose(this.p.set(it.x, it.y, it.z), this.q.setFromAxisAngle(up, it.yaw), this.s.set(it.sx, it.sy, it.sz));
      const ms = this.meshes[it.v]; ms.core.setMatrixAt(n[it.v], this.m); ms.cards.setMatrixAt(n[it.v], this.m); n[it.v]++;
      if (this.mulch) { this.m.compose(this.p, this.q, this.s.set(it.sx * 1.1, 1, it.sz * 1.15)); this.mulch.setMatrixAt(nm++, this.m); }
    }
    if (this.mulch) { this.mulch.count = nm; this.mulch.visible = nm > 0; this.mulch.instanceMatrix.needsUpdate = true; }
    this.meshes.forEach((ms, v) => { for (const im of [ms.core, ms.cards]) { im.count = n[v]; im.visible = n[v] > 0; im.instanceMatrix.needsUpdate = true; } });
  }
  get draws() { return this.meshes.reduce((a, ms) => a + (ms.core.count ? 2 : 0), 0) + (this.mulch?.count ? 1 : 0); }
  get count() { return this.items.length; }
}
