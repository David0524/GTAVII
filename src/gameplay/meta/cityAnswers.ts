/**
 * What the street says the day after (narrative's content/next_day.json, "talk"): two passers-by about a mission he has finished, at its place, or about a
 * deed of his within 150 m of where he did it. From six the next morning, for three days, once each; not while a scene is on or the police are after him.
 * The paper is UI's (ui/news/PlayerNews.ts). Pure: the facade feeds it deeds and the clock. Saved.
 */
import { inWindow } from './randomEvents';

export type DeedKind = 'officer' | 'shop_wrecked' | 'shop_robbed' | 'hero' | 'fire' | 'crash';
export interface NextDay {
  missions?: { mission: string; requires?: string | string[]; talk?: { script: string; at: string; time?: [string, string]; requires?: string | string[] } }[];
  deeds?: { deed: string; talk?: string[] }[];
}
interface Heard { /** its key, once said */ id: string; script: string; x: number; z: number; r: number; time?: [string, string]; needs: string[]; from: number }
export interface Deed { kind: DeedKind; x: number; z: number; /** minutes since day 0 */ at: number; talk: string }
const DAY = 1440, SIX = 360, KEEP = 3;
/** the first minute of the talk about something that happened at `at` */
export const nextMorning = (at: number) => (Math.floor(at / DAY) + 1) * DAY + SIX;
const list = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

export class CityAnswers {
  private data: NextDay = {}; private resolve: (ref: string) => [number, number] | null = () => null;
  deeds: Deed[] = []; readonly done = new Map<string, number>(); readonly said = new Set<string>();
  load(d: NextDay, resolve: (ref: string) => [number, number] | null) { this.data = d ?? {}; this.resolve = resolve; }
  /** one of a kind a day; the newest eight are talked about */
  deed(kind: DeedKind, x: number, z: number, at: number) {
    if (this.deeds.some((q) => q.kind === kind && Math.floor(q.at / DAY) === Math.floor(at / DAY))) return false;
    const talks = this.data.deeds?.find((q) => q.deed === kind)?.talk ?? []; if (!talks.length) return false;
    this.deeds.push({ kind, x, z, at, talk: talks[this.deeds.filter((q) => q.kind === kind).length % talks.length] }); if (this.deeds.length > 8) this.deeds.shift(); return true;
  }
  mission(id: string, at: number) { if (!this.done.has(id)) this.done.set(id, at); }
  /** the talk he comes upon now, or null; it is said once */
  tick(w: { x: number; z: number; at: number; busy: boolean; flag?: (f: string) => boolean }): { id: string; script: string; spot: [number, number]; radius: number } | null {
    if (w.busy) return null; let best: Heard | null = null, bd = Infinity;
    const all: Heard[] = [];
    for (const m of this.data.missions ?? []) { const t = this.done.get(m.mission), k = m.talk; if (t === undefined || !k) continue; const p = this.resolve(k.at); if (p) all.push({ id: `next:${m.mission}`, script: k.script, x: p[0], z: p[1], r: 14, time: k.time, needs: [...list(m.requires), ...list(k.requires)], from: nextMorning(t) }); }
    for (const q of this.deeds) all.push({ id: `next:${q.kind}:${Math.floor(q.at / DAY)}`, script: q.talk, x: q.x, z: q.z, r: 150, needs: [], from: nextMorning(q.at), time: ['08:00', '23:00'] });
    for (const h of all) {
      if (this.said.has(h.id) || w.at < h.from || w.at >= h.from + KEEP * DAY || !inWindow(w.at, h.time) || h.needs.some((f) => !w.flag?.(f))) continue;
      const d = Math.hypot(h.x - w.x, h.z - w.z); if (d <= h.r && d < bd) { bd = d; best = h; }
    }
    if (!best) return null; this.said.add(best.id);
    // about a deed they talk where he is, a few steps off, not at the very spot
    return { id: best.id, script: best.script, spot: best.r > 20 ? [w.x + 5, w.z + 3] : [best.x, best.z], radius: 14 };
  }
  serialize() { return { deeds: this.deeds, done: [...this.done], said: [...this.said] }; }
  restore(d: unknown) { const x = d as { deeds?: Deed[]; done?: [string, number][]; said?: string[] } | undefined; this.deeds = (x?.deeds ?? []).filter((q) => q && Number.isFinite(q.at)); this.done.clear(); for (const [k, v] of x?.done ?? []) this.done.set(k, v); this.said.clear(); for (const s of x?.said ?? []) this.said.add(s); }
}
