/** "Press E to stand up" while the visitor sits in a cubicle, and the reminder to wash afterwards. */
import { useEffect, useRef } from 'react';
import { useRoom } from '../exam/store';
import { useToilet } from '../three/toilet';

export function ToiletOverlay({ touch }: { touch: boolean }) {
  const phase = useToilet((s) => s.phase);
  const needWash = useToilet((s) => s.needWash);
  const said = useRef(false);
  useEffect(() => {
    if (needWash && !said.current) useRoom.getState().say('Now wash your hands at one of the basins.');
    if (!needWash && said.current) useRoom.getState().say('Hands washed. Back to the exam!');
    said.current = needWash;
  }, [needWash]);
  if (phase !== 'sitting') return null;
  return touch
    ? <div className="standhint"><button onClick={() => useToilet.getState().stand()}>Stand up and flush</button></div>
    : <div className="standhint"><kbd>E</kbd> Stand up and flush</div>;
}
