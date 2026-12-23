/** What the hands are doing this frame. Plain mutable values: the render loop reads them without re-rendering React. */
const fresh = () => ({
  keys: new Set<string>(),
  stick: { x: 0, y: 0 },      // the touch joystick, -1..1
  look: { dx: 0, dy: 0 },     // pixels of look movement not yet applied
  pointer: { x: 0, y: 0 },    // normalised device coordinates of the mouse, or the last tap
  click: false,               // a click or tap waiting to be handled
  interact: false, light: false,            // E, or the touch button
  enter: false,               // F, or the touch button: into a car, and out of it
});
/** On globalThis so a hot reload in development keeps one copy. */
const live = globalThis as unknown as { __nztInput?: ReturnType<typeof fresh> };
export const input = (live.__nztInput ??= fresh());

/** Capture the mouse for looking around, as games do: the cursor hides and the view turns without limit. Browsers only
 *  allow it straight after a click or a key press, so this is called from those (Enter, Got it, a click, a walking key). */
export function capturePointer() {
  const canvas = document.querySelector<HTMLCanvasElement>('main canvas');
  if (!canvas || document.pointerLockElement === canvas || matchMedia('(pointer: coarse)').matches) return;
  try { (canvas.requestPointerLock?.() as unknown as Promise<void> | undefined)?.catch?.(() => {}); } catch { /* not allowed yet: the next click or key tries again */ }
}

export function resetInput() {
  input.keys.clear();
  input.stick.x = input.stick.y = input.look.dx = input.look.dy = 0;
  input.click = input.interact = input.enter = false;
}
