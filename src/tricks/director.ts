// Runs one trick from button to bow, or one piece of furniture: asks for a mug or a desk edge if needed, then hands over the touch.
import * as THREE from 'three';
import { Ear } from '../audio/ear';
import type { Sound } from '../audio/sound';
import type { Store } from '../core/store';
import { T } from '../tuning';
import { h, icon } from '../ui/dom';
import type { Hud } from '../ui/hud';
import { bag, choices, cupPanel, drawer } from '../ui/panels';
import { furniture, type Furniture } from '../world/furniture';
import type { Ground } from '../world/home';
import { Marker, type Cup, type Edge } from '../world/marker';
import { DESK_EDGE } from '../world/props';
import { glowPatch } from '../world/room';
import type { Stage } from '../world/stage';
import type { View } from '../world/view';
import { Bath } from './bath';
import { Embrace } from './embrace';
import { Herd } from './herd';
import { Hug, spareCup } from './hug';
import { Leap } from './leap';
import { Push } from './push';
import { Slide } from './slide';
import type { Cast, Trick } from './trick';
import { Felting } from './felting';
import { Lounge, type Visit } from './lounge';
import { FURNITURE, type FurnitureId, type GoodId } from '../core/furniture';
import type { Stars } from '../core/pieces';
const spareMug = (): Cup => ({ x: 0.1, z: -0.1, r: 0.34, h: 0.6 });

export class Director {
  trick: Trick | null = null; marker: Marker | null = null; private holding: Trick | Marker | null = null; private minutes = 25; private choosing = false; private shine: ReturnType<typeof glowPatch> | null = null;
  /** Leave the desk but keep the koala's timer running at home. */
  onHome: () => void = () => {};
  constructor(private view: View, private stage: Stage, private sound: Sound, private hud: Hud, private store: Store, private layers: () => number) {}
  get active(): boolean { return !!(this.trick || this.marker); }
  private aim = (x: number, y: number): THREE.Ray => this.view.ray(x, y, new THREE.Ray()).applyMatrix4(this.stage.group.matrixWorld.clone().invert());
  private cast(): Cast {
    const { stage, sound, hud, view, store } = this, v = new THREE.Vector3(), pet = stage.pet!;
    return { stage, pet, eye: stage.eye, hand: stage.hand, sound: (n, high) => (n === 'voice' ? sound.voice(pet.species, high) : sound.play(n)), hint: (t) => hud.setHint(t), toast: (t) => hud.toast(t), screen: (p) => view.toScreen(stage.group.localToWorld(v.copy(p))), ray: this.aim, glow: (at, k) => this.glow(at, k), desk: (x, y) => { const r = this.aim(x, y), k = -r.origin.y / r.direction.y; return k > 0 && k < 40 ? { x: r.origin.x + r.direction.x * k, z: r.origin.z + r.direction.z * k } : null; }, won: (n) => store.trick(n), feat: (f) => store.feat(f, pet.species), target: (p) => hud.target(p), clear: (w) => hud.clear(w), buzz: (ms) => void navigator.vibrate?.(ms) };
  }

