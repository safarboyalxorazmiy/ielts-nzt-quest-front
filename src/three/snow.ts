/** The snowy garden: throwing snowballs, and building a snowman a piece at a time (he is kept in this browser). Plain numbers and
 *  rules here; Garden.tsx draws them. */
import { create } from 'zustand';
import { CAFE_SHELL, CARS, ENTRY_SHELL, EXAM_SHELL, GROUND, SNOWMAN } from './layout';
import { sfx } from './sound';

const KEY = 'nzt.quest.snowman';
/** Bottom, middle, head, then his face, hat and scarf. */
export const SNOWMAN_STAGES = 4;
export const NEXT_PIECE = ['Roll the bottom ball', 'Add the middle', 'Add the head', 'Give him a face and a hat', ''];
const THROW_GAP = 380;   // ms between throws

type V3 = [number, number, number];
export interface Ball { p: V3; v: V3; live: boolean }
/** The balls in the air, reused in turn. */
export const balls: Ball[] = Array.from({ length: 8 }, () => ({ p: [0, 0, 0], v: [0, 0, 0], live: false }));
let next = 0, last = -Infinity;

function savedStage(): number {
  try { const n = Number(localStorage.getItem(KEY)); return Number.isInteger(n) && n > 0 && n <= SNOWMAN_STAGES ? n : 0; } catch { return 0; }
}

interface Snow { thrown: number; stage: number; throwBall(eye: V3, dir: V3): boolean; build(): void }
export const useSnow = create<Snow>((set, get) => ({
  thrown: 0,
  stage: savedStage(),
  throwBall(eye, dir) {
    const now = performance.now();
    if (now - last < THROW_GAP) return false;
    last = now;
    const b = balls[next]; next = (next + 1) % balls.length;
    // from the right hand, aimed so that it crosses the middle of the view a few metres out
    const flat = Math.hypot(dir[0], dir[2]) || 1, right = [-dir[2] / flat, dir[0] / flat];
    b.p = [eye[0] + right[0] * 0.2 + dir[0] * 0.3, eye[1] - 0.16 + dir[1] * 0.3, eye[2] + right[1] * 0.2 + dir[2] * 0.3];
    const aim = [0, 1, 2].map((i) => eye[i] + dir[i] * 7 - b.p[i]), len = Math.hypot(...aim);
    b.v = [(aim[0] / len) * 13, (aim[1] / len) * 13 + 1.6, (aim[2] / len) * 13];
    b.live = true;
    set({ thrown: get().thrown + 1 });
    sfx.toss();
    return true;
  },
  build() {
    if (get().stage >= SNOWMAN_STAGES) return;
    const stage = get().stage + 1;
    set({ stage });
    try { localStorage.setItem(KEY, String(stage)); } catch { /* private window */ }
    sfx.splat();
  },
}));

interface Solid { min: V3; max: V3 }
const SOLIDS: Solid[] = [
  { min: [EXAM_SHELL.minX, -1, EXAM_SHELL.minZ], max: [EXAM_SHELL.maxX, EXAM_SHELL.height, EXAM_SHELL.maxZ] },
  { min: [ENTRY_SHELL.minX, -1, ENTRY_SHELL.minZ], max: [ENTRY_SHELL.maxX, ENTRY_SHELL.height, ENTRY_SHELL.maxZ] },
  { min: [CAFE_SHELL.minX, -1, CAFE_SHELL.minZ], max: [CAFE_SHELL.maxX, CAFE_SHELL.height, CAFE_SHELL.maxZ] },
  ...CARS.map((c): Solid => ({ min: [c.x - 2.1, -1, c.z - 0.8], max: [c.x + 2.1, 1.05, c.z + 0.8] })),
];
/** The snowman's balls: height of the middle, radius. */
export const SNOWMAN_BALLS: [number, number][] = [[0.36, 0.44], [0.98, 0.32], [1.45, 0.22]];

/** What a point is inside: the way out of it (its surface's normal), or null in clear air. `from` is where it came from. */
export function hitAt(p: V3, from: V3, stage: number): V3 | null {
  if (p[1] <= GROUND) return [0, 1, 0];
  for (let i = 0; i < Math.min(stage, 3); i++) {
    const [y, r] = SNOWMAN_BALLS[i], d: V3 = [p[0] - SNOWMAN.x, p[1] - y, p[2] - SNOWMAN.z], n = Math.hypot(...d);
    if (n < r) return n ? [d[0] / n, d[1] / n, d[2] / n] : [0, 1, 0];
  }
  for (const s of SOLIDS) {
    if (![0, 1, 2].every((a) => p[a] > s.min[a] && p[a] < s.max[a])) continue;
    // the face it came in by: the one axis it was still outside on
    for (const a of [0, 2, 1]) {
      const n: V3 = [0, 0, 0];
      if (from[a] <= s.min[a]) { n[a] = -1; return n; }
      if (from[a] >= s.max[a]) { n[a] = 1; return n; }
    }
    return [0, 1, 0];
  }
  return null;
}

/** Moves a ball on by `dt`; when it lands, stops it there and gives the surface's normal. */
export function fly(b: Ball, dt: number, stage: number): V3 | null {
  const steps = Math.max(1, Math.ceil((Math.hypot(...b.v) * dt) / 0.05)), h = dt / steps;
  for (let i = 0; i < steps; i++) {
    const from: V3 = [...b.p];
    b.v[1] -= 9.8 * h;
    b.p = [b.p[0] + b.v[0] * h, b.p[1] + b.v[1] * h, b.p[2] + b.v[2] * h];
    const n = hitAt(b.p, from, stage);
    if (n) { b.p = from; b.live = false; return n; }
  }
  if (Math.hypot(b.p[0], b.p[2]) > 60) b.live = false;
  return null;
}
