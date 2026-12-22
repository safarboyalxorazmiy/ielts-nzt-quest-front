/** Going in and out of the exam centers. Their rooms exist once, inside the building by the garden: whoever steps through a branch's door is
 *  moved the same distance to that building's door, in the middle of the step, and going out again puts them back outside the branch. */
import { BRANCHES, CENTER, FRONT_DOOR, outdoors } from './layout';
import { pose } from './pose';
import { useRoom } from '../exam/store';

const D = FRONT_DOOR, IN = D.z + 0.17, OUT = D.z + 0.05;
const between = (x: number) => Math.abs(x - D.x) < D.width / 2;
/** Called after each step the visitor takes. */
export function throughDoor() {
  if (pose.level) return;
  if (pose.branch === null) {
    const i = BRANCHES.findIndex((b) => between(pose.x - b.dx) && pose.z - b.dz > IN && pose.z - b.dz < IN + 1);
    if (i < 0) return;
    pose.x -= BRANCHES[i].dx; pose.z -= BRANCHES[i].dz; pose.branch = i;
    useRoom.getState().say(`${CENTER}, ${BRANCHES[i].name}`);
    return;
  }
  const b = BRANCHES[pose.branch];
  if (between(pose.x) && pose.z < OUT && pose.z > OUT - 1) { pose.x += b.dx; pose.z += b.dz; pose.branch = null; }
  else if (outdoors(pose.x, pose.z)) {   // out by the café or some other way: there is no garden there, only the street door
    pose.x = D.x + b.dx; pose.z = D.z - 1.4 + b.dz; pose.yaw = 0; pose.branch = null;
  }
}
/** Whether somebody stands in a branch's doorway, which is neither out of doors nor yet inside. */
export const onDoorstep = (x: number, z: number) => BRANCHES.some((b) => between(x - b.dx) && Math.abs(z - b.dz - D.z) < 1);
