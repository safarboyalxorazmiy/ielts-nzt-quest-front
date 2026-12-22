/** The cars on the road: they keep their distance, stop for anybody at the crossing or standing in their lane, and drive on.
 *  Plain numbers; Traffic.tsx draws them. */
import { BUS_STOPS, CITY, CROSSING, LANES, TRAFFIC } from './layout';

export interface Car { x: number; lane: number; v: number; kind: 0 | 1 | 2; paint: string; long: number; held: number; brakes: boolean; stood: number }   // kind 2: a bus; stood: how long at its stop, -1 once it has been
/** The road goes on this far each way, and a car that leaves one end comes back in at the other. */
export const REACH = 170;
const TOP = 10.5, BRAKE = 4.5, PULL = 2.6;
/** Mostly white, as in Tashkent. */
const PAINTS = ['#f2f3f4', '#eceef0', '#f2f3f4', '#1c1e22', '#f2f3f4', '#8d9298', '#e9ebec', '#f2f3f4', '#6e1a20', '#f2f3f4', '#2b3a52', '#f2f3f4'];
/** How long a bus stands at its stop. */
export const DWELL = 8;
const BUSES = [4, 11];   // one in each outer lane
export const cars: Car[] = Array.from({ length: 20 }, (_, i) => {
  const lane = i % LANES.length, kind = BUSES.includes(i) ? 2 : (((i * 7) % 3 ? 0 : 1) as 0 | 1);
  return { x: -REACH + ((i * 2 * REACH) / 20 + lane * 23 + (i % 3) * 5) % (2 * REACH), lane, v: TOP * (0.85 + (i % 4) * 0.05), kind, paint: PAINTS[i % PAINTS.length], long: [4.4, 3.7, 11.2][kind], held: 0, brakes: false, stood: 0 };
});
const STOP = CROSSING.width / 2 + 0.9;
const atCrossing = (p: { x: number; z: number }) => Math.abs(p.x - CROSSING.x) < CROSSING.width / 2 + 0.4 && p.z < CITY.kerb + 1 && p.z > CITY.farKerb - 1;

/** Moves everything on by `dt`. `people`: everybody who is, or is about to be, on the road. Gives back a car that has just lost patience. */
export function drive(dt: number, people: { x: number; z: number }[]): Car | null {
  const crossing = people.some(atCrossing);
  let cross: Car | null = null;
  for (const c of cars) {
    const { z, dir } = LANES[c.lane], front = c.x * dir + c.long / 2;   // measured along the way it drives
    let room = Infinity;
    for (const o of cars) if (o !== c && o.lane === c.lane) { let gap = o.x * dir - o.long / 2 - front; if (gap < -c.long) gap += 2 * REACH; room = Math.min(room, gap - 1.8); }
    let person = false;
    const line = CROSSING.x * dir - STOP - front;
    if (crossing && line > -0.6) { room = Math.min(room, line); person = line < 3; }
    const halt = c.kind === 2 && BUS_STOPS.find((b) => b.lane === c.lane);
    if (halt) {
      const left = (halt.x - c.x) * dir;
      if (left < -20 || left > 60) c.stood = 0;
      else if (c.stood >= 0 && left > -0.5) { room = Math.min(room, left); if (c.v === 0 && left < 0.5) c.stood += dt; if (c.stood > DWELL) c.stood = -1; }
    }
    for (const p of people) if (Math.abs(p.z - z) < 1.5) { const gap = p.x * dir - front; if (gap > -c.long - 0.4 && gap - 1.1 < room) { room = gap - 1.1; person = gap < 5; } }
    const most = room > 0 ? Math.sqrt(2 * BRAKE * room) : 0, was = c.v;
    c.v = Math.min(most, TOP, c.v + PULL * dt);
    if (most < 0.05) c.v = 0;
    c.brakes = c.v < was - 0.01 || c.v === 0;
    c.x += c.v * dir * dt;
    if (c.x * dir > REACH) c.x -= dir * 2 * REACH;
    const waited = c.held;
    c.held = person && c.v === 0 ? c.held + dt : 0;
    if (waited < 5 && c.held >= 5) cross = c;
  }
  TRAFFIC.length = cars.length;
  cars.forEach((c, i) => { TRAFFIC[i] = { minX: c.x - c.long / 2, maxX: c.x + c.long / 2, minZ: LANES[c.lane].z - 0.92, maxZ: LANES[c.lane].z + 0.92 }; });
  return cross;
}

/** Whether somebody at the kerb can step out: nothing on its way that could not stop in time. */
export const clear = () => cars.every((c) => {
  const { dir } = LANES[c.lane], line = CROSSING.x * dir - STOP - (c.x * dir + c.long / 2);
  return c.v < 0.3 || line < -c.long - 2 * STOP || line > (c.v * c.v) / (2 * BRAKE) + 1.5;
});
