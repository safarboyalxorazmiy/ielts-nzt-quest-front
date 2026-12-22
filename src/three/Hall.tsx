/** The hall behind the exam room's near wall. Through the door it runs sideways, 13 m to the right, to the speaking
 *  room's door near its far end: two benches to wait on, a runner, notices, a water cooler, a plant and soft lights. */
import { useFrame } from '@react-three/fiber';
import { Suspense, useMemo, useRef } from 'react';
import type { Group, Mesh } from 'three';
import { CanvasTexture, LatheGeometry, SRGBColorSpace, Vector2 } from 'three';
import { Cafe } from './Cafe';
import { CertificateFrame } from './CertificateFrame';
import { ASSETS } from './assets';
import { Prop } from './Prop';
import { WallWithDoor, wallPieces } from './Doors';
import { BENCHES, COOLER, DOORS, HALL, PORTAL, ROOM, SPEAK, UP } from './layout';
import { M } from './finishes';
import { Box, Corners, Sheet, Skirting } from './shapes';
import { wayOutSign } from './textures';
import { useWater } from './water';

const W = HALL.x1 - HALL.x0, D = HALL.z1 - HALL.z0, CX = (HALL.x0 + HALL.x1) / 2, CZ = (HALL.z0 + HALL.z1) / 2, H = HALL.height;

function card(title: string, lines: string[]): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 360;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, 512, 360);
  g.fillStyle = '#c4141d'; g.fillRect(0, 0, 512, 16);
  g.fillStyle = '#12233d'; g.textAlign = 'center';
  g.font = '800 44px system-ui, Arial'; g.fillText(title, 256, 92);
  g.font = '500 30px system-ui, Arial'; g.fillStyle = '#41506a';
  lines.forEach((t, i) => g.fillText(t, 256, 160 + i * 44));
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  return t;
}

/** A bottled water cooler: a white cabinet with a drip tray and two taps, under a ribbed 19-litre blue bottle. */
function WaterCooler({ x, z }: { x: number; z: number }) {
  const bottle = useMemo(() => {
    const p: Vector2[] = [];
    const ribs = (y: number) => 0.135 + (Math.abs(Math.sin(y * 26)) < 0.25 ? 0.004 : 0);
    p.push(new Vector2(0.02, 0)); p.push(new Vector2(0.03, 0.0)); p.push(new Vector2(0.03, 0.06)); p.push(new Vector2(0.06, 0.08));
    p.push(new Vector2(0.12, 0.12)); for (let y = 0.14; y <= 0.4; y += 0.01) p.push(new Vector2(ribs(y), y));
    p.push(new Vector2(0.13, 0.43)); p.push(new Vector2(0.1, 0.46)); p.push(new Vector2(0.0, 0.47));
    return new LatheGeometry(p, 40);
  }, []);
  const white = <meshStandardMaterial color="#f1f3f5" roughness={0.35} />;
  return (
    <group position={[x, 0, z]} rotation-y={-Math.PI / 2}>
      <mesh position={[0, 0.5, 0]}><boxGeometry args={[0.32, 1.0, 0.32]} />{white}</mesh>
      <mesh position={[0, 0.02, 0]}><boxGeometry args={[0.34, 0.04, 0.34]} /><meshStandardMaterial color="#c9ced4" roughness={0.5} /></mesh>
      <mesh position={[0, 0.72, 0.135]}><boxGeometry args={[0.24, 0.2, 0.08]} /><meshStandardMaterial color="#d9dde2" roughness={0.4} /></mesh>
      <mesh position={[0, 0.63, 0.17]}><boxGeometry args={[0.2, 0.02, 0.09]} /><meshStandardMaterial color="#5c6168" metalness={0.5} roughness={0.4} /></mesh>
      {[[-0.05, '#d9443c'], [0.05, '#3a78d8']].map(([dx, c]) => (
        <mesh key={dx as number} position={[dx as number, 0.78, 0.185]}><boxGeometry args={[0.035, 0.05, 0.04]} /><meshStandardMaterial color={c as string} roughness={0.4} /></mesh>
      ))}
      <mesh position={[0, 1.0, 0]}><cylinderGeometry args={[0.1, 0.13, 0.04, 24]} />{white}</mesh>
      <mesh geometry={bottle} position={[0, 1.02, 0]}>
        <meshPhysicalMaterial color="#8fc8ef" transparent opacity={0.55} roughness={0.08} transmission={0.4} thickness={0.02} depthWrite={false} />
      </mesh>
      <BottleWater />
    </group>
  );
}

