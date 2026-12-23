/** Taking somebody along: at the wheel, stopped or barely moving, look at one of the people on the pavement for a moment and they come round
 *  to the passenger's door and get in. E lets them out again. Plain numbers; Citizens.tsx draws them walking, Supercars.tsx in their seat. */
import { useRoom } from '../exam/store';
import { type Party, parties, places } from './crowd';
import { CAR_HALF, inCar, standable, type Supercar } from './layout';
import { abroad, pose } from './pose';
import { sfx } from './sound';
import { create } from 'zustand';

/** `path`: the corners they still have to walk to; `amp`, `step`: how they walk, as a party's. */
export interface Guest { party: Party; n: number; phase: 'coming' | 'in' | 'leaving'; x: number; z: number; yaw: number; step: number; amp: number; path: { x: number; z: number }[]; t: number }
/** For the screen: whom the driver is looking at, and whether somebody is on their way or in the car. */
export const useGuest = create<{ phase: 'seen' | 'coming' | 'in' | null }>(() => ({ phase: null }));
const show = (phase: 'seen' | 'coming' | 'in' | null) => { if (useGuest.getState().phase !== phase) useGuest.setState({ phase }); };
let guest: Guest | null = null, looked = 0, at: { party: Party; n: number } | null = null;
export const guestNow = () => guest;
export const isGuest = (party: Party, n: number) => (guest && guest.party === party && guest.n === n ? guest : null);
/** Everybody on the street, those with the visitor where they really are. */
export const whereabouts = (p: Party) => places(p).map((q, n) => { const g = isGuest(p, n); return g ? { x: g.x, z: g.z, yaw: g.yaw } : q; });

/** How long to look, how near they must be, and how slow the car. */
export const LOOK = { hold: 0.7, far: 11, near: 1.2, slow: 2.2, aim: 0.985 };
/** How many of the parties are out: fewer on a phone. */
export const crowd = { out: parties.length };
/** Whom somebody at `eye` who looks along `yaw` has in their sights. */
export function lookedAt(eye: { x: number; z: number }, yaw: number): { party: Party; n: number } | null {
  let best = LOOK.aim, who: { party: Party; n: number } | null = null;
  for (const party of parties.slice(0, crowd.out)) places(party).forEach((q, n) => {
    const dx = q.x - eye.x, dz = q.z - eye.z, d = Math.hypot(dx, dz), dot = (-dx * Math.sin(yaw) - dz * Math.cos(yaw)) / (d || 1);
    // close by, a person fills more of the view
    if (d > LOOK.near && d < LOOK.far && dot + 0.05 / d > best) { best = dot + 0.05 / d; who = { party, n }; }
  });
  return who;
}
const put = (c: Supercar, x: number, z: number) => ({ x: c.x + x * Math.cos(c.yaw) + z * Math.sin(c.yaw), z: c.z - x * Math.sin(c.yaw) + z * Math.cos(c.yaw) });
const SIDE = -(CAR_HALF.x + 0.45), CORNER = 2.7 + 0.7;   // clear of the longest of them
/** Round the car to the passenger's door (on its right, -x), without walking through it. */
export function wayTo(c: Supercar, from: { x: number; z: number }) {
  const dx = from.x - c.x, dz = from.z - c.z, x = dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw), z = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw), end = z < -CAR_HALF.z ? -1 : 1, path = [];
  if (x > -CAR_HALF.x) { if (x > CAR_HALF.x && Math.abs(z) < CORNER) path.push(put(c, CAR_HALF.x + 0.7, end * CORNER)); path.push(put(c, SIDE, end * CORNER)); }
  return [...path, put(c, SIDE, 0.1)];
}
export function invite(c: Supercar, who: { party: Party; n: number }) {
  const q = places(who.party)[who.n];
  guest = { ...who, phase: 'coming', ...q, step: who.party.step, amp: 0, path: wayTo(c, q), t: 0 };
  sfx.click(); show('coming');
}
/** Their `dt` on foot; true once they are where they were going. */
function walkOn(g: Guest, dt: number): boolean {
  const to = g.path[0]; if (!to) { g.amp *= 1 - Math.min(1, dt * 5); return true; }
  const dx = to.x - g.x, dz = to.z - g.z, d = Math.hypot(dx, dz), go = Math.min(d, 1.9 * dt), want = Math.atan2(dx, dz);
  g.yaw += Math.atan2(Math.sin(want - g.yaw), Math.cos(want - g.yaw)) * Math.min(1, dt * 7);
  if (d > 1e-4) { g.x += (dx / d) * go; g.z += (dz / d) * go; }
  g.step += go * 4.2; g.amp += (1 - g.amp) * Math.min(1, dt * 5);
  if (d < 0.12) g.path.shift();
  return !g.path.length;
}
/** Once a frame. `c`: the car the visitor drives, if any; `free`: whether they can look about. */
export function mind(dt: number, c: Supercar | null, free: boolean) {
  const g = guest;
  if (g) {
    g.t += dt;
    if (g.phase === 'coming') {
      if (!c || Math.abs(c.v) > LOOK.slow + 0.5 || g.t > 20) { guest = null; show(null); return; }   // it drove off without them
      if (walkOn(g, dt)) { g.phase = 'in'; g.t = 0; sfx.doorOpen(); setTimeout(() => sfx.doorClose(), 700); show('in'); }
      return;
    }
    if (g.phase === 'in') { if (c) { const p = put(c, -0.37, 0); g.x = p.x; g.z = p.z; g.yaw = c.yaw; } else letOut(null); return; }
    walkOn(g, dt);
    if (g.t > 4 && (Math.hypot(g.x - abroad.x, g.z - abroad.z) > 76 || g.t > 90)) guest = null;   // out of sight, they are back on their own walk
  }
  const who = c && free && Math.abs(c.v) < LOOK.slow ? lookedAt(pose, abroad.yaw) : null;
  if (!who || who.party !== at?.party || who.n !== at.n) looked = 0; else looked += dt;
  at = who;
  show(who && looked > 0.12 ? 'seen' : null);
  if (who && c && looked >= LOOK.hold) { looked = 0; at = null; invite(c, who); }
}
/** Lets the passenger out beside the car `c` (null: where they are). False if there is no room for the door. */
export function letOut(c: Supercar | null): boolean {
  const g = guest; if (!g || g.phase !== 'in') return true;
  if (c) {
    const spot = [[SIDE, 0.1], [SIDE - 0.4, -0.6], [SIDE - 0.4, 0.9], [-SIDE, 0.1], [0, -CORNER], [0, CORNER]].map(([x, z]) => put(c, x, z)).find((p) => standable(p.x, p.z) && !inCar(c, p.x, p.z, 0.2));
    if (!spot) { useRoom.getState().say('There is no room to open the door here.'); return false; }
    const out = put(c, SIDE - 1.6, 0.1), on = put(c, SIDE - 1.6, 9);
    Object.assign(g, spot, { path: [out, on].filter((p) => standable(p.x, p.z)) });
  } else g.path = [];
  g.phase = 'leaving'; g.t = 0; g.amp = 0; looked = -1.5;
  sfx.doorOpen(); setTimeout(() => sfx.doorClose(), 700); show(null);
  return true;
}
