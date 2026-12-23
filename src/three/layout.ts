/** Where everything stands, in metres. Pure numbers: the renderer, the walking and the tests all read this file.
 *  x runs across the room, z along it (the door is at +z), y is up. */
export const ROOM = { halfWidth: 4.2, front: 6.4, back: -11, height: 3.4 };

/** The big window in the far wall (x across, y up), looking out on a winter street. */
export const WINDOW = { x0: -3.6, x1: 2.2, y0: 0.45, y1: 2.85 };
export const EYE = 1.65;
export const PLAYER_RADIUS = 0.22;
export const SPAWN = { x: 0, z: 5.8, yaw: 0 };   // facing -z, down the aisle

const SPACING = 1.32;
const FIRST_Z = 3.6;
const DESK_X = ROOM.halfWidth - 0.38;   // the desk's middle; the partition's back is then just off the wall

export interface Station { seat: number; x: number; z: number; rot: number; side: -1 | 1 }

/** 01–08 down the left wall from the door, 09–15 down the right. Each station faces its wall. */
export const STATIONS: Station[] = Array.from({ length: 15 }, (_, i) => {
  const side = i < 8 ? -1 : 1;
  const row = i < 8 ? i : i - 8;
  return { seat: i + 1, x: side * DESK_X, z: FIRST_Z - row * SPACING, rot: side === -1 ? Math.PI / 2 : -Math.PI / 2, side };
});

/** A point given in a station's own frame (the sitter is at +z facing -z) as a room point. */
export function toWorld(s: Station, x: number, y: number, z: number): [number, number, number] {
  const c = Math.cos(s.rot), n = Math.sin(s.rot);
  return [s.x + x * c + z * n, y, s.z - x * n + z * c];
}

export const seatedEye = (s: Station) => toWorld(s, 0, 1.24, 0.6);
export const seatedLook = (s: Station) => toWorld(s, 0, 1.02, 0.18);
export const standPoint = (s: Station) => toWorld(s, 0.3, EYE, 1.32);
export const chairAt = (s: Station) => toWorld(s, 0, 0, 0.62);

export interface Box { minX: number; maxX: number; minZ: number; maxZ: number }

function footprint(s: Station): Box {
  const a = toWorld(s, -0.66, 0, -0.38), b = toWorld(s, 0.66, 0, 0.9);
  return { minX: Math.min(a[0], b[0]), maxX: Math.max(a[0], b[0]), minZ: Math.min(a[2], b[2]), maxZ: Math.max(a[2], b[2]) };
}

/** The door in the near wall opens onto a corridor (the hall, with a bench to wait on); at its end a second door opens
 *  into the speaking room: an examiner at a desk, with a seat across from it. A space is walled off until its door has
 *  been opened, and a door stays open once it is. `z` is the near face of the wall the door sits in (walls are 0.3 thick). */
export interface Door { x: number; z: number; width: number; height: number; open: boolean }
export const WALL = 0.3;
/** The hall runs sideways behind the exam room's near wall: in through the door, then one way 11 m along to the speaking room, the other way to the café behind the end wall. */
export const HALL = { x0: -3.2, x1: 12.0, z0: ROOM.front + WALL, z1: ROOM.front + WALL + 2.1, height: 2.8 };
export const SPEAK = { x0: 7.8, x1: 13.2, z0: HALL.z1 + WALL, z1: HALL.z1 + WALL + 5.4, height: 3.0 };
export const DOORS: Door[] = ((globalThis as unknown as { __nztDoors?: Door[] }).__nztDoors ??= [
  { x: 0, z: ROOM.front, width: 1.1, height: 2.2, open: false },   // main room → hall
  { x: 10.5, z: HALL.z1, width: 1.0, height: 2.15, open: false },  // hall → speaking room, at the hall's far end
  { x: 1.6, z: HALL.z1, width: 1.2, height: 2.25, open: true },    // hall → restroom lobby: the only restroom door in the hall. Never locked: it swings open for whoever comes near
  { x: 0.35, z: HALL.z1 + WALL + 2.8, width: 1.0, height: 2.25, open: true },   // lobby → men's
  { x: 2.85, z: HALL.z1 + WALL + 2.8, width: 1.0, height: 2.25, open: true },   // lobby → women's
]);
/** The restrooms: one door in the hall's far wall opens into a lobby, and inside it two doors lead on to the men's (left)
 *  and the women's (right). The two rooms mirror each other: `side` is the wall (-1 left, 1 right) the washbasins are on, the
 *  one furthest from the room's door. Each has four full-height cubicles along its back wall. */
export const LOBBY = { x0: -0.9, x1: 4.1, z0: HALL.z1 + WALL, z1: DOORS[3].z, height: 2.8, door: 2 };
export const REST = { z0: LOBBY.z1 + WALL, z1: LOBBY.z1 + WALL + 6, height: 3 };
export interface Restroom { name: 'Men' | 'Women'; x0: number; x1: number; door: number; side: -1 | 1 }
export const RESTROOMS: Restroom[] = [
  { name: 'Men', x0: -4.3, x1: 1.45, door: 3, side: -1 },
  { name: 'Women', x0: 1.75, x1: 7.5, door: 4, side: 1 },
];
export const STALLS_EACH = 4;
const STALL_W = (RESTROOMS[0].x1 - RESTROOMS[0].x0) / STALLS_EACH, STALL_D = 1.8;
/** Counted from the room's door outwards: 0–3 are the men's, 4–7 the women's. */
export const STALLS = RESTROOMS.flatMap((r, room) => Array.from({ length: STALLS_EACH }, (_, i) => ({
  room, x: (r.side === -1 ? r.x1 : r.x0) + r.side * STALL_W * (i + 0.5), front: REST.z1 - STALL_D, width: STALL_W,
})));
export const STALL_BLOCKS: Box[] = RESTROOMS.map((r) => ({ minX: r.x0, maxX: r.x1, minZ: REST.z1 - STALL_D, maxZ: REST.z1 }));
/** A box standing `depth` out from a room's wall: the basins' wall, or (`far` false) the wall by the door. */
const against = (r: Restroom, basinWall: boolean, depth: number, minZ: number, maxZ: number): Box => {
  const left = basinWall === (r.side === -1);
  return { minX: left ? r.x0 : r.x1 - depth, maxX: left ? r.x0 + depth : r.x1, minZ, maxZ };
};
export const COUNTER_DEPTH = 0.6;
export const COUNTERS: Box[] = RESTROOMS.map((r) => against(r, true, COUNTER_DEPTH, REST.z0 + 0.55, REST.z0 + 3.75));
export const BASINS = RESTROOMS.flatMap((r, room) => [0, 1, 2, 3].map((i) => ({
  room, side: r.side, x: r.side === -1 ? r.x0 + 0.3 : r.x1 - 0.3, z: COUNTERS[room].minZ + 0.4 + i * 0.8,
})));
/** On the wall by the door: three urinals with dividers in the men's, a long upholstered bench in the women's. */
export const URINALS = [1.75, 2.6, 3.45].map((z) => ({ x: RESTROOMS[0].x1, z: REST.z0 + z }));
export const URINAL_BLOCK: Box = against(RESTROOMS[0], false, 0.45, REST.z0 + 1.3, REST.z0 + 3.9);
export const POWDER_BENCH: Box = against(RESTROOMS[1], false, 0.5, REST.z0 + 1.6, REST.z0 + 3.6);
/** The lobby's bench on its left-hand wall and the planter opposite. */
export const LOBBY_BENCH: Box = { minX: LOBBY.x0, maxX: LOBBY.x0 + 0.5, minZ: LOBBY.z0 + 0.5, maxZ: LOBBY.z0 + 2.2 };
export const LOBBY_PLANTER: Box = { minX: LOBBY.x1 - 0.42, maxX: LOBBY.x1, minZ: LOBBY.z0 + 0.6, maxZ: LOBBY.z0 + 2.1 };
/** Tower units (towels, bin) and a plant on each room's near wall, away from the door. */
export const TOWERS: Box[] = RESTROOMS.map((r) => { const x = (r.x0 + r.x1) / 2 + r.side * 0.75; return { minX: x - 0.62, maxX: x + 0.62, minZ: REST.z0, maxZ: REST.z0 + 0.26 }; });
/** Two pairs of armchairs to wait in, against the hall's far wall. */
export const BENCHES: Box[] = [3.2, 6.8].map((x) => ({ minX: x, maxX: x + 1.7, minZ: HALL.z1 - 0.85, maxZ: HALL.z1 }));
/** The water cooler at the hall's end. */
export const COOLER: Box = { minX: HALL.x1 - 0.42, maxX: HALL.x1, minZ: HALL.z0 + 0.1, maxZ: HALL.z0 + 0.5 };
/** The café: a room of its own past the hall's near end, through an open archway in the end wall, so that food is kept well away from
 *  the restrooms. `ARCH.z` is the archway's middle. */
