/**
 * What eating, drinking or smoking a thing from a shop does (oversight, 24 Dec: "food and drink can be used, with a small health or mood effect").
 * The shops' goods come as words ("cruller 20¢", "bottle of wine $2.50"), so they are known by their names. Small on purpose: a cruller is no bandage.
 */
export interface Eaten { heal?: number; /** stamina back, of 100 */ stamina?: number; /** added to how drunk he is, 0..1 */ intox?: number; how: 'eat' | 'drink' | 'smoke' | 'chew' | 'take' }
const RULES: [RegExp, Eaten][] = [
  [/(bottle|pint) of (rye|whiske?y|gin|vodka)/, { intox: 0.6, how: 'drink' }], [/bottle of wine|\bwine\b/, { intox: 0.4, how: 'drink' }], [/six-?pack/, { intox: 0.5, how: 'drink' }], [/\bbeer\b/, { intox: 0.18, how: 'drink' }], [/whiske?y|shot of rye|highball/, { intox: 0.3, how: 'drink' }],
  [/aspirin/, { heal: 6, how: 'take' }], [/chewing gum|\bgum\b/, { stamina: 4, how: 'chew' }], [/cigar\b|cigarettes/, { stamina: -4, how: 'smoke' }],
  [/coffee|\btea\b|soda|\bcola\b|egg cream|juice|\bmilk\b/, { heal: 2, stamina: 15, how: 'drink' }],
  [/cruller|\bmints?\b|doughnut|donut|danish|\bpie\b|cake|candy|chocolate|cookie|ice cream|peanuts|popcorn/, { heal: 4, stamina: 10, how: 'eat' }],
  [/\bon (rye|a roll|white)\b|sandwich|bagel|knish|pretzel|frank|hot dog|slice|pizza|soup|burger|hero\b|eggs|toast|\bbun\b|dumpling|noodle|pickled egg|apple|banana|orange\b/, { heal: 10, stamina: 10, how: 'eat' }],
];
/** `food`: it came over a food counter, so it is eaten even where no rule knows its name (alcapurria, souvlaki, a dill pickle) */
export function eaten(name: string, food = false): Eaten | null { const n = name.toLowerCase(); for (const [re, e] of RULES) if (re.test(n)) return e; return food ? { heal: 8, stamina: 10, how: 'eat' } : null; }

/** the word when it is gone (he drank his coffee and nothing told him so) */
export function downWord(name: string, how: Eaten['how']): string { const n = name.replace(/\s*\(.*\)$/, '').replace(/^(a|an|the)\s+/i, ''), low = /^[A-Z][a-z]/.test(n) ? n[0].toLowerCase() + n.slice(1) : n; return `You ${{ eat: 'ate', drink: 'drank', smoke: 'smoked', chew: 'chewed', take: 'took' }[how]} the ${low}.`; }
