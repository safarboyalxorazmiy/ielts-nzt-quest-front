/** The map, and going somewhere from it: the place picked, the way to it, and the taxi that takes the visitor straight there. */
import { create } from 'zustand';
import { useRoom } from '../exam/store';
import { leaveBoat } from './helm';
import { deep, landY, roadAt, standable } from './layout';
import { route, type Sight } from './places';
import { abroad, pose } from './pose';
import { dropRide } from './ride';
import { sfx } from './sound';
import { leaveCar } from './wheel';

/** `target`: where the visitor is going; `way`: the way there; `dark`: the moment the taxi is under way. */
export const useMap = create<{ open: boolean; target: Sight | null; way: { x: number; z: number }[]; dark: boolean }>(() => ({ open: false, target: null, way: [], dark: false }));
export const toggleMap = (open = !useMap.getState().open) => { if (!useMap.getState().dark) { sfx.click(); useMap.setState({ open }); } };
export const wayFrom = (s: Sight) => route({ x: abroad.x, z: abroad.z }, s);
export function headFor(s: Sight | null) { useMap.setState({ target: s, way: s ? wayFrom(s) : [], ...(s ? { open: false } : {}) }); }
/** Any spot on the map as somewhere to go: the nearest place to it where a person can stand, off the road. */
export function pinAt(x: number, z: number): Sight | null {
  for (let r = 0; r < 60; r += 2) for (let i = 0; i < Math.max(1, r * 2); i++) {
    const a = (i / Math.max(1, r * 2)) * Math.PI * 2, p = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r };
    if (standable(p.x, p.z) && !deep(p.x, p.z) && !roadAt(p.x, p.z)) return { id: 'pin', name: 'Dropped pin', what: 'A spot on the map', group: 'service', ...p, yaw: 0 };
  }
  return null;
}
/** Takes the visitor there: they are out of whatever they were in, and stand before its door. */
export function taxi(s: Sight) {
  const { phase, say } = useRoom.getState(); if (useMap.getState().dark) return;
  if (phase !== 'walking') { say('Stand up first.'); return; }
  sfx.till();
  useMap.setState({ open: false, dark: true, target: null, way: [] });
  setTimeout(() => { leaveCar(); leaveBoat(); dropRide(); Object.assign(pose, { x: s.x, z: s.z, yaw: s.yaw, pitch: 0, y: landY(s.x, s.z), level: 0, branch: null, speed: 0 }); }, 520);
  setTimeout(() => { useMap.setState({ dark: false }); sfx.doorClose(); say(s.name); }, 1250);
}
/** Looks again at the way there; called a few times a second. */
export function follow() {
  const { target } = useMap.getState(); if (!target) return;
  if (Math.hypot(target.x - abroad.x, target.z - abroad.z) < 9) { useRoom.getState().say(`You have arrived: ${target.name}.`); sfx.ding(); useMap.setState({ target: null, way: [] }); return; }
  useMap.setState({ way: wayFrom(target) });
}
