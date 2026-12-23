/** The sea and the lake, the beach, the piers, and the boats: some to take out (helm.ts), some at their moorings, some under sail. */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, type Group, type Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry, SRGBColorSpace, Quaternion, Vector3 } from 'three';
import { beach, causeway, concrete, sandMat } from './Beyond';
import { street } from './cityLook';
import { sky, useDay } from './day';
import { M } from './finishes';
import { snowGround, snowMat } from './Garden';
import { BOATS, type Hull, swell } from './helm';
import { Built, Kit, glazing, Nearby } from './kit';
import { CELL, GROUND, LAKE, landY, PARK, PAVEMENT, PIERS, rise, ROAD_HALF, SAND, SEA, SPAN } from './layout';
import { planks } from './photo';
import type { P3 } from './shapes';
import type { Thing } from './places';
import { abroad } from './pose';
import { Things } from './props';
import { BAR, LAKE_BENCHES, MOORED, NET, SAILS, SUNBEDS, TOWER } from './shoreline';
import { sunward } from './Sun';
import { HAZE } from './Winter';

const G = GROUND, f = (n: number) => n.toFixed(5);
/** Water: small waves that catch the sky and the sun, dark below, with foam where it runs up the sand. `lake`: still, and without foam. */
const water = (lake: boolean) => new ShaderMaterial({
  uniforms: { zenith: { value: new Color() }, horizon: { value: new Color() }, haze: { value: new Color() }, sun: { value: new Color() }, dark: { value: 0 }, sunAt: { value: [0, 1, 0] }, reach: { value: HAZE }, time: { value: 0 } },
  vertexShader: 'varying vec3 vAt; varying float vDeep; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; vec4 p = viewMatrix * w; vDeep = -p.z; gl_Position = projectionMatrix * p; }',
  fragmentShader: `uniform vec3 zenith, horizon, haze, sun, sunAt; uniform float dark, time; uniform vec2 reach; varying vec3 vAt; varying float vDeep;
    float h2(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
    float n2(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(h2(i), h2(i + vec2(1, 0)), u.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), u.x), u.y); }
    float wave(vec2 p, float fine) { float t = time; return n2(p * 0.16 + vec2(-t * 0.16, t * 0.05)) * 1.5 + n2(p * 0.45 + vec2(-t * 0.33, -t * 0.1)) * 0.55 + fine * (n2(p * 1.3 + vec2(t * 0.5, t * 0.3)) * 0.2 + n2(p * 3.4 - vec2(t * 0.7, t * 0.2)) * 0.07); }
    void main() {
      vec2 p = vAt.xz; float d = length(cameraPosition - vAt), fine = 1.0 - smoothstep(20.0, 120.0, d), e = 0.08 + d * 0.004, high = ${lake ? '0.3' : '0.85'} * (1.0 - 0.7 * smoothstep(60.0, 420.0, d));
      float a = wave(p, fine), b = wave(p + vec2(e, 0.0), fine), c = wave(p + vec2(0.0, e), fine);
      vec3 n = normalize(vec3(-(b - a) / e * high * 0.42, 1.0, -(c - a) / e * high * 0.42)), v = normalize(cameraPosition - vAt), r = reflect(-v, n); r.y = abs(r.y);
      float shine = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0); vec3 day = mix(vec3(1.0), vec3(0.07, 0.1, 0.18), dark);
      vec3 deep = ${lake ? 'vec3(0.05, 0.14, 0.15)' : 'vec3(0.015, 0.1, 0.15)'} * day, shallow = vec3(0.16, 0.34, 0.34) * day;
      ${lake ? `float in_ = 1.0 - length((p - vec2(${f(LAKE.x)}, ${f(LAKE.z)})) / vec2(${f(LAKE.a)}, ${f(LAKE.b)})); float off = in_ * 70.0;`
    : `float off = p.x - 600.0 - 9.0 * sin(p.y * ${f((14 * Math.PI) / CELL)}) - 4.0 * sin(p.y * ${f((38 * Math.PI) / CELL)});`}
      vec3 col = mix(shallow, deep, smoothstep(0.0, ${lake ? '14.0' : '42.0'}, off)) * (0.8 + 0.3 * a);
      col = mix(col, mix(horizon, zenith, smoothstep(0.0, 0.7, r.y)) * 0.92, shine);
      col += sun * (pow(max(dot(r, sunAt), 0.0), 260.0) * 3.0 + pow(max(dot(r, sunAt), 0.0), 24.0) * 0.1);
      ${lake ? '' : `float roll = fract(off * 0.055 + time * 0.075 + n2(p * 0.05) * 0.8), line = smoothstep(0.86, 0.97, roll) * (1.0 - smoothstep(0.97, 1.0, roll)) * (1.0 - smoothstep(6.0, 26.0, off));
      float edge = (1.0 - smoothstep(-1.0, 2.6 + 1.3 * sin(time * 0.6 + p.y * 0.2), off)); float foam = clamp(line + edge * 0.8, 0.0, 1.0) * smoothstep(0.32, 0.62, n2(p * 1.9 + time * 0.2) * 0.6 + n2(p * 5.3) * 0.4 + edge * 0.18);
      col = mix(col, vec3(0.92, 0.95, 0.97) * mix(vec3(1.0), vec3(0.25, 0.3, 0.42), dark), foam * 0.85);`}
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, smoothstep(reach.x, reach.y, vDeep) * 0.96);
    }`,
});
const sea = water(false), still = water(true);

