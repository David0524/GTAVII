/**
 * Ivy (vegetation stream, eye-level pass): English ivy where it plausibly survives in Madison Square, 1974: patches
 * climbing the hoop fences on shaded, north-facing sides, and up the bases of park lamp posts under the canopy.
 *   atlas   tools/vegetation/ivy.py from ambientCG LeafSet017 (CC0): climbing sprigs (tiles 0, 1), ground mats (2, 3)
 *   hoops   per Madison rail side facing north (-z) or under a crown: sparse 0.6-1.4 m patches, a climbing card on the
 *           hoop line (0.3-0.45 m, the hoops are 0.45 m) plus a low mat at its foot
 *   lamps   park lamps within 6 m of a tree: a low leafy skirt at the foot, outside the plinth (the
 *           climbing sleeves are parked behind ?vegivylamp=1)
 *   draw    one merged mesh, hidden when the camera is far from the park. ?novegivy turns it off.
 */
import * as THREE from 'three/webgpu';
import { soak } from './wet';
import { texture, vec2, float, attribute, uv, normalize, cameraViewMatrix, vec4 } from 'three/tsl';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { applyLampLight } from '../render/lampLight';
import type { QualityName } from '../render/textureTiers';

const LAMP_SLEEVES = typeof location !== 'undefined' && location.search.includes('vegivylamp=1');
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
          // leafy mats woven through the hoops: overlapping 0.5 m cards of the ground-mat tiles on both faces, lower toward the ends
          // of the patch, and spilling onto the soil (single stem sprays read as curled ribbons, 2026-12-23)
          void x1; void z1;
          const N = Math.max(3, Math.round(len / 0.2));
          for (let i = 0; i < N; i++) {
            const u = (i + rnd() * 0.6) / N, c = s + u * len, w = 0.24 + rnd() * 0.06, a = (rnd() - 0.5) * 0.12, f = (i % 2 ? 1 : -1) * (0.02 + rnd() * 0.05);
            const h = (0.3 + rnd() * 0.16) * (1 - 0.55 * Math.abs(u * 2 - 1)), px = (d: number, o: number): [number, number] => [ax + dx * d + nx * o, az + dz * d + nz * o];
            card(...px(c - w, f + a), ...px(c + w, f - a), h, 2 + (i % 2));
            if (rnd() < 0.7) { const g = (0.08 + rnd() * 0.12) * sgn; card(...px(c - w, g + a), ...px(c + w, g - a), h * 0.45, 3 - (i % 2)); }
          }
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
      // eight narrow sleeves all round (the climbing tiles are narrow sprays: wide sleeves read sparse), tallest on one
      // side (oversight: a single clump read one-sided)
      const sleeve = (ac: number, span: number, r: number, h: number, t: number, lift = 0) => {
        for (let k = 0; k < 4; k++) {
          const aa = ac - span / 2 + (span * k) / 4, ab = ac - span / 2 + (span * (k + 1)) / 4;
          card(x + Math.cos(aa) * r, z + Math.sin(aa) * r, x + Math.cos(ab) * r, z + Math.sin(ab) * r, h, t, k / 4, (k + 1) / 4, lift);
        }
      };
      // narrow sleeves (a whole 0.5 m tile over ~0.2 m of arc) so the narrow sprays pack into a clump
      // climbing sleeves parked (oversight: they read as streaks on the post, not leaves); a modeled leaf clump later.
      // ?vegivylamp=1 keeps them for review.
      if (LAMP_SLEEVES) for (let i = 0; i < 8; i++) {
        const ac = a0 + (i / 8) * Math.PI * 2 + (rnd() - 0.5) * 0.3, tall = Math.max(0, Math.cos((i / 8) * Math.PI * 2)); // tallest toward a0
        sleeve(ac, 0.95 + rnd() * 0.2, 0.205 + (i % 3) * 0.01, 0.24 + tall * 0.32 + rnd() * 0.08, i % 2);
      }
      // leafy skirt where the post meets the soil: a curved band of the ground-mat tiles all round
      for (let i = 0; i < 3; i++) sleeve(a0 + (i / 3) * Math.PI * 2, 2.3, 0.245, 0.17, 2 + (i % 2), -0.02);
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
    // atlas 2x2; flipped at encode (tools/textures/ktx2.ts, the shared convention): image row 0 at the top (v near 1).
    // Checked with the whole atlas on a standard PlaneGeometry (v=0 at the bottom): the climbing tiles come out on top.
    const tx = texture(tex, vec2(col.add(u0.x).div(2), float(1).sub(row.add(1).div(2)).add(u0.y.div(2))));
    // the sprays are narrow: at eye-level distances a tile lands on ~60 px, so the mips average stems with the clear
    // background and alphaTest 0.5 ate them. Boost alpha a little (1.6x: the cut at ~0.3 of the mip's coverage)
    mat.colorNode = tx.rgb.div(tx.a.max(0.2)).min(1).mul(soak(0.8)); mat.opacityNode = tx.a.mul(1.6);
    mat.normalNode = normalize(cameraViewMatrix.mul(vec4(0.3, 1, 0.2, 0)).xyz);
    applyLampLight(mat as never);
    const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; mesh.name = 'vegetation:ivy';
    this.root.add(mesh); this.tris = idx.length / 3;
  }

  update(cam: THREE.Vector3) { this.root.visible = Math.hypot(cam.x - CENTRE.x, cam.z - CENTRE.y) < RADIUS[this.quality]; }
}
