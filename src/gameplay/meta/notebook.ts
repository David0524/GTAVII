/**
 * The pocket notebook (UI's "Pocketbook" page in Pockets; GTA VI's phone has no 1974 equivalent): who you've met, the
 * work that's open, the addresses you've written down. Gameplay keeps it and saves it; the engine and narrative write
 * lines from mission and talk events (note*), gameplay adds what it knows itself (people you talk to, your home).
 * A line is written once (same id = updated in place, never duplicated); every new or changed line fires 'notebook'.
 */
export type NoteSection = 'contacts' | 'jobs' | 'addresses';
export interface ContactLine { id: string; name: string; note?: string; where?: string; met: number; /** the note an update struck through (UI shows it crossed out) */ previous?: string; character?: string; phone?: string }
export interface JobLine { id: string; title: string; status: 'open' | 'done' | 'failed'; giver?: string; note?: string; at?: [number, number]; written: number; /** the line under the strike when done */ done?: string; side?: boolean }
export interface AddressLine { id: string; name: string; x: number; z: number; note?: string; written: number; /** the place ref a tap waypoints to */ place?: string }
export interface NotebookView { contacts: ContactLine[]; jobs: JobLine[]; addresses: AddressLine[] }

export class Notebook {
  readonly contacts = new Map<string, ContactLine>();
  readonly jobs = new Map<string, JobLine>();
  readonly addresses = new Map<string, AddressLine>();
  constructor(private onLine: (section: NoteSection, line: ContactLine | JobLine | AddressLine, isNew: boolean) => void = () => {}) {}

  contact(c: Omit<ContactLine, 'met'>, day: number) { return this.put('contacts', this.contacts, { ...c, met: this.contacts.get(c.id)?.met ?? day }); }
  job(j: Omit<JobLine, 'written'>, day: number) { return this.put('jobs', this.jobs, { ...j, written: this.jobs.get(j.id)?.written ?? day }); }
  address(a: Omit<AddressLine, 'written'>, day: number) { return this.put('addresses', this.addresses, { ...a, written: this.addresses.get(a.id)?.written ?? day }); }

  private put<T extends { id: string }>(section: NoteSection, m: Map<string, T>, line: T) {
    const old = m.get(line.id);
    if (old && JSON.stringify(old) === JSON.stringify(line)) return false; // nothing new
    m.set(line.id, line);
    this.onLine(section, line as never, !old);
    return true;
  }

  /** Open work first, then by when it was written (newest first); contacts and addresses newest first. */
  view(): NotebookView {
    const jobs = [...this.jobs.values()].sort((a, b) => (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1) || b.written - a.written);
    return { contacts: [...this.contacts.values()].sort((a, b) => b.met - a.met), jobs, addresses: [...this.addresses.values()].sort((a, b) => b.written - a.written) };
  }
  serialize() { return this.view(); }
  restore(d: unknown) {
    const x = d as Partial<NotebookView> | undefined;
    this.contacts.clear(); this.jobs.clear(); this.addresses.clear();
    for (const c of x?.contacts ?? []) if (c?.id) this.contacts.set(c.id, c);
    for (const j of x?.jobs ?? []) if (j?.id) this.jobs.set(j.id, j);
    for (const a of x?.addresses ?? []) if (a?.id) this.addresses.set(a.id, a);
  }
}

// ------------------------------------------------------------------ narrative's pocketbook.json, table-driven
export type StoryEventKind = 'missionOpen' | 'missionDone' | 'sideFound' | 'placeFound';
type When = Partial<Record<StoryEventKind, string | string[]>>;
export interface PocketTable {
  hands?: Record<string, { book: string; hand: string; habit?: string }>;
  empty?: Record<string, string>;
  people?: { id: string; book: string; character?: string; name: string; where?: string; note: string; phone?: string; when: When; update?: { when: When; note: string } }[];
  jobs?: { id: string; books: string[]; mission: string; title: string; giver?: string; at?: string; note?: string; done?: string; side?: boolean; when: When; strike?: When }[];
  addresses?: { id: string; book: string; place: string; name: string; at?: string; waypoint?: string; when: When }[];
}
const fires = (w: When | undefined, kind: StoryEventKind, id: string) => { const v = w?.[kind]; return v !== undefined && (Array.isArray(v) ? v.includes(id) : v === id); };

