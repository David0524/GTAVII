// Touch ergonomics of the REAL game's TouchLayout on an iPhone 17 Pro held in landscape (docs/briefs/TOUCH_CONTROLS.md).
// node tools/gameplay/touchErgo.cjs <engine checkout with dist/> <out dir>
// It forces each state through gameplay's own touchMode/armed/contextAction, then measures every control and HUD
// element's rect: counts per state, sizes, safe-area clearance, overlaps, and thumb reach from a grip model.
// Writes <out>/touch_ergo.json and one SVG per state.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const W = process.argv[2], OUT = process.argv[3];
// iPhone 17 Pro: 6.3", 2622x1206 px at 460 ppi, @3x -> 874x402 pt. Landscape safe areas: 62 pt each side (Dynamic Island side), 21 pt bottom.
const VW = 874, VH = 402, SAFE = { l: 62, r: 62, t: 0, b: 21 }, MM = 25.4 / (460 / 3); // mm per pt
// Grip model (two-handed landscape): the thumb's base joint sits just past the screen's short edge, a third of the way up.
// Comfortable sweep <= 50 mm from it, a stretch <= 65 mm, beyond that a grip shift (thumb-zone studies, adult thumbs).
const PIVOT_IN_MM = 6, PIVOT_UP_MM = 22, COMFORT_MM = 50, STRETCH_MM = 65;
(async () => {
  const srv = spawn('npx', ['vite', 'preview', '--port', '4182', '--strictPort'], { cwd: W, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 8000));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  await p.goto('http://localhost:4182/?title=0', { timeout: 120000 });
  await p.addStyleTag({ content: `:root{--safe-l:${SAFE.l}px!important;--safe-r:${SAFE.r}px!important;--safe-t:${SAFE.t}px!important;--safe-b:${SAFE.b}px!important} .tc-btn,.tc-btn *{transition:none!important;animation:none!important}` });
  const ok = await p.waitForFunction(() => !!(window.__T74?.gameplay?.g && window.__T74?.ui?.touch), null, { timeout: 480000, polling: 2000 }).then(() => true).catch(() => false);
  if (!ok) { console.log('no touch layout / gameplay'); await b.close(); srv.kill(); return; }
  const cases = [
    { name: 'foot', mode: 'foot', armed: false, ctx: null },
    { name: 'foot_armed_ctx', mode: 'foot', armed: true, ctx: { kind: 'talk', label: 'Say hello', alt: { kind: 'antagonize', label: 'Mouth off' } } },
    { name: 'combat', mode: 'combat', armed: true, ctx: null },
    { name: 'combat_ctx', mode: 'combat', armed: true, ctx: { kind: 'pickup', label: 'Pick up' } },
    { name: 'drive', mode: 'drive', armed: false, ctx: null },
    { name: 'drive_armed', mode: 'drive', armed: true, ctx: null },
  ];
  const all = [...cases.map((c) => ({ ...c, fixed: false })), ...cases.map((c) => ({ ...c, name: c.name + '+fix', fixed: true }))];
  const res = [];
  for (const c of all) {
    const r = await p.evaluate(async (c) => {
      const T = window.__T74, g = T.gameplay.g, L = T.ui.touch;
      g.touchMode = () => c.mode; g.armed = () => c.armed; g.contextAction = () => c.ctx;
      // FIXED=1: the UI fix (TouchLayout.ts:61 captures host.touch once, before gameplay exists): read it live
      if (c.fixed) for (const d of L.defs) { if (d.id === 'weapon' || d.id === 'driveby') d.when = () => !!L.host.touch?.armed(); if (d.id === 'ctx') d.when = () => L.mode === 'drive' || !!L.host.touch?.context(); }
      L.ctxT = 0;
      L.update(0.3); L.update(0.3);
      await new Promise((r) => setTimeout(r, 1200));
      const rect = (el) => { const q = el.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height }; };
      const vis = (el) => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && el.getBoundingClientRect().width > 0; };
      const controls = [...L.root.querySelectorAll('.tc-btn')].filter((e) => !e.classList.contains('off') && vis(e)).map((e) => ({ id: e.dataset.id, ...rect(e) }));
      const fsb = document.querySelector('.t74-fs'); if (fsb && vis(fsb)) controls.push({ id: 'fullscreen', ...rect(fsb) });
      // HUD: everything the UI draws outside the touch layer that has a box (cash and clock fade in when idle: counted, they will appear)
      const hud = [...document.querySelectorAll('[class*="u-"], .t74-clock, canvas.minimap, [class*="minimap"], [class*="radar"]')]
        .filter((e) => !L.root.contains(e) && vis(e) && !e.closest('.tc') && e.getBoundingClientRect().width < 600)
        .map((e) => ({ id: (e.className.baseVal ?? e.className).toString().split(' ')[0], ...rect(e), opacity: +getComputedStyle(e).opacity }))
        .filter((h) => h.w > 4 && h.h > 4);
      const rv = document.querySelector('.t74-reveal'); const reveal = rv ? { ...rect(rv), shown: rv.classList.contains('show') } : null;
      return { controls, hud, reveal };
    }, c);
    res.push({ ...c, ...r });
  }
  // analysis
  const pivotR = { x: VW + PIVOT_IN_MM / MM, y: VH - PIVOT_UP_MM / MM }, pivotL = { x: -PIVOT_IN_MM / MM, y: VH - PIVOT_UP_MM / MM };
  const inter = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  // HUD containers often hold their children: keep only leaf-ish boxes (drop a box that fully contains another HUD box)
  const report = res.map((s) => {
    const hud = s.hud.filter((h, i) => !s.hud.some((o, j) => j !== i && o.x >= h.x - 0.5 && o.y >= h.y - 0.5 && o.x + o.w <= h.x + h.w + 0.5 && o.y + o.h <= h.y + h.h + 0.5 && (o.w * o.h) < (h.w * h.h)));
    const ctrls = s.controls.map((c) => {
      const cx = c.x + c.w / 2, cy = c.y + c.h / 2, pv = c.id === 'steerL' || c.id === 'steerR' ? pivotL : pivotR;
      const dmm = Math.hypot(cx - pv.x, cy - pv.y) * MM;
      return { id: c.id, w: Math.round(c.w), h: Math.round(c.h), sizeMm: +(Math.min(c.w, c.h) * MM).toFixed(1), reachMm: +dmm.toFixed(1), zone: dmm <= COMFORT_MM ? 'comfort' : dmm <= STRETCH_MM ? 'stretch' : 'grip-shift',
        safe: c.x >= SAFE.l - 0.5 && c.x + c.w <= VW - SAFE.r + 0.5 && c.y >= SAFE.t - 0.5 && c.y + c.h <= VH - SAFE.b + 0.5, under48: Math.min(c.w, c.h) < 48 };
    });
    const overlaps = [];
    for (let i = 0; i < s.controls.length; i++) for (let j = i + 1; j < s.controls.length; j++) { const a = inter(s.controls[i], s.controls[j]); if (a > 1) overlaps.push({ a: s.controls[i].id, b: s.controls[j].id, px2: Math.round(a) }); }
    const hudHits = [];
    for (const c of s.controls) for (const h of hud) { const a = inter(c, h); if (a > 1) hudHits.push({ control: c.id, hud: h.id, px2: Math.round(a), hudOpacity: h.opacity }); }
    // gaps between neighbouring control edges (mis-taps): closest pair distance, edge to edge
    const gaps = [];
    for (let i = 0; i < s.controls.length; i++) for (let j = i + 1; j < s.controls.length; j++) {
      const a = s.controls[i], b2 = s.controls[j];
      const dx = Math.max(0, Math.max(a.x, b2.x) - Math.min(a.x + a.w, b2.x + b2.w)), dy = Math.max(0, Math.max(a.y, b2.y) - Math.min(a.y + a.h, b2.y + b2.h));
      gaps.push({ a: a.id, b: b2.id, gapPt: +Math.hypot(dx, dy).toFixed(1) });
    }
    gaps.sort((x, y) => x.gapPt - y.gapPt);
    // the brief counts the stick and the look area as elements too
    const visible = s.controls.length + 2;
    return { state: s.name, reveal: s.reveal, visibleElements: visible, overBudget: visible > 6, controls: ctrls, overlaps, hudHits, tightestGaps: gaps.slice(0, 3), hud };
  });
  // stability: the same id must sit in the same place in every state it appears in; primary/ctx slots shared
  const pos = {}; for (const s of res) for (const c of s.controls) (pos[c.id] ??= new Set()).add(`${Math.round(c.x)},${Math.round(c.y)}`);
  const unstable = Object.entries(pos).filter(([, v]) => v.size > 1).map(([k, v]) => ({ id: k, positions: [...v] }));
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(`${OUT}/touch_ergo.json`, JSON.stringify({ device: { name: 'iPhone 17 Pro, landscape', pt: [VW, VH], safe: SAFE, mmPerPt: +MM.toFixed(4) }, grip: { PIVOT_IN_MM, PIVOT_UP_MM, COMFORT_MM, STRETCH_MM }, states: report, unstable }, null, 1));
  // SVGs
  for (const s of report) {
    const raw = res.find((x) => x.name === s.state);
    const arc = (pv, r, col) => `<circle cx="${pv.x}" cy="${pv.y}" r="${r / MM}" fill="${col}" stroke="none"/>`;
    const svg = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" width="${VW * 1.5}" height="${VH * 1.5}" font-family="system-ui" font-size="10">`,
      `<rect width="${VW}" height="${VH}" rx="40" fill="#1d1f24"/>`, `<clipPath id="s"><rect width="${VW}" height="${VH}" rx="40"/></clipPath><g clip-path="url(#s)">`,
      arc(pivotR, STRETCH_MM, '#3a3f2a'), arc(pivotR, COMFORT_MM, '#3f5a32'), arc(pivotL, STRETCH_MM, '#3a3f2a'), arc(pivotL, COMFORT_MM, '#3f5a32'),
      `<rect x="${SAFE.l}" y="${SAFE.t}" width="${VW - SAFE.l - SAFE.r}" height="${VH - SAFE.t - SAFE.b}" fill="none" stroke="#888" stroke-dasharray="4 4"/>`,
      `<rect x="2" y="${VH / 2 - 60}" width="18" height="120" rx="9" fill="#000"/>`,
      ...s.hud.map((h) => `<rect x="${h.x}" y="${h.y}" width="${h.w}" height="${h.h}" fill="#4a6fa5" fill-opacity="0.35" stroke="#7aa0d8"/><text x="${h.x + 2}" y="${h.y + 10}" fill="#bcd">${h.id}</text>`),
      ...raw.controls.map((c) => { const m = s.controls.find((x) => x.id === c.id); const col = m.zone === 'comfort' ? '#e8e2d0' : m.zone === 'stretch' ? '#f0b84a' : '#e0553a'; return `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="${Math.min(c.w, c.h) / 2 > 20 && c.id !== 'gas' && c.id !== 'brake' ? Math.min(c.w, c.h) / 2 : 8}" fill="none" stroke="${col}" stroke-width="2"/><text x="${c.x + c.w / 2}" y="${c.y + c.h / 2 + 3}" fill="${col}" text-anchor="middle">${c.id}</text>`; }),
      `</g><text x="${SAFE.l + 6}" y="${VH - SAFE.b - 6}" fill="#aaa">${s.state}: ${s.visibleElements} elements (incl. stick + look) · green = comfortable thumb sweep (≤${COMFORT_MM} mm), olive = stretch (≤${STRETCH_MM} mm)</text></svg>`].join('\n');
    fs.writeFileSync(`${OUT}/touch_${s.state}.svg`, svg);
  }
  for (const s of report) console.log(s.state, s.visibleElements, 'elements |', s.controls.map((c) => `${c.id}:${c.w}pt ${c.reachMm}mm ${c.zone}${c.safe ? '' : ' UNSAFE'}`).join(' '), '| overlaps', JSON.stringify(s.overlaps), '| hud', JSON.stringify(s.hudHits), '| gaps', JSON.stringify(s.tightestGaps));
  console.log('unstable', JSON.stringify(unstable));
  await b.close(); srv.kill();
})().catch((e) => { console.error('failed', e); process.exit(1); });