export const CAFE = { x0: HALL.x0 - WALL - 5.2, x1: HALL.x0 - WALL, z0: HALL.z0, z1: HALL.z0 + 4.6, height: 2.8 };
export const ARCH = { z: HALL.z0 + 1.05, width: 1.4, height: 2.3 };
/** The snack machine on the café's end wall, straight ahead through the archway; and its shelves from the top. */
export const VENDING: Box = { minX: CAFE.x0 + 0.01, maxX: CAFE.x0 + 0.62, minZ: ARCH.z - 0.47, maxZ: ARCH.z + 0.47 };
export const SHELVES = [1.44, 1.16, 0.88, 0.6];
/** The coffee bar, against the café's inner wall. */
export const COFFEE_BAR: Box = { minX: (CAFE.x0 + CAFE.x1) / 2 - 0.55, maxX: (CAFE.x0 + CAFE.x1) / 2 + 0.55, minZ: CAFE.z1 - 0.5, maxZ: CAFE.z1 - 0.005 };
/** High tables, each with a stool on either side (along x). */
export const TABLES = [CAFE.x0 + 1.15, CAFE.x1 - 1.15].map((x) => ({ x, z: CAFE.z0 + 2.75 }));
/** The garden: snow from the café's glass door, along the exam room's left side and round to the street in front of the big window.
 *  `GROUND` is the height of the snow. The two shells are the building as seen, and bumped into, from outside. */
export const GROUND = -0.03;
export const GARDEN = { x0: -14.5, x1: 14, z0: -23.6, z1: CAFE.z0 - WALL };
export const EXIT: Door = { x: -5.3, z: CAFE.z0 - WALL, width: 1.4, height: 2.25, open: true };
/** The café's window beside it: a doorway to the wall's cutting, with `sill` filled in again underneath. */
export const CAFE_WINDOW = { x: -7.6, z: EXIT.z, width: 1.6, height: 2.25, open: false, sill: 0.95 };
export const EXAM_SHELL = { minX: -ROOM.halfWidth - 0.32, maxX: ROOM.halfWidth + 0.32, minZ: ROOM.back - 0.36, maxZ: ROOM.front, height: 3.6 };
/** The entrance lobby: off the hall's near wall through `PORTAL`, beside the exam room, with glass doors to the street. Stairs run up
 *  its left side and two lifts stand on its right, to the lounge above (`UP` metres higher) and the terrace on the exam room's roof. */
export const UP = 3.6;
export const ENTRANCE = { x0: 5.0, x1: 11.6, z0: -1.4, z1: HALL.z0 - WALL };
export const PORTAL: Door = { x: 7.7, z: ENTRANCE.z1, width: 1.9, height: 2.4, open: true };
export const FRONT_DOOR: Door = { x: 7.7, z: ENTRANCE.z0 - WALL, width: 1.8, height: 2.3, open: true };
export const ENTRY_SHELL = { minX: EXAM_SHELL.maxX, maxX: ENTRANCE.x1 + 0.3, minZ: ENTRANCE.z0 - WALL - 0.04, maxZ: ENTRANCE.z1, height: UP + 3.1 };
export const STAIRS = { x0: ENTRANCE.x0, x1: 6.35, z0: 0, z1: 5 };
export const SHAFT: Box = { minX: 9.9, maxX: ENTRANCE.x1, minZ: 0.8, maxZ: 4.6 };
/** The lifts, moving: `pos` 0 downstairs to 1 upstairs, `door` 0 shut to 1 open. lifts.ts runs them. */
export const LIFTS = [1.75, 3.65].map((z, i) => ({ z, pos: i, target: i, door: 0, hold: 0, shut: false }));
/** The buttons on the panel inside each lift: across and up from the panel's middle, which is on the cabin's side wall. */
export const LIFT_PANEL = { x: (SHAFT.minX + SHAFT.maxX) / 2 + 0.05, y: 1.42, off: -0.7 };
export const LIFT_BUTTONS = [{ id: '1', x: 0, y: 0.06 }, { id: '0', x: 0, y: -0.03 }, { id: 'open', x: -0.045, y: -0.125 }, { id: 'close', x: 0.045, y: -0.125 }, { id: 'bell', x: 0, y: -0.215 }] as const;
export type LiftButton = (typeof LIFT_BUTTONS)[number]['id'];
export const TERRACE = { x0: EXAM_SHELL.minX + 0.3, x1: EXAM_SHELL.maxX - 0.02, z0: EXAM_SHELL.minZ + 0.3, z1: EXAM_SHELL.maxZ - 0.2 };
/** In the lounge's left wall, at the head of the stairs (so its `z` is its middle, unlike the others). */
export const TERRACE_DOOR = { x: ENTRANCE.x0, z: 5.68, width: 1.1, height: 2.25 };
export const SOFAS = [{ x: 7, z: -0.1, turn: Math.PI / 2 }, { x: 8.8, z: -0.1, turn: -Math.PI / 2 }];
/** Boxes of fireworks to light: one in the garden, one on the roof. */
export const FIREWORKS = [{ x: -11.4, z: -7, y: GROUND }, { x: 3.4, z: EXAM_SHELL.minZ + 4, y: UP }];
/** By the front door, out on the street. */
export const ASHTRAY = { x: 9.9, z: ENTRY_SHELL.minZ - 0.5 };
export const CAT_HOUSE = { x: -7.6, z: 5.75, turn: Math.PI - 0.25 };
export const CAFE_SHELL = { minX: CAFE.x0 - 0.16, maxX: CAFE.x1, minZ: EXIT.z - 0.04, maxZ: CAFE.z1 + 0.2, height: 3.3 };
/** The city over the fence, after Tashkent City: out through the garden's gate to a pavement, a four-lane road with a crossing, and
 *  a row of shops on the far side. The road lies a kerb's height below the pavements. */
