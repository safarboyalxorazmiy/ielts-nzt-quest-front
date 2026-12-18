/** The men's and women's restrooms, through two doors in the hall's far wall: in each, three cubicles along the back
 *  wall, each with its own door, three washbasins under a mirror, a hand dryer, and other candidates coming and going
 *  (the women's to the women's, the men's to the men's). A cubicle door swings in for whoever goes in or out, shuts
 *  behind them, and its sign reads Occupied while it is bolted. The visitor can use the cubicle nearest each door.
 *  Tiled walls and floor, partitions on chrome feet with gaps above and below, soap at every basin, paper towels and a
 *  dryer, cool fluorescent panels, urinals with dividers in the men's, and a wet-floor sign. */
import { useFrame } from '@react-three/fiber';
import { Suspense, useMemo, useRef } from 'react';
import { CanvasTexture, DoubleSide, type Group, type Mesh, type MeshBasicMaterial, RepeatWrapping, SRGBColorSpace } from 'three';
import { DoorLeaf } from './Doors';
import { Invigilator, walkers } from './Invigilator';
import { BASINS, COUNTERS, DOORS, HALL, REST, RESTROOMS, STALLS, URINALS, type Restroom as RoomDef } from './layout';
import { useToilet, visitorDoor, washing } from './toilet';
import { pose } from './pose';

const D = REST.z1 - REST.z0, CZ = (REST.z0 + REST.z1) / 2, H = REST.height;
const PANEL = '#2f4d6b';
const near = (x: number, z: number, r: number, visitor = true) => {
  if (visitor && Math.hypot(pose.x - x, pose.z - z) < r) return true;
  for (const w of walkers) if (Math.hypot(w.x - x, w.z - z) < r) return true;
  return false;
};

/** White (or pale pink) wall tiles laid like bricks, 30 by 15 cm, with grey grout: one canvas is 60 cm square. */
function wallTiles(across: number, tint: string): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#b8bcc0'; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) {
    const x = k * 128 + (r % 2) * 64;
    const grad = g.createLinearGradient(0, r * 64, 0, r * 64 + 64);
    grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.5, tint); grad.addColorStop(1, tint);
    g.fillStyle = grad; g.fillRect(x + 2, r * 64 + 2, 124, 60);
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(across / 0.6, H / 0.6); t.colorSpace = SRGBColorSpace;
  return t;
}

/** A small printed notice for the wall. */
function notice(lines: string[], bg = '#ffffff', fg = '#1f2a36'): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = bg; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(6, 6, 244, 116);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 26px system-ui, sans-serif';
  lines.forEach((l, i) => g.fillText(l, 128, 64 + (i - (lines.length - 1) / 2) * 32));
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  return t;
}

function tiles(W: number): CanvasTexture {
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
function plate(name: RoomDef['name']): CanvasTexture {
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
  figure(80, name === 'Women');
  g.fillRect(150, 26, 3, 96);
  g.font = '700 54px system-ui, Arial'; g.textBaseline = 'middle'; g.fillText(name, 186, 74);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  return t;
}

/** The small sign on a cubicle door: Vacant in green, Occupied in red. */
const signs = { vacant: null as CanvasTexture | null, taken: null as CanvasTexture | null };
function sign(taken: boolean): CanvasTexture {
  const key = taken ? 'taken' : 'vacant';
  return (signs[key] ??= (() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 80;
    const g = c.getContext('2d')!;
    g.fillStyle = taken ? '#c0262d' : '#2f9e5b'; g.fillRect(0, 0, 256, 80);
    g.fillStyle = '#fff'; g.font = '800 38px system-ui, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(taken ? 'OCCUPIED' : 'VACANT', 128, 42);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
    return t;
  })());
}

