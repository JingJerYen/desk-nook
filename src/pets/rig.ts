// Builds the soft skeleton from the baked pivots and lets props hang off a bone in model coordinates.
import * as THREE from 'three';
import type { PetMeta } from './format';
import { BONES, type V3 } from './sdf';
export type BoneName = (typeof BONES)[number];

export class BoneRig {
  readonly bone = {} as Record<BoneName, THREE.Bone>;
  readonly skeleton: THREE.Skeleton;
  private pivot = {} as Record<BoneName, V3>;

  constructor(meta: PetMeta, root: THREE.Object3D) {
    const p = meta.pivots, flip = ([x, y, z]: V3): V3 => [-x, y, z];
    this.pivot = { body: [0, 0.1, 0], head: p.head, earL: p.ear, earR: flip(p.ear), tail1: p.tail1, tail2: p.tail2, armL: p.arm, armR: flip(p.arm), legL: p.leg, legR: flip(p.leg) };
    const parent: Partial<Record<BoneName, BoneName>> = { head: 'body', earL: 'head', earR: 'head', tail1: 'body', tail2: 'tail1', armL: 'body', armR: 'body' };
    for (const b of BONES) this.bone[b] = new THREE.Bone();
    for (const b of BONES) {
      const up = parent[b], o = up ? this.pivot[up] : [0, 0, 0], v = this.pivot[b];
      this.bone[b].position.set(v[0] - o[0], v[1] - o[1], v[2] - o[2]); (up ? this.bone[up] : root).add(this.bone[b]);
    }
    root.updateMatrixWorld(true); this.skeleton = new THREE.Skeleton(BONES.map((b) => this.bone[b]));
  }
  /** Hang an object on a bone at a position given in the pet's own rest-pose coordinates. */
  attach(b: BoneName, o: THREE.Object3D, x = 0, y = 0, z = 0): void { const p = this.pivot[b]; o.position.set(x - p[0], y - p[1], z - p[2]); this.bone[b].add(o); }
}
