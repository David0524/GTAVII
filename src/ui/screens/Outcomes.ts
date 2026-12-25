/**
 * What happens after it goes wrong, and the paper you get for spending (gameplay engine request 23, request 7).
 *  - ReceiptSlip: every purchase prints a register tape that rises at the right edge for a few seconds (the shop's
 *    brand name, the lines, the total, the date and time) and tears off. Diegetic paper like the parking summons.
 *  - CustodyScreen: after an arrest, the ways out of the cell from gameplay's custodyView(): an envelope for the desk
 *    sergeant (with his odds), a lawyer, bail from another lead, or a night in the tank. Each row says what it costs,
 *    how many hours it takes and whether the property clerk gives your things back. No backing out of a cell.
 *  - ReelCard: the reel change. A cue mark flickers twice in the corner (a projectionist's changeover), then a black
 *    card with the place, the time that passed and the bill: the hospital after `wasted` (Retry inside a mission when
 *    gameplay has a checkpoint), the precinct steps after `released`.
 * All money arrives in cents.
 */
import { cardWords } from '../cardWords';
import { gradeWorld } from '../worldGrade';
import type { Input } from '../../input/Input';
import type { UiHost, CustodyOption, CustodyRelease } from '../../shared/uiHost';
import type { UiEvents } from '../../shared/uiEvents';
import { Modal } from './Modal';
import type { NavItem } from '../MenuNav';
import { esc, money, gameTime, campaignMinutes } from '../util';
import { itemName } from '../itemName';
import { handedOff } from '../hud/MissionCard';

