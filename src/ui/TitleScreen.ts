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
import { LoadingSkyline } from './LoadingSkyline';

/** What the city is doing while it loads (period, one at a time under the percentage). Draft lines: narrative may replace them. */
/** Narrative's lines and character tips (content/ui/loading.json; built by narrative/tools/build_loading.py). */
const LOADING = Object.values(import.meta.glob<{ lines: string[]; tips: { who: string; text: string; afterMet?: string }[] }>('/content/ui/loading.json', { eager: true, import: 'default' }))[0];
const DRAFT_LINES = ['Opening the newsstands', 'Lighting the marquees on Broadway', 'Waking the night clerk', 'Sending the cabs out from Penn', 'Setting the late edition', 'Hosing down the Garment Center', 'Starting the coffee at the lunch counters', 'Changing shifts at the precinct'];

/** the same lines for the card between the title and the opening */
export const LOADING_LINES: readonly string[] = LOADING?.lines?.length ? LOADING.lines : DRAFT_LINES;

export interface TitleChoice { kind: 'continue' | 'new' | 'load' | 'settings' | 'credits' }

/** "char.delroy_tate" → "Delroy" (tips' speaker label). */
const speakerOf = (id: string) => { const w = id.replace(/^char\./, '').split('_')[0]; return w.charAt(0).toUpperCase() + w.slice(1); };

export class TitleScreen {
  readonly root = document.createElement('div');
  private menu = document.createElement('div');
  private leader = document.createElement('div');
  private nav: MenuNav;
  open = true;
  private ready = false;
  /** the menu is up (the loading picture has gone) */
  get up() { return this.ready; }

  private skyline: LoadingSkyline | null = null;
  private lineTimer = 0;
  constructor(private input: Input, private onChoice: (c: TitleChoice) => void, heroes: { id?: string; x: number; z: number; height?: number }[] = []) {
    this.nav = new MenuNav(input);
    this.root.className = 't74-screen t74-letterbox t74-grain';
    this.root.innerHTML = `<div class="t74-vignette"></div>
      <div class="ln-title-pic" style="background-image:url(${import.meta.env.BASE_URL}ui/line/title.webp)"></div>
      <div class="t74-logo"><img class="wordmark" src="${import.meta.env.BASE_URL}ui/wordmark.svg" alt="Tenderloin ’74"><h1 class="ln-name" aria-hidden="true">Tenderloin <b>’74</b></h1>
      <div class="t74-tagline">Manhattan · Summer 1974</div></div>`;
    this.menu.className = 't74-menu'; this.menu.style.visibility = 'hidden';
    this.leader.className = 't74-leader';
    this.leader.innerHTML = '<span class="ld-line">Loading the city</span><b class="a-num">0%</b><div class="bar"><i></i></div>';
    // the loading picture: Manhattan from the river at dusk, a cab on the riverfront as the progress bar
    this.skyline = new LoadingSkyline(import.meta.env.BASE_URL, heroes);
    this.root.prepend(this.skyline.canvas); this.skyline.start();
    let li = 0; const line = this.leader.querySelector('.ld-line') as HTMLElement;
    const nextLine = () => { if (this.ready) return; line.classList.remove('in'); void line.offsetWidth; const L = LOADING?.lines?.length ? LOADING.lines : DRAFT_LINES; line.textContent = `${L[li++ % L.length]}…`; line.classList.add('in'); this.lineTimer = window.setTimeout(nextLine, 2600); };
    this.lineTimer = window.setTimeout(nextLine, 900);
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
      // the week's paper and the city's advice, alternating; tips from leads you may not have met yet stay out (afterMet)
      const tips = (LOADING?.tips ?? []).filter((t) => !t.afterMet).sort(() => Math.random() - 0.5).slice(0, 6);
      const paper: [string, string | undefined, string | null][] = [[p.headline, p.subhead, null], ...p.items.map((t): [string, undefined, null] => [t, undefined, null])];
      const lines: [string, string | undefined, string | null][] = [];
      for (let k = 0; k < Math.max(paper.length, tips.length); k++) { if (paper[k]) lines.push(paper[k]); if (tips[k]) lines.push([tips[k].text, undefined, speakerOf(tips[k].who)]); }
      const mastLine = `${mast} · ${d}`;
      this.brief.innerHTML = `<span class="mast">${escapeHtml(mastLine)}</span><div class="story"><b></b><p></p></div>${prices ? `<span class="prices">${escapeHtml(prices)}</span>` : ''}`;
      let i = 0;
      const show = () => {
        if (this.ready) return;
        const [h, sub, who] = lines[i % lines.length], st = this.brief.querySelector('.story') as HTMLElement;
        (this.brief.querySelector('.mast') as HTMLElement).textContent = who ? `${who} says` : mastLine; this.brief.classList.toggle('tip', !!who);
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
    this.skyline?.progress(p);
  }

  setReady(continueLabel: string | null) {
    if (this.ready) return;
    this.ready = true;
    this.leader.style.display = 'none'; this.brief.style.display = 'none'; clearTimeout(this.briefTimer); clearTimeout(this.lineTimer);
    // the picture gives way to the live city behind the menu
    const sk = this.skyline; if (sk) { sk.progress(1); sk.canvas.classList.add('out'); setTimeout(() => { sk.stop(); sk.canvas.remove(); }, 1400); this.skyline = null; }
    const st = this.input.promptStyle === 'touch' ? 'keyboard' : this.input.promptStyle;
    const opts: [TitleChoice['kind'], string, string | null][] = [
      ['continue', 'Continue', continueLabel], ['new', 'New game', null], ['load', 'Profiles & saves', null], ['settings', 'Settings', null], ['credits', 'Credits', null],
    ];
    this.menu.innerHTML = '';
    const items = opts.filter(([k]) => k !== 'continue' || continueLabel).map(([k, label, sub]) => {
      const b = document.createElement('button'); b.classList.toggle('long', label.length > 10);
      b.innerHTML = `${label}${sub ? `<span class="sub">${escapeHtml(sub)}</span>` : ''}`;
      this.menu.appendChild(b);
      return { el: b, activate: () => this.onChoice({ kind: k }) };
    });
    this.menu.style.visibility = '';
    this.nav.set(items); this.root.classList.add('up');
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
