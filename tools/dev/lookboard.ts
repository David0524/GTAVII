/**
 * The look board (HDR audit): the same frozen frame under each look, on oversight's six views.
 *   OUT=<dir> TIER=low|ultra LOOKS=film,grade,hdr,hdr-neutral VIEWS=noon,... npx tsx tools/dev/lookboard.ts   (after a build)
 * 'grade' is the shipped look with only the colour grade off (?lookgrade=0).
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const PORT = Number(process.env.PORT ?? 4854), OUT = process.env.OUT!, TIER = process.env.TIER ?? 'low';
const LOOKS = (process.env.LOOKS ?? 'film,grade,hdr,hdr-neutral').split(',');
type V = { min: number; weather: string; cam?: number[]; interior?: string };
const VIEWS: Record<string, V> = {
  overcast: { min: 900, weather: 'overcast', cam: [35.2, 1.65, -37.6, -80, 4] },
  noon: { min: 720, weather: 'clear', cam: [35.2, 1.65, -37.6, -80, 4] },
  night: { min: 1310, weather: 'clear', cam: [35.2, 1.65, -37.6, -80, 0] },
  corwin: { min: 1310, weather: 'clear', cam: [-279.7, 2.42, -681.4, 127, -4], interior: 'interior.corwin_lobby' },
  arden: { min: 1310, weather: 'clear', interior: 'interior.arden_lobby' },
  skyday: { min: 750, weather: 'clear', cam: [35, 60, -60, -80, 14] },
  skynight: { min: 1380, weather: 'clear', cam: [35, 60, -60, -80, 14] },
  subway: { min: 900, weather: 'clear', cam: [42.3, -1.0, -43.6, 90, 14] },
};
const names = (process.env.VIEWS ?? Object.keys(VIEWS).join(',')).split(',');
fs.mkdirSync(OUT, { recursive: true });
const server = spawn('python3', ['-m', 'http.server', String(PORT), '-d', process.env.DIST ?? 'dist'], { // vite preview locks dist to one at a time
  stdio: 'ignore', detached: true });
for (let k = 0; k < 900; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* starting */ } await new Promise((r) => setTimeout(r, 500)); }
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.goto(`http://localhost:${PORT}/?quality=${TIER}&webgl=1&seed=1974&time=12:00&weather=clear&cam=35.2,1.65,-37.6,-80&camfree=1&hud=0&autoq=0&adaptive=0`);
  await p.waitForFunction('window.__T74 && window.__T74.whenIdle && window.__T74.interiors', null, { timeout: 900_000, polling: 1000 });
  await p.addStyleTag({ content: 'body > *:not(#app) { visibility: hidden !important; }' });
  for (const n of names) {
    const v = VIEWS[n];
    await p.evaluate(`(() => { const T = window.__T74; T.freeze(false); T.setLook('film'); T.worldClock.minutes = ${v.min}; T.worldClock.weather = '${v.weather}'; })()`);
    let cam = v.cam;
    if (v.interior) {
      if (cam) await p.evaluate(`window.__T74.setCamera(${cam.join(',')})`);
      await Promise.race([p.evaluate(`window.__T74.interiors.ensure('${v.interior}').then(() => 1)`), p.waitForTimeout(180_000)]);
      if (!cam) { // the bar and its register from behind the customers, eye height
        const m = await p.evaluate(`(() => { const m = window.__T74.interiors.markers('${v.interior}'); const s = m.find((q) => q.type === 'shop'), d = m.find((q) => q.type === 'register'); return s && d ? [s.x, s.y, s.z, d.x, d.y, d.z] : JSON.stringify(m).slice(0, 600); })()`) as number[];
        if (!Array.isArray(m)) { console.log(n, 'markers', m); continue; }
        const [sx, sy, sz, dx, , dz] = m;
        cam = [sx + (sx - dx) * 1.2, sy + 1.6, sz + (sz - dz) * 1.2, Math.atan2(sx - dx, sz - dz) * 180 / Math.PI, -4];
      }
    }
    await p.evaluate(`window.__T74.setCamera(${cam!.join(',')})`);
    await Promise.race([p.evaluate('window.__T74.whenIdle()'), p.waitForTimeout(240_000)]);
    await p.waitForTimeout(TIER === 'low' ? 15_000 : 60_000);
    await p.evaluate(`(() => { const T = window.__T74; T.freeze(true); T.postfx.setFilm({ grain: 1 }); })()`); // film keeps its grain
    for (const l of LOOKS) {
      await p.evaluate(`(async () => { const T = window.__T74; T.setLook('${l === 'grade' ? 'film' : l}'); ${l === 'grade' ? 'T.postfx.setBase({ grade: 0, bloom: 0.38, vignette: 0.12, halation: 0.55, grain: 0.035 }, 4);' : ''} for (let i = 0; i < 6; i++) await new Promise((r) => requestAnimationFrame(r)); })()`);
      await p.screenshot({ path: `${OUT}/${TIER}_${n}_${l}.png`, timeout: 300_000 });
    }
    console.log(TIER, n, cam!.map((q) => +q.toFixed(2)).join(','), await p.evaluate('window.__T74.renderer.toneMappingExposure.toFixed(2)'));
  }
} finally { await b.close(); try { process.kill(-server.pid!); } catch { /* gone */ } }