/** The water left in the cooler's upturned bottle (it sits at the neck end, on the cabinet), with bubbles rising
 *  through it while a cup is being filled. */
function BottleWater() {
  const water = useRef<Mesh>(null);
  const bubbles = useRef<Group>(null);
  useFrame((_, delta) => {
    const { bottle, sipping } = useWater.getState();
    const h = 0.02 + 0.27 * bottle;
    if (water.current) { water.current.scale.y = h; water.current.position.y = 1.14 + h / 2; }
    const b = bubbles.current; if (!b) return;
    b.visible = sipping !== null && performance.now() - sipping < 900;
    b.children.forEach((m, i) => {
      m.position.y += delta * (0.25 + i * 0.07);
      if (m.position.y > h + 0.02 || !b.visible) m.position.y = (i * 0.37) % 0.1;
    });
  });
  return (
    <group>
      <mesh ref={water} position={[0, 1.2, 0]}><cylinderGeometry args={[0.125, 0.125, 1, 32]} /><meshStandardMaterial color="#5aa7e0" transparent opacity={0.4} roughness={0.2} depthWrite={false} /></mesh>
      <group ref={bubbles} position={[0, 1.14, 0]} visible={false}>
        {[[-0.05, 0.02], [0.03, -0.04], [0.06, 0.03], [-0.02, 0.06], [0.0, -0.01]].map(([x, z], i) => (
          <mesh key={i} position={[x, 0, z]}><sphereGeometry args={[0.012 + (i % 2) * 0.006, 8, 6]} /><meshStandardMaterial color="#e8f6ff" transparent opacity={0.7} depthWrite={false} /></mesh>
        ))}
      </group>
    </group>
  );
}