const both = (m: MeshStandardMaterial) => { m.side = DoubleSide; return m; };
const gloss = both(street('#f2f3f1', 0.18, 0.05)), navy = both(street('#13233d', 0.2, 0.15)), teak = both(street('#a9794a', 0.65)), white = street('#e9e8e3', 0.7), rail = street('#8b2320', 0.7), rope = street('#c7b68e', 1);
/** The boats' files (props.tsx): how each is stretched to the size it handles at (HULLS), and how deep it lies in the water. */
const CRAFT: Record<Hull | 'sail', { file: string; size: P3; sink: number }> = {
  yacht: { file: 'yacht', size: [1, 0.84, 0.84], sink: 0.95 }, speedboat: { file: 'speedboat', size: [1.15, 0.86, 0.82], sink: 0.45 }, motorboat: { file: 'motorboat', size: [1, 0.95, 0.9], sink: 0.24 }, sail: { file: 'sailboat', size: [0.9, 0.9, 0.9], sink: 0.8 },
};

function Afloat({ what, place, size = 1 }: { what: Hull | 'sail'; place(t: number): { x: number; z: number; yaw: number; lean?: number }; size?: number }) {
  const ref = useRef<Group>(null), c = CRAFT[what], list = useMemo(() => [{ n: c.file, x: 0, z: 0 }], [c]);
  useFrame(({ clock }) => { const g = ref.current; if (!g) return; const t = clock.elapsedTime, p = place(t); g.visible = Math.hypot(p.x - abroad.x, p.z - abroad.z) < 400; if (!g.visible) return; g.position.set(p.x, SEA + swell(p.x, p.z, t), p.z); g.rotation.set(0.012 * Math.sin(t * 0.9 + p.x), p.yaw, (p.lean ?? 0) + 0.02 * Math.sin(t * 0.7 + p.z)); });
  return <group ref={ref} scale={size}><group scale={c.size} position-y={-c.sink}><Things list={list} /></group></group>;
}

