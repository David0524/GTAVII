/**
 * Photographs every shot of the talk camera as the player gets it (nothing is moved): one picture for each speaker of each step, a moment after the cut.
 *   node tools/gameplay/cuts.cjs <port> <out folder> [minutes]
 */
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const [port, out, min = '120'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true }); const end = Date.now() + Number(min) * 6e4, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), done = new Map(); let p = null, n = 0;
  while (Date.now() < end) {
    try {
      if (!p) { const b = await chromium.connectOverCDP(`http://127.0.0.1:${port}`); p = b.contexts()[0]?.pages()[0] ?? null; if (!p) { await sleep(2000); continue; } }
      const s = await p.evaluate(() => { const T = window.__T74, a = T?.missions?.active, c = T?.talkCut?.(); return a && c?.shot ? { at: `${a.def.id.slice(8)}.${a.def.objectives[a.idx].id}`, who: String(c.on ?? c.speaker) } : null; });
      const k = s && `${s.at}_${s.who.replace(/^char\.|@/g, '')}`; if (k && (done.get(k) ?? 0) < 2) {
        const d = await p.evaluate(() => new Promise((res) => { const T = window.__T74, f = T.postfx, was = f.render, t = setTimeout(() => { f.render = was; res(null); }, 30000); let i = 0; f.render = function (...v) { const q = was.apply(f, v); if (++i === 2) { clearTimeout(t); const u = T.renderer.domElement.toDataURL('image/jpeg', 0.9); f.render = was; res(T.talkCut()?.shot ? u : null); } return q; }; }));
        if (d) { done.set(k, (done.get(k) ?? 0) + 1); fs.writeFileSync(`${out}/${String(++n).padStart(3, '0')}_${k}.jpg`, Buffer.from(d.split(',')[1], 'base64')); console.log(k); }
      }
    } catch (e) { if (/closed|crash|ECONNREFUSED/i.test(e.message)) { if (n) process.exit(0); p = null; } else console.log('ERR', e.message.slice(0, 200)); }
    await sleep(700);
  }
})();
