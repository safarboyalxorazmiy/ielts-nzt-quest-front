import { BoxGeometry, InstancedMesh, Mesh, MeshBasicMaterial } from 'three';
import { joinable } from '../src/three/Bake';
import { beforeEach, describe, expect, it } from 'vitest';
import { places, parties, stroll } from '../src/three/crowd';
import { BINS, BUS_STOPS, CITY, COUNTER_Z, CROSSING, floorAt, GARDEN, GATE, GROUND, inGarden, inStreet, KIOSK, LANES, outdoors, shopAt, SHELTER, SHOP_DOORS, STREET_BENCHES, TRAFFIC, walk } from '../src/three/layout';
import { cars, clear, drive, DWELL } from '../src/three/roadRules';
import { BRANDS } from '../src/three/packs';
import { cigarettes, MENU, PACK, som, useShop } from '../src/three/shop';

const go = (from: { x: number; z: number }, dx: number, dz: number, n = 800) => { let p = from; for (let i = 0; i < n; i++) p = walk(p, dx, dz); return p; };

describe('the street', () => {
  beforeEach(() => { TRAFFIC.length = 0; });
  it('is reached through the gate, or over the fence', () => {
    const out = go({ x: GATE.x, z: -20 }, 0, -0.05, 140);
    expect(inStreet(out.x, out.z)).toBe(true); expect(inGarden(out.x, out.z)).toBe(false); expect(outdoors(out.x, out.z)).toBe(true);
    expect(go({ x: -8, z: -20 }, 0, -0.05).z).toBeLessThan(GARDEN.z0 - 1);
    expect(floorAt(-8, GARDEN.z0, 0)).toBeGreaterThan(GROUND + 0.5); expect(floorAt(GATE.x, GARDEN.z0, 0)).toBe(GROUND);   // stepped over, but not at the gate
  });
  it('leads over the crossing and into each shop, as far as the counter', () => {
    const across = go({ x: GATE.x, z: -20 }, 0, -0.05);
    expect(shopAt(across.x, across.z)).toBe(1);
    SHOP_DOORS.forEach((d, i) => { const p = go({ x: d.x, z: CITY.shops + 1 }, 0, -0.05, 300); expect(shopAt(p.x, p.z)).toBe(i); expect(p.z).toBeGreaterThan(COUNTER_Z); });
    expect(outdoors(across.x, across.z)).toBe(false);
  });
  it('has a road a kerb lower than its pavements, and no end to walk into', () => {
    expect(floorAt(CROSSING.x, LANES[1].z, 0)).toBeLessThan(floorAt(CROSSING.x, CITY.kerb + 1, 0));
    expect(floorAt(CROSSING.x, CITY.kerb + 1, 0)).toBe(GROUND);
    expect(go({ x: 0, z: CITY.kerb + 2.5 }, 0.06, 0, 1500).x).toBeGreaterThan(80);
    expect(go({ x: KIOSK.maxX + 1, z: (KIOSK.minZ + KIOSK.maxZ) / 2 }, -0.05, 0).x).toBeGreaterThan(KIOSK.maxX);
  });
});

describe('the traffic', () => {
  const run = (seconds: number, people: { x: number; z: number }[]) => { for (let i = 0; i < seconds * 60; i++) drive(1 / 60, people); };
  it('keeps moving, and nobody drives into anybody', () => {
    for (let i = 0; i < 3600; i++) {
      drive(1 / 60, []);
      if (i % 60) continue;
      for (const a of cars) for (const b of cars) if (a !== b && a.lane === b.lane) expect(Math.abs(a.x - b.x)).toBeGreaterThan((a.long + b.long) / 2);
    }
    const from = cars.map((c) => c.x); let went = cars.map(() => 0);
    for (let i = 0; i < 2400; i++) { drive(1 / 60, []); went = went.map((w, k) => w + Math.abs(cars[k].v) / 60); }
    expect(from).toHaveLength(cars.length); expect(Math.min(...went)).toBeGreaterThan(100);
  });
  it('stops for somebody at the crossing, and drives on after them', () => {
    run(20, [{ x: CROSSING.x, z: CITY.kerb + 0.5 }]);
    expect(cars.some((c) => c.v === 0)).toBe(true); expect(clear()).toBe(true);
    for (const c of cars) expect(Math.abs(c.x - CROSSING.x)).toBeGreaterThan(CROSSING.width / 2 + c.long / 2);
    let went = cars.map(() => 0);
    for (let i = 0; i < 40 * 60; i++) { drive(1 / 60, []); went = went.map((w, k) => w + cars[k].v / 60); }
    expect(Math.min(...went)).toBeGreaterThan(60);   // every one of them, those behind a bus at its stop too
  });
  it('stops short of somebody standing in a lane', () => {
    for (let i = 0; i < 1200 && cars.some((c) => c.lane === 0 && Math.abs(c.x + 10) < 30); i++) drive(1 / 60, []);   // stepping out in a gap
    run(25, [{ x: -10, z: LANES[0].z }]);
    for (const c of cars.filter((q) => q.lane === 0)) expect(Math.abs(c.x + 10)).toBeGreaterThan(c.long / 2 + 0.4);
    run(15, []);
  });
});

