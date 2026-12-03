/**
 * The pocket notebook (UI's "Pocketbook" page in Pockets; GTA VI's phone has no 1974 equivalent): who you've met, the
 * work that's open, the addresses you've written down. Gameplay keeps it and saves it; the engine and narrative write
 * lines from mission and talk events (note*), gameplay adds what it knows itself (people you talk to, your home).
 * A line is written once (same id = updated in place, never duplicated); every new or changed line fires 'notebook'.
 */
export type NoteSection = 'contacts' | 'jobs' | 'addresses';
export interface ContactLine { id: string; name: string; note?: string; where?: string; met: number }
export interface JobLine { id: string; title: string; status: 'open' | 'done' | 'failed'; giver?: string; note?: string; at?: [number, number]; written: number }
export interface AddressLine { id: string; name: string; x: number; z: number; note?: string; written: number }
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
