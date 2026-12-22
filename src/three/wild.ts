/** The open country round the city: what stands in one stretch of it, `CELL` metres each way, which then comes again and again without end. */
import { AVENUES, type Box, CELL, PAVEMENT, ROAD_HALF, SAND, STREETS, WILD } from './layout';

/** A stretch is crossed by the avenues if it lies east or west of the city, by the streets if north or south, and by nothing in the corners. */
export type Land = 'west' | 'sea' | 'street' | 'open' | 'city';
export const landOf = (i: number, j: number): Land => (i === 0 && j === 0 ? 'city' : i > 0 ? 'sea' : i === 0 ? 'street' : j === 0 ? 'west' : 'open');
export const cellOf = (v: number) => Math.round(v / CELL);
let seed = 90211; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const clearOf = (roads: number[], v: number, by: number) => roads.every((a) => Math.abs(v - a) > ROAD_HALF + PAVEMENT.far + by);
export interface House { x: number; z: number; w: number; d: number; h: number; hue: number; turn: boolean }
export const HOUSES: Partial<Record<Land, House[]>> = { west: [], street: [], open: [] };
/** Farmhouses along the roads, and a few out in the fields. */
for (const land of ['west', 'street'] as const) for (const road of land === 'west' ? AVENUES : STREETS) for (let v = -CELL / 2 + 40; v < CELL / 2 - 30; v += 58 + r() * 70) for (const s of [-1, 1]) {
  if (r() < 0.35) continue;
  const o = road + s * (ROAD_HALF + PAVEMENT.far + 9 + r() * 14), w = 9 + r() * 5, d = 7 + r() * 3, at = land === 'west' ? { x: v + r() * 14, z: o } : { x: o, z: v + r() * 14 };
  if (at.x < SAND - 20) HOUSES[land]!.push({ ...at, w, d, h: 3.2 + (r() < 0.3 ? 2.6 : 0), hue: Math.floor(r() * 4), turn: land === 'street' });
}
/** Woods: many trees round a middle, then none for a while. */
export const WOODS: Partial<Record<Land, { x: number; z: number; h: number }[]>> = { west: [], street: [], open: [] };
for (const land of ['west', 'street', 'open'] as const) for (let n = 0; n < 130; n++) {
  const x = (r() - 0.5) * CELL, z = (r() - 0.5) * CELL, many = 6 + r() * 22, wide = 12 + r() * 38;
  for (let i = 0; i < many; i++) {
    const p = { x: x + (r() - 0.5) * 2 * wide, z: z + (r() - 0.5) * 2 * wide, h: 5 + r() * 8 };
    if (Math.abs(p.x) > CELL / 2 - 3 || Math.abs(p.z) > CELL / 2 - 3 || (land !== 'west' && p.x > (land === 'open' ? CELL : SAND - 25)) || (land === 'west' && !clearOf(AVENUES, p.z, 3)) || (land === 'street' && !clearOf(STREETS, p.x, 3))) continue;
    if (HOUSES[land]!.some((h) => Math.abs(h.x - p.x) < 10 && Math.abs(h.z - p.z) < 10)) continue;
    WOODS[land]!.push(p);
  }
}
const boxes: Partial<Record<Land, Box[]>> = {};
for (const land of ['west', 'street', 'open'] as const) boxes[land] = [...HOUSES[land]!.map((h) => { const w = (h.turn ? h.d : h.w) / 2, d = (h.turn ? h.w : h.d) / 2; return { minX: h.x - w, maxX: h.x + w, minZ: h.z - d, maxZ: h.z + d }; }), ...WOODS[land]!.map((t) => ({ minX: t.x - 0.2, maxX: t.x + 0.2, minZ: t.z - 0.2, maxZ: t.z + 0.2 }))];
/** The same, sorted into squares, so that only what is near a spot need be looked at. */
const SQUARE = 24, squares: Partial<Record<Land, Map<number, Box[]>>> = {}, key = (a: number, b: number) => Math.floor(a / SQUARE) * 4096 + Math.floor(b / SQUARE);
for (const [land, list] of Object.entries(boxes)) {
  const m = new Map<number, Box[]>(); squares[land as Land] = m;
  // each lies in every square it comes within three metres of
  for (const o of list) for (let a = Math.floor((o.minX - 3) / SQUARE); a <= Math.floor((o.maxX + 3) / SQUARE); a++) for (let b = Math.floor((o.minZ - 3) / SQUARE); b <= Math.floor((o.maxZ + 3) / SQUARE); b++) { const k = a * 4096 + b, q = m.get(k); if (q) q.push(o); else m.set(k, [o]); }
}
WILD.push((x, z, by) => {
  const i = cellOf(x), j = cellOf(z); if (!i && !j) return false;
  const a = x - i * CELL, b = z - j * CELL; return squares[landOf(i, j)]?.get(key(a, b))?.some((o) => a > o.minX - by && a < o.maxX + by && b > o.minZ - by && b < o.maxZ + by) ?? false;
});
