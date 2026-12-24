/**
 * A lead's head that fails to load, or loads late, still ends up on him: the first requests for his head file are refused, he is built with our
 * generated head, and must have his own a few seconds later (index.ts headLater).  npx tsx tools/characters/late-head.ts [--base url] [--q "&quality=low"] [--out dir]
 */
import { chromium } from 'playwright';
const arg = (k: string, d = '') => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; }, base = arg('base', 'http://localhost:5822');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 500, height: 600 } }); page.setDefaultTimeout(240000);
let refused = 0; const log: string[] = []; page.on('console', (m) => { if (/^characters:|\[characters\]/.test(m.text())) log.push(m.text()); });
await page.route(/rb\/lead_teddy[^/]*\.bin/, (r) => (refused < +arg('refuse', '2') ? (refused++, r.abort()) : r.continue()));
await page.goto(`${base}/?characters=1&scene=leads&solo=0&autoq=0&asynclink=0&facelight=1&zoom=head&focus=0${arg('q')}`); await page.waitForTimeout(6000);
if (arg('out')) await page.screenshot({ path: `${arg('out')}/late_0.png` });
for (let i = 0; i < 40 && !log.some((l) => /took his own head|never got/.test(l)); i++) await page.waitForTimeout(1000);
await page.waitForTimeout(4000); if (arg('out')) await page.screenshot({ path: `${arg('out')}/late_1.png` });
console.log(`refused ${refused}`); for (const l of log) if (/teddy|lead/.test(l)) console.log('  ', l.slice(0, 200)); await browser.close(); process.exit(log.some((l) => /teddy_arce took his own head/.test(l)) ? 0 : 1);
