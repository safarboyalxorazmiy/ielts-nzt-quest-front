/** What is loaded and built when. The visitor can go in as soon as the exam room stands; the people, the hall, the garden and the
 *  street then follow one after another, each when the one before has arrived, so that no single moment is long. */
import { useProgress } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { type ReactNode, Suspense, useEffect, useRef } from 'react';
import type { Group } from 'three';
import { DOORS, HALL, SPEAK } from './layout';
import { placeAt } from './places';
import { abroad, indoor, inTheOpen, pose, site } from './pose';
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
const inExam = () => pose.level === 0 && Math.abs(indoor.x) < 4.5 && indoor.z > -11.2 && indoor.z < 6.55, inHall = () => pose.level === 0 && indoor.z >= 6.4 && indoor.z < HALL.z1 + 0.3;
/** Near enough to the building with the rooms in it to see into it; the rest of the city is large. */
const near = () => Math.abs(indoor.x) < (site() === null ? 170 : 90) && indoor.z > (site() === null ? -190 : -90) && indoor.z < 150;
/** From in front, the hall is seen through the lobby's glass, or the café's: further off, only from nearly straight ahead. */
const through = () => { const { x, z } = indoor, far = 6.4 - z; return z > -15 || (z > -60 && (Math.abs(x - 9) < 5 + far * 0.35 || Math.abs(x + 6.4) < 2 + far * 0.35)); };
export const SEEN = {
  exam: () => near() && (inExam() || (inHall() && DOORS[0].open) || (pose.level === 0 && indoor.z < -10.5 && indoor.z > -44)),
  hall: () => near() && pose.level === 0 && (indoor.z > 6.2 || (inExam() && DOORS[0].open) || (!inExam() && through())),
  /** The garden's own building: its lobby, stairs and roof. */
  upstairs: () => near() && site() === null && (pose.level === 1 || (!inExam() && pose.z < HALL.z1 + 0.3)),
  speaking: () => near() && pose.level === 0 && indoor.x > 5 && (indoor.z > SPEAK.z0 - 0.4 || (inHall() && DOORS[1].open)),
  outside: () => pose.level === 1 || inTheOpen() || placeAt(abroad.x, abroad.z) >= 0 || indoor.z < HALL.z1 + 0.2 || (indoor.x < HALL.x0 && indoor.z < HALL.z1 + 3),
};
