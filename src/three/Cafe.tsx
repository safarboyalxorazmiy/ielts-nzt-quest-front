/** The café at the end of the hall, a room of its own behind an open archway, well away from the restrooms: the snack machine
 *  straight ahead, the coffee bar on the side wall, and two high tables under pendant lamps. */
import { Lamp } from './Lamps';
import { Suspense, useMemo } from 'react';
import { DoubleSide } from 'three';
import { ASSETS } from './assets';
import { CoffeeCorner } from './CoffeeCorner';
import { wallPieces } from './Doors';
import { M } from './finishes';
import { ARCH, CAFE, CAFE_WINDOW, EXIT, HALL, TABLES } from './layout';
import { Prop } from './Prop';
import { Box, Corners, FLAT, Sheet, Skirting } from './shapes';
import { cafeSign } from './textures';
import { VendingMachine } from './VendingMachine';

const W = CAFE.x1 - CAFE.x0, D = CAFE.z1 - CAFE.z0, CX = (CAFE.x0 + CAFE.x1) / 2, CZ = (CAFE.z0 + CAFE.z1) / 2, H = CAFE.height;
const THICK = HALL.x0 - CAFE.x1;

function Table({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.03, 0]} material={M.walnut}><cylinderGeometry args={[0.36, 0.36, 0.035, 48]} /></mesh>
      <mesh position={[0, 0.52, 0]} material={M.black}><cylinderGeometry args={[0.03, 0.03, 1, 20]} /></mesh>
      <mesh position={[0, 0.012, 0]} material={M.black}><cylinderGeometry args={[0.24, 0.25, 0.024, 40]} /></mesh>
      <Sheet at={[0, 0.009, 0]} size={[1.5, 1.5]} mat={M.contact} turn={FLAT} />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.56, 0, 0]}>
          <mesh position={[0, 0.74, 0]} material={M.fabric}><cylinderGeometry args={[0.17, 0.16, 0.07, 32]} /></mesh>
          <mesh position={[0, 0.36, 0]} material={M.black}><cylinderGeometry args={[0.02, 0.02, 0.7, 16]} /></mesh>
          <mesh position={[0, 0.012, 0]} material={M.black}><cylinderGeometry args={[0.17, 0.18, 0.024, 32]} /></mesh>
          <mesh position={[0, 0.3, 0]} rotation-x={Math.PI / 2} material={M.steel}><torusGeometry args={[0.13, 0.009, 10, 32]} /></mesh>
        </group>
      ))}
      {/* the lamp over it */}
      <mesh position={[0, (H + 2.06) / 2, 0]} material={M.black}><cylinderGeometry args={[0.005, 0.005, H - 2.06, 8]} /></mesh>
      <mesh position={[0, 2.0, 0]} material={M.black}><cylinderGeometry args={[0.05, 0.19, 0.15, 36, 1]} /></mesh>
      <mesh position={[0, 1.922, 0]} rotation-x={Math.PI / 2} material={M.warm}><circleGeometry args={[0.165, 36]} /></mesh>
      <Sheet at={[0, 1.052, 0]} size={[0.6, 0.6]} mat={M.halo} turn={FLAT} />
    </group>
  );
}

