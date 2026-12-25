/** Which cutscene stands in for which dialogue objective (narrative's content/cutscene_triggers.json). Pure lookup. */
export interface SceneTrigger { cutscene: string; mission: string; objective: string; replaces: string; choices?: string[] }
/** the scenes that may come next while a job stands at step `idx`: of this one and the two after it */
export function scenesAhead(table: readonly SceneTrigger[], mission: string, objectives: readonly { id: string }[], idx: number): string[] { const ids = objectives.slice(idx, idx + 3).map((o) => o.id); return table.filter((r) => r.mission === mission && ids.includes(r.objective)).map((r) => r.cutscene.replace(/^cut\./, '')); }
/** The cutscene file id (`m01_offer`) for a dialogue objective, or null when its lines are spoken in the world. */
export function sceneFor(table: readonly SceneTrigger[], mission: string, objective: string, script: string): string | null {
  const t = table.find((r) => r.mission === mission && r.objective === objective && r.replaces === script);
  return t ? t.cutscene.replace(/^cut\./, '') : null;
}
