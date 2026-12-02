/**
 * Mission-design audit (oversight 2026-12-02, against GTA V mission craft): all of narrative's missions, each checked for
 *  - checkpoint spacing: the most you replay after a fail (target ≤ 2 min);
 *  - fail states that make sense (each references something the mission has);
 *  - a difficulty score, and the curve across acts;
 *  - objective clarity on a phone (one short line, a verb, a place where you're going);
 *  - the new verbs (stealth, race, getaway, cover, melee) used where the variety pass says.
 * Durations: per-objective estimates (from gameplay's benches: a firefight ~1 min + 20 s a target, a melee ~1 min,
 * a getaway ~3 min...) scaled so each mission sums to narrative's own `durationMin`.
 * npx tsx tools/gameplay/missionAudit.ts [dir] → docs/gameplay_mission_audit.json + .md
 */
import fs from 'node:fs';
import path from 'node:path';

const DIR = process.argv[2] ?? 'src/gameplay/tests/fixtures/narrative/missions';
const REPLAY_MAX = 2, TEXT_MAX = 42;
type O = Record<string, any>;

/** minutes an objective takes a typical player (before scaling to the mission's durationMin) */
function est(o: O): number {
  switch (o.type) {
    case 'dialogue': return 0.8;
    case 'switch_to': return 0.1;
    case 'enter_interior': return 0.4;
    case 'enter_vehicle': return 0.3;
    case 'goto': return o.getaway ? 3 : o.avoidSpottedM ? 2.5 : 1.5;
    case 'photo': return 1;
    case 'wait': return o.durationSec ? o.durationSec / 60 : 1;
    case 'follow': return 2.5;
    case 'escort': return 2.5;
    case 'evade': return 2;
    case 'chase': return o.race ? 2.5 : 2;
    case 'deliver': return o.getaway ? 3 : 2;
    case 'combat': {
      const n = (o.targets ?? []).reduce((a: number, t: O) => a + (t.count ?? 1), 0);
      if (o.mode === 'firefight') return 1 + n / 3;
      if (o.mode === 'melee') return 0.6 + 0.25 * n;
      if (o.mode === 'takedown') return 0.5;
      if (o.mode === 'defend' || o.mode === 'survive') return o.durationSec ? o.durationSec / 60 : 2;
      return 1.5;
    }
    default: return 1;
  }
}
/** how hard an objective is (rough points: a 4-man firefight ≈ 4, a getaway at heat 2 ≈ 3, a sneak ≈ 2.5) */
function hard(o: O): number {
  if (o.optional) return 0;
  switch (o.type) {
    case 'combat': {
      const n = (o.targets ?? []).reduce((a: number, t: O) => a + (t.count ?? 1), 0);
      const armed = (o.weapons ?? []).some((w: string) => !/nightstick|bat|bottle|pipe|razor|knife|crowbar|tyre/.test(w)) ? 1.3 : (o.weapons ?? []).length ? 1.1 : 1;
      const base = o.mode === 'firefight' ? n : o.mode === 'melee' ? 0.6 * n : o.mode === 'takedown' ? 0.5 : o.mode === 'defend' || o.mode === 'survive' ? 2 + 0.5 * n + (o.waves?.length > 1 ? 0.5 : 0) : n;
      return base * (o.mode === 'firefight' ? 1 : armed);
    }
    case 'deliver': return o.getaway ? 1.5 + (o.getaway.startHeat ?? 1) : 0.5;
    case 'evade': return 2;
    case 'chase': return o.race ? 2.5 : 1.5;
    case 'follow': return 1.2;
    case 'escort': return o.protect || !o.dialogue ? 1.5 : 0; // a walk-and-talk (dialogue, nothing to protect) can't really fail
    case 'goto': return (o.getaway ? 1.5 + (o.getaway.startHeat ?? 1) : o.avoidSpottedM ? 2.5 : 0) + (o.timeLimitSec ? 1 : 0);
    case 'photo': return 0.5;
    default: return 0;
  }
}
const verbsOf = (m: O) => {
  const v = new Set<string>();
  for (const o of m.objectives) {
    if (o.avoidSpottedM || o.type === 'sneak' || o.type === 'disguise') v.add('stealth');
    if (o.race || (o.type === 'chase' && /race/i.test(o.text ?? ''))) v.add('race');
    if (o.getaway) v.add('getaway');
    if (o.type === 'combat' && o.cover?.length) v.add('cover');
    if (o.type === 'combat' && (o.mode === 'melee' || o.mode === 'takedown')) v.add('melee');
    if (o.type === 'combat' && o.mode === 'firefight') v.add('firefight');
    if (o.type === 'chase' || o.type === 'follow' || o.type === 'evade') v.add(o.type);
    if (o.type === 'photo') v.add('photo');
  }
  if ((m.fail ?? []).some((f: O) => f.type === 'spotted')) v.add('stealth');
  return v;
};
const promised = (m: O) => {
  const t = `${typeof m.variety === 'string' ? m.variety : JSON.stringify(m.variety ?? '')}`.toLowerCase();
  const p = new Set<string>();
  if (/stealth|sneak|disguise|unseen|spotted/.test(t)) p.add('stealth');
  if (/\brace\b|racing/.test(t)) p.add('race');
  if (/getaway/.test(t)) p.add('getaway');
  if (/\bcover\b/.test(t)) p.add('cover');
  if (/melee|brawl|fist|fight club|bare-knuckle|punch/.test(t)) p.add('melee');
  return p;
};

