/** What there is to do before a story job's hour (narrative's content/ui/free_hours.json): for the "Not yet" card. */
import FILE from '../../content/ui/free_hours.json';
export interface FreeHour { text: string; at: string; hours: string[]; kind: string; side?: string }
const min = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
/** "About 20 hours, all yours." */
export function hoursYours(mins: number): string { const h = Math.round(mins / 60); return mins < 60 ? `${Math.max(1, Math.round(mins))} minutes, all yours.` : `About ${h} hour${h === 1 ? '' : 's'}, all yours.`; }
/** At most three that are open now, the nearest first, never two of a kind; side jobs he has done drop out. */
export function freeHours(mission: string, now: number, me: { x: number; z: number }, placeAt: (ref: string) => { x: number; z: number } | null, done: (side: string) => boolean): (FreeHour & { x: number; z: number })[] {
  const rows = (FILE as unknown as { before: Record<string, FreeHour[]> }).before[mission] ?? [], open = (r: FreeHour) => { const a = min(r.hours[0]), b = min(r.hours[1]); return a <= b ? now >= a && now < b : now >= a || now < b; }, out: (FreeHour & { x: number; z: number; d: number })[] = [];
  for (const r of rows) { if (!open(r) || (r.side && done(r.side))) continue; const at = placeAt(r.at); if (at) out.push({ ...r, x: at.x, z: at.z, d: Math.hypot(at.x - me.x, at.z - me.z) }); }
  const kinds = new Set<string>(); return out.sort((a, b) => a.d - b.d).filter((r) => !kinds.has(r.kind) && !!kinds.add(r.kind)).slice(0, 3);
}
