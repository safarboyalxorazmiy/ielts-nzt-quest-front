/** How smoke is drawn: soft puffs whose insides churn and tear as they thin (one instanced card each), and the thread that climbs from
 *  a cigarette's tip, straight at first and then curling into folds. All of it is worked out on the graphics card from one noise picture. */
import { BufferAttribute, BufferGeometry, DataTexture, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, PlaneGeometry, RepeatWrapping, RGBAFormat, ShaderMaterial, Vector3 } from 'three';

let noise: DataTexture | null = null;
/** Four layers of soft noise that repeat without a seam. */
function noiseMap() {
  if (noise) return noise;
  const S = 128, d = new Uint8Array(S * S * 4); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let c = 0; c < 2; c++) {
    const sum = new Float32Array(S * S);
    for (const [n, k] of [[4, 0.5], [8, 0.27], [16, 0.15], [32, 0.08]]) {
      const g = Float32Array.from({ length: n * n }, r), f = n / S;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x * f, v = y * f, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), I = (i + 1) % n, J = (j + 1) % n; sum[y * S + x] += k * ((g[j * n + i] * (1 - p) + g[j * n + I] * p) * (1 - q) + (g[J * n + i] * (1 - p) + g[J * n + I] * p) * q); }
    }
    sum.forEach((v, i) => { d[i * 4 + c] = Math.max(0, Math.min(255, (v - 0.2) * 425)); });
  }
  noise = new DataTexture(d, S, S, RGBAFormat); noise.wrapS = noise.wrapT = RepeatWrapping; noise.magFilter = LinearFilter; noise.minFilter = LinearMipmapLinearFilter; noise.generateMipmaps = true; noise.needsUpdate = true;
  return noise;
}

export interface Puff { p: Vector3; v: Vector3; age: number; life: number; from: number; to: number; thick: number; spin: number; seed: number }
export function puffCloud(max: number) {
  const card = new PlaneGeometry(1, 1), g = new InstancedBufferGeometry(); g.index = card.index; g.attributes.position = card.attributes.position; g.attributes.uv = card.attributes.uv;
  const at = new InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(DynamicDrawUsage), look = new InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(DynamicDrawUsage);
  g.setAttribute('at', at); g.setAttribute('look', look); g.instanceCount = 0;   // at: place and size; look: age 0 to 1, thickness, turn, seed
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { map: { value: noiseMap() }, shade: { value: new Vector3(1, 1, 1) }, sun: { value: new Vector3(0.3, 0.8, 0.4) } },
    vertexShader: `attribute vec4 at, look; varying vec2 vUv; varying vec4 vLook; varying vec2 vLit; uniform vec3 sun; varying float vNear;
      void main() { vUv = uv - 0.5; vLook = look; float c = cos(look.z), s = sin(look.z); vec2 q = position.xy * at.w; vec4 p = viewMatrix * vec4(at.xyz, 1.0); p.xy += mat2(c, s, -s, c) * q;
        vec2 l = (viewMatrix * vec4(sun, 0.0)).xy; vLit = transpose(mat2(c, s, -s, c)) * l; vNear = smoothstep(0.05, 0.4, -p.z); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 shade; varying vec2 vUv; varying vec4 vLook; varying vec2 vLit; varying float vNear;
      float body(vec2 u, float k) { vec2 o = vec2(vLook.w * 0.37, vLook.w * 0.71); vec2 w = texture2D(map, u * 0.55 + o + vec2(0.0, -k * 0.16)).rg - 0.5; float n = texture2D(map, (u + w * 0.42) * 0.9 + o.yx + vec2(k * 0.1, -k * 0.22)).r;
        float r = length(u + w * 0.3) * 2.0; return max(0.0, 1.0 - r) * smoothstep(0.12 + 0.5 * k * k, 0.85 + 0.15 * k, n + (1.0 - r) * 0.42); }
      void main() { float k = vLook.x, a = body(vUv, k); if (a < 0.003) discard;
        float lit = clamp(0.5 + (a - body(vUv + vLit * 0.09, k)) * 2.6, 0.0, 1.0);   // brighter on the side the light comes from
        gl_FragColor = vec4(shade * (0.72 + 0.4 * lit), min(1.0, a * 1.5) * vLook.y * mix(0.35, 1.0, vNear)); 
        #include <colorspace_fragment>
      }`,
  });
  return { geometry: g, material, write(puffs: Puff[]) {
    let n = 0;
    for (const q of puffs) { if (q.age >= q.life || n >= max) continue; const k = q.age / q.life; at.setXYZW(n, q.p.x, q.p.y, q.p.z, q.from + (q.to - q.from) * Math.sqrt(k)); look.setXYZW(n, k, q.thick * Math.min(1, k * 12) * (1 - k) ** 1.25, q.spin, q.seed); n++; }
    g.instanceCount = n; at.needsUpdate = look.needsUpdate = n > 0;
  } };
}

