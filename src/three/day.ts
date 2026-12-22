/** The time of day outside: the visitor's own. The browser knows their time zone, so it is morning, afternoon, evening or night
 *  in the garden when it is where they live. In development `?hour=22` in the address shows any other hour. */
import { create } from 'zustand';

const asked = import.meta.env.DEV && typeof location !== 'undefined' ? new URLSearchParams(location.search).get('hour') : null;
/** Hours since midnight on the visitor's clock, 0 to 24, to the nearest tenth. */
export const hourOf = (d: Date) => Math.round((d.getHours() + d.getMinutes() / 60) * 10) / 10 % 24;
const now = () => (asked !== null && Number.isFinite(Number(asked)) ? Number(asked) % 24 : hourOf(new Date()));

export const useDay = create<{ h: number; slept: number; update(): void; wake(h: number): void }>((set, get) => ({
  slept: 0,   // hours ahead of the clock, after sleeping at a hotel
  h: now(),
  /** It is `h` o’clock when they wake. */
  wake(h) { set({ slept: (((h - now()) % 24) + 24) % 24, h }); },
  update() { const h = Math.round(((now() + get().slept) % 24) * 10) / 10; if (h !== get().h) set({ h }); },
}));

/** The look of the sky by the hour, blended from each to the next. `dark`: 0 by day to 1 at night. `sun` black: it is down. */
const NIGHT = { zenith: [7, 11, 30], horizon: [24, 32, 66], veil: 0.62, tint: 0.85, sun: [0, 0, 0], az: 0, el: -0.2, lamps: 7, light: [120, 140, 205], dark: 1 };
const FRAMES = [
  { at: 0, ...NIGHT },
  { at: 6, ...NIGHT, az: -0.8, el: -0.1 },
  { at: 7.3, zenith: [84, 112, 170], horizon: [255, 176, 132], veil: 0.62, tint: 1.25, sun: [255, 178, 118], az: -0.7, el: 0.03, lamps: 3, light: [255, 214, 190], dark: 0.4 },
  { at: 9, zenith: [111, 168, 220], horizon: [255, 216, 168], veil: 0.8, tint: 1.7, sun: [255, 241, 201], az: -0.55, el: 0.16, lamps: 0, light: [255, 243, 224], dark: 0 },
  { at: 12.5, zenith: [93, 154, 214], horizon: [220, 235, 247], veil: 0.85, tint: 1.9, sun: [255, 255, 250], az: -0.1, el: 0.5, lamps: 0, light: [238, 246, 255], dark: 0 },
  { at: 15.8, zenith: [120, 140, 190], horizon: [255, 190, 120], veil: 0.75, tint: 1.45, sun: [255, 208, 138], az: 0.35, el: 0.2, lamps: 1.5, light: [255, 217, 168], dark: 0.15 },
  { at: 17.3, zenith: [42, 51, 88], horizon: [224, 120, 90], veil: 0.5, tint: 1.0, sun: [255, 138, 74], az: 0.6, el: 0.02, lamps: 6, light: [207, 214, 255], dark: 0.65 },
  { at: 18.6, ...NIGHT, az: 0.7, el: -0.1 },
  { at: 24, ...NIGHT },
];
export interface Sky { zenith: number[]; horizon: number[]; veil: number; tint: number; sun: number[]; az: number; el: number; lamps: number; light: number[]; dark: number }
export function sky(hour: number): Sky {
  const h = ((hour % 24) + 24) % 24;
  let i = 0;
  while (i < FRAMES.length - 2 && h > FRAMES[i + 1].at) i++;
  const a = FRAMES[i], b = FRAMES[i + 1], k = Math.max(0, Math.min(1, (h - a.at) / (b.at - a.at)));
  const n = (x: number, y: number) => x + (y - x) * k;
  const c = (x: number[], y: number[]) => x.map((v, j) => Math.round(n(v, y[j])));
  return { zenith: c(a.zenith, b.zenith), horizon: c(a.horizon, b.horizon), veil: n(a.veil, b.veil), tint: n(a.tint, b.tint), sun: c(a.sun, b.sun), az: n(a.az, b.az), el: n(a.el, b.el), lamps: n(a.lamps, b.lamps), light: c(a.light, b.light), dark: n(a.dark, b.dark) };
}