describe('the buses', () => {
  it('pull in at their stop, stand there, and go on', () => {
    for (const stop of BUS_STOPS) {
      const bus = cars.find((c) => c.kind === 2 && c.lane === stop.lane)!;
      let stood = 0, left = false;
      for (let i = 0; i < 90 * 60 && !left; i++) { drive(1 / 60, []); if (bus.v === 0) { stood += 1 / 60; expect(Math.abs(bus.x - stop.x)).toBeLessThan(0.6); } else if (stood > 1 && Math.abs(bus.x - stop.x) > 15) left = true; }
      expect(stood).toBeGreaterThan(DWELL - 0.5); expect(left).toBe(true);
    }
  });
});

describe('the people outside', () => {
  it('wait at the kerb until it is clear', () => {
    const p = { ...parties[2], i: 2, wait: 0, x: CROSSING.x - 0.6, z: CITY.farKerb - 0.7 };
    for (let i = 0; i < 300; i++) stroll(p, 1 / 60, null, () => false);
    expect(p.z).toBeCloseTo(CITY.farKerb - 0.7, 1);
    for (let i = 0; i < 300; i++) stroll(p, 1 / 60, null, () => true);
    expect(p.z).toBeGreaterThan(CITY.farKerb);
  });
  it('do not walk through the visitor, and couples walk side by side', () => {
    const p = { ...parties[0], x: 0, z: parties[0].route[1].z, i: 1, wait: 0 }, you = { x: 2, z: p.z };
    for (let i = 0; i < 600; i++) stroll(p, 1 / 60, you);
    expect(p.x).toBeLessThan(1.2);
    const [a, b] = places({ ...p, amp: 1 });
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(0.58, 2);
  });
  it('keep off the shelter, the benches and the bins', () => {
    const boxes = [SHELTER, ...[...STREET_BENCHES, ...BINS].map((b) => ({ minX: b.x - 0.3, maxX: b.x + 0.3, minZ: b.z - 0.25, maxZ: b.z + 0.25 }))];
    for (const party of parties) { const p = { ...party }; for (let i = 0; i < 60 * 150; i++) { stroll(p, 1 / 60, null, () => true); for (const q of places(p)) expect(boxes.some((b) => q.x > b.minX && q.x < b.maxX && q.z > b.minZ && q.z < b.maxZ)).toBe(false); } }
  });
  it('keep off the kiosk on their walks', () => {
    for (const party of parties) {
      const p = { ...party };
      for (let i = 0; i < 60 * 150; i++) { stroll(p, 1 / 60, null, () => true); expect(p.x > KIOSK.minX && p.x < KIOSK.maxX && p.z > KIOSK.minZ && p.z < KIOSK.maxZ).toBe(false); }
    }
  });
});

describe('the kiosk and the shops', () => {
  beforeEach(() => useShop.setState({ brand: 0, left: 0, spare: [], lighter: null, adult: false, kiosk: null }));
  it('asks how old the visitor is before it sells anything', () => {
    useShop.getState().ask(); expect(useShop.getState().kiosk).toBe('age');
    useShop.getState().answer(false); expect(useShop.getState().kiosk).toBe(null); expect(cigarettes(useShop.getState())).toBe(0);
    useShop.getState().ask(); expect(useShop.getState().kiosk).toBe('age');
    useShop.getState().answer(true); expect(useShop.getState().kiosk).toBe('sell');
  });
  it('sells packets of twenty, as many as anybody likes: pocket money never runs out', () => {
    expect(PACK).toBe(20);
    useShop.getState().buyPack(1); expect(useShop.getState()).toMatchObject({ brand: 1, left: 20, spare: [] });
    for (let i = 0; i < 100; i++) useShop.getState().buyPack(i % BRANDS.length);
    expect(cigarettes(useShop.getState())).toBe(101 * PACK);
  });
  it('smokes from the packet just chosen, and goes back to the one put away', () => {
    useShop.getState().buyPack(0); useShop.getState().takeOne(); useShop.getState().buyPack(2);
    expect(useShop.getState()).toMatchObject({ brand: 2, left: PACK, spare: [{ brand: 0, left: PACK - 1 }] });
    for (let i = 0; i < PACK; i++) expect(useShop.getState().takeOne()).toBe(true);
    useShop.getState().takeOne(); expect(useShop.getState()).toMatchObject({ brand: 0, left: PACK - 2, spare: [] });
    useShop.setState({ left: 0 }); expect(useShop.getState().takeOne()).toBe(false);
  });
  it('sells lighters, and the last one bought is the one to use', () => { useShop.getState().buyLighter(0); useShop.getState().buyLighter(3); expect(useShop.getState().lighter).toBe(3); });
  it('has a price for each shop, written the local way', () => { expect(MENU).toHaveLength(SHOP_DOORS.length); expect(som(38000)).toBe('38 000 som'); expect(som(100000)).toBe('100 000 som'); });
});

describe('joining meshes', () => {
  it('leaves alone what is drawn many times over: benches, bins, doors', () => {
    const g = new BoxGeometry(), m = new MeshBasicMaterial();
    expect(joinable(new Mesh(g, m))).toBe(true); expect(joinable(new InstancedMesh(g, m, 3))).toBe(false); expect(joinable(new Mesh(g, [m]))).toBe(false);
  });
});
