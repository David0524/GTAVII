// Live check of mission fights and help cards in the REAL build: M1's stick-up and M2's corridor fight started through
// the engine's MissionRuntime (begin(mission, objectiveIndex)), gameplay's combat driver spawning the fighters, the
// teach event reaching UI's help card, and the mission moving on once the fighters are out.
// node tools/gameplay/liveMissions.cjs <engine checkout with dist/> <out.json>
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const W = process.argv[2], OUT = process.argv[3];
(async () => {
  const srv = spawn('npx', ['vite', 'preview', '--port', '4187', '--strictPort'], { cwd: W, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 8000));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 874, height: 402 }, hasTouch: true, isMobile: true });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
  const t0 = Date.now(), log = (s) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
  await p.goto('http://localhost:4187/?title=0', { timeout: 120000 });
  await p.waitForFunction(() => !!(window.__T74?.gameplay?.g && window.__T74?.missions?.missions), null, { timeout: 480000, polling: 2000 });
  await p.evaluate(() => {
    window.__cards = []; window.__ev = [];
    new MutationObserver(() => { const c = document.querySelector('.u-teach'); const t = c && c.textContent.replace(/\s+/g, ' ').trim(); if (t && window.__cards.at(-1) !== t) window.__cards.push(t); }).observe(document.body, { childList: true, subtree: true, characterData: true });
    const g = window.__T74.gameplay.g; for (const k of ['teach', 'taught', 'notice']) g.on(k, (e) => window.__ev.push({ k, verb: e.verb, kind: e.kind }));
  });
  const results = [];
  const fight = async (missionId, objId, label) => {
    const start = await p.evaluate(({ missionId, objId }) => {
      const M = window.__T74.missions, m = M.missions.get(missionId); if (!m) return { error: 'no mission ' + missionId };
      const idx = m.objectives.findIndex((o) => o.id === objId); if (idx < 0) return { error: 'no objective ' + objId };
      M.begin(m, idx); return { idx, objective: m.objectives[idx].text };
    }, { missionId, objId });
    if (start.error) { results.push({ id: label, pass: false, ...start }); log(`FAIL ${label} ${start.error}`); return; }
    await p.waitForTimeout(15000); // MissionRuntime ticks at the frame rate (slow under SwiftShader)
    const mid = await p.evaluate(() => {
      const g = window.__T74.gameplay.g, s = g.combatObjectiveState();
      const ags = [...g.ai.agents.values()].filter((a) => s && a.squad === s.squad);
      return { state: s, fighters: ags.map((a) => ({ id: a.id, gun: a.gun?.def.id ?? null, melee: a.melee.id, holdUp: !!a.holdUp, hp: g.healthSys.state(a.id)?.maxHp })) };
    });
    log(`${label} started: ${JSON.stringify(mid).slice(0, 400)}`);
    // the fighters go down (the fight itself is covered headless; here: does the MISSION move on?)
    await p.evaluate(() => { const g = window.__T74.gameplay.g, s = g.combatObjectiveState(); for (const a of g.ai.agents.values()) if (s && a.squad === s.squad) g.ai.knockOut(a.id); });
    await p.waitForTimeout(20000);
    const end = await p.evaluate(({ missionId, objId }) => {
      const M = window.__T74.missions, a = M.active, m = M.missions.get(missionId);
      const cur = a && (a.objective ?? a.obj ?? (typeof a.idx === 'number' ? m.objectives[a.idx] : null) ?? (typeof a.i === 'number' ? m.objectives[a.i] : null));
      return { activeKeys: a ? Object.keys(a).slice(0, 12) : null, currentObjective: cur?.id ?? cur ?? null, stateAfter: window.__T74.gameplay.g.combatObjectiveState() };
    }, { missionId, objId });
    const moved = end.stateAfter === null || (end.currentObjective && end.currentObjective !== objId);
    const ok = !!mid.state && mid.fighters.length > 0 && moved;
    results.push({ id: label, pass: ok, start, mid, end }); log(`${ok ? 'PASS' : 'FAIL'} ${label}: ${JSON.stringify(end).slice(0, 300)}`);
  };
  if (!process.env.ONLY_M2) await fight('mission.dusk_on_broadway', 'o7', 'M1 o7 stick-up (takedown)');
  await fight('mission.night_desk', 'o4b', 'M2 o4b movers (melee)');
  const teach = await p.evaluate(() => ({ cards: window.__cards.slice(0, 8), events: window.__ev.filter((e) => e.k !== 'notice').slice(0, 10) }));
  const tp = teach.cards.length > 0 && teach.events.some((e) => e.k === 'teach');
  results.push({ id: 'teach', pass: tp, ...teach }); log(`${tp ? 'PASS' : 'FAIL'} help cards: ${JSON.stringify(teach).slice(0, 400)}`);
  fs.writeFileSync(OUT, JSON.stringify({ results, pageErrors: errs.slice(0, 10) }, null, 1));
  log(`${results.filter((r) => r.pass).length}/${results.length} pass; page errors: ${errs.length}`);
  await b.close(); srv.kill();
})().catch((e) => { console.error('failed', e); process.exit(1); });
