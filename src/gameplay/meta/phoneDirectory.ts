/**
 * The 1974 phone (narrative's content/ui/phone.json; UI builds the screens, gameplay applies the calls).
 *  - Who: contacts in this lead's Pocketbook with a number (service numbers need no entry). A call may name its own
 *    `books` (lead-only calls: Luis's favours are Teddy's).
 *  - The dime: 10¢ from a payphone, free from the lead's own phone.
 *  - Never while wanted (the booth is a glass box); after 01:00 (to 07:00) only service numbers answer.
 *  - Each call has a cooldown in game minutes; `uses` is a per-act allowance shared by every call of that contact
 *    that has one (Luis: plate and cage share 3 an act).
 *  - Effects are returned as data for the facade to apply (relationship deltas, activities, a cab, the car, favours,
 *    bail, an info script, the office messages).
 * Messages: slips wait on each lead's channel (desk / service / office); `missionHooks` deliver one when a mission
 * opens. `messagePools` fill {who} {time} for chat slips.
 */
export interface PhoneCallDef { label: string; type: string; effect: string; cost: number; cooldownMin: number; uses?: number; books?: string[]; note?: string }
export interface PhoneContactDef { id: string; character?: string; name?: string; number: string; books: string[]; service?: boolean; calls: PhoneCallDef[] }
export interface PhoneContent {
  rules?: Record<string, unknown>; channels?: Record<string, { id: string; name: string; number?: string }>;
  contacts?: PhoneContactDef[]; noAnswer?: Record<string, string>; messagePools?: Record<string, string[]>;
  missionHooks?: { mission: string; channel: string; from: string; text: string }[];
  /** narrative 50e1cba2: the "why not" note under a call (cooldown splits at 720 min: long = "Tomorrow.", short = "Give it an hour."); empty hides the call */
  whyNot?: Partial<Record<Exclude<CantCall, 'cooldown'> | 'cooldownLong' | 'cooldownShort', string>>;
}
/**
 * How a name reads in the book: no rank or honorific ("Sgt. Carl Mayhew" → "Carl Mayhew"), no quoted nickname
 * ('Teodoro "Teddy" Arce' → "Teodoro Arce"), first letter capitalised ("radio cab dispatcher" → "Radio cab dispatcher").
 * A raw id that slipped through reads as its words ("char.carl_mayhew" → "Carl Mayhew"), never as an id.
 */
