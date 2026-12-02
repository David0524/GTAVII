/**
 * The playtest tuning panel (`?gameplay=1&tune=1`): one sheet for the device session.
 *  - A small TUNE pill (top-left, inside the safe area) opens and closes it; touches on the panel never reach the game.
 *  - Live numbers at the top (1 Hz): time to spotted, evade rate, hit rate, locks, lock-to-hit, stops, pursuits, deaths.
 *  - One slider per knob in tuning.ts (thumb sized for a thumb), grouped; tap a value to reset that knob.
 *  - MARK drops a note in the log ("that felt unfair") so the numbers can be read against the moment.
 *  - SHARE sends the session JSON through the iOS share sheet (or copies / downloads where that isn't there).
 * Changed values persist on the device (localStorage, best effort) so the next session starts where you left off.
 */
import type { Gameplay } from '../index';
import { KNOBS, TUNE, TUNE_DEFAULTS, setTune, resetTune, changedTune, type TuneKey } from '../tuning';

const STORE = 'tl74.tune';
const CSS = `
.tune-pill{position:fixed;left:calc(env(safe-area-inset-left) + 8px);top:calc(env(safe-area-inset-top) + 8px);z-index:60;font:600 12px/1 system-ui;color:#f3e6c8;background:#2a2118e6;border:1px solid #f3e6c855;border-radius:14px;padding:8px 12px;touch-action:manipulation}
.tune-sheet{position:fixed;left:0;top:0;bottom:0;width:min(420px,100vw);z-index:59;display:none;flex-direction:column;background:#17120ef2;color:#f3e6c8;font:13px/1.35 system-ui;padding:calc(env(safe-area-inset-top) + 44px) 14px calc(env(safe-area-inset-bottom) + 10px) calc(env(safe-area-inset-left) + 14px);box-sizing:border-box;touch-action:pan-y}
.tune-sheet.open{display:flex}
.tune-body{overflow-y:auto;flex:1;-webkit-overflow-scrolling:touch}
.tune-stats{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;padding:8px;background:#ffffff0d;border-radius:8px;margin-bottom:10px;font-variant-numeric:tabular-nums}
.tune-stats b{color:#ffd28a;font-weight:600}
.tune-presets{display:flex;gap:6px}.tune-presets button{flex:1;padding:8px;border-radius:8px;border:1px solid #5a5040;background:#1d1a15;color:#e8dcc4;font:600 12px system-ui}.tune-presets button.on{background:#c9b48c;color:#14110c}
.tune-group{margin:12px 0 4px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;font-size:11px;color:#c9b48c}
.tune-row{padding:6px 0 8px;border-bottom:1px solid #ffffff12}
.tune-row .top{display:flex;justify-content:space-between;align-items:baseline}
.tune-row .val{font-variant-numeric:tabular-nums;color:#ffd28a;padding:4px 0 4px 12px}
.tune-row .val.changed{text-decoration:underline}
.tune-row .help{font-size:11px;color:#bfae90}
.tune-row input{width:100%;height:36px;margin:2px 0;accent-color:#e0a84c}
.tune-foot{display:flex;gap:8px;padding-top:8px}
.tune-foot button{flex:1;min-height:44px;font:600 13px system-ui;color:#f3e6c8;background:#3a2e22;border:1px solid #f3e6c844;border-radius:8px}
`;

