// Little felt hearts, wool fluff, crumbs and stars. A fixed pool: nothing is allocated while playing.
import * as THREE from 'three';
export type Puff = 'heart' | 'fluff' | 'crumb' | 'star' | 'zzz' | 'drop' | 'steam' | 'note';
const SIZE = 32;
function draw(kind: Puff): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d')!; x.translate(48, 48);
  if (kind === 'heart') { x.fillStyle = '#ef7f86'; x.beginPath(); x.moveTo(0, 30); x.bezierCurveTo(-54, -6, -26, -44, 0, -16); x.bezierCurveTo(26, -44, 54, -6, 0, 30); x.fill(); x.setLineDash([6, 5]); x.lineWidth = 3; x.strokeStyle = '#ffd9d9'; x.scale(0.74, 0.74); x.stroke(); }
  if (kind === 'fluff') { for (let i = 0; i < 260; i++) { const a = Math.random() * 6.3, r = Math.random() ** 0.6 * 36; x.strokeStyle = `rgba(255,250,240,${0.25 + Math.random() * 0.4})`; x.beginPath(); x.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); x.quadraticCurveTo(Math.cos(a + 0.4) * r, Math.sin(a + 0.4) * r, Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2); x.stroke(); } }
  if (kind === 'crumb') { x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(0, 0, 18, 13, 0.4, 0, 7); x.fill(); }
  if (kind === 'star') { x.fillStyle = '#f9c93d'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 17 : 40, a = (i * Math.PI) / 5 - Math.PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.lineJoin = 'round'; x.lineWidth = 8; x.strokeStyle = '#f9c93d'; x.stroke(); x.fill(); }
  if (kind === 'zzz') { x.fillStyle = '#7e93c4'; x.font = 'bold 62px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('z', 0, 0); }
  if (kind === 'drop') { x.fillStyle = '#8fd0cf'; x.beginPath(); x.moveTo(0, -34); x.bezierCurveTo(10, -10, 26, 2, 24, 16); x.arc(0, 14, 24, 0, Math.PI); x.bezierCurveTo(-26, 2, -10, -10, 0, -34); x.fill(); x.fillStyle = '#d8f2f0'; x.beginPath(); x.ellipse(-8, 14, 5, 9, 0.3, 0, 7); x.fill(); }
  if (kind === 'steam') { const g = x.createRadialGradient(0, 0, 2, 0, 0, 42); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-48, -48, 96, 96); }
  if (kind === 'note') { x.fillStyle = x.strokeStyle = '#e58b84'; x.lineWidth = 6; x.beginPath(); x.ellipse(-12, 24, 14, 10, -0.4, 0, 7); x.fill(); x.beginPath(); x.moveTo(0, 22); x.lineTo(0, -30); x.quadraticCurveTo(24, -24, 20, -2); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
interface Bit { s: THREE.Sprite; v: THREE.Vector3; t: number; life: number; size: number; fall: number }
export class Effects {
  readonly group = new THREE.Group();
  private mats = {} as Record<Puff, THREE.SpriteMaterial>;
  private pool: Bit[] = [];
  private next = 0; private dyed = new Map<string, THREE.SpriteMaterial>();
  constructor() {
    for (const k of ['heart', 'fluff', 'crumb', 'star', 'zzz', 'drop', 'steam', 'note'] as Puff[]) this.mats[k] = new THREE.SpriteMaterial({ map: draw(k), transparent: true, depthWrite: false });
    for (let i = 0; i < SIZE; i++) { const s = new THREE.Sprite(this.mats.heart); s.visible = false; this.group.add(s); this.pool.push({ s, v: new THREE.Vector3(), t: 1, life: 1, size: 0.1, fall: 0 }); }
  }
  /** Crumbs are drawn white and take the colour of what is being eaten. */
  private crumb(color: string): THREE.SpriteMaterial { let m = this.dyed.get(color); if (!m) { m = this.mats.crumb.clone(); m.color.set(color); this.dyed.set(color, m); } return m; }
  burst(kind: Puff, x: number, y: number, z: number, count: number, spread = 0.25, color = '#c9a06c'): void {
    for (let i = 0; i < count; i++) {
      const b = this.pool[this.next]; this.next = (this.next + 1) % SIZE; const r = () => (Math.random() - 0.5) * 2, light = kind !== 'crumb' && kind !== 'drop';
      b.s.material = kind === 'crumb' ? this.crumb(color) : this.mats[kind]; b.s.visible = true; b.s.position.set(x + r() * spread, y + r() * spread * 0.4, z + r() * spread * 0.5); b.v.set(r() * (kind === 'drop' ? 0.9 : kind === 'steam' ? 0.08 : 0.35), kind === 'drop' ? 1.5 : light ? 0.45 + Math.random() * 0.3 : 0.8, r() * (kind === 'drop' ? 0.9 : 0.2));
      b.t = -i * 0.07; b.life = kind === 'steam' ? 2.2 : light ? 1.3 : 0.55; b.fall = kind === 'steam' ? 0.1 : light ? 0.2 : 4; b.size = { heart: 0.15, fluff: 0.17, crumb: 0.045, star: 0.12, zzz: 0.13, drop: 0.09, steam: 0.42, note: 0.14 }[kind] * (0.8 + Math.random() * 0.4);
    }
  }
  update(dt: number): void {
    for (const b of this.pool) { if (!b.s.visible) continue; b.t += dt; if (b.t >= b.life) { b.s.visible = false; continue; } const k = Math.max(0, b.t / b.life); if (b.t > 0) { b.v.y -= b.fall * dt; b.s.position.addScaledVector(b.v, dt); } b.s.scale.setScalar(b.size * Math.min(1, k * 7) * (k > 0.7 ? (1 - k) / 0.3 : 1) + 1e-4); }
  }
  get live(): number { return this.pool.filter((b) => b.s.visible).length; }
}
