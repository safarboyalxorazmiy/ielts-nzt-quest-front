/** The big window in the far wall and the winter town beyond it (a real panorama, covered cars, street lamps, falling
 *  snow), and the Christmas tree inside. */
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, BackSide, BufferAttribute, CanvasTexture, Color, DoubleSide, InstancedMesh, type MeshBasicMaterial, Object3D, type PointLight, Points, type Sprite, SRGBColorSpace, type WebGLProgramParametersWithUniforms } from 'three';
import { sky, useDay } from './day';
import { ASSETS } from './assets';
import { Prop } from './Prop';
import { CARS, GROUND, LAMPS, ROOM, TREE, WINDOW } from './layout';

const B = ROOM.back;
const rng = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Soft white dots falling past the window. */
function Snowfall() {
  const ref = useRef<Points>(null);
  const N = 1600;
  const { positions, speed, phase, dot } = useMemo(() => {
    const r = rng(3);
    const p = new Float32Array(N * 3), s = new Float32Array(N), ph = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      p[i * 3] = (r() - 0.5) * 30; p[i * 3 + 1] = r() * 10 - 0.2; p[i * 3 + 2] = B - 0.4 - r() * 34;
      s[i] = 0.35 + r() * 0.6; ph[i] = r() * 6.28;
    }
    const d = canvasTexture(32, 32, (g) => {
      const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.5, 'rgba(255,255,255,.55)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad; g.fillRect(0, 0, 32, 32);
    });
    return { positions: p, speed: s, phase: ph, dot: d };
  }, []);
  useFrame(({ clock }, delta) => {
    const pts = ref.current; if (!pts) return;
    const a = pts.geometry.attributes.position as BufferAttribute;
    const t = clock.elapsedTime, dt = Math.min(delta, 0.05);
    for (let i = 0; i < N; i++) {
      let y = positions[i * 3 + 1] - speed[i] * dt;
      if (y < -0.2) y += 10.2;
      positions[i * 3 + 1] = y;
      positions[i * 3] += (Math.sin(t * 0.6 + phase[i]) * 0.25 + 0.15) * dt;
      if (positions[i * 3] > 15) positions[i * 3] -= 30;
    }
    a.needsUpdate = true;
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
      <pointsMaterial map={dot} size={0.13} sizeAttenuation transparent depthWrite={false} color="#ffffff" toneMapped={false} opacity={0.95} />
    </points>
  );
}

/** Snowflakes stuck to the glass along the top of the window. */
function useFlakes() {
  return useMemo(() => canvasTexture(1024, 192, (g) => {
    const r = rng(11);
    g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineCap = 'round';
    const flake = (x: number, y: number, s: number) => {
      g.lineWidth = Math.max(1.5, s / 9);
      for (let a = 0; a < 6; a++) {
        g.save(); g.translate(x, y); g.rotate((a * Math.PI) / 3);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -s);
        g.moveTo(0, -s * 0.55); g.lineTo(s * 0.25, -s * 0.8); g.moveTo(0, -s * 0.55); g.lineTo(-s * 0.25, -s * 0.8);
        g.stroke(); g.restore();
      }
    };
    for (let i = 0; i < 22; i++) flake(r() * 1024, 18 + r() * 150, 10 + r() * 26);
  }), []);
}

/** Outside the window: a real snowy town square at night (a Poly Haven panorama, CC0) all round (the snowy
 *  ground in front is Garden.tsx's), two cars under covers, two street lamps, and snow falling. */
export function WinterView() {
  return (
    <group>
      <Suspense fallback={null}><Panorama /></Suspense>
      <Suspense fallback={null}>
        {CARS.map((c) => <Prop key={c.x} url={ASSETS.coveredCar} position={[c.x, GROUND, c.z]} rotationY={c.rot} />)}
        {LAMPS.map((l) => <Prop key={l.x} url={ASSETS.streetLamp} position={[l.x, GROUND, l.z]} height={4.2} />)}
      </Suspense>
      <Lamps />
      <DaySky />
      <Snowfall />
    </group>
  );
}

const CX = (WINDOW.x0 + WINDOW.x1) / 2;

