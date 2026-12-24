/**
 * Build plugin: the physics engine's wasm as a file of its own instead of 4.1 MB of base64 inside its script (the switch
 * src/shared/rapier.ts planned). Same bytes, taken out of the package's own text: 0.36 MB less on the wire, compiled while
 * it downloads, and no base64 decoding on the main thread. Dev and tests keep the package as it is.
 */
import type { Plugin } from 'vite';

export const INLINE = /[\w$]+\.toByteArray\(\s*"(AGFzbQ[A-Za-z0-9+/=]+)"\s*\)\.buffer/;

export function rapierWasm(): Plugin {
  return {
    name: 'rapier-wasm-file', apply: 'build', enforce: 'pre',
    transform(code, id) {
      if (!/rapier3d-compat[\\/].*\.m?js/.test(id)) return null;
      const m = INLINE.exec(code);
      if (!m) { if (code.includes('AGFzbQ')) this.error('rapier: the inlined wasm changed shape (tools/load/rapierWasm.ts)'); return null; }
      const ref = this.emitFile({ type: 'asset', name: 'rapier.wasm', source: Buffer.from(m[1], 'base64') });
      return { code: code.slice(0, m.index) + `import.meta.ROLLUP_FILE_URL_${ref}` + code.slice(m.index + m[0].length), map: null };
    },
  };
}
