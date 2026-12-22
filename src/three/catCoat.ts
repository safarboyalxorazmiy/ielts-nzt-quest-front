/** The cat's coat: the same body drawn many times over, each a little further out, keeping only the hairs that are that long. The
 *  tabby markings are worked out for every hair from where it grows (x tail to nose, y up, z across; the cat is about 4 tall). */
import { type BufferGeometry, Color, FrontSide, MeshStandardMaterial } from 'three';

export const dusk = { value: new Color('#ffffff') };

const NOISE = `
  float h1(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

const COAT = `
  vec3 coat(vec3 p, float pink) {
    float n = n3(p * 2.3), fine = n3(p * vec3(9.0, 14.0, 14.0)), az = abs(p.z);
    float j = (n3(p * 30.0) - 0.5) * 0.12;   // hairs of one colour lie over the next
    float head = smoothstep(0.55, 0.8, p.x) * smoothstep(2.75, 2.95, p.y), tail = smoothstep(-1.25, -1.45, p.x), leg = smoothstep(1.55, 1.2, p.y);
    float s = sin(p.x * 11.5 + n * 4.2 + p.y * 1.1 + az * 1.2);
    s = mix(s, sin(p.y * 13.0 + p.x * 3.0 + n * 1.5), max(tail, leg));
    float crown = smoothstep(3.45, 3.6, p.y);
    float brow = mix(sin(p.y * 19.0 + p.x * 7.0 + n * 2.0), cos(p.z * 34.0 + n), crown);
    s = mix(s, brow, head);
    float dark = smoothstep(0.05, 0.6, s + (fine - 0.5) * 0.9) * mix(0.85, 0.7, head);
    dark = max(dark, smoothstep(0.17, 0.05, az) * smoothstep(1.9, 2.4, p.y) * (1.0 - head) * (1.0 - tail) * 0.9);   // along the spine
    dark = max(dark, smoothstep(3.05, 3.4, p.y) * tail);                                                             // the tip of the tail
    vec3 c = mix(vec3(0.60, 0.285, 0.095), vec3(0.76, 0.44, 0.19), fine * 0.7 + n * 0.3);
    c = mix(c, vec3(0.30, 0.105, 0.028), dark);
    float under = smoothstep(1.62, 1.4, p.y + j) * smoothstep(1.05, 1.25, p.y) * smoothstep(-0.95, -0.7, p.x) * smoothstep(0.8, 0.6, p.x);
    float bib = smoothstep(0.62, 0.82, p.x + j) * smoothstep(0.34, 0.24, az + j) * smoothstep(1.35, 1.6, p.y) * smoothstep(3.1, 2.9, p.y);
    float paws = smoothstep(0.62, 0.48, p.y + j * 1.5);
    float snout = smoothstep(0.36, 0.25, length((p - vec3(1.34, 3.12, 0.0)) * vec3(0.8, 1.05, 1.0)) + j * 0.6);
    float blaze = smoothstep(0.075, 0.03, az + j * 0.3 + (p.y - 3.3) * 0.12) * smoothstep(3.62, 3.4, p.y) * head * smoothstep(1.0, 1.1, p.x);
    float white = clamp(max(max(max(under, bib), paws), max(snout, blaze)), 0.0, 1.0);
    c = mix(c, vec3(1.12, 1.07, 0.98) * (0.92 + 0.12 * fine) * mix(vec3(1.0), vec3(0.86, 0.74, 0.58), paws), white);
    c = mix(c, vec3(0.70, 0.36, 0.30), pink * 0.85);
    float eye = length((p - vec3(1.12, 3.5, sign(p.z) * 0.25)) * vec3(1.0, 1.2, 1.0));
    c = mix(c, vec3(0.80, 0.62, 0.40), smoothstep(0.23, 0.16, eye) * 0.6);   // a pale ring, then the dark rim of the lids
    c = mix(c, vec3(0.055, 0.03, 0.02), smoothstep(0.145, 0.12, eye));
    float lip = abs(p.y - (3.135 - 0.35 * sin(min(az, 0.17) * 9.0) * 0.16)), cleft = az + step(3.22, p.y) + step(p.y, 3.135);
    if (p.x > 1.2) c = mix(c, vec3(0.16, 0.07, 0.05), max(smoothstep(0.016, 0.006, lip) * step(az, 0.17), smoothstep(0.014, 0.005, cleft)) * 0.85);
    return c;
  }`;

/** One layer of the coat, `k` from the skin (0) to the ends of the longest hairs (1). */
export function coatLayer(k: number): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ roughness: 0.85, side: FrontSide });
  m.envMapIntensity = 0.8; m.alphaToCoverage = k > 0;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uK: { value: k }, dusk });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pink; uniform float uK; varying vec3 vRest; varying float vPink, vHair;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRest = position; vPink = pink;
        float head = smoothstep(0.5, 0.75, position.x) * smoothstep(2.85, 3.05, position.y), face = head * smoothstep(0.85, 1.15, position.x);
        float hair = mix(0.12, 0.17, smoothstep(2.9, 2.2, position.y) * smoothstep(0.5, 0.9, position.x));
        hair = mix(hair, 0.07, smoothstep(1.4, 0.9, position.y)); hair = mix(hair, 0.03, smoothstep(0.6, 0.35, position.y));
        hair = mix(hair, 0.09, head); hair = mix(hair, 0.04, face); hair = mix(hair, 0.02, max(pink, head * smoothstep(3.7, 3.85, position.y)));
        hair *= smoothstep(0.1, 0.2, length(position - vec3(1.12, 3.5, sign(position.z) * 0.25))) * 0.97 + 0.03;
        vHair = hair;
        transformed += (normal + vec3(-0.75, -0.35, 0.0) * uK * (1.0 - face)) * hair * uK;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uK; uniform vec3 dusk; varying vec3 vRest; varying float vPink, vHair;\n${NOISE}\n${COAT}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q = vRest * 62.0, cell = floor(q);
        float grown = 0.3 + 0.7 * h1(cell), lock = n3(vRest * 11.0);   // hairs differ in length, and gather in locks
        grown *= 0.62 + 0.5 * lock;
        vec3 off = (vec3(h1(cell + 7.1), h1(cell + 3.7), h1(cell + 11.3)) - 0.5) * 0.45;
        if (uK > 0.0) {   // each hair tapers to its end; its edge is softened to the width of a pixel
          float wide = 0.74 * (1.0 - uK / grown), d = length(fract(q) - 0.5 - off), soft = clamp(length(fwidth(vRest)) * 62.0, 0.12, 0.9);
          diffuseColor.a = smoothstep(wide + soft * 0.5, wide - soft * 0.5, d);
          if (wide <= 0.0 || diffuseColor.a < 0.12) discard;
        }
        diffuseColor.rgb = coat(vRest, vPink) * mix(1.0, mix(0.55, 1.2, pow(uK, 0.7)), smoothstep(0.02, 0.09, vHair)) * (0.86 + 0.28 * h1(cell + 1.9)) * dusk;`);
  };
  m.customProgramCacheKey = () => 'cat-coat';
  return m;
}
/** Where the skin shows pink (inside the ears) was marked in the model's colours. */
export function markPink(g: BufferGeometry) {
  const c = g.attributes.color ?? g.attributes.color_0;
  const pink = g.attributes.position.clone().array.slice(0, g.attributes.position.count) as Float32Array;
  for (let i = 0; i < pink.length; i++) pink[i] = c ? c.getX(i) : 0;
  return pink;
}
