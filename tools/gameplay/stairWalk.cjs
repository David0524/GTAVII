/**
 * Down every opening in the ground, on foot: from the street before each building's door, in by the door, to the lowest floor that can be
 * walked to, by the story bot's legs (legs.cjs: keys, real doors). Nothing is played; set down before the door by script, written as such.
 *   node tools/gameplay/stairWalk.cjs <built tree> <save file> <out dir> <interior id[>room or cell]>...
 * Out: a line a building (how deep under the street he got, the cell he stands in, the way), a picture of each.
 */
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const [W, SAVE, OUT, ...ids] = process.argv.slice(2), PORT = 5060 + Math.floor(Math.random() * 40); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: W, stdio: 'ignore', detached: true }), kill = () => { try { process.kill(-srv.pid); } catch {} }; process.on('exit', kill);
  const U = `http://localhost:${PORT}/`; for (let i = 0; i < 90; i++) { try { if ((await fetch(U)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
  const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), sleep = (ms) => p.waitForTimeout(ms);
  const ev = (f, a) => p.evaluate(f, a).catch((e) => ({ __err: e.message.slice(0, 200) })), gameT = () => ev(() => window.__T74.gameplay?.g?.time ?? 0), tap = async (k) => { await p.keyboard.down(k); await sleep(150); await p.keyboard.up(k); };
  await p.goto(`${U}?webgl=1&quality=low&dpr=0.5&seed=1974`); await p.waitForFunction(() => window.__T74?.host?.saves, null, { timeout: 200000 });
  await p.evaluate((t) => window.__T74.host.saves.importToSlot(t, 'slot-1'), fs.readFileSync(SAVE, 'utf8')); await p.reload(); await p.waitForFunction(() => window.__T74?.screen === 'title', null, { timeout: 200000 });
  await p.getByText(/^continue/i).first().waitFor({ timeout: 200000 }); await ev(() => [...document.querySelectorAll('button')].find((q) => /^continue/i.test(q.textContent.trim())).click()); await p.waitForFunction(() => window.__T74.screen === 'play' && window.__T74.missions, null, { timeout: 200000 });
  await ev(() => { const m = window.__T74.missions; if (m.active) m.abandon(); m.update = () => {}; }); // only the walk is wanted: no job begins
  const L = require('./legs.cjs')({ p, ev, sleep, gameT, tap, draw: async () => true }); let bad = 0;
  for (const spec of ids) {
    const [id, room] = spec.split('>'), d = await ev((i) => { const w = window.__T74.missions.where(i); return w && { x: w.x, z: w.z }; }, id); if (!d?.x) { console.log(`${id}: no such place`); bad++; continue; }
    await ev(([x, z]) => { const T = window.__T74; T.player.teleport(x, 5, z, 0); T.player.active = false; }, [d.x, d.z]); for (let i = 0; i < 60 && (await ev(() => window.__T74.player.active)) !== true; i++) await sleep(500);
    for (let i = 0; i < 60 && (await ev((q) => window.__T74.interiors.streetDoors(q).length, id)) < 1; i++) await sleep(500); await sleep(1500); const y0 = (await L.where()).y;
    const low = room ?? await ev((q) => { const T = window.__T74, I = T.interiors.live.get(q); if (!I) return null; const c = I.built.cells.filter((k) => !k.variant && (k.box[3] - k.box[0]) * (k.box[5] - k.box[2]) > 6).sort((a, z) => a.box[1] - z.box[1])[0]; return c?.name ?? null; }, id);
    if (typeof low !== 'string') { console.log(`${id}: not built`); bad++; continue; }
    const top = await L.goIn(id), r = top.ok ? await L.goIn(low) : top, w = await L.where(), cell = await ev(() => { const T = window.__T74, P = T.player.pos; return T.interiors.inside(P.x, P.y, P.z)?.cell ?? null; }); if (!r.ok) bad++;
    await sleep(1200); fs.writeFileSync(path.join(OUT, `${id.split('.').pop()}.jpg`), await p.screenshot({ type: 'jpeg', quality: 65 })); console.log(`${r.ok ? 'PASS' : 'FAIL'} ${id} to ${low}: ${(w.y - y0).toFixed(1)} m from the street, stands in ${cell}; ${r.ok ? `${r.path ?? 0} m, ${r.note ?? ''}` : r.why}`);
  }
  await b.close(); kill(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('FAILED', e.message.slice(0, 400)); process.exit(1); });
