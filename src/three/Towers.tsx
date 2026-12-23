/** The skyline, after Tashkent City: a tall faceted tower like Nest One, round and square glass towers, and blocks of flats. All of
 *  it is one mesh in one draw; its floors, windows, lights and reflections are worked out in the shader. */
import { useEffect, useMemo } from 'react';
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, ShaderMaterial, SRGBColorSpace } from 'three';
import { Blocks, type House, lightUp, type Model } from './Blocks';
import { sky, useDay } from './day';
import { type Box, BUILDINGS, CITY, GROUND, PARK, SAND, WORLD } from './layout';
import { LOTS } from './parking';
import { GROUNDS } from './places';
import { plots } from './roadPlan';
import { sunward } from './Sun';
import { HAZE } from './Winter';

type Ring = [number, number][];
interface Tower { x: number; z: number; w?: number; d?: number; h: number; kind: 0 | 1; tint: string; ring: (k: number) => Ring; steps?: number; face?: number }   // face: which way its front looks, in quarter turns from +z; ring: the outline, k from 0 at the foot to 1 at the top
const oblong = (w: number, d: number, turn = 0): Ring => [[-w, d], [w, d], [w, -d], [-w, -d]].map(([a, b]) => [(a / 2) * Math.cos(turn) + (b / 2) * Math.sin(turn), (b / 2) * Math.cos(turn) - (a / 2) * Math.sin(turn)]);
const block = (x: number, z: number, w: number, d: number, h: number, kind: 0 | 1, tint: string, turn = 0): Tower => ({ x, z, w, d, h, kind, tint, ring: () => oblong(w, d, turn) });
const round = (x: number, z: number, r: number, h: number, tint: string, swell = 0): Tower => ({ x, z, h, kind: 0, tint, steps: swell ? 14 : 1, ring: (k) => Array.from({ length: 28 }, (_, i) => { const a = (-i / 28) * Math.PI * 2, q = r * (1 + swell * Math.sin(k * 2.7 + 0.35)); return [Math.cos(a) * q * 1.25, Math.sin(a) * q]; }) });
/** Eight corners that swap places as they rise: wide at the corners below, cut across them above, so that every face is a long triangle. */
const faceted = (x: number, z: number, r: number, h: number, tint: string): Tower => ({ x, z, h, kind: 0, tint, steps: 3, ring: (k) => {
  const n = Math.round(k * 3), size = r * [1, 1.04, 0.96, 0.74][n];
  return Array.from({ length: 8 }, (_, i) => { const a = (-i / 8) * Math.PI * 2 + 0.3, corner = i % 2 === n % 2; return [Math.cos(a) * size * (corner ? 1.12 : 0.86), Math.sin(a) * size * (corner ? 1.12 : 0.86)]; });
} });

