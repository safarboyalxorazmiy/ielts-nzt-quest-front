/** Going in and out of the other exam centers. Nobody is moved: as they step in, their place is only reckoned in the rooms' own metres from
 *  then on, as everything in the rooms is, and in the city's again as they step out. Site.tsx stands the rooms where the center is. */
import { BRANCHES, branchBy, CENTER, into, outOf, within } from './layout';
import { pose } from './pose';
import { useRoom } from '../exam/store';

/** Called after each step the visitor takes. */
export function throughDoor() {
  if (pose.level) return;
  if (pose.branch === null) {
    const i = branchBy(pose.x, pose.z); if (i < 0) return;
    const b = BRANCHES[i], p = into(b, pose);
    if (!within(b, p.x, p.z)) return;
    Object.assign(pose, p); pose.yaw -= (b.turn * Math.PI) / 2; pose.branch = i;
    useRoom.getState().say(`${CENTER}, ${b.name}`);
  } else {
    const b = BRANCHES[pose.branch];
    if (within(b, pose.x, pose.z)) return;
    Object.assign(pose, outOf(b, pose)); pose.yaw += (b.turn * Math.PI) / 2; pose.branch = null;
  }
}
