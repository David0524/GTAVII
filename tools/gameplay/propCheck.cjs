#!/usr/bin/env node
/**
 * Has he in his hand what the words give him? On paper: no game, a second or two.
 *   node tools/gameplay/propCheck.cjs [first] [last]      missions first..last (none: all, side pieces too); exit 1 when a scene of play lacks a thing
 *
 *  MISSING  a scene of play whose note puts a thing in somebody's hands ("with an envelope") and whose `carries` has none (content/scene_staging.json)
 *  LOOK     words that hand something over, or a film's shot that names a thing in a hand and attaches none: to be looked at in the pictures, not a verdict
 * In the running game storyRun.cjs says the same of every line, from what hangs on his hands (stageCheck.cjs, "has no ... in his hand").
 */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
/** word, and the props that are it (characters/props/castProps.ts); [] = there is no such prop yet */
const THINGS = [['coffee', /\b(coffees?|cup of (coffee|tea))\b/i, []], ['envelope', /\benvelopes?\b/i, ['bank_envelope']], ['telephone', /\b(receiver|on the (tele)?phone|at a pay ?phone)\b/i, ['phone_handset']], ['drink', /\b(beer|whiskey|drink|glass of)\b/i, []], ['smoke', /\b(cigarettes?|cigar|smok(es|ing))\b/i, []],
  ['money', /\b(bills|cash) in (his|her) hand|counts? (the )?(bills|money|cash)\b/i, ['bills']], ['newspaper', /\bnewspaper\b/i, ['newspaper']], ['bag', /\b(with|holds?|carr(y|ies)) (a|an|the|his|her) ?(\w+ )?(bag|suitcase|briefcase)\b/i, ['sample_bag']], ['camera', /\bcamera round|with (a|her|his) camera\b/i, []], ['ledger', /\bledger\b/i, ['ledger_open', 'ledger_closed']]];
/** pure: what the words say is in a hand, and who of `held` it is not */
const lacks = (words, held) => THINGS.filter(([, re, props]) => re.test(words ?? '') && !(held ?? []).some((h) => props.includes(h) || props.length === 0)).map(([n, , props]) => ({ thing: n, props }));
const HAND = /\b(hold(s|ing)?|carr(y|ies|ying)|hands? (him|her|over|it)|raises?|lifts?|pours?|drinks?|sips?|lights? (a|his|her)|counts?|pays?|takes? out|puts? down|in (his|her) (hand|fist)|under (his|her) arm)\b/i, HANDS_OVER = /^(here('s| is) (your|the|a)|take (this|the|it)|hold this|this is for you|sign here)\b/i;
function run(from, to) {
  const missions = new Map(fs.readdirSync(path.join(ROOT, 'content/missions')).filter((f) => f.endsWith('.json')).map((f) => read(`content/missions/${f}`)).filter((m) => m.id).map((m) => [m.id, m])), out = [], want = (n) => (from ? n >= from && n <= to : true);
  const name = (id, o) => { const n = missions.get(id)?.number; return `${n ? `M${n}` : id.replace('mission.', '')} ${o}`; };
  for (const s of read('content/scene_staging.json').scenes) { const n = missions.get(s.mission)?.number ?? 0; if (!want(n)) continue;
    for (const p of s.people ?? []) for (const q of lacks(p.spot, p.carries)) if (!(q.thing === 'telephone' && /pay ?phone/i.test(p.spot)) /* the stage gives her the receiver itself */ && !(q.thing === 'bag' && /\bher bag\b/i.test(p.spot)) /* her own, part of what she wears */) out.push({ kind: 'MISSING', n, where: name(s.mission, s.objective), who: p.who, text: `"${p.spot}": no ${q.thing} in his hand${q.props.length ? ` (carries: ["${q.props[0]}"])` : ', and no such prop yet'}` });
    const f = s.script && `content/dialogue/${s.script.replace('dlg.', '')}.json`; if (!f || !fs.existsSync(path.join(ROOT, f))) continue;
    for (const l of read(f).lines ?? []) if (l.text && HANDS_OVER.test(l.text)) out.push({ kind: 'LOOK', n, where: name(s.mission, s.objective), who: l.speaker ?? '', text: `"${l.text}"` }); }
  for (const f of fs.readdirSync(path.join(ROOT, 'content/cutscenes')).filter((q) => /^m\d+_.*\.json$/.test(q))) { const n = +/^m(\d+)/.exec(f)[1]; if (!want(n)) continue; const id = f.replace('.json', ''), L = `content/cutscenes/layout/${id}.layout.json`; if (!fs.existsSync(path.join(ROOT, L))) continue; const lay = read(L), all = JSON.stringify(lay.cast ?? {});
    for (const s of read(`content/cutscenes/${f}`).shots ?? []) { const words = [s.blocking, s.framing, ...(s.beats ?? [])].filter(Boolean).filter((w) => HAND.test(w)), here = JSON.stringify(lay.shots?.[s.id] ?? {}); for (const w of words) for (const [t, re] of THINGS) if (re.test(w) && !/"(attach|prop)"/.test(here + all)) out.push({ kind: 'LOOK', n, where: `M${n} film ${id} ${s.id}`, who: '', text: `${t}: "${w}"` }); } }
  return out.sort((a, b) => (a.kind === b.kind ? a.n - b.n : a.kind === 'MISSING' ? -1 : 1));
}
module.exports = { lacks, run, THINGS };
if (require.main === module) { const [a, b] = process.argv.slice(2).map(Number), R = run(a, b || a); for (const q of R) console.log(`${q.kind.padEnd(8)}${q.where.padEnd(30)}${q.who.replace('char.', '').padEnd(20)}${q.text}`); const m = R.filter((q) => q.kind === 'MISSING').length; console.log(`${m} missing, ${R.length - m} to look at`); process.exit(m ? 1 : 0); }
