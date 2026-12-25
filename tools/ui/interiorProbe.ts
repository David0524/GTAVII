/**
 * Dumps an interior's slots, markers and unit frame in world space (for blocking cutscenes inside it).
 *   npx tsx tools/ui/interiorProbe.ts interior.arden_lobby [interior.shamrock_rail …] --port 5212
 * Writes shots/cine/interiors/<id>.json.
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';

const ROOT = path.resolve(import.meta.dirname, '../..');
const ids = process.argv.slice(2).filter((a) => a.startsWith('interior.'));
const OUT = path.join(ROOT, 'shots/cine/interiors'); fs.mkdirSync(OUT, { recursive: true });
await withServer(async (base) => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage();
  await page.goto(`${base}/?title=0&quality=low`);
  await page.waitForFunction(() => (window as any).__T74?.interiors, null, { timeout: 240_000 });
  for (const id of ids) {
    const res = await page.evaluate(async (iid) => {
      const I = (window as any).__T74.interiors;
      const units = [...I.allUnits()].filter((u: any) => JSON.stringify([u.id, u.interior, u.interiorId]).includes(iid.replace('interior.', ''))).map((u: any) => ({ id: u.id, interior: u.interior ?? u.interiorId, kind: u.kind, ox: u.ox, oz: u.oz, y: u.y }));
      // ensure() can wait forever on an interior no unit builds: race it, and say which units match
      const ok = await Promise.race([I.ensure(iid).then(() => true, () => false), new Promise((r) => setTimeout(() => r(false), 120_000))]);
      if (!ok) return { error: 'not built in 120 s', units };
      const unit = [...I.allUnits()].find((u: any) => u.id === iid || u.interior === iid || u.interiorId === iid) ?? null;
      return { slots: I.slots(iid), markers: I.markers(iid), unit, live: [...(I.live?.keys?.() ?? [])] };
    }, id);
    fs.writeFileSync(path.join(OUT, `${id}.json`), JSON.stringify(res, null, 1));
    console.log(id, 'slots', (res as any).slots?.length, 'markers', (res as any).markers?.length, (res as any).error ?? '');
  }
  await browser.close();
});
process.exit(0);
