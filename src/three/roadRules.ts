/** The cars on the roads: they keep their distance, stop for red lights and for anybody at the crossing or standing in their lane, and
 *  drive on. Plain numbers; Traffic.tsx draws them. */
import { AVENUE, AVENUES, BUS_STOPS, CITY, CROSSING, LANES, ROAD_HALF, STREETS, TRAFFIC } from './layout';

/** The makes that drive by (public/assets/exam-center/props/car-<name>.glb), and how long each is. */
export const MODELS = [
  { name: 'mercedes', long: 5.25 }, { name: 'bmw', long: 5.1 }, { name: 'tesla', long: 4.69 }, { name: 'kia', long: 4.85 }, { name: 'evoque', long: 4.36 }, { name: 'golf', long: 4.15 },
  { name: 'lexus', long: 4.86 }, { name: 'porsche', long: 4.29 }, { name: 'ghost', long: 5.4 }, { name: 'mustang', long: 4.65 }, { name: 'skyline', long: 4.6 },
] as const;
/** `x`: how far along its road it is (x on an avenue, z on a street); `lane`: which of WAYS. kind 2: a bus; stood: how long at its stop, -1 once
 *  it has been; wait: somebody is on its steps; drop: where the visitor has asked to be let off. */
export interface Car { x: number; lane: number; v: number; kind: 0 | 2; model: number; paint: string; long: number; held: number; brakes: boolean; stood: number; wait: boolean; drop: number | null }
/** A lane: along x or z, where across it, and which way it drives (on the right). The first four are LANES, outside the gate. */
export interface Way { along: 'x' | 'z'; at: number; dir: number; road: number }
const OFF = [4.8, 1.6, -1.6, -4.8];
export const WAYS: Way[] = [
  ...LANES.map((l) => ({ along: 'x' as const, at: l.z, dir: l.dir, road: AVENUE })),
  ...AVENUES.filter((a) => a !== AVENUE).flatMap((road) => OFF.map((o, i) => ({ along: 'x' as const, at: road + o, dir: i < 2 ? 1 : -1, road }))),
  ...STREETS.flatMap((road) => OFF.map((o, i) => ({ along: 'z' as const, at: road - o, dir: i < 2 ? 1 : -1, road }))),
];
/** A car's middle, and which way its nose points. */
export const placeOf = (c: Car) => { const w = WAYS[c.lane]; return w.along === 'x' ? { x: c.x, z: w.at, yaw: (w.dir * Math.PI) / 2 } : { x: w.at, z: c.x, yaw: w.dir > 0 ? 0 : Math.PI }; };

/** The cars go on this far each way from the visitor, and one that leaves at one end comes back in at the other. */
export const REACH = 170;
export const BRAKING = 4.5;
const TOP = 10.5, BRAKE = BRAKING, PULL = 2.6;
/** Mostly white, as in Tashkent. */
const PAINTS = ['#eef0f1', '#15171a', '#8d9298', '#6e1a20', '#eceef0', '#1f3352', '#c3c7ca', '#3a3f45', '#f2f3f4', '#0f1114', '#5a6470', '#1d3b30', '#e9ebec'];
/** How long a bus stands at its stop. */
export const DWELL = 8;
const BUSES = [4, 11];   // one in each outer lane
const make = (x: number, lane: number, i: number, bus = false): Car => {
  const model = (i * 7 + lane) % MODELS.length;
  return { x, lane, v: TOP * (0.85 + (i % 4) * 0.05), kind: bus ? 2 : 0, model, paint: PAINTS[(Math.floor(i / 4) * 3 + lane * 5) % PAINTS.length], long: bus ? 12 : MODELS[model].long, held: 0, brakes: false, stood: 0, wait: false, drop: null };
};
/** Those on the avenue outside the gate, and then those on every road. */
export const cars: Car[] = Array.from({ length: 20 }, (_, i) => { const lane = i % LANES.length; return make(-REACH + ((i * 2 * REACH) / 20 + lane * 23 + (i % 3) * 5) % (2 * REACH), lane, i, BUSES.includes(i)); });
const EACH = 3;
export const everyCar: Car[] = [...cars, ...WAYS.slice(LANES.length).flatMap((_, n) => Array.from({ length: EACH }, (_, i) => make(-REACH + ((i + ((n * 0.37) % 1)) * 2 * REACH) / EACH, n + LANES.length, n * EACH + i)))];
const byLane = WAYS.map((_, lane) => everyCar.filter((c) => c.lane === lane));

/** The traffic lights, all in step: the avenues go, everything stops while the junctions clear, the streets go. */
export const LIGHTS = { avenue: 13, clear: 4, street: 10 };
const ROUND = LIGHTS.avenue + LIGHTS.street + LIGHTS.clear * 2;
let clock = 0;
export type Light = 'red' | 'amber' | 'green';
export function light(along: 'x' | 'z', at = clock): Light {
  const t = ((along === 'x' ? at : at - LIGHTS.avenue - LIGHTS.clear) % ROUND + ROUND) % ROUND, go = along === 'x' ? LIGHTS.avenue : LIGHTS.street;
  return t < go ? 'green' : t < go + 2 ? 'amber' : 'red';
}
/** How far short of a junction's middle they stop. */
export const LINE = ROAD_HALF + 1.6;

