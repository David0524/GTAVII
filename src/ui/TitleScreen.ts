/**
 * Title screen over the live city: the constructed wordmark (public/ui/wordmark.svg, not a font), a one-line
 * tagline,
 * film-leader loading bar while the city streams, then CONTINUE / NEW GAME / SETTINGS / CREDITS.
 * The camera behind it drifts slowly past the Flatiron. While loading, the week's paper runs as briefs (RDR2-style
 * loading tips, but period: narrative's own front page for week 1, items rotating on a wipe, the street prices under
 * them), so the wait is already 1974.
 */
import type { Input } from '../input/Input';
import { MenuNav } from './MenuNav';
import { glyph } from './Prompts';
import { esc as escapeHtml } from './util';

export interface TitleChoice { kind: 'continue' | 'new' | 'load' | 'settings' | 'credits' }

export class TitleScreen {
  readonly root = document.createElement('div');
  private menu = document.createElement('div');
  private leader = document.createElement('div');
  private nav: MenuNav;
  open = true;
  private ready = false;

  constructor(private input: Input, private onChoice: (c: TitleChoice) => void) {
    this.nav = new MenuNav(input);
    this.root.className = 't74-screen t74-letterbox t74-grain';
    this.root.innerHTML = `<div class="t74-vignette"></div>
      <div class="t74-logo"><img class="wordmark" src="${import.meta.env.BASE_URL}ui/wordmark.svg" alt="Tenderloin ’74">
      <div class="t74-tagline">Manhattan · Summer 1974</div></div>`;
    this.menu.className = 't74-menu'; this.menu.style.visibility = 'hidden';
    this.leader.className = 't74-leader';
    this.leader.innerHTML = '<span>Loading the city</span><b class="a-num">0%</b><div class="bar"><i></i></div>';
    const legal = document.createElement('div'); legal.className = 't74-legal';
    legal.innerHTML = 'Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, ODbL · NYC Open Data · All businesses and brands are fictional';
    this.brief.className = 't74-brief';
    this.root.append(this.menu, this.brief, this.leader, legal);
    document.body.appendChild(this.root);
    void this.loadBriefs();
  }

  private brief = document.createElement('div');
  private briefTimer = 0;
  /** Week 1's front page (no later weeks: no spoilers) as rotating briefs. */
  private async loadBriefs() {
    try {
      const [np, biz] = await Promise.all([import('../../content/newspapers.json'), import('../../content/businesses.json')]);
      const pages = (np.default as { pages: { week: number; masthead: string; headline: string; subhead?: string; dateRange: string[]; items: string[]; economy?: { prices?: Record<string, string> } }[] }).pages;
      const p = pages.find((x) => x.week === 1); if (!p || this.ready) return;
      const list = (biz.default as unknown as { businesses?: { id: string; name: string }[] }).businesses ?? (biz.default as unknown as { id: string; name: string }[]);
      const mast = (Array.isArray(list) ? list : []).find((b) => b.id === p.masthead)?.name ?? 'The Evening Courier';
      const d = new Date(`${p.dateRange[0]}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
      const prices = Object.entries(p.economy?.prices ?? {}).slice(0, 4).map(([k, v]) => `${k.replace(/_/g, ' ')} ${v}`).join(' · ');
      const lines: [string, string | undefined][] = [[p.headline, p.subhead], ...p.items.map((t): [string, undefined] => [t, undefined])];
      this.brief.innerHTML = `<span class="mast">${escapeHtml(mast)} · ${escapeHtml(d)}</span><div class="story"><b></b><p></p></div>${prices ? `<span class="prices">${escapeHtml(prices)}</span>` : ''}`;
      let i = 0;
      const show = () => {
        if (this.ready) return;
        const [h, sub] = lines[i % lines.length], st = this.brief.querySelector('.story') as HTMLElement;
        st.classList.remove('in'); void st.offsetWidth;
        (st.querySelector('b') as HTMLElement).textContent = h; (st.querySelector('p') as HTMLElement).textContent = sub ?? '';
        st.classList.add('in'); i++;
        this.briefTimer = window.setTimeout(show, i === 1 ? 6500 : 5200);
      };
      show();
    } catch { /* no briefs: the leader alone */ }
  }

  /** 0..1 city streaming progress. */
  progress(p: number) {
    (this.leader.querySelector('i') as HTMLElement).style.width = `${Math.round(p * 100)}%`;
    (this.leader.querySelector('b') as HTMLElement).textContent = `${Math.round(p * 100)}%`;
  }

  setReady(continueLabel: string | null) {
    if (this.ready) return;
    this.ready = true;
    this.leader.style.display = 'none'; this.brief.style.display = 'none'; clearTimeout(this.briefTimer);
    const st = this.input.promptStyle === 'touch' ? 'keyboard' : this.input.promptStyle;
    const opts: [TitleChoice['kind'], string, string | null][] = [
      ['continue', 'Continue', continueLabel], ['new', 'New game', null], ['load', 'Profiles & saves', null], ['settings', 'Settings', null], ['credits', 'Credits', null],
    ];
    this.menu.innerHTML = '';
    const items = opts.filter(([k]) => k !== 'continue' || continueLabel).map(([k, label, sub]) => {
      const b = document.createElement('button');
      b.innerHTML = `${label}${sub ? `<span class="sub">${escapeHtml(sub)}</span>` : ''}`;
      this.menu.appendChild(b);
      return { el: b, activate: () => this.onChoice({ kind: k }) };
    });
    this.menu.style.visibility = '';
    this.nav.set(items);
    const press = document.createElement('div'); press.className = 't74-press';
    press.innerHTML = `${glyph('confirm', st)} Select`;
    this.root.appendChild(press);
  }

  update(dt: number) { if (this.open && this.ready) this.nav.update(dt); }

  close() {
    this.open = false;
    this.root.classList.add('fade-out');
    setTimeout(() => (this.root.style.display = 'none'), 650);
  }
  reopen() { this.open = true; this.root.style.display = ''; this.root.classList.remove('fade-out'); }
}
