/** The look the game starts in: neutral HDR on every tier (oversight for the owner, 2026-12-25); Low followed once its overcast light had shade at
 *  people's feet and on cars (look critic). ?look= always wins: film is the way back. */
export type LookName = 'film' | 'hdr' | 'hdr-neutral';
export const DEFAULT_LOOK: LookName = 'hdr';
export const isLook = (n: string | null): n is LookName => n === 'film' || n === 'hdr' || n === 'hdr-neutral';
export const lookOf = (p: URLSearchParams): LookName => { const n = p.get('look'); return isLook(n) ? n : DEFAULT_LOOK; };
