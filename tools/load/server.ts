/**
 * Measuring server for the load work: serves a dist over HTTP/2 like the host does (brotli only for the MIME types the
 * host compresses. Checked on the live site 2026-12-24: .js, .json, .bin and .glb go out as br, .ktx2 does not), shapes ALL traffic through one link of a given speed and
 * delay, and logs every response. The browser's own throttling misses worker fetches (the city chunks), so the link is here.
 */
import http2 from 'node:http2';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

export interface Hit { path: string; status: number; raw: number; wire: number; enc: string; t0: number; t1: number; done: boolean; from: string; /** the browser's own priority header: fetches marked low are the background stream */ prio: string }
const TYPES: Record<string, string> = { html: 'text/html', js: 'application/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webmanifest: 'application/manifest+json', wasm: 'application/wasm',
  png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', m4a: 'audio/mp4', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', ktx2: 'image/ktx2', glb: 'model/gltf-binary', bin: 'application/octet-stream', txt: 'text/plain' };
const COMPRESS = /^(text\/|application\/(json|javascript|manifest\+json|wasm|octet-stream)|image\/svg|model\/)/;

export async function startServer(dist0: string, o: { mbit: number; rttMs: number }) {
  let dist = dist0, down = false; const sessions = new Set<http2.ServerHttp2Session>();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'loadcert-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', `${tmp}/k`, '-out', `${tmp}/c`, '-days', '2', '-subj', '/CN=localhost'], { stdio: 'ignore' });
  const cacheDir = path.join(os.tmpdir(), 'loadbr'); fs.mkdirSync(cacheDir, { recursive: true });
  const hits: Hit[] = [];
  const bytesPerMs = o.mbit > 0 ? (o.mbit * 1e6) / 8 / 1000 : Infinity;
  // one shared link: active responses take turns with 16 KB slices, paced by a clock
  type Job = { hit: Hit; body: Buffer; off: number; st: http2.ServerHttp2Stream; blocked: boolean };
  let jobs: Job[] = [], linkFree = 0, timer: NodeJS.Timeout | null = null, rr = 0;
  const kick = () => { if (!timer) timer = setTimeout(pump, 0); };
  const pump = () => {
    timer = null;
    const now = performance.now();
    if (linkFree < now - 4) linkFree = now - 4;
    while (linkFree <= now) {
      const ready = jobs.filter((j) => !j.blocked); if (!ready.length) return; // drain or a new job kicks again
      const j = ready[rr++ % ready.length], end = Math.min(j.body.length, j.off + 16384), part = j.body.subarray(j.off, end);
      j.off = end; j.hit.wire += part.length; if (bytesPerMs !== Infinity) linkFree += part.length / bytesPerMs;
      if (end >= j.body.length) { j.st.end(part); j.hit.t1 = Date.now(); j.hit.done = true; jobs = jobs.filter((x) => x !== j); }
      else if (!j.st.write(part)) { j.blocked = true; j.st.once('drain', () => { j.blocked = false; kick(); }); }
    }
    timer = setTimeout(pump, Math.max(1, linkFree - now));
  };
  const srv = http2.createSecureServer({ key: fs.readFileSync(`${tmp}/k`), cert: fs.readFileSync(`${tmp}/c`), settings: { initialWindowSize: 6 << 20, maxConcurrentStreams: 100 } });
  srv.on('session', (s) => { if (down) { s.destroy(); return; } sessions.add(s); s.on('close', () => sessions.delete(s)); s.on('error', () => undefined); try { s.setLocalWindowSize(16 << 20); } catch { /* */ } });
  srv.on('stream', (st: http2.ServerHttp2Stream, h: http2.IncomingHttpHeaders) => {
    st.on('error', () => undefined);
    const p = decodeURIComponent(String(h[':path']).split('?')[0]), rel = p === '/' ? '/index.html' : p, file = path.join(dist, path.normalize(rel));
    const hit: Hit = { path: rel, status: 200, raw: 0, wire: 0, enc: '', t0: Date.now(), t1: 0, done: false, from: String(h.referer ?? '').replace(/^https:\/\/[^/]+/, '').split('?')[0], prio: String(h.priority ?? '') };
    hits.push(hit);
    st.on('close', () => { if (!hit.done) { hit.t1 = Date.now(); jobs = jobs.filter((j) => j.st !== st); } });
    setTimeout(() => {
      if (st.destroyed) return;
      if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { hit.status = 404; hit.done = true; hit.t1 = Date.now(); st.respond({ ':status': 404 }); st.end(); return; }
      const type = TYPES[path.extname(file).slice(1)] ?? 'application/octet-stream';
      let body = fs.readFileSync(file); hit.raw = body.length;
      const head: Record<string, string | number> = { ':status': 200, 'content-type': type, etag: `"${crypto.createHash('md5').update(body).digest('hex')}"`,
        'cache-control': /^\/(assets|fonts)\//.test(rel) || rel.endsWith('.wasm') ? 'public, max-age=31536000, immutable' : rel.startsWith('/data/') ? 'public, max-age=3600, stale-while-revalidate=86400' : 'public, max-age=0, must-revalidate' };
      if (h['if-none-match'] === head.etag) { hit.status = 304; hit.done = true; hit.t1 = Date.now(); st.respond({ ':status': 304, etag: head.etag, 'cache-control': String(head['cache-control']) }); st.end(); return; }
      const range = /^bytes=(\d+)-(\d*)$/.exec(String(h.range ?? ''));
      if (range) { const a = +range[1], b = range[2] ? +range[2] : body.length - 1; head[':status'] = 206; head['content-range'] = `bytes ${a}-${b}/${body.length}`; body = body.subarray(a, b + 1); }
      else if (COMPRESS.test(type) && /\bbr\b/.test(String(h['accept-encoding']))) {
        const c = path.join(cacheDir, crypto.createHash('md5').update(body).digest('hex'));
        if (!fs.existsSync(c)) fs.writeFileSync(c, zlib.brotliCompressSync(body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }));
        body = fs.readFileSync(c); head['content-encoding'] = hit.enc = 'br';
      }
      st.respond(head); jobs.push({ hit, body, off: 0, st, blocked: false }); kick();
    }, o.rttMs);
  });
  await new Promise<void>((r) => srv.listen(0, () => r()));
  const port = (srv.address() as { port: number }).port;
  // the browser trusts exactly this key: with a blanket --ignore-certificate-errors Chromium keeps nothing in its HTTP cache,
  // and files fetched twice would be counted twice
  const spki = crypto.createHash('sha256').update(new crypto.X509Certificate(fs.readFileSync(`${tmp}/c`)).publicKey.export({ type: 'spki', format: 'der' })).digest('base64');
  return { hits, /** the connection drops (every open one, and new ones) until called with false */ setDown: (v: boolean) => { down = v; if (v) for (const x of sessions) x.destroy(); }, /** a new build goes live at the same address */ setDist: (d: string) => { dist = d; }, spki, url: `https://localhost:${port}/`, stop: () => { srv.close(); fs.rmSync(tmp, { recursive: true, force: true }); } };
}
