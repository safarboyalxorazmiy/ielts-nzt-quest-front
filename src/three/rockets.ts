/** Fireworks over the town: a box to light in the garden and another on the roof, volleys of their own after dark, and a long
 *  show at midnight on New Year's Eve, by the visitor's own clock. Fireworks.tsx draws them. */
import { FIREWORKS } from './layout';
import { sfx } from './sound';

export const RISE = 0.95, GLOW = 2.3;   // seconds going up, and burning out
type V3 = [number, number, number];
export interface Rocket { at: number; from: V3; to: V3; hue: number; hue2: number; shape: 'ball' | 'ring' | 'willow'; size: number; seed: number; whistled: boolean; banged: boolean }
export const rockets: Rocket[] = [];
export const MOST = 14;

const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];
export function launch(at: number, from: V3, to: V3, size = 1) {
  if (rockets.length >= MOST) return;
  const hue = Math.random();
  rockets.push({ at, from, to, hue, hue2: Math.random() < 0.5 ? hue : (hue + 0.12 + Math.random() * 0.5) % 1, shape: pick(['ball', 'ball', 'ring', 'willow'] as const), size, seed: Math.random() * 1000, whistled: false, banged: false });
}
/** A few over the roofs, where the big window, the garden and the roof can all see them. */
export function volley(now: number, n = 3 + Math.floor(Math.random() * 3)) {
  for (let i = 0; i < n; i++) {
    const x = -24 + Math.random() * 42, z = -42 - Math.random() * 8;
    launch(now + i * (0.35 + Math.random() * 0.5), [x + (Math.random() - 0.5) * 5, 2, z], [x, 15 + Math.random() * 10, z], 1.25);
  }
}

let show: { from: V3; left: number; next: number } | null = null;
export const showing = () => show !== null;
/** Light the fuse of a box: twelve rockets, one after another. */
export function light(i: number, now: number): boolean {
  if (show) return false;
  const b = FIREWORKS[i];
  show = { from: [b.x, b.y + 0.4, b.z], left: 12, next: now + 1.2 };
  sfx.fuse();
  return true;
}

/** The first quarter of an hour of the year. */
export const isNewYear = (d: Date) => d.getMonth() === 0 && d.getDate() === 1 && d.getHours() === 0 && d.getMinutes() < 15;

let next = 4;
export function updateFireworks(now: number, dark: boolean, date: Date) {
  for (let i = rockets.length - 1; i >= 0; i--) if (now > rockets[i].at + RISE + GLOW) rockets.splice(i, 1);
  if (show && now >= show.next) {
    const [x, y, z] = show.from;
    launch(now, show.from, [x + (Math.random() - 0.5) * 20, y + 15 + Math.random() * 6, z - 16 - Math.random() * 7]);
    show.next = now + 0.4 + Math.random() * 0.35;
    if (--show.left === 0) show = null;
  }
  const party = isNewYear(date);
  if ((dark || party) && now >= next) { volley(now, party ? 4 : undefined); next = now + (party ? 1.6 : 14 + Math.random() * 16); }
}
