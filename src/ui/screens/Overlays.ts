/**
 * In-play overlays:
 *  - ShopCounter: the counter of a diner, clothier, pawnshop or fence. The keeper's line, price cards
 *    on the counter, buy (and sell where they buy), your cash. Illegal goods are marked.
 *  - LeadPicker: the bail-out and lead-switch picker (the leads as tall strips: who, where, what they
 *    carry; one large button; N5).
 *  - WeaponSelect: mobile-first selector constrained by concealment (what a witness would see).
 *  - Choices: dialogue choices (≤ 4, ~40 chars, large buttons; untimed, or a visible fuse ≥ 6 s).
 */
import { said } from '../said';
import { hydrateItemArt } from '../itemArt';
import type { UiHost, ShopView, ItemView, DialogueChoice } from '../host/types';
import type { Input } from '../../input/Input';
import type { NavItem } from '../MenuNav';
import { PendingAnswer } from '../pendingAnswer';
import { Modal } from './Modal';
import { settings } from '../../settings/Settings';
import { icon } from '../icons';
import { esc, money } from '../util';
import { itemName } from '../itemName';
import { weaponGlyph, weaponClass, weaponShort } from '../weaponGlyphs';

/** At a counter the shop's own name counts as a place word too (itemName.ts). */
export const counterName = (item: string, shop: string) => itemName(item, shop);

export class ShopCounter extends Modal {
  private shop: ShopView | null = null;
  private mode: 'buy' | 'sell' = 'buy';
  private msg = '';
  constructor(input: Input, private host: UiHost) { super(input, 'dimbg u-shop'); host.on('money', () => { if (this.open) this.render(); }); }
  openShop(id: string) { this.shop = this.host.shop(id); if (!this.shop) return; this.mode = 'buy'; this.msg = this.shop.greeting; this.nav.index = 0; /* a new visit starts at the goods, not on Leave where the last one ended */ this.show(); this.render(); }