/** Where the lake lies, the snow runs down to its edge. */
const bank = (() => {
  const N = 120, rings = [1, 0.75, 0.5, 0.25, 0, -0.5, -1.1], at: number[] = [], uv: number[] = [], index: number[] = [], w = PARK.maxX - LAKE.x, d = PARK.maxZ - LAKE.z;
  for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), far = Math.min(w / Math.max(1e-6, Math.abs(c)), d / Math.max(1e-6, Math.abs(s))), rim = 1 / Math.hypot(c / LAKE.a, s / LAKE.b);
    for (const k of rings) { const r = k >= 0 ? rim + (far - rim) * k ** 2.2 : rim * (1 + k * 0.08), x = LAKE.x + c * r, z = LAKE.z + s * r; at.push(x, k === 1 ? G : k < 0 ? G - 0.7 + k * 0.5 : Math.min(G, landY(x, z)), z); uv.push(x / 5.1, -z / 5.1); } }
  const n = rings.length; for (let i = 0; i < N; i++) for (let j = 0; j < n - 1; j++) { const q = i * n + j; index.push(q, q + 1, q + n, q + 1, q + n + 1, q + n); }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(at, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  if (g.attributes.normal.getY(1) < 0) { for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]; g.setIndex(index); g.computeVertexNormals(); }
  return g;
})();
const lake = new PlaneGeometry(LAKE.a * 2, LAKE.b * 2).rotateX(-Math.PI / 2), open = new PlaneGeometry(1800, 1800).rotateX(-Math.PI / 2), sand = beach(true), decks = causeway(SAND + 30, CELL / 2, SPAN);
const FLAT = { flat: true }, HUES = ['#c4141d', '#1b6f86', '#e0a81c'].map((c) => both(street(c, 0.85)));

const pier = (k: Kit, i: number) => { const p = PIERS[i], w = p.maxX - p.minX, d = p.maxZ - p.minZ; k.box([(p.minX + p.maxX) / 2, G - 0.02, (p.minZ + p.maxZ) / 2], [w, 0.14, d], planks, 1.4); k.box([(p.minX + p.maxX) / 2, G - 0.2, (p.minZ + p.maxZ) / 2], [w - 0.3, 0.24, d - 0.3], M.black);
  for (let x = p.minX + 0.4; x <= p.maxX; x += Math.max(1.4, w > d ? 6 : w - 0.8)) for (let z = p.minZ + 0.4; z <= p.maxZ; z += Math.max(1.4, d > w ? 5 : d - 0.8)) { k.rod([x, G - 0.6, z], 0.14, 2.4, planks, 0.14, 10); k.rod([x, G + 0.64, z], 0.16, 0.08, snowMat, 0.14, 10); } };