export function mountTuningPanel(g: Gameplay, say: (text: string) => void = () => {}) {
  // restore last session's values
  try { const saved = JSON.parse(localStorage.getItem(STORE) ?? '{}') as Partial<Record<TuneKey, number>>; for (const [k, v] of Object.entries(saved)) if (k in TUNE_DEFAULTS && typeof v === 'number') setTune(k as TuneKey, v); } catch { /* private mode: fine */ }
  const persist = () => { try { localStorage.setItem(STORE, JSON.stringify(changedTune())); } catch { /* best effort */ } };

  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const pill = document.createElement('button'); pill.className = 'tune-pill'; pill.textContent = 'TUNE';
  const sheet = document.createElement('div'); sheet.className = 'tune-sheet';
  const stop = (e: Event) => e.stopPropagation();
  for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'wheel', 'keydown']) { sheet.addEventListener(ev, stop); pill.addEventListener(ev, stop); }

  const stats = document.createElement('div'); stats.className = 'tune-stats';
  const body = document.createElement('div'); body.className = 'tune-body';
  body.appendChild(stats);
  const rows = new Map<TuneKey, { input: HTMLInputElement; val: HTMLElement }>();
  const fmt = (key: TuneKey, v: number) => { const k = KNOBS.find((x) => x.key === key)!; return k.unit === '¢' ? `$${(v / 100).toFixed(2)}` : `${+v.toFixed(2)}${k.unit ?? ''}`; };
  const refreshRow = (key: TuneKey) => { const r = rows.get(key)!; r.input.value = String(TUNE[key]); r.val.textContent = fmt(key, TUNE[key]); r.val.classList.toggle('changed', TUNE[key] !== TUNE_DEFAULTS[key]); };
  let group = '';
  for (const k of KNOBS) {
    if (k.group !== group) { group = k.group; const h = document.createElement('div'); h.className = 'tune-group'; h.textContent = group; body.appendChild(h); }
    const row = document.createElement('div'); row.className = 'tune-row';
    const top = document.createElement('div'); top.className = 'top';
    const name = document.createElement('span'); name.textContent = k.label;
    const val = document.createElement('span'); val.className = 'val'; val.title = 'tap to reset';
    val.onclick = () => { setTune(k.key, TUNE_DEFAULTS[k.key]); g.session.tuned(k.key, TUNE[k.key]); refreshRow(k.key); persist(); };
    top.append(name, val);
    const input = document.createElement('input'); input.type = 'range'; input.min = String(k.min); input.max = String(k.max); input.step = String(k.step);
    input.oninput = () => { setTune(k.key, Number(input.value)); refreshRow(k.key); };
    input.onchange = () => { g.session.tuned(k.key, TUNE[k.key]); persist(); };
    const help = document.createElement('div'); help.className = 'help'; help.textContent = k.help;
    row.append(top, input, help); body.appendChild(row);
    rows.set(k.key, { input, val }); refreshRow(k.key);
  }

  // vehicles' handling presets and per-class scales (vehicles 0cf4fd8), when that module is in the build. A glob, so a
  // build without it (gameplay's own branch) still compiles; Vite dedupes it with the vehicles' own import.
  const vehMod = import.meta.glob('../../vehicles/handlingClasses.ts');
  const vehLoad = Object.values(vehMod)[0];
  if (vehLoad) void vehLoad().then((m) => mountHandling(body, m as HandlingModule, g, say)).catch(() => {});

  const foot = document.createElement('div'); foot.className = 'tune-foot';
  const b = (label: string, fn: () => void) => { const x = document.createElement('button'); x.textContent = label; x.onclick = fn; foot.appendChild(x); return x; };
  b('MARK', () => { const n = g.session.samples.filter((s) => s.kind === 'mark').length + 1; g.session.mark(`mark ${n}`); say(`Marked (${n}).`); });
  b('RESET', () => { resetTune(); for (const k of KNOBS) refreshRow(k.key); g.session.tuned('reset', 0); persist(); });
  b('SHARE', async () => {
    const json = JSON.stringify(g.session.export());
    const name = `tl74-session-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`;
    try {
      const file = new File([json], name, { type: 'application/json' });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Tenderloin playtest' }); return; }
    } catch { /* cancelled or unsupported: fall through */ }
    try { await navigator.clipboard.writeText(json); say('Session copied to the clipboard.'); return; } catch { /* no clipboard */ }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = name; a.click();
  });
  sheet.append(body, foot);
  document.body.append(sheet, pill);

  const drawStats = () => {
    const s = g.session.summary();
    const n = (v: number | null, d = '—') => (v === null ? d : String(v)), secs = (v: number | null) => (v === null ? '—' : `${v}s`);
    stats.innerHTML = [
      ['spotted', `${s.stealth.spotted} · med <b>${secs(s.stealth.medianSecsToSpotted)}</b>`], ['evaded', `${s.stealth.evaded} (${n(s.stealth.evadeRate)})`],
      ['hit rate', `<b>${n(s.aim.hitRate)}</b> of ${s.aim.shots}`], ['head share', n(s.aim.headShare)],
      ['locks', `${s.aim.locks} · to hit <b>${secs(s.aim.medianLockToHit)}</b>`], ['kills', String(s.aim.kills)],
      ['reports', String(s.police.reports)], ['stops', `${s.police.stops} · pursuits ${s.police.pursuits}`],
      ['lost them', String(s.police.lost)], ['wasted / busted', `${s.outcomes.wasted} / ${s.outcomes.arrested}`],
    ].map(([k, v]) => `<span>${k}</span><span>${v}</span>`).join('') + `<span>session</span><span>${s.minutes} min</span>`;
  };
  let timer: number | null = null;
  pill.onclick = () => {
    const open = !sheet.classList.contains('open'); sheet.classList.toggle('open', open);
    if (open) { drawStats(); timer = window.setInterval(drawStats, 1000); } else if (timer !== null) { clearInterval(timer); timer = null; }
  };
  return { open: () => { if (!sheet.classList.contains('open')) pill.click(); }, dispose: () => { if (timer !== null) clearInterval(timer); sheet.remove(); pill.remove(); style.remove(); } };
}

