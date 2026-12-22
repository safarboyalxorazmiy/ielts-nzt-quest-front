import { beforeEach, describe, expect, it, vi } from 'vitest';
import { drank, rush, RUSH, TOO_MANY } from '../src/three/coffee';
import { cabAt, DOORS, LIFT_BUTTONS, LIFT_PANEL, ENTRANCE, floorAt, FRONT_DOOR, HALL, inGarden, LIFTS, onTerrace, PORTAL, SHAFT, STAIRS, TERRACE_DOOR, UP, walk } from '../src/three/layout';
import { buttonAt, callLift, pressButton, rideLift, updateLifts } from '../src/three/lifts';
import { isNewYear, launch, MOST, rockets, updateFireworks } from '../src/three/rockets';

type Who = { x: number; z: number; level: number };
/** Walks as the player does, changing floor past half way up. */
const go = (w: Who, dx: number, dz: number, n: number): Who => {
  let { x, z, level } = w;
  for (let i = 0; i < n; i++) { ({ x, z } = walk({ x, z }, dx, dz, level)); const y = floorAt(x, z, level); if (y > 0.01 && y < UP - 0.01) level = y > UP / 2 ? 1 : 0; }
  return { x, z, level };
};
beforeEach(() => { DOORS[0].open = true; LIFTS.forEach((l, i) => Object.assign(l, { pos: i, target: i, door: 0, hold: 0, shut: false })); });

describe('the entrance lobby', () => {
  it('leads from the hall straight out to the street', () => {
    const out = go({ x: PORTAL.x, z: HALL.z0 + 0.6, level: 0 }, 0, -0.05, 220);
    expect(out.z).toBeLessThan(FRONT_DOOR.z); expect(inGarden(out.x, out.z)).toBe(true);
  });
  it('has stairs up to the lounge, and a door from there to the roof', () => {
    const foot = { x: (STAIRS.x0 + STAIRS.x1) / 2, z: -0.6, level: 0 };
    const top = go(foot, 0, 0.05, 125);
    expect(top.level).toBe(1); expect(floorAt(top.x, top.z, 1)).toBe(UP);
    const roof = go({ ...top, z: TERRACE_DOOR.z }, -0.05, 0, 60);
    expect(onTerrace(roof.x, roof.z)).toBe(true);
    expect(go(go(roof, 0.05, 0, 60), 0, -0.05, 130).level).toBe(0);   // and down again
  });
  it('does not let anyone walk under the stairs, off the roof or down the stairwell', () => {
    expect(go({ x: 7.2, z: 3, level: 0 }, -0.05, 0, 60).x).toBeGreaterThan(STAIRS.x1);
    expect(go({ x: 7.2, z: 3, level: 1 }, -0.05, 0, 60).x).toBeGreaterThan(STAIRS.x1);
    expect(onTerrace(...(Object.values(go({ x: 0, z: 0, level: 1 }, -0.05, 0.05, 400)).slice(0, 2) as [number, number]))).toBe(true);
  });
});

describe('the lifts', () => {
  it('has a panel whose buttons are picked by looking at them', () => {
    const eye = { x: LIFT_PANEL.x - 0.2, y: 1.6, z: LIFTS[0].z + 0.2 };
    LIFTS[0].pos = LIFTS[0].target = 0;
    for (const b of LIFT_BUTTONS) expect(buttonAt(0, eye, { x: LIFT_PANEL.x + b.x - eye.x, y: LIFT_PANEL.y + b.y - eye.y, z: LIFTS[0].z + LIFT_PANEL.off - eye.z })).toBe(b.id);
    expect(buttonAt(0, eye, { x: 1, y: 0, z: 0 })).toBeNull();
  });
  it('goes where its buttons say, and opens and shuts its doors', () => {
    const who: Who = { x: SHAFT.minX + 0.9, z: LIFTS[0].z, level: 0 }, l = LIFTS[0];
    l.pos = l.target = 0; l.door = 1;
    pressButton(0, 'close'); run(who, 2); expect(l.door).toBe(0);
    pressButton(0, 'open'); run(who, 1); expect(l.door).toBe(1);
    pressButton(0, '0'); run(who, 1); expect(l).toMatchObject({ pos: 0, door: 1 });
    pressButton(0, '1'); run(who, 6); expect(l).toMatchObject({ pos: 1, door: 1 });
    pressButton(0, '0'); run(who, 6); expect(who.level).toBe(0);
  });
  const run = (who: Who, s: number) => { for (let i = 0; i < s * 60; i++) { updateLifts(1 / 60, who); const c = cabAt(who.x, who.z); if (c >= 0) who.level = LIFTS[c].pos > 0.5 ? 1 : 0; } };
  it('come when called, open, and carry the visitor up', () => {
    const who: Who = { x: SHAFT.minX - 0.8, z: LIFTS[0].z, level: 0 };
    expect(go(who, 0.05, 0, 40).x).toBeLessThan(SHAFT.minX);        // shut
    callLift(0, 0); run(who, 1);
    Object.assign(who, go(who, 0.05, 0, 40));
    expect(cabAt(who.x, who.z)).toBe(0);
    rideLift(0); run(who, 6);
    expect(who.level).toBe(1); expect(LIFTS[0].door).toBe(1);
    expect(go(who, -0.05, 0, 40).x).toBeLessThan(SHAFT.minX);
  });
  it('are called down from upstairs, and never shut on or leave with somebody in the doorway', () => {
    const who: Who = { x: SHAFT.minX, z: LIFTS[0].z, level: 0 };
    LIFTS[0].door = 1; callLift(0, 1); run(who, 8);
    expect(LIFTS[0]).toMatchObject({ pos: 0, door: 1 });
    who.x = SHAFT.minX - 1; run(who, 8);
    expect(LIFTS[0].pos).toBe(1);
  });
  it('stand clear of the lobby walls', () => { expect(SHAFT.minZ).toBeGreaterThan(ENTRANCE.z0 + 1); });
});

describe('fireworks', () => {
  it('go up by themselves after dark but not by day, and never too many at once', () => {
    rockets.length = 0;
    for (let t = 0; t < 60; t += 0.1) updateFireworks(t, false, new Date(2026, 11, 22, 12));
    expect(rockets).toHaveLength(0);
    let most = 0;
    for (let t = 60; t < 160; t += 0.1) { updateFireworks(t, true, new Date(2026, 11, 22, 22)); most = Math.max(most, rockets.length); }
    expect(most).toBeGreaterThan(2);
    for (let i = 0; i < 40; i++) launch(200, [0, 0, 0], [0, 9, 0]);
    expect(rockets.length).toBeLessThanOrEqual(MOST);
  });
  it('greet the new year at midnight', () => {
    expect(isNewYear(new Date(2027, 0, 1, 0, 0, 5))).toBe(true);
    expect(isNewYear(new Date(2026, 11, 31, 23, 59))).toBe(false);
    expect(isNewYear(new Date(2027, 0, 1, 0, 20))).toBe(false);
  });
});

it('three coffees close together are too many, and it wears off', () => {
  vi.useFakeTimers();
  expect(drank(1000)).toBe(1); expect(rush(1001)).toBe(0);
  expect(drank(500_000)).toBe(1);                       // the first was long ago
  drank(501_000); expect(rush(501_001)).toBe(0);
  expect(drank(502_000)).toBe(TOO_MANY);
  expect(rush(502_001)).toBe(1); expect(rush(502_000 + RUSH + 1)).toBe(0);
  vi.useRealTimers();
});
