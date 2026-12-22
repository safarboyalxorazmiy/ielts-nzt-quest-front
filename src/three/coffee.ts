/** The café's coffee machine: a cup is ground and poured under the spout, then drunk. It fills the energy bar. */
import { create } from 'zustand';
import { useRoom } from '../exam/store';
import { useSnacks } from './snacks';
import { sfx } from './sound';
import { SIP_SECONDS, useWater } from './water';

/** How long the machine takes over a cup, and how much of the energy bar the cup fills. */
export const BREW_SECONDS = 2.8, COFFEE = 0.4;

/** Three cups within a few minutes are too many: for a while the visitor runs twice as fast, shakes, and hears their own heart. */
export const TOO_MANY = 3, WITHIN = 5 * 60_000, RUSH = 22_000;
let cups: number[] = [], until = 0;
/** How strong the rush is, 0 to 1, fading over its last four seconds. */
export const rush = (now = performance.now()) => Math.max(0, Math.min(1, (until - now) / 4000));
/** A cup finished at `now`: how many that makes, lately. The last straw starts the rush and the count again. */
export function drank(now = performance.now()): number {
  cups = [...cups.filter((t) => now - t < WITHIN), now];
  const n = cups.length;
  if (n >= TOO_MANY) { cups = []; until = now + RUSH; beat(); }
  return n;
}
/** Rest, or the right tea, ends it at once. */
export const calm = () => { cups = []; until = 0; };
let beating = false;
function beat() {
  if (beating) return;
  beating = true;
  const on = () => { const r = rush(); if (!r) { beating = false; return; } sfx.heart(r); setTimeout(on, 430 + (1 - r) * 380); };
  on();
}

interface Coffee { at: number | null; bought: boolean; make(): boolean; serve(): void }   // at: performance.now() when the current cup was asked for
export const useCoffee = create<Coffee>((set, get) => ({
  at: null, bought: false,
  /** A cup made by somebody else, handed over ready to drink. */
  serve() {
    const wait = 500;
    set({ at: performance.now() + wait - BREW_SECONDS * 1000, bought: true });
    setTimeout(() => sfx.sip(), wait + 700);
    setTimeout(() => { set({ at: null }); useSnacks.getState().feed(COFFEE); warn(drank()); }, wait + SIP_SECONDS * 1000);
  },
  make() {
    if (get().at !== null || useSnacks.getState().having || useWater.getState().sipping !== null) return false;   // one thing at a time
    set({ at: performance.now(), bought: false });
    sfx.grind();
    setTimeout(() => sfx.pour(), 1100);
    setTimeout(() => sfx.pour(), 1800);
    setTimeout(() => sfx.sip(), BREW_SECONDS * 1000 + 700);
    setTimeout(() => { set({ at: null }); useSnacks.getState().feed(COFFEE); warn(drank()); }, (BREW_SECONDS + SIP_SECONDS) * 1000);
    return true;
  },
}));

/** Said a moment later, after the word on energy. */
function warn(n: number) {
  if (n < TOO_MANY - 1) return;
  setTimeout(() => useRoom.getState().say(n >= TOO_MANY ? 'Too much coffee! Your heart is racing.' : 'That is two coffees. A third might be too much…'), n >= TOO_MANY ? 60 : 1500);
}
