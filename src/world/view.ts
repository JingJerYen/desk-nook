// Renderer, lights and the camera used when AR is off.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { T } from '../tuning';

export type Framing = 'nook' | 'desk' | 'mat';
export class View {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(T.VIEW_FOV, 1, 0.05, 60);
  readonly sun = new THREE.DirectionalLight('#fff3df', 2.5);
  private framing: Framing = 'nook';
  private follow = new THREE.Vector2(); private sunk = 0;
  /** How far below the desk top to look, for things that fall off it. */
  low = 0;
  /** Pet heights that must fit across the screen at home; more when it shares the rug with something. */
  nookWidth: number = T.NOOK_WIDTH;
  /** Screen points taken by controls below the pet at home. The dressing screen needs more than the nook. */
  nookBelow: number = T.NOOK_BELOW_PX; nookAbove: number = T.NOOK_ABOVE_PX;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.xr.enabled = true; this.renderer.xr.setReferenceSpaceType('local');
    const pmrem = new THREE.PMREMGenerator(this.renderer); this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.45; pmrem.dispose();
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.radius = 5; this.scene.add(this.sun, this.sun.target, new THREE.HemisphereLight('#ffffff', '#d9b48f', 0.75)); const rim = new THREE.DirectionalLight('#cfe2ff', 0.9); rim.position.set(3, 2.4, -3); this.scene.add(rim);
    addEventListener('resize', () => this.resize()); this.resize();
  }
  resize(): void { if (this.renderer.xr.isPresenting) return; const w = innerWidth, h = innerHeight; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.aim(); }

  /** Shadow map bounds live in world units, so they must follow the stage's size and place. */
  lightStage(stage: THREE.Object3D, reach: number): void {
    const s = stage.scale.x, c = this.sun.shadow.camera, p = stage.position;
    this.sun.position.set(p.x - 2.2 * s, p.y + 4.2 * s, p.z + 2.4 * s); this.sun.target.position.copy(p);
    c.left = c.bottom = -reach * s; c.right = c.top = reach * s; c.near = 0.5 * s; c.far = 10 * s; c.updateProjectionMatrix(); this.sun.shadow.normalBias = 0.02 * s; this.sun.shadow.bias = -0.0008;
  }
  frame(f: Framing): void { this.framing = f; this.follow.set(0, 0); this.sunk = 0; this.aim(); }
  track(x: number, z: number, dt: number): void { this.sunk += (this.low - this.sunk) * (1 - Math.exp(-3 * dt)); this.follow.lerp(new THREE.Vector2(x, z).multiplyScalar(T.DESK_FOLLOW), 1 - Math.exp(-3 * dt)); this.aim(); }

  private aim(): void {
    const nook = this.framing === 'nook', c = this.camera, w = Math.min(innerWidth, 560), h = innerHeight, half = Math.tan(THREE.MathUtils.degToRad(T.VIEW_FOV / 2));
    if (this.framing === 'mat') { const px = Math.min(w / T.MAT_WIDTH, (h - T.MAT_BELOW_PX) / 1.75), d = h / px / 2 / half, a = T.MAT_PITCH, y = T.MAT_MIDDLE; c.position.set(0, y + Math.sin(a) * d, Math.cos(a) * d); c.lookAt(0, y, 0); c.updateMatrixWorld(); return; }
    // At home the pet must fit between the heading and the controls, so size it by whichever is tighter: width or height.
    const px = nook ? Math.min(w / this.nookWidth, (h - this.nookBelow - this.nookAbove) / 1.1) : w / T.DESK_WIDTH, tall = h / Math.max(60, px), d = tall / 2 / half, pitch = nook ? 0.24 : 0.5;
    const ty = nook ? (0.5 - this.nookBelow / h) * tall : 0.45 - tall * 0.05 - this.sunk, tx = nook ? 0 : this.follow.x, tz = nook ? 0 : this.follow.y;
    c.position.set(tx, ty + Math.sin(pitch) * d, tz + Math.cos(pitch) * d); c.lookAt(tx, ty, tz); c.updateMatrixWorld();
  }
  /** The camera the player is really looking through, in or out of AR. */
  get eye(): THREE.PerspectiveCamera { if (!this.renderer.xr.isPresenting) return this.camera; const x = this.renderer.xr.getCamera(); return x.cameras[0] ?? this.camera; }
  private point = new THREE.Vector3();
  ray(px: number, py: number, out: THREE.Ray): THREE.Ray {
    const e = this.eye; out.origin.setFromMatrixPosition(e.matrixWorld);
    out.direction.copy(this.point.set((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2, 0.5).applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)).sub(out.origin).normalize(); return out;
  }
  /** World point to CSS pixels; null when behind the camera. */
  toScreen(p: THREE.Vector3): { x: number; y: number } | null {
    const e = this.eye, v = this.point.copy(p).applyMatrix4(e.matrixWorldInverse); if (v.z > 0) return null; v.applyMatrix4(e.projectionMatrix); return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight };
  }
}
