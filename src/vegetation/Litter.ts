/**
 * Litter drift (vegetation stream): dried leaves and 1974 street litter blown against the park fences and into the
 * kerb, on both sides of every parks.json rail. One merged mesh of placed pieces, one draw, every tier.
 *   atlas   tools/vegetation/litter.py: 4x4 cells of 0.5 m, photo-sourced CC0 (ambientCG LeafSet030, CardboardSet001,
 *           Paper001-005, our leaf scans) plus true-scale specks; litter_albedo (alpha = piece + contact-shadow ring) and
 *           litter_nr (normal xy, roughness)
 *   layout  per rail side, jittered: leaf drifts pile on the lee side of each fence post (every 3 m) and at the run's
 *           ends (corners, gaps), papers and specks thin out away from the fence; crumpled newspaper is a bent card
 *           (two quads, one half lifted) so it reads at grazing angles
 *   sides   sidewalk (more street litter), lawn (mostly leaves), gutter: where the fence stands at the kerb
 *           (public/vegetation/railsides.bin, baked by tools/vegetation/lawns.ts) the road side drops to road level
 *   draw    blended (no alpha test: sharp edges and the soft contact ring), depth-tested, no depth write; pieces are
 *           written bottom-up (drifts, debris, specks, paper) so the single draw layers correctly
 * ?noveglitter turns it off.
 */
import * as THREE from 'three/webgpu';
import { texture, attribute, vec4, float, smoothstep, positionWorld, cameraPosition, length, normalize, cameraViewMatrix, uv, sqrt, max, dot } from 'three/tsl';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { applyLampLight } from '../render/lampLight';
import type { QualityName } from '../render/textureTiers';

const CELL = 0.5; // one atlas cell = 0.5 m of ground
const WIND = new THREE.Vector2(0.8, 0.6).normalize(); // prevailing summer wind: drifts pile on the lee side of posts
const FADE: Record<QualityName, number> = { ultra: 90, high: 75, medium: 60, low: 45 };
const DENSITY: Record<QualityName, number> = { ultra: 1, high: 1, medium: 0.75, low: 0.5 };

// deterministic per-rail random (mulberry32)
const mul = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

type Kind = 'drift' | 'debris' | 'speck' | 'scrap' | 'card' | 'paper';
const CELLS: Record<Kind, number[]> = { drift: [0, 1, 2, 3, 4, 5, 7], debris: [6, 15], speck: [13], scrap: [14], card: [8, 9, 10], paper: [11, 12] };
const ORDER: Kind[] = ['drift', 'debris', 'speck', 'scrap', 'card', 'paper'];

export class LitterDrift {
  readonly root = new THREE.Group();
  tris = 0; pieces = 0;
  constructor(private quality: QualityName) { this.root.name = 'vegetation:litter'; }

