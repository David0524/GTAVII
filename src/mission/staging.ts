/**
 * Who has to be in a scene, and who of them the engine still has to bring. narrative's content/scene_staging.json says who
 * stands where; a dialogue it doesn't list falls back to the people who speak in it. Pure.
 */
import { lineIf, linePlays, type WalkLine, type WalkState } from './dialogueWalk';

export interface StagePerson { who: string; /** the room's own place for them (interiors' slot role) */ slot?: string; /** where, in words */ spot?: string; pose?: string; /** 'player', someone else in the scene, or a thing */ faces?: string; if?: string; /** what they hold, first the right hand, then the left (characters/props/castProps: 'typewriter') */ carries?: string[]; /** in the scene, but not whom the lead goes up to: Brannock on the station stairs while she buys a token */ aside?: boolean }
export interface SceneStaging { mission: string; objective: string; place?: string; /** voice: a telephone or a radio, nobody to see */ mode?: string; people?: StagePerson[]; offstage?: string[];
  /** the room's place the lead takes for the talk, if it is a seat: "Sit and eat with Mi-sook" (interiors' slot role) */ lead_slot?: string;
  /** the lead watches them from this far off (m) and does not come up to them: a stakeout */ watch?: number;
  /** a car that stands at the kerb there, and who sits in it; it stays until the job is over */ car?: { /** only then is it there (M29: Calloway's, when the ledger goes to her) */ if?: string; /** a car of the job (content/vehicle_roles.json): it is the same one in the steps after */ role?: string; vclass?: string; model?: string; /** '#2f4a35' */ paint?: string; /** switched on: 'beacon' (a fire engine at the curb), 'head', 'hazard' */ lights?: string[]; seats?: Record<string, 'driver' | 'passenger'> } }

const isPerson = (id: string | undefined): id is string => !!id && (id.startsWith('char.') || id.startsWith('npc.'));

/** Everyone with a line that will play as things stand; a choice could lead to any of its branches, so those all count. */
export function speakersOf(lines: readonly (WalkLine & { speaker?: string })[], state: WalkState): string[] {
  return [...new Set(lines.filter((l) => l.text && linePlays(l, state)).map((l) => l.speaker).filter(isPerson))];
}

/** The people to bring: listed (or speaking), not on the telephone, and not `present` already (the lead, a companion, the giver). */
export function peopleFor(s: SceneStaging | null, speakers: readonly string[], offstage: readonly string[], present: ReadonlySet<string>, state: WalkState): StagePerson[] {
  if (s?.mode === 'voice') return [];
  const off = new Set([...offstage, ...(s?.offstage ?? [])]);
  const list = s?.people ? s.people.filter((p) => lineIf(p.if, state.flags)) : speakers.map((who): StagePerson => ({ who, faces: 'player' }));
  const seen = new Set<string>();
  return list.filter((p) => isPerson(p.who) && !off.has(p.who) && !present.has(p.who) && !seen.has(p.who) && !!seen.add(p.who));
}

/** Where `n` people stand round a point, facing in: a half circle of `r` m on the far side from `from`, so none has his back to who comes. */
export function halfCircle(at: { x: number; z: number }, from: { x: number; z: number }, n: number, r = 1.7): { x: number; z: number }[] {
  const base = Math.atan2(at.x - from.x, at.z - from.z);
  return Array.from({ length: n }, (_, i) => { const a = base + (n === 1 ? 0 : (i / (n - 1) - 0.5) * Math.PI * 0.8); return { x: at.x + Math.sin(a) * r, z: at.z + Math.cos(a) * r }; });
}

/** a `spot` that is in a street lamp's light */
export const LIT = /\bhis stand\b|\b(street)?(lamp|light)\b|\bmarquee\b/i;
