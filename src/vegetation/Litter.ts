/**
 * Litter drift (vegetation stream): dried leaves and 1974 street litter blown against the park fences, on both sides of
 * every parks.json rail. One merged strip mesh (2 quads per rail, ~6k tris city-wide), one draw, every tier.
 *   strips  0.6 m wide from the fence line, on the ground (lawn and sidewalk both sit CURB_HEIGHT above the road)
 *   shader  a 0.5 m cell grid along each strip, two staggered layers; each cell picks one atlas cell (leaf clump or
 *           street litter, tools/vegetation/litter.py), rotated and flipped, kept with a probability that falls away
 *           from the fence. The sidewalk side gets more street litter, the lawn side mostly leaves.
 * Where a fence stands at the kerb (public/vegetation/railsides.bin, baked by tools/vegetation/lawns.ts) the road side
 * drops to road level: litter in the gutter against the kerb.
 * ?noveglitter turns it off; ?vegdbg=litter draws the strips flat.
 */
import * as THREE from 'three/webgpu';
import { texture, attribute, vec2, vec3, float, floor, fract, smoothstep, mx_cell_noise_float, positionWorld, cameraPosition, length, dFdx, dFdy, normalize, cameraViewMatrix, vec4 } from 'three/tsl';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { applyLampLight } from '../render/lampLight';

const W = 0.6; // strip width (m)
const CELL = 0.5; // one atlas cell covers 0.5 m of ground

export class LitterDrift {
  readonly root = new THREE.Group();
  tris = 0;
  constructor() { this.root.name = 'vegetation:litter'; }

  build(rails: number[][], tex: THREE.Texture, lawnAt?: (x: number, z: number) => boolean, roadSides?: Uint8Array) {
    const pos: number[] = [], st: number[] = [], side: number[] = [], idx: number[] = [];
    rails.forEach(([ax, az, bx, bz], k) => {
      let x0 = ax, z0 = az, x1 = bx, z1 = bz; const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.5) return;
      const nx = -(z1 - z0) / L, nz = (x1 - x0) / L, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      // the same 0.15 m clamp into the lawn as ParkDressing, so the drift starts at the fence's feet
      const ls = lawnAt ? (lawnAt(mx + nx, mz + nz) ? 1 : lawnAt(mx - nx, mz - nz) ? -1 : 0) : 0;
      x0 += nx * 0.15 * ls; z0 += nz * 0.15 * ls; x1 += nx * 0.15 * ls; z1 += nz * 0.15 * ls;
      const s0 = (ax * 7.31 + az * 3.17) % 97; // per-run offset so neighbouring runs don't repeat
      for (const sgn of [1, -1]) {
        const onLawn = ls !== 0 && sgn === ls ? 1 : 0;
        // a road on this side: the fence stands at the kerb, so this is gutter litter down at road level
        const road = roadSides ? (roadSides[k] & (sgn === 1 ? 1 : 2)) !== 0 : false;
        const kind = onLawn ? 1 : road ? 2 : 0;
        const dy = onLawn ? 0.045 : road ? 0.02 - CURB_HEIGHT : 0.025;
        const base = pos.length / 3;
        for (const [px, pz, s, t] of [[x0, z0, 0, 0], [x1, z1, L, 0], [x0 + nx * W * sgn, z0 + nz * W * sgn, 0, W], [x1 + nx * W * sgn, z1 + nz * W * sgn, L, W]]) {
          pos.push(px, heightAt(px, pz) + CURB_HEIGHT + dy, pz); st.push(s0 + s, t); side.push(kind);
        }
        idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
      }
    });
    if (!idx.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute('st', new THREE.Float32BufferAttribute(st, 2));
    g.setAttribute('side', new THREE.Float32BufferAttribute(side, 1));
    g.setIndex(idx); g.computeBoundingSphere();
    this.tris = idx.length / 3;

    const mat = new THREE.MeshLambertNodeMaterial({ alphaTest: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const S = attribute('st', 'vec2'), kind = attribute('side', 'float'); // 0 sidewalk, 1 lawn, 2 gutter
    const sv = S.div(CELL); // cell space
    // explicit gradients from the continuous coordinate: no mip blow-up at the cell seams
    const gx = dFdx(sv).div(4), gy = dFdy(sv).div(4);
    // share of street litter (vs leaf clumps): sidewalk 0.4, lawn 0.12, gutter 0.6
    const streetP = kind.lessThan(0.5).select(float(0.4), kind.lessThan(1.5).select(float(0.12), float(0.6)));
    const layer = (k: number) => {
      const c = sv.add(vec2(k * 0.5, 0)), ci = floor(c), f = fract(c);
      const id = vec3(ci.x, ci.y, k * 13 + 1);
      const r0 = mx_cell_noise_float(id), r1 = mx_cell_noise_float(id.add(vec3(0, 0, 101))), r2 = mx_cell_noise_float(id.add(vec3(0, 0, 211))), r3 = mx_cell_noise_float(id.add(vec3(0, 0, 307)));
      const cellIdx = r0.lessThan(streetP).select(floor(r1.mul(8)).add(8), floor(r1.mul(8)));
      // rotate by quarter turns and flip (r3), so 16 cells read as many more
      const q = floor(r3.mul(4));
      const fr = q.lessThan(1).select(f, q.lessThan(2).select(vec2(f.y, float(1).sub(f.x)), q.lessThan(3).select(vec2(float(1).sub(f.x), float(1).sub(f.y)), vec2(float(1).sub(f.y), f.x))));
      const col = cellIdx.sub(floor(cellIdx.div(4)).mul(4)), row = floor(cellIdx.div(4));
      const auv = vec2(col.add(fr.x).div(4), float(3).sub(row).add(fr.y).div(4));
      const tx = texture(tex, auv).grad(gx, gy);
      // keep: most cells at the fence, fewer further out (ci.y is 0 for the first 0.5 m, 1 beyond)
      const keep = r2.lessThan(ci.y.lessThan(0.5).select(float(0.8), float(0.3)));
      return { rgb: tx.rgb, a: keep.select(tx.a, float(0)) };
    };
    const L0 = layer(0), L1 = layer(1);
    const camD = length(positionWorld.sub(cameraPosition));
    const fade = smoothstep(float(W), float(W * 0.55), S.y).mul(smoothstep(80, 55, camD));
    const dbg = typeof location !== 'undefined' && location.search.includes('vegdbg=litter');
    mat.colorNode = dbg ? vec3(1, 0, 1) : L0.a.greaterThan(0.5).select(L0.rgb, L1.rgb);
    mat.opacityNode = dbg ? float(1) : L0.a.max(L1.a).mul(fade);
    mat.normalNode = normalize(cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz); // lying flat: always lit from above (double-sided strips)
    applyLampLight(mat as never);
    const mesh = new THREE.Mesh(g, mat);
    mesh.receiveShadow = true; mesh.name = 'vegetation:litter'; mesh.renderOrder = -1;
    this.root.add(mesh);
  }
}
