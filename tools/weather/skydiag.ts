/** What the sky blends by hour, and what stands within 8 m of the steam stacks: npx tsx tools/weather/skydiag.ts <dist> */
import { chromium } from 'playwright';
import { serve } from './serve';
const { base, close } = await serve(process.argv[2]);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 192, height: 108 } }); p.setDefaultTimeout(300_000);
await p.goto(`${base}/?webgl=1&quality=low&fresh=1&title=0&hud=0&time=12:30&weather=clear&seed=1974&autoq=0&warm=0&look=hdr&clouds=broken&cam=-26,1.7,-29,90,3`);
await p.waitForFunction('window.__T74'); await p.evaluate('window.__T74.whenIdle()'); await p.waitForTimeout(8000);
for (const t of ['12:30', '15:30', '17:45', '19:20', '20:15']) {
  await p.evaluate(`(() => { const T = window.__T74; T.setTime('${t}'); T.n0 = T.drawnFrames; })()`); await p.waitForFunction('window.__T74.drawnFrames > window.__T74.n0 + 40');
  console.log(t, await p.evaluate(`JSON.stringify({ el: __T74.atmosphere.state.sunElevation, ...__T74.atmosphere.hdri.info })`));
}
for (const [x, z] of [[-58, -24.2], [-338.6, -948]]) console.log(x, z, await p.evaluate(`JSON.stringify([...(__T74.sim?.vehicles ?? [])].filter((v) => Math.hypot(v.x - (${x}), v.z - (${z})) < 9).map((v) => ({ x: +v.x.toFixed(1), z: +v.z.toFixed(1), yaw: +v.yaw.toFixed(2), kind: v.kind ?? v.model ?? v.type, speed: v.speed, parked: v.parked })))`));
await b.close(); close();
