/**
 * UI entry point (ENGINE_RESPONSES ui 1). `bootUi(host, opts)` builds everything on screen that isn't
 * the world: title, HUD and minimap, the pause hub (the folding map is the main menu), gameplay
 * screens and overlays, toasts and notes, and registers the 'ui' save section. The engine calls
 * `ui.update(dt)` once a frame and reads `ui.state` to know when the world is frozen.
 * The lab (uilab.html) uses `createUi` with MockHost.
 */
import { said } from './said';
import { Garage } from './screens/Garage';
import { ClothingStore } from './screens/ClothingStore';
import { ElevatorDial } from './hud/ElevatorDial';
import type { UiHost } from './host/types';
import { MapModel } from './map/MapModel';
import { GameHud } from './hud/GameHud';
import { PauseHub, type Tab } from './screens/PauseHub';
import { MapScreen } from './screens/MapScreen';
import { applyGlobalUiSettings, uiSettings } from './settings/uiSettings';
import { el, gameTime, campaignMinutes, esc } from './util';
import { Pocketbook } from './screens/Pocketbook';
import { Pockets } from './screens/Pockets';
import { Newspaper } from './screens/Newspaper';
import { Business } from './screens/Business';
import { Record as RecordTab } from './screens/Record';
import { ShopCounter, LeadPicker, WeaponSelect, Choices } from './screens/Overlays';
import { VendorCart } from './screens/VendorCart';
import { Travel } from './screens/Travel';
import { HelpTab } from './screens/HelpTab';
import { EndRoll } from './screens/EndRoll';
import { BoothDial, SlipView } from './screens/Phone';
import { WaitPrompt, SleepMenu, GapPrompt, clock12, toHHMM } from './screens/TimeScreens';
import { MouseBack } from './mouseBack';
import { GapOffer, gapWords, type Gap } from './storyGap';
import { CarLot, MyCarsTab, NoticeCard } from './screens/CarScreens';
import { CustodyScreen, ReceiptSlip, ReelCard } from './screens/Outcomes';
import { HomeUpgrades } from './screens/HomeScreens';
import { Modal } from './screens/Modal';
import { TouchLayout } from './touch/TouchLayout';
import { SettingsTab } from './screens/SettingsTab';
import { SavesTab, CreditsTab } from './screens/FrontTabs';
import { TitleScreen, type TitleChoice } from './TitleScreen';
import { pictureOut, resumeAfterGraphicsLost } from './screens/PictureOut';
import { BenchPanel } from './screens/BenchPanel';
import { BLANK_CARD, cardBar, cardHtml, fillCard, type VeilCard } from './veilCard';
import { LOADING_LINES } from './TitleScreen';
import { PROMPT_CSS } from './Prompts';
import { uiSectionProvider } from './save/uiSection';
import { PlayerNews, type NewsTemplates } from './news/PlayerNews';
import { todaysPaper } from './news/today';
import NEWS_TEMPLATES from './data/news_templates.json'; // bundled: the paper can render the moment it opens
import { iosEvictionRisk } from '../save/SaveManager';
import { showInstallCard, installCardSnoozed } from './touch/installCard';
import './ui.css';
import './a.css';
import './a-screens.css';
import './cine-a.css';
import './gta.css'; // the HUD in GTA's language (playtest 2026-12-03)
import './line/line.css'; // last: The Line (owner's pick, December 2026; docs/ui/design/README.md)
import { LineStage } from './line/LineStage';
import { LOOK } from './line/look';
import { CinematicPlayer, type PlayOptions } from '../cinematics/CinematicPlayer';
import { hasCutscene, isBlocked, sceneTriggers } from '../cinematics/content';
import { sceneFor } from '../cinematics/triggers';

export type UiState = 'title' | 'play' | 'paused' | 'cutscene';
export interface UiOptions { model: MapModel; heroes?: { name: string; x: number; z: number }[]; lab?: boolean; title?: boolean }

