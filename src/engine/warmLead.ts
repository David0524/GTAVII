/** The hidden lead the character warm-up draws. His own head first: a synchronous spawn without it built (and warmed) the
 *  generated head, and that was the head the factory then took for granted. */
import type * as THREE from 'three/webgpu';

interface Heads<C> { spawn(g: THREE.Group, d: { seed: number; hero: string }): C; ensureCastHeads?(ids: readonly string[]): Promise<void> }
/** @param patience ms after which a slow or lost download no longer holds the characters back */
export async function warmLead<C>(f: Heads<C>, group: THREE.Group, hero: string, patience = 15_000): Promise<C> {
  let t: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([Promise.resolve(f.ensureCastHeads?.([hero])).catch(() => undefined), new Promise((r) => { t = setTimeout(r, patience); })]);
  clearTimeout(t); return f.spawn(group, { seed: 74, hero });
}
