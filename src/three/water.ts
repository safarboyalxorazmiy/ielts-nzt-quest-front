/** Drinking at the hall's water cooler. The visitor has a water bar that runs down slowly while they are in the room and
 *  fills by a cupful at the cooler; the cooler's big bottle goes down a little with every cup and is swapped for a full
 *  one when it runs low. Both are kept in localStorage, so a break and a reload don't reset them. */
import { create } from 'zustand';
import { sfx } from './sound';

const KEY = 'nzt.quest.water';
/** A full bar lasts half an hour in the room. Time away from the room doesn't count. */
export const EMPTY_AFTER = 30 * 60 * 1000;
/** One cup: how much of the bar it fills, how much of the cooler's bottle it takes, and how long the drink takes. */
export const CUP = 0.35, CUP_FROM_BOTTLE = 0.06, SIP_SECONDS = 1.9;
export const THIRSTY = 0.25;

interface Saved { level: number; bottle: number }
const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** The bar `ms` after it stood at `level`. */
export const drained = (level: number, ms: number) => clamp(level - ms / EMPTY_AFTER);
/** The bar and the bottle after one cup. A bottle too low for another cup is replaced by a full one. */
export function afterCup(level: number, bottle: number): Saved {
  const left = bottle - CUP_FROM_BOTTLE;
  return { level: clamp(level + CUP), bottle: left < CUP_FROM_BOTTLE ? 1 : left };
}

function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Saved> | null;
    if (s && typeof s.level === 'number' && typeof s.bottle === 'number') return { level: clamp(s.level), bottle: clamp(s.bottle) };
  } catch { /* private window */ }
  return { level: 0.55, bottle: 0.8 };
}
const save = (s: Saved) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window */ } };

interface Water extends Saved {
  at: number;                 // when `level` was last worked out
  sipping: number | null;     // performance.now() when the current drink started
  refreshed: number;          // bumped after each drink, for the short refreshed glow
  tick(): void;
  add(amount: number): void;
  drink(): boolean;
}

export const useWater = create<Water>((set, get) => ({
  ...load(),
  at: Date.now(),
  sipping: null,
  refreshed: 0,
  tick() {
    const now = Date.now(), { level, at, bottle } = get();
    const next = drained(level, now - at);
    set({ level: next, at: now });
    save({ level: next, bottle });
  },
  /** Drunk from a bottle of one's own, or sweated out. */
  add(amount) { const level = clamp(get().level + amount); set({ level, at: Date.now(), refreshed: get().refreshed + (amount > 0 ? 1 : 0) }); save({ level, bottle: get().bottle }); },
  drink() {
    if (get().sipping !== null) return false;
    get().tick();
    set({ sipping: performance.now() });
    sfx.pour();
    setTimeout(() => sfx.sip(), 700);
    setTimeout(() => {
      get().tick();
      const next = afterCup(get().level, get().bottle);
      set({ ...next, at: Date.now(), sipping: null, refreshed: get().refreshed + 1 });
      save(next);
    }, SIP_SECONDS * 1000);
    return true;
  },
}));
