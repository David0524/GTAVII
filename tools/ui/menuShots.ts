/**
 * The menus pass set (oversight, after the HUD audit): pause/map, pockets, settings, shops, car lot, wait, saves at
 * 1080p and iPhone landscape, for before/after.
 *   npx tsx tools/ui/menuShots.ts --port 5231 --out shots/audit/menus_before
 */
import { capture, type Shot } from './shots';
import { SHOTS as ALL } from './shotList';

const NAMES = ['map_after', 'pockets', 'settings', 'shop_fence', 'clothes', 'carlot', 'wait', 'saves'];
await capture(ALL.filter((s) => NAMES.includes(s.name)).map((s): Shot => ({ ...s, sizes: ['hd', 'phone'] })));
process.exit(0);
