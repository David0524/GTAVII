/**
 * Start saves for the mission play runs: the game as it is just after mission N-1, for every N asked for.
 *   node tools/gameplay/startSaves.cjs <built checkout> <out dir> <wire|burned> [from=13] [to=22]
 * NOT PLAYED: one New Game, then every main mission before N is closed by the game's own code (MissionRuntime.apply for what its steps and
 * the chosen answers bring, then finish(): pay into each lead's wallet, things, flags, feelings, the act, what it opens). So the pockets, the flags
 * and the act are those a player has who did every job and took the answers below; the time he would have spent in the street is not in it
 * (no side work, no heat, no wounds, the clothes of the first day). He stands in the street where the last job ended, on the day and
 * at the hour of the next one: 'Go there now' on the card that follows a job (main.ts skipToStory; the card itself is not offered after Continue).
 * Answers: M4 steps in, M7 the photograph, M9 gives the fifty back, M10 lets it slide, M12 as asked for, M16 sells to the Baeks ("wire") or not
 * ("burned"). On "burned" the other answers are the opposite ones as well, so the two saves cover both sides of each.
 * Each file is the game's own save data, written by its own SaveManager, in its export format. storyRun.cjs takes one with BOT_SAVE=<file> and presses Continue.
 */
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const [W, OUT, BRANCH = 'wire', FROM = '13', TO = '22'] = process.argv.slice(2);
if (!W || !OUT || !['wire', 'burned'].includes(BRANCH)) { console.error('usage: startSaves.cjs <built checkout> <out dir> <wire|burned> [from] [to]'); process.exit(2); }
/** the file the game itself exports (save/schema.ts toFile): keys in order, and their sum */
const canonical = (v) => (v === null || typeof v !== 'object' ? JSON.stringify(v) : Array.isArray(v) ? `[${v.map(canonical).join(',')}]` : `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`);
const asFile = (data) => JSON.stringify({ format: 't74-save', version: data.version, sha256: require('crypto').createHash('sha256').update(canonical(data)).digest('hex'), data }, null, 1);
fs.mkdirSync(OUT, { recursive: true }); const wire = BRANCH === 'wire';
const PICK = { 'dlg.m04_baek_envelope': 'flag.teddy_stepped_in_baek', 'dlg.m07_yes': 'flag.mayhew_saw_photo', 'dlg.m09_concourse': 'flag.teddy_returned_tax', 'dlg.m10_moretti': 'flag.moretti_let_slide', 'dlg.m16_baeks': 'flag.baek_bought_building' };
(async () => {
  const PORT = 4900 + Math.floor(Math.random() * 90), srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { cwd: W, stdio: 'ignore', detached: true }), kill = () => { try { process.kill(-srv.pid); } catch {} }; process.on('exit', kill);
  for (let i = 0; i < 180; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } });
  p.on('pageerror', (e) => console.log('page error', e.message.slice(0, 200))); const said = []; p.on('console', (m) => { if (/warn|error/.test(m.type()) && !/GL Driver|THREE\./.test(m.text())) { said.push(m.text().slice(0, 400)); if (said.length > 40) said.shift(); } if (/^\[mission\]/.test(m.text())) console.log(m.text().slice(0, 200)); });
  /** what stands still when he does: the clocks over two seconds, and the page's last warnings */
  const why = async () => { const c = () => p.evaluate(() => { const T = window.__T74, P = T.player.pos; return { t: +T.gameplay.g.time.toFixed(2), min: +T.worldClock.minutes.toFixed(3), y: +P.y.toFixed(3), x: +P.x.toFixed(2), z: +P.z.toFixed(2), cam: T.camera.position.toArray().map((v) => +v.toFixed(1)), drawn: T.drawnFrames, screen: T.screen, active: T.player.active, driving: !!T.driving?.driving, dialogs: [...document.querySelectorAll('.u-modal, .dimbg, .u-mcard')].filter((e) => getComputedStyle(e).display !== 'none' && getComputedStyle(e).opacity !== '0').map((e) => e.className.slice(0, 40)), paused: T.ui?.paused ?? null }; }); const a = await c(); await p.waitForTimeout(2000); return JSON.stringify({ a, b: await c(), said: said.slice(-8) }); };
  await p.addInitScript(() => { Element.prototype.requestPointerLock = async function () {}; }); // the headless browser floods a page that holds the mouse with move events: frames fall to a quarter and its memory grows without end (perf)
  await p.goto(`http://localhost:${PORT}/?webgl=1&quality=low&dpr=0.5&seed=1974`, { timeout: 120000 });
  await p.waitForFunction(() => window.__T74?.screen === 'title', null, { timeout: 300000, polling: 1000 });
  await p.getByText(/^new game$/i).first().waitFor({ timeout: 300000 }); await p.evaluate(() => { [...document.querySelectorAll('button')].find((x) => /^new game$/i.test(x.textContent.trim()))?.click(); });
  await p.waitForFunction(() => ['cutscene', 'play'].includes(window.__T74.screen), null, { timeout: 300000, polling: 1000 });
  for (let i = 0; i < 40 && (await p.evaluate(() => window.__T74.screen)) !== 'play'; i++) { await p.keyboard.down('Enter'); await p.waitForTimeout(1500); await p.keyboard.up('Enter'); await p.waitForTimeout(400); }
  await p.waitForFunction(() => window.__T74.missions && window.__T74.gameplay?.g, null, { timeout: 120000 });
  // the card 'The next job is on …' stops the game until it is answered: 'Stay here' (the day is set for the save itself, below)
  await p.evaluate(() => { setInterval(() => { const c = document.querySelector('.u-gap'); if (c && getComputedStyle(c).display !== 'none') [...c.querySelectorAll('button')].find((b) => /stay here/i.test(b.textContent))?.click(); }, 200); });
  // nothing is drawn from here on: only the state matters
  await p.evaluate(() => { const f = window.__T74.postfx; if (f) f.render = () => undefined; });
  const read = (f) => JSON.parse(fs.readFileSync(path.join(W, f), 'utf8'));
  for (let n = 1; n < Number(TO); n++) {
    const got = await p.evaluate(async ([n, wire, PICK]) => {
      const T = window.__T74, m = T.missions, d = [...m.missions.values()].find((x) => x.number === n && x.kind !== 'side'), st = m.host.state(), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      if (m.active) m.abandon();
      // the hour it ends: the opening of its window and its length
      const [h, mi] = (d.requires.timeWindow?.[0] ?? '09:00').split(':').map(Number), end = h * 60 + mi + (d.durationMin ?? 15) * 3; T.worldClock.date = d.requires.dateRange?.[0] ?? d.date; T.worldClock.minutes = end % 1440;
      if (end >= 1440) T.worldClock.date = new Date(Date.parse(T.worldClock.date + 'T12:00:00Z') + 86400000).toISOString().slice(0, 10);
      m.active = { def: d, idx: 0, t: 0, busy: true, skipped: 0, total: 0, said: undefined }; const log = [];
      for (const [i, o] of d.objectives.entries()) {
        if (o.if && !st.flags[o.if]) continue; m.active.idx = i;
        const s = o.script && (await m.host.loadDialogue(o.script)); for (const [k, l] of (s?.lines ?? []).entries()) {
          if (l.setFlags || l.setRelationships || l.items) m.apply(`${o.script}#${l.id ?? k}`, l);
          if (l.choices) { const flag = o.script === 'dlg.m12_calloway' ? (wire ? 'flag.branch_a_wire' : 'flag.branch_a_burned') : wire ? PICK[o.script] : null; const c = (flag && l.choices.find((q) => q.setFlags?.includes(flag))) ?? l.choices.find((q) => !q.setFlags?.length && !q.if) ?? l.choices[0]; m.apply(`${o.script}#${l.id ?? k}`, c); log.push(c.text); } }
        if (o.onComplete) m.apply(`${o.id} done`, o.onComplete); }
      const leads = d.objectives.filter((o) => o.type === 'switch_to').map((o) => o.character ?? o.target), lead = leads.at(-1) ?? d.playAs; if (T.party.activeId !== lead) await m.host.switchLead(lead, null, 'hard');
      let last = [...d.objectives].reverse().map((o) => m.where(o.place ?? o.to ?? o.at ?? o.marker ?? '')).find(Boolean); // not within 50 m of where a side job begins by itself, else the nearest street corner that is: Teddy stood in the start of one, and it had begun before he was on his way
      const autos = [...m.missions.values()].filter((x) => x.kind === 'side' && x.start?.type === 'auto').map((x) => m.where(x.start.at ?? x.start.marker)).filter(Boolean), quiet = (q) => autos.every((w) => Math.hypot(w.x - q.x, w.z - q.z) > 50);
      if (last && !quiet(last)) { const th = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`, corners = []; for (let n = 24; n <= 44; n++) for (const a of ['5th', '6th', '7th', '8th', '9th']) { const w = m.where(`W ${th(n)} St & ${a} Ave`); if (w && quiet(w)) corners.push(w); }
        const by = (q) => Math.hypot(q.x - last.x, q.z - last.z); corners.sort((a, b) => by(a) - by(b)); if (corners[0]) last = corners[0]; }
      if (last) { T.player.teleport(last.x, T.player.pos.y + 1.5, last.z, 0); T.player.active = false; } // (stood on the ground below, once there is ground)
      m.active.idx = d.objectives.length; m.finish(true); for (let i = 0; i < 200 && !T.player.active; i++) await wait(100);
      // on the sidewalk's own height: the lowest floor under the sky there, looked for until the street is built. (Stored in mid-air, Teddy was put waist-deep in 31st Street)
      let y = null; const w0 = performance.now(); while (y === null && performance.now() - w0 < 90000) { let top = 60; for (let k = 0; k < 8; k++) { const h = T.physics.ray(T.player.pos.x, top, T.player.pos.z, 0, -1, 0, 90, T.player.collider); if (h === null) break; y = top - h; top = y - 0.4; } if (y === null) await wait(100); }
      // and on a clear bit of it: on the sidewalk, with nothing within 0.9 m (against the station house's front Teddy could not take a step), nearest to the place
      const c = T.player.collider, X = T.player.pos.x, Z = T.player.pos.z, floor = (x, z) => { const h = T.physics.ray(x, y + 1.7, z, 0, -1, 0, 4, c); return h === null ? null : y + 1.7 - h; }; let best = null;
      for (let r = 0; r <= 30 && !best && y !== null; r += 0.75) for (let k = 0; k < (r ? 20 : 1) && !best; k++) { const x = X + Math.sin(k * Math.PI / 10) * r, z = Z + Math.cos(k * Math.PI / 10) * r, g = floor(x, z); if (g === null || Math.abs(g - y) > 1.5 || T.physics.ray(x, g + 0.5, z, 0, 1, 0, 90, c) !== null || Math.abs(90 - (T.physics.ray(x, g + 90, z, 0, -1, 0, 95, c) ?? 0)) > 0.3) continue; // (the open street: 60 m off is somebody's cellar as often as not)
        let ok = true; for (let a = 0; a < 12 && ok; a++) { const dx = Math.sin(a * Math.PI / 6), dz = Math.cos(a * Math.PI / 6); for (const h of [0.35, 0.9, 1.5]) if (T.physics.ray(x, g + h, z, dx, 0, dz, 0.9, c) !== null) ok = false; const q = floor(x + dx * 0.8, z + dz * 0.8); if (q === null || Math.abs(q - g) > 0.2) ok = false; } if (ok) best = { x, z, y: g, r }; }
      if (best) { T.player.teleport(best.x, best.y + 0.1, best.z, 0); for (let i = 0; i < 100 && !T.player.active; i++) await wait(100); await wait(1200); }
      const under = T.physics.ray(T.player.pos.x, T.player.pos.y + 0.5, T.player.pos.z, 0, -1, 0, 3, T.player.collider);
      return { id: d.id, lead, log, at: last && [Math.round(last.x), Math.round(last.z)], waited: Math.round((performance.now() - w0) / 1000), stands: T.player.active, y: +T.player.pos.y.toFixed(2), clear: best ? +best.r.toFixed(1) : 'NO CLEAR SPOT', overGround: under === null ? 'NO GROUND' : +(under - 0.5).toFixed(2) };
    }, [n, wire, PICK]);
    console.log(`M${n}`, JSON.stringify(got)); if (got.overGround === 'NO GROUND' || !got.stands || got.clear === 'NO CLEAR SPOT') { console.log('FAIL he has no ground, or no room', JSON.stringify(await p.evaluate(() => { const T = window.__T74, P = T.player.pos, S = T.world.manifest.chunkSize, key = `${Math.floor(P.x / S)}_${Math.floor(P.z / S)}`, c = T.world.chunks?.get?.(key), h = T.physics.chunks?.get?.(key); return { key, me: [P.x, P.y, P.z], cam: T.camera.position.toArray().map(Math.round), screen: T.screen, mode: T.mode, active: T.player.active, frames: T.drawnFrames, world: c && Object.fromEntries(Object.entries(c).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v))), inPhysics: h ? { queued: h.queued, colliders: !!h.colliders, pieces: h.pieces?.length ?? null } : null, queue: T.physics.queue?.length, compact: T.physics.compactQ?.length, idle: T.world.idle }; }))); console.log(await why()); process.exit(1); }
    // the proof: two game seconds of a key take him off the spot
    const a = await p.evaluate(() => { const q = window.__T74.player.pos; return [q.x, q.z]; }); let gone = 0; for (const k of ['KeyW', 'KeyS', 'KeyD', 'KeyA']) { await p.keyboard.down(k); await p.evaluate(async () => { const g = window.__T74.gameplay.g, t = g.time, w = performance.now(); while (g.time - t < 2 && performance.now() - w < 20000) await new Promise((r) => setTimeout(r, 50)); }); await p.keyboard.up(k); gone = await p.evaluate(([x, z]) => Math.hypot(window.__T74.player.pos.x - x, window.__T74.player.pos.z - z), a); if (gone > 0.8) break; } if (gone <= 0.8) { console.log(`FAIL he can't leave the spot (${gone.toFixed(2)} m, screen ${await p.evaluate(() => window.__T74.screen)})`, await why()); process.exit(1); } for (let i = 0; i < 6 && (await p.evaluate(() => window.__T74.screen)) !== 'play'; i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(500); }
    if (n + 1 < Number(FROM)) continue;
    // written by the game itself, as it does when the page is left; then read back out of the browser's store
    await p.waitForTimeout(1500); await p.evaluate(() => { const m = window.__T74.missions, st = m.host.state().missions; if (m.active) m.abandon(); for (const k in st) if (st[k] === 'active') st[k] = 'available'; const T = window.__T74, g = m.storyGap(); if (g) { T.worldClock.date = g.date; T.worldClock.minutes = g.minutes; } }); await p.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await p.waitForTimeout(1500);
    const save = await p.evaluate(() => new Promise((res, rej) => { const o = indexedDB.open('t74-saves'); o.onerror = () => rej(o.error); o.onsuccess = () => { const t = o.result.transaction(['pointers', 'blobs']); const q = t.objectStore('pointers').getAll(); q.onsuccess = () => { const l = q.result.sort((a, b) => b.meta.savedAt.localeCompare(a.meta.savedAt))[0], r = t.objectStore('blobs').get(l.blob); r.onsuccess = () => res(JSON.parse(r.result.json)); }; }; }));
    const f = path.join(OUT, `before_M${n + 1}_${BRANCH}.json`); fs.writeFileSync(f, asFile(save)); const N = save.narrative;
    console.log(`  → ${f} ${fs.statSync(f).size} B; ${save.label}; act ${N.act}; flags ${Object.keys(N.flags).join(' ')}; money ${JSON.stringify(Object.fromEntries(Object.entries(save.party.characters).map(([k, v]) => [k.slice(5), v.money])))}; gameplay wallets ${JSON.stringify(save.sections.gameplay?.data?.leads ? Object.fromEntries(Object.entries(save.sections.gameplay.data.leads).map(([k, v]) => [k.slice(5), v.money])) : Object.keys(save.sections))}`);
  }
  await b.close(); kill(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