export function Cafe() {
  const wall = <meshStandardMaterial color="#e6e1d6" roughness={0.95} />;
  // the wall between the hall and the café, along z, with the archway cut out of it
  const pieces = useMemo(() => wallPieces([{ x: ARCH.z, z: 0, width: ARCH.width, height: ARCH.height, open: true }], CAFE.z0 - 0.1, CAFE.z1 + 0.1, H), []);
  const outer = useMemo(() => wallPieces([EXIT, CAFE_WINDOW], CAFE.x0, CAFE.x1, H), []);
  const from = ARCH.z - ARCH.width / 2, to = ARCH.z + ARCH.width / 2;
  return (
    <group>
      <Box at={[CX, -0.046, CZ]} size={[W, 0.1, D]} mat={M.oak} u={1.2} />
      <Box at={[(CAFE.x1 + HALL.x0) / 2, -0.045, ARCH.z]} size={[THICK + 0.02, 0.1, ARCH.width]} mat={M.black} />
      <Box at={[CX, H + 0.05, CZ]} size={[W, 0.1, D]} mat={M.ceiling} />
      <Corners x0={CAFE.x0} x1={CAFE.x1} z0={CAFE.z0} z1={CAFE.z1} />
      <mesh position={[CAFE.x0 - 0.05, H / 2, CZ]}><boxGeometry args={[0.1, H, D + 0.2]} />{wall}</mesh>
      {/* the wall to the garden, with its glass door and window (Garden.tsx has the door and the bricks outside) */}
      {outer.map(([x, y, w, h], i) => <mesh key={`o${i}`} position={[x, y, CAFE.z0 - 0.14]}><boxGeometry args={[w, h, 0.3]} />{wall}</mesh>)}
      <mesh position={[CAFE_WINDOW.x, CAFE_WINDOW.sill / 2, CAFE.z0 - 0.14]}><boxGeometry args={[CAFE_WINDOW.width, CAFE_WINDOW.sill, 0.3]} />{wall}</mesh>
      <Box at={[EXIT.x, -0.043, CAFE.z0 - 0.15]} size={[EXIT.width, 0.1, 0.34]} mat={M.black} />
      <Box at={[EXIT.x, 0.008, CAFE.z0 + 0.6]} size={[1.3, 0.012, 0.8]} mat={M.black} />
      <group position={[CAFE_WINDOW.x, (CAFE_WINDOW.sill + CAFE_WINDOW.height) / 2, CAFE.z0 - 0.15]}>
        {[-1, 0, 1].map((s) => <Box key={s} at={[s * (CAFE_WINDOW.width / 2 - 0.02), 0, 0]} size={[0.05, CAFE_WINDOW.height - CAFE_WINDOW.sill, 0.08]} mat={M.black} />)}
        {[-1, 1].map((s) => <Box key={s} at={[0, s * ((CAFE_WINDOW.height - CAFE_WINDOW.sill) / 2 - 0.02), 0]} size={[CAFE_WINDOW.width, 0.05, 0.082]} mat={M.black} />)}
        <mesh><planeGeometry args={[CAFE_WINDOW.width, CAFE_WINDOW.height - CAFE_WINDOW.sill]} /><meshStandardMaterial color="#dbe8f2" transparent opacity={0.1} roughness={0.05} metalness={0.2} depthWrite={false} side={DoubleSide} /></mesh>
      </group>
      <Box at={[CAFE_WINDOW.x, CAFE_WINDOW.sill + 0.015, CAFE.z0 + 0.06]} size={[CAFE_WINDOW.width + 0.16, 0.035, 0.2]} mat={M.walnut} />
      <mesh position={[CX, H / 2, CAFE.z1 + 0.05]}><boxGeometry args={[W, H, 0.1]} />{wall}</mesh>
      {pieces.map(([z, y, w, h], i) => <mesh key={i} position={[(CAFE.x1 + HALL.x0) / 2, y, z]}><boxGeometry args={[THICK, h, w]} />{wall}</mesh>)}
      {/* the archway's black lining, standing a little proud of the wall */}
      {[from + 0.015, to - 0.015].map((z) => <Box key={z} at={[(CAFE.x1 + HALL.x0) / 2, ARCH.height / 2, z]} size={[THICK + 0.04, ARCH.height, 0.05]} mat={M.black} />)}
      <Box at={[(CAFE.x1 + HALL.x0) / 2, ARCH.height - 0.005, ARCH.z]} size={[THICK + 0.042, 0.05, ARCH.width + 0.02]} mat={M.black} />
      <mesh position={[HALL.x0 + 0.004, ARCH.height + 0.23, ARCH.z]} rotation-y={Math.PI / 2}><planeGeometry args={[0.9, 0.24]} /><meshBasicMaterial map={cafeSign()} toneMapped={false} /></mesh>

      {[[CAFE.x0, EXIT.x - EXIT.width / 2], [EXIT.x + EXIT.width / 2, CAFE.x1]].map(([a, b]) => <Skirting key={a} at={[(a + b) / 2, CAFE.z0 + 0.02]} len={b - a} alongX />)}
      <Skirting at={[CX, CAFE.z1 - 0.01]} len={W} alongX />
      <Skirting at={[CAFE.x0 + 0.01, CZ]} len={D} alongX={false} />
      <Skirting at={[CAFE.x1 - 0.01, (to + CAFE.z1) / 2]} len={CAFE.z1 - to} alongX={false} />
      {[CX - 1.3, CX + 1.3].map((x) => <Box key={x} at={[x, H - 0.006, CZ]} size={[0.06, 0.01, D - 1.2]} mat={M.soft} />)}
      <Lamp position={[CX, 2.2, CZ]} color="#ffdfb8" intensity={6} distance={7.5} />

      <VendingMachine />
      <CoffeeCorner />
      {TABLES.map((t) => <Table key={t.x} {...t} />)}
      <Suspense fallback={null}>
        <Prop url={ASSETS.plant} position={[CAFE.x0 + 0.42, 0, CAFE.z1 - 0.42]} height={1.3} />
        <Prop url={ASSETS.plant} position={[CAFE.x1 - 0.42, 0, CAFE.z1 - 0.42]} rotationY={2} height={1.1} />
      </Suspense>
    </group>
  );
}