// ------------------------------------------------------------------ car handling (vehicles' module)
interface HandlingModule {
  setHandlingPreset(p: 'arcade' | 'authentic'): void; handlingPreset(): 'arcade' | 'authentic';
  setClassScale(c: string, s: Partial<{ grip: number; torque: number }>): void; classScales(): Readonly<Record<string, { grip: number; torque: number }>>;
}
const VEH_STORE = 'tl74.tune.vehicles';
const CLASS_LABEL: Record<string, string> = { landYacht: 'Land yachts', fleetSedan: 'Cabs and fleet sedans', policePackage: 'Police cars', compact: 'Compacts', van: 'Vans', heavy: 'Trucks and buses' };
/** Preset buttons and a grip and a torque slider per class; changes apply on the cars' next step. Persisted; logged to the session. */
export function mountHandling(body: HTMLElement, V: HandlingModule, g: Gameplay, say: (t: string) => void) {
  try {
    const saved = JSON.parse(localStorage.getItem(VEH_STORE) ?? 'null') as { preset?: 'arcade' | 'authentic'; scales?: Record<string, { grip: number; torque: number }> } | null;
    if (saved?.preset) V.setHandlingPreset(saved.preset);
    for (const [c, sc] of Object.entries(saved?.scales ?? {})) if (c in V.classScales()) V.setClassScale(c, sc);
  } catch { /* best effort */ }
  const persist = () => { try { localStorage.setItem(VEH_STORE, JSON.stringify({ preset: V.handlingPreset(), scales: V.classScales() })); } catch { /* best effort */ } };
  const h = document.createElement('div'); h.className = 'tune-group'; h.textContent = 'Car handling'; body.appendChild(h);
  const presets = document.createElement('div'); presets.className = 'tune-row tune-presets';
  const sliders: (() => void)[] = [];
  const preset = (p: 'arcade' | 'authentic', label: string) => {
    const x = document.createElement('button'); x.textContent = label; x.dataset.p = p;
    x.onclick = () => { V.setHandlingPreset(p); g.session.tuned(`veh.preset.${p}`, 1); persist(); paint(); sliders.forEach((f) => f()); say(`Handling: ${label}.`); };
    presets.appendChild(x); return x;
  };
  const bs = [preset('arcade', 'Arcade (GTA feel)'), preset('authentic', 'Authentic 1974')];
  const paint = () => bs.forEach((x) => x.classList.toggle('on', x.dataset.p === V.handlingPreset()));
  body.appendChild(presets); paint();
  for (const c of Object.keys(V.classScales())) {
    for (const k of ['grip', 'torque'] as const) {
      const row = document.createElement('div'); row.className = 'tune-row';
      const top = document.createElement('div'); top.className = 'top';
      const name = document.createElement('span'); name.textContent = `${CLASS_LABEL[c] ?? c}: ${k}`;
      const val = document.createElement('span'); val.className = 'val';
      const input = document.createElement('input'); input.type = 'range'; input.min = '0.6'; input.max = '1.6'; input.step = '0.02';
      const refresh = () => { const v = V.classScales()[c][k]; input.value = String(v); val.textContent = `×${v.toFixed(2)}`; };
      input.oninput = () => { V.setClassScale(c, { [k]: Number(input.value) }); refresh(); };
      input.onchange = () => { g.session.tuned(`veh.${c}.${k}`, Number(input.value)); persist(); };
      top.append(name, val); row.append(top, input); body.appendChild(row); refresh(); sliders.push(refresh);
    }
  }
}
