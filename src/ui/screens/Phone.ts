/**
 * The 1974 phone (narrative content/ui/phone.json; no cell phone, no car phone, no pager):
 *  - BoothDial: a payphone (a dime) or the lead's own phone (free). The lead's channel to call in on first (the Corwin
 *    desk, Belmont Answering, the Varelas & Co. office) with how many slips wait, then the people in this lead's book
 *    who have a number, each with what a call can do. Pick one, it rings, someone answers (or it rings out). Wanted:
 *    the booth is a glass box, the dial greys out, "Not now." After one in the morning most don't pick up.
 *  - SlipView: the paper itself, one at a time. Manny's pink WHILE YOU WERE OUT pad, Ruby's yellow service slip with
 *    a rubber-stamped time, Eleni's typed memo, and the unsigned note under Teddy's door. Each in its writer's hand.
 * The world stays where it is; the dial is a small panel at the booth, the slip a sheet held up to the light.
 */
import type { UiHost, PhoneView, PhoneSlip } from '../host/types';
import type { Input } from '../../input/Input';
import type { NavItem } from '../MenuNav';
import { Modal } from './Modal';
import { esc, money } from '../util';

const RING_S = 1.6;
/** the dime in dollars (gameplay sends cents: 10; the lab sends 0.1) */
const dimeDollars = (d: number) => (d >= 1 ? d / 100 : d);

export class BoothDial extends Modal {
  private v: PhoneView | null = null;
  private open1: string | null = null;
  private line = ''; private ringing: (() => void) | null = null; private ringT = 0;
  onSlips: ((s: PhoneSlip[]) => void) | null = null;
  constructor(input: Input, private host: UiHost) { super(input, 'u-booth'); }

  openDial() { this.v = this.host.phone?.view() ?? null; if (!this.v) return; this.open1 = null; this.line = this.v.wanted ? 'Not now.' : ''; this.show(); this.render(); }

  private render() {
    const v = this.v!, cash = this.host.inventory().cash, dime = v.where === 'booth' ? dimeDollars(v.dime) : 0;
    const off = v.wanted || !!this.ringing;
    const ch = v.channel;
    this.root.innerHTML = `<div class="bd-dial" aria-hidden="true">${dime ? `<b>${Math.round(dime * 100)}¢</b>a call` : ''}</div><div class="bd-card${v.wanted ? ' wanted' : ''}">
      <div class="bd-head"><div><b>${v.where === 'booth' ? 'Payphone' : esc(v.place ?? 'Your phone')}</b><span>${v.where === 'booth' ? `${esc(v.place ?? '')}${v.place ? ' · ' : ''}${dime ? `${Math.round(dime * 100)}¢ a call` : ''}` : 'Free from here'}</span></div><span class="a-num">${money(cash)}</span></div>
      ${this.line ? `<p class="bd-line">${esc(this.line)}</p>` : ''}
      ${v.wanted || !ch ? '' : `<button class="bd-row bd-ch" data-k="ch"><span><b>Call in: ${esc(ch.name)}</b><small>${esc(ch.number)}</small></span><i>${ch.waiting ? `${ch.waiting} waiting` : 'Nothing waiting'}</i></button>
      <div class="bd-list">${v.contacts.length ? '' : '<p class="bd-none">No numbers in your book yet.</p>'}${v.contacts.map((c, i) => `<div class="bd-c${this.open1 === c.id ? ' open' : ''}"><button class="bd-row" data-k="c" data-i="${i}"><span><b>${esc(c.name)}</b><small>${esc(c.number)}</small></span><i>${v.late && c.calls.every((x) => x.type !== 'messages') ? 'Late' : ''}</i></button>
        ${this.open1 === c.id ? c.calls.map((x, j) => `<button class="bd-call${x.ready ? '' : ' no'}" data-k="x" data-i="${i}" data-j="${j}"><span>${esc(x.label)}</span><i>${x.ready ? (x.cents - dime * 100 > 0 ? money((x.cents - dime * 100) / 100) : '') : esc(x.note ?? 'Not yet')}</i></button>`).join('') : ''}</div>`).join('')}</div>`}
      <button class="bd-hang">Hang up</button></div>`;
    this.root.classList.toggle('off', off);
    const items: NavItem[] = [];
    if (v.wanted) { this.setNav([{ el: this.root.querySelector('.bd-hang') as HTMLElement, activate: () => this.hide() }]); return; }
    const chEl = this.root.querySelector<HTMLElement>('.bd-ch');
    if (chEl && ch) items.push({ el: chEl, activate: () => this.dial(`${ch.name}…`, () => { const r = this.host.phone!.callIn(); this.line = r.text ?? (r.slips.length ? '' : 'Nothing for you tonight.'); if (r.slips.length) this.onSlips?.(r.slips); }) });
    this.root.querySelectorAll<HTMLElement>('.bd-row[data-k="c"]').forEach((b) => {
      const c = v.contacts[Number(b.dataset.i)];
      items.push({ el: b, activate: () => { this.open1 = this.open1 === c.id ? null : c.id; this.render(); } });
    });
    this.root.querySelectorAll<HTMLElement>('.bd-call').forEach((b) => {
      const c = v.contacts[Number(b.dataset.i)], x = c.calls[Number(b.dataset.j)];
      items.push({ el: b, activate: () => {
        if (!x.ready) { this.line = x.note ?? 'Not yet.'; this.render(); return; }
        this.dial(`${c.number}…`, () => { const r = this.host.phone!.call(c.id, x.id); this.line = r.answered || this.v?.where !== 'booth' ? r.text : `${r.text} The dime drops back.`; });
      } });
    });
    items.push({ el: this.root.querySelector('.bd-hang') as HTMLElement, activate: () => this.hide() });
    this.setNav(items);
  }
  /** the dime drops, it rings (a beat), then the answer */
  private dial(what: string, then: () => void) {
    if (this.ringing || this.v?.wanted) return;
    const cash = this.host.inventory().cash, dime = this.v!.where === 'booth' ? dimeDollars(this.v!.dime) : 0;
    if (cash < dime) { this.line = 'Not even a dime.'; this.render(); return; }
    this.line = `Ringing ${what}`; this.ringing = then; this.ringT = 0; this.render();
  }
  update(dt: number) {
    if (!this.open) return;
    if (this.ringing && (this.ringT += dt) > RING_S) { const f = this.ringing; this.ringing = null; f(); this.v = this.host.phone?.view() ?? this.v; this.render(); }
    super.update(dt);
  }
  protected back() { if (this.open1) { this.open1 = null; this.render(); return; } this.hide(); }
}