/** The great bridge: the deck on its piers, two pylons astride it, and the stays they hold it up by. */
const bridge = (k: Kit) => {
  const { x0, x1, z, pylons } = SPAN, n = z - ROAD_HALF - PAVEMENT.far, s = z + ROAD_HALF + PAVEMENT.near, mid = (n + s) / 2, wide = s - n, top = 54, up = (x: number) => G + rise(x, z), by = 5;
  for (let x = x0; x < x1; x += by) {
    const y = (up(x) + up(x + by)) / 2, a = Math.atan2(up(x + by) - up(x), by), c = x + by / 2, long = Math.hypot(by, up(x + by) - up(x)) + 0.04;
    k.box([c, y - 0.62, mid], [long, 0.9, wide + 0.3], concrete, 0, [0, 0, a]);
    for (const e of [n, s]) { k.box([c, y - 0.3, e], [long, 0.7, 0.5], white, 0, [0, 0, a]); k.box([c, y + 1.06, e], [long, 0.09, 0.14], M.steel, 0, [0, 0, a]); for (const h of [0.35, 0.7]) k.box([c, y + h, e], [long, 0.04, 0.05], M.steel, 0, [0, 0, a]); for (const o of [0, 2.5]) k.box([x + o, up(x + o) + 0.52, e], [0.08, 1.05, 0.08], M.steel); }
  }
  for (const x of [710, 740, 920, 950]) for (const o of [-1, 1]) k.box([x, up(x) / 2 - 1.4, mid + o * wide * 0.3], [1.6, up(x) + 1.6, 3], concrete);
  for (const x of pylons) {
    const y = up(x);
    for (const o of [-1, 1]) {   // each leg leans in over the road, to meet the other at the top
      const foot = mid + o * (wide / 2 + 1.7), head = mid + o * 1.1, h = top - y + 3; k.box([x, y - 3 + h / 2, (foot + head) / 2], [2.6, Math.hypot(h, foot - head), 1.7], white, 0, [Math.atan2(head - foot, h), 0, 0]);
      k.box([x, (y - 3) / 2 - 1, foot], [3.4, y + 1, 2.6], concrete);
    }
    k.box([x, y - 1.7, mid], [2.4, 1.4, wide + 4], white); k.box([x, top - 1, mid], [2.8, 9, 3.4], white); k.box([x, top + 3.7, mid], [2.9, 0.3, 3.5], snowMat); k.rod([x, top + 5, mid], 0.07, 3, M.steel, 0.04, 8);
    for (let i = 1; i <= 10; i++) for (const d of [-1, 1]) for (const o of [-1, 1]) {
      const a: P3 = [x + d * 0.9, top - 5.2 + i * 0.75, mid + o * 1.3], bx = x + d * (4 + i * 5.4), b: P3 = [bx, up(bx) - 0.1, o < 0 ? n - 0.1 : s + 0.1], v = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new CylinderGeometry(0.075, 0.075, v.length(), 6).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), v.clone().normalize()));
      k.add(g, white, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
    }
  }
};
/** The footbridge: planks over two bowed beams, with a rail on each side. */
const footbridge = (k: Kit) => {
  const p = PIERS[3], x = (p.minX + p.maxX) / 2, n = 57, by = (p.maxZ - p.minZ) / n, up = (z: number) => G + rise(x, Math.min(p.maxZ, Math.max(p.minZ, z)));
  for (let i = 0; i < n; i++) {
    const a = p.minZ + i * by, y = (up(a) + up(a + by)) / 2, t = -Math.atan2(up(a + by) - up(a), by), c = a + by / 2, long = Math.hypot(by, up(a + by) - up(a)) + 0.03;
    k.box([x, y, c], [3.2, 0.09, long - 0.05], planks, 1.4, [t, 0, 0]);
    for (const s of [-1, 1]) { k.box([x + s * 1.45, y - 0.28, c], [0.22, 0.46, long], rail, 0, [t, 0, 0]); k.box([x + s * 1.52, y + 1.05, c], [0.12, 0.09, long], rail, 0, [t, 0, 0]); k.box([x + s * 1.52, y + 0.55, c], [0.06, 0.06, long], rail, 0, [t, 0, 0]); if (i % 2 === 0) { k.box([x + s * 1.52, up(a) + 0.5, a], [0.1, 1.1, 0.1], rail); k.box([x + s * 1.52, up(a) + 1.12, a], [0.13, 0.05, 0.13], snowMat); } }
  }
  for (const z of [p.minZ + 16, p.minZ + 30, p.maxZ - 30, p.maxZ - 16]) for (const s of [-1, 1]) k.rod([x + s * 1.3, up(z) / 2 - 0.9, z], 0.17, up(z) + 1.6, rail, 0.17, 12);
};
const marina = (k: Kit) => {
  pier(k, 0); pier(k, 1); const z = PIERS[0].minZ + 0.2; for (let x = PIERS[0].minX + 4; x < PIERS[0].maxX - 4; x += 12) { k.box([x, G + 0.55, z], [0.24, 1, 0.24], M.black); k.box([x, G + 1.08, z], [0.3, 0.1, 0.3], M.warm); }
  k.box([PIERS[0].minX + 0.3, G + 2.6, z], [0.2, 5.2, 0.2], gloss); k.box([PIERS[0].minX + 0.3, G + 2.6, PIERS[0].maxZ - 0.2], [0.2, 5.2, 0.2], gloss); k.box([PIERS[0].minX + 0.3, G + 5, 569.7], [0.24, 1, 4], navy); k.text('MARINA', '#ffffff', [PIERS[0].minX + 0.16, G + 5.02, 569.7], 0.6, -Math.PI / 2);
  for (const m of MOORED.slice(0, 3)) k.box([m.x, G + 0.02, PIERS[0].maxZ + 0.9], [0.5, 0.05, 2], M.steel);
};
const sands = (k: Kit) => {
  { const y = landY(TOWER.x, TOWER.z), { x, z } = TOWER; for (const a of [-0.9, 0.9]) for (const b of [-0.9, 0.9]) k.box([x + a, y + 1.3, z + b], [0.14, 2.6, 0.14], teak); k.box([x, y + 2.6, z], [2.4, 0.14, 2.4], teak); k.box([x - 0.5, y + 3.6, z], [1.3, 1.9, 2.2], HUES[0]); k.box([x + 0.16, y + 3.8, z], [0.04, 1, 1.6], glazing); k.box([x - 0.2, y + 4.65, z], [2.6, 0.14, 2.7], gloss); k.box([x - 0.2, y + 4.78, z], [2.5, 0.12, 2.6], snowMat); k.box([x - 2, y + 1.3, z], [2.6, 0.08, 0.8], teak, 0, [0, 0, 0.9]); k.rod([x + 0.9, y + 5.4, z + 1], 0.03, 1.6, gloss); k.box([x + 0.9, y + 5.9, z + 1.4], [0.02, 0.5, 0.8], HUES[2]); }
  { const y = landY(NET.x, NET.z); for (const s of [-1, 1]) k.rod([NET.x, y + 1.25, NET.z + s * 4.5], 0.06, 2.5, HUES[1]); for (let i = 0; i <= 6; i++) k.box([NET.x, y + 1.5 + i * 0.15, NET.z], [0.012, 0.014, 9], rope); for (let i = 0; i <= 45; i++) k.box([NET.x, y + 1.95, NET.z - 4.5 + i * 0.2], [0.012, 0.9, 0.014], rope); k.add(new SphereGeometry(0.11, 18, 12), HUES[2], [NET.x + 2, landY(NET.x + 2, NET.z) + 0.11, NET.z + 1]); }
  { const { x, z } = BAR; k.box([x, G + 1.5, z], [3.6, 3, 6.4], planks, 1.4); k.box([x + 1.9, G + 1.5, z], [0.1, 1.3, 4.4], M.black); k.box([x + 1.96, G + 1.5, z], [0.04, 1.2, 4.2], M.warm); k.box([x + 2.3, G + 0.95, z], [0.8, 0.08, 4.8], teak); k.box([x + 0.5, G + 3.15, z], [5.4, 0.2, 7], HUES[1], 0, [0, 0, -0.06]); k.box([x + 0.5, G + 3.32, z], [5.3, 0.14, 6.9], snowMat, 0, [0, 0, -0.06]); k.text('CITY BEACH', '#ffffff', [x + 1.88, G + 2.6, z], 0.6, Math.PI / 2); }
};
/** Deckchairs in pairs under their parasols, and a lifebuoy on the guards' tower. */
const LOUNGE: Thing[] = [...SUNBEDS.map((b): Thing => ({ n: 'deckchair', x: b.x, y: landY(b.x, b.z), z: b.z, turn: Math.PI / 2 + (b.hue - 1) * 0.12 })), { n: 'lifebuoy', x: TOWER.x + 1.24, y: landY(TOWER.x, TOWER.z) + 1.7, z: TOWER.z, turn: Math.PI / 2 }];
const lakeside = (k: Kit) => {
  pier(k, 2); footbridge(k);
  for (const b of LAKE_BENCHES) { k.box([b.x, G + 0.46, b.z], [1.6, 0.07, 0.42], planks, 1, [0, b.turn, 0]); k.box([b.x - Math.sin(b.turn) * 0.2, G + 0.75, b.z - Math.cos(b.turn) * 0.2], [1.6, 0.4, 0.06], planks, 1, [0, b.turn, 0]); for (const s of [-0.6, 0.6]) k.box([b.x + Math.cos(b.turn) * s, G + 0.23, b.z - Math.sin(b.turn) * s], [0.07, 0.46, 0.4], M.black, 0, [0, b.turn, 0]); }
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + 0.1, x = LAKE.x + Math.cos(a) * (LAKE.a + 9.3), z = LAKE.z + Math.sin(a) * (LAKE.b + 9.3); if (Math.abs(x - LAKE.x) < 5) continue; k.box([x, G + 0.5, z], [0.14, 1, 0.14], M.black); k.box([x, G + 1.05, z], [0.2, 0.16, 0.2], M.warm); }
};

