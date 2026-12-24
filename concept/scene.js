// Renders posed pets in one of three candidate looks: felt (A), vinyl (B), sticker (C).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mesh, field, ell, box } from './sdf.js';
import { PETS } from './pets.js';

const NOISE = `
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const toneFor = { felt: { sat: .92, mul: 1 }, vinyl: { sat: 1.18, mul: 1.02 }, sticker: { sat: 1.1, mul: 1.06 } };
let grad;
function toonRamp() {
  if (grad) return grad;
  const d = new Uint8Array([168, 168, 238, 255]);
  grad = new THREE.DataTexture(d, 4, 1, THREE.RedFormat); grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true; return grad;
}
function tint(color, style) { const c = new THREE.Color(color), h = {}; c.getHSL(h); const t = toneFor[style]; return c.setHSL(h.h, Math.min(1, h.s * t.sat), Math.min(1, h.l * t.mul)); }

export function material(style, color, o = {}) {
  const base = { color: color ? tint(color, style) : 0xffffff, vertexColors: !color };
  if (style === 'felt') return new THREE.MeshStandardMaterial({ ...base, roughness: o.rough ?? .95, envMapIntensity: .55 });
  if (style === 'vinyl') return new THREE.MeshPhysicalMaterial({ ...base, roughness: o.rough ?? .42, clearcoat: .55, clearcoatRoughness: .22, sheen: .5, sheenRoughness: .5, sheenColor: new THREE.Color('#ffd9c4'), envMapIntensity: .8 });
  return new THREE.MeshToonMaterial({ ...base, gradientMap: toonRamp() });
}
function shells(geo, group, len = .026, count = 20, dens = 120) {
  for (let i = 1; i <= count; i++) {
    const s = i / count, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: .6 });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = 'attribute float aFur;varying float vF;varying vec3 vObj;\n' + NOISE + sh.vertexShader.replace('#include <begin_vertex>', `
        vec3 cw=vec3(vn(position*26.),vn(position*26.+7.3),vn(position*26.+13.1))-.5;
        vF=aFur; float ln=${len.toFixed(4)}*aFur*(.6+.8*vn(position*9.));
        vec3 transformed=position+normal*ln*${s.toFixed(4)}+aFur*(cw*.04+vec3(0.,-.005,0.))*${(s * s).toFixed(4)}; vObj=position+cw*.02*${s.toFixed(4)};`);
      sh.fragmentShader = 'varying float vF;varying vec3 vObj;\n' + NOISE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float a=vn(vObj*${dens.toFixed(1)})*.62+vn(vObj*${(dens * 2.1).toFixed(1)}+3.)*.38;
        if(a<${(.30 + .42 * s).toFixed(4)}) discard; if(vF<.12) discard;
        diffuseColor.rgb*=${(.74 + .34 * s).toFixed(4)}*(.9+.2*vn(vObj*40.));`);
    };
    m.customProgramCacheKey = () => 'sh' + i + len + dens;
    const me = new THREE.Mesh(geo, m); me.receiveShadow = true; group.add(me);
  }
}
function hull(geo, off, color, order) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position+normal*${off.toFixed(4)};`); };
  m.customProgramCacheKey = () => 'hull' + off;
  if (order < 0) m.depthWrite = false; const me = new THREE.Mesh(geo, m); me.renderOrder = order; return me;
}
const INK = '#3b2a35';
export function part(style, geo, color, o = {}) {
  const g = new THREE.Group(), m = new THREE.Mesh(geo, material(style, color, o)); m.castShadow = true; m.receiveShadow = style !== 'sticker'; g.add(m);
  if (style === 'sticker' && !o.plain) { g.add(hull(geo, o.ink ?? .011, INK, 0)); if (!o.noWhite) g.add(hull(geo, o.white ?? .05, '#ffffff', -1)); }
  return g;
}
const sph = (r, sx = 1, sy = 1, sz = 1) => { const g = new THREE.SphereGeometry(r, 36, 28); g.scale(sx, sy, sz); return g; };
const tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, r, 8);
const glossy = (style, color) => style === 'sticker' ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshPhysicalMaterial({ color, roughness: .12, clearcoat: 1, envMapIntensity: 1.1 });

export function buildPet(name, style, o = {}) {
  const d = PETS[name](o), g = new THREE.Group(), f = field(d.parts);
  const [bx, by, bz] = d.blush; d.paints.push({ shape: ell([bx, by, bz], [.055, .036, .07], '', { mir: true }), col: style === 'sticker' ? '#ff8f8f' : '#f08a80', soft: style === 'sticker' ? .004 : .03, a: style === 'sticker' ? .8 : .5 });
  const geo = mesh(d.parts, d.paints, o.res || 120);
  const c = geo.attributes.color, t = new THREE.Color();
  for (let i = 0; i < c.count; i++) { const h = {}; t.setRGB(c.getX(i), c.getY(i), c.getZ(i)).getHSL(h); t.setHSL(h.h, Math.min(1, h.s * toneFor[style].sat), Math.min(1, h.l * toneFor[style].mul)); c.setXYZ(i, t.r, t.g, t.b); }
  { const P = geo.attributes.position, F = new Float32Array(P.count), feats = d.eyes.map((e) => [e.x, e.y, e.z, e.r * 1.0, e.r * 1.9]);
    if (d.nose) feats.push([0, d.nose.c[1], d.nose.c[2], d.nose.r[0] * .8, d.nose.r[0] * .8 + .05]); if (d.mouth) feats.push([0, d.mouth.y, d.mouth.z, d.mouth.w * .75, d.mouth.w + .035]); if (d.nostril) feats.push([d.nostril[0], d.nostril[1], d.nostril[2], .03, .07]);
    for (let i = 0; i < P.count; i++) { let m = 1; for (const [x, y, z, a, b] of feats) { const q = Math.hypot(Math.abs(P.getX(i)) - x, P.getY(i) - y, (P.getZ(i) - z) * .5), t = Math.min(1, Math.max(0, (q - a) / (b - a))); m = Math.min(m, t * t * (3 - 2 * t)); } F[i] = m; }
    geo.setAttribute('aFur', new THREE.BufferAttribute(F, 1)); }
  const body = new THREE.Mesh(geo, material(style)); body.castShadow = true; body.receiveShadow = style !== 'sticker'; g.add(body);
  if (style === 'felt') shells(geo, g, o.fur ?? .026);
  if (style === 'sticker') { g.add(hull(geo, .011, INK, 0)); g.add(hull(geo, .05, '#ffffff', -1)); }
  const surf = (x, y, z0 = .8) => { let z = z0; for (let i = 0; i < 80; i++) { const e = f(x, y, z); if (e < .0008) break; z -= e * .8; } return z; };
  const lift = style === 'felt' ? .004 : 0;
  for (const e of d.eyes) for (const s of [1, -1]) {
    const eg = new THREE.Group(), z = e.side ? e.z : surf(e.x, e.y) - e.r * (e.sleepy ? .16 : .3);
    eg.position.set(e.x * s, e.y, z + lift); eg.rotation.y = s * (e.side ?? e.yaw ?? .32);
    const closed = o.eyes === 'closed' || (o.eyes === 'happy');
    if (closed) {
      const up = o.eyes === 'happy' ? 1 : -1, r = e.r * 1.05;
      eg.add(new THREE.Mesh(tube([[-r, -up * r * .35, .012], [-r * .5, up * r * .35, .034], [0, up * r * .55, .04], [r * .5, up * r * .35, .034], [r, -up * r * .35, .012]], .0095), glossy(style, '#35262a')));
    } else {
      const ball = new THREE.Mesh(sph(e.r, 1, 1.12, .62), glossy(style, '#2a1c22')); eg.add(ball);
      const w = new THREE.MeshBasicMaterial({ color: '#fff' });
      const h1 = new THREE.Mesh(sph(e.r * .3, 1, 1, .5), w); h1.position.set(-e.r * .3 + (s < 0 ? e.r * .0 : 0), e.r * .42, e.r * .5); eg.add(h1);
      const h2 = new THREE.Mesh(sph(e.r * .14, 1, 1, .5), w); h2.position.set(e.r * .34, -e.r * .32, e.r * .54); eg.add(h2);
      if (e.sleepy) { const lg = new THREE.SphereGeometry(e.r * 1.16, 30, 20, 0, 6.2832, 0, 1.12); lg.scale(1, 1.12, .75); const lid = new THREE.Mesh(lg, material(style, d.lid)); lid.material.side = THREE.DoubleSide; lid.rotation.set(-.12, 0, -s * -.02); eg.add(lid); }
    }
    g.add(eg);
  }
  if (d.nose) { const n = d.nose, m = new THREE.Mesh(sph(1, ...n.r), glossy(style, n.col)); m.position.set(n.c[0], n.c[1], surf(0, n.c[1]) + lift * .8); g.add(m); if (n.r[0] > .04) { const h = new THREE.Mesh(sph(1, n.r[0] * .28, n.r[1] * .16, .006), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .75 })); h.position.set(-n.r[0] * .25, n.c[1] + n.r[1] * .45, m.position.z + n.r[2] * .88); g.add(h); } }
  if (d.nostril) for (const s of [1, -1]) { const [x, y] = d.nostril, m = new THREE.Mesh(sph(1, .015, .012, .01), glossy(style, '#24150f')); m.position.set(x * s, y, surf(x, y) + lift); g.add(m); }
  { const { y, w, open } = d.mouth, ink = glossy(style, '#4a2b2b'), Z = (x, yy) => surf(Math.abs(x), yy) + lift + .003;
    if (open || o.eyes === 'happy') { const k = w * .75, sh = new THREE.Mesh(sph(1, k, k * .85, .02), glossy(style, '#7a2d33')); sh.position.set(0, y - .012, Z(0, y - .012) - .004); sh.rotation.x = .25; g.add(sh); const tg = new THREE.Mesh(sph(1, k * .66, k * .55, .018), material(style, '#f28a8a', { rough: .4 })); tg.position.set(0, y - .028, Z(0, y - .028) + .004); tg.rotation.x = .25; g.add(tg); }
    for (const s of [1, -1]) { const p = [[0, y + .012], [s * w * .3, y - w * .22], [s * w * .75, y - w * .2], [s * w, y + w * .12]].map(([x, yy]) => [x, yy, Z(x, yy)]); g.add(new THREE.Mesh(tube(p, .0065), ink)); } }
  if (d.whisk) for (const s of [1, -1]) for (const q of [0, 1]) { const y = .565 - q * .035; g.add(new THREE.Mesh(tube([[s * .19, y, surf(.19, y) + lift], [s * .33, y + .008 - q * .02, .3], [s * .45, y + .01 - q * .045, .24]], .0036), new THREE.MeshBasicMaterial({ color: style === 'sticker' ? INK : '#fffaf2' }))); }
  if (d.brow) for (const s of [1, -1]) { const b = d.brow, m = new THREE.Mesh(sph(1, .026, .014, .012), material(style, b.col)); m.position.set(b.x * s, b.y, surf(b.x, b.y) + lift); m.rotation.z = s * -.2; g.add(m); }
  if (d.collar && !o.noCollar) { const c2 = part(style, new THREE.TorusGeometry(.222, .028, 14, 48), d.collar, { noWhite: true }); c2.rotation.x = Math.PI / 2 - .12; c2.position.set(0, .375, -.02); c2.scale.set(1.04, 1, 1); g.add(c2); const t2 = part(style, sph(.042, 1, 1, .5), '#ffcf4a', { rough: .3, noWhite: true }); t2.position.set(0, .325, .225); g.add(t2); }
  if (d.yuzu && !o.noYuzu) { const y = yuzu(style); y.position.set(d.yuzu[0], d.yuzu[1] + .055, d.yuzu[2]); g.add(y); }
  if (d.leaf && !o.noLeaf) { const s = sprig(style); s.position.set(-.03, .2, .305); s.scale.setScalar(.82); s.rotation.set(.1, 0, -.75); g.add(s); }
  if (d.tuft) { const tm = o.tuftCol || '#e19a4e'; [[0, .59, .2, -.5, .0], [.035, .58, .19, -.4, -.5], [-.035, .58, .19, -.4, .5]].forEach(([x, y, z, rx, rz]) => { const co = new THREE.ConeGeometry(.034, .13, 12); const m = part(style, co, tm, { noWhite: true, ink: .007 }); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); g.add(m); }); }
  return g;
}
export function yuzu(style, r = .085) { const g = new THREE.Group(); g.add(part(style, sph(r, 1, .88, 1), '#ffc02e', { rough: .55 })); const st = part(style, new THREE.CylinderGeometry(.007, .009, .03, 8), '#5d7a35', { noWhite: true, ink: .005 }); st.position.y = r * .88; g.add(st); const l = leaf(style, .11, '#5fa046'); l.position.set(.012, r * .92, 0); l.rotation.set(0, .5, .25); g.add(l); return g; }
export function leaf(style, len, col) { const g = sph(1, len / 2, .008, len * .22); g.translate(len / 2, 0, 0); return part(style, g, col, { noWhite: true, ink: .006 }); }
export function sprig(style) { const g = new THREE.Group(); g.add(part(style, tube([[-.02, -.1, 0], [0, .08, .01], [.02, .26, 0]], .011), '#7a6a45', { ink: .006 })); [[.0, .26, 0, 1.4], [.0, .2, 0, .5], [0, .2, 0, 2.6], [0, .11, 0, .3], [-.01, .1, 0, 2.85]].forEach(([x, y, z, rz], i) => { const l = leaf(style, .17, i % 2 ? '#79a98a' : '#8fbf9c'); l.position.set(x, y, z); l.rotation.set(1.2, 0, 0); const w = new THREE.Group(); w.position.set(x, y, z); l.position.set(0, 0, 0); w.add(l); w.rotation.z = rz; g.add(w); }); return g; }

let R;
export async function shoot({ style, w, h, dpr = 1, cam, pets = [], extra, occluders = [], sun = [-2.2, 4.2, 2.4], bg = null, shadow = .34, expo = 1, ground = 0 }) {
  if (!R) { R = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); document.body.appendChild(R.domElement); }
  R.setPixelRatio(dpr); R.setSize(w, h); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.setClearColor(0, 0);
  R.toneMapping = style === 'sticker' ? THREE.NoToneMapping : THREE.NeutralToneMapping; R.toneMappingExposure = expo;
  const S = new THREE.Scene(); if (bg) S.background = new THREE.Color(bg);
  const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = style === 'vinyl' ? .62 : .45;
  const C = new THREE.PerspectiveCamera(cam.fov, w / h, .05, 60); C.position.set(...cam.pos); C.lookAt(...cam.target); if (cam.shift) C.setViewOffset(w, h, cam.shift[0] * w, cam.shift[1] * h, w, h);
  const L = new THREE.DirectionalLight('#fff3e2', style === 'sticker' ? 2.1 : 2.5); L.position.set(...sun).multiplyScalar(1.6); L.castShadow = true; L.shadow.mapSize.set(2048, 2048);
  const q = 3.2; Object.assign(L.shadow.camera, { left: -q, right: q, top: q, bottom: -q, near: .1, far: 20 }); L.shadow.radius = style === 'sticker' ? 1.5 : 9; L.shadow.blurSamples = 20; L.shadow.normalBias = .012; S.add(L);
  S.add(new THREE.HemisphereLight('#fff', '#d9b48f', style === 'sticker' ? 1.75 : .75));
  if (style !== 'sticker') { const rim = new THREE.DirectionalLight('#cfe2ff', .9); rim.position.set(3, 2.4, -3); S.add(rim); }
  const under = (m) => { m.transparent = false; m.depthWrite = false; m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; return m; };
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), under(new THREE.ShadowMaterial({ opacity: shadow, color: '#2a1608' }))); gm.rotation.x = -Math.PI / 2; gm.position.y = ground; gm.receiveShadow = true; gm.renderOrder = -5; S.add(gm);
  for (const p of pets) {
    const g = p.make ? p.make(style) : buildPet(p.name, style, p); g.position.set(...(p.pos || [0, 0, 0])); const s = p.scale || 1; g.scale.setScalar(s); g.rotation.set(...(p.rot || [0, 0, 0])); S.add(g);
    if (!p.noAO) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 8, 64, 64, 64); gr.addColorStop(0, 'rgba(30,14,6,.62)'); gr.addColorStop(.55, 'rgba(30,14,6,.3)'); gr.addColorStop(1, 'rgba(30,14,6,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const a = new THREE.Mesh(new THREE.PlaneGeometry((p.ao || .95) * s, (p.ao || .95) * s), under(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }))); a.rotation.x = -Math.PI / 2; a.position.set(g.position.x, ground + .003, g.position.z); a.renderOrder = -4; S.add(a); }
  }
  for (const o of occluders) { const m = new THREE.Mesh(o.type === 'cyl' ? new THREE.CylinderGeometry(o.r, o.r2 ?? o.r, o.h, 64, 1, !!o.open) : new THREE.BoxGeometry(...o.size), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); m.position.set(...o.pos); if (o.rot) m.rotation.set(...o.rot); m.renderOrder = -10; S.add(m); }
  if (extra) extra(S, { THREE, style, part, sph, tube, yuzu, leaf, sprig });
  R.render(S, C); return true;
}
window.shoot = shoot; 
export function plush(col, shape, fur = .03, res = 90) { const geo = mesh([shape], [], res), g = new THREE.Group(); geo.setAttribute('aFur', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(1), 1)); const c = tint(col, 'felt'), a = geo.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b); const m = new THREE.Mesh(geo, material('felt')); m.receiveShadow = true; g.add(m); shells(geo, g, fur, 14); return g; }
window.lib = { THREE, plush, ell, box, material, part, sph, tube, yuzu, leaf, sprig };
window.ready = true;
