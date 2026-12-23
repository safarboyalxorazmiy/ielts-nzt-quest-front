import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDay } from '../src/three/day';
import { burn, tank, useFuel } from '../src/three/fuel';
import { BOATS, castOff, floats, landing, leaveBoat, steer, useHelm } from '../src/three/helm';
import { pinAt } from '../src/three/journey';
import { AVENUES, CELL, deep, into, LAKE, landY, outOf, PIERS, rise, roadAt, shoreX, SPAN, standable, STREETS, SUPERCARS, walk } from '../src/three/layout';
import { FORMS, isClosed, ISLANDS, lengthOf, placeAt, PLACES, pumpAt, route, SIGHTS } from '../src/three/places';
import { pose } from '../src/three/pose';
import { FIT, fitness, SERVICES, useDesk } from '../src/three/services';
import { useSnacks } from '../src/three/snacks';
import { useWater } from '../src/three/water';
import { drivePlayer, free, useWheel } from '../src/three/wheel';
import '../src/three/shoreline';
import '../src/three/Towers';
import '../src/three/wild';

const DT = 1 / 60;
beforeEach(() => { vi.useFakeTimers(); Object.assign(pose, { x: 0, z: 5.8, yaw: 0, y: 0, level: 0, branch: null }); useDesk.getState().close(); });

describe('the businesses', () => {
  it('can each be walked into, up to the counter, unless closed: then no further than the door', () => {
    for (const p of PLACES) {
      const f = FORMS[p.kind]; if (p.kind === 'fuel') continue;
      let at = outOf(p, { x: f.at, z: -1.5 }); expect(standable(at.x, at.z), p.id).toBe(true);
      const on = outOf(p, { x: f.at, z: -0.5 }), dx = (on.x - at.x) * 0.05, dz = (on.z - at.z) * 0.05;
      for (let i = 0; i < 600; i++) at = walk(at, dx, dz);
      if (isClosed(p)) { expect(placeAt(at.x, at.z), p.id).toBe(-1); expect(into(p, at).z, p.id).toBeLessThan(0); continue; }
      expect(PLACES[placeAt(at.x, at.z)]?.id).toBe(p.id); expect(into(p, at).z, p.id).toBeGreaterThan(f.counter - 0.6);
    }
  });
  it('have something to offer, and never ask what the visitor can pay', () => {
    for (const p of PLACES) if (!['coffee', 'burger', 'chicken', 'fuel'].includes(p.kind)) expect(SERVICES[p.kind]!.offers.length, p.kind).toBeGreaterThan(0);
    useDesk.getState().open('market', 'Korzinka'); useWater.setState({ level: 0.1 });
    for (let i = 0; i < 500; i++) useDesk.getState().buy(0);
    expect(useWater.getState().level).toBeGreaterThan(0.7);
  });
  it('do what they say: a book to read, a session that makes them quicker, a night at the hotel', () => {
    useDesk.getState().open('books', 'Books'); useDesk.getState().buy(0); expect(useDesk.getState().word).not.toBeNull(); useDesk.getState().close();
    useDesk.getState().open('bank', 'Bank'); useDesk.getState().buy(0); expect(useDesk.getState().word).not.toBeNull(); expect(useDesk.getState().book[0][1]).toContain('money');
    useDesk.getState().open('gym', 'Gym'); useDesk.getState().buy(0); vi.advanceTimersByTime(2500); expect(fitness()).toBe(FIT.by);
    useSnacks.setState({ energy: 0.2 } as never); useDesk.getState().open('hotel', 'Hotel'); useDesk.getState().buy(0); vi.advanceTimersByTime(3000); expect(Math.abs(useDay.getState().h - 9)).toBeLessThan(0.2);
  });
  it('fill the tank of a car that stops by the pumps', () => {
    for (const p of PLACES.filter((q) => q.kind === 'fuel')) {
      const at = outOf(p, { x: 0, z: ISLANDS[0][1] }); expect(pumpAt(at.x, at.z)).toBeGreaterThanOrEqual(0); expect(free({ ...SUPERCARS[0], ...at, yaw: (p.turn * Math.PI) / 2 }), p.id).toBe(true);
      tank[0] = 0.2; for (let t = 0; t < 8; t += DT) burn(0, at.x, at.z, 0, DT); expect(tank[0]).toBe(1); expect(useFuel.getState().filling).toBe(false);
    }
  });
});

