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
const WALL = 0.3;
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
export const CAT_HOUSE = { x: -7.6, z: 5.75, turn: Math.PI - 0.25 };
export const CAFE_SHELL = { minX: CAFE.x0 - 0.16, maxX: CAFE.x1, minZ: EXIT.z - 0.04, maxZ: CAFE.z1 + 0.2, height: 3.3 };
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
  { minX: FIREWORKS[0].x - 0.28, maxX: FIREWORKS[0].x + 0.28, minZ: FIREWORKS[0].z - 0.22, maxZ: FIREWORKS[0].z + 0.22 },
  { minX: CAT_HOUSE.x - 0.4, maxX: CAT_HOUSE.x + 0.4, minZ: CAT_HOUSE.z - 0.4, maxZ: CAT_HOUSE.z + 0.4 },
  ...CARS.map((c) => ({ minX: c.x - 2.3, maxX: c.x + 2.3, minZ: c.z - 0.95, maxZ: c.z + 0.95 })),
  ...LAMPS.map((l) => ({ minX: l.x - 0.15, maxX: l.x + 0.15, minZ: l.z - 0.15, maxZ: l.z + 0.15 })),
  ...FIRS.map((f) => ({ minX: f.x - f.h * 0.13, maxX: f.x + f.h * 0.13, minZ: f.z - f.h * 0.13, maxZ: f.z + f.h * 0.13 })),
  { minX: SNOWMAN.x - 0.45, maxX: SNOWMAN.x + 0.45, minZ: SNOWMAN.z - 0.45, maxZ: SNOWMAN.z + 0.45 },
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

/** Outside, in the snow. */
export const inGarden = (x: number, z: number) =>
  x > GARDEN.x0 && x < GARDEN.x1 && z > GARDEN.z0 && z < GARDEN.z1 && !(x > EXAM_SHELL.minX && z > (x > EXAM_SHELL.maxX ? ENTRY_SHELL.minZ : EXAM_SHELL.minZ));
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
  return level ? UP : inGarden(x, z) ? GROUND : 0;
}

/** Inside the main room, the hall, the restrooms or the speaking room, or passing through an open door between them. */
const inside = (x: number, z: number) => {
  const r = PLAYER_RADIUS;
  const [toHall, toRoom] = DOORS;
  const doorway = (d: Door) => d.open && Math.abs(x - d.x) <= d.width / 2 - r && z > d.z - r - 0.05 && z < d.z + WALL + r + 0.05;
  const main = Math.abs(x) <= ROOM.halfWidth - r && z <= ROOM.front - r && z >= ROOM.back + r + 0.2;
  const hall = toHall.open && x >= HALL.x0 + r && x <= HALL.x1 - r && z >= HALL.z0 + r && z <= HALL.z1 - r;
  const room = toRoom.open && x >= SPEAK.x0 + r && x <= SPEAK.x1 - r && z >= SPEAK.z0 + r && z <= SPEAK.z1 - r;
  const lobby = x >= LOBBY.x0 + r && x <= LOBBY.x1 - r && z >= LOBBY.z0 + r && z <= LOBBY.z1 - r;
  const rest = toHall.open && (lobby || doorway(DOORS[LOBBY.door])
    || RESTROOMS.some((m) => (x >= m.x0 + r && x <= m.x1 - r && z >= REST.z0 + r && z <= REST.z1 - r) || doorway(DOORS[m.door])));
  const cafe = toHall.open && ((x >= CAFE.x0 + r && x <= CAFE.x1 - r && z >= CAFE.z0 + r && z <= CAFE.z1 - r)
    || (x > CAFE.x1 - r - 0.05 && x < HALL.x0 + r + 0.05 && Math.abs(z - ARCH.z) <= ARCH.width / 2 - r));
  // outside, a body's width off the fence and the building's walls
  const garden = x >= GARDEN.x0 + r && x <= GARDEN.x1 - r && z >= GARDEN.z0 + r && z <= GARDEN.z1 - r - 0.05 && !(x > EXAM_SHELL.minX - r && x < EXAM_SHELL.maxX + r && z > EXAM_SHELL.minZ - r) && !(x > ENTRY_SHELL.minX - r && z > ENTRY_SHELL.minZ - r);
  const lobbyIn = lobbyFloor(x, z, ENTRANCE.z1) || between(x, z, 0) || doorway(PORTAL) || doorway(FRONT_DOOR);
  return main || hall || cafe || garden || lobbyIn || doorway(EXIT) || room || rest || doorway(toHall) || doorway(toRoom);
};

const blocked = (x: number, z: number, level: number) =>
  !(level ? upstairs(x, z) : inside(x, z)) ||
  (level ? UP_OBSTACLES : OBSTACLES).some((o) => x > o.minX - PLAYER_RADIUS && x < o.maxX + PLAYER_RADIUS && z > o.minZ - PLAYER_RADIUS && z < o.maxZ + PLAYER_RADIUS);

/** Move, sliding along whatever is in the way. Long steps are cut up so nothing is jumped over. */
export function walk(from: { x: number; z: number }, dx: number, dz: number, level = 0): { x: number; z: number } {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.08));
  let { x, z } = from;
  for (let i = 0; i < steps; i++) {
    if (!blocked(x + dx / steps, z, level)) x += dx / steps;
    if (!blocked(x, z + dz / steps, level)) z += dz / steps;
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
