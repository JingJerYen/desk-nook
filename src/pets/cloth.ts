// Sewn clothes that belong to a pet's own body: corduroy, plaid, a vest and sleeves, drawn per pixel so seams stay crisp, plus buttons.
import * as THREE from 'three';
import type { V3 } from './sdf';

/** One channel per fabric, in this order, stored per vertex by the bake. 'wool' cuts a hole back to the pet's own coat. */
export const FABRICS = ['cord', 'plaid', 'vest', 'sleeve'] as const;
export type Fabric = (typeof FABRICS)[number] | 'wool';
export interface ClothLook { cord: string; vest: string; sleeve: string; plaid: [base: string, band: string, line: string]; button: string; /** Leg axis the ribs run along: start, end. */ leg: [V3, V3] }

/** Adds the fabrics to a skin material. Needs the `aCloth` attribute. */
export function sew(m: THREE.MeshStandardMaterial, look: ClothLook): THREE.MeshStandardMaterial {
  const c = (h: string) => ({ value: new THREE.Color(h) }), v = (p: V3) => ({ value: new THREE.Vector3(...p) });
  m.defines = { ...m.defines, CLOTH: '' };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uCord: c(look.cord), uVest: c(look.vest), uSleeve: c(look.sleeve), uBase: c(look.plaid[0]), uBand: c(look.plaid[1]), uLine: c(look.plaid[2]), uLegA: v(look.leg[0]), uLegB: v(look.leg[1]) });
    sh.vertexShader = `attribute vec4 aCloth;varying vec4 vCloth;varying vec3 vRest;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth=aCloth;vRest=position;');
    sh.fragmentShader = `uniform vec3 uCord,uVest,uSleeve,uBase,uBand,uLine,uLegA,uLegB;varying vec4 vCloth;varying vec3 vRest;
      float band(float x,float c,float w){float e=fwidth(x)+.01;return 1.-smoothstep(w-e,w+e,abs(fract(x)-c));}
      vec3 plaid(vec2 p){
        vec3 k=uBase; k=mix(k,uBand,.62*band(p.x,.36,.24)); k=mix(k,uBand,.62*band(p.y,.36,.24));
        k=mix(k,uLine,.7*band(p.x,.8,.04)); k=mix(k,uLine,.7*band(p.y,.8,.04)); return k;}
      float ribs(){
        vec3 q=vec3(abs(vRest.x),vRest.yz); float t=clamp((q.z-uLegA.z)/(uLegB.z-uLegA.z),0.,1.); vec2 a=mix(uLegA.xy,uLegB.xy,t);
        float leg=cos(atan(q.x-a.x,q.y-a.y)*34.), seat=cos(q.x*310.); return mix(seat,leg,smoothstep(.0,.05,q.z))*.5+.5;}\n${sh.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>
        float most=max(max(vCloth.x,vCloth.y),max(vCloth.z,vCloth.w));
        if(most>.45){
          float hem=1.-smoothstep(.0,.05,abs(most-.8)), dash=step(.0,sin((vRest.x+vRest.y*1.3+vRest.z)*230.));
          if(vCloth.x==most) diffuseColor.rgb=uCord*(.7+.4*ribs());
          else if(vCloth.y==most) diffuseColor.rgb=plaid(vRest.xy*15.);
          else { vec3 k=vCloth.z==most?uVest:uSleeve; diffuseColor.rgb=mix(k*(.95+.05*sin(vRest.y*420.)),k*.62,.75*hem*dash); }
          diffuseColor.rgb*=.72+.28*smoothstep(.45,.62,most);
        }`);
  };
  return m;
}

/** Round, two-holed buttons sewn on at rest-pose positions. */
export function buttons(at: V3[], r: number, color: string): THREE.Group {
  const g = new THREE.Group(), shiny = new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1 }), hole = new THREE.MeshStandardMaterial({ color: '#d9c9a8', roughness: 1 });
  for (const [x, y, z] of at) {
    const b = new THREE.Group(), disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.012, 28).rotateX(Math.PI / 2), shiny), rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.86, r * 0.17, 10, 28), shiny); rim.position.z = 0.007; b.add(disc, rim);
    for (const s of [1, -1]) { const h = new THREE.Mesh(new THREE.SphereGeometry(r * 0.13, 10, 8), hole); h.position.set(s * r * 0.28, 0, 0.007); b.add(h); }
    b.position.set(x, y, z + 0.008); g.add(b);
  }
  return g;
}
