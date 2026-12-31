/**
 * Storefront signs (facade pass, 2026-12-03): one fascia board per shop unit in the interiors index, with its trade
 * wording or its name from interiors' shop list (src/world/storefrontText.ts plans them). The lettering is an array texture, a layer per text, holding the nearest 256. One InstancedMesh, re-culled to a radius twice a
 * second like the street furniture; one draw call.
 *
 * Letters keep their proportions on any board: the shader letterboxes the atlas cell into the board's aspect. Modes:
 * painted boards (unlit), neon letters on a dark backing (glow at night), lightboxes (the panel glows, letters dark).
 */
import * as THREE from 'three/webgpu';
import { attribute, float, int, max, mix, step, texture, uv, vec2, vec3, min } from 'three/tsl';
import { MAX_SIGN_TEXTS, TextCells, planStorefrontSigns, type PlannedSign, type WireIndexLike } from './storefrontText';
import { loadShopList, shopBehind } from '../interiors/shopList';
import { heroSlots, seatHeroSigns } from './heroSigns';
import { powerAt } from './PowerGrid';
import { frameUniform } from '../render/frameUniform';

export const storefrontUniforms = { night: frameUniform(0) };

/** texts written a frame once the first ones are there: a canvas text and its upload take about half a millisecond */
const PER_FRAME = 6;

export class Storefronts {
  readonly root = new THREE.Group();
  private signs: PlannedSign[] = [];
  private mesh: THREE.InstancedMesh | null = null;
  private t = 0;
  private readonly R: number;
  /** attributes indexed by sign, copied into instance slots on each cull */
  private cell!: Float32Array; private cols!: Float32Array; private letters!: Float32Array; private aLet!: THREE.InstancedBufferAttribute;
  private aCell!: THREE.InstancedBufferAttribute; private aCol!: THREE.InstancedBufferAttribute;
  private mats: THREE.Matrix4[] = [];
  /** signs moved into hero bay slots / dropped for want of one (ENGINE_REQUESTS 8) */
  heroSeats = { seated: 0, dropped: 0 };

  constructor(private quality: 'low' | 'medium' | 'high' | 'ultra') {
    this.root.name = 'storefronts';
    this.R = quality === 'low' ? 120 : quality === 'medium' ? 200 : 300;
  }

  get count() { return this.signs.length; }
  /** every planned sign (render/streetGlow.ts: what a wet street reflects from outside the frame) */
  get list(): readonly PlannedSign[] { return this.signs; }
  get drawn() { return this.mesh?.count ?? 0; }

  async load(url: string) {
    const [idx] = await Promise.all([fetch(url).then((r) => r.json()) as Promise<WireIndexLike>, loadShopList(url.replace(/interiors\/[^/]*$/, ''))]);
    // hero fronts: boards move into exteriors' bay slots (ENGINE_REQUESTS 8); ?herosigns=0 keeps the generic plan
    let plan = planStorefrontSigns(idx, (u) => shopBehind(u)?.name);
    if (typeof location === 'undefined' || !location.search.includes('herosigns=0')) {
      const r = seatHeroSigns(plan, heroSlots()); plan = r.signs; this.heroSeats = { seated: r.seated, dropped: r.dropped };
    }
    this.build(plan);
  }

  build(signs: PlannedSign[]) {
    this.signs = signs;
    if (!signs.length) return;
    // ---- lettering: white on transparent, a layer of 8:1 per text, one channel; written when a sign with it comes near (update)
    const small = this.quality === 'low', cw = small ? 256 : 512, ch = cw / 8;
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; this.pen = cv.getContext('2d', { willReadFrequently: true })!;
    const tex = (this.tex = new THREE.DataArrayTexture(new Uint8Array(cw * ch * MAX_SIGN_TEXTS), cw, ch, MAX_SIGN_TEXTS)); tex.format = THREE.RedFormat; tex.type = THREE.UnsignedByteType; tex.name = 'storefronts:lettering';
    tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 8; tex.needsUpdate = true; tex.onUpdate = () => { this.sent = true; };

    // ---- geometry: a thin board; the front face carries `face`=1 (letters), the rest is plain board
    const body = new THREE.BoxGeometry(1, 1, 0.07);
    const faceAttr = new Float32Array(body.attributes.position.count);
    const nrm = body.attributes.normal;
    for (let i = 0; i < faceAttr.length; i++) faceAttr[i] = nrm.getZ(i) > 0.9 ? 1 : 0;
    body.setAttribute('face', new THREE.BufferAttribute(faceAttr, 1));

    const n = signs.length;
    this.cell = new Float32Array(n * 4); this.cols = new Float32Array(n * 4); this.letters = new Float32Array(n * 4);
    const c = new THREE.Color();
    signs.forEach((s, i) => {
      this.cell.set([0, 1, s.w / s.h, s.mode], i * 4); // x: the text's layer and y: its width in layer heights, both set in update()
      c.setHex(s.board); this.cols.set([c.r, c.g, c.b, 0], i * 4);
      c.setHex(s.letters); this.letters.set([c.r, c.g, c.b, 0], i * 4);
      // world matrix: x along the facade (reads left to right from the street), z out of the wall
      const zx = s.ox, zz = s.oz, xx = zz, xz = -zx;
      this.mats.push(new THREE.Matrix4().set(
        xx * s.w, 0, zx, s.x,
        0, s.h, 0, s.y,
        xz * s.w, 0, zz, s.z,
        0, 0, 0, 1));
    });

    this.aCell = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.aLet = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    body.setAttribute('sCell', this.aCell); body.setAttribute('sBoard', this.aCol); body.setAttribute('sLetters', this.aLet);

    // (street dust on the paint: at a flat angle it throws back a third of what clean gloss would, or a low sun turns every board to brass and no name can be read)
    const mat = new THREE.MeshPhysicalNodeMaterial({ roughness: 0.6, metalness: 0.05 }); mat.specularIntensityNode = float(0.35);
    const cell = attribute('sCell', 'vec4'), board = attribute('sBoard', 'vec4').xyz, lett = attribute('sLetters', 'vec4').xyz;
    const face = attribute('face', 'float');
    const C = 8; // atlas cell aspect
    const A = cell.z, T = cell.y;
    // fit the text's own box (T cell-heights wide) into the board, keeping its proportions: the cell height takes up to
    // 78% of the board's height, less when a long text must fit 90% of its width
    const hb = min(float(0.78), A.mul(0.9).div(T)), wb = hb.mul(T).div(A);
    const lu = uv().x.sub(0.5).div(wb).mul(T.div(C)).add(0.5), lv = uv().y.sub(0.5).div(hb).add(0.5);
    const inside = step(0, lu).mul(step(lu, 1)).mul(step(0, lv)).mul(step(lv, 1));
    const a = texture(tex, vec2(lu, lv)).depth(int(cell.x.add(0.5))).r.mul(inside).mul(face);
    // painted boards get a thin keyline in the letter colour
    const edge = min(min(uv().x, uv().x.oneMinus()).mul(A), min(uv().y, uv().y.oneMinus()));
    const keyline = step(edge, 0.045).mul(step(0.02, edge)).mul(face).mul(step(cell.w, 0.5));
    const ink = max(a, keyline);
    mat.colorNode = mix(board, lett, ink);
    const night = storefrontUniforms.night;
    const neon = step(0.5, cell.w).mul(step(cell.w, 1.5)), box = step(1.5, cell.w);
    mat.emissiveNode = (vec3(lett).mul(a).mul(neon).mul(night).mul(5) as any)
      .add(vec3(board).mul(ink.oneMinus()).mul(face).mul(box).mul(night).mul(0.75)).mul(powerAt());

    const mesh = new THREE.InstancedMesh(body, mat, n);
    mesh.count = 0; mesh.frustumCulled = false; mesh.name = 'storefrontSigns';
    this.mesh = mesh; this.root.add(mesh);
  }

