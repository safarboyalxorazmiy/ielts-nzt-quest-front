import { branchBy, BRANCHES, into, outdoors, outOf, SPAWN } from './layout';

/** Where the visitor is standing and looking. Kept outside React: it changes every frame. */
/** Live state shared by input and camera. Kept on globalThis so a hot reload in development cannot split it into two copies
 *  (one turned by the mouse, the other read by the camera). */
const live = globalThis as unknown as { __nztPose?: typeof initial; __nztChairs?: Float32Array };
const initial = { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, pitch: -0.05, speed: 0, bob: 0, y: 0, level: 0, branch: null as number | null };   // y: the floor's height under them; level: 0 or, upstairs, 1; branch: which other exam center they came in by, if any
export const pose = (live.__nztPose ??= initial);
export const resetPose = () => Object.assign(pose, { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, pitch: -0.05, speed: 0, bob: 0, y: 0, level: 0, branch: null });

/** How far out each station's chair is pulled, 0 (at the desk) to 1. */
export const chairs = (live.__nztChairs ??= new Float32Array(15));


/** Which exam center the visitor is at: the one they are in (`pose.branch`) or the one they are near. Its rooms are the ones on show, for there
 *  is one set of rooms, and Site.tsx puts it wherever they are looked at from. null: the one by the garden. */
export const site = (): number | null => { if (pose.branch !== null) return pose.branch; const i = pose.level ? -1 : branchBy(pose.x, pose.z, 130); return i < 0 ? null : i; };
/** The visitor as the city has them, wherever they are; and as the rooms have them. Inside another center `pose` itself is in the rooms' own
 *  metres, and everywhere else in the city's. */
export const abroad = {
  get x() { return pose.branch === null ? pose.x : outOf(BRANCHES[pose.branch], pose).x; }, get z() { return pose.branch === null ? pose.z : outOf(BRANCHES[pose.branch], pose).z; },
  get yaw() { return pose.branch === null ? pose.yaw : pose.yaw + (BRANCHES[pose.branch].turn * Math.PI) / 2; }, get level() { return pose.level; }, get y() { return pose.y; },
};
export const indoor = {
  get x() { const s = site(); return s === null || pose.branch !== null ? pose.x : into(BRANCHES[s], pose).x; }, get z() { const s = site(); return s === null || pose.branch !== null ? pose.z : into(BRANCHES[s], pose).z; },
  get level() { return pose.level; },
};
/** Whether the visitor is under the open sky, downstairs. */
export const inTheOpen = () => pose.level === 0 && pose.branch === null && outdoors(pose.x, pose.z);
