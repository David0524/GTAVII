/**
 * What a face does with a line beyond the mouth, from its words and its emotion: two or three intentions, one a phrase; the brows on the
 * words that count; eyes that come up from the work to the listener and go back; a blink where a thought turns; a breath before speaking;
 * a small nod on the stress. Every line gets it (performance.ts); what a scene's author keyed by hand comes first. Fixed for a line, no chance.
 */
export interface Act { /** [seconds from the line's start, expression, weight, blend] */ expr: [number, string, number, number][]; /** eyes to the listener, from and to */ up: [number, number][]; /** [time, metres down] at the look target */ nod: [number, number][] }
type Mood = Record<string, number>;
/** the face under the whole line, and how lively it is */
const MOOD: [RegExp, Mood, number][] = [
  [/warm|friendly|kind|gentle|fond|tender|soft|grateful|courtly/, { smile: 0.22, squint: 0.16 }, 1], [/cheer|delight|pleased|bright|expansive|triumph|relieved|satisf/, { smile: 0.4, squint: 0.22, brow_raise: 0.12 }, 1.25],
  [/funny|amused|wry|cocky|smug|charming|smooth|easy/, { smirk: 0.34, squint: 0.12 }, 1.1], [/dry|flat|cool|cold|blunt|formal|crisp|precise/, { squint: 0.16, brow_furrow: 0.06 }, 0.6],
  [/angry|outrag|indignant|sharp|cutting|sour|bitter|annoyed|gruff|loud/, { brow_furrow: 0.5, squint: 0.24, sneer: 0.16 }, 1.2], [/panic|alarm|startl|surpris|shaken|breathless|urgent|rapid|nervous/, { eyes_wide: 0.3, brow_raise: 0.24, fear: 0.18 }, 1.3],
  [/sad|asham|moved|breaking|wistful|hollow|rueful|pleading|humble/, { sad: 0.4, squint: 0.08 }, 0.8], [/tired|weary|low|quiet|slow|grave|serious|whisper/, { brow_furrow: 0.12, sad: 0.12 }, 0.55],
  [/worried|careful|suspicious|puzzled|curious|noticing|evasive|conspir/, { brow_furrow: 0.24, squint: 0.24 }, 1], [/brisk|firm|steady|decid|decisive|proud|honest|earnest|impressed/, { brow_furrow: 0.12, squint: 0.16 }, 1],
];
const NO = /\b(no|not|never|nobody|nothing|none|without|\w+n[’']t)\b/i, NUM = /\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|thirty|forty|fifty|hundred|thousand|\d+|every\w*|all)\b/i, SMALL = /^(a|an|the|of|to|in|on|at|and|or|but|it|is|was|i|you|he|she|we|they|us|me|him|her|them|my|your|his|its|for|that|this|with|as|by|be|do|so|if)$/i;
const cache = new Map<string, Act>();
/** `rests`: when the voice falls silent (seconds), where known: the phrases then break where the voice does */
export function act(text: string, emotion: string | undefined, seconds: number, rests: number[] = []): Act {
  const key = `${text}|${emotion}|${seconds.toFixed(2)}|${rests.length}`, hit = cache.get(key); if (hit) return hit;
  const out: Act = { expr: [], up: [], nod: [] }; if (emotion === 'inner' || seconds < 0.4) return out;
  let h = 7; for (const c of text) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; const rnd = () => { h = (Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) + 0x297a2d39) | 0; return ((h ^ (h >>> 12)) >>> 0) / 4294967296; };
  const [, mood, live] = MOOD.find(([re]) => re.test(emotion ?? '')) ?? [null, { squint: 0.1, brow_furrow: 0.06 } as Mood, 0.8];
  // phrases, and when each is said: by length, then moved to the voice's own nearest silence
  const parts = (text.match(/[^.,:;!?…—–]+[.,:;!?…—–]*/g) ?? [text]).map((s) => s.trim()).filter((s) => /\w/.test(s)), size = parts.map((s) => s.length + (/[.!?…]$/.test(s) ? 5 : 2)), all = size.reduce((a, b) => a + b, 0);
  let t = 0; const ends = size.map((n) => (t += (n / all) * seconds)); for (let i = 0; i < ends.length - 1; i++) { const r = rests.filter((x) => x > 0.15 && x < seconds - 0.15).sort((a, b) => Math.abs(a - ends[i]) - Math.abs(b - ends[i]))[0]; if (r !== undefined && Math.abs(r - ends[i]) < 0.6) ends[i] = r; }
  const E = (at: number, name: string, w: number, blend: number) => { out.expr.push([Math.max(-0.45, at), name, +w.toFixed(3), blend]); };
  // a breath, and the face takes its mood before the first word
  E(-0.42, 'breath', 0.8, 0.26); E(-0.08, 'breath', 0, 0.3); for (const k in mood) E(-0.3, k, mood[k] * 0.7, 0.45);
  let raised = false; // (brows up twice running says less than once)
  parts.forEach((p, i) => {
    let lifted = false;
    const a = i ? ends[i - 1] : 0, b = ends[i], d = Math.max(0.2, b - a), words = p.replace(/[^\w’' -]/g, '').split(/\s+/).filter(Boolean), last = i === parts.length - 1;
    // where its weight falls: the last word that carries meaning
    let k = words.length - 1; while (k > 0 && SMALL.test(words[k])) k--; const at = a + d * ((words.slice(0, k).join(' ').length + words[k].length * 0.35) / Math.max(1, words.join(' ').length)) * 0.92;
    const no = NO.test(p), ask = /\?$/.test(p), name = i > 0 && words.length < 4 && /^[A-Z][a-z]{3,}$/.test(words[words.length - 1]) && last, count = !no && NUM.test(p), f = live * (0.8 + 0.4 * rnd());
    if (ask) { E(a + d * 0.35, 'brow_raise', 0.42 * f, 0.3); E(b + 0.35, 'brow_raise', mood.brow_raise ?? 0, 0.4); }
    else if (no) { E(at - 0.22, 'brow_furrow', (mood.brow_furrow ?? 0) + 0.3 * f, 0.16); E(at - 0.1, 'squint', (mood.squint ?? 0) + 0.18 * f, 0.18); E(at + 0.45, 'brow_furrow', mood.brow_furrow ?? 0, 0.4); E(at + 0.5, 'squint', mood.squint ?? 0, 0.4); }
    else if (rnd() < (raised ? 0.3 : count ? 0.9 : 0.55)) { lifted = true; E(at - 0.16, 'brow_raise', (mood.brow_raise ?? 0) + (count ? 0.34 : 0.24) * f, 0.14); E(at + 0.24, 'brow_raise', mood.brow_raise ?? 0, 0.34); }
    if (name && !(mood.brow_furrow > 0.3)) { E(a + 0.05, 'smile', Math.max(mood.smile ?? 0, 0.3), 0.4); E(a + 0.1, 'squint', Math.max(mood.squint ?? 0, 0.24), 0.4); }
    // each phrase has its own weight: the mood grows and gives way, the second half of a line stronger than the first
    for (const m in mood) if (m !== 'brow_furrow' && m !== 'brow_raise') E(a + 0.05, m, mood[m] * (0.75 + 0.5 * rnd() + (last ? 0.15 : 0)), 0.5);
    raised = lifted; if (words.length > 1) out.nod.push([at, (no ? 0.03 : 0.045) * f]);
    // the eyes come up for what is meant for the other person: a claim, a question, the last word; short beats stay with the work
    if (words.length >= 4 || last || ask) out.up.push([a + d * (words.length >= 4 ? 0.3 : 0.05), b + (last ? 0.6 : 0.12)]);
    if (!last && (d > 0.9 || rnd() < 0.5)) { const q = b - 0.02; for (const s of ['blink_l', 'blink_r']) { E(q, s, 1, 0.07); E(q + 0.11, s, 0, 0.16); } }
  });
  for (const n of new Set(out.expr.map((e) => e[1]))) E(seconds + 0.5, n, 0, 0.8);
  out.expr.sort((a, b) => a[0] - b[0]); cache.set(key, out); return out;
}
/** how far a nod has gone at `t` (metres the look target drops): down in 0.12 s, up in 0.3 s */
export function nodAt(n: [number, number][], t: number): number { let y = 0; for (const [at, a] of n) { const u = t - at + 0.1; if (u > 0 && u < 0.42) y += a * (u < 0.12 ? u / 0.12 : 1 - (u - 0.12) / 0.3); } return y; }
