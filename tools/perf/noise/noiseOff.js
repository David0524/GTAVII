// trial: three's 3D/2D Perlin functions give 0 at once. Finds them in the shader text: a function that calls two helpers 8 (or 4) times each
(() => { const P = WebGL2RenderingContext.prototype, o = P.shaderSource; globalThis.__emptied = 0; P.shaderSource = function (sh, src) {
  if (/fragColor|out vec4/.test(src)) { const re = /((?:^|\n)\s*(?:highp\s+)?(float|vec2|vec3|vec4)\s+(fn\d+)\s*\([^;{]*\)\s*\{)([\s\S]*?\n\})/g, names = [...src.matchAll(/(?:^|\n)\s*(?:highp\s+)?\w+\s+(fn\d+)\s*\([^;{]*\)\s*\{/g)].map((m) => m[1]);
    src = src.replace(re, (all, head, type, name, body) => { const n = names.filter((k) => k !== name).map((k) => (body.match(new RegExp(`\\b${k}\\s*\\(`, 'g')) ?? []).length); if (n.filter((x) => x === 8).length < 2 && n.filter((x) => x === 4).length < 2) return all; globalThis.__emptied++; return `${head}\n\treturn ${type}( 0.0 );\n}`; }); }
  return o.call(this, sh, src); }; })();
