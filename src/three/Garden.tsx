/** The snowy garden outside the café's glass door: it runs along the brick side of the exam room and round to the street seen from
 *  the big window. Falling snow, fir trees, a fence, fairy lights, footprints that stay, snowballs and a snowman to build. */
import { useFrame } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import { type BufferAttribute, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DoubleSide, type Group, InstancedMesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, type Points, Quaternion, RepeatWrapping, SphereGeometry, SRGBColorSpace, Vector3 } from 'three';
import { sky, useDay } from './day';
import { wallPieces } from './Doors';
import { M } from './finishes';
import { rise, type Box as Area, BUILDINGS, CAFE, CAFE_SHELL, CAFE_WINDOW, CITY, CITY_FIRS, ENTRY_SHELL, EXAM_SHELL, EXIT, FENCES, FIRS, FRONT_DOOR, GARDEN, GROUND, HALL, inGarden, REAR_SHELL, onTerrace, REST, SNOWMAN, SPEAK, TERRACE_DOOR, UP, WINDOW } from './layout';
import { flash } from './Fireworks';
import { Firs, firTint } from './Firs';
import { BRICK, brick, glitter, planks, snowy } from './photo';
import { abroad, indoor, inTheOpen, pose, site } from './pose';
import { Box, FLAT, Sheet } from './shapes';
import { balls, fly, SNOWMAN_BALLS, useSnow } from './snow';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { plots } from './roadPlan';
import { setOutdoors, sfx } from './sound';

const rng = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, repeat = false): CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!, rng(7));
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

export const snowMat = snowy(new MeshStandardMaterial({ color: '#f4f6fb', roughness: 0.95 }));
export const snowGround = new MeshStandardMaterial({ roughness: 1, map: paint(512, 512, (g, r) => {
  g.fillStyle = '#f3f4f8'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 240; i++) {   // soft hollows and humps, drawn again across each edge so that the pattern joins up
    const x = r() * 512, y = r() * 512, s = 14 + r() * 50, c = r() > 0.5 ? '255,255,255' : '176,188,214', a = 0.1 + r() * 0.12;
    for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
      const f = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, s);
      f.addColorStop(0, `rgba(${c},${a})`); f.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = f; g.fillRect(x + dx - s, y + dy - s, s * 2, s * 2);
    }
  }
}, true) });
snowy(snowGround);
const wood = planks;

/** As the day turns to evening the snow and the walls go blue and dim, like the town behind them. */
function useDusk() {
  const h = useDay((d) => d.h);
  useEffect(() => {
    const k = sky(h).dark, mix = (m: MeshStandardMaterial, day: string, dusk: string) => m.color.set(day).lerp(new Color(dusk), k);
    mix(snowGround, '#ffffff', '#63708f'); mix(snowMat, '#f4f6fb', '#65718f'); mix(brick, '#ffffff', '#a3a9c6'); brick.color.multiplyScalar(1.7); mix(planks, '#ffffff', '#8d93b0'); planks.color.multiplyScalar(1.5);
    firTint.value.set('#ffffff').lerp(new Color('#8b93a8'), k); glitter.value = 1 - 0.75 * k;
  }, [h]);
}

