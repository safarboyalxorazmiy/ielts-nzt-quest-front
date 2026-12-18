import { SPAWN } from './layout';

/** Where the visitor is standing and looking. Kept outside React: it changes every frame. */
export const pose = { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, pitch: -0.05, speed: 0, bob: 0 };
export const resetPose = () => Object.assign(pose, { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, pitch: -0.05, speed: 0, bob: 0 });

/** How far out each station's chair is pulled, 0 (at the desk) to 1. */
export const chairs = new Float32Array(15);