export function bookName(raw: string): string {
  let n = raw.trim();
  if (/^[a-z]+\.[a-z0-9_]+$/.test(n)) n = n.split('.').pop()!.split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
  n = n.replace(/\s*[“"][^”"]*[”"]\s*/g, ' ').replace(/^(Sgt|Det|Lt|Capt|Officer|Ptl|Insp|Dep|Chief|Fr|Rev|Dr|Mr|Mrs|Ms|Miss)\.?\s+(?=\S+\s+\S)/, '').replace(/\s+/g, ' ').trim();
  return n ? n[0].toUpperCase() + n.slice(1) : raw;
}
/** Fallbacks when phone.json has no whyNot block (narrative's wording as of 50e1cba2). */
export const WHY_NOT_DEFAULT: Required<NonNullable<PhoneContent['whyNot']>> = {
  wanted: 'Not now.', night: "Too late. Nobody's up.", cooldownLong: 'Tomorrow.', cooldownShort: 'Give it an hour.', uses: 'Luis has done enough for now.',
  noDime: 'No dime.', nobodyInCage: 'Nobody of yours in the cage tonight.', notThisLead: '', notInBook: '', unknown: '',
};
/** The note for a call that can't be made now ('' = don't show the call at all). */
export function whyNotText(content: PhoneContent, reason: CantCall, cooldownMin = 0): string {
  const w = { ...WHY_NOT_DEFAULT, ...(content.whyNot ?? {}) };
  const key = reason === 'cooldown' ? (cooldownMin >= 720 ? 'cooldownLong' : 'cooldownShort') : reason;
  return (w as Record<string, string>)[key] ?? '';
}
export type CantCall = 'nobodyInCage' | 'wanted' | 'night' | 'cooldown' | 'uses' | 'notThisLead' | 'notInBook' | 'noDime' | 'unknown';
export interface CallContext { lead: string; wanted: boolean; minutes: number; day: number; act: number; ownPhone: boolean; cashCents: number; knows: (character: string) => boolean }
export type PhoneEffect =
  | { kind: 'relationship'; character: string; delta: number; line?: string }
  | { kind: 'activity'; activity: string; arg?: string }
  | { kind: 'cab'; driver: string; etaMin: number }
  | { kind: 'vehicle'; vehicle: string; etaMin: number }
  | { kind: 'favor'; favor: string; character: string }
  | { kind: 'bail'; cents: number; character: string }
  | { kind: 'info'; script: string; who: string }
  | { kind: 'messages'; channel: string }
  | { kind: 'unknown'; effect: string };

export const DIME_CENTS = 10;
/** 01:00–07:00: only the answering service and night desk answer */
export const NIGHT_FROM = 60, NIGHT_TO = 7 * 60;
export const BAIL_CENTS = 5000;

export function effectOf(e: string, contact: PhoneContactDef): PhoneEffect {
  const ch = contact.character ?? contact.id;
  let m = /^rel([+-]\d+)$/.exec(e); if (m) return { kind: 'relationship', character: ch, delta: Number(m[1]) };
  m = /^activity\.([\w-]+)(?::([\w.-]+))?$/.exec(e); if (m) return { kind: 'activity', activity: m[1], arg: m[2] };
  m = /^ride\.cab:([\w-]+)$/.exec(e); if (m) return { kind: 'cab', driver: m[1], etaMin: m[1] === 'any' ? 5 : 3 };
  m = /^vehicle\.summon:([\w-]+)$/.exec(e); if (m) return { kind: 'vehicle', vehicle: m[1], etaMin: 10 };
  m = /^favor\.([\w-]+)$/.exec(e); if (m) return { kind: 'favor', favor: m[1], character: ch };
  if (e === 'bail.post') return { kind: 'bail', cents: BAIL_CENTS, character: ch };
  m = /^info\.([\w-]+)$/.exec(e); if (m) return { kind: 'info', script: `dlg.call_${m[1]}`, who: m[1] };
  m = /^channel\.([\w-]+)$/.exec(e); if (m) return { kind: 'messages', channel: m[1] };
  return { kind: 'unknown', effect: e };
}

export class PhoneDirectory {
  content: PhoneContent = {};
  readonly contacts = new Map<string, PhoneContactDef>();
  /** `${contact}#${label}` → absolute game minute last made */
  readonly lastCall = new Map<string, number>();
  /** `${contact}@act` → uses spent this act */
  readonly usesSpent = new Map<string, number>();
  load(json: unknown) {
    const c = (json ?? {}) as PhoneContent; this.content = c; this.contacts.clear();
    for (const k of c.contacts ?? []) if (k?.id && Array.isArray(k.calls)) this.contacts.set(k.id, { ...k, service: !!k.service || !k.character });
    return this.contacts.size;
  }
  private night(minutes: number) { const m = ((minutes % 1440) + 1440) % 1440; return m >= NIGHT_FROM && m < NIGHT_TO; }
  /** why this call can't be made now (null: it can) */
  why(k: PhoneContactDef, c: PhoneCallDef, x: CallContext): CantCall | null {
    if (!k.books.includes(x.lead)) return 'notInBook';
    if (c.books?.length && !c.books.includes(x.lead)) return 'notThisLead';
    if (!k.service && k.character && !x.knows(k.character)) return 'notInBook';
    if (x.wanted) return 'wanted';
    if (!k.service && this.night(x.minutes)) return 'night';
    const now = x.day * 1440 + x.minutes, last = this.lastCall.get(`${k.id}#${c.label}`);
    if (last !== undefined && now - last < (c.cooldownMin ?? 0)) return 'cooldown';
    if (c.uses && (this.usesSpent.get(`${k.id}@${x.act}`) ?? 0) >= c.uses) return 'uses';
    if (!x.ownPhone && x.cashCents < DIME_CENTS + Math.round((c.cost ?? 0) * 100)) return 'noDime';
    return null;
  }
  /** cast id → full name (content/cast): a character contact with no `name` of its own shows as bookName(full name) */
  castNames: Record<string, string> = {};
  /** the lead's phone book: contacts they can see, each call with whether it can be made and why not */
  book(x: CallContext) {
    return [...this.contacts.values()].filter((k) => k.books.includes(x.lead) && (k.service || !k.character || x.knows(k.character))).map((k) => ({
      id: k.id, name: bookName(k.name ?? (k.character ? this.castNames[k.character] : undefined) ?? k.character ?? k.id), character: k.character ?? null, number: k.number, service: !!k.service,
      calls: k.calls.filter((c) => !c.books?.length || c.books.includes(x.lead)).map((c) => ({ label: c.label, type: c.type, cost: c.cost, effect: c.effect, cooldownMin: c.cooldownMin ?? 0, why: this.why(k, c, x) })),
    }));
  }
  /** make the call: spends the dime and the cost, stamps cooldown and uses; returns the effect for the facade */
  call(contactId: string, label: string, x: CallContext): { ok: true; cents: number; effect: PhoneEffect; contact: PhoneContactDef } | { ok: false; reason: CantCall; line?: string } {
    const k = this.contacts.get(contactId), c = k?.calls.find((q) => q.label === label);
    if (!k || !c) return { ok: false, reason: 'unknown' };
    const why = this.why(k, c, x);
    if (why) return { ok: false, reason: why, line: why === 'night' ? this.content.noAnswer?.night : why === 'wanted' ? 'Not now.' : undefined };
    this.lastCall.set(`${k.id}#${c.label}`, x.day * 1440 + x.minutes);
    if (c.uses) this.usesSpent.set(`${k.id}@${x.act}`, (this.usesSpent.get(`${k.id}@${x.act}`) ?? 0) + 1);
    return { ok: true, cents: (x.ownPhone ? 0 : DIME_CENTS) + Math.round((c.cost ?? 0) * 100), effect: effectOf(c.effect, k), contact: k };
  }
  serialize() { return { last: Object.fromEntries(this.lastCall), uses: Object.fromEntries(this.usesSpent) }; }
  restore(d: unknown) {
    const x = d as { last?: Record<string, number>; uses?: Record<string, number> } | undefined;
    this.lastCall.clear(); this.usesSpent.clear();
    for (const [k, v] of Object.entries(x?.last ?? {})) if (typeof v === 'number') this.lastCall.set(k, v);
    for (const [k, v] of Object.entries(x?.uses ?? {})) if (typeof v === 'number') this.usesSpent.set(k, v);
  }
}

/** Slips waiting on a lead's channel (the desk pigeonhole, the answering service, Eleni at the office). */
export interface Slip { id: string; lead: string; channel: string; from: string; text: string; day: number; minutes: number; read: boolean; mission?: string }
export class SlipBox {
  readonly slips: Slip[] = [];
  private n = 0;
  deliver(s: Omit<Slip, 'id' | 'read'>) { if (s.mission && this.slips.some((x) => x.mission === s.mission && x.lead === s.lead)) return null; const slip = { ...s, id: `slip.${++this.n}`, read: false }; this.slips.push(slip); return slip; }
  waiting(lead: string, channel?: string) { return this.slips.filter((s) => s.lead === lead && !s.read && (!channel || s.channel === channel)); }
  read(lead: string, channel?: string) { const w = this.waiting(lead, channel); for (const s of w) s.read = true; return w; }
  serialize() { return { n: this.n, slips: this.slips.slice(-200) }; }
  restore(d: unknown) { const x = d as { n?: number; slips?: Slip[] } | undefined; this.slips.length = 0; this.n = x?.n ?? 0; for (const s of x?.slips ?? []) if (s?.id) this.slips.push(s); }
}
/** "{who} called. {time}." → filled */
export function fillSlip(t: string, who: string, minutes: number) {
  const h = Math.floor(minutes / 60) % 24, mm = String(Math.floor(minutes % 60)).padStart(2, '0');
  return t.replace(/\{who\}/g, who).replace(/\{time\}/g, `${((h + 11) % 12) + 1}:${mm} ${h < 12 ? 'A.M.' : 'P.M.'}`);
}

/** A pick-one call script (content/dialogue/call_<who>.json): lines with an optional `if` flag. */
export interface CallScript { id: string; pick?: string; lines: { id: string; speaker?: string; text: string; if?: string; emotion?: string }[] }
/**
 * Pick one line per call: only lines whose `if` flag holds, through a shuffle-bag per script (every eligible line
 * once before any repeats; never the same line twice running across a refill). `rand` 0..1.
 */
export class CallLines {
  readonly scripts = new Map<string, CallScript>();
  /** script → line ids left in this round, and the last line played */
  readonly bags = new Map<string, { left: string[]; last: string | null }>();
  load(list: readonly unknown[]) { for (const s of list as CallScript[]) if (s?.id && Array.isArray(s.lines)) this.scripts.set(s.id, s); return this.scripts.size; }
  pick(script: string, flag: (f: string) => boolean, rand: () => number) {
    const s = this.scripts.get(script); if (!s) return null;
    const ok = s.lines.filter((l) => !l.if || flag(l.if)); if (!ok.length) return null;
    const bag = this.bags.get(script) ?? { left: [], last: null };
    bag.left = bag.left.filter((id) => ok.some((l) => l.id === id));
    if (!bag.left.length) { bag.left = ok.map((l) => l.id); if (bag.left.length > 1 && bag.last) bag.left = bag.left.filter((id) => id !== bag.last); }
    const id = bag.left.splice(Math.floor(rand() * bag.left.length), 1)[0];
    bag.last = id; this.bags.set(script, bag);
    return s.lines.find((l) => l.id === id)!;
  }
  serialize() { return Object.fromEntries(this.bags); }
  restore(d: unknown) { this.bags.clear(); for (const [k, v] of Object.entries((d ?? {}) as Record<string, { left: string[]; last: string | null }>)) if (Array.isArray(v?.left)) this.bags.set(k, { left: [...v.left], last: v.last ?? null }); }
}
