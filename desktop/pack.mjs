/** node desktop/pack.mjs --dist=dist --out=<folder> [--platform=win32-x64]: Electron's official build with the game in it (README.md) */
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process';
const VERSION = '45.8.2', opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?(.*)$/.exec(a); return [m[1], m[2] || '1']; }));
if (!opt.dist || !opt.out || !fs.existsSync(path.join(opt.dist, 'index.html'))) { console.error('--dist=<built game> --out=<new folder>'); process.exit(2); }
const here = import.meta.dirname, platform = opt.platform ?? 'win32-x64', name = `electron-v${VERSION}-${platform}.zip`, base = `https://github.com/electron/electron/releases/download/v${VERSION}/`, cache = path.resolve(opt.cache ?? path.join(here, '.cache')), out = path.resolve(opt.out);
if (fs.existsSync(out) && fs.readdirSync(out).length) { console.error(`${out} is not empty`); process.exit(2); }
fs.mkdirSync(cache, { recursive: true }); fs.mkdirSync(out, { recursive: true });
const get = (file) => { const f = path.join(cache, file); if (!fs.existsSync(f)) { execFileSync('curl', ['-fsSL', '--retry', '3', '-o', `${f}.part`, base + file]); fs.renameSync(`${f}.part`, f); } return f; };
const zip = get(name), sum = createHash('sha256').update(fs.readFileSync(zip)).digest('hex'), want = fs.readFileSync(get('SHASUMS256.txt'), 'utf8').split('\n').find((l) => l.endsWith(`*${name}`) || l.endsWith(` ${name}`))?.split(' ')[0];
if (sum !== want) { fs.rmSync(zip); console.error(`checksum of ${name} is ${sum}, published is ${want}`); process.exit(1); }
execFileSync('unzip', ['-q', zip, '-d', out]);
const exe = platform.startsWith('win32') ? ['electron.exe', 'Tenderloin74.exe'] : ['electron', 'tenderloin74']; fs.renameSync(path.join(out, exe[0]), path.join(out, exe[1])); fs.rmSync(path.join(out, 'resources', 'default_app.asar'), { force: true });
const to = path.join(out, 'resources', 'app'); fs.mkdirSync(to); for (const f of ['main.cjs', 'package.json']) fs.copyFileSync(path.join(here, f), path.join(to, f)); fs.cpSync(opt.dist, path.join(to, 'game'), { recursive: true }); fs.cpSync(path.join(here, '../docs/licenses'), path.join(out, 'game-licenses'), { recursive: true });
let bytes = 0, files = 0; for (const e of fs.readdirSync(out, { recursive: true, withFileTypes: true })) if (e.isFile()) { files++; bytes += fs.statSync(path.join(e.parentPath, e.name)).size; }
console.log(`${out}: ${files} files, ${(bytes / 1048576).toFixed(0)} MB, start ${exe[1]}`);
