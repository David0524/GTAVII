import * as THREE from 'three/webgpu';

/**
 * A compressed (KTX2) texture's CPU mip arrays dropped once the renderer has uploaded it (Textures calls onUpdate right
 * after the upload). Ours are never re-uploaded (no needsUpdate after load), so the GPU copy is all that's used; kept, the
 * garment and head maps held ~29 MB on the High route (perf). ?keepcpu keeps them.
 * Installed once per texture: a texture handed back from a cache and passed through here again wrapped the previous hook in
 * a new closure each time, and the chain held the mips (~25 MB, 160 closures in the High heap snapshot: perf).
 */
const hooked = new WeakSet<THREE.Texture>();
/** counts for the perf harness (globalThis.__charTexRelease): textures hooked, hooks that ran, repeat calls skipped */
export const releaseStats = { hooked: 0, released: 0, repeats: 0 };
(globalThis as Record<string, unknown>).__charTexRelease = releaseStats;
/** With `renderer`: uploaded right away (preloaded kits a scene never draws held their mips: 51 hooked, 0 released in the
 *  occupants scene; the GPU copy is the same compressed size) */
export function releaseAfterUpload<T extends THREE.Texture>(t: T, renderer?: THREE.Renderer): T {
  if (typeof location !== 'undefined' && location.search.includes('keepcpu')) return t;
  const c = t as unknown as THREE.CompressedTexture;
  if (!c.isCompressedTexture) return t;
  if (hooked.has(t)) { releaseStats.repeats++; return t; }
  hooked.add(t); releaseStats.hooked++;
  const prev = t.onUpdate;
  const hook = (tex: THREE.Texture) => {
    if (t.onUpdate === hook) t.onUpdate = prev ?? null;
    prev?.call(t, tex);
    const ct = tex as unknown as THREE.CompressedTexture;
    if (ct.mipmaps?.length) { ct.mipmaps = [] as unknown as typeof ct.mipmaps; releaseStats.released++; }
  };
  t.onUpdate = hook;
  if (renderer && !(typeof location !== 'undefined' && location.search.includes('lazyupload'))) { try { renderer.initTexture(t); } catch { /* backend not up yet: released at first draw */ } }
  return t;
}
