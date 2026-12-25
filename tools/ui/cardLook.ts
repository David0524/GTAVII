/** The card between the title and the opening, by itself, while the page is held for six seconds: pictures a second and a half apart must differ.
 *    npx tsx tools/ui/cardLook.ts --out DIR */
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path'; import { withServer } from './shots';
const i = process.argv.indexOf('--out'), OUT = path.resolve(i > 0 ? process.argv[i + 1] : 'shots/card'); fs.mkdirSync(OUT, { recursive: true });
await withServer(async (base) => {
  const b = await chromium.launch(); for (const [n, w, h] of [['hd', 1280, 720], ['phone', 844, 390]] as const) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto(`${base}/uilab.html?screen=hud`); await p.waitForTimeout(3000);
    await p.evaluate(`(async () => { const C = await import('/src/ui/veilCard.ts'), T = await import('/src/ui/TitleScreen.ts'); const e = document.createElement('div'); e.className = 't74-veil on card'; e.innerHTML = C.cardHtml({ day: 'Saturday, June 22, 1974', hour: '8:15 P.M.', place: () => 'Madison Square' }, T.LOADING_LINES, 3); document.body.appendChild(e); })()`);
    await p.waitForTimeout(2500); await p.evaluate(`document.querySelector('.vl-go').textContent = 'Press any key to go on'; document.querySelector('.vl-go').classList.add('on'); document.querySelector('.vl-rule i').style.transform = 'scaleX(.55)'`); await p.waitForTimeout(600);
    void p.evaluate('setTimeout(() => { const t = performance.now() + 6000; while (performance.now() < t); }, 0)'); const shots: Buffer[] = [];
    for (let k = 0; k < 4; k++) { shots.push(await p.screenshot({ path: path.join(OUT, `${n}_${k}.png`) })); await new Promise((r) => setTimeout(r, 1500)); }
    console.log(n, 'pictures that differ from the one before:', shots.slice(1).filter((s, k) => !s.equals(shots[k])).length, 'of 3'); await p.close();
  } await b.close();
});
process.exit(0);
