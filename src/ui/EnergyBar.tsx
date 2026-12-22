/** The visitor's energy, under the water bar. It runs down slowly and fills at the hall's snack machine. */
import { useEffect, useRef } from 'react';
import { useRoom } from '../exam/store';
import { HUNGRY, useSnacks } from '../three/snacks';

export function EnergyBar() {
  const level = useSnacks((s) => s.level), eaten = useSnacks((s) => s.eaten);
  const told = useRef(false);
  useEffect(() => { const t = setInterval(() => useSnacks.getState().tick(), 5000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (level >= HUNGRY) { told.current = false; return; }
    if (told.current || useRoom.getState().phase !== 'walking') return;
    told.current = true;
    useRoom.getState().say('Hungry? There are snacks and coffee in the café at the end of the hall.');
  }, [level]);
  useEffect(() => { if (eaten) useRoom.getState().say(`Tasty. Energy ${Math.round(useSnacks.getState().level * 100)}%`); }, [eaten]);
  const pct = Math.round(level * 100);
  return (
    <div className={`water energy${level < HUNGRY ? ' low' : ''}`} role="meter" aria-label="Energy" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} title={`Energy ${pct}%`}>
      <svg viewBox="0 0 12 24" aria-hidden><path d="M7.500 2 2 13.500h4L4.500 22 10 10.500H6z" /></svg>
      <span><i style={{ width: `${pct}%` }} /></span>
    </div>
  );
}
