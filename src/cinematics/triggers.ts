/** Which cutscene stands in for which dialogue objective (narrative's content/cutscene_triggers.json). Pure lookup. */
export interface SceneTrigger { cutscene: string; mission: string; objective: string; replaces: string; choices?: string[] }
/** The cutscene file id (`m01_offer`) for a dialogue objective, or null when its lines are spoken in the world. */
export function sceneFor(table: readonly SceneTrigger[], mission: string, objective: string, script: string): string | null {
  const t = table.find((r) => r.mission === mission && r.objective === objective && r.replaces === script);
  return t ? t.cutscene.replace(/^cut\./, '') : null;
}
