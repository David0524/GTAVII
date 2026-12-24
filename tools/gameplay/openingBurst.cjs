#!/usr/bin/env node
/**
 * What the player sees as the New Game card lifts: the real route (title menu -> "New game", no quality or dpr
 * override, as tools/tests/newgame.ts), then a burst of screenshots from the first opening frame on, one a second, each
 * with its mid-frame luminance and the UI screen. No whenIdle wait: a player gets none. Tells a scripted fade-in from a
 * frame that stays black (gameplay fh26: luminance 0 at the first cutscene frame on eb95f5dc, quality high).
 *
 *   node tools/gameplay/openingBurst.cjs <built checkout> <out dir> [shots=25] [extra query, e.g. quality=low]
 */
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');

const [W, OUT, SHOTS = '25', EXTRA = ''] = process.argv.slice(2);
if (!W || !OUT) { console.error('usage: openingBurst.cjs <built checkout> <out dir> [shots] [extra query]'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const PORT = 4900 + Math.floor(Math.random() * 90);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: W, stdio: 'ignore', detached: true });
  let browser; const rows = [], errs = [];
  try {
    for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await sleep(500); }
    browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    p.on('pageerror', (e) => errs.push(`pageerror: ${String(e).slice(0, 200)}`));
    p.on('console', (m) => { if (/GL_INVALID|Device Lost|castReady did not resolve/.test(m.text())) errs.push(`console: ${m.text().slice(0, 200)}`); });
    await p.goto(`http://localhost:${PORT}/?webgl=1&seed=1974${EXTRA ? `&${EXTRA}` : ''}`, { timeout: 180000 });
    await p.waitForFunction('window.__T74 && window.__T74.screen === "title"', null, { timeout: 900000, polling: 2000 });
    await p.getByText(/^new game$/i).first().waitFor({ timeout: 600000 });
    await p.evaluate(`[...document.querySelectorAll('button')].find((b) => /^new game$/i.test(b.textContent.trim())).click()`);
    const t0 = Date.now();
    // wait for the opening (cutscene or play), polling lightly
    for (;;) { const s = await Promise.race([p.evaluate(() => window.__T74.screen), sleep(20000).then(() => null)]); if (s === 'cutscene' || s === 'play') break; if (Date.now() - t0 > 900000) throw new Error('no opening in 900 s'); await sleep(1000); }
    const tOpen = Date.now();
    const cdp = await p.context().newCDPSession(p);
    for (let i = 0; i < Number(SHOTS); i++) {
      const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 60 }).catch(() => null);
      const file = `burst_${String(i).padStart(2, '0')}.jpg`;
      if (r) fs.writeFileSync(path.join(OUT, file), Buffer.from(r.data, 'base64'));
      const info = await Promise.race([p.evaluate(async (b64) => {
        const img = new Image(); img.src = 'data:image/jpeg;base64,' + b64; await img.decode();
        const c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d'); g.drawImage(img, 0, img.height * 0.2, img.width, img.height * 0.5, 0, 0, 64, 36);
        const d = g.getImageData(0, 0, 64, 36).data; let s = 0; for (let k = 0; k < d.length; k += 4) s += 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2];
        const T = window.__T74; return { lum: +(s / (d.length / 4)).toFixed(1), screen: T.screen, quality: T.quality, gameT: +(T.gameplay?.g?.time ?? 0).toFixed(2), veil: !!document.querySelector('.t74-veil.on') };
      }, r ? r.data : ''), sleep(20000).then(() => ({ busy: true }))]).catch((e) => ({ err: String(e).slice(0, 80) }));
      rows.push({ i, file, wallS: +((Date.now() - tOpen) / 1000).toFixed(1), ...info });
      await sleep(1000);
    }
    const marks = await Promise.race([p.evaluate(() => (window.__T74.load?.marks ?? []).filter((x) => /castReady|new-game|cutscene|ui:|playable|first-frame/.test(x[0])).map((x) => `${x[0]} @${(x[1] / 1000).toFixed(1)}s`)), sleep(30000).then(() => ['(busy)'])]);
    const out = { checkout: W, query: `webgl=1&seed=1974${EXTRA ? `&${EXTRA}` : ''}`, cardHeldS: +((tOpen - t0) / 1000).toFixed(1), rows, marks, errs };
    fs.writeFileSync(path.join(OUT, 'burst.json'), JSON.stringify(out, null, 1));
    console.log(JSON.stringify({ cardHeldS: out.cardHeldS, quality: rows[0]?.quality, lum: rows.map((r) => r.lum ?? (r.busy ? 'busy' : '?')).join(' '), screens: [...new Set(rows.map((r) => r.screen))].join(','), errs: errs.length }));
  } finally {
    await browser?.close().catch(() => {});
    try { process.kill(-server.pid); } catch {}
  }
})().catch((e) => { console.error(e); process.exit(1); });
