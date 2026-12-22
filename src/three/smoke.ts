/** A cigarette from the packet bought at the kiosk (shop.ts): it is taken out of the box, then lit. Outside only: it is put out at any door, and it costs a cough
 *  and some energy. Rules only; Cigarette.tsx draws it. */
import { useRoom } from '../exam/store';
import { useShop } from './shop';
import { useSnacks } from './snacks';
import { sfx } from './sound';

/** Seconds: how long one lasts, when each puff is drawn, and how long after that it is breathed out. */
export const LASTS = 27, PUFFS = [2, 8, 14, 20], DRAW = 1.5, OUT = 2.1, BREATH = 1.3;
export const COSTS = 0.12;
/** Seconds after the packet is reached for: it is up; its lid is open; a cigarette is out of it; that is between the lips; the packet goes; it is lit. */
export const TAKE = { up: 0.55, open: 0.95, out: 1.6, lips: 2.3, away: 2.05, lit: 3.1 };
export const smoke: { taking: number | null; at: number | null; done: number } = { taking: null, at: null, done: 0 };   // `at`: seconds, when it was lit; `done`: puffs drawn so far

/** Reaches for the packet, if there is anything in it. */
export function takeOut(now: number): boolean {
  if (smoke.at !== null || smoke.taking !== null || !useShop.getState().takeOne()) return false;
  smoke.taking = now; sfx.packet();
  return true;
}
export function lightUp(now: number): boolean {
  if (smoke.at !== null) return false;
  smoke.taking = null; smoke.at = now; smoke.done = 0;
  sfx.lighter();
  return true;
}
/** How hard it is being drawn on, 0 to 1, `t` seconds after it was lit. */
export const drawing = (t: number) => Math.max(0, ...PUFFS.map((p) => (t > p && t < p + DRAW ? Math.sin(((t - p) / DRAW) * Math.PI) : 0)));
/** Whether smoke is being breathed out. */
export const breathing = (t: number) => PUFFS.some((p) => t > p + OUT && t < p + OUT + BREATH);

export function updateSmoke(now: number, outside: boolean) {
  if (smoke.taking !== null) {
    if (!outside) { smoke.taking = null; useShop.getState().putBack(); useRoom.getState().say('You put it back. No smoking inside.'); }
    else if (now - smoke.taking >= TAKE.lit) lightUp(now);
    return;
  }
  if (smoke.at === null) return;
  const t = now - smoke.at, { say } = useRoom.getState();
  if (!outside) { smoke.at = null; say('You put it out at the door. No smoking inside.'); return; }
  while (smoke.done < PUFFS.length && t > PUFFS[smoke.done] + OUT) { smoke.done++; sfx.exhale(); }
  if (t < LASTS) return;
  smoke.at = null;
  sfx.cough();
  const s = useSnacks.getState();
  s.tick();
  useSnacks.setState({ level: Math.max(0, useSnacks.getState().level - COSTS) });
  s.tick();
  say('Cough, cough… That cost you some energy.');
}
