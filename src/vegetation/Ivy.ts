/**
 * Ivy (vegetation stream, eye-level pass): English ivy where it plausibly survives in Madison Square, 1974: patches
 * climbing the hoop fences on shaded, north-facing sides, and up the bases of park lamp posts under the canopy.
 *   atlas   tools/vegetation/ivy.py from ambientCG LeafSet017 (CC0): climbing sprigs (tiles 0, 1), ground mats (2, 3)
 *   hoops   per Madison rail side facing north (-z) or under a crown: sparse 0.6-1.4 m patches, a climbing card on the
 *           hoop line (0.3-0.45 m, the hoops are 0.45 m) plus a low mat at its foot
 *   lamps   park lamps within 6 m of a tree: three curved sleeves of climbing sprays (35-60 cm) around the post, outside
 *           its plinth, and a low leafy skirt at the foot
 *   draw    one merged mesh, hidden when the camera is far from the park. ?novegivy turns it off.
 */
import * as THREE from 'three/webgpu';
import { texture, vec2, attribute, uv, normalize, cameraViewMatrix, vec4 } from 'three/tsl';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { applyLampLight } from '../render/lampLight';
import type { QualityName } from '../render/textureTiers';

const SLICE = { minX: -20, maxX: 140, minZ: -280, maxZ: -30 };
const CENTRE = new THREE.Vector2(60, -155);
const RADIUS: Record<QualityName, number> = { ultra: 260, high: 220, medium: 180, low: 150 };
const mul = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export class Ivy {
  readonly root = new THREE.Group();
  patches = 0; tris = 0;
  constructor(private quality: QualityName) { this.root.name = 'vegetation:ivy'; }

  build(rails: number[][], lamps: number[][], trees: number[][], tex: THREE.Texture) {
    const inSlice = (x: number, z: number) => x > SLICE.minX && x < SLICE.maxX && z > SLICE.minZ && z < SLICE.maxZ;
    const shaded = (x: number, z: number, r = 6) => trees.some(([tx, tz, h]) => h >= 13 && Math.abs(tx - x) < r && Math.abs(tz - z) < r && Math.hypot(tx - x, tz - z) < r);
    const pos: number[] = [], uvs: number[] = [], til: number[] = [], idx: number[] = [];
    // a vertical card from (x0,z0) to (x1,z1), bottom at the ground, tile t
    const card = (x0: number, z0: number, x1: number, z1: number, h: number, t: number, u0 = 0, u1 = 1, lift = 0) => {
      const b = pos.length / 3, y0 = heightAt(x0, z0) + CURB_HEIGHT - 0.01 + lift, y1 = heightAt(x1, z1) + CURB_HEIGHT - 0.01 + lift;
      pos.push(x0, y0, z0, x1, y1, z1, x1, y1 + h, z1, x0, y0 + h, z0);
      uvs.push(u0, 0, u1, 0, u1, 1, u0, 1); til.push(t, t, t, t);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    };
    rails.forEach(([ax, az, bx, bz], k) => {
      const mx = (ax + bx) / 2, mz = (az + bz) / 2; if (!inSlice(mx, mz)) return;
      const L = Math.hypot(bx - ax, bz - az); if (L < 1) return;
      const dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx, rnd = mul(k * 577 + 11);
      for (const sgn of [1, -1]) {
        const northSide = nz * sgn < -0.5, shade = shaded(mx, mz);
        const p = northSide && shade ? 0.7 : northSide || shade ? 0.35 : 0; if (!p) continue;
        for (let s = 0.3; s < L - 0.6; s += 2.4 + rnd() * 2) {
          if (rnd() > p) continue;
          const len = 0.6 + rnd() * 0.8, off = 0.03 * sgn; if (s + len > L) break;
          const x0 = ax + dx * s + nx * off, z0 = az + dz * s + nz * off, x1 = x0 + dx * len, z1 = z0 + dz * len;
          card(x0, z0, x1, z1, 0.3 + rnd() * 0.15, rnd() < 0.5 ? 0 : 1);
          const m = 0.12 * sgn; card(x0 + nx * m, z0 + nz * m, x1 + nx * m, z1 + nz * m, 0.16, rnd() < 0.5 ? 2 : 3);
          this.patches++;
        }
      }
    });
    lamps.forEach(([x, z], k) => {
      if (!inSlice(x, z) || !shaded(x, z)) return;
      const rnd = mul(k * 131 + 3); if (rnd() > 0.6) return;
      // climbing sprays: curved sleeves hugging the post (outside its plinth: kit parklamp, r 0.22 to 8 cm, 0.17-0.19 with flutes to 0.5 m), so the atlas keeps its aspect
      // (a 0.5 m tile over ~0.35 m of arc) and the stems climb 35-60 cm; a low leafy skirt where the post meets the soil
      const a0 = rnd() * 6.28;
      for (let i = 0; i < 3; i++) {
        const ac = a0 + (i / 3) * Math.PI * 2 + (rnd() - 0.5) * 0.6, span = 1.7 + rnd() * 0.5, r = 0.205 + i * 0.012, h = 0.4 + rnd() * 0.25, t = (i + Math.floor(rnd() * 2)) % 2;
        for (let k = 0; k < 4; k++) {
          const aa = ac - span / 2 + (span * k) / 4, ab = ac - span / 2 + (span * (k + 1)) / 4;
          card(x + Math.cos(aa) * r, z + Math.sin(aa) * r, x + Math.cos(ab) * r, z + Math.sin(ab) * r, h, t, k / 4, (k + 1) / 4);
        }
      }
      for (let i = 0; i < 4; i++) {
        const a = a0 + 0.8 + (i / 4) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = 0.31, w = 0.2;
        card(x + c * r - s * w, z + s * r + c * w, x + c * r + s * w, z + s * r - c * w, 0.14, 2 + (i % 2));
      }
      this.patches++;
    });
    if (!idx.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setAttribute('tile', new THREE.Float32BufferAttribute(til, 1));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill([0, 1, 0]).flat(), 3));
    g.setIndex(idx); g.computeBoundingSphere();
    const mat = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide, alphaTest: 0.5 });
    const t = attribute('tile', 'float'), u0 = uv(), col = t.mod(2), row = t.div(2).floor();
    // atlas 2x2 sampled in image orientation (v = image y / height, row 0 at v 0): a tile's bottom edge is v = (row+1)/2.
    // The first version assumed a flip at encode and sampled the wrong half upside down, so almost no texel passed alphaTest.
    const tx = texture(tex, vec2(col.add(u0.x).div(2), row.add(1).div(2).sub(u0.y.div(2))));
    mat.colorNode = tx.rgb; mat.opacityNode = tx.a;
    mat.normalNode = normalize(cameraViewMatrix.mul(vec4(0.3, 1, 0.2, 0)).xyz);
    applyLampLight(mat as never);
    const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; mesh.name = 'vegetation:ivy';
    this.root.add(mesh); this.tris = idx.length / 3;
  }

  update(cam: THREE.Vector3) { this.root.visible = Math.hypot(cam.x - CENTRE.x, cam.z - CENTRE.y) < RADIUS[this.quality]; }
}