  private pen!: CanvasRenderingContext2D; private tex: THREE.DataArrayTexture | null = null;
  private readonly cells = new TextCells(MAX_SIGN_TEXTS); private readonly widths = new Float32Array(MAX_SIGN_TEXTS); private first = true; private sent = false; private missing = false;

  /** one text into its layer, rows bottom-up like a flipped canvas */
  private write(text: string, layer: number) {
    const g = this.pen, tex = this.tex!, { width: cw, height: ch } = tex.image, font = (px: number) => `700 ${px}px "T74 Heros Cn", "T74 Heros", "Arial Narrow", Helvetica, Arial, sans-serif`;
    g.clearRect(0, 0, cw, ch); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let px = Math.round(ch * 0.8); g.font = font(px);
    while (g.measureText(text).width > cw * 0.96 && px > 8) { px -= 1; g.font = font(px); }
    g.fillText(text, cw / 2, ch / 2 + px * 0.04);
    // the text's width in layer heights: the shader fits that box, not the whole layer, to the board
    this.widths[layer] = Math.min(cw * 0.98, g.measureText(text).width + px * 0.3) / ch;
    const rgba = g.getImageData(0, 0, cw, ch).data, out = tex.image.data as Uint8Array, o = layer * cw * ch;
    for (let y = 0; y < ch; y++) { const src = (ch - 1 - y) * cw * 4, dst = o + y * cw; for (let x = 0; x < cw; x++) out[dst + x] = rgba[src + x * 4 + 3]; }
    if (this.sent) tex.addLayerUpdate(layer); // until it has gone up whole once, naming layers would leave out the rest
    tex.needsUpdate = true;
  }

  update(dt: number, cam: THREE.Vector3, night: number) {
    storefrontUniforms.night.value = night;
    this.t -= dt; if (!this.mesh || (this.t > 0 && !this.missing)) return;
    this.t = 0.5;
    const R = this.R, s = this.signs, near: [number, number][] = [];
    for (let i = 0; i < s.length; i++) {
      const dx = Math.abs(s[i].x - cam.x), dz = Math.abs(s[i].z - cam.z);
      if (dx <= R && dz <= R) near.push([dx * dx + dz * dz, i]);
    }
    near.sort((a, b) => a[0] - b[0]);
    const fresh = this.cells.want(near.map((n) => s[n[1]].text), this.first ? Infinity : PER_FRAME);
    for (const f of fresh) this.write(f.text, f.layer);
    if (near.length) this.first = false;
    this.missing = fresh.length === PER_FRAME; // more to come next frame
    let k = 0;
    for (const [, i] of near) {
      const layer = this.cells.get(s[i].text); if (layer === undefined) continue; // its text comes in a frame or two, or it is past the nearest 256
      this.mesh.setMatrixAt(k, this.mats[i]);
      const c = this.aCell.array as Float32Array; c.set(this.cell.subarray(i * 4, i * 4 + 4), k * 4); c[k * 4] = layer; c[k * 4 + 1] = this.widths[layer];
      (this.aCol.array as Float32Array).set(this.cols.subarray(i * 4, i * 4 + 4), k * 4);
      (this.aLet.array as Float32Array).set(this.letters.subarray(i * 4, i * 4 + 4), k * 4);
      k++;
    }
    this.mesh.count = k;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.aCell.needsUpdate = this.aCol.needsUpdate = this.aLet.needsUpdate = true;
  }

  dispose() { this.root.removeFromParent(); this.mesh?.geometry.dispose(); this.tex?.dispose(); }
}
