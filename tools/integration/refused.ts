/**
 * Which refused WebGPU pipelines a check may forgive (oversight's decision of 30 December 2026, engine eceaaff90): the game takes a refused one down and builds it anew.
 * Forgiven only if the name is known, it was refused once, and the log says after it "[asyncLinks] <name>: built anew for N objects" or "<name>: nobody draws with it any more".
 */
export const KNOWN = ['veh-shared-signs'];
export const nameOf = (label: string) => label.replace(/^.*?renderPipeline_/, '').replace(/_\d+$/, '');
export function judge(labels: string[], log: string[], known: readonly string[] = KNOWN): { bad: string[]; text: string } {
  const by = new Map<string, number>(); for (const l of labels) { const n = nameOf(l); by.set(n, (by.get(n) ?? 0) + 1); }
  const bad: string[] = [], good: string[] = [];
  for (const [n, k] of by) {
    const cured = log.some((t) => t.includes(`[asyncLinks] ${n}: built anew for `) || t.includes(`[asyncLinks] ${n}: nobody draws with it any more`));
    if (!known.includes(n)) bad.push(`${n} (${k}): a name not seen before, engine looks at it first`); else if (k > 1) bad.push(`${n}: refused ${k} times`); else if (!cured) bad.push(`${n}: refused and not built anew`); else good.push(n);
  }
  return { bad, text: `refused pipelines: ${labels.length}${good.length ? `, built anew: ${good.join(', ')}` : ''}${bad.length ? `, NOT cured: ${bad.join('; ')}` : ''}` };
}
