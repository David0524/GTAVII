// VISUAL smoke of the REAL build (oversight 2026-12-02: the earlier smoke passed while M1/M2 enemies were invisible).
// For each kind of gameplay entity, assert that something is DRAWN where gameplay says it is (scene graph), and take
// a screenshot looking at it (CDP capture: Playwright's own screenshot waits on fonts and times out under SwiftShader).
// node tools/gameplay/liveVisual.cjs <engine checkout with dist/> <out dir>
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const W = process.argv[2], OUT = process.argv[3];
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const srv = spawn('npx', ['vite', 'preview', '--port', '4189', '--strictPort'], { cwd: W, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 8000));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 874, height: 402 } });
  const cdp = await p.context().newCDPSession(p);
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
  const t0 = Date.now(), log = (s) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
  await p.goto('http://localhost:4189/?title=0', { timeout: 120000 });
  await p.waitForFunction(() => !!(window.__T74?.gameplay?.g && window.__T74?.missions?.missions), null, { timeout: 480000, polling: 2000 });
  // the characters factory (bodies, crowd) comes after the title: wait for the player's body to be in the scene
  await p.waitForFunction(() => { let n = 0; window.__T74.scene.traverse((o) => { if (/^character:char\./.test(o.name || '')) n++; }); return n > 0; }, null, { timeout: 480000, polling: 3000 }).catch(() => {});
  // helpers in the page: bodies near a point, drawn crowd instances
  await p.evaluate(() => {
    const T = window.__T74, V = new T.camera.position.constructor();
    window.__bodiesNear = (x, z, r, re = /^character:/) => { const out = []; T.scene.traverse((o) => { if (!re.test(o.name || '')) return; o.getWorldPosition(V); const d = Math.hypot(V.x - x, V.z - z); if (d <= r) out.push({ name: o.name, d: +d.toFixed(2) }); }); return out; };
    window.__hasChild = (rootName, re) => { let root = null; T.scene.traverse((o) => { if (o.name === rootName) root = o; }); if (!root) return null; let hit = null; root.traverse((o) => { if (!hit && re.test(o.name || '')) hit = o.name; }); return hit; };
    window.__crowdDrawn = () => { let sum = 0; for (const c of T.scene.children) if (!c.name && c.type === 'Group') c.traverse((m) => { const n = m.geometry?.instanceCount; if (typeof n === 'number' && m.visible) sum += n; }); return sum; };
  });
  const results = [];
  const shot = async (name, at) => {
    try {
      // 7 m behind (+z) and 3 m up, looking along -z and down at the entity (yaw 0 = facing -z)
      if (at) await p.evaluate(({ x, y, z }) => { window.__T74.setCamera(x, (y ?? 0) + 3, z + 7, 0, -20); }, at);
      await p.waitForTimeout(6000);
      const r = await Promise.race([cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 }), new Promise((_, rej) => setTimeout(() => rej(new Error('capture timeout')), 150000))]);
      fs.writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(r.data, 'base64')); return `${name}.jpg`;
    } catch (e) { return `no shot (${e.message.slice(0, 60)})`; }
  };
  const record = async (id, what, r, at) => { r.shot = await shot(id, at); results.push({ id, what, ...r }); log(`${r.pass ? 'PASS' : 'FAIL'} ${id} ${what}: ${JSON.stringify(r).slice(0, 300)}`); };

  // V1 the player's body
  { const r = await p.evaluate(() => { const P = window.__T74.player.pos; const b = window.__bodiesNear(P.x, P.z, 1.5, /^character:char\./); return { pass: b.length > 0, bodies: b }; }); await record('V1', "the player's body", r, null); }
  // V2 the crowd: drawn instances against the sim's peds in range
  { const r = await p.evaluate(() => { const T = window.__T74, P = T.player.pos, near = T.sim.peds.filter((q) => Math.hypot(q.x - P.x, q.z - P.z) < 60).length, drawn = window.__crowdDrawn(); return { pass: drawn >= Math.min(near, 40) * 0.5, drawn, simPedsWithin60m: near }; }); await record('V2', 'pedestrians drawn (crowd)', r, null); }
  // V3 M2 o4b: every fighter has a body where gameplay has him
  const fight = async (mid, oid) => p.evaluate(({ mid, oid }) => { const M = window.__T74.missions, m = M.missions.get(mid); M.begin(m, m.objectives.findIndex((o) => o.id === oid)); }, { mid, oid });
  await fight('mission.night_desk', 'o4b'); await p.waitForTimeout(20000);
  { const r = await p.evaluate(() => { const g = window.__T74.gameplay.g, s = g.combatObjectiveState(); const ags = [...g.ai.agents.values()].filter((a) => s && a.squad === s.squad); const per = ags.map((a) => ({ id: a.id, at: a.pos.map((v) => +v.toFixed(1)), bodies: window.__bodiesNear(a.pos[0], a.pos[2], 1.5, /^character:npc\.|^character:char\./).filter((x) => !/teddy|delphine|nick/.test(x.name)) })); return { pass: per.length > 0 && per.every((x) => x.bodies.length > 0), fighters: per, at: ags[0]?.pos ?? null }; });
    await record('V3', 'M2 movers drawn where they fight', r, r.at ? { x: r.at[0], y: r.at[1], z: r.at[2] } : null); }
  await p.evaluate(() => { const g = window.__T74.gameplay.g; g.endCombatObjective(); });
  // V4 M1 o7: the gunman drawn, with a gun in his hand
  // M1's stick-up through gameplay directly, 6 m in front of the player: starting a second mission right after the
  // first trips the engine's stale-dialogue race (reported), and what's under test here is the drawing
  await p.evaluate(() => { const T = window.__T74, g = T.gameplay.g, P = T.player.pos; g.beginCombatObjective({ id: 'o7', mode: 'takedown', targets: [{ archetype: 'npc.stickup_man', count: 1 }], nonLethalAllowed: true }, [P.x, P.y, P.z - 6], 0); });
  await p.waitForTimeout(20000);
  { const r = await p.evaluate(() => { const g = window.__T74.gameplay.g, s = g.combatObjectiveState(); const a = [...g.ai.agents.values()].find((x) => s && x.squad === s.squad); if (!a) return { pass: false, why: 'no gunman' }; const bodies = window.__bodiesNear(a.pos[0], a.pos[2], 1.5, /^character:npc\./); const gun = bodies[0] ? window.__hasChild(bodies[0].name, /weapon|gun|revolver|pistol|boone|snub/i) : null; return { pass: bodies.length > 0 && !!gun, bodies, gunInHand: gun, gameplayGun: a.gun?.def.id ?? null, at: a.pos }; });
    await record('V4', 'M1 gunman drawn, gun in hand', r, r.at ? { x: r.at[0], y: r.at[1], z: r.at[2] } : null); }
  // V7 the disarm: a gun dropped where gameplay says it lies
  { const r = await p.evaluate(() => { const g = window.__T74.gameplay.g, s = g.combatObjectiveState(); const a = [...g.ai.agents.values()].find((x) => s && x.squad === s.squad); if (!a?.gun) return { pass: false, why: 'no gunman with a gun' }; g['disarm'](a, [1, 0]); const d = g.droppedGuns.at(-1); if (!d) return { pass: false, why: 'nothing dropped' }; return { dropped: d }; });
    await p.waitForTimeout(8000);
    const v = r.dropped ? await p.evaluate((d) => { const out = []; const T = window.__T74, V = new T.camera.position.constructor(); T.scene.traverse((o) => { if (!o.isMesh && !o.isGroup) return; if (/^character:/.test(o.name || '') ) return; o.getWorldPosition(V); if (Math.hypot(V.x - d.x, V.z - d.z) < 0.8 && (/weapon|gun|revolver|pistol|boone|snub|pickup|drop/i.test(o.name || '') || o.parent?.name === 'gunplay-fx')) out.push(o.name || `${o.parent?.name ?? '?'}/${o.type}`); }); return out; }, r.dropped) : [];
    await record('V7', 'a disarmed gun lies drawn where gameplay drops it', { pass: v.length > 0, ...r, drawnNear: v }, r.dropped ? { x: r.dropped.x, y: 0, z: r.dropped.z } : null); }
  await p.evaluate(() => window.__T74.gameplay.g.endCombatObjective());
  // V5 a brawler taken over from the crowd gets a body
  { const r = await p.evaluate(() => { const T = window.__T74, g = T.gameplay.g, P = T.player.pos; const q = T.sim.peds.filter((x) => !x.child && x.state !== 'dead').sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; if (!q) return { pass: false, why: 'no ped' }; const ok = g.startBrawl(q.id, 'shoved'); return { started: ok, id: `brawl:${q.id}` }; });
    await p.waitForTimeout(15000);
    const v = await p.evaluate((id) => { const a = window.__T74.gameplay.g.ai.agents.get(id); if (!a) return { pass: false, why: 'no agent' }; const bodies = window.__bodiesNear(a.pos[0], a.pos[2], 1.5, /^character:/).filter((x) => !/char\.(teddy|delphine|nick)/.test(x.name)); return { pass: bodies.length > 0, bodies, at: a.pos }; }, r.id);
    await record('V5', 'a brawler (taken over from the crowd) drawn', { ...r, ...v }, v.at ? { x: v.at[0], y: v.at[1], z: v.at[2] } : null); }
  // V6 police on foot: one in a fight, one on patrol
  { const r = await p.evaluate(() => { const T = window.__T74, g = T.gameplay.g, P = T.player.pos, pct = g.policeSys.precinctAt(P.x, P.z).id; const a = g.policeSys.addUnit('foot', pct, P.x + 6, P.z, { state: 'post' }); return { id: a.id, at: [a.x, 0, a.z] }; });
    await p.waitForTimeout(15000);
    const v = await p.evaluate((u) => { const g = window.__T74.gameplay.g, x = g.policeSys.units.get(u.id); if (!x) return { pass: false, why: 'unit gone' }; const bodies = window.__bodiesNear(x.x, x.z, 2, /^character:/).filter((y) => !/char\.(teddy|delphine|nick)/.test(y.name)); return { pass: bodies.length > 0, bodies, state: x.state, at: [x.x, 0, x.z] }; }, r);
    await record('V6', 'a foot patrolman drawn', { ...r, ...v }, v.at ? { x: v.at[0], y: v.at[1], z: v.at[2] } : null); }

  fs.writeFileSync(`${OUT}/visual.json`, JSON.stringify({ results, pageErrors: errs.slice(0, 10) }, null, 1));
  log(`${results.filter((r) => r.pass).length}/${results.length} pass; page errors ${errs.length}`);
  await b.close(); srv.kill();
})().catch((e) => { console.error('failed', e); process.exit(1); });
