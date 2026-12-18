/** The hall behind the exam room's near wall. Through the door it runs sideways, 13 m to the right, to the speaking
 *  room's door near its far end: two benches to wait on, a runner, notices, a water cooler, a plant and soft lights. */
import { useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { WallWithDoor } from './Doors';
import { BENCHES, COOLER, DOORS, HALL, ROOM, SPEAK } from './layout';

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

function Bench({ minX, maxX, minZ, maxZ }: { minX: number; maxX: number; minZ: number; maxZ: number }) {
  const l = maxX - minX, x = (minX + maxX) / 2, z = (minZ + maxZ) / 2;
  const wood = <meshStandardMaterial color="#9a7752" roughness={0.6} />;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.45, 0]}><boxGeometry args={[l, 0.06, 0.42]} />{wood}</mesh>
      <mesh position={[0, 0.75, 0.17]}><boxGeometry args={[l, 0.5, 0.05]} />{wood}</mesh>
      {[-l / 2 + 0.12, l / 2 - 0.12].map((dx) => (
        <mesh key={dx} position={[dx, 0.21, 0]}><boxGeometry args={[0.05, 0.42, 0.36]} /><meshStandardMaterial color="#3a3d42" metalness={0.6} roughness={0.4} /></mesh>
      ))}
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
      <mesh rotation-x={-Math.PI / 2} position={[CX, 0.001, CZ]} receiveShadow>
        <planeGeometry args={[W, D]} /><meshStandardMaterial color="#cfc8bb" roughness={0.6} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[CX + 0.4, 0.004, CZ - 0.2]}>
        <planeGeometry args={[W - 2.2, 0.9]} /><meshStandardMaterial color="#7a2f34" roughness={1} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[CX, H, CZ]}>
        <planeGeometry args={[W, D]} /><meshStandardMaterial color="#efece6" roughness={0.95} emissive="#5e5e5c" />
      </mesh>
      {/* the ends of the hall, and its near wall beyond the exam room */}
      {[HALL.x0 - 0.05, HALL.x1 + 0.05].map((x) => (
        <mesh key={x} position={[x, H / 2, CZ]}><boxGeometry args={[0.1, H, D]} />{wall}</mesh>
      ))}
      <mesh position={[(ROOM.halfWidth + HALL.x1) / 2, H / 2, ROOM.front + 0.15]}><boxGeometry args={[HALL.x1 - ROOM.halfWidth + 0.1, H, 0.3]} />{wall}</mesh>
      {Array.from({ length: 5 }, (_, i) => HALL.x0 + 1.4 + i * 2.6).map((x) => (
        <mesh key={x} rotation-x={Math.PI / 2} position={[x, H - 0.005, CZ]}>
          <planeGeometry args={[0.55, 0.55]} /><meshBasicMaterial color="#fff6e6" toneMapped={false} />
        </mesh>
      ))}
      {[CX - 3.5, CX + 3.5].map((x) => <pointLight key={x} position={[x, 2.4, CZ]} color="#ffe8c8" intensity={2.5} distance={8} decay={2} />)}

      {BENCHES.map((b, i) => <Bench key={i} {...b} />)}
      {/* notices on the near wall, facing the benches */}
      {notices.map((t, i) => (
        <mesh key={i} position={[2.6 + i * 3.4, 1.55, HALL.z0 + 0.005]}>
          <planeGeometry args={[0.62, 0.44]} /><meshBasicMaterial map={t} toneMapped={false} />
        </mesh>
      ))}
      <group position={[(COOLER.minX + COOLER.maxX) / 2, 0, (COOLER.minZ + COOLER.maxZ) / 2]}>
        <mesh position={[0, 0.5, 0]}><boxGeometry args={[0.3, 1.0, 0.3]} /><meshStandardMaterial color="#e9ecef" /></mesh>
        <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.13, 0.13, 0.4, 20]} /><meshStandardMaterial color="#9fd0f0" transparent opacity={0.7} roughness={0.1} /></mesh>
      </group>
      <group position={[HALL.x0 + 0.35, 0, HALL.z1 - 0.35]}>
        <mesh position={[0, 0.22, 0]}><cylinderGeometry args={[0.18, 0.14, 0.44, 16]} /><meshStandardMaterial color="#8c6a4a" /></mesh>
        <mesh position={[0, 0.75, 0]}><sphereGeometry args={[0.34, 16, 12]} /><meshStandardMaterial color="#3f7a4d" roughness={1} /></mesh>
      </group>

      {/* the far wall, with the door into the speaking room near the end */}
      <WallWithDoor door={DOORS[1]} x0={HALL.x0 - 0.1} x1={SPEAK.x1} height={SPEAK.height} color="#e6e1d6" />
    </group>
  );
}