  build(rails: number[][], tex: { albedo: THREE.Texture; nr: THREE.Texture }, lawnAt?: (x: number, z: number) => boolean, roadSides?: Uint8Array) {
    const buckets: Record<Kind, number[][]> = { drift: [], debris: [], speck: [], scrap: [], card: [], paper: [] };
    const dens = DENSITY[this.quality];
    rails.forEach(([ax, az, bx, bz], k) => {
      let x0 = ax, z0 = az; const L = Math.hypot(bx - ax, bz - az); if (L < 0.5) return;
      const dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx, mx = (ax + bx) / 2, mz = (az + bz) / 2;
      // the same 0.15 m clamp into the lawn as ParkDressing, so the drift starts at the fence's feet
      const ls = lawnAt ? (lawnAt(mx + nx, mz + nz) ? 1 : lawnAt(mx - nx, mz - nz) ? -1 : 0) : 0;
      x0 += nx * 0.15 * ls; z0 += nz * 0.15 * ls;
      const lee = Math.sign(dx * WIND.x + dz * WIND.y) || 1; // downwind along the run
      const rnd = mul(k * 7919 + 17);
      const along = Math.atan2(dz, dx);
      for (const sgn of [1, -1]) {
        const onLawn = ls !== 0 && sgn === ls;
        const road = roadSides ? (roadSides[k] & (sgn === 1 ? 1 : 2)) !== 0 : false;
        const dy = onLawn ? 0.05 : road ? 0.022 - CURB_HEIGHT : 0.028;
        const street = onLawn ? 0.3 : road ? 1.6 : 1; // street-litter multiplier
        const put = (kind: Kind, s: number, t: number, size: number, rot: number) => {
          if (s < -0.2 || s > L + 0.2) return;
          const px = x0 + dx * s + nx * t * sgn, pz = z0 + dz * s + nz * t * sgn;
          buckets[kind].push([px, heightAt(px, pz) + CURB_HEIGHT + dy, pz, size, rot, rnd()]);
        };
        const tExp = (scale: number) => -Math.log(1 - rnd() * 0.98) * scale; // thins out away from the fence
        // leaf drifts: on the lee side of each post (3 m units) and at both ends of the run (corners, gaps at the walks)
        const n3 = Math.max(1, Math.round(L / 3));
        for (let p = 0; p <= n3; p++) if (rnd() < 0.95 * dens) put('drift', (p / n3) * L + lee * (0.3 + rnd() * 0.4), 0.22 + rnd() * 0.12, 1.3 + rnd() * 0.7, along + (rnd() - 0.5) * 0.5);
        for (const s of [0, L]) if (rnd() < 0.8 * dens) put('drift', s + (s === 0 ? 0.4 : -0.4), 0.2 + rnd() * 0.15, 1.4 + rnd() * 0.6, along + (rnd() - 0.5) * 0.8);
        // the rest: one piece per slot of ~1/density metres, jittered within its slot (Poisson-ish, no grid rhythm)
        const scatter = (kind: Kind, perM: number, tScale: number, size: () => number, t0 = 0.04) => {
          const n = perM * dens * L; let count = Math.floor(n); if (rnd() < n - count) count++;
          for (let i = 0; i < count; i++) put(kind, ((i + rnd()) / Math.max(1, count)) * L, t0 + tExp(tScale), size(), rnd() * Math.PI * 2);
        };
        scatter('drift', 0.3, 0.15, () => 0.9 + rnd() * 0.5, 0.15);
        scatter('debris', 0.35, 0.2, () => 1);
        scatter('speck', 0.3 * street, road ? 0.08 : 0.18, () => 1);
        scatter('scrap', 0.12 * street, 0.22, () => 1);
        scatter('card', 0.05 * street, 0.25, () => 1 + rnd() * 0.2);
        scatter('paper', 0.09 * street, 0.2, () => 1 + rnd() * 0.2);
      }
    });

    const pos: number[] = [], uvs: number[] = [], nrm: number[] = [], tan: number[] = [], bit: number[] = [], idx: number[] = [];
    const quad = (c: number, P: THREE.Vector3[], U: number[][], N: THREE.Vector3, T: THREE.Vector3, B: THREE.Vector3) => {
      const base = pos.length / 3, col = c % 4, row = Math.floor(c / 4);
      for (let i = 0; i < 4; i++) {
        pos.push(P[i].x, P[i].y, P[i].z);
        // atlas: textures are flipped at encode, so image row 0 is at the top (v near 1)
        uvs.push((col + U[i][0]) / 4, 1 - (row + 1) / 4 + U[i][1] / 4);
        nrm.push(N.x, N.y, N.z); tan.push(T.x, T.y, T.z); bit.push(B.x, B.y, B.z);
      }
      idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    };
    const up = new THREE.Vector3(0, 1, 0);
    for (const kind of ORDER) for (const [x, y, z, size, rot, r] of buckets[kind]) {
      const cells = CELLS[kind], c = cells[Math.floor(r * cells.length) % cells.length];
      const h = size * CELL * 0.5; // half-size (m): a cell is 0.5 m of ground, size scales it
      const T = new THREE.Vector3(Math.cos(rot), 0, Math.sin(rot)), B = new THREE.Vector3(-Math.sin(rot), 0, Math.cos(rot)).negate(); // B = image up
      const at = (u: number, v: number, lift = 0) => new THREE.Vector3(x + T.x * u + B.x * v, y + lift, z + T.z * u + B.z * v);
      if (kind === 'paper') {
        // bent card: the left half lies flat, the right half lifts about the middle by 15-35 degrees
        const a = (15 + r * 20) * Math.PI / 180, cx = Math.cos(a) * h, cy = Math.sin(a) * h;
        quad(c, [at(-h, -h), at(0, -h), at(0, h), at(-h, h)], [[0, 0], [0.5, 0], [0.5, 1], [0, 1]], up, T, B);
        const T2 = new THREE.Vector3(T.x * Math.cos(a), Math.sin(a), T.z * Math.cos(a));
        const N2 = new THREE.Vector3().crossVectors(B, T2); if (N2.y < 0) N2.negate();
        quad(c, [at(0, -h), at(cx, -h, cy), at(cx, h, cy), at(0, h)], [[0.5, 0], [1, 0], [1, 1], [0.5, 1]], N2, T2, B);
      } else quad(c, [at(-h, -h), at(h, -h), at(h, h), at(-h, h)], [[0, 0], [1, 0], [1, 1], [0, 1]], up, T, B);
      this.pieces++;
    }
    if (!idx.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('ltan', new THREE.Float32BufferAttribute(tan, 3));
    g.setAttribute('lbit', new THREE.Float32BufferAttribute(bit, 3));
    g.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    this.tris = idx.length / 3;

    const mat = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const a = texture(tex.albedo, uv()), nr = texture(tex.nr, uv());
    const nxy = nr.rg.mul(2).sub(1), nz = sqrt(max(float(1).sub(dot(nxy, nxy)), 0));
    const T = attribute('ltan', 'vec3'), Bv = attribute('lbit', 'vec3'), N = attribute('normal', 'vec3');
    const nw = normalize(T.mul(nxy.x).add(Bv.mul(nxy.y)).add(N.mul(nz)));
    mat.normalNode = normalize(cameraViewMatrix.mul(vec4(nw, 0)).xyz);
    mat.roughnessNode = nr.b;
    mat.colorNode = a.rgb;
    const R = FADE[this.quality];
    mat.opacityNode = a.a.mul(smoothstep(R, R * 0.7, length(positionWorld.sub(cameraPosition))));
    applyLampLight(mat as never);
    const mesh = new THREE.Mesh(g, mat);
    mesh.receiveShadow = true; mesh.castShadow = false; mesh.frustumCulled = false; mesh.name = 'vegetation:litter'; mesh.renderOrder = -1;
    this.root.add(mesh);
  }
}
