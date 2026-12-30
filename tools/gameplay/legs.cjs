/**
 * How the story bot gets about when it has to PLAY (storyRun.cjs with BOT_PLAY=1): on foot with W, Shift and Space along the
 * route the HUD draws, in through real doors with E, up in the real elevator, in a car with the sim's debug driver at the
 * wheel, and in a fist fight with V. What it cannot do comes back { ok: false, why }, and the caller counts a skipped step.
 *
 * What is not a player's hand: the camera is turned by script once a frame (a mouse would do it), and the car is driven by
 * the sim (AI-driven: streets, lights and traffic as any cab, no jump).
 */
module.exports = function legs({ p, ev, sleep, gameT, tap, draw, stopped = null, snap: shoot = null }) {
  /** the pilot in the page: picks the way each frame and turns the camera to it; the keys are pressed from outside */
  const install = async () => { await ev((src) => { window.__sidewalk ??= (0, eval)(`(${src})`); }, require('./sidewalk.cjs').toString()); return ev(() => {
    if (window.__pilot) return true;
    const T = window.__T74, A = (window.__pilot = { on: false, target: null, radius: 2, path: 0, d: 1e9, done: false, turn: 0, turnUntil: 0, moved: 0 });
    const clear = (P, a, L) => { const dx = -Math.sin(a), dz = -Math.cos(a), c = T.player.collider; for (const h of [0.45, 1.2]) if (T.physics.ray(P.x, P.y + h, P.z, dx, 0, dz, L, c) !== null) return false; return true; };
    // `along`: the way is walked in its order, never on to a piece of it more than 3 m further on: a stair that turns back under the hall lay nearer than the next step (M29, the way to the boiler)
    const been = new WeakMap(); const ahead = (pts, x, z, m, along = false) => {
      let bi = 0, bt = 0, bd = 1e9; const i0 = along ? Math.max(0, (been.get(pts) ?? 0) - 4) : 0; let far = 0;
      for (let i = i0; i + 3 < pts.length; i += 2) { if (along && i > (been.get(pts) ?? 0)) { far += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]); if (far > 3) break; } const dx = pts[i + 2] - pts[i], dz = pts[i + 3] - pts[i + 1], t = Math.max(0, Math.min(1, ((x - pts[i]) * dx + (z - pts[i + 1]) * dz) / (dx * dx + dz * dz || 1e-9))), d = Math.hypot(pts[i] + dx * t - x, pts[i + 1] + dz * t - z); if (d < bd) { bd = d; bi = i; bt = t; } }
      if (along) been.set(pts, bi); let left = m; for (let i = bi, t = bt; i + 3 < pts.length; i += 2, t = 0) { const dx = pts[i + 2] - pts[i], dz = pts[i + 3] - pts[i + 1], L = Math.hypot(dx, dz), rest = L * (1 - t); if (rest >= left) { const u = t + left / (L || 1e-9); return [pts[i] + dx * u, pts[i + 1] + dz * u]; } left -= rest; }
      return [pts[pts.length - 2], pts[pts.length - 1]];
    };
    const up = (x, z) => { const y = T.player.pos.y, d = T.physics.ray(x, y + 3, z, 0, -1, 0, 6, T.player.collider); return d === null ? null : y + 3 - d; };
    /** indoors: round the furniture, as anybody would. A search over the floor, 0.35 m apart, on what the physics world says is bare floor;
     *  the points to walk by, or null when there is no way (a shut door) */
    A.way = (t, R = 1) => A.search(t, R, false) ?? A.search(t, R, true); // over a gate or a turnstile only when there is no way round
    // `reach`: when the spot itself is a table or a booth, the nearest bare floor within so far of it will do. One search, not one per spot round it: that
    // stood the page still for four minutes in Grand Central (M24 run 9). 12 s at most (20 over several floors), then the best it has
    A.search = (t, R, hops, reach = 2.5) => {
      /* a shut door inside a house opens by itself as he comes up to it, unless it is locked: no wall (M19, the cellar) */
      const shut = new Set(), W = T.physics.world, R3 = T.RAPIER, dn = { x: 0, y: 0, z: 0 }, ray3 = R3 && new R3.Ray({ x: 0, y: 0, z: 0 }, dn); for (const L of T.interiors?.live.values() ?? []) for (const d of L.doors ?? []) if (d.collider && !d.locked && !d.out.street) shut.add(d.collider.handle);
      const cast = !shut.size || !ray3 ? (...a) => T.physics.ray(...a) : (x, y, z, dx, dy, dz, m, c) => { const h0 = T.physics.ray(x, y, z, dx, dy, dz, m, c); if (h0 === null) return null; Object.assign(ray3.origin, { x, y, z }); Object.assign(ray3.dir, { x: dx, y: dy, z: dz }); const h = W.castRay(ray3, m, true, undefined, undefined, c, undefined, (k) => !shut.has(k.handle)); if (!h) return null; return Math.max(h0, h.timeOfImpact ?? h.toi); };
      const P = T.player.pos, deep = t.y !== undefined && Math.abs(t.y - P.y) > 1.5, G = 0.35, STEP = deep ? 0.4 : 0.3, /* a subway stair drops 0.23 m in a stride of 0.35, by whole steps up to 0.36 */ c = T.player.collider, /* with another floor to reach (a ramp down under a bridge), a spot is told from the one above it */ key = (i, j, y) => (i * 4096 + j) * 32 + (deep ? Math.max(0, Math.min(31, Math.round((y - P.y) / 2.2) + 16)) : 0), floor = (x, y, z) => { const d = cast(x, y + 1.6, z, 0, -1, 0, 2.2, c); return d === null ? null : y + 1.6 - d; };
      const known = new Map(), T0 = performance.now(), free = (x, y, z) => { const k = `${Math.round(x * 20)},${Math.round(z * 20)},${Math.round(y * 5)}`; let v = known.get(k); if (v === undefined) known.set(k, (v = bare(x, y, z))); return v; };
      // from one room of a house to another the way is in the house, not round the block
      let B = null; { const w = T.interiors?.inside(P.x, P.y, P.z), L = w && T.interiors.live.get(w.interiorId); if (L) { const q = [1e9, 1e9, -1e9, -1e9]; for (const c of L.built.cells) for (const [u, v] of [[0, 2], [0, 5], [3, 2], [3, 5]]) { const o = new T.THREE.Vector3(c.box[u], 0, c.box[v]).applyMatrix4(L.matrix); q[0] = Math.min(q[0], o.x - 1); q[1] = Math.min(q[1], o.z - 1); q[2] = Math.max(q[2], o.x + 1); q[3] = Math.max(q[3], o.z + 1); } if (t.x > q[0] && t.x < q[2] && t.z > q[1] && t.z < q[3]) B = q; } }
      const bare = (x, y, z) => { if (B && (x < B[0] || z < B[1] || x > B[2] || z > B[3])) return null; const f = floor(x, y, z); if (f === null || Math.abs(f - y) > STEP) return null; for (const [a, b] of [[0.27, 0], [-0.27, 0], [0, 0.27], [0, -0.27]]) { const q = floor(x + a, f, z + b); if (q === null || Math.abs(q - f) > STEP) return null; } return f; };
      /* a building is a hollow shell: the floor inside it counts as bare, and he hung on its corner at Herald Square (M5, four runs). So nothing may stand between two steps, nor closer than his shoulder beyond */
      const wall = (x, y, z, a, b) => { const L = Math.hypot(a, b), h = cast(x, y + 0.9, z, a / L, 0, b / L, L * G + 0.25, c); if (h !== null && h > 0.01) return true; /* a stair's rail: the ray at 0.9 m went over it on the way down (the Corwin's cellar) */ const r = cast(x, y + 0.6, z, a / L, 0, b / L, L * G + 0.2, c); return r !== null && r > 0.01; };
      let y0 = floor(P.x, P.y, P.z) ?? P.y; if (Math.abs(y0 - P.y) > 0.4) y0 = P.y;
      const open = [[0, 0, 0, y0]], less = (a, b) => open[a][0] < open[b][0], swap = (a, b) => { const q = open[a]; open[a] = open[b]; open[b] = q; }, put = (e) => { open.push(e); let k = open.length - 1; while (k && less(k, (k - 1) >> 1)) { swap(k, (k - 1) >> 1); k = (k - 1) >> 1; } }, take = () => { const top = open[0], e = open.pop(); if (open.length) { open[0] = e; for (let k = 0; ;) { let m = k; for (const c of [2 * k + 1, 2 * k + 2]) if (c < open.length && less(c, m)) m = c; if (m === k) break; swap(k, m); k = m; } } return top; }, seen = new Map([[key(2048, 2048, y0), { g: 0, from: null, i: 0, j: 0, y: y0 }]]), h = (i, j) => Math.hypot(P.x + i * G - t.x, P.z + j * G - t.z) / G; let end = null, near = null, nd = 1e9, n = 0;
      while (open.length && n++ < (deep ? 700000 : 24000) && ((n & 255) || performance.now() - T0 < (deep ? 20000 : 12000))) {
        const [, i, j, y] = take(); const me = seen.get(key(i + 2048, j + 2048, y)); if (!me || me.done) continue; me.done = true;
        const d = h(i, j) * G + /* the spot itself, not the street over it: M23's passage was 'reached' on W 34th St above it */ (t.y !== undefined ? Math.max(0, Math.abs(y - t.y) - (deep ? 0 : 0.6)) * 4 : 0); if (d < nd) { nd = d; near = me; } if (d < Math.max(0.4, R * 0.8)) { end = me; break; }
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const I = i + a, J = j + b, f0 = deep ? free(P.x + I * G, y, P.z + J * G) : 0; if (f0 === null) continue; const k = key(I + 2048, J + 2048, f0), g = me.g + Math.hypot(a, b), was = seen.get(k); if (was && was.g <= g) continue; const f = deep ? f0 : was ? was.y : free(P.x + I * G, y, P.z + J * G); if (f === null || wall(P.x + i * G, y, P.z + j * G, a, b)) continue; seen.set(k, { g, from: me, i: I, j: J, y: f }); put([g + h(I, J), I, J, f]); }
        // over what a player jumps: a turnstile, a gate or a bar up to 1.35 m, not deeper than 1.2 m, with bare floor behind it. Dear, so he goes round where he can
        if (hops) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (free(P.x + (i + a) * G, y, P.z + (j + b) * G) !== null || cast(P.x + i * G, y + 1.5, P.z + j * G, a, 0, b, 5 * G, c) !== null) continue;
          for (let m = 2; m <= Math.ceil(1.6 / G); m++) { const I = i + a * m, J = j + b * m, f = free(P.x + I * G, y, P.z + J * G); if (f === null) continue; const k = key(I + 2048, J + 2048, f), g = me.g + m + 14, was = seen.get(k); if (!was || was.g > g) { seen.set(k, { g, from: me, i: I, j: J, y: f, hop: true }); put([g + h(I, J), I, J, f]); } break; } }
      }
      A.last = { n, ms: Math.round(performance.now() - T0), nd: +nd.toFixed(1), at: near && [P.x + near.i * G, near.y, P.z + near.j * G].map((v) => +v.toFixed(1)), to: [t.x, t.y, t.z].map((v) => +(v ?? 0).toFixed(1)) }; if (!end && reach > 2.5 && near && nd < reach && Math.abs(near.y - t.y) < 0.6) end = near; if (!end && nd < 2.5 && near) { const x = P.x + near.i * G, z = P.z + near.j * G, L = Math.hypot(t.x - x, t.z - z) || 1; if (cast(x, near.y + 1.5, z, (t.x - x) / L, 0, (t.z - z) / L, Math.max(0.1, L - 0.2), c) === null) end = near; } if (!end) return null; A.end = { x: P.x + end.i * G, y: end.y, z: P.z + end.j * G }; const pts = []; A.hops = []; for (let q = end; q; q = q.from) { pts.unshift(P.x + q.i * G, P.z + q.j * G); if (q.hop) A.hops.push([P.x + q.from.i * G, P.z + q.from.j * G, P.x + q.i * G, P.z + q.j * G]); } return pts.length >= 4 ? pts : null; };
    let last = null; const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    /** on the way along a street and in a shop all of a sudden (an open door beside the sidewalk): out of it again by its door. M24: four runs ended in a tailor's on W 30th */
    const strayed = (P) => { const I = T.interiors, w = I?.inside(P.x, P.y, P.z); if (!w) { A.out = null; return null; } if (A.out?.id !== w.interiorId || (T.gameplay?.g?.time ?? 0) > A.out.until) { const e = I.entrance(w.interiorId); if (!e) return null; const d = I.streetDoors(w.interiorId).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0] ?? e, L = Math.hypot(e.x - d.x, e.z - d.z) || 1, out = { x: e.x + (e.x - d.x) / L, z: e.z + (e.z - d.z) / L }; A.out = { id: w.interiorId, until: (T.gameplay?.g?.time ?? 0) + 8, to: out, pts: A.way(out, 0.8) }; A.street = null; } return A.out.pts ? ahead(A.out.pts, P.x, P.z, 0.5) : [A.out.to.x, A.out.to.z]; };
    const step = () => {
      requestAnimationFrame(step); if (!A.on) { last = null; return; }
      const P = T.player.pos, t = typeof A.target === 'function' ? A.target() : A.target; if (!t) return;
      if (last) { const m = Math.hypot(P.x - last.x, P.z - last.z); if (m < 5) { A.path += m; A.moved += m; } } last = { x: P.x, z: P.z };
      A.d = Math.hypot(t.x - P.x, t.z - P.z); if (A.d < A.radius && (t.y === undefined || Math.abs(t.y - P.y) < 2)) { A.done = true; return; }
      const now0 = T.gameplay?.g?.time ?? 0; // walking, and still at the same corner after 20 s (two aims that take turns, M13 at 40th & 6th: 15 minutes): along the drawn route for a while, as it is
      if (!A.mark || now0 - A.mark.t > 20 || now0 < A.mark.t) { if (A.mark && now0 > A.mark.t && now0 - A.mark.t < 40 && A.path - A.mark.path > 12 && Math.hypot(P.x - A.mark.x, P.z - A.mark.z) < 7) { A.plainUntil = now0 + 18; A.street = null; A.out = null; } A.mark = { t: now0, x: P.x, z: P.z, path: A.path }; }
      const r = T.ui?.model?.route?.pts, routed = A.useRoute && !A.arrived && r && r.length >= 4 && A.d > 14 && Math.hypot(r[r.length - 2] - t.x, r[r.length - 1] - t.z) < 60, near = !A.pts && A.d < 32 && !T.interiors?.inside(P.x, P.y, P.z) && (A.nearT ?? 0) < (T.gameplay?.g?.time ?? 0) ? ((A.nearT = (T.gameplay?.g?.time ?? 0) + 3), (A.pts = A.way(t, Math.max(A.radius, 0.6)))) : null, q = A.pts ? ahead(A.pts, P.x, P.z, T.interiors?.inside(P.x, P.y, P.z) ? 0.5 : 0.9, !!T.interiors?.inside(P.x, P.y, P.z)) /* indoors close along the way: with 0.9 m he cut the corner onto the Arden's back stairs and never got through the opening beside them (M23 o2) */ : routed ? (Math.hypot(r[r.length - 2] - P.x, r[r.length - 1] - P.z) < 5 && (A.arrived = true), strayed(P) ?? ((A.plainUntil ?? 0) > now0 ? ahead(r, P.x, P.z, 7) : window.__sidewalk(A.street ??= {}, P, r, up))) : [t.x, t.z];
      A.q = q; const want = Math.atan2(-(q[0] - P.x), -(q[1] - P.z)), now = T.gameplay?.g?.time ?? 0; let yaw = want;
      if (now < A.turnUntil) yaw = want + A.turn; // backing out of a corner
      else if (!A.pts) for (const o of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.45, -1.45, 1.9, -1.9]) { const a = want + (A.side < 0 ? -o : o); if (clear(P, a, Math.min(1.7, Math.max(0.6, A.d)))) { yaw = a; if (o) A.side = Math.sign(o) * (A.side < 0 ? -1 : 1); break; } }
      T.orbit.yaw += Math.max(-0.5, Math.min(0.5, wrap(yaw - T.orbit.yaw))); T.orbit.pitch = -0.05;
    }; step(); return true;
  }); };
  const where = () => ev(() => { const T = window.__T74, P = T.player.pos, n = T.interiors?.inside(P.x, P.y, P.z); return { x: P.x, y: P.y, z: P.z, in: n ? { id: n.interiorId, unit: n.unit, cell: n.cell } : null, car: !!T.driving?.driving, active: T.player.active }; });

  /** On foot to a point. `stop`: over early (the step went on by itself). */
  const walkTo = async (t, { radius = 2, budget = null, run = true, stop = null, route = true } = {}) => {
    await install(); budget ??= Math.max(420, Math.round(1.5 * Math.hypot(t.x - (await where()).x, t.z - (await where()).z))); // the time a long way takes: Delroy stands 940 m off as the crow flies, and 420 s ran out 101 m before him
    await draw(false); const g0 = await gameT(), w0 = Date.now();
    await ev(([q, r, u]) => { const A = window.__pilot, P = window.__T74.player.pos; Object.assign(A, { on: true, target: q, radius: r, path: 0, moved: 0, done: false, turnUntil: 0, side: 1, useRoute: u, pts: null, street: null, nearT: 0, arrived: false }); if (window.__T74.interiors?.inside(P.x, P.y, P.z)) A.pts = A.way(q, r); }, [t, radius, route]);
    await p.keyboard.down('KeyW'); let mid = false, out = 0, foughtOff = 0, tr = 0, shift = false, tG = g0, stuck = 0, S = null, seenT = g0, seenAt = Date.now();
    try {
      while ((await gameT()) - g0 < budget && Date.now() - w0 < budget * 4000) {
        await sleep(400); if (stop && await stop()) return { ok: true, early: true, path: Math.round((await ev(() => window.__pilot.path)) ?? 0), s: Math.round((await gameT()) - g0) };
        S = await ev(() => { const A = window.__pilot; return { hop: !!A.pts && (A.hops ?? []).some((q) => { const P = window.__T74.player.pos; return Math.hypot(q[0] - P.x, q[1] - P.z) < 0.9 && Math.hypot(q[2] - P.x, q[3] - P.z) > 0.6; }), done: A.done, d: A.d, path: A.path, moved: A.moved, people: (() => { const T = window.__T74, P = T.player.pos, y = T.orbit.yaw, fx = -Math.sin(y), fz = -Math.cos(y); for (const q of T.sim?.peds ?? []) { const dx = q.x - P.x, dz = q.z - P.z, a = dx * fx + dz * fz; if (a > -0.5 && a < 11 && Math.abs(dx * fz - dz * fx) < 2) return true; } return false; })() }; }); if (process.env.BOT_TRACE && Date.now() - tr > 5000) { tr = Date.now(); console.log('  trace', JSON.stringify(await ev(() => { const A = window.__pilot, P = window.__T74.player.pos; return [+P.x.toFixed(0), +P.y.toFixed(1), +P.z.toFixed(0), +(window.__T74.gameplay?.g?.time ?? 0).toFixed(1), window.__T74.screen ?? '', `${window.__T74.worldClock?.weather ?? ''} ${(window.__T74.weather?.rain ?? -1).toFixed(2)}`, 'to', +A.d.toFixed(0), 'path', +A.path.toFixed(0), 'side', A.street?.walk ?? 0, 'piece', A.street?.at ?? '-', A.pts ? 'way' : '', 'aim', (A.q ?? []).map((v) => +v.toFixed(0)), 'route', (window.__T74.ui?.model?.route?.pts ?? []).slice(0, 14).map((v) => +v.toFixed(0))]; }))); } if (S.hop) await tap('Space'); if (S.done) return { ok: true, path: Math.round(S.path), s: Math.round((await gameT()) - g0) }; if (process.env.BOT_LINES && shoot && route && S.path > 90 && !mid) { mid = true; await p.keyboard.up('KeyW'); await draw(true); await sleep(6000); await shoot('on the way'); await draw(false); await p.keyboard.down('KeyW'); }
        { const now = await gameT(); if (now !== seenT) { seenT = now; seenAt = Date.now(); } else if (stopped && Date.now() - seenAt > 15000) { await p.keyboard.up('KeyW'); await stopped(`${S.d.toFixed(0)} m to go`); await p.keyboard.down('KeyW'); await draw(false); seenAt = Date.now(); } }
        // somebody of the street comes at him on the way (a mugger in a doorway): he fights it out, as anybody would, and walks on
        if (route && foughtOff < 4 && (await ev(() => { const g = window.__T74.gameplay.g, P = window.__T74.player.pos; return !!g.inFight && [...g.ai.agents.values()].some((a) => a.alive && !a.knockedOut && !a.wounded && a.faction !== 'muscle' && a.faction !== 'police' && !['flee', 'surrender', 'idle'].includes(a.state) && Math.hypot(a.pos[0] - P.x, a.pos[2] - P.z) < 9); })) === true) {
          foughtOff++; await p.keyboard.up('KeyW'); if (shift) { shift = false; await p.keyboard.up('ShiftLeft'); } const f = await fight({ budget: 45, stop: async () => (await ev(() => !window.__T74.gameplay.g.inFight)) === true }); console.log(`  attacked on the way: ${f.ok ? 'fought off' : f.why}, ${f.blows} blows, ${f.shots} shots, health ${f.hp}`); await draw(false);
          await ev(([q, r, u]) => { Object.assign(window.__pilot, { on: true, target: q, radius: r, moved: 0, done: false, turnUntil: 0, side: 1, useRoute: u, pts: null, street: null, nearT: 0, arrived: false }); }, [t, radius, route]); await p.keyboard.down('KeyW'); tG = await gameT(); continue; }
        const far = run && S.d > 18 && !S.people; /* nobody runs people over: ten reports of assault on the way to Delroy */ if (far !== shift) { shift = far; await p.keyboard[far ? 'down' : 'up']('ShiftLeft'); }
        const g = await gameT(); if (g - tG > 3) { if (S.moved < 0.8 && route) { // he has strayed into a shop by its open door and walks at its back wall: out again, as anybody would, and on (Sal's Flowers, 28th St: twenty minutes)
            const w = await where(); const there = w.in ? await ev(([x, z]) => window.__T74.interiors?.inside(x, window.__T74.player.pos.y, z)?.interiorId ?? null, [t.x, t.z]) : null; if (w.in && !w.car && out < 6 && there !== w.in.id /* (where he is going is in this very house: the passage under Herald Square) */) { out++; await p.keyboard.up('KeyW'); if (shift) { shift = false; await p.keyboard.up('ShiftLeft'); } const x = await goOut(); console.log(`  strayed into ${w.in.id}, ${x.ok ? 'out again' : `could not get out: ${x.why}`}`); await draw(false);
              await ev(([q, r, u]) => { Object.assign(window.__pilot, { on: true, target: q, radius: r, moved: 0, done: false, turnUntil: 0, side: 1, useRoute: u, pts: null, street: null, nearT: 0, arrived: false }); }, [t, radius, route]); await p.keyboard.down('KeyW'); tG = await gameT(); continue; } }
          if (S.moved < 0.8) { stuck++; const way = await ev((k) => { const A = window.__pilot; A.turn = (k % 2 ? 1 : -1) * (1.7 + 0.3 * (k % 4)); A.turnUntil = window.__T74.gameplay.g.time + 1 + 0.5 * (k % 4); A.side = k % 2 ? 1 : -1; if (A.pts || A.d < 17 || A.arrived) { A.pts = A.way(A.target, A.radius); A.nearT = 0; } else A.street = null; if (A.pts && k % 3) A.turnUntil = 0; return !!A.pts; }, stuck); if (way !== true) await tap('Space'); if (stuck > 14) return { ok: false, why: `stuck ${S.d.toFixed(1)} m short`, path: Math.round(S.path) }; } await ev(() => { window.__pilot.moved = 0; }); tG = g; }
      }
      return { ok: false, why: `${S?.d?.toFixed(0)} m short after ${budget} game s`, path: Math.round(S?.path ?? 0) };
    } finally { await p.keyboard.up('KeyW'); if (shift) await p.keyboard.up('ShiftLeft'); await ev(() => { window.__pilot.on = false; }); }
  };

  /** The elevator to the floor at height `y`, as a player takes it: to its doors, E, the floor in the list. */
  /** down or up on foot, by the ramps and stairs of the house, when there is one way without a shut door */
  const onFoot = async (pt) => ev((t) => { const A = window.__pilot; if (!A?.way) return null; // its middle may be a booth or a table: bare floor round it then
    return A.search(t, 1.5, false, 5) || A.search(t, 1.5, true, 5) ? { ...A.end } : null; }, pt);
  const ride = async (y) => {
    const bank = await ev((y) => { const T = window.__T74, P = T.player.pos; let best = null; for (const b of T.elevators?.d?.banks?.() ?? []) { const near = (h) => b.stops.reduce((bi, s, i) => (Math.abs(s.y - h) < Math.abs(b.stops[bi].y - h) ? i : bi), 0), from = near(P.y), to = near(y), r = b.d / 2 + 0.7, x = b.x - Math.sin(b.yaw) * r, z = b.z - Math.cos(b.yaw) * r, d = Math.hypot(x - P.x, z - P.z); if (Math.abs(b.stops[to].y - y) < 2 && (!best || d < best.d)) best = { x, z, d, from, to, label: String(b.stops[to].label), toY: b.stops[to].y, n: b.stops.length }; } return best; }, y);
    if (!bank) return { ok: false, why: 'no elevator here that goes there' }; if (bank.from === bank.to) return Math.abs((await where()).y - y) < 2 ? { ok: true } : { ok: false, why: 'no elevator here that goes there' };
    const w = await walkTo({ x: bank.x, z: bank.z }, { radius: 0.7, budget: 90, run: false, route: false }); if (!w.ok) return { ok: false, why: `elevator doors: ${w.why}` };
    for (let i = 0; i < 6 && !(await ev(() => window.__T74.elevators?.prompt?.() ?? null)); i++) await sleep(500);
    await tap('KeyE'); await sleep(1200);
    if (bank.n > 2) { let ok = false; for (let k = 0; k < 16 && !ok; k++) { if (k) await sleep(700); ok = await ev((l) => { const b = [...document.querySelectorAll('.u-choices .ch-btn')].find((x) => x.textContent.trim().replace(/^\d+\.?\s*/, '') === l || x.textContent.trim().endsWith(l)); if (b) b.click(); return !!b; }, bank.label); } if (!ok) return { ok: false, why: `floor ${bank.label} not offered` }; }
    for (let k = 0; k < 40; k++) { await sleep(500); if (Math.abs((await where()).y - bank.toY) < 1.2 && !(await ev(() => !!window.__T74.elevators?.busy))) return { ok: true, note: `elevator to ${bank.label}; ` }; }
    return { ok: false, why: 'the elevator did not arrive' };
  };

  /** Where a room is once its building is live: a clear point of it, else null. */
  const roomPoint = (ref) => ev((r) => { const T = window.__T74, I = T.interiors, V = T.THREE.Vector3; for (const [id, L] of I.live) { const c = L.built.cells.filter((q) => q.unit === r || q.name === r || (id === r && !q.unit && !q.variant)); if (!c.length) continue; if (id === r) { const d = I.streetDoors(id)[0], g = d ? c.filter((q) => { const v = new V((q.box[0] + q.box[3]) / 2, q.box[1], (q.box[2] + q.box[5]) / 2).applyMatrix4(L.matrix); return Math.abs(v.y - d.y) < 1.5; }) : []; if (g.length) c.splice(0, c.length, ...g); } c.sort((a, b) => (b.box[3] - b.box[0]) * (b.box[5] - b.box[2]) - (a.box[3] - a.box[0]) * (a.box[5] - a.box[2])); const b = c[0].box, v = new V((b[0] + b[3]) / 2, b[1] + 0.05, (b[2] + b[5]) / 2).applyMatrix4(L.matrix); return { x: v.x, y: v.y, z: v.z, cell: c[0].name }; } return null; }, ref);
  /** bare floor inside a cell, nearest its middle (the middle of room 1112 is under a bed, and the nearest floor to that was next door) */
  const bareIn = (ref) => ev((r) => { const T = window.__T74, V = T.THREE.Vector3, P = T.player.pos; for (const [id, L] of T.interiors.live) for (const c of L.built.cells) { if (c.variant || (c.name !== r && c.unit !== r)) continue; const b = c.box; let best = null, bd = 1e9;
    const floor = (x, y, z) => { const d = T.physics.ray(x, y + 1.6, z, 0, -1, 0, 2.2, T.player.collider); return d === null ? null : y + 1.6 - d; };
    for (let x = b[0] + 0.4; x < b[3] - 0.35; x += 0.3) for (let z = b[2] + 0.4; z < b[5] - 0.35; z += 0.3) { const v = new V(x, b[1], z).applyMatrix4(L.matrix); let ok = true; for (const [i, j] of [[0, 0], [0.27, 0], [-0.27, 0], [0, 0.27], [0, -0.27]]) { const f = floor(v.x + i, v.y, v.z + j); if (f === null || Math.abs(f - v.y) > 0.2) { ok = false; break; } } if (!ok) continue; const d = Math.hypot(x - (b[0] + b[3]) / 2, z - (b[2] + b[5]) / 2); if (d < bd) { bd = d; best = { x: v.x, y: v.y, z: v.z }; } }
    if (best) return best; } return null; }, ref);
  const inRoom = (ref) => ev((r) => { const m = window.__T74.missions; return m.inInterior(r, m.host.player()); }, ref);

  /** Out of whatever building he is in, by its street door. */
  const goOut = async () => {
    let w = await where(); if (!w.in) return { ok: true }; const door = await ev((id) => { const T = window.__T74, d = T.interiors.streetDoors(id), P = T.player.pos; return d.sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0] ?? null; }, w.in.id); if (!door) return { ok: false, why: 'no street door' };
    const inId = w.in.id; let note = ''; if (Math.abs(door.y - w.y) > 2) { await install(); const q = await onFoot({ x: door.x, y: door.y, z: door.z }); if (q && !q.__err) { const u = await walkTo(q, { radius: 1.2, budget: 150, run: false, route: false }); if (!u.ok) return { ok: false, why: `up to the door: ${u.why}` }; note = 'up on foot; '; } else { const r = await ride(door.y); if (!r.ok) return r; note = r.note ?? ''; } }
    const a = await walkTo({ x: door.x, z: door.z }, { radius: 0.8, budget: 90, run: false, route: false }); if (!a.ok) return { ok: false, why: `the way out: ${a.why}` };
    if ((await ev(() => window.__T74.gameplay.g.contextAction()?.kind ?? null)) === 'door') { await tap('KeyE'); await sleep(3000); }
    w = await where(); if (w.in) { const out = await ev((id) => { const e = window.__T74.interiors.entrance(id); return e ? { x: e.x, z: e.z } : null; }, w.in.id); if (out) await walkTo(out, { radius: 0.9, budget: 30, run: false, route: false }); }
    if ((await where()).in) return { ok: false, why: 'could not get out of the door' };
    // and out of the doorway onto the sidewalk: from inside its recess nobody on the street is to be seen (M4: he walked into its side)
    const step = await ev(([d, id]) => { const T = window.__T74, e = T.interiors.entrance(id); if (!e) return null; const L = Math.hypot(e.x - d.x, e.z - d.z); if (L < 0.3) return null; return { x: e.x + (e.x - d.x) / L * 2.2, z: e.z + (e.z - d.z) / L * 2.2 }; }, [door, inId]); if (step) await walkTo(step, { radius: 0.9, budget: 12, run: false, route: false });
    return { ok: true, note };
  };

  /** Into a room by its street door, and to its floor. */
  const goIn = async (ref, opts = {}) => {
    if (await inRoom(ref)) return { ok: true, path: 0, s: 0, note: 'already in it; ' };
    const o = await where(), parent = await ev((r) => { const T = window.__T74, m = T.missions.roomOf?.(r); return m?.id ?? r; }, ref); let note = '', path = 0, s = 0;
    const pt0 = await roomPoint(ref), same = o.in && pt0 && Math.hypot(pt0.x - o.x, pt0.z - o.z) < 70 && (await ev(([id, r]) => { const L = window.__T74.interiors.live.get(id); return !!L?.built.cells.some((c) => c.unit === r || c.name === r) || id === r; }, [o.in.id, ref]));
    if (!same) {
      if (o.in) { const x = await goOut(); if (!x.ok) return x; note += x.note ?? ''; }
      const door = await ev((r) => { const w = window.__T74.missions.where(r); return w ? { x: w.x, z: w.z } : null; }, ref); if (!door) return { ok: false, why: 'no door known' };
      const w = await walkTo(door, { radius: 1.1, ...opts }); path += w.path ?? 0; s += w.s ?? 0; if (!w.ok) return { ...w, why: `to the door: ${w.why}` }; if (w.early) return { ok: true, early: true, path, s, note: 'dropped, the step was over; ' };
      let act = null; for (let i = 0; i < 8 && act !== 'door'; i++) { act = await ev(() => window.__T74.gameplay.g.contextAction()?.kind ?? null); if (act !== 'door') await sleep(500); }
      const label = await ev(() => window.__T74.gameplay.g.contextAction()?.label ?? null); if (!(await where()).in) await tap('KeyE'); /* (already through it: the key would walk him out again) */ for (let i = 0; i < 16 && !(await where()).in; i++) await sleep(500);
      if (!(await where()).in) { const inn = await ev((id) => window.__T74.interiors.streetDoors(id)[0] ?? null, parent); if (inn) await walkTo({ x: inn.x, z: inn.z }, { radius: 0.6, budget: 25, run: false, route: false }); }
      // the door stood open and the key shut it before his nose: once more
      if (!(await where()).in && (await ev(() => window.__T74.gameplay.g.contextAction()?.kind ?? null)) === 'door') { note += 'the key shut the open door, pressed again; '; await tap('KeyE'); await sleep(2500); const inn = await ev((id) => window.__T74.interiors.streetDoors(id)[0] ?? null, parent); if (inn && !(await where()).in) await walkTo({ x: inn.x, z: inn.z }, { radius: 0.6, budget: 25, run: false, route: false }); }
      // no prompt the first time (somebody in the doorway, a leaf still opening): a few steps back and at it again, as anybody would
      for (let again = 0; again < 2 && !(await where()).in; again++) {
        const P = await where(), back = { x: P.x + (P.x - door.x || 0.5) * 2, z: P.z + (P.z - door.z || 0.5) * 2 }; await walkTo(back, { radius: 1, budget: 10, run: false, route: false }); await walkTo(door, { radius: 0.8, budget: 30, run: false, route: false });
        let a2 = null; for (let i = 0; i < 10 && a2?.kind !== 'door'; i++) { a2 = await ev(() => { const c = window.__T74.gameplay.g.contextAction(); return c ? { kind: c.kind, label: c.label } : null; }); if (a2?.kind !== 'door') await sleep(500); }
        console.log(`  the door again: ${JSON.stringify(a2)} ${JSON.stringify(await where())}`); if (a2?.kind !== 'door') continue; await tap('KeyE'); for (let i = 0; i < 16 && !(await where()).in; i++) await sleep(500);
      }
      // no door at all: an open stair down from the sidewalk (Herald Square, set 4). He walks on by himself
      if (!(await where()).in && label === null) { for (let i = 0; i < 20 && !(await roomPoint(ref)); i++) await sleep(1000); const q = await roomPoint(ref), g = q && await onFoot(q); if (g && !g.__err) { const w = await walkTo(g, { radius: 1.5, budget: 120, run: false, route: false, stop: () => inRoom(ref) }); path += w.path ?? 0; } }
      if (!(await where()).in) return { ok: false, why: `the door ("${label}") did not let him in`, path }; note += `in by the door ("${label}"); `;
    }
    for (let i = 0; i < 20 && !(await roomPoint(ref)); i++) await sleep(1000);
    const pt = await roomPoint(ref); if (await inRoom(ref)) return { ok: true, path, s, note }; if (!pt) return { ok: false, why: 'the building has no such room', path };
    if (Math.abs(pt.y - (await where()).y) > 2) { await install(); let q = await onFoot(pt); for (let i = 0; i < 3 && (!q || q.__err); i++) { console.log(`  no way on foot yet: ${JSON.stringify([q, await ev(() => window.__pilot.last), await where()])}`); await sleep(2500); q = await onFoot(pt); } if (q && !q.__err) { note += 'down or up on foot; '; Object.assign(pt, q); } else { const r = await ride(pt.y); if (!r.ok) { if (await inRoom(ref)) return { ok: true, path, s, note }; return { ...r, path }; } note += r.note ?? ''; } }
    const w = await walkTo(pt, { radius: 1.5, budget: 90, run: false, route: false, stop: () => inRoom(ref) }); path += w.path ?? 0; s += w.s ?? 0;
    return (await inRoom(ref)) ? { ok: true, path, s, note } : { ok: false, why: `inside, but not in the room (${w.why ?? 'walked to its middle'})`, path };
  };

  /** What the step wants used, by hand (M19: the main switch at the top of the shaft): to its foot, up the ladder with W, to the thing, E. */
  const useThing = async () => {
    let note = ''; const spot = () => ev(() => { const T = window.__T74, u = T.missions.useWanted, P = T.player.pos, i = T.interiors.inside(P.x, P.y + 1, P.z); if (!u || !i) return null; const m = T.interiors.markers(i.interiorId).find((q) => q.name === u.marker); return m ? { x: m.x, y: m.y - 1.3, z: m.z, up: m.y - 1.3 - P.y } : null; });
    let q = await spot(); if (!q || q.__err) return { ok: false, why: 'the thing to use is not in this building' };
    await install(); let way = Math.abs(q.up) < 1 ? q : null;
    if (!way) { const foot = await ev(() => { const T = window.__T74, P = T.player.pos, i = T.interiors.inside(P.x, P.y + 1, P.z), f = T.interiors.traversal(i.interiorId).filter((k) => k.kind === 'ladder').sort((a, b) => a.a[1] - b.a[1])[0]; return f ? { x: f.a[0] + f.n[0] * 0.5, y: f.a[1], z: f.a[2] + f.n[1] * 0.5 } : null; }); if (!foot) return { ok: false, why: 'no ladder' };
      const f0 = await onFoot(foot), offered = async () => (await ev(() => window.__T74.host.interactable()?.label ?? null)) === 'Climb', w0 = f0 && !f0.__err ? await walkTo(f0, { radius: 0.7, budget: 90, run: false, route: false, stop: offered }) : null, w = (await offered()) ? w0 : await walkTo(foot, { radius: 0.6, budget: 90, run: false, route: false, stop: offered }); let act = null; for (let i = 0; i < 8 && act !== 'Climb'; i++) { await sleep(500); act = await ev(() => window.__T74.host.interactable()?.label ?? null); }
      if (act !== 'Climb') return { ok: false, why: `at the ladder's foot, no "Climb" (${act}; ${w.ok ? 'there' : w.why})` }; const y0 = (await where()).y, g0 = await gameT(); await tap('KeyE'); await sleep(500); await p.keyboard.down('KeyW'); let shot = false;
      while ((await gameT()) - g0 < 90 && (await ev(() => window.__T74.player.onLadder)) === true) { await sleep(400); if (!shot && (await where()).y - y0 > 6) { shot = true; await p.keyboard.up('KeyW'); await shoot?.('on the ladder'); await p.keyboard.down('KeyW'); } } await p.keyboard.up('KeyW'); await sleep(800);
      const y1 = (await where()).y; note += `climbed ${(y1 - y0).toFixed(1)} m in ${((await gameT()) - g0).toFixed(0)} game s; `; q = await spot(); if (!q || Math.abs(q.up) > 1) return { ok: false, why: `off the ladder at ${y1.toFixed(1)}, the thing ${q?.up.toFixed(1)} m above him`, note }; }
    const g = await onFoot(q), w = await walkTo(g && !g.__err ? g : q, { radius: 0.9, budget: 60, run: false, route: false }); let act = null; const want = await ev(() => window.__T74.missions.useWanted?.label ?? null); for (let i = 0; i < 8 && act !== want; i++) { await sleep(500); act = await ev(() => window.__T74.host.interactable()?.label ?? null); }
    if (act !== want) return { ok: false, why: `beside it, no "${want}" (${act}; ${w.ok ? 'there' : w.why})`, note }; await shoot?.('at the switch'); await tap('KeyE'); await sleep(1500); return { ok: true, note: `${note}"${want}" with E; ` };
  };

  /** To a point out of doors, in the car if he is in one. */
  const drive = async (t, { radius = 12, budget = 420, stop = null } = {}) => {
    const g0 = await gameT(), w0 = Date.now(); await draw(false);
    const ok = await ev((q) => { const T = window.__T74, S = T.sim, v = T.driving.car?.v; if (!v) return 'not in a car'; if (!S.enableDebugDriver) return 'this sim has no debug driver'; S.enableDebugDriver(true); const c = v.object.position;
      const body = v.physics?.body; if (body) { window.__aiCols = []; for (let i = 0; i < body.numColliders(); i++) { const q = body.collider(i); if (q.isEnabled()) { q.setEnabled(false); window.__aiCols.push(q); } } }
      S.stopAgent?.('bot', 'remove'); S.startAgent({ id: 'bot', role: 'driver', body: 'car', vclass: 'taxi', x: c.x, z: c.z, route: [q], ghost: true });
      const A = (window.__ai = { on: true, path: 0, seen: 0, state: '', d: 1e9 }), R = T.RAPIER, W = T.physics.world; let last = null, y = c.y;
      const f = () => { if (!A.on || window.__ai !== A || !T.driving.driving) return; requestAnimationFrame(f); const k = S.agentStates?.find((x) => x.id === 'bot'); if (!k) return; A.seen++; A.state = k.state; A.d = Math.hypot(k.x - q.x, k.z - q.z);
        const h = W.castRay(new R.Ray({ x: k.x, y: y + 5, z: k.z }, { x: 0, y: -1, z: 0 }), 20, true, undefined, undefined, undefined, v.physics?.body); if (h) y = y + 5 - (h.timeOfImpact ?? h.toi);
        if (last) A.path += Math.hypot(k.x - last.x, k.z - last.z); last = { x: k.x, z: k.z }; v.setPose({ x: k.x, y: y + 0.6, z: k.z, yaw: k.yaw }); }; f(); return 'ok'; }, t);
    if (ok !== 'ok') return { ok: false, why: ok };
    let S = null, over = false, tr = 0, pathWas = -1, movedAt = 0; /* on through the traffic while the car still gets on, three times the time at most (M10 run 10: given up 81 m before the shop) */
    for (;;) { const gs = (await gameT()) - g0; if (S && S.path > pathWas + 8) { pathWas = S.path; movedAt = gs; } if (gs > (gs - movedAt < 90 ? budget * 3 : budget) || Date.now() - w0 > budget * 12000) break; await sleep(700); if (stop && await stop()) { over = true; break; } S = await ev(() => ({ d: window.__ai.d, state: window.__ai.state, path: window.__ai.path, seen: window.__ai.seen })); if (process.env.BOT_TRACE && Date.now() - tr > 10000) { tr = Date.now(); const c = await ev(() => { const o = window.__T74.driving?.car?.v?.object.position; return o && [Math.round(o.x), Math.round(o.z)]; }); console.log('  trace drive', JSON.stringify({ gs: Math.round((await gameT()) - g0), at: c, left: Math.round(S.d), path: Math.round(S.path), state: S.state })); } if (S.seen && (S.d < radius || S.state === 'arrived')) { over = true; break; } if (!S.seen && (await gameT()) - g0 > 20) break; }
    S = await ev(() => { const a = window.__ai; a.on = false; for (const q of window.__aiCols ?? []) q.setEnabled(true); window.__aiCols = []; window.__T74.sim.stopAgent?.('bot', 'remove'); return { d: a.d, path: Math.round(a.path), state: a.state, seen: a.seen }; });
    const s = Math.round((await gameT()) - g0); return over ? { ok: true, path: S.path, s } : { ok: false, why: S.seen ? `${S.d.toFixed(0)} m short after ${s} game s` : 'the debug driver never appeared', path: S.path, s };
  };

  /** The last metres in the car with the player's own keys: W, A, D, and S to stop. At a walking pace; never faster than 5 m/s. */
  const creep = async (t, { radius = 9, budget = 60, stop = null } = {}) => {
    const g0 = await gameT(), w0 = Date.now(), held = new Set(); let S = null, x0 = null, path = 0, near = 1e9, still = 0;
    const set = async (k, on) => { if (on === held.has(k)) return; await p.keyboard[on ? 'down' : 'up'](k); held[on ? 'add' : 'delete'](k); };
    try { while ((await gameT()) - g0 < budget && Date.now() - w0 < budget * 5000) {
      if (stop && await stop()) { await set('KeyW', false); await set('KeyA', false); await set('KeyD', false); await set('KeyS', true); for (let i = 0; i < 25; i++) { await sleep(120); if ((await ev(() => window.__T74.driving?.car?.v?.speed ?? 0)) < 0.6) break; } return { ok: true, early: true, path: Math.round(path) }; }
      S = await ev((q) => { const v = window.__T74.driving?.car?.v; if (!v) return null; const o = v.object.position, y = new window.__T74.THREE.Euler().setFromQuaternion(v.object.quaternion, 'YXZ').y, dx = q.x - o.x, dz = q.z - o.z; return { x: o.x, z: o.z, d: Math.hypot(dx, dz), ahead: -Math.sin(y) * dx - Math.cos(y) * dz, right: Math.cos(y) * dx - Math.sin(y) * dz, v: v.speed }; }, t);
      if (!S || S.__err) return { ok: false, why: 'not in a car' }; if (x0) path += Math.hypot(S.x - x0.x, S.z - x0.z); x0 = S; near = Math.min(near, S.d);
      if (S.d < radius) { await set('KeyW', false); await set('KeyA', false); await set('KeyD', false); await set('KeyS', S.v > 0.8); if (S.v <= 0.8) return { ok: true, path: Math.round(path), d: S.d }; await sleep(120); continue; }
      if (S.ahead < -3 && S.d > near + 4) return { ok: false, why: `went past, ${near.toFixed(0)} m at the nearest`, path: Math.round(path) };
      const a = Math.atan2(S.right, Math.max(0.1, S.ahead)); await set('KeyA', a < -0.12); await set('KeyD', a > 0.12); await set('KeyS', S.v > 3.6); await set('KeyW', S.v < 2.2); if (S.v < 0.3) { if (++still > 60) return { ok: false, why: `does not move, ${S.d.toFixed(0)} m off`, path: Math.round(path) }; } else still = 0; await sleep(120);
    } return { ok: false, why: `${S?.d?.toFixed(0)} m short`, path: Math.round(path) }; } finally { for (const k of [...held]) await set(k, false); }
  };

  /** A whole drive with the player's own keys (BOT_KEYS): W, A, D and S along the route the HUD draws, at up to 10 m/s, slower for corners, and he stops
   *  behind what stands before him. Not a good driver: no traffic lights, no overtaking. It shows whether a person can do it, timers and traffic included. */
  const driveKeys = async (t, { radius = 12, budget = 600, stop = null } = {}) => {
    const g0 = await gameT(), w0 = Date.now(), held = new Set(); let S = null, x0 = null, path = 0, still = 0, backs = 0, tr = 0, lastG = g0; const hits0 = await ev(() => { const v = window.__T74.driving?.car?.v; return v ? { ...v.components } : null; });
    const set = async (k, on) => { if (on === held.has(k)) return; await p.keyboard[on ? 'down' : 'up'](k); held[on ? 'add' : 'delete'](k); };
    const all = async (w, a, d, s) => { await set('KeyW', w); await set('KeyA', a); await set('KeyD', d); await set('KeyS', s); };
    try { while ((await gameT()) - g0 < budget && Date.now() - w0 < budget * 6000) {
      if (stop && await stop()) return { ok: true, early: true, path: Math.round(path), s: Math.round((await gameT()) - g0), backs };
      S = await ev((q) => { const T = window.__T74, v = T.driving?.car?.v; if (!v) return null; const o = v.object.position, y = new T.THREE.Euler().setFromQuaternion(v.object.quaternion, 'YXZ').y, fx = -Math.sin(y), fz = -Math.cos(y), rx = Math.cos(y), rz = -Math.sin(y), sp = Math.abs(v.speed), r = T.ui?.model?.route?.pts;
        // the point of the route some way ahead of the nearest one on it
        let aim = [q.x, q.z], far = [q.x, q.z]; if (r && r.length >= 4) { let bi = 0, bt = 0, bd = 1e9; for (let i = 0; i + 3 < r.length; i += 2) { const dx = r[i + 2] - r[i], dz = r[i + 3] - r[i + 1], u = Math.max(0, Math.min(1, ((o.x - r[i]) * dx + (o.z - r[i + 1]) * dz) / (dx * dx + dz * dz || 1e-9))), d = Math.hypot(r[i] + dx * u - o.x, r[i + 1] + dz * u - o.z); if (d < bd) { bd = d; bi = i; bt = u; } }
          const at = (m) => { for (let i = bi, u = bt; i + 3 < r.length; i += 2, u = 0) { const dx = r[i + 2] - r[i], dz = r[i + 3] - r[i + 1], L = Math.hypot(dx, dz), rest = L * (1 - u); if (rest >= m) { const w = u + m / (L || 1e-9); return [r[i] + dx * w, r[i + 1] + dz * w]; } m -= rest; } return [r[r.length - 2], r[r.length - 1]]; }; aim = at(7 + sp * 0.7); far = at(16 + sp * 1.6); }
        const ang = (w) => { const dx = w[0] - o.x, dz = w[1] - o.z; return Math.atan2(rx * dx + rz * dz, fx * dx + fz * dz); };
        let gap = 1e9, by = 0; const parked = T.sim?.parkedCars?.(o.x, o.z, 32) ?? [], all = [...(T.sim?.vehicles ?? []).map((c) => [c, Math.abs(c.speed ?? 0) < 0.4, 2.0, 4.8]), ...parked.map((c) => [c, true, 2.0, 4.8]), ...(T.sim?.peds ?? []).map((c) => [c, false, 1.5, 2.8])];
        // what stands still and will not go away is driven round, on the side that has room; what moves is followed
        for (const [c, still, w, l] of all) { const dx = c.x - o.x, dz = c.z - o.z, a = dx * fx + dz * fz, b = dx * rx + dz * rz; if (a < 2.5 || a > 28 || Math.abs(b) > w) continue; gap = Math.min(gap, a - l); if (still && a < 16 && !by) { const free = (side) => !all.some(([k]) => { const ex = k.x - o.x, ez = k.z - o.z, p = ex * fx + ez * fz, q = ex * rx + ez * rz; return k !== c && p > -3 && p < a + 5 && Math.abs(q - (b + side * 3)) < 1.9; }); by = b > 0 ? (free(-1) ? -1 : free(1) ? 1 : 0) : free(1) ? 1 : free(-1) ? -1 : 0; if (by) aim = [c.x + rx * by * 3.1, c.z + rz * by * 3.1]; } }
        return { x: o.x, z: o.z, d: Math.hypot(q.x - o.x, q.z - o.z), v: v.speed, turn: ang(aim), bend: ang(far), gap: by ? Math.max(gap, 5) : gap, by, face: [+fx.toFixed(2), +fz.toFixed(2)], way: [Math.round(far[0] - o.x), Math.round(far[1] - o.z)] }; }, t);
      if (!S || S.__err) { if (S?.__err) continue; return { ok: false, why: 'not in a car', path: Math.round(path) }; } if (x0) { const m = Math.hypot(S.x - x0.x, S.z - x0.z); if (m < 30) path += m; } x0 = S;
      if (process.env.BOT_TRACE && Date.now() - tr > 10000) { tr = Date.now(); console.log('  trace drive', JSON.stringify({ keys: 1, gs: Math.round((await gameT()) - g0), at: [Math.round(S.x), Math.round(S.z)], left: Math.round(S.d), path: Math.round(path), v: +S.v.toFixed(1), gap: S.gap < 99 ? Math.round(S.gap) : null, round: S.by, face: S.face, way: S.way })); }
      if (S.d < radius) { await all(false, false, false, S.v > 0.8); if (S.v <= 0.8) return { ok: true, path: Math.round(path), s: Math.round((await gameT()) - g0), backs }; await sleep(100); continue; }
      const g = await gameT(); if (Math.abs(S.v) < 0.4) still += g - lastG; else still = 0; lastG = g;
      if (still > (S.gap < 4 ? 25 : 5)) { still = 0; if (++backs > 12) return { ok: false, why: `stuck ${S.d.toFixed(0)} m short`, path: Math.round(path) }; const left = S.turn > 0; const b0 = await gameT(); await all(false, left, !left, true); while ((await gameT()) - b0 < 2.2) await sleep(150); await all(false, false, false, false); continue; } // back out, the wheel the other way
      const want = Math.abs(S.turn) > 0.9 ? 2.5 : Math.abs(S.bend) > 0.45 ? 4.5 : Math.min(10, S.d / 3), v = Math.min(want, Math.max(0, (S.gap - 2) * 0.7));
      await all(S.v < v - 0.3, S.turn < -0.07, S.turn > 0.07, S.v > v + 1.2 || (v < 0.3 && S.v > 0.4)); await sleep(80);
    } return { ok: false, why: `${S?.d?.toFixed(0)} m short after ${budget} game s`, path: Math.round(path) }; }
    finally { for (const k of [...held]) await set(k, false); const h = await ev(() => { const v = window.__T74.driving?.car?.v; return v ? { ...v.components } : null; }); if (h && hits0) console.log('  trace drive end', JSON.stringify({ before: hits0, after: h })); }
  };

  /** The gun goes back under the coat, by the wheel: Tab held, the pointer at the top slot (bare hands), Tab let go. */
  const putAway = async () => {
    const armed = () => ev(() => window.__T74.gameplay.g.pc.weapon !== 'weapon.fists'); if ((await armed()) !== true) return null;
    const v = p.viewportSize(); await p.keyboard.down('Tab'); await sleep(700); await p.mouse.move(v.width / 2, v.height / 2 - 20); await p.mouse.move(v.width / 2, v.height / 2 - 150, { steps: 4 }); await sleep(500); await p.keyboard.up('Tab'); await sleep(700);
    return (await armed()) ? 'the gun is STILL OUT' : 'put away';
  };
  /** A fist fight: up to the nearest of them and V until nobody is standing. */
  const aim = () => ev(() => { Object.assign(window.__pilot, { on: true, target: window.__foe, radius: 0.1, moved: 0, done: false, turnUntil: 0, side: 1, useRoute: false, pts: null, street: null }); });
  const fight = async ({ budget = 150, stop, snap } = {}) => {
    await install(); await draw(false); const g0 = await gameT(); let blows = 0, shots = 0, guards = 0, seen = false, held = false, hp = null, dud = 0, gunOff = false;
    // every blow and shot that lands, both ways, with who stood where: a lost fight says why
    await ev(() => { const g = window.__T74.gameplay.g, F = (window.__blows = { t0: g.time, list: [] }), xyz = (q) => q.map((v) => v.toFixed(1)).join(','), Q = window.__T74.player.pos; F.list.push(`start: he ${xyz([Q.x, Q.y, Q.z])} health ${Math.round(g.hud().hp)}; ${[...g.ai.agents.values()].filter((a) => a.alive).map((a) => `${a.id.split('.').slice(-2).join('.')} ${xyz(a.pos)} ${a.gun?.def?.id ?? a.melee ?? ''}`).join('; ')}`); if (window.__blowsOn) return; window.__blowsOn = true; const at = (id) => { const a = g.ai.agents.get(id), P = window.__T74.player.pos; return a ? `${Math.hypot(a.pos[0] - P.x, a.pos[2] - P.z).toFixed(1)}m${(a.pos[1] - P.y).toFixed(1)}up` : ''; };
      g.on('hit', (e) => { const L = window.__blows, me = e.target === 'player'; if (L.list.length < 80) L.list.push(`${(g.time - L.t0).toFixed(1)} ${me ? `<- ${Math.round(e.damage)} ${e.region ?? ''}${e.blocked ? ' blocked' : ''} ${at(e.shooter)}` : `-> ${Math.round(e.damage)}${e.killed ? ' OUT' : ''} ${at(e.target)}`}`); }); });
    await ev(() => { const T = window.__T74, foe = () => { const P = T.player.pos; let b = null, bd = 60; for (const a of T.gameplay.g.ai.agents.values()) { if (!a.alive || a.knockedOut || a.faction === 'muscle' || a.state === 'surrender' || a.state === 'flee') continue; const d = Math.hypot(a.pos[0] - P.x, a.pos[2] - P.z); if (d < bd) { bd = d; b = { x: a.pos[0], y: a.pos[1], z: a.pos[2] }; } } return b; }; window.__foe = foe; Object.assign(window.__pilot, { on: true, target: foe, radius: 0.1, path: 0, moved: 0, done: false, turnUntil: 0, side: 1, useRoute: false }); });
    // the mouse buttons count only while the pointer is held; the real hold floods the page with move events, so the page is told it is held
    // The buttons go to the game's own canvas, the biggest: the first one in the page is the map's, and 352 pulls of the trigger never fired a round (M21)
    const btn = (type, button) => ev(([t, b]) => { const c = [...document.querySelectorAll('canvas')].sort((u, v) => v.clientWidth * v.clientHeight - u.clientWidth * u.clientHeight)[0]; c.dispatchEvent(new MouseEvent(t, { button: b, bubbles: true, cancelable: true })); }, [type, button]);
    const mouse = async (on) => { if (on === held) return; held = on; if (on) { await ev(() => { const c = [...document.querySelectorAll('canvas')].sort((u, v) => v.clientWidth * v.clientHeight - u.clientWidth * u.clientHeight)[0]; Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => c }); }); await btn('mousedown', 2); } else { await btn('mouseup', 0); await btn('mouseup', 2); await ev(() => { delete document.pointerLockElement; }); } };
    const done = async (r) => ({ ...r, s: Math.round((await gameT()) - g0), blows, shots, guards, hp, log: await ev(() => window.__blows?.list.join(' | ')) });
    try { while ((await gameT()) - g0 < budget) {
      if (await stop()) { await mouse(false); const away = await putAway(); return done({ ok: true, away }); }
      const q = await ev(() => { const T = window.__T74, f = window.__foe(), P = T.player.pos, h = T.gameplay.g.hud(); if (!f) return { d: null, hp: Math.round(h.hp) }; const dx = f.x - P.x, dz = f.z - P.z, d = Math.hypot(dx, dz) || 1e-6, L = Math.hypot(d, f.y - P.y); return { d, hp: Math.round(h.hp), gun: h.loaded !== null, loaded: h.loaded ?? 0, reserve: h.reserve ?? 0, busy: !!h.reloading, sees: d < 3 || T.physics.ray(P.x, P.y + 1.5, P.z, dx / L, (f.y - P.y) / L, dz / L, Math.max(0.1, L - 1.2), T.player.collider) === null }; });
      if (!q || q.__err) continue; hp = q.hp; const d = q.d;
      // a big swing on its way: the guard up till it has come, as anybody would who sees it (a man winds up 0.7 s)
      if (!q.gun && d !== null && d < 2.6 && (await ev(() => { const g = window.__T74.gameplay.g, P = window.__T74.player.pos; for (const a of g.ai.agents.values()) { const f = g.melee.fighters.get(a.id); if (a.alive && f && f.state === 'windup' && Math.hypot(a.pos[0] - P.x, a.pos[2] - P.z) < 2.6) return true; } return false; })) === true) { await aim(); await mouse(true); guards++; await sleep(650); await mouse(false); continue; } if (d === null) { await sleep(300); continue; }
      if (snap && !seen && blows + shots >= 2) { seen = true; await snap(); continue; } // when it is on: nobody stands still for his picture with two men on him
      if (q.gun && !gunOff && q.loaded + q.reserve > 0) {
        if (q.busy) { await sleep(300); continue; } if (!q.loaded) { await mouse(false); await tap('KeyR'); await sleep(400); continue; }
        if (d < 18 && q.sees) { await aim(); if (!held) { await mouse(true); await tap('KeyT'); await sleep(250); } await btn('mousedown', 0); await sleep(120); await btn('mouseup', 0); await sleep(230); const left = await ev(() => window.__T74.gameplay.g.hud().loaded); if (typeof left === 'number' && left < q.loaded) shots++; else if (++dud > 12) { await mouse(false); gunOff = true; } continue; }
        await mouse(false);
      } else await mouse(false);
      if (d > 2.2) { await ev(() => { const f = window.__foe(); if (f) window.__near = f; }); const f = await ev(() => window.__near); if (f) await walkTo({ x: f.x, z: f.z }, { radius: 1.4, budget: 6, run: false, route: false, stop }); await aim(); } else if (d > 1.5) { await p.keyboard.down('KeyW'); await sleep(Math.min(700, d * 180)); await p.keyboard.up('KeyW'); } else { await tap('KeyV'); blows++; await sleep(200); } } return done({ ok: false, why: `not over after ${budget} game s, ${blows} blows and ${shots} shots` }); } finally { await mouse(false); await p.keyboard.up('KeyW'); await ev(() => { window.__pilot.on = false; }); }
  };
  return { install, onFoot, walkTo, useThing, goIn, goOut, ride, drive, driveKeys, creep, fight, where, inRoom, roomPoint, bareIn };
};
