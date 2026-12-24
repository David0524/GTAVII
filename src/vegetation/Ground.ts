/**
 * Ground under the trees (vegetation stream): worn lawn under park canopies and sidewalk tree pits.
 *
 *  wear   one soft decal disc per park tree (shade and foot traffic thin the lawn under a 1974 plane): CC0 scan of
 *         patchy grass over dirt (ambientCG Ground003), world-space uv, alpha from a noisy radial falloff;
 *         one alpha-blended draw for every park tree
 *  pits   street trees stand in 4 x 4 ft pits: packed dirt (ambientCG Ground102) inside a granite edging, a third of
 *         them with a low iron guard (parks.json field 5); one draw for dirt, one for stone and iron
 * Park vs street tree: the pipeline makes park trees 15 m and taller and street trees 7-11 m (tools/pipeline/build.ts).
 */
import * as THREE from 'three/webgpu';
import { soak } from './wet';
import { isStreetTree, type Pit } from './streetPlan';
import { perPass, setCounts, type ViewSet } from './view';
import { texture, uv, positionWorld, vec2, vec3, float, mx_noise_float, smoothstep, length, mix, attribute, dot, cameraPosition, abs, sin, max, cos, floor, step, mx_cell_noise_float } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import { applyLampLight } from '../render/lampLight';

