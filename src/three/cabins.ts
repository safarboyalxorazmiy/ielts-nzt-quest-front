/** What a car from a car park is called, and where its driver sits. Three real cabins (scripts/build_cabins.mjs) serve all eleven makes, each
 *  stretched so that its windows come where the car's own are. Plain numbers; Cabin.tsx draws them. */
import { MODELS } from './roadRules';

type Make = (typeof MODELS)[number]['name'];
export const TITLES: Record<Make, string> = {
  mercedes: 'Mercedes-Benz S-Class', bmw: 'BMW 7 Series', tesla: 'Tesla Model 3', kia: 'Kia Optima', evoque: 'Range Rover Evoque', golf: 'Golf R32', lexus: 'Lexus SC 300', porsche: 'Porsche 911 Turbo', ghost: 'Rolls-Royce Ghost', mustang: 'Ford Mustang 1967', skyline: 'Nissan Skyline GT-R',
};
/** Each make's windows: half their width, from what height to what, from how far back to how far ahead. */
const GLASS: Record<Make, [number, number, number, number, number]> = {
  mercedes: [0.86, 0.96, 1.48, -1.99, 1.15], bmw: [0.82, 0.95, 1.35, -1.94, 1.17], tesla: [0.82, 0.86, 1.45, -2.27, 1.36], kia: [0.78, 0.91, 1.42, -1.96, 1.18], evoque: [0.86, 0.98, 1.65, -2.07, 1.05], golf: [0.79, 0.72, 1.31, -1.92, 0.92],
  lexus: [0.86, 0.85, 1.25, -1.7, 0.83], porsche: [0.66, 0.86, 1.28, -1.33, 0.71], ghost: [0.8, 1.07, 1.48, -1.98, 1.01], mustang: [0.87, 0.92, 1.29, -1.6, 0.71], skyline: [0.88, 0.9, 1.26, -1.58, 0.94],
};
export type Cabin = 'tesla' | 'ghost' | 'mustang';
const INSIDE: Partial<Record<Make, Cabin>> = { tesla: 'tesla', mustang: 'mustang', porsche: 'mustang', skyline: 'mustang' };
/** The driver's eye in each cabin's own car. The Ghost's wheel is on the right, so it is turned round as in a mirror. */
const EYE: Record<Cabin, [number, number, number]> = { tesla: [0.36, 1.14, 0], ghost: [0.37, 1.15, -0.14], mustang: [0.37, 1.1, -0.35] };
/** The Ghost's dashboard reaches up to the level of a seated driver's eyes and would hide the road: whoever drives sits this much higher and further ahead. */
const RAISED: Record<Cabin, [number, number]> = { tesla: [0, 0], ghost: [0.12, 0.06], mustang: [0, 0] };
/** How far above and ahead of the driver's own place (0.68 below the eyes) each cabin's passenger seat is. */
const SEAT: Record<Cabin, [number, number]> = { tesla: [0, 0.06], ghost: [0, 0.06], mustang: [0.09, -0.04] };
/** `hips`: where the passenger sits. */
export interface Fit { cabin: Cabin; scale: [number, number, number]; at: [number, number, number]; eye: { x: number; y: number; z: number }; hips: [number, number, number] }
export const FITS: Fit[] = MODELS.map(({ name }) => {
  const cabin = INSIDE[name] ?? 'ghost', a = GLASS[cabin], b = GLASS[name], e = EYE[cabin], [up, on] = RAISED[cabin], [high, fore] = SEAT[cabin], sx = b[0] / a[0], sy = b[2] / a[2], sz = (b[4] - b[3]) / (a[4] - a[3]), z = b[4] - a[4] * sz;
  return { cabin, scale: [cabin === 'ghost' ? -sx : sx, sy, sz], at: [0, 0, z], eye: { x: e[0] * sx, y: (e[1] + up) * sy, z: (e[2] + on) * sz + z }, hips: [-e[0] * sx, e[1] * sy - 0.68 + high, e[2] * sz + z + fore] };
});
