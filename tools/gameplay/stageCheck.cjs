/**
 * Is everybody where he belongs, at every line that is spoken? (oversight, 25 Dec: Lonnie before Tina at her own table, Delphine and Brannock among Rita's bottles,
 * Teddy at dinner on the fire stairs: four faults of one kind, each found by eye.) Runs in the page beside any bot run, looks once at each line and needs no picture.
 *
 *   const stage = require('./stageCheck.cjs'); await stage.install(ev);   // after the game is up; again does no harm
 *   for (const q of await stage.read(ev)) ...                             // { script, who, line, faults: [..], at, lead }
 *
 * storyRun.cjs prints them as "WRONG PLACE", writes places.jsonl and counts them in the last row. A fault is a reason to look at the picture, not a verdict.
 */
/** Pure. q: { lead, speaker, lens: {x,y,z}, people: [{ who, x, y, z, tall }], slots: [{ role, x, y, z, yaw }], indoors, room: { lead, speaker }, wall } ; feet everywhere, but for the lens */
function judge(q) {
  const STAFF = /^(bartender|barman|counterman|counterwoman|cashier|shopkeeper|butcher|baker)|_(clerk|cashier)$|^clerk/, out = [], L = q.lead, S = q.speaker, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // what the scene gives them, and what hangs on their hands (oversight, 31 Dec: Nick took Lisle's call with both hands empty, and it passed)
  for (const w of q.wants ?? []) if (!(q.hands?.[w.who] ?? []).includes(w.prop)) out.push(`${w.who} has no ${w.prop} in his hand`);
  if (!S) return [...out, 'the speaker is nowhere'];
  const same = S === L || S.who === L.who;
  if (!same && Math.abs(S.y - L.y) > 2.2) out.push(`${S.who} is on another floor (${(S.y - L.y).toFixed(1)} m)`);
  else if (!same && q.indoors && q.wall) out.push(`${S.who} and ${L.who} have something solid between them${q.room && q.room.lead !== q.room.speaker ? ` (${q.room.lead ?? 'outside'} / ${q.room.speaker ?? 'outside'})` : ''}, ${flat(S, L).toFixed(1)} m`);
  // the staff's side of a counter: a slot's yaw looks over it. Whose own place it is may stand there
  const own = (p) => q.slots.some((s) => STAFF.test(s.role) && flat(s, p) < 0.5 && Math.abs(s.y - p.y) < 1);
  for (const p of same ? [L] : [L, S]) { if (own(p)) continue;
    const s = q.slots.find((t) => { if (!STAFF.test(t.role) || Math.abs(t.y - p.y) > 1) return false; const fx = Math.sin(t.yaw), fz = Math.cos(t.yaw), dx = p.x - t.x, dz = p.z - t.z, along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); return along < 0.35 && along > -0.9 && side < 3; });
    if (s) out.push(`${p.who} is behind the counter (${s.role}'s side)`); }
  // whose body covers the face that speaks
  const e = q.lens, h = { x: S.x, y: S.y + (S.tall ?? 1.6), z: S.z }, D = Math.hypot(h.x - e.x, h.z - e.z); if (D > 0.5) for (const p of q.people) { if (p.who === S.who || flat(p, S) < 0.3) continue;
    const ux = (h.x - e.x) / D, uz = (h.z - e.z) / D, t = (p.x - e.x) * ux + (p.z - e.z) * uz; if (t < 0.35 || t > D - 0.3) continue;
    const off = Math.abs((p.x - e.x) * uz - (p.z - e.z) * ux), y = e.y + (h.y - e.y) * t / D, top = p.y + (p.tall ?? 1.6) + 0.12; if (y < top && y > p.y && off < (y > top - 0.32 ? 0.12 : 0.22)) out.push(`${p.who} stands before ${S.who}`); }
  return out;
}