/** Many copies of one shape in one draw. */
export function Many({ geometry, material, at }: { geometry: ConstructorParameters<typeof InstancedMesh>[0]; material: ConstructorParameters<typeof InstancedMesh>[1]; at: { p: [number, number, number]; s?: [number, number, number]; r?: [number, number, number] }[] }) {
  const mesh = useMemo(() => {
    const m = new InstancedMesh(geometry, material, at.length), o = new Object3D();
    at.forEach(({ p, s = [1, 1, 1], r = [0, 0, 0] }, i) => { o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.computeBoundingSphere();
    return m;
  }, [geometry, material, at]);
  return <primitive object={mesh} />;
}

const ball = new SphereGeometry(1, 40, 24), small = new SphereGeometry(1, 14, 8), heap = new SphereGeometry(1, 20, 7, 0, Math.PI * 2, 0, Math.PI * 0.6), post = new CylinderGeometry(0.05, 0.06, 1, 10), bulb = new SphereGeometry(0.03, 8, 6);
const bulbMat = new MeshBasicMaterial({ color: '#ffd98a', toneMapped: false }), wire = new MeshStandardMaterial({ color: '#1d2422' });

/** Snow heaped at the foot of each fir, round the trunk. */
const mounds = FIRS.map((f) => ({ p: [f.x, GROUND - 0.02, f.z] as [number, number, number], s: [f.h * 0.09, 0.08, f.h * 0.08] as [number, number, number] }));

/** The fence's straight runs, from corner to corner. */
const RUNS = FENCES;
const posts = RUNS.flatMap(([ax, az, bx, bz]) => { const n = Math.round(Math.hypot(bx - ax, bz - az) / 1.8); return Array.from({ length: n + 1 }, (_, i) => [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n]); });
const postAt = posts.map(([x, z]) => ({ p: [x, 0.47, z] as [number, number, number] }));
const postCaps = posts.map(([x, z]) => ({ p: [x, 0.98, z] as [number, number, number], s: [0.085, 0.05, 0.085] as [number, number, number] }));

/** Snow drifted up against the walls and the fence: long low heaps, thin enough across not to come through the walls. */
const drifts = (() => {
  const r = rng(5), out: { p: [number, number, number]; s: [number, number, number] }[] = [];
  const along = (ax: number, az: number, bx: number, bz: number, deep: number, gap: (x: number) => boolean = () => false) => {
    const n = Math.round(Math.hypot(bx - ax, bz - az) / 0.7), alongX = az === bz;
    for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n, l = 0.45 + r() * 0.35, w = deep * (0.7 + r() * 0.3); if (!gap(x)) out.push({ p: [x, GROUND - 0.03, z], s: [alongX ? l : w, 0.09 + r() * 0.13, alongX ? w : l] }); }
  };
  const E = EXAM_SHELL, N = ENTRY_SHELL;
  along(E.minX - 0.12, 5.6, E.minX - 0.12, E.minZ, 0.4);
  along(E.minX, E.minZ - 0.12, E.maxX - 0.3, E.minZ - 0.12, 0.4);
  along(E.maxX + 0.12, E.minZ + 0.3, E.maxX + 0.12, N.minZ - 0.3, 0.4);
  along(N.minX + 0.4, N.minZ - 0.12, N.maxX, N.minZ - 0.12, 0.4, (x) => Math.abs(x - FRONT_DOOR.x) < 1.9);
  along(CAFE_SHELL.minX, CAFE_SHELL.minZ - 0.1, E.minX - 0.6, CAFE_SHELL.minZ - 0.1, 0.36, (x) => Math.abs(x - EXIT.x) < EXIT.width / 2 + 0.7);
  RUNS.forEach((q) => along(...q, 0.6));
  return out;
})();

/** Fairy lights hung in loops along the exam room's side and over the café's door. */
const lights = (() => {
  const out: [number, number, number][] = [];
  const swag = (a: [number, number, number], b: [number, number, number]) => { for (let i = 0; i < 9; i++) { const k = i / 9; out.push([a[0] + (b[0] - a[0]) * k, a[1] - 0.32 * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k]); } };
  const X = EXAM_SHELL.minX - 0.05, Z = CAFE_SHELL.minZ - 0.05;
  for (let i = 0; i < 8; i++) swag([X, 3.2, 6.2 - i * 2.17], [X, 3.2, 6.2 - (i + 1) * 2.17]);
  for (let i = 0; i < 2; i++) swag([CAFE_SHELL.minX + 0.1 + i * 2.1, 2.98, Z], [CAFE_SHELL.minX + 0.1 + (i + 1) * 2.1, 2.98, Z]);
  return out;
})();
const bulbAt = lights.map((p) => ({ p }));

/** The back of the building, for whoever walks round it: brick, with a row of frosted windows, under one snowy roof. */
const pane = new MeshStandardMaterial({ color: '#7d8b96', roughness: 0.25, metalness: 0.2 });
function Rear() {
  const R = REAR_SHELL, C = CAFE_SHELL, H = R.height, along = (z: number, a: number, b: number, h = H) => <Box at={[(a + b) / 2, h / 2 - 0.05, z]} size={[b - a, h + 0.1, 0.05]} mat={brick} u={BRICK} />, down = (x: number, a: number, b: number) => <Box at={[x, H / 2 - 0.05, (a + b) / 2]} size={[0.05, H + 0.1, b - a]} mat={brick} u={BRICK} />;
  return (
    <>
      {along(R.maxZ, R.minX, R.maxX)}{along(C.maxZ, C.minX, R.minX, C.height)}{along(R.minZ, ENTRY_SHELL.maxX - 0.1, R.maxX)}{down(R.minX, C.maxZ - 0.1, R.maxZ)}{down(R.maxX, R.minZ, R.maxZ)}
      <Box at={[(R.minX + R.maxX) / 2, H + 0.06, (HALL.z0 + R.maxZ) / 2 + 0.1]} size={[R.maxX - R.minX + 0.3, 0.14, R.maxZ - HALL.z0 + 0.3]} mat={snowMat} />
      {[-3, 0.2, 3.4, 6.6, 9.8].map((x) => (
        <group key={x} position={[x, 2.1, R.maxZ + 0.03]}>
          <Box at={[0, 0, 0]} size={[1.5, 0.8, 0.05]} mat={M.black} /><Box at={[-0.36, 0, 0.01]} size={[0.66, 0.68, 0.05]} mat={pane} /><Box at={[0.36, 0, 0.01]} size={[0.66, 0.68, 0.05]} mat={pane} /><Box at={[0, -0.41, 0.07]} size={[1.56, 0.06, 0.14]} mat={snowMat} />
        </group>
      ))}
    </>
  );
}
function Shell() {
  // the café's outer wall, with the door and the window cut out of it
  const front = useMemo(() => wallPieces([EXIT, CAFE_WINDOW], CAFE_SHELL.minX, EXAM_SHELL.minX, CAFE_SHELL.height), []);
  const E = EXAM_SHELL, C = CAFE_SHELL, len = E.maxZ - E.minZ, w = E.maxX - E.minX, z = E.minZ + 0.02;
  return (
    <group>
      <Box at={[E.minX + 0.02, E.height / 2, (E.minZ + E.maxZ) / 2]} size={[0.04, E.height, len]} mat={brick} u={BRICK} />
      <Box at={[E.maxX - 0.02, E.height / 2, (E.minZ + E.maxZ) / 2]} size={[0.04, E.height, len]} mat={brick} u={BRICK} />
      {/* round the big window */}
      <Box at={[(E.minX + E.maxX) / 2, WINDOW.y0 / 2 - 0.05, z]} size={[w, WINDOW.y0 - 0.02, 0.04]} mat={brick} u={BRICK} />
      <Box at={[(E.minX + E.maxX) / 2, (WINDOW.y1 + E.height) / 2, z]} size={[w, E.height - WINDOW.y1, 0.04]} mat={brick} u={BRICK} />
      {[[E.minX, WINDOW.x0], [WINDOW.x1, E.maxX]].map(([a, b]) => <Box key={a} at={[(a + b) / 2, (WINDOW.y0 + WINDOW.y1) / 2, z]} size={[b - a, WINDOW.y1 - WINDOW.y0 + 0.1, 0.04]} mat={brick} u={BRICK} />)}
      {front.map(([x, y, pw, h], i) => <Box key={i} at={[x, y, C.minZ + 0.02]} size={[pw, h, 0.04]} mat={brick} u={BRICK} />)}
      <Box at={[CAFE_WINDOW.x, CAFE_WINDOW.sill / 2, C.minZ + 0.02]} size={[CAFE_WINDOW.width, CAFE_WINDOW.sill, 0.04]} mat={brick} u={BRICK} />
      <Box at={[C.minX + 0.02, C.height / 2, (C.minZ + C.maxZ) / 2]} size={[0.04, C.height, C.maxZ - C.minZ]} mat={brick} u={BRICK} />
      {/* snow along the tops of the walls */}
      {/* the other roofs, seen from the terrace: the café, the hall, the restrooms and the speaking room */}
      {[[C.minX, C.maxX, C.minZ, C.maxZ], [C.maxX, HALL.x1 + 0.1, HALL.z0, SPEAK.z0], [-4.6, 7.7, SPEAK.z0, REST.z1 + 0.2], [7.7, SPEAK.x1 + 0.2, SPEAK.z0, SPEAK.z1 + 0.2]].map(([a, b, c, d]) => <Box key={a} at={[(a + b) / 2, C.height - 0.03, (c + d) / 2]} size={[b - a, 0.16, d - c]} mat={snowMat} />)}
      <Box at={[(HALL.x1 + SPEAK.x1) / 2 + 0.2, C.height / 2, HALL.z0 + 2]} size={[1.6, C.height, 0.05]} mat={brick} u={BRICK} />
      <Rear />
      <Box at={[(C.minX + E.minX) / 2 - 0.05, C.height + 0.05, C.minZ + 0.12]} size={[E.minX - C.minX, 0.14, 0.42]} mat={snowMat} />
      <Box at={[C.minX + 0.12, C.height + 0.05, (C.minZ + C.maxZ) / 2]} size={[0.42, 0.14, C.maxZ - C.minZ]} mat={snowMat} />
      {/* a canopy over the door */}
      <Box at={[EXIT.x, EXIT.height + 0.14, C.minZ - 0.4]} size={[EXIT.width + 0.5, 0.06, 0.85]} mat={M.black} />
      <Box at={[EXIT.x, EXIT.height + 0.21, C.minZ - 0.4]} size={[EXIT.width + 0.46, 0.09, 0.8]} mat={snowMat} />
      <Box at={[EXIT.x, EXIT.height + 0.106, C.minZ - 0.4]} size={[EXIT.width - 0.2, 0.01, 0.06]} mat={M.warm} />
      <Box at={[EXIT.x, GROUND + 0.012, C.minZ - 0.42]} size={[EXIT.width, 0.03, 0.75]} mat={M.black} />
    </group>
  );
}

/** Two glass leaves that slide apart for whoever comes near, hung on a wall's inner face (`inside`): along x, or along z when `turned`. */
/** `at`: the other exam center it is in, if it is in one; `who`: where the visitor is, for a door that stands in some other building. */
export function SlidingDoor({ door, inside, turned = false, y = 0, at = null, who }: { at?: number | null; who?: () => { x: number; z: number } | null; door: { x: number; z: number; width: number; height: number }; inside: number; turned?: boolean; y?: number }) {
  const left = useRef<Group>(null), right = useRef<Group>(null), k = useRef(0), was = useRef(false);
  useFrame((_, delta) => {
    const p = who ? who() : site() === at ? indoor : null, open = !!p && pose.level === (y ? 1 : 0) && Math.hypot(p.x - (turned ? inside : door.x), p.z - (turned ? door.z : inside)) < 1.9;
    if (open !== was.current) { was.current = open; if (open) sfx.doorOpen(); else sfx.doorClose(); }
    k.current += ((open ? 1 : 0) - k.current) * Math.min(1, delta * 5);
    const d = (door.width / 2 - 0.04) * k.current;
    if (left.current) left.current.position.x = -door.width / 4 - d;
    if (right.current) right.current.position.x = door.width / 4 + d;
  });
  const w = door.width / 2 + 0.02, h = door.height - 0.02;
  return (
    <group position={turned ? [inside, y, door.z] : [door.x, y, inside]} rotation-y={turned ? Math.PI / 2 : 0}>
      <Box at={[0, door.height + 0.05, 0.005]} size={[turned ? door.width + 0.2 : door.width * 2, 0.1, 0.1]} mat={M.black} />
      {[left, right].map((ref, i) => (
        <group key={i} ref={ref} position={[(i ? 1 : -1) * (door.width / 4), 0, 0]}>
          <mesh position={[0, h / 2, 0]}><boxGeometry args={[w - 0.08, h - 0.08, 0.012]} /><meshStandardMaterial color="#dbe8f2" transparent opacity={0.14} roughness={0.05} metalness={0.2} depthWrite={false} /></mesh>
          {[-1, 1].map((s) => <Box key={s} at={[s * (w / 2 - 0.025), h / 2, 0]} size={[0.05, h, 0.04]} mat={M.black} />)}
          {[0.05, h - 0.025].map((q, j) => <Box key={q} at={[0, q, 0]} size={[w - 0.1, j ? 0.05 : 0.09, 0.038]} mat={M.black} />)}
          {[0.035, -0.035].map((z) => <mesh key={z} material={M.steel} position={[(i ? -1 : 1) * (w / 2 - 0.09), 1.1, z]}><cylinderGeometry args={[0.012, 0.012, 0.5, 12]} /></mesh>)}
        </group>
      ))}
    </group>
  );
}

/** The roofs near the visitor, looked for again as they go. */
let lift = 0;   // the snow comes up with whoever goes over a bridge
let roofs: Area[] = [], from = { x: 1e9, z: 1e9 };
/** What the snow lands on: the ground, or the roofs. */
const lands = (x: number, z: number) => (Math.abs(x) > 40 || Math.abs(z) > 48 ? (roofs.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) ? 7 : GROUND + rise(x, z) - lift) : byTheGarden(x, z));
const byTheGarden = (x: number, z: number) =>
  z < CITY.shops ? 6 : x < EXAM_SHELL.minX && z < GARDEN.z1 ? GROUND : z < EXAM_SHELL.minZ ? GROUND : z > GARDEN.z1 ? (x > -9 && x < 14 ? UP : GROUND) : x < EXAM_SHELL.maxX ? UP : z > ENTRY_SHELL.minZ && x < ENTRY_SHELL.maxX ? ENTRY_SHELL.height : GROUND;

