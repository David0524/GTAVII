import { chromium } from 'playwright'; import { serve } from './serve';
/** Does this build start at all? Prints page errors; exits 1 if the game never comes up. Run before every push:
 *    npx tsx tools/weather/boot.ts <dist> */
const s = await serve(process.argv[2]); const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 192, height: 108 } });
p.on('pageerror', (e) => console.log('PAGEERROR', e.message, (e.stack ?? '').slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error') console.log('E', m.text().slice(0, 300)); });
await p.goto(`${s.base}/?webgl=1&quality=low&title=0&cam=-22,1.62,-33,94.5,4.7&sim=0`); await p.waitForFunction("window.__T74", undefined, { timeout: 30_000 }).catch(() => undefined); console.log('T74', await p.evaluate('typeof window.__T74'), await p.evaluate(`document.getElementById('loading')?.textContent ?? ''`)); const up = (await p.evaluate("typeof window.__T74")) === "object"; await b.close(); s.close(); process.exit(up ? 0 : 1);
