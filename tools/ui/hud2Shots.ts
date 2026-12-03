/**
 * HUD pass 2 (GTA VI language): the weapon readout, the weapon wheel, the outcome cards, the minimap and the dispatch
 * line, at phone (touch) and desktop sizes, for the before/after board.
 *   npx tsx tools/ui/hud2Shots.ts --port 5232 --out shots/hud2/after
 */
import { capture, type Shot } from './shots';

const SHOTS: Shot[] = [
  { name: 'hud2_readout', q: 'screen=hud&discover=some&heat=pursuit&waypoint=0', wait: 1500, sizes: ['hd'] },
  { name: 'hud2_route', q: 'screen=hud&discover=some&heat=pursuit', wait: 1500, sizes: ['hd', 'qhd'] },
  { name: 'hud2_phone', q: 'screen=hud&discover=some&heat=pursuit&touch=1', wait: 1500, sizes: ['phone'] },
  { name: 'hud2_wheel', q: 'screen=weapons&discover=some', wait: 1200, sizes: ['hd', 'phone'] },
  { name: 'hud2_wheel_touch', q: 'screen=weapons&discover=some&touch=1', wait: 1200, sizes: ['phone'] },
  { name: 'hud2_done', q: 'screen=hud&discover=some&mission=pass', wait: 2600, sizes: ['hd', 'phone'] },
  { name: 'hud2_failed', q: 'screen=hud&discover=some&mission=fail', wait: 2600, sizes: ['hd'] },
  { name: 'hud2_hospital', q: 'screen=hud&discover=some&outcome=hospitalRetry', wait: 3000, sizes: ['hd', 'phone'] },
];
await capture(SHOTS);
process.exit(0);
