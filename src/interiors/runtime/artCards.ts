/**
 * Procedural art cards for exact-text art slots that are final in code (oversight 10 Dec: the diner menu letter boards are
 * not image-pack art). Engine: for an art slot whose id is in ART_TEXT with kind 'letterboard' (isProceduralArt), use
 * artCardTexture(id, w / h) instead of looking for an image. Main thread (canvas). Cached per id and aspect.
 */
import * as THREE from 'three/webgpu';
import { ART_TEXT } from '../artText';

export const isProceduralArt = (id?: string) => !!id && ART_TEXT[id]?.kind === 'letterboard';
const cache = new Map<string, THREE.Texture>();
/** Grooved black felt with white push-in letters, a hair crooked, the odd letter missing (deterministic per board). */
export function artCardTexture(id: string, aspect: number, H = 512): THREE.Texture | null {
  const t = ART_TEXT[id]; if (!t || t.kind !== 'letterboard') return null;
  const key = `${id}:${aspect.toFixed(2)}:${H}`; const hit = cache.get(key); if (hit) return hit;
  const W = Math.max(64, Math.min(2048, Math.round(H * aspect)));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  g.fillStyle = t.paper ?? '#141412'; g.fillRect(0, 0, W, H);
  const lines = t.lines ?? [];
  g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; for (let y = 0; y < H; y += H / 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  const rows = [t.title, '', ...lines], lh = H / (rows.length + 1), px = Math.min(lh * 0.62, (W * 0.9) / Math.max(...rows.map((r) => r.length)) / 0.62);
  g.font = `bold ${Math.round(px)}px "Helvetica Neue", Helvetica, Arial, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle';
  let hsh = 48271 * 977; const rnd = () => { hsh = (hsh * 16807) % 2147483647; return hsh / 2147483647; }; for (let q = 0; q < 8; q++) rnd();   // warmed up: the first draws of a small seed sit near 0
  rows.forEach((row, ri) => { const y = lh * (ri + 1), x0 = ri === 0 ? (W - g.measureText(row).width) / 2 : W * 0.05; let x = x0;
    for (const ch of row) { const w = g.measureText(ch).width; if (ch !== ' ' && (ri === 0 || x === x0 || rnd() > 0.006)) { g.save(); g.translate(x + w / 2, y + (rnd() - 0.5) * px * 0.08); g.rotate((rnd() - 0.5) * 0.08); g.fillStyle = '#eceae2'; g.fillText(ch, -w / 2, 0); g.restore(); } x += w * 1.02; } });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; cache.set(key, tex); return tex;
}
