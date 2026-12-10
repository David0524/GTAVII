import * as THREE from 'three/webgpu';

/**
 * A compressed (KTX2) texture's CPU mip arrays dropped once the renderer has uploaded it (Textures calls onUpdate right
 * after the upload). Ours are never re-uploaded (no needsUpdate after load), so the GPU copy is all that's used; kept, the
 * garment and head maps held ~29 MB on the High route (perf). ?keepcpu keeps them.
 */
export function releaseAfterUpload<T extends THREE.Texture>(t: T): T {
  if (typeof location !== 'undefined' && location.search.includes('keepcpu')) return t;
  const c = t as unknown as THREE.CompressedTexture;
  if (!c.isCompressedTexture) return t;
  const prev = t.onUpdate;
  t.onUpdate = (tex: THREE.Texture) => {
    prev?.call(t, tex);
    const ct = tex as unknown as THREE.CompressedTexture;
    if (ct.mipmaps?.length) ct.mipmaps = [] as unknown as typeof ct.mipmaps;
    t.onUpdate = prev ?? null;
  };
  return t;
}
