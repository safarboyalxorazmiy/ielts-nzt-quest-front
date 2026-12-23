import { beforeEach, describe, expect, it } from 'vitest';
import { BUILDINGS, BUS_STOPS, CAR_HALF, CITY, CROSSING, inCar, inGarden, LANES, onRoad, OBSTACLES, outdoors, standable, SUPERCARS, TRAFFIC } from '../src/three/layout';
import { carried } from '../src/three/carried';
import { useShop } from '../src/three/shop';
import { smoke, takeOut, updateSmoke } from '../src/three/smoke';
import { carAt, driving, drivePlayer, free, getIn, getOut, leaveCar, outline, TOP_SPEED, touches, useWheel } from '../src/three/wheel';
import { places, parties, stroll } from '../src/three/crowd';
import { PARKED } from '../src/three/parking';
import { tank } from '../src/three/fuel';
import { pose } from '../src/three/pose';
import { board, busAt, carry, dropRide, landing, ring, riding, useRide } from '../src/three/ride';
import { cars, drive } from '../src/three/roadRules';

const DT = 1 / 60;
const tick = (n = 1) => { for (let i = 0; i < n; i++) { drive(DT, []); carry(DT, 0, 0); } };
const until = (done: () => boolean, seconds = 120) => { for (let i = 0; i < seconds * 60 && !done(); i++) tick(); expect(done()).toBe(true); };
/** Waits on the pavement for a bus at stop `s`, and gets on. */
function getOn(s: (typeof BUS_STOPS)[number]) {
  const { dir } = LANES[s.lane], bus = cars.findIndex((c) => c.kind === 2 && c.lane === s.lane), c = cars[bus];
  until(() => c.v > 1); until(() => c.v === 0 && c.stood > 0);
  const p = landing(c, 0); Object.assign(pose, { x: p.x, z: p.z, y: 0, level: 0 });
  expect(busAt(pose, dir)).toBe(null);   // looking away from it
  const at = busAt(pose, -dir)!; expect(at.bus).toBe(bus);
  board(at); until(() => useRide.getState().phase === 'riding', 3);
  return c;
}

describe('riding the bus', () => {
  beforeEach(() => dropRide());
  it('is boarded at each stop, and carries the visitor along', () => {
    for (const s of BUS_STOPS) {
      const c = getOn(s); until(() => c.v > 8);
      for (let i = 0; i < 300; i++) { tick(); expect(Math.abs(pose.x - c.x)).toBeLessThan(5); expect(Math.abs(pose.z - LANES[c.lane].z)).toBeLessThan(0.3); }
      expect(pose.y).toBeGreaterThan(CITY.road + 0.3); dropRide();
    }
  });
  it('lets them off where they ask, on the pavement and clear of the crossing, and drives on', () => {
    for (const s of BUS_STOPS) for (const wait of [2, 6, 14]) {
      const c = getOn(s); until(() => c.v > 5); tick(wait * 60);
      until(() => { ring(); return useRide.getState().asked || !riding() || useRide.getState().phase === 'off'; }, 20);
      until(() => !riding(), 40);
      expect(onRoad(pose.z)).toBe(false); expect(standable(pose.x, pose.z)).toBe(true); expect(Math.abs(c.x - CROSSING.x)).toBeGreaterThan(CROSSING.width / 2 + c.long / 2);
      until(() => c.v > 5, 30);
    }
  });
  it('lets them straight off while it stands at the stop', () => {
    const c = getOn(BUS_STOPS[0]); expect(c.v).toBe(0); ring(); expect(useRide.getState().phase).toBe('off'); until(() => !riding(), 3); expect(onRoad(pose.z)).toBe(false);
  });
  it('goes dark at the end of the road, and comes back to where it started', () => {
    const c = getOn(BUS_STOPS[0]); let jumped = 0, was = c.x;
    until(() => { if (Math.abs(c.x - was) > 50) { jumped++; expect(useRide.getState().dark).toBe(true); } was = c.x; return jumped > 0 && c.v === 0 && c.stood > 0; });
    expect(jumped).toBe(1); expect(useRide.getState().dark).toBe(false); expect(Math.abs(c.x - BUS_STOPS[0].x)).toBeLessThan(0.6);
  });
});

