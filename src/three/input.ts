/** What the hands are doing this frame. Plain mutable values: the render loop reads them without re-rendering React. */
const fresh = () => ({
  keys: new Set<string>(),
  stick: { x: 0, y: 0 },      // the touch joystick, -1..1
  look: { dx: 0, dy: 0 },     // pixels of look movement not yet applied
  pointer: { x: 0, y: 0 },    // normalised device coordinates of the mouse, or the last tap
  click: false,               // a click or tap waiting to be handled
  interact: false,            // E, or the touch button
});
/** On globalThis so a hot reload in development keeps one copy. */
const live = globalThis as unknown as { __nztInput?: ReturnType<typeof fresh> };
export const input = (live.__nztInput ??= fresh());

export function resetInput() {
  input.keys.clear();
  input.stick.x = input.stick.y = input.look.dx = input.look.dy = 0;
  input.click = input.interact = false;
}
