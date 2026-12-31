/**
 * The map tab of the pause hub: the folding map, a printed legend that doubles as the filter list,
 * a dark info panel for the selected place, and waypoint actions. Fully usable by touch alone.
 */
import { AerialMap } from '../map/AerialMap';
import { icon, type IconName } from '../icons';
import { FoldingMap, type FoldingMapSelection } from '../map/FoldingMap';
import type { MapModel } from '../map/MapModel';
import { CATEGORIES, FILTER_GROUPS, type Place, type RevealVia } from '../map/places';
import { pictogramURL } from '../map/pictograms';
import type { UiHost } from '../host/types';
import type { NavItem } from '../MenuNav';
import { esc, gameTime } from '../util';
import { windowLabel, openNow, clock12, toHHMM } from './TimeScreens';

const VIA: Record<RevealVia, string> = {
  sight: 'You walked past it', enter: 'You went inside', tip: 'Somebody told you', overheard: 'You overheard it', news: 'An ad in the paper',
  call: 'A phone call', card: 'From a business card', mission: 'The job took you there', start: 'You live here',
};
const GROUP_ICON: Record<string, Place['cat']> = { story: 'mission', yours: 'home', eat: 'food', shop: 'shop', travel: 'subway', services: 'service', work: 'job', trouble: 'callbox' };

export class MapScreen {
  readonly el = document.createElement('div');
  readonly map: FoldingMap;
  private side = document.createElement('div');
  private card = document.createElement('div');
  private btns = document.createElement('div');
  onToast?: (t: string) => void;
  /** Called with nav items whenever the focusable set changes (the hub owns MenuNav). */
  private credit = document.createElement('div');
  onNav?: (items: NavItem[]) => void;
  /** Phone: the legend is a pull-out drawer (GTA VI keeps its map legend out of the way); closed by default. */
  private drawer = false;
  /** What the waypoint was set on, for the panel and the Remove button. */
  private wpName = '';
  private get compact() { return innerHeight <= 480 || document.body.classList.contains('touch'); }

  constructor(private host: UiHost, private model: MapModel, heroes: { name: string; x: number; z: number }[]) {
    this.el.className = 't74-mapscreen';
    this.map = new AerialMap(model, host.streets, heroes); (this.map as AerialMap).baseUrl = host.baseUrl;
    this.side.className = 't74-mapside';
    this.card.className = 't74-card'; this.card.style.display = 'none';
    this.btns.className = 't74-mapbtns';
    // ODbL: the map is drawn from OpenStreetMap data, so it carries the credit (an imprint line, like a printed guide's)
    this.credit.className = 't74-mapcredit';
    this.credit.innerHTML = 'Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, ODbL · NYC Open Data · U.S. Census Bureau';
    // DESIGN_A: one slim panel holds the selected place, the legend (filters), the tools and the data credit
    const up = document.createElement('div'); up.className = 't74-uptown'; up.innerHTML = '<svg viewBox="0 0 12 16" aria-hidden="true"><path d="M6 1 11 8H7.4V15H4.6V8H1z"/></svg>Uptown'; // which way the street numbers climb
    this.el.append(this.map.canvas, up, this.side);
    addEventListener('resize', () => { if (this.el.offsetParent) { this.measureOccluders(); this.map.draw(true); } });
    this.map.onSelect = (s) => this.select(s);
  }