describe('the map', () => {
  it('leads to every place on it, along the roads, and never into a wall or the water', () => {
    for (const s of SIGHTS) {
      expect(standable(s.x, s.z), s.id).toBe(true); expect(deep(s.x, s.z), s.id).toBe(false);
      const way = route({ x: 5, z: -30 }, s); expect(way.at(-1)).toMatchObject({ x: s.x, z: s.z }); expect(lengthOf(way)).toBeLessThan(3000);
    }
    expect(new Set(SIGHTS.map((s) => s.id)).size).toBe(SIGHTS.length);
  });
  it('drops a pin only where somebody can stand', () => {
    for (const [x, z] of [[-328, 0], [STREETS[1], 30], [LAKE.x + LAKE.a - 8, LAKE.z], [0, AVENUES[0]]]) { const p = pinAt(x, z)!; expect(p).not.toBeNull(); expect(standable(p.x, p.z) && !roadAt(p.x, p.z) && !deep(p.x, p.z)).toBe(true); }
  });
});

describe('the open country', () => {
  it('has no edge: a car drives on past where the map once ended, every way', () => {
    const c = SUPERCARS[0], was = { ...c };
    for (const [x, z, yaw] of [[500, AVENUES[2] + 4.8, Math.PI / 2], [-560, AVENUES[1] - 4.8, -Math.PI / 2], [STREETS[1] - 4.8, 560, 0], [STREETS[2] + 4.8, -560, Math.PI]]) {
      Object.assign(c, { x, z, yaw, v: 28, steer: 0, ready: true }); useWheel.setState({ car: 0, phase: 'driving' }); tank[0] = 1;
      for (let t = 0; t < 75; t += 1 / 30) drivePlayer(1 / 30, 1, 0, false);
      expect(Math.hypot(c.x - x, c.z - z)).toBeGreaterThan(CELL); expect(c.v).toBeGreaterThan(20);
    }
    useWheel.setState({ car: null }); Object.assign(c, was);
  }, 30_000);   // five minutes at the wheel
  it('can be walked over ten kilometres out', () => { let p = { x: -10_000, z: 9_000 }; for (let i = 0; i < 40 && !standable(p.x, p.z); i++) p.x += 1; const q = walk(p, 0.5, 0); expect(q.x).toBeGreaterThan(p.x); });
});

describe('the water', () => {
  it('stops people and cars, but not on the piers and bridges', () => {
    expect(standable(shoreX(300) + 20, 300)).toBe(false); expect(standable(LAKE.x, LAKE.z)).toBe(false); expect(free({ ...SUPERCARS[0], x: shoreX(300) + 20, z: 300 })).toBe(false);
    for (const p of PIERS) expect(standable((p.minX + p.maxX) / 2, (p.minZ + p.maxZ) / 2)).toBe(true);
  });
  it('has a footbridge right over the lake', () => {
    const f = PIERS[3]; let p = { x: (f.minX + f.maxX) / 2, z: f.minZ - 2 }, top = 0; for (let i = 0; i < 1300; i++) { p = walk(p, 0, 0.1); top = Math.max(top, landY(p.x, p.z)); }
    expect(p.z).toBeGreaterThan(f.maxZ); expect(top).toBeGreaterThan(3.5);
  });
  it('has a bridge whose road climbs and comes down without a step', () => {
    let steepest = 0; for (let x = SPAN.x0 - 5; x < SPAN.x1 + 5; x += 0.5) steepest = Math.max(steepest, Math.abs(rise(x + 0.5, SPAN.z) - rise(x, SPAN.z)) / 0.5);
    expect(steepest).toBeLessThan(0.12); expect(rise((SPAN.x0 + SPAN.x1) / 2, SPAN.z)).toBe(SPAN.high);
  });
  it('carries every boat, under the bridge too, and lets them out only at the shore', () => {
    for (const b of BOATS) expect(floats(b), b.name).toBe(true);
    const b = BOATS[0], was = { ...b }, mid = (SPAN.x0 + SPAN.x1) / 2;
    expect(landing(b)).not.toBeNull();
    Object.assign(b, { x: mid, z: SPAN.z + 60, yaw: Math.PI, v: 0 }); castOff(0); expect(landing(b)).toBeNull();
    for (let t = 0; t < 12; t += DT) steer(DT, 1, 0); expect(b.z).toBeLessThan(SPAN.z - 40);
    Object.assign(b, { x: shoreX(300) + 40, z: 300, yaw: -Math.PI / 2, v: 0 }); for (let t = 0; t < 12; t += DT) steer(DT, 1, 0);
    expect(b.x).toBeGreaterThan(shoreX(300)); expect(floats(b)).toBe(true);
    leaveBoat(); expect(useHelm.getState().boat).toBeNull(); Object.assign(b, was);
  });
});
