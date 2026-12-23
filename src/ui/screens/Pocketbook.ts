/**
 * The Pocketbook (narrative 2eac1cd6, content/ui/pocketbook.json): our 1974 stand-in for GTA VI's phone, RDR2's journal.
 * One book per lead, in that lead's hand (Teddy's black memo book in block capitals, Delphine's steno pad in a looped
 * blue hand, Nick's leather diary in fountain pen); three pages: People (who you've met, where to find them, one note,
 * a number if they have one), Jobs (open work; struck through with the result when it's done), Addresses (places
 * written down; tapping one sets the waypoint). Lines appear when their trigger has happened (a mission open or done, a
 * side job found, a place found) and never before; an `update` strikes the old note and writes the new one under it.
 * Silent: no popup, only a pencil tick on the Pockets tab until the book is opened (user rule).
 */
import type { Tab } from './PauseHub';
import type { NavItem } from '../MenuNav';
import type { UiHost } from '../host/types';
import type { MapModel } from '../map/MapModel';
import { esc } from '../util';
import book from '../data/pocketbook.json';

type When = { missionOpen?: string; missionDone?: string; sideFound?: string; placeFound?: string; flag?: string };
interface Person { id: string; book: string; name: string; where: string; note: string; phone?: string; when: When; update?: { when: When; note: string } }
interface Job { id: string; books: string[]; mission: string; title: string; note: string; done?: string; side?: boolean; when: When; strike?: When; xz?: [number, number] }
interface Address { id: string; book: string; place: string; name: string; at: string; waypoint: string; when: When; /** gameplay's own lines carry their spot */ xz?: [number, number] }
interface Book { hands: Record<string, { book: string; hand: string; habit: string }>; empty: Record<string, string>; tabs: { id: string; label: string }[]; people: Person[]; jobs: Job[]; addresses: Address[] }
const B = book as unknown as Book;
type Page = 'people' | 'jobs' | 'addresses';

const SEEN_KEY = 't74.pocketbook.seen';
const readSeen = (): Set<string> => { try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as string[]); } catch { return new Set(); } };
const writeSeen = (s: Set<string>) => { try { localStorage.setItem(SEEN_KEY, JSON.stringify([...s])); } catch { /* private mode: the tick just comes back */ } };

export class Pocketbook implements Tab {
  id = 'pocketbook'; label = 'POCKETBOOK'; group = 'Pockets';
  el = document.createElement('div');
  get hint() { return this.host.input.promptStyle === 'touch' ? 'Tap an address or a job to set your waypoint' : 'Select an address or a job to set your waypoint'; }
  private page: Page = 'people';
  /** For the pencil tick: lines written since the book was last opened. */
  onUnread?: (n: number) => void;
  constructor(private host: UiHost, private model: MapModel) { this.el.className = 'pb-wrap'; }

  // ---------------------------------------------------------------- what has happened (host when it can say, else what the UI can see)
  private open_(m?: string) {
    if (!m) return false; const st = this.host.missionState?.(m);
    if (st) return st !== 'locked';
    return !!this.host.sideComplete?.(m) || !!this.host.missionMarkers?.().some((k) => k.id === m) || this.host.objective()?.mission === m;
  }
  private done_(m?: string) { if (!m) return false; const st = this.host.missionState?.(m); return st ? st === 'done' : !!this.host.sideComplete?.(m); }
  private met(w: When | undefined): boolean {
    if (!w || !Object.keys(w).length) return true;   /* gameplay's own lines are written when they happen */
    if (w.missionOpen) return this.open_(w.missionOpen);
    if (w.missionDone) return this.done_(w.missionDone);
    if (w.sideFound) return !!this.host.sideFound?.(w.sideFound) || this.open_(w.sideFound);
    if (w.placeFound) return this.model.discovery.known().some((p) => p.id === w.placeFound);
    if (w.flag) return !!this.host.flag?.(w.flag);
    return false;
  }
  private mine(b: string | string[]) { const lead = this.host.player().lead; return Array.isArray(b) ? b.includes(lead) || b.includes('any') : b === lead || b === 'any'; }

  /** Every line the current lead has written, by page. Gameplay's g.notebook() (narrative's table, triggers applied) when
   *  the host has it; otherwise the UI applies the triggers to narrative's content itself (the lab, older engines). */
  lines() {
    const nb = this.host.notebook?.(this.host.player().lead);
    if (nb) return {
      // gameplay's lines may leave note / where / place out: normalise here so one sparse line never blanks the book
      people: nb.contacts.map((c): Person => c.previous ? { id: c.id, book: 'any', name: c.name, where: c.where ?? '', note: c.previous, phone: c.phone, when: {}, update: { when: {}, note: c.note ?? '' } } : { id: c.id, book: 'any', name: c.name, where: c.where ?? '', note: c.note ?? '', phone: c.phone, when: {} }),
      jobs: nb.jobs.map((j): Job => ({ id: `pb.j.${j.id}`, books: ['any'], mission: j.id, title: j.title, note: j.note ?? '', done: j.done ?? (j.status === 'failed' ? 'Gone wrong.' : undefined), side: j.side, when: {}, strike: j.status === 'open' ? undefined : {}, xz: j.at })),
      addresses: nb.addresses.map((a): Address => ({ id: a.id, book: 'any', place: a.place ?? a.id, name: a.name, at: a.note ?? '', waypoint: a.place ?? a.id, when: {}, xz: [a.x, a.z] })),
    };
    return {
      people: B.people.filter((p) => this.mine(p.book) && this.met(p.when)),
      jobs: B.jobs.filter((j) => this.mine(j.books) && this.met(j.when)),
      addresses: B.addresses.filter((a) => this.mine(a.book) && this.met(a.when)),
    };
  }
  /** How many lines (and updates and strikes) the player hasn't opened the book on yet. */
  unread(): number {
    const seen = readSeen(), l = this.lines(); let n = 0;
    for (const p of l.people) { if (!seen.has(p.id)) n++; if (p.update && this.met(p.update.when) && !seen.has(`${p.id}~u`)) n++; }
    for (const j of l.jobs) { if (!seen.has(j.id)) n++; if (j.strike && this.met(j.strike) && !seen.has(`${j.id}~x`)) n++; }
    for (const a of l.addresses) if (!seen.has(a.id)) n++;
    return n;
  }
  private markRead() {
    const seen = readSeen(), l = this.lines();
    for (const p of l.people) { seen.add(p.id); if (p.update && this.met(p.update.when)) seen.add(`${p.id}~u`); }
    for (const j of l.jobs) { seen.add(j.id); if (j.strike && this.met(j.strike)) seen.add(`${j.id}~x`); }
    for (const a of l.addresses) seen.add(a.id);
    writeSeen(seen); this.onUnread?.(0);
  }

