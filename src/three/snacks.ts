/** The café's snack machine. The visitor has an energy bar beside the water bar: it runs down slowly while they are in the
 *  room and a snack fills it. Whichever snack they look at is what drops; it is free. Kept in localStorage, like the water. */
import { create } from 'zustand';
import { SHELVES, VENDING } from './layout';
import { sfx } from './sound';

export type Shape = 'bag' | 'bar' | 'box' | 'tube' | 'can';
export interface Snack { brand: Brand; shape: Shape; fills: number }
export type Brand = 'Lay’s' | 'Doritos' | 'Snickers' | 'KitKat' | 'Oreo' | 'Pringles' | 'Coca-Cola' | 'Fanta';
/** Two kinds to a shelf, left and right, from the top shelf down; and how much of the bar each fills. */
export const SNACKS: Snack[] = [
  { brand: 'Lay’s', shape: 'bag', fills: 0.3 }, { brand: 'Doritos', shape: 'bag', fills: 0.3 },
  { brand: 'Snickers', shape: 'bar', fills: 0.35 }, { brand: 'KitKat', shape: 'bar', fills: 0.35 },
  { brand: 'Oreo', shape: 'box', fills: 0.35 }, { brand: 'Pringles', shape: 'tube', fills: 0.3 },
  { brand: 'Coca-Cola', shape: 'can', fills: 0.25 }, { brand: 'Fanta', shape: 'can', fills: 0.25 },
];
/** What the street's kitchens serve, numbered on from the machine's snacks (meals.ts draws them); and how much each fills. */
export const MEALS = [0.6, 0.5];
/** A snack takes this long to drop, and then this long to eat, in this many bites. */
export const DROP_SECONDS = 1.1, EAT_SECONDS = 2.7, BITES = [0.28, 0.48, 0.68];
/** A full bar lasts forty minutes in the room. */
export const FULL_FOR = 40 * 60 * 1000;
export const HUNGRY = 0.2;
const KEY = 'nzt.quest.energy';
const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const spent = (level: number, ms: number) => clamp(level - ms / FULL_FOR);

/** Where the window's middle is across the machine, seen from the front (its panel takes up the right-hand side). */
export const GLASS_X = -0.1;
/** The snack a look from `eye` along `dir` lands on: the nearest one, even when the look falls beside the window. */
export function snackAt(eye: { x: number; y: number; z: number }, dir: { x: number; y: number; z: number }): number {
  const t = dir.x < -0.05 ? (VENDING.maxX - eye.x) / dir.x : 1, y = eye.y + dir.y * t;
  const across = (VENDING.minZ + VENDING.maxZ) / 2 - (eye.z + dir.z * t);
  const row = SHELVES.reduce((best, s, i) => (Math.abs(s + 0.09 - y) < Math.abs(SHELVES[best] + 0.09 - y) ? i : best), 0);
  return row * 2 + (across > GLASS_X ? 1 : 0);
}

function load(): number {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (typeof v === 'number') return clamp(v); } catch { /* private window */ }
  return 0.6;
}
const save = (v: number) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private window */ } };

interface Snacks {
  level: number;
  at: number;                                       // when `level` was last worked out
  aim: number;                                      // the snack being looked at (an index into SNACKS)
  having: { snack: number; at: number } | null;     // the snack on its way down, or being eaten, and when it was asked for
  eaten: number;
  tick(): void;
  feed(amount: number): void;
  spend(amount: number): void;
  take(): boolean;
  serve(meal: number): void;
}
export const useSnacks = create<Snacks>((set, get) => ({
  level: load(), at: Date.now(), aim: 0, having: null, eaten: 0,
  tick() {
    const now = Date.now(), level = spent(get().level, now - get().at);
    set({ level, at: now });
    save(level);
  },
  feed(amount) {
    get().tick();
    const level = clamp(get().level + amount);
    set({ level, eaten: get().eaten + 1 });
    save(level);
  },
  spend(amount) { const level = clamp(get().level - amount); set({ level }); save(level); },
  serve(meal) {
    const wait = 350;
    set({ having: { snack: SNACKS.length + meal, at: performance.now() + wait - DROP_SECONDS * 1000 } });
    BITES.forEach((b) => setTimeout(() => sfx.crunch(), wait + b * EAT_SECONDS * 1000));
    setTimeout(() => { set({ having: null }); get().feed(MEALS[meal]); }, wait + EAT_SECONDS * 1000);
  },
  take() {
    if (get().having) return false;
    const aim = get().aim, snack = SNACKS[aim];
    set({ having: { snack: aim, at: performance.now() } });
    sfx.vend();
    setTimeout(() => sfx.thud(), DROP_SECONDS * 780);
    BITES.forEach((b) => setTimeout(() => (snack.shape === 'can' ? sfx.sip() : sfx.crunch()), (DROP_SECONDS + b * EAT_SECONDS) * 1000));
    setTimeout(() => {
      set({ having: null });
      get().feed(snack.fills);
    }, (DROP_SECONDS + EAT_SECONDS) * 1000);
    return true;
  },
}));
