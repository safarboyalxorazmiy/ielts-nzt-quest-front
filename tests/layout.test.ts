import { describe, expect, it } from 'vitest';
import { chairAt, nearStation, OBSTACLES, pickStation, PLAYER_RADIUS, ROOM, SPAWN, STATIONS, seatedEye, standPoint, walk } from '../src/three/layout';

const inside = (p: [number, number, number], b: { minX: number; maxX: number; minZ: number; maxZ: number }) => p[0] > b.minX && p[0] < b.maxX && p[2] > b.minZ && p[2] < b.maxZ;
const run = (from: { x: number; z: number }, dx: number, dz: number, seconds = 6) => {
  let p = from;
  for (let i = 0; i < seconds * 60; i++) p = walk(p, dx / 60, dz / 60);
  return p;
};

describe('the room', () => {
  it('has stations 1 to 15, each once, 8 on the left and 7 on the right', () => {
    expect(STATIONS.map((s) => s.seat)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(STATIONS.filter((s) => s.side === -1)).toHaveLength(8);
    expect(STATIONS.filter((s) => s.side === 1)).toHaveLength(7);
  });

  it('numbers the left side from the door and keeps neighbours a desk-width apart', () => {
    for (const side of [-1, 1]) {
      const row = STATIONS.filter((s) => s.side === side);
      for (let i = 1; i < row.length; i++) expect(row[i - 1].z - row[i].z).toBeGreaterThan(1.24);
    }
    expect(STATIONS[0].z).toBeGreaterThan(STATIONS[7].z);
  });

  it('keeps every station, the sitter and the stand-up point inside the walls and clear of the other furniture', () => {
    for (const s of STATIONS) {
      for (const p of [chairAt(s), seatedEye(s), standPoint(s)]) {
        expect(Math.abs(p[0])).toBeLessThan(ROOM.halfWidth);
        expect(p[2]).toBeLessThan(ROOM.front);
        expect(p[2]).toBeGreaterThan(ROOM.back);
      }
      const stand = standPoint(s);
      expect(OBSTACLES.some((o) => inside(stand, o))).toBe(false);
    }
  });

  it('starts the visitor in the aisle by the door', () => {
    expect(OBSTACLES.some((o) => inside([SPAWN.x, 0, SPAWN.z], o))).toBe(false);
    expect(walk(SPAWN, 0, -1).z).toBeLessThan(SPAWN.z);
  });
});

describe('walking', () => {
  it('cannot go through a desk, a wall or the far wall, however fast', () => {
    const toDesk = run({ x: 0, z: STATIONS[2].z }, -3, 0);       // station 3, on the left wall
    expect(toDesk.x).toBeGreaterThan(-2.8);                       // stopped at the desk's front edge, 1.28 in front of the desk's middle
    expect(toDesk.x).toBeLessThan(-2.4);
    expect(Math.abs(run({ x: 0, z: 0 }, 40, 0, 1).x)).toBeLessThanOrEqual(ROOM.halfWidth - PLAYER_RADIUS + 1e-6);
    expect(run({ x: 0, z: 0 }, 0, -3).z).toBeGreaterThanOrEqual(ROOM.back + PLAYER_RADIUS);
    expect(run({ x: 0, z: 0 }, 0, 80, 1).z).toBeLessThanOrEqual(ROOM.front - PLAYER_RADIUS + 1e-6);
  });

  it('slides along an obstacle instead of sticking to it', () => {
    const slid = run({ x: 2.0, z: 3.4 }, 1.5, -1.5, 2);      // pushing into the right-hand desks while heading down the room
    expect(slid.x).toBeLessThan(2.75);
    expect(slid.z).toBeLessThan(3.4 - 2);
  });

  it('is stopped by the glass wall by the door except at the doorway', () => {
    expect(run({ x: -1.95, z: 5.8 }, 0, -2, 3).z).toBeGreaterThan(4.75);
    expect(run({ x: 0, z: 5.8 }, 0, -2, 3).z).toBeLessThan(4);
  });
});

describe('pointing', () => {
  it('picks the station a ray from the aisle runs into, and none for the wall behind the door', () => {
    for (const s of STATIONS) {
      const [cx, , cz] = chairAt(s);
      const origin: [number, number, number] = [0, 1.65, cz];
      const dir: [number, number, number] = [Math.sign(cx - origin[0]), -0.15, 0];
      expect(pickStation(origin, dir)?.seat).toBe(s.seat);
    }
    expect(pickStation([0, 1.65, 5.8], [0, 0, 1])).toBeNull();
  });

  it('finds the nearest station only within arm’s reach', () => {
    const s = STATIONS[4];
    const [x, , z] = standPoint(s);
    expect(nearStation(x, z)).toBe(s.seat);
    expect(nearStation(0, 5.8)).toBeNull();
  });
});

describe('the restrooms and the water cooler', async () => {
  const { DOORS, HALL, REST, RESTROOMS, STALLS, STALL_BLOCKS } = await import('../src/three/layout');
  const { afterCup, drained, EMPTY_AFTER, CUP } = await import('../src/three/water');
  const { keys, VISITOR_STALLS } = await import('../src/three/toilet');

  it('has a men\'s and a women\'s restroom, each walked into from the hall through its own door, but not into a cubicle', () => {
    const was = DOORS[0].open;
    DOORS[0].open = true;
    expect(RESTROOMS.map((r) => r.name)).toEqual(['Men', 'Women']);
    RESTROOMS.forEach((r, i) => {
      const d = DOORS[r.door];
      const through = run({ x: d.x, z: HALL.z1 - 0.6 }, 0, 1.5, 2);
      expect(through.z).toBeGreaterThan(REST.z0 + 0.5);
      expect(through.x).toBeGreaterThan(r.x0);
      expect(through.x).toBeLessThan(r.x1);
      const atStall = run(through, 0, 2, 3);
      expect(atStall.z).toBeLessThanOrEqual(STALL_BLOCKS[i].minZ - PLAYER_RADIUS + 1e-6);
    });
    const beside = run({ x: 3.6, z: HALL.z1 - 0.95 }, 0, 2, 2);   // the wall between the doors (in front of the armchairs is blocked anyway)
    expect(beside.z).toBeLessThan(HALL.z1);
    DOORS[0].open = was;
  });

  it('gives each restroom three cubicles inside its walls, and the visitor one near each door', () => {
    RESTROOMS.forEach((r, i) => {
      const mine = STALLS.filter((s) => s.room === i);
      expect(mine).toHaveLength(3);
      for (const s of mine) { expect(s.x - s.width / 2).toBeGreaterThanOrEqual(r.x0 - 1e-9); expect(s.x + s.width / 2).toBeLessThanOrEqual(r.x1 + 1e-9); }
    });
    expect(VISITOR_STALLS.map((i) => STALLS[i].room)).toEqual([0, 1]);
    for (const i of VISITOR_STALLS) {
      const k = keys(i);
      expect(k.seated.z).toBeGreaterThan(STALLS[i].front);
      expect(k.seated.y).toBeLessThan(k.inside.y);
      expect(k.out.z).toBeLessThan(STALLS[i].front);
    }
  });

  it('fills the water bar by a cup, runs it down over time and swaps an empty bottle', () => {
    expect(afterCup(0.2, 0.5).level).toBeCloseTo(0.2 + CUP);
    expect(afterCup(0.9, 0.5).level).toBe(1);
    expect(afterCup(0.5, 0.05).bottle).toBe(1);
    expect(drained(1, EMPTY_AFTER / 2)).toBeCloseTo(0.5);
    expect(drained(0.1, EMPTY_AFTER)).toBe(0);
  });
});
