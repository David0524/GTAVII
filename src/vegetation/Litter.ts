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
 *           written bottom-up (drifts, debris, specks, paper) so each draw layers correctly
 *   culling one draw for all (TreeBatch), its 64 m cells picked by view and fade radius, so far vertices are never submitted;
 *           on Low two in three pieces beyond 20 m collapse to zero area in the vertex stage
 * ?noveglitter turns it off.
 */
import * as THREE from 'three/webgpu';
import { vec3, texture, attribute, vec4, float, smoothstep, positionWorld, cameraPosition, length, normalize, cameraViewMatrix, uv, sqrt, max, dot, positionLocal, mix, step, cross } from 'three/tsl';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { soak } from './wet';
import { TreeBatch } from './TreeBatch';
import type { ViewSet } from './view';
import { applyLampLight } from '../render/lampLight';
import type { QualityName } from '../render/textureTiers';

const CELL = 0.5; // one atlas cell = 0.5 m of ground
const WIND = new THREE.Vector2(0.8, 0.6).normalize(); // prevailing summer wind: drifts pile on the lee side of posts
const FADE: Record<QualityName, number> = { ultra: 90, high: 75, medium: 60, low: 45 };
const DENSITY: Record<QualityName, number> = { ultra: 1, high: 1, medium: 0.75, low: 0.35 };
const CELL_M = 64; // culling cell

// deterministic per-rail random (mulberry32)
const mul = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

type Kind = 'drift' | 'debris' | 'speck' | 'scrap' | 'card' | 'paper';
const CELLS: Record<Kind, number[]> = { drift: [0, 1, 2, 3, 4, 5, 7], debris: [6, 15], speck: [13], scrap: [14], card: [8, 9, 10], paper: [11, 12] };
const ORDER: Kind[] = ['drift', 'debris', 'speck', 'scrap', 'card', 'paper'];

export class LitterDrift {
  readonly root = new THREE.Group();
  tris = 0; pieces = 0;
  private cells: { x: number; y: number; z: number; r: number }[] = []; private batch: TreeBatch | null = null;
  private t = 0;
  constructor(private quality: QualityName) { this.root.name = 'vegetation:litter'; }

