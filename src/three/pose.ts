import { SPAWN } from './layout';

/** Where the visitor is standing and looking. Kept outside React: it changes every frame. */
/** Live state shared by input and camera. Kept on globalThis so a hot reload in development cannot split it into two copies
 *  (one turned by the mouse, the other read by the camera). */
const live = globalThis as unknown as { __nztPose?: typeof initial; __nztChairs?: Float32Array };
const initial = { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, pitch: -0.05, speed: 0, bob: 0, y: 0, level: 0, branch: null as number | null };   // y: the floor's height under them; level: 0 or, upstairs, 1; branch: which other exam center they came in by, if any
export const pose = (live.__nztPose ??= initial);
export const resetPose = () => Object.assign(pose, { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, pitch: -0.05, speed: 0, bob: 0, y: 0, level: 0, branch: null });

/** How far out each station's chair is pulled, 0 (at the desk) to 1. */
export const chairs = (live.__nztChairs ??= new Float32Array(15));