  open() {
    const p = this.host.player();
    this.map.player = { x: p.x, z: p.z, yaw: p.heading ?? p.yaw, lead: p.lead };
    const leads = this.host.party();
    for (const pl of this.model.discovery.known()) if (pl.cat === 'home' && pl.lead) this.map.ownerNotes[pl.id] = `${leads.find((l) => l.id === pl.lead)?.short ?? ''}'s place`;
    { const mine = new Set(this.host.businesses().filter((b) => b.owner).map((b) => b.id)); this.map.owned = new Set(this.model.places.filter((p) => p.stands && mine.has(p.stands)).map((p) => p.id)); }
    this.map.missions = this.host.missionMarkers?.() ?? [];
    // open on the sheet filling the view (the region is a pull-back away), never further out than that
    const fill = (this.map as AerialMap).sheetZoom?.() ?? 0.42;
    this.map.centerOn(p.x, p.z, Math.max(this.map.zoom, fill, 0.42));
    this.card.style.display = 'none';
    this.renderSide();
    this.measureOccluders();
    this.map.draw(true);
    // the hub lays the tab out after open(): measured now the canvas can be 0×0 (sheetZoom falls back to 800×600 and the
    // sheet floats in a void). Once it has its real size, open on the sheet filling the view, as GTA's map always does.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!this.el.offsetParent) return;
      const f = (this.map as AerialMap).sheetZoom?.() ?? 0.42;
      this.map.centerOn(p.x, p.z, Math.max(f, 0.42)); this.measureOccluders(); this.map.draw(true);
    }));
  }

  /** Screen areas the map's own UI covers (measured on open and resize, never per frame). */
  measureOccluders() {
    const c = this.map.canvas.getBoundingClientRect();
    this.map.occluders = [this.side, this.btns, this.card, this.credit, ...document.querySelectorAll<HTMLElement>('html.line .u-hub :is(.hub-title b, .hub-title small, .hub-right, .t74-uptown)')].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return [r.left - c.left - 4, r.top - c.top - 4, r.right - c.left + 4, r.bottom - c.top + 4] as [number, number, number, number]; });
  }

  private renderSide() {
    const known = this.model.discovery.known();
    const c = this.model.discovery.counts;
    const items: NavItem[] = [];
    this.side.innerHTML = '';
    this.side.appendChild(this.card);
    const compact = this.compact, shut = compact && !this.drawer;
    this.side.classList.toggle('ms-compact', compact); this.side.classList.toggle('ms-shut', shut); this.side.classList.remove('ms-carded');
    if (compact) {
      const t = document.createElement('button'); t.className = 'ms-pull';
      t.innerHTML = `<b>Legend</b><span>${c.known} known${c.fresh ? ` · <em>${c.fresh} new</em>` : ''}</span><i>${this.drawer ? '‹' : '›'}</i>`;
      t.setAttribute('aria-expanded', String(this.drawer));
      this.side.appendChild(t); items.push({ el: t, activate: () => { this.drawer = !this.drawer; this.renderSide(); this.measureOccluders(); this.map.draw(true); } });
    } else this.side.insertAdjacentHTML('beforeend', `<header class="ms-head"><b>Legend</b><span>${c.known} known${c.fresh ? ` · <em>${c.fresh} new</em>` : ''}</span></header>`);
    if (!shut) for (const f of FILTER_GROUPS) {
      const n = known.filter((p) => CATEGORIES[p.cat].group === f.id).length;
      const b = document.createElement('button');
      b.className = `t74-filter${this.model.filters.has(f.id) ? '' : ' off'}`;
      b.innerHTML = `${icon(GROUP_ICON[f.id] as IconName, 18)}<span class="l">${f.label}</span><span class="n">${n}</span>`;
      b.title = f.label; b.setAttribute('aria-label', `${f.label}: ${n}`);
      b.setAttribute('aria-pressed', String(this.model.filters.has(f.id)));
      const act = () => { this.model.toggleFilter(f.id); this.renderSide(); };
      this.side.appendChild(b); items.push({ el: b, activate: act });
    }
    if (!shut) this.side.insertAdjacentHTML('beforeend', `<div class="ms-fog"><i></i>Not yet explored</div>`);
    // the waypoint, said plainly: where it is, and the one way to clear it (GTA: select it again, or Remove waypoint)
    this.side.insertAdjacentHTML('beforeend', this.model.waypoint
      ? `<div class="ms-wp on"><i></i><span><b>Waypoint</b>${esc(this.wpName || this.nearestCorner(this.model.waypoint.x, this.model.waypoint.z))}</span></div>`
      : `<div class="ms-wp"><span>${this.host.input.promptStyle === 'touch' ? 'Tap' : 'Select'} a place to set a waypoint</span></div>`);
    this.btns.innerHTML = ''; this.side.appendChild(this.btns);
    const mk = (ic: IconName, label: string, fn: () => void) => { const b = document.createElement('button'); b.innerHTML = `${icon(ic, 16)}<span>${label}</span>`; this.btns.appendChild(b); items.push({ el: b, activate: fn }); return b; };
    mk('objective', 'Me', () => { const p = this.host.player(); this.map.centerOn(p.x, p.z, 0.6); });
    if (this.model.waypoint) mk('close', 'Remove waypoint', () => { this.setWaypoint(null); }).classList.add('ms-rm');
    if (!shut) this.side.appendChild(this.credit);
    this.onNav?.(items);
  }

  private setWaypoint(at: { x: number; z: number } | null, name = '') {
    const p = this.host.player(); this.wpName = at ? name : '';
    this.model.setWaypoint(at, { x: p.x, z: p.z, inVehicle: p.inVehicle });
    this.host.act({ kind: 'waypoint', at });
    if (at && !this.model.route) this.onToast?.('No way through from here.');
    this.card.style.display = 'none';
    this.renderSide(); this.measureOccluders(); this.map.draw(true);
  }

  private select(s: FoldingMapSelection) {
    const c = this.card; c.style.display = ''; this.side.classList.add('ms-carded');
    const acts: [string, () => void][] = [];
    const here = (x: number, z: number) => !!this.model.waypoint && Math.hypot(this.model.waypoint.x - x, this.model.waypoint.z - z) < 18;
    const wp = (x: number, z: number, name: string) => acts.push(here(x, z) ? ['Remove waypoint', () => this.setWaypoint(null)] : ['Set waypoint', () => this.setWaypoint({ x, z }, name)]);
    if (s.mission) {
      const ms = s.mission;
      c.innerHTML = `<div class="cat"><img alt="" src="${pictogramURL('mission', 18, 'print')}">Story</div><h3>${esc(ms.title)}</h3>
        ${ms.window ? `<div class="u-window">${esc(windowLabel(ms.window[0], ms.window[1]))}</div>` : ''}
        ${ms.window && !openNow(this.host.clock().minutes, ms.window) ? `<div style="margin-top:6px">It's ${esc(clock12(toHHMM(this.host.clock().minutes), true))} now. Go there and you can wait for it, or sleep in your own bed until then.</div>` : ''}
        ${ms.blurb ? `<div style="margin-top:6px">${esc(ms.blurb)}</div>` : ''}<div class="acts"></div>`;
      wp(ms.x, ms.z, ms.title);
    } else if (s.place) {
      const p = s.place, e = this.model.discovery.entry(p.id);
      c.innerHTML = `<div class="cat"><img alt="" src="${pictogramURL(p.cat, 18, 'print')}">${esc(CATEGORIES[p.cat].label)}</div>
        <h3>${esc(p.name)}</h3><div class="addr">${esc(p.address)}${p.hours ? ` · ${esc(p.hours)}` : ''}</div>
        ${p.blurb ? `<div style="margin-top:6px">${esc(p.blurb)}${p.front ? ' · seen from the street' : ''}</div>` : ''}
        ${e ? `<div class="found">${VIA[e.via]}${e.via === 'start' || !e.at ? '' : ` · ${gameTime(e.at)}`}.</div>` : ''}
        <div class="acts"></div>`;
      wp(p.x, p.z, p.name);
    } else if (s.at) {
      const at = s.at;
      const n = this.nearestCorner(at.x, at.z);
      c.innerHTML = `<div class="cat">A spot on the map</div><h3>${esc(n)}</h3><div class="acts"></div>`;
      wp(at.x, at.z, n);
      acts.push(['Circle it', () => { this.model.annotations.push({ x: at.x, z: at.z, mark: 'circle' }); this.model.version++; this.closeCard(); }]);
    }
    if (this.model.annotations.length) acts.push(['Rub out my marks', () => { this.model.annotations = []; this.model.version++; this.closeCard(); }]);
    acts.push(['Close', () => { c.style.display = 'none'; this.renderSide(); }]);
    const box = c.querySelector('.acts')!;
    requestAnimationFrame(() => { this.measureOccluders(); this.map.draw(true); });
    const items: NavItem[] = acts.map(([l, fn]) => { const b = document.createElement('button'); b.textContent = l; box.appendChild(b); return { el: b, activate: fn }; });
    this.onNav?.(items);
  }

  private nearestCorner(x: number, z: number) {
    const near = (re: RegExp) => { let best = Infinity, n = ''; for (const s of this.host.streets) if (re.test(s.n)) for (let k = 0; k < s.p.length; k += 2) { const d = Math.hypot(s.p[k] - x, s.p[k + 1] - z); if (d < best) { best = d; n = s.n; } } return n; };
    const st = near(/Street$/).replace(/^West /, 'W. ').replace(/^East /, 'E. '), av = near(/Avenue$|^Broadway$/).replace('Avenue', 'Ave.');
    return `Near ${av} & ${st}`;
  }

  update(dt: number) { this.map.update(dt, this.host.input); }
  get cardOpen() { return this.card.style.display !== 'none'; }
  closeCard() { this.card.style.display = 'none'; this.renderSide(); this.measureOccluders(); this.map.draw(true); }
}
