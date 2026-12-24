/**
 * SAVE SWEEP, part 1: rides along on any Playwright page playing the game. At every new step (mission, objective, corner, fight,
 * cutscene, car, room, free play) it presses F5 (the player's quick save), exports that save and notes what a player would see.
 *   require('./saveHook.cjs')(page, outDir)    then: node tools/playtest/saveSweep.cjs <url> <outDir>
 */
const fs = require('fs'), path = require('path');
const look = () => { const T = window.__T74, g = T?.gameplay?.g, m = T?.missions; const t = (f) => { try { return f() ?? null; } catch (e) { return 'ERR ' + e.message.slice(0, 80); } };
  if (!T || !m || !g) return null;
  const P = T.player.pos, h = m.host.player(), a = m.active, o = a && a.def.objectives[a.idx], comp = m.companionWho, inv = t(() => g.inv.serialize()[h.lead]), hp = t(() => g.healthSys.serialize('player'));
  let cd = null; if (comp) T.scene.traverse((x) => { if ((x.name || '').startsWith('character:' + comp)) { const w = x.getWorldPosition(new T.camera.position.constructor()); cd = +Math.hypot(w.x - P.x, w.z - P.z).toFixed(1); } });
  return { screen: T.screen, mission: a?.def.id ?? null, objective: o?.id ?? null, type: o?.type ?? null, leg: a?.leg ?? 0, busy: !!a?.busy, fight: !!m.combatLive, foes: t(() => g.combatObjectiveState()?.alive), wearing: inv?.wearing ?? null, guns: JSON.stringify(inv?.guns ?? null), route: t(() => { const w = T.ui.model.waypoint; return w && [Math.round(w.x), Math.round(w.z)]; }),
    line: document.querySelector('.u-obj')?.innerText ?? null, x: +P.x.toFixed(1), y: +P.y.toFixed(1), z: +P.z.toFixed(1), active: T.player.active, grounded: T.player.grounded, room: h.interior, car: h.vehicleId ?? null, companion: comp, companionAt: cd,
    minutes: Math.round(m.host.clock().minutes), date: m.host.clock().date, hp: hp?.hp ?? hp, money: inv?.money ?? null, equipped: inv?.equipped ?? null, items: JSON.stringify(inv?.items ?? null), missions: JSON.stringify(m.host.state().missions) }; };
module.exports = (p, out) => {
  const dir = path.join(out, 'saves'); fs.mkdirSync(dir, { recursive: true }); const seen = new Set(); let n = 0, busy = false, fightAt = 0;
  const feet = []; // engine's question: the feet at a new game's start, once a second until 40 readings
  setInterval(async () => { if (feet.length >= 40) return; const v = await p.evaluate(() => { const T = window.__T74; return T?.player && T.screen !== 'title' && [T.screen, +T.player.pos.y.toFixed(3), T.player.active, T.player.grounded]; }).catch(() => null); if (v) { feet.push(v); fs.writeFileSync(path.join(out, 'feet.json'), JSON.stringify(feet)); } }, 1000);
  setInterval(async () => {
    if (busy) return; busy = true;
    try {
      const s = await p.evaluate(look); if (!s || !/play|cutscene/.test(s.screen)) return;
      if (s.fight && !fightAt) fightAt = Date.now(); if (!s.fight) fightAt = 0;
      const mid = fightAt && Date.now() - fightAt > 6000;
      const key = [s.screen, s.mission, s.objective, s.leg, mid ? 'midfight' : '', s.car ? 'car' : '', s.room ?? ''].join('|'); if (seen.has(key)) return; seen.add(key);
      await p.keyboard.press('F5'); await new Promise((r) => setTimeout(r, 1500));
      const f = await p.evaluate(async () => (await window.__T74.saves.exportSlot('quick'))?.text ?? null); const after = await p.evaluate(look);
      const name = `${String(++n).padStart(2, '0')}_${key.replace(/mission\.|interior\./g, '').replace(/[^a-z0-9]+/gi, '_')}`;
      fs.writeFileSync(path.join(dir, name + '.look.json'), JSON.stringify(after ?? s)); if (f) fs.writeFileSync(path.join(dir, name + '.t74save.json'), f); console.log('[save]', name, f ? 'ok' : 'NO SAVE');
    } catch (e) { console.log('[save] ' + e.message.slice(0, 120)); } finally { busy = false; }
  }, 2500);
};
module.exports.look = look;
