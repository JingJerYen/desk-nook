// One living pet: loads its baked mesh and ties skin, fur, face, brain and animator together.
import * as THREE from 'three';
import { T } from '../tuning';
import { fitFor } from './fit';
import { Wardrobe } from './wardrobe';
import { Animator } from './animator';
import { dye, type Coat } from './coat';
import { Brain, type PetEvent, type Surroundings } from './brain';
import { buttons, sew } from './cloth';
import { Face } from './face';
import { decodePet, type PetMeta } from './format';
import { furMaterial, furUniforms, instanced, skinMaterial } from './fur';
import { BoneRig } from './rig';
import { HEIGHT, type Species } from './species';

/** Rough head and body balls used for touch, in rest-pose coordinates: [y, z, radius]. */
const TALL = [[0.66, 0.03, 0.38], [0.27, 0, 0.3]], TOUCH: Record<Species, number[][]> = { cat: TALL, dog: TALL, koala: TALL, capybara: TALL, guinea: [[0.36, 0.14, 0.3], [0.27, -0.16, 0.31]], bear: TALL, duck: [[0.26, 0.2, 0.32], [0.2, -0.22, 0.33]] };

export class Pet {
  readonly root = new THREE.Group();
  readonly brain: Brain;
  readonly anim: Animator;
  readonly mouth = new THREE.Object3D();
  private fur: THREE.InstancedBufferGeometry;
  private uniforms = furUniforms();
  private look = new THREE.Vector3();
  private body = new THREE.Group();
  private rig: BoneRig;
  readonly clothes: Wardrobe;
  readonly height: number;
  /** 1 is its normal size; the bath shrinks it to fit the mug. */
  size = 1;
  /** Tips the whole pet forwards or back, as a swing does. */
  tip = 0;
  /** How high the ground is under it: the floor of the nook lies lower than the rug. */
  floor = 0;

  private static files = new Map<Species, Promise<{ meta: PetMeta; bin: ArrayBuffer }>>();
  private static file(species: Species): Promise<{ meta: PetMeta; bin: ArrayBuffer }> {
    const had = Pet.files.get(species); if (had) return had;
    const got = fetch(`./pets/${species}.json`).then(async (r) => { if (!r.ok) throw new Error(`pet ${species}: ${r.status}`); const { meta, mesh } = (await r.json()) as { meta: PetMeta; mesh: string }; return { meta, bin: Uint8Array.from(atob(mesh), (c) => c.charCodeAt(0)).buffer as ArrayBuffer }; });
    Pet.files.set(species, got); got.catch(() => Pet.files.delete(species)); return got; // a failed download may be tried again
  }
  /** `coat` re-dyes the wool, for friends that share a body. */
  static async load(species: Species, onEvent: (e: PetEvent) => void, coat?: Coat): Promise<Pet> { const { meta, bin } = await Pet.file(species); return new Pet(species, bin, meta, onEvent, coat); }

  private constructor(readonly species: Species, bin: ArrayBuffer, meta: PetMeta, onEvent: (e: PetEvent) => void, dyed?: Coat) {
    const d = decodePet(bin), geo = new THREE.BufferGeometry(), A = THREE.BufferAttribute;
    geo.setAttribute('position', new A(d.pos, 3)); geo.setAttribute('normal', new A(d.nor, 3, true)); geo.setAttribute('color', new A(dyed ? dye(d.col, dyed) : d.col, 3)); this.size = dyed?.size ?? 1;
    geo.setAttribute('skinIndex', new A(d.bone, 4)); geo.setAttribute('skinWeight', new A(d.weight, 4, true)); geo.setAttribute('aFur', new A(d.fur, 1, true)); geo.setIndex(new A(d.idx, 1)); if (d.cloth) geo.setAttribute('aCloth', new A(d.cloth, 4, true));
    const rig = (this.rig = new BoneRig(meta, this.body)), skin = new THREE.SkinnedMesh(geo, meta.cloth ? sew(skinMaterial(), meta.cloth) : skinMaterial());
    this.fur = instanced(geo, T.FUR_LAYERS_MAX);
    const coat = new THREE.SkinnedMesh(this.fur, furMaterial(this.uniforms, meta.fleece)), eye = new THREE.Matrix4();
    skin.castShadow = skin.receiveShadow = coat.receiveShadow = true;
    for (const m of [skin, coat]) { m.frustumCulled = false; m.bind(rig.skeleton, eye); this.body.add(m); }
    const face = new Face(meta, species); rig.attach('head', face.group); if (meta.buttons && meta.cloth) rig.attach('body', buttons(meta.buttons.at, meta.buttons.r, meta.cloth.button)); this.clothes = new Wardrobe(species, rig, fitFor(species, meta));
    rig.attach('head', this.mouth, 0, meta.mouth.y - 0.06, meta.mouth.z + T.BALL_RADIUS * 0.75);
    this.height = HEIGHT[species]; this.root.add(this.body);
    this.anim = new Animator(rig, face, this.body);
    this.brain = new Brain(species, (e) => { if (e === 'land') this.anim.land(); onEvent(e); });
  }