const S = CITY.shops;
const TOWERS: Tower[] = [
  // behind the shops
  block(-37, S - 40, 26, 16, 33, 1, '#d8cfc0'), block(-9, S - 46, 21, 17, 54, 0, '#5d7f97'), block(17, S - 40, 25, 15, 17, 1, '#c9b8a2'), block(53, S - 50, 22, 20, 60, 0, '#4d7488', 0.12),
  round(-68, S - 60, 14, 66, '#6f95a8', 0.12), block(80, S - 58, 26, 18, 45, 1, '#dcd6cc'),
  // the centre
  faceted(26, S - 142, 21, 158, '#5c86a0'), round(-24, S - 128, 13, 98, '#6b98ae', 0.16), block(-58, S - 150, 24, 24, 118, 0, '#53748c', 0.4), block(66, S - 150, 22, 26, 112, 0, '#6d8ea0', -0.3),
  block(104, S - 120, 26, 22, 84, 0, '#5a8093', 0.2), block(-104, S - 118, 28, 20, 76, 1, '#cfc6b8'), round(0, S - 190, 16, 124, '#5f8ca6'), block(140, S - 170, 30, 26, 108, 0, '#4f7186'), block(-150, S - 170, 30, 26, 96, 0, '#5b7f92', 0.3),
  // along the far side of the road, either way
  ...[46, 78, 112, 148].map((x, i) => block(x, S - 9, 26, 18, [22, 30, 19, 34][i], 1, ['#d9cdbb', '#c7bba9', '#dcd8d0', '#cbb9a2'][i])),
  ...[-36, -68, -102, -138].map((x, i) => block(x, S - 9, 26, 18, [27, 19, 33, 22][i], 1, ['#cdbda6', '#dcd6cb', '#c9beb0', '#d8cbb8'][i])),
  // along the near side, and round behind the exam centre
  ...[34, 66, 100, 136].map((x, i) => block(x, -12, 24, 18, [19, 28, 22, 31][i], 1, ['#d4c9b8', '#dbd6cd', '#c8b9a3', '#d6cab9'][i])),
  ...[-52, -86, -122].map((x, i) => block(x, -12, 24, 18, [24, 32, 20][i], 1, ['#dad3c7', '#cbbda9', '#d3c7b6'][i])),
  ...[-90, -56, -22, 14, 50, 86].map((x, i) => block(x, 58 + (i % 2) * 14, 25, 17, [30, 21, 36, 25, 40, 28][i], i % 3 === 2 ? 0 : 1, ['#d5cab9', '#dad4ca', '#5d8298', '#cabca8', '#d8cfc1', '#587c90'][i])),
];

/** The blocks of flats that stand along the street. */
const boxOf = (t: Tower): Box => { const ring = t.ring(0), xs = ring.map(([x]) => t.x + x), zs = ring.map(([, z]) => t.z + z); return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) }; };
const meet = (a: Box, b: Box, gap: number) => a.minX < b.maxX + gap && a.maxX > b.minX - gap && a.minZ < b.maxZ + gap && a.maxZ > b.minZ - gap;
/** The businesses, the car parks and the lake have their places already. */
const TAKEN: Box[] = [...GROUNDS, PARK, ...LOTS.map((l) => ({ minX: l.x0, maxX: l.x1, minZ: l.z0, maxZ: l.z1 }))];
{ const stay = TOWERS.filter((t) => !TAKEN.some((g) => meet(boxOf(t), g, 1.5))); TOWERS.length = 0; TOWERS.push(...stay); }
export const FLATS = TOWERS.filter((t) => t.kind === 1 && t.w && Math.abs(t.x) < 115 && (t.z === S - 9 || t.z === -12)).map((t) => ({ x: t.x, z: t.z, w: t.w!, d: t.d!, h: t.h }));

