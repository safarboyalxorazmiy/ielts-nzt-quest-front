/** The city's businesses and services: where each stands, what it is, and how big. One list for the buildings (Businesses.tsx), for what
 *  can be done there (services.ts) and for the map (ui/BigMap.tsx). Plain numbers.
 *  Each is laid out in its own metres: its front wall along x, looking towards -z, with x = 0 at its middle and the inside at z > 0. */
import { atDoor, AVENUES, type Box, boxOut, BRANCHES, BUILDINGS, CITY, FRONT_DOOR, into, KIOSK, LAKE, OBSTACLES, outOf, PAVEMENT, PIERS, ROAD_HALF, ROOMS, SHOP_DOORS, SHOPS, SPAN, STREETS, type Turned } from './layout';

export type Kind = 'coffee' | 'burger' | 'chicken' | 'market' | 'pharmacy' | 'bank' | 'gym' | 'hotel' | 'books' | 'fuel';
/** Width, depth and height of each kind's building; how wide its door is and how far from the middle; how deep its floor goes before the
 *  counter; and how deep the room is, where the building goes on behind it. */
interface Form { w: number; d: number; h: number; door: number; at: number; counter: number; room?: number }
export const FORMS: Record<Kind, Form> = {
  coffee: { w: 19, d: 14, h: 5.4, door: 2, at: -4, counter: 9.6 }, burger: { w: 19.2, d: 41, h: 4.7, door: 2.4, at: 0, counter: 13, room: 26 }, chicken: { w: 19, d: 16, h: 6.2, door: 2.2, at: 0, counter: 10.6 },
  market: { w: 40, d: 27, h: 7.4, door: 3.4, at: -11, counter: 20.5 }, pharmacy: { w: 14, d: 11, h: 4.9, door: 1.8, at: 3, counter: 7 }, bank: { w: 25, d: 17, h: 9, door: 2.6, at: 0, counter: 11 },
  gym: { w: 31, d: 21, h: 7.6, door: 2.2, at: 9, counter: 16.5 }, hotel: { w: 40, d: 21, h: 6, door: 3, at: 0, counter: 13 }, books: { w: 19, d: 15, h: 7.6, door: 1.9, at: -4.4, counter: 10.4 },
  fuel: { w: 17, d: 8, h: 4.4, door: 0, at: 0, counter: 0 },
};
export const WALL = 0.3;
/** Shut for building work: the doors stay closed and nobody is inside. Take a kind out of here to open it again. */
export const CLOSED: Kind[] = ['market'];
export const isClosed = (p: { kind: Kind }) => CLOSED.includes(p.kind);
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
/** A real thing (props.tsx) and where it stands, in the building's own metres: `n` its file, `turn` radians (0 looks back into the room, PI at
 *  whoever comes in), `s` its size, `on` the width and depth of floor it takes up; without `on` it is out of everybody's way. */
