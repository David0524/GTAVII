/**
 * Photographs what a run of the story bot does not turn its head to: beside the bot, over the same port. Every picture is taken from a camera put
 * there for it, so it proves how something looks and stands, not that the player sees it; the file name says "eye".
 *   node tools/gameplay/eyes.cjs <port> <out folder> [minutes]
 * WHAT: mission.step -> who, seen from the player's side of him, from beside, or both; `every`: a picture each so many seconds while the step lasts.
 */
const { chromium } = require('playwright'), fs = require('fs');
const WHAT = [
  { at: 'dusk_on_broadway.o5', who: 'partner', from: ['side', 'player'] }, { at: 'dusk_on_broadway.o8', who: 'partner', from: ['side', 'player'] },
  { at: 'dusk_on_broadway.o6', who: 'clerk', from: ['player'] }, { at: 'dusk_on_broadway.o7', who: 'clerk', from: ['player'] },
  { at: 'dusk_on_broadway.o7', who: 'foe', from: ['side'], every: 2 }, { at: 'dusk_on_broadway.o7b', who: 'witness', from: ['side', 'ahead'], every: 2 },
  { at: 'night_desk.o2', who: 'partner', from: ['side', 'player'] }, { at: 'night_desk.o4', who: 'partner', from: ['side', 'player'] }, { at: 'night_desk.o4b', who: 'foe', from: ['side'], every: 3 },
  { at: 'night_desk.o6', who: 'lead', from: ['ahead', 'side'], every: 6 }, { at: 'surcharge.o2', who: 'followed', from: ['side'], every: 15 }, { at: 'surcharge.o2', who: 'lead', from: ['side'], every: 15 },
  { at: 'surcharge.o3', who: 'lead', from: ['side', 'behind'], every: 10 }, { at: 'surcharge.o4', who: 'lead', from: ['side', 'ahead'], every: 60 }, { at: 'surcharge.o5b', who: 'foe', from: ['side'], every: 3 },
  { at: 'surcharge.o5', who: 'partner', from: ['side', 'player'] }, { at: 'surcharge.o5c', who: 'partner', from: ['side', 'player'] }, { at: 'surcharge.o7', who: 'partner', from: ['side', 'player'] },
];
(async () => {
  const [port, out, min = '120'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true }); const end = Date.now() + Number(min) * 6e4, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), last = new Map(); let n = 0;
  let p = null; const page = async () => { for (;;) { try { const b = await chromium.connectOverCDP(`http://127.0.0.1:${port}`); const q = b.contexts()[0]?.pages()[0]; if (q) return q; } catch { /* not up yet */ } if (Date.now() > end) process.exit(0); await sleep(5000); } };
  while (Date.now() < end) {
    try {
      p ??= await page();
      const s = await p.evaluate(() => { const T = window.__T74, a = T?.missions?.active; return a && T.ui?.state !== 'cutscene' && T.screen !== 'cutscene' ? { key: `${a.def.id.slice(8)}.${a.def.objectives[a.idx]?.id}` } : null; });
      if (s) for (const w of WHAT.filter((q) => q.at === s.key)) for (const from of w.from) {
        const k = `${w.at} ${w.who} ${from}`, t = last.get(k); if (t && (!w.every || Date.now() - t < w.every * 1000)) continue;
        const r = await p.evaluate(({ who, from }) => {
          const T = window.__T74, P = T.player.pos, g = T.gameplay?.g, a = T.missions.active, o = a?.def.objectives[a.idx], near = (L) => L.filter((q) => q && Math.abs(q.y - P.y) < 3).sort((u, v) => Math.hypot(u.x - P.x, u.z - P.z) - Math.hypot(v.x - P.x, v.z - P.z))[0] ?? null;
          const ag = (q) => q && ({ x: q.pos[0], y: q.pos[1], z: q.pos[2] }), ped = (id) => { const q = T.sim.peds.find((v) => `ped:${v.id}` === String(id) || v.id === id); return q ? { x: q.x, y: q.y, z: q.z } : null; };
          const him = who === 'lead' ? { x: P.x, y: P.y, z: P.z } : who === 'partner' ? (T.missions.scenePartner ? T.missions.host.stagedAt?.(T.missions.scenePartner) : null) : who === 'clerk' ? near((T.sim.occupants ?? []).filter((q) => /desk_clerk/.test(q.archetype ?? q.role ?? '')))
            : who === 'foe' ? near([...(g?.ai.agents.values() ?? [])].filter((q) => q.alive).map(ag)) : who === 'followed' ? ped(T.sim.agentStates?.[0]?.agentId) : who === 'witness' ? (() => { const w = [...(g?.missionWits?.values() ?? [])].at(-1); return w ? ped(w.ped) : null; })() : null;
          if (!him || (o && a.gaveUp === -2)) return null; const f = T.postfx, was = f.render; if (window.__noDraw === undefined) window.__noDraw = false;
          let dx = P.x - him.x, dz = P.z - him.z, L = Math.hypot(dx, dz); const h = T.player.heading; if (who === 'lead' || L < 0.3) { dx = -Math.sin(h); dz = -Math.cos(h); L = 1; } dx /= L; dz /= L;
          const wanted = from === 'player' || from === 'ahead' ? [dx, dz] : from === 'behind' ? [-dx, -dz] : [-dz, dx], D = who === 'lead' || who === 'followed' ? 4.2 : 2.6;
          // the side that has room: a wall between him and the lens turns it round him
          let best = null; for (const k of [0, 0.5, -0.5, 1, -1, Math.PI, 2, -2]) { const c = Math.cos(k), q = Math.sin(k), x = wanted[0] * c - wanted[1] * q, z = wanted[0] * q + wanted[1] * c, free = T.physics.ray(him.x, him.y + 1.4, him.z, x, 0.02, z, D, T.player.collider) ?? D; if (!best || free > best.free + 0.4) best = { x, z, free }; if (best.free >= D) break; }
          const r = Math.max(0.7, best.free - 0.25), eye = [him.x + best.x * r, him.y + 1.55, him.z + best.z * r], at = [him.x, him.y + 1.05, him.z];
          return new Promise((res) => { const real = f.__real ?? was, c = T.camera ?? T.orbit.camera; let n = 0; const back = setTimeout(() => { f.render = was; res({ late: true }); }, 60000);
            f.render = function (...v) { c.position.set(...eye); c.lookAt(...at); c.updateMatrixWorld(true); const q = real.apply(f, v); if (++n === 3) { clearTimeout(back); const d = T.renderer.domElement.toDataURL('image/jpeg', 0.86); f.render = was; res({ d, m: +Math.hypot(P.x - him.x, P.z - him.z).toFixed(1), free: +best.free.toFixed(1) }); } return q; }; });
        }, { who: w.who, from }).catch((e) => ({ err: String(e.message).slice(0, 160) }));
        if (!r) continue; last.set(k, Date.now()); if (!r.d) { console.log(k, JSON.stringify(r)); continue; }
        const file = `${String(++n).padStart(3, '0')}_eye_${w.at}_${w.who}_${from}.jpg`; fs.writeFileSync(`${out}/${file}`, Buffer.from(r.d.split(',')[1], 'base64')); console.log(`${file}: he is ${r.m} m from the player, ${r.free} m free for the lens`);
      }
    } catch (e) { if (/closed|crash|ECONNREFUSED/i.test(e.message)) { console.log('the browser is gone'); if (n) process.exit(0); p = null; } else console.log('ERR', e.message.slice(0, 200)); }
    await sleep(700);
  }
})();