export function Hall() {
  const notices = useMemo(() => [
    card('SPEAKING TEST', ['Please wait here', 'until you are called.', '', 'Phones off · Quiet please']),
    card('YOUR TURN SOON', ['Speak clearly and', 'give full answers.', '', 'Part 1 · 2 · 3']),
    card('THIS WAY →', ['Speaking room', 'at the end of the hall.', '', 'Knock and wait']),
  ], []);
  const wall = <meshStandardMaterial color="#e6e1d6" roughness={0.95} />;
  return (
    <group>
      <Box at={[CX, -0.046, CZ]} size={[W, 0.1, D]} mat={M.oak} u={1.2} />
      <Corners x0={HALL.x0} x1={HALL.x1} z0={HALL.z0} z1={HALL.z1} />
      {/* skirting, broken at the doors */}
      {[[HALL.x0, DOORS[0].x - 0.6], [DOORS[0].x + 0.6, PORTAL.x - PORTAL.width / 2], [PORTAL.x + PORTAL.width / 2, HALL.x1]].map(([a, b]) => <Skirting key={a} at={[(a + b) / 2, HALL.z0 + 0.01]} len={b - a} alongX />)}
      {[[HALL.x0, DOORS[2].x - 0.62], [DOORS[2].x + 0.62, DOORS[1].x - 0.56], [DOORS[1].x + 0.56, HALL.x1]].map(([a, b]) => <Skirting key={a} at={[(a + b) / 2, HALL.z1 - 0.01]} len={b - a} alongX />)}
      {/* walnut battens behind the armchairs, lit from above */}
      {BENCHES.map((b) => { const x = (b.minX + b.maxX) / 2, w = b.maxX - b.minX + 0.5; return (
        <group key={b.minX} position={[x, 0, HALL.z1]}>
          <Box at={[0, 1.2, -0.02]} size={[w, 2.2, 0.04]} mat={M.slats} u={0.6} />
          <Box at={[0, 2.32, -0.03]} size={[w, 0.03, 0.06]} mat={M.black} />
          <Box at={[0, 2.3, -0.052]} size={[w - 0.06, 0.012, 0.012]} mat={M.warm} />
          <Sheet at={[0, 1.8, -0.044]} size={[w, 1]} mat={M.glow} turn={[Math.PI, 0, 0]} />
        </group>
      ); })}
      <mesh rotation-x={-Math.PI / 2} position={[CX + 0.4, 0.014, CZ - 0.2]}>
        <planeGeometry args={[W - 2.2, 0.9]} /><meshStandardMaterial color="#7a2f34" roughness={1} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[CX, H, CZ]}>
        <planeGeometry args={[W, D]} /><meshStandardMaterial color="#efece6" roughness={0.95} emissive="#5e5e5c" />
      </mesh>
      {/* the far end of the hall (the near one is the café's archway), and its near wall beyond the exam room */}
      <mesh position={[HALL.x1 + 0.05, H / 2, CZ]}><boxGeometry args={[0.1, H, D]} />{wall}</mesh>
      {wallPieces([PORTAL], ROOM.halfWidth, HALL.x1, UP - 0.2).map(([x, y, w, h], i) => <mesh key={i} position={[x, y, ROOM.front + 0.15]}><boxGeometry args={[w, h, 0.3]} />{wall}</mesh>)}
      {/* the opening to the entrance lobby, lined in black, with its sign */}
      <Box at={[PORTAL.x, -0.043, PORTAL.z + 0.15]} size={[PORTAL.width, 0.1, 0.34]} mat={M.black} />
      {[-1, 1].map((k) => <Box key={k} at={[PORTAL.x + k * (PORTAL.width / 2 - 0.015), PORTAL.height / 2, PORTAL.z + 0.15]} size={[0.05, PORTAL.height, 0.34]} mat={M.black} />)}
      <Box at={[PORTAL.x, PORTAL.height - 0.005, PORTAL.z + 0.15]} size={[PORTAL.width + 0.02, 0.05, 0.342]} mat={M.black} />
      <mesh position={[PORTAL.x, PORTAL.height + 0.18, HALL.z0 + 0.006]}><planeGeometry args={[1.7, 0.24]} /><meshBasicMaterial map={wayOutSign()} toneMapped={false} /></mesh>
      {Array.from({ length: 6 }, (_, i) => HALL.x0 + 1.4 + i * 2.6).map((x) => (
        <mesh key={x} rotation-x={Math.PI / 2} position={[x, H - 0.005, CZ]}>
          <planeGeometry args={[0.55, 0.55]} /><meshBasicMaterial color="#fff6e6" toneMapped={false} />
        </mesh>
      ))}
      {[CX - 4.4, CX + 4.4].map((x) => <pointLight key={x} position={[x, 2.4, CZ]} color="#ffe8c8" intensity={2.5} distance={8} decay={2} />)}

      <Suspense fallback={null}>
        {BENCHES.flatMap((b) => [b.minX + 0.42, b.maxX - 0.42]).map((x) => (
          <Prop key={x} url={ASSETS.armchair} position={[x, 0, HALL.z1 - 0.45]} rotationY={Math.PI} height={0.86} />
        ))}
        <Prop url={ASSETS.plant} position={[BENCHES[1].minX - 0.42, 0, HALL.z1 - 0.3]} height={1.1} />
        <Prop url={ASSETS.wallClock} position={[BENCHES[1].minX - 0.42, 2.05, HALL.z1 - 0.02]} rotationY={Math.PI} height={0.32} />
      </Suspense>
      {/* notices on the near wall, facing the benches */}
      {notices.map((t, i) => (
        <mesh key={i} position={[2.6 + i * 3.4, 1.55, HALL.z0 + 0.005]}>
          <planeGeometry args={[0.62, 0.44]} /><meshBasicMaterial map={t} toneMapped={false} />
        </mesh>
      ))}
      <CertificateFrame />
      <Cafe />
      <WaterCooler x={(COOLER.minX + COOLER.maxX) / 2} z={(COOLER.minZ + COOLER.maxZ) / 2} />

      {/* the far wall, with the door into the speaking room near the end */}
      <WallWithDoor door={DOORS[1]} also={[DOORS[2]]} x0={HALL.x0} x1={SPEAK.x1} height={SPEAK.height} color="#e6e1d6" />
    </group>
  );
}