/** One cubicle: two side panels, the front with its door, a toilet with the lid down, a paper holder. */
function Stall({ index, x, front, width }: { index: number; x: number; front: number; width: number }) {
  const leaf = useRef<Group>(null);
  const latch = useRef<Mesh>(null);
  const shown = useRef(false);
  const angle = useRef(0);
  const door = 0.64, post = (width - door) / 2, depth = REST.z1 - front;
  useFrame((_, delta) => {
    const mine = visitorDoor(useToilet.getState(), index);
    // Open only for someone going in or out (never just for the visitor looking), or for the visitor's own visit.
    const open = mine ? mine === 'open' : near(x, front, 0.62, false);
    angle.current += ((open ? -1.35 : 0) - angle.current) * Math.min(1, delta * 5);
    if (leaf.current) leaf.current.rotation.y = angle.current;
    let taken = mine === 'shut';
    for (const w of walkers) if (Math.abs(w.x - x) < width / 2 && w.z > front + 0.2) taken = true;
    if (latch.current && taken !== shown.current) {
      shown.current = taken;
      const m = latch.current.material as MeshBasicMaterial;
      m.map = sign(taken); m.needsUpdate = true;
    }
  });
  const panel = <meshStandardMaterial color={PANEL} roughness={0.45} />;
  const white = <meshStandardMaterial color="#f6f7f8" roughness={0.25} />;
  const chrome = <meshStandardMaterial color="#c3c7cc" metalness={0.9} roughness={0.25} />;
  return (
    <group>
      {/* the panel on its left: the cubicle on its right, or the room's wall, closes the other side */}
      <mesh position={[x - width / 2, 1.07, front + depth / 2]}><boxGeometry args={[0.03, 1.86, depth]} />{panel}</mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[x + s * (width / 2 - post / 2), 1.07, front]}><boxGeometry args={[post, 1.86, 0.03]} />{panel}</mesh>
      ))}
      <mesh position={[x, 2.0, front]}><boxGeometry args={[width, 0.03, 0.05]} /><meshStandardMaterial color="#9aa3ad" metalness={0.6} roughness={0.35} /></mesh>
      {/* chrome feet under the posts and the side panel, so the panels stand clear of the floor */}
      {[[x - width / 2, front], [x + width / 2 - 0.02, front], [x - width / 2, REST.z1 - 0.15]].map(([fx, fz], k) => (
        <mesh key={k} position={[fx, 0.07, fz]}><cylinderGeometry args={[0.018, 0.024, 0.14, 12]} />{chrome}</mesh>
      ))}
      {/* the hinges on the door's post */}
      {[0.4, 1.7].map((hy) => <mesh key={hy} position={[x - door / 2 - 0.005, hy, front]}><boxGeometry args={[0.03, 0.12, 0.04]} />{chrome}</mesh>)}
      <group ref={leaf} position={[x - door / 2, 0, front]}>
        <mesh position={[door / 2, 1.05, 0]}><boxGeometry args={[door - 0.01, 1.8, 0.025]} />{panel}</mesh>
        <mesh ref={latch} position={[door / 2, 1.5, -0.016]} rotation-y={Math.PI}><planeGeometry args={[0.22, 0.07]} /><meshBasicMaterial map={sign(false)} side={DoubleSide} toneMapped={false} /></mesh>
        <mesh position={[door - 0.07, 0.98, -0.02]}><boxGeometry args={[0.02, 0.1, 0.02]} />{chrome}</mesh>
        {/* the bolt inside, and the coat hook */}
        <mesh position={[door - 0.08, 0.98, 0.03]}><boxGeometry args={[0.08, 0.03, 0.025]} />{chrome}</mesh>
        <mesh position={[door / 2, 1.72, 0.03]} rotation-x={0.5}><cylinderGeometry args={[0.008, 0.008, 0.07, 8]} />{chrome}</mesh>
      </group>
      {/* the toilet, lid down, against the back wall */}
      <mesh position={[x, 0.2, REST.z1 - 0.42]}><cylinderGeometry args={[0.17, 0.13, 0.4, 24]} />{white}</mesh>
      <mesh position={[x, 0.415, REST.z1 - 0.44]}><cylinderGeometry args={[0.19, 0.19, 0.03, 24]} />{white}</mesh>
      <mesh position={[x, 0.62, REST.z1 - 0.12]}><boxGeometry args={[0.4, 0.4, 0.16]} />{white}</mesh>
      <mesh position={[x, 0.825, REST.z1 - 0.12]}><cylinderGeometry args={[0.035, 0.035, 0.012, 20]} />{chrome}</mesh>
      <mesh position={[x - 0.12, 0.22, REST.z1 - 0.06]}><cylinderGeometry args={[0.012, 0.012, 0.25, 8]} />{chrome}</mesh>
      <mesh position={[x + width / 2 - 0.05, 0.75, REST.z1 - 0.6]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.055, 0.055, 0.11, 16]} /><meshStandardMaterial color="#fbfbf8" roughness={0.9} /></mesh>
    </group>
  );
}

