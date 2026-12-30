/**
 * Flower beds (vegetation stream, eye-level pass): bedding plants by the Madison Square walk mouths, June 1974.
 *   where    at each end of a contiguous rail run in the Madison slice (an end no other rail shares is a gap at a walk),
 *            on the lawn side: an oval bed ~3 x 1.4 m along the fence, 1.3 m in from it
 *   what     tools/vegetation/flowers.py atlas from Poly Haven CC0 plant scans: marigold-like, vinca, geranium-like,
 *            mixed. Each bed: one variety in the middle, another as the border; crossed cards on a jittered 0.2 m grid
 *   soil     an oval of damp, dark bed soil under the plants
 *   draws    2 (soil, plants); hidden when the camera is far from the park. ?novegflowers turns it off.
 */
import * as THREE from 'three/webgpu';
import { soak } from './wet';
import { texture, uv, vec2, vec3, float, attribute, mx_noise_float, positionWorld, normalize, cameraViewMatrix, vec4, smoothstep } from 'three/tsl';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { applyLampLight } from '../render/lampLight';
import type { QualityName } from '../render/textureTiers';

const SLICE = { minX: -20, maxX: 140, minZ: -280, maxZ: -30 };
const CENTRE = new THREE.Vector2(60, -155);
const RADIUS: Record<QualityName, number> = { ultra: 260, high: 220, medium: 180, low: 150 }; // from the park centre
const mul = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export class FlowerBeds {
  readonly root = new THREE.Group();
  beds = 0; plants = 0; tris = 0;
  constructor(private quality: QualityName) { this.root.name = 'vegetation:flowers'; }

  build(rails: number[][], tex: THREE.Texture, lawnAt: (x: number, z: number) => boolean) {
    const key = (x: number, z: number) => `${Math.round(x * 2)},${Math.round(z * 2)}`;
    const ends = new Map<string, number>();
    const inSlice = (r: number[]) => { const mx = (r[0] + r[2]) / 2, mz = (r[1] + r[3]) / 2; return mx > SLICE.minX && mx < SLICE.maxX && mz > SLICE.minZ && mz < SLICE.maxZ; };
    for (const r of rails) if (inSlice(r)) for (const [x, z] of [[r[0], r[1]], [r[2], r[3]]]) ends.set(key(x, z), (ends.get(key(x, z)) ?? 0) + 1);
    const beds: { x: number; z: number; yaw: number; a: number; b: number; inner: number; outer: number }[] = [];
    rails.forEach((r, k) => {
      if (!inSlice(r)) return;
      const [ax, az, bx, bz] = r, L = Math.hypot(bx - ax, bz - az); if (L < 2) return;
      const dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx, mx = (ax + bx) / 2, mz = (az + bz) / 2;
      const side = lawnAt(mx + nx * 1.3, mz + nz * 1.3) ? 1 : lawnAt(mx - nx * 1.3, mz - nz * 1.3) ? -1 : 0; if (!side) return;
      const rnd = mul(k * 313 + 7);
      for (const [ex, ez, dir] of [[ax, az, 1], [bx, bz, -1]] as const) {
        if ((ends.get(key(ex, ez)) ?? 0) !== 1) continue; // shared with the next run: not a walk mouth
        const x = ex + dx * dir * 1.8 + nx * side * 1.3, z = ez + dz * dir * 1.8 + nz * side * 1.3;
        if (!lawnAt(x, z) || beds.some((b) => Math.hypot(b.x - x, b.z - z) < 4)) continue;
        const v = Math.floor(rnd() * 4);
        beds.push({ x, z, yaw: Math.atan2(-dz, dx), a: 1.4 + rnd() * 0.4, b: 0.6 + rnd() * 0.15, inner: v, outer: (v + 1 + Math.floor(rnd() * 3)) % 4 });
      }
    });
    if (!beds.length) return;
    this.beds = beds.length;

    // soil ovals
    const soilGeo = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2);
    const soilMat = new THREE.MeshLambertNodeMaterial({ polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const sn = mx_noise_float(vec3(positionWorld.x.mul(3.0), 1.7, positionWorld.z.mul(3.0))).mul(0.5).add(0.5);
    soilMat.colorNode = vec3(0.07, 0.052, 0.036).mul(sn.mul(0.35).add(0.8)).mul(soak(0.55));
    applyLampLight(soilMat as never);
    const soil = new THREE.InstancedMesh(soilGeo, soilMat, beds.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    beds.forEach((b, i) => { soil.setMatrixAt(i, m.compose(p.set(b.x, heightAt(b.x, b.z) + CURB_HEIGHT + 0.045, b.z), q.setFromAxisAngle(up, b.yaw), s.set(b.a + 0.12, 1, b.b + 0.12))); });
    soil.receiveShadow = true; soil.name = 'vegetation:flowers:soil'; soil.computeBoundingSphere(); this.root.add(soil);

    // plants: crossed cards, 0.3 m wide x 0.28 m tall
    const W = 0.3, H = 0.28;
    const a = new THREE.PlaneGeometry(W, H).translate(0, H / 2, 0), b = a.clone().rotateY(Math.PI / 2);
    const g = new THREE.BufferGeometry();
    const na = a.toNonIndexed(), nb = b.toNonIndexed();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...na.attributes.position.array, ...nb.attributes.position.array], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([...na.attributes.uv.array, ...nb.attributes.uv.array], 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill([0, 1, 0]).flat(), 3));
    const items: number[][] = [];
    beds.forEach((bd, bi) => {
      const rnd = mul(bi * 97 + 3), c = Math.cos(bd.yaw), sn2 = Math.sin(bd.yaw);
      for (let u = -bd.a; u <= bd.a; u += 0.2) for (let v = -bd.b; v <= bd.b; v += 0.2) {
        const ju = u + (rnd() - 0.5) * 0.12, jv = v + (rnd() - 0.5) * 0.12, e = (ju / bd.a) ** 2 + (jv / bd.b) ** 2;
        if (e > 1) continue;
        const x = bd.x + ju * c + jv * sn2, z = bd.z - ju * sn2 + jv * c;
        items.push([x, heightAt(x, z) + CURB_HEIGHT + 0.04, z, rnd() * Math.PI, 0.8 + rnd() * 0.45, e > 0.55 ? bd.outer : bd.inner]);
      }
    });
    const tile = new THREE.InstancedBufferAttribute(new Float32Array(items.length), 1); g.setAttribute('iTile', tile);
    const mat = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide, alphaTest: 0.5 });
    const t = attribute('iTile', 'float'), u0 = uv();
    // atlas 2x2; flipped at encode (tools/textures/ktx2.ts): image row 0 at the top (v near 1)
    const col = t.mod(2), row = t.div(2).floor();
    const tx = texture(tex, vec2(col.add(u0.x).div(2), float(1).sub(row.add(1).div(2)).add(u0.y.div(2))));
    mat.colorNode = tx.rgb.mul(smoothstep(0.0, 0.45, u0.y).mul(0.35).add(0.65)).mul(soak(0.85)); // darker at the base (self-shade)
    mat.opacityNode = tx.a;
    mat.normalNode = normalize(cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz);
    applyLampLight(mat as never);
    const plants = new THREE.InstancedMesh(g, mat, items.length);
    items.forEach(([x, y, z, yaw, sc, tl], i) => { plants.setMatrixAt(i, m.compose(p.set(x, y, z), q.setFromAxisAngle(up, yaw), s.set(sc, sc * (0.85 + (i % 7) * 0.05), sc))); tile.setX(i, tl); });
    plants.receiveShadow = true; plants.castShadow = this.quality === 'high' || this.quality === 'ultra'; plants.name = 'vegetation:flowers:plants'; plants.computeBoundingSphere();
    this.root.add(plants);
    this.plants = items.length; this.tris = items.length * 4 + beds.length * 24;
  }

  update(cam: THREE.Vector3) {
    this.root.visible = Math.hypot(cam.x - CENTRE.x, cam.z - CENTRE.y) < RADIUS[this.quality];
  }
}
