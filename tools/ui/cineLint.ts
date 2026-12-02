/**
 * Lints every laid-out cutscene against docs/CINE_LANGUAGE.md (src/cinematics/grammar.ts).
 *   npx tsx tools/ui/cineLint.ts [id]     exit 1 on errors
 */
import fs from 'node:fs';
import path from 'node:path';
import { applyLayout, type Cutscene, type CutsceneLayout } from '../../src/cinematics/schema';
import { lint, type LintIssue } from '../../src/cinematics/grammar';
import { setTerrainData, heightAt } from '../../src/shared/terrain';

const ROOT = path.resolve(import.meta.dirname, '../..');
const tb = fs.readFileSync(path.join(ROOT, 'public/data/terrain.bin'));
setTerrainData(tb.buffer.slice(tb.byteOffset, tb.byteOffset + tb.byteLength) as ArrayBuffer);
// actors stand on the sidewalk (kerb height above the road surface)
const ground = (x: number, z: number) => heightAt(x, z) + 0.15;
export function lintAll(only?: string): Record<string, LintIssue[]> {
  const res: Record<string, LintIssue[]> = {};
  const dir = path.join(ROOT, 'content/cutscenes/layout');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.layout.json'))) {
    const id = f.replace('.layout.json', ''); if (only && id !== only) continue;
    const script = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/cutscenes', `${id}.json`), 'utf8')) as Cutscene;
    const layout = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as CutsceneLayout;
    res[id] = lint(applyLayout(script, layout).scene, ground);
  }
  return res;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const all = lintAll(process.argv[2]); let errs = 0;
  for (const [id, issues] of Object.entries(all)) {
    console.log(`${id}: ${issues.filter((i) => i.level === 'error').length} errors, ${issues.filter((i) => i.level === 'warn').length} warnings`);
    for (const i of issues) { console.log(`  ${i.level === 'error' ? 'ERROR' : 'warn '} ${i.shot} [${i.rule}] ${i.text}`); if (i.level === 'error') errs++; }
  }
  process.exit(errs ? 1 : 0);
}
