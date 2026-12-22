import { beforeEach, describe, expect, it } from 'vitest';
import { CAFE, DOORS, EXAM_SHELL, EXIT, GARDEN, GROUND, inGarden, OBSTACLES, ROOM, SNOWMAN, walk } from '../src/three/layout';
import { type Ball, fly, SNOWMAN_STAGES, useSnow } from '../src/three/snow';

const go = (from: { x: number; z: number }, dx: number, dz: number, n = 600) => { let p = from; for (let i = 0; i < n; i++) p = walk(p, dx, dz); return p; };
const land = (b: Ball, stage = 0) => { for (let i = 0; i < 300; i++) { const n = fly(b, 1 / 60, stage); if (n) return n; } return null; };

describe('the snowy garden', () => {
  beforeEach(() => useSnow.setState({ stage: 0 }));
  it('is reached through the café door, not through its walls and windows', () => {
    DOORS[0].open = true;
    const out = go({ x: EXIT.x, z: CAFE.z0 + 1 }, 0, -0.05, 60);
    expect(inGarden(out.x, out.z)).toBe(true);
    expect(go({ x: -7.6, z: CAFE.z0 + 0.5 }, 0, -0.05).z).toBeGreaterThan(CAFE.z0);         // the café's window
    expect(go({ x: 0, z: ROOM.back + 0.6 }, 0, -0.05).z).toBeGreaterThan(ROOM.back);        // the big window
    expect(go({ x: -10, z: -2 }, 0.05, 0).x).toBeLessThan(EXAM_SHELL.minX);                 // the exam room's side
  });
  it('goes round to the street in front of the big window, and can be left over the fence', () => {
    const corner = go({ x: -6.2, z: 5 }, 0, -0.05, 380), front = go(corner, 0.05, 0, 130);
    expect(front.x).toBeGreaterThan(-1); expect(front.z).toBeLessThan(ROOM.back);
    expect(go({ x: -11, z: -14 }, -0.05, 0).x).toBeLessThan(GARDEN.x0 - 1);   // over the fence and away
    expect(go({ x: -8, z: -18 }, 0, -0.05).z).toBeLessThan(GARDEN.z0 - 1);
  });
  it('leaves nothing standing in the way out', () => {
    expect(OBSTACLES.some((o) => EXIT.x > o.minX - 0.6 && EXIT.x < o.maxX + 0.6 && EXIT.z > o.minZ - 1.5 && EXIT.z < o.maxZ + 1.5)).toBe(false);
  });
  it('lands snowballs on the ground, on walls and on the snowman', () => {
    expect(land({ p: [-9, 1.6, -2], v: [0, 1, -5], live: true })).toEqual([0, 1, 0]);
    const wall: Ball = { p: [-7, 1.6, 0], v: [13, 1, 0], live: true };
    expect(land(wall)).toEqual([-1, 0, 0]);
    expect(wall.p[0]).toBeCloseTo(EXAM_SHELL.minX, 1);
    expect(wall.live).toBe(false);
    const at = (): Ball => ({ p: [SNOWMAN.x + 3, 1, SNOWMAN.z], v: [-13, 1, 0], live: true });
    expect(land(at(), 3)![0]).toBeGreaterThan(0.7);
    const past = at(); land(past, 0);
    expect(past.p[1]).toBeCloseTo(GROUND, 0);
  });
  it('builds the snowman a piece at a time and then stops', () => {
    for (let i = 1; i <= SNOWMAN_STAGES + 2; i++) { useSnow.getState().build(); expect(useSnow.getState().stage).toBe(Math.min(i, SNOWMAN_STAGES)); }
  });
});