/** Other candidates on a break: along the hall, in through their restroom's door, into a cubicle, a wash at the basins,
 *  and back. */
type Stop = { x: number; z: number; look?: number; wait?: number };
function route(stall: number, basin: number, outside: Stop[]): Stop[] {
  const s = STALLS[stall], b = BASINS[basin], d = DOORS[RESTROOMS[s.room].door];
  return [
    ...outside,
    { x: d.x, z: HALL.z1 - 0.55 }, { x: d.x, z: REST.z0 + 0.55 },
    { x: s.x, z: s.front - 0.5 }, { x: s.x, z: REST.z1 - 0.75, look: Math.PI, wait: 9 + stall * 2 }, { x: s.x, z: s.front - 0.5 },
    { x: b.x + 0.62, z: b.z, look: -Math.PI / 2, wait: 4 },
    { x: d.x, z: REST.z0 + 0.55 }, { x: d.x, z: HALL.z1 - 0.55 },
  ];
}

/** Water from the tap while the visitor washes. */
function Stream({ basin }: { basin: number }) {
  const ref = useRef<Mesh>(null);
  useFrame(() => { const t = useToilet.getState(); if (ref.current) ref.current.visible = t.basin === basin && washing(t); });
  const b = BASINS[basin];
  return <mesh ref={ref} visible={false} position={[b.x - 0.07, 0.99, b.z]}><cylinderGeometry args={[0.007, 0.009, 0.2, 8]} /><meshStandardMaterial color="#bfe3ff" transparent opacity={0.7} roughness={0.1} /></mesh>;
}

