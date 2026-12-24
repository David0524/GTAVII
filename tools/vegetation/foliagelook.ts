/**
 * Foliage under a look (vegetation stream): one frozen frame per view, with the tree-leaf pixels isolated by zeroing
 * vegUniforms.leafTint and differencing. Prints the leaf pixels' mean display CIELAB (L, chroma, hue) per shot.
 *   npx tsx tools/vegetation/foliagelook.ts <out> [--port 5179] [--look hdr] [--views noon,overcast,night,park] "name|query" ...
 * Runs against vite dev (the working tree). Query overrides impt / l1t = <sat,gain>[;<sat,gain>...] set
 * the LOD tones live (several: one extra shot each, _t1, _t2 ...).
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const port = opt('port', '5179'), look = opt('look', 'hdr'), views = opt('views', 'noon,overcast,night,park').split(','), [out, ...shots] = args;
const STREET = [35.2, 1.65, -37.6, -80, 4], PARK = [15, 1.6, -110, 180, 6];
const V: Record<string, { min: number; weather: string; cam: number[] }> = {
  noon: { min: 720, weather: 'clear', cam: STREET }, overcast: { min: 900, weather: 'overcast', cam: STREET }, night: { min: 1310, weather: 'clear', cam: STREET }, park: { min: 720, weather: 'clear', cam: PARK },
};
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const s of shots) {
  const [name, q] = s.split('|'), Q = new URLSearchParams(q);
  const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.setDefaultTimeout(900_000);
  p.on('pageerror', (e) => console.log('pageerror', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 300)); });
  await p.goto(`http://localhost:${port}/?webgl=1&seed=1974&fresh=1&title=0&time=12:00&weather=clear&timescale=0&cam=${STREET.join(',')}&camfree=1&hud=0&minimap=0&autoq=0&adaptive=0&look=${look}&${q}`, { timeout: 300_000 });
  await p.waitForFunction('window.__T74 && window.__T74.whenIdle', null, { polling: 1000 });
  await p.addStyleTag({ content: 'body > *:not(#app) { visibility: hidden !important; }' });
  for (const n0 of views) {
    const v = V[n0];
    await p.evaluate(`(() => { const T = window.__T74; T.freeze(false); T.worldClock.minutes = ${v.min}; T.worldClock.weather = '${v.weather}'; T.setCamera(${v.cam.join(',')}); })()`);
    await Promise.race([p.evaluate('window.__T74.whenIdle()'), p.waitForTimeout(300_000)]);
    await p.waitForFunction(`(() => { let f = null; window.__T74.scene.traverse((o) => { if (o.userData?.field) f = o.userData.field; }); return !f || f.complete; })()`, null, { polling: 1000, timeout: 600_000 }).catch(() => undefined);
    await p.waitForTimeout(8000);
    const sets = ['impt', 'l1t'].map((k) => Q.get(k)?.split(';').map((c) => c.split(',').map(Number)) ?? []);
   for (let k = 0; k < Math.max(1, sets[0].length, sets[1].length); k++) {
    const tones = sets.map((c) => c[k] ?? null), n = k ? `${n0}_t${k}` : n0;
    const frame = async (dark: boolean) => {
      await p.evaluate(`(async () => { window.__T74.freeze(true); const U = (await import('/src/vegetation/TreeKit.ts')).vegUniforms; U.wind.value = 0; U.leafTint.value.setScalar(${dark ? 0 : 1}); const t = ${JSON.stringify(tones)}; if (t[0]) U.impTone.value.set(t[0][0], t[0][1], 0); if (t[1]) U.lod1Tone.value.set(t[1][0], t[1][1], 0); for (let i = 0; i < 8; i++) await new Promise((r) => requestAnimationFrame(r)); })()`);
      return p.screenshot({ timeout: 300_000 });
    };
    // pipelines compile in the background (minutes on Ultra under SwiftShader): retry until leaves are on screen
    let lit = await frame(false), blk = await frame(true);
    const seen = () => { fs.writeFileSync(`${out}/${name}_${n}.png`, lit); fs.writeFileSync(`${out}/${name}_${n}_mask.png`, blk); return execFileSync('python3', ['-I', new URL('./foliagelook.py', import.meta.url).pathname, `${out}/${name}_${n}.png`, `${out}/${name}_${n}_mask.png`, n0 === 'night' ? '6' : '18']).toString().trim(); };
    let line = seen();
    for (let t = 0; t < 12 && line.includes('NOT READY'); t++) { await p.evaluate('window.__T74.freeze(false)'); await p.waitForTimeout(20_000); lit = await frame(false); blk = await frame(true); line = seen(); }
    console.log(line); await p.evaluate(`import('/src/vegetation/TreeKit.ts').then((m) => { m.vegUniforms.leafTint.value.setScalar(1); })`);
   }
  }
  await p.close();
}
await b.close();
