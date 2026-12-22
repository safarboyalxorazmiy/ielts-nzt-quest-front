/** The car parks, drawn from parking.ts: asphalt, white bays, a kerb round the yard and the blue sign. Traffic.tsx draws the cars. */
import { useMemo } from 'react';
import { BoxGeometry, type BufferGeometry, type Material, MeshStandardMaterial, PlaneGeometry } from 'three';
import { street, under } from './cityLook';
import { M } from './finishes';
import { Many } from './Garden';
import { FRONT_DOOR, GROUND } from './layout';
import { BAY, BAYS, type Lot, LOTS, SIGNS } from './parking';
import { asphalt } from './photo';
import { pose } from './pose';
import { Box, type P3, Sheet } from './shapes';
import { parkingSign } from './shopSigns';
import { Zone } from './stage';

type Part = { p: P3; s: P3 };
const Y = GROUND + 0.03, patch = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), unit = new BoxGeometry(1, 1, 1), stone = street('#b9b7b1', 0.9), GROUNDED = { flat: true };
function Yard({ lot, n, ground, paint }: { lot: Lot; n: number; ground: BufferGeometry; paint: Material }) {
  const { lines, edge } = useMemo(() => {
    const rows = [...new Set(BAYS.filter((b) => b.lot === n).map((b) => b.z))], lines: Part[] = [], edge: Part[] = [];
    for (const z of rows) for (const x of new Set(BAYS.filter((b) => b.lot === n && b.z === z).flatMap((b) => [b.x - BAY.wide / 2, b.x + BAY.wide / 2].map((v) => +v.toFixed(3))))) lines.push({ p: [x, Y + 0.006, z], s: [0.1, 1, BAY.deep] });
    const wall = (x0: number, x1: number, z0: number, z1: number) => edge.push({ p: [(x0 + x1) / 2, GROUND + 0.05, (z0 + z1) / 2], s: [Math.max(0.16, x1 - x0), 0.16, Math.max(0.16, z1 - z0)] });
    wall(lot.x0, lot.x1, lot.z1, lot.z1); wall(lot.x0, lot.x0, lot.z0, lot.z1); wall(lot.x1, lot.x1, lot.z0, lot.z1); wall(lot.x0, lot.way.x0, lot.z0, lot.z0); wall(lot.way.x1, lot.x1, lot.z0, lot.z0);
    return { lines, edge };
  }, [lot, n]);
  const sign = useMemo(() => under(new MeshStandardMaterial({ map: parkingSign(), emissiveMap: parkingSign(), emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.4 })), []), s = SIGNS[n];
  return (
    <>
      <mesh geometry={ground} material={asphalt} userData={GROUNDED} />
      <Many geometry={patch} material={paint} at={lines} /><Many geometry={unit} material={stone} at={edge} />
      <Box at={[s.x, 1.5, s.z]} size={[0.07, 3, 0.07]} mat={M.black} /><Box at={[s.x, 2.7, s.z]} size={[0.74, 0.74, 0.04]} mat={M.black} />
      {[0, Math.PI].map((r) => <Sheet key={r} at={[s.x, 2.7, s.z + (r ? -0.045 : 0.045)]} size={[0.7, 0.7]} mat={sign} turn={[0, r, 0]} />)}
    </>
  );
}
export function CarParks({ paint, lay }: { paint: Material; lay(lot: Lot, y: number): BufferGeometry }) {
  const grounds = useMemo(() => LOTS.map((l) => lay(l, Y)), [lay]);
  return <>{LOTS.map((l, n) => <Zone key={l.of.name} seen={() => pose.level === 0 && Math.hypot(pose.x - FRONT_DOOR.x - l.of.dx, pose.z - FRONT_DOOR.z - l.of.dz) < 260}><Yard lot={l} n={n} ground={grounds[n]} paint={paint} /></Zone>)}</>;
}