/**
 * One book per lead (narrative: Teddy's book must not show what only Nick met). Entries from the table go in when
 * their `when` fires: a book named for a lead goes in that lead's book; "any" goes in the active lead's book.
 */
export class Pocketbook {
  readonly books = new Map<string, Notebook>();
  table: PocketTable | null = null;
  constructor(private onLine: (lead: string, section: NoteSection, line: ContactLine | JobLine | AddressLine, isNew: boolean) => void = () => {}) {}
  book(lead: string) { let b = this.books.get(lead); if (!b) { b = new Notebook((s, l, n) => this.onLine(lead, s, l, n)); this.books.set(lead, b); } return b; }
  load(t: PocketTable | null | undefined) { this.table = t && typeof t === 'object' ? t : null; return this.table ? (this.table.people?.length ?? 0) + (this.table.jobs?.length ?? 0) + (this.table.addresses?.length ?? 0) : 0; }
  /** The table's job line for a mission (so a giver's seed uses narrative's wording), if any. */
  jobFor(mission: string) { return this.table?.jobs?.find((j) => j.mission === mission) ?? null; }
  /**
   * A story event: apply every table entry it fires. `place` resolves a place ref to x/z (the engine's resolver);
   * returns how many lines were written or changed.
   */
  fire(kind: StoryEventKind, id: string, lead: string, day: number, place: (ref: string) => { x: number; z: number } | null) {
    const t = this.table; if (!t) return 0;
    const target = (b: string) => (b === 'any' ? lead : b);
    let n = 0;
    for (const p of t.people ?? []) {
      const bk = this.book(target(p.book));
      if (fires(p.when, kind, id)) n += +bk.contact({ id: p.id, name: p.name, note: p.note, where: p.where, character: p.character, phone: p.phone } as ContactLine, day);
      if (p.update && fires(p.update.when, kind, id)) { const old = bk.contacts.get(p.id); if (old) n += +bk.contact({ ...old, note: p.update.note, previous: old.note } as ContactLine, day); }
    }
    for (const j of t.jobs ?? []) {
      for (const b of j.books.map(target)) {
        const bk = this.book(b);
        if (fires(j.when, kind, id)) { const at = j.at ? place(j.at) : null; n += +bk.job({ id: j.mission, title: j.title, status: 'open', giver: j.giver, note: j.note, at: at ? [at.x, at.z] : undefined, side: j.side } as JobLine, day); }
        if (j.strike && fires(j.strike, kind, id)) { const old = bk.jobs.get(j.mission); if (old) n += +bk.job({ ...old, status: 'done', done: j.done } as JobLine, day); }
      }
    }
    for (const a of t.addresses ?? []) {
      if (!fires(a.when, kind, id)) continue;
      const pt = place(a.waypoint ?? a.place);
      n += +this.book(target(a.book)).address({ id: a.place, name: a.name, x: pt?.x ?? NaN, z: pt?.z ?? NaN, note: a.at, place: a.waypoint ?? a.place } as AddressLine, day);
    }
    return n;
  }
  view(lead: string) {
    const v = this.book(lead).view();
    return { ...v, lead, hand: this.table?.hands?.[lead] ?? null, empty: this.table?.empty?.[lead] ?? null };
  }
  serialize() { return Object.fromEntries([...this.books].map(([k, b]) => [k, b.serialize()])); }
  restore(d: unknown) {
    this.books.clear();
    const x = d as Record<string, unknown> | undefined; if (!x || typeof x !== 'object') return;
    // an old single-book save ({contacts, jobs, addresses}) goes to Teddy
    if ('contacts' in x || 'jobs' in x || 'addresses' in x) { this.book('char.teddy_arce').restore(x); return; }
    for (const [lead, b] of Object.entries(x)) this.book(lead).restore(b);
  }
}
