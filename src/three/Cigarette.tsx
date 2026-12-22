/** The ashtray by the front door, the lit cigarette at the bottom of the visitor's view, and its smoke. The smoke hangs in the
 *  air where it was breathed out, so it is left behind when they walk on. */
import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { CanvasTexture, Euler, type Group, type Material, type Mesh, type MeshBasicMaterial, Quaternion, SRGBColorSpace, Vector3 } from 'three';
import { carried } from './carried';
import { sky, useDay } from './day';
import { M } from './finishes';
import { ASHTRAY, GROUND } from './layout';
import { FLAT, Sheet } from './shapes';
import { drawn, Pack, raised, stickAt, tipAt } from './Pack';
import { BRANDS } from './packs';
import { useShop } from './shop';
import { breathing, drawing, LASTS, smoke, TAKE, updateSmoke } from './smoke';
import { LINKS, type Puff, puffCloud, thread } from './smokeLook';
import { getOutdoors } from './sound';

const N = 150, LONG = 0.06, FILTER = 0.024;
/** Curls of smoke: cloudy noise, stretched along bent paths and torn at the edges, so that no puff is a plain round blob. */
const table: number[] = [];
export function puffMap(seed: number) {
  const c = document.createElement('canvas'), S = 128; c.width = c.height = S;
  const g = c.getContext('2d')!, img = g.createImageData(S, S);
  if (!table.length) for (let i = 0; i < 4096; i++) table.push(Math.random());
  const hash = (x: number, y: number) => table[(x * 37 + y * 113 + seed * 1009 + 65536) & 4095];
  const soft = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
  const cloud = (x: number, y: number) => soft(x, y) * 0.5 + soft(x * 2.1 + 9, y * 2.1) * 0.28 + soft(x * 4.3, y * 4.3 + 5) * 0.14 + soft(x * 8.7 + 3, y * 8.7) * 0.08;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S - 0.5, v = y / S - 0.5, bx = cloud(u * 5 + 20, v * 5) - 0.5, by = cloud(u * 5, v * 5 + 40) - 0.5;
    const n = cloud((u + bx * 0.5) * 9 + 60, (v + by * 0.5) * 4.5 + 60), r = Math.hypot(u + bx * 0.35, v + by * 0.35) * 2.25;
    const a = Math.max(0, 1 - r) ** 1.3 * Math.max(0, (n - 0.36) * 3.1), i = (y * S + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = Math.min(255, a * 255);
  }
  g.putImageData(img, 0, 0);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  return t;
}