  open(setNav: (items: NavItem[], keep?: boolean, focus?: number) => void) { this.render(setNav); this.markRead(); }

  private render(setNav: (items: NavItem[], keep?: boolean, focus?: number) => void, keep = false) {
    const lead = this.host.player().lead, hand = B.hands[lead], l = this.lines(), items: NavItem[] = [];
    const who = this.host.party().find((p) => p.id === lead);
    this.el.innerHTML = `<div class="pb pb-${esc(lead.replace(/^char\./, ''))}">
      <div class="pb-head"><b>${esc(who?.short ?? who?.name ?? '')}</b><small>${esc(hand?.book ?? '')}</small></div>
      <nav class="pb-tabs"></nav><div class="pb-page"></div></div>`;
    const tabs = this.el.querySelector('.pb-tabs')!, pageEl = this.el.querySelector('.pb-page')!;
    for (const t of B.tabs) {
      const b = document.createElement('button'); b.className = `pb-tab${t.id === this.page ? ' on' : ''}`;
      const n = (l as Record<string, unknown[]>)[t.id]?.length ?? 0;
      b.innerHTML = `${esc(t.label)}<i>${n || ''}</i>`;
      tabs.appendChild(b); items.push({ el: b, activate: () => { this.page = t.id as Page; this.render(setNav, true); } });
    }
    const row = (html: string, cls = '', act?: () => void) => {
      const r = document.createElement(act ? 'button' : 'div'); r.className = `pb-line ${cls}`; r.innerHTML = html; pageEl.appendChild(r);
      if (act) items.push({ el: r, activate: act });
    };
    const list = l[this.page];
    if (!list.length) row(`<span class="pb-empty">${esc(B.empty[lead] ?? '')}</span>`, 'empty');
    if (this.page === 'people') for (const p of l.people as Person[]) {
      const up = p.update && this.met(p.update.when);
      row(`<span class="pb-name">${esc(p.name)}${p.phone ? `<em class="pb-phone">${esc(p.phone)}</em>` : ''}</span><span class="pb-where">${esc(p.where)}</span>
        <span class="pb-note${up ? ' struck' : ''}">${esc(p.note)}</span>${up ? `<span class="pb-note">${esc(p.update!.note)}</span>` : ''}`);
    }
    if (this.page === 'jobs') {
      const jobs = [...(l.jobs as Job[])].sort((a, b) => Number(!!(a.strike && this.met(a.strike))) - Number(!!(b.strike && this.met(b.strike))));
      for (const j of jobs) {
        const x = !!(j.strike && this.met(j.strike));
        // an open job with a place (gameplay's own spot, or the mission's marker on the map) can set the waypoint too
        const mk = !x ? (j.xz ? { x: j.xz[0], z: j.xz[1] } : this.host.missionMarkers?.().find((m) => m.id === j.mission) ?? null) : null;
        row(`<span class="pb-name${x ? ' struck' : ''}">${esc(j.title)}${j.side ? '<em class="pb-side">on the side</em>' : ''}</span><span class="pb-note${x ? ' struck' : ''}">${esc(j.note)}</span>${x && j.done ? `<span class="pb-note pb-done">${esc(j.done)}</span>` : ''}${mk ? '<span class="pb-go">Set waypoint</span>' : ''}`, `${x ? 'done' : ''}${mk ? ' addr' : ''}`, mk ? () => this.waypoint(mk, pageEl, j.title, items) : undefined);
      }
    }
    if (this.page === 'addresses') for (const a of l.addresses as Address[]) {
      const k = this.model.discovery.known().find((q) => q.id === a.waypoint), p = k ?? (a.xz ? { x: a.xz[0], z: a.xz[1] } : null);
      row(`<span class="pb-name">${esc(a.name)}</span><span class="pb-where">${esc(a.at)}</span>${p ? '<span class="pb-go">Set waypoint</span>' : ''}`, 'addr', p ? () => this.waypoint(p, pageEl, a.name, items) : undefined);
    }
    setNav(items, keep);
  }
  private waypoint(p: { x: number; z: number }, pageEl: Element, name: string, items: NavItem[]) {
    const me = this.host.player();
    this.model.setWaypoint({ x: p.x, z: p.z }, { x: me.x, z: me.z, inVehicle: !!me.inVehicle });
    this.host.act({ kind: 'waypoint', at: { x: p.x, z: p.z } });
    pageEl.querySelectorAll('.pb-line.addr').forEach((e) => e.classList.remove('set'));
    (items.find((it) => it.el.textContent?.trimStart().startsWith(name))?.el as HTMLElement | undefined)?.classList.add('set');
  }
}