/** The thread of smoke: a ribbon through the places the tip has been, each of which goes on rising and swaying by itself. */
export const LINKS = 56;
export function thread() {
  const g = new BufferGeometry(), at = new BufferAttribute(new Float32Array(LINKS * 2 * 3), 3).setUsage(DynamicDrawUsage), look = new BufferAttribute(new Float32Array(LINKS * 2 * 3), 3).setUsage(DynamicDrawUsage), ix: number[] = [];
  for (let i = 0; i + 1 < LINKS; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  g.setAttribute('position', at); g.setAttribute('look', look); g.setIndex(ix);
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, side: 2, uniforms: { map: { value: noiseMap() }, shade: { value: new Vector3(1, 1, 1) }, time: { value: 0 }, seed: { value: 0 } },
    vertexShader: 'attribute vec3 look; varying vec3 vLook; void main() { vLook = look; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform vec3 shade; uniform float time, seed; varying vec3 vLook;
      void main() { float x = vLook.x, k = vLook.y; float n = texture2D(map, vec2(x * 0.16 + seed, k * 1.3 - time * 0.12)).r, m = texture2D(map, vec2(x * 0.33 + seed * 2.0, k * 2.4 - time * 0.2)).g;
        float bend = (n - 0.5) * 1.1 * k, core = exp(-pow((x - bend) * 2.4, 2.0)), fold = exp(-pow((abs(x - bend * 0.4) - 0.42 * k - 0.08) * 7.0, 2.0)) * 0.9;   // a sheet of smoke is densest at its folded edges
        float a = (core * 0.4 + fold) * (1.0 - smoothstep(0.75, 1.0, abs(x))) * smoothstep(0.0, 0.03, k) * pow(1.0 - k, 1.3) * mix(1.0, 0.35 + m, k) * vLook.z;
        if (a < 0.003) discard; gl_FragColor = vec4(shade, a * 0.5);
        #include <colorspace_fragment>
      }`,
  });
  const across = new Vector3(), way = new Vector3(), see = new Vector3();
  return { geometry: g, material, write(p: Vector3[], age: number[], strong: number[], life: number, eye: Vector3) {
    for (let i = 0; i < LINKS; i++) {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(LINKS - 1, i + 1)], k = Math.min(1, age[i] / life), wide = 0.0016 + 0.026 * k;
      way.subVectors(b, a); see.subVectors(p[i], eye); across.crossVectors(way, see); if (across.lengthSq() < 1e-12) across.set(1, 0, 0); across.normalize().multiplyScalar(wide);
      at.setXYZ(i * 2, p[i].x - across.x, p[i].y - across.y, p[i].z - across.z); at.setXYZ(i * 2 + 1, p[i].x + across.x, p[i].y + across.y, p[i].z + across.z);
      look.setXYZ(i * 2, -1, k, strong[i]); look.setXYZ(i * 2 + 1, 1, k, strong[i]);
    }
    at.needsUpdate = look.needsUpdate = true;
  } };
}
