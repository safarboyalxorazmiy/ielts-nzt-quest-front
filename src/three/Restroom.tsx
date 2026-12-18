/** The restrooms, through a door in the hall's far wall: five cubicles with closed doors along the back wall, three
 *  washbasins under a mirror, a hand dryer, and other candidates coming and going. Nothing inside a cubicle is shown:
 *  each door swings in as someone walks through it and shuts behind them, and its latch turns red while it is taken. */
import { useFrame } from '@react-three/fiber';
import { Suspense, useMemo, useRef } from 'react';
import { CanvasTexture, DoubleSide, type Group, type Mesh, type MeshBasicMaterial, RepeatWrapping, SRGBColorSpace } from 'three';
import { DoorLeaf } from './Doors';
import { Invigilator, walkers } from './Invigilator';
import { BASINS, COUNTER, DOORS, HALL, REST, STALLS } from './layout';
import { pose } from './pose';

const W = REST.x1 - REST.x0, D = REST.z1 - REST.z0, CX = (REST.x0 + REST.x1) / 2, CZ = (REST.z0 + REST.z1) / 2, H = REST.height;
const PANEL = '#2f4d6b';
const near = (x: number, z: number, r: number, visitor = true) => {
  if (visitor && Math.hypot(pose.x - x, pose.z - z) < r) return true;
  for (const w of walkers) if (Math.hypot(w.x - x, w.z - z) < r) return true;
  return false;
};

function tiles(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#b9bec4'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#e4e7ea' : '#dadee2'; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(W / 1.2, D / 1.2); t.colorSpace = SRGBColorSpace;
  return t;
}

/** The plate over the door on the hall side: "Restrooms" with the two usual figures. */
function plate(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 144;
  const g = c.getContext('2d')!;
  g.fillStyle = '#12233d'; g.fillRect(0, 0, 512, 144);
  g.fillStyle = '#ffffff';
  const figure = (x: number, dress: boolean) => {
    g.beginPath(); g.arc(x, 34, 13, 0, Math.PI * 2); g.fill();
    if (dress) { g.beginPath(); g.moveTo(x - 6, 52); g.lineTo(x + 6, 52); g.lineTo(x + 22, 104); g.lineTo(x - 22, 104); g.closePath(); g.fill(); }
    else g.fillRect(x - 15, 52, 30, 52);
    g.fillRect(x - 11, 102, 8, 26); g.fillRect(x + 3, 102, 8, 26);
  };
  figure(52, false); figure(112, true);
  g.fillRect(150, 26, 3, 96);
  g.font = '700 50px system-ui, Arial'; g.textBaseline = 'middle'; g.fillText('Restrooms', 178, 74);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  return t;
}