function Panorama() {
  const map = useTexture(ASSETS.winterTown);
  useMemo(() => { map.colorSpace = SRGBColorSpace; map.anisotropy = 4; }, [map]);
  // The photo is the town at night: by day it is shown brighter, and the sky over it is painted by DaySky.
  const tint = useDay((d) => sky(d.h).tint);
  const color = useMemo(() => new Color().setScalar(tint), [tint]);
  // Its lit windows and lamps would burn yellow when brightened: by day they are paled and held back.
  const day = useMemo(() => ({ value: 0 }), []);
  day.value = 1 - useDay((d) => sky(d.h).dark);
  const daylight = useMemo(() => (s: WebGLProgramParametersWithUniforms) => {
    s.uniforms.day = day;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float day;').replace('#include <color_fragment>', `#include <color_fragment>
      float grey = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)), warm = clamp((diffuseColor.r - diffuseColor.b) * 1.6, 0.0, 1.0);
      vec3 calm = mix(diffuseColor.rgb, grey * vec3(1.0, 0.985, 0.95), 0.45 + 0.4 * warm);
      calm = calm / (1.0 + 0.62 * calm);
      diffuseColor.rgb = mix(diffuseColor.rgb, calm, day);`);
  }, [day]);
  return (
    <mesh position={[CX, 1.8, B - 4]} rotation-y={PANORAMA_TURN} scale={[-1, 1, 1]}>
      <sphereGeometry args={[60, 64, 32]} />
      <meshBasicMaterial map={map} color={color} side={BackSide} toneMapped={false} onBeforeCompile={daylight} />
    </mesh>
  );
}

/** Keeps the time of day up with the visitor's clock. */
export function DayClock() {
  useEffect(() => { const t = setInterval(() => useDay.getState().update(), 20000); return () => clearInterval(t); }, []);
  return null;
}

/** The sky over the town: a gradient from the zenith to the horizon laid over the photo, and the sun, low in the east
 *  in the morning, high at midday, and setting in the west by evening. */
function DaySky() {
  const h = useDay((d) => d.h);
  const s = useMemo(() => sky(h), [h]);
  const veil = useMemo(() => canvasTexture(4, 256, (g) => {
    const rgba = (c: number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, rgba(s.zenith, s.veil)); grad.addColorStop(0.36, rgba(s.zenith, s.veil * 0.9));
    grad.addColorStop(0.47, rgba(s.horizon, s.veil * 0.6)); grad.addColorStop(0.53, rgba(s.horizon, 0)); grad.addColorStop(1, rgba(s.horizon, 0));
    g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  }), [s]);
  useEffect(() => () => veil.dispose(), [veil]);
  const glow = useMemo(() => canvasTexture(128, 128, (g) => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.18, 'rgba(255,255,255,.95)'); grad.addColorStop(0.3, 'rgba(255,255,255,.35)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  }), []);
  const sun = useRef<Sprite>(null);
  const R = 45, cy = 1.8, cz = B - 4;
  const pos: [number, number, number] = [CX + Math.sin(s.az) * Math.cos(s.el) * R, cy + Math.sin(s.el) * R, cz - Math.cos(s.az) * Math.cos(s.el) * R];
  useEffect(() => { (sun.current?.material as MeshBasicMaterial | undefined)?.color.setRGB(s.sun[0] / 255, s.sun[1] / 255, s.sun[2] / 255, SRGBColorSpace); }, [s]);
  return (
    <group>
      <mesh position={[CX, cy, cz]} renderOrder={1}>
        <sphereGeometry args={[55, 48, 24]} />
        <meshBasicMaterial map={veil} side={BackSide} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <sprite ref={sun} position={pos} scale={[9, 9, 1]} renderOrder={2}>
        <spriteMaterial map={glow} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
      </sprite>
      <Night dark={s.dark} at={[CX, cy, cz]} glow={glow} />
    </group>
  );
}

/** The moon and the stars, coming out as it gets dark. The stars keep to the open sky, above the roofs. */
function Night({ dark, at, glow }: { dark: number; at: [number, number, number]; glow: CanvasTexture }) {
  const stars = useMemo(() => {
    const r = rng(31), p = new Float32Array(420 * 3);
    for (let i = 0; i < 420; i++) { const a = r() * 6.283, y = 0.55 + r() * 0.44, w = Math.sqrt(1 - y * y); p.set([Math.cos(a) * w * 52, y * 52, Math.sin(a) * w * 52], i * 3); }
    return p;
  }, []);
  const k = Math.max(0, (dark - 0.5) * 2);
  if (!k) return null;
  return (
    <group position={at}>
      <points renderOrder={2} frustumCulled={false}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[stars, 3]} /></bufferGeometry>
        <pointsMaterial map={glow} size={0.55} transparent opacity={0.85 * k} depthWrite={false} color="#dfe8ff" toneMapped={false} />
      </points>
      <sprite position={[7, 32, -30]} scale={[13, 13, 1]} renderOrder={2}><spriteMaterial map={glow} color="#6f86c4" transparent opacity={0.45 * k} blending={AdditiveBlending} depthWrite={false} toneMapped={false} /></sprite>
      <sprite position={[7, 32, -30]} scale={[4.6, 4.6, 1]} renderOrder={3}><spriteMaterial map={moon()} transparent opacity={k} depthWrite={false} toneMapped={false} /></sprite>
    </group>
  );
}
let moonMap: CanvasTexture | null = null;
const moon = () => (moonMap ??= canvasTexture(128, 128, (g) => {
  g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fillStyle = '#f4f1e4'; g.fill(); g.clip();
  const r = rng(4);
  for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(168,166,160,${0.12 + r() * 0.2})`; g.beginPath(); g.arc(20 + r() * 88, 20 + r() * 88, 4 + r() * 14, 0, 7); g.fill(); }
}));

