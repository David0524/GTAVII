/**
 * Game-loop wiring step 6 (docs/HANDOFF_WIRING.md): the gameplay core in the main game.
 *
 *  - content: narrative's systems content through gameplay's adapter (falls back to gameplay's snapshot);
 *  - binds: player (the active lead), world (Rapier city, the player capsule excluded), sim;
 *  - save: one `gameplay` section; gameplay owns its shape and migrations (src/gameplay/save.ts);
 *  - UiHost answers: health and police heat from gameplay;
 *  - the one context button (`use`) goes to gameplay's contextAction / doContextAction.
 * Doors (interiors doorsForChunk), vehicles (player driving) and talkables (mission runtime) bind when
 * those land in the main game; gameplay's own fallbacks cover them until then.
 */
import { bindStreetSees } from './streetSees';
import { worldClock } from '../world/Clock';
import * as THREE from 'three/webgpu';
import { Gameplay, type Quality } from '../gameplay';
import { RapierWorldQuery } from '../gameplay/scene/RapierWorldQuery';
import { registerSection } from '../save/schema';
import type { SaveManager } from '../save/SaveManager';
import type { Physics } from '../physics/Physics';
import type { PlayerController } from '../player/PlayerController';
import type { Simulation } from '../sim';
import type { HealthView, HeatView } from '../shared/uiHost';
import { loadReport } from './debug/LoadReport';

// gameplay versions its own blob (src/gameplay/save.ts migrate); the engine section is just a carrier
registerSection<unknown>({ name: 'gameplay', version: 1, migrations: {}, empty: () => null });

export interface GameplayGlue {
  g: Gameplay;
  /** after physics, while playing */
  update(dt: number, ctx: { minutes: number; raining: boolean; sprinting: boolean; device: 'touch' | 'pad' | 'mouse'; inCar?: boolean }): void;
  health(): HealthView;
  heat(): HeatView;
  /** label for the context button, or null */
  context(): string | null;
  doContext(): void;
  /** combat input on foot (contract §3); returns whether the player is aiming (camera + facing) */
  combat(i: { aim: boolean; fire: boolean; reload: boolean; melee: boolean | 'heavy'; cover: boolean; lock: boolean; move: [number, number]; dt?: number; /** the jump key in a fight without a gun */ dodge?: boolean; camYaw?: number }): boolean;
  /** cover-to-cover dash in progress (gameplay coverSwapTarget): main.ts moves the player there, then calls arrived() */
  dash: { x: number; z: number; id: string } | null;
  /**
   * Street cars as cover and targets (gameplay request 22/23.9): the cars near the player, re-posed when they move.
   * Ids are 'traffic:<sim id>' / 'parked:<id>'. Call ~2 Hz with every car within a radius.
   */
  syncCars(list: { id: string; x: number; y: number; z: number; yaw: number; vclass: string }[]): void;
  dashArrived(): void;
  /** audio 13: gunfire, bullet passes and impacts to audio; shots to the sim (peds/vendors react) */
  bindAudio(a: { gunshot(at: [number, number, number], tier: string, o?: { indoors?: boolean }): unknown; bulletPass(from: [number, number, number], to: [number, number, number]): void; bulletImpact(at: [number, number, number], m: string): void }, indoors: () => boolean): void;
  lastMs: number;
}

/**
 * The aim button: with a gun it aims, with his fists or a club it is his guard, up while it is held. Only gameplay's own test scene did that; in the game
 * nobody could block a blow, and a tire iron to the head took half his health (mission play: M24, Villalba's drivers). Returns what is held now.
 */
export function aimOrGuard(g: { pc: { weapon: string }; reg: { weapon(id: string): { class: string } }; setAiming(on: boolean): void; block(on: boolean): void }, held: boolean, was: boolean): boolean {
  const gun = g.reg.weapon(g.pc.weapon).class !== 'melee';
  if (held !== was && (gun || !held)) g.setAiming(held);
  if (held && !gun) g.block(true); else if (was || held) g.block(false); // each frame: a blow of his own opens the guard, and it comes up again after it
  return held;
}

/** The step out of a blow's way: the jump key in a fist fight, or the cover key where there is no cover. `stick`: the move input (x right, y ahead); none is a
 *  step back. In the world: the way the camera looks is (-sin, -cos) of its yaw. */
export function dodgeDir(stick: readonly [number, number], camYaw: number): [number, number] {
  const [x, y] = Math.hypot(stick[0], stick[1]) > 0.3 ? stick : [0, -1], s = Math.sin(camYaw), c = Math.cos(camYaw); return [-s * y + c * x, -c * y - s * x];
}

