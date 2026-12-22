/** The two lifts between the entrance lobby and the lounge: calling one, its doors, and the ride. Rules only; Upstairs.tsx draws them. */
import { cabAt, LIFT_BUTTONS, LIFT_PANEL, type LiftButton, LIFTS, SHAFT, UP } from './layout';
import { pose } from './pose';
import { sfx } from './sound';

export const RIDE = 3.4, DOOR = 0.75, HOLD = 3.5;   // seconds: floor to floor, doors, and how long they wait open
interface Who { x: number; z: number; level: number }

/** Standing between the doors: they never shut on anyone. */
const between = (w: Who, i: number) => w.x > SHAFT.minX - 0.35 && w.x < SHAFT.minX + 0.5 && Math.abs(w.z - LIFTS[i].z) < 0.6;

export function callLift(i: number, level: number) {
  const l = LIFTS[i];
  l.shut = false;
  if (l.pos === level && l.target === level) l.hold = HOLD;
  else l.target = level;
  sfx.click();
}
/** The button the visitor is looking at, inside a lift. */
export const aimed: { button: LiftButton | null } = { button: null };
type V = { x: number; y: number; z: number };
/** The button a look from `eye` along `dir` lands on, in lift `i`; none when it lands off the panel. */
export function buttonAt(i: number, eye: V, dir: V): LiftButton | null {
  const l = LIFTS[i], t = (l.z + LIFT_PANEL.off - eye.z) / dir.z;
  if (!(t > 0)) return null;
  const x = eye.x + dir.x * t - LIFT_PANEL.x, y = eye.y + dir.y * t - l.pos * UP - LIFT_PANEL.y;
  if (Math.abs(x) > 0.16 || y > 0.3 || y < -0.34) return null;
  return LIFT_BUTTONS.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a)).id;
}
export function pressButton(i: number, id: LiftButton) {
  const l = LIFTS[i], still = l.pos === l.target;
  sfx.click();
  if (id === 'bell') { sfx.ding(); return; }
  if (id === 'open') { if (l.pos === 0 || l.pos === 1) { l.target = l.pos; l.hold = HOLD; l.shut = false; } return; }
  if (id === 'close') { if (still) { l.hold = 0; l.shut = true; } return; }
  if (!still) return;
  const to = id === '1' ? 1 : 0;
  l.shut = false;
  if (to === l.pos) l.hold = HOLD; else { l.target = to; l.hold = 0; }
}
/** Pressed from inside, not at any button: to the other floor. */
export function rideLift(i: number) {
  const l = LIFTS[i];
  if (l.pos !== l.target) return;
  l.target = l.pos < 0.5 ? 1 : 0;
  l.shut = false;
  l.hold = 0;
  sfx.click();
}

export function updateLifts(dt: number, who: Who) {
  LIFTS.forEach((l, i) => {
    const inside = cabAt(who.x, who.z) === i, blocked = between(who, i) && Math.abs(l.pos - who.level) < 0.02;
    if (l.pos !== l.target) {
      if (l.door > 0) { if (!blocked) l.door = Math.max(0, l.door - dt / DOOR); return; }
      const step = dt / RIDE;
      l.pos = Math.abs(l.target - l.pos) <= step ? l.target : l.pos + Math.sign(l.target - l.pos) * step;
      if (l.pos === l.target) { l.hold = HOLD; if (inside || l.pos === who.level) sfx.ding(); }
      return;
    }
    if (!inside) l.shut = false;
    if ((inside && !l.shut) || blocked) l.hold = Math.max(l.hold, 0.5);
    if (l.hold > 0) { if (l.door < 1) l.door = Math.min(1, l.door + dt / DOOR); else l.hold -= dt; }
    else l.door = Math.max(0, l.door - dt / DOOR);
  });
}

/** What pressing E at (or in) lift `i` would do. */
export function liftWords(i: number, who: Who): string {
  const l = LIFTS[i], inside = cabAt(who.x, who.z) === i;
  if (inside && aimed.button && l.pos === l.target) return { 1: l.pos ? 'You are here · the lounge and roof' : 'Go up to the lounge and roof', 0: l.pos ? 'Go down to the hall' : 'You are here · the hall', open: 'Open the doors', close: 'Close the doors', bell: 'Ring the bell' }[aimed.button];
  if (inside) return l.pos !== l.target ? (l.target ? 'Going up' : 'Going down') : l.pos ? 'Go down to the hall' : 'Go up to the lounge and roof';
  if (l.pos === who.level && l.target === who.level) return l.door > 0.6 ? 'Step in' : 'Open the doors';
  return l.target === who.level ? 'On its way' : 'Call the lift';
}

/** The lift whose doors the look lands nearest to. */
export const liftFaced = (f: { x: number; z: number }) => {
  const z = pose.z + (f.x > 0.05 ? ((SHAFT.minX - pose.x) * f.z) / f.x : 0);
  return Math.abs(z - LIFTS[0].z) < Math.abs(z - LIFTS[1].z) ? 0 : 1;
};
