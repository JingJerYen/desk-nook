// The WebXR side: open the camera, find a desk, pin the stage to it, and keep it pinned.
import * as THREE from 'three';
import { landingRing } from './props';
import type { Stage } from './stage';
import type { View } from './view';

export type Phase = 'off' | 'searching' | 'ready' | 'placed';
export class ArDesk {
  phase: Phase = 'off';
  scale = 0.18;
  onPhase: (p: Phase) => void = () => {};
  /** Set when the player asks for a photo; runs inside the next frame, the only time the camera image exists. */
  onFrame: ((frame: XRFrame, space: XRReferenceSpace) => void) | null = null;
  private ring = landingRing();
  private session: XRSession | null = null;
  private source: XRHitTestSource | null = null;
  private wanted = false;
  private anchor: XRAnchor | null = null;
  private offset = new THREE.Matrix4(); private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = new THREE.Vector3(); private p = new THREE.Vector3();
  private seen = 0; private lost = 0;

  constructor(private view: View, private stage: Stage) { this.ring.visible = false; view.scene.add(this.ring); }
  static async supported(): Promise<boolean> { try { return (await navigator.xr?.isSessionSupported('immersive-ar')) ?? false; } catch { return false; } }

  /** Must be called straight from a tap, or the browser refuses to open the camera. */
  async start(overlay: HTMLElement): Promise<void> {
    const session = await navigator.xr!.requestSession('immersive-ar', { requiredFeatures: ['hit-test', 'dom-overlay'], optionalFeatures: ['anchors', 'camera-access'], domOverlay: { root: overlay } });
    this.session = session; session.addEventListener('end', () => this.ended());
    await this.view.renderer.xr.setSession(session);
    const viewer = await session.requestReferenceSpace('viewer'); this.source = (await session.requestHitTestSource!({ space: viewer })) ?? null;
    this.search();
  }
  stop(): void { void this.session?.end().catch(() => {}); }
  get hasCamera(): boolean { return (this.session as { enabledFeatures?: string[] } | null)?.enabledFeatures?.includes('camera-access') ?? false; }

  search(): void { this.anchor?.delete?.(); this.anchor = null; this.stage.group.visible = false; this.wanted = false; this.seen = this.lost = 0; this.set('searching'); }
  /** Ask to pin the stage where the ring is. Anchors can only be made inside a frame, so the next one does it. */
  place(): boolean { this.wanted = this.phase === 'ready'; return this.wanted; }
  private pin(hit: XRHitTestResult): void {
    const g = this.stage.group; this.wanted = false; g.position.copy(this.ring.position); g.rotation.set(0, this.ring.rotation.y, 0); g.scale.setScalar(this.scale); g.visible = true; this.ring.visible = false; this.lit();
    hit.createAnchor?.()?.then((a) => { if (this.phase !== 'placed' || !a) { a?.delete(); return; } this.anchor = a; this.offset.identity(); this.offset.elements[15] = 0; }).catch(() => { /* no anchors on this phone: the session's own tracking still holds the spot */ });
    this.set('placed');
  }
  resize(scale: number): void { this.scale = scale; if (this.phase === 'placed') { this.stage.group.scale.setScalar(scale); this.lit(); } }
  private lit(): void { this.view.lightStage(this.stage.group, Math.min(2.8, this.stage.roam + 0.9)); }

  update(frame: XRFrame | undefined, dt: number): void {
    const space = this.view.renderer.xr.getReferenceSpace(); if (!frame || !space || this.phase === 'off') return;
    if (this.phase === 'searching' || this.phase === 'ready') this.seek(frame, space, dt); else if (this.anchor) this.hold(frame, space);
    if (this.onFrame) { const f = this.onFrame; this.onFrame = null; f(frame, space); }
  }
  private seek(frame: XRFrame, space: XRReferenceSpace, dt: number): void {
    let found = false;
    for (const h of this.source ? frame.getHitTestResults(this.source) : []) {
      const pose = h.getPose(space); if (!pose) continue; this.m.fromArray(pose.transform.matrix); const e = this.m.elements; if (!(e[5] > 0.9) || !Number.isFinite(e[12] + e[13] + e[14])) continue; // only level surfaces, and never a broken reading: the ring glides from its last spot, so one bad number would stick
      this.m.decompose(this.p, this.q, this.s); found = true; const eye = this.view.eye.matrixWorld.elements;
      if (this.ring.visible) this.ring.position.lerp(this.p, 1 - Math.exp(-14 * dt)); else this.ring.position.copy(this.p);
      this.ring.rotation.y = Math.atan2(eye[12] - this.p.x, eye[14] - this.p.z); this.ring.scale.setScalar(this.scale); if (this.wanted) { this.pin(h); return; } break;
    }
    this.seen = found ? this.seen + dt : 0; this.lost = found ? 0 : this.lost + dt; if (found) this.ring.visible = true;
    if (this.seen > 0.25 && this.phase === 'searching') this.set('ready'); if (this.lost > 0.6 && this.phase === 'ready') { this.ring.visible = false; this.set('searching'); }
  }
  /** As the phone learns the room better the anchor shifts; carry the stage along with it. */
  private hold(frame: XRFrame, space: XRReferenceSpace): void {
    const pose = frame.getPose(this.anchor!.anchorSpace, space); if (!pose) return; const g = this.stage.group; this.m.fromArray(pose.transform.matrix);
    if (this.offset.elements[15] === 0) { g.updateMatrixWorld(); this.offset.copy(this.m).invert().multiply(new THREE.Matrix4().compose(g.position, g.quaternion, new THREE.Vector3(1, 1, 1))); return; }
    this.m.multiply(this.offset).decompose(this.p, this.q, this.s); if (g.position.distanceToSquared(this.p) > 1e-8) { g.position.copy(this.p); this.lit(); } g.quaternion.copy(this.q);
  }
  private ended(): void { this.session = null; this.source = null; this.anchor = null; this.onFrame = null; this.ring.visible = false; this.set('off'); }
  private set(p: Phase): void { this.phase = p; this.onPhase(p); }
}