/** Snow falling all round the visitor, wherever they go: a flake left behind comes in again on the other side, and one that reaches
 *  the ground, a roof or a wall starts again at the top. */
function GardenSnow() {
  const ref = useRef<Points>(null);
  const N = 3000, TOP = 9.5, R = 17;
  const { positions, speed, phase, dot } = useMemo(() => {
    const r = rng(9), p = new Float32Array(N * 3), s = new Float32Array(N), ph = new Float32Array(N);
    for (let i = 0; i < N; i++) { p[i * 3] = (r() * 2 - 1) * R; p[i * 3 + 2] = (r() * 2 - 1) * R; p[i * 3 + 1] = r() * TOP; s[i] = 0.45 + r() * 0.6; ph[i] = r() * 6.28; }
    return { positions: p, speed: s, phase: ph, dot: paint(32, 32, (g) => { const f = g.createRadialGradient(16, 16, 0, 16, 16, 16); f.addColorStop(0, '#fff'); f.addColorStop(0.55, 'rgba(255,255,255,.6)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 32, 32); }) };
  }, []);
  useFrame(({ clock }, delta) => {
    const pts = ref.current; if (!pts) return;
    const t = clock.elapsedTime, dt = Math.min(delta, 0.05), near = (v: number, c: number) => v - 2 * R * Math.round((v - c) / (2 * R));
    if (Math.hypot(abroad.x - from.x, abroad.z - from.z) > 4) { from = { x: abroad.x, z: abroad.z }; roofs = BUILDINGS.filter((b) => b.minX < from.x + 24 && b.maxX > from.x - 24 && b.minZ < from.z + 24 && b.maxZ > from.z - 24); }
    pts.position.y = lift = rise(abroad.x, abroad.z);
    for (let i = 0; i < N; i++) {
      const j = i * 3;
      positions[j + 1] -= speed[i] * dt;
      positions[j] = near(positions[j] + (Math.sin(t * 0.7 + phase[i]) * 0.3 + 0.12) * dt, abroad.x);
      positions[j + 2] = near(positions[j + 2], abroad.z);
      if (Math.hypot(positions[j] - abroad.x, positions[j + 2] - abroad.z) < 0.9) positions[j] += 1.8;   // none right in front of the eye
      if (positions[j + 1] < lands(positions[j] + 0.1, positions[j + 2] + 0.1)) positions[j + 1] = TOP - speed[i];
    }
    (pts.geometry.attributes.position as BufferAttribute).needsUpdate = true;
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
      <pointsMaterial map={dot} size={0.07} sizeAttenuation transparent depthWrite={false} color="#ffffff" toneMapped={false} />
    </points>
  );
}

/** A pool of small things put down in turn, the oldest making room for the newest. */
function pool(geometry: ConstructorParameters<typeof InstancedMesh>[0], material: ConstructorParameters<typeof InstancedMesh>[1], n: number) {
  const m = new InstancedMesh(geometry, material, n), o = new Object3D();
  o.scale.setScalar(0); o.updateMatrix();
  for (let i = 0; i < n; i++) m.setMatrixAt(i, o.matrix);
  m.frustumCulled = false;
  return m;
}

/** The visitor's footprints, the balls in the air, and the snow left where they burst. */
function Traces() {
  const o = useMemo(() => new Object3D(), []), q = useMemo(() => new Quaternion(), []), n3 = useMemo(() => new Vector3(), []);
  const parts = useMemo(() => {
    const print = paint(64, 128, (g) => {
      g.fillStyle = 'rgba(112,126,164,.62)'; g.filter = 'blur(3px)';
      g.beginPath(); g.ellipse(32, 42, 18, 32, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(32, 102, 14, 18, 0, 0, 7); g.fill();
    });
    const blot = paint(128, 128, (g, r) => {
      g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 30, 0, 7); g.fill();
      for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = 22 + r() * 36; g.beginPath(); g.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 2 + r() * (60 - d) * 0.28, 0, 7); g.fill(); }
    });
    const flat = (map: CanvasTexture, side = false) => new MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, ...(side ? { side: DoubleSide } : {}) });
    return {
      prints: pool(new PlaneGeometry(0.13, 0.3).rotateX(-Math.PI / 2), flat(print), 160),
      blots: pool(new PlaneGeometry(0.42, 0.42), flat(blot, true), 40),
      flying: pool(new SphereGeometry(0.055, 14, 10), snowMat, balls.length),
      bits: pool(new SphereGeometry(0.018, 6, 5), snowMat, 80),
    };
  }, []);
  const bits = useMemo(() => Array.from({ length: 80 }, () => ({ p: new Vector3(), v: new Vector3(), life: 0 })), []);
  const at = useRef({ x: 0, z: 0, foot: 0, print: 0, blot: 0, bit: 0, out: false, air: false });

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05), s = at.current;
    const roof = pose.level === 1 && onTerrace(pose.x, pose.z), air = roof || inTheOpen(), out = roof || (pose.level === 0 && pose.branch === null && inGarden(pose.x, pose.z));
    snowGround.emissive.copy(flash); snowMat.emissive.copy(flash);
    if (air !== s.air) { s.air = air; setOutdoors(air); }
    if (out !== s.out) { s.out = out; s.x = pose.x; s.z = pose.z; }
    const dx = pose.x - s.x, dz = pose.z - s.z, gone = Math.hypot(dx, dz);
    if (out && gone > 0.45) {
      s.foot ^= 1; s.x = pose.x; s.z = pose.z;
      if (gone < 1.5 && !(roof && Math.abs(pose.z - TERRACE_DOOR.z) < 0.7 && pose.x > 0.6)) {   // not on the boards, nor after being set down somewhere else
        const side = s.foot ? 0.11 : -0.11;
        o.position.set(pose.x - (dz / gone) * side, (roof ? UP : GROUND) + 0.012, pose.z + (dx / gone) * side);
        o.rotation.set(0, Math.atan2(-dx, -dz), 0); o.scale.setScalar(1); o.updateMatrix();
        parts.prints.setMatrixAt(s.print, o.matrix); parts.prints.instanceMatrix.needsUpdate = true;
        s.print = (s.print + 1) % 160;
      }
    }
    balls.forEach((b, i) => {
      if (b.live) {
        const n = fly(b, dt, useSnow.getState().stage);
        if (n) {
          sfx.splat();
          n3.set(...n); q.setFromUnitVectors(new Vector3(0, 0, 1), n3);
          o.position.set(b.p[0], b.p[1], b.p[2]).addScaledVector(n3, 0.012); o.quaternion.copy(q); o.rotateZ(i * 1.7); o.scale.setScalar(1); o.updateMatrix();
          if (Math.hypot(b.p[0] - SNOWMAN.x, b.p[2] - SNOWMAN.z) < 0.6) o.matrix.makeScale(0, 0, 0);   // white on white, and he is round
          parts.blots.setMatrixAt(s.blot, o.matrix); parts.blots.instanceMatrix.needsUpdate = true; s.blot = (s.blot + 1) % 40;
          for (let k = 0; k < 10; k++) {
            const bit = bits[s.bit]; s.bit = (s.bit + 1) % 80;
            bit.p.set(...b.p); bit.life = 0.6;
            bit.v.set((Math.random() - 0.5) * 2.4, Math.random() * 1.8, (Math.random() - 0.5) * 2.4).addScaledVector(n3, 1.3);
          }
        }
      }
      o.position.set(...b.p); o.quaternion.identity(); o.scale.setScalar(b.live ? 1 : 0); o.updateMatrix();
      parts.flying.setMatrixAt(i, o.matrix);
    });
    parts.flying.instanceMatrix.needsUpdate = true;
    if (bits.some((b) => b.life > 0)) {
      bits.forEach((b, i) => {
        if (b.life > 0) { b.life -= dt; b.v.y -= 7 * dt; b.p.addScaledVector(b.v, dt); }
        o.position.copy(b.p); o.quaternion.identity(); o.scale.setScalar(Math.max(0, b.life / 0.6)); o.updateMatrix();
        parts.bits.setMatrixAt(i, o.matrix);
      });
      parts.bits.instanceMatrix.needsUpdate = true;
    }
  });
  return <>{Object.values(parts).map((m, i) => <primitive key={i} object={m} />)}</>;
}

