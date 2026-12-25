// Duck: flick it and it slides across the desk on its belly. Stop inside the felt pond; the nearer the middle, the better.
import * as THREE from 'three';
import { T } from '../tuning';
import { discard, pond } from '../world/toys';
import { towards, type Cast, type Trick } from './trick';
type Spot = { x: number; z: number };
const { hypot, min, max, cos, sin } = Math;
/** Where a flick ends: `power` is its speed in screen heights a second. It stops at the edge of the desk it may use. */
export function glideTo(from: Spot, way: Spot, power: number, roam: number): Spot & { edge: boolean } {
  const k = min(1, max(0, (power - T.THROW_SLOW) / (T.THROW_FAST - T.THROW_SLOW))), d = T.SLIDE_NEAR + (T.SLIDE_FAR - T.SLIDE_NEAR) * k, n = hypot(way.x, way.z) || 1, ux = way.x / n, uz = way.z / n, end = roam * 0.85; // its bill sticks out well ahead of it
 
  const p = from.x * ux + from.z * uz, room = -p + Math.sqrt(max(0, p * p - (from.x ** 2 + from.z ** 2) + end * end)), edge = d > room, far = edge ? max(0, room) : d; return { x: from.x + ux * far, z: from.z + uz * far, edge };
}
/** 3 in the middle, 2 well in, 1 just inside, 0 outside. */
export const rate = (off: number): 0 | 1 | 2 | 3 => (off < T.POND_RADIUS * 0.3 ? 3 : off < T.POND_RADIUS * 0.65 ? 2 : off < T.POND_RADIUS ? 1 : 0);
/** A new place for the pond: a fair slide away, on the desk, and where the player can see it. */
export function nextPond(from: Spot, roam: number, seen: (p: Spot) => boolean, rnd: () => number = Math.random): Spot {
  let best: Spot = { x: 0, z: 0 }, score = -1; for (let i = 0; i < 40; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * roam * 0.7, p = { x: cos(a) * r, z: sin(a) * r }, d = hypot(p.x - from.x, p.z - from.z), s = (seen(p) ? 2 : 0) + (d > T.POND_NEAR && d < T.POND_FAR ? 1 : 0) + min(d, 1) * 0.1; if (s > score) { score = s; best = p; } } return best;
}
export class Slide implements Trick {
  phase: 'come' | 'ready' | 'slide' | 'stop' = 'come'; pond: Spot = { x: 0, z: 0 }; hits = 0; private t = 0; private water: THREE.Object3D; private grow = 0; private from: Spot = { x: 0, z: 0 }; private to: Spot & { edge: boolean } = { x: 0, z: 0, edge: false }; private time = 1; private trail = 0; private in = false; private v = new THREE.Vector3();
  private grip: { x: number; y: number; at: number; way: Spot; lastY: number; lastX: number; lastAt: number; speed: number } | null = null;
  constructor(private c: Cast) { this.water = pond(T.POND_RADIUS); this.water.visible = false; c.stage.group.add(this.water); const w = towards(c), r = min(0.8, c.stage.roam * 0.6); c.pet.brain.act('stand', { goal: { x: w.x * r, z: w.z * r, stop: 0.1, speed: 1.4 }, face: { x: 0, z: 0 } }); c.hint('牠趴好了，等你推一把'); }
  private go(p: Slide['phase']): void { this.phase = p; this.t = 0; }
  private seen = (p: Spot): boolean => { const s = this.c.screen(this.v.set(p.x, 0, p.z)); return !!s && s.x > 60 && s.x < innerWidth - 60 && s.y > 110 && s.y < innerHeight - 190; };
  private aim(): void { const b = this.c.pet.brain; this.pond = nextPond(b, this.c.stage.roam, this.seen); this.water.position.set(this.pond.x, 0, this.pond.z); this.water.visible = true; this.grow = 0; b.act('aim', { face: this.pond }); this.c.sound('plop'); this.c.hint(this.hits ? '池塘換地方了，再滑一次' : '朝池塘滑一下，牠就溜過去'); this.go('ready'); }

