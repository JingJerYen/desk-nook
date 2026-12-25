// Draws one picture with the game's own pets, light and wool. draw.mjs opens this page and calls shoot(job).
import * as THREE from 'three';
import { Pet } from '../../src/pets/pet';
import { RICE, SESAME } from '../../src/pets/coat';
import { POSES } from '../../src/pets/poses';
import { yuzu } from '../../src/pets/accessories';
import { meal } from '../../src/world/meals';
import { yarnBall } from '../../src/world/props';
import * as toys from '../../src/world/toys';
import { View } from '../../src/world/view';
const W = window as any, view = new View(document.getElementById('view') as HTMLCanvasElement), rnd = Math.random; W.view = view; let stage = new THREE.Group(); view.scene.add(stage);

/** Holds a pose long enough for ears, tail and eyes to settle. */
async function seat(i: any, holder: THREE.Group, camera: THREE.Vector3): Promise<void> {
  const p = await Pet.load(i.pet, () => {}, i.coat === 'sesame' ? SESAME : i.coat === 'rice' ? RICE : undefined), b = p.brain as any, a = p.anim as any; p.setLayers(16); holder.add(p.root); if (i.wear) p.clothes.wear(i.wear);
  a.t = i.phase ?? 3; a.blinkIn = 99; if (i.shape) (POSES as any).custom = () => i.shape; b.act(i.shape ? 'custom' : i.pose ?? 'stand'); if (i.cozy) { b.mood = i.cozy; b.moodTime = 5; } const eye = i.look === null ? null : holder.worldToLocal(camera.clone());
  for (let n = 0; n < Math.round((i.t ?? 2) * 60); n++) { if (i.cozy) b.moodTime += 1 / 60; else b.cue.time += 1 / 60; a.blinkIn = 99; a.flick = 0; p.animate(1 / 60, 1, eye); }
  a.squash = 0; if (i.eyes) a.face.setEyes(i.eyes); if (i.mouth !== undefined) a.face.setMouth(i.mouth); if (i.held) p.mouth.add(yarnBall()); for (const [x, y, z] of i.pins ?? []) p.pin(yuzu(), x, y, z); if (i.bare && p.held) p.held.visible = false;
}
W.shoot = async (s: any) => {
  Math.random = () => 0.87; view.scene.remove(stage); toys.discard(stage); stage = new THREE.Group(); view.scene.add(stage); const r = view.renderer, c = view.camera; r.setAnimationLoop(null); r.setPixelRatio(1); r.setSize(s.w, s.h, false); r.setClearColor(0, 0);
  c.fov = s.cam.fov; c.aspect = s.w / s.h; c.position.set(...(s.cam.pos as [number, number, number])); c.lookAt(...(s.cam.target as [number, number, number])); c.updateProjectionMatrix(); c.updateMatrixWorld(); view.mood(0, null);
  for (const i of s.items) {
    const holder = new THREE.Group(); holder.position.set(...((i.at ?? [0, 0, 0]) as [number, number, number])); holder.rotation.set(...((i.turn ?? [0, 0, 0]) as [number, number, number]), 'YXZ'); holder.scale.setScalar(i.scale ?? 1); stage.add(holder);
    if (i.pet) await seat(i, holder, c.position); else if (i.toy) holder.add((toys as any)[i.toy](...(i.args ?? []))); else if (i.pushable !== undefined) holder.add(toys.PUSHABLE[i.pushable].make()); else if (i.meal) holder.add(meal(i.meal).group); else if (i.ball) holder.add(yarnBall());
    else if (i.paws) for (const q of [1, -1]) toys.add(holder, new THREE.SphereGeometry(0.075, 18, 14).scale(1.05, 0.75, 1), toys.mat('#6d4630', 0.9), q * 0.15);
  }
  view.lightStage(stage, s.reach ?? 1.6); r.render(view.scene, c); Math.random = rnd; return { tris: r.info.render.triangles, calls: r.info.render.calls };
};
W.ready = true;
