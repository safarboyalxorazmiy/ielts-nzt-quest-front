/** Boats to take out: E beside one gets in, W and S go and slow down, A and D steer, and E beside a pier or a shore gets out again.
 *  Plain numbers; Harbour.tsx draws them. */
import { create } from 'zustand';
import { useRoom } from '../exam/store';
import { afloat, LAKE, landY, PIERS, rise, SEA, standable } from './layout';
import { pose } from './pose';
import { setEngine, sfx } from './sound';

export type Hull = 'speedboat' | 'yacht' | 'motorboat';
export interface Boat { hull: Hull; name: string; x: number; z: number; yaw: number; v: number; steer: number }
/** Half its width and length, its speed, how it pulls and turns, and the helmsman's place in it (+z ahead) and eyes above the water. */
export const HULLS: Record<Hull, { half: { x: number; z: number }; top: number; pull: number; turn: number; at: { x: number; z: number }; eye: number }> = {
  speedboat: { half: { x: 1.15, z: 3.4 }, top: 19, pull: 5, turn: 0.75, at: { x: 0.35, z: -0.35 }, eye: 1.75 },
  yacht: { half: { x: 2.4, z: 9 }, top: 12, pull: 2, turn: 0.32, at: { x: 0, z: -0.6 }, eye: 5.1 },
  motorboat: { half: { x: 0.85, z: 2.2 }, top: 7, pull: 2.4, turn: 0.8, at: { x: 0, z: -1.1 }, eye: 1.45 },
};
const [quay, head, jetty] = PIERS;
export const BOATS: Boat[] = [
  { hull: 'speedboat', name: 'Speedboat', x: 650, z: quay.minZ - 1.7, yaw: -Math.PI / 2, v: 0, steer: 0 },
  { hull: 'yacht', name: 'Motor yacht', x: head.maxX + 3, z: 570, yaw: 0, v: 0, steer: 0 },
  { hull: 'motorboat', name: 'Motorboat', x: jetty.maxX + 1.35, z: jetty.maxZ - 3, yaw: 0, v: 0, steer: 0 },
];
export const useHelm = create<{ boat: number | null; knots: number; ashore: boolean }>(() => ({ boat: null, knots: 0, ashore: false }));
export const sailing = () => useHelm.getState().boat !== null;
const own = (b: Boat, x: number, z: number) => ({ x: b.x + x * Math.cos(b.yaw) + z * Math.sin(b.yaw), z: b.z - x * Math.sin(b.yaw) + z * Math.cos(b.yaw) });
/** Room for the boat there: nothing but water under its outline, and no other boat. */
export function floats(b: Boat): boolean {
  const h = HULLS[b.hull];
  return [[0, 1], [0.8, 0.6], [-0.8, 0.6], [1, 0], [-1, 0], [1, -0.55], [-1, -0.55], [0.8, -1], [-0.8, -1]].every(([x, z]) => { const p = own(b, x * h.half.x, z * h.half.z); return afloat(p.x, p.z, 0.1); })
    && BOATS.every((o) => o === b || Math.hypot(o.x - b.x, o.z - b.z) > h.half.x + HULLS[o.hull].half.x + 0.4);
}
/** The boat within a step of somebody who looks towards it. */
export function boatAt(p: { x: number; z: number }, look: { x: number; z: number }): number | null {
  const i = BOATS.findIndex((b) => {
    const h = HULLS[b.hull].half, dx = p.x - b.x, dz = p.z - b.z, s = Math.sin(b.yaw), c = Math.cos(b.yaw), x = Math.max(0, Math.abs(dx * c - dz * s) - h.x), z = Math.max(0, Math.abs(dx * s + dz * c) - h.z);
    return Math.hypot(x, z) < 2.4 && (-dx * look.x - dz * look.z) / ((Math.hypot(dx, dz) || 1) * (Math.hypot(look.x, look.z) || 1)) > 0.2;
  });
  return i < 0 ? null : i;
}
export function castOff(i: number) { pose.yaw = BOATS[i].yaw + Math.PI; pose.pitch = -0.08; useHelm.setState({ boat: i, knots: 0, ashore: false }); sfx.doorOpen(); setEngine(true, 0.7); }
/** The nearest dry spot to step out on, if there is one beside the boat. */
export function landing(b: Boat): { x: number; z: number } | null {
  const h = HULLS[b.hull].half;
  for (const out of [0.7, 1.3, 2, 3, 4.5, 6]) for (const [x, z] of [[1, 0], [-1, 0], [1, 0.5], [-1, 0.5], [1, -0.5], [-1, -0.5], [0, 1], [0, -1]]) {
    const p = own(b, x * (h.x + out), z * (h.z + (x ? 0 : out))); if (!rise(p.x, p.z) && standable(p.x, p.z)) return p;   // not up onto a bridge from under it
  }
  return null;
}
export function ashore() {
  const { boat } = useHelm.getState(); if (boat === null) return;
  const b = BOATS[boat], { say } = useRoom.getState(); if (Math.abs(b.v) > 1.5) { say('Slow down first.'); return; }
  const to = landing(b); if (!to) { say('Come alongside a pier or the beach to get out.'); return; }
  leaveBoat(); pose.x = to.x; pose.z = to.z; pose.y = landY(to.x, to.z);
}
export function leaveBoat() { const { boat } = useHelm.getState(); if (boat === null) return; BOATS[boat].v = 0; setEngine(false); useHelm.setState({ boat: null, knots: 0, ashore: false }); }
/** How the water lifts a boat, and tips it. */
export const swell = (x: number, z: number, t: number) => (Math.hypot(x - LAKE.x, z - LAKE.z) < 120 ? 0.35 : 1) * (0.07 * Math.sin(t * 1.1 + x * 0.09) + 0.05 * Math.sin(t * 0.77 + z * 0.13));
let time = 0;
export function steer(dt: number, gas: number, wheel: number) {
  const { boat, knots, ashore: near } = useHelm.getState(); if (boat === null) return;
  const b = BOATS[boat], h = HULLS[b.hull], was = { x: b.x, z: b.z, yaw: b.yaw }; time += dt;
  b.v += gas * h.pull * dt; b.v -= b.v * dt * (gas ? h.pull / h.top : 0.45); b.v = Math.max(-2.5, Math.min(h.top, b.v));
  b.steer += (wheel - b.steer) * Math.min(1, dt * 3);
  b.yaw -= b.steer * h.turn * dt * Math.min(1, Math.abs(b.v) / 3) * Math.sign(b.v || 1);
  b.x += Math.sin(b.yaw) * b.v * dt; b.z += Math.cos(b.yaw) * b.v * dt;
  if (!floats(b)) {   // aground, or against a pier: it stops there, and may still turn or back away
    const yaw = b.yaw; Object.assign(b, was); b.yaw = yaw; if (!floats(b)) b.yaw = was.yaw;
    b.v *= -0.2;
  }
  pose.yaw += b.yaw - was.yaw;
  const p = own(b, h.at.x, h.at.z); pose.x = p.x; pose.z = p.z; pose.y = SEA + h.eye + swell(b.x, b.z, time) - 1.65; pose.speed = 0;
  setEngine(true, 0.6 + (Math.abs(b.v) / h.top) * 0.9);
  const now = Math.round(Math.abs(b.v) * 1.94), dry = Math.abs(b.v) < 1.5 && landing(b) !== null;
  if (now !== knots || dry !== near) useHelm.setState({ knots: now, ashore: dry });
}
