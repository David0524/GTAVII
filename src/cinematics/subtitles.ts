/** Subtitle cards from narrative's pre-broken lines (pure; the player and the test use it). */
/** Which subtitle card shows at fraction u (0..1) of a line: up to 2 lines per card, cards timed by their share of the characters. */
export function subtitleCard(pre: string[], u: number): { index: number; lines: string[] } {
  if (pre.length <= 2) return { index: 0, lines: pre };
  const a = pre.slice(0, 2), b = pre.slice(2, 4), na = a.join(' ').length, nb = b.join(' ').length;
  return u < na / (na + nb) ? { index: 0, lines: a } : { index: 1, lines: b };
}
