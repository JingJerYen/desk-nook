// Corner read-out for tuning and bug reports. Open the page with ?debug, or hold the date heading.
import type { Quality } from './core/quality';
import type { ArDesk } from './world/ar';
import type { Stage } from './world/stage';
import type { View } from './world/view';
export class Debug {
  private el = document.createElement('pre'); private wait = 0; private from = { x: 0, z: 0 };
  constructor(private view: View, private stage: Stage, private ar: ArDesk, private quality: Quality, root: HTMLElement) { this.el.id = 'debug'; this.el.hidden = !new URLSearchParams(location.search).has('debug'); root.append(this.el); }
  toggle(): void { this.el.hidden = !this.el.hidden; }
  update(dt: number): void {
    if (this.el.hidden || (this.wait -= dt) > 0) return; const every = 0.25; this.wait = every; const b = this.stage.pet?.brain, ball = this.stage.ball, i = this.view.renderer.info.render, n = (v = 0) => v.toFixed(2);
    const speed = b ? Math.hypot(b.x - this.from.x, b.z - this.from.z) / every : 0; if (b) this.from = { x: b.x, z: b.z };
    this.el.textContent = [`fps    ${this.quality.fps.toFixed(0)}  fur ${this.quality.layers}`, `mode   ${this.stage.mode}  ar ${this.ar.phase}`, `pet    ${b?.species} ${b?.mood}`, `pos    ${n(b?.x)} ${n(b?.z)}  speed ${n(speed)}`, `ball   ${ball.state} ${n(ball.x)} ${n(ball.y)} ${n(ball.z)}`, `scale  ${n(this.stage.group.scale.x)}  roam ${n(this.stage.roam)}`, `draws  ${i.calls}  tris ${(i.triangles / 1000).toFixed(0)}k  puffs ${this.stage.effects.live}`].join('\n');
  }
}