const usd = (cents: number) => money(cents / 100);
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
/** "Six hours later." / "The next morning." / "Forty minutes later." */
export function later(hours: number, endMinutes?: number) {
  if (hours <= 0) return 'Moments later.';
  if (hours < 1) return `${Math.round(hours * 60)} minutes later.`;
  if (endMinutes !== undefined && hours >= 6 && endMinutes >= 5 * 60 && endMinutes < 11 * 60) return 'The next morning.';
  const h = Math.round(hours);
  const w = h <= 12 ? NUM[h] : String(h);
  return `${w[0].toUpperCase()}${w.slice(1)} hour${h === 1 ? '' : 's'} later.`;
}
/** Item names by id, remembered from the pockets (what the clerk or the ambulance took is gone from them by the time the card shows). */
const NAMES = new Map<string, string>();
function remember(host: UiHost) { try { for (const it of host.inventory().items) NAMES.set(it.id, itemName(it.name)); } catch { /* no lead yet */ } }
const nameOf = (id: string) => NAMES.get(id) ?? NAMES.get(`item.${id.replace(/^\w+\./, '')}`) ?? id.replace(/^\w+\./, '').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
/** "Service revolver, 36 .38 rounds" — what was taken, by name, the counts on ammo */
export function takenList(items: { id: string; qty: number }[] | undefined) {
  return (items ?? []).map((i) => {
    const n = nameOf(i.id);
    // loose ammunition by the round, not the box it came in (oversight: ".38 cartridges (box of 50) ×24" read as 24 boxes)
    if (/ammo|cartridge|shell|round/i.test(`${i.id} ${n}`)) { const cal = /(\.\d{2,3})|(\d{2})-gauge/i.exec(n), idc = /(?:ammo|cartridges?)[._](\d{2,3})\b/i.exec(i.id); const c = cal ? (cal[1] ?? `${cal[2]}-gauge`) : idc ? `.${idc[1]}` : ''; return `${i.qty} ${i.qty === 1 ? 'round' : 'rounds'}${c ? ` of ${c}` : ''}`; }
    return i.qty > 1 ? `${n} ×${i.qty}` : n;
  }).join(', ');
}
/** The job a death or an arrest just ended (the runtime's missionEnd lands a moment before the hospital or custody event). */
let failedJob: { title: string; at: number; canSkip: boolean } | null = null;
const justFailed = () => (failedJob && performance.now() - failedJob.at < 1500 ? failedJob : null);
const jobJustFailed = () => justFailed()?.title ?? null;
/** the job an arrest ended: kept through the cell, so the way out offers Retry as the hospital does (playtest: M1 was gone until the next evening) */
let bookedJob: string | null = null;
const clock12 = (min: number) => { const h = Math.floor(min / 60) % 24, m = Math.floor(min % 60); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')}${h < 12 ? 'A' : 'P'}`; };

/* ------------------------------------------------------------------ receipt */
export class ReceiptSlip {
  private el: HTMLElement | null = null;
  private timer = 0;
  constructor(private host: UiHost) { host.on('receipt', (r) => this.show(r)); }

  show(r: UiEvents['receipt']) {
    this.tear(true);
    const clk = this.host.clock(), d = new Date(Date.parse(`${clk.date}T00:00:00Z`));
    const date = `${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}-74`;
    const el = document.createElement('div');
    el.className = 'rc-slip';
    el.innerHTML = `<div class="rc-tape">
      <b class="rc-shop">${esc(r.shopName)}</b>
      <div class="rc-lines">${r.lines.map((l) => `<div><span>${l.qty > 1 ? `${l.qty} ` : ''}${esc(itemName(l.name, r.shopName))}</span><i>${tape(l.cents)}</i></div>`).join('')}</div>
      <div class="rc-total"><span>Total</span><i>${tape(r.total)}</i></div>
      <div class="rc-foot"><span>${date}</span><span>${clock12(r.minutes)}</span></div>
      <em>Thank you · Come again</em></div>`;
    el.addEventListener('click', () => this.tear());
    document.body.appendChild(el);
    this.el = el;
    this.timer = window.setTimeout(() => this.tear(), 3800 + r.lines.length * 350);
  }
  private tear(now = false) {
    clearTimeout(this.timer);
    const el = this.el; this.el = null; if (!el) return;
    if (now) { el.remove(); return; }
    el.classList.add('out'); setTimeout(() => el.remove(), 360);
  }
}
/** Register-tape money: "  .20", "1.35", "12.00" (no dollar sign on the lines, like the till). */
const tape = (cents: number) => (cents < 100 ? `.${String(cents).padStart(2, '0')}` : (cents / 100).toFixed(2));

/* ------------------------------------------------------------------ custody */
const HOW: Record<CustodyRelease, string> = { desk: 'The desk sergeant', lawyer: 'Call a lawyer', bail: 'Bail', night: 'Sit out the night' };

export class CustodyScreen extends Modal {
  private arrest: UiEvents['arrested'] | null = null;
  private msg = '';
  private job: string | null = null;
  private fresh = false;
  /** the job that ended here had failed three times at one point: it can go on past it (gameplay skipObjective) */
  private canSkip = false;
  constructor(input: Input, private host: UiHost) {
    super(input, 'dimbg u-custody');
    host.on('arrested', (e) => queueMicrotask(() => { this.arrest = e; this.msg = ''; this.job = bookedJob = jobJustFailed(); this.canSkip = !!justFailed()?.canSkip && !!host.skipObjective; this.fresh = true; this.openCustody(); })); // the job's missionEnd lands in the same emit, before or after
    host.on('inventory', () => remember(host)); remember(host);
    setInterval(() => remember(host), 3000); // not every pickup emits 'inventory'; names are cheap to keep
    host.on('missionEnd', (e) => { if (e.result === 'failed' && handedOff(e.reason)) failedJob = { title: e.title, at: performance.now(), canSkip: !!e.canSkip }; });
  }
  openCustody() { if (!this.host.custody?.view()) return; this.show(); this.render(); }

  private render() {
    const v = this.host.custody!.view();
    if (!v) { this.hide(); return; }
    const station = this.arrest?.station.name ?? v.precinct;
    const leads = new Map(this.host.party().map((l) => [l.id, l.short || l.name]));
    const rows: { o: CustodyOption; by?: string }[] = [];
    for (const o of v.options) if (o.how === 'bail' && o.by?.length) for (const b of o.by) rows.push({ o, by: b }); else rows.push({ o });
    const taken = this.arrest?.cashTaken ? usd(this.arrest.cashTaken) : null;
    this.root.innerHTML = `<div class="cu-a">
      <header class="cu-head">${this.job ? `<span class="a-job">${esc(this.job)} · Failed</span>` : ''}<span class="a-label">Booked · ${esc(station)}</span><h2 class="a-voice">In custody</h2>
        <dl class="cu-facts"><div><dt>Fine</dt><dd class="a-num">${usd(v.fine)}</dd></div><div><dt>Priors</dt><dd class="a-num">${v.priors || 'None'}</dd></div>${taken ? `<div><dt>Taken at the desk</dt><dd class="a-num">${taken}</dd></div>` : ''}${this.arrest?.confiscated?.length ? `<div class="cu-held"><dt>Held by the property clerk</dt><dd>${esc(takenList(this.arrest.confiscated))}</dd></div>` : ''}</dl></header>
      <section class="cu-list">${rows.map(({ o, by }, i) => `<button class="cu-row${o.affordable ? '' : ' no'}" data-i="${i}">
          <div class="cu-name"><b>${o.how === 'bail' && by ? `Bail · ${esc(leads.get(by) ?? by)} comes down` : HOW[o.how]}</b><span>${esc(o.note)}</span></div>
          <div class="cu-tags">${o.chance !== undefined ? `<i>Odds ${Math.round(o.chance * 100)}%</i>` : ''}<i class="${o.propertyBack ? 'ok' : ''}">${o.propertyBack ? 'Property back' : 'Property kept'}</i></div>
          <div class="cu-cost"><b class="a-num">${o.cents ? usd(o.cents) : 'Free'}</b><span>${o.affordable ? `${Math.round(o.hours)} h` : 'Can\'t cover it'}</span></div>
        </button>`).join('')}${this.canSkip ? `<button class="cu-row cu-skip"><div class="cu-name"><b>Skip this part</b><span>The job goes on from the next step, as if you were never booked.</span></div></button>` : ''}</section>
      ${this.msg ? `<p class="cu-msg">${esc(this.msg)}</p>` : ''}</div>`;
    const items: NavItem[] = [];
    this.root.querySelectorAll<HTMLElement>('.cu-row:not(.cu-skip)').forEach((b) => {
      const { o, by } = rows[Number(b.dataset.i)];
      items.push({ el: b, activate: () => {
        if (!o.affordable) { this.msg = o.how === 'bail' ? 'Nobody you know has it to spare.' : 'You can\'t cover it.'; this.render(); return; }
        const ok = this.host.custody!.release(o.how, by);
        if (ok) { this.hide(true); return; }
        this.msg = o.how === 'desk' ? 'He won\'t take it. You keep the envelope.' : 'Not tonight.'; this.render();
      } });
    });
    { const b = this.root.querySelector<HTMLElement>('.cu-skip'); if (b) items.push({ el: b, activate: () => { this.canSkip = false; this.hide(true); this.host.skipObjective!(); } }); }
    this.setNav(items, true);
    // the first focus on a way out you can afford (oversight: "Call a lawyer" was lit while it said "Can't cover it")
    if (this.fresh) { this.fresh = false; const k = rows.findIndex((r) => r.o.affordable); if (k > 0) (this.nav as unknown as { focus(i: number): void }).focus(k); }
  }
  // a cell has no back door: pause and back do nothing until a way out is chosen
  update(dt: number) { if (this.open) this.nav.update(dt); }
  protected back() {}
}

/* ------------------------------------------------------------------ reel change */
export class ReelCard extends Modal {
  private t = 0; private auto = 0;
  constructor(input: Input, private host: UiHost) {
    super(input, 'u-reel');
    host.on('wasted', (e) => queueMicrotask(() => this.hospital(e)));
    host.on('released', (e) => this.released(e));
    host.on('inventory', () => remember(host));
  }

  /** the first line: how long it took, and what day and hour it is now (the next job may be over for tonight) */
  private when(hours: number) { const c = this.host.clock(); return `${later(hours, c.minutes)} ${gameTime(campaignMinutes(c.date, c.minutes))}`; }
  private hospital(e: UiEvents['wasted']) {
    const rows: [string, string][] = [['Bill', usd(e.bill)], ['Paid from your pockets', usd(e.paid)]];
    if (e.writtenOff > 0) rows.push(['Written off by the hospital', usd(e.writtenOff)]);
    if (e.debt > 0) rows.push(['Owed to the hospital', usd(e.debtTotal ?? e.debt)]);
    if (e.lostCash) rows.push(['Gone with the ambulance crew', usd(e.lostCash)]);
    if (e.ammoLost?.length) rows.push(['Loose rounds gone', takenList(e.ammoLost)]);
    const job = jobJustFailed();
    const w = cardWords('hospital', { hospital: e.hospital.name, bill: e.paid ? usd(e.paid) : 0, debt: e.debt ? usd(e.debtTotal ?? e.debt) : 0, lost: (e as { lostCash?: number }).lostCash ? usd((e as { lostCash?: number }).lostCash!) : 0, hours: e.hoursLost });
    this.card('hospital', this.when(e.hoursLost), w.head, w.sub ?? e.hospital.name, rows,
      (e.checkpoint || job) && this.host.retryCheckpoint ? () => { window.dispatchEvent(new Event('t74-retry')); this.host.retryCheckpoint!(); } : null, job,
      justFailed()?.canSkip && this.host.skipObjective ? () => this.host.skipObjective!() : null);
  }
  private released(e: UiEvents['released']) {
    const how = e.how === 'desk' ? 'The envelope did it.' : e.how === 'lawyer' ? 'The lawyer got you out.' : e.how === 'bail' ? 'Bail posted.' : 'Out with the morning shift.';
    const rows: [string, string][] = [];
    if (e.cents) rows.push([e.how === 'desk' ? 'The envelope' : e.how === 'lawyer' ? 'Lawyer and fine' : e.how === 'bail' ? 'Bail' : 'Fine', usd(e.cents)]);
    rows.push(['Your things', e.propertyBack ? 'Returned' : 'Kept by the property clerk']);
    const w = cardWords('released', { precinct: e.at.name, fine: e.cents ? usd(e.cents) : 0 });
    const job = bookedJob; bookedJob = null;
    this.card('released', this.when(e.hoursLost), w.head, w.sub ? `${w.sub}. ${how}` : how, rows,
      job && this.host.retryCheckpoint ? () => { window.dispatchEvent(new Event('t74-retry')); this.host.retryCheckpoint!(); } : null, job);
  }

  private card(kind: string, place: string, when: string, line: string, rows: [string, string][], retry: (() => void) | null, job: string | null = null, skip: (() => void) | null = null) {
    this.t = 0; this.auto = retry ? 0 : 7;
    this.root.className = `u-screen u-reel ${kind}`;
    this.root.innerHTML = `<i class="rl-cue"></i><div class="rl-in">
      ${job ? `<span class="a-job">${esc(job)} · Failed</span>` : ''}<span class="a-label">${esc(place)}</span><h2 class="a-voice">${esc(when)}</h2><p class="rl-line">${esc(line)}</p>
      <dl class="rl-rows">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd class="a-num">${esc(v)}</dd></div>`).join('')}</dl>
      <div class="rl-btns">${retry ? '<button class="u-btn primary rl-retry">Retry</button>' : ''}${skip ? '<button class="u-btn rl-skip">Skip this part</button>' : ''}<button class="u-btn rl-go">${retry ? 'Carry on from here' : 'Carry on'}</button></div></div>`;
    this.show(); gradeWorld('reel');
    const items: NavItem[] = [];
    const r = this.root.querySelector('.rl-retry') as HTMLElement | null;
    if (r && retry) items.push({ el: r, activate: () => { this.hide(); retry(); } });
    const k = this.root.querySelector('.rl-skip') as HTMLElement | null;
    if (k && skip) items.push({ el: k, activate: () => { this.hide(); skip(); } });
    items.push({ el: this.root.querySelector('.rl-go') as HTMLElement, activate: () => this.hide() });
    this.setNav(items);
    requestAnimationFrame(() => this.root.classList.add('on'));
  }
  update(dt: number) {
    if (!this.open) return;
    this.t += dt;
    if (this.t < 1.1) return; // the changeover plays out before input counts
    if (this.auto && this.t > this.auto) { this.hide(); return; }
    super.update(dt);
  }
  hide(replaced?: boolean) { gradeWorld(null); super.hide(replaced); }
  // pause and back carry on (never retry by accident)
  protected back() { this.hide(); }
}
