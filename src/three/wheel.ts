/** Driving the supercars and whatever stands in the car parks, from the driver's seat: E at a car gets in, W and S are the accelerator and the brake (and reverse), A and D steer,
 *  E gets out again once it has stopped. They stay wherever they are left. Plain numbers; Supercars.tsx and Traffic.tsx draw them. */
import { create } from 'zustand';
import { useRoom } from '../exam/store';
import { FITS, TITLES } from './cabins';
import { carried } from './carried';
import { parties } from './crowd';
import { guestNow, isGuest, letOut, whereabouts as places } from './guest';
import './parking';
import { type Box, BUILDINGS, CAR_HALF, deep, EYE, GARDEN, inCar, landY, OBSTACLES, PIERS, SHELTER, standable, type Supercar, SUPERCARS, TRAFFIC, WILD } from './layout';
import { MODELS } from './roadRules';
import { burn, TANK, tank } from './fuel';
import { pose } from './pose';
import { setEngine, sfx } from './sound';

const NAMES = { lamborghini: 'Lamborghini Aventador', ferrari: 'Ferrari 458 Italia' } as const;
export const nameOf = (c: Supercar) => (c.name === 'parked' ? TITLES[MODELS[c.model!].name] : NAMES[c.name]);
/** Metres and seconds. */
export const TOP_SPEED = 34;
const PULL = 9.5, BRAKE = 15, REVERSE = 6, ROLL = 1.6, BASE = 2.68, LOCK = 0.56, STEP = 0.9;
/** The hardest the tyres pull it round a bend; how long it stands before the brake pedal becomes reverse. */
const GRIP = 9.5, PAUSE = 0.35;
/** The driver's eye, in the car's own frame (+x is the left, +z ahead). */
const EYES = { lamborghini: { x: 0.37, y: 0.93, z: -0.2 }, ferrari: { x: 0.36, y: 1.03, z: -0.12 } } as const;

const eyeOf = (c: Supercar) => (c.name === 'parked' ? FITS[c.model!].eye : EYES[c.name]), half = (c: Supercar) => c.half ?? CAR_HALF;

export const useWheel = create<{ car: number | null; phase: 'in' | 'driving' | 'out'; kmh: number }>(() => ({ car: null, phase: 'driving', kmh: 0 }));
export const driving = () => useWheel.getState().car !== null;
/** The car at whose wheel the visitor sits, once they are in. */
export const driven = () => { const { car, phase } = useWheel.getState(); return car !== null && phase === 'driving' ? SUPERCARS[car] : null; };
const live = { t: 0, quiet: 0, pedal: 0, pause: 0, scraped: 9, from: { x: 0, y: 0, z: 0, yaw: 0 }, to: { x: 0, y: 0, z: 0 } };

const put = (c: Supercar, x: number, z: number) => ({ x: c.x + x * Math.cos(c.yaw) + z * Math.sin(c.yaw), z: c.z - x * Math.sin(c.yaw) + z * Math.cos(c.yaw) });
/** Its four corners and the middles of its sides: what the traffic sees of it. */
export const outline = (c: Supercar) => ([[1, 1], [-1, 1], [1, 0], [-1, 0], [1, -1], [-1, -1]] as const).map(([x, z]) => put(c, x * half(c).x, z * half(c).z));

/** Does the car touch an upright box? Neither's sides may lie wholly beyond the other's. */
export function touches(c: { x: number; z: number; yaw: number; half?: { x: number; z: number } }, b: Box): boolean {
  const s = Math.abs(Math.sin(c.yaw)), k = Math.abs(Math.cos(c.yaw)), hx = (b.maxX - b.minX) / 2, hz = (b.maxZ - b.minZ) / 2, dx = b.minX + hx - c.x, dz = b.minZ + hz - c.z, H = c.half ?? CAR_HALF;
  if (Math.abs(dx) > hx + H.x * k + H.z * s || Math.abs(dz) > hz + H.x * s + H.z * k) return false;
  const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw);
  return Math.abs(dx * cs - dz * sn) < H.x + hx * k + hz * s && Math.abs(dx * sn + dz * cs) < H.z + hx * s + hz * k;
}
/** Walls and things a person steps over or round but a car does not. */
const ONLY_CARS: Box[] = [{ minX: GARDEN.x0, maxX: GARDEN.x1, minZ: GARDEN.z0 - 0.05, maxZ: GARDEN.z1 }, { minX: SHELTER.minX + 0.9, maxX: SHELTER.maxX - 1.8, minZ: SHELTER.minZ, maxZ: SHELTER.maxZ }];
/** A pier is for walking on. */
const onWater = (x: number, z: number) => PIERS.some((p) => x > p.minX - 0.3 && x < p.maxX && z > p.minZ && z < p.maxZ);
export function free(c: Supercar): boolean {
  if (outline(c).some((p) => deep(p.x, p.z) || onWater(p.x, p.z) || WILD.some((w) => w(p.x, p.z, 0)))) return false;
  if ([BUILDINGS, OBSTACLES, TRAFFIC, ONLY_CARS].some((list) => list.some((b) => touches(c, b)))) return false;
  if (SUPERCARS.some((o) => o.id !== c.id && (outline(o).some((p) => inCar(c, p.x, p.z)) || outline(c).some((p) => inCar(o, p.x, p.z))))) return false;
  return !parties.some((p) => Math.abs(p.x - c.x) < 6 && Math.abs(p.z - c.z) < 6 && places(p).some((q, n) => !isGuest(p, n) && inCar(c, q.x, q.z, 0.3)));
}
const level = landY;

