/** A built game over http on a free port, in this process. */
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml' };
export async function serve(dist: string): Promise<{ base: string; close(): void }> {
  const root = path.resolve(dist);
  const srv = http.createServer((q, r) => {
    const f = path.join(root, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f;
    if (!p.startsWith(root) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
  });
  await new Promise<void>((r) => srv.listen(0, r));
  return { base: `http://localhost:${(srv.address() as { port: number }).port}`, close: () => { srv.close(); srv.closeAllConnections(); } };
}