export const GATE = { x: FRONT_DOOR.x, width: 3 };
export const CITY = { kerb: GARDEN.z0 - 5.8, farKerb: GARDEN.z0 - 18.6, shops: GARDEN.z0 - 24.4, road: GROUND - 0.12 };
/** The whole city: avenues along x (the one outside the gate is the middle one) and streets along z, all as wide as each other, so many
 *  metres apart. `WORLD`: how far out it is built up; beyond that there is open country without end (Beyond.tsx). */
export const WORLD = 640;
export const ROAD_HALF = (CITY.kerb - CITY.farKerb) / 2, AVENUE = (CITY.kerb + CITY.farKerb) / 2;
export const AVENUES = [-2, -1, 0, 1, 2].map((i) => AVENUE + i * 260), STREETS = [-450, -190, 190, 450];
/** How wide the pavements are: on an avenue's near (+z) and far (-z) sides, and on both sides of a street. */
export const PAVEMENT = { near: 5.8, far: CITY.farKerb - CITY.shops + 1, street: 5 };
export const roadAt = (x: number, z: number) => AVENUES.some((a) => Math.abs(z - a) < ROAD_HALF) || STREETS.some((s) => Math.abs(x - s) < ROAD_HALF);
/** The other mock exam centers. The rooms behind their doors (exam room, hall, café, restrooms, speaking room) are laid out as in the one by the
 *  garden, but each stands in a building of its own, turned its own way (`turn`: quarter turns, 0 looks towards -z), with a lobby of its own
 *  size and door. `dx`, `dz`: where the rooms' own zero lies. Everything about a center but that is in the rooms' own metres. */
