/** The look the game starts in: neutral HDR on every tier (oversight for the owner, 2026-12-25). Low has it without the baked light (gi/wantsBake.ts).
 *  ?look= always wins: film, the 1974 look the game shipped with, is the way back. */
export type LookName = 'film' | 'hdr' | 'hdr-neutral';
export const DEFAULT_LOOK: LookName = 'hdr';
export const isLook = (n: string | null): n is LookName => n === 'film' || n === 'hdr' || n === 'hdr-neutral';
export const lookOf = (p: URLSearchParams): LookName => { const n = p.get('look'); return isLook(n) ? n : DEFAULT_LOOK; };
