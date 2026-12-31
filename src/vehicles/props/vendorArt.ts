import * as THREE from 'three/webgpu';

/**
 * Narrative's painted vendor art (assets/prompts: vendor.<brand>.cart, vendor.<brand>.umbrella),
 * ingested as art/vendors/vendor_<brand>_cart.png (1536×512) and vendor_<brand>_umbrella.png
 * (768×1024: one triangular gore, apex top centre, rim along the bottom, black outside).
 * Resolved at build time, so a missing file costs nothing: the cart keeps its canvas panel
 * and the umbrella its stripe slots.
 */
let urls: Record<string, string> = {};
try {
  urls = import.meta.glob('/art/vendors/*.{png,jpg,webp}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
} catch { urls = {}; }

export type VendorArtKind = 'cart' | 'umbrella';

/** Painted with a name the game no longer uses: stripes and our own lettering until they are painted again. */
const OLD_NAME = new Set(['dominick_red_hots']);
/** URL of a brand's art (brand id without the 'brand.' prefix, e.g. 'big_cyrus'), or null. */
export function vendorArtUrl(brand: string | null, kind: VendorArtKind): string | null {
  if (!brand || OLD_NAME.has(brand)) return null;
  for (const ext of ['png', 'webp', 'jpg']) {
    const u = urls[`/art/vendors/vendor_${brand}_${kind}.${ext}`];
    if (u) return u;
  }
  return null;
}

const cache = new Map<string, Promise<THREE.Texture>>();
const loader = new THREE.TextureLoader();
/** Shared texture per URL (several carts of one brand use one upload). Never disposed per cart. */
export function vendorArtTexture(url: string): Promise<THREE.Texture> {
  let p = cache.get(url);
  if (!p) {
    p = loader.loadAsync(url).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
    cache.set(url, p);
  }
  return p;
}

/**
 * Which art each of the 8 umbrella gores shows. Plain: the brand's gore on all 8.
 * Sewn (brothers path): this brand on gores 0-3, the other on 4-7 (as the stripe slots);
 * with the shared "DOMINICK & CYRUS" gore, Narrative's layout instead: brothers on the even
 * gores, big_cyrus on 1 and 3, dominick_red_hots on 5 and 7. Null entries keep their stripes.
 */
export function goreLayout(brand: string | null, sewnWith: string | null, brothers: boolean): (string | null)[] {
  const mine = vendorArtUrl(brand, 'umbrella');
  if (sewnWith === null) return Array(8).fill(mine);
  const theirs = vendorArtUrl(sewnWith, 'umbrella');
  const shared = brothers ? vendorArtUrl('brothers', 'umbrella') : null;
  if (shared) {
    const cyrus = vendorArtUrl('big_cyrus', 'umbrella'), dom = vendorArtUrl('dominick_red_hots', 'umbrella');
    return [shared, cyrus, shared, cyrus, shared, dom, shared, dom];
  }
  return [mine, mine, mine, mine, theirs, theirs, theirs, theirs];
}

/**
 * Canopy gore geometry over the stripe canopy (same curve, lifted 4 mm), one group per gore
 * (material index = gore). UVs map the art's triangle: apex (0.5, 1), rim from (0, 0) to (1, 0).
 */
export function goreGeometry(x: number, z: number, top: number, r: number, rings = 6, cols = 4): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const g = new THREE.BufferGeometry();
  for (let k = 0; k < 8; k++) {
    const a0 = (k / 8) * Math.PI * 2, a1 = ((k + 1) / 8) * Math.PI * 2;
    const base = pos.length / 3, start = idx.length;
    for (let i = 0; i <= rings; i++) {
      const t = i / rings, rr = r * t, yy = top - 0.38 * t * t + 0.004;
      for (let j = 0; j <= cols; j++) {
        const s = j / cols, a = a0 + (a1 - a0) * s;
        pos.push(x + Math.cos(a) * rr, yy, z + Math.sin(a) * rr);
        // seen from outside, increasing angle runs right to left, so u = 0.5 - (s - 0.5): unmirrored
        uv.push(0.5 + (0.5 - s) * t, 1 - t);
      }
    }
    for (let i = 0; i < rings; i++) for (let j = 0; j < cols; j++) {
      const p = base + i * (cols + 1) + j, q = p + cols + 1;
      idx.push(p, p + 1, q, p + 1, q + 1, q);
    }
    g.addGroup(start, idx.length - start, k);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // apex vertices sit only in zero-area triangles: give them the pole's up normal
  const n = g.getAttribute('normal');
  for (let k = 0; k < 8; k++) for (let j = 0; j <= cols; j++) n.setXYZ(k * (rings + 1) * (cols + 1) + j, 0, 1, 0);
  return g;
}
