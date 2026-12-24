/** Pure tier logic for compressed textures (shared by src/render/Textures.ts and tools/textures/ktx2.ts; no three import). */
export type TextureKind = 'color' | 'normal' | 'data';
export type QualityName = 'low' | 'medium' | 'high' | 'ultra';

/** Largest tier (longest side, px) each preset loads. Phones run Low; desktop High/Ultra gets the 2K hero tier. */
export const TIER_FOR_QUALITY: Record<QualityName, number> = { low: 512, medium: 1024, high: 2048, ultra: 2048 };

/** Pick the tier to load: the largest available ≤ budget, else the smallest available. */
export function pickTier(available: readonly number[], quality: QualityName): number | null {
  if (!available.length) return null;
  const budget = TIER_FOR_QUALITY[quality], sorted = [...available].sort((a, b) => a - b);
  const fit = sorted.filter((t) => t <= budget);
  return fit.length ? fit[fit.length - 1] : sorted[0];
}

/** Tiers to try in order: the pick, then smaller ones (a missing file falls back down, never up). */
export function tierOrder(available: readonly number[], quality: QualityName): number[] {
  const p = pickTier(available, quality); if (p === null) return [];
  return [...available].filter((t) => t <= p).sort((a, b) => b - a);
}

/**
 * Approximate GPU bytes once uploaded, with mips (×4/3). ETC1S (colour) transcodes to BC1/ETC2 RGB at 0.5 B/px
 * (BC3/BC7 with alpha at 1 B/px; we assume the opaque case); UASTC (normal/data) to BC7/ASTC 4x4 at 1 B/px.
 * An uncompressed RGBA8 fallback is 4 B/px: the reason this pipeline exists (a 2K RGBA8 set is ~22 MB per map).
 */
export function gpuBytes(w: number, h: number, kind: TextureKind | 'rgba8'): number {
  const bpp = kind === 'color' ? 0.5 : kind === 'rgba8' ? 4 : 1;
  return Math.round(w * h * bpp * 4 / 3);
}

