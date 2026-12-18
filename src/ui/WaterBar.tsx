/** The visitor's water: a small bottle with a bar, top left. It runs down slowly and fills at the hall's water cooler.
 *  A drink gives a short cool glow at the edges of the view, and a low bar a gentle reminder where the cooler is. */
import { useEffect, useRef } from 'react';
import { useRoom } from '../exam/store';
import { THIRSTY, useWater } from '../three/water';

export function WaterBar() {
  const level = useWater((s) => s.level);
  const refreshed = useWater((s) => s.refreshed);
  const told = useRef(false);

  useEffect(() => {
    const t = setInterval(() => useWater.getState().tick(), 5000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (level >= THIRSTY) { told.current = false; return; }
    if (told.current || useRoom.getState().phase !== 'walking') return;
    told.current = true;
    useRoom.getState().say('Thirsty? There is a water cooler at the end of the hall.');
  }, [level]);
  useEffect(() => {
    if (!refreshed) return;
    useRoom.getState().say(`Refreshed. Water ${Math.round(useWater.getState().level * 100)}%`);
  }, [refreshed]);

  const pct = Math.round(level * 100);
  return (
    <>
      <div className={`water${level < THIRSTY ? ' low' : ''}`} role="meter" aria-label="Water" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} title={`Water ${pct}%`}>
        <svg viewBox="0 0 12 24" aria-hidden><path d="M4 1h4v3l2 3v15a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7l2-3z" /></svg>
        <span><i style={{ width: `${pct}%` }} /></span>
      </div>
      {refreshed > 0 && <div key={refreshed} className="refresh" aria-hidden />}
    </>
  );
}
