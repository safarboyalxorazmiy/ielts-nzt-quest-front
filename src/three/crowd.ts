/** The people out on the street: couples and others walking the pavements, crossing at the crossing, and standing about talking.
 *  Plain numbers; Citizens.tsx draws them. */
import { CITY, CROSSING, KIOSK } from './layout';
import { clear } from './roadRules';

interface Stop { x: number; z: number; look?: number; wait?: number; kerb?: boolean }   // look: yaw while stopped; kerb: wait here until the road is clear
/** `who`: which of the walkers (0–3 women, 4–7 men), one alone or two side by side. */
export interface Party { who: number[]; route: Stop[]; pace: number; i: number; x: number; z: number; yaw: number; wait: number; step: number; amp: number }
const N = CITY.kerb + 2.1, F = CITY.farKerb - 1.7, C = CROSSING.x;
const over = (x: number, near: number, far: number, wait: number, look: number): Stop[] => [
  { x, z: far, look, wait }, { x: C - 0.6, z: CITY.farKerb - 1.4 }, { x: C - 0.6, z: CITY.farKerb - 0.7, kerb: true }, { x: C - 0.6, z: CITY.kerb + 0.7 },
  { x: C - 4, z: near }, { x: C + 9, z: near, wait: 5, look: Math.PI }, { x: C + 0.9, z: CITY.kerb + 1.4 }, { x: C + 0.9, z: CITY.kerb + 0.7, kerb: true }, { x: C + 0.9, z: CITY.farKerb - 0.7 },
];
const there = (z: number, back: number, wait = 0): Stop[] => [{ x: -58, z }, { x: 62, z, wait }, { x: 62, z: back }, { x: -58, z: back, wait }];
const party = (who: number[], route: Stop[], pace: number, i: number, x: number): Party => {
  const to = route[i], from = route[(i + route.length - 1) % route.length], z = from.z;
  return { who, route, pace, i, x, z, yaw: Math.atan2(to.x - x, to.z - z), wait: 0, step: who[0] * 1.7, amp: 1 };
};
export const parties: Party[] = [
  party([0, 5], there(N, N + 0.35), 1.05, 1, -12),
  party([1, 4], there(F, F - 0.8), 1.0, 3, 9),
  party([3, 7], over(-11, N, CITY.shops + 1.1, 9, 0), 1.0, 1, -11),
  party([2, 6], [{ x: -16.6, z: CITY.shops + 1.2, look: 0.4, wait: 1e9 }], 1, 0, -16.6),   // outside Starbucks, talking
  party([5], there(F - 1.2, F - 1.9), 1.35, 1, 24),
  party([2], there(N - 0.05, N + 0.25), 1.25, 3, 21),
  party([4], over(6, N, CITY.shops + 1.4, 6, Math.PI), 1.25, 6, C + 9),
  party([1], there(F + 0.3, F - 0.6), 1.2, 1, -26),
  party([7], [{ x: KIOSK.maxX + 0.5, z: KIOSK.minZ - 0.6, look: -0.9, wait: 14 }, { x: 21.2, z: N - 0.1, wait: 4, look: Math.PI }], 1.15, 1, 8),
  party([6], there(N + 0.1, N - 0.1), 1.45, 1, -34),
];

const turnTo = (p: Party, yaw: number, k: number) => { p.yaw += Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)) * Math.min(1, k); };
/** One party's next `dt`. They wait for the visitor (`you`, or null when they are not out there) rather than walk through them. */
export function stroll(p: Party, dt: number, you: { x: number; z: number } | null, canCross: () => boolean = clear) {
  const to = p.route[p.i];
  let moving = false;
  if (p.wait > 0) {
    p.wait -= dt;
    if (to.look !== undefined) turnTo(p, to.look, dt * 2.5);
    if (p.wait <= 0) p.i = (p.i + 1) % p.route.length;
  } else {
    const dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz);
    if (d < 0.1) { if (!to.kerb || canCross()) { if (to.wait) p.wait = to.wait; else p.i = (p.i + 1) % p.route.length; } }
    else {
      const vx = you ? you.x - p.x : 99, vz = you ? you.z - p.z : 99, gap = Math.hypot(vx, vz);
      if (!(gap < (p.who.length > 1 ? 1.1 : 0.85) && (vx * dx + vz * dz) / ((gap || 1) * d) > 0.2)) {
        moving = true;
        turnTo(p, Math.atan2(dx, dz), dt * 4);
        const go = Math.min(d, p.pace * dt);
        p.x += (dx / d) * go; p.z += (dz / d) * go; p.step += go * 4.2;
      }
    }
  }
  p.amp += ((moving ? 1 : 0) - p.amp) * Math.min(1, dt * 5);
}
/** Where each of them is: a couple walk hand in hand, and stand face to face. */
export function places(p: Party): { x: number; z: number; yaw: number }[] {
  if (p.who.length < 2) return [{ x: p.x, z: p.z, yaw: p.yaw }];
  const still = 1 - p.amp;
  return [-1, 1].map((s) => {
    const off = s * (0.29 + 0.1 * still);
    return { x: p.x + Math.cos(p.yaw) * off, z: p.z - Math.sin(p.yaw) * off, yaw: p.yaw - s * still * 1.15 };
  });
}
