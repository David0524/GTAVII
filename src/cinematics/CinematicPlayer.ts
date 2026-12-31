/**
 * Plays a cutscene in-engine in the 35 mm language:
 *  - drives the real camera through CameraDirector (acquire/release), lens -> FOV, roll, rack-focus
 *    data to the post hook when it exists, sub-pixel gate weave via setViewOffset;
 *  - blocks actors (the characters stream's ActorHost when merged; until then period-coloured stand-ins
 *    in one scene group), and hides the player's own body;
 *  - letterbox (2.39:1, animated in and out), grain and vignette as a DOM layer over the 3D and under
 *    the subtitles and cards; title cards and lower thirds; fades;
 *  - subtitles always (no information only in audio), speaker names and colours per settings;
 *  - skippable (hold Enter/Space, hold A, or the HOLD TO SKIP button on touch), pausable everywhere
 *    (Esc / Menu / the ❚❚ button on touch);
 *  - seamless in and out: a shot with fromGameplay/toGameplay starts or ends on the live gameplay pose
 *    and the camera is handed back with no cut and no black frame.
 * Timeline cues go to host.commit (the engine performs state changes; audio cues are 'audio:<name>').
 */
import * as THREE from 'three/webgpu';
import type { UiHost } from '../shared/uiHost';
import { playedLines } from './playedLines';
import { SkipHold } from './skipHold';
import { Rehearsal, REHEARSED, heldLongEnough } from './rehearse';
import { Timeline } from './Timeline';
import type { Shot, Cutscene, ShotFilm, V3 } from './schema';
import { loadCutscene, lipsync } from './content';
import { followProps, ownProps, placeProps, showPropsFor } from './setDressing';
import { speakerColour } from '../ui/speakerColour';
import { kindOf } from './grammar';
import { faceEV, faceLights, keyAngle, REACH, skinOf, strongestSource, type Face, type FaceFilm, type Source } from './faceLight';
import { subtitleCard } from './subtitles';
import { settings } from '../settings/Settings';
import { filmGround } from '../shared/filmGround';
import { esc } from '../ui/util';

type CardExtra = { label?: string; sub?: string } | undefined;
/** ?cinegrade=1: the authored period grades, CSS grain and vignette in every shot (A/B against the neutral HDR default) */
const PERIOD_GRADE = typeof location !== 'undefined' && new URLSearchParams(location.search).get('cinegrade') === '1';
/** The warm-up hold lets go once the shader backlog is down to this many programs (the picture came in at ~28 on High). */
const WARM_LINKS_OK = 10;
/** the longest that wait may be (a card says the game is alive meanwhile): at 20 s a slow machine began the opening with 49 programs to go; after ten seconds of it a press goes on */
const WARM_CAP_MS = 90_000;

export interface PlayOptions { onEnd?: (skipped: boolean) => void; /** it could not play at all */ onError?: (e: unknown) => void; startAt?: number; paused?: boolean }
/** How the player asks the UI for a choice (the UI's Choices overlay: untimed, ≤ 4, large buttons). */
export type AskChoice = (choices: { id: string; text: string; confirm?: string; disabled?: string }[], resolve: (id: string) => void) => void;

/** ?face=0: no face light (A/B) */
const FACE = typeof location === 'undefined' || new URLSearchParams(location.search).get('face') !== '0';
const unit = (x: number, z: number): [number, number] => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

/** How long a scene waits, behind black, for its own people; after SIGN_MS of it a card says the game is alive. Past it the scene starts
 *  with whoever is ready: nobody is shown with a stranger's head, he comes in at the first cut after his own is there. */
const CAST_WAIT_MS = 15_000, SIGN_MS = 3_000;
export class CinematicPlayer {
  tl: Timeline | null = null;
  scene: Cutscene | null = null;
  t = 0;
  playing = false;
  paused = false;
  private cam: THREE.PerspectiveCamera | null = null;
  private restoreFov = 60;
  private actors = new THREE.Group();
  private bodies = new Map<string, THREE.Group>();
  private fx = document.createElement('div');
  private skipKey = new SkipHold();
  private opts: PlayOptions = {};
  private lastLine = '';
  private cardEls: HTMLElement[] = []; private cardEnd = new WeakMap<HTMLElement, number>();
  private bars = 0; // 0..1 letterbox amount
  /** Last evaluated pose (the tool reads it). */
  pose: ReturnType<Timeline['camera']> | null = null;

  /** Set by the UI root: shows the dialogue-choice overlay. */
  askChoice: AskChoice | null = null;
  private waiting = false;
  /** Warm-up hold (oversight P1, m01_offer's grey start): the clock stays at 0 behind black until host.sceneReady(), then
   *  the picture fades in; performance.now() deadline while holding, 0 when done. */
  private warmUntil = 0; private warmF0 = 0;
  private rehearsal: Rehearsal | null = null;
  /** the picture is there, or nobody waits for it any more */
  private shown() { this.host.viewDone?.(); this.host.actors?.warm?.(false); }
  /** what the picture still lacks, by name; and the shaders of its people wherever they stand (host.actors.warm: Mr. Hollis spoke out of an empty room, four shots long) */
  private lacks() { const own: THREE.Object3D[] = this.setProps ? [this.setProps] : [], A = this.host.actors as unknown as { body?(id: string): { object?: THREE.Object3D } | null } | undefined; for (const id of this.tl?.actorIds ?? []) { const o = A?.body?.(id)?.object; if (o) own.push(o); } const wait = this.host.pendingCast?.() ?? 0; return [...[...this.late].map((c) => `${c} not loaded`), ...this.host.viewMissing!(own), ...(wait ? [`${wait} shaders of its people`] : [])]; }
  /** still behind black: the first picture is not ready (UI keeps its card up over it) */
  get warming() { return this.playing && this.warmUntil > 0; }
  /** the wait has been long enough for a key press to end it (UI's card says so and calls warmGo) */
  get warmMayGo() { return this.warming && !!this.rehearsal?.mayGo; }
  warmGo() { return !!this.rehearsal?.go(); }
  get warmProgress() { return this.rehearsal?.progress ?? 0; }
  private warmFadeT = -1;
  private warmT0 = 0;
  private readySince = 0;
  /** A choice hold is on screen, waiting on the player's pick (capture rigs film the list at this moment). */
  get awaitingChoice() { return this.waiting; }
  /** Test and capture hook: pick an option of a choice hold ahead of time, so its branch shots are in the timeline (the
   *  hold still asks when play reaches it). */
  pick(ref: string, option: number) { this.picks.set(ref, option); this.tl = this.rebuild(); }
  /** Choice picks so far (choice ref -> option index): branch shots (showIf) follow them. */
  private picks = new Map<string, number>();
  private rebuild: () => Timeline = () => this.tl!;
  private held = new Set<number>();
  private choicesOf: (ref: string) => import('./schema').DialogueChoiceSet | null = () => null;

