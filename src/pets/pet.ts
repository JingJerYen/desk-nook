// One living pet: loads its baked mesh and ties skin, fur, face, brain and animator together.
import * as THREE from 'three';
import { T } from '../tuning';
import { dress } from './accessories';
import { Animator } from './animator';
import { Brain, type PetEvent, type Surroundings } from './brain';
import { Face } from './face';
import { decodePet, type PetMeta } from './format';
import { furMaterial, furUniforms, instanced, skinMaterial } from './fur';
import { BoneRig } from './rig';
import type { Species } from './species';

/** Rough head and body balls used for touch, in rest-pose coordinates: [y, z, radius]. */
const TOUCH: Record<'tall' | 'low', number[][]> = { tall: [[0.66, 0.03, 0.38], [0.27, 0, 0.3]], low: [[0.36, 0.14, 0.3], [0.27, -0.16, 0.31]] };

export class Pet {
  readonly root = new THREE.Group();
  readonly brain: Brain;
  readonly anim: Animator;
  readonly mouth = new THREE.Object3D();
  private fur: THREE.InstancedBufferGeometry;
  private uniforms = furUniforms();
  private look = new THREE.Vector3();
  private body = new THREE.Group();
  readonly height: number;

  static async load(species: Species, onEvent: (e: PetEvent) => void): Promise<Pet> {
    const get = async (ext: string) => { const r = await fetch(`./pets/${species}.${ext}`); if (!r.ok) throw new Error(`pet ${species}.${ext}: ${r.status}`); return r; };
    const [bin, meta] = await Promise.all([get('bin').then((r) => r.arrayBuffer()), get('json').then((r) => r.json() as Promise<PetMeta>)]);
    return new Pet(species, bin, meta, onEvent);
  }

  private constructor(readonly species: Species, bin: ArrayBuffer, meta: PetMeta, onEvent: (e: PetEvent) => void) {
    const d = decodePet(bin), geo = new THREE.BufferGeometry(), A = THREE.BufferAttribute;
    geo.setAttribute('position', new A(d.pos, 3)); geo.setAttribute('normal', new A(d.nor, 3, true)); geo.setAttribute('color', new A(d.col, 3));
    geo.setAttribute('skinIndex', new A(d.bone, 4)); geo.setAttribute('skinWeight', new A(d.weight, 4, true)); geo.setAttribute('aFur', new A(d.fur, 1, true)); geo.setIndex(new A(d.idx, 1));
    const rig = new BoneRig(meta, this.body), skin = new THREE.SkinnedMesh(geo, skinMaterial());
    this.fur = instanced(geo, T.FUR_LAYERS_MAX);
    const coat = new THREE.SkinnedMesh(this.fur, furMaterial(this.uniforms)), eye = new THREE.Matrix4();
    skin.castShadow = skin.receiveShadow = coat.receiveShadow = true;
    for (const m of [skin, coat]) { m.frustumCulled = false; m.bind(rig.skeleton, eye); this.body.add(m); }
    const face = new Face(meta, species); rig.attach('head', face.group); dress(species, rig);
    rig.attach('head', this.mouth, 0, meta.mouth.y - 0.06, meta.mouth.z + T.BALL_RADIUS * 0.75);
    this.height = species === 'guinea' ? 0.68 : 1; this.root.add(this.body);
    this.anim = new Animator(rig, face, this.body);
    this.brain = new Brain(species, (e) => { if (e === 'land') this.anim.land(); onEvent(e); });
  }

  private before = { x: 0, y: 0, z: 0, yaw: 0 };
  /** Where the pet is drawn this frame: blended between the last two simulation steps. */
  readonly pose = { x: 0, y: 0, z: 0, yaw: 0 };

  setLayers(n: number): void { this.fur.instanceCount = n; this.uniforms.uLayers.value = n; }
  step(dt: number, w: Surroundings): void { const b = this.brain, p = this.before; p.x = b.x; p.y = b.y; p.z = b.z; p.yaw = b.yaw; b.step(dt, w); }
  /** `alpha` is how far we are into the next step; `watch` is a stage-space point the pet looks at. */
  animate(dt: number, alpha: number, watch: THREE.Vector3 | null): void {
    const b = this.brain, a = this.before, q = this.pose, turn = b.yaw - a.yaw;
    q.x = a.x + (b.x - a.x) * alpha; q.y = a.y + (b.y - a.y) * alpha; q.z = a.z + (b.z - a.z) * alpha; q.yaw = a.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * alpha;
    this.root.position.set(q.x, 0, q.z); this.root.rotation.y = q.yaw; this.root.updateMatrix();
    const look = watch ? this.look.copy(watch).applyMatrix4(this.root.matrix.clone().invert()).sub(new THREE.Vector3(0, this.height * 0.65, 0)) : null;
    this.anim.update(dt, b, q.y, look); this.uniforms.uSway.value.copy(this.anim.sway);
  }
  /** Distance along a stage-space ray to the pet's body, or null when it misses. */
  hit(ray: THREE.Ray): number | null {
    const r = ray.clone().applyMatrix4(this.root.matrix.clone().invert()), s = new THREE.Sphere(), p = new THREE.Vector3(); let best: number | null = null;
    for (const [y, z, rad] of TOUCH[this.species === 'guinea' ? 'low' : 'tall']) { s.set(new THREE.Vector3(0, y + this.pose.y, z), rad * 1.08); if (r.intersectSphere(s, p)) { const d = p.distanceTo(r.origin); best = best === null ? d : Math.min(best, d); } }
    return best;
  }
  /** Put the pet somewhere at once, without the glide from its last position. */
  place(x: number, z: number, yaw: number): void { this.brain.settle(x, z, yaw); this.before = { x, y: 0, z, yaw }; }
  stroke(dt: number, direction: number): void { this.anim.touched = T.TOUCH_GLOW; this.anim.lean += (THREE.MathUtils.clamp(direction, -1, 1) - this.anim.lean) * Math.min(1, dt * 8); this.brain.wake(); }
  dispose(): void { this.root.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat()) m.dispose(); } }); }
}
