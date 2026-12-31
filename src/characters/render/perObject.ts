/**
 * One material for many people: what differs from person to person (skin tone, hair colour, how far the lips part) is read from the mesh that is
 * drawn, not written into a material of its own. three builds a shader graph per material (20 to 60 ms each, engine 9.4.2: 48 of 60 near people's
 * graphs were exact repeats), and only the numbers were different.
 *   const tint = own('tint', new THREE.Color(1, 1, 1)); ... mesh.userData.look = { tint: new THREE.Color(...) };
 */
import { texture, uniform, uv } from 'three/tsl';
import * as THREE from 'three/webgpu';

export type LookValue = number | THREE.Vector3 | THREE.Color;
export type Look = Record<string, LookValue>;
/** a uniform whose value is the drawn mesh's userData.look[key], `init` where it has none */
export function own(key: string, init: LookValue): any {
  return (uniform(init as never) as any).onObjectUpdate(({ object }: { object: THREE.Object3D | null }) => ((object?.userData as { look?: Look } | undefined)?.look?.[key] ?? init));
}

/** a picture the drawn mesh brings itself: userData.maps[key] (a kit's or a head's own set, read live: a larger one that arrives later is picked up).
 *  init: what the graph is built with. Nodes of one key are one binding, whatever picture each was built with (three merges by picture: two 1x1 stand-ins became one) */
export function ownTexture(key: string, init: THREE.Texture, at?: unknown): any {
  const n = texture(init, (at ?? uv()) as never) as any;
  n.getUniformHash = () => `own:${key}`;
  return n.onObjectUpdate(({ object }: { object: THREE.Object3D | null }) => ((object?.userData as { maps?: Record<string, THREE.Texture | null> } | undefined)?.maps?.[key] ?? undefined));
}

/** one pixel that stands for a picture still to come. Filtered as the pictures are: with a DataTexture's own nearest filter three writes another
 *  shader (textureLoad for textureSample), so the warm-up compiled programs nobody wears and the real ones came in play */
export function smoothPixel(rgba: [number, number, number, number], name = ''): THREE.DataTexture { const t = new THREE.DataTexture(new Uint8Array(rgba), 1, 1); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.name = name; t.needsUpdate = true; return t; }
