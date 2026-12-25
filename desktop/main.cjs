/**
 * The desktop shell: one window with the game in it, nothing else. The game's files come from game/ beside this file, under app://game, so that they have a
 * fixed address of their own (saves stay where they are) and nothing is asked of the network.
 *   npx electron desktop [--windowed] [--query=quality=ultra&title=0]
 */
const { app, BrowserWindow, protocol, session, shell } = require('electron'), fs = require('node:fs'), path = require('node:path'), { Readable } = require('node:stream');
const ROOT = path.resolve(process.env.T74_GAME || path.join(__dirname, 'game')), arg = (n) => { const a = process.argv.find((q) => q === `--${n}` || q.startsWith(`--${n}=`)); return a && (a.slice(n.length + 3) || '1'); };
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', wasm: 'application/wasm', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', ico: 'image/x-icon', ogg: 'audio/ogg', mp3: 'audio/mpeg', wav: 'audio/wav', woff2: 'font/woff2', ttf: 'font/ttf' };

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// the strong graphics card where a laptop has two; the picture drawn in this process, which Steam's overlay needs (not tried with Steam yet)
app.commandLine.appendSwitch('force_high_performance_gpu'); app.commandLine.appendSwitch('in-process-gpu');
for (const s of (process.env.T74_SWITCHES || '').split(' ').filter(Boolean)) { const [k, v] = s.split('='); app.commandLine.appendSwitch(k, v); } // tests: a graphics card made of software
if (!app.requestSingleInstanceLock()) app.quit();

/** the file for an address, or null: only from inside the game's folder */
function fileFor(url) { let p; try { p = decodeURIComponent(new URL(url).pathname); } catch { return null; } const f = path.resolve(ROOT, '.' + (p.endsWith('/') ? p + 'index.html' : p)); return f.startsWith(ROOT + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile() ? f : null; }
function answer(req) {
  const f = fileFor(req.url); if (!f) return new Response('not found', { status: 404 });
  const size = fs.statSync(f).size, headers = { 'content-type': TYPES[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream', 'accept-ranges': 'bytes' }, r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || '');
  const from = r ? +r[1] : 0, to = r && r[2] ? Math.min(+r[2], size - 1) : size - 1; if (r && from > to) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
  if (!size) return new Response('', { headers });
  return new Response(Readable.toWeb(fs.createReadStream(f, { start: from, end: to })), { status: r ? 206 : 200, headers: { ...headers, 'content-length': String(to - from + 1), ...(r ? { 'content-range': `bytes ${from}-${to}/${size}` } : {}) } });
}

let win = null;
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
app.whenReady().then(() => {
  protocol.handle('app', answer);
  session.defaultSession.setPermissionRequestHandler((_c, what, done) => done(['pointerLock', 'fullscreen', 'keyboardLock'].includes(what)));
  win = new BrowserWindow({ width: 1600, height: 900, show: false, backgroundColor: '#000000', fullscreen: !arg('windowed'), autoHideMenuBar: true, title: "Tenderloin '74", webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false } });
  win.removeMenu(); win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://game/')) e.preventDefault(); });
  win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && (k.key === 'F11' || (k.key === 'Enter' && k.alt))) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  const q = arg('query'); win.loadURL('app://game/' + (q ? '?' + q : ''));
});