  private render() {
    const s = this.shop!, inv = this.host.inventory(), items: NavItem[] = [];
    const fence = s.kind === 'fence' || s.kind === 'pawn';
    const CARRY: Record<string, string> = { pocket: 'Pocket', jacket: 'Jacket', longcoat: 'Long coat', bag: 'Bag', visible: 'In hand' };
    // DESIGN_A: the counter (the goods, priced) on the left; the keeper's line and your cash as the scene on the right
    this.root.innerHTML = `<div class="u-head"><h2>${esc(s.name)}</h2><span class="sub">${esc(s.kind === 'fence' ? 'No receipts' : 'Cash only')}</span><span class="close"></span></div>
      <div class="sh-body sh-a sh-gta"><div class="sh-goods">${s.buys ? '<div class="sh-modes"></div>' : `<h4 class="t74-group">On the counter · ${s.items.length}</h4>`}<div class="sh-counter"></div></div>
        <aside class="sh-keeper"><div class="sh-bubble"><b>${esc(s.keeper)}</b><p>${esc(this.msg)}</p></div>
        <div class="sh-preview"></div>
        <div class="sh-cash"><span class="a-label">In your pocket</span><b class="a-num">${money(inv.cash)}</b></div></aside></div><div class="u-foot">${this.footer()}</div>`;
    // GTA's shops show the thing itself, big, with its facts and price: the focused row drives this pane
    const pv = this.root.querySelector<HTMLElement>('.sh-preview')!;
    const preview = (name: string, note: string | undefined, facts: string[], price: string, kind: string, warn = '', itemId = '') => {
      pv.innerHTML = `<div class="pv-art">${kind === 'weapon' ? icon('weapon', 220) : ''}</div><b class="pv-nm">${esc(name)}</b>${note ? `<p class="pv-note">${esc(note)}</p>` : ''}
        <ul class="pv-facts">${facts.map((f) => `<li>${f}</li>`).join('')}</ul><div class="pv-price"><b class="a-num">${price}</b>${warn ? `<em>${warn}</em>` : ''}</div>`;
      // the thing itself, as the street draws it (engine itemThumb); nothing stands there if there is no picture of it
      const art = pv.querySelector<HTMLElement>('.pv-art'); if (art && itemId) hydrateItemArt(this.host, art, itemId, name);
    };
    const close = document.createElement('button'); close.className = 'u-btn'; close.textContent = 'Leave'; this.root.querySelector('.close')!.appendChild(close);
    const counter = this.root.querySelector('.sh-counter')!;
    // each thing for sale shows itself on the counter (The Line: its loop lies round the one in focus); left and right walk along them
    const lay = (b: HTMLElement, id: string, name: string) => { const a = document.createElement('span'); a.className = 'art'; b.prepend(a); hydrateItemArt(this.host, a, id, name); };
    const step = (it: NavItem): NavItem => { const go = (d: number) => { const i = this.nav.items.indexOf(it) + d; if (this.nav.items[i]?.el.classList.contains('sh-card')) this.nav.focus(i); }; it.dec = () => go(-1); it.inc = () => go(1); return it; };
    this.root.classList.toggle('few', (this.mode === 'buy' ? s.items.length : inv.items.length) <= 6);
    if (s.buys) {
      const m = this.root.querySelector('.sh-modes')!;
      for (const k of ['buy', 'sell'] as const) { const b = document.createElement('button'); b.className = `sh-mode${this.mode === k ? ' on' : ''}`; b.textContent = k === 'buy' ? `He's selling · ${s.items.length}` : 'Sell to him'; m.appendChild(b); items.push({ el: b, activate: () => { this.mode = k; this.render(); } }); }
    }
    // a gun dealer (legal guns on the counter): the permit as a strip above them, with the way to get one
    const legalGuns = s.items.some((it) => it.kind === 'weapon' && !it.illegal);
    if (this.mode === 'buy' && legalGuns && this.host.permit) {
      const p = this.host.permit.status();
      const strip = document.createElement('div'); strip.className = `sh-permit ${p.status}`;
      const line = p.status === 'held' ? 'Pistol permit · in your wallet' : p.status === 'pending' ? `Pistol permit · applied for${p.day ? `, back ${esc(p.day)}` : ''}` : p.status === 'refused' ? 'Pistol permit · refused' : 'No pistol permit';
      strip.innerHTML = `<span><i></i>${line}</span>`;
      if (p.status === 'none' || p.status === 'refused') {
        const ap = document.createElement('button'); ap.className = 'u-btn'; ap.textContent = 'Apply at Centre Street'; strip.appendChild(ap);
        items.push({ el: ap, activate: () => { const r = this.host.permit!.apply(); this.msg = said(r.text) ?? (r.ok ? 'Forms, prints, a photograph. They\'ll write.' : 'Not today.'); this.render(); } });
      }
      counter.appendChild(strip);
    }
    if (this.mode === 'buy') {
      for (const it of s.items) {
        const b = document.createElement('button');
        const short = inv.cash < it.price;
        const carry = it.kind === 'weapon' || it.kind === 'tool' ? CARRY[it.size] : '';
        b.className = `sh-card${it.illegal ? ' illegal' : ''}${short ? ' short' : ''}`;
        const nm = counterName(it.name, s.name);
        b.innerHTML = `<span class="nm"><b>${esc(nm)}</b>${it.note ? `<small>${esc(it.note)}</small>` : ''}</span>
          <span class="tags">${carry ? `<i>Carry · ${carry}</i>` : ''}${it.stock ? `<i>${it.stock} left</i>` : ''}${it.illegal ? '<i class="il">Illegal</i>' : ''}</span>
          <span class="price a-num">${money(it.price)}${short ? `<em>Short ${money(it.price - inv.cash)}</em>` : ''}</span>`;
        lay(b, it.id, nm); counter.appendChild(b);
        const show = () => preview(nm, it.note, [carry ? `Carried in: ${carry.toLowerCase()}` : '', it.stock ? `${it.stock} left` : '', it.illegal ? '<span class="il">Illegal to carry</span>' : ''].filter(Boolean), money(it.price), it.kind, short ? `You're ${money(it.price - inv.cash)} short` : '', it.id);
        if (!items.some((x) => x.focus)) show();
        items.push(step({ el: b, focus: show, activate: () => { const r = this.host.act({ kind: 'buy', shop: s.id, item: it.id }); this.msg = r.ok ? (fence ? 'Pleasure. You never saw me.' : 'There you go. Anything else?') : (said(r.text) ?? ''); this.render(); } }));
      }
    } else {
      const sellable = inv.items.filter((i) => s.buys?.includes(i.kind));
      if (!sellable.length) counter.innerHTML = '<p class="sh-none">Nothing he wants.</p>';
      for (const it of sellable) {
        const v = Math.round((it.value ?? 10) * (it.hot ? 0.4 : 0.6));
        const b = document.createElement('button'); b.className = `sh-card${it.hot ? ' illegal' : ''}`;
        b.innerHTML = `<span class="nm"><b>${esc(itemName(it.name, s.name))}</b><small>${it.hot ? 'Hot: he pays less for it.' : 'He looks it over.'}</small></span><span class="tags">${it.hot ? '<i class="il">Hot</i>' : ''}</span><span class="price a-num">${money(v, false)}</span>`;
        lay(b, it.id, itemName(it.name, s.name)); counter.appendChild(b);
        const show = () => preview(itemName(it.name, s.name), it.hot ? 'Hot: he pays less for it.' : 'He looks it over.', [], money(v, false), it.kind, '', it.id);
        if (!items.some((x) => x.focus)) show();
        items.push(step({ el: b, focus: show, activate: () => { const r = this.host.act({ kind: 'sell', shop: s.id, item: it.id }); this.msg = said(r.text) ?? ''; this.render(); } }));
      }
    }
    items.push({ el: close, activate: () => this.hide() });
    this.setNav(items, true);
  }
}