/** How the cigarette sits between the lips, from the eye. */
const LIPS = new Vector3(0.012, -0.066, -0.085), THREAD = 1.9;
export function Cigarette() {
  const camera = useThree((s) => s.camera), brand = useShop((s) => s.brand);
  const holder = useRef<Group>(null), stick = useRef<Group>(null), paper = useRef<Mesh>(null), ash = useRef<Mesh>(null), ember = useRef<Mesh>(null);
  const cloud = useMemo(() => puffCloud(N), []), line = useMemo(() => [thread(), thread()], []);
  const puffs = useMemo<Puff[]>(() => Array.from({ length: N }, () => ({ p: new Vector3(), v: new Vector3(), age: 1, life: 0, from: 0, to: 0, thick: 0, spin: 0, seed: 0 })), []);
  const links = useMemo(() => [0, 1].map(() => ({ p: Array.from({ length: LINKS }, () => new Vector3(0, -50, 0)), age: Array<number>(LINKS).fill(9), strong: Array<number>(LINKS).fill(0) })), []);
  const s = useRef({ next: 0, breath: 0, link: 0, any: false, hot: false });
  const [tip, ahead, lips, tilt, e] = useMemo(() => [new Vector3(), new Vector3(), new Vector3(), new Quaternion(), new Euler()], []);

  useFrame(({ clock }, delta) => {
    const now = clock.elapsedTime, dt = Math.min(delta, 0.05), h = holder.current;
    updateSmoke(now, getOutdoors());
    const lit = smoke.at !== null, t = lit ? now - smoke.at! : 0, taking = smoke.taking !== null ? now - smoke.taking : -1;
    if (h) h.visible = lit || taking > 0.3;
    let pull = 0; s.current.hot = false;
    if (h?.visible && stick.current && paper.current && ash.current && ember.current) {
      const T = lit ? TAKE.lit + t : taking, up2 = raised(T), burning = lit ? 1 : Math.max(0, Math.min(1, (T - TAKE.touch - 0.12) / 0.35));
      pull = Math.max(lit ? drawing(t) : 0, drawn(T));
      const left = LONG * (lit ? 1 - 0.72 * (t / LASTS) : 1), up = lit ? Math.min(1, (LASTS - t) / 0.5) : 1;
      h.position.copy(camera.position); h.quaternion.copy(camera.quaternion);
      lips.copy(LIPS); lips.y += 0.022 * up2 - 0.06 * (1 - up) + 0.004 * pull * (1 - up2);
      tilt.setFromEuler(e.set(-0.16 + 0.3 * up2 + 0.05 * pull * (1 - up2) + Math.sin(now * 1.6) * 0.012, -0.42, 0));
      if (lit) { stick.current.position.copy(lips); stick.current.quaternion.copy(tilt); } else stickAt(taking, lips, tilt, stick.current.position, stick.current.quaternion);
      tipAt.set(0, 0, -FILTER - left).applyQuaternion(tilt).add(lips);
      const glow = burning > 0;
      paper.current.scale.y = left; paper.current.position.z = -FILTER - left / 2;
      ash.current.visible = lit && t > 1.2; ash.current.scale.setScalar(Math.min(1, t / 5 + 0.3)); ember.current.visible = glow;
      ash.current.position.z = -FILTER - left - 0.003; ember.current.position.z = -FILTER - left - 0.0005;
      (ember.current.material as MeshBasicMaterial).color.setRGB(0.75 * burning + 1.6 * pull * burning, (0.16 + 0.5 * pull) * burning, (0.03 + 0.08 * pull) * burning);
      s.current.hot = burning > 0.3;
      h.updateMatrixWorld(true);
      ember.current.getWorldPosition(tip);
      ahead.set(0, 0, -1).applyQuaternion(camera.quaternion);
      s.current.breath -= dt;
      if (lit && breathing(t) && s.current.breath <= 0) {
        // a jet from the lips, fast and narrow, that slows down, spreads and rises
        s.current.breath = 0.02;
        const q = puffs[s.current.next]; s.current.next = (s.current.next + 1) % N;
        const wide = () => (Math.random() + Math.random() - 1) * 0.26, hard = 0.9 + Math.random() * 0.9;
        q.p.copy(camera.position).addScaledVector(ahead, 0.2); q.p.y -= 0.08;
        q.v.copy(ahead).multiplyScalar(hard).add(tip.clone().set(wide(), -0.1 + wide() * 0.6, wide()));
        q.age = 0; q.life = 2.4 + Math.random() * 2; q.from = 0.035; q.to = 0.4 + Math.random() * 0.45; q.thick = 0.15; q.spin = Math.random() * 6.28; q.seed = Math.random() * 9;
        ember.current.getWorldPosition(tip);
      }
    }
    // in a car or on the bus the smoke goes along with it, drawn slowly towards the back
    const slip = Math.hypot(carried.x, carried.z) > 20 ? 1 : 0.95, cx = carried.x * slip, cz = carried.z * slip;
    const { dark: night } = sky(useDay.getState().h), shade = 0.86 - 0.46 * night;
    s.current.any = false;
    for (const q of puffs) {
      if (q.age >= q.life) continue;
      s.current.any = true; q.age += dt;
      q.v.multiplyScalar(Math.exp(-1.9 * dt)); q.v.y += 0.085 * dt; q.v.x += 0.06 * dt;   // it slows, rises, and leans with the wind
      const a = q.seed + q.age * 1.7; q.p.addScaledVector(q.v, dt); q.p.x += cx; q.p.z += cz; q.p.x += Math.sin(a * 2.1 + q.p.y * 5) * 0.035 * dt; q.p.z += Math.cos(a * 1.7 + q.p.x * 5) * 0.035 * dt;
      q.spin += dt * (0.2 + 0.25 * Math.sin(q.seed * 5));
    }
    cloud.write(puffs); cloud.material.uniforms.shade.value.set(shade * 0.98, shade, shade * 1.03);
    // the thread from the tip: each link rises by itself, straight at first, then swaying more and more
    s.current.link += dt; const add = s.current.link > THREAD / LINKS; if (add) s.current.link = 0;
    links.forEach((l, n) => {
      if (add) { const p = l.p.pop()!, a = l.age.pop()!, k = l.strong.pop()!; void a; void k; p.copy(tip); l.p.unshift(p); l.age.unshift(0); l.strong.unshift(lit || (s.current.hot && n === 0) ? (1 - pull * 0.8) * (n ? 0.55 : 1) : 0); }
      let shown = 0;
      for (let i = 0; i < LINKS; i++) {
        l.p[i].x += cx; l.p[i].z += cz; const age = (l.age[i] += dt), p = l.p[i], k = Math.min(1, age / THREAD), loose = Math.max(0, k - 0.05) ** 1.15, a = now * 2.6 + n * 2.3;
        p.y += (0.075 + 0.07 * Math.min(1, age * 1.4)) * dt; p.x += (0.05 * k + (Math.sin(a - age * 10.5 + n) * 0.3 + Math.sin(a * 1.7 - age * 17) * 0.16) * loose) * dt; p.z += Math.cos(a * 0.8 - age * 9.1 + n * 1.7) * 0.28 * loose * dt;
        if (age > THREAD) l.strong[i] = 0; shown = Math.max(shown, l.strong[i]);
        // where the visitor has walked on, the thread is pulled thin
        if (i && l.p[i - 1].distanceToSquared(p) > 0.004) l.strong[i] *= 1 - Math.min(1, dt * 14);
      }
      if (lit || s.current.hot) l.p[0].copy(tip);
      if (shown > 0.01) line[n].write(l.p, l.age, l.strong, THREAD, camera.position);
      line[n].geometry.setDrawRange(0, shown > 0.01 ? Infinity : 0);
      line[n].material.uniforms.time.value = now; line[n].material.uniforms.seed.value = n * 0.37; line[n].material.uniforms.shade.value.set(shade, shade * 1.01, shade * 1.05);
    });
  }, 0);
  // over a cleared depth buffer, like the paper cup, so that no wall cuts through it
  useLayoutEffect(() => { holder.current?.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.renderOrder = m.userData.clear ? 1000 : 1001; m.frustumCulled = false; (m.material as Material).transparent = true; } }); }, []);
  const along: [number, number, number] = [Math.PI / 2, 0, 0];
  return (
    <>
      <mesh geometry={cloud.geometry} material={cloud.material} frustumCulled={false} renderOrder={6} />
      {line.map((l, i) => <mesh key={i} geometry={l.geometry} material={l.material} frustumCulled={false} renderOrder={1002} />)}
      <Pack />
      <group ref={holder} visible={false}>
        <mesh position={[0, 0, -0.2]} userData={{ clear: true }} onBeforeRender={(gl) => gl.clearDepth()}>
          <planeGeometry args={[0.001, 0.001]} /><meshBasicMaterial opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
        <group ref={stick}>
          <mesh rotation={along} position={[0, 0, -FILTER / 2]}><cylinderGeometry args={[0.004, 0.004, FILTER, 20]} /><meshStandardMaterial color={BRANDS[brand].tip} roughness={0.9} /></mesh>
          <mesh ref={paper} rotation={along}><cylinderGeometry args={[0.0039, 0.0039, 1, 20]} /><meshStandardMaterial color="#f3f0e8" roughness={0.95} /></mesh>
          <mesh ref={ember} rotation={along}><cylinderGeometry args={[0.00395, 0.00395, 0.0022, 20]} /><meshBasicMaterial toneMapped={false} /></mesh>
          <mesh ref={ash} rotation={along}><cylinderGeometry args={[0.0036, 0.0027, 0.0055, 14]} /><meshStandardMaterial color="#8d8b88" roughness={1} /></mesh>
        </group>
      </group>
      {/* the ashtray: a steel post with sand in its top */}
      <group position={[ASHTRAY.x, GROUND, ASHTRAY.z]}>
        <Sheet at={[0, 0.014, 0]} size={[0.75, 0.75]} mat={M.contact} turn={FLAT} />
        <mesh position={[0, 0.02, 0]} material={M.black}><cylinderGeometry args={[0.17, 0.18, 0.04, 36]} /></mesh>
        <mesh position={[0, 0.42, 0]} material={M.black}><cylinderGeometry args={[0.11, 0.11, 0.78, 36]} /></mesh>
        <mesh position={[0, 0.83, 0]} material={M.steel}><cylinderGeometry args={[0.17, 0.15, 0.07, 40, 1, true]} /></mesh>
        <mesh position={[0, 0.866, 0]} rotation-x={Math.PI / 2} material={M.steel}><torusGeometry args={[0.165, 0.009, 10, 44]} /></mesh>
        <mesh position={[0, 0.845, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.166, 36]} /><meshStandardMaterial color="#b8a88a" roughness={1} /></mesh>
        {[[-0.07, -0.06, 0.4], [0.02, -0.1, 1.9], [-0.1, 0.03, 2.8]].map(([x, z, a]) => <mesh key={a} position={[x, 0.855, z]} rotation={[0.5, a, 0.3]}><cylinderGeometry args={[0.004, 0.004, 0.032, 10]} /><meshStandardMaterial color="#c98a4a" roughness={0.9} /></mesh>)}
      </group>
    </>
  );
}
