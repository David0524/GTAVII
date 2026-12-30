// trial: only the merged cars' Perlin noise gives 0 at once. The cars are the one material with 80 (Low) or 96 (High) corners a pixel in corners.py's table
(() => { const P = WebGL2RenderingContext.prototype, o = P.shaderSource; globalThis.__emptied = 0; globalThis.__seen = {}; P.shaderSource = function (sh, src) {
  const at = src.indexOf('void main'); if (at < 0 || !/fragColor|out vec4/.test(src)) return o.call(this, sh, src);
  const re = /((?:^|\n)\s*(?:highp\s+)?(float|vec2|vec3|vec4)\s+(fn\d+)\s*\([^;{]*\)\s*\{)([\s\S]*?)\n\}/g, F = new Map([...src.slice(0, at).matchAll(re)].map((m) => [m[3], m[4]])), names = [...src.slice(0, at).matchAll(/(?:^|\n)\s*(?:highp\s+)?\w+\s+(fn\d+)\s*\([^;{]*\)\s*\{/g)].map((m) => m[1]);
  const calls = (s, k) => (s.match(new RegExp(`\\b${k}\\s*\\(`, 'g')) ?? []).length, cor = new Map();
  for (const [n, b] of F) { const c = names.filter((k) => k !== n).map((k) => calls(b, k)); if (c.filter((x) => x === 8).length >= 2) cor.set(n, 8); else if (c.filter((x) => x === 4).length >= 2) cor.set(n, 4); }
  const count = (s, d = 0) => (d > 5 ? 0 : [...F.keys()].reduce((t, k) => { const c = calls(s, k); return c ? t + c * (cor.get(k) ?? count(F.get(k), d + 1)) : t; }, 0)), total = count(src.slice(at));
  if (total) globalThis.__seen[total] = (globalThis.__seen[total] ?? 0) + 1;
  if (total === (/quality=low/.test(location.search) ? 80 : 96)) { globalThis.__emptied++; src = src.replace(re, (all, head, type, name) => (cor.has(name) ? `${head}\n\treturn ${type}( 0.0 );\n}` : all)); }
  return o.call(this, sh, src); }; })();
