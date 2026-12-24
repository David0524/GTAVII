// Prelude for rig calls: cat eyes.js step.js | curl --data-binary @-. Finds and faces things as a player's eyes would; the moving is all keys.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const near = (r = 40) => ev((r) => { const T = window.__T74, P = T.player.pos; return [...T.sim.peds].filter((a) => a.id).map((a) => ({ id: a.id, who: a.cast || a.archetype, state: a.state, x: a.x, z: a.z, d: +Math.hypot(a.x - P.x, a.z - P.z).toFixed(1) })).filter((a) => a.d < r).sort((a, b) => a.d - b.d); }, r);
const me = () => ev(() => { const T = window.__T74, d = new T.camera.position.constructor(); T.camera.getWorldDirection(d); return { x: T.player.pos.x, y: T.player.pos.y, z: T.player.pos.z, yaw: Math.atan2(d.x, d.z), health: T.gameplay?.health, heat: T.gameplay?.heat, driving: !!T.driving?.driving, screen: T.screen }; });
const face = async (x, z) => { const m = await me(), e = wrap(Math.atan2(x - m.x, z - m.z) - m.yaw); if (Math.abs(e) > 0.05) { await look(-e / 0.0022); await sleep(0.5); } return e; };
/** walk (or run) at a moving target until within r metres; live() gives its place now, or null when it is gone */
const goTo = async (live, r = 1.6, secs = 40, run = true) => { const t = Date.now(); let d = 99; await p.keyboard.down('w'); if (run) await p.keyboard.down('Shift');
  try { while (Date.now() - t < secs * 1000) { const q = await live(); if (!q) break; const m = await me(); d = Math.hypot(q.x - m.x, q.z - m.z); if (d < r) break; await face(q.x, q.z); await sleep(0.4); } } finally { await p.keyboard.up('Shift'); await p.keyboard.up('w'); } return d; };
