/** Riding the bus, in the visitor's own view: at a stop E takes them in through the nearest door; aboard they can walk up and down the
 *  aisle; E again and the driver pulls up at the kerb, or, if the bus is standing at a stop, lets them straight off. */
import { create } from 'zustand';
import { useRoom } from '../exam/store';
import { carried } from './carried';
import { CITY, CROSSING, GROUND, LANES, standable, rise } from './layout';
import { pose } from './pose';
import { BRAKING, type Car, cars, DWELL, REACH } from './roadRules';
import { setEngine, sfx } from './sound';

/** The bus in its own frame: `ahead` is towards the driver, `side` to the driver's left; the doors are on the right. */
export const FLOOR = 0.42, BUS_DOORS = [-3.91, 4.61];
const AISLE = { back: -4.7, front: 4.55, wide: 0.24 }, STEP = 0.9;
type Spot3 = { x: number; y: number; z: number };

interface Ride { bus: number | null; phase: 'on' | 'riding' | 'off'; asked: boolean; dark: boolean }
export const useRide = create<Ride>(() => ({ bus: null, phase: 'riding', asked: false, dark: false }));
export const riding = () => useRide.getState().bus !== null;
const live = { t: 0, ahead: 0, side: 0, from: { x: 0, y: 0, z: 0 } as Spot3, to: { x: 0, y: 0, z: 0 } as Spot3 };

const standing = (c: Car) => c.v === 0 && c.stood > 0;
/** The bus whose door the visitor is at, with the door, while it stands at its stop; `fz`: which way they look along z. */
export function busAt(p: { x: number; z: number }, fz: number): { bus: number; door: number } | null {
  for (const [bus, c] of cars.entries()) {
    if (c.kind !== 2 || !standing(c)) continue;
    const { z, dir } = LANES[c.lane], out = (p.z - z) * dir;
    if (out < 0.9 || out > 3.7 || fz * dir > -0.35) continue;
    // from anywhere along its side: they get in by the nearer door
    const off = (d: number) => Math.abs(p.x - (c.x + d * dir)), door = BUS_DOORS.reduce((a, b) => (off(b) < off(a) ? b : a));
    if (off(door) < 4.4) return { bus, door };
  }
  return null;
}
export function board(p: { bus: number; door: number }) {
  if (riding()) return;
  const c = cars[p.bus];
  c.wait = true; c.stood = Math.min(c.stood, DWELL - 2);
  Object.assign(live, { t: 0, ahead: Math.max(AISLE.back, Math.min(AISLE.front, p.door)), side: 0, from: { x: pose.x, y: pose.y, z: pose.z } });
  last = null;
  useRide.setState({ bus: p.bus, phase: 'on', asked: false, dark: false });
  sfx.busDoor(); setEngine(true);
}
/** A clear bit of pavement by one of the doors, the nearest door first. */
export function landing(c: Car, ahead: number): { x: number; z: number } {
  const { dir } = LANES[c.lane], kerb = dir > 0 ? CITY.kerb : CITY.farKerb;
  for (const d of [...BUS_DOORS].sort((a, b) => Math.abs(a - ahead) - Math.abs(b - ahead)))
    for (const out of [0.7, 0.45, 1, 1.4, 1.9, 2.4]) for (const by of [0, 0.4, -0.4, 0.8, -0.8]) { const x = c.x + (d + by) * dir, z = kerb + out * dir; if (standable(x, z)) return { x, z }; }
  return { x: c.x, z: kerb + 1.2 * dir };
}
function getOff(c: Car) {
  const to = landing(c, live.ahead);
  c.wait = true; c.drop = null; if (c.stood > 0) c.stood = Math.min(c.stood, DWELL - 1);
  Object.assign(live, { t: 0, from: { x: pose.x, y: pose.y, z: pose.z }, to: { x: to.x, y: GROUND + rise(to.x, to.z), z: to.z } });
  useRide.setState({ phase: 'off', asked: false });
  sfx.busDoor();
}
/** Where the bus can pull up from here without standing on the crossing; null: not before the end of the road. */
export function pullUp(c: Car): number | null {
  const { dir } = LANES[c.lane], clearOf = CROSSING.width / 2 + c.long / 2 + 1.2;
  let at = c.x * dir + (c.v * c.v) / (2 * BRAKING) + 9;
  if (Math.abs(at - CROSSING.x * dir) < clearOf) at = CROSSING.x * dir + clearOf;
  return at > REACH - 20 || at < -REACH + 12 ? null : at * dir;
}
/** E, aboard. */
export function ring() {
  const { bus, phase, asked } = useRide.getState();
  if (bus === null || phase !== 'riding' || asked) return;
  const c = cars[bus];
  if (standing(c)) { getOff(c); return; }
  const drop = pullUp(c);
  if (drop === null) { useRoom.getState().say('The bus is turning round. Ask again in a moment.'); return; }
  c.drop = drop; sfx.ding(); useRide.setState({ asked: true });
}
/** Off the bus at once, wherever the visitor is now: they have gone to do something else. */
export function dropRide() {
  const { bus } = useRide.getState();
  if (bus === null) return;
  cars[bus].wait = false; cars[bus].drop = null;
  useRide.setState({ bus: null, asked: false, dark: false }); setEngine(false); carried.x = carried.z = 0;
}
let last: number | null = null;   // where the bus was in the frame before
const smooth = (k: number) => k * k * (3 - 2 * k);
const between = (a: Spot3, b: Spot3, k: number) => { pose.x = a.x + (b.x - a.x) * k; pose.y = a.y + (b.y - a.y) * k; pose.z = a.z + (b.z - a.z) * k; };
/** Carries the visitor along for `dt`; `vx`, `vz`: how fast they are walking, along the world's axes. */
export function carry(dt: number, vx: number, vz: number) {
  const { bus, phase, asked, dark } = useRide.getState();
  if (bus === null) return;
  const c = cars[bus], { z, dir } = LANES[c.lane];
  live.t += dt;
  carried.x = last === null ? 0 : c.x - last; last = c.x;
  const k = smooth(Math.min(1, live.t / STEP));
  if (phase === 'off') {
    between(live.from, live.to, k);
    if (k >= 1) dropRide();
    return;
  }
  if (phase === 'riding') {
    live.ahead = Math.max(AISLE.back, Math.min(AISLE.front, live.ahead + vx * dir * dt));
    live.side = Math.max(-AISLE.wide, Math.min(AISLE.wide, live.side - vz * dir * dt));
  }
  const seat = { x: c.x + live.ahead * dir, y: CITY.road + FLOOR + rise(c.x + live.ahead * dir, z), z: z - live.side * dir };
  between(live.from, seat, phase === 'on' ? k : 1);
  if (phase === 'on' && k >= 1) { c.wait = false; useRide.setState({ phase: 'riding' }); }
  // at the end of the road the bus comes back in from the other end: the view goes dark for that moment
  const along = c.x * dir, end = along > REACH - 14 || along < -REACH + 5;
  if (end !== dark) useRide.setState({ dark: end });
  if (asked && c.v === 0 && (standing(c) || (c.drop !== null && Math.abs(c.drop - c.x) < 0.5))) getOff(c);
}