/** One cubicle: two side panels, the front with its door, a toilet with the lid down, a paper holder. */
function Stall({ x, front, width, last }: { x: number; front: number; width: number; last: boolean }) {
  const leaf = useRef<Group>(null);
  const latch = useRef<Mesh>(null);
  const angle = useRef(0);
  const door = 0.64, post = (width - door) / 2, depth = REST.z1 - front;
  useFrame((_, delta) => {
    const open = near(x, front, 0.62, false);   // only for someone going in or out: never for the visitor looking
    angle.current += ((open ? -1.35 : 0) - angle.current) * Math.min(1, delta * 5);
    if (leaf.current) leaf.current.rotation.y = angle.current;
    let taken = false;
    for (const w of walkers) if (Math.abs(w.x - x) < width / 2 && w.z > front + 0.2) taken = true;
    if (latch.current) (latch.current.material as MeshBasicMaterial).color.set(taken ? '#d9443c' : '#39b26a');
  });
  const panel = <meshStandardMaterial color={PANEL} roughness={0.45} />;
  const white = <meshStandardMaterial color="#f6f7f8" roughness={0.25} />;
  return (
    <group>
      {/* the side panel on the left (the first one stands against the wall), and one on the right of the last */}
      {[x - width / 2, ...(last ? [x + width / 2] : [])].map((px) => (
        <mesh key={px} position={[px, 1.07, front + depth / 2]}><boxGeometry args={[0.03, 1.86, depth]} />{panel}</mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[x + s * (width / 2 - post / 2), 1.07, front]}><boxGeometry args={[post, 1.86, 0.03]} />{panel}</mesh>
      ))}
      <mesh position={[x, 2.0, front]}><boxGeometry args={[width, 0.03, 0.05]} /><meshStandardMaterial color="#9aa3ad" metalness={0.6} roughness={0.35} /></mesh>
      <group ref={leaf} position={[x - door / 2, 0, front]}>
        <mesh position={[door / 2, 1.05, 0]}><boxGeometry args={[door - 0.01, 1.8, 0.025]} />{panel}</mesh>
        <mesh ref={latch} position={[door - 0.07, 1.05, -0.016]}><planeGeometry args={[0.05, 0.03]} /><meshBasicMaterial color="#39b26a" side={DoubleSide} toneMapped={false} /></mesh>
        <mesh position={[door - 0.07, 0.98, -0.02]}><boxGeometry args={[0.02, 0.1, 0.02]} /><meshStandardMaterial color="#c3c7cc" metalness={0.9} roughness={0.25} /></mesh>
      </group>
      {/* the toilet, lid down, against the back wall */}
      <mesh position={[x, 0.2, REST.z1 - 0.42]}><cylinderGeometry args={[0.17, 0.13, 0.4, 24]} />{white}</mesh>
      <mesh position={[x, 0.415, REST.z1 - 0.44]}><cylinderGeometry args={[0.19, 0.19, 0.03, 24]} />{white}</mesh>
      <mesh position={[x, 0.62, REST.z1 - 0.12]}><boxGeometry args={[0.4, 0.4, 0.16]} />{white}</mesh>
      <mesh position={[x + width / 2 - 0.05, 0.75, REST.z1 - 0.6]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.055, 0.055, 0.11, 16]} /><meshStandardMaterial color="#fbfbf8" roughness={0.9} /></mesh>
    </group>
  );
}

/** Other candidates on a break: along the hall, in through the door, into a free cubicle, a wash at the basins, and back. */
function route(stall: number, basin: number, outside: { x: number; z: number; look?: number; wait?: number }[]) {
  const s = STALLS[stall], b = BASINS[basin], d = DOORS[2];
  return [
    ...outside,
    { x: d.x, z: HALL.z1 - 0.55 }, { x: d.x, z: REST.z0 + 0.55 },
    { x: s.x, z: s.front - 0.5 }, { x: s.x, z: REST.z1 - 0.75, look: Math.PI, wait: 9 + stall * 2 }, { x: s.x, z: s.front - 0.5 },
    { x: b.x - 0.82, z: b.z, look: Math.PI / 2, wait: 4 },
    { x: d.x, z: REST.z0 + 0.55 }, { x: d.x, z: HALL.z1 - 0.55 },
  ];
}