const SLIP_HEAD: Record<PhoneSlip['channel'], string> = { desk: 'While you were out', service: 'Belmont Answering Service · KLondike 5-0147', office: 'Varelas & Co. · Memorandum', underDoor: '' };

export class SlipView extends Modal {
  private list: PhoneSlip[] = []; private i = 0;
  constructor(input: Input, private host: UiHost) {
    super(input, 'dimbg u-slips');
    host.on('slips', (e) => this.openSlips(e.slips));
  }
  openSlips(s: PhoneSlip[]) { if (!s.length) return; this.list = s; this.i = 0; this.show(); this.render(); }
  private render() {
    const s = this.list[this.i], lead = this.host.party?.().find((l) => l.id === this.host.player().lead);
    // the surname, as Manny writes it on the pad (the lead's id carries it: char.teddy_arce → ARCE)
    const sur = (lead?.id ?? this.host.player().lead ?? '').split('_').slice(-1)[0] || (lead?.name ?? '').split(' ').slice(-1)[0] || '';
    const to = sur.toUpperCase();
    // the paper: the writer's form, the writer's hand
    const body = s.channel === 'desk'
      ? `<div class="sl-pad"><div class="sl-print">${esc(SLIP_HEAD.desk)}</div><dl><div><dt>For</dt><dd>MR. ${esc(to)}</dd></div><div><dt>From</dt><dd>${esc(s.from ?? '')}</dd></div><div><dt>Time</dt><dd>${esc(s.time)}</dd></div></dl><p class="sl-hand">${esc(s.text)}</p></div>`
      : s.channel === 'service'
        ? `<div class="sl-pad"><div class="sl-print">${esc(SLIP_HEAD.service)}</div><i class="sl-stamp">${esc(s.time)}</i><p class="sl-hand">${esc(s.text)}</p></div>`
        : s.channel === 'office'
          ? `<div class="sl-pad"><div class="sl-print">${esc(SLIP_HEAD.office)}</div><dl><div><dt>To</dt><dd>N.V.</dd></div><div><dt>Re</dt><dd>${esc(s.from ?? 'Calls')}</dd></div><div><dt>Time</dt><dd>${esc(s.time)}</dd></div></dl><p class="sl-type">${esc(s.text)}</p></div>`
          : `<div class="sl-pad"><p class="sl-hand">${esc(s.text)}</p></div>`;
    this.root.innerHTML = `<div class="sl-wrap"><div class="sl-paper sl-${s.channel}">${body}</div>
      <div class="sl-foot">${this.list.length > 1 ? `<span class="a-num">${this.i + 1} of ${this.list.length}</span>` : '<span></span>'}<div>${this.i < this.list.length - 1 ? '<button class="u-btn primary sl-next">Next</button>' : ''}<button class="u-btn sl-done">${this.i < this.list.length - 1 ? 'Pocket them' : 'Pocket it'}</button></div></div></div>`;
    const items: NavItem[] = [];
    const nx = this.root.querySelector<HTMLElement>('.sl-next'); if (nx) items.push({ el: nx, activate: () => { this.i++; this.render(); } });
    items.push({ el: this.root.querySelector('.sl-done') as HTMLElement, activate: () => this.hide() });
    this.setNav(items);
  }
  protected back() { this.hide(); }
}