BUILDINGS.push(...TOWERS.map(boxOf));
/** The other blocks of the city: houses in rows round the edge of each, some taller ones within, wherever nothing stands yet; higher towards the centre. */
{
  let seed = 4177; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), walls = ['#d9cdbb', '#c7bba9', '#dcd8d0', '#cbb9a2', '#d5cab9', '#c9beb0', '#dad4ca'], glassy = ['#5d7f97', '#4d7488', '#6f95a8', '#587c90'];
  const add = (x: number, z: number, w: number, d: number, face = 0) => {
    if (x > SAND - 16 || x < -WORLD - 120 || Math.abs(z) > WORLD + 120) return;
    const high = Math.exp(-Math.hypot(x, z + 150) / 420), glass = r() < 0.14 + 0.25 * high, h = glass ? 34 + r() * 60 * (0.4 + high) : 15 + Math.floor(r() * 7) * 3.1 + 12 * high * r(), t = glass && r() < 0.35 ? round(x, z, Math.min(w, d) * 0.42, h, glassy[Math.floor(r() * 4)], r() * 0.15) : block(x, z, w, d, h, glass ? 0 : 1, glass ? glassy[Math.floor(r() * 4)] : walls[Math.floor(r() * 7)]), b = boxOf(t);
    if ([...BUILDINGS, ...TAKEN].some((o) => meet(b, o, 5))) return;
    t.face = face; TOWERS.push(t); BUILDINGS.push(b);
  };
  for (const p of plots) {
    const x0 = Math.max(p.x0, -WORLD - 120), x1 = Math.min(p.x1, WORLD + 120, SAND), z0 = Math.max(p.z0, -WORLD - 120), z1 = Math.min(p.z1, WORLD + 120), home = p.x0 > -190 && p.x1 < 190 && p.z0 > CITY.farKerb && p.z0 < 0;
    for (const [z, on] of [[z0, 1], [z1, -1]] as const) if (!(home && on === 1)) for (let x = x0 + 16; x < x1 - 14; x += 31 + r() * 9) add(x, z + on * (10.5 + r() * 2), 21 + r() * 6, 15 + r() * 3, on > 0 ? 2 : 0);
    for (const [x, on] of [[x0, 1], [x1, -1]] as const) for (let z = z0 + 38; z < z1 - 32; z += 31 + r() * 9) add(x + on * (10.5 + r() * 2), z, 15 + r() * 3, 21 + r() * 6, on > 0 ? 3 : 1);
    for (let x = x0 + 62; x < x1 - 50; x += 48) for (let z = z0 + 62; z < z1 - 50; z += 50) if (r() < 0.7) add(x + r() * 10, z + r() * 10, 20 + r() * 6, 18 + r() * 6);
  }
}
/** Which real houses stand on a plot: five storeys or so on a low one, two tall ones side by side on a high one, offices for a square glass one. */
function real(t: Tower, from: number, to: number): House[] {
  if (!t.w || !t.d || t.ring(0)[0][0] !== -t.w / 2) return [];   // round ones and those set askew stay as drawn
  const face = t.face ?? (t.z === -12 ? 2 : 0), base = { x: t.x, z: t.z, w: t.w, d: t.d, h: t.h, face, from, to };
  if (t.kind === 0) return t.h > 78 ? [] : [{ ...base, model: (t.h < 46 ? 'officea' : 'officeb') as Model }];
  if (t.h < 26.5) return [{ ...base, model: 'soviet' }];
  const along = t.w >= t.d; return [-1, 1].map((s): House => ({ ...base, model: 'nine', ...(along ? { x: t.x + (s * t.w!) / 4, w: t.w! / 2 } : { z: t.z + (s * t.d!) / 4, d: t.d! / 2 }) }));
}
function build(): { geometry: BufferGeometry; houses: House[]; gone: Float32BufferAttribute } {
  const houses: House[] = [], at: number[] = [], uv: number[] = [], look: number[] = [], tint: number[] = [];
  TOWERS.forEach((t, n) => {
    const from = at.length / 3;
    const c = new Color(t.tint), steps = t.steps ?? 1, rings = Array.from({ length: steps + 1 }, (_, i) => t.ring(i / steps).map(([x, z]) => [t.x + x, GROUND + (t.h * i) / steps, t.z + z]));
    const put = (p: number[], u: number, v: number, kind: number) => { at.push(...p); uv.push(u, v); look.push(n + 1, kind, t.h); tint.push(c.r, c.g, c.b); };
    const sides = rings[0].length;
    const wide = Array.from({ length: sides }, (_, i) => { const a = rings[0][i], b = rings[0][(i + 1) % sides]; return Math.hypot(a[0] - b[0], a[2] - b[2]); });
    for (let s = 0; s < steps; s++) for (let i = 0, along = 0; i < sides; along += wide[i++]) {
      const j = (i + 1) % sides, a = rings[s][i], b = rings[s][j], d = rings[s + 1][i], e = rings[s + 1][j], u0 = along, u1 = along + wide[i], y0 = a[1] - GROUND, y1 = d[1] - GROUND;
      // cut each panel along the diagonal that suits it, so that the faceted tower's faces meet in clean edges
      const flip = steps === 3 && (i + s) % 2 === 1;
      const tri = flip ? [[a, u0, y0], [b, u1, y0], [d, u0, y1], [b, u1, y0], [e, u1, y1], [d, u0, y1]] : [[a, u0, y0], [b, u1, y0], [e, u1, y1], [a, u0, y0], [e, u1, y1], [d, u0, y1]];
      for (const [p, u, v] of tri as [number[], number, number][]) put(p, u, v, t.kind);
    }
    const top = rings[steps], mid = [t.x, GROUND + t.h, t.z];
    for (let i = 0; i < sides; i++) for (const p of [mid, top[i], top[(i + 1) % sides]]) put(p, 0, 0, 2);
    houses.push(...real(t, from, at.length / 3));
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(at, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setAttribute('look', new Float32BufferAttribute(look, 3)); g.setAttribute('tint', new Float32BufferAttribute(tint, 3));
  const gone = new Float32BufferAttribute(new Float32Array(at.length / 3), 1); g.setAttribute('gone', gone);
  g.computeVertexNormals();
  return { geometry: g, houses, gone };
}

export function Towers() {
  const { geometry, houses, gone } = useMemo(build, []);
  const material = useMemo(() => new ShaderMaterial({
    side: DoubleSide,
    uniforms: { zenith: { value: new Color() }, horizon: { value: new Color() }, haze: { value: new Color() }, sun: { value: new Color() }, dark: { value: 0 }, sunAt: { value: [0, 1, 0] }, reach: { value: HAZE } },
    vertexShader: `attribute vec3 look, tint; attribute float gone; varying vec3 vAt, vNormal, vLook, vTint; varying vec2 vUv; varying float vDeep;
      void main() { vAt = position; vNormal = normal; vLook = look; vTint = tint; vUv = uv; vec4 p = viewMatrix * vec4(position, 1.0); vDeep = -p.z; gl_Position = gone > 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 zenith, horizon, haze, sun, sunAt; uniform float dark; uniform vec2 reach;
      varying vec3 vAt, vNormal, vLook, vTint; varying vec2 vUv; varying float vDeep;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float inside(float f, float lo, float hi, float w) { return smoothstep(lo - w, lo + w, f) * (1.0 - smoothstep(hi - w, hi + w, f)); }
      void main() {
        vec3 n = normalize(vNormal), v = normalize(cameraPosition - vAt); if (dot(n, v) < 0.0) n = -n;
        float glass = 1.0 - step(0.5, vLook.y), sunny = max(dot(n, sunAt), 0.0);
        vec3 day = mix(vec3(1.0), vec3(0.1, 0.13, 0.22), dark), light = (0.4 + 0.2 * n.y) * day + sun * sunny * 0.66, col;
        if (vLook.y > 1.5) col = vec3(0.86, 0.89, 0.95) * light;
        else {
          vec2 size = mix(vec2(3.3, 3.1), vec2(1.6, 3.7), glass), p = vUv / size, id = floor(p), f = fract(p), w = fwidth(p) * 0.75;
          float far = smoothstep(0.35, 1.1, max(w.x, w.y));
          // a window in each cell: nearly all of it in a glass tower, a punched opening in a block of flats
          float pane = glass > 0.5 ? inside(f.x, 0.035, 0.965, w.x) * inside(f.y, 0.2, 0.985, w.y) : inside(f.x, 0.2, 0.8, w.x) * inside(f.y, 0.3, 0.84, w.y);
          pane = mix(pane, glass > 0.5 ? 0.76 : 0.32, far);
          float balcony = glass > 0.5 ? 0.0 : step(0.5, hash(vec2(id.x, vLook.x))) * inside(f.y, 0.0, 0.34, w.y) * inside(f.x, 0.08, 0.92, w.x) * (1.0 - far);
          vec3 r = reflect(-v, n);
          float shine = 0.16 + 0.84 * pow(1.0 - max(dot(n, v), 0.0), 3.0);
          vec3 above = mix(horizon, zenith, smoothstep(0.0, 0.75, r.y)) * (r.y < 0.0 ? 0.55 : 1.0);
          above *= 0.94 + 0.12 * hash(id + vLook.x * 7.0);   // no two panes quite flat
          vec3 pool = mix(vTint * (glass > 0.5 ? 0.3 : 0.07) * day, above, glass > 0.5 ? min(1.0, shine + 0.38) : shine * 0.55 + 0.05);
          if (glass < 0.5) {   // the window's white frame and middle bar, a curtain here and there, shade under the lintel
            float bar = 1.0 - inside(f.x, 0.23, 0.77, w.x) * inside(f.y, 0.33, 0.81, w.y) * (1.0 - inside(f.x, 0.485, 0.515, w.x));
            float cloth = step(0.55, hash(id * 1.7 + vLook.x)) * (1.0 - inside(f.x, 0.36, 0.64, w.x));
            pool = mix(pool, vec3(0.55, 0.52, 0.47) * light, cloth * 0.55);
            pool = mix(mix(pool, vec3(0.86) * light, bar), pool, far); pool *= 1.0 - 0.45 * smoothstep(0.7, 0.84, f.y) * (1.0 - far);
          }
          pool += sun * pow(max(dot(r, sunAt), 0.0), 220.0) * 2.4 * glass;
          vec3 wall = glass > 0.5 ? vTint * 0.42 * light : vTint * light * (0.93 + 0.07 * step(0.94, fract(vUv.y / 3.1)));
          if (glass < 0.5) {
            float rib = 1.0 - inside(fract(vUv.x / 9.9), 0.05, 0.95, fwidth(vUv.x) / 9.9), ledge = 1.0 - smoothstep(0.03, 0.05 + w.y, f.y);
            float blotch = hash(floor(vUv * vec2(0.8, 1.7)) + vLook.x);
            wall *= (0.95 + 0.07 * blotch * (1.0 - far)) * (1.0 - 0.16 * rib) * (1.0 - 0.3 * ledge * (1.0 - far));
            wall = mix(wall, vTint * vec3(0.52, 0.5, 0.5) * light, 1.0 - smoothstep(3.6, 3.9, vUv.y));   // a stone base
          }
          wall = mix(wall, mix(vec3(0.42, 0.4, 0.38), vec3(0.9, 0.88, 0.84), step(0.31, f.y)) * light, balcony);
          pane *= 1.0 - balcony;
          float some = hash(id + vLook.x * 13.7), on = step(glass > 0.5 ? 0.74 : 0.66, some) * smoothstep(0.25, 0.8, dark);
          on = mix(on, 0.28 * smoothstep(0.25, 0.8, dark), far);
          vec3 lamp = mix(vec3(1.0, 0.66, 0.33), vec3(0.8, 0.88, 1.0), step(0.86, fract(some * 57.0)) * (0.3 + 0.7 * glass)) * (0.1 + 0.62 * pow(fract(some * 91.0), 1.6)) * (0.72 + 0.4 * f.y);
          lamp = mix(lamp, vec3(0.5, 0.38, 0.24), far);
          col = mix(wall, mix(pool, lamp, on), pane);
          // shops and lobbies light up the ground floor; a line of light runs round the top of the glass towers
          col += vec3(1.0, 0.7, 0.4) * dark * 0.35 * (1.0 - smoothstep(0.0, 5.0, vUv.y));
          col += vec3(0.75, 0.85, 1.0) * dark * glass * smoothstep(vLook.z - 1.6, vLook.z - 0.9, vUv.y) * 0.8;
        }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, smoothstep(reach.x, reach.y, vDeep) * 0.92);
      }`,
  }), []);
  const h = useDay((d) => d.h);
  useEffect(() => {
    const s = sky(h), u = material.uniforms, set = (c: Color, v: number[], k = 1) => c.setRGB((v[0] / 255) * k, (v[1] / 255) * k, (v[2] / 255) * k, SRGBColorSpace);
    set(u.zenith.value, s.zenith); set(u.horizon.value, s.horizon); set(u.sun.value, s.sun, 1);
    u.haze.value.setRGB(s.horizon[0] / 255, s.horizon[1] / 255, s.horizon[2] / 255);
    u.dark.value = s.dark; lightUp(s.dark);
    u.sunAt.value = sunward(h).toArray();
  }, [h, material]);
  return <><mesh geometry={geometry} material={material} frustumCulled={false} /><Blocks houses={houses} gone={gone} /></>;
}
