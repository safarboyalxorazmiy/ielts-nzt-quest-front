/** Using the restroom, in the visitor's own view: at a free cubicle E walks them in, they turn round, the door shuts and
 *  bolts (its sign turns to Occupied) and they sit down on the toilet, lid down, fully dressed. E (or Esc) stands them up:
 *  the cistern flushes, the bolt slides back, the door opens and they walk out. Then a basin and E washes the hands. */
import { create } from 'zustand';
import { REST, STALLS } from './layout';
import { pose } from './pose';
import { sfx } from './sound';

/** Whether the restrooms can be seen at all just now (from the lobby inwards), kept by Restroom: nothing in them is drawn otherwise. */
export const rest = { shown: true };

export type ToiletPhase = 'idle' | 'entering' | 'sitting' | 'leaving';
/** Seconds: walk to the doorway, turn round inside, sit down; and on the way out, stand up, walk out. */
export const IN = [0.8, 0.9, 0.8] as const, OUT = [0.7, 1.0] as const, WASH = 2.6;
/** The two cubicles nearest each restroom's door are the visitor's (the other candidates on a break use the other two). */
export const VISITOR_STALLS = [0, 1, 4, 5];
const inTotal = IN[0] + IN[1] + IN[2], outTotal = OUT[0] + OUT[1];

interface Toilet {
  phase: ToiletPhase;
  stall: number | null;
  t: number;              // performance.now() when the phase began
  basin: number | null;
  washAt: number;
  needWash: boolean;
  visits: number;         // how many times the visitor has been: each visit has its own word on the door
  aim: { stall: number | null; basin: number | null };   // what the visitor stands at, set by the walking code
  use(stall: number): void;
  stand(): void;
  wash(basin: number): void;
}

export const elapsed = (t: { t: number }, now = performance.now()) => (now - t.t) / 1000;
export const washing = (t: Toilet, now = performance.now()) => t.basin !== null && (now - t.washAt) / 1000 < WASH;
/** Is cubicle `i`'s door held shut and bolted by the visitor, or held open for them to pass? */
export function visitorDoor(t: Toilet, i: number): 'shut' | 'open' | null {
  if (t.stall !== i || t.phase === 'idle') return null;
  const s = elapsed(t);
  if (t.phase === 'entering') return s < IN[0] + IN[1] * 0.8 ? 'open' : 'shut';
  if (t.phase === 'sitting') return 'shut';
  return s < OUT[0] ? 'shut' : 'open';
}
/** Where the visitor's eye is at each step, and which way they face (yaw 0 looks out of the cubicle, towards -z). */
export function keys(i: number) {
  const s = STALLS[i];
  return {
    doorway: { x: s.x, y: 1.62, z: s.front + 0.15, yaw: Math.PI, pitch: -0.12 },
    inside: { x: s.x, y: 1.62, z: REST.z1 - 1.05, yaw: 0, pitch: -0.05 },
    seated: { x: s.x, y: 1.14, z: REST.z1 - 0.72, yaw: 0, pitch: -0.04 },
    out: { x: s.x, y: 1.65, z: s.front - 0.6, yaw: 0, pitch: -0.05 },
  };
}

export const useToilet = create<Toilet>((set, get) => ({
  phase: 'idle', stall: null, t: 0, basin: null, washAt: 0, needWash: false, visits: 0, aim: { stall: null, basin: null },
  use(stall) {
    if (get().phase !== 'idle' || washing(get())) return;
    set({ phase: 'entering', stall, t: performance.now() });
    setTimeout(() => { sfx.doorClose(); }, (IN[0] + IN[1] * 0.8) * 1000);
    setTimeout(() => sfx.lock(), (IN[0] + IN[1]) * 1000);
    setTimeout(() => { sfx.chairPull(); }, (IN[0] + IN[1] + 0.2) * 1000);
    setTimeout(() => set({ phase: 'sitting', t: performance.now() }), inTotal * 1000);
  },
  stand() {
    const { phase, stall } = get();
    if (phase !== 'sitting' || stall === null) return;
    set({ phase: 'leaving', t: performance.now() });
    sfx.flush();
    setTimeout(() => sfx.lock(), (OUT[0] - 0.15) * 1000);
    setTimeout(() => sfx.doorOpen(), OUT[0] * 1000);
    setTimeout(() => {
      const k = keys(stall).out;
      Object.assign(pose, { x: k.x, z: k.z, yaw: k.yaw, pitch: k.pitch, speed: 0 });
      set({ phase: 'idle', needWash: true, visits: get().visits + 1 });
    }, outTotal * 1000);
  },
  wash(basin) {
    if (get().phase !== 'idle' || washing(get())) return;
    set({ basin, washAt: performance.now() });
    sfx.tap();
    setTimeout(() => sfx.dryer(), (WASH + 0.4) * 1000);
    setTimeout(() => set({ needWash: false }), WASH * 1000);
  },
}));
