/**
 * HUD pass 2 (GTA VI language): the weapon readout, the weapon wheel, the outcome cards, the minimap and the dispatch
 * line, at phone (touch) and desktop sizes, for the before/after board.
 *   npx tsx tools/ui/hud2Shots.ts --port 5232 --out shots/hud2/after
 */
import { capture, type Shot } from './shots';

const SHOTS: Shot[] = [
  { name: 'hud2_readout', q: 'screen=hud&discover=some&heat=pursuit&waypoint=0', wait: 1500, sizes: ['hd'] },
  { name: 'hud2_wheel', q: 'screen=weapons&discover=some', wait: 1200, sizes: ['hd', 'phone'] },
  { name: 'hud2_wheel_touch', q: 'screen=weapons&discover=some&touch=1', wait: 1200, sizes: ['phone'] },
];
await capture(SHOTS);
process.exit(0);