export interface UiRoot {
  hud: GameHud; hub: PauseHub; model: MapModel; mapScreen: MapScreen; title: TitleScreen | null;
  /** Elevator floor indicator over the engine's fade: elevator.set({ stops, at, dir }) each frame of a ride, set(null) after. */
  elevator: ElevatorDial;
  state: UiState;
  /** Open a screen by name: 'hud', 'map', 'pockets', 'paper', 'business', 'record', 'saves', 'settings', 'credits', 'shop', 'leads', 'weapons', 'choices', 'wait', 'sleep', 'carlot' (param lot), 'cars', 'home'. */
  show(name: string, params?: Record<string, string>): void;
  update(dt: number): void;
  /** something stands between the player and the street: a card, a film, a menu */
  readonly covered: boolean;
  readonly paused: boolean;
  toast(text: string): void;
  register(name: string, open: (params: Record<string, string>) => void): void;
  /** Title screen: city streaming progress 0..1, then ready with the latest save's label. */
  titleProgress(p: number): void;
  titleReady(continueLabel: string | null): void;
  /** Play an in-engine cutscene (content/cutscenes/<id>.json); resolves when it ends or is skipped. */
  playCutscene(id: string, opts?: PlayOptions): Promise<boolean>;
  /** MissionHost.scene: the cutscene that stands in for this dialogue objective. True once it has been shown (now, or before
   *  a retry); false when there is none or it can't play, and the runner speaks the lines instead. Always resolves. */
  missionScene(mission: string, objective: string, script: string): Promise<boolean>;
  /** The objective before a scene: load its files and its cast's cutscene detail, so the cut has nothing left to wait for. */
  prepareScene(mission: string, objective: string, script: string): void;
  readonly cinema: CinematicPlayer;
  /** Touch controls (null on non-touch devices). */
  readonly touch: TouchLayout | null;
  /** Persisted extras for the save section. */
  readonly extras: { newsRead: Set<string>; achievements: Record<string, string>; cutscenesSeen: Set<string>; news: PlayerNews };
}

/** Loads the place catalogue, builds the UI and registers the 'ui' save section. */
export async function bootUi(host: UiHost, o: { title: boolean; startLeads?: string[] }): Promise<UiRoot> {
  const model = await MapModel.load(host.baseUrl, host.streets);
  model.discovery.start(o.startLeads ?? [host.player().lead]);
  const ui = createUi(host, { model, heroes: host.heroes, title: o.title });
  host.saves?.provideSection(uiSectionProvider(model, ui.extras, () => { const p = host.player(); return { x: p.x, z: p.z }; }));
  return ui;
}