/** The car whose side the visitor stands at, looking towards it. */
export function carAt(p: { x: number; z: number }, look: { x: number; z: number }): number | null {
  let best = 0.35, who: number | null = null;   // between two of them, the one looked at
  SUPERCARS.forEach((c, i) => { if (!c.ready || !inCar(c, p.x, p.z, 1.3)) return; const dot = ((c.x - p.x) * look.x + (c.z - p.z) * look.z) / ((Math.hypot(c.x - p.x, c.z - p.z) || 1) * (Math.hypot(look.x, look.z) || 1)); if (dot > best) { best = dot; who = i; } });
  return who;
}
export function getIn(i: number) {
  if (driving()) return;
  Object.assign(live, { t: 0, quiet: 9, pedal: 0, pause: 0, scraped: 9, from: { x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw } });
  if (SUPERCARS[i].name === 'parked') SUPERCARS[i].taken = true;
  useWheel.setState({ car: i, phase: 'in', kmh: 0 });
  sfx.doorOpen(); setTimeout(() => sfx.doorClose(), STEP * 900); setEngine(true, 1);
}
/** Beside the driver's door, or wherever else round the car there is room to stand. */
export function doorstep(c: Supercar): { x: number; z: number } | null {
  for (const far of [0.35, 0.6, 1, 1.6]) for (const [x, z] of [[1, 0], [-1, 0], [1, -0.5], [-1, -0.5], [1, 0.6], [-1, 0.6], [0, -1], [0, 1]]) {
    const p = put(c, x * (half(c).x + far), z ? Math.sign(z) * (Math.abs(z) === 1 ? half(c).z + far : Math.abs(z) * half(c).z) : 0);
    if (standable(p.x, p.z)) return p;
  }
  return null;
}
/** E, at the wheel. */
export function getOut() {
  const { car, phase } = useWheel.getState();
  if (car === null || phase !== 'driving') return;
  const c = SUPERCARS[car], { say } = useRoom.getState();
  if (Math.abs(c.v) > 1) { say('Stop the car first.'); return; }
  if (guestNow()?.phase === 'in') { letOut(c); return; }   // the passenger first
  const to = doorstep(c);
  if (!to) { say('There is no room to open the door here.'); return; }
  c.v = 0; c.steer = 0;
  Object.assign(live, { t: 0, from: { x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw }, to: { x: to.x, y: level(to.x, to.z), z: to.z } });
  useWheel.setState({ phase: 'out', kmh: 0 }); setEngine(false); sfx.doorOpen(); setTimeout(() => sfx.doorClose(), STEP * 900);
}
/** Out at once, the car left where it is: the visitor has gone to do something else. */
export function leaveCar() {
  const { car } = useWheel.getState();
  if (car === null) return;
  letOut(SUPERCARS[car]);
  SUPERCARS[car].v = 0; carried.x = carried.z = 0; setEngine(false);
  useWheel.setState({ car: null, kmh: 0 });
}
/** It has run into something on its way from `was`. At a slant it scrapes along and is turned to lie beside it; head on, it is thrown back a little. */
function hit(c: Supercar, was: { x: number; z: number; yaw: number; roll?: number }, dt: number) {
  const dx = c.x - was.x, dz = c.z - was.z, far = Math.hypot(dx, dz), alongX = Math.abs(dx) > Math.abs(dz), kept = Math.max(Math.abs(dx), Math.abs(dz)) / (far || 1), hard = Math.abs(c.v) > 1.5, loud = hard && live.scraped > 0.5;
  live.scraped = 0;
  if (loud) sfx.thud();
  Object.assign(c, was);
  if (far > 0 && kept > 0.75) {
    const back = c.v < 0 ? Math.PI : 0, wall = (alongX ? Math.atan2(dx, 0) : Math.atan2(0, dz)) + back;
    c.yaw += turn(c.yaw, wall) * Math.min(1, dt * 5); if (!free(c)) c.yaw = was.yaw;
    const { x, z } = c; if (alongX) c.x += dx; else c.z += dz;
    if (free(c)) { c.v -= c.v * Math.min(1, dt * (0.4 + (1 - kept) * 8)); return; }
    c.x = x; c.z = z;
  }
  c.v = hard ? -c.v * 0.18 : 0;
}
const smooth = (k: number) => k * k * (3 - 2 * k), turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** The next `dt` at the wheel. `gas`: 1 the accelerator, -1 the brake; `wheel`: 1 to the right; `looked`: whether the visitor is turning their head. */
export function drivePlayer(dt: number, gas: number, wheel: number, looked: boolean) {
  const { car, phase, kmh } = useWheel.getState();
  if (car === null) return;
  const c = SUPERCARS[car], k = smooth(Math.min(1, (live.t += dt) / STEP));
  carried.x = carried.z = 0;
  if (phase === 'out') {
    pose.x = live.from.x + (live.to.x - live.from.x) * k; pose.y = live.from.y + (live.to.y - live.from.y) * k; pose.z = live.from.z + (live.to.z - live.from.z) * k;
    if (k >= 1) leaveCar();
    return;
  }
  const was = { x: c.x, z: c.z, yaw: c.yaw, roll: c.roll };
  if (phase === 'driving') {
    burn(car, c.x, c.z, c.v, dt);
    if (tank[car] === 0 && gas > 0 && c.v > TANK.crawl) gas = 0;
    // the pedals and the wheel are moved by feet and hands, not switched
    gas = live.pedal += (gas - live.pedal) * Math.min(1, dt * 10); live.pause = Math.max(0, live.pause - dt); live.scraped += dt;
    if (gas > 0.05) c.v += (c.v < 0 ? BRAKE : PULL * (1 - Math.max(0, c.v) / TOP_SPEED)) * gas * dt;
    else if (gas < -0.05 && c.v > 0) { c.v = Math.max(0, c.v + BRAKE * gas * dt); if (c.v === 0) live.pause = PAUSE; }
    else if (gas < -0.05) c.v = live.pause ? 0 : Math.max(-REVERSE, c.v + 4 * gas * dt);
    else c.v = Math.sign(c.v) * Math.max(0, Math.abs(c.v) - (ROLL + Math.abs(c.v) * 0.05) * dt);
    // no further than the tyres can hold it at this speed; let go, the wheel comes back faster than it was turned
    const most = Math.min(LOCK, Math.atan((BASE * GRIP) / Math.max(1, c.v * c.v))), want = -wheel * most;
    c.steer += (want - c.steer) * Math.min(1, dt * (Math.abs(want) < Math.abs(c.steer) ? 9 : 5));
    const old = free(c);
    c.yaw += (c.v / BASE) * Math.tan(c.steer) * dt; c.x += Math.sin(c.yaw) * c.v * dt; c.z += Math.cos(c.yaw) * c.v * dt; c.roll = (c.roll ?? 0) + c.v * dt;
    if (old && !free(c)) hit(c, was, dt);
  }
  const nose = put(c, 0, 1.35), tail = put(c, 0, -1.35), front = level(nose.x, nose.z), back = level(tail.x, tail.z), soft = Math.min(1, dt * 12);
  c.y += ((front + back) / 2 - c.y) * soft; c.pitch += (Math.atan2(back - front, 2.7) - c.pitch) * soft;
  const e = eyeOf(c), at = put(c, e.x, e.z), y = c.y + e.y - EYE, facing = c.yaw + Math.PI;
  if (phase === 'in') {
    pose.x = live.from.x + (at.x - live.from.x) * k; pose.y = live.from.y + (y - live.from.y) * k; pose.z = live.from.z + (at.z - live.from.z) * k;
    pose.yaw = live.from.yaw + turn(live.from.yaw, facing) * k; pose.pitch *= 1 - soft * 0.5;
    if (k >= 1) useWheel.setState({ phase: 'driving' });
    return;
  }
  pose.x = at.x; pose.y = y; pose.z = at.z; pose.yaw += c.yaw - was.yaw;
  // under way, the driver's eyes come back to the road by themselves
  live.quiet = looked ? 0 : live.quiet + dt;
  if (live.quiet > 1.2 && c.v > 3) { pose.yaw += turn(pose.yaw, facing) * Math.min(1, dt * 2.5); pose.pitch += (-0.07 - c.pitch - pose.pitch) * Math.min(1, dt * 2.5); }
  carried.x = c.x - was.x; carried.z = c.z - was.z;
  setEngine(true, 1.15 + (Math.abs(c.v) % 11.5) / 9 + Math.abs(c.v) / 26 + Math.max(0, gas) * 0.12);
  const now = Math.round(Math.abs(c.v) * 3.6);
  if (now !== kmh) useWheel.setState({ kmh: now });
}