  down(x: number, y: number): boolean { if (this.phase !== 'ready') return this.phase === 'slide'; const now = performance.now(); this.grip = { x, y, at: now, way: { x: 0, z: 0 }, lastX: x, lastY: y, lastAt: now, speed: 0 }; return true; }
  move(x: number, y: number): void { const g = this.grip; if (!g) return; const now = performance.now(), v = hypot(x - g.lastX, y - g.lastY) / innerHeight / max(0.001, (now - g.lastAt) / 1000); g.speed += (v - g.speed) * 0.5; g.lastX = x; g.lastY = y; g.lastAt = now; const a = this.c.desk(g.x, g.y), b = this.c.desk(x, y); if (a && b) g.way = { x: b.x - a.x, z: b.z - a.z }; }
  up(x: number, y: number): void {
    const g = this.grip; this.grip = null; if (!g || this.phase !== 'ready') return; const px = hypot(x - g.x, y - g.y); if (px < 24 || !hypot(g.way.x, g.way.z)) { this.c.pet.anim.poke(); this.c.sound('voice', 1.1); this.c.hint('用手指滑一下，不是點一下'); return; }
    this.push(g.way, max(px / innerHeight / max(0.08, (performance.now() - g.at) / 1000), g.speed));
  }
  /** Off it goes. */
  push(way: Spot, power: number): void {
    const b = this.c.pet.brain; this.from = { x: b.x, z: b.z }; this.to = glideTo(this.from, way, power, this.c.stage.roam); const d = hypot(this.to.x - b.x, this.to.z - b.z), n = hypot(way.x, way.z) || 1; this.time = 0.45 + d * T.SLIDE_SLOWNESS; this.go('slide'); this.trail = 0;
    b.act('glide', { at: { ...this.from, y: 0 }, face: { x: b.x + (way.x / n) * 9, z: b.z + (way.z / n) * 9 } }); this.c.pet.anim.poke(); this.c.sound('whoosh'); this.c.sound('voice', 1.15); this.c.buzz(12); this.c.hint('');
  }
  private land(): void {
    const { pet, stage } = this.c, b = pet.brain, off = hypot(b.x - this.pond.x, b.z - this.pond.z), n = rate(off), way = { x: this.to.x - this.from.x, z: this.to.z - this.from.z }, past = (this.pond.x - b.x) * way.x + (this.pond.z - b.z) * way.z < 0; this.go('stop'); this.in = n > 0; pet.anim.land();
    if (n) { this.hits++; this.c.sound(n === 3 ? 'catch' : 'splash'); this.c.buzz(20); stage.effects.burst('drop', b.x, 0.12, b.z, 5 + n * 2, 0.45); stage.effects.burst('star', b.x, pet.height + 0.1, b.z, n * 2, 0.35); b.act('answer', { face: this.c.eye }); this.c.hint(`${n === 3 ? '正中間！' : n === 2 ? '滑得真準。' : '壓到邊，也算進了。'}進池塘 ${this.hits} 次`); this.c.feat('first'); if (n === 3) this.c.feat('middle'); if (this.hits >= T.SLIDES_TO_WIN) this.c.won(this.hits); }
    else { const cm = Math.max(1, Math.round((off - T.POND_RADIUS) * (stage.mode === 'ar' ? stage.group.scale.x : T.SIZES_M[1]) * 100)); this.c.sound('voice', 0.85); b.act('tilt', { face: this.c.eye }); this.c.hint(off > T.POND_RADIUS * 2.2 ? (this.to.edge || past ? '滑過頭了，下次輕一點' : '還沒到，再用力一點') : `差 ${cm} 公分，${past ? '輕一點' : '再用力一點'}就進了`); }
  }
  step(dt: number): void {
    this.t += dt; const { stage, pet } = this.c, b = pet.brain;
    if (this.phase === 'come') { if (b.cue.there && !b.hop && this.t > 0.6) this.aim(); }
    else if (this.phase === 'slide') {
      const u = min(1, this.t / this.time), k = 1 - (1 - u) ** 2.2, at = b.cue.at!; at.x = this.from.x + (this.to.x - this.from.x) * k; at.z = this.from.z + (this.to.z - this.from.z) * k;
      this.trail -= dt; if (this.trail < 0 && u < 0.75) { this.trail = 0.11; stage.effects.burst('fluff', at.x, 0.05, at.z, 1, 0.12); if (u < 0.6) this.c.sound('brush', 0.85 + (1 - u) * 0.4); } if (u >= 1) this.land();
    } else if (this.phase === 'stop' && this.t > (this.c.pet.brain.cue.pose === 'answer' ? 1.9 : 1.7)) this.aim();
  }
  animate(dt: number): void { this.grow = min(1, this.grow + dt * 3.5); const g = this.grow, s = 1 - (1 - g) ** 3 + sin(g * Math.PI) * 0.08; this.water.scale.set(s, 1, s); }
  say(): string { return this.phase === 'slide' ? '用肚子滑出去' : this.phase === 'stop' ? (this.in ? '滑進池塘' : '差一點就滑進池塘') : '趴好了，等你推一把'; }
  dispose(): void { discard(this.water); }
}