  build(rails: number[][], tex: { albedo: THREE.Texture; nr: THREE.Texture }, lawnAt: ((x: number, z: number) => boolean) | undefined, roadSides: Uint8Array | undefined, edges: number[][] | undefined, pits: { x: number; z: number; state: string }[], hedges: number[][], view: ViewSet, turf: number[][] = []) {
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
        // Low: no specks or scraps (a few px at phone resolution; they cost vertices, not looks)
        if (dens > 0.4) scatter('speck', 0.3 * street, road ? 0.08 : 0.18, () => 1);
        if (dens > 0.4) scatter('scrap', 0.12 * street, 0.22, () => 1);
        scatter('card', 0.05 * street, 0.25, () => 1 + rnd() * 0.2);
        scatter('paper', 0.09 * street, 0.2, () => 1 + rnd() * 0.2);
      }
    });

    // lawn edges along the park walks: twigs, leaf bits, butts and scraps where the grass stops the wind-blown litter
    const er = mul(1974);
    for (const [x, z, nx, nz] of edges ?? []) {
      const put = (kind: Kind, p: number, size: number) => {
        if (er() > p * dens) return;
        const t = (er() - 0.35) * 0.9, u = er() - 0.5, px = x + nx * (0.5 + t) - nz * u, pz = z + nz * (0.5 + t) + nx * u;
        buckets[kind].push([px, heightAt(px, pz) + CURB_HEIGHT + 0.045, pz, size, er() * Math.PI * 2, er()]);
      };
      put('debris', 0.42, 0.9); // (whole leaf drifts read as puddles on open paving: those stay at the fences)
      if (dens > 0.4) { put('speck', 0.22, 1); put('scrap', 0.07, 0.9); }
      put('card', 0.012, 0.8); put('paper', 0.018, 0.9);
    }

    // out on the grass, where people sat: last fall's leaves and green ones the wind took, butts, a wrapper, a sheet of paper. turf: [x, z] by the square meter
    const tr = mul(630);
    for (const [x, z] of turf) for (const [kind, p, size] of [['debris', 0.5, 0.9], ['speck', dens > 0.4 ? 0.2 : 0, 0.9], ['scrap', dens > 0.4 ? 0.05 : 0, 0.8], ['paper', 0.008, 0.8], ['card', 0.003, 0.7]] as [Kind, number, number][]) {
      if (tr() > p * dens) continue; const px = x + tr() - 0.5, pz = z + tr() - 0.5; buckets[kind].push([px, heightAt(px, pz) + CURB_HEIGHT + 0.05, pz, size * (0.85 + tr() * 0.3), tr() * Math.PI * 2, tr()]);
    }

    // sidewalk tree pits: what the block drops ends up in them, most of all where no tree stands
    const pr = mul(414);
    for (const { x, z, state } of pits) {
      const m = state === 'empty' ? 1.8 : 1;
      const put = (kind: Kind, n: number, size: number, spread: number) => {
        let c = n * m * dens; for (; c > 0; c--) {
          if (c < 1 && pr() > c) break;
          const px = x + (pr() - 0.5) * spread, pz = z + (pr() - 0.5) * spread;
          buckets[kind].push([px, heightAt(px, pz) + CURB_HEIGHT + (Math.max(Math.abs(px - x), Math.abs(pz - z)) < 0.5 ? 0.05 : 0.028), pz, size * (0.85 + pr() * 0.3), pr() * Math.PI * 2, pr()]);
        }
      };
      put('debris', 1.6, 0.9, 1.0); put('paper', 0.45, 0.8, 1.5); put('card', 0.3, 0.8, 1.4);
      if (dens > 0.4) { put('speck', 1.8, 1, 1.6); put('scrap', 0.9, 0.9, 1.3); }
    }

    // what the wind and the park's visitors leave in the foot of a hedge nobody rakes
    for (const [ax, az, bx, bz] of hedges) {
      const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
      for (let s = 0.4; s < L; s += 0.55) for (const [kind, p, size] of [['paper', 0.3, 1], ['card', 0.13, 1], ['debris', 0.8, 1], ['scrap', dens > 0.4 ? 0.3 : 0, 0.9], ['speck', dens > 0.4 ? 0.3 : 0, 1]] as [Kind, number, number][]) {
        if (pr() > p * dens) continue;
        const t = (pr() < 0.5 ? -1 : 1) * (0.45 + pr() * pr() * 1.1), u = s + (pr() - 0.5) * 0.5, px = ax + dx * u - dz * t, pz = az + dz * u + dx * t;
        buckets[kind].push([px, heightAt(px, pz) + CURB_HEIGHT + 0.05, pz, size * (0.85 + pr() * 0.3), pr() * Math.PI * 2, pr()]);
      }
    }

    type Buf = { pos: number[]; uvs: number[]; nrm: number[]; tan: number[]; ctr: number[]; idx: number[] };
    const low = this.quality === 'low';
    const bufs = new Map<string, Buf>();
    let cur!: Buf, ctr = [0, 0, 0, 0];
    const quad = (c: number, P: THREE.Vector3[], U: number[][], N: THREE.Vector3, T: THREE.Vector3, B: THREE.Vector3) => {
      const { pos, uvs, nrm, tan, idx } = cur;
      const base = pos.length / 3, col = c % 4, row = Math.floor(c / 4);
      for (let i = 0; i < 4; i++) {
        pos.push(P[i].x, P[i].y, P[i].z); if (low) cur.ctr.push(ctr[0], ctr[1], ctr[2], ctr[3]);
        // atlas: textures are flipped at encode, so image row 0 is at the top (v near 1)
        uvs.push((col + U[i][0]) / 4, 1 - (row + 1) / 4 + U[i][1] / 4);
        // the bitangent (image up) is rebuilt in the shader as cross(normal, tangent): true for flat and lifted quads
        nrm.push(N.x, N.y, N.z); tan.push(T.x, T.y, T.z); void B;
      }
      idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    };
    const up = new THREE.Vector3(0, 1, 0);
    for (const kind of ORDER) for (const [x, y, z, size, rot, r] of buckets[kind]) {
      const key = `${Math.floor(x / CELL_M)},${Math.floor(z / CELL_M)}`;
      cur = bufs.get(key) ?? bufs.set(key, { pos: [], uvs: [], nrm: [], tan: [], ctr: [], idx: [] }).get(key)!;
      ctr = [x, y, z, (r * 7.31) % 1]; // piece centre + a second random (Low's far thinning)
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
    if (!bufs.size) return;

    const mat = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const a = texture(tex.albedo, uv()), nr = texture(tex.nr, uv());
    mat.forceSinglePass = true; // flat pieces: back faces need no draw of their own
    const nxy = nr.rg.mul(2).sub(1), nz = sqrt(max(float(1).sub(dot(nxy, nxy)), 0));
    const T = attribute('ltan', 'vec3'), N = attribute('normal', 'vec3'), Bv = cross(N, T);
    const nw = normalize(T.mul(nxy.x).add(Bv.mul(nxy.y)).add(N.mul(nz)));
    mat.normalNode = normalize(cameraViewMatrix.mul(vec4(nw, 0)).xyz);
    mat.roughnessNode = nr.b;
    // dead leaves and card in the atlas are ~0.07 linear, darker than real dry leaves (dark clumps, like droppings; x1.9 read as pale stones); paper is right
    mat.colorNode = a.rgb.mul(mix(float(1.35), float(1), smoothstep(0.12, 0.26, dot(a.rgb, vec3(0.2126, 0.7152, 0.0722))))).mul(soak(0.6)); // paper and dead leaves drink
    const R = FADE[this.quality];
    mat.opacityNode = a.a.mul(smoothstep(R, R * 0.7, length(positionWorld.sub(cameraPosition))));
    if (this.quality === 'low') {
      // Low: beyond 20 m keep one piece in three; the rest collapse onto their centre (zero area, never rasterised)
      const C = attribute('lctr', 'vec4');
      const keep = step(C.w, float(0.33)).max(step(length(C.xz.sub(cameraPosition.xz)), float(20)));
      mat.positionNode = mix(C.xyz, positionLocal, keep);
    }
    applyLampLight(mat as never);
    const shapes: THREE.BufferGeometry[] = [];
    for (const b of bufs.values()) {
      if (!b.idx.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uvs, 2));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nrm, 3));
      g.setAttribute('ltan', new THREE.Float32BufferAttribute(b.tan, 3));
      if (low) g.setAttribute('lctr', new THREE.Float32BufferAttribute(b.ctr, 4));
      g.setIndex(b.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(b.idx, 1) : new THREE.Uint16BufferAttribute(b.idx, 1));
      g.computeBoundingSphere();
      const bs = g.boundingSphere!;
      this.cells.push({ x: bs.center.x, y: bs.center.y, z: bs.center.z, r: bs.radius }); shapes.push(g);
      this.tris += b.idx.length / 3;
    }
    if (!shapes.length) return;
    const one = new THREE.Matrix4(), mats = new Float32Array(shapes.length * 16); shapes.forEach((_, i) => one.toArray(mats, i * 16));
    this.batch = new TreeBatch('vegetation:litter', shapes, shapes.map((_, i) => i), mats, mat, view); this.batch.renderOrder = -1; this.root.add(this.batch);
  }

  /** a cell is drawn while some of it is inside the fade radius and in view (0.5 s tick) */
  update(dt: number, cam: THREE.Vector3, view: ViewSet, turned = false) {
    if (((this.t -= dt) > 0 && !turned) || !this.batch) return;
    this.t = 0.5;
    const R = FADE[this.quality], main: number[] = [], all: number[] = [];
    this.cells.forEach((c, i) => { if (Math.hypot(c.x - cam.x, c.z - cam.z) >= R + c.r) return; all.push(i); if (view.sees(c.x, c.y, c.z, c.r)) main.push(i); });
    this.batch.setLists(main, all);
  }
  get draws() { return this.batch?.visible ? 1 : 0; }
  get cellCount() { return this.cells.length; }
}