export interface Thing { n: string; x: number; z: number; y?: number; turn?: number; s?: number; on?: [number, number] }
type Item = [number, number, number, number];
const F = FORMS, H = Math.PI, Q = H / 2, row = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
const seats = (x: number, z: number): Thing => ({ n: 'tables', x, z, on: [4.6, 2.5] });
/** Two easy chairs with a low table between them. */
const nook = (x: number, z: number): Thing[] => [{ n: 'coffee_table_round_01', x, z, s: 0.75, on: [1, 1] }, { n: 'mid_century_lounge_chair', x: x - 1.35, z, turn: Q, s: 0.92, on: [1.1, 1] }, { n: 'mid_century_lounge_chair', x: x + 1.35, z, turn: -Q, s: 0.92, on: [1.1, 1] }];
const plant = (x: number, z: number, s = 1.15): Thing => ({ n: 'potted_plant_01', x, z, s, on: [0.7, 0.7] });
export const THINGS: Record<Kind, Thing[]> = {
  coffee: [seats(5.2, 2.4), seats(5.2, 6.6), ...nook(-0.2, 4.6), plant(8.7, 0.9), plant(-8.7, 0.9), { n: 'wooden_display_shelves_01', x: -9, z: 5, turn: Q, on: [0.5, 1.2] },
    { n: 'cakes', x: 2.4, z: F.coffee.counter + 0.1, turn: H, on: [2, 1] }, { n: 'till', x: -2.6, z: F.coffee.counter + 0.35, y: 1.09 }, { n: 'espresso', x: -0.4, z: F.coffee.d - 0.8, y: 1.06, turn: H }, { n: 'espresso', x: 1.4, z: F.coffee.d - 0.8, y: 1.06, turn: H }, { n: 'fridge', x: 7.4, z: F.coffee.d - 0.8, turn: H }, { n: 'potted_plant_04', x: 5.6, z: F.coffee.counter + 0.32, y: 1.09 },
    ...row(3, (i): Thing => ({ n: 'modern_ceiling_lamp_01', x: -6 + i * 2.2, z: F.coffee.counter + 0.3, y: 2.9 }))],
  burger: [{ n: 'booths', x: -5.6, z: 3.8, turn: Q, on: [5.2, 6.4] }, { n: 'booths', x: 5.6, z: 3.8, turn: -Q, on: [5.2, 6.4] }, seats(-6.2, 9.4), seats(6.2, 9.4), { n: 'mcset', x: 0, z: F.burger.counter + 5.73, turn: H, s: 0.8 }, { n: 'tray', x: -6.9, z: 9.4, y: 0.79, s: 0.75 }, { n: 'tray', x: 6.9, z: 9.4, y: 0.79, s: 0.75, turn: 0.3 }],
  chicken: [seats(-6.4, 2.6), seats(6.4, 2.6), seats(-6.4, 6.4), seats(6.4, 6.4), plant(-9, 9.6), plant(9, 9.6), { n: 'till', x: -1.4, z: F.chicken.counter + 0.35, y: 1.09 }, { n: 'till', x: 1.6, z: F.chicken.counter + 0.35, y: 1.09 }, ...[-7.6, -6.6, 6.6, 7.6].map((x): Thing => ({ n: 'fridge', x, z: F.chicken.d - 0.8, turn: H })), { n: 'espresso', x: 4.6, z: F.chicken.d - 0.8, y: 1.06, turn: H }],
  market: [
    // the aisles: shelves back to back, six long
    ...[-5, -1, 3, 7, 11].flatMap((x) => row(5, (i) => 5.2 + i * 1.72).flatMap((z): Thing[] => [{ n: 'wallshelf', x: x + 0.24, z, turn: Q }, { n: 'wallshelf', x: x - 0.24, z, turn: -Q }])), ...[-5, -1, 3, 7, 11].map((x): Thing => ({ n: '', x, z: 8.64, on: [1, 8.7] })),
    ...row(11, (i): Thing => ({ n: 'showcase', x: 19.2, z: 3 + i * 1.36, turn: -Q, on: [0.8, 1.36] })), ...row(8, (i): Thing => ({ n: 'wallshelf', x: -19.4, z: 4 + i * 1.72, turn: Q, on: [0.5, 1.72] })), ...row(8, (i): Thing => ({ n: 'fridge', x: 15.6 - i * 0.84, z: F.market.d - 0.8, turn: H })),
    ...[-14.2, -7.8, -4.4, -1].map((x): Thing => ({ n: 'checkout', x, z: F.market.counter + 0.5, turn: H })), ...row(6, (i): Thing => ({ n: 'trolley', x: -16.6, z: 1.4 + i * 0.3, turn: 0 })), { n: '', x: -16.6, z: 2.1, on: [0.7, 2.6] }],
  pharmacy: [...row(7, (i): Thing => ({ n: 'wallshelf', x: -5.5 + i * 1.8, z: F.pharmacy.d - 0.55, turn: H })), { n: 'sofa_02', x: -5.9, z: 3.6, turn: Q, on: [0.9, 1.9] }, plant(-6.2, 1.2), { n: 'wooden_display_shelves_01', x: 6.5, z: 4, turn: -Q, on: [0.5, 1.2] }, { n: 'medicines', x: -2.6, z: F.pharmacy.counter + 0.35, y: 1.09, s: 0.6 }, { n: 'medicines', x: 0.4, z: F.pharmacy.counter + 0.35, y: 1.09, s: 0.6, turn: 1 }, { n: 'medicines', x: 6.45, z: 4.2, y: 1.56, s: 0.4 }, { n: 'till', x: 1.9, z: F.pharmacy.counter + 0.35, y: 1.09 }],
  bank: [...[-3.6, -2.7, 2.7, 3.6].map((x): Thing => ({ n: 'atm', x, z: -0.36, turn: H })), ...[9.4, 8.5, 7.6].map((x): Thing => ({ n: 'atm', x, z: 0.75, on: [0.7, 0.7] })), { n: 'sofa_03', x: -7.6, z: 3.2, on: [2.8, 1] }, { n: 'sofa_03', x: -7.6, z: 7.2, turn: H, on: [2.8, 1] }, { n: 'coffee_table_round_01', x: -7.6, z: 5.2, on: [1.3, 1.3] }, ...nook(7.4, 6), ...nook(3.2, 3), plant(-11.6, 1.2, 1.4), plant(11.6, 9.8, 1.4), plant(-11.6, 9.8, 1.4), ...[-6, 3.4, 7].map((x): Thing => ({ n: 'till', x, z: F.bank.counter + 0.35, y: 1.09 }))],
  gym: [...row(6, (i): Thing => ({ n: 'treadmill', x: -13.6 + i * 1.7, z: 2.8, on: [1.05, 2] })), ...row(4, (i): Thing => ({ n: 'trainer', x: -13 + i * 3.2, z: 14.2, turn: H, on: [2, 1.1] })), ...row(4, (i): Thing => ({ n: 'bench', x: -13 + i * 2.6, z: 9, on: [1, 1.7] })), { n: 'dumbbells', x: 0.6, z: 9.4, turn: H, on: [2, 1.4] }, { n: 'dumbbells', x: 3.6, z: 9.4, turn: H, on: [2, 1.4] }, { n: 'bench', x: 7, z: 9.2, on: [1, 1.7] }, { n: 'trainer', x: 3, z: 14.2, turn: H, on: [2, 1.1] }, { n: 'treadmill', x: -3.4, z: 2.8, on: [1.05, 2] }, { n: 'treadmill', x: -1.7, z: 2.8, on: [1.05, 2] }, { n: 'fridge', x: 14.6, z: 6, turn: -Q, on: [0.9, 0.9] }, { n: 'sofa_02', x: 14.6, z: 9, turn: -Q, on: [0.9, 1.9] }, plant(14.6, 11.4)],
  hotel: [...[-1, 1].flatMap((m): Thing[] => [{ n: 'sofa_03', x: m * 11, z: 3.4, on: [2.8, 1] }, { n: 'sofa_03', x: m * 11, z: 7.6, turn: H, on: [2.8, 1] }, { n: 'coffee_table_round_01', x: m * 11, z: 5.5, on: [1.3, 1.3] }, ...nook(m * 16, 9.6), ...nook(m * 5, 5.5), plant(m * 3, 1, 1.5), plant(m * 19, 1.2, 1.5), plant(m * 7, 12, 1.5), ...row(3, (i): Thing => ({ n: 'modern_ceiling_lamp_01', x: m * (1.6 + i * 2.4), z: F.hotel.counter + 0.3, y: 3.3, s: 1.2 }))]), { n: 'magazines', x: 11, z: 5.5, y: 0.5, s: 0.5 }, { n: 'bookcase', x: -19.4, z: 6, turn: Q, on: [0.5, 2.3] }, { n: 'bookcase', x: 19.4, z: 6, turn: -Q, on: [0.5, 2.3] }],
  books: [...row(5, (i): Thing => ({ n: 'bookwall', x: -7.4 + i * 3.7, z: F.books.d - 0.75, turn: H })), ...[3, 5.5].map((z): Thing => ({ n: 'bookcase', x: -9, z, turn: Q, on: [0.5, 2.4] })), ...[2.4, 4.9, 7.4].map((z): Thing => ({ n: 'bookcase', x: 9, z, turn: -Q, on: [0.5, 2.4] })), ...[4.4, 7.4].flatMap((z): Thing[] => [{ n: 'bookcase', x: 2.4, z, on: [2.4, 0.9] }, { n: 'bookcase', x: 2.4, z: z + 0.42, turn: 0 }, { n: 'bookcase', x: 2.4, z: z - 0.02, turn: H }]), ...nook(5.4, 1.5), { n: 'magazines', x: 5.4, z: 1.5, y: 0.38, s: 0.45 }, { n: 'magazines', x: -1, z: F.books.counter + 0.35, y: 1.09, s: 0.8, turn: H }, { n: 'till', x: -3, z: F.books.counter + 0.35, y: 1.09 }],
  fuel: [{ n: 'pumps', x: -4.4, z: -7.4 }, { n: 'pumps', x: 4.4, z: -7.4 }],
};
/** What stands in the way on each kind's floor: [x, z, width, depth]. */
export const FITTINGS = Object.fromEntries(Object.entries(THINGS).map(([k, list]) => [k, list.flatMap((t): Item[] => (t.on ? [[t.x, t.z, ...t.on]] : []))])) as Record<Kind, Item[]>;
/** The pumps' islands, before a petrol station's shop, in its own metres; and the posts of the roof over them. */
export const ISLANDS: Item[] = [[-4.4, -7.4, 1.1, 5.2], [4.4, -7.4, 1.1, 5.2]];
const box = ([x, z, w, d]: Item): Box => ({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
/** The ground each takes up, before the rest of the city is built round it. */
export const GROUNDS: Box[] = PLACES.map((p) => boxOut(p, p.kind === 'fuel' ? { minX: -12, maxX: 12, minZ: -PUMPS, maxZ: FORMS.fuel.d } : shell(p)));
BUILDINGS.push(...PLACES.map((p) => boxOut(p, shell(p))));
OBSTACLES.push(...PLACES.filter((p) => p.kind === 'fuel').flatMap((p) => ISLANDS.map((i) => boxOut(p, box(i)))));

/** Which business somebody at this spot is inside, or in the doorway of, or -1. */
export const placeAt = (x: number, z: number) => PLACES.findIndex((p) => { if (Math.abs(x - p.dx) > 46 || Math.abs(z - p.dz) > 46 || p.kind === 'fuel') return false; const f = FORMS[p.kind], q = into(p, { x, z }); return Math.abs(q.x) < f.w / 2 && q.z > -0.05 && q.z < f.d; });
ROOMS.push((x, z, r) => PLACES.some((p) => {
  if (Math.abs(x - p.dx) > 46 || Math.abs(z - p.dz) > 46 || p.kind === 'fuel' || isClosed(p)) return false;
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
  ...PLACES.map((p): Sight => ({ id: p.id, name: p.name, what: isClosed(p) ? 'Closed, under construction' : WHAT[p.kind][0], group: WHAT[p.kind][1], of: p.kind, ...front(p) })),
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
