// Watches the frame rate and trades fur layers for smoothness on slower phones.
import { T } from '../tuning';
export class Quality {
  fps = 60; layers: number = 12;
  onChange: (layers: number) => void = () => {};
  private settle = 1.5; private ceiling: number = T.FUR_LAYERS_MAX;
  frame(dt: number): void {
    if (dt <= 0 || dt > 0.5) return; this.fps += (1 / dt - this.fps) * Math.min(1, dt * 2); this.settle -= dt; if (this.settle > 0) return;
    let n = this.layers; if (this.fps < T.FPS_LOW) { this.ceiling = Math.max(T.FUR_LAYERS_MIN, n - 1); n -= 2; } else if (this.fps > T.FPS_HIGH && n < this.ceiling) n += 1;
    n = Math.min(this.ceiling, Math.max(T.FUR_LAYERS_MIN, n)); this.settle = 1; if (n !== this.layers) { this.layers = n; this.onChange(n); }
  }
}
