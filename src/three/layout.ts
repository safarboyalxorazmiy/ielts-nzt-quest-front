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

/** The door in the near wall leads to the speaking room: an examiner at a desk, with a seat across from it.
 *  The room is walled off until the door has been opened (it stays open once it is). */
export const DOOR = { x: 0, width: 1.1, height: 2.2, open: false };
export const SPEAK = { x0: -2.6, x1: 2.6, z0: ROOM.front + 0.3, z1: ROOM.front + 5.6, height: 3.0 };
/** The desk between the two chairs, in the middle of the speaking room. Candidate and examiner face each other across it. */
export const SPEAK_DESK = { x: 0, z: ROOM.front + 3.1 };
export const SPEAK_CANDIDATE: Station = { seat: 0, x: SPEAK_DESK.x, z: SPEAK_DESK.z, rot: Math.PI, side: 1 };
export const SPEAK_EXAMINER: Station = { seat: 99, x: SPEAK_DESK.x, z: SPEAK_DESK.z, rot: 0, side: -1 };
/** Where the candidate's chair is, and where the visitor stands again after getting up. */
export const SPEAK_CHAIR = chairAt(SPEAK_CANDIDATE);
export const SPEAK_STAND = { x: 0.95, z: SPEAK_DESK.z - 0.9, yaw: 0 };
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
  { minX: TREE.x - TREE.radius, maxX: TREE.x + TREE.radius, minZ: TREE.z - TREE.radius, maxZ: TREE.z + TREE.radius },
  ...STATIONS.map(footprint),
  ...GLASS.map((g) => ({ minX: g.x - g.width / 2, maxX: g.x + g.width / 2, minZ: g.z - 0.04, maxZ: g.z + 0.04 })),
];

/** Inside the main room, in the doorway of the open door, or in the speaking room beyond it. */
const inside = (x: number, z: number) => {
  const r = PLAYER_RADIUS;
  const main = Math.abs(x) <= ROOM.halfWidth - r && z <= ROOM.front - r && z >= ROOM.back + r + 0.2;
  if (!DOOR.open) return main;
  const doorway = Math.abs(x - DOOR.x) <= DOOR.width / 2 - r && z > ROOM.front - r - 0.05 && z <= SPEAK.z0 + 0.1;
  const room = x >= SPEAK.x0 + r && x <= SPEAK.x1 - r && z >= SPEAK.z0 && z <= SPEAK.z1 - r;
  return main || doorway || room;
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