const STOP = CROSSING.width / 2 + 0.9;
const atCrossing = (p: { x: number; z: number }) => Math.abs(p.x - CROSSING.x) < CROSSING.width / 2 + 0.4 && p.z < CITY.kerb + 1 && p.z > CITY.farKerb - 1;

/** The roads near enough to the visitor to have cars on them. */
const near = (w: Way, you: { x: number; z: number }) => Math.abs((w.along === 'x' ? you.z : you.x) - w.road) < REACH;
/** The cars on them now. */
export const about: Car[] = [];

/** Moves everything on by `dt`. `people`: everybody who is, or is about to be, on a road; `you`: where the visitor is. Gives back a car that has just lost patience. */
export function drive(dt: number, people: { x: number; z: number }[], you: { x: number; z: number } = { x: 0, z: AVENUE }): Car | null {
  const crossing = people.some(atCrossing);
  let cross: Car | null = null;
  clock += dt; about.length = 0;
  WAYS.forEach((w, lane) => {
    if (!near(w, you)) return;
    const { dir } = w, own = byLane[lane], flat = w.along === 'x', middle = flat ? you.x : you.z, stop = light(w.along) !== 'green', junctions = flat ? STREETS : AVENUES;
    for (const c of own) { while ((c.x - middle) * dir > REACH) c.x -= dir * 2 * REACH; while ((c.x - middle) * dir < -REACH) c.x += dir * 2 * REACH; }
    const here = people.filter((p) => Math.abs((flat ? p.z : p.x) - w.at) < 1.5);
    for (const c of own) {
      about.push(c);
      const front = c.x * dir + c.long / 2;   // measured along the way it drives
      let room = Infinity;
      for (const o of own) if (o !== c) { let gap = o.x * dir - o.long / 2 - front; if (gap < -c.long) gap += 2 * REACH; room = Math.min(room, gap - 1.8); }
      let person = false;
      if (lane < LANES.length) {
        const line = CROSSING.x * dir - STOP - front;
        if (crossing && line > -0.6) { room = Math.min(room, line); person = line < 3; }
        const halt = c.kind === 2 && BUS_STOPS.find((b) => b.lane === c.lane);
        if (halt) {
          const left = (halt.x - c.x) * dir;
          if (left < -20 || left > 60) c.stood = 0;
          else if (c.stood >= 0 && left > -0.5) { room = Math.min(room, left); if (c.v === 0 && left < 0.5) c.stood += dt; if (c.stood > DWELL) c.stood = -1; }
        }
        if (c.drop !== null) { const left = (c.drop - c.x) * dir; if (left > -1) room = Math.min(room, Math.max(0, left)); }
      }
      if (c.wait) room = 0;
      // a red light, unless it is too late to stop for it
      if (stop) for (const j of junctions) { const line = j * dir - LINE - front; if (line > -0.5 && line + 0.4 >= (c.v * c.v) / (2 * BRAKE)) room = Math.min(room, Math.max(0, line)); }
      // whoever is up against its back does not hold it: two cars would else stand there for good
      for (const p of here) { const gap = (flat ? p.x : p.z) * dir - front; if (gap > -c.long / 2 && gap - 1.1 < room) { room = gap - 1.1; person = gap < 5; } }
      const most = room > 0 ? Math.sqrt(2 * BRAKE * room) : 0, was = c.v;
      c.v = Math.min(most, TOP, c.v + PULL * dt);
      if (most < 0.05) c.v = 0;
      c.brakes = c.v < was - 0.01 || c.v === 0;
      c.x += c.v * dir * dt;
      if ((c.x - middle) * dir > REACH) c.x -= dir * 2 * REACH;
      const waited = c.held;
      c.held = person && c.v === 0 ? c.held + dt : 0;
      if (waited < 5 && c.held >= 5) cross = c;
    }
  });
  TRAFFIC.length = about.length;
  about.forEach((c, i) => { const { x, z } = placeOf(c), flat = WAYS[c.lane].along === 'x', a = c.long / 2; TRAFFIC[i] = { minX: x - (flat ? a : 0.92), maxX: x + (flat ? a : 0.92), minZ: z - (flat ? 0.92 : a), maxZ: z + (flat ? 0.92 : a) }; });
  return cross;
}

/** Whether somebody at the kerb can step out: nothing on its way that could not stop in time. */
export const clear = () => cars.every((c) => {
  const { dir } = LANES[c.lane], line = CROSSING.x * dir - STOP - (c.x * dir + c.long / 2);
  return c.v < 0.3 || line < -c.long - 2 * STOP || line > (c.v * c.v) / (2 * BRAKE) + 1.5;
});
