/** Reads BC6H blocks back through the browser's own decoder: node tools/load/bc6hBack.mjs <blocks> <width> <height> <out.f32 RGBA> */
import { chromium } from 'playwright'; import fs from 'node:fs';
const [file, w, h, out] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
await p.route('http://x/**', (r) => new URL(r.request().url()).pathname === '/' ? r.fulfill({ body: '<html></html>', contentType: 'text/html' }) : r.fulfill({ body: fs.readFileSync(file) })); await p.goto('http://x/');
const back = await p.evaluate(async ([W, H]) => {
  const d = new Uint8Array(await (await fetch('/d')).arrayBuffer()), g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('EXT_texture_compression_bptc'); g.getExtension('EXT_color_buffer_float'); if (!x) return 'no bptc';
  const P = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'], [g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;uniform sampler2D t;out vec4 o;void main(){o=texelFetch(t,ivec2(gl_FragCoord.xy),0);}']]) { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); g.attachShader(P, o); } g.linkProgram(P); g.useProgram(P);
  g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.compressedTexImage2D(g.TEXTURE_2D, 0, x.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT, W, H, 0, d); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
  const R = g.createTexture(); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, R); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, W, H); g.bindFramebuffer(g.FRAMEBUFFER, g.createFramebuffer()); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, R, 0); g.viewport(0, 0, W, H); g.drawArrays(g.TRIANGLES, 0, 3);
  const o = new Float32Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.FLOAT, o); const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return `${g.getError()}|` + btoa(s);
}, [+w, +h]);
await b.close(); if (!back.includes('|')) throw new Error(back); console.log('gl error', back.split('|')[0]); fs.writeFileSync(out, Buffer.from(back.split('|')[1], 'base64'));