  constructor(private host: UiHost) {
    this.actors.name = 'cinematics-actors';
    this.fx.className = 'cine-fx'; this.fx.style.display = 'none';
    this.fx.innerHTML = `<div class="cine-grain"></div><div class="cine-vig"></div><div class="cine-bar top"></div><div class="cine-bar bot"></div><div class="cine-film49"><i class="bw"></i><i class="pill l"></i><i class="pill r"></i><i class="flick"></i><i class="scr"></i></div><div class="cine-fade"></div>
      <div class="cine-cards"></div><div class="cine-sub"></div>
      <button class="cine-pause" aria-label="Pause">❚❚</button><button class="cine-skip"><i></i><span>HOLD TO SKIP</span></button><div class="cine-skiphint"></div>
      <div class="cine-menu"><div><b>PAUSED</b><button data-a="resume">Resume</button><button data-a="skip">Skip the scene</button></div></div>`;
    document.body.appendChild(this.fx);
    const skipBtn = this.fx.querySelector('.cine-skip') as HTMLElement;
    let touchHold = false;
    skipBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); touchHold = true; });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) skipBtn.addEventListener(ev, () => { touchHold = false; });
    this.touchHold = () => touchHold;
    this.fx.querySelector('.cine-pause')!.addEventListener('click', () => this.setPaused(true));
    this.fx.querySelectorAll<HTMLElement>('.cine-menu button').forEach((b) => b.addEventListener('click', () => (b.dataset.a === 'skip' ? this.skip() : this.setPaused(false))));
  }
  private touchHold: () => boolean = () => false;

  private setProps: THREE.Group | null = null;

  /** Resolves once the scene is running; rejects, with the world put back, when it can't be (the caller speaks the lines instead). */
  async play(id: string, opts: PlayOptions = {}) {
    const run = ++this.run; if (this.playing) this.stop(true); // one scene at a time: the newer one takes the screen
    try { await this.start(id, opts, () => { if (run !== this.run) throw Object.assign(new Error(`cutscene ${id}: another scene took its place`), { superseded: true }); }); } catch (e) {
      if (run !== this.run) throw e; // the world belongs to the scene that took over
      this.playing = false; this.host.cutsceneGround?.(null); this.host.cutsceneCast?.(null); this.host.cutsceneFlags?.(null); this.host.clearCutsceneProps?.();
      if (this.scene?.interior) void this.host.cutsceneInterior?.(null);
      if (this.setProps) { this.host.scene?.remove(this.setProps); this.setProps = null; }
      if (this.cam) { this.cam.fov = this.restoreFov; this.cam.updateProjectionMatrix(); this.host.camera!.release(0); this.cam = null; }
      for (const a of Object.keys(this.scene?.cast ?? {})) this.host.actors?.despawn(a);
      this.host.actors?.release?.(); this.host.playerVisible?.(true); this.host.freezePlayer?.(false); this.fx.style.display = 'none';
      throw e;
    }
  }
  private run = 0;
  /** Ahead of time (the objective before): the scene's files and its cast's cutscene detail. Never throws. */
  async prepare(id: string) {
    try {
      const { scene } = await loadCutscene(id); if (this.playing) return;
      await this.host.actors?.preload?.([...new Set(Object.values(scene.cast ?? {}).map((c) => c.cast).filter((c) => c.startsWith('char.')))]);
    } catch (e) { console.warn(`cutscene ${id}: could not be prepared`, e); }
  }
  private async start(id: string, opts: PlayOptions, mine: () => void) {
    this.scene = null;
    // from here the player has no hands on the lead: held keys walked him 3.6 m off his mark while the cast loaded
    this.host.freezePlayer?.(true);
    let dark = setTimeout(() => { this.darken(); dark = setTimeout(() => this.sign(id), SIGN_MS - 350); }, 350);
    try {
    const { scene, dialogue, choices, speaker, docs } = await loadCutscene(id); mine();
    this.choicesOf = choices; this.held.clear(); this.waiting = false; this.skipping = false;
    this.scene = scene; this.opts = opts;
    // its set dressing variants first (interiors build them on cine.<scene> flags, e.g. cine.m02_box: the bakery box)
    this.flags = [`cine.${id.replace(/^cut\./, '')}`, ...(scene.flags ?? [])]; this.host.cutsceneFlags?.(this.flags);
    this.host.cutsceneGround?.(filmGround(scene, groundY));
    // the cast's own heads, hair and clothes (characters preloadCine), alongside the room below, behind black
    const castIds = [...new Set(Object.values(scene.cast ?? {}).map((c) => c.cast).filter((c) => c.startsWith('char.')))];
    this.late = new Set(castIds);
    const detail = this.host.actors?.preload && castIds.length ? Promise.all(castIds.map((c) => this.host.actors!.preload!([c]).then(() => { this.late.delete(c); }, () => undefined))) : null; if (!detail) this.late.clear();
    this.recast = false; let timedOut = false;
    const castReady = detail ? Promise.race([detail, new Promise((r) => setTimeout(r, opts.paused ? 300_000 : CAST_WAIT_MS)).then(() => { timedOut = true; })]) : null;
    // an interior scene waits for its room (at most 20 s: a slow build still plays, just on the shell)
    if (scene.interior && this.host.cutsceneInterior) await Promise.race([this.host.cutsceneInterior(scene.interior), new Promise((r) => setTimeout(r, 20000))]);
    if (castReady) await castReady;
    mine();
    // later than that: the bodies are swapped at the next cut, so a slow phone doesn't play the whole scene on crowd detail
    if (timedOut) console.warn(`cutscene ${id}: ${[...this.late].join(', ')} did not load in ${CAST_WAIT_MS / 1000} s; it starts without them`); else this.late.clear();
    const hidden = timedOut && this.late.size > 0; // (asked again when they had come, the list was empty by then: Delphine spoke all through M31's first shot and was not there)
    if (timedOut) void detail!.then(() => { if (!this.playing || this.scene !== scene) return; this.recast = true; if (hidden) { this.late.clear(); this.castShot = -1; } /* somebody is missing from the picture: he comes in at once, not at the next cut */ });
    this.host.cutsceneCast?.(castIds);
    const props = (scene as { props?: import('./schema').CutsceneProp[] }).props;
    if (props?.length) {
      const { mine, engine } = ownProps(props);
      if (engine.length) this.host.cutsceneProps?.(engine);
      if (mine.length && this.host.scene) { this.setProps = placeProps(mine); this.host.scene.add(this.setProps); }
    }
    // the state as the scene starts; picks made in it are walked on top, so what came before a choice never changes
    const state = this.host.dialogueState ? structuredClone(this.host.dialogueState()) : null;
    const plays = () => {
      if (!state) return undefined;
      const on = new Set<string>(); for (const [script, lines] of docs) for (const r of playedLines(script, lines, state, this.picks)) on.add(r);
      return (ref: string) => on.has(ref) || !docs.has(ref.split('#')[0]);
    };
    this.picks = new Map(); this.rebuild = () => new Timeline(scene, dialogue, speaker, this.picks, lipsync, (n) => this.host.flag?.(n), (m) => !!this.host.sideComplete?.(m), (sp, tx, em) => this.host.voiceDuration?.(sp, tx, em), plays());
    this.tl = this.rebuild();
    if (!this.tl.shots.length) throw new Error(`cutscene ${id}: no shot plays in this state`);
    this.t = opts.startAt ?? 0; this.playing = true; this.setDown = false; this.paused = !!opts.paused; this.skipKey.reset(); this.lastLine = '\u0000' /* not '': a scene that opens in silence kept the last scene's final line on screen */; this.voicedT = -1;
    if (this.host.camera) { this.cam = this.host.camera.acquire('cinematics'); this.restoreFov = this.cam.fov; }
    this.host.playerVisible?.(false);
    this.spawnActors();
    this.fx.style.display = ''; this.fx.classList.toggle('touch', this.host.input.activeDevice === 'touch');
    this.fx.querySelector('.cine-skiphint')!.innerHTML = this.host.input.activeDevice === 'touch' ? '' : `Hold <span class="t74-key">${this.host.input.promptStyle === 'keyboard' ? 'ENTER' : this.host.input.promptStyle === 'playstation' ? '✕' : 'A'}</span> to skip`;
    (this.fx.querySelector('.cine-skip') as HTMLElement).style.display = scene.skippable === false ? 'none' : '';
    this.bars = scene.shots[0].film && !Array.isArray(scene.shots[0].film) && scene.shots[0].film.letterbox === 0 ? 0 : 1;
    // hold the first frame behind black until the world round the first camera is streamed and drawn (a scene that starts
    // straight after a load opened on several seconds of flat grey under live subtitles); paused plays (the rigs) skip it
    this.warmUntil = this.host.sceneReady && !opts.paused ? performance.now() + WARM_CAP_MS : 0; this.warmFadeT = -1; this.warmT0 = performance.now(); this.readySince = 0; if (this.warmUntil) this.host.actors?.warm?.(true);
    // how far it goes behind black: the opening through its first seconds; any other to its first framing of its own (one that starts in the player's view is in the room a second later: M6 and M7 opened on a room not drawn yet)
    const cam0 = this.tl.shots[0].camera, own = cam0?.fromGameplay ? (cam0.keys ?? []).find((k) => k.pos[0] || k.pos[1] || k.pos[2])?.t ?? 0 : 0, long = REHEARSED[id.replace(/^cut\./, '')], H = this.host;
    this.rehearsal = this.warmUntil && !opts.startAt && H.viewMissing && H.drawnFrames ? new Rehearsal(long ?? own + 0.1, { missing: () => this.lacks(), frames: () => H.drawnFrames!() }, long ? undefined : WARM_CAP_MS, !!long) : null; this.warmF0 = H.drawnFrames?.() ?? 0;
    this.apply(0);
    } finally { clearTimeout(dark); this.sign(null); }
  }
  /** Black while a scene's people and room load, when that takes more than a moment. The first frame takes it off (apply). */
  private darken() {
    this.fx.style.display = ''; (this.fx.querySelector('.cine-skip') as HTMLElement).style.display = 'none'; this.fx.querySelector('.cine-skiphint')!.innerHTML = '';
    this.fx.style.setProperty('--bar', '0px'); (this.fx.querySelector('.cine-sub') as HTMLElement | null)?.style.setProperty('opacity', '0'); (this.fx.querySelector('.cine-fade') as HTMLElement).style.opacity = '1';
  }

  /** Still loading after three seconds: where and when the scene is, over a rule that moves. */
  private sign(id: string | null) {
    this.fx.querySelector('.cine-wait')?.remove(); if (!id) return;
    const s = this.scene as Cutscene | null, card = s?.shots.flatMap((q) => q.cards ?? []).find((c) => c.style === 'lower')?.text, w = document.createElement('div');
    w.className = 'cine-wait'; w.innerHTML = `<span>${esc(card ?? 'One moment')}</span><i></i>`; this.fx.appendChild(w);
  }
  /** The first frame is held behind black while the street round it is drawn. */
  get holding() { return this.warmUntil > 0; }
  /** cast whose own head has not come: hidden until it does */
  private late = new Set<string>();
  private recast = false; private castShot = -1;
  private spawnActors() {
    this.actors.clear(); this.bodies.clear();
    const lead = this.host.player().lead;
    for (const [id, c] of Object.entries(this.scene!.cast ?? {})) {
      if (this.host.actors) { this.host.actors.spawn(id, c.cast, { x: 0, z: 0, heading: 0 }); if (this.late.has(c.cast)) this.host.actors.show?.(id, false); continue; }
      const h = c.height ?? 1.8, col = new THREE.Color(c.colour ?? '#6a5a4a');
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 });
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, h * 0.42, 4, 10), mat); torso.position.y = h * 0.52;
      const legs = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, h * 0.36, 4, 8), new THREE.MeshStandardMaterial({ color: col.clone().multiplyScalar(0.55), roughness: 0.9 })); legs.position.y = h * 0.24;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), new THREE.MeshStandardMaterial({ color: 0x9a7058, roughness: 0.7 })); head.position.y = h * 0.92;
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.06), head.material); nose.position.set(0, 0, -0.12); // which way they face
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: 0x2a1410 })); mouth.position.set(0, -0.06, -0.1);
      const headG = new THREE.Group(); headG.position.y = h * 0.92; head.position.y = 0; headG.add(head, nose, mouth);
      g.add(torso, legs, headG); g.userData.lead = c.cast === lead; g.userData.head = headG; g.userData.mouth = mouth;
      this.actors.add(g); this.bodies.set(id, g);
    }
    if (!this.host.actors) this.host.scene?.add(this.actors);
  }

  /** Where targets are, for look-at and IK resolution. */
  private perfWorld() {
    const A = this.host.actors, cam = this.cam;
    return {
      camera: () => (cam ? [cam.position.x, cam.position.y, cam.position.z] as V3 : null),
      joint: A?.joint ? (a: string, j: string) => A.joint!(a, j) : undefined,
      clipInfo: A?.clips ? (() => { const m = new Map(A.clips!().map((c) => [c.id, c])); return (c: string) => m.get(c) ?? null; })() : undefined,
    };
  }

  /**
   * Scene end (played or skipped): cast with `after` other than despawn become live entities where the scene
   * left them. With ActorHost.handOff the same body carries on; otherwise the engine gets an actor.handoff cue
   * with the exact pose and spawns the live one there. (Fixes "Mayhew vanishes at the blend".)
   */
  /** The lead plays on from where the film leaves him (cast `after: 'player'`). Set down as the last shot begins, unseen: that shot flies into the
   *  lens of play, which has to hang behind his new place already. */
  private setDown = false;
  private leadLands(tl: Timeline) {
    if (this.setDown) return; this.setDown = true;
    for (const [id, c] of Object.entries(this.scene?.cast ?? {})) if (c.after === 'player') { const a = tl.actor(id, tl.duration); if (a) this.host.placePlayer?.({ x: a.x, z: a.z, heading: a.heading }); }
  }
  /** The strip of street behind the lead that the lens of play looks through first. */
  private firstLook(tl: Timeline): [V3, V3] | undefined {
    const lead = Object.entries(this.scene?.cast ?? {}).find(([, c]) => c.after === 'player')?.[0], l = lead ? tl.actor(lead, tl.duration) : null;
    return l ? [[l.x + Math.sin(l.heading) * 5.4, 0, l.z + Math.cos(l.heading) * 5.4], [l.x - Math.sin(l.heading) * 1.5, 0, l.z - Math.cos(l.heading) * 1.5]] : undefined;
  }
  private handOffCast(tl: Timeline) {
    const A = this.host.actors; this.leadLands(tl);
    for (const [id, c] of Object.entries(this.scene!.cast ?? {})) {
      if (c.after === 'player') { A?.despawn(id); continue; }
      const after = c.after ?? 'despawn', a = tl.actor(id, tl.duration);
      if (after !== 'despawn' && a) {
        const pose = { x: a.x, z: a.z, heading: a.heading, y: a.y ?? groundY(a.x, a.z) };
        if (A?.handOff) { A.handOff(id, after, pose); continue; }
        // sim.handOff contract (docs/requests/sim.md 11): flat x/z/yaw, plus speed when the scene ends mid-stride
        const speed = tl.endSpeed(id);
        this.host.commit?.('actor.handoff', { id, cast: c.cast, after, x: pose.x, z: pose.z, yaw: pose.heading, ...(speed > 0.05 ? { speed } : {}), pose });
      }
      A?.despawn(id);
    }
  }

  private apartShot = ''; private apart = false;
  /** Would the blend to or from play cross a wall or a floor? (M2 ended flying out of an 11th-floor window.) Settled once per shot. */
  private isApart(shot: { id: string; camera?: { fromGameplay?: boolean; toGameplay?: boolean; keys?: { pos: V3 }[] } }, gp: V3): boolean {
    if (this.apartShot === shot.id) return this.apart;
    const own = shot.camera?.keys?.filter((k) => k.pos[0] || k.pos[1] || k.pos[2]) ?? [], k = shot.camera?.fromGameplay ? own[0] : own[own.length - 1];
    this.apartShot = shot.id; if (!k) return (this.apart = false);
    const d: V3 = [gp[0] - k.pos[0], gp[1] - k.pos[1], gp[2] - k.pos[2]], L = Math.hypot(...d);
    const hit = L > 0.3 ? this.host.cameraRay?.(k.pos, [d[0] / L, d[1] / L, d[2] / L], L) ?? null : null;
    // the play camera may hang outside a small room or in the one next door (nothing solid there to stop the ray)
    if (this.scene?.interior && this.host.indoors && this.host.indoors(gp[0], gp[1] - 0.9, gp[2]) !== this.host.indoors(k.pos[0], k.pos[1] - 0.9, k.pos[2])) return (this.apart = true);
    return (this.apart = Math.abs(d[1]) > 3 && !!this.scene?.interior || (hit !== null && hit < L - 0.3) || L > (this.scene?.interior ? 12 : 60));
  }
  private gameplayPose() {
    const gp = this.host.camera?.gameplayPose();
    if (!gp) return undefined;
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(gp.quaternion);
    const pos: V3 = [gp.position.x, gp.position.y, gp.position.z];
    return { pos, look: [pos[0] + fwd.x * 10, pos[1] + fwd.y * 10, pos[2] + fwd.z * 10] as V3, fov: this.restoreFov };
  }

  setPaused(p: boolean) { this.paused = p; this.fx.classList.toggle('paused', p); }
  seek(t: number) {
    if (!this.tl) return;
    this.t = Math.max(0, Math.min(this.tl.duration, t)); this.lastLine = '\u0000'; this.voicedT = this.t;   /* not '' (the no-line key), or a seek onto silence keeps the old line */
    // cards that should be on screen at t (they only start by crossing their time when playing)
    for (const c of this.cardEls) c.remove(); this.cardEls = [];
    for (const e of this.tl.events) if (e.kind === 'card' && e.t <= this.t && this.t < e.t + (e.seconds ?? 4)) this.card(e.cue, e.style ?? 'title', e.t + (e.seconds ?? 4) - this.t, e.data as CardExtra);
    this.apply(0);
  }

  update(dt: number) {
    if (!this.playing || !this.tl || !this.scene) return;
    const inp = this.host.input;
    if (inp.pressed('pause')) this.setPaused(!this.paused);
    if (this.scene!.skippable !== false && !this.paused && !this.waiting) {
      // wall-clock, not frame dt: dt is clamped, so on a slow device a dt-based hold would take longer than a second
      const full = this.skipKey.update(inp.isHeld('skip') || this.touchHold(), performance.now() / 1000);
      (this.fx.querySelector('.cine-skip i') as HTMLElement).style.width = `${Math.min(1, this.skipKey.held / 1) * 100}%`;
      this.fx.classList.toggle('skipping', this.skipKey.held > 0.05);
      if (full) { this.skip(); return; }
    }
    if (this.paused || this.waiting) return;
    if (this.warmUntil && this.rehearsal) {
      // through its first seconds, each stop drawn in full, before the first picture is shown (rehearse.ts)
      if (this.rehearsal.mayGo) { const w = this.fx.querySelector('.cine-wait'); if (w && !w.querySelector('b')) w.insertAdjacentHTML('beforeend', `<b>${this.host.input.activeDevice === 'touch' ? 'Tap to go on' : 'Press Enter to go on'}</b>`); if (inp.pressed('confirm')) this.rehearsal.go(); }
      const at = this.rehearsal.next(), was = this.t;
      if (at !== null) { if (performance.now() - this.warmT0 > SIGN_MS && !this.fx.querySelector('.cine-wait')) this.sign(this.scene?.id ?? ''); this.t = at; this.apply(0); this.t = was; return; }
      const R = this.rehearsal; console[R.left.length ? 'warn' : 'info'](`[cutscene ${this.scene?.id ?? ''}] ${R.stops.length} stops in ${R.frames} pictures, ${R.seconds.toFixed(1)} s${R.left.length ? `; went on without ${R.left.map((l) => `${l.at} s: ${l.missing.join(', ')}`).join(' | ')}` : ', all drawn'}`);
      this.rehearsal = null; this.warmUntil = 0; this.warmFadeT = performance.now(); this.sign(null); this.shown(); this.apply(0);
    }
    if (this.warmUntil) {
      // the cast's materials are only submitted for compiling once the renderer first meets them, so 'nothing pending' at
      // the very start means nothing yet: hold at least 1.2 s, then need ready for 0.5 s straight, by the wall clock (frame
      // counts ran out in two real frames: update can run more than once a frame; the trace then drew nothing for 9 s)
      // ready = the world drawn (sceneReady) or the shader backlog down to a few programs, whichever first (oversight)
      const now = performance.now(), pending = this.host.pendingLinks?.() ?? Infinity;
      const lacks = this.host.viewMissing ? this.lacks() : null;
      if (lacks ? !lacks.length : this.host.sceneReady?.() || pending <= WARM_LINKS_OK) { if (!this.readySince) this.readySince = now; } else this.readySince = 0;
      if (this.host.drawnFrames && heldLongEnough(now - this.warmT0, this.host.drawnFrames() - this.warmF0, WARM_CAP_MS)) this.warmUntil = now;
      if (now < this.warmUntil && (now - this.warmT0 < 1200 || !this.readySince || now - this.readySince < 500)) { if (now - this.warmT0 > SIGN_MS && !this.fx.querySelector('.cine-wait')) this.sign(this.scene?.id ?? ''); this.apply(0); return; } // the camera on shot one, so it streams
      if (now >= this.warmUntil) console.warn(`cutscene ${this.scene?.id ?? ''}: warm-up hold hit its cap${lacks ? `, still missing ${lacks.join(', ')}` : ''} (${Number.isFinite(pending) ? pending : '?'} shader programs pending)`);
      this.warmUntil = 0; this.warmFadeT = performance.now(); this.sign(null); this.shown();
    }
    const t0 = this.t;
    this.t = Math.min(this.tl.duration, this.t + dt);
    // a choice-hold shot freezes the frame here, untimed, until the player chooses
    const si = this.tl.shotIndexAt(this.t === this.tl.duration ? this.t - 1e-6 : this.t);
    for (let i = this.tl.shotIndexAt(t0); i <= si; i++) {
      const sh = this.tl.shots[i];
      if (sh.waitFor === 'choice' && !this.held.has(i) && this.tl.shotStart[i] + sh.durationSec <= this.t + 1e-6) {
        // freeze just inside the hold: its end time is the next shot's start, and shotIndexAt gives that shot
        this.held.add(i); this.t = this.tl.shotStart[i] + Math.max(0, sh.durationSec - 1e-3); this.apply(0);
        if (sh.choices && this.askChoice) { void this.ask(sh.choices); return; }
      }
    }
    for (const e of this.tl.eventsBetween(t0, this.t)) {
      if (e.kind === 'card') this.card(e.cue, e.style ?? 'title', e.seconds ?? 4, e.data as CardExtra);
      else this.commit(e.kind === 'audio' ? `audio:${e.cue}` : e.cue, e.data);
    }
    this.apply(dt);
    if (this.t >= this.tl.duration) this.stop(false);
  }

  /** Ask a hold's choice: through the mission runner (locks, effects), or the script's own options where there is none (labs). */
  private async ask(ref: string) {
    this.waiting = true;
    const scene = this.scene, own = this.choicesOf(ref);
    const set = await this.host.choiceSet?.(ref).catch((e) => { console.error(e); return null; }) ?? (own ? { choices: own.choices.map((c, k) => ({ id: String(k), text: c.text, confirm: c.confirm })), pick: (k: number) => k } : null);
    if (!this.playing || this.scene !== scene) return;
    if (!set) { this.waiting = false; console.warn(`cutscene ${scene?.id}: no choice ${ref}`); if (this.skipping) this.skip(); return; }
    this.askChoice!(set.choices, (cid) => {
      const k = set.pick(Math.max(0, set.choices.findIndex((c) => c.id === cid))); // the option really taken: a locked one falls to an open one
      this.waiting = false; this.host.commit?.('dialogue.choice', { ref, choice: own?.choices[k]?.goto ?? String(k) });
      // the pick selects the branch shots that follow; everything up to this hold keeps its timing
      this.picks.set(ref, k); this.tl = this.rebuild();
      if (this.skipping) this.skip();
    });
  }
  private skipping = false;
  /** the scene on screen (`m01_offer`), or null */
  get playingId() { return this.playing && this.scene ? this.scene.id.replace(/^cut\./, '') : null; }
  /** Skip: to the next choice still to be made (a skipped scene asks it all the same), else to the end. */
  private skip() {
    if (!this.playing || !this.tl || this.waiting || this.scene?.skippable === false) return;
    this.setPaused(false); this.skipKey.reset();
    const tl = this.tl, i = this.askChoice ? tl.shots.findIndex((s, k) => s.waitFor === 'choice' && !!s.choices && !this.held.has(k)) : -1;
    if (i < 0) { this.stop(true); return; }
    this.skipping = true; this.held.add(i); this.warmUntil = 0; this.rehearsal = null; this.shown();
    const at = tl.shotStart[i] + Math.max(0, tl.shots[i].durationSec - 1e-3);
    for (const e of tl.eventsBetween(this.t, at)) if (e.kind === 'cue') this.commit(e.cue, e.data);
    this.seek(at); void this.ask(tl.shots[i].choices!);
  }

  /** Last pull-in (m) applied to keep a wall or pillar out from between the lens and the subject (the tool shows it). */
  pulledIn = 0;
  /**
   * In-engine camera collision, as a set camera crew would cheat it: if a wall, pillar or floor stands between the
   * subject (the look point) and the lens, the lens moves in front of it along the same line, keeping the framing's
   * direction. Hits within 0.35 m of the subject are ignored (the look point may sit in a desk or a doorway).
   */
  private mono = false;
  private voicedT = 0;
  private propShot = '';
  private projector: boolean | undefined;
  private house: boolean | undefined;
  /** The 1949 picture: grayscale and a harder curve on the biggest canvas on the page (the game's). */
  private setMono(on: boolean) {
    this.mono = on;
    const cv = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    if (cv) cv.style.filter = on ? 'grayscale(1) contrast(1.3) brightness(0.95)' : '';
  }
  /** A set flag thrown mid-scene ('cine.m29_open' opens the firebox) stays with the scene; every other cue is the host's. */
  private commit(cue: string, data?: unknown) {
    if (cue.startsWith('cine.')) { if (!this.flags.includes(cue)) this.host.cutsceneFlags?.(this.flags = [...this.flags, cue]); } else this.host.commit?.(cue, data);
  }
  private flags: string[] = [];

  private unblock(cam: THREE.PerspectiveCamera, look: V3) {
    this.pulledIn = 0;
    const ray = this.host.cameraRay;
    const dx = cam.position.x - look[0], dy = cam.position.y - look[1], dz = cam.position.z - look[2], L = Math.hypot(dx, dy, dz);
    if (L < 0.5) return;
    const d: V3 = [dx / L, dy / L, dz / L];
    let keep = L;
    // the physics ray also meets the cast's own capsules: a hit on one of them is skipped (the cast pass below decides
    // about bodies), and the ray goes on past it, so only walls and set pieces pull the lens in
    let from = 0.35;
    for (let k = 0; ray && k < 4 && from < L; k++) {
      const hit = ray([look[0] + d[0] * from, look[1] + d[1] * from, look[2] + d[2] * from], d, L - from); if (hit === null) break;
      const at = from + hit, hx = look[0] + d[0] * at, hy = look[1] + d[1] * at, hz = look[2] + d[2] * at;
      const body = (this.tl?.actorIds ?? []).some((id) => { const a = this.tl!.actor(id, this.t); return !!a && Math.hypot(hx - a.x, hz - a.z) < 0.45 && hy > (a.y ?? hy - 1) - 0.1 && hy < (a.y ?? hy - 1) + 2.0; });
      if (!body) { keep = Math.max(0.6, at - 0.25); break; }
      from = at + 0.6;
    }
    // the cast: a body standing between the lens and the subject (or the lens inside one) is cheated out of the way the
    // same way, the lens moving up the line to just in front of them (people are 0.28 m cylinders from feet to crown)
    const kind = kindOf(this.tl?.shots[this.tl.shotIndexAt(this.t)]?.type), ots = kind === 'ots';
    for (const id of this.tl?.actorIds ?? []) {
      const a = this.tl!.actor(id, this.t); if (!a) continue;
      const ax = a.x - look[0], az = a.z - look[2];
      const along = ax * d[0] + az * d[2], flat = Math.hypot(d[0], d[2]) || 1;
      const s = along / (flat * flat); // distance along the ray to the point nearest the body's axis (horizontal)
      if (s < 0.9 || s > keep + 0.3) continue; // the subject, or someone at their side (part of the shot), or behind the lens
      const px = look[0] + d[0] * s, pz = look[2] + d[2] * s, py = look[1] + d[1] * s, base = a.y ?? py - 1.5;
      if (Math.hypot(px - a.x, pz - a.z) > 0.3 || py < base || py > base + 1.95) continue;
      const lensInside = s > keep - 0.35;
      // an over-the-shoulder keeps its foreground shoulder: only a lens inside that body moves, and it steps back out
      // a wide may have people between it and what it looks at (Teddy walking down the bar, his back to us)
      if (kind === 'wide' && !lensInside) continue;
      if (ots) { if (lensInside) keep = s + 0.38 / flat; continue; }
      keep = Math.max(0.6, s - 0.4 / flat);
    }
    if (Math.abs(keep - L) < 1e-6) return;
    this.pulledIn = L - keep; // negative: stepped back out of a foreground body
    cam.position.set(look[0] + d[0] * keep, look[1] + d[1] * keep, look[2] + d[2] * keep);
  }

  /**
   * Closer shots are blocked at a nominal eye line; bodies differ (cast-sheet heights, seated heads, a talking clip's dropped
   * chin). For close / MCU / choice / OTS, the camera and its look point ride vertically onto the real head of the actor
   * nearest the look point (the subject), so the eyes land where the grammar put them. At most 0.6 m either way.
   */
  private aimAtHead(pose: { pos: V3; look: V3 }, kind: string | null) {
    if (!kind || !['close', 'mcu', 'choice', 'ots'].includes(kind)) return;
    const A = this.host.actors; if (!A?.joint || !this.tl) return;
    let best: [number, number, number] | null = null, bd = 0.7, who = '';
    for (const id of this.tl.actorIds) {
      const h = A.joint(id, 'Head'); if (!h) continue;
      const d = Math.hypot(h[0] - pose.look[0], h[2] - pose.look[2]);
      if (d < bd) { bd = d; best = h; who = id; }
    }
    if (!best) return;
    // the grammar aims 6 cm under the eyes: the eye bones where the body has them (Teddy seated: 7 cm over the head joint)
    const l = A.joint(who, 'eye_l'), r = A.joint(who, 'eye_r'), real = !!l && !!r && Math.hypot(l[0] - best[0], l[1] - best[1], l[2] - best[2]) < 0.25;
    const delta = (real ? (l![1] + r![1]) / 2 : best[1] + 0.02) - (pose.look[1] + 0.06);
    if (Math.abs(delta) < 0.02 || Math.abs(delta) > 0.6) return;
    pose.pos = [pose.pos[0], pose.pos[1] + delta, pose.pos[2]]; pose.look = [pose.look[0], pose.look[1] + delta, pose.look[2]];
  }

  /** The set-up on screen: a shot of the script may hold several (a cut to whoever answers: a key with ease 'hold'), each lit and exposed for itself. */
  private setup(shot: Shot, si: number): { id: string; kind: string | null } {
    const lt = this.t - this.tl!.shotStart[si], n = (shot.camera?.keys ?? []).filter((k, i) => i > 0 && k.ease === 'hold' && k.t <= lt + 1e-6).length;
    return { id: n ? `${shot.id}#${n}` : shot.id, kind: n && (this.pose?.lensMm ?? 0) >= 45 ? 'mcu' : kindOf(shot.type) };
  }
  private lit = false; private evShot = ''; private shotEV = 0;
  /** who a close or a two-shot is about: the cast nearest its look point */
  private facesInShot(tl: Timeline, kind: string | null, film: ShotFilm): Face[] {
    const A = this.host.actors! as Required<NonNullable<UiHost['actors']>>, look = this.pose!.look, seen: { d: number; f: Face }[] = [];
    for (const id of tl.actorIds) {
      if (!tl.actor(id, this.t)) continue;
      const h = A.joint(id, 'Head'), l = A.joint(id, 'eye_l'), r = A.joint(id, 'eye_r'); if (!h || !l || !r) continue;
      const eye: V3 = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2, (l[2] + r[2]) / 2], x = -(r[2] - l[2]), z = r[0] - l[0], L = Math.hypot(x, z); if (L < 1e-3) continue;
      const s = x * (eye[0] - h[0]) + z * (eye[2] - h[2]) < 0 ? -1 : 1; // across the eyes, the way they sit in front of the head joint
      seen.push({ d: Math.hypot(eye[0] - look[0], eye[1] - look[1], eye[2] - look[2]), f: { eye, fwd: [(s * x) / L, (s * z) / L], skin: skinOf(A.skin?.(id)) } });
    }
    seen.sort((a, b) => a.d - b.d);
    const faces = (kind === 'medium' ? seen.filter((s) => s.d < 1.4).slice(0, 2) : seen.filter((s) => s.d < (film.face ? 1.4 : 0.7)).slice(0, 1)).map((s) => s.f); return faces;
  }
  private faceShot = ''; private faceSrc: Source | null = null; private faceAz: { az: number; el: number } | null = null;
  /**
   * The face light (faceLight.ts), on the engine's pooled lights: called each frame after their owner has set them, so the
   * scene's end needs nothing put back. The bearing is chosen once per shot (a lamp doesn't walk with him), the distance holds.
   */
  lightFaces(lights: readonly THREE.PointLight[], exposure: number) {
    this.lit = lights.length > 0;
    const A = this.host.actors, tl = this.tl; if (!FACE || !this.playing || !tl || !lights.length || !A?.joint || !this.cam || !this.host.scene) return;
    const si = tl.shotIndexAt(this.t), shot = tl.shots[si], { id: setup, kind } = this.setup(shot, si), film = (shot.film && !Array.isArray(shot.film) ? shot.film : {}) as ShotFilm, ask: FaceFilm = film.face ?? {};
    if (ask.off || shot.screen || !this.pose || (!film.face && !(kind && ['close', 'mcu', 'choice', 'ots', 'medium'].includes(kind)))) return;
    const faces = this.facesInShot(tl, kind, film); if (!faces.length) return;
    const c = this.cam.position, lens: V3 = [c.x, c.y, c.z];
    if (this.faceShot !== setup || !this.faceAz) {
      this.faceShot = setup; const f = faces[0];
      this.faceSrc = ask.from ? { at: ask.from, colour: [1, 1, 1], power: 1 } : strongestSource(this.host.scene, f.eye, lights);
      if (this.faceSrc && ask.colour) { const k = new THREE.Color(ask.colour); this.faceSrc.colour = [k.r, k.g, k.b]; }
      this.faceAz = keyAngle(faces.length > 1 ? { ...f, fwd: unit(lens[0] - f.eye[0], lens[2] - f.eye[2]) } : f, lens, this.faceSrc?.at ?? null);
    }
    const lit = faceLights(faces, lens, this.faceAz, this.faceSrc?.colour ?? [1, 0.93, 0.84], exposure * 2 ** ((film.exposureEV ?? 0) + this.shotEV), ask.ev ?? 0);
    [lit.key, lit.fill].forEach((q, i) => { const l = lights[i]; if (!l) return; l.position.set(...q.at); l.color.setRGB(...q.colour); l.intensity = q.candela; l.distance = REACH; l.decay = 2; });
  }

  /** Pose the camera, actors and film layer for the current time. */
  private apply(dt: number) {
    const tl = this.tl!, si = tl.shotIndexAt(this.t), shot = tl.shots[si];
    if (si === this.tl!.shots.length - 1 && shot.camera?.toGameplay && !this.warmUntil && this.playing) this.leadLands(this.tl!);
    if (this.castShot !== si) { this.castShot = si; if (this.recast) { this.recast = false; for (const id of Object.keys(this.scene!.cast ?? {})) this.host.actors?.despawn(id); this.spawnActors(); } }
    const gp = this.gameplayPose(), joins = !!gp && !!(shot.camera?.fromGameplay || shot.camera?.toGameplay);
    const pose = tl.camera(this.t, joins ? { ...gp!, apart: this.isApart(shot, gp!.pos) } : gp); this.pose = pose;
    const on = shot.camera?.on, j = on ? this.host.actors?.joint?.(on.actor, on.joint) : null;
    if (j) { const d = [0, 1, 2].map((k) => j[k] - pose.look[k]); if (Math.hypot(...d) < 1) { pose.pos = pose.pos.map((v, k) => v + d[k]) as V3; pose.look = [...j] as V3; } }
    if (!shot.camera?.free) this.aimAtHead(pose, kindOf(shot.type));
    const cam = this.cam;
    if (cam) {
      cam.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
      if (!this.tl?.shots[this.tl.shotIndexAt(this.t)]?.camera?.free) this.unblock(cam, pose.look); else this.pulledIn = 0;
      // clear the street crowd off the set and out of the lens's line to the subject
      // a populated interior (or a scene with setRadius) clears only round the cast's marks and the corridor, so its seated,
      // queueing and booth people stay in the frame behind the scene (oversight P1); streets clear 12 m round the anchor
      if (this.host.cutsceneSet) {
        const a = this.scene?.anchor ?? { x: pose.look[0], z: pose.look[2] }, r = this.scene?.setRadius;
        const byMarks = r !== undefined || !!this.scene?.interior;
        const marks = byMarks && this.tl ? this.tl.actorIds.map((id) => this.tl!.actor(id, this.t)).filter((m): m is NonNullable<typeof m> => !!m).map((m) => ({ x: m.x, z: m.z })) : undefined;
        // the last shot lands in the lens of play: the street behind the lead is cleared for it on the same cut (a crowd at the light stood between him and the player's first look)
        const landing = shot.camera?.toGameplay && si === this.tl!.shots.length - 1 ? this.firstLook(tl) : undefined;
        this.host.cutsceneSet({ ...(landing ? { landing } : {}), center: { x: a.x, z: a.z }, radius: 12, corridor: [[cam.position.x, cam.position.y, cam.position.z], pose.look], ...(byMarks ? { crowd: 'marks' as const, marks, markRadius: r ?? 3.5 } : {}) });
      }
      cam.up.set(0, 1, 0); cam.lookAt(pose.look[0], pose.look[1], pose.look[2]);
      if (pose.roll) cam.rotateZ((pose.roll * Math.PI) / 180);
      cam.fov = pose.fov; cam.updateProjectionMatrix();
    }
    // the film within the film: the 1949 picture's grain and gate weave from the post pipeline, the rest in the overlay
    const film: ShotFilm = { ...(shot.screen ? { grain: 1.3, weave: 1, vignette: 1.5 } : {}), ...(shot.film && !Array.isArray(shot.film) ? shot.film : {}) };
    if (this.fx.classList.contains('film49') !== !!shot.screen) this.fx.classList.toggle('film49', !!shot.screen);
    if (shot.projector !== undefined && this.scene?.interior && this.projector !== shot.projector) { this.projector = shot.projector; this.host.interiorScreen?.(this.scene.interior)?.setPlaying(shot.projector); }
    if (shot.houseLights !== undefined && this.scene?.interior && this.house !== shot.houseLights) { this.house = shot.houseLights; this.host.interiorScreen?.(this.scene.interior)?.setHouseLights?.(shot.houseLights); }
    // black and white on the game canvas itself (the overlay's backdrop-filter isn't composited over WebGPU everywhere)
    if (this.fx.classList.contains('film49') !== this.mono) this.setMono(!!shot.screen);
    if (this.setProps && this.propShot !== shot.id) { this.propShot = shot.id; showPropsFor(this.setProps, shot.id); }
    if (this.setProps) followProps(this.setProps, (a, k) => this.host.actors?.joint?.(a, k));
    if (shot.screen) this.fx.classList.toggle('no-flash', !!settings.get('reduceFlashing'));
    // scene defaults (the layout's scene film), the shot's own film over them
    const sf = (this.scene as { film?: ShotFilm } | null)?.film ?? {};
    // HDR direction (user, 2026-12-17): no period grading by default. The picture is the engine's HDR frame with its own
    // grain, vignette and halation (multiplier 1) and no tint/contrast grade; a shot keeps only what a camera does:
    // exposure, bloom, focus. The film within the film (shot.screen) keeps its 1949 look; ?cinegrade=1 restores the
    // authored grades for A/B
    const period = !!shot.screen || PERIOD_GRADE;
    // a close's own exposure: a stop's fraction for a dark face, more where there is no spare light (Low), and for a choice,
    // whose list lies on a dark scrim. Once per shot, a frame in, when the cast stand on their marks
    const now = this.setup(shot, si), cut = this.evShot !== now.id;
    if (cut) {
      const k = now.kind as ReturnType<typeof kindOf>, close = FACE && !shot.screen && !film.face?.off && !!this.host.actors?.joint && (!!film.face || (!!k && ['close', 'mcu', 'choice', 'ots', 'medium'].includes(k)));
      const who = close ? this.facesInShot(tl, k, film) : [];
      if (!close || who.length || shot.waitFor === 'choice') { this.evShot = now.id; this.shotEV = (who.length ? faceEV(Math.min(...who.map((f) => f.skin)), this.lit) : 0) + (FACE && shot.waitFor === 'choice' ? 0.7 : 0); } else this.shotEV = 0;
    }
    this.host.post?.set({ cut, dofFocusM: pose.focusM, fStop: pose.fStop, focalMm: pose.lensMm, weave: film.weave ?? sf.weave, letterbox: film.letterbox ?? sf.letterbox,
      exposureEV: (film.exposureEV ?? sf.exposureEV ?? 0) + this.shotEV, bloom: film.bloom ?? sf.bloom ?? 1, flare: film.flare ?? sf.flare,
      grain: period ? film.grain ?? sf.grain : 1, halation: period ? film.halation ?? sf.halation : 1, vignette: period ? film.vignette ?? sf.vignette : 1, grade: period ? film.grade ?? sf.grade : 'auto' });
    if (this.fx.classList.contains('period') !== period) this.fx.classList.toggle('period', period);
    // gate weave: sub-pixel frame shift, a touch of vertical float like a projector gate
    if (cam && !this.host.post) {
      const w = (film.weave ?? 0.4) * (settings.get('reduceMotion') ? 0 : 1);
      const W = innerWidth, H = innerHeight, k = this.t * 24;
      const dx = (Math.sin(k * 0.71) * 0.6 + Math.sin(k * 2.3) * 0.25) * w * 0.7, dy = (Math.sin(k * 0.53 + 1.3) * 0.7 + Math.sin(k * 1.9) * 0.3) * w;
      if (w > 0.01) cam.setViewOffset(W, H, dx, dy, W, H); else cam.clearViewOffset();
    }
    // actors
    for (const [id, g] of this.bodies) {
      const a = tl.actor(id, this.t); g.visible = !!a; if (!a) continue;
      const bob = a.anim === 'walk' ? Math.abs(Math.sin(this.t * 6.2)) * 0.035 : 0;
      g.position.set(a.x, groundY(a.x, a.z) + bob, a.z); g.rotation.y = a.heading;
    }
    const A = this.host.actors;
    if (A) for (const id of tl.actorIds) {
      // performance tracks go through perform(); actors with only root keys keep the host's own locomotion
      if (A.perform && tl.perf.has(id)) { const f = tl.actorFrame(id, this.t, this.perfWorld()); if (f) A.perform(id, f); continue; }
      const a = tl.actor(id, this.t); if (a) A.pose(id, { x: a.x, z: a.z, heading: a.heading, ...(a.y !== undefined ? { y: a.y } : {}) }, a.anim);
    }
    // stand-ins show the look-at (the head turns) so blocking reads in the tool before bodies exist
    for (const [id, g] of this.bodies) {
      const headG = g.userData.head as THREE.Object3D | undefined; if (!headG || !g.visible) continue;
      const f = tl.perf.has(id) ? tl.actorFrame(id, this.t, this.perfWorld()) : null;
      let yaw = 0;
      if (f?.look.at) { const dx = f.look.at[0] - g.position.x, dz = f.look.at[2] - g.position.z; yaw = Math.atan2(-dx, -dz) - g.rotation.y; while (yaw > Math.PI) yaw -= 2 * Math.PI; while (yaw < -Math.PI) yaw += 2 * Math.PI; yaw = Math.max(-1.3, Math.min(1.3, yaw)) * f.look.weight; }
      headG.rotation.y = yaw;
      const mouth = g.userData.mouth as THREE.Object3D | undefined;
      if (mouth) { const open = f ? Object.entries(f.visemes).reduce((m, [v, w]) => m + w * (/^(aa|O|E|U|I)$/.test(v) ? 1 : 0.35), 0) : 0; mouth.scale.y = 0.2 + open * 1.6; }
    }
    // film layer
    const local = this.t - tl.shotStart[si];
    const lbTarget = settings.get('cutsceneLetterbox') && film.letterbox !== 0 ? 1 : 0;
    this.bars += (lbTarget - this.bars) * Math.min(1, dt * 2.2);
    if (!dt) this.bars = lbTarget;
    const barH = Math.max(0, (innerHeight - innerWidth / 2.39) / 2) * this.bars;
    this.fx.style.setProperty('--bar', `${barH.toFixed(1)}px`);
    (this.fx.querySelector('.cine-skiphint') as HTMLElement).style.opacity = settings.get('cutsceneLetterbox') ? Math.max(0, this.bars * 4 - 3).toFixed(2) : ''; // it stands in the bar and goes with it, not off the edge of the picture
    this.fx.style.setProperty('--grain', String(((film.grain ?? 0.7) * settings.get('filmGrain') * 0.13).toFixed(3)));
    const fadeIn = film.fadeIn ?? 0, fadeOut = film.fadeOut ?? 0;
    const fade = fadeIn && local < fadeIn ? 1 - local / fadeIn : fadeOut && shot.durationSec - local < fadeOut ? 1 - (shot.durationSec - local) / fadeOut : 0;
    const warm = this.warmUntil ? 1 : this.warmFadeT >= 0 ? Math.max(0, 1 - (performance.now() - this.warmFadeT) / 600) : 0;
    if (!this.warmUntil && warm === 0) this.warmFadeT = -1;
    (this.fx.querySelector('.cine-fade') as HTMLElement).style.opacity = Math.max(fade, warm).toFixed(3);
    for (const c of this.cardEls) if (c.classList.contains('show') && this.t >= (this.cardEnd.get(c) ?? Infinity)) { c.classList.remove('show'); setTimeout(() => c.remove(), 1200); }
    // subtitles
    // a line carried over a cut stops at a cut into the film within the film (it's the house talking, not the picture)
    const line0 = tl.lineAt(this.t), cur = tl.shots[tl.shotIndexAt(this.t)];
    const line = line0 && cur?.screen && line0.shot !== cur.id ? null : line0;
    // speak each line once as play crosses its start (a seek lands mid-line silently)
    // speak every line whose start play crossed this frame (two can overlap: a whisper over the film); a seek speaks none
    if (!this.paused && dt > 0) for (const l of tl.lines) if ((l.clip ?? l.t0) > this.voicedT && (l.clip ?? l.t0) <= this.t && l.speakerId) this.host.voiceLine?.(l.speakerId, l.text, l.emotion);
    this.voicedT = this.t;
    // a line over 84 chars is pre-broken into two cards (narrative, 2026-12-02): lines 1-2 then 3-4, timed by character share
    const pre = line ? this.scene?.subtitles?.[line.ref] : undefined;
    const card = line && pre ? subtitleCard(pre, (this.t - line.t0) / Math.max(0.01, line.t1 - line.t0)) : null;
    const key = line ? `${line.t0}|${card?.index ?? 0}` : '';
    if (key !== this.lastLine) {
      this.lastLine = key;
      const sub = this.fx.querySelector('.cine-sub') as HTMLElement;
      const on = settings.get('subtitles') && settings.get('subtitleMode') !== 'off';
      if (line && on) {
        // the speaker's own colour (src/ui/speakerColour.ts), "Name:" before the line, as in play
        const col = speakerColour(line.speakerId ?? line.speaker);
        const who = settings.get('subtitleSpeakerNames') && line.speaker ? `<span class="who"${settings.get('subtitleSpeakerColours') ? ` style="color:${col}"` : ''}>${esc(line.speaker)}:</span> ` : '';
        // narrative's pre-broken lines (cutscene.subtitles, ≤42 chars, natural breaks) win over the browser's wrapping
        sub.innerHTML = `${who}${card ? card.lines.map(esc).join('<br>') : esc(line.text)}`; sub.dataset.bg = settings.get('subtitleBackground'); sub.style.opacity = '1';
      } else sub.style.opacity = '0';
    }
  }

  /**
   * Cards (DESIGN_A): `title` with the game's name shows the constructed wordmark; `mission` is the band grammar of the
   * mission-end card (amber label, the title in Franklin, the date/place as a caps line); `lower` is a place/time stamp
   * with an amber tick; `chapter` is centred. All enter on a mask wipe.
   */
  private card(text: string, style: string, seconds: number, extra?: CardExtra) {
    const c = document.createElement('div'); c.className = `cine-card ${style}`;
    if (style === 'title' && /^Tenderloin\s*['’]74$/.test(text.trim())) {
      c.classList.add('wm'); c.innerHTML = `<img class="wordmark" src="${import.meta.env.BASE_URL}ui/wordmark.svg" alt="${esc(text)}">`;
    } else if (style === 'mission' || style === 'title') {
      c.innerHTML = `${extra?.label ? `<span class="lbl">${esc(extra.label)}</span>` : ''}<div class="w">${esc(text)}</div>${extra?.sub ? `<div class="sub">${esc(extra.sub)}</div>` : ''}`;
    } else c.innerHTML = `<span>${esc(text)}</span>`;
    this.fx.querySelector('.cine-cards')!.appendChild(c); this.cardEls.push(c);
    requestAnimationFrame(() => c.classList.add('show')); this.cardEnd.set(c, this.t + seconds); // by the scene's clock: a pause or a slow machine must not eat the title
  }

  stop(skipped: boolean) {
    if (!this.playing) return;
    this.playing = false; this.rehearsal = null; this.shown();
    const tl = this.tl!, last = tl.shots[tl.shots.length - 1];
    // Skipping fires the cues the player would have seen (state must end up the same either way).
    if (skipped) for (const e of tl.eventsBetween(this.t, tl.duration + 1)) if (e.kind === 'cue') this.commit(e.cue, e.data);
    if (this.cam) {
      this.cam.clearViewOffset(); this.cam.fov = this.restoreFov; this.cam.updateProjectionMatrix();
      // landed on the gameplay pose already -> hand back with no blend; otherwise a short blend (never a black frame)
      // a scene skipped from afar (the crane over the park) cuts: 0.9 s through a hundred meters of houses is no way back
      const at = this.cam.position, landing = skipped ? this.firstLook(tl) : undefined, far = !!landing && Math.hypot(at.x - landing[0][0], at.y - 1.7, at.z - landing[0][2]) > 12;
      if (landing) { this.host.cutsceneSet?.(null); this.host.cutsceneSet?.({ landing, center: { x: landing[1][0], z: landing[1][2] }, radius: 0, corridor: landing }); } // whoever stood there steps aside for a skip too
      this.host.camera!.release(!far && !(last.camera?.toGameplay && this.apart) && (skipped || !last.camera?.toGameplay) ? 0.9 : 0);
      this.cam = null;
    }
    this.setMono(false); this.faceShot = ''; this.evShot = ''; this.shotEV = 0; this.apartShot = '';
    if (this.projector === false && this.scene?.interior) this.host.interiorScreen?.(this.scene.interior)?.setPlaying(true);
    this.projector = undefined;
    if (this.house && this.scene?.interior) this.host.interiorScreen?.(this.scene.interior)?.setHouseLights?.(false);
    this.house = undefined;
    if (this.scene?.interior) void this.host.cutsceneInterior?.(null);
    this.host.cutsceneSet?.(null); this.host.cutsceneGround?.(null);
    this.host.cutsceneFlags?.(null);
    this.host.cutsceneCast?.(null);
    this.host.post?.reset?.();
    this.host.clearCutsceneProps?.();
    if (this.setProps) { this.host.scene?.remove(this.setProps); this.setProps = null; } this.propShot = '';
    this.host.scene?.remove(this.actors);
    this.handOffCast(tl);
    this.host.actors?.release?.();
    this.host.playerVisible?.(true);
    this.host.freezePlayer?.(false);
    for (const c of this.cardEls) c.remove(); this.cardEls = [];
    this.fx.style.display = 'none'; this.fx.classList.remove('paused', 'skipping');
    this.opts.onEnd?.(skipped);
  }
}

/** Ground height for actor feet: the engine's terrain if loaded (shared API), else 0. */
let heightFn: ((x: number, z: number) => number) | null = null;
import('../shared/terrain').then((m) => { heightFn = (x, z) => m.heightAt(x, z) + m.CURB_HEIGHT; }).catch(() => {});
function groundY(x: number, z: number) { return heightFn ? heightFn(x, z) : 0; }