export class LeadPicker extends Modal {
  private sel = '';
  onSwitch?: (lead: string) => void;
  constructor(input: Input, private host: UiHost) { super(input, 'dimbg u-leads'); }
  openPicker(reason: 'switch' | 'bail' = 'switch') { this.show(); this.sel = this.host.party().find((l) => l.id !== this.host.player().lead && l.available)?.id ?? ''; this.render(reason); }

  private render(reason: 'switch' | 'bail') {
    const party = this.host.party(), cur = this.host.player().lead, items: NavItem[] = [];
    this.root.innerHTML = `<div class="u-head"><h2>${reason === 'bail' ? 'Who comes for you?' : 'Switch to…'}</h2><span class="sub">${reason === 'bail' ? 'They pay the bail. They\'ll remember it.' : 'The others carry on where you left them.'}</span><span class="close"></span></div>
      <div class="ld-row"></div><div class="ld-go"></div><div class="u-foot">${this.footer()}</div>`;
    const row = this.root.querySelector('.ld-row')!;
    for (const l of party) {
      const b = document.createElement('button');
      b.className = `ld-card${l.id === this.sel ? ' sel' : ''}${l.id === cur ? ' cur' : ''}${l.available ? '' : ' na'}`;
      b.style.setProperty('--lc', l.colour);
      // no avatar silhouettes: who they are and where they are right now carries the card
      b.innerHTML = `<span class="tag">${esc(l.tagline)}</span><b>${esc(l.short)}</b><span class="where">${esc(l.where)}</span>
        <span class="state">${l.id === cur ? 'You, now' : l.available ? `<em class="a-num">${money(l.cash)}</em> on hand${l.mood ? ` · ${esc(l.mood)}` : ''}` : esc(l.reason ?? 'Not now')}</span>`;
      row.appendChild(b);
      items.push({ el: b, activate: () => { if (l.available && l.id !== cur) { this.sel = l.id; this.render(reason); } } });
    }
    const target = party.find((l) => l.id === this.sel);
    const go = document.createElement('button'); go.className = 'u-btn primary ld-big';
    go.textContent = target ? (reason === 'bail' ? `Call ${target.short}` : `Switch to ${target.short}`) : 'Nobody free right now';
    if (!target) go.setAttribute('aria-disabled', 'true');
    this.root.querySelector('.ld-go')!.appendChild(go);
    items.push({ el: go, activate: () => { if (!target) return; const r = this.host.act({ kind: 'switchLead', lead: target.id }); if (r.ok) { this.hide(); this.onSwitch?.(target.id); } } });
    const close = document.createElement('button'); close.className = 'u-btn'; close.textContent = 'Cancel'; this.root.querySelector('.close')!.appendChild(close);
    items.push({ el: close, activate: () => this.hide() });
    this.setNav(items);
    const gi = items.findIndex((i) => i.el === go); this.nav.focus(gi);
  }
}

/**
 * The weapon wheel (oversight 2026-12-03, GTA VI pass): hold the selector, aim at a slot, let go to draw it. Our own
 * 1974 object, not Rockstar's: a ring of black enamel segments with a chrome rim, the lit segment in cream enamel, each
 * gun as the street draws it (engine itemThumb; the drawn icon until then), the name, rounds and what your coat hides in
 * the centre. Direction picks (mouse, either stick, or the finger still down from the long-press); release equips; a
 * tap or click on a slot works too. Time slows while it's open when gameplay offers setTimeScale.
 */