export function Harbour() {
  const h = useDay((d) => d.h), plane = useRef<Mesh>(null), pond = useRef<Mesh>(null);
  useEffect(() => {
    const s = sky(h); for (const m of [sea, still]) { const u = m.uniforms, set = (c: Color, v: number[], k = 1) => c.setRGB((v[0] / 255) * k, (v[1] / 255) * k, (v[2] / 255) * k, SRGBColorSpace); set(u.zenith.value, s.zenith); set(u.horizon.value, s.horizon); set(u.sun.value, s.sun); u.haze.value.setRGB(s.horizon[0] / 255, s.horizon[1] / 255, s.horizon[2] / 255); u.dark.value = s.dark; u.sunAt.value = sunward(h).toArray(); }
  }, [h]);
  useFrame(({ clock }) => {
    sea.uniforms.time.value = still.uniforms.time.value = clock.elapsedTime; const p = plane.current!, { x, z } = abroad;
    p.visible = x > 100; p.position.set(Math.max(1486, Math.round(x / 40) * 40), SEA, Math.round(z / 40) * 40); pond.current!.visible = Math.hypot(x - LAKE.x, z - LAKE.z) < 520;
  });
  return (
    <>
      <mesh ref={plane} geometry={open} material={sea} frustumCulled={false} /><mesh geometry={sand} material={sandMat} userData={FLAT} /><mesh geometry={decks} material={concrete} />
      <mesh geometry={bank} material={snowGround} userData={FLAT} /><mesh ref={pond} geometry={lake} material={still} position={[LAKE.x, SEA, LAKE.z]} />
      <Nearby away={() => Math.hypot(abroad.x - 630, abroad.z - 570)} make={330} show={330}><Built make={marina} /></Nearby>
      <Nearby away={() => Math.hypot(abroad.x - 580, abroad.z - 368)} make={330} show={330}><Built make={sands} /><Things list={LOUNGE} /></Nearby>
      <Nearby away={() => Math.hypot(abroad.x - LAKE.x, abroad.z - LAKE.z)} make={280} show={280}><Built make={lakeside} /></Nearby>
      <Nearby away={() => Math.hypot(Math.max(0, SPAN.x0 - abroad.x, abroad.x - SPAN.x1), abroad.z - SPAN.z)} make={430} show={430}><Built make={bridge} /></Nearby>
      {BOATS.map((b) => <Nearby key={b.hull} away={() => Math.hypot(abroad.x - b.x, abroad.z - b.z)} make={400} show={400}><Afloat what={b.hull} place={() => ({ x: b.x, z: b.z, yaw: b.yaw, lean: b.steer * Math.min(0.12, Math.abs(b.v) * 0.012) })} /></Nearby>)}
      {MOORED.map((m, i) => <Nearby key={i} away={() => Math.hypot(abroad.x - m.x, abroad.z - m.z)} make={400} show={400}><Afloat what="yacht" place={() => m} size={m.s} /></Nearby>)}
      {SAILS.map((s, i) => <Nearby key={i} away={() => Math.hypot(abroad.x - s.x, abroad.z - s.z) - s.r} make={400} show={400}><Afloat what="sail" place={(t) => { const a = i * 2 + t * s.w; return { x: s.x + Math.cos(a) * s.r, z: s.z + Math.sin(a) * s.r, yaw: -a + (s.w > 0 ? 0 : Math.PI), lean: 0.13 }; }} /></Nearby>)}
    </>
  );
}
