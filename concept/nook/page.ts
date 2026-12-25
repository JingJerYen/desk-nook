// Draws one design picture with the game's own pets, light and wool. draw.mjs opens this page and calls shoot(job).
import * as THREE from 'three';
import { View } from '../../src/world/view';
import { Pet } from '../../src/pets/pet';
import { POSES } from '../../src/pets/poses';
import { furniture } from './furniture';
import { nookSet, shadowCatcher, yarnBall } from '../../src/world/props';
import * as toys from '../../src/world/toys';
import { meal, nibble } from '../../src/world/meals';
import * as room from './room';
import { yuzu } from '../../src/pets/accessories';
import { RICE, SESAME } from '../../src/pets/coat';
const W = window as any; W.THREE = THREE; W.POSES = POSES; const view = new View(document.getElementById('view') as HTMLCanvasElement); W.view = view; let stage = new THREE.Group(); view.scene.add(stage);
const hemi = view.scene.children.find((o) => (o as any).isHemisphereLight) as THREE.HemisphereLight, rim = view.scene.children.find((o) => (o as any).isDirectionalLight && o !== view.sun) as THREE.DirectionalLight, sun0 = view.sun.intensity, hemi0 = hemi.intensity, rim0 = rim.intensity;
const rnd = Math.random;
W.shoot = async (s: any) => {
  Math.random = () => 0.87; view.scene.remove(stage); toys.discard(stage); stage = new THREE.Group(); view.scene.add(stage); const r = view.renderer; r.setAnimationLoop(null); r.setPixelRatio(s.ratio ?? 1); r.setSize(s.w, s.h, false); r.setClearColor(0, 0);
  view.scene.background = s.bg ? new THREE.Color(s.bg) : null; const c = view.camera; c.fov = s.cam.fov; c.aspect = s.w / s.h; c.position.set(...(s.cam.pos as [number, number, number])); c.lookAt(...(s.cam.target as [number, number, number])); c.updateProjectionMatrix(); c.updateMatrixWorld();
  const k = s.light ?? 1; view.sun.intensity = sun0 * (s.sun ?? k); hemi.intensity = hemi0 * (s.hemi ?? k); rim.intensity = rim0 * (s.rim ?? k); view.scene.environmentIntensity = 0.45 * (s.env ?? k); view.sun.color.set(s.sunColor ?? '#fff3df'); hemi.color.set(s.sky ?? '#ffffff'); hemi.groundColor.set(s.ground ?? '#d9b48f');
  if (s.catcher) { const m = shadowCatcher(); (m.material as THREE.ShadowMaterial).opacity = s.catcher; stage.add(m); }
  for (const i of s.items) {
    const holder = new THREE.Group(); holder.position.set(...((i.at ?? [0, 0, 0]) as [number, number, number])); holder.rotation.set(...((i.turn ?? [0, 0, 0]) as [number, number, number]), i.order ?? 'YXZ'); holder.scale.setScalar(i.scale ?? 1); stage.add(holder);
    if (i.pet) {
      const p = await Pet.load(i.pet, () => {}, i.coat === 'sesame' ? SESAME : i.coat === 'rice' ? RICE : undefined); p.setLayers(i.layers ?? 16); holder.add(p.root); if (i.wear) p.clothes.wear(i.wear); const b = p.brain as any, a = p.anim as any; a.t = i.phase ?? 3; a.blinkIn = 99; if (i.shape) (POSES as any).custom = () => i.shape; b.act(i.shape ? 'custom' : i.pose ?? 'stand'); const eye = i.look ? new THREE.Vector3(...(i.look as [number, number, number])) : i.look === null ? null : holder.worldToLocal(c.position.clone());
      if (i.cozy) { b.mood = i.cozy; b.moodTime = 5; }
      const steps = Math.round((i.t ?? 2) * 60); for (let n = 0; n < steps; n++) { if (i.cozy) b.moodTime += 1 / 60; else b.cue.time += 1 / 60; if (i.glow) a.touched = 1; a.blinkIn = 99; a.flick = 0; p.animate(1 / 60, 1, eye); } a.squash = 0; if (i.eyes || i.mouth !== undefined) { if (i.eyes) a.face.setEyes(i.eyes); if (i.mouth !== undefined) a.face.setMouth(i.mouth); }
      if (i.held) { const o = yarnBall(); p.mouth.add(o); } for (const [x, y, z] of i.pins ?? []) p.pin(yuzu(), x, y, z); if (i.bare && p.held) p.held.visible = false;
    } else if (i.piece) { const f = furniture(i.piece); holder.add(f.group); if (i.on) f.light?.(true); if (f.moving && i.move) f.moving.rotation.set(...(i.move as [number, number, number])); if (f.moving && i.squash) f.moving.scale.set(...(i.squash as [number, number, number])); if (i.with) { const inner = i.with; f.moving; (holder as any).seat = f.moving; } }
    else if (i.toy) { const o = (toys as any)[i.toy](...(i.args ?? [])); holder.add(o); }
    else if (i.pushable !== undefined) holder.add(toys.PUSHABLE[i.pushable].make());
    else if (i.meal) { const m = meal(i.meal); holder.add(m.group); for (let n = 0; n < (i.eaten ?? 0); n++) m.bites[n].visible = false; }
    else if (i.paws) { for (const q of [1, -1]) toys.add(holder, new THREE.SphereGeometry(0.075, 18, 14).scale(1.05, 0.75, 1), toys.mat('#6d4630', 0.9), q * 0.15); } else if (i.rug) holder.add(nookSet()); else if (i.ball) holder.add(yarnBall()); else if (i.room) { const m = room.room(); m.hour(i.night ?? 0); if (i.photo) { const t = await new THREE.TextureLoader().loadAsync(i.photo); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.hang(t); } holder.add(m.group); } else if (i.fn) holder.add(new Function('THREE', 'toys', 'return (' + i.fn + ')()')(THREE, toys));
  }
  view.lightStage(stage, s.reach ?? 1.6); if (s.sunAt) view.sun.position.set(...(s.sunAt as [number, number, number])); r.render(view.scene, c); Math.random = rnd; return { tris: r.info.render.triangles, calls: r.info.render.calls };
};
W.ready = true;
