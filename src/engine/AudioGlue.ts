/**
 * Game-loop wiring step 7 (docs/HANDOFF_WIRING.md; audio requests 1 and 3): one AudioSystem for the game.
 *  - load(streets) once; update(dt, listener) every frame from the camera (velocity for Doppler);
 *  - world feeds: setClock(minutes, date), setWeather; the sim for traffic and crowd sound;
 *  - settings: the UI's volume keys onto the buses (squared taper is inside audio);
 *  - while a menu holds the game its sound stands still, and the city goes on softly (audio/ui/menu.ts).
 * The context unlocks itself on the first user gesture (iOS); the title's first tap is that gesture.
 */
import * as THREE from 'three/webgpu';
import { AudioSystem, type QualityName } from '../audio';
import { settings } from '../settings/Settings';
import type { Simulation } from '../sim';
import { storm } from '../world/storm';
import { weather } from '../world/weather';
import { STEAM_VENTS, steamAmount } from '../world/steamVents';
import { blockShowing, loadRoadNoise } from '../world/streets/surface';
import { coversNear } from '../world/streets/covers';
import { earsAt } from './audioHooks';
import { marketOpen } from '../world/streets/flowerKit';
import type { DoorSound } from '../interiors/runtime/Interiors';

export interface AudioGlue {
  audio: AudioSystem;
  update(dt: number, camera: THREE.Camera, world: { minutes: number; date: string; weather: 'clear' | 'overcast' | 'rain' }, held: boolean, /** whom one plays */ who?: { x: number; z: number } | null): void;
  /** interior the listener is in (interiors' inside().kind), or null outdoors; call on change */
  /** audio 18: the hero interior id gives each hero its own room tone */
  interior(kind: string | null, roomVolume?: number, id?: string): void;
  /** characters' footstep event (player body) */
  footstep(e: { position: THREE.Vector3; surface: string; speed: number }): void;
  /** audio 28: what is over the player's head in the rain (coverOf) */
  cover(c: { amount: number; kind: 'canvas' | 'solid' }): void;
  /** a cutscene has the screen: passers-by keep their remarks to themselves (theirs were subtitled over the scene's own lines) */
  scene(on: boolean): void;
  /** audio 31: a door that moved (Interiors.onDoor) */
  door(e: DoorSound): void;
}

export function createAudio(o: { quality: QualityName; streets: unknown; sim: Simulation | null; /** the gust that moves the papers and flags at the player (Windblown.gust) */ gust?: () => number }): AudioGlue {
  const audio = new AudioSystem({ quality: o.quality });
  // A desk or a television gets the whole range; the squeezed sound is for a phone's speaker.
  void audio.whenReady().then(() => { if (!matchMedia('(pointer: coarse)').matches) audio.setLoudnessProfile('desktop'); });
  audio.followWeather(weather);
  let loaded = false;
  audio.whenReady().then(() => audio.load({ streets: o.streets })).then(() => { loaded = true; if (o.sim) audio.bindSim(o.sim as never); applyVolumes();
      // M9: the man she follows down Eighth is heard by his shoes (sim's mission agent on foot, role 'tail')
      if (o.sim) { const A = o.sim as unknown as { agents?: { list: { spec: { role: string }; p: unknown; view: { agentId: number; x: number; z: number; speed: number } }[] } }; audio.followSteps(() => { const a = A.agents?.list.find((q) => q.spec.role === 'tail' && q.p); return a ? { id: a.view.agentId, x: a.view.x, z: a.view.z, speed: a.view.speed } : null; }); }
      audio.followStorm(storm); audio.setSteamVents(STEAM_VENTS, steamAmount); if (o.gust) audio.followWind(o.gust);
      // audio 32 and 34: what the tyres roll on, the covers one sees, W 28th Street's flower market
      audio.setManholes(coversNear); void loadRoadNoise(`${import.meta.env.BASE_URL}data/roadnoise.bin`).then(() => audio.setRoadBlocks(blockShowing)).catch((e) => console.warn('road surface', e));
      audio.setMarket({ rows: [[-592, -438.2, -345, -438.2], [-592, -421.9, -345, -421.9]], open: marketOpen }); }) // audio 29 and weather 2030c136: the strikes, plumes and gusts one sees
    .catch((e) => console.warn('audio', e));
  const applyVolumes = () => {
    const s = settings;
    audio.setBusVolume('master', s.get('volMaster'));
    audio.setBusVolume('sfx', s.get('volEffects'));
    audio.setBusVolume('ambience', s.get('volEffects'));
    audio.setBusVolume('dialogue', s.get('volDialogue'));
    audio.setBusVolume('radio', s.get('volRadio'));
    audio.setBusVolume('ui', s.get('volUi'));
  };
  void audio.whenReady().then(applyVolumes); // the card is heard before anything has loaded, at the player's own volume
  settings.subscribe((_s, k) => { if (typeof k === 'string' && k.startsWith('vol')) applyVolumes(); });

  const prev = new THREE.Vector3(), ear = new THREE.Vector3(), fwd = new THREE.Vector3(), up = new THREE.Vector3();
  let first = true, suspended = false, clockT = 0;
  storm.listeners.add((s) => { if (loaded && !suspended) audio.thunder(s.distance); }); // the flash that is seen is the thunder that is heard, distance / 343 s later
  return {
    audio,
    update(dt, camera, w, held, who) {
      if (!loaded) return;
      if (held !== suspended) { suspended = held; audio.holdForMenu(held); }
      if (held) return;
      if ((clockT -= dt) <= 0) { clockT = 1; if (audio.debug.ambience) audio.debug.ambience.autoThunder = false; audio.setClock(w.minutes, w.date); audio.setWeather(w.weather, weather.intensity); }
      const [ex, ez] = earsAt(camera.position, who), p = ear.set(ex, camera.position.y, ez);
      camera.getWorldDirection(fwd); up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      const v = first || dt <= 0 ? [0, 0, 0] : [(p.x - prev.x) / dt, (p.y - prev.y) / dt, (p.z - prev.z) / dt];
      // a teleport or camera cut is not a 1000 m/s fly-by
      if (Math.hypot(v[0], v[1], v[2]) > 60) { v[0] = v[1] = v[2] = 0; }
      prev.copy(p); first = false;
      audio.update(dt, { position: [p.x, p.y, p.z], forward: [fwd.x, fwd.y, fwd.z], up: [up.x, up.y, up.z], velocity: v as [number, number, number] });
    },
    interior(kind, roomVolume, id) { if (loaded) audio.setInterior(kind, { ...(roomVolume ? { roomVolume } : {}), ...(id ? { id } : {}) } as never); },
    footstep(e) { if (loaded) audio.footstep({ position: [e.position.x, e.position.y, e.position.z], surface: e.surface, run: e.speed > 3, who: 'player' }); },
    scene(on) { const d = audio.dialogue?.system; if (d) d.ambientBarks = !on; },
    cover(c) { if (loaded) audio.setCover(c.amount, c.kind); },
    // interiors tell of a closing door as it starts to swing; the sound is the leaf meeting its frame (2.4 a second)
    door(e) { if (!loaded) return; const shut = () => audio.door(e.action, [e.at.x, e.at.y, e.at.z], { material: e.material, old: e.old, bell: e.bell }); if (e.action === 'close') audio.after(0.4, shut); else shut(); },
  };
}
