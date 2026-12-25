// Felt look: one solid skin plus a stack of thin, holey copies drawn in a single instanced call.
import * as THREE from 'three';
import { T } from '../tuning';

let noise: THREE.Data3DTexture | undefined;
/** Small tiling noise block; one texture read replaces dozens of hash operations per pixel. */
function noiseTexture(): THREE.Data3DTexture {
  if (noise) return noise;
  const n = 32, d = new Uint8Array(n ** 3); let s = 1337;
  for (let i = 0; i < d.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = s >>> 24; }
  noise = new THREE.Data3DTexture(d, n, n, n);
  noise.format = THREE.RedFormat; noise.minFilter = noise.magFilter = THREE.LinearFilter; noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping; noise.needsUpdate = true;
  return noise;
}
const N = 'float vn(vec3 p){return texture(uNoise,p/32.).r;}\n';

export interface FurUniforms { uNoise: { value: THREE.Data3DTexture }; uLayers: { value: number }; uLength: { value: number }; uSway: { value: THREE.Vector3 } }
export const furUniforms = (): FurUniforms => ({ uNoise: { value: noiseTexture() }, uLayers: { value: T.FUR_LAYERS_MAX }, uLength: { value: T.FUR_LENGTH }, uSway: { value: new THREE.Vector3() } });

export function skinMaterial(): THREE.MeshStandardMaterial { return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.55 }); }

/** `fleece` swaps the long strands for short, tight curls. */
export function furMaterial(u: FurUniforms, fleece = false): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.6 });
  if (fleece) m.defines = { ...m.defines, FLEECE: '' };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = `attribute float aFur;uniform highp sampler3D uNoise;uniform float uLayers,uLength;uniform vec3 uSway;varying vec3 vObj;varying vec2 vLayer;\n${N}${sh.vertexShader}`
      .replace('#include <begin_vertex>', `
        float s=float(gl_InstanceID+1)/uLayers;
        vec3 curl=vec3(vn(position*26.),vn(position*26.+7.3),vn(position*26.+13.1))-.5;
        float len=uLength*aFur*(.6+.8*vn(position*9.));
        #ifdef FLEECE
        len*=.6; curl*=.3;
        #endif
        vec3 transformed=position+normal*len*s+aFur*s*s*(curl*.045+vec3(0.,-.005,0.)+uSway);
        vObj=position+curl*.02*s; vLayer=vec2(s,aFur);`);
    sh.fragmentShader = `uniform highp sampler3D uNoise;varying vec3 vObj;varying vec2 vLayer;\n${N}${sh.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>
        #ifdef FLEECE
        float strand=vn(vObj*88.)*.72+vn(vObj*190.+3.)*.28;
        if(vLayer.y<.12||strand<.28+.36*vLayer.x) discard;
        diffuseColor.rgb*=(.62+.5*vLayer.x)*(.92+.16*vn(vObj*30.));
        #else
        float strand=vn(vObj*120.)*.62+vn(vObj*251.+3.)*.38;
        if(vLayer.y<.12||strand<.33+.38*vLayer.x) discard;
        diffuseColor.rgb*=(.74+.34*vLayer.x)*(.9+.2*vn(vObj*40.));
        #endif`);
  };
  return m;
}

/** Plain felt surface for props and rugs: the same fur over any static geometry. */
export function feltMesh(geo: THREE.BufferGeometry, color: string, length = 0.03, layers = 10): THREE.Group {
  const g = new THREE.Group(), c = new THREE.Color(color), n = geo.attributes.position.count;
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3));
  geo.setAttribute('aFur', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
  const skin = new THREE.Mesh(geo, skinMaterial()); skin.receiveShadow = true;
  const ig = instanced(geo, layers), u = furUniforms(); u.uLayers.value = layers; u.uLength.value = length;
  const fur = new THREE.Mesh(ig, furMaterial(u)); fur.receiveShadow = true; fur.frustumCulled = false;
  g.add(skin, fur); return g;
}
export function instanced(geo: THREE.BufferGeometry, count: number): THREE.InstancedBufferGeometry {
  const ig = new THREE.InstancedBufferGeometry(); ig.index = geo.index;
  for (const [k, a] of Object.entries(geo.attributes)) ig.setAttribute(k, a);
  ig.instanceCount = count; return ig;
}