export interface CenterLobby { x1: number; z0: number; high: number; door: { side: 'front' | 'east'; at: number; width: number; height: number }; solid: Box[] }
export type CenterStyle = 'tower' | 'academy' | 'campus' | 'madrasa' | 'modern';
export interface Turned { turn: 0 | 1 | 2 | 3; dx: number; dz: number }
export interface Branch extends Turned { name: string; style: CenterStyle; lobby: CenterLobby }
const COS = [1, 0, -1, 0], SIN = [0, 1, 0, -1];
/** From a turned building's own metres to the city's, and back. */
export const outOf = (b: Turned, p: { x: number; z: number }) => ({ x: p.x * COS[b.turn] + p.z * SIN[b.turn] + b.dx, z: -p.x * SIN[b.turn] + p.z * COS[b.turn] + b.dz });
export const into = (b: Turned, p: { x: number; z: number }) => { const u = p.x - b.dx, v = p.z - b.dz; return { x: u * COS[b.turn] - v * SIN[b.turn], z: u * SIN[b.turn] + v * COS[b.turn] }; };
export const boxOut = (b: Turned, q: Box): Box => { const m = outOf(b, { x: q.minX, z: q.minZ }), n = outOf(b, { x: q.maxX, z: q.maxZ }); return { minX: Math.min(m.x, n.x), maxX: Math.max(m.x, n.x), minZ: Math.min(m.z, n.z), maxZ: Math.max(m.z, n.z) }; };
/** How far from the middle of its road a center's zero is, so that its front is just clear of the pavement. */
const setBack = (pavement: number) => ROAD_HALF + pavement + 1.5 - EXAM_SHELL.minZ;
const post = (x: number, z: number, r: number): Box => ({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
export const RECEPTION = { w: 2.6, d: 0.8 };
const reception = (x: number, z: number): Box => ({ minX: x - RECEPTION.w / 2, maxX: x + RECEPTION.w / 2, minZ: z - RECEPTION.d / 2, maxZ: z + RECEPTION.d / 2 });
export const BRANCHES: Branch[] = [
  { name: 'Chilonzor', style: 'tower', turn: 0, dx: -328, dz: AVENUES[2] + setBack(PAVEMENT.near), lobby: { x1: 17, z0: -10.4, high: 5.6, door: { side: 'front', at: 11, width: 2.6, height: 2.6 }, solid: [reception(13.6, 2.6), post(7.4, -4, 0.35), post(14.6, -4, 0.35)] } },
  { name: 'Yunusobod', style: 'academy', turn: 1, dx: STREETS[2] + setBack(PAVEMENT.street), dz: AVENUES[1] + ROAD_HALF + PAVEMENT.near + 17, lobby: { x1: 13.4, z0: -5.6, high: 5, door: { side: 'front', at: 9.2, width: 2, height: 2.5 }, solid: [reception(11.4, 3)] } },
  { name: 'Sergeli', style: 'campus', turn: 2, dx: -62, dz: AVENUES[3] - setBack(PAVEMENT.far), lobby: { x1: 11.6, z0: -3, high: 3.3, door: { side: 'east', at: 1.4, width: 2, height: 2.4 }, solid: [reception(6.9, -1.7)] } },
  { name: 'Mirzo Ulug‘bek', style: 'madrasa', turn: 3, dx: STREETS[3] - setBack(PAVEMENT.street), dz: AVENUES[4] + ROAD_HALF + PAVEMENT.near + 12, lobby: { x1: 15.4, z0: -9.2, high: 6.4, door: { side: 'front', at: 10.2, width: 2.2, height: 2.7 }, solid: [reception(13.2, 2.4), post(10.2, -3, 0.95)] } },
  { name: 'Olmazor', style: 'modern', turn: 1, dx: STREETS[0] + setBack(PAVEMENT.street), dz: -418, lobby: { x1: 14.6, z0: -7.6, high: 4.4, door: { side: 'front', at: 6.8, width: 2.2, height: 2.5 }, solid: [reception(12, -3)] } },
];
/** A center's lobby as walls, as seen from outside; and where somebody stands before its door, and which way they look at it. */
export const lobbyShell = (l: CenterLobby): Box => ({ minX: EXAM_SHELL.maxX, maxX: l.x1 + 0.3, minZ: l.z0 - WALL - 0.04, maxZ: ENTRANCE.z1 });
export const atDoor = (b: Branch, out = 2) => { const l = b.lobby, d = l.door; return { ...outOf(b, d.side === 'front' ? { x: d.at, z: l.z0 - WALL - out } : { x: l.x1 + WALL + out, z: d.at }), yaw: (d.side === 'front' ? Math.PI : Math.PI / 2) + (b.turn * Math.PI) / 2 }; };

/** The sea lies along the whole of the city's east side. Its shore winds, and comes round again every `CELL` metres, as all the open country does. */
export const CELL = 2040, SEA = -0.62, SAND = 556;
export const shoreX = (z: number) => 600 + 9 * Math.sin((z * 14 * Math.PI) / CELL) + 4 * Math.sin((z * 38 * Math.PI) / CELL);
/** The lake in the park by Chilonzor. */
export const LAKE = { x: -330, z: 112, a: 96, b: 66 };
const inLake = (x: number, z: number, more = 0) => ((x - LAKE.x) / (LAKE.a + more)) ** 2 + ((z - LAKE.z) / (LAKE.b + more)) ** 2 < 1;
export const PARK: Box = { minX: LAKE.x - LAKE.a - 10, maxX: LAKE.x + LAKE.a + 10, minZ: LAKE.z - LAKE.b - 10, maxZ: LAKE.z + LAKE.b + 10 };
/** The piers: the marina's, with a head across its end, and the lake's; and the footbridge over the lake's east end. */
export const PIERS: Box[] = [{ minX: 588, maxX: 664, minZ: 568, maxZ: 571.4 }, { minX: 660.6, maxX: 664, minZ: 548, maxZ: 592 }, { minX: LAKE.x - 1.3, maxX: LAKE.x + 1.3, minZ: LAKE.z - LAKE.b - 4, maxZ: LAKE.z - LAKE.b + 17 },
  { minX: LAKE.x + 60.4, maxX: LAKE.x + 63.6, minZ: LAKE.z - 57, maxZ: LAKE.z + 57 }];
const onPier = (x: number, z: number, r = 0) => PIERS.some((p) => x > p.minX + r && x < p.maxX - r && z > p.minZ + r && z < p.maxZ - r);
/** The bridge that takes the garden's avenue over the sea: from `x0` to `x1`, `high` metres up in the middle, between its two pylons. */
export const SPAN = { z: AVENUES[2], x0: 680, x1: 980, high: 10, pylons: [770, 890] };
/** How much higher than elsewhere the way is there: on that bridge, and on the footbridge. */
export function rise(x: number, z: number): number {
  if (x > SPAN.x0) { if (x > SPAN.x1 || z < SPAN.z - ROAD_HALF - PAVEMENT.far - 1 || z > SPAN.z + ROAD_HALF + PAVEMENT.near + 1) return 0; return SPAN.high * Math.sin((Math.PI * (x - SPAN.x0)) / (SPAN.x1 - SPAN.x0)) ** 2; }
  const f = PIERS[3]; if (x < f.minX - 0.4 || x > f.maxX + 0.4 || z < f.minZ || z > f.maxZ) return 0;
  return 3.8 * (1 - ((2 * (z - f.minZ)) / (f.maxZ - f.minZ) - 1) ** 2);
}
/** Room for a boat to go through under a bridge. */
const beneath = (x: number, z: number) => rise(x, z) > (x > SPAN.x0 ? 8.2 : 3);
/** An avenue carries on over the sea on a causeway. */
export const onDeck = (z: number, r = 0) => AVENUES.some((a) => z > a - ROAD_HALF - PAVEMENT.far + 0.35 + r && z < a + ROAD_HALF + PAVEMENT.near - 0.35 - r);
/** Water too deep to stand in. `boat`: deep enough to float in, that much clear of everything. */
export const deep = (x: number, z: number) => !onPier(x, z) && ((x > shoreX(z) + 1.5 && !onDeck(z)) || inLake(x, z, -1.2));
export const afloat = (x: number, z: number, clear: number) => beneath(x, z) || (((x > shoreX(z) + 5 + clear && !onDeck(z, -clear - 0.6)) || inLake(x, z, -3 - clear)) && !onPier(x, z, -clear) && !(Math.abs(z - SPAN.z) < 24 && SPAN.pylons.some((p) => Math.abs(x - p) < 3.5 + clear)));
/** How high the open ground is: level, but for the beach, which runs down into the water, and the lake's bank. */
export function landY(x: number, z: number): number {
  if (onPier(x, z)) return GROUND + 0.05 + rise(x, z);
  if (x > SAND) { if (onDeck(z)) return (roadAt(x, z) ? CITY.road : GROUND) + rise(x, z); const k = Math.max(0, Math.min(1, (x - shoreX(z) + 26) / 30)); return GROUND - 0.03 - 0.74 * k * k; }
  if (inLake(x, z, 6)) return GROUND - 0.7 * Math.min(1, Math.max(0, 1 - (Math.hypot((x - LAKE.x) / LAKE.a, (z - LAKE.z) / LAKE.b) - 1) * 13));
  return roadAt(x, z) ? CITY.road : GROUND;
}
/** What else stands about, out in the open country: Beyond.tsx's houses, which come round again with it. */
export const WILD: ((x: number, z: number, r: number) => boolean)[] = [];
export const CENTER = 'Mock Exam Center';
export const CROSSING = { x: GATE.x, width: 4 };
/** The middle of each lane, and which way it drives (on the right). */
export const LANES = [0, 1, 2, 3].map((i) => ({ z: CITY.kerb - 1.6 - i * 3.2, dir: i < 2 ? 1 : -1 }));
export interface Shop { name: 'Starbucks' | 'McDonald’s' | 'KFC'; x0: number; x1: number }
export const SHOPS: Shop[] = [{ name: 'Starbucks', x0: -19, x1: -5 }, { name: 'McDonald’s', x0: 0.5, x1: 14.9 }, { name: 'KFC', x0: 20.4, x1: 33 }];
export const SHOP_DEPTH = 7, SHOP_WALL = 0.3;
export const SHOP_DOORS: Door[] = SHOPS.map((s) => ({ x: (s.x0 + s.x1) / 2, z: CITY.shops - SHOP_WALL, width: 2.2, height: 2.5, open: true }));
/** The counter runs from wall to wall; the staff are behind it. `z` is its front. */
export const COUNTER_Z = CITY.shops - 4.6;
export const SHOP_TABLES = SHOPS.flatMap((s) => [s.x0 + 1.7, s.x0 + 4.2, s.x1 - 4.2, s.x1 - 1.7].map((x) => ({ x, z: CITY.shops - 1.75 })));
/** The kiosk on the near pavement, open towards the gate. */
export const KIOSK: Box = { minX: 1.1, maxX: 3.1, minZ: GARDEN.z0 - 2.9, maxZ: GARDEN.z0 - 0.5 };
export const CITY_LAMPS = [-28, -14, 0, 14, 28].flatMap((x) => [{ x, z: CITY.kerb + 0.5 }, { x: x + 3, z: CITY.farKerb - 0.5 }]);
export const CITY_FIRS = [{ x: -2.3, z: CITY.shops + 1.1, h: 4.6 }, { x: 17.6, z: CITY.shops + 1.3, h: 7.4 }, { x: -21.5, z: CITY.shops + 1.1, h: 4.2 }, { x: 34.6, z: CITY.shops + 1.1, h: 4.8 }];
export const STREET_TREES = [-119, -105, -91, -77, -63, -49, -35, -21, -7, 21, 49, 63, 77, 91, 105, 119].flatMap((x) => [{ x, z: CITY.kerb + 0.95 }, { x: x + 3.4, z: CITY.farKerb - 0.95 }]);
/** Where each bus pulls in (the middle of the bus), and the shelter on the near pavement. */
export const BUS_STOPS = [{ lane: 0, x: 24 }, { lane: 3, x: -23 }];
export const SHELTER: Box = { minX: 22.4, maxX: 26.6, minZ: CITY.kerb + 0.6, maxZ: CITY.kerb + 1.5 };
/** Benches with their backs to the garden's fence or to the shops; `turn`: the way they face. */
export const STREET_BENCHES = [{ x: 13.6, z: GARDEN.z0 - 1.05, turn: Math.PI }, { x: -10.5, z: GARDEN.z0 - 1.05, turn: Math.PI }, { x: 17.6, z: CITY.farKerb - 0.95, turn: Math.PI }];
export const BINS = [{ x: 15, z: GARDEN.z0 - 1 }, { x: -9.1, z: GARDEN.z0 - 1 }, { x: 21.7, z: CITY.kerb + 1.25 }, { x: 15.4, z: CITY.shops + 0.5 }, { x: -4.6, z: CITY.shops + 0.3 }];
export const MANHOLES = [{ x: 14.5, z: CITY.kerb - 3.2, y: CITY.road }, { x: -6, z: CITY.farKerb + 3.3, y: CITY.road }, { x: 29, z: CITY.farKerb + 6.2, y: CITY.road }, { x: -20, z: CITY.kerb - 6.2, y: CITY.road }, { x: 11.5, z: GARDEN.z0 - 3.4, y: GROUND }, { x: -3, z: CITY.shops + 3.1, y: GROUND }];
/** The cars the visitor can drive: two supercars, and after them all that stand in the car parks (parking.ts); wheel.ts moves them. `yaw`: the
 *  way the nose points; `ready`: whether it has been loaded and drawn. Only those from the car parks have a `model` (roadRules.ts), a `paint`,
 *  half their width and length, how far their wheels have rolled, and whether the visitor has `taken` them. */
export interface Supercar { id: number; name: 'lamborghini' | 'ferrari' | 'parked'; model?: number; paint?: string; half?: { x: number; z: number }; roll?: number; taken?: boolean; x: number; z: number; y: number; yaw: number; pitch: number; v: number; steer: number; ready: boolean }
/** Where they stand at first is for parking.ts to say; till then, nowhere near. */
const parked = (name: Supercar['name'], id: number): Supercar => ({ id, name, x: 1e6, z: 1e6, y: GROUND, yaw: 0, pitch: 0, v: 0, steer: 0, ready: false });
export const SUPERCARS = [parked('lamborghini', 0), parked('ferrari', 1)];
/** Whether it may be on a road or a pavement: one that nobody has taken is still in its bay. */
export const loose = (c: Supercar) => c.name !== 'parked' || !!c.taken;
/** Half of a supercar's width and length. */
export const CAR_HALF = { x: 0.98, z: 2.42 };
/** Whether a spot is within `r` of a supercar. */
export const inCar = (c: { x: number; z: number; yaw: number; half?: { x: number; z: number } }, x: number, z: number, r = 0) => {
  const h = c.half ?? CAR_HALF, dx = x - c.x, dz = z - c.z, s = Math.sin(c.yaw), k = Math.cos(c.yaw);
  return Math.abs(dx * k - dz * s) < h.x + r && Math.abs(dx * s + dz * k) < h.z + r;
};
/** The cars on the road right now: roadRules.ts keeps these where they are. */
export const TRAFFIC: Box[] = [];
const STREET = (WINDOW.x0 + WINDOW.x1) / 2;
export const CARS = [{ x: STREET - 3.2, z: ROOM.back - 8.5, rot: Math.PI / 2 + 0.08 }, { x: STREET + 2.6, z: ROOM.back - 10.5, rot: -Math.PI / 2 - 0.05 }];
export const LAMPS = [{ x: STREET - 6.5, z: ROOM.back - 5.5 }, { x: STREET + 5.5, z: ROOM.back - 6 }];
export const FIRS = [{ x: -13, z: 4.4, h: 5.6 }, { x: -13.3, z: 0.4, h: 4.4 }, { x: -13, z: -4.2, h: 4.2 }, { x: -13.2, z: -10.5, h: 6 }, { x: -12.6, z: -17, h: 5.2 }, { x: -9.5, z: -22, h: 4.6 }];
/** Where the snowman is built, turned to face the café's door. */
export const SNOWMAN = { x: -9.2, z: 2.6, turn: Math.atan2(-5.3 + 9.2, 6.2 - 2.6) };
/** The framed certificate on the hall's near wall, between the notices. */
export const CERTIFICATE = { x: 4.3, z: HALL.z0 };
/** The desk between the two chairs, in the middle of the speaking room. Candidate and examiner face each other across it. */
export const SPEAK_DESK = { x: DOORS[1].x, z: SPEAK.z0 + 2.7 };
export const SPEAK_CANDIDATE: Station = { seat: 0, x: SPEAK_DESK.x, z: SPEAK_DESK.z, rot: Math.PI, side: 1 };
export const SPEAK_EXAMINER: Station = { seat: 99, x: SPEAK_DESK.x, z: SPEAK_DESK.z, rot: 0, side: -1 };
/** Where the candidate's chair is, and where the visitor stands again after getting up. */
export const SPEAK_CHAIR = chairAt(SPEAK_CANDIDATE);
export const SPEAK_STAND = { x: SPEAK_DESK.x + 0.95, z: SPEAK_DESK.z - 0.9, yaw: 0 };
export const SPEAK_EXAMINER_EYE: [number, number, number] = [SPEAK_DESK.x, 0.92, SPEAK_DESK.z + 0.62];

/** The glass wall by the door, with a doorway in the middle. */
export const GLASS = [-1, 1].flatMap((side) => [{ x: side * 1.95, z: 4.75, width: 1.9 }, { x: side * 3.55, z: 4.75, width: 1.3 }]);

/** The supervisor's glass booth in the far right corner. */
export const BOOTH: Box = { minX: ROOM.halfWidth - 1.6, maxX: ROOM.halfWidth, minZ: ROOM.back, maxZ: ROOM.back + 1.35 };

/** The Christmas tree in the far left corner, by the window. */
export const TREE = { x: -3.45, z: ROOM.back + 1.0, radius: 0.6 };

/** Upstairs: the lounge's armchairs and table, and what stands on the terrace. */
export const UP_OBSTACLES: Box[] = [
  ...SOFAS.map((s) => ({ minX: s.x - 0.4, maxX: s.x + 0.4, minZ: s.z - 0.4, maxZ: s.z + 0.4 })),
  { minX: 7.55, maxX: 8.25, minZ: -0.35, maxZ: 0.35 },
  ...[-2.2, 1.6].map((x) => ({ minX: x - 0.85, maxX: x + 0.85, minZ: TERRACE.z0 + 1.25, maxZ: TERRACE.z0 + 1.8 })),
  { minX: FIREWORKS[1].x - 0.28, maxX: FIREWORKS[1].x + 0.28, minZ: FIREWORKS[1].z - 0.22, maxZ: FIREWORKS[1].z + 0.22 },
];
export const OBSTACLES: Box[] = [
  { minX: ASHTRAY.x - 0.17, maxX: ASHTRAY.x + 0.17, minZ: ASHTRAY.z - 0.17, maxZ: ASHTRAY.z + 0.17 },
  { minX: FIREWORKS[0].x - 0.28, maxX: FIREWORKS[0].x + 0.28, minZ: FIREWORKS[0].z - 0.22, maxZ: FIREWORKS[0].z + 0.22 },
  { minX: CAT_HOUSE.x - 0.4, maxX: CAT_HOUSE.x + 0.4, minZ: CAT_HOUSE.z - 0.4, maxZ: CAT_HOUSE.z + 0.4 },
  ...CARS.map((c) => ({ minX: c.x - 2.3, maxX: c.x + 2.3, minZ: c.z - 0.95, maxZ: c.z + 0.95 })),
  ...LAMPS.map((l) => ({ minX: l.x - 0.15, maxX: l.x + 0.15, minZ: l.z - 0.15, maxZ: l.z + 0.15 })),
  ...FIRS.map((f) => ({ minX: f.x - f.h * 0.13, maxX: f.x + f.h * 0.13, minZ: f.z - f.h * 0.13, maxZ: f.z + f.h * 0.13 })),
  { minX: SNOWMAN.x - 0.45, maxX: SNOWMAN.x + 0.45, minZ: SNOWMAN.z - 0.45, maxZ: SNOWMAN.z + 0.45 },
  KIOSK,
  { ...SHELTER, minZ: SHELTER.maxZ - 0.5 },
  ...STREET_BENCHES.map((b) => ({ minX: b.x - 0.85, maxX: b.x + 0.85, minZ: b.z - 0.3, maxZ: b.z + 0.3 })),
  ...BINS.map((b) => ({ minX: b.x - 0.22, maxX: b.x + 0.22, minZ: b.z - 0.22, maxZ: b.z + 0.22 })),
  ...CITY_LAMPS.map((l) => ({ minX: l.x - 0.12, maxX: l.x + 0.12, minZ: l.z - 0.12, maxZ: l.z + 0.12 })),
  ...STREET_TREES.map((t) => ({ minX: t.x - 0.14, maxX: t.x + 0.14, minZ: t.z - 0.14, maxZ: t.z + 0.14 })),
  ...CITY_FIRS.map((f) => ({ minX: f.x - 0.95, maxX: f.x + 0.95, minZ: f.z - 0.95, maxZ: f.z + 0.95 })),
  ...SHOPS.map((s) => ({ minX: s.x0, maxX: s.x1, minZ: CITY.shops - SHOP_DEPTH, maxZ: COUNTER_Z })),
  ...SHOP_TABLES.map((t) => ({ minX: t.x - 0.4, maxX: t.x + 0.4, minZ: t.z - 0.4, maxZ: t.z + 0.4 })),
  BOOTH,
  { minX: SPEAK_DESK.x - 0.75, maxX: SPEAK_DESK.x + 0.75, minZ: SPEAK_DESK.z - 0.42, maxZ: SPEAK_DESK.z + 0.42 },
  { minX: SPEAK_DESK.x - 0.4, maxX: SPEAK_DESK.x + 0.4, minZ: SPEAK_DESK.z + 0.42, maxZ: SPEAK_DESK.z + 1.05 },
  { minX: SPEAK_DESK.x - 0.4, maxX: SPEAK_DESK.x + 0.4, minZ: SPEAK_DESK.z - 1.0, maxZ: SPEAK_DESK.z - 0.42 },
  ...BENCHES,
  COOLER,
  VENDING,
  COFFEE_BAR,
  ...TABLES.map((t) => ({ minX: t.x - 0.72, maxX: t.x + 0.72, minZ: t.z - 0.32, maxZ: t.z + 0.32 })),
  ...STALL_BLOCKS,
  ...COUNTERS,
  URINAL_BLOCK,
  POWDER_BENCH,
  LOBBY_BENCH,
  LOBBY_PLANTER,
  ...TOWERS,
  { minX: TREE.x - TREE.radius, maxX: TREE.x + TREE.radius, minZ: TREE.z - TREE.radius, maxZ: TREE.z + TREE.radius },
  ...STATIONS.map(footprint),
  ...GLASS.map((g) => ({ minX: g.x - g.width / 2, maxX: g.x + g.width / 2, minZ: g.z - 0.04, maxZ: g.z + 0.04 })),
];

/** What stands before a center's walls, in its own metres: columns `r` round, the sides of a portal, a screen. */
export const PORTICO = [-4.4, -3.05, -1.7, 1.7, 3.05, 4.4], MINARET = { out: 6.3, z: 2.8, r: 0.8 };
const before = ({ style, lobby: l }: Branch): Box[] => {
  const z = l.z0 - 0.3, m = l.door.at, slab = (minX: number, maxX: number, minZ: number, maxZ: number): Box => ({ minX, maxX, minZ, maxZ });
  return style === 'academy' ? PORTICO.map((x) => post(m + x, z - 3.6, 0.45)) : style === 'campus' ? [-2.1, 2.1].map((o) => post(l.x1 + 3.6, m + o, 0.08))
    : style === 'modern' ? [...[9.6, l.x1 + 1.3].map((x) => post(x, z - 2.8, 0.2)), slab(11.4, 16, z - 0.8, z)]
      : style === 'madrasa' ? [slab(m - 5.4, m - 3.1, z - 2.2, z), slab(m + 3.1, m + 5.4, z - 2.2, z), ...[-1, 1].map((s) => post(m + s * MINARET.out, z - MINARET.z, MINARET.r))] : [];
};
OBSTACLES.push(...BRANCHES.flatMap((b) => before(b).map((q) => boxOut(b, q))));

/** What stands on the ground as seen from outside. The skyline (Towers.tsx) adds its own buildings. */
export const REAR_SHELL = { minX: RESTROOMS[0].x0 - 0.3, maxX: SPEAK.x1 + 0.3, minZ: ROOM.front, maxZ: REST.z1 + 0.3, height: 3.3 };
export const BUILDINGS: Box[] = [EXAM_SHELL, ENTRY_SHELL, CAFE_SHELL, REAR_SHELL, { minX: -24.6, maxX: 38.4, minZ: CITY.shops - SHOP_DEPTH - 0.3, maxZ: CITY.shops },
  ...BRANCHES.flatMap((b) => [EXAM_SHELL, lobbyShell(b.lobby), CAFE_SHELL, REAR_SHELL].map((q) => boxOut(b, q)))];
/** Open ground: anywhere that nothing is built on, at least `r` from a wall. */
const open = (x: number, z: number, r = 0) => !BUILDINGS.some((b) => x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r);
/** The garden's fences, from one end to the other. They are low, and stepped over. */
export const FENCES: [number, number, number, number][] = [
  [GARDEN.x0, GARDEN.z1, GARDEN.x0, GARDEN.z0], [GARDEN.x0, GARDEN.z0, GATE.x - GATE.width / 2, GARDEN.z0], [GATE.x + GATE.width / 2, GARDEN.z0, GARDEN.x1, GARDEN.z0],
  [GARDEN.x1, GARDEN.z0, GARDEN.x1, ENTRY_SHELL.minZ], [ENTRY_SHELL.maxX, ENTRY_SHELL.minZ, GARDEN.x1, ENTRY_SHELL.minZ], [GARDEN.x0, GARDEN.z1, CAFE_SHELL.minX, GARDEN.z1],
];
/** How high a step takes the visitor there. */
const overFence = (x: number, z: number) => Math.max(0, ...FENCES.map(([ax, az, bx, bz]) => {
  const px = Math.max(Math.min(ax, bx), Math.min(Math.max(ax, bx), x)), pz = Math.max(Math.min(az, bz), Math.min(Math.max(az, bz), z)), k = 1 - Math.hypot(x - px, z - pz) / 0.7;
  return k > 0 ? 0.62 * k * k * (3 - 2 * k) : 0;
}));
/** Outside, in the snow. */
export const inGarden = (x: number, z: number) =>
  x > GARDEN.x0 && x < GARDEN.x1 && z > GARDEN.z0 && z < GARDEN.z1 && !(x > EXAM_SHELL.minX && z > (x > EXAM_SHELL.maxX ? ENTRY_SHELL.minZ : EXAM_SHELL.minZ));
/** Out of the gate, on the pavements or the road. */
export const inStreet = (_x: number, z: number) => z > CITY.shops && z <= GARDEN.z0;
export const onRoad = (z: number) => z < CITY.kerb && z > CITY.farKerb;
/** Under the open sky, downstairs. */
export const outdoors = (x: number, z: number) => open(x, z);
/** Which shop a spot is in, or -1. */
export const shopAt = (x: number, z: number) => (z > CITY.shops || z < CITY.shops - SHOP_DEPTH ? -1 : SHOPS.findIndex((s) => x > s.x0 && x < s.x1));
/** On the roof, when upstairs. */
export const onTerrace = (x: number, z: number) => x > EXAM_SHELL.minX && x < EXAM_SHELL.maxX && z > EXAM_SHELL.minZ && z < EXAM_SHELL.maxZ;
/** Which lift's cabin a spot is in, or -1. */
export const cabAt = (x: number, z: number) => (x > SHAFT.minX + 0.3 && x < SHAFT.maxX ? LIFTS.findIndex((l) => Math.abs(z - l.z) < 0.75) : -1);

/** The stairs and the lifts belong to both floors: on the stairs, in a cabin, or stepping through its open doors. */
const between = (x: number, z: number, level: number) => {
  const r = PLAYER_RADIUS;
  const stairs = x >= STAIRS.x0 + r && x <= STAIRS.x1 - r && z >= STAIRS.z0 - r - 0.05 && z <= STAIRS.z1 + r + 0.05;
  return stairs || LIFTS.some((l) => {
    const dz = Math.abs(z - l.z);
    return (x >= SHAFT.minX + 0.2 + r && x <= SHAFT.maxX - 0.12 - r && dz <= 0.7 - r)
      || (x >= SHAFT.minX - r - 0.05 && x <= SHAFT.minX + 0.25 + r && dz <= 0.5 - r && Math.abs(l.pos - level) < 0.001 && l.door > 0.6);
  });
};
/** The lobby's or the lounge's own floor: all but the stairs and the lift shaft. */
const lobbyFloor = (x: number, z: number, stairsTo: number) => {
  const r = PLAYER_RADIUS;
  return x >= ENTRANCE.x0 + r && x <= ENTRANCE.x1 - r && z >= ENTRANCE.z0 + r && z <= ENTRANCE.z1 - r
    && !(x < STAIRS.x1 + 0.06 + r && z > STAIRS.z0 - r && z < stairsTo + r) && !(x > SHAFT.minX - r && z > SHAFT.minZ - r && z < SHAFT.maxZ + r);
};
const upstairs = (x: number, z: number) => {
  const r = PLAYER_RADIUS;
  return lobbyFloor(x, z, STAIRS.z1) || between(x, z, 1)
    || (x >= TERRACE.x0 + r && x <= TERRACE.x1 - r && z >= TERRACE.z0 + r && z <= TERRACE.z1 - r)
    || (x > TERRACE.x1 - r - 0.05 && x < ENTRANCE.x0 + r + 0.05 && Math.abs(z - TERRACE_DOOR.z) <= TERRACE_DOOR.width / 2 - r);
};
/** How high the floor is under someone on `level`. */
export function floorAt(x: number, z: number, level: number): number {
  if (x > STAIRS.x0 && x < STAIRS.x1 && z > STAIRS.z0 && z < STAIRS.z1) return (UP * (z - STAIRS.z0)) / (STAIRS.z1 - STAIRS.z0);
  const c = cabAt(x, z);
  if (c >= 0) return LIFTS[c].pos * UP;
  return level ? UP : x > SAND ? landY(x, z) : roadAt(x, z) ? CITY.road : onPier(x, z) || inLake(x, z, 6) ? landY(x, z) : outdoors(x, z) || shopAt(x, z) >= 0 ? GROUND + (z < CITY.shops ? 0 : overFence(x, z)) : 0;
}

/** Inside the main room, the hall, the restrooms or the speaking room, or passing through an open door between them. */
const indoors = (x: number, z: number, of: CenterLobby | null) => {
  const r = PLAYER_RADIUS;
  const [toHall, toRoom] = DOORS;
  const doorway = (d: Door) => d.open && Math.abs(x - d.x) <= d.width / 2 - r && z > d.z - r - 0.05 && z < d.z + WALL + r + 0.05;
  const main = Math.abs(x) <= ROOM.halfWidth - r && z <= ROOM.front - r && z >= ROOM.back + r + 0.2;
  const hall = x >= HALL.x0 + r && x <= HALL.x1 - r && z >= HALL.z0 + r && z <= HALL.z1 - r;
  const room = toRoom.open && x >= SPEAK.x0 + r && x <= SPEAK.x1 - r && z >= SPEAK.z0 + r && z <= SPEAK.z1 - r;
  const lobby = x >= LOBBY.x0 + r && x <= LOBBY.x1 - r && z >= LOBBY.z0 + r && z <= LOBBY.z1 - r;
  const rest = (lobby || doorway(DOORS[LOBBY.door])
    || RESTROOMS.some((m) => (x >= m.x0 + r && x <= m.x1 - r && z >= REST.z0 + r && z <= REST.z1 - r) || doorway(DOORS[m.door])));
  const cafe = ((x >= CAFE.x0 + r && x <= CAFE.x1 - r && z >= CAFE.z0 + r && z <= CAFE.z1 - r)
    || (x > CAFE.x1 - r - 0.05 && x < HALL.x0 + r + 0.05 && Math.abs(z - ARCH.z) <= ARCH.width / 2 - r));
  const rooms = main || hall || cafe || doorway(EXIT) || room || rest || doorway(toHall) || doorway(toRoom) || doorway(PORTAL);
  if (of) {   // one of the other centers, in its rooms' own metres
    const d = of.door, east = d.side === 'east' && Math.abs(z - d.at) <= d.width / 2 - r && x > of.x1 - r - 0.05 && x < of.x1 + WALL + r + 0.05;
    return rooms || east || (d.side === 'front' && doorway({ x: d.at, z: of.z0 - WALL, width: d.width, height: d.height, open: true }))
      || (x >= ENTRANCE.x0 + r && x <= of.x1 - r && z >= of.z0 + r && z <= ENTRANCE.z1 - r && !of.solid.some((o) => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r));
  }
  const shop = SHOPS.some((s, i) => (x >= s.x0 + SHOP_WALL + r && x <= s.x1 - SHOP_WALL - r && z >= COUNTER_Z && z <= CITY.shops - SHOP_WALL - r) || doorway(SHOP_DOORS[i]));
  return rooms || shop || lobbyFloor(x, z, ENTRANCE.z1) || between(x, z, 0) || doorway(FRONT_DOOR);
};
/** Other places with a floor of their own to walk on, and what stands on it (places.ts). */
export const ROOMS: ((x: number, z: number, r: number) => boolean)[] = [];
/** The center whose rooms are these, for a spot in the city: the nearest, if it is near at all. */
export const branchBy = (x: number, z: number, within = 60) => BRANCHES.findIndex((b) => Math.abs(x - b.dx) < within && Math.abs(z - b.dz) < within);
/** Is this spot, in a center's own metres, within its walls or in one of its doorways? */
export const within = (b: Branch, x: number, z: number) => [EXAM_SHELL, lobbyShell(b.lobby), CAFE_SHELL, REAR_SHELL].some((q) => x >= q.minX && x <= q.maxX && z >= q.minZ && z <= q.maxZ);
let furniture: Box[] | null = null;
const hits = (list: Box[], x: number, z: number) => list.some((o) => x > o.minX - PLAYER_RADIUS && x < o.maxX + PLAYER_RADIUS && z > o.minZ - PLAYER_RADIUS && z < o.maxZ + PLAYER_RADIUS);
/** `branch`: x and z are in that center's own metres. */
const inTheWay = (x: number, z: number, branch: number | null): boolean => {
  if (branch === null) {
    const n = branchBy(x, z), b = BRANCHES[n];
    if (b) { const p = into(b, { x, z }); if (within(b, p.x, p.z) || indoors(p.x, p.z, b.lobby)) return inTheWay(p.x, p.z, n); }
    return !((open(x, z, PLAYER_RADIUS) && !deep(x, z) && !WILD.some((q) => q(x, z, PLAYER_RADIUS))) || indoors(x, z, null) || ROOMS.some((q) => q(x, z, PLAYER_RADIUS)));
  }
  const b = BRANCHES[branch], w = outOf(b, { x, z });
  furniture ??= OBSTACLES.filter((o) => [EXAM_SHELL, CAFE_SHELL, REAR_SHELL, { minX: HALL.x0, maxX: HALL.x1, minZ: HALL.z0, maxZ: HALL.z1 }].some((q) => o.minX >= q.minX - 0.3 && o.maxX <= q.maxX + 0.3 && o.minZ >= q.minZ && o.maxZ <= q.maxZ + 0.3));
  if (indoors(x, z, b.lobby)) return hits(furniture, x, z);
  return !open(w.x, w.z, PLAYER_RADIUS);
};

const blocked = (x: number, z: number, level: number, branch: number | null = null) => {
  if (level) return !upstairs(x, z) || hits(UP_OBSTACLES, x, z);
  const w = branch === null ? { x, z } : outOf(BRANCHES[branch], { x, z });
  return inTheWay(x, z, branch) || SUPERCARS.some((c) => inCar(c, w.x, w.z, PLAYER_RADIUS)) || hits(OBSTACLES, w.x, w.z) || hits(TRAFFIC, w.x, w.z);
};

/** Whether the visitor can stand there, downstairs or out of doors. */
export const standable = (x: number, z: number) => !blocked(x, z, 0);

/** Move, sliding along whatever is in the way. Long steps are cut up so nothing is jumped over. */
export function walk(from: { x: number; z: number }, dx: number, dz: number, level = 0, branch: number | null = null): { x: number; z: number } {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.08));
  let { x, z } = from;
  for (let i = 0; i < steps; i++) {
    if (!blocked(x + dx / steps, z, level, branch)) x += dx / steps;
    if (!blocked(x, z + dz / steps, level, branch)) z += dz / steps;
  }
  return { x, z };
}