function Room({ room, index }: { room: RoomDef; index: number }) {
  const W = room.x1 - room.x0, CX = (room.x0 + room.x1) / 2;
  const floor = useMemo(() => tiles(W), [W]);
  const plateTex = useMemo(() => plate(room.name), [room.name]);
  const counter = COUNTERS[index];
  const cz = (counter.minZ + counter.maxZ) / 2, cl = counter.maxZ - counter.minZ;
  const tint = room.name === 'Women' ? '#f3e7ec' : '#e9eef1';
  const sideTiles = useMemo(() => wallTiles(D, tint), [tint]);
  const backTiles = useMemo(() => wallTiles(W + 0.2, tint), [W, tint]);
  const washSign = useMemo(() => notice(['Please wash', 'your hands']), []);
  const wetSign = useMemo(() => notice(['CAUTION', 'Wet floor'], '#f5c518', '#1b1b1b'), []);
  const wall = <meshStandardMaterial map={sideTiles} roughness={0.3} />;
  const chrome = <meshStandardMaterial color="#c3c7cc" metalness={0.9} roughness={0.22} />;
  const door = DOORS[room.door];
  const men = room.name === 'Men';
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[CX, 0.002, CZ]} receiveShadow>
        <planeGeometry args={[W, D]} /><meshStandardMaterial map={floor} roughness={0.35} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[CX, H, CZ]}>
        <planeGeometry args={[W, D]} /><meshStandardMaterial color="#f2f3f4" roughness={0.95} emissive="#5f6264" />
      </mesh>
      <mesh position={[room.x0 - 0.05, H / 2, CZ]}><boxGeometry args={[0.1, H, D]} />{wall}</mesh>
      <mesh position={[room.x1 + 0.05, H / 2, CZ]}><boxGeometry args={[0.1, H, D]} />{wall}</mesh>
      <mesh position={[CX, H / 2, REST.z1 + 0.05]}><boxGeometry args={[W + 0.2, H, 0.1]} /><meshStandardMaterial map={backTiles} roughness={0.3} /></mesh>
      {/* a floor drain in the middle */}
      <mesh rotation-x={-Math.PI / 2} position={[CX - 0.3, 0.004, CZ - 0.6]}><circleGeometry args={[0.07, 20]} /><meshStandardMaterial color="#8d939a" metalness={0.7} roughness={0.4} /></mesh>
      {/* two long fluorescent panels in the ceiling, cool white */}
      {[-0.7, 0.7].map((o) => (
        <group key={o} position={[CX + o * (W / 3.5), H - 0.02, CZ - 0.2]}>
          <mesh><boxGeometry args={[0.24, 0.04, 1.3]} /><meshStandardMaterial color="#d9dde1" metalness={0.3} roughness={0.5} /></mesh>
          <mesh position={[0, -0.022, 0]} rotation-x={Math.PI / 2}><planeGeometry args={[0.18, 1.22]} /><meshBasicMaterial color="#f2f7ff" toneMapped={false} /></mesh>
        </group>
      ))}
      <pointLight position={[CX, H - 0.3, CZ - 0.2]} color="#e6efff" intensity={2.8} distance={6.5} decay={2} />

      {STALLS.map((s, i) => s.room === index && <Stall key={i} index={i} x={s.x} front={s.front} width={s.width} />)}

      {/* the washbasins: a counter along the left-hand wall, three basins and taps, a long mirror above */}
      <mesh position={[(counter.minX + counter.maxX) / 2, 0.84, cz]}><boxGeometry args={[counter.maxX - counter.minX, 0.06, cl]} /><meshStandardMaterial color="#3a3f46" roughness={0.3} /></mesh>
      <mesh position={[(counter.minX + counter.maxX) / 2 - 0.05, 0.42, cz]}><boxGeometry args={[0.44, 0.8, cl - 0.06]} /><meshStandardMaterial color={PANEL} roughness={0.5} /></mesh>
      {BASINS.map((b, i) => b.room === index && (
        <group key={i}>
          <mesh position={[b.x + 0.02, 0.88, b.z]}><cylinderGeometry args={[0.18, 0.15, 0.06, 28]} /><meshStandardMaterial color="#f6f7f8" roughness={0.2} /></mesh>
          <mesh position={[b.x + 0.02, 0.912, b.z]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.15, 28]} /><meshStandardMaterial color="#c9ced3" roughness={0.3} /></mesh>
          <mesh position={[room.x0 + 0.07, 1.0, b.z]}><cylinderGeometry args={[0.015, 0.015, 0.24, 10]} /><meshStandardMaterial color="#c3c7cc" metalness={0.9} roughness={0.2} /></mesh>
          <mesh position={[room.x0 + 0.14, 1.1, b.z]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.013, 0.013, 0.15, 10]} /><meshStandardMaterial color="#c3c7cc" metalness={0.9} roughness={0.2} /></mesh>
          <Stream basin={i} />
          {/* a soap dispenser on the wall beside each tap */}
          <mesh position={[room.x0 + 0.05, 1.16, b.z + 0.16]}><boxGeometry args={[0.08, 0.17, 0.09]} /><meshStandardMaterial color="#f1f2f3" roughness={0.35} /></mesh>
          <mesh position={[room.x0 + 0.091, 1.2, b.z + 0.16]} rotation-y={Math.PI / 2}><planeGeometry args={[0.06, 0.07]} /><meshStandardMaterial color="#9fd3c7" roughness={0.2} transparent opacity={0.85} /></mesh>
          <mesh position={[room.x0 + 0.08, 1.06, b.z + 0.16]}><boxGeometry args={[0.03, 0.02, 0.04]} />{chrome}</mesh>
        </group>
      ))}
      <mesh position={[room.x0 + 0.006, 1.6, cz]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[cl - 0.1, 0.85]} /><meshStandardMaterial color="#dfe7ec" metalness={0.4} roughness={0.12} />
      </mesh>
      <mesh position={[room.x0 + 0.004, 1.6, cz]} rotation-y={Math.PI / 2}><planeGeometry args={[cl - 0.04, 0.89]} />{chrome}</mesh>
      {/* a hand dryer, a paper towel dispenser, a notice and a bin by the mirror */}
      <mesh position={[room.x0 + 0.1, 1.25, counter.minZ - 0.3]}><boxGeometry args={[0.16, 0.26, 0.3]} /><meshStandardMaterial color="#e9ecef" metalness={0.3} roughness={0.3} /></mesh>
      <mesh position={[room.x0 + 0.13, 1.1, counter.minZ - 0.3]}><boxGeometry args={[0.1, 0.03, 0.12]} /><meshStandardMaterial color="#2c3138" roughness={0.6} /></mesh>
      <mesh position={[room.x0 + 0.06, 1.55, counter.minZ - 0.3]} rotation-y={Math.PI / 2}><planeGeometry args={[0.3, 0.15]} /><meshBasicMaterial map={washSign} toneMapped={false} /></mesh>
      <mesh position={[room.x0 + 0.08, 1.3, counter.maxZ - 0.02]}><boxGeometry args={[0.13, 0.32, 0.26]} /><meshStandardMaterial color="#f4f5f6" roughness={0.3} /></mesh>
      <mesh position={[room.x0 + 0.145, 1.15, counter.maxZ - 0.02]}><boxGeometry args={[0.012, 0.05, 0.16]} /><meshStandardMaterial color="#fbfaf5" roughness={0.9} /></mesh>
      <mesh position={[room.x0 + 0.22, 0.3, counter.minZ - 0.3]}><cylinderGeometry args={[0.15, 0.13, 0.6, 20]} /><meshStandardMaterial color="#9aa3ad" metalness={0.6} roughness={0.35} /></mesh>

      {men && URINALS.map((u, k) => (
        <group key={k} position={[u.x, 0, u.z]}>
          <mesh position={[-0.13, 0.78, 0]} scale={[0.85, 1, 1]}><capsuleGeometry args={[0.15, 0.32, 8, 20]} />{<meshStandardMaterial color="#f6f7f8" roughness={0.2} />}</mesh>
          <mesh position={[-0.2, 0.74, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.1, 0.1, 0.04, 20]} /><meshStandardMaterial color="#c9ced3" roughness={0.3} /></mesh>
          <mesh position={[-0.04, 1.25, 0]}><cylinderGeometry args={[0.013, 0.013, 0.3, 10]} />{chrome}</mesh>
          <mesh position={[-0.07, 1.4, 0]}><boxGeometry args={[0.06, 0.06, 0.08]} />{chrome}</mesh>
        </group>
      ))}
      {/* the divider between the urinals, and one at each end */}
      {men && [9.9, 10.6, 11.3].map((z) => (
        <mesh key={z} position={[URINALS[0].x - 0.22, 1.05, z]}><boxGeometry args={[0.42, 0.85, 0.025]} /><meshStandardMaterial color={PANEL} roughness={0.45} /></mesh>
      ))}
      {/* a yellow wet-floor sign in the corner by the cubicles */}
      {men && (
        <group position={[room.x0 + 0.24, 0, REST.z1 - 0.8]} rotation-y={0.6}>
          {[-1, 1].map((s2) => (
            <mesh key={s2} position={[0, 0.3, s2 * 0.08]} rotation-x={s2 * 0.26}><boxGeometry args={[0.3, 0.62, 0.012]} /><meshStandardMaterial map={wetSign} roughness={0.5} /></mesh>
          ))}
        </group>
      )}

      {/* the door from the hall: it swings in for whoever comes near, and the plate above it faces the hall */}
      <DoorLeaf door={door} color="#7f8a96" sign={false} isOpen={() => near(door.x, door.z + 0.15, 1.25)} />
      <mesh position={[door.x, 2.42, HALL.z1 - 0.006]} rotation-y={Math.PI}><planeGeometry args={[0.72, 0.2]} /><meshBasicMaterial map={plateTex} toneMapped={false} /></mesh>
    </group>
  );
}

