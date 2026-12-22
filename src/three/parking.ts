/** The car parks beside three of the exam centers: a yard of asphalt with a way in across the pavement, two rows of marked bays with an
 *  aisle between them, and some cars that stand there all day. The visitor may leave theirs in any free bay. Plain numbers. */
import { AVENUES, type Branch, BRANCHES, type Box, ENTRY_SHELL, OBSTACLES, PAVEMENT, ROAD_HALF } from './layout';
import { MODELS } from './roadRules';

export const BAY = { wide: 2.7, deep: 5.4 };
const COLS = 11, GATE = [4, 5, 6], AISLE = 7, EDGE = 0.9, DEEP = BAY.deep * 2 + AISLE + EDGE * 2;
export interface Lot { of: Branch; x0: number; x1: number; z0: number; z1: number; way: { x0: number; x1: number; z0: number; z1: number } }
export interface Bay { x: number; z: number; yaw: number; lot: number }
export const LOTS: Lot[] = BRANCHES.filter((b) => ['Chilonzor', 'Yunusobod', 'Mirzo Ulug‘bek'].includes(b.name)).map((of) => {
  const front = ENTRY_SHELL.minZ + of.dz - 4, road = AVENUES.reduce((a, b) => (Math.abs(b - front) < Math.abs(a - front) ? b : a)), x0 = ENTRY_SHELL.maxX + of.dx + 3, x1 = x0 + COLS * BAY.wide + EDGE * 2;
  return { of, x0, x1, z0: front, z1: front + DEEP, way: { x0: x0 + EDGE + GATE[0] * BAY.wide, x1: x0 + EDGE + (GATE[2] + 1) * BAY.wide, z0: road + ROAD_HALF, z1: front } };
});
if (LOTS.some((l) => Math.abs(l.way.z1 - l.way.z0 - PAVEMENT.near) > 0.01)) throw new Error('A car park does not meet its pavement.');
/** Nose to the edge of the yard, all of them; the way in takes the place of three. */
export const BAYS: Bay[] = LOTS.flatMap((l, lot) => Array.from({ length: COLS }, (_, i) => i).flatMap((i) => {
  const x = l.x0 + EDGE + (i + 0.5) * BAY.wide;
  return [...(GATE.includes(i) ? [] : [{ x, z: l.z0 + EDGE + BAY.deep / 2, yaw: Math.PI, lot }]), { x, z: l.z1 - EDGE - BAY.deep / 2, yaw: 0, lot }];
}));
export interface Parked { x: number; z: number; yaw: number; model: number; paint: string }
const PAINTS = ['#e9ebec', '#0d0f12', '#8d949b', '#5c1016', '#14284a', '#c9ccce', '#33383d'];
export const PARKED: Parked[] = BAYS.flatMap((b, i) => ((i * 7 + b.lot * 3) % 5 < 2 ? [{ x: b.x + (((i * 13) % 5) - 2) * 0.05, z: b.z + (((i * 11) % 5) - 2) * 0.06, yaw: b.yaw, model: (i * 4 + b.lot) % MODELS.length, paint: PAINTS[(i * 3 + b.lot) % PAINTS.length] }] : []));
const boxed = (p: Parked): Box => ({ minX: p.x - 0.93, maxX: p.x + 0.93, minZ: p.z - MODELS[p.model].long / 2, maxZ: p.z + MODELS[p.model].long / 2 });
/** The posts of the blue signs, by the way in. */
export const SIGNS = LOTS.map((l) => ({ x: l.way.x1 + 0.5, z: l.z0 + 0.35 }));
OBSTACLES.push(...PARKED.map(boxed), ...SIGNS.map((s) => ({ minX: s.x - 0.07, maxX: s.x + 0.07, minZ: s.z - 0.07, maxZ: s.z + 0.07 })));
/** Is this spot in a car park or its way in, or within `r` of one? */
export const inLot = (x: number, z: number, r = 0) => LOTS.some((l) => [l, l.way].some((b) => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r));
