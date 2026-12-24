/**
 * Gunplay feel bench (gameplay-owned, headless). Measures what a player feels, per weapon, range and input:
 *  - time to kill (TTK) and shots to kill a standard 100 hp enemy, by body part, at 8 / 15 / 30 / 50 m;
 *  - hit rate and whether one magazine is enough;
 *  - time to first hit from the aim press;
 *  - enemy fire: how often a 15 m / 30 m gunman hits the player, and how much a hit on him (flinch) costs his aim.
 *
 * Inputs modelled:
 *  - touch: lock-on (TOUCH_CONTROLS.md auto-fire), standard assist; the lock absorbs recoil, spread still applies;
 *  - pad: a human thumb: 140 ms to react, an initial error of ~3° settling over 0.25 s, 0.5° jitter, and the
 *    camera recoil (Gun.recoil) of which the player pulls back 60%; semi-autos fired at the weapon's interval + 60 ms.
 *
 *   npx tsx tools/gameplay/gunplayBench.ts [--trials 60] [--seed 7] [--json docs/gameplay_gunplay_report.json]
 */
import fs from 'node:fs';
import path from 'node:path';
import { Gameplay } from '../../src/gameplay/index.ts';
import { StandInSim } from '../../src/gameplay/testing/StandInSim.ts';
import { Rng } from '../../src/gameplay/core/rng.ts';

const args = process.argv.slice(2);
const arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const TRIALS = +arg('trials', '60'), SEED = +arg('seed', '7');
const OUT = path.resolve(import.meta.dirname, '../..', arg('json', 'docs/gameplay_gunplay_report.json'));
const DT = 1 / 60;
const WEAPONS = (arg('weapons', '') || 'snub,service,pistol,pump,sawnoff,rifle,smg').split(',').map((w) => `weapon.${w}`);
const RANGES = [8, 15, 30, 50];
type Mode = 'touch' | 'pad';
type Limb = 'head' | 'torso' | 'legs';

function setup(seed: number) {
  const g = new Gameplay({ quality: 'high', content: { items: null, shops: null, weapons: null }, seed } as any);
  const sim = new StandInSim(new Rng(seed));
  const pos: [number, number, number] = [0, 0, 0];
  const dir: [number, number, number] = [0, 0, -1];
  g.bindPlayer({ id: 'player', lead: 'char.teddy_arce', position: () => pos, aim: () => ({ origin: [pos[0], pos[1] + 1.55, pos[2]], dir }) });
  g.bindSim(sim);
  g.inv.addMoney('char.teddy_arce', 0);
  return { g, sim, pos, dir };
}
const down = (g: Gameplay, id: string) => { const a = g.ai.agents.get(id); return !a || !a.alive || a.knockedOut || a.state === 'down' || a.state === 'surrender' || a.state === 'dead'; };
const norm3 = (v: number[]) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] as [number, number, number]; };

/** one engagement: the player shoots a standing (pinned, unarmed) 100 hp enemy at d metres */
function ttkTrial(weapon: string, d: number, limb: Limb, mode: Mode, seed: number) {
  const { g, dir } = setup(seed);
  const rng = new Rng(seed * 7919 + 13);
  const item = [...(g.reg as any).items.values()].find((i: any) => i.weapon === weapon); if (item) g.inv.give('char.teddy_arce', item.id, 1);
  g.equip(weapon);
  // plenty of rounds in the pocket, a full gun
  const gun = (g as any).currentGun(); gun.loaded = gun.def.magazine;
  const def = gun.def;
  const ammo = def.ammo; if (ammo) g.inv.give('char.teddy_arce', ammo, 200);
  g.spawnCombatant({ id: 'tgt', faction: 'hood', squad: 't', pos: [0, 0, -d], weapon: null, hp: 100 });
  const tgt = g.ai.agents.get('tgt')!;
  const hits: string[] = []; let shots = 0, firstHit: number | null = null;
  let jams = 0;
  g.on('shot', (e: any) => { if (!e.player) return; if (e.jammed) { jams++; g.reload(); } else shots++; }); // a jam: the player presses Reload
  g.on('hit', (e: any) => { if (e.shooter === 'player' && e.target === 'tgt') { hits.push(e.region); if (firstHit === null) firstHit = g.now - t0; } });
  if (mode === 'touch') { g.setContext({ device: 'touch', fireMode: 'auto', assist: 'standard' } as any); }
  else g.setContext({ device: 'pad', assist: 'standard' } as any);
  g.setAiming(true);
  if (mode === 'touch') { g.lockOn(); g.setLimb(limb === 'legs' ? 'legs' : limb === 'head' ? 'head' : 'body' as any); }
  // a human waits for the sights to settle before a single heavy shot; with an auto or a fast handgun they start early
  const t0 = g.now; let t = 0, nextPull = def.auto || def.interval < 0.5 ? 0.14 : 0.45;
  const aimY = limb === 'head' ? 1.62 : limb === 'legs' ? 0.55 : 1.25;
  const e0 = [rng.range(-1, 1) * 3, rng.range(-1, 1) * 3]; // initial thumb error (deg)
  while (t < 12 && !down(g, 'tgt')) {
    tgt.pos[0] = 0; tgt.pos[2] = -d; // pinned
    if (mode === 'pad') {
      const settle = Math.exp(-Math.max(0, t - 0.14) / 0.25);
      const yawE = (e0[0] * settle + rng.range(-1, 1) * 0.5) * Math.PI / 180;
      const pitchE = (e0[1] * settle + rng.range(-1, 1) * 0.5 + (gun.recoil ?? 0) * 0.4) * Math.PI / 180;
      const base = norm3([0, aimY - 1.55, -d]);
      const yaw = Math.atan2(-base[0], -base[2]) + yawE, pitch = Math.asin(base[1]) + pitchE;
      const v = norm3([-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)]);
      dir[0] = v[0]; dir[1] = v[1]; dir[2] = v[2];
      if (t >= nextPull) { g.setFiring(true); nextPull = t + (def.auto ? 0 : def.interval + 0.06); }
      else if (!def.auto) g.setFiring(false);
    }
    g.update(DT); t += DT;
  }
  return { jams, killed: down(g, 'tgt'), ttk: down(g, 'tgt') ? +(t).toFixed(2) : null, shots, hits: hits.length, firstHit, regions: hits, magazine: def.magazine };
}