export function Restroom() {
  return (
    <group>
      {RESTROOMS.map((r, i) => <Room key={r.name} room={r} index={i} />)}
      {/* avatars 0 to 3 are women, 4 to 7 men: each goes to their own restroom */}
      <Suspense fallback={null}>
        <Invigilator avatar={2} route={route(4, 3, [{ x: 2.2, z: 7.45 }, { x: 9.2, z: 7.45 }, { x: 11.1, z: 7.0, look: Math.PI / 2, wait: 4 }, { x: 8.0, z: 7.5 }])} />
      </Suspense>
      <Suspense fallback={null}>
        <Invigilator avatar={3} start={6} route={route(5, 5, [{ x: 7.6, z: 7.4, look: Math.PI, wait: 6 }, { x: 4.2, z: 7.45 }])} />
      </Suspense>
      <Suspense fallback={null}>
        <Invigilator avatar={4} start={5} route={route(1, 2, [{ x: 0.3, z: 7.4, look: Math.PI, wait: 5 }])} />
      </Suspense>
      <Suspense fallback={null}>
        <Invigilator avatar={7} start={9} route={route(2, 0, [{ x: 2.2, z: 7.45 }, { x: 6.0, z: 7.5 }, { x: 4.2, z: 7.4, wait: 3 }, { x: 0.6, z: 7.45 }])} />
      </Suspense>
    </group>
  );
}
