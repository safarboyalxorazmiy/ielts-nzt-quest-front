/** Where everything stands on the city's other roads: the ground cut up into roads, pavements and snow, and the lamps, trees, markings and
 *  traffic lights along them. The avenue outside the gate has its own things (layout.ts, City.tsx) for as far as they go. Plain numbers. */
import { AVENUE, AVENUES, type Box, CELL, CITY, OBSTACLES, PARK, PAVEMENT, rise, ROAD_HALF, SAND, SPAN, STREETS } from './layout';
import { inLot } from './parking';
import { inFront } from './places';
import { LINE } from './roadRules';

export interface Rect { x0: number; x1: number; z0: number; z1: number }
/** The city's own ground goes on this far; from there it is one stretch of country after another, each as long again (Beyond.tsx). */
export const EDGE = CELL / 2;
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
const around = (p: Rect, q: Box): Rect[] => (q.minX >= p.x1 || q.maxX <= p.x0 || q.minZ >= p.z1 || q.maxZ <= p.z0 ? [p]
  : [{ ...p, x1: q.minX }, { ...p, x0: q.maxX }, { x0: q.minX, x1: q.maxX, z0: p.z0, z1: q.minZ }, { x0: q.minX, x1: q.maxX, z0: q.maxZ, z1: p.z1 }]);
/** From the last street to the sand; and round the lake, whose banks are its own. */
export const columns = between(STREETS, H + S, H + S).map(([x0, x1]): [number, number] => [x0, Math.min(x1, SAND)]);
export const plots: Rect[] = columns.flatMap(([x0, x1]) => between(AVENUES, H + PAVEMENT.far, H + PAVEMENT.near).flatMap(([z0, z1]) => around({ x0, x1, z0, z1 }, PARK)));

