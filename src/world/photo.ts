// Takes a picture. Off-camera: copy the canvas. In AR: lay the scene over the phone's own camera image.
import * as THREE from 'three';
import type { View } from './view';

const toJpeg = (c: HTMLCanvasElement) => new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.92));
function sheet(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; }

// The same curve as THREE.NeutralToneMapping, which only runs when drawing to the screen.
const NEUTRAL = 'vec3 neutral(vec3 c){float x=min(c.r,min(c.g,c.b));c-=x<.08?x-6.25*x*x:.04;float k=max(c.r,max(c.g,c.b));if(k<.76)return c;float n=1.-.0576/(k-.52);c*=n/k;return mix(c,vec3(n),1.-1./(.15*(k-n)+1.));}\n';

export function snapCanvas(view: View, background: string): Promise<Blob | null> {
  view.renderer.render(view.scene, view.camera); const src = view.renderer.domElement, [c, x] = sheet(src.width, src.height); x.fillStyle = background; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0); return toJpeg(c);
}

/** Call only inside an XR frame. Returns null when this phone does not share its camera image. */
export function snapAr(view: View, frame: XRFrame, space: XRReferenceSpace): Promise<Blob | null> | null {
  const xr = view.renderer.xr as THREE.WebXRManager & { getCameraTexture?(c: unknown): THREE.Texture | undefined };
  const seen = frame.getViewerPose(space)?.views[0] as (XRView & { camera?: { width: number; height: number } }) | undefined, image = seen?.camera && xr.getCameraTexture?.(seen.camera); if (!seen?.camera || !image) return null;
  const k = Math.min(1, 1920 / Math.max(seen.camera.width, seen.camera.height)), w = Math.round(seen.camera.width * k), h = Math.round(seen.camera.height * k), r = view.renderer;
  const layer = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }), out = new THREE.WebGLRenderTarget(w, h);
  const cam = new THREE.PerspectiveCamera(); cam.matrixAutoUpdate = false; cam.matrix.copy(view.eye.matrixWorld); cam.projectionMatrix.copy(view.eye.projectionMatrix); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(true);
  const mix = new THREE.ShaderMaterial({
    depthTest: false, uniforms: { real: { value: image }, pets: { value: layer.texture } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `${NEUTRAL}uniform sampler2D real,pets;varying vec2 u;void main(){vec4 p=texture2D(pets,u);vec3 c=neutral(p.a>0.?p.rgb/p.a:vec3(0.));c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(mix(texture2D(real,u).rgb,clamp(c,0.,1.),p.a),1.);}`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mix), flat = new THREE.Scene(); quad.frustumCulled = false; flat.add(quad);
  const before = r.getRenderTarget(), env = view.scene.background; xr.enabled = false; view.scene.background = null;
  r.setRenderTarget(layer); r.setClearColor(0, 0); r.clear(); r.render(view.scene, cam); r.setRenderTarget(out); r.render(flat, cam);
  const px = new Uint8Array(w * h * 4); r.readRenderTargetPixels(out, 0, 0, w, h, px); r.setRenderTarget(before); xr.enabled = true; view.scene.background = env; layer.dispose(); out.dispose(); mix.dispose(); quad.geometry.dispose();
  const [c, x] = sheet(w, h), d = x.createImageData(w, h); for (let y = 0; y < h; y++) d.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); x.putImageData(d, 0, 0); return toJpeg(c);
}
