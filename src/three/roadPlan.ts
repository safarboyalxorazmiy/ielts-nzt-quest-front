/** Where everything stands on the city's other roads: the ground cut up into roads, pavements and snow, and the lamps, trees, markings and
 *  traffic lights along them. The avenue outside the gate has its own things (layout.ts, City.tsx) for as far as they go. Plain numbers. */
import { AVENUE, AVENUES, BRANCHES, type Box, CITY, ENTRY_SHELL, OBSTACLES, PAVEMENT, ROAD_HALF, STREETS, WING, WORLD } from './layout';
import { inLot } from './parking';
import { LINE } from './roadRules';

export interface Rect { x0: number; x1: number; z0: number; z1: number }
/** The ground goes on this far, well into the haze. */
export const EDGE = 1080;
const H = ROAD_HALF, S = PAVEMENT.street;
const between = (at: number[], before: number, after: number): [number, number][] => [-EDGE, ...at].map((a, i) => [i ? a + after : -EDGE, i < at.length ? at[i] - before : EDGE]);
/** The stretches between the junctions, from kerb to kerb: of an avenue, and of a street. */
export const BLOCKS_X = between(STREETS, H, H), BLOCKS_Z = between(AVENUES, H, H);
export interface Strip extends Rect { along: 'x' | 'z'; road: number }
export const roadStrips: Strip[] = [
  ...AVENUES.map((a) => ({ along: 'x' as const, road: a, x0: -EDGE, x1: EDGE, z0: a - H, z1: a + H })),
  ...STREETS.flatMap((s) => BLOCKS_Z.map(([z0, z1]) => ({ along: 'z' as const, road: s, x0: s - H, x1: s + H, z0, z1 }))),
];
export const pavementStrips: Strip[] = [
  ...AVENUES.flatMap((a) => BLOCKS_X.flatMap(([x0, x1]) => [{ along: 'x' as const, road: a, x0, x1, z0: a + H, z1: a + H + PAVEMENT.near }, { along: 'x' as const, road: a, x0, x1, z0: a - H - PAVEMENT.far, z1: a - H }])),
  ...STREETS.flatMap((s) => between(AVENUES, H + PAVEMENT.far, H + PAVEMENT.near).flatMap(([z0, z1]) => [{ along: 'z' as const, road: s, x0: s + H, x1: s + H + S, z0, z1 }, { along: 'z' as const, road: s, x0: s - H - S, x1: s - H, z0, z1 }])),
];
/** The snow in the middle of each block. */
export const plots: Rect[] = between(STREETS, H + S, H + S).flatMap(([x0, x1]) => between(AVENUES, H + PAVEMENT.far, H + PAVEMENT.near).map(([z0, z1]) => ({ x0, x1, z0, z1 })));