/** A ball rolled by hand: not quite round, with lumps and flat places. */
const rolled = [1, 2, 3].map((seed) => {
  const g = new SphereGeometry(1, 64, 44), p = g.attributes.position, v = new Vector3(), r = rng(seed * 91), W = Array.from({ length: 9 }, (_, i) => ({ d: new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), f: 2.5 + i * 1.3, o: r() * 6.28 }));
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = W.reduce((a, w) => a + Math.sin(v.dot(w.d) * w.f + w.o) / w.f, 0); v.multiplyScalar(1 + n * 0.042); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return g;
});
/** Stocking stitch: rows of small V's. */
const knit = new MeshStandardMaterial({ roughness: 1, map: paint(128, 128, (g) => {
  g.fillStyle = '#6d0f17'; g.fillRect(0, 0, 128, 128); g.lineWidth = 6; g.lineCap = 'round';
  for (let y = -1; y < 9; y++) for (let x = 0; x < 8; x++) { g.strokeStyle = (y + 8) % 4 < 1 ? '#e9dccb' : '#b3202a'; const X = x * 16 + 8, Y = y * 16; g.beginPath(); g.moveTo(X - 5, Y); g.lineTo(X, Y + 11); g.lineTo(X + 5, Y); g.stroke(); }
}, true) });
const knitRound = knit.clone(); knitRound.map = knit.map!.clone(); knitRound.map.repeat.set(9, 2);
const carrot = (() => { const g = new ConeGeometry(0.034, 0.24, 20, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + 0.09 * Math.sin(y * 260) + 0.05 * Math.sin(y * 97); p.setX(i, p.getX(i) * k + (y + 0.12) ** 2 * 0.25); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g; })();

/** The snowman: a heap of snow to begin with, then each piece pops into place as it is added. */
function Snowman() {
  const stage = useSnow((s) => s.stage);
  const pieces = useRef<Group>(null), grown = useRef<number[]>([0, 1, 2, 3].map((i) => (i < stage ? 1 : 0)));
  useFrame((_, delta) => {
    pieces.current?.children.forEach((g, i) => {
      const k = (grown.current[i] = Math.min(1, grown.current[i] + (i < stage ? delta * 3 : 0)));
      g.visible = k > 0;
      g.scale.setScalar(Math.max(0.001, 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2));   // a little past full size, then back
    });
  });
  const coal = <meshStandardMaterial color="#16171a" roughness={0.8} />;
  const [, [my, mr], [hy, hr]] = SNOWMAN_BALLS;
  const on = (y: number, r: number, a: number, up: number): [number, number, number] => [Math.sin(a) * Math.cos(up) * r, y + Math.sin(up) * r, Math.cos(a) * Math.cos(up) * r];
  return (
    <group position={[SNOWMAN.x, 0, SNOWMAN.z]} rotation-y={SNOWMAN.turn}>
      <mesh geometry={ball} material={snowMat} position={[0, GROUND, 0]} scale={[0.56, 0.07, 0.54]} />
      <Sheet at={[0, GROUND + 0.008, 0]} size={[2, 2]} mat={M.contact} turn={FLAT} />
      <group ref={pieces}>
        {SNOWMAN_BALLS.map(([y, r], i) => <group key={y}><mesh geometry={rolled[i]} material={snowMat} position={[0, y, 0]} scale={[r, r * 0.95, r]} /></group>)}
        <group>
          {[-0.36, 0.36].map((a) => <mesh key={a} position={on(hy, hr * 0.98, a, 0.24)}><sphereGeometry args={[0.024, 10, 8]} />{coal}</mesh>)}
          {[-0.5, -0.26, 0, 0.26, 0.5].map((a) => <mesh key={a} position={on(hy, hr * 0.98, a, -0.46 + Math.abs(a) * 0.4)}><sphereGeometry args={[0.013, 8, 6]} />{coal}</mesh>)}
          {[0.34, 0.02, -0.3].map((u) => <mesh key={u} position={on(my, mr * 0.98, 0, u)}><sphereGeometry args={[0.024, 10, 8]} />{coal}</mesh>)}
          <mesh position={[0, hy, hr + 0.08]} rotation-x={Math.PI / 2}><primitive object={carrot} attach="geometry" /><meshStandardMaterial color="#d9661a" roughness={0.75} /></mesh>
          {/* the scarf */}
          <mesh position={[0, 1.265, 0]} rotation-x={Math.PI / 2}><torusGeometry args={[0.185, 0.055, 16, 48]} /><primitive object={knitRound} attach="material" /></mesh>
          <mesh position={[0.13, 1.1, 0.29]} rotation={[-0.14, 0.3, 0.1]}><boxGeometry args={[0.11, 0.34, 0.03]} /><primitive object={knit} attach="material" /></mesh>
          {/* the hat */}
          <group position={[0, hy + hr * 0.78, -0.02]} rotation={[-0.1, 0, 0.09]}>
            <mesh material={M.black}><cylinderGeometry args={[0.25, 0.25, 0.025, 36]} /></mesh>
            <mesh material={M.black} position={[0, 0.14, 0]}><cylinderGeometry args={[0.165, 0.155, 0.27, 36]} /></mesh>
            <mesh position={[0, 0.045, 0]}><cylinderGeometry args={[0.161, 0.161, 0.05, 36]} /><meshStandardMaterial color="#b3202a" roughness={0.9} /></mesh>
          </group>
          {/* arms of twigs */}
          {[-1, 1].map((s) => (
            <group key={s} position={[s * mr * 0.85, my + 0.08, 0]} rotation-z={s * -0.95}>
              <mesh material={wood} position={[0, 0.27, 0]}><cylinderGeometry args={[0.01, 0.017, 0.56, 8]} /></mesh>
              {[-0.6, 0.6].map((a) => <mesh key={a} material={wood} position={[Math.sin(a) * 0.06, 0.48, 0]} rotation-z={-a}><cylinderGeometry args={[0.006, 0.009, 0.16, 6]} /></mesh>)}
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

/** Snow as far as the haze, from the street back; its pattern repeats every five metres. */
export const snowfield = (x0: number, x1: number, z0: number, z1: number) => {
  const g = new PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, GROUND, (z0 + z1) / 2), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 5.1, -p.getZ(i) / 5.1);
  return g;
};
const southGround = mergeGeometries(plots.filter((p) => p.z0 > CITY.farKerb).map((p) => snowfield(p.x0, p.x1, p.z0, p.z1)))!;

/** Seen by the sun alone: the buildings and the fir trees as plain solids, to throw their shadows. */
const unseen = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const cone = new ConeGeometry(1, 1, 14).translate(0, 0.5, 0);
function Shades() {
  const solids = [EXAM_SHELL, ENTRY_SHELL, CAFE_SHELL, { minX: HALL.x0, maxX: SPEAK.x1, minZ: HALL.z0, maxZ: REST.z1, height: 3 }];
  return (
    <>
      {solids.map((b, i) => <mesh key={i} material={unseen} userData={{ caster: true }} position={[(b.minX + b.maxX) / 2, b.height / 2 - 0.1, (b.minZ + b.maxZ) / 2]}><boxGeometry args={[b.maxX - b.minX - 0.12, b.height, b.maxZ - b.minZ - 0.12]} /></mesh>)}
      {[...FIRS, ...CITY_FIRS].flatMap((f) => [0.1, 0.36, 0.62].map((y, i) => <mesh key={`${f.x}:${f.z}:${i}`} geometry={cone} material={unseen} userData={{ caster: true }} position={[f.x, GROUND + f.h * y, f.z]} scale={[f.h * (0.25 - i * 0.065), f.h * 0.38, f.h * (0.25 - i * 0.065)]} />))}
    </>
  );
}

export function Garden() {
  useDusk();
  return (
    <group>
      <mesh geometry={southGround} material={snowGround} userData={{ flat: true }} />
      <Shades />
      <Shell />
      <SlidingDoor door={EXIT} inside={CAFE.z0 + 0.05} />
      <Suspense fallback={null}><Firs /></Suspense>
      <Many geometry={small} material={snowMat} at={mounds} />
      <Many geometry={post} material={wood} at={postAt} />
      <Many geometry={small} material={snowMat} at={postCaps} />
      {RUNS.map(([ax, az, bx, bz], i) => {
        const len = Math.hypot(bx - ax, bz - az), alongX = az === bz, c: [number, number] = [(ax + bx) / 2, (az + bz) / 2];
        const size = (h: number, t: number): [number, number, number] => (alongX ? [len, h, t] : [t, h, len]);
        return (
          <group key={i}>
            {[0.42, 0.8].map((y) => <Box key={y} at={[c[0], y, c[1]]} size={size(0.09, 0.035)} mat={wood} u={1.4} />)}
            <Box at={[c[0], 0.858, c[1]]} size={size(0.03, 0.05)} mat={snowMat} />
          </group>
        );
      })}
      <Many geometry={heap} material={snowMat} at={drifts} />
      <Many geometry={bulb} material={bulbMat} at={bulbAt} />
      <Box at={[EXAM_SHELL.minX - 0.02, 3.24, -2.5]} size={[0.02, 0.02, 17.4]} mat={wire} />
      <GardenSnow />
      <Snowman />
      <Traces />
    </group>
  );
}
