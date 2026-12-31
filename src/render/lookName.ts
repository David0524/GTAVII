/** The look the game starts in: neutral HDR on Medium, High and Ultra (oversight for the owner, 2026-12-25). Low keeps the 1974 film look for now: HDR
 *  with the baked light took 2.2 to 2.5% longer a frame there (two views, software renderer). ?look= always wins: film is the way back, hdr tries it on Low. */
export type LookName = 'film' | 'hdr' | 'hdr-neutral';
export const defaultLook = (low: boolean): LookName => (low ? 'film' : 'hdr');
export const isLook = (n: string | null): n is LookName => n === 'film' || n === 'hdr' || n === 'hdr-neutral';
export const lookOf = (p: URLSearchParams, low: boolean): LookName => { const n = p.get('look'); return isLook(n) ? n : defaultLook(low); };
