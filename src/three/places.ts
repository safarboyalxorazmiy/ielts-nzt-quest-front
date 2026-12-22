/** The city's businesses and services: where each stands, what it is, and how big. One list for the buildings (Businesses.tsx), for what
 *  can be done there (services.ts) and for the map (ui/BigMap.tsx). Plain numbers.
 *  Each is laid out in its own metres: its front wall along x, looking towards -z, with x = 0 at its middle and the inside at z > 0. */
import { atDoor, AVENUES, type Box, boxOut, BRANCHES, BUILDINGS, CITY, FRONT_DOOR, into, KIOSK, LAKE, OBSTACLES, outOf, PAVEMENT, PIERS, ROAD_HALF, ROOMS, SHOP_DOORS, SHOPS, SPAN, STREETS, type Turned } from './layout';

export type Kind = 'coffee' | 'burger' | 'chicken' | 'market' | 'pharmacy' | 'bank' | 'gym' | 'hotel' | 'books' | 'fuel';
/** Width, depth and height of each kind's building; how wide its door is and how far from the middle; and how deep its floor goes before the counter. */
interface Form { w: number; d: number; h: number; door: number; at: number; counter: number }
export const FORMS: Record<Kind, Form> = {
  coffee: { w: 13, d: 9, h: 4.6, door: 1.8, at: -3.4, counter: 5.6 }, burger: { w: 17, d: 11, h: 5.2, door: 2.2, at: 4.6, counter: 7 }, chicken: { w: 13, d: 10, h: 6.4, door: 2, at: 0, counter: 6.2 },
  market: { w: 26, d: 17, h: 6.6, door: 3, at: -7.5, counter: 12.4 }, pharmacy: { w: 9, d: 8, h: 4.4, door: 1.6, at: 1.9, counter: 4.7 }, bank: { w: 17, d: 11, h: 8.4, door: 2.2, at: 0, counter: 6.6 },
  gym: { w: 20, d: 13, h: 7, door: 2, at: 6.6, counter: 9.8 }, hotel: { w: 25, d: 13, h: 24, door: 2.6, at: 0, counter: 7.4 }, books: { w: 11, d: 9, h: 7.6, door: 1.6, at: -2.6, counter: 6 },
  fuel: { w: 11, d: 5, h: 4, door: 0, at: 0, counter: 0 },
};
export const WALL = 0.3;
export interface Place extends Turned { id: string; kind: Kind; name: string }
/** Beside a road: `road` an avenue (its number), or a street when `street`; `side` 1 the +z (of an avenue) or +x (of a street) side; `v` along it. */
const by = (id: string, kind: Kind, name: string, road: number, v: number, side: 1 | -1, street = false, back = 1.2): Place => {
  if (street) return { id, kind, name, turn: side > 0 ? 1 : 3, dx: STREETS[road] + side * (ROAD_HALF + PAVEMENT.street + back), dz: v };
  return { id, kind, name, turn: side > 0 ? 0 : 2, dx: v, dz: AVENUES[road] + side * (ROAD_HALF + (side > 0 ? PAVEMENT.near : PAVEMENT.far) + back) };
};
const PUMPS = 13;   // how far back a petrol station's shop stands, behind its pumps
export const PLACES: Place[] = [
  // along the avenue by the garden
  by('market1', 'market', 'Korzinka', 2, 84, -1), by('bank1', 'bank', 'Kapitalbank', 2, -66, -1), by('hotel1', 'hotel', 'Hotel Uzbekistan', 2, 78, 1), by('gym1', 'gym', 'Iron Gym', 2, -62, 1),
  // Chilonzor
  by('burger1', 'burger', 'McDonald’s', 2, -322, -1), by('pharm1', 'pharmacy', 'Oxymed', 2, -288, -1), by('coffee1', 'coffee', 'Starbucks', 2, -386, 1),
  // Yunusobod
  by('books1', 'books', 'Asaxiy Books', 1, 292, 1), by('fuel1', 'fuel', 'UNG Petro', 1, 262, -1, false, PUMPS), by('chicken1', 'chicken', 'KFC', 1, 320, -1), by('bank2', 'bank', 'Ipak Yo‘li Bank', 1, 340, 1),
  // Sergeli
  by('market2', 'market', 'Korzinka', 3, -62, 1), by('pharm2', 'pharmacy', 'Oxymed', 3, -18, 1), by('gym2', 'gym', 'Iron Gym', 3, 8, -1), by('burger2', 'burger', 'McDonald’s', 3, 44, 1),
  // Mirzo Ulug‘bek and the sea
  by('hotel2', 'hotel', 'Hilton', 4, 500, -1), by('coffee2', 'coffee', 'Starbucks', 4, 404, -1), by('fuel2', 'fuel', 'UNG Petro', 4, 340, 1, false, PUMPS), by('books2', 'books', 'Asaxiy Books', 4, 376, -1), by('market3', 'market', 'Korzinka', 4, 508, 1),
  // Olmazor
  by('chicken2', 'chicken', 'KFC', 0, -372, 1, true), by('bank3', 'bank', 'Kapitalbank', 0, -418, -1, true), by('pharm3', 'pharmacy', 'Oxymed', 0, -384, -1, true), by('fuel3', 'fuel', 'UNG Petro', 0, -340, -1, true, PUMPS),
];
const shell = (p: Place): Box => { const f = FORMS[p.kind]; return { minX: -f.w / 2, maxX: f.w / 2, minZ: 0, maxZ: f.d }; };
/** What stands on each kind's floor, in its own metres: [x, z, width, depth]. */
type Item = [number, number, number, number];
export const FITTINGS: Record<Kind, Item[]> = {
  coffee: [[3.6, 2, 0.8, 0.8], [0.6, 2, 0.8, 0.8], [3.6, 4.2, 0.8, 0.8]], burger: [[-6, 2, 1.9, 0.8], [-3, 2, 1.9, 0.8], [0, 2, 1.9, 0.8], [-6, 4.4, 1.9, 0.8], [-3, 4.4, 1.9, 0.8]], chicken: [[-4.4, 2, 0.8, 1.6], [4.4, 2, 0.8, 1.6], [-4.4, 4.6, 0.8, 1.6], [4.4, 4.6, 0.8, 1.6]],
  market: [[-3, 5.6, 1, 8], [0, 5.6, 1, 8], [3, 5.6, 1, 8], [6, 5.6, 1, 8], [9, 5.6, 1, 8]], pharmacy: [[-2.4, 2.4, 1.6, 0.5]], bank: [[-5, 2.6, 2.4, 0.8], [5, 2.6, 2.4, 0.8]],
  gym: [[-7.8, 3, 0.9, 2], [-6, 3, 0.9, 2], [-4.2, 3, 0.9, 2], [-2.4, 3, 0.9, 2], [-7, 7.4, 1.4, 1.7], [-3.4, 7.4, 1.4, 1.7], [0.6, 5.2, 0.9, 1.9]], hotel: [[-6.4, 3.4, 2.4, 0.9], [-6.4, 5.4, 2.4, 0.9], [6.4, 3.4, 2.4, 0.9], [6.4, 5.4, 2.4, 0.9]],
  books: [[1.6, 2.4, 2.4, 0.5], [1.6, 4.1, 2.4, 0.5]], fuel: [],
};
/** The pumps' islands, before a petrol station's shop, in its own metres; and the posts of the roof over them. */
export const ISLANDS: Item[] = [[-4.4, -7.4, 0.9, 4.4], [4.4, -7.4, 0.9, 4.4]];
const box = ([x, z, w, d]: Item): Box => ({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
/** The ground each takes up, before the rest of the city is built round it. */
export const GROUNDS: Box[] = PLACES.map((p) => boxOut(p, p.kind === 'fuel' ? { minX: -11, maxX: 11, minZ: -PUMPS, maxZ: FORMS.fuel.d } : shell(p)));
BUILDINGS.push(...PLACES.map((p) => boxOut(p, shell(p))));
OBSTACLES.push(...PLACES.filter((p) => p.kind === 'fuel').flatMap((p) => ISLANDS.map((i) => boxOut(p, box(i)))));

/** Which business somebody at this spot is inside, or in the doorway of, or -1. */
export const placeAt = (x: number, z: number) => PLACES.findIndex((p) => { if (Math.abs(x - p.dx) > 27 || Math.abs(z - p.dz) > 27 || p.kind === 'fuel') return false; const f = FORMS[p.kind], q = into(p, { x, z }); return Math.abs(q.x) < f.w / 2 && q.z > -0.05 && q.z < f.d; });
ROOMS.push((x, z, r) => PLACES.some((p) => {
  if (Math.abs(x - p.dx) > 27 || Math.abs(z - p.dz) > 27 || p.kind === 'fuel') return false;
  const f = FORMS[p.kind], q = into(p, { x, z });
  if (Math.abs(q.x - f.at) <= f.door / 2 - r && q.z > -r - 0.05 && q.z < WALL + r + 0.05) return true;
  return Math.abs(q.x) < f.w / 2 - WALL - r && q.z > WALL + r && q.z < f.counter - (r ? 0.05 : 0) && !FITTINGS[p.kind].some((o) => Math.abs(q.x - o[0]) < o[2] / 2 + r && Math.abs(q.z - o[1]) < o[3] / 2 + r);
}));
/** Where the counter is served: somebody stands behind it there. */
export const tillOf = (p: Place) => outOf(p, { x: FORMS[p.kind].at, z: FORMS[p.kind].counter });
/** The petrol station whose pumps a car at this spot stands by, or -1. */
export const pumpAt = (x: number, z: number) => PLACES.findIndex((p) => { if (p.kind !== 'fuel') return false; const q = into(p, { x, z }); return Math.abs(q.x) < 9 && q.z > -11.5 && q.z < -3.2; });
/** Nothing is planted before a way in: within `more` metres of a door, or between a station and its road. */
export const inFront = (x: number, z: number) => PLACES.some((p) => { const q = into(p, { x, z }), f = FORMS[p.kind]; return p.kind === 'fuel' ? Math.abs(q.x) < 12 && q.z < 1 && q.z > -PUMPS - 9 : Math.abs(q.x - f.at) < f.door / 2 + 2 && q.z < 1 && q.z > -12; })
  || BRANCHES.some((b) => { const q = into(b, { x, z }), l = b.lobby; return (q.x > 2 && q.x < l.x1 + 2 && q.z < 0 && q.z > -28) || (l.door.side === 'east' && q.x > 0 && q.x < l.x1 + 9 && q.z > -28 && q.z < 6); });

/** Everything the map shows and leads to. `x`, `z`, `yaw`: where somebody who has come to it stands, and which way they look. */
export type Group = 'center' | 'food' | 'shop' | 'service' | 'car' | 'water';
export interface Sight { id: string; name: string; what: string; group: Group; x: number; z: number; yaw: number; of?: Kind }
const WHAT: Record<Kind, [string, Group]> = {
  coffee: ['Coffee', 'food'], burger: ['Burgers', 'food'], chicken: ['Fried chicken', 'food'], market: ['Supermarket', 'shop'], pharmacy: ['Pharmacy', 'shop'], bank: ['Bank', 'service'],
  gym: ['Gym', 'service'], hotel: ['Hotel', 'service'], books: ['Bookshop', 'shop'], fuel: ['Petrol station', 'car'],
};
const front = (p: Place) => { const f = FORMS[p.kind]; return { ...outOf(p, p.kind === 'fuel' ? { x: 0, z: -PUMPS + 0.6 } : { x: f.at, z: -1.7 }), yaw: Math.PI + (p.turn * Math.PI) / 2 }; };
const KINDS: Kind[] = ['coffee', 'burger', 'chicken'];
/** The closed fronts between the first three shops, which serve at the window: a bookshop and a pharmacy. */
export const WINDOWS: { kind: Kind; name: string; x: number; z: number }[] = [{ kind: 'books', name: 'Books', x: -3.7, z: CITY.shops - 0.4 }, { kind: 'pharmacy', name: 'Pharmacy', x: 16.1, z: CITY.shops - 0.4 }];
export const SIGHTS: Sight[] = [
  { id: 'main', name: 'Main center', what: 'Mock Exam Center', group: 'center', x: FRONT_DOOR.x, z: FRONT_DOOR.z - 2.4, yaw: Math.PI },
  ...BRANCHES.map((b): Sight => ({ id: `center:${b.name}`, name: b.name, what: 'Mock Exam Center', group: 'center', ...atDoor(b, 2.2) })),
  ...SHOPS.map((s, i): Sight => ({ id: s.name, name: s.name, what: WHAT[KINDS[i]][0], group: 'food', of: KINDS[i], x: SHOP_DOORS[i].x, z: CITY.shops + 1.7, yaw: 0 })),
  ...WINDOWS.map((w): Sight => ({ id: `window:${w.kind}`, name: w.name, what: WHAT[w.kind][0], group: WHAT[w.kind][1], of: w.kind, x: w.x, z: CITY.shops + 0.7, yaw: 0 })),
  { id: 'kiosk', name: 'Kiosk', what: 'Cigarettes, adults only', group: 'shop', x: KIOSK.maxX + 1.2, z: (KIOSK.minZ + KIOSK.maxZ) / 2, yaw: Math.PI / 2 },
  ...PLACES.map((p): Sight => ({ id: p.id, name: p.name, what: WHAT[p.kind][0], group: WHAT[p.kind][1], of: p.kind, ...front(p) })),
  { id: 'beach', name: 'City Beach', what: 'Sand, sunbeds and the sea', group: 'water', x: 566, z: 372, yaw: -Math.PI / 2 },
  { id: 'marina', name: 'Marina', what: 'Yachts and a speedboat to take out', group: 'water', x: PIERS[0].minX + 2, z: (PIERS[0].minZ + PIERS[0].maxZ) / 2, yaw: -Math.PI / 2 },
  { id: 'bridge', name: 'Sea Bridge', what: 'Walk or drive high over the water', group: 'water', x: (SPAN.x0 + SPAN.x1) / 2, z: SPAN.z + ROAD_HALF + 4, yaw: Math.PI },
  { id: 'lake', name: 'Chilonzor Lake', what: 'A motorboat to take out', group: 'water', x: LAKE.x, z: LAKE.z - LAKE.b - 5.5, yaw: Math.PI },
];
export const GROUP_NAMES: Record<Group, string> = { center: 'Exam centers', food: 'Food', shop: 'Shops', service: 'Services', car: 'Petrol', water: 'Water' };

/** The way from one spot to another along the roads: out to the nearest road, from junction to junction, and in from the last one. */
export function route(from: { x: number; z: number }, to: { x: number; z: number }): { x: number; z: number }[] {
  const near = (list: number[], v: number) => list.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
  const join = (p: { x: number; z: number }) => { const a = near(AVENUES, p.z), s = near(STREETS, p.x); return Math.abs(p.z - a) <= Math.abs(p.x - s) ? { x: p.x, z: a } : { x: s, z: p.z }; };
  const a = join(from), b = join(to), nodes = [a, b, ...AVENUES.flatMap((z) => STREETS.map((x) => ({ x, z })))], cost = nodes.map(() => Infinity), back = nodes.map(() => -1), done = new Set<number>();
  const linked = (p: { x: number; z: number }, q: { x: number; z: number }) => (p.x === q.x && STREETS.includes(p.x)) || (p.z === q.z && AVENUES.includes(p.z));
  cost[0] = 0;
  for (;;) {
    let n = -1; nodes.forEach((_, i) => { if (!done.has(i) && cost[i] < Infinity && (n < 0 || cost[i] < cost[n])) n = i; });
    if (n < 0 || n === 1) break;
    done.add(n);
    nodes.forEach((q, i) => { if (linked(nodes[n], q)) { const c = cost[n] + Math.hypot(q.x - nodes[n].x, q.z - nodes[n].z); if (c < cost[i]) { cost[i] = c; back[i] = n; } } });
  }
  if (Math.hypot(from.x - to.x, from.z - to.z) < 45 || cost[1] === Infinity) return [from, to];
  const way = [to]; for (let i = 1; i >= 0; i = back[i]) way.push(nodes[i]);
  return [...way, from].reverse();
}
export const lengthOf = (way: { x: number; z: number }[]) => way.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - way[i].x, p.z - way[i].z), 0);
