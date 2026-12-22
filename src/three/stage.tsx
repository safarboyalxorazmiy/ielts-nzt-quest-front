/** What is loaded and built when. The visitor can go in as soon as the exam room stands; the people, the hall, the garden and the
 *  street then follow one after another, each when the one before has arrived, so that no single moment is long. */
import { useProgress } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { type ReactNode, Suspense, useEffect, useRef } from 'react';
import type { Group } from 'three';
import { DOORS, HALL, outdoors, SPEAK } from './layout';
import { pose } from './pose';
import { STAGE, useStage } from './stages';

export { STAGE };

/** Its children come into being once loading has got as far as `n`. */
export function After({ n, children }: { n: number; children: ReactNode }) {
  return useStage((s) => s.stage >= n) ? <Suspense fallback={null}>{children}</Suspense> : null;
}
const GAP = 90, PATIENCE = 8000;
/** Put in the scene when the exam room is ready: from then on, whenever nothing has been on its way for a moment, the next stage. */
export function Stages() {
  useEffect(() => {
    let quiet = 0, since = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      quiet = useProgress.getState().active ? 0 : quiet + 1;
      if (quiet < 2 && now - since < PATIENCE) return;
      quiet = 0; since = now;
      const stage = useStage.getState().stage + 1;
      useStage.setState({ stage });
      if (stage >= STAGE.details) clearInterval(id);
    }, GAP);
    return () => clearInterval(id);
  }, []);
  return null;
}

/** Part of the building, drawn only while it can be seen from where the visitor is. */
export function Zone({ seen, children }: { seen(): boolean; children: ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame(() => { if (ref.current) ref.current.visible = seen(); }, -4);
  return <group ref={ref}>{children}</group>;
}
const inExam = () => pose.level === 0 && Math.abs(pose.x) < 4.5 && pose.z > -11.2 && pose.z < 6.55, inHall = () => pose.level === 0 && pose.z >= 6.4 && pose.z < HALL.z1 + 0.3;
/** Near enough to the building with the rooms in it to see into it; the rest of the city is large. */
const near = () => Math.abs(pose.x) < 170 && pose.z > -190 && pose.z < 150;
export const SEEN = {
  exam: () => near() && (inExam() || (inHall() && DOORS[0].open) || (pose.level === 0 && pose.z < -10.5 && pose.z > -44)),
  hall: () => near() && pose.level === 0 && (pose.z > 6.2 || (inExam() && DOORS[0].open) || (!inExam() && pose.z > -15)),
  upstairs: () => near() && (pose.level === 1 || (!inExam() && pose.z < HALL.z1 + 0.3)),
  speaking: () => near() && pose.level === 0 && pose.x > 5 && (pose.z > SPEAK.z0 - 0.4 || (inHall() && DOORS[1].open)),
  outside: () => pose.level === 1 || outdoors(pose.x, pose.z) || pose.z < HALL.z1 + 0.2 || (pose.x < HALL.x0 && pose.z < HALL.z1 + 3),
};