/** Slots the wheel always shows, filled or not. */
const MIN_SLOTS = 6;

export class WeaponSelect extends Modal {
  private opts: (ItemView | null)[] = [];
  private hold = false; private sel = -1; private r0 = 110;
  private off: (() => void) | null = null;
  constructor(input: Input, private host: UiHost) { super(input, 'u-weapons'); }
  openSelect() {
    this.show(); this.render();
    this.hold = this.input.isHeld('weaponSelect') || document.body.classList.contains('touch');
    this.host.setTimeScale?.(0.25); this.input.takeStick(true);
    const mv = (e: PointerEvent) => this.aim(e.clientX - innerWidth / 2, e.clientY - innerHeight / 2);
    const up = () => { if (this.hold && document.body.classList.contains('touch') && this.sel >= 0) this.pick(this.sel); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
    this.off = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
  }
  hide(replaced?: boolean) { this.off?.(); this.off = null; this.host.setTimeScale?.(1); this.input.takeStick(false); super.hide(replaced); }   /* also when a screen opens over the wheel */
  private pick(i: number) { const w = this.opts[i]; this.host.act({ kind: 'equip', item: w ? w.id : null }); this.hide(); }
  /** A direction from the centre picks the slot under it (inside the hub nothing changes). */
  private aim(dx: number, dy: number) {
    if (Math.hypot(dx, dy) < this.r0 * 0.45) return;
    const N = Math.max(this.opts.length, MIN_SLOTS), a = (Math.atan2(dy, dx) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2);
    const i = Math.floor((a / (Math.PI * 2)) * N + 0.5) % N;
    if (i < this.opts.length && i !== this.sel) this.nav.focus(i);   /* an empty slot picks nothing */
  }
  private focusSlot(i: number) {
    this.sel = i;
    this.root.querySelectorAll('.ws-seg').forEach((g, k) => g.classList.toggle('on', k === i));
    const w = this.opts[i], inv = this.host.inventory();
    const HIDES: Record<string, string> = { pocket: 'a pocket gun', jacket: 'a jacket gun', longcoat: 'a long gun under the coat', bag: 'what fits in the bag', visible: 'nothing' };
    const state = w ? ({ hidden: 'Drawn, only who\'s looking sees it', printing: 'Printing even holstered', visible: 'Everyone sees it' } as Record<string, string>)[w.state] : 'Nothing showing';
    this.root.querySelector('.ws-hub')!.innerHTML = `<b class="ws-nm">${w ? esc(itemName(w.name).replace(/\s*".*?"/, '')) : 'Bare hands'}</b>
      ${w?.ammo ? `<span class="ws-ct a-num">${w.ammo.loaded}<small> / ${w.ammo.spare}</small></span>` : ''}
      <span class="ws-st${w?.state === 'visible' ? ' bad' : ''}">${state}</span><span class="ws-coat">${esc(inv.outfit.name)} · hides ${HIDES[inv.outfit.hides]}</span>`;
  }
  update(dt: number) {
    if (!this.open) return;
    // either stick aims; letting go of the held selector draws the slot under it
    const p = this.input.pad, st = Math.hypot(p.ls[0], p.ls[1]) > 0.5 ? p.ls : Math.hypot(p.rs[0], p.rs[1]) > 0.5 ? p.rs : null;
    if (st) this.aim(st[0] * 100, st[1] * 100);   /* pad y is down-positive, as the screen's */
    if (this.hold && !document.body.classList.contains('touch') && !this.input.isHeld('weaponSelect')) { if (this.sel >= 0) this.pick(this.sel); else this.hide(); return; }
    if (st) return;   /* the stick aims the wheel; the list nav would fight it */
    const by = (this.input.pressed('navRight') || this.input.pressed('navDown') ? 1 : 0) - (this.input.pressed('navLeft') || this.input.pressed('navUp') ? 1 : 0), n = this.opts.length; if (by) { this.nav.focus((Math.max(0, this.sel) + by + n) % n); return; } // the arrows go round it
    super.update(dt);
  }
  private render() {
    const inv = this.host.inventory(), items: NavItem[] = [];
    const weapons = inv.items.filter((i) => i.kind === 'weapon');
    this.opts = [null, ...weapons];
    // the ring always shows its slots (GTA: an empty wheel is still a wheel), so bare hands alone is one lit slot of six
    const n = Math.max(this.opts.length, MIN_SLOTS), small = Math.min(innerWidth, innerHeight);
    // never over the caption band (oversight: on a phone the wheel sat on Teddy's line): at most (height - 80) / 2, and on a
    // short screen it sets from the top (CSS .ws-wheel.short) so it ends above the subtitles
    const R = Math.round(document.documentElement.classList.contains('line') ? small * .34 : Math.min(250, small * 0.42, (innerHeight - 80) / 2)), r0 = this.r0 = Math.round(R * 0.54), gap = n > 1 ? 0.035 : 0;
    const P = (r: number, a: number) => `${(R + Math.sin(a) * r).toFixed(1)} ${(R - Math.cos(a) * r).toFixed(1)}`;
    const seg = (i: number) => {
      const a0 = ((i - 0.5) / n) * Math.PI * 2 + gap, a1 = ((i + 0.5) / n) * Math.PI * 2 - gap, big = a1 - a0 > Math.PI ? 1 : 0;
      /* one slot (bare hands only): the whole ring, two half arcs a side so no arc degenerates */
      return n === 1 ? `M ${P(R - 2, 0)} A ${R - 2} ${R - 2} 0 1 1 ${P(R - 2, Math.PI)} A ${R - 2} ${R - 2} 0 1 1 ${P(R - 2, 0)} Z M ${P(r0, 0)} A ${r0} ${r0} 0 1 0 ${P(r0, Math.PI)} A ${r0} ${r0} 0 1 0 ${P(r0, 0)} Z`
        : `M ${P(r0, a0)} L ${P(R - 2, a0)} A ${R - 2} ${R - 2} 0 ${big} 1 ${P(R - 2, a1)} L ${P(r0, a1)} A ${r0} ${r0} 0 ${big} 0 ${P(r0, a0)} Z`;
    };
    this.root.innerHTML = `<div class="ws-wheel${innerHeight < 560 ? ' short' : ''}" style="--R:${R}px;--r0:${r0}px">
      <svg class="ws-svg" width="${R * 2}" height="${R * 2}" viewBox="0 0 ${R * 2} ${R * 2}">
        <defs><linearGradient id="wsChrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f2ee"/><stop offset=".45" stop-color="#8d8a84"/><stop offset=".55" stop-color="#c9c6c0"/><stop offset="1" stop-color="#5e5b56"/></linearGradient>
          <radialGradient id="wsEnamel" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#1b1714"/><stop offset="1" stop-color="#0d0b0a"/></radialGradient></defs>
        <circle cx="${R}" cy="${R}" r="${R - 1}" fill="none" stroke="url(#wsChrome)" stroke-width="2"/>
        ${Array.from({ length: n }, (_, i) => `<path class="ws-seg${i >= this.opts.length ? ' empty' : ''}" d="${seg(i)}"/>`).join('')}
        <circle cx="${R}" cy="${R}" r="${r0 - 6}" class="ws-disc"/>
      </svg>
      <div class="ws-hub"></div></div>`;
    const wheel = this.root.querySelector('.ws-wheel')!;
    this.opts.forEach((w, i) => {
      const a = (i / n) * Math.PI * 2, rm = (R + r0) / 2;
      const b = document.createElement('button');
      b.className = `ws-slot${w && w.equipped || (!w && !weapons.some((x) => x.equipped)) ? ' eq' : ''}`;
      b.style.setProperty('--x', `${(Math.sin(a) * rm).toFixed(1)}px`); b.style.setProperty('--y', `${(-Math.cos(a) * rm).toFixed(1)}px`);
      // each class its own printed silhouette and its short name under it (oversight: three slots read as the same pistol)
      b.innerHTML = `<span class="art">${w ? weaponGlyph(weaponClass(w.id, w.name), 64) : `${icon('fist', 64)}<span class="hands">Hands</span>`}</span>${w ? `<span class="wn">${esc(weaponShort(itemName(w.name), w.id))}</span>` : ''}${w?.ammo ? `<span class="n a-num">${w.ammo.loaded + w.ammo.spare}</span>` : ''}`;
      b.setAttribute('aria-label', w ? w.name : 'Bare hands');
      if (w) hydrateItemArt(this.host, b.querySelector<HTMLElement>('.art')!, w.id);
      wheel.appendChild(b);
      items.push({ el: b, focus: () => this.focusSlot(i), activate: () => this.pick(i) });
    });
    this.setNav(items);
    const cur = Math.max(0, this.opts.findIndex((w) => (w ? w.equipped : false)));
    this.nav.focus(cur); this.focusSlot(cur);
  }
}

export class Choices extends Modal {
  // the caller waiting on this menu: answered once, with the pick, or null when the menu is superseded or hidden
  private answer = new PendingAnswer<string>();
  private keys: ((e: KeyboardEvent) => void) | null = null;
  private timer = 0; private total = 0; private defaultId = '';
  private armed = ''; // a weighty choice waiting for its second press
  constructor(input: Input) { super(input, 'u-choices'); }
  /**
   * DESIGN_A dialogue choices: the line just spoken is the hero (speaker in amber caps, the line in Franklin), the
   * options sit under it as type on a scrim, numbered. Weighty choices (content `confirm`) carry a red mark and take a
   * second press, showing their consequence line in between.
   */
  ask(choices: DialogueChoice[], resolve: (id: string) => void, opts: { prompt?: string; speaker?: string; line?: string; seconds?: number; defaultId?: string } = {}) {
    if (choices.length > 4) console.warn('More than four choices (narrative rule): truncating');
    const cs = choices.slice(0, 4);
    // a newer ask replaces an open menu: its caller hears null (engine, gameplay fh24), then this one waits
    this.show(); this.answer.set(resolve as (id: string | null) => void); this.armed = '';
    this.total = this.timer = opts.seconds && !settings.get('skipTimers') ? Math.max(6, opts.seconds) : 0;
    this.defaultId = opts.defaultId ?? cs[cs.length - 1].id;
    const said = opts.line ? `<blockquote class="ch-said">${opts.speaker ? `<span class="a-label">${esc(opts.speaker)}</span>` : ''}<p class="a-voice">${esc(opts.line)}</p></blockquote>` : '';
    this.root.innerHTML = `<div class="ch-wrap">${said}${opts.prompt ? `<div class="ch-prompt">${esc(opts.prompt)}</div>` : ''}<div class="ch-list"></div>${this.total ? '<div class="ch-fuse"><i></i></div>' : ''}</div>`;
    const list = this.root.querySelector('.ch-list')!, items: NavItem[] = [];
    const choose = (c: DialogueChoice, b: HTMLElement) => {
      if (c.disabled) return;
      if (c.confirm && this.armed !== c.id) {
        this.armed = c.id;
        list.querySelectorAll('.ch-btn.armed').forEach((x) => x.classList.remove('armed'));
        b.classList.add('armed');
        return;
      }
      this.pick(c.id);
    };
    cs.forEach((c, i) => {
      const b = document.createElement('button'); b.className = `ch-btn${c.confirm ? ' weighty' : ''}`;
      const sub = c.disabled ? `<small>${esc(c.disabled)}</small>` : c.confirm ? `<small class="cf"><em>${esc(c.confirm)}</em> <span>Press again to commit</span></small>` : '';
      b.innerHTML = `<span class="k">${i + 1}</span><span class="t">${esc(c.text.length > 60 ? `${c.text.slice(0, 59)}…` : c.text)}${sub}</span>`;
      if (c.disabled) b.setAttribute('aria-disabled', 'true');
      list.appendChild(b); items.push({ el: b, activate: () => choose(c, b) });
    });
    this.setNav(items);
    const keys = (e: KeyboardEvent) => { const n = +e.key; if (n >= 1 && n <= cs.length && this.open) { this.nav.focus(n - 1); choose(cs[n - 1], items[n - 1].el); } };
    this.dropKeys(); this.keys = keys; window.addEventListener('keydown', keys);
  }
  private dropKeys() { if (this.keys) { window.removeEventListener('keydown', this.keys); this.keys = null; } }
  private pick(id: string) { const a = this.answer; this.answer = new PendingAnswer<string>(); this.hide(); a.settle(id); }
  /** Hidden without a pick (a screen opened over it, or anything else): the caller hears null, never waits forever. */
  hide(silent = false) { super.hide(silent); this.dropKeys(); this.answer.settle(null); }
  update(dt: number) {
    if (!this.open) return;
    if (this.total) { this.timer -= dt; (this.root.querySelector('.ch-fuse i') as HTMLElement).style.width = `${Math.max(0, this.timer / this.total) * 100}%`; if (this.timer <= 0) { this.pick(this.defaultId); return; } }
    const before = this.nav.index;
    this.nav.update(dt); // back does nothing: a choice must be made (untimed ones wait forever)
    if (this.nav.index !== before && this.armed) { this.armed = ''; this.root.querySelectorAll('.ch-btn.armed').forEach((x) => x.classList.remove('armed')); }
  }
}

