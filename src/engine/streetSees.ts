/**
 * What happened in the street, for the people who are in it: the sim builds their reactions (its shapes, 24 Dec). A shot, a blow that landed, the gun in the
 * player's hand (four times a second while he aims), somebody who goes down and gets up again. Who saw or heard it is for the sim to say.
 */
type V3 = readonly number[];
export type StreetEvent =
  | { type: 'gunfire'; x: number; y: number; z: number; byPlayer: boolean; indoors?: boolean }
  /** x, z: where the one who strikes stands */
  | { type: 'punch'; x: number; z: number; byPlayer: boolean; pedId?: number }
  | { type: 'gun'; x: number; z: number; drawn: boolean; aiming: boolean; yaw: number }
  /** pedId: a passer-by of the sim's; none for the men of a job. `seconds`: how long he will lie there at least */
  | { type: 'personDown'; x: number; z: number; seconds: number; pedId?: number }
  | { type: 'personUp'; pedId?: number; x: number; z: number };
interface Game {
  on(k: string, f: (e: never) => void): unknown; suspect(): { id: string; pos: V3 } | null; pc: { weapon: string; aiming: boolean }; reg: { weapon(id: string): { class: string } };
  melee: { fighters: Map<string, { state: string }> }; actors: Map<string, { pos(): V3 }>;
}
/** s between two looks at an aimed gun; a man knocked down by a blow; one who is shot or knocked out */
const LOOK = 0.24, FLOORED = 2.5, OUT = 600;
const pedOf = (id: string) => { const m = /^(?:ped|brawl):(\d+)$/.exec(id); return m ? { pedId: Number(m[1]) } : {}; };

export function bindStreetSees(g: Game, tell: (e: StreetEvent) => void, indoors: () => boolean = () => false) {
  const me = () => g.suspect()?.id ?? 'player', down = new Map<string, boolean>(); let out = false, aim = false, t = 0;
  const falls = (id: string, seconds: number) => { const at = g.actors.get(id)?.pos(); if (!at || id === me() || (down.has(id) && seconds < OUT) || down.get(id)) return; down.set(id, seconds >= OUT); tell({ type: 'personDown', x: at[0], z: at[2], seconds, ...pedOf(id) }); };
  g.on('shot', ((e: { origin: V3; shooter?: string; player?: boolean }) => { const by = e.shooter ?? me(); tell({ type: 'gunfire', x: e.origin[0], y: e.origin[1], z: e.origin[2], byPlayer: e.player ?? by === me(), ...(indoors() ? { indoors: true } : {}) }); }) as never);
  g.on('hit', ((e: { target?: string; shooter?: string; from: V3 | null; melee?: string; blocked?: boolean; killed?: boolean; downed?: boolean }) => {
    if (!e.target || e.blocked) return; const by = e.shooter ?? me(); if (e.melee && e.from) tell({ type: 'punch', x: e.from[0], z: e.from[2], byPlayer: by === me(), ...pedOf(e.target) });
    if (e.downed && !e.killed && e.melee && pedOf(e.target).pedId !== undefined) return; // (a passer-by put out by a fist: the sim lays him down, and up again after half a minute)
    if (e.killed || e.downed) falls(e.target, OUT);
  }) as never);
  g.on('melee', ((e: { kind: string; id?: string }) => { if (e.kind === 'knockdown' && e.id) falls(e.id, FLOORED); }) as never);
  return {
    /** every frame */
    update(dt: number, yaw: number) {
      const s = g.suspect(), drawn = !!s && g.reg.weapon(g.pc.weapon).class !== 'melee', aiming = drawn && g.pc.aiming; t += dt;
      if (s && (drawn !== out || aiming !== aim || (aiming && t >= LOOK))) { t = 0; out = drawn; aim = aiming; tell({ type: 'gun', x: s.pos[0], z: s.pos[2], drawn, aiming, yaw }); }
      for (const [id, forGood] of down) { if (forGood) { if (!g.actors.has(id)) down.delete(id); continue; } const f = g.melee.fighters.get(id); if (f?.state === 'down') continue; down.delete(id); const at = g.actors.get(id)?.pos(); if (at) tell({ type: 'personUp', x: at[0], z: at[2], ...pedOf(id) }); }
    },
  };
}