  private before = { x: 0, y: 0, z: 0, yaw: 0 };
  /** Where the pet is drawn this frame: blended between the last two simulation steps. */
  readonly pose = { x: 0, y: 0, z: 0, yaw: 0 };

  get held(): THREE.Object3D | null { return this.clothes.held; }
  setLayers(n: number): void { this.fur.instanceCount = n; this.uniforms.uLayers.value = n; }
  step(dt: number, w: Surroundings): void { const b = this.brain, p = this.before; p.x = b.x; p.y = b.y; p.z = b.z; p.yaw = b.yaw; b.step(dt, w); }
  /** `alpha` is how far we are into the next step; `watch` is a stage-space point the pet looks at. */
  animate(dt: number, alpha: number, watch: THREE.Vector3 | null): void {
    const b = this.brain, a = this.before, q = this.pose, turn = b.yaw - a.yaw;
    q.x = a.x + (b.x - a.x) * alpha; q.y = a.y + (b.y - a.y) * alpha; q.z = a.z + (b.z - a.z) * alpha; q.yaw = a.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * alpha;
    const up = this.tip ? q.y : 0; this.root.position.set(q.x, this.floor + up, q.z); this.root.rotation.set(this.tip, q.yaw, 0, 'YXZ'); this.root.scale.setScalar(this.size); this.root.updateMatrix();
    const look = watch ? this.look.copy(watch).applyMatrix4(this.root.matrix.clone().invert()).sub(new THREE.Vector3(0, this.height * 0.65, 0)) : null;
    this.anim.update(dt, b, q.y / this.size, look); if (up) this.body.position.y -= up / this.size; // it turns around its own seat, not around the ground below
    this.uniforms.uSway.value.copy(this.anim.sway); this.clothes.animate(dt, b.hop || b.mood === 'happy' ? 1 : 0);
  }
  /** Distance along a stage-space ray to the pet's body, or null when it misses. */
  hit(ray: THREE.Ray): number | null {
    this.body.updateMatrix(); const r = ray.clone().applyMatrix4(this.root.matrix.clone().invert()), s = new THREE.Sphere(), p = new THREE.Vector3(); let best: number | null = null;
    for (const [y, z, rad] of TOUCH[this.species]) { s.set(new THREE.Vector3(0, y, z).applyMatrix4(this.body.matrix), rad * 1.08); if (r.intersectSphere(s, p)) { const d = p.distanceTo(r.origin); best = best === null ? d : Math.min(best, d); } }
    return best;
  }
  /** Hang something on its head, in rest-pose coordinates. */
  pin(o: THREE.Object3D, x: number, y: number, z: number): void { this.rig.attach('head', o, x, y, z); }
  /** Put the pet somewhere at once, without the glide from its last position. */
  place(x: number, z: number, yaw: number): void { this.brain.settle(x, z, yaw); this.before = { x, y: 0, z, yaw }; }
  stroke(dt: number, direction: number): void { this.anim.touched = T.TOUCH_GLOW; this.anim.lean += (THREE.MathUtils.clamp(direction, -1, 1) - this.anim.lean) * Math.min(1, dt * 8); this.brain.love(dt); }
  dispose(): void { this.root.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat()) m.dispose(); } }); }
}