  begin(): void {
    const pet = this.stage.pet; if (!pet || this.active) return; const ar = this.stage.mode === 'ar'; this.hud.play(true, this.store.nameOf(pet.species)); if (pet.brain.mood === 'sleep') pet.brain.wake();
    switch (pet.species) {
      case 'cat': if (ar) this.askEdge(); else this.run(new Push(this.cast(), DESK_EDGE, true)); break;
      case 'dog': this.run(new Leap(this.cast())); break;
      case 'guinea': this.playBag(); break;
      case 'bear': this.run(new Embrace(this.cast())); break;
      case 'duck': this.run(new Slide(this.cast())); break;
      case 'capybara': if (ar) this.askCup('在馬克杯外面畫一圈', '沒有杯子', (c, real) => this.soak(c ?? spareMug(), real)); else this.soak(spareMug(), false); break;
      case 'koala': this.hud.setHint('要一起專心多久？'); this.hud.panel(choices(T.FOCUS_MINUTES.map((m) => ({ text: `${m} 分鐘`, on: () => { this.minutes = m; this.hud.panel(); if (ar) this.askCup('在筆筒或杯子外面畫一圈', '沒有筆筒', (c, real) => this.hug(c ?? spareCup(), real)); else this.hug(spareCup(), false); } })))); break;
    }
  }
  /** Felting happens at home, with its own lines and progress instead of the desk's buttons. */
  craft(id: GoodId, ui: { hint(t: string): void; tick(firm: number, neat: number): void; done(s: Stars): void }): void { this.trick = this.stage.trick = new Felting({ ...this.cast(), hint: ui.hint }, id, ui.tick, ui.done); }
  /** At home: the pet goes to a piece that stands in its room. */
  visit(piece: Furniture, ground: Ground, o: Visit, hint: (t: string) => void): void { const pet = this.stage.pet; if (!pet || this.active) return; if (pet.brain.mood === 'sleep') pet.brain.wake(); this.trick = this.stage.trick = new Lounge({ ...this.cast(), hint }, piece, ground, o); }
  /** On the desk: one piece at a time comes out of the drawer. With a piece out already, the next one takes its place. */
  furnish(): void {
    const pet = this.stage.pet, out = this.trick instanceof Lounge ? this.trick : null; if (!pet || (this.active && !out)) return; if (out && this.choosing) { this.choosing = false; this.hud.panel(); this.hud.setHint(out.play.hint); return; } // the same button puts the drawer away again
    const list = FURNITURE.filter((id) => this.store.basket.stars(id) && id !== out?.piece.id); if (!out && list.length === 1) { this.bring(list[0]); return; }
    if (!out) this.hud.play(true, this.store.nameOf(pet.species), '取消'); this.choosing = true; this.hud.setHint(out ? '換哪一件？' : '要擺哪一件？'); this.hud.panel(drawer(list, (id) => this.bring(id)));
  }
  private bring(id: FurnitureId): void {
    const pet = this.stage.pet!, e = this.stage.eye, piece = furniture(id); let lit = false; this.trick?.dispose(); this.trick = this.stage.trick = null; if (pet.brain.mood === 'sleep') pet.brain.wake(); this.choosing = false; this.hud.play(true, this.store.nameOf(pet.species), '收起來'); this.hud.setHint(''); piece.layers(Math.max(3, Math.round((T.HOME_LAYERS * this.layers()) / T.FUR_LAYERS_MAX))); this.stage.group.add(piece.group); this.stage.clearDish(); // it takes the middle of the desk
    const ground: Ground = { x: 0, z: 0, turn: Math.atan2(e.x, e.z) }; piece.group.rotation.y = ground.turn; const more = FURNITURE.filter((f) => this.store.basket.stars(f)).length > 1;
    this.run(new Lounge(this.cast(), piece, ground, { home: false, lit: () => lit, light: (on) => { lit = on; }, used: () => this.store.used(id), swap: () => this.furnish() }), more ? { icon: 'sofa', text: '換一件' } : undefined);
  }
  private glow(at: { x: number; z: number } | null, k: number): void {
    if (!at || k <= 0) { this.shine?.removeFromParent(); this.view.mood(0, null); return; } const g = this.stage.group, s = (this.shine ??= glowPatch(1.5, '#ff8a3c')); if (!s.parent) { s.rotation.x = -Math.PI / 2; g.add(s); } s.position.set(at.x, 0.008, at.z); s.material.opacity = T.LAMP_DESK * k; const v = new THREE.Vector3(at.x, 0.35, at.z - 0.6).applyQuaternion(g.quaternion); this.view.mood(0, { x: v.x, y: v.y, z: v.z, k });
  }
  private run(t: Trick, key?: { icon: 'yuzu' | 'mic' | 'home' | 'sofa'; text: string }): void { this.trick = this.stage.trick = t; this.view.low = t.low ?? 0; this.hud.trickKey(key && { ...key, on: () => t.press?.() }); }

