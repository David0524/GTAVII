/**
 * Subtitles must never sit under or over the minimap, prompts, touch buttons or any other HUD element: puts up a long and
 * a short line in each HUD state at each window size and measures the drawn text's boxes against every visible element's (the police radio line too).
 *   npx tsx tools/ui/subAudit.ts [--port 5236] [--out shots/ui/subaudit] [--set '{"touchLeftHanded":true}']
 * --set: player settings to apply first. Exits 1 on any overlap.
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(arg('out', 'shots/ui/subaudit')); fs.mkdirSync(OUT, { recursive: true });
// [name, w, h, touch, side inset, bottom inset]
const SIZES: [string, number, number, boolean, number, number][] = [
  ['iphone_se', 667, 375, true, 0, 0], ['iphone_13mini', 812, 375, true, 50, 21], ['iphone_13', 844, 390, true, 47, 21], ['iphone_promax', 932, 430, true, 59, 21], ['iphone_16promax', 956, 440, true, 62, 21],
  ['win_640', 640, 480, false, 0, 0], ['win_844', 844, 390, false, 0, 0], ['win_1024', 1024, 576, false, 0, 0], ['win_1280', 1280, 720, false, 0, 0], ['win_1920', 1920, 1080, false, 0, 0],
];
const STATES: [string, string][] = [['foot', 'screen=hud'], ['prompt', 'screen=hud&ctx=greet'], ['wanted', 'screen=hud&heat=pursuit&discover=some&waypoint=0'], ['fight', 'screen=hud&touchmode=combat&combat=1'], ['drive', 'screen=hud&touchmode=drive'], ['photo', 'screen=hud&photo=1']];
const LINES = ["Walk with me. I'll tell you what I know about your brother's ship, and you'll tell me who you've been talking to down on Thirty-First.", 'Walk with me.'];
const PROBE = `(() => {
  const sub = document.querySelector('.u-hud .t74-sub'); const rg = document.createRange(); rg.selectNodeContents(sub);
  const T = [...rg.getClientRects()].filter((r) => r.width > 1); const out = []; const radio = document.querySelector('.u-hud .u-radio');
  const rq = document.createRange(); rq.selectNodeContents(radio.querySelector('.line') ?? radio); const RT = [...rq.getClientRects()].filter((r) => r.width > 1);
  const seen = (e) => { let o = 1; for (let n = e; n && n !== document.documentElement; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden') return 0; o *= +c.opacity; } return o; };
  const els = document.querySelectorAll('.t74-minimap, .u-hud > *, .u-hud .u-prompts > *, .tc .tc-btn, .tc-stick, .tc > *, .u-ctx, .u-teach');
  for (const e of els) { if (e === sub || e.contains(sub) || sub.contains(e)) continue; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue; if (r.width > innerWidth * 0.8 && r.height > innerHeight * 0.8) continue; if (seen(e) < 0.05) continue;
    const c = getComputedStyle(e); const boxy = e.matches('.t74-minimap, .tc-btn, .u-teach') || c.backgroundColor !== 'rgba(0, 0, 0, 0)' || c.backgroundImage !== 'none';
    let R = [r]; if (!boxy) { const q = document.createRange(); q.selectNodeContents(e); R = [...q.getClientRects()].filter((k) => k.width > 1 && k.height > 1); }
    if (e !== radio && !radio.contains(e) && !e.contains(radio) && seen(radio) > 0.05) for (const a of RT) for (const b of R) if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) { out.push('RADIO under ' + e.className); break; }
    let w = 0, h = 0; for (const a of T) for (const b of R) { const x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (x > 1 && y > 1 && x * y > w * h) { w = x; h = y; } }
    if (w) out.push((e.className.baseVal ?? e.className).toString().trim().replace(/\\s+/g, '.') + ' by ' + Math.round(w) + 'x' + Math.round(h)); }
  const L = Math.min(...T.map((r) => r.left)), X = Math.max(...T.map((r) => r.right)), B = Math.max(...T.map((r) => r.bottom)), Y = Math.min(...T.map((r) => r.top));
  if (L < 0 || X > innerWidth || B > innerHeight) out.push('off screen');
  return { hits: [...new Set(out)], box: [L, Y, X, B].map(Math.round), lines: new Set(T.map((r) => Math.round(r.top))).size, shown: seen(sub), mm: (() => { const m = document.querySelector('.t74-minimap').getBoundingClientRect(); return [m.left, m.top, m.right, m.bottom].map(Math.round); })() };
})()`;
let bad = 0;
await withServer(async (base) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [n, width, height, touch, side, bot] of SIZES) for (const [st, q] of STATES) {
    const ctx = await b.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    // the iPhone insets from the first layout on, as on the phone (headless reports none)
    if (side) await p.addInitScript(`addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = ':root{--safe-l:${side}px!important;--safe-r:${side}px!important;--safe-b:${bot}px!important}'; document.head.appendChild(s); })`);
    await p.goto(`${base}/uilab.html?${q}&bg=frame${touch ? '&touch=1' : ''}`); await p.waitForFunction('window.__UI', null, { timeout: 120000 }); await p.evaluate('window.__UI.ready');
    await p.evaluate('document.fonts.ready'); await p.waitForTimeout(900);
    if (process.argv.includes('--set')) { await p.evaluate(`Promise.all([import('/src/settings/Settings.ts'), import('/src/ui/settings/uiSettings.ts')]).then(([a, b]) => { for (const [k, v] of Object.entries(${arg('set', '{}')})) (k in a.settings.data ? a.settings : b.uiSettings).set(k, v); })`); await p.waitForTimeout(500); }
    for (const [i, line] of LINES.entries()) {
      await p.evaluate(`window.__UI.host.emit('subtitle', { speaker: 'Mayhew', text: ${JSON.stringify(line)}, channel: 'scene', seconds: 30 })`); await p.waitForTimeout(600);
      const r = await p.evaluate(PROBE) as { hits: string[]; box: number[]; lines: number; shown: number; mm: number[] };
      if (r.hits.length || r.shown < 0.5) bad++;
      console.log(`${r.hits.length ? 'HIT ' : r.shown < 0.5 ? 'NOSUB' : 'ok  '} ${n}_${st}_${i ? 'short' : 'long'} text ${r.box} lines ${r.lines} map ${r.mm} ${r.hits.join(' | ')}`);
      if (!i) await p.screenshot({ path: path.join(OUT, `${n}_${st}.png`) });
    }
    await ctx.close();
  }
  await b.close();
});
console.log(bad ? `${bad} FAILED` : 'all clear'); process.exit(bad ? 1 : 0);
