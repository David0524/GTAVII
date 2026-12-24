/** Shared state handed to every audio subsystem (one object, no globals). */
import type { AudioQuality, BusId, Category, Vec3 } from './config';
import type { VoiceManager, Voice } from './core/voices';
import type { AssetBank } from './assets/bank';
import type { Noise } from './synth/live';
import type { AcousticGeometry } from './acoustics/geometry';
import type { CityMap } from './world/cityMap';
import type { CanyonAnalyzer } from './acoustics/canyon';
import type { Rng } from './worklets/dsp';

export type Weather = 'clear' | 'overcast' | 'rain';
export type Power = 'on' | 'dim' | 'off';

export interface OneShotOpts { bus?: Exclude<BusId, 'master'>; category?: Category; gain?: number; rate?: number; priority?: number; at?: Vec3 | (() => Vec3); vel?: () => Vec3; wet?: number; doppler?: boolean; /** Start delay in seconds (sample-accurate). */ delay?: number; /** Override occlusion (image-source echoes sit behind the wall they model). */ occlude?: boolean; /** In the listener's room (room tone): not muffled as outside. */ room?: boolean; /** With the listener (their own car): not muffled as outside. */ own?: boolean; /** This variant of the family (echoes of one take). */ variant?: number; /** Low-pass the take (Hz): distance, echoes off far facades. */ lp?: number }

export interface Env {
  ctx: BaseAudioContext;
  vm: VoiceManager;
  bank: AssetBank;
  noise: Noise;
  geo: AcousticGeometry;
  map: CityMap;
  canyon: CanyonAnalyzer;
  q: AudioQuality;
  rng: Rng;
  clock: { minutes: number; date: string; hour: number; weekday: number };
  weather: { kind: Weather; rain: number; wet: number };
  power(x: number, z: number): Power;
  interior: string | null;
  /** Ambient-traffic level 0..1 at the listener from the sim (or the clock fallback). */
  traffic: { near: number; avenue: number; heavy: number; speed: number; fromSim: boolean };
  peds: { near: number; fromSim: boolean };
  emit(type: string, e: unknown): void;
  oneShot(family: string, o?: OneShotOpts): Voice | null;
  /** Make a bank group resident (async). */
  loadGroup(group: string): Promise<void>;
  /** Gate for anything that schedules: false while the context is suspended or the game is paused. */
  live: boolean;
  /** CC0 field-recording layer on (blended with the synthesis; off = synthesis only, the A/B). */
  recordings: boolean;
  /** The player is holding an open umbrella (rain on its canopy, heard from under it). */
  umbrella: boolean;
  /** The furnished room's content id ('interior.corwin_lobby'), when the player is in one. */
  interiorId?: string | null;
  /** 0..1 how far the listener is under an outdoor cover (eased), and what the rain lands on over their head. */
  cover: number; coverKind: 'canvas' | 'solid';
  /** The listener is under Grand Central's whispering arches (dialogue from the far corner carries). */
  whisperingArch?: () => boolean;
  /** 0..1 how much the listener is in a park (set by the ambience mix). */
  parkWeight?: number;
}
