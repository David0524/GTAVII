/**
 * Exteriors material table (pure data): which CC0 set each kit material key samples, its tile, and runtime knobs.
 * Texture bases are the encoder outputs (tools/exteriors/materials.ts, engine's KTX2 tiers). `set: null` = untextured.
 */
import type { MatKey } from './kit';

export interface ExtMat {
  set: string | null; tile: number;
  /** linear multiply on albedo (after the set's encode tint) */
  tint?: [number, number, number];
  color?: [number, number, number];
  roughness?: number; roughMul?: number; metalness?: number;
  normalScale?: number; doubleSide?: boolean;
  /** night: vertex colour is a lit flag → warm emissive × street-lights wave */
  litEmissive?: [number, number, number];
}
export const EXT_MATS: Record<MatKey, ExtMat> = {
  brick: { set: 'textures/exteriors/brick_red_pressed', tile: 1.4, tint: [1.0, 0.9, 0.86], normalScale: 1.2 },
  brick_soot: { set: 'textures/exteriors/brick_sooty', tile: 1.0, tint: [0.6, 0.55, 0.52] },
  stone: { set: 'textures/exteriors/stone_trim', tile: 1.2, tint: [0.85, 0.78, 0.74], roughMul: 1.05 },
  terracotta: { set: 'textures/exteriors/terracotta_unglazed', tile: 0.9, tint: [0.75, 0.62, 0.55], roughness: 0.8 },
  slate: { set: 'textures/exteriors/slate_roof', tile: 3.0, tint: [0.55, 0.56, 0.6] },
  iron: { set: 'textures/exteriors/iron_black', tile: 1.0, tint: [0.35, 0.33, 0.32], roughMul: 0.9, doubleSide: true },
  roof: { set: 'textures/materials/tar_roof', tile: 3.0, tint: [0.7, 0.7, 0.7] },
  shopfront: { set: 'textures/materials/cast_iron_painted', tile: 1.5, tint: [0.16, 0.22, 0.18] },
  sash: { set: null, tile: 1, color: [0.11, 0.1, 0.085], roughness: 0.55, doubleSide: true },
  glass: { set: null, tile: 1, color: [0.012, 0.013, 0.014], roughness: 0.06, metalness: 0.0, litEmissive: [0.55, 0.38, 0.2], doubleSide: true },
  shopglass: { set: null, tile: 1, color: [0.015, 0.015, 0.016], roughness: 0.05, metalness: 0.0, litEmissive: [0.5, 0.42, 0.3] },
};
