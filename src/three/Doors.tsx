/** A hinged door in a 0.3 m wall: hinged on its left, it swings away from the visitor once it has been opened. */
import { useFrame } from '@react-three/fiber';
import { type ReactNode, useRef } from 'react';
import type { Group, Material } from 'three';
import { M, slab } from './finishes';
import type { Door } from './layout';
import { doorSign } from './textures';

export function DoorLeaf({ door, swing = -1.8, color = '#8a6a46', sign = true, isOpen, face, children }: {
  door: Door; swing?: number; color?: string; sign?: boolean; isOpen?: () => boolean;
  /** A modern flush door in this material, in a slim black frame with a long upright pull. `children` ride on the leaf (x along it from the hinge). */
  face?: Material; children?: ReactNode;
}) {
  const leaf = useRef<Group>(null);
  const angle = useRef(door.open && !isOpen ? swing : 0);
  useFrame((_, delta) => {
    const to = (isOpen ? isOpen() : door.open) ? swing : 0;
    angle.current += (to - angle.current) * Math.min(1, delta * 4);
    if (leaf.current) leaf.current.rotation.y = angle.current;
  });
  const handle = <meshStandardMaterial color="#c3c7cc" metalness={0.9} roughness={0.25} />;
  if (face) {
    const lap = 0.05;
    return (
      <group>
        {[-1, 1].map((s) => <mesh key={s} material={M.black} position={[door.x + s * (door.width / 2 - lap / 2 + 0.02), door.height / 2, door.z + 0.15]}><boxGeometry args={[lap, door.height, 0.34]} /></mesh>)}
        <mesh material={M.black} position={[door.x, door.height, door.z + 0.15]}><boxGeometry args={[door.width + 0.04, lap, 0.34]} /></mesh>
        <group ref={leaf} position={[door.x - door.width / 2 + 0.03, 0, door.z + 0.15]}>
          <mesh material={face} geometry={slab(door.width - 0.06, door.height - 0.05, 0.05, 0.9)} position={[door.width / 2 - 0.03, door.height / 2 - 0.015, 0]} />
          {[0.07, -0.07].map((z) => <mesh key={z} material={M.steel} position={[door.width - 0.17, 1.1, z]}><cylinderGeometry args={[0.013, 0.013, 0.7, 12]} /></mesh>)}
          {[0.8, 1.4].map((y) => <mesh key={y} material={M.steel} position={[door.width - 0.17, y, 0]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.008, 0.008, 0.14, 8]} /></mesh>)}
          {children}
        </group>
      </group>
    );
  }
  return (
    <group>
      {/* the frame */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[door.x + s * (door.width / 2 + 0.03), door.height / 2, door.z + 0.15]}><boxGeometry args={[0.06, door.height, 0.34]} /><meshStandardMaterial color="#f2efe8" /></mesh>
      ))}
      <mesh position={[door.x, door.height + 0.03, door.z + 0.15]}><boxGeometry args={[door.width + 0.12, 0.06, 0.34]} /><meshStandardMaterial color="#f2efe8" /></mesh>
      <group ref={leaf} position={[door.x - door.width / 2, 0, door.z + 0.15]}>
        <mesh position={[door.width / 2, door.height / 2, 0]} castShadow>
          <boxGeometry args={[door.width - 0.02, door.height - 0.02, 0.04]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
        {[0.04, -0.04].map((z) => <mesh key={z} position={[door.width - 0.12, 1.05, z]}><boxGeometry args={[0.12, 0.03, 0.04]} />{handle}</mesh>)}
        {sign && <mesh position={[door.width / 2, 1.75, -0.025]} rotation-y={Math.PI}><planeGeometry args={[0.7, 0.18]} /><meshBasicMaterial map={doorSign()} toneMapped={false} /></mesh>}
      </group>
    </group>
  );
}

/** The solid parts of a wall over [x0, x1] with these doorways cut out: each as centre x, centre y, width, height. */
export function wallPieces(doors: Door[], x0: number, x1: number, height: number): [number, number, number, number][] {
  const pieces: [number, number, number, number][] = [];
  let from = x0;
  for (const d of [...doors].sort((a, b) => a.x - b.x)) {
    const left = d.x - d.width / 2, right = d.x + d.width / 2;
    pieces.push([(from + left) / 2, height / 2, left - from, height], [d.x, (d.height + height) / 2, d.width, height - d.height]);
    from = right;
  }
  pieces.push([(from + x1) / 2, height / 2, x1 - from, height]);
  return pieces;
}

/** A wall across the whole of [x0, x1] at `door.z`, with the doorway cut out of it, and any `also` doorways in the same
 *  wall (their leaves are drawn by whoever owns them). */
export function WallWithDoor({ door, also = [], x0, x1, height, color = '#dcd9d1' }: { door: Door; also?: Door[]; x0: number; x1: number; height: number; color?: string }) {
  const pieces = wallPieces([door, ...also], x0, x1, height);
  return (
    <group>
      {pieces.map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, door.z + 0.15]} receiveShadow>
          <boxGeometry args={[w, h, 0.3]} />
          <meshStandardMaterial color={color} roughness={0.9} />
        </mesh>
      ))}
      <DoorLeaf door={door} swing={door.width > 1.05 ? -1.75 : -1.8} />
    </group>
  );
}
