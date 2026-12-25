/** The baked light comes with the HDR look, which it was tuned for (oversight, 2026-12-24): ?gi=1 forces it, ?gi=0 keeps it off, and
 *  Low only gets it when asked. Read once at the start: a look switched during play keeps the light it started with. */
export const wantsBake = (p: URLSearchParams, low: boolean): boolean => p.get('gi') === '1' || (p.get('gi') !== '0' && !low && p.get('look') === 'hdr');
