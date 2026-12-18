/** The big window in the far wall and the winter street beyond it: snow, spruces, parked cars, flats with lit
 *  windows, falling snow, a Christmas tree inside. Everything is drawn in code (no files to fetch). */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { BufferAttribute, CanvasTexture, Color, DoubleSide, InstancedMesh, Object3D, Points, RepeatWrapping, SRGBColorSpace } from 'three';
import { ROOM, TREE, WINDOW } from './layout';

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

/** Pale winter sky, brighter at the horizon. */
function useSky() {
  return useMemo(() => canvasTexture(8, 256, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#9fb2c6'); grad.addColorStop(0.55, '#cdd9e4'); grad.addColorStop(1, '#eef2f5');
    g.fillStyle = grad; g.fillRect(0, 0, 8, 256);
  }), []);
}

/** A block of flats: a grid of windows, some lit warm. The wall colour comes from the material. */
function useFlats() {
  return useMemo(() => {
    const r = rng(7);
    const t = canvasTexture(256, 512, (g) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 512);
      for (let y = 18; y < 500; y += 40) for (let x = 14; x < 240; x += 36) {
        const lit = r() < 0.32;
        g.fillStyle = lit ? '#ffd98a' : '#5d6b7c';
        g.fillRect(x, y, 22, 24);
        g.fillStyle = 'rgba(255,255,255,.7)';
        g.fillRect(x - 2, y + 24, 26, 4);   // snow on the sill
      }
    });
    t.wrapS = t.wrapT = RepeatWrapping;
    return t;
  }, []);
}

const FLATS: { x: number; z: number; w: number; h: number; color: string }[] = [
  { x: -34, z: B - 32, w: 12, h: 20, color: '#c9b49c' }, { x: -20, z: B - 34, w: 14, h: 28, color: '#b9bfc8' },
  { x: -5, z: B - 31, w: 11, h: 18, color: '#d2bfa9' }, { x: 9, z: B - 35, w: 15, h: 30, color: '#aab4bf' },
  { x: 25, z: B - 32, w: 12, h: 22, color: '#cdb8a0' }, { x: 38, z: B - 34, w: 13, h: 26, color: '#b5bcc6' },
  { x: -13, z: B - 22, w: 9, h: 9, color: '#d6c7b4' }, { x: 3, z: B - 23, w: 11, h: 10, color: '#c3b3a1' },
  { x: 17, z: B - 22, w: 9, h: 8, color: '#d0c0ac' },
];

function Car({ x, z, color, flip = 1 }: { x: number; z: number; color: string; flip?: number }) {
  return (
    <group position={[x, -0.19, z]} scale={[flip, 1, 1]}>
      <mesh position={[0, 0.5, 0]}><boxGeometry args={[4.2, 0.7, 1.8]} /><meshStandardMaterial color={color} roughness={0.5} /></mesh>
      <mesh position={[-0.2, 1.1, 0]}><boxGeometry args={[2.3, 0.6, 1.65]} /><meshStandardMaterial color="#2b3138" roughness={0.3} /></mesh>
      <mesh position={[-0.2, 1.44, 0]}><boxGeometry args={[2.1, 0.12, 1.55]} /><meshStandardMaterial color="#f3f6f9" roughness={1} /></mesh>
      <mesh position={[0.4, 0.86, 0]}><boxGeometry args={[1.5, 0.08, 1.7]} /><meshStandardMaterial color="#f3f6f9" roughness={1} /></mesh>
      {[[-1.4, 0.9], [1.4, 0.9], [-1.4, -0.9], [1.4, -0.9]].map(([wx, wz]) => (
        <mesh key={`${wx}:${wz}`} position={[wx, 0.3, wz]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.32, 0.32, 0.22, 14]} /><meshStandardMaterial color="#1b1d20" /></mesh>
      ))}
    </group>
  );
}

function Spruce({ x, z, s }: { x: number; z: number; s: number }) {
  return (
    <group position={[x, -0.19, z]} scale={s}>
      <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.12, 0.16, 0.8, 8]} /><meshStandardMaterial color="#4a3a2c" /></mesh>
      {[[1.1, 1.0, 1.2], [1.8, 0.8, 1.0], [2.4, 0.6, 0.85]].map(([y, r, h], i) => (
        <group key={i} position={[0, y, 0]}>
          <mesh><coneGeometry args={[r, h, 10]} /><meshStandardMaterial color="#2f5a43" roughness={1} /></mesh>
          <mesh position={[0, h * 0.22, 0]}><coneGeometry args={[r * 0.82, h * 0.6, 10]} /><meshStandardMaterial color="#f2f6fa" roughness={1} /></mesh>
        </group>
      ))}
    </group>
  );
}

/** Soft white dots falling past the window. */
function Snowfall() {
  const ref = useRef<Points>(null);
  const N = 1600;
  const { positions, speed, phase, dot } = useMemo(() => {
    const r = rng(3);
    const p = new Float32Array(N * 3), s = new Float32Array(N), ph = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      p[i * 3] = (r() - 0.5) * 30; p[i * 3 + 1] = r() * 10 - 0.2; p[i * 3 + 2] = B + 0.1 - r() * 34;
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

export function WinterView() {
  const sky = useSky(), flats = useFlats();
  const trees = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: 14 }, (_, i) => ({ x: -30 + i * 4.6 + r() * 2, z: B - 7.5 - r() * 2, s: 0.55 + r() * 0.45 }));
  }, []);
  return (
    <group>
      <mesh position={[0, 24, B - 48]}><planeGeometry args={[200, 80]} /><meshBasicMaterial map={sky} toneMapped={false} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.2, B - 50]}><planeGeometry args={[200, 120]} /><meshStandardMaterial color="#e9eef3" roughness={1} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.19, B - 12]}><planeGeometry args={[200, 6]} /><meshStandardMaterial color="#8d9298" roughness={0.95} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.185, B - 12]}><planeGeometry args={[200, 0.12]} /><meshBasicMaterial color="#d9dde1" /></mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 0, B - 12 + s * 3.2]}><boxGeometry args={[200, 0.22, 0.7]} /><meshStandardMaterial color="#f6f9fc" roughness={1} /></mesh>
      ))}
      {FLATS.map((f, i) => (
        <group key={i} position={[f.x, f.h / 2 - 0.2, f.z]}>
          <mesh><boxGeometry args={[f.w, f.h, 8]} /><meshStandardMaterial map={flats} color={f.color} roughness={1} /></mesh>
          <mesh position={[0, f.h / 2 + 0.12, 0]}><boxGeometry args={[f.w + 0.3, 0.3, 8.3]} /><meshStandardMaterial color="#f4f7fa" roughness={1} /></mesh>
        </group>
      ))}
      <Car x={-7} z={B - 13.4} color="#d8dde2" />
      <Car x={2.5} z={B - 10.6} color="#3a4048" flip={-1} />
      <Car x={11} z={B - 13.4} color="#9c3a3a" />
      <Car x={-16} z={B - 10.6} color="#5d7b95" flip={-1} />
      {trees.map((t, i) => <Spruce key={i} {...t} />)}
      <Snowfall />
    </group>
  );
}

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
