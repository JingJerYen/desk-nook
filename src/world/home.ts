// The nook in 3D: the room, the rug and whatever you have put on the floor. Follows the clock, keeps the lamp burning, and says what a finger points at.
import * as THREE from 'three';
import { SPOTS, type FurnitureId, type SpotId } from '../core/furniture';
import { onePhoto } from '../core/photos';
import { isNight, type RoomPlan } from '../core/room';
import { T } from '../tuning';
import { furniture, reach, type Furniture } from './furniture';
import { nookSet } from './props';
import { FLOOR, glowPatch, room, WALL } from './room';
import { discard } from './toys';
import type { View } from './view';
/** Where a piece stands and which way it looks. */
export interface Ground { x: number; z: number; turn: number }
const PLACE: Record<SpotId, Ground> = { left: { x: -0.98, z: -0.72, turn: 0.3 }, right: { x: 1, z: -0.8, turn: -0.3 }, front: { x: 0.97, z: 0.43, turn: -0.35 } };
/** The swing is wide, so it keeps closer to the wall and off the rug. */
const SWING: Partial<Record<SpotId, Ground>> = { left: { x: -1.12, z: -0.8, turn: 0.12 }, right: { x: 1.12, z: -0.8, turn: -0.12 } };
export const groundOf = (id: FurnitureId, spot: SpotId): Ground => (id === 'swing' && SWING[spot]) || PLACE[spot];
interface Stood { piece: Furniture; ground: Ground; y: number; v: number; shown: number; box: THREE.Box3 }

export class Home {
  readonly group = new THREE.Group(); readonly rug = nookSet(); private room = room(); private stood = new Map<SpotId, Stood>();
  private night = isNight() ? 1 : 0; private glow = 0; private drawn = ''; private wall = glowPatch(1.5, '#ff9a4c'); private floor = glowPatch(1.5, '#ff8a3c'); private photo: number | null = null; private wool: number = T.HOME_LAYERS; private finger = new THREE.Raycaster();
  /** A piece that would stand in the way right now shrinks out of sight. */
  aside: SpotId | null = null;
  /** A piece has just landed on the floor. */
  onLand: (spot: SpotId) => void = () => {};
  constructor(private view: View, private plan: RoomPlan) { this.floor.rotation.x = -Math.PI / 2; this.group.add(this.room.group, this.rug, this.wall, this.floor); }
  get dark(): boolean { return isNight(); }
  piece(spot: SpotId): Furniture | null { return this.stood.get(spot)?.piece ?? null; }

  /** Makes the room match the plan. New pieces drop in, unless the room is only being opened. */
  refresh(drop = true): void {
    for (const spot of SPOTS) {
      const id = this.plan.at(spot), had = this.stood.get(spot); if (had?.piece.id === (id ?? undefined)) continue; if (had) { discard(had.piece.group); this.stood.delete(spot); } if (!id) continue;
      const piece = furniture(id), ground = groundOf(id, spot), g = piece.group; piece.layers(this.wool); g.position.set(ground.x, FLOOR, ground.z); g.rotation.y = ground.turn; this.group.add(g); const box = reach(g); this.stood.set(spot, { piece, ground, y: drop ? T.DROP_FROM : 0, v: 0, shown: 1, box });
    }
    this.drawn = ''; const id = this.plan.hung; if (id !== this.photo) { this.photo = id; if (!id) this.room.hang(null); else void this.fetch(id); }
  }
  private async fetch(id: number): Promise<void> {
    const shot = await onePhoto(id).catch(() => undefined); if (this.photo !== id) return; if (shot === null) { this.plan.hang(null); return; } if (!shot?.small) { this.photo = null; this.room.hang(null); return; } // null: it is no longer in the album
    const t = new THREE.Texture(await createImageBitmap(shot.small, { imageOrientation: 'flipY' })); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; if (this.photo === id) this.room.hang(t);
  }
  /** Fewer layers of wool when the phone is struggling. */
  layers(n: number): void { this.wool = Math.max(3, Math.round((T.HOME_LAYERS * n) / T.FUR_LAYERS_MAX)); for (const s of this.stood.values()) s.piece.layers(this.wool); }
  show(on: boolean): void { this.group.visible = on; this.drawn = ''; if (!on) this.view.mood(0, null); }