const DECALCLIP = typeof location !== 'undefined' && location.search.includes('novegdecalclip') ? 0 : 1; // ?novegdecalclip: unclipped (A/B)
const RINGS = typeof location !== 'undefined' && location.search.includes('novegrings') ? 0 : 1; // ?novegrings: no dirt ring / roots
const hash1 = (a: number, b: number) => { let h = Math.imul(Math.round(a * 10) ^ Math.imul(Math.round(b * 10), 0x27d4eb2d), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

const PIT_R = 130; // a 1.2 m pit is about 5 px wide there at 1080p

export class TreeGround {
  readonly root = new THREE.Group();
  private wear: THREE.InstancedMesh | null = null;
  private mask: THREE.DataTexture | null = null; private maskData: Uint8Array | null = null; private maskCols = 1;
  constructor(private trees: number[][], private pits: Pit[]) { this.root.name = 'vegetation:ground'; }

  /** bake each park decal's lawn mask (texel centre -> decal local -> world, through its own instance matrix) */
  clipToLawn(lawnAt: (x: number, z: number) => boolean) {
    if (!this.wear || !this.mask || !this.maskData || DECALCLIP === 0) return;
    const MS = 16, W = this.maskCols * MS, m = new THREE.Matrix4(), v = new THREE.Vector3();
    let clipped = 0;
    for (let i = 0; i < this.wear.count; i++) {
      this.wear.getMatrixAt(i, m);
      const ox = (i % this.maskCols) * MS, oy = Math.floor(i / this.maskCols) * MS; let any = false;
      for (let py = 0; py < MS; py++) for (let px = 0; px < MS; px++) {
        // the shader maps uv 0..1 onto texels 1..MS-1 of the cell; CircleGeometry uv -> local (x, -z) after rotateX(-90)
        const u = (px + 0.5 - 1) / (MS - 2), w = (py + 0.5 - 1) / (MS - 2);
        v.set((u - 0.5) * 2, 0, -(w - 0.5) * 2).applyMatrix4(m);
        const ok = lawnAt(v.x, v.z); if (!ok) any = true;
        this.maskData[(oy + py) * W + ox + px] = ok ? 255 : 0;
      }
      if (any) clipped++;
    }
    this.mask.needsUpdate = true; this.clipped = clipped;
  }
  clipped = 0;

  build(tex: { wear: THREE.Texture; wearN?: THREE.Texture; dirt: THREE.Texture }, view: ViewSet) {
    const park = this.trees.filter((t) => !isStreetTree(t[2])), street = this.pits;
    for (const t of [tex.wear, tex.dirt]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

    // ---- wear decals under park trees
    if (park.length) {
      const disc = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
      const seed = new THREE.InstancedBufferAttribute(new Float32Array(park.length), 1);
      disc.setAttribute('iSeed', seed);
      const radA = new THREE.InstancedBufferAttribute(new Float32Array(park.length), 1); disc.setAttribute('iRad', radA);
      disc.setAttribute('iCell', new THREE.InstancedBufferAttribute(Float32Array.from(park, (_, i) => i), 1));
      const mat = new THREE.MeshLambertNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const wuv = positionWorld.xz.div(3.2);
      // shaded, trodden soil under the crown: the wear scan's value only (its ochre read as yellow spots from above)
      mat.colorNode = vec3(0.085, 0.066, 0.045).mul(dot(texture(tex.wear, wuv).rgb, vec3(0.2126, 0.7152, 0.0722)).div(0.22).clamp(0.6, 1.4));
      const r = length(uv().sub(0.5)).mul(2); // 0 centre .. 1 rim
      const n = mx_noise_float(vec3(positionWorld.x.mul(0.45), attribute('iSeed', 'float').mul(17), positionWorld.z.mul(0.45))).mul(0.35);
      const wearA = float(1).sub(smoothstep(0.35, 1.0, r.add(n))).mul(0.35); // faint trodden thinning (was 0.92 but hidden under the lawn)
      // the trunk's dirt ring and roots (eye-level pass): bare soil to ~0.9 m, root ridges radiating to ~1.6 m
      const rm = r.mul(attribute('iRad', 'float')); // metres from the trunk
      const c = uv().sub(0.5);
      const ringN = mx_noise_float(vec3(positionWorld.x.mul(2.5), 3.3, positionWorld.z.mul(2.5))).mul(0.18);
      const bare = float(1).sub(smoothstep(0.65, 1.0, rm.add(ringN))).mul(RINGS);
      // 3-7 surface roots per tree at random angles, lengths and widths, tapering, partly buried (oversight: no star)
      const sd = attribute('iSeed', 'float').mul(1000), pm = c.mul(2).mul(attribute('iRad', 'float')); // metres, local
      const nRoots = floor(mx_cell_noise_float(vec3(sd, 0.5, 9)).mul(5)).add(3);
      let ridge = float(0) as unknown as ReturnType<typeof float>;
      for (let i = 0; i < 7; i++) {
        const h0 = mx_cell_noise_float(vec3(sd, i, 1)), h1 = mx_cell_noise_float(vec3(sd, i, 2)), h2 = mx_cell_noise_float(vec3(sd, i, 3));
        const a = h0.mul(6.2832).add(float(i).mul(0.9)), dir = vec2(cos(a), sin(a));
        const along = dot(pm, dir), across = abs(dot(pm, vec2(dir.y.negate(), dir.x)));
        const len = h1.mul(1.0).add(0.8), wid = h2.mul(0.05).add(0.05).mul(smoothstep(len, float(0.2), along).mul(0.7).add(0.3));
        const buried = smoothstep(-0.15, 0.25, mx_noise_float(vec3(along.mul(2.2), sd.mul(0.01).add(i), 0.3)));
        const one = smoothstep(wid, wid.mul(0.4), across).mul(smoothstep(0.2, 0.35, along)).mul(smoothstep(len, len.mul(0.8), along)).mul(buried).mul(step(float(i), nRoots.sub(0.5)));
        ridge = ridge.max(one) as never;
      }
      ridge = ridge.mul(RINGS) as never;
      mat.colorNode = mix(mix(mat.colorNode as never, vec3(0.085, 0.068, 0.05), bare.mul(0.8)), vec3(0.2, 0.175, 0.145), ridge.mul(0.6)); // roots: weathered bark, lighter than the soil (lifted for overcast)
      // lawn mask per decal (clipToLawn): 16 px cells in one R8 atlas, white until the lawns load; keeps the worn soil,
      // ring and ridges off the walks, rails and sidewalks at edge trees
      const cols = Math.ceil(Math.sqrt(park.length)), MS = 16;
      this.maskData = new Uint8Array(cols * MS * cols * MS).fill(255);
      this.mask = new THREE.DataTexture(this.maskData, cols * MS, cols * MS, THREE.RedFormat, THREE.UnsignedByteType);
      this.mask.magFilter = this.mask.minFilter = THREE.LinearFilter; this.mask.needsUpdate = true; this.maskCols = cols;
      const cell = attribute('iCell', 'float'), cxy = vec2(cell.mod(cols), floor(cell.div(cols)));
      const muv = cxy.mul(MS).add(1).add(uv().mul(MS - 2)).div(cols * MS);
      const lawnMask = smoothstep(0.25, 0.75, texture(this.mask, muv).r);
      mat.opacityNode = max(max(wearA, bare.mul(0.95)), ridge.mul(0.9)).mul(float(1).sub(smoothstep(30, 150, length(positionWorld.sub(cameraPosition))).mul(0.45))).mul(lawnMask);
      applyLampLight(mat as never);
      const wear = new THREE.InstancedMesh(disc, mat, park.length);
      park.forEach(([x, z, , cr], i) => {
        const rad = Math.max(2.2, cr * 0.75) * (0.85 + hash1(x, z) * 0.3);
        m.compose(p.set(x, heightAt(x, z) + CURB_HEIGHT + 0.04, z), q.setFromAxisAngle(up, hash1(z, x) * 6.28), s.set(rad, 1, rad * (0.8 + hash1(x * 3, z) * 0.4)));
        wear.setMatrixAt(i, m); seed.setX(i, hash1(x * 7, z * 5)); radA.setX(i, rad);
      });
      wear.receiveShadow = true; wear.renderOrder = -1; wear.name = 'vegetation:wear'; wear.computeBoundingSphere();
      this.wear = wear;
      this.root.add(wear);
    }

    // ---- tree pits on the sidewalks
    if (street.length) {
      const W = 1.22, k = 0.1; // 4 ft pit, 10 cm granite edging
      const dirtGeo = new THREE.PlaneGeometry(W - 2 * k, W - 2 * k, 6, 6).rotateX(-Math.PI / 2).translate(0, 0.006, 0);
      { // heaped a little round the trunk, scuffed at the sides
        const P = dirtGeo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), e = Math.max(Math.abs(x), Math.abs(z)); if (e < 0.5) P.setY(i, 0.012 + 0.045 * Math.exp(-(x * x + z * z) * 9) + (hash1(i, 3) - 0.5) * 0.016); }
        dirtGeo.computeVertexNormals();
      }
      const dirtMat = new THREE.MeshLambertNodeMaterial();
      // packed city soil, about 8% reflectance: the scan's light and dark only (its own hue is orange clay; 0.208 is its mean)
      dirtMat.colorNode = vec3(0.098, 0.079, 0.058).mul(dot(texture(tex.dirt, positionWorld.xz.div(1.3)).rgb, vec3(0.2126, 0.7152, 0.0722)).div(0.208).clamp(0.5, 1.5)).mul(soak(0.55));
      applyLampLight(dirtMat as never);
      const dirt = new THREE.InstancedMesh(dirtGeo, dirtMat, street.length);
      // granite edging (4 kerb stones) and, on flagged trees, an iron guard (4 posts + top rail, 45 cm)
      const stone = mergeGeometries([
        new THREE.BoxGeometry(W, 0.06, k).translate(0, 0.02, (W - k) / 2), new THREE.BoxGeometry(W, 0.06, k).translate(0, 0.02, -(W - k) / 2),
        new THREE.BoxGeometry(k, 0.06, W - 2 * k).translate((W - k) / 2, 0.02, 0), new THREE.BoxGeometry(k, 0.06, W - 2 * k).translate(-(W - k) / 2, 0.02, 0),
      ].map((g) => g.toNonIndexed()))!;
      const g2 = 0.48, posts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.BoxGeometry(0.025, 0.45, 0.025).translate(a * W / 2.1, 0.245, b * W / 2.1).toNonIndexed());
      const rails = [new THREE.BoxGeometry(W / 1.05, 0.02, 0.02).translate(0, g2, W / 2.1), new THREE.BoxGeometry(W / 1.05, 0.02, 0.02).translate(0, g2, -W / 2.1), new THREE.BoxGeometry(0.02, 0.02, W / 1.05).translate(W / 2.1, g2, 0), new THREE.BoxGeometry(0.02, 0.02, W / 1.05).translate(-W / 2.1, g2, 0)].map((g) => g.toNonIndexed());
      const guard = mergeGeometries([...posts, ...rails])!;
      const colorOf = (g: THREE.BufferGeometry, c: [number, number, number]) => { const n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n).fill(c).flat(), 3)); return g; };
      const edgeMat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
      // granite: speckle; iron: near black (vertex colour picks)
      edgeMat.colorNode = mix(vec3(0.17, 0.168, 0.16), vec3(0.27, 0.265, 0.25), mx_noise_float(positionWorld.mul(14)).mul(0.5).add(0.5)).mul(attribute('color', 'vec3'));
      const stoneC = colorOf(stone, [1, 1, 1]), guardC = colorOf(guard, [0.2, 0.19, 0.17]);
      const withGuard = mergeGeometries([stoneC, guardC])!;
      const plain = street.filter((t) => !t.guard), guarded = street.filter((t) => t.guard), young = street.filter((t) => t.state === 'young');
      // new trees stand between two cedar stakes, tied with wire through a length of hose
      const stake = (sx: number) => new THREE.BoxGeometry(0.05, 2.3, 0.05).translate(sx * 0.33, 1.05, 0).toNonIndexed(), tie = new THREE.BoxGeometry(0.64, 0.022, 0.022).translate(0, 1.75, 0).toNonIndexed();
      const stakes = new THREE.InstancedMesh(mergeGeometries([colorOf(mergeGeometries([stake(-1), stake(1)])!, [0.72, 0.62, 0.5]), colorOf(tie, [0.17, 0.17, 0.17])])!, edgeMat, Math.max(1, young.length));
      stakes.count = young.length; let iy = 0;
      const edgePlain = new THREE.InstancedMesh(stoneC, edgeMat, Math.max(1, plain.length)), edgeGuard = new THREE.InstancedMesh(withGuard, edgeMat, Math.max(1, guarded.length));
      edgePlain.count = plain.length; edgeGuard.count = guarded.length;
      let ip = 0, ig = 0;
      street.forEach(({ x, z, guard: flag, state }, i) => {
        // pits square to the street: world axes follow the grid (avenues along z, streets along x)
        const yaw = Math.round(hash1(x, z) * 4) * (Math.PI / 2);
        m.compose(p.set(x, heightAt(x, z) + CURB_HEIGHT, z), q.setFromAxisAngle(up, yaw), s.set(1, 1, 1));
        dirt.setMatrixAt(i, m);
        if (state === 'young') stakes.setMatrixAt(iy++, m);
        // one guard in four was backed into
        if (flag && hash1(z, x * 3) < 0.25) m.multiply(new THREE.Matrix4().makeRotationZ((hash1(x * 5, z) - 0.5) * 0.16));
        if (flag) edgeGuard.setMatrixAt(ig++, m); else edgePlain.setMatrixAt(ip++, m);
      });
      for (const im of [dirt, edgePlain, edgeGuard, stakes]) { im.receiveShadow = true; im.castShadow = im === edgeGuard || im === stakes; im.computeBoundingSphere(); } // the 5 cm stone edge casts nothing one could see
      // the pits of the whole map were drawn from everywhere: 4 draws and 40k triangles inside the park. Only those within PIT_R now
      for (const im of [dirt, edgePlain, edgeGuard, stakes]) { perPass(im, view); im.frustumCulled = false; this.pitSets.push({ im, all: (im.instanceMatrix.array as Float32Array).slice(0, im.count * 16) }); setCounts(im, 0, 0); }
      dirt.name = 'vegetation:pits'; edgePlain.name = 'vegetation:pit-edges'; edgeGuard.name = 'vegetation:pit-guards'; stakes.name = 'vegetation:pit-stakes';
      this.root.add(dirt, edgePlain, edgeGuard, stakes);
    }
    void vec2;
  }

  private pitSets: { im: THREE.InstancedMesh; all: Float32Array }[] = [];
  private t = 0;
  /** sidewalk pits near the camera (0.5 s tick) */
  update(dt: number, cam: THREE.Vector3) {
    if ((this.t -= dt) > 0) return; this.t = 0.5;
    for (const { im, all } of this.pitSets) {
      const out = im.instanceMatrix.array as Float32Array; let n = 0;
      for (let o = 0; o < all.length; o += 16) if (Math.hypot(all[o + 12] - cam.x, all[o + 14] - cam.z) < PIT_R) { for (let k = 0; k < 16; k++) out[n * 16 + k] = all[o + k]; n++; }
      setCounts(im, n, n, 0); if (n) im.instanceMatrix.needsUpdate = true;
    }
  }
  get draws() { let n = 0; this.root.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh && (o as THREE.InstancedMesh).count > 0) n++; }); return n; }
}
