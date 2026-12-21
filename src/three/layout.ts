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
/** The hall runs sideways behind the exam room's near wall: in through the door, then right, 13 m along to the speaking room. */
export const HALL = { x0: -1.0, x1: 12.0, z0: ROOM.front + WALL, z1: ROOM.front + WALL + 2.1, height: 2.8 };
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

export const OBSTACLES: Box[] = [
  BOOTH,
  { minX: SPEAK_DESK.x - 0.75, maxX: SPEAK_DESK.x + 0.75, minZ: SPEAK_DESK.z - 0.42, maxZ: SPEAK_DESK.z + 0.42 },
  { minX: SPEAK_DESK.x - 0.4, maxX: SPEAK_DESK.x + 0.4, minZ: SPEAK_DESK.z + 0.42, maxZ: SPEAK_DESK.z + 1.05 },
  { minX: SPEAK_DESK.x - 0.4, maxX: SPEAK_DESK.x + 0.4, minZ: SPEAK_DESK.z - 1.0, maxZ: SPEAK_DESK.z - 0.42 },
  ...BENCHES,
  COOLER,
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
  return main || hall || room || rest || doorway(toHall) || doorway(toRoom);
};

const blocked = (x: number, z: number) =>
  !inside(x, z) ||
  OBSTACLES.some((o) => x > o.minX - PLAYER_RADIUS && x < o.maxX + PLAYER_RADIUS && z > o.minZ - PLAYER_RADIUS && z < o.maxZ + PLAYER_RADIUS);

/** Move, sliding along whatever is in the way. Long steps are cut up so nothing is jumped over. */
export function walk(from: { x: number; z: number }, dx: number, dz: number): { x: number; z: number } {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.08));
  let { x, z } = from;
  for (let i = 0; i < steps; i++) {
    if (!blocked(x + dx / steps, z)) x += dx / steps;
    if (!blocked(x, z + dz / steps)) z += dz / steps;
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
