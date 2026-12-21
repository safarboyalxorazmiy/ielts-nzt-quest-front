/** The few shapes the rooms are put together from, in the shared finishes. */
import type { Material } from 'three';
import { M, slab } from './finishes';

export type P3 = [number, number, number];
/** A box in one of the shared finishes. `u`, `v`: how many metres its texture covers. */
export const Box = ({ at, size, mat, u, v, turn }: { at: P3; size: P3; mat: Material; u?: number; v?: number; turn?: P3 }) =>
  <mesh position={at} rotation={turn} geometry={slab(size[0], size[1], size[2], u, v)} material={mat} />;
/** A flat sheet of light or shade, `turn`ed as given. */
export const Sheet = ({ at, size, mat, turn }: { at: P3; size: [number, number]; mat: Material; turn?: P3 }) =>
  <mesh position={at} rotation={turn} material={mat}><planeGeometry args={size} /></mesh>;
export const FLAT: P3 = [-Math.PI / 2, 0, 0];

/** Soft shade where a room's floor meets its four walls: what keeps the furniture and walls from floating. */
export function Corners({ x0, x1, z0, z1 }: { x0: number; x1: number; z0: number; z1: number }) {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, s = 0.55, y = 0.006;
  return (
    <group>
      <Sheet at={[cx, y, z1 - s / 2]} size={[w, s]} mat={M.shade} turn={[-Math.PI / 2, 0, 0]} />
      <Sheet at={[cx, y, z0 + s / 2]} size={[w, s]} mat={M.shade} turn={[-Math.PI / 2, 0, Math.PI]} />
      <Sheet at={[x0 + s / 2, y, cz]} size={[d, s]} mat={M.shade} turn={[-Math.PI / 2, 0, -Math.PI / 2]} />
      <Sheet at={[x1 - s / 2, y, cz]} size={[d, s]} mat={M.shade} turn={[-Math.PI / 2, 0, Math.PI / 2]} />
    </group>
  );
}

/** A skirting board centred at (x, z), running along x or along z. */
export const Skirting = ({ at, len, alongX }: { at: [number, number]; len: number; alongX: boolean }) =>
  <Box at={[at[0], 0.05, at[1]]} size={alongX ? [len, 0.1, 0.02] : [0.02, 0.1, len]} mat={M.skirting} />;