  /** What a finger points at, and how far away it is. What it really touches comes first, then whatever is close enough, because ropes and poles are thin. */
  hit(ray: THREE.Ray): { what: SpotId | 'photo'; far: number } | null {
    const things: [SpotId | 'photo', THREE.Object3D, THREE.Box3][] = [...this.stood].filter(([, s]) => s.shown > 0.5).map(([k, s]) => [k, s.piece.group, s.box]); if (this.room.photo.visible) things.push(['photo', this.room.photo, reach(this.room.photo).expandByScalar(0.03)]);
    const nearest = (far: (o: THREE.Object3D, box: THREE.Box3) => number | undefined) => things.flatMap(([what, o, box]) => { const d = far(o, box); return d === undefined ? [] : [{ what, far: d }]; }).sort((a, b) => a.far - b.far)[0] ?? null; this.finger.set(ray.origin, ray.direction);
    return nearest((o) => { const skins: THREE.Object3D[] = []; o.traverse((c) => { if (c instanceof THREE.Mesh && !(c.geometry instanceof THREE.InstancedBufferGeometry)) skins.push(c); }); return this.finger.intersectObjects(skins, false)[0]?.distance; })
      ?? nearest((o, box) => { const r = ray.clone().applyMatrix4(o.matrixWorld.clone().invert()); return r.intersectBox(box, new THREE.Vector3())?.distanceTo(r.origin); });
  }
  /** The middle of a place on the floor, for the rings. */
  static spot(spot: SpotId, out: THREE.Vector3): THREE.Vector3 { return out.set(PLACE[spot].x, FLOOR, PLACE[spot].z); }

  animate(dt: number, turned: number): void {
    if (!this.group.visible) return; this.rug.rotation.y = turned; const toward = (v: number, to: number, time: number) => v + Math.min(Math.abs(to - v), dt / time) * Math.sign(to - v); this.night = toward(this.night, isNight() ? 1 : 0, T.DUSK_TIME);
    const spot = this.plan.where('lamp'), lamp = spot && this.stood.get(spot); this.glow = toward(this.glow, lamp && this.plan.lit ? 1 : 0, T.LAMP_TIME);
    for (const [k, s] of this.stood) {
      const g = s.piece.group; if (s.y > 0 || s.v) { s.v -= T.DROP_GRAVITY * dt; s.y += s.v * dt; if (s.y <= 0) { s.y = 0; if (s.v < -1.2) { this.onLand(k); s.v *= -T.DROP_BOUNCE; } else s.v = 0; } g.position.y = FLOOR + s.y; }
      s.shown += ((k === this.aside ? 0 : 1) - s.shown) * (1 - Math.exp(-9 * dt)); g.visible = s.shown > 0.02; g.scale.setScalar(s.shown > 0.995 ? 1 : s.shown);
    }
    const now = `${this.night.toFixed(3)} ${this.glow.toFixed(3)} ${spot}`; if (now === this.drawn) return; this.drawn = now; this.room.hour(this.night); lamp?.piece.glow(this.glow);
    const k = this.glow * (0.3 + 0.7 * this.night), g = lamp?.ground; this.wall.visible = this.floor.visible = !!g && k > 0; if (g) { this.wall.position.set(g.x, 0.75, WALL + 0.05); this.floor.position.set(g.x, FLOOR + 0.006, g.z + 0.1); } this.wall.material.opacity = 0.55 * k * (g && g.z > 0 ? 0.5 : 1); this.floor.material.opacity = 0.5 * k;
    this.view.mood(this.night, g ? { x: g.x, y: 0.35, z: g.z, k: this.glow } : null);
  }
}