/** The street lamps: off in the morning, coming on through the afternoon. */
function Lamps() {
  const lamps = useDay((d) => Math.round(sky(d.h).lamps * 10) / 10);
  return (
    <>
      <pointLight position={[CX - 6.5, 3.8, B - 5.3]} color="#ffcf8a" intensity={lamps} distance={9} decay={2} />
      <pointLight position={[CX + 5.5, 3.8, B - 5.8]} color="#ffcf8a" intensity={lamps} distance={9} decay={2} />
    </>
  );
}

/** The daylight coming in through the window: cool white at midday, warm in the afternoon, blue at dusk. */
export function WindowLight({ position }: { position: [number, number, number] }) {
  const ref = useRef<PointLight>(null);
  const h = useDay((d) => d.h);
  useEffect(() => { const c = sky(h).light; ref.current?.color.setRGB(c[0] / 255, c[1] / 255, c[2] / 255, SRGBColorSpace); }, [h]);
  return <pointLight ref={ref} position={position} intensity={5.5} distance={10} decay={2} />;
}
/** Which way the panorama faces: the church, the houses and the lit tree in the window. */
const PANORAMA_TURN = 0;

export function WindowFrame() {
  const { x0, x1, y0, y1 } = WINDOW;
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, z = B - 0.15;
  const flakes = useFlakes();
  const panes = 5;
  const metal = <meshStandardMaterial color="#2a2d31" metalness={0.5} roughness={0.45} />;
  return (
    <group>
      {[y0 - 0.03, y1 + 0.03].map((y) => <mesh key={y} position={[cx, y, z]}><boxGeometry args={[w + 0.12, 0.08, 0.16]} />{metal}</mesh>)}
      {Array.from({ length: panes + 1 }, (_, i) => {
        const x = x0 + (w * i) / panes;
        return <mesh key={i} position={[x, cy, z]}><boxGeometry args={[0.08, h, 0.14]} />{metal}</mesh>;
      })}
      <mesh position={[cx, y0 + h * 0.72, z]}><boxGeometry args={[w, 0.05, 0.1]} />{metal}</mesh>
      <mesh position={[cx, y0 - 0.06, B + 0.1]}><boxGeometry args={[w + 0.3, 0.05, 0.28]} /><meshStandardMaterial color="#d8d5cd" roughness={0.8} /></mesh>
      <mesh position={[cx, cy, B - 0.1]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#dbe8f2" transparent opacity={0.08} roughness={0.05} metalness={0.2} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh position={[cx, y1 - 0.42, B - 0.08]} renderOrder={2}>
        <planeGeometry args={[w, 0.8]} />
        <meshBasicMaterial map={flakes} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function ChristmasTree() {
  const lights = useRef<InstancedMesh>(null);
  const tiers = [[0.62, 0.9, 0.55], [0.5, 0.8, 1.1], [0.38, 0.7, 1.6], [0.26, 0.6, 2.05]] as const;
  useEffect(() => {
    const m = lights.current; if (!m) return;
    const r = rng(21), o = new Object3D(), cols = ['#ffd98a', '#ff6b6b', '#8ecbff', '#fff4c8'];
    for (let i = 0; i < 70; i++) {
      const y = 0.6 + r() * 1.7, rad = 0.62 * (1 - (y - 0.45) / 1.95) + 0.02, a = r() * 6.283;
      o.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); o.updateMatrix();
      m.setMatrixAt(i, o.matrix); m.setColorAt(i, new Color(cols[i % 4]));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, []);
  return (
    <group position={[TREE.x, 0, TREE.z]}>
      <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.09, 0.12, 0.4, 8]} /><meshStandardMaterial color="#4a3a2c" /></mesh>
      {tiers.map(([r, h, y], i) => <mesh key={i} position={[0, y, 0]} castShadow><coneGeometry args={[r, h, 14]} /><meshStandardMaterial color="#25583c" roughness={1} /></mesh>)}
      <instancedMesh ref={lights} args={[undefined, undefined, 70]}><sphereGeometry args={[0.022, 6, 6]} /><meshBasicMaterial toneMapped={false} /></instancedMesh>
      <mesh position={[0, 2.48, 0]}><octahedronGeometry args={[0.09]} /><meshBasicMaterial color="#ffd54a" toneMapped={false} /></mesh>
      {[[0.35, 0.28, 0.3, '#c0392b'], [-0.3, 0.3, 0.28, '#2e6fb5'], [0.05, 0.22, 0.5, '#e0b04a']].map(([x, s, z, c], i) => (
        <mesh key={i} position={[x as number, (s as number) / 2, z as number]} rotation-y={i}><boxGeometry args={[s as number, s as number, s as number]} /><meshStandardMaterial color={c as string} roughness={0.6} /></mesh>
      ))}
      <pointLight position={[0, 1.4, 0.2]} color="#ffcf86" intensity={1.2} distance={4} decay={2} />
    </group>
  );
}