/** The station a ray from the eye points at, and how far it is. */
export function pickStation(origin: [number, number, number], dir: [number, number, number], reach = 9): { seat: number; distance: number } | null {
  let best: { seat: number; distance: number } | null = null;
  for (const s of STATIONS) {
    const f = footprint(s);
    const min = [f.minX, 0.1, f.minZ], max = [f.maxX, 1.45, f.maxZ];
    let near = 0, far = reach;
    for (let a = 0; a < 3 && near <= far; a++) {
      const inv = 1 / (dir[a] || 1e-9);
      const t0 = (min[a] - origin[a]) * inv, t1 = (max[a] - origin[a]) * inv;
      near = Math.max(near, Math.min(t0, t1));
      far = Math.min(far, Math.max(t0, t1));
    }
    if (near <= far && (!best || near < best.distance)) best = { seat: s.seat, distance: near };
  }
  return best;
}

/** The nearest station within arm's reach, for the E key with nothing under the pointer. */
export function nearStation(x: number, z: number, reach = 1.6): number | null {
  let best: number | null = null, d = reach;
  for (const s of STATIONS) {
    const [cx, , cz] = chairAt(s);
    const now = Math.hypot(cx - x, cz - z);
    if (now < d) { d = now; best = s.seat; }
  }
  return best;
}