export function createUi(host: UiHost, o: UiOptions): UiRoot {
  applyGlobalUiSettings(); uiSettings.subscribe(() => applyGlobalUiSettings());
  if (!document.getElementById('t74-prompt-css')) { const s = document.createElement('style'); s.id = 't74-prompt-css'; s.textContent = PROMPT_CSS; document.head.appendChild(s); }
  const input = host.input;
  const hud = new GameHud(host, o.model);
  const hub = new PauseHub(input);
  hub.status = () => {
    const c = host.clock(), loc = host.location?.(), lead = host.party().find((l) => l.id === host.player().lead);
    return { place: loc?.crossing || loc?.district || 'Manhattan', time: gameTime(campaignMinutes(c.date, c.minutes)), cash: lead ? lead.cash : null };
  };
  const mapScreen = new MapScreen(host, o.model, o.heroes ?? host.heroes);
  // the map's coarse tiles load a few seconds into the session, so the first pause shows the city, not a grey sheet
  setTimeout(() => (mapScreen.map as { prefetch?: () => void }).prefetch?.(), 4000);
  const toast = (text: string) => { text = said(text);
    const t = el('div', 'u-toast'); t.textContent = text; document.body.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 450); }, 2600);
  };
  mapScreen.onToast = toast;
  hub.add({
    id: 'map', label: 'MAP', el: mapScreen.el, hint: 'Drag to pan · pinch or wheel to zoom · tap a place',
    open: (setNav) => { mapScreen.onNav = (items) => setNav(items); mapScreen.open(); },
    update: (dt) => mapScreen.update(dt),
    back: () => { if (mapScreen.cardOpen) { mapScreen.closeCard(); return true; } return false; },
  } satisfies Tab);
  const pockets = new Pockets(host); pockets.onToast = toast; (pockets as { group?: string }).group = 'Pockets'; hub.add(pockets);
  // the Pocketbook beside Pockets (narrative 2eac1cd6): silent, a pencil tick on the tab when a line is written
  const pocketbook = new Pocketbook(host, o.model); hub.add(pocketbook);
  let pbT = 0; pocketbook.onUnread = () => document.body.classList.remove('pb-unread');
  // the news the player made: recorded all game long, written up on the week's front page (Newspaper merges it)
  const playerNews = new PlayerNews(host, () => NEWS_TEMPLATES as NewsTemplates);
  const paper = new Newspaper(host, o.model, playerNews); paper.today = () => todaysPaper(host, playerNews.done); paper.onToast = toast; hub.add(paper);
  const business = new Business(host); business.onToast = toast; hub.add(business);
  const myCars = new MyCarsTab(host); myCars.onToast = toast; hub.add(myCars);
  myCars.onRoute = (x, z) => { const p = host.player(); o.model.setWaypoint({ x, z }, { x: p.x, z: p.z, inVehicle: p.inVehicle }); hub.select('map'); };
  hub.add(new RecordTab(host, o.model));
  const savesTab = new SavesTab(host.saves); savesTab.onToast = toast; hub.add(savesTab);
  const settingsTab = new SettingsTab(input); settingsTab.onToast = toast; hub.add(settingsTab);
  // Graphics (oversight 9.3): the live header from engine's host.graphics, and the benchmark as a period panel. Without
  // engine's benchmark hook the button reloads into ?bench=1 (engine's own strip), so it still works for a playtester.
  const benchPanel = new BenchPanel(host, toast);
  settingsTab.graphics = () => host.graphics?.() ?? null;
  settingsTab.onBenchmark = () => { if (benchPanel.start()) { hub.hide(); return; } const u = new URL(location.href); u.searchParams.set('bench', '1'); u.searchParams.set('hud', '1'); location.href = u.toString(); };
  // touch controls (TOUCH_CONTROLS.md): built on touch devices; the settings tab opens the layout editor
  const touch = input.isTouch ? new TouchLayout(host) : null;
  if (touch) touch.onWheel = () => root.show('weapons');
  addEventListener('t74-wheel', () => { if (root.state === 'play') root.show('weapons'); });
  if (touch) settingsTab.extraButtons.push(['Edit touch layout', () => { hub.hide(); touch.edit(() => hub.show('settings')); }]);
  const fsAct = touch?.fullscreenAction; if (fsAct) settingsTab.extraButtons.unshift(['Full screen', () => { hub.hide(); fsAct(); }]);
  hub.add(new HelpTab(host, () => hud.lessonsMet));
  const creditsTab = new CreditsTab(host.baseUrl); hub.add(creditsTab);
  // fewer top-level tabs for thumbs (oversight review): Saves, Settings and Credits live under one System tab
  for (const t of [savesTab, settingsTab, creditsTab]) (t as { group?: string }).group = 'System';
  const shop = new ShopCounter(input, host);
  const cart = new VendorCart(input, host), travel = new Travel(input, host, o.model, o.heroes ?? host.heroes);
  const dial = new BoothDial(input, host), slipView = new SlipView(input, host);
  dial.onSlips = (s) => { dial.hide(true); slipView.openSlips(s); }; // read back on the line: the slips, then the street
  const clothes = new ClothingStore(input, host);
  const garage = new Garage(input, host);
  const leads = new LeadPicker(input, host);
  const weapons = new WeaponSelect(input, host);
  const choices = new Choices(input);
  let deadTold = false; // the turns no car can finish, for the line on the map
  const waitPrompt = new WaitPrompt(input, host), gapPrompt = new GapPrompt(input), gap = new GapOffer(() => host.storyGap?.() ?? null);
  const mouseBack = new MouseBack();
  host.on('missionEnd', (e) => { if (e.result === 'passed') gap.jobDone(); });
  const sleep = new SleepMenu(input, host); sleep.onToast = toast; sleep.onSlept = () => gap.woke();
  const carLot = new CarLot(input, host); carLot.onToast = toast;
  const home = new HomeUpgrades(input, host);
  const custody = new CustodyScreen(input, host);
  const reel = new ReelCard(input, host);
  new ReceiptSlip(host);
  const extras = { newsRead: new Set<string>(), achievements: {} as Record<string, string>, cutscenesSeen: new Set<string>(), news: playerNews };
  const endRoll = new EndRoll(input, host, extras.cutscenesSeen);
  const modals: Modal[] = [endRoll, shop, cart, travel, dial, slipView, clothes, garage, leads, weapons, choices, waitPrompt, gapPrompt, sleep, carLot, home, custody, reel];
  host.on('choices', (e) => choices.ask(e.choices, e.resolve, { prompt: e.prompt, speaker: e.speaker, line: e.line, seconds: e.seconds }));
  waitPrompt.onPlace = (at) => { const p = host.player(); o.model.setWaypoint(at, { x: p.x, z: p.z, inVehicle: p.inVehicle }); };
  host.on('waitPrompt', (e) => waitPrompt.ask(e, e.resolve));
  new NoticeCard(host);

  const screens = new Map<string, (p: Record<string, string>) => void>([
    // a clothes shop with gameplay's wardrobe behind it opens the clothing store; anything else is the counter
    ['phone', () => dial.openDial()],
    ['ending', () => endRoll.start()],
    ['shop', (p) => { const id = p.shop ?? 'diner'; if (host.clothing && host.shop(id)?.kind === 'clothes') clothes.openStore(id); else shop.openShop(id); }],
    ['clothes', (p) => clothes.openStore(p.shop ?? 'tailor')],
    ['garage', (p) => garage.openGarage(p.car)],
    ['leads', (p) => leads.openPicker(p.reason === 'bail' ? 'bail' : 'switch')],
    ['weapons', () => weapons.openSelect()],
    ['wait', () => waitPrompt.ask({ mission: 'mission.night_desk', title: 'Night Desk', windowStart: '23:00', windowEnd: '03:00' }, () => {})],
    ['sleep', () => sleep.openMenu()],
    ['carlot', (p) => carLot.openLot(p.lot ?? 'sal')],
    ['home', () => home.openHome()],
    ['custody', () => custody.openCustody()],
    ['elevator', (p) => {
      const stops = ['L', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
      const fade = Object.assign(document.createElement('div'), { className: 'u-elev-labfade' }); fade.style.cssText = 'position:fixed;inset:0;background:#000;z-index:40';
      document.body.appendChild(fade);
      if (p.at) { elevator.set({ stops, at: Number(p.at), dir: 1 }); return; }
      let t = 0, last = performance.now();
      const tick = (now: number) => { t += (now - last) / 1000; last = now; const at = Math.min(8, (t % 5) * 2.2); elevator.set({ stops, at, dir: 1 }); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }],
    ['choices', () => choices.ask([
      { id: 'a', text: 'Tell him about Lisle.' }, { id: 'b', text: 'Say nothing. Pour the coffee.' },
      { id: 'c', text: '"Not tonight, Carl."', confirm: 'He won\'t ask twice.' }, { id: 'd', text: 'Ask what he really wants.', disabled: 'He hasn\'t earned it yet' },
    ], () => {}, { speaker: 'Carl Mayhew', line: 'You were on the desk Tuesday. You saw who went up to nine.', prompt: 'He doesn\'t touch the coffee.' })],
  ]);

  let title: TitleScreen | null = null, openingAsked = false;
  const cinema = new CinematicPlayer(host);
  cinema.askChoice = (cs, resolve) => choices.ask(cs, resolve);
  const elevator = new ElevatorDial();
  const root: UiRoot = {
    hud, hub, model: o.model, mapScreen, title: null, toast, extras, cinema, touch, elevator,
    playCutscene(id, opts = {}) {
      return new Promise<boolean>((res) => {
        const prev = root.state === 'cutscene' ? 'play' : root.state;
        root.state = 'cutscene'; hub.hide(); Modal.current?.hide(); document.body.classList.remove('u-menu'); hud.setVisible(false); // a question left open lay over the whole film
        void cinema.play(id, { ...opts, onEnd: (skipped) => { extras.cutscenesSeen.add(id); root.state = prev === 'title' ? 'play' : prev; opts.onEnd?.(skipped); res(skipped); } })
          .catch((e) => { console.error(e); if (!(e as { superseded?: boolean }).superseded) root.state = prev === 'title' ? 'play' : prev; opts.onError?.(e); res(true); });
        root.state = 'cutscene'; // a scene it cut short has just handed the screen back
      });
    },
    async missionScene(mission, objective, script) {
      const id = sceneFor(sceneTriggers, mission, objective, script); if (!id) return false;
      // the scene may be on screen already (New Game opens on M1's), or another may still be running out
      while (cinema.playing || root.state === 'cutscene') await new Promise((r) => setTimeout(r, 100));
      if (extras.cutscenesSeen.has(id)) return true; // a retry goes on from it: its effects still count, the scene isn't shown again
      if (!hasCutscene(id)) { console.warn(`[mission] ${mission} ${objective}: no cutscene ${id}; its lines are spoken instead`); return false; }
      if (!isBlocked(id)) return false; // written but not staged yet
      let failed = false;
      await root.playCutscene(id, { onError: () => { failed = true; } });
      if (failed) console.warn(`[mission] ${mission} ${objective}: cutscene ${id} could not play; its lines are spoken instead`);
      return !failed;
    },
    prepareScene(mission, objective, script) {
      const id = sceneFor(sceneTriggers, mission, objective, script);
      if (id && hasCutscene(id) && isBlocked(id) && !extras.cutscenesSeen.has(id)) void cinema.prepare(id);
    },
    state: o.title ? 'title' : 'play',
    register: (n, f) => { screens.set(n, f); },
    show(name, params = {}) {
      if (name === 'hud') { hub.hide(); return; }
      const s = screens.get(name);
      if (s) { s(params); return; }
      hub.show(name, root.state === 'title' ? ['saves', 'settings', 'credits'] : null);
      if (root.state === 'play') root.state = 'paused';
    },
    titleProgress: (p) => title?.progress(p),
    // the opening's own cast loads while the title is up, so New game does not wait for it
    titleReady: (l) => { title?.setReady(l); if (!openingAsked && hasCutscene('m01_opening')) { openingAsked = true; void cinema.prepare('m01_opening'); } },
    update(dt) {
      mouseBack.update(dt, { free: (root.state === 'play' || root.state === 'cutscene') && !Modal.current && !hub.open && !tool, held: !!document.pointerLockElement, kbm: input.activeDevice === 'kbm' }, () => { if (document.hasFocus()) input.capture(); });
      if (tool) { tool.update(dt); hud.setVisible(false); return; }
      if (root.state !== 'play') touch?.setVisible(false);
      if (root.state === 'cutscene') { cinema.update(dt); choices.update(dt); hud.setVisible(false); return; }
      if (root.state === 'title') { document.body.classList.toggle('u-menu', hub.open); if (hub.open) hub.update(dt); else title?.update(dt); hud.setVisible(false); return; }
      if (hub.open) hub.update(dt);
      else if (root.state === 'paused') root.state = 'play';
      for (const m of modals) m.update(dt);
      endRoll.watch(dt, root.state === 'play' && !Modal.current && !hud.asking && !hud.cardUp && !host.objective());
      // the Pocketbook's pencil tick: a line written since the book was last opened (checked every 2 s; silent otherwise)
      if (!deadTold) { const l = host.deadTurns?.(); if (l) { deadTold = true; o.model.setDeadTurns(l); } }
      if ((pbT -= dt) <= 0) { pbT = 2; document.body.classList.toggle('pb-unread', pocketbook.unread() > 0); }
      if (root.state === 'play' && !Modal.current && !hud.asking) { // a failed job's Retry / Carry on keeps Esc for itself
        if (input.pressed('pause') || input.pressed('map')) root.show('map');
        else if (input.pressed('inventory')) root.show('pockets');
        else if (input.pressed('weaponSelect')) root.show('weapons');
      }
      { const g = host.skipToStory ? gap.update(dt, root.state === 'play' && !Modal.current && !hub.open && !hud.cardUp && !cinema.playing && host.heat().phase === 'none') : null; if (g) askGap(g); }
      const blocking = Modal.current && Modal.current !== weapons && Modal.current !== choices && Modal.current !== cart && Modal.current !== dial;
      // the world behind a menu: graded (theme.css body.u-menu), never hidden; in-play overlays (choices, weapons) leave it live
      document.body.classList.toggle('u-menu', hub.open || !!blocking);
      if (touch) { touch.setVisible(root.state === 'play' && !hub.open && !blocking && Modal.current !== cart && Modal.current !== dial && input.activeDevice === 'touch'); touch.update(dt); } // the cart's rows take the thumbs
      elevator.covered = cinema.playing || blocking || hub.open; // a film may start in the cab: its dial is no part of the picture
      hud.setVisible(root.state === 'play' && !hub.open && !blocking && !host.camera?.landing && uiSettings.get('hud')); // not before the lens has landed behind the player
      if (hud.visible) hud.update(dt);
    },
    /** something stands between the player and the street: a card, a film, a menu */
    get covered() { return root.state !== 'play' || !!Modal.current || hub.open || hud.cardUp || cinema.playing; },
    get paused() { return root.state !== 'play' || !!(Modal.current && Modal.current !== choices); },
  };
  /** the offer; taken: black, the day in the house type, and the city on that day */
  function askGap(g: Gap) {
    const now = host.clock().date, w = gapWords(now, g), at = clock12(toHHMM(g.minutes), true);
    gapPrompt.ask(w, at, { today: g.date === now, where: g.where }, (go) => { if (!go) { gap.notNow(g); return; } void (async () => { await veil.cover(); host.skipToStory?.(); await veil.say(w.when, w.day, `${w.date}, ${at}`); veil.lift(); })(); });
  }
  savesTab.onLoaded = () => { hub.hide(); title?.close(); root.state = 'play'; };
  const veil = (() => {
    const el = document.createElement('div'); el.className = 't74-veil'; document.body.appendChild(el);
    return {
      /** card: New game's comes up with the black, in one step with it: put in after the fade it waited for the page's next picture, 7 s of plain black on a
       *  slow machine (loading's pictures, 25 Dec) */
      cover: (card = false) => new Promise<void>((r) => { if (card) { el.innerHTML = cardHtml(BLANK_CARD, LOADING_LINES); el.classList.add('card'); } el.classList.add('on'); setTimeout(r, 480); }),
      /** The card, before anything is known: setting the game up holds the page for seconds, and black alone for three of them looks like a crash (loading, 25 Dec).
       *  Two drawn frames, so that its animations are with the compositor before the page stops; the words come with hold(). */
      async raise() {
        if (!el.classList.contains('card')) { el.innerHTML = cardHtml(BLANK_CARD, LOADING_LINES); el.classList.add('card'); }
        await Promise.race([new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), new Promise((r) => setTimeout(r, document.hidden ? 0 : 6000))]); // (0.4 s was less than one picture on a slow machine: the page stopped before the card had been painted; a hidden tab draws none)
      },
      /** A caption on the black for a breath: the time between two jobs. */
      async say(top: string, big: string, under: string) {
        el.innerHTML = `<div class="vl-card"><span class="vl-day">${esc(top)}</span><b class="vl-hour">${esc(big)}</b><span class="vl-place">${esc(under)}</span></div>`; el.classList.add('card');
        await new Promise((r) => setTimeout(r, 3200)); el.classList.remove('card'); await new Promise((r) => setTimeout(r, 250));
      },
      lift: () => { el.classList.remove('on', 'card'); setTimeout(() => { if (!el.classList.contains('on')) el.innerHTML = ''; }, 900); },
      /** Hold the black until the cast has its meshes (host.castReady, engine's gate). Past a beat, a card comes up on the
       *  black: the day, the hour and the corner in the house type, a thin rule that fills as the cast arrives. No spinner. */
      async hold(card: VeilCard, also?: Promise<unknown>, /** leave the card up: the opening's own wait follows (stay) */ keep = false) {
        // `also`: the opening's own cast detail; without it the first close-up in the game was a crowd-detail Teddy on Low
        let more = !also; void also?.then(() => { more = true; });
        const ready = () => { const q = host.castReady?.() ?? { ready: true }; return q.ready && !more ? { ...q, ready: false } : q; };
        if (ready().ready) { if (keep) fillCard(el, card); else el.classList.remove('card'); return; }
        // the card's fade-in and the rule's creep are CSS (compositor) animations, so they run while the main thread is
        // busy loading (P0 live 3a883d02: the card froze); the fade starts after .7 s, so a quick load never shows it
        if (el.classList.contains('card')) fillCard(el, card); else { el.innerHTML = cardHtml(card, LOADING_LINES); el.classList.add('card'); }
        const bar = el.querySelector<HTMLElement>('.vl-rule i')!, place = el.querySelector<HTMLElement>('.vl-place')!;
        // the card holds until the lead is really drawn (oversight 9.1: a 20 s ceiling let the stand-in capsule play the opening
        // on a slow device); engine's castReady says ready, or ready+failed if the factory or spawn fails. 5 min is a last resort.
        const t0 = performance.now(), CEIL = 300_000;
        let r = ready();
        for (; !r.ready && performance.now() - t0 < CEIL; r = ready()) {
          if (r.progress !== undefined) bar.style.transform = `scaleX(${cardBar(r.progress, false).toFixed(3)})`; // never parked at the end
          // the corner from the HUD's own source, re-read as it settles after the spawn (oversight: the two must agree)
          const p = card.place(); if (place.textContent !== p) place.textContent = p;
          await new Promise((res) => setTimeout(res, 120));
        }
        if (!r.ready) console.warn(`castReady did not resolve in ${CEIL / 1000} s; the opening goes ahead`, r);
        else if (r.failed) console.warn('castReady: the cast failed to build; the opening goes ahead', r);
        if (keep) return;
        bar.style.transform = `scaleX(${cardBar(1, true)})`;
        if (performance.now() - t0 > 700) await new Promise((res) => setTimeout(res, 350)); // the card was up: let the rule finish
        el.classList.remove('card');
      },
      /** the card stays, or comes, while the scene behind it gets its first pictures ready */
      async stay(card: VeilCard, busy: () => boolean) {
        if (busy() && !el.classList.contains('card')) { el.innerHTML = cardHtml(card, LOADING_LINES); el.classList.add('card'); }
        // after ten seconds of it a press goes on with what is ready; the card says so
        const go = (e: Event) => { if (e instanceof KeyboardEvent && (e.repeat || /^(Shift|Control|Alt|Meta|Tab)/.test(e.key))) return; if (cinema.warmGo()) e.stopImmediatePropagation(); };
        addEventListener('keydown', go, true); addEventListener('pointerdown', go, true);
        try { while (busy()) { const w = el.querySelector<HTMLElement>('.vl-go'); if (w && !w.textContent && cinema.warmMayGo) { w.textContent = input.activeDevice === 'touch' ? 'Tap to go on' : 'Press any key to go on'; w.classList.add('on'); } if (cinema.warmMayGo && input.pressed('confirm')) cinema.warmGo(); /* a pad has no key events */ await new Promise((r) => setTimeout(r, 100)); } }
        finally { removeEventListener('keydown', go, true); removeEventListener('pointerdown', go, true); }
        if (!el.classList.contains('card')) return;
        const bar = el.querySelector<HTMLElement>('.vl-rule i'); if (bar) bar.style.transform = `scaleX(${cardBar(1, true)})`; await new Promise((r) => setTimeout(r, 350)); el.classList.remove('card');
      },
    };
  })();
  // The Line: one line over whatever screen is in front, in every state (update leaves early in some of them)
  const line = new LineStage({
    front: () => (hub.open ? `hub:${hub.active}` : root.state === 'title' && title?.open && title.up ? 'title' : Modal.current === dial ? 'phone' : Modal.current === shop ? 'shop' : Modal.current === waitPrompt || Modal.current === gapPrompt ? 'wait' : Modal.current === sleep ? 'sleep' : Modal.current === choices ? 'answers' : Modal.current === weapons ? 'weapons' : Modal.current === cart ? 'cart' : Modal.current === clothes ? 'clothes' : Modal.current === garage ? 'garage' : Modal.current === carLot ? 'carlot' : Modal.current === slipView ? 'slips' : Modal.current === endRoll ? 'end' : Modal.current === home ? 'home' : Modal.current === travel ? 'travel' : Modal.current === leads ? 'leads' : Modal.current === custody ? 'custody' : Modal.current === reel ? (reel.root.classList.contains('hospital') ? 'hospital' : 'reel') : hud.cardUp && !Modal.current ? document.querySelector('.u-mcard.on')?.classList.contains('fail') ? 'fail' : document.querySelector('.u-mcard.on') ? 'pass' : null : root.state === 'play' && !Modal.current && hud.ring ? 'play' : null),
    ring: () => hud.ring,
    way: () => (mapScreen.map as { way?: () => ReturnType<NonNullable<ConstructorParameters<typeof LineStage>[0]['way']>> }).way?.() ?? null,
    takesWay: (yes, along) => {
      const m = mapScreen.map as { lineHasRoute?: boolean; lineBoxes?: number[][] }, boxes = along.map(([x, y, w]) => [x - w, y - w, x + w, y + w]), key = (b?: number[][]) => (b ?? []).map((q) => q.map(Math.round)).join();
      if (m.lineHasRoute === yes && key(m.lineBoxes) === key(boxes)) return; m.lineHasRoute = yes; m.lineBoxes = boxes; mapScreen.map.draw(true);
    },
    lead: () => (Modal.current === leads && document.querySelector('.u-leads .ld-card.sel b')?.textContent?.toLowerCase()) || host.player().lead, /* choosing: the line is already in the color of the one you would be */ calm: () => uiSettings.get('reduceMotion') || matchMedia('(prefers-reduced-motion: reduce)').matches,
  }, host.baseUrl);
  { const run = root.update; root.update = (dt) => { run(dt); line.update(dt); document.documentElement.dataset.lead = Object.keys(LOOK.lead).find((l) => host.player().lead.includes(l)) ?? 'teddy'; }; }
  pictureOut(host); // engine calls host.onGraphicsLost; the lab mock exposes a trigger
  let starting = false;
  if (o.title) {
    savesTab.canSave = false;
    const start = async (c: TitleChoice) => {
      if (c.kind === 'settings' || c.kind === 'credits' || c.kind === 'load') { hub.show(c.kind === 'load' ? 'saves' : c.kind, ['saves', 'settings', 'credits']); return; }
      // GTA's hand-off: the title fades to black, the game is set up under the black, and the picture fades up on the
      // first shot that is really playing (never a bare gameplay frame between the menu and the opening)
      // one hand-off at a time (oversight 9.2: New game pressed again while the world stalled under the date card)
      if (starting) return; starting = true;
      try {
      await veil.cover(true); await veil.raise();
      if (c.kind === 'continue') { const ok = await host.continueGame?.(); if (ok === false) { veil.lift(); toast('Could not load the last save'); return; } gap.woke(); /* a save made between jobs asks again */ host.actors?.release?.(); /* the opening's cast, loaded for a New game */ }
      else { extras.cutscenesSeen.clear(); await host.newGame?.(); }
      const prep = c.kind === 'new' && hasCutscene('m01_opening') ? Promise.race([cinema.prepare('m01_opening'), new Promise((r) => setTimeout(r, 15_000))]) : undefined;
      // under the black, the cast streams in (engine's gate): the opening never plays to empty sidewalks
      const opening = c.kind === 'new' && hasCutscene('m01_opening'); let card: Parameters<typeof veil.hold>[0];
      { const c = host.clock(), d = new Date(Date.parse(`${c.date}T00:00:00Z`)), l = host.location();
        const h = Math.floor(c.minutes / 60) % 24, m = Math.floor(c.minutes % 60);
        card = { day: d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
          hour: `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'A.M.' : 'P.M.'}`, place: () => { const q = host.location(); return q.crossing || q.district || l.crossing || 'Manhattan'; } }; await veil.hold(card, prep, opening); }
      savesTab.canSave = true;
      title!.close(); root.state = 'play';
      // New game opens on M1's scene, which blends straight into play on the spawn shot.
      if (c.kind === 'new' && hasCutscene('m01_opening')) {
        let over = false; void root.playCutscene('m01_opening').then(() => { over = true; });
        const t0 = performance.now(); while (!cinema.playing && performance.now() - t0 < 40_000 && !over) /* the scene waits up to 15 s for its own cast */ await new Promise((r) => setTimeout(r, 100));
        await veil.stay(card, () => cinema.warming && !over); // the card stays up until there is a picture
      }
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      veil.lift();
      } finally { starting = false; }
    };
    title = new TitleScreen(input, start, host.heroes as { id?: string; x: number; z: number; height?: number }[]);
    // back from the 'picture went out' card: straight on into the save it wrote (oversight 9.3)
    if (resumeAfterGraphicsLost()) setTimeout(() => void start({ kind: 'continue' }), 0);
    root.title = title;
  }
  hub.onClose = () => { if (root.state === 'paused') root.state = 'play'; };

  // Desktop: Esc releases pointer lock before any key event reaches the page, so losing the lock in
  // play is the pause signal (standard PC behaviour).
  document.addEventListener('pointerlockchange', () => {
    if (Modal.letGo) { Modal.letGo = false; return; }
    if (!document.pointerLockElement && root.state === 'play' && !hub.open && !Modal.current && input.activeDevice === 'kbm') root.show('map');
  });
  window.addEventListener('keydown', async (e) => {
    if (!host.saves || root.state === 'title') return;
    if (e.code === 'F5') { e.preventDefault(); const m = await host.saves.save('quick'); toast(`Saved · ${m.label}`); }
    if (e.code === 'F9') { e.preventDefault(); const d = await host.saves.load('quick').catch((err) => { toast(String(err.message ?? err)); return null; }); if (d) { toast(`Loaded · ${d.label}`); hub.hide(); root.state = 'play'; } }
  });
  window.addEventListener('gamepadconnected', () => { toast(`Controller connected · ${input.pad.family === 'playstation' ? 'PlayStation' : input.pad.family === 'xbox' ? 'Xbox' : 'Gamepad'} layout`); input.rumble(0.4, 0.6, 180); });
  window.addEventListener('gamepaddisconnected', () => toast('Controller disconnected'));
  if (host.saves) iosSavesNote(host.saves);
  // ?cine=1 (or ?cine=<scene id>): the in-browser cutscene tool, loaded only when asked for.
  let tool: { update(dt: number): void } | null = null;
  if (new URLSearchParams(location.search).has('cine') && host.camera) {
    root.state = 'cutscene';
    void import('../cinematics/tool/CineTool').then((m) => { tool = new m.CineTool(host); (window as unknown as { __CINE: unknown }).__CINE = tool; });
  }
  // ?grain=0 hides the cutscene film grain, ?grain=static keeps it but stops its animation (PERF's cutscene baseline).
  const grainQ = new URLSearchParams(location.search).get('grain');
  if (grainQ === '0' || grainQ === 'static') document.documentElement.classList.add(grainQ === '0' ? 't74-grain-off' : 't74-grain-static');
  const play = new URLSearchParams(location.search).get('play');
  if (play && !o.title) setTimeout(() => void root.playCutscene(play, { paused: new URLSearchParams(location.search).has('cinepause') }), 0);
  return root;
}

/** iOS clears site storage after ~7 days unvisited unless installed: after the first save, the install card
 *  (src/ui/touch/installCard.ts) explains Add to Home Screen; a stronger reminder after a long absence. */
function iosSavesNote(saves: NonNullable<UiHost['saves']>) {
  const ios = iosEvictionRisk(); if (!ios.atRisk) return;
  const long = (ios.daysSinceLastVisit ?? 0) > 4;
  if (installCardSnoozed() && !long) return;
  saves.onSaved.add(function once() { saves.onSaved.delete(once); showInstallCard('saves', { welcomeBack: long }); });
}