/** enemy fire: a gunman with a service revolver at d metres shoots at the standing player for 10 s; optionally the
 *  player hits him every 1.5 s (no damage beyond a graze) to measure what a flinch costs his aim */
function enemyTrial(d: number, harass: boolean, seed: number) {
  const { g } = setup(seed);
  g.setContext({ device: 'pad' } as any);
  // an armed player (nobody guns down an unarmed man: the AI charges him instead)
  const it = [...(g.reg as any).items.values()].find((i: any) => i.weapon === 'weapon.service'); g.inv.give('char.teddy_arce', it.id, 1); g.equip('weapon.service'); g.setAiming(true);
  g.spawnCombatant({ id: 'gun', faction: 'hood', squad: 'g', pos: [0, 0, -d], weapon: 'weapon.service', ammo: 60, hp: 10000 });
  const a = g.ai.agents.get('gun')!;
  let shots = 0, hits = 0;
  g.on('shot', (e: any) => { if (e.shooter === 'gun') shots++; });
  g.on('hit', (e: any) => { if (e.shooter === 'gun' && e.target === 'player') hits++; });
  g.ai.alert('gun', [0, 0], 'player');
  const hp0 = g.health.get('player')!.hp;
  for (let t = 0, k = 0; t < 10; t += DT, k++) {
    a.pos[0] = 0; a.pos[2] = -d;
    (g.health.get('player') as any).hp = hp0; // keep the player standing for the whole sample
    if (harass && k % 90 === 45) g.ai.onDamaged('gun', 8, 10000, [0, 0], 'player');
    g.update(DT);
  }
  return { shots, hits };
}

const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
const pct = (n: number, d: number) => d ? +(100 * n / d).toFixed(0) : 0;
const rows: any[] = [];
for (const w of WEAPONS) for (const d of RANGES) for (const mode of ['touch', 'pad'] as Mode[]) for (const limb of (mode === 'touch' ? ['torso', 'head', 'legs'] : ['torso']) as Limb[]) {
  const res = Array.from({ length: TRIALS }, (_, i) => ttkTrial(w, d, limb, mode, SEED * 1000 + i));
  const killed = res.filter((r) => r.killed);
  const oneMag = res.filter((r) => r.killed && r.shots <= r.magazine);
  rows.push({ weapon: w.replace('weapon.', ''), range: d, mode, limb,
    killPct: pct(killed.length, TRIALS), oneMagPct: pct(oneMag.length, TRIALS),
    ttkMedian: median(killed.map((r) => r.ttk!)), shotsMedian: median(killed.map((r) => r.shots)),
    hitRate: pct(res.reduce((s, r) => s + r.hits, 0), res.reduce((s, r) => s + r.shots, 0)),
    jams: res.reduce((s, r) => s + r.jams, 0),
    firstHitMedian: median(res.map((r) => r.firstHit as number | null).filter((x): x is number => x !== null).map((x) => +x.toFixed(2))) });
}
const enemy: any[] = [];
for (const d of [15, 30]) for (const harass of [false, true]) {
  const res = Array.from({ length: Math.max(10, TRIALS >> 2) }, (_, i) => enemyTrial(d, harass, SEED * 77 + i));
  const shots = res.reduce((s, r) => s + r.shots, 0), hits = res.reduce((s, r) => s + r.hits, 0);
  enemy.push({ range: d, playerHitsHim: harass, shotsPer10s: +(shots / res.length).toFixed(1), hitPct: pct(hits, shots), hitsPer10s: +(hits / res.length).toFixed(2) });
}
console.log('weapon   range mode  limb   kill% 1mag% ttk(s) shots hit%  firstHit(s)');
for (const r of rows) console.log(`${r.weapon.padEnd(8)} ${String(r.range).padStart(4)}  ${r.mode.padEnd(5)} ${r.limb.padEnd(6)} ${String(r.killPct).padStart(4)} ${String(r.oneMagPct).padStart(5)} ${String(r.ttkMedian ?? '-').padStart(6)} ${String(r.shotsMedian ?? '-').padStart(5)} ${String(r.hitRate).padStart(4)}  ${r.firstHitMedian ?? '-'}`);
console.log('\nenemy fire (service revolver, 10 s)');
for (const e of enemy) console.log(`  ${e.range} m${e.playerHitsHim ? ', player hitting him' : ''}: ${e.shotsPer10s} shots, ${e.hitPct}% hit, ${e.hitsPer10s} hits`);
fs.writeFileSync(OUT, JSON.stringify({ trials: TRIALS, seed: SEED, rows, enemy }, null, 1));