export const inPlot = (x: number, z: number) => plots.some((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1);

type P3 = [number, number, number];
export interface Put { p: P3; s?: P3; r?: P3 }
const G = CITY.road + 0.12, Y = CITY.road + 0.006, inWorld = (v: number) => Math.abs(v) < EDGE, steps = (a: number, b: number, by: number) => Array.from({ length: Math.max(0, Math.floor((b - a) / by) + 1) }, (_, i) => a + i * by);
const own = (road: number, x: number) => road === AVENUE && Math.abs(x) < 182;   // City.tsx marks this stretch itself
/** A thing `v` metres along a road and `o` to the side of its middle: +z of an avenue, -x of a street. */
const on = (along: 'x' | 'z', road: number, v: number, o: number, y: number): P3 => (along === 'x' ? [v, y, road + o] : [road - o, y, v]);
const roads = [...AVENUES.map((road) => ({ along: 'x' as const, road, blocks: BLOCKS_X })), ...STREETS.map((road) => ({ along: 'z' as const, road, blocks: BLOCKS_Z }))];

/** Set on the bridge, and tipped as it climbs, if it lies there. */
const lifted = (q: Put): Put => { const [x, y, z] = q.p, up = rise(x, z); return up ? { ...q, p: [x, y + up, z], r: [0, 0, Math.atan2(rise(x + 0.5, z) - rise(x - 0.5, z), 1)] } : q; };
/** A long piece along the avenue, cut up where it goes over the bridge. */
const pieces = (q: Put): Put[] => { const [x, y, z] = q.p, [w, h, d] = q.s!; if (z < SPAN.z - 12 || z > SPAN.z + 12 || w < 20 || x + w / 2 < SPAN.x1) return [q];
  const a = x - w / 2, b = x + w / 2, n = 60, by = (SPAN.x1 - SPAN.x0) / n; return [{ p: [(a + SPAN.x0) / 2, y, z], s: [SPAN.x0 - a, h, d] }, ...Array.from({ length: n }, (_, i) => lifted({ p: [SPAN.x0 + (i + 0.5) * by, y, z], s: [by + 0.03, h, d] })), { p: [(SPAN.x1 + b) / 2, y, z], s: [b - SPAN.x1, h, d] }]; };
export const kerbs: Put[] = roads.flatMap(({ along, road, blocks }) => blocks.flatMap(([a, b]) => [-1, 1].map((o) => ({ p: on(along, road, (a + b) / 2, o * H, G - 0.06), s: (along === 'x' ? [b - a, 0.14, 0.16] : [0.16, 0.14, b - a]) as P3 })))).flatMap(pieces);
const mark = (along: 'x' | 'z', road: number, v: number, o: number, long: number, wide: number): Put => ({ p: on(along, road, v, o, Y), s: along === 'x' ? [long, 1, wide] : [wide, 1, long] });
export const markings: Put[] = roads.flatMap(({ along, road, blocks }) => blocks.flatMap(([a, b]) => {
  const from = a + 3, to = b - 3, out: Put[] = [];
  for (const v of steps(from + 3, to - 3, 8)) if (!(along === 'x' && own(road, v))) for (const o of [-3.2, 3.2]) out.push(mark(along, road, v, o, 3, 0.13));
  for (const v of steps(from + 5, to - 5, 20)) if (!(along === 'x' && own(road, v))) for (const o of [-0.13, 0.13]) out.push(mark(along, road, v, o, 20, 0.12));
  // where they stop for the lights: on the right of the road, at the end of the block they come to
  if (b < EDGE) out.push(mark(along, road, b - 1.5, H / 2, 0.36, H - 0.3)); if (a > -EDGE) out.push(mark(along, road, a + 1.5, -H / 2, 0.36, H - 0.3));
  return out;
})).map(lifted).flatMap((q) => (q.s![0] > 15 && q.r ? [-7.5, -2.5, 2.5, 7.5].map((o) => lifted({ p: [q.p[0] + o, Y, q.p[2]], s: [5, 1, q.s![2]] })) : [q]));

/** A traffic light on the right of each road into each junction. `face`: the way it looks, towards the cars that come. */
export interface Signal { x: number; z: number; face: number; along: 'x' | 'z' }
export const signals: Signal[] = AVENUES.flatMap((a) => STREETS.flatMap((s) => [1, -1].flatMap((dir) => [
  { along: 'x' as const, x: s - dir * (LINE - 0.6), z: a + dir * (H + 0.55), face: (-dir * Math.PI) / 2 },
  { along: 'z' as const, x: s - dir * (H + 0.55), z: a - dir * (LINE - 0.6), face: dir > 0 ? Math.PI : 0 },
])));

const along = (by: number, first: number, side: number) => roads.flatMap(({ along, road, blocks }) => blocks.flatMap(([a, b], n) => steps(a + first, b - 7, by).flatMap((v) => [-1, 1].map((o) => {
  const [x, , z] = on(along, road, v + (o < 0 ? 3 : 0), o * (H + side), 0); return { x, z, out: o, along, main: along === 'x' && road === AVENUE, n };
})))).filter((q) => inWorld(q.x) && inWorld(q.z) && !inFront(q.x, q.z) && !inLot(q.x, q.z, 1));
/** `turn`: which way the arm reaches, out over the road. */
export const lamps = along(28, 12, 0.5).filter((l) => !(l.main && Math.abs(l.x) < 105)).map((l) => ({ x: l.x, z: l.z, turn: l.along === 'x' ? (l.out > 0 ? Math.PI : 0) : l.out > 0 ? Math.PI / 2 : -Math.PI / 2 }));
export const trees = along(28, 26, 0.95).filter((t) => !(t.main && Math.abs(t.x) < 126) && !rise(t.x, t.z)).map(({ x, z }) => ({ x, z }));
const post = (r: number) => ({ x, z }: { x: number; z: number }): Box => ({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
OBSTACLES.push(...lamps.map(post(0.12)), ...trees.map(post(0.14)), ...signals.map(post(0.1)));
