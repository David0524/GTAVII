/**
 * No-GPS route call-outs (narrative's content/barks/route_calls.json), stitched from rendered fragments.
 *
 * The UI (Route.ts voicedCallout) fills a template's {street}/{avenue} with the turn's name and commits
 * 'audio:route_call' { voice, text }. Those filled lines can't be rendered whole ahead of time, so the build renders,
 * per speaker: each template's text before and after its slot, and every street and avenue name as the UI words it
 * (callout(): "Thirty-First", "Eighth Avenue", "Broadway"). At runtime the three takes are joined with short gaps.
 * Shared by tools/audio/voices.ts (build) and AudioSystem.routeCall (runtime) so both split identically.
 */
export interface CallLine { context: string; text: string; emotion?: string }

const ONES = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty'];
const TENTH = ['', '', 'Twentieth', 'Thirtieth', 'Fortieth', 'Fiftieth'];
function numberWord(n: number) { if (n < 20) return ONES[n]; const t = Math.floor(n / 10), o = n % 10; return o ? `${TENS[t]}-${ONES[o]}` : TENTH[t]; }
/** The name the UI puts in a slot for a street (same rule as src/ui/map/Route.ts callout()). */
export function slotName(onto: string): string {
  const st = onto.match(/^(?:West|East) (\d+)(?:st|nd|rd|th) Street$/), av = onto.match(/^(\d+)(?:st|nd|rd|th) Avenue$/);
  return st ? numberWord(+st[1]) : av ? `${numberWord(+av[1])} Avenue` : onto;
}

/** Who speaks each context when the game doesn't name the passenger (narrative: the cardiac fare's calls are Rose's). */
export const ROUTE_DEFAULT_SPEAKER: Record<string, string> = {
  fare: 'npc.cab_fare_businessman', fare_tourist: 'npc.cab_fare_tourist', cabbie: 'npc.cab_driver', odessa: 'char.odessa_pruitt',
  delphine: 'char.delphine_moore', nick: 'char.nick_varelas', emergency: 'npc.cab_fare_night_worker',
};
/** Every speaker a context can have: the voiceByPassenger ids mapped to it, plus the default. Quest keys map to their fare. */
export function speakersFor(context: string, table: Record<string, string>): string[] {
  const s = new Set<string>([ROUTE_DEFAULT_SPEAKER[context] ?? 'npc.cab_fare_businessman']);
  for (const [id, ctx] of Object.entries(table)) if (ctx === context && /^(npc|char)\./.test(id)) s.add(id);
  return [...s];
}

/** A template split at its slots (one kind, any count, all filled with the same name): the fixed parts around them, as
 *  each is spoken on its own, and the slot kind. parts.length = slots + 1; empty parts are skipped when speaking. */
export function splitCall(text: string): { parts: string[]; slot: 'street' | 'avenue' } | null {
  const kinds = [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]); if (!kinds.length || kinds.some((k) => k !== kinds[0]) || !/^(street|avenue)$/.test(kinds[0])) return null;
  // A part spoken alone: no leading punctuation; "{street}'s one way" -> "is one way" (a contraction can't stand alone).
  const parts = text.split(/\{(?:street|avenue)\}/).map((p, i) => (i === 0 ? p : p.replace(/^['’]s\b/, ' is').replace(/^[\s.,;:!?]+/, '')).trim());
  return { parts, slot: kinds[0] as 'street' | 'avenue' };
}
/** The emotion slot names are read in for a context: the commonest among its templated lines. */
export function slotEmotion(context: string, lines: CallLine[]): string {
  const c = new Map<string, number>(); for (const l of lines) if (l.context === context && /\{(street|avenue)\}/.test(l.text)) c.set(l.emotion ?? 'neutral', (c.get(l.emotion ?? 'neutral') ?? 0) + 1);
  return [...c].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'neutral';
}
/** Recover the template and slot value from a filled line the UI sent. */
export function matchCall(text: string, context: string, lines: CallLine[]): { line: CallLine; value: string } | null {
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const l of lines) { if (l.context !== context || !splitCall(l.text)) continue;
    const raw = l.text.split(/\{(?:street|avenue)\}/); const re = new RegExp('^' + raw.map(esc).join('(.+?)') + '$'); const m = text.match(re);
    if (m && m.slice(1).every((v) => v === m[1])) return { line: l, value: m[1] }; }
  return null;
}
