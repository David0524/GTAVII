/**
 * What happened in the street, for the people who are in it (oversight, 24 Dec: sim builds their reactions to shots, blows and drawn guns). One call for
 * each: a shot, a blow that landed, a gun in the player's hand or put away again. Who saw or heard it is for the sim to say; `at` is where it happened.
 */
type V3 = readonly number[];
export interface StreetSight {
  kind: 'shot' | 'blow' | 'gunOut' | 'gunAway';
  /** who did it: 'player', 'ped:<sim id>', 'obj.…' for the men of a job, a police unit's id */
  by: string; byPlayer: boolean; x: number; y: number; z: number;
  /** a shot: the way it went. `silent`: nothing to hear */
  dir?: [number, number, number]; weapon?: string;
  /** a blow, or a shot that hit somebody: whom, how it left him, and with what */
  victim?: string; down?: boolean; killed?: boolean; armed?: boolean;
}
interface Game { on(k: string, f: (e: never) => void): unknown; suspect(): { id: string; pos: V3; weaponDrawn?: boolean } | null; pc: { weapon: string }; reg: { weapon(id: string): { class: string } } }
const p3 = (v: V3) => ({ x: v[0], y: v[1], z: v[2] });

export function bindStreetSees(g: Game, tell: (e: StreetSight) => void) {
  const me = () => g.suspect()?.id ?? 'player'; let out = false;
  g.on('shot', ((e: { origin: V3; dir: [number, number, number]; weapon: string; shooter?: string; player?: boolean }) => { const by = e.shooter ?? me(); tell({ kind: 'shot', by, byPlayer: e.player ?? by === me(), ...p3(e.origin), dir: e.dir, weapon: e.weapon }); }) as never);
  g.on('hit', ((e: { target?: string; shooter?: string; from: V3 | null; point?: V3; melee?: string; blocked?: boolean; killed?: boolean; downed?: boolean }) => {
    const at = e.point ?? e.from; if (!e.target || !at || e.blocked) return; const by = e.shooter ?? me();
    tell({ kind: e.melee ? 'blow' : 'shot', by, byPlayer: by === me(), ...p3(at), victim: e.target, down: !!e.downed || !!e.killed, killed: !!e.killed, armed: !e.melee });
  }) as never);
  return {
    /** every frame: a gun in his hand on the street is seen */
    update() { const s = g.suspect(), gun = !!s && g.reg.weapon(g.pc.weapon).class !== 'melee'; if (!s || gun === out) return; out = gun; tell({ kind: gun ? 'gunOut' : 'gunAway', by: s.id, byPlayer: true, ...p3(s.pos), weapon: g.pc.weapon }); },
  };
}
