/** The lead's own head, before his body is built: a build without it gave him (and warmed) the generated head, and that
 *  was the head the factory then took for granted. */
interface Heads { ensureCastHeads?(ids: readonly string[]): Promise<void> }
/** @param patience ms after which a slow or lost download no longer holds the characters back */
export async function leadHead(f: Heads, hero: string, patience = 15_000): Promise<void> {
  let t: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([Promise.resolve(f.ensureCastHeads?.([hero])).catch(() => undefined), new Promise((r) => { t = setTimeout(r, patience); })]);
  clearTimeout(t);
}
