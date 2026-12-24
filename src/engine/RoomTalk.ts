/**
 * What the people in a story room say to each other while the player looks about (narrative's content/room_talk.json): one exchange at a time, the first a few
 * seconds after he walks in, every one that fits once before any comes again. Never while a scene, a telephone or a fight is on, and never from nowhere:
 * who says a line has to be sitting or standing there. Pure; main.ts plays what it returns through audio's `overhear`.
 */
export interface RoomPerson { id: number; role: string; pose: string; x: number; y: number; z: number }
interface Talk { id: string; room: string; script: string; time?: [string, string]; after?: string | null; until?: string | null; people: { line: string; who: string; slot?: string; spot?: string }[] }
export interface RoomTalkFile { rules?: { firstS?: number; gapS?: [number, number]; radiusM?: number; duringMission?: boolean }; talk?: Talk[] }
export interface RoomNow { rooms: readonly string[]; minutes: number; busy: boolean; onJob: boolean; flag(f: string): boolean; people: readonly RoomPerson[]; me: { x: number; y: number; z: number } }
const FLOOR_M = 1.6, /** about how long a line takes, with the breath after it */ LINE_S = 4.5;
const hm = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0); };
const open = (min: number, w?: [string, string]) => { if (!w) return true; const a = hm(w[0]), b = hm(w[1]), m = ((min % 1440) + 1440) % 1440; return a <= b ? m >= a && m < b : m >= a || m < b; };

export class RoomTalk {
  private room = ''; private inFor = 0; private next = 0; private heard = new Map<string, number>(); private n = 0; private playing = 0;
  constructor(private file: RoomTalkFile, private rng: () => number = Math.random) {}
  get on() { return this.playing > 0; }
  /** the people who would say it, one for each part, or null when one of them is missing */
  cast(t: Talk, w: RoomNow): RoomPerson[] | null {
    const r = this.file.rules?.radiusM ?? 9, near = w.people.filter((p) => p.pose !== 'lie' && Math.abs(p.y - w.me.y) < FLOOR_M && Math.hypot(p.x - w.me.x, p.z - w.me.z) < r).sort((a, b) => Math.hypot(a.x - w.me.x, a.z - w.me.z) - Math.hypot(b.x - w.me.x, b.z - w.me.z));
    // two of a kind in turn are two people: l1 and l2 of the residents by the elevator
    const part = new Map<string, RoomPerson>(), used = new Set<RoomPerson>(), out: RoomPerson[] = []; let last = '', odd = 0;
    for (const p of t.people) { const k0 = `${p.who}|${p.slot ?? p.spot ?? ''}`; odd = k0 === last ? 1 - odd : 0; last = k0; const k = `${k0}|${odd}`; let q = part.get(k); if (!q) { q = near.find((c) => !used.has(c) && (p.slot ? c.role === p.slot : true)); if (!q) return null; used.add(q); part.set(k, q); } out.push(q); }
    return out;
  }
  update(dt: number, w: RoomNow): { script: string; at: [number, number, number]; radius: number } | 'stop' | null {
    const R = this.file.rules ?? {}, mine = (this.file.talk ?? []).filter((t) => w.rooms.includes(t.room)), room = mine[0]?.room ?? '';
    if (room !== this.room) { const was = this.playing > 0; this.room = room; this.inFor = 0; this.next = R.firstS ?? 8; this.playing = 0; if (was) return 'stop'; }
    if (!room) return null;
    if (w.busy || (w.onJob && R.duringMission === false)) { this.next = Math.max(this.next, this.inFor + 6); if (this.playing > 0) { this.playing = 0; return 'stop'; } return null; }
    this.inFor += dt; if (this.playing > 0 && (this.playing -= dt) > 0) return null; if (this.inFor < this.next) return null;
    const fit = mine.filter((t) => open(w.minutes, t.time) && (!t.after || w.flag(t.after)) && (!t.until || !w.flag(t.until))).sort((a, b) => (this.heard.get(a.id) ?? -1) - (this.heard.get(b.id) ?? -1));
    for (const t of fit) { const c = this.cast(t, w); if (!c) continue;
      this.heard.set(t.id, this.n++); this.playing = t.people.length * LINE_S; const [lo, hi] = R.gapS ?? [25, 50]; this.next = this.inFor + this.playing + lo + this.rng() * (hi - lo);
      return { script: t.script, at: [c[0].x, c[0].y + (c[0].pose === 'sit' ? 1.15 : 1.6), c[0].z], radius: Math.max(4, R.radiusM ?? 9) }; }
    this.next = this.inFor + 5; return null; // nobody there to say it: look again in a while
  }
}
