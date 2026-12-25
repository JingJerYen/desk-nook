// What every signature trick has in common, and the helpers it is handed. Tricks direct; they own no buttons.
import type * as THREE from 'three';
import type { Sfx } from '../audio/names';
import type { Feat } from '../core/stickers';
import type { Pet } from '../pets/pet';
import type { Stage } from '../world/stage';
export interface Cast {
  stage: Stage; pet: Pet;
  /** Where the player's eye is and where a held thing floats, both in stage units. Updated every frame. */
  eye: THREE.Vector3; hand: THREE.Vector3;
  sound(name: Sfx | 'voice', high?: number): void;
  /** One line above the buttons. */
  hint(text: string): void;
  toast(text: string): void;
  /** Stage-space point to screen pixels. */
  screen(p: THREE.Vector3): { x: number; y: number } | null;
  /** The line of sight under a finger, in stage units. */
  ray(x: number, y: number): THREE.Ray;
  /** Where a finger points on the desk top; null above the horizon. */
  desk(x: number, y: number): { x: number; z: number } | null;
  /** A ring that says "touch here"; null takes it away. */
  target(p: { x: number; y: number } | null): void;
  /** The player did it: sticker and diary. May be called again with a better number. */
  won(score: number): void;
  /** Something on the way there that has a sticker of its own. */
  feat(f: Feat): void;
  /** Fade out what would be in the way: only the helper panel, or the buttons too. */
  clear(what: 'panel' | 'all' | null): void;
  buzz(ms: number): void;
  /** Warm light over everything, from a lamp on the desk; null puts it out. `k` runs from 0 to 1. */
  glow(at: { x: number; z: number } | null, k: number): void;
}
export interface Trick {
  step(dt: number): void;
  animate?(dt: number, alpha: number): void;
  /** Finger on the screen. Returning true from `down` claims the whole gesture. */
  down?(x: number, y: number): boolean; move?(x: number, y: number): void; up?(x: number, y: number): void;
  /** The ball was flicked, or only tapped. Only the dog cares. */
  toss?(side: number, power: number, tap: boolean): void;
  /** The trick's own button. */
  press?(): void;
  /** What a photo taken right now shows, to go after the pet's name. */
  say?(): string;
  /** How far the view should look below the desk top (camera-free play only). */
  low?: number;
  dispose(): void;
}
/** Direction from a point on the desk to the player, as a unit vector. */
export function towards(c: Cast, x = 0, z = 0): { x: number; z: number } { const dx = c.eye.x - x, dz = c.eye.z - z, d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d }; }
export const between = (a: number, b: number): number => a + Math.random() * (b - a);