/** in the page: once for every line, when it has been up for a moment and the cut to it is made */
function sampler(src) {
  if (window.__stage) return true; const G = (window.__stage = { out: [], seen: new Set() }), judge = (0, eval)(`(${src})`); let key = '', since = 0, frames = 0, from = 0; const tick = () => { frames++; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  const head = (o, y) => { let h = null; o.traverse((b) => { if (h === null && b.isBone && /head/i.test(b.name)) { const v = new window.__T74.THREE.Vector3(); b.getWorldPosition(v); h = v.y - y; } }); return h ?? 1.6; };
  G.timer = setInterval(() => { try {
    const T = window.__T74, M = T?.missions, w = M?.speaker, a = M?.active, o = a?.def.objectives[a.idx], line = document.querySelector('body.u-subon .u-sub')?.textContent ?? '';
    if (!w || !line || !o || o.voice || T.screen !== 'play' || T.driving?.driving) { key = ''; return; }
    // the words on the screen are somebody else's (the police radio, a shopkeeper): not this one's line
    const label = /^([^:]{2,30}):/.exec(line)?.[1].toLowerCase().split(/\W+/), name = String(M.host.nameOf?.(w) ?? w.replace(/^\w+\./, '')).toLowerCase().split(/[\W_]+/); if (label && !label.some((q) => q.length > 2 && (name.includes(q) || w.includes(q)))) { key = ''; return; }
    const k = `${a.def.id}#${o.id}|${w}|${line}`; if (k !== key) { key = k; since = performance.now(); from = frames; return; } if (performance.now() - since < 900 || frames - from < 5 /* a slow picture has not cut to him yet after 0.9 s */ || G.seen.has(k)) return; G.seen.add(k);
    const P = T.player.pos, V = T.THREE.Vector3, id = T.party?.activeId, lead = { who: id, x: P.x, y: P.y, z: P.z, tall: 1.6 }, people = [];
    T.scene.traverse((q) => { const m = /^character:([^:]+):/.exec(q.name || ''); if (!m || !q.visible) return; const v = new V(); q.getWorldPosition(v); if (Math.hypot(v.x - P.x, v.z - P.z) > 14 || Math.abs(v.y - P.y) > 12) return; if (m[1] === id) { lead.tall = head(q, P.y); return; } people.push({ who: m[1], x: v.x, y: v.y, z: v.z, tall: head(q, v.y) }); });
    for (const l of [T.sim?.occupants ?? [], T.sim?.peds ?? []]) for (const q of l) if (Math.hypot(q.x - P.x, q.z - P.z) < 9 && Math.abs(q.y - P.y) < 2 && !people.some((r) => Math.hypot(r.x - q.x, r.z - q.z) < 0.5)) people.push({ who: `a ${q.role ?? q.archetype ?? 'passer-by'}`, x: q.x, y: q.y, z: q.z, tall: q.pose === 'sit' ? (q.seat ?? 0.45) + 0.7 : 1.6 });
    const speaker = w === id ? lead : people.find((q) => q.who === w) ?? null, I = T.interiors, at = (q) => I?.inside(q.x, q.y, q.z) ?? null, here = at(lead), there = speaker ? at(speaker) : null;
    const wall = !!speaker && speaker !== lead && [1.5, 1.8].every((h) => { const dx = speaker.x - P.x, dy = speaker.y - P.y, dz = speaker.z - P.z, D = Math.hypot(dx, dy, dz); return D > 0.8 && T.physics.ray(P.x, P.y + h, P.z, dx / D, dy / D, dz / D, D - 0.45, T.player.collider) !== null; });
    const e = new V(); T.camera.getWorldPosition(e); if (speaker !== lead) people.push(lead);
    const hands = {}, wants = [], cast = M.host.staging?.(a.def.id, o.id)?.people ?? []; T.scene.traverse((q) => { const m = /^character:([^:]+):/.exec(q.name || ''); if (!m || !q.visible) return; const h = (hands[m[1]] ??= []); q.traverse((b) => { const p = /^held:(.+)$/.exec(b.name || ''); if (p && b.visible) h.push(p[1]); }); });
    for (const p of cast) { if (!hands[p.who]) continue; for (const c of p.carries ?? []) wants.push({ who: p.who, prop: c }); if (/pay ?phone/i.test(p.spot ?? '')) wants.push({ who: p.who, prop: 'phone_handset' }); }
    if (/\b(phone|call)\b/i.test(o.text ?? '') && (!speaker || Math.hypot(speaker.x - P.x, speaker.z - P.z) > 30 || speaker === lead)) wants.push({ who: id, prop: 'phone_handset' });
    const faults = judge({ hands, wants, lead, speaker, lens: { x: e.x, y: e.y, z: e.z }, people, slots: here ? I.slots(here.interiorId) : [], indoors: !!here || !!there, room: { lead: here?.cell, speaker: there?.cell }, wall }), r = (v) => +v.toFixed(1);
    // the lead's own body as he speaks (movement, 31 Dec: Delphine bent far to one side while she talked to Tina, M17; the bench never shows it). Private fields: what is missing is left out
    let pose; if (speaker === lead && T.body?.animator) try { const b = T.body, A = b.animator, e = (n) => b.jointWorld(n).toArray().map((v) => +v.toFixed(3)), rot = b.object.rotation; pose = { drunk: A.drunk, lean: A.lean, limp: A.limp, talking: A.talking, stand: A.lib?.clips?.[A.st?.cur]?.info?.name, actions: A.actions?.map((x) => [x.name, x.layer, +x.w.toFixed(2), +x.t.toFixed(1)]), rot: [rot.x, rot.y, rot.z], scale: b.object.scale.toArray(), snap: b.snap?.a, grips: [b.grips?.l?.w, b.grips?.r?.w], sat: !!b.sat, seat: !!b.seat, climb: !!b.climb, carry: A.p?.carry, pelvis: e('pelvis'), neck: e('neck_01'), head: e('Head'), footL: e('foot_l'), footR: e('foot_r') }; const k = Math.hypot(pose.head[0] - pose.pelvis[0], pose.head[2] - pose.pelvis[2]) / Math.max(0.2, pose.head[1] - pose.pelvis[1]); if (k > 0.45 && !pose.sat && !pose.seat) faults.push(`${id} is bent over by ${Math.round(Math.atan(k) * 180 / Math.PI)} degrees`); } catch (x) { pose = { err: String(x) }; }
    G.out.push({ mission: a.def.id, step: o.id, who: w, line, faults, hands: { [id]: hands[id] ?? [], [w]: hands[w] ?? [] }, pose, at: speaker && [r(speaker.x), r(speaker.y), r(speaker.z)], lead: [r(P.x), r(P.y), r(P.z)] });
  } catch (e) { G.err = String(e); } }, 300); return true;
}
const install = (ev) => ev(sampler, judge.toString());
const read = async (ev) => { const v = await ev(() => { const G = window.__stage; if (!G) return null; const err = G.err; G.err = undefined; return { out: G.out.splice(0), err }; }).catch(() => null); if (v?.err) console.log(`  stage check: ${v.err}`); return Array.isArray(v?.out) ? v.out : []; };
module.exports = { judge, install, read };
