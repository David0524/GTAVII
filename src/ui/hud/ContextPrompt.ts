/**
 * The context prompt (user playtest 2026-12-03: "I don't know how to interact with items. Real GTA shows the buttons on
 * screen"). One prompt at a time, the nearest thing you can act on, always shown (no idle gate): the control's glyph next
 * to the verb, "[F] Pick up .22", with a small marker on the thing itself. An alt verb gets a second line ("Hold [F]
 * Mouth off"). Where the thing's position is known (context().at, or the nearest gun on the ground for a pick-up) the
 * prompt sits beside it in the world; otherwise it sits bottom right, where RDR2 keeps its prompts.
 * On touch the context button already says the verb, so only the marker shows.
 */
import type { UiHost, TouchContext } from '../../shared/uiHost';
import { glyph } from '../Prompts';
import type { ButtonAction } from '../../input/Input';
import { esc, setClass } from '../util';

export type PromptView = TouchContext & { key?: ButtonAction; /** a second thing here, on another key */ also?: { key: ButtonAction; label: string } };
/**
 * What the context prompt shows right now, or null: gameplay's one answer (nearestInteractable), else the touch context,
 * else an older host's 'use' prompt. Every verb gameplay offers gets a prompt, whether or not it has a place in the world
 * (cover, put down, get out carry worldPos null: they sit bottom right). The one deliberate gap: no 'Get out' on keys or a
 * pad (GTA never prompts it; touch has its Exit button). Exported for tests/contextPrompt.test.ts (oversight P1, fh23).
 */
export function contextPromptFor(h: UiHost, style: string): PromptView | null {
  const c0 = style === 'touch' ? currentUse(h) : current(h);
  return c0 && c0.kind === 'exitVehicle' && style !== 'touch' ? null : c0;
}
/** A car in reach is always offered, on its own key, above whatever else the spot has (M3: at Delroy's cab the only words were "Take cover"). */
function current(h: UiHost): PromptView | null {
  const c = currentUse(h); if (h.player().inVehicle || (c && (c.key ?? 'use') === 'vehicle')) return c;
  const both = h.prompts?.() ?? [], car = both.find(([a]) => a === 'vehicle'); if (!car) return c;
  // one button for both on a controller (input/sharedButton.ts): the list's first is the tap, the other is held
  if (c && h.input?.sharesButton?.('use', 'vehicle')) return both.find(([a]) => a === 'vehicle' || a === 'use')![0] === 'use' ? { ...c, alt: { kind: 'enterVehicle', label: car[1] } } : { kind: 'enterVehicle', label: car[1], key: 'vehicle', alt: { kind: c.kind, label: c.label } };
  return { kind: 'enterVehicle', label: car[1], key: 'vehicle', ...(c ? { also: { key: (c.key ?? 'use') as ButtonAction, label: c.label } } : {}) };
}
function currentUse(h: UiHost): PromptView | null {
  // gameplay's nearestInteractable: one answer, priority resolved, with a position for anything in the world
  const ni = h.interactable?.();
  if (ni !== undefined) {
    if (!ni) return null;
    const key = (ni.keyAction ?? (ni as { key?: string }).key ?? 'use') as ButtonAction; // 'use' (E) or 'vehicle' (F), per verb
    return { kind: ni.verb, label: ni.label, key, alt: ni.alt ? { kind: ni.alt.verb, label: ni.alt.label } : undefined, at: ni.worldPos ? { x: ni.worldPos[0], y: ni.worldPos[1], z: ni.worldPos[2] } : undefined };
  }
  const c = (h.touch?.context?.() ?? null) as TouchContext | null;
  if (c) {
    if (!c.at && /pick/i.test(c.kind)) {
      const me = h.player(); let best: { x: number; y: number; z: number } | null = null, bd = 3;
      for (const g of h.pickups?.() ?? []) { const d = Math.hypot(g.x - me.x, g.z - me.z); if (d < bd) { bd = d; best = { x: g.x, y: g.y, z: g.z }; } }
      if (best) return { ...c, at: best };
    }
    return c;
  }
  // older hosts: the 'use' entry of the prompt list is the context verb
  const use = h.prompts?.().find(([a]) => a === 'use');
  return use ? { kind: 'use', label: use[1] } : null;
}


export class ContextPrompt {
  readonly el = document.createElement('div');
  private mark = document.createElement('i');
  private plate = document.createElement('div');
  private key = '';
  constructor(private host: UiHost) {
    this.el.className = 'u-ctx';
    this.mark.className = 'mk'; this.plate.className = 'pl';
    this.el.append(this.mark, this.plate);
  }

  update() {
    const h = this.host, c = contextPromptFor(h, h.input.promptStyle);
    if (!c) { setClass(this.el, 'on', false); this.key = ''; return; }
    const style = h.input.promptStyle, touch = style === 'touch';
    const k = `${c.kind}|${c.label}|${c.alt?.label ?? ''}|${c.also?.label ?? ''}|${c.key ?? ''}|${style}`;
    if (k !== this.key) {
      this.key = k;
      const ka = c.key ?? 'use'; this.plate.innerHTML = touch ? '' : `<div class="ln">${glyph(ka, style)}<span>${esc(c.label)}</span></div>${c.alt ? `<div class="ln alt"><em>Hold</em>${glyph(ka, style)}<span>${esc(c.alt.label)}</span></div>` : ''}${c.also ? `<div class="ln">${glyph(c.also.key, style)}<span>${esc(c.also.label)}</span></div>` : ''}`;
    }
    const p = c.at ? h.project?.(c.at.x, c.at.y + 0.45, c.at.z) ?? null : null;
    const W = innerWidth, H = innerHeight;
    const anchored = !!p && p.x > 40 && p.x < W - 40 && p.y > 40 && p.y < H - 60;
    setClass(this.el, 'anchored', anchored);
    setClass(this.el, 'touch', touch);
    const tr = anchored ? `translate(${p!.x.toFixed(1)}px, ${p!.y.toFixed(1)}px)` : '';
    if (this.el.style.transform !== tr) this.el.style.transform = tr;
    // never over the lead (oversight, batch 9): a target behind the lead puts the marker on the lead's body, so the key
    // and verb step out to the lead's side, the marker staying on the target
    let beside = false;
    const me = anchored ? h.player() : null;
    if (me && me.y !== undefined && !me.inVehicle) {
      const feet = h.project?.(me.x, me.y, me.z), head = h.project?.(me.x, me.y + 1.9, me.z);
      if (feet && head) {
        const hw = Math.max(24, (feet.y - head.y) * 0.32), top = head.y - 18, bot = feet.y, l = feet.x - hw, r = feet.x + hw;
        const pl = this.plate.offsetWidth || 140;
        if (p!.x > l - pl - 14 && p!.x < r && p!.y > top && p!.y < bot) {
          beside = true;
          const right = r + 16 + pl < W - 16;
          this.el.style.setProperty('--plx', `${((right ? r + 16 : l - 16 - pl) - p!.x).toFixed(1)}px`);
          this.el.style.setProperty('--ply', `${(head.y + 8 - p!.y).toFixed(1)}px`);
        }
      }
    }
    setClass(this.el, 'beside', beside);
    // holding toward the alt verb: the alt line's keycap fills clockwise (gameplay useHold, 0.45 s)
    const hp = h.useHold?.()?.progress ?? 0;
    const hv = Math.max(0, Math.min(1, hp)).toFixed(3); if (this.el.style.getPropertyValue('--hold') !== hv) this.el.style.setProperty('--hold', hv);
    setClass(this.el, 'holding', hp > 0.02);
    setClass(this.el, 'on', true);
  }
}