  private askEdge(): void { const m = this.mark('edge', '沿著你面前的桌緣畫一條線'); this.hud.panel(choices([{ text: '取消', on: () => this.stop() }])); m.onFound = () => { this.sound.play('pop'); const e = m.edge as Edge; setTimeout(() => { if (this.marker !== m) return; this.unmark(); this.run(new Push(this.cast(), e, false)); }, 700); }; }
  private askCup(text: string, none: string, go: (c: Cup | null, real: boolean) => void): void {
    const m = this.mark('cup', text), skip = () => { this.unmark(); go(null, false); }, quit = () => this.stop(), ask = () => { this.hud.setHint(text); this.hud.panel(choices([{ text: '取消', on: quit }, { text: none, on: skip }])); }; ask();
    m.onFound = () => { this.sound.play('pop'); this.hud.setHint('拖一拖對準杯子，再調整大小'); this.hud.panel(cupPanel(m.cup!, this.stage.group.scale.x, (r, hh) => m.resize(r, hh), quit, () => { m.again(); ask(); }, () => { const c = { ...m.cup! }; this.unmark(); go(c, true); })); };
  }
  private mark(kind: 'edge' | 'cup', text: string): Marker { const m = (this.marker = new Marker(kind, this.stage.group, this.aim)); m.onTrace = (p) => this.hud.trace(p); this.hud.setHint(text); this.hud.marking(true);
    const b = this.stage.pet!.brain, e = this.stage.eye, d = Math.hypot(e.x, e.z) || 1; b.act('stand', { goal: { x: (-e.x / d) * 0.8, z: (-e.z / d) * 0.8, stop: 0.1, speed: 1.2 }, face: e }); return m; // it steps back so you can see what you are pointing at
  }
  private unmark(): void { this.marker?.dispose(); this.marker = null; this.hud.marking(false); this.hud.panel(); this.hud.trace([]); }

  private soak(c: Cup, real: boolean): void { this.run(new Bath(this.cast(), c, real), { icon: 'yuzu', text: '放柚子' }); }
  private hug(c: Cup, real: boolean): void { this.run(new Hug(this.cast(), c, real, () => { if (!this.store.focus) this.store.startFocus(this.minutes); this.hud.trickKey({ icon: 'home', text: '回小窩', on: () => this.onHome() }); this.hud.toast('牠睡著了，手機可以放下了'); })); }
  /** At home, or after the page was reloaded: the koala is already asleep on its pot. */
  resumeFocus(): void { if (!this.stage.pet || this.trick) return; this.trick = this.stage.trick = new Hug(this.cast(), { ...spareCup(), x: 0.24, z: 0 }, false, () => {}, true); }
  peek(): void { if (this.trick instanceof Hug) this.trick.peek(); }
  focusDone(): void { if (this.trick instanceof Hug) { const t = this.trick; t.finish(); setTimeout(() => { if (this.trick === t) this.stop(); }, 1800); } }
  private playBag(): void {
    const ear = new Ear(), t = new Herd(this.cast(), ear, this.layers), sack = bag((d) => { t.rub(d); this.sound.play('rustle', 0.05); }); this.run(t); this.hud.panel(sack); this.sound.onPlay = (s) => ear.cover(s);
    const listen = () => { if (ear.on) return; this.hud.setHint('正在打開麥克風'); void ear.open().then(() => { if (this.trick !== t) { ear.close(); return; } this.hud.panel(h('p', { cls: 'ear' }, icon('mic', 22, 2.2), '在聽了。聲音只在手機上判斷，不會存也不會傳出去')); this.hud.trickKey(); this.hud.setHint('拿真的塑膠袋，在手機旁邊搓'); }).catch((e) => { console.warn(e); if (this.trick === t) this.hud.setHint(this.stage.mode === 'ar' ? '開相機時問不了權限，先到「不開相機玩」開一次' : '麥克風打不開，搓畫面上的袋子也一樣'); }); };
    this.hud.trickKey({ icon: 'mic', text: '真的袋子', on: listen });
  }

  /** Touch goes to whatever is asking for it; false lets ordinary petting and tapping through. */
  down(x: number, y: number): boolean { if (this.marker) { this.marker.down({ x, y }); this.holding = this.marker; return true; } if (this.trick?.down?.(x, y)) { this.holding = this.trick; return true; } return false; }
  move(x: number, y: number): void { if (this.holding instanceof Marker) this.holding.move({ x, y }); else this.holding?.move?.(x, y); }
  up(x: number, y: number): void { if (this.holding instanceof Marker) this.holding.up(); else this.holding?.up?.(x, y); this.holding = null; }
  /** The dog's game has its own idea of a throw. */
  toss(side: number, power: number, tap: boolean): boolean { if (!this.trick?.toss) return false; this.trick.toss(side, power, tap); return true; }

  stop(): void { const pet = this.stage.pet; this.unmark(); this.holding = null; this.choosing = false; this.trick?.dispose(); this.trick = this.stage.trick = null; this.view.low = 0; this.sound.onPlay = () => {}; pet?.brain.release(); this.hud.play(false); }
}