export const inPlot = (x: number, z: number) => plots.some((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1);

type P3 = [number, number, number];
export interface Put { p: P3; s?: P3; r?: P3 }
const G = CITY.road + 0.12, Y = CITY.road + 0.006, inWorld = (v: number) => Math.abs(v) < WORLD + 60, steps = (a: number, b: number, by: number) => Array.from({ length: Math.max(0, Math.floor((b - a) / by) + 1) }, (_, i) => a + i * by);
const own = (road: number, x: number) => road === AVENUE && Math.abs(x) < 182;   // City.tsx marks this stretch itself
/** A thing `v` metres along a road and `o` to the side of its middle: +z of an avenue, -x of a street. */
const on = (along: 'x' | 'z', road: number, v: number, o: number, y: number): P3 => (along === 'x' ? [v, y, road + o] : [road - o, y, v]);
const roads = [...AVENUES.map((road) => ({ along: 'x' as const, road, blocks: BLOCKS_X })), ...STREETS.map((road) => ({ along: 'z' as const, road, blocks: BLOCKS_Z }))];

export const kerbs: Put[] = roads.flatMap(({ along, road, blocks }) => blocks.flatMap(([a, b]) => [-1, 1].map((o) => ({ p: on(along, road, (a + b) / 2, o * H, G - 0.06), s: (along === 'x' ? [b - a, 0.14, 0.16] : [0.16, 0.14, b - a]) as P3 }))));
const mark = (along: 'x' | 'z', road: number, v: number, o: number, long: number, wide: number): Put => ({ p: on(along, road, v, o, Y), s: along === 'x' ? [long, 1, wide] : [wide, 1, long] });
export const markings: Put[] = roads.flatMap(({ along, road, blocks }) => blocks.flatMap(([a, b]) => {
  const from = Math.max(a, -WORLD - 60) + 3, to = Math.min(b, WORLD + 60) - 3, out: Put[] = [];
  for (const v of steps(from + 3, to - 3, 8)) if (!(along === 'x' && own(road, v))) for (const o of [-3.2, 3.2]) out.push(mark(along, road, v, o, 3, 0.13));
  for (const v of steps(from + 5, to - 5, 20)) if (!(along === 'x' && own(road, v))) for (const o of [-0.13, 0.13]) out.push(mark(along, road, v, o, 20, 0.12));
  // where they stop for the lights: on the right of the road, at the end of the block they come to
  if (b < EDGE) out.push(mark(along, road, b - 1.5, H / 2, 0.36, H - 0.3)); if (a > -EDGE) out.push(mark(along, road, a + 1.5, -H / 2, 0.36, H - 0.3));
  return out;
}));

/** A traffic light on the right of each road into each junction. `face`: the way it looks, towards the cars that come. */
export interface Signal { x: number; z: number; face: number; along: 'x' | 'z' }
export const signals: Signal[] = AVENUES.flatMap((a) => STREETS.flatMap((s) => [1, -1].flatMap((dir) => [
  { along: 'x' as const, x: s - dir * (LINE - 0.6), z: a + dir * (H + 0.55), face: (-dir * Math.PI) / 2 },
  { along: 'z' as const, x: s - dir * (H + 0.55), z: a - dir * (LINE - 0.6), face: dir > 0 ? Math.PI : 0 },
])));

/** Nothing stands in front of an exam center's door. */
const inFront = (x: number, z: number) => BRANCHES.some((b) => x > WING.minX + b.dx + 9 && x < ENTRY_SHELL.maxX + b.dx + 1 && Math.abs(z - ENTRY_SHELL.minZ - b.dz) < 14);
const along = (by: number, first: number, side: number) => roads.flatMap(({ along, road, blocks }) => blocks.flatMap(([a, b], n) => steps(Math.max(a, -WORLD - 40) + first, Math.min(b, WORLD + 40) - 7, by).flatMap((v) => [-1, 1].map((o) => {
  const [x, , z] = on(along, road, v + (o < 0 ? 3 : 0), o * (H + side), 0); return { x, z, out: o, along, main: along === 'x' && road === AVENUE, n };
})))).filter((q) => inWorld(q.x) && inWorld(q.z) && !inFront(q.x, q.z) && !inLot(q.x, q.z, 1));
/** `turn`: which way the arm reaches, out over the road. */
export const lamps = along(28, 12, 0.5).filter((l) => !(l.main && Math.abs(l.x) < 105)).map((l) => ({ x: l.x, z: l.z, turn: l.along === 'x' ? (l.out > 0 ? Math.PI : 0) : l.out > 0 ? Math.PI / 2 : -Math.PI / 2 }));
export const trees = along(28, 26, 0.95).filter((t) => !(t.main && Math.abs(t.x) < 126)).map(({ x, z }) => ({ x, z }));
const post = (r: number) => ({ x, z }: { x: number; z: number }): Box => ({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
OBSTACLES.push(...lamps.map(post(0.12)), ...trees.map(post(0.14)), ...signals.map(post(0.1)));