/**
 * Gameplay's content (module + narrative JSON) is network-only work: no GPU, a few small parses. Started at
 * boot it loads during the title instead of queueing behind frames after it (headless: ~25 s of waits).
 */
let contentP: Promise<Awaited<ReturnType<typeof import('../gameplay/scene/narrativeContent')['loadNarrativeContent']>> | null> | null = null;
export function prefetchGameplayContent() {
  return contentP ??= import('../gameplay/scene/narrativeContent').then((m) => { loadReport.mark('gameplay-imported'); return m.loadNarrativeContent(); }).catch((e) => { console.warn('gameplay content', e); return null; });
}

export async function createGameplay(o: { quality: Quality; seed?: number; physics: Physics; player: PlayerController; lead: () => string; camera: THREE.Camera; sim: Simulation | null; saves: SaveManager }): Promise<GameplayGlue> {
  loadReport.mark('gameplay-start');
  const narrative = await prefetchGameplayContent();
  loadReport.mark('gameplay-content');
  if (narrative?.warnings.length) console.info(`[gameplay] content from ${narrative.source}: ${narrative.warnings.length} warnings`);
  const g = new Gameplay({ quality: o.quality, seed: o.seed, content: narrative ? (narrative.content as never) : { items: null, shops: null, weapons: null } });
  loadReport.mark('gameplay-core');
  if (narrative?.content.vendors) g.loadVendorContent(narrative.content.vendors);
  const rq = new RapierWorldQuery(o.physics);
  rq.excluded.add(o.player.collider.handle);
  g.bindWorld(rq);
  if (o.sim) g.bindSim(o.sim as never);
  const dir = new THREE.Vector3();
  const bind = () => g.bindPlayer({
    id: 'player', lead: o.lead(),
    position: () => [o.player.pos.x, o.player.pos.y, o.player.pos.z],
    // aim along the camera's view from chest height (combat input arrives with request 3)
    aim: () => { o.camera.getWorldDirection(dir); return { origin: [o.player.pos.x, o.player.pos.y + 1.45, o.player.pos.z], dir: [dir.x, dir.y, dir.z] }; },
  });
  bind();
  o.saves.provideSection({ name: 'gameplay', capture: () => g.serialize(), restore: (d) => { if (d) g.deserialize(d); } });

  let boundLead = o.lead(), aiming = false, firing = false, slideT = 0;
  const carPoses = new Map<string, { x: number; z: number; yaw: number }>();
  let inside = () => false; const sees = bindStreetSees(g as never, (e) => o.sim?.emit(e as never), () => inside());
  const glue: GameplayGlue = {
    g, lastMs: 0,
    update(dt, ctx) {
      const t0 = performance.now();
      if (o.lead() !== boundLead) { boundLead = o.lead(); bind(); }
      g.setClock({ minutes: ctx.minutes, date: worldClock.date }); // the date pays the dated rewards (Vito's at Labor Day)
      // in a car, Driving sets speed/vehicle itself
      g.setContext(ctx.inCar ? { raining: ctx.raining, device: ctx.device } : { speed: Math.hypot(o.player.vel.x, o.player.vel.z), sprinting: ctx.sprinting, raining: ctx.raining, device: ctx.device, crouch: o.player.crouched });
      g.update(dt); sees.update(dt, o.player.heading);
      glue.lastMs = performance.now() - t0;
    },
    health() {
      const h = g.hud(), st = g.stamina();
      if (!h) return { hp: 100, max: 100, injuries: [], stamina: 1, staminaMax: 1, heatExhaustion: 0 };
      const kindOf = (s: string): HealthView['injuries'][number]['kind'] => (/burn/.test(s) ? 'burn' : /graze/.test(s) ? 'graze' : /bruise|blunt/.test(s) ? 'bruise' : 'wound');
      return {
        hp: h.hp, max: h.maxHp,
        injuries: (h.injuries as unknown as string[]).map((s) => ({ region: String(s).split(':')[0], kind: kindOf(String(s)), bandaged: /bandaged/.test(String(s)) })),
        stamina: st?.value ?? 1, staminaMax: st?.max ?? 1, heatExhaustion: 0,
      };
    },
    heat() {
      // the phase pursuit and gameplay's HUD use (none / spotted / pursuit / lost / searching / cooling)
      const phase = g.policeSys.phase('player') as HeatView['phase'];
      const units = [...g.policeSys.units.values()].filter((u) => u.state !== 'down' && u.state !== 'post');
      return {
        phase,
        cones: phase === 'none' ? [] : units.map((u) => ({ x: u.x, z: u.z, dir: u.yaw, spread: u.fov, r: u.sight, seeing: u.lastSeen !== null && u.lostFor === 0 })),
        units: units.map((u) => ({ x: u.x, z: u.z, kind: u.kind === 'foot' ? 'foot' as const : 'car' as const, seeing: u.lostFor === 0 && u.lastSeen !== null })),
      };
    },
    // "Say hello · Hold [F] Mouth off" (glyph from the device gameplay was told about)
    context() { return g.contextPrompt(); },
    doContext() { g.doContextAction(null); },
    combat(i) {
      aiming = aimOrGuard(g as never, i.aim, aiming);
      if (i.fire !== firing) { firing = i.fire; g.setFiring(i.fire); }
      if (i.reload) g.reload();
      if (i.melee) g.meleeAttack(i.melee === 'heavy' ? 'heavy' : 'light');
      const gx = g as unknown as { pc: { cover?: unknown }; coverSlide?(s: -1 | 1): unknown; coverSwapTarget?(d: [number, number]): { id: string; x: number; z: number } | null };
      const inCover = !!gx.pc?.cover, moving = Math.hypot(i.move[0], i.move[1]) > 0.5;
      if (i.dodge || (i.cover && !inCover && g.inFight && g.coverLabel() === 'Roll')) g.dodge(dodgeDir(i.move, i.camYaw ?? 0));
      else if (i.cover) {
        // in cover with a direction: dash to the next piece that shields you (gameplay request 23.8); else enter/leave
        const t = inCover && moving && !glue.dash ? gx.coverSwapTarget?.(i.move) ?? null : null;
        if (t) glue.dash = { x: t.x, z: t.z, id: t.id }; else g.toggleCover(i.move);
      } else if (inCover && !i.aim && Math.abs(i.move[0]) > 0.6 && (slideT -= i.dt ?? 1 / 60) <= 0) {
        gx.coverSlide?.(i.move[0] > 0 ? 1 : -1); slideT = 0.3; // along the face, a step at a time
      }
      if (i.lock) g.lockOn();
      return aiming || firing;
    },
    dash: null,
    syncCars(list) {
      const gx = g as unknown as { addCar(id: string, x: number, y: number, z: number, yaw: number): void; removeCar(id: string): void; cars: { cars: Map<string, unknown>; add(c: object): void } };
      const seen = new Set<string>();
      for (const c of list) {
        seen.add(c.id);
        const was = carPoses.get(c.id);
        if (!was || Math.hypot(was.x - c.x, was.z - c.z) > 0.4 || Math.abs(was.yaw - c.yaw) > 0.05) {
          if (was) gx.removeCar(c.id);
          gx.addCar(c.id, c.x, c.y, c.z, c.yaw);
          carPoses.set(c.id, { x: c.x, z: c.z, yaw: c.yaw });
        }
        if (!gx.cars.cars.has(c.id)) gx.cars.add({ id: c.id, vclass: c.vclass, colour: '#777777', x: c.x, z: c.z, driver: c.id.startsWith('traffic:') ? 'npc' : undefined });
      }
      for (const id of [...carPoses.keys()]) if (!seen.has(id)) { gx.removeCar(id); carPoses.delete(id); }
    },
    dashArrived() { const d = glue.dash; glue.dash = null; if (d) (g as unknown as { takeCoverAt?(id: string): unknown }).takeCoverAt?.(d.id); },
    bindAudio(a, indoors) {
      inside = indoors;
      // weapon → audio tier (audio 13). Gameplay may add an audioTier field to weapon defs; until then, by id
      const tier = (w: string) => /shotgun|coach|pump/.test(w) ? 'shotgun' : /magnum|357|\.44|python/.test(w) ? 'magnum' : /smg|tommy|thompson|grease|mac|auto/.test(w) ? 'auto' : /saturday|\.22|\.25|derringer|junk|zip/.test(w) ? 'cheap' : 'service';
      g.on('shot', (e: { origin: [number, number, number]; dir: [number, number, number]; weapon: string }) => {
        a.gunshot(e.origin, tier(e.weapon), { indoors: indoors() });
        const to: [number, number, number] = [e.origin[0] + e.dir[0] * 60, e.origin[1] + e.dir[1] * 60, e.origin[2] + e.dir[2] * 60];
        a.bulletPass(e.origin, to);
      });
      g.on('impact', (e: { point: [number, number, number]; material: string }) => {
        const m = /metal|car/.test(e.material) ? 'car' : /glass/.test(e.material) ? 'glass' : /wood/.test(e.material) ? 'wood' : /concrete|asphalt/.test(e.material) ? 'concrete' : /dirt|soil/.test(e.material) ? 'dirt' : 'brick';
        a.bulletImpact(e.point, m);
      });
    },
  };
  return glue;
}
