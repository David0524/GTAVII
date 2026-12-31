/**
 * Shop cards painted in the worker against the same cards painted on the page: pixels and time (runtime/cardPainter.ts).
 *   node tools/interiors/cardCheck.mjs [--each 3]     units of every kind, evenly spread, plus every story room
 */
import { chromium } from 'playwright'; import { createServer } from 'vite';
const A = process.argv.slice(2), each = +(A[A.indexOf('--each') + 1] || 3) || 3;
const srv = await createServer({ server: { port: 0, hmr: false }, logLevel: 'error' }); await srv.listen(); const port = srv.httpServer.address().port;
const browser = await chromium.launch();
try {
  const page = await browser.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message)); page.on('console', (m) => { if (m.type() !== 'info' && m.type() !== 'debug') console.log('[page]', m.text().slice(0, 200)); });
  await page.route('**/blank.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>cards</title>' })); await page.goto(`http://localhost:${port}/blank.html`);
  const r = await page.evaluate(async (each) => {
    const [{ cardPainter, pageTextures }, art, { decodeIndex }, { buildInterior }] = await Promise.all([import('/src/interiors/runtime/cardPainter.ts'), import('/src/interiors/runtime/artCards.ts'), import('/src/interiors/indexFormat.ts'), import('/src/interiors/build.ts')]);
    const idx = decodeIndex(await (await fetch('/data/interiors/index.json')).json(), () => undefined), kinds = new Map(), units = [];
    for (const b of idx.buildings) for (const u of b.units) { const l = kinds.get(u.kind) ?? []; l.push([b, u]); kinds.set(u.kind, l); }
    for (const [k, l] of kinds) for (let q = 0; q < (k === 'hero' ? l.length : Math.min(each, l.length)); q++) units.push(l[Math.floor(q * l.length / (k === 'hero' ? l.length : Math.min(each, l.length)))]);
    const slots = new Map(); for (const [b, u] of units) for (const a of buildInterior({ unit: u, building: b, quality: 'low', ring: null, street: '', noBake: true }).art) slots.set(JSON.stringify([a.use === 'photo' ? a.id : '', a.use, a.art, a.text, a.w, a.h]), a);
    const list = [...slots.values()], P = cardPainter(); let t0 = performance.now(), post = 0;
    const got = await Promise.all(list.map((a) => new Promise((done) => { const s = performance.now(); P.paint(a, done); post += performance.now() - s; }))); const worker = performance.now() - t0;
    pageTextures(); while (!art.paperFontsReady()) await new Promise((q) => setTimeout(q, 20));
    const px = (i) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); if (i.sheet) g.drawImage(i.sheet.bmp, i.x, i.y, i.width, i.height, 0, 0, i.width, i.height); else g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
    t0 = performance.now(); const mine = list.map((a) => art.acquireCardTexture(a)), here = performance.now() - t0; await new Promise((q) => setTimeout(q, 4000));   // late photographs
    const out = { units: units.length, cards: list.length, drawn: 0, same: 0, near: 0, off: [], ...P.stats, pageMs: Math.round(here), postMs: +post.toFixed(1), workerMs: Math.round(worker) };
    list.forEach((a, i) => { const w = got[i], m = mine[i]; if (!w !== !m) { out.off.push(`${a.art ?? a.use}: only one side drew it`); return; } if (!w) return; out.drawn++; const p = px(w.image), q = px(m.image); if (p.length !== q.length) { out.off.push(`${a.art}: size`); return; } let sum = 0, max = 0; for (let k = 0; k < p.length; k++) { const d = Math.abs(p[k] - q[k]); sum += d; if (d > max) max = d; } if (!max) out.same++; else if (sum / p.length < 0.5) out.near++; else out.off.push(`${a.art ?? a.use} ${a.text ?? ''}: mean ${(sum / p.length).toFixed(2)} max ${max}`.slice(0, 120)); });
    for (const t of got) if (t) P.release(t); await new Promise((q) => setTimeout(q, 300)); out.leftOver = P.texs.size; return out;
  }, each);
  console.log(JSON.stringify({ ...r, off: r.off.length }, null, 1)); for (const l of r.off.slice(0, 20)) console.log(l); if (r.off.length || r.leftOver) process.exitCode = 1;
} finally { await browser.close(); await srv.close(); }
