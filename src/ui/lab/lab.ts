/**
 * UI lab (uilab.html): every UI surface against MockHost, optionally over the real city.
 *   ?screen=hud|map|...   ?city=1 (real 3D city backdrop)   ?touch=1   ?discover=none|some|all
 *   ?heat=pursuit|searching   ?quality=low|high
 * window.__UI exposes the live objects for the screenshot/perf rig (tools/ui/shots.ts).
 */
import '../../ui/theme.css';
import '../ui.css';
import { Input } from '../../input/Input';
import { PROMPT_CSS } from '../Prompts';
import { MockHost } from '../host/MockHost';
import { MapModel } from '../map/MapModel';
import { createUi, type UiRoot } from '../index';
import type { StreetRec } from '../map/grid';
import type { HeatView } from '../host/types';

async function main() {
  const q = new URLSearchParams(location.search);
  const base = import.meta.env.BASE_URL;
  const [streets, world] = await Promise.all([
    fetch(`${base}data/streets.json`).then((r) => r.json() as Promise<StreetRec[]>),
    fetch(`${base}data/world.json`).then((r) => r.json()),
  ]);
  const app = document.getElementById('app')!;
  const input = new Input(app);
  if (q.get('touch') === '1') { input.isTouch = true; document.body.classList.add('touch'); }
  if (q.get('pad') === '1') (input as unknown as { activeDevice: string }).activeDevice = 'xbox';
  const st = document.createElement('style'); st.textContent = PROMPT_CSS; document.head.appendChild(st);
  const host = new MockHost(input, streets, base, world.heroes);
  const tv = q.get('trav'); if (tv) host.travKind = tv as typeof host.travKind;
  // ?lead=char.delphine_moore: play as another lead (the Pocketbook board shows all three books)
  const ld = q.get('lead'); if (ld) (host as unknown as { lead: string }).lead = ld;
  const tm = q.get('touchmode'); if (tm) host.touchMode = tm as typeof host.touchMode;
  if (q.get('ctx') === 'greet') host.greet = true;
  const heat = q.get('heat'); if (heat) host.heatPhase = heat as HeatView['phase'];
  // mock player starts at the Flatiron prow facing up Broadway
  host.pos = { x: Number(q.get('x') ?? 4), z: Number(q.get('z') ?? -52), yaw: Number(q.get('yaw') ?? 0.21) };

  const model = await MapModel.load(base, streets);
  // ?saves=1: a believable profile with a few slots, so the Saves screen can be judged in the lab
  if (q.get('saves') === '1') (host as unknown as { saves: unknown }).saves = labSaves();
  const titleMode = q.get('screen') === 'title';
  const ui: UiRoot = createUi(host, { model, heroes: world.heroes, lab: true, title: titleMode });
  const disc = q.get('discover') ?? 'some';
  model.discovery.start(['char.teddy_arce']);
  if (disc === 'some' || disc === 'all') {
    // a believable first evening: walk Broadway from 23rd to 31st, plus a few tips
    for (let z = -40; z > -700; z -= 20) { model.discovery.now = 20 * 60 + 40 + (-z / 80) | 0; model.discovery.tick(18 - z * 0.03, z); }
    for (const id of ['loc.cop_bar', 'loc.penn_hack_stand', 'map.marty_back_room', 'map.ticker_bureau', 'loc.kafeneio']) model.discovery.reveal(id, 'tip');
    for (const p of [...model.discovery.known()].slice(0, Math.floor(model.discovery.counts.known * 0.6))) model.discovery.markSeen([p.id]);
  }
  if (disc === 'all') for (const p of model.discovery.all) model.discovery.reveal(p.id, 'mission', true);
  // fog of war for the lab: the ground a player who did the above would have walked (23rd St, up Broadway, Chelsea, Eighth Ave)
  if (disc !== 'none' && model.explored) {
    for (let x = 60; x > -1200; x -= 30) model.explored.mark(x, -10, 130);
    for (let z = 0; z > -720; z -= 30) model.explored.mark(-20 + z * 0.33, z, 120);
    for (let z = 0; z > -820; z -= 30) model.explored.mark(-880, z, 120);
    model.explored.mark(130, -120, 170);
  }
  if (disc === 'all' && model.explored) for (let x = -1300; x < 220; x += 60) for (let z = -1680; z < 100; z += 60) model.explored.mark(x, z, 60);
  if (q.get('waypoint') !== '0') model.setWaypoint({ x: -205, z: -640 }, { x: host.pos.x, z: host.pos.z, inVehicle: false });

  let backdrop: Awaited<ReturnType<typeof import('./cityBackdrop').cityBackdrop>> | null = null;
  if (q.get('city') === '1') {
    const { cityBackdrop } = await import('./cityBackdrop');
    backdrop = await cityBackdrop(app, (q.get('quality') as 'low' | 'high') ?? 'high');
    document.getElementById('backdrop')!.remove();
  }
  // ?bg=frame: a clean captured game frame (tools/ui/frameCapture.ts) behind everything, to judge menus over the real world
  if (q.get('bg') === 'frame') { const b = document.getElementById('backdrop'); if (b) b.style.background = `#111 url(/shots/ui/frame_${innerWidth < 1000 ? 'phone' : 'desktop'}.png) center / cover`; }
  const screen = q.get('screen') ?? 'hud';
  // ?combat=hit|kill|downed|hurt|stealth: one combat feedback state held for the screenshot rig
  const combat = q.get('combat');
  if (combat) setTimeout(() => {
    const me = host.pos;
    if (combat === 'stealth') host.stealthState = { active: true, meter: 0.62, state: 'curious', from: { id: 'npc.doorman', x: me.x + 20, z: me.z - 8 } };
    else if (combat === 'hurt') { for (const [dx, dz] of [[12, 3], [-6, 14]]) host.emit('hit', { target: 'player', region: 'torso', damage: 18, byPlayer: false, onPlayer: true, from: { x: me.x + dx, z: me.z + dz } }); }
    else if (combat === 'downedSelf') host.emit('combatNotice', { kind: 'downed', onPlayer: true });
    else { const go = () => host.emit('hit', { target: 'npc.a', region: combat === 'head' ? 'head' : 'torso', damage: 40, byPlayer: true, onPlayer: false, killed: combat === 'kill', downed: combat === 'downed' }); go(); setInterval(go, 700); }
  }, 600);
  // ?outcome=receipt|custody|hospital|hospitalRetry|released: gameplay's after-the-fact screens
  const outcome = q.get('outcome');
  if (outcome) setTimeout(() => {
    if (q.get('canskip') === '1') host.emit('missionEnd', { result: 'failed', title: 'Walk with Me', reason: outcome === 'custody' ? 'Arrested' : 'Wasted', canSkip: true });
    const lead = 'char.teddy_arce';
    if (outcome === 'receipt') host.emit('receipt', { shop: 'shop.chock_nerves', shopName: 'Chock Full o\' Nerves', lines: [{ name: 'Coffee, regular', qty: 1, cents: 20 }, { name: 'Cruller', qty: 2, cents: 30 }, { name: 'Evening Dispatch', qty: 1, cents: 15 }], total: 65, day: 1, minutes: 8 * 60 + 14 });
    else if (outcome === 'custody') {
      host.custodyState = { lead, precinct: 'pct.midtown_south', fine: 5000, priors: 1, options: [
        { how: 'desk', cents: 7500, hours: 1, propertyBack: true, affordable: q.get('desk') !== '0', chance: 0.55, note: 'An envelope for the desk sergeant. If he won\'t take it, you keep the money.' },
        { how: 'lawyer', cents: 20000, hours: 4, propertyBack: true, affordable: false, note: 'A lawyer from the payphone: the fee and the fine. Your property comes back with you.' },
        { how: 'bail', cents: 5000, hours: 3, propertyBack: false, affordable: true, by: ['char.delphine_moore'], note: 'Someone comes down with the bail. The property clerk keeps what he took.' },
        { how: 'night', cents: 3820, hours: 9, propertyBack: false, affordable: true, note: 'A night in the tank, out at 7 AM. The judge takes the fine from your pockets.' },
      ] };
      host.emit('arrested', { lead, precinct: 'pct.midtown_south', station: { id: 'pct.midtown_south', name: 'Midtown South Precinct, W 35 St' }, fine: 5000, cashTaken: 0, confiscated: [{ id: 'w.snub38', qty: 1 }, { id: 'it.lockpicks', qty: 1 }], priors: 1 });
    } else if (outcome.startsWith('hospital')) host.emit('wasted', { lead, hospital: { id: 'hosp.st_vincents', name: 'St. Vincent\'s Hospital, Seventh Avenue' }, bill: 18450, paid: 6120, debt: 9330, writtenOff: 3000, hoursLost: 6, checkpoint: outcome === 'hospitalRetry' });
    else if (outcome === 'released') host.emit('released', { lead, precinct: 'pct.midtown_south', how: 'night', cents: 3820, finePaid: 5000, hoursLost: 9, propertyBack: false, at: { id: 'pct.midtown_south', name: 'Midtown South Precinct, W 35 St' } });
  }, 500);
  // ?teach=verb (help card), ?hint=1 (objective hint), ?witness=1 (a witness running for the box), ?photo=1 / ?stealth=1 (touch buttons)
  const teach = q.get('teach'); if (teach) setTimeout(() => host.emit('teach', { verb: teach }), 400);
  if (q.get('hint') === '1') host.obj = { text: 'Take the fare to Penn Station', target: { x: 18, z: -240, label: '7 Av & W 33 St' }, mission: 'The Rules', hint: 'Seventh runs downtown. Cut over on 23rd, it\'s two-way.' };
  if (q.get('witness') === '1') host.witnessList = [{ id: 'ped.w1', x: innerWidth * 0.58, y: innerHeight * 0.5, z: 0, state: q.get('calling') ? 'calling' : 'heading', to: { kind: 'callbox', x: innerWidth * 0.78, y: innerHeight * 0.44, z: 0 } }];
  if (q.get('pickup') === '1') { const me = host.pos; host.pickupList = [{ id: 'g1', x: me.x + 2, y: 0, z: me.z + 1, label: '.22' }]; host.project = ((x: number, _y: number, z: number) => ({ x: innerWidth * 0.5 + (x - me.x) * 60, y: innerHeight * 0.62 + (z - me.z) * 20 })) as never; }
  if (q.get('photo') === '1') host.photoObjective = true;
  // ?madenews=1: a week of the player's own news for the front page (a killing on his corner, a chase he got away from)
  if (q.get('madenews') === '1') { host.emit('heat', { phase: 'pursuit' }); host.emit('heat', { phase: 'none' }); host.emit('hit', { target: 'npc.x', region: 'head', damage: 90, byPlayer: true, onPlayer: false, killed: true }); }
  if (q.get('stealth') === '1') host.stealthCtx = true;
  // ?booth=1 (a payphone; =wanted / =late), ?slip=desk|service|office|underDoor (the paper)
  const booth = q.get('booth');
  if (booth) { host.phoneWanted = booth === 'wanted'; host.phoneLate = booth === 'late'; setTimeout(() => ui.show('phone'), 400); }
  const slip = q.get('slip');
  if (slip) setTimeout(() => host.emit('slips', { how: slip === 'underDoor' ? 'underDoor' : 'callIn', slips: [
    slip === 'service' ? { id: 'v1', channel: 'service', from: 'Tina', time: '11:40 PM', text: "D. — Tina, 11:40. 'Don't come to the Orbit tonight.' Underlined twice. — R." }
    : slip === 'office' ? { id: 'o1', channel: 'office', from: 'Mr. Lisle', time: '3:05 PM', text: "Mr. Lisle twice. He says 'today' the way other men say 'or else.' — E." }
    : slip === 'underDoor' ? { id: 'u1', channel: 'underDoor', text: 'Burn this. Then come.', time: '' }
    : { id: 'd1', channel: 'desk', from: 'Your mother', time: '2:15 PM', text: 'Your mother called. 2:15. Says you know what about. — M.' },
    { id: 'd2', channel: 'desk', from: 'No name', time: '6:40 PM', text: "Man called, wouldn't leave name. Called again. Said 'the bench.' — M." }].slice(0, slip === 'desk' ? 2 : 1) as never }), 400);
  // ?paper=1974-07-28: the day's real paper instead of the mock's (with &screen=paper)
  const pd = q.get('paper'); if (pd) { (host as unknown as { newspaper: () => null }).newspaper = () => null; const c = host.clock(); host.clock = () => ({ ...c, date: pd, minutes: 600 }); }
  // ?travel=subway / cab / broke
  const tr = q.get('travel');
  if (tr) { host.travelMode = tr === 'cab' ? 'cab' : 'subway'; if (tr === 'broke') { host.tokens = 0; for (const k of Object.keys(host.cash)) host.cash[k] = 0.2; } setTimeout(() => host.emit('travel', { mode: host.travelMode }), 400); }
  // ?cart=1 (a hot-dog cart; =closed / =refuses / =regular for the other states)
  const cart = q.get('cart');
  if (cart) setTimeout(() => host.emit('vendorMenu', { vendor: 'v1', kind: 'hot_dog', open: cart !== 'closed', refuses: cart === 'refuses', regular: cart === 'regular',
    goods: [{ id: 'hot_dog.frank', name: 'Frank, mustard and onions', cents: 35 }, { id: 'hot_dog.knish', name: 'Potato knish', cents: 40, listCents: 50, perk: cart === 'regular' }, { id: 'hot_dog.soda', name: 'Celery soda', cents: 25 }, { id: 'hot_dog.two', name: 'Two franks and a soda', cents: 9500 /* deliberately unaffordable: the short row */ }] }), 400);
  // ?gap=5: nothing of the story opens for that many days (with &mission=pass: the offer after the card)
  if (q.get('gap')) host.gapState = { date: new Date(Date.parse(`${host.clock().date}T00:00:00Z`) + Number(q.get('gap')) * 86_400_000).toISOString().slice(0, 10), minutes: 1230, mission: 'mission.x', where: 'Feld Frocks, 9th floor loft' };
  const mEnd = q.get('mission');
  if (mEnd) setTimeout(() => host.emit('missionEnd', mEnd === 'fail'
    ? { result: 'failed', title: 'Walk with Me', reason: 'Mayhew got into a cab without you.', ...(q.get('canskip') === '1' ? { canSkip: true } : {}) }
    : { result: 'passed', title: 'Walk with Me', cash: 120, lines: [{ label: 'Time', value: '14:22' }, { label: 'Witnesses', value: 'None' }] }), 300);
  if (titleMode) { if (q.get('load')) ui.titleProgress(Number(q.get('load'))); else ui.titleReady('Fri Jun 21, 8:41 PM · Broadway & W 23 St'); }
  else ui.show(screen, Object.fromEntries(q));

  let last = performance.now(), walk = q.get('walk') === '1';
  const samples: number[] = []; const spin = q.get('spin') === '1';
  const loop = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    input.poll(dt);
    if (walk) { host.pos.z -= dt * 1.4 * Math.cos(host.pos.yaw); host.pos.x -= dt * 1.4 * Math.sin(host.pos.yaw); }
    host.minutes += dt / 2;
    if (spin) host.pos.yaw += dt * 0.6;
    backdrop?.frame(host.pos);
    const u0 = performance.now();
    ui.update(dt);
    samples.push(performance.now() - u0); if (samples.length > 4000) samples.shift();
    input.endFrame();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  (window as unknown as Record<string, unknown>).__UI = { ui, host, model, input, backdrop, ready: backdrop ? backdrop.whenIdle() : Promise.resolve(), samples };
}
/** Lab-only stand-in for SaveManager: two profiles, a few dated slots. */
function labSaves() {
  const at = (d: string) => new Date(`1974-06-${d}`).toISOString();
  const profiles = [{ id: 'p1', name: 'Teddy\'s run', createdAt: at('18T09:00'), lastPlayedAt: at('21T20:41') }, { id: 'p2', name: 'Second try', createdAt: at('19T10:00'), lastPlayedAt: at('20T23:05') }];
  const slots = [
    { slot: 'manual-1', label: 'Hotel Corwin · night desk', savedAt: at('21T20:12'), playtimeSec: 15120, version: 1, bytes: 1 },
    { slot: 'manual-2', label: 'Ozone Downs · after the fifth', savedAt: at('20T16:40'), playtimeSec: 11460, version: 1, bytes: 1 },
    { slot: 'manual-4', label: 'Pier 74 pound · W 38 St', savedAt: at('19T11:05'), playtimeSec: 6420, version: 1, bytes: 1 },
    { slot: 'quick', label: 'Broadway & W 23 St', savedAt: at('21T20:38'), playtimeSec: 15250, version: 1, bytes: 1 },
    { slot: 'auto-1', label: 'Madison Square', savedAt: at('21T20:40'), playtimeSec: 15260, version: 1, bytes: 1 },
    { slot: 'auto-2', label: 'Eighth Avenue', savedAt: at('21T20:31'), playtimeSec: 14710, version: 1, bytes: 1 },
  ];
  const ok = async () => {};
  return {
    store: { kind: 'indexeddb', listProfiles: async () => profiles, listSlots: async () => slots, createProfile: async (name: string) => ({ ...profiles[0], id: 'p3', name }), renameProfile: ok, deleteProfile: ok, touchProfile: ok },
    profile: profiles[0], onSaved: new Set(), switchProfile: ok, save: ok, load: ok, exportSlot: async () => null, importToSlot: ok,
  };
}

main().catch((e) => { console.error(e); document.body.insertAdjacentHTML('beforeend', `<pre style="color:#f88;position:fixed;top:0">${String(e?.stack ?? e)}</pre>`); });
