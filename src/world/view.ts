// Renderer, lights and the camera used when AR is off.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { T } from '../tuning';

export type Framing = 'nook' | 'desk' | 'mat';
/** What the view at home takes in: pet heights across the screen, how far to the side it looks, and the screen points that the heading and the controls need. */
export interface Look { wide: number; side: number; above: number; below: number }
const DAY = { sun: '#fff3df', sky: '#ffffff', ground: '#d9b48f', rim: '#cfe2ff' }, NIGHT = { sun: '#e4e4ff', sky: '#e0d6e2', ground: '#b09a9c', rim: '#cfe2ff' }, LAMP = { sun: '#ffd9b0', sky: '#ffe0c2', ground: '#d99a70', rim: '#ffa050' }, tint = new THREE.Color();
export class View {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(T.VIEW_FOV, 1, 0.05, 60);
  readonly sun = new THREE.DirectionalLight(DAY.sun, 2.5); readonly sky = new THREE.HemisphereLight(DAY.sky, DAY.ground, 0.75); readonly rim = new THREE.DirectionalLight(DAY.rim, 0.9);
  private framing: Framing = 'nook'; private point = new THREE.Vector3();
  private follow = new THREE.Vector2(); private sunk = 0;
  /** How far below the desk top to look, for things that fall off it. */
  low = 0;
  private home: Look = { wide: T.NOOK_WIDTH, side: 0, above: T.NOOK_ABOVE_PX, below: T.NOOK_BELOW_PX }; private want: Look = { ...this.home };

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.xr.enabled = true; this.renderer.xr.setReferenceSpaceType('local');
    const pmrem = new THREE.PMREMGenerator(this.renderer); this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose();
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.radius = 5; this.scene.add(this.sun, this.sun.target, this.sky, this.rim); this.mood(0, null);
    addEventListener('resize', () => this.resize()); this.resize();
  }
  resize(): void { if (this.renderer.xr.isPresenting) return; const w = innerWidth, h = innerHeight; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.aim(); }

  /** Shadow map bounds live in world units, so they must follow the stage's size and place. */
  lightStage(stage: THREE.Object3D, reach: number): void {
    const s = stage.scale.x, c = this.sun.shadow.camera, p = stage.position;
    this.sun.position.set(p.x - 2.2 * s, p.y + 4.2 * s, p.z + 2.4 * s); this.sun.target.position.copy(p);
    c.left = c.bottom = -reach * s; c.right = c.top = reach * s; c.near = 0.5 * s; c.far = 10 * s; c.updateProjectionMatrix(); this.sun.shadow.normalBias = 0.02 * s; this.sun.shadow.bias = -0.0008;
  }
  /** `night` runs from 0 to 1. `lamp` is the way from the middle of the stage to a lamp that is on, and how bright it is: the light from behind turns warm and comes from there. A real lamp light would make every hair of wool slower to draw. */
  mood(night: number, lamp: { x: number; y: number; z: number; k: number } | null): void {
    const k = lamp ? lamp.k * (0.2 + 0.8 * night) : 0, mix = (l: THREE.Color, part: keyof typeof DAY) => l.set(DAY[part]).lerp(tint.set(NIGHT[part]), night).lerp(tint.set(LAMP[part]), k * 0.75), dim = (day: number, dark: number, lit: number) => { const v = day + (dark - day) * night; return v + (lit - v) * k; };
    mix(this.sun.color, 'sun'); mix(this.sky.color, 'sky'); mix(this.sky.groundColor, 'ground'); mix(this.rim.color, 'rim'); this.sun.intensity = dim(2.5, 0.25, 0.45); this.sky.intensity = dim(0.75, 0.71, 0.86); this.rim.intensity = dim(0.9, 0.27, 2.2); this.scene.environmentIntensity = dim(0.45, 0.22, 0.24);
    this.rim.position.set(3, 2.4, -3); if (lamp) this.rim.position.lerp(this.point.set(lamp.x, lamp.y, lamp.z), k);
  }
  /** Frames the home another way, at once or gliding there. */
  look(to: Look, jump = false): void { this.want = to; if (jump) { this.home = { ...to }; if (this.framing === 'nook') this.aim(); } }
  glide(dt: number): void {
    if (this.framing !== 'nook') return; const { home, want } = this, k = 1 - Math.exp(-T.GLIDE * dt); let far = 0; for (const key of ['wide', 'side', 'above', 'below'] as const) { const d = want[key] - home[key]; home[key] += d * k; far = Math.max(far, Math.abs(d) / (key === 'above' || key === 'below' ? 200 : 1)); }
    if (far > 1e-9) { if (far < 0.001) Object.assign(home, want); this.aim(); }
  }
  frame(f: Framing): void { this.framing = f; this.follow.set(0, 0); this.sunk = 0; this.aim(); }
  track(x: number, z: number, dt: number): void { this.sunk += (this.low - this.sunk) * (1 - Math.exp(-3 * dt)); this.follow.lerp(new THREE.Vector2(x, z).multiplyScalar(T.DESK_FOLLOW), 1 - Math.exp(-3 * dt)); this.aim(); }

  private aim(): void {
    const nook = this.framing === 'nook', c = this.camera, w = Math.min(innerWidth, 560), h = innerHeight, half = Math.tan(THREE.MathUtils.degToRad(T.VIEW_FOV / 2));
    if (this.framing === 'mat') { const px = Math.min(w / T.MAT_WIDTH, (h - T.MAT_BELOW_PX) / 1.75), d = h / px / 2 / half, a = T.MAT_PITCH, y = T.MAT_MIDDLE; c.position.set(0, y + Math.sin(a) * d, Math.cos(a) * d); c.lookAt(0, y, 0); c.updateMatrixWorld(); return; }
    // At home the pet must fit between the heading and the controls, so size it by whichever is tighter: width or height.
    const px = nook ? Math.min(w / this.home.wide, (h - this.home.below - this.home.above) / 1.1) : w / T.DESK_WIDTH, tall = h / Math.max(60, px), d = tall / 2 / half, pitch = nook ? 0.24 : 0.5;
    const ty = nook ? (0.5 - this.home.below / h) * tall : 0.45 - tall * 0.05 - this.sunk, tx = nook ? this.home.side : this.follow.x, tz = nook ? 0 : this.follow.y;
    c.position.set(tx, ty + Math.sin(pitch) * d, tz + Math.cos(pitch) * d); c.lookAt(tx, ty, tz); c.updateMatrixWorld();
  }
  /** The camera the player is really looking through, in or out of AR. */
  get eye(): THREE.PerspectiveCamera { if (!this.renderer.xr.isPresenting) return this.camera; const x = this.renderer.xr.getCamera(); return x.cameras[0] ?? this.camera; }
  ray(px: number, py: number, out: THREE.Ray): THREE.Ray {
    const e = this.eye; out.origin.setFromMatrixPosition(e.matrixWorld);
    out.direction.copy(this.point.set((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2, 0.5).applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)).sub(out.origin).normalize(); return out;
  }
  /** World point to CSS pixels; null when behind the camera. */
  toScreen(p: THREE.Vector3): { x: number; y: number } | null {
    const e = this.eye, v = this.point.copy(p).applyMatrix4(e.matrixWorldInverse); if (v.z > 0) return null; v.applyMatrix4(e.projectionMatrix); return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight };
  }
}
