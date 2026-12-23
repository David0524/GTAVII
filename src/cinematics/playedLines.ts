/**
 * Which lines of a dialogue a cutscene speaks: exactly those the mission runner would, for this state and these picks.
 * Walks the script with gameplay's own rules (dialogueWalk: conditions, goto) on a copy of the state, carrying the
 * effects of each line and choice as it goes, and stops at the first choice that has no pick yet. Pure.
 */
import { linePlays, nextLine, type WalkLine, type WalkState } from '../mission/dialogueWalk';

interface Effects { setFlags?: string[]; setRelationships?: Record<string, number>; money?: number }
export type SceneLine = WalkLine & Effects & { choices?: ({ goto?: string } & Effects)[] };

/** Refs (`dlg.x#l1`) that play, the choices reached included. */
export function playedLines(script: string, lines: readonly SceneLine[], state: WalkState, picks: ReadonlyMap<string, number> = new Map()): Set<string> {
  const st: WalkState = { ...state, flags: { ...state.flags }, relationships: { ...state.relationships } }, out = new Set<string>();
  const apply = (e: Effects | undefined) => {
    for (const f of e?.setFlags ?? []) st.flags[f] = true;
    for (const [k, d] of Object.entries(e?.setRelationships ?? {})) st.relationships![k] = (st.relationships![k] ?? 0) + d;
    if (e?.money && st.money !== undefined) st.money += e.money;
  };
  const byId = new Map(lines.map((l, k) => [l.id, k])); let steps = lines.length * 4;
  for (let i = lines.length ? 0 : -1; i >= 0 && steps-- > 0;) {
    const l = lines[i], ref = `${script}#${l.id}`;
    if (!linePlays(l, st)) { i = i + 1 < lines.length ? i + 1 : -1; continue; }
    out.add(ref);
    if (l.choices?.length) {
      const k = picks.get(ref); if (k === undefined) break;
      apply(l.choices[k]); i = nextLine(lines, i, k, byId); continue;
    }
    apply(l); i = nextLine(lines, i, undefined, byId);
  }
  return out;
}
