/** The car parks beside four of the exam centers: a yard of asphalt with a way in across the pavement, two rows of marked bays with an
 *  aisle between them, and some cars that stand there until the visitor takes one. Any car may be left in any free bay. Plain numbers. */
import { AVENUES, type Branch, BRANCHES, boxOut, CAFE_SHELL, EXAM_SHELL, GARDEN, GROUND, lobbyShell, OBSTACLES, PAVEMENT, REAR_SHELL, ROAD_HALF, type Supercar, SUPERCARS } from './layout';
import { MODELS } from './roadRules';

export const BAY = { wide: 2.7, deep: 5.4 };
const COLS = 11, GATE = [4, 5, 6], AISLE = 7, EDGE = 0.9, DEEP = BAY.deep * 2 + AISLE + EDGE * 2;
/** `of`: null, the one by the garden. */
export interface Lot { of: Branch | null; x0: number; x1: number; z0: number; z1: number; way: { x0: number; x1: number; z0: number; z1: number } }
export interface Bay { x: number; z: number; yaw: number; lot: number }
/** Which avenue each is on, and which side of its center. */
const BESIDE: [string | null, number, 1 | -1][] = [[null, 2, 1], ['Chilonzor', 2, 1], ['Yunusobod', 1, 1], ['Mirzo Ulug‘bek', 4, -1]];
export const LOTS: Lot[] = BESIDE.map(([name, avenue, side]) => {
  const of = BRANCHES.find((b) => b.name === name) ?? null, walls = of ? [EXAM_SHELL, lobbyShell(of.lobby), CAFE_SHELL, REAR_SHELL].map((q) => boxOut(of, q)) : [{ ...EXAM_SHELL, maxX: GARDEN.x1 + 1 }], wide = COLS * BAY.wide + EDGE * 2, road = AVENUES[avenue];
  const front = road + ROAD_HALF + PAVEMENT.near, x0 = side > 0 ? Math.max(...walls.map((w) => w.maxX)) + 3 : Math.min(...walls.map((w) => w.minX)) - 3 - wide, x1 = x0 + wide;
  return { of, x0, x1, z0: front, z1: front + DEEP, way: { x0: x0 + EDGE + GATE[0] * BAY.wide, x1: x0 + EDGE + (GATE[2] + 1) * BAY.wide, z0: road + ROAD_HALF, z1: front } };
});
if (LOTS.some((l) => Math.abs(l.way.z1 - l.way.z0 - PAVEMENT.near) > 0.01)) throw new Error('A car park does not meet its pavement.');
/** Nose to the edge of the yard, all of them; the way in takes the place of three. */
export const BAYS: Bay[] = LOTS.flatMap((l, lot) => Array.from({ length: COLS }, (_, i) => i).flatMap((i) => {
  const x = l.x0 + EDGE + (i + 0.5) * BAY.wide;
  return [...(GATE.includes(i) ? [] : [{ x, z: l.z0 + EDGE + BAY.deep / 2, yaw: Math.PI, lot }]), { x, z: l.z1 - EDGE - BAY.deep / 2, yaw: 0, lot }];
}));
/** The Lamborghini and the Ferrari stand by the garden's own center, in its first bays, noses to the aisle; the bay between them is left free. */
const OURS = BAYS.filter((b) => b.lot === 0 && b.yaw).slice(0, 3);
SUPERCARS.length = 2;
SUPERCARS.forEach((c, i) => Object.assign(c, { x: OURS[i * 2].x, z: OURS[i * 2].z, yaw: 0 }));
export type Parked = Supercar & { model: number; paint: string; half: { x: number; z: number } };
const PAINTS = ['#e9ebec', '#0d0f12', '#8d949b', '#5c1016', '#14284a', '#c9ccce', '#33383d'];
export const PARKED: Parked[] = BAYS.flatMap((b, i) => (!OURS.includes(b) && (i * 7 + b.lot * 3) % 5 < 2 ? [{ x: b.x + (((i * 13) % 5) - 2) * 0.05, z: b.z + (((i * 11) % 5) - 2) * 0.06, yaw: b.yaw, model: (i * 4 + b.lot) % MODELS.length, paint: PAINTS[(i * 3 + b.lot) % PAINTS.length] }] : []))
  .map((p, n) => ({ ...p, id: n + 2, name: 'parked', y: GROUND + 0.03, pitch: 0, v: 0, steer: 0, roll: 0, ready: true, half: { x: 0.93, z: MODELS[p.model].long / 2 } }));
SUPERCARS.push(...PARKED);
/** The posts of the blue signs, by the way in. */
export const SIGNS = LOTS.map((l) => ({ x: l.way.x1 + 0.5, z: l.z0 + 0.35 }));
OBSTACLES.push(...SIGNS.map((s) => ({ minX: s.x - 0.07, maxX: s.x + 0.07, minZ: s.z - 0.07, maxZ: s.z + 0.07 })));
/** Is this spot in a car park or its way in, or within `r` of one? */
export const inLot = (x: number, z: number, r = 0) => LOTS.some((l) => [l, l.way].some((b) => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r));
