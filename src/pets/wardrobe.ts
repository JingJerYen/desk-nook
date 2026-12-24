// What one pet has on right now: its own collar or yuzu, and the felt pieces that take their place.
import * as THREE from 'three';
import type { Outfit } from '../core/basket';
import type { PieceId, Slot } from '../core/pieces';
import { dress } from './accessories';
import type { Fit } from './fit';
import type { BoneRig } from './rig';
import type { Species } from './species';
import { makePiece, type Wearable } from './wearables';
export class Wardrobe {
  /** What it carries in its arms, if anything, so a trick can put it aside. */
  readonly held: THREE.Object3D | null; private own: Partial<Record<Slot, THREE.Object3D[]>>; private on = new Map<Slot, { id: PieceId; w: Wearable }>(); private t = 0;
  constructor(species: Species, private rig: BoneRig, private fit: Fit) { const d = dress(species, rig); this.held = d.held; this.own = d.own; }
  wear(o: Outfit): void {
    for (const slot of ['head', 'face', 'neck', 'back'] as const) {
      const id = o[slot], had = this.on.get(slot); if (had?.id === id) continue; if (had) { had.w.group.removeFromParent(); strip(had.w.group); this.on.delete(slot); }
      if (id) { const w = makePiece(id, this.fit); this.rig.attach(w.bone, w.group, ...w.at); this.on.set(slot, { id, w }); } for (const x of this.own[slot] ?? []) x.visible = !id;
    }
  }
  /** The bath stacks fruit on the head, so the hat waits outside. */
  hat(on: boolean): void { const w = this.on.get('head')?.w; if (w) w.group.visible = on; for (const x of this.own.head ?? []) x.visible = !on || !w; }
  has(slot: Slot): boolean { return this.on.has(slot); }
  /** `energy` runs from 0 at rest to 1 in the air. */
  animate(dt: number, energy: number): void { this.t += dt; for (const { w } of this.on.values()) w.move?.(this.t, energy); }
}
export function strip(g: THREE.Object3D): void { g.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat()) m.dispose(); } }); }
