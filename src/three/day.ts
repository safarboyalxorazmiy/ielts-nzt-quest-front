/** The time of day in the exam room's window: morning when the visitor arrives, evening by the time they leave. It moves
 *  with whichever is further on: the sections of their full mock done so far, or the time spent here (a whole IELTS
 *  sitting takes about three hours, so three hours brings evening on its own). It never goes back, and it is kept for the
 *  browser tab, so a section taken on nzt48.uk and back carries on the same day. */
import { create } from 'zustand';
import type { Sitting } from '../api/types';

const KEY = 'nzt.quest.day';
export const DAY_MS = 3 * 60 * 60 * 1000;

/** How far through the day, 0 (morning) to 1 (evening). */
export function dayProgress(ms: number, sitting: Sitting | null, allDone: boolean, before = 0): number {
  const stages = sitting?.stages ?? [];
  const done = allDone ? 1 : stages.length ? stages.filter((s) => s.band != null).length / stages.length : 0;
  return Math.max(before, Math.min(1, Math.max(ms / DAY_MS, done)));
}

function saved(): { start: number; p: number } {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as { start?: number; p?: number } | null;
    if (s && typeof s.start === 'number' && typeof s.p === 'number') return { start: s.start, p: s.p };
  } catch { /* private window */ }
  return { start: Date.now(), p: 0 };
}

export const useDay = create<{ start: number; p: number; update(sitting: Sitting | null, allDone: boolean): void }>((set, get) => ({
  ...saved(),
  update(sitting, allDone) {
    const { start, p } = get();
    const next = dayProgress(Date.now() - start, sitting, allDone, p);
    try { sessionStorage.setItem(KEY, JSON.stringify({ start, p: next })); } catch { /* private window */ }
    if (Math.abs(next - p) > 0.002 || next === 1) set({ p: next });
  },
}));

/** The look of the sky at the given progress, blended between morning, midday, afternoon and evening. */
const FRAMES = [
  { at: 0.0, zenith: [111, 168, 220], horizon: [255, 216, 168], veil: 0.8, tint: 1.7, sun: [255, 241, 201], az: -0.55, el: 0.16, lamps: 0, light: [255, 243, 224] },
  { at: 0.35, zenith: [93, 154, 214], horizon: [220, 235, 247], veil: 0.85, tint: 1.9, sun: [255, 255, 250], az: -0.1, el: 0.5, lamps: 0, light: [238, 246, 255] },
  { at: 0.7, zenith: [120, 140, 190], horizon: [255, 190, 120], veil: 0.75, tint: 1.45, sun: [255, 208, 138], az: 0.35, el: 0.2, lamps: 1.5, light: [255, 217, 168] },
  { at: 1.0, zenith: [42, 51, 88], horizon: [224, 120, 90], veil: 0.5, tint: 1.0, sun: [255, 138, 74], az: 0.6, el: 0.02, lamps: 6, light: [207, 214, 255] },
] as const;
export type Sky = { zenith: number[]; horizon: number[]; veil: number; tint: number; sun: number[]; az: number; el: number; lamps: number; light: number[] };
export function sky(p: number): Sky {
  let i = 0;
  while (i < FRAMES.length - 2 && p > FRAMES[i + 1].at) i++;
  const a = FRAMES[i], b = FRAMES[i + 1], k = Math.max(0, Math.min(1, (p - a.at) / (b.at - a.at)));
  const n = (x: number, y: number) => x + (y - x) * k;
  const c = (x: readonly number[], y: readonly number[]) => x.map((v, j) => Math.round(n(v, y[j])));
  return { zenith: c(a.zenith, b.zenith), horizon: c(a.horizon, b.horizon), veil: n(a.veil, b.veil), tint: n(a.tint, b.tint), sun: c(a.sun, b.sun), az: n(a.az, b.az), el: n(a.el, b.el), lamps: n(a.lamps, b.lamps), light: c(a.light, b.light) };
}