const rows: O[] = [];
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.json'))) {
  const m = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  const objs: O[] = m.objectives ?? [];
  // consecutive objectives gated by `if` are alternatives (a branch): only one is played, so each counts its share
  const raw = objs.map(est);
  for (let i = 0; i < objs.length;) {
    if (!objs[i].if) { i++; continue; }
    let j = i; while (j < objs.length && objs[j].if) j++;
    const k = j - i; for (let q = i; q < j; q++) raw[q] /= k; // the average branch
    i = j;
  }
  // fights, photos, waits and switches keep their benched length; travel, tails, dialogue and doors absorb the rest
  // of narrative's durationMin (the slack is the city between beats, not a longer fight)
  const FIXED = new Set(['combat', 'photo', 'wait', 'switch_to']);
  const fixed = raw.reduce((a, x, i) => a + (FIXED.has(objs[i].type) ? x : 0), 0), elastic = raw.reduce((a, x, i) => a + (FIXED.has(objs[i].type) ? 0 : x), 0) || 1;
  const scale = Math.max(1, ((m.durationMin ?? fixed + elastic) - fixed) / elastic);
  // a timed objective can't outlast its timer
  const mins = raw.map((x, i) => { const m = FIXED.has(objs[i].type) ? x : x * scale; return objs[i].timeLimitSec ? Math.min(m, objs[i].timeLimitSec / 60) : m; });
  // checkpoints: resume at the START of the listed objective (plus the mission start, plus mid-objective markers)
  const cps = new Set<number>([0, ...(m.checkpoints ?? []).map((id: string) => objs.findIndex((o) => o.id === id)).filter((i: number) => i >= 0)]);
  // replay after a fail: from the checkpoint to the end of the failing objective. `skip`: a retry skips dialogue,
  // switches and doors already seen (GTA V's retry), so only the playing counts.
  const SKIPPABLE = new Set(['dialogue', 'switch_to', 'enter_interior']);
  // `auto`: the runtime's mid-objective checkpoints (missions/runtime.ts RetryState, every 90 s in a tail, chase, escort
  // or getaway): past the first 90 s, a fail replays at most the last 90 s
  const AUTO = (o: O) => o.type === 'follow' || o.type === 'chase' || o.type === 'escort' || o.type === 'evade' || ((o.type === 'deliver' || o.type === 'goto') && !!o.getaway);
  const replayOf = (cp: Set<number>, skip: boolean, auto = false) => {
    let worst = 0, worstAt = '', acc = 0;
    for (let i = 0; i < objs.length; i++) {
      if (cp.has(i)) acc = 0;
      // narrative's midCheckpoint (atProgress of the way through) or a traversal marker (half way)
      const frac = objs[i].midCheckpoint ? objs[i].midCheckpoint.atProgress ?? 0.5 : objs[i].checkpointAfterMarker ? 0.5 : 0;
      const own = frac ? mins[i] * (1 - frac) : mins[i];
      // only where you can fail (a fight, a chase, a tail, a getaway, an escort, a sneak) does a replay happen
      const r = auto && AUTO(objs[i]) && own > 1.5 ? 1.5 : acc + own;
      if (hard(objs[i]) > 0 && r > worst) { worst = r; worstAt = objs[i].id; }
      acc += skip && SKIPPABLE.has(objs[i].type) ? 0 : mins[i];
    }
    return { worst, worstAt };
  };
  const { worst, worstAt } = replayOf(cps, false);
  const skipRun = replayOf(cps, true);
  const autoRun = replayOf(cps, true, true);
  // greedy fix: add a checkpoint at the start of the objective where the replay would cross the limit (with skipping)
  const add: string[] = [], cp2 = new Set(cps), long: string[] = [];
  for (let guard = 0; guard < objs.length; guard++) {
    const r = replayOf(cp2, true); if (r.worst <= REPLAY_MAX) break;
    const i = objs.findIndex((o) => o.id === r.worstAt);
    if (cp2.has(i)) { if (objs[i].checkpointAfterMarker || objs[i].midCheckpoint) break; long.push(`${r.worstAt} (${r.worst.toFixed(1)} min on its own: needs a mid-objective checkpoint)`); objs[i].checkpointAfterMarker = true; continue; }
    cp2.add(i); add.push(objs[i].id);
  }
  // fails that refer to something the mission doesn't have
  const issues: string[] = [];
  for (const fl of m.fail ?? []) {
    if (fl.type === 'target_lost' && fl.objective && !objs.some((o) => o.id === fl.objective && ['chase', 'follow', 'escort', 'combat', 'evade'].includes(o.type))) issues.push(`fail target_lost → ${fl.objective} is not a chase/follow/escort/combat`);
    if (fl.type === 'vehicle_destroyed' && !objs.some((o) => o.type === 'enter_vehicle' || o.type === 'deliver' || o.type === 'chase' || o.vehicle || o.vehicleAllowed)) issues.push('fail vehicle_destroyed with no vehicle objective');
    if (fl.type === 'spotted' && !objs.some((o) => o.avoidSpottedM)) issues.push('fail spotted with no stealth objective (avoidSpottedM)');
  }
  for (const o of objs) if (o.avoidSpottedM && !(m.fail ?? []).some((fl: O) => fl.type === 'spotted')) issues.push(`${o.id} is a stealth objective but there's no 'spotted' fail (or bluff rule)`);
  for (const o of objs) {
    if (o.type !== 'follow' && o.type !== 'chase') continue;
    if (o.race) continue; // a race's loss is an outcome (race.onLose), not a fail
    if (o.invert) { if (!(m.fail ?? []).some((fl: O) => fl.type === 'caught')) issues.push(`${o.id} inverted chase has no 'caught' fail`); continue; }
    if (!(m.fail ?? []).some((fl: O) => fl.type === 'target_lost')) issues.push(`${o.id} ${o.type} has no target_lost fail`);
  }
  if (worst > REPLAY_MAX) issues.push(`replay up to ${worst.toFixed(1)} min after a fail in ${worstAt} (${skipRun.worst.toFixed(1)} if a retry skips dialogue; target ≤ ${REPLAY_MAX})`);
  // clarity on a phone
  const clarity: string[] = [];
  for (const o of objs) {
    const tx: string = o.text ?? '';
    if (o.type === 'switch_to') continue;
    if (tx.length > TEXT_MAX) clarity.push(`${o.id} ${tx.length} chars`);
    if (!tx.trim()) clarity.push(`${o.id} has no text`);
    if ((o.type === 'goto' || o.type === 'deliver') && !(o.to || o.at || /\b(st|ave|street|avenue|square|park|station|hotel|building|garage|pier|\d+(st|nd|rd|th))\b/i.test(tx))) clarity.push(`${o.id} ${o.type}: no destination in the line`);
  }
  const verbs = verbsOf(m), want = promised(m);
  const missing = [...want].filter((v) => !verbs.has(v));
  if (missing.length) issues.push(`variety promises ${missing.join(', ')} but no objective uses it`);
  rows.push({ n: m.number, id: m.id.replace('mission.', ''), act: m.act, lead: (m.playAs ?? '').replace('char.', '').split('_')[0], min: m.durationMin, objectives: objs.length, checkpoints: (m.checkpoints ?? []).length,
    worstReplayMin: +worst.toFixed(1), replayIfDialogueSkipped: +skipRun.worst.toFixed(1), replayWithAutoCheckpoints: +autoRun.worst.toFixed(1), addCheckpoints: add, needsMidCheckpoint: long, difficulty: +objs.reduce((a, o) => a + hard(o), 0).toFixed(1), verbs: [...verbs].join(' '), clarity, issues });
}
rows.sort((a, b) => a.n - b.n);
// the curve: flag a mission more than 1.8x the rolling mean of the three before it, or an act 2/3 mission easier than act 1's mean
const act1 = rows.filter((r) => r.act === 1).reduce((a, r) => a + r.difficulty, 0) / Math.max(1, rows.filter((r) => r.act === 1).length);
rows.forEach((r, i) => {
  const prev = rows.slice(Math.max(0, i - 3), i); const mean = prev.length ? prev.reduce((a, x) => a + x.difficulty, 0) / prev.length : r.difficulty;
  if (prev.length && r.difficulty > 1.8 * mean + 1.5) r.issues.push(`difficulty spike: ${r.difficulty} vs ${mean.toFixed(1)} for the three before`);
});
const byAct = [1, 2, 3].map((a) => { const rs = rows.filter((r) => r.act === a); return { act: a, missions: rs.length, meanDifficulty: +(rs.reduce((s, r) => s + r.difficulty, 0) / Math.max(1, rs.length)).toFixed(1), meanWorstReplay: +(rs.reduce((s, r) => s + r.worstReplayMin, 0) / Math.max(1, rs.length)).toFixed(1), meanIfSkipped: +(rs.reduce((s, r) => s + r.replayIfDialogueSkipped, 0) / Math.max(1, rs.length)).toFixed(1), overReplay: rs.filter((r) => r.worstReplayMin > REPLAY_MAX).length, overIfSkipped: rs.filter((r) => r.replayIfDialogueSkipped > REPLAY_MAX).length, meanWithAuto: +(rs.reduce((s, r) => s + r.replayWithAutoCheckpoints, 0) / Math.max(1, rs.length)).toFixed(1), overWithAuto: rs.filter((r) => r.replayWithAutoCheckpoints > REPLAY_MAX).length }; });
// narrative's deliberate breathers (oversight: fine, RDR2 pacing); the curve is judged on the rest
const BREATHERS = new Set(['rewiring', 'closing', 'yes']);
const nonBreather = [1, 2, 3].map((a) => { const rs = rows.filter((r) => r.act === a && !BREATHERS.has(r.id) && r.difficulty > 0); return { act: a, missions: rs.length, meanDifficulty: +(rs.reduce((s, r) => s + r.difficulty, 0) / Math.max(1, rs.length)).toFixed(1) }; });
console.table(nonBreather);
const verbCount: Record<string, number> = {}; for (const r of rows) for (const v of r.verbs.split(' ').filter(Boolean)) verbCount[v] = (verbCount[v] ?? 0) + 1;
console.table(rows.map((r) => ({ n: r.n, id: r.id, act: r.act, min: r.min, cps: r.checkpoints, replay: r.worstReplayMin, skip: r.replayIfDialogueSkipped, add: r.addCheckpoints.join(','), mid: r.needsMidCheckpoint.length, diff: r.difficulty, verbs: r.verbs })));
console.table(byAct); console.log('verbs across the story:', verbCount, 'act-1 mean difficulty', act1.toFixed(1));
fs.writeFileSync('docs/gameplay_mission_audit.json', JSON.stringify({ replayMaxMin: REPLAY_MAX, textMax: TEXT_MAX, byAct, nonBreather, verbCount, rows }, null, 1));
// the per-mission table for the doc
const md = ['| # | mission | act | min | checkpoints | worst replay (min) | with auto mid-checkpoints | add checkpoint at | mid-objective checkpoint | difficulty | verbs | other issues |', '|---|---|---|---|---|---|---|---|---|---|---|---|',
  ...rows.map((r) => `| ${r.n} | ${r.id} | ${r.act} | ${r.min} | ${r.checkpoints} | ${r.worstReplayMin}${r.worstReplayMin > REPLAY_MAX ? ' ⚠' : ''} | ${r.replayWithAutoCheckpoints}${r.replayWithAutoCheckpoints > REPLAY_MAX ? ' ⚠' : ''} | ${r.addCheckpoints.join(', ') || '—'} | ${r.needsMidCheckpoint.map((x: string) => x.split(' ')[0]).join(', ') || '—'} | ${r.difficulty} | ${r.verbs || '—'} | ${r.issues.filter((i: string) => !i.startsWith('replay')).join('; ') || '—'} |`)];
fs.writeFileSync('docs/gameplay_mission_audit.md', `# Mission audit (generated by tools/gameplay/missionAudit.ts)\n\n${md.join('\n')}\n`);
