/**
 * A dialogue line must never hold a mission (P0 2026-12-09: M1's first line froze because the voice promise never
 * settled; on iOS a suspended AudioContext stops the audio clock, so a clip that "plays" never ends).
 * The line lasts its reading time, or the voice if that's longer, but the wait on the voice is capped at the clip's
 * length + LINE_SLACK (or, with no known length, the reading time + LINE_SLACK). A voice that rejects, or a missing or
 * suspended voice (undefined), settles at the reading time. Returns how the line ended, for the bot's lines.jsonl.
 */
export const LINE_SLACK = 0.5;

export type LineEnd = 'voice' | 'reading' | 'cap' | 'error';

export function settleLine(
  voiced: Promise<unknown> | undefined | null,
  readingSecs: number,
  clipSecs?: number,
  sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
): Promise<LineEnd> {
  const reading = sleep(Math.max(0, readingSecs) * 1000).then(() => 'reading' as const);
  if (!voiced) return reading;
  const capSecs = (clipSecs !== undefined && clipSecs > 0 ? clipSecs : readingSecs) + LINE_SLACK;
  const voice = Promise.race([
    voiced.then(() => 'voice' as const, () => 'error' as const),
    sleep(capSecs * 1000).then(() => 'cap' as const),
  ]);
  // the later of reading time and (voice or its cap); a capped voice wins the label so held lines show up in logs
  return Promise.all([voice, reading]).then(([v]) => v);
}
