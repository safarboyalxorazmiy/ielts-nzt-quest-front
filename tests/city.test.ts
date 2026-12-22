import { beforeEach, describe, expect, it } from 'vitest';
import { parties, places } from '../src/three/crowd';
import { throughDoor } from '../src/three/doorways';
import { guestNow, letOut, LOOK, lookedAt, mind } from '../src/three/guest';
import { AVENUES, BRANCHES, BUILDINGS, HALL, inCar, PORTAL, walk, within, atDoor, roadAt, standable, STREETS, SUPERCARS, TRAFFIC } from '../src/three/layout';
import { BAYS, inLot, LOTS, PARKED } from '../src/three/parking';
import { abroad, pose, site } from '../src/three/pose';
import { lamps, trees } from '../src/three/roadPlan';
import { about, cars, drive, everyCar, light, MODELS, placeOf, WAYS } from '../src/three/roadRules';
import { free } from '../src/three/wheel';
import '../src/three/Towers';

const DT = 1 / 60;
describe('the city', () => {
  it('has five more centers, no two alike, each with a clear way to its door', () => {
    expect(new Set(BRANCHES.map((b) => b.style)).size).toBe(5);
    for (const b of BRANCHES) for (let d = 0.6; d < 5; d += 0.25) { const at = atDoor(b, d); expect(standable(at.x, at.z)).toBe(true); }
  });
  it('keeps buildings, lamps and trees off the roads', () => {
    for (const b of BUILDINGS) for (const [x, z] of [[b.minX, b.minZ], [b.maxX, b.maxZ], [(b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2]]) expect(roadAt(x, z)).toBe(false);
    for (const p of [...lamps, ...trees]) { expect(roadAt(p.x, p.z)).toBe(false); expect(inLot(p.x, p.z)).toBe(false); }
  });
  it('does not stop for whoever is up against the back of a car or a bus', () => {
    const you = { x: 700, z: AVENUES[2] }; for (let i = 0; i < 60; i++) drive(DT, [], you);
    for (const c of [about.find((q) => q.kind === 2)!, about.find((q) => q.kind === 0)!]) {
      const from = c.x, { dir } = WAYS[c.lane], p = placeOf(c); let gone = 0;
      for (let i = 0; i < 60 * 40 && gone < 20; i++) { drive(DT, [{ x: c.x - dir * (c.long / 2 + 0.1), z: p.z }], you); gone = Math.abs(c.x - from); }
      expect(gone).toBeGreaterThanOrEqual(20);
    }
  });
  it('never shows green both ways, and stops the traffic at red', () => {
    for (let t = 0; t < 120; t += 0.25) expect(light('x', t) === 'red' || light('z', t) === 'red').toBe(true);
    const you = { x: STREETS[2], z: AVENUES[3] }; let moved = 0;
    for (let i = 0; i < 60 * 90; i++) {
      drive(DT, [], you);
      for (const c of about) { if (c.v > 1) moved++; for (const o of about) if (o !== c && o.lane === c.lane) expect(Math.abs(o.x - c.x)).toBeGreaterThan((o.long + c.long) / 2 - 0.3); }
    }
    expect(moved).toBeGreaterThan(1000); expect(about.length).toBeGreaterThan(cars.length);
    for (const c of about) { const p = placeOf(c); expect(roadAt(p.x, p.z)).toBe(true); expect(WAYS[c.lane]).toBeDefined(); }
  });
  it('drives every make', () => { for (const [i] of MODELS.entries()) expect(everyCar.some((c) => c.kind === 0 && c.model === i)).toBe(true); });
});

describe('the car parks', () => {
  beforeEach(() => { TRAFFIC.length = 0; });
  it('stand beside three centers, clear of every building', () => {
    expect(LOTS.length).toBe(4); for (const c of SUPERCARS) { expect(inLot(c.x, c.z)).toBe(true); expect(free(c)).toBe(true); expect(LOTS[0].of).toBe(null); }
    for (const l of LOTS) expect(BUILDINGS.some((b) => b.minX < l.x1 && b.maxX > l.x0 && b.minZ < l.z1 && b.maxZ > l.z0)).toBe(false);
  });
  it('can be driven into from the road, and have free bays to stop in', () => {
    const c = SUPERCARS[0], was = { ...c };
    LOTS.forEach((l, lot) => {
      const x = (l.way.x0 + l.way.x1) / 2;
      for (let z = l.way.z0 - 2; z < (l.z0 + l.z1) / 2; z += 0.25) { Object.assign(c, { x, z, yaw: 0 }); expect(free(c)).toBe(true); }
      const empty = BAYS.filter((b) => b.lot === lot && !PARKED.some((p) => Math.hypot(p.x - b.x, p.z - b.z) < 1));
      expect(empty.length).toBeGreaterThan(5); expect(empty.length).toBeLessThan(BAYS.length / 3);
      for (const b of empty) { Object.assign(c, { x: b.x, z: b.z, yaw: b.yaw }); expect(free(c)).toBe(true); }
    });
    const p = PARKED[0]; Object.assign(c, { x: p.x, z: p.z, yaw: p.yaw }); expect(free(c)).toBe(false); expect(standable(p.x, p.z)).toBe(false);
    Object.assign(c, was);
  });
});

describe('a branch door', () => {
  it('leads into the rooms of the center it belongs to, on foot, and out again at the same place', () => {
    for (const [i, b] of BRANCHES.entries()) {
      const at = atDoor(b, 2); Object.assign(pose, { x: at.x, z: at.z, yaw: at.yaw, y: 0, level: 0, branch: null }); expect(site()).toBe(i);
      const go = (n: number) => { for (let k = 0; k < n; k++) { const yaw = pose.yaw, q = walk(pose, -Math.sin(yaw) * 0.05, -Math.cos(yaw) * 0.05, 0, pose.branch); pose.x = q.x; pose.z = q.z; const was = { x: abroad.x, z: abroad.z }; throughDoor(); expect(Math.hypot(abroad.x - was.x, abroad.z - was.z)).toBeLessThan(0.001); } };
      go(80); expect(pose.branch).toBe(i); expect(within(b, pose.x, pose.z)).toBe(true); expect(site()).toBe(i);
      pose.yaw += Math.PI; go(90); expect(pose.branch).toBe(null); expect(Math.hypot(pose.x - at.x, pose.z - at.z)).toBeLessThan(2);
    }
  });
  it('has a way from it through the lobby to the exam hall', () => {
    for (const [i, b] of BRANCHES.entries()) {
      const d = b.lobby.door, from = d.side === 'front' ? { x: d.at, z: b.lobby.z0 + 0.6 } : { x: b.lobby.x1 - 0.6, z: d.at }, seen = new Set<string>(), todo = [from]; let there = false;
      while (todo.length && !there) { const p = todo.pop()!, key = `${Math.round(p.x * 4)},${Math.round(p.z * 4)}`; if (seen.has(key)) continue; seen.add(key); there = Math.hypot(p.x - PORTAL.x, p.z - HALL.z0 - 1) < 0.5; for (const [x, z] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) { const q = walk(p, x, z, 0, i); if (within(b, q.x, q.z) && Math.hypot(q.x - p.x, q.z - p.z) > 0.2) todo.push(q); } }
      expect(there, b.name).toBe(true);
    }
  });
});

describe('a passenger', () => {
  it('gets in when looked at, rides along, and is let out on foot', () => {
    const c = SUPERCARS[0], was = { ...c }, party = parties[0], q = places(party)[0];
    Object.assign(c, { x: q.x, z: q.z - 5, yaw: Math.PI / 2, v: 0, ready: true });
    Object.assign(pose, { x: c.x, z: c.z, yaw: Math.PI, level: 0 });
    const who = lookedAt(pose, Math.atan2(-(q.x - pose.x), -(q.z - pose.z)))!; expect(who).not.toBeNull();
    pose.yaw = Math.atan2(-(q.x - pose.x), -(q.z - pose.z));
    for (let t = 0; t < LOOK.hold * 0.8; t += DT) mind(DT, c, true); expect(guestNow()).toBe(null);
    for (let t = 0; t < 1; t += DT) mind(DT, c, true); expect(guestNow()?.phase).toBe('coming');
    for (let t = 0; t < 15 && guestNow()?.phase === 'coming'; t += DT) { mind(DT, c, true); const g = guestNow()!; if (g.phase === 'coming') expect(inCar(c, g.x, g.z)).toBe(false); }
    expect(guestNow()?.phase).toBe('in');
    c.x += 30; mind(DT, c, true); expect(Math.hypot(guestNow()!.x - c.x, guestNow()!.z - c.z)).toBeLessThan(1);
    expect(letOut(c)).toBe(true); expect(guestNow()?.phase).toBe('leaving'); expect(inCar(c, guestNow()!.x, guestNow()!.z)).toBe(false);
    Object.assign(c, was);
  });
});
