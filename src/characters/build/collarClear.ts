/**
 * A collar goes round the neck it is worn on. A draped kit was hung on one neck; on a wider one, or one that leans back, the nape stood through the
 * collar in a bare patch (Mei-lin's coat). Round the neck by angle, the cloth moves out as far as its inmost layer needs to clear the skin by GAP,
 * all layers together, and eases back to nothing below the collar. In place, before the kit's mesh is made.
 */
import type * as THREE from 'three/webgpu';

const NA = 48, DH = 0.006, MAX = 0.03, DOWN = 0.075;
/** cloth: positions without the lift. skins: meshes in the lifted bind space with the skin test for a vertex. neck: the neck joint (no lift). */
export function clearCollar(cloth: Float32Array, lift: number, neck: [number, number, number], skins: { geo: THREE.BufferGeometry; skin: (v: number) => boolean }[], gap: { front: number; back: number }): number {
  const y0 = neck[1] - 0.04, y1 = neck[1] + 0.075, NH = Math.ceil((y1 - y0) / DH), cx = neck[0], cz = neck[2], R = new Float32Array(NA * NH), bin = (x: number, z: number) => (Math.floor(((Math.atan2(x - cx, z - cz) + Math.PI) / (2 * Math.PI)) * NA) + NA) % NA;
  const put = (x: number, y: number, z: number) => { if (y < y0 || y >= y1) return; const r = Math.hypot(x - cx, z - cz); if (r > 0.11) return; const k = Math.floor((y - y0) / DH) * NA + bin(x, z); if (r > R[k]) R[k] = r; };
  for (const { geo, skin } of skins) {
    const P = geo.attributes.position, I = geo.index!;
    for (let t = 0; t < I.count; t += 3) {
      const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2), ya = P.getY(a) - lift; if (ya < y0 - 0.02 || ya > y1 + 0.02 || !skin(a) || !skin(b) || !skin(c)) continue;
      for (const [u, w] of [[0, 0], [1, 0], [0, 1], [0.5, 0], [0, 0.5], [0.5, 0.5], [0.33, 0.33]]) { const q = 1 - u - w; put(P.getX(a) * q + P.getX(b) * u + P.getX(c) * w, (P.getY(a) * q + P.getY(b) * u + P.getY(c) * w) - lift, P.getZ(a) * q + P.getZ(b) * u + P.getZ(c) * w); }
    }
  }
  const need = new Float32Array(NA), n = cloth.length / 3;
  for (let v = 0; v < n; v++) {
    const x = cloth[v * 3], y = cloth[v * 3 + 1], z = cloth[v * 3 + 2]; if (y < y0 + 0.02 || y >= y1) continue;
    const r = Math.hypot(x - cx, z - cz); if (r > 0.12) continue; const a = bin(x, z), k = Math.floor((y - y0) / DH) * NA, s = Math.max(R[k + a], R[k + ((a + 1) % NA)], R[k + ((a + NA - 1) % NA)]); if (!s) continue;
    const back = 0.5 - 0.5 * ((z - cz) / Math.max(r, 1e-4)), want = s + gap.front + (gap.back - gap.front) * back - r;
    if (want > need[a] && want < MAX + 0.02) need[a] = Math.min(MAX, want);
  }
  // even round the neck: no less than asked anywhere, no steps
  let N = Float32Array.from(need); for (let i = 0; i < 4; i++) N = N.map((x, a) => Math.max(need[a], (N[(a + NA - 1) % NA] + 2 * x + N[(a + 1) % NA]) / 4));
  let moved = 0; if (!N.some((x) => x > 1e-4)) return 0;
  for (let v = 0; v < n; v++) {
    const x = cloth[v * 3], y = cloth[v * 3 + 1], z = cloth[v * 3 + 2]; if (y < neck[1] - DOWN) continue;
    const r = Math.hypot(x - cx, z - cz); if (r > 0.2 || r < 1e-3) continue;
    const f = ((Math.atan2(x - cx, z - cz) + Math.PI) / (2 * Math.PI)) * NA - 0.5, a = Math.floor(f), t = f - a, m = N[(a + NA) % NA] * (1 - t) + N[(a + 1 + NA) % NA] * t;
    const w = Math.min(1, (y - (neck[1] - DOWN)) / 0.05) * Math.min(1, Math.max(0, (0.2 - r) / 0.08)), d = m * w * w * (3 - 2 * w); if (d < 1e-5) continue;
    cloth[v * 3] += ((x - cx) / r) * d; cloth[v * 3 + 2] += ((z - cz) / r) * d; moved++;
  }
  return moved;
}