describe('the supercars', () => {
  const reset = SUPERCARS.map((c) => ({ ...c }));
  beforeEach(() => { leaveCar(); dropRide(); TRAFFIC.length = 0; SUPERCARS.forEach((c, i) => Object.assign(c, reset[i], { ready: true })); });
  const sit = (i: number) => { getIn(i); for (let n = 0; n < 60; n++) drivePlayer(DT, 0, 0, false); expect(useWheel.getState().phase).toBe('driving'); return SUPERCARS[i]; };
  const run = (s: number, gas: number, wheel: number) => { for (let n = 0; n < s * 60; n++) drivePlayer(DT, gas, wheel, false); };
  const onLane = (i: number) => { Object.assign(SUPERCARS[i], { x: -60, z: LANES[0].z, yaw: Math.PI / 2 }); return sit(i); };

  it('are parked clear of everything, and nobody walks through them', () => {
    for (const s of SUPERCARS) expect(free(s)).toBe(true);
    for (const s of SUPERCARS.slice(0, 2)) {
      expect(free(s)).toBe(true); expect(standable(s.x, s.z)).toBe(false);
      for (const party of parties) { const p = { ...party }; for (let i = 0; i < 60 * 150; i++) { stroll(p, DT, null, () => true); for (const q of places(p)) expect(inCar(s, q.x, q.z)).toBe(false); } }
    }
  });
  it('are got into from beside, and out of on to clear ground', () => {
    SUPERCARS.slice(0, 2).forEach((c, i) => {
      Object.assign(pose, { x: c.x, z: c.z - 1.8, y: 0, level: 0 });
      expect(carAt(pose, { x: 0, z: -1 })).toBe(null); expect(carAt(pose, { x: 0, z: 1 })).toBe(i);
      sit(i); expect(inCar(c, pose.x, pose.z)).toBe(true);
      getOut(); for (let n = 0; n < 60; n++) drivePlayer(DT, 0, 0, false);
      expect(driving()).toBe(false); expect(standable(pose.x, pose.z)).toBe(true);
    });
  });
  it('can every one be taken from a car park, backed out of its bay, and left', () => {
    expect(PARKED.length).toBeGreaterThan(15);
    PARKED.forEach((c, n) => {
      const i = SUPERCARS.indexOf(c), from = { x: c.x, z: c.z }; expect(i).toBe(n + 2); expect(c.taken).toBeFalsy();
      const beside = [1, -1].map((s) => ({ x: c.x + s * 1.35, z: c.z, s })).filter((p) => standable(p.x, p.z)); expect(beside.length).toBeGreaterThan(0);
      Object.assign(pose, { x: beside[0].x, z: beside[0].z, y: 0, level: 0 }); expect(carAt(pose, { x: -beside[0].s, z: 0 })).toBe(i);
      sit(i); drivePlayer(DT, 0, 0, false); expect(tank[i]).toBeGreaterThan(0.3); expect(c.taken).toBe(true); expect(inCar(c, pose.x, pose.z)).toBe(true);
      run(1.6, -1, 0); expect(Math.hypot(c.x - from.x, c.z - from.z)).toBeGreaterThan(2.5); expect(free(c)).toBe(true); expect(standable(from.x, from.z + Math.cos(c.yaw) * 1.5)).toBe(true);
      run(1, 1, 0); for (let k = 0; k < 300 && Math.abs(c.v) > 0.05; k++) drivePlayer(DT, c.v > 0 ? -0.3 : 0, 0, false);
      getOut(); for (let k = 0; k < 60; k++) drivePlayer(DT, 0, 0, false); expect(driving()).toBe(false); expect(standable(pose.x, pose.z)).toBe(true);
      Object.assign(c, reset[i], { taken: false });
    });
  });
  it('pull away, brake to a stop, reverse, and are not left while moving', () => {
    const c = onLane(0); run(3, 1, 0); expect(c.v).toBeGreaterThan(15); expect(c.v).toBeLessThan(TOP_SPEED); expect(c.x).toBeGreaterThan(-45);
    getOut(); expect(useWheel.getState().phase).toBe('driving');
    run(3, -1, 0); expect(c.v).toBeLessThan(0); run(3, 0, 0); expect(Math.abs(c.v)).toBeLessThan(2.5);
  });
  it('steer right to the right, forwards', () => {
    const c = onLane(0); run(1, 1, 0); const z = c.z; run(0.6, 0.3, 1); expect(c.z).toBeGreaterThan(z + 0.1);   // heading +x, the right is +z
  });
  it('turn no harder than their tyres can hold, and stand a moment before they reverse', () => {
    const c = onLane(0); run(3, 1, 0); const { v, yaw } = c; run(0.25, 0, 1); expect(Math.abs(c.yaw - yaw) / 0.25 * v).toBeLessThan(10);
    c.steer = 0; for (let n = 0; n < 300 && c.v > 0; n++) drivePlayer(DT, -1, 0, false); expect(c.v).toBe(0); run(0.2, -1, 0); expect(c.v).toBe(0); run(1, -1, 0); expect(c.v).toBeLessThan(-1);
  });
  it('scrape along a wall they meet at a slant instead of stopping dead', () => {
    const c = onLane(0), wall = { minX: -70, maxX: 60, minZ: c.z + 1.3, maxZ: c.z + 2 }; OBSTACLES.push(wall);
    try { c.v = 12; c.yaw = Math.PI / 2 - 0.3; const x = c.x; run(1.5, 0.6, 0); expect(c.x - x).toBeGreaterThan(8); expect(c.v).toBeGreaterThan(5); expect(touches(c, wall)).toBe(false); } finally { OBSTACLES.pop(); }
  });
  it('do not go through buildings, the garden or lamp posts, however fast', () => {
    for (let a = 0; a < 16; a++) {
      const c = SUPERCARS[0]; leaveCar(); Object.assign(c, { x: 8 - a * 2, z: LANES[1].z, yaw: (a * Math.PI) / 8, v: 0, steer: 0 }); if (!free(c)) continue;
      sit(0);
      for (let n = 0; n < 60 * 8; n++) { drivePlayer(DT, 1, Math.sin(n / 40) * 0.3, false); expect([...BUILDINGS, ...OBSTACLES].some((b) => touches(c, b))).toBe(false); }
      expect(inGarden(c.x, c.z)).toBe(false);
    }
  });
  it('are waited for by the traffic, not driven through', () => {
    const c = SUPERCARS[1]; for (let i = 0; i < 1200 && cars.some((q) => q.lane === 0 && Math.abs(q.x + 60) < 40); i++) drive(DT, []);
    Object.assign(c, { x: -60, z: LANES[0].z, yaw: Math.PI / 2 });
    for (let i = 0; i < 25 * 60; i++) { drive(DT, outline(c)); expect(cars.some((q) => q.lane === 0 && Math.abs(q.x - c.x) < q.long / 2 + CAR_HALF.z)).toBe(false); }
    for (let i = 0; i < 40 * 60; i++) drive(DT, []);
  });
  it('are no place to be told to put a cigarette out: it can be lit and smoked at the wheel and on the bus', () => {
    useShop.setState({ brand: 0, left: 5, spare: [], lighter: 0 });
    onLane(0); expect(takeOut(0)).toBe(true);
    for (let t = 0; t < 12; t += DT) { drivePlayer(DT, 0.4, 0, false); updateSmoke(t, outdoors(pose.x, pose.z)); }
    expect(smoke.at).not.toBe(null); expect(smoke.done).toBeGreaterThan(0); expect(carried.x).toBeGreaterThan(0);
    leaveCar(); smoke.at = null; getOn(BUS_STOPS[0]); expect(outdoors(pose.x, pose.z)).toBe(true); until(() => cars.find((q) => q.kind === 2 && q.lane === 0)!.v > 5); expect(outdoors(pose.x, pose.z)).toBe(true);
  });
});
