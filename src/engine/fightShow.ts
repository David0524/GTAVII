/**
 * Blows and reloads on the body, in the time the rules give them. The clips used to run at their own pace: an opponent's fist was out after 0.20 s and
 * his blow landed at 0.38 s, a heavy one looked like a jab, a shot had to be reloaded in 2.6 s and the hands were done after 1.7, or never began.
 */
export interface Shown { play?(action: string, o?: { loop?: boolean; speed?: number; blendIn?: number }): Promise<void>; stopAct?(name: string): void;
  /** characters' whole-body blows, guard and revolver reload (moves.bin) */ blow?(kind: Blow | 'shove', windup: number): Promise<unknown>; reload?(o: { seconds?: number; rounds?: number }): Promise<unknown>; stopReload?(): void }
export type Blow = 'light' | 'heavy' | 'kick' | 'grapple';

/** when the fist has arrived in the clip, at its own pace (s); measured on the body, tests/fightShow.test.ts */
export const CONTACT = { punch_light: 0.2, punch_heavy: 0.25 } as const;
/** length of the reload clip (s) */
export const RELOAD_CLIP = 1.67;
/** slower than this a blow is no blow any more, faster than that it is a twitch */
const SLOW = 0.5, FAST = 1.8;

/** the clip for a blow and its pace, so that the fist is there when the wind-up ends. There is no clip of a kick or a grab yet. */
export function blowClip(kind: Blow, windup: number): { clip: keyof typeof CONTACT; speed: number } {
  const clip = kind === 'heavy' || kind === 'kick' ? 'punch_heavy' : 'punch_light'; return { clip, speed: Math.max(SLOW, Math.min(FAST, CONTACT[clip] / Math.max(0.05, windup))) };
}
export function showBlow(c: Shown, kind: Blow, windup: number) { if (c.blow) { void c.blow(kind, windup)?.catch(() => undefined); return; } const b = blowClip(kind, windup); void c.play?.(b.clip, { speed: b.speed, blendIn: Math.min(0.12, windup * 0.4) }).catch(() => undefined); }

interface Gun { reloading?: { dur: number; perRound: boolean } | null; loaded?: number; def?: { family?: string; magazine?: number } }
/** Call every frame with the gun in his hands; `was` is what the last call returned. Round by round (the pump gun, the rifle): over and over until the last one is in. */
export function showReload(c: Shown, gun: Gun | null | undefined, was: boolean): boolean {
  const r = gun?.reloading ?? null; if (!!r === was) return was;
  // a revolver: loose rounds, two at a time, as many as are missing, in the time the rules give
  if (r && c.reload && gun?.def?.family === 'revolver') { void c.reload({ rounds: Math.max(1, (gun.def.magazine ?? 6) - (gun.loaded ?? 0)), seconds: r.dur })?.catch(() => undefined); return true; }
  if (r) void c.play?.('reload', r.perRound ? { loop: true, speed: 1 } : { speed: RELOAD_CLIP / Math.max(0.5, r.dur), blendIn: 0.15 }).catch(() => undefined); else { c.stopReload?.(); c.stopAct?.('reload'); }
  return !!r;
}

/** The club or blade a melee weapon of the rules looks like (no weapon was ever to be seen: the Carriers' man swung a briefcase). */
export function clubOf(id: string | null | undefined): 'tire_iron' | 'pipe' | 'bat' | 'nightstick' | 'knife' | 'bottle' | null {
  const m = /(tire_iron|pipe|nightstick|bat|knife|bottle|razor|crowbar|wrench|blackjack|cutter|club)/.exec(id ?? '')?.[1]; if (!m) return null;
  const like: Record<string, 'knife' | 'tire_iron' | 'nightstick'> = { razor: 'knife', cutter: 'knife', crowbar: 'tire_iron', wrench: 'tire_iron', blackjack: 'nightstick', club: 'nightstick' }; return like[m] ?? (m as 'pipe');
}
