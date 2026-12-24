/**
 * The GTA-language audit set (oversight, user playtest 2026-12-03): captions mid-dialogue, a context prompt on an item,
 * and the full HUD, at desktop and phone.
 *   npx tsx tools/ui/auditShots.ts --port 5231 --out shots/audit/after
 */
import { capture, type Shot } from './shots';

const say = (speaker: string, text: string) => `window.__UI.host.emit('subtitle', { speaker: ${JSON.stringify(speaker)}, text: ${JSON.stringify(text)}, channel: 'scene', seconds: 60 })`;
const SIZES = (process.argv.includes('--before') ? ['phone', 'desktop'] : ['phone', 'hd', 'qhd']) as Shot['sizes'];
const SHOTS: Shot[] = [
  { name: 'audit_caption', q: 'screen=hud&discover=some&waypoint=0', wait: 1200,
    act: async (p) => { await p.evaluate(say('Mayhew', 'Five hundred a week to sit behind glass. You used to make that in a good afternoon.')); } },
  { name: 'audit_caption_lead', q: 'screen=hud&discover=some&waypoint=0', wait: 1200,
    act: async (p) => { await p.evaluate(say('Teddy', 'I used to make a lot of things in an afternoon, Carl.')); } },
  { name: 'audit_prompt', q: 'screen=hud&discover=some&pickup=1&touchmode=combat&waypoint=0', wait: 4200 },
  { name: 'audit_search', q: 'screen=hud&discover=some&heat=searching&waypoint=0', wait: 1500, act: async (p) => { await p.evaluate("window.__UI.host.emit('teach', { verb: 'heat' })"); } },
  { name: 'audit_hud', q: 'screen=hud&discover=some&heat=pursuit&hint=1', wait: 1500 },
];
await capture(SHOTS.map((s) => ({ ...s, sizes: SIZES })));
process.exit(0);