export function Restroom() {
  const floor = useMemo(tiles, []);
  const sign = useMemo(plate, []);
  const wall = <meshStandardMaterial color="#e7ebee" roughness={0.8} />;
  const door = DOORS[2];
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[CX, 0.002, CZ]} receiveShadow>
        <planeGeometry args={[W, D]} /><meshStandardMaterial map={floor} roughness={0.35} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[CX, H, CZ]}>
        <planeGeometry args={[W, D]} /><meshStandardMaterial color="#f2f3f4" roughness={0.95} emissive="#5f6264" />
      </mesh>
      <mesh position={[REST.x0 - 0.05, H / 2, CZ]}><boxGeometry args={[0.1, H, D]} />{wall}</mesh>
      <mesh position={[REST.x1 + 0.05, H / 2, CZ]}><boxGeometry args={[0.1, H, D]} />{wall}</mesh>
      <mesh position={[CX, H / 2, REST.z1 + 0.05]}><boxGeometry args={[W + 0.2, H, 0.1]} />{wall}</mesh>
      {/* a tiled band on the back wall, to shoulder height */}
      <mesh position={[CX, 0.7, REST.z1 - 0.004]}><planeGeometry args={[W, 1.4]} /><meshStandardMaterial color="#cfd8de" roughness={0.4} /></mesh>
      {[CX - 1.9, CX + 1.9].map((x) => (
        <group key={x}>
          <mesh rotation-x={Math.PI / 2} position={[x, H - 0.005, CZ]}><planeGeometry args={[0.6, 0.6]} /><meshBasicMaterial color="#f4f8ff" toneMapped={false} /></mesh>
          <pointLight position={[x, H - 0.3, CZ]} color="#f1f5ff" intensity={2.4} distance={7} decay={2} />
        </group>
      ))}

      {STALLS.map((s, i) => <Stall key={i} {...s} last={i === STALLS.length - 1} />)}

      {/* the washbasins: a counter along the right-hand wall, three basins and taps, a long mirror above */}
      <mesh position={[(COUNTER.minX + COUNTER.maxX) / 2, 0.84, (COUNTER.minZ + COUNTER.maxZ) / 2]}><boxGeometry args={[COUNTER.maxX - COUNTER.minX, 0.06, COUNTER.maxZ - COUNTER.minZ]} /><meshStandardMaterial color="#3a3f46" roughness={0.3} /></mesh>
      <mesh position={[(COUNTER.minX + COUNTER.maxX) / 2 + 0.05, 0.42, (COUNTER.minZ + COUNTER.maxZ) / 2]}><boxGeometry args={[0.44, 0.8, COUNTER.maxZ - COUNTER.minZ - 0.06]} /><meshStandardMaterial color={PANEL} roughness={0.5} /></mesh>
      {BASINS.map((b) => (
        <group key={b.z}>
          <mesh position={[b.x - 0.02, 0.88, b.z]}><cylinderGeometry args={[0.18, 0.15, 0.06, 28]} /><meshStandardMaterial color="#f6f7f8" roughness={0.2} /></mesh>
          <mesh position={[b.x - 0.02, 0.912, b.z]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.15, 28]} /><meshStandardMaterial color="#c9ced3" roughness={0.3} /></mesh>
          <mesh position={[REST.x1 - 0.07, 1.0, b.z]}><cylinderGeometry args={[0.015, 0.015, 0.24, 10]} /><meshStandardMaterial color="#c3c7cc" metalness={0.9} roughness={0.2} /></mesh>
          <mesh position={[REST.x1 - 0.14, 1.1, b.z]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.013, 0.013, 0.15, 10]} /><meshStandardMaterial color="#c3c7cc" metalness={0.9} roughness={0.2} /></mesh>
        </group>
      ))}
      <mesh position={[REST.x1 - 0.006, 1.6, (COUNTER.minZ + COUNTER.maxZ) / 2]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[COUNTER.maxZ - COUNTER.minZ - 0.1, 0.85]} /><meshStandardMaterial color="#dfe7ec" metalness={0.4} roughness={0.12} />
      </mesh>
      {/* a hand dryer and a bin on the back wall, past the last cubicle */}
      <mesh position={[REST.x1 - 0.7, 1.25, REST.z1 - 0.1]}><boxGeometry args={[0.3, 0.26, 0.16]} /><meshStandardMaterial color="#e9ecef" metalness={0.3} roughness={0.3} /></mesh>
      <mesh position={[REST.x1 - 1.15, 0.3, REST.z1 - 0.2]}><cylinderGeometry args={[0.17, 0.15, 0.6, 20]} /><meshStandardMaterial color="#9aa3ad" metalness={0.6} roughness={0.35} /></mesh>

      {/* the door from the hall: it swings in for whoever comes near, and the plate above it faces the hall */}
      <DoorLeaf door={door} color="#7f8a96" sign={false} isOpen={() => near(door.x, door.z + 0.15, 1.25)} />
      <mesh position={[door.x, 2.42, HALL.z1 - 0.006]} rotation-y={Math.PI}><planeGeometry args={[0.72, 0.2]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>

      <Suspense fallback={null}>
        <Invigilator avatar={2} route={route(1, 0, [{ x: 2.2, z: 7.45 }, { x: 5.4, z: 7.5 }, { x: 4.2, z: 7.4, wait: 2 }])} />
      </Suspense>
      <Suspense fallback={null}>
        <Invigilator avatar={4} start={5} route={route(3, 2, [{ x: 0.3, z: 7.4, look: Math.PI, wait: 5 }])} />
      </Suspense>
      <Suspense fallback={null}>
        <Invigilator avatar={7} start={9} route={route(4, 1, [{ x: 2.2, z: 7.45 }, { x: 9.2, z: 7.45 }, { x: 11.1, z: 7.0, look: Math.PI / 2, wait: 4 }, { x: 8.0, z: 7.5 }, { x: 2.2, z: 7.45 }])} />
      </Suspense>
    </group>
  );
}
