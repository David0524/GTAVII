/**
 * What a generated fragment shader asks of a pixel, from its text (GLSL or WGSL, as three writes it). three writes a shared value where it is
 * first asked for and once more in every branch that cannot see that place: 63 texture reads for 8 meant (weather, 24 Dec).
 *   written   texture reads in the text, functions counted once per call
 *   path      the most that one pixel can run through (of if and else, the dearer one; a loop's body counts once and is reported)
 *   meant     different reads on that path: same texture, same coordinates after every intermediate name is replaced by what it stands for
 *   ops       arithmetic and function calls on the dearest path, a rough size and no cycle count
 */
export interface ShaderCount { written: number; path: number; meant: number; again: { read: string; times: number }[]; branches: number; loops: number; ops: number; opsAgain: number; noise: number; lines: number }
interface Block { kind: 'seq' | 'if' | 'loop'; stmts: (string | Block)[]; other?: Block; head: string }

const READ = /\b(texture|textureLod|textureGrad|texelFetch|textureLoad|textureSample(?:Level|Bias|Grad|Compare|CompareLevel)?|textureGather)\s*\(/g;
const args = (s: string, open: number) => { let d = 0; for (let i = open; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')' && --d === 0) return s.slice(open + 1, i); } return s.slice(open + 1); };
const reads = (s: string) => { const out: string[] = []; for (const m of s.matchAll(READ)) out.push(`${m[1]}(${args(s, m.index! + m[0].length - 1).replace(/\s+/g, ' ').trim()})`); return out; };
const opsOf = (s: string) => (s.match(/[-+*/](?!=)(?=\s)|\b[a-z][A-Za-z0-9_]*\s*\(/g) ?? []).filter((x) => !/^(vec\d|vec\d<|mat\d|float|int|uint|bool|if|for|while|switch|return)\s*\(/.test(x)).length;

/** body text (between the outer braces) into statements and blocks */
function parse(t: string): Block {
  let i = 0; const root: Block = { kind: 'seq', stmts: [], head: '' };
  const seq = (into: Block) => {
    let buf = '';
    while (i < t.length) {
      const c = t[i];
      if (c === ';') { const s = buf.trim(); if (s) into.stmts.push(s); buf = ''; i++; }
      else if (c === '{') {
        i++; const head = buf.trim(); buf = ''; const kind = /\b(for|while|loop)\b/.test(head) ? 'loop' : /\bif\b/.test(head) ? 'if' : 'seq', b: Block = { kind, stmts: [], head }; seq(b);
        if (/^else\b/.test(head)) { let p = into.stmts[into.stmts.length - 1] as Block; while (typeof p === 'object' && p.other) p = p.other; if (typeof p === 'object' && p.kind === 'if') { p.other = b; continue; } }
        into.stmts.push(b);
      }
      else if (c === '}') { i++; const s = buf.trim(); if (s) into.stmts.push(s); return; }
      else if (c === '(') { const start = i; let d = 0; do { if (t[i] === '(') d++; else if (t[i] === ')') d--; i++; } while (d && i < t.length); buf += t.slice(start, i); } // (a for's semicolons)
      else { buf += c; i++; }
    }
  };
  seq(root); return root;
}

export function countShader(source: string): ShaderCount {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, ''), fns = new Map<string, Block>();
  // functions: GLSL `type name ( … ) {`, WGSL `fn name ( … ) -> … {`
  for (const m of text.matchAll(/(?:\bfn\s+(\w+)\s*\([^{;]*\{)|(?:^|\n)\s*(?:highp\s+|mediump\s+)?(?:void|float|int|uint|bool|[biu]?vec[234]|mat[234])\s+(\w+)\s*\([^;{]*\)\s*\{/g)) {
    const open = m.index! + m[0].length - 1; let d = 0, e = open; for (; e < text.length; e++) { if (text[e] === '{') d++; else if (text[e] === '}' && --d === 0) break; }
    fns.set(m[1] ?? m[2], parse(text.slice(open + 1, e)));
  }
  const main = fns.get('main') ?? parse(text), uses = (s: string) => [...s.matchAll(/\b(\w+)\s*\(/g)].map((m) => m[1]).filter((n) => n !== 'main' && fns.has(n));
  const hash = (t: string) => { let a = 5381, b = 52711; for (let k = 0; k < t.length; k++) { a = (Math.imul(a, 33) ^ t.charCodeAt(k)) | 0; b = (Math.imul(b, 31) + t.charCodeAt(k)) | 0; } return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`; };
  // what each name holds at this point, as a compiler numbers values: the same text written again into another name is the same value
  type Env = Map<string, string>; const now = (e: string, env: Env) => e.replace(/\s+/g, ' ').trim().replace(/(?<![\w.#])[A-Za-z_]\w*/g, (n) => env.get(n) ?? n), short = (v: string) => (v.length > 60 ? `#${hash(v)}` : `(${v})`);
  let branches = 0, loops = 0, noise = 0;
  interface Sum { written: number; reads: string[]; ops: number; rhs: [string, number][] }
  const none = (): Sum => ({ written: 0, reads: [], ops: 0, rhs: [] }), add = (a: Sum, b: Sum) => { a.written += b.written; a.reads.push(...b.reads); a.ops += b.ops; a.rhs.push(...b.rhs); };
  const inFn = new Map<string, Sum>();
  const line = (t: string, env: Env, top: boolean): Sum => {
    const r = reads(t), o = none(); o.written = r.length; o.reads = r.map((x) => now(x, env)); o.ops = opsOf(t); if (top) noise += (t.match(/\bmx_\w*noise\w*\s*\(/g) ?? []).length;
    for (const n of uses(t)) { let v = inFn.get(n); if (!v) { inFn.set(n, none()); inFn.set(n, (v = sum(fns.get(n)!, new Map(), false))); } const at = v.reads.length ? hash(now(t, env)) : ''; add(o, { ...v, reads: v.reads.map((x) => `${n}[${at}]:${x}`), rhs: [] }); }
    // [declaration] name[.part] op= value
    const m = /^(?:(?:const|let|var)\s+)?(?:(?:highp\s+|mediump\s+)?[A-Za-z_][\w]*(?:<[\w\s,<>]*>)?\s+)?([A-Za-z_]\w*)((?:\.\w+|\[[^\]]*\])*)(?:\s*:\s*[\w<>, ]+)?\s*([-+*/]?)=(?!=)\s*([\s\S]+)$/.exec(t);
    if (m) { const v = now(m[4], env); if (top && o.ops >= 3) o.rhs.push([v, o.ops]); env.set(m[1], short(m[2] || m[3] ? `${env.get(m[1]) ?? m[1]}${m[2]}${m[3]}=${v}` : v)); }
    return o;
  };
  const sum = (b: Block, env: Env, top: boolean): Sum => {
    const o = none();
    for (const t of b.stmts) {
      if (typeof t === 'string') { add(o, line(t, env, top)); continue; }
      const head = t.head.replace(/^(else\s+)?(if|for|while|loop)\b/, ''), cond = short(now(head, env)); if (head) add(o, line(head, new Map(env), top));
      if (t.kind === 'if') branches++; if (t.kind === 'loop') { loops++; for (const n of writes(t)) env.set(n, `~${n}${loops}`); }
      const ea = new Map(env), eb = new Map(env), x = sum(t, ea, top), y = t.other ? sum(t.other, eb, top) : none(); o.written += x.written + y.written;
      const pick = x.reads.length !== y.reads.length ? (x.reads.length > y.reads.length ? x : y) : x.ops >= y.ops ? x : y; o.reads.push(...pick.reads); o.ops += pick.ops; o.rhs.push(...pick.rhs);
      if (t.kind === 'seq') { for (const [k, v] of ea) env.set(k, v); continue; }
      for (const k of new Set([...ea.keys(), ...eb.keys()])) { const p = ea.get(k), q = eb.get(k); if (p === q) env.set(k, p!); else if (env.get(k) === undefined && /^node(Var|Const)\d+$/.test(k) && (p === undefined || q === undefined)) env.set(k, (p ?? q)!); else env.set(k, short(`${cond}?${p}:${q}`)); } // (a node variable first given a value inside a branch is only read where it was given)
    }
    return o;
  };
  const writes = (b: Block): string[] => b.stmts.flatMap((t) => (typeof t === 'string' ? [/^(?:[\w<>]+\s+)?([A-Za-z_]\w*)[.\w[\]]*\s*[-+*/]?=/.exec(t)?.[1] ?? ''] : [...writes(t), ...(t.other ? writes(t.other) : [])])).filter(Boolean);
  const S = sum(main, new Map(), true), n = new Map<string, number>(); for (const r of S.reads) n.set(r, (n.get(r) ?? 0) + 1);
  const seenRhs = new Set<string>(); let opsAgain = 0; for (const [r, k] of S.rhs) { if (seenRhs.has(r)) opsAgain += k; else seenRhs.add(r); }
  return { written: S.written, path: S.reads.length, meant: n.size, again: [...n].filter(([, t]) => t > 1).map(([read, times]) => ({ read: read.slice(0, 120), times })).sort((a, b) => b.times - a.times), branches, loops, ops: S.ops, opsAgain, noise, lines: text.split('\n').filter((l) => l.trim()).length };
}
