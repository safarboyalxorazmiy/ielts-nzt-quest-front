/** A thumb stick to walk and one action button. Looking is a drag on the room itself. */
import { useRef, useState, type PointerEvent } from 'react';
import { useRoom } from '../exam/store';
import { input } from '../three/input';
import { label } from '../three/textures';

const REACH = 48;

export function MobileControls() {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const id = useRef<number | null>(null);
  const hovered = useRoom((s) => s.hovered);
  const state = useRoom((s) => (s.hovered ? s.room?.seats[s.hovered - 1]?.state : undefined));
  const phase = useRoom((s) => s.phase);
  const spot = useRoom((s) => s.spot);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== id.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    let x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    const long = Math.max(1, Math.hypot(x, y) / REACH);
    x /= long;
    y /= long;
    setKnob({ x, y });
    input.stick.x = x / REACH;
    input.stick.y = y / REACH;
  };
  const end = () => {
    id.current = null;
    setKnob({ x: 0, y: 0 });
    input.stick.x = input.stick.y = 0;
  };

  return (
    <>
      {phase === 'walking' && (
        <div
          className="stick"
          aria-label="Walk"
          onPointerDown={(e) => { id.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
        >
          <i style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
        </div>
      )}
      {phase === 'walking' && hovered && (state === 'available' || state === 'mine') && (
        <button className="action" onClick={() => { input.interact = true; }}>Take {label(hovered)}</button>
      )}
      {phase === 'walking' && !hovered && (spot === 'cooler' || spot === 'stall' || spot === 'basin' || spot === 'bus' || spot === 'car' || spot === 'service' || spot === 'boat') && (
        <button className="action" onClick={() => { input[spot === 'car' ? 'enter' : 'interact'] = true; }}>{spot === 'cooler' ? 'Have a drink' : spot === 'bus' ? 'Get on the bus' : spot === 'car' ? 'Drive the car' : spot === 'boat' ? 'Take the boat out' : spot === 'service' ? 'Go to the counter' : spot === 'stall' ? 'Use the toilet' : 'Wash hands'}</button>
      )}
    </>
  );
}
