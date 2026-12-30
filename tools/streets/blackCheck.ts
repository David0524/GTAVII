/**
 * Is any material built without the scene's lights (pure black for the whole run; render/shaderOutputs.ts, rule 1)? Starts the game anew each time and reads every shader it made.
 *   npx tsx tools/streets/blackCheck.ts <dist> [runs = 8] [view = jam_night] [time = 12:30]
 */
import { chromium } from 'playwright';
import { serve } from './serve'; import { VIEWS } from './views'; import { heightAt, loadTerrain } from '../../src/shared/terrain';
const [dist, runs = '8', view = 'jam_night', time = '12:30'] = process.argv.slice(2), srv = await serve(dist); await loadTerrain(`${srv.base}/data/terrain.bin`);
const v = VIEWS[view], [x, h, z] = v.at, y = h + heightAt(x, z), dx = v.to[0] - x, dz = v.to[2] - z, cam = [x, y.toFixed(3), z, ((-Math.atan2(dx, -dz) * 180) / Math.PI).toFixed(2), 2].join(',');
let bad = 0, idle = 0; // idle: nothing was thrown away before its first shader, so the run says nothing about the fault
for (let n = 1; n <= +runs; n++) {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), t0 = Date.now();
  try {
    const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.setDefaultTimeout(400_000); await p.addInitScript('globalThis.__name = (f) => f;');
    await p.goto(`${srv.base}/?webgl=1&quality=high&fresh=1&title=0&hud=0&minimap=0&time=${time}&timescale=0&weather=clear&seed=1974&autoq=0&adaptive=0&warm=0&look=hdr&sun=1.5&daylook=1&adapt=2&gi=1&sound=0&cam=${cam}`); await p.waitForFunction('window.__T74');
    await p.evaluate('Promise.race([window.__T74.whenIdle(), new Promise((r) => setTimeout(r, 200000))])'); await p.waitForTimeout(4000);
    const r = await p.evaluate(() => { const T = (window as any).__T74, c = T.renderer._nodes.nodeBuilderCache as Map<unknown, { fragmentShader?: string }>; let all = 0, dark = 0; for (const s of c.values()) { all++; if (/vec3\( 0\.0, 0\.0, 0\.0 \) \+ EmissiveColor/.test(s.fragmentShader ?? '')) dark++; } return { all, dark, spared: T.shaderOutputs?.spared, wrong: T.shaderOutputs?.wrong?.length }; });
    if (r.dark || r.all < 100) bad++; if (!r.spared) idle++; console.log(`run ${n}: ${r.dark} of ${r.all} shaders without light, ${r.spared} stray builds spared, ${r.wrong} wrong outputs, ${Math.round((Date.now() - t0) / 1000)} s`);
  } catch (e) { bad++; console.log(`run ${n} FAILED`, (e as Error).message.slice(0, 200)); } finally { await b.close(); }
}
srv.close(); console.log(bad ? `${bad} bad` : 'all clean', idle ? `, but ${idle} of them never met the case` : ''); process.exit(bad ? 1 : 0);
