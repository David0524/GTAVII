/**
 * What two bystanders say to each other a little after a shot, a blow, a drawn gun, a car on the sidewalk or somebody on the ground (narrative's
 * content/after_talk.json). The sim says who turns to whom, and when (`pedReacts`, act 'tell'); here is which exchange: every one of an event before any
 * comes again, a few for each event, with a breath between them. Pure; main.ts plays it.
 */
export interface AfterTalkFile { rules?: { radiusM?: number; maxPerEvent?: number; gapS?: [number, number] }; talk?: { id: string; event: string; script: string }[] }
/** the sim's word for what happened -> narrative's */
const EVENT: Record<string, string> = { down: 'body', shot: 'shot', punch: 'punch', gun: 'gun', car: 'car' };
/** s after which the same kind of thing is a new event */
const NEW_S = 150;

export class AfterTalk {
  private heard = new Map<string, number>(); private n = 0; private count = new Map<string, { at: number; n: number }>(); private free = -1e9;
  constructor(private file: AfterTalkFile, private rng: () => number = Math.random) {}
  /** `t`: s of play; `away`: m from the player to who speaks; `busy`: a scene, a call, a voice or a fight is on */
  told(cause: string, t: number, away: number, busy: boolean): string | null {
    const R = this.file.rules ?? {}, event = EVENT[cause] ?? cause, c = this.count.get(event), had = c && t - c.at < NEW_S ? c : { at: t, n: 0 };
    if (busy || away > (R.radiusM ?? 30) || t < this.free || had.n >= (R.maxPerEvent ?? 2)) return null;
    const pick = (this.file.talk ?? []).filter((q) => q.event === event).sort((a, b) => (this.heard.get(a.id) ?? -1) - (this.heard.get(b.id) ?? -1))[0]; if (!pick) return null;
    const [lo, hi] = R.gapS ?? [12, 25]; this.heard.set(pick.id, this.n++); had.n++; had.at = t; this.count.set(event, had); this.free = t + lo + this.rng() * (hi - lo); return pick.script;
  }
}
