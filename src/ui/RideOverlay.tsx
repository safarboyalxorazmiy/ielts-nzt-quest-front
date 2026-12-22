/** On the bus or at the wheel: how to get off or out, the speed, and the dark moment while the bus turns round at the end of the road. */
import { input } from '../three/input';
import { useGuest } from '../three/guest';
import { useRide } from '../three/ride';
import { useWheel } from '../three/wheel';

const Leave = ({ touch, what }: { touch: boolean; what: string }) => (touch ? <button onClick={() => { input.interact = true; }}>{what}</button> : <><kbd>E</kbd> {what}</>);

export function RideOverlay({ touch }: { touch: boolean }) {
  const { bus, phase, asked, dark } = useRide();
  const { car, phase: at, kmh } = useWheel();
  const guest = useGuest((s) => s.phase);
  if (car !== null) {
    return at !== 'driving' ? null : (
      <div className="standhint">
        {guest && <span>{guest === 'seen' ? 'Offering a lift…' : guest === 'coming' ? 'Wait for them to get in' : 'Passenger on board'}</span>}
        <span className="speed"><b>{kmh}</b> km/h</span>
        {kmh < 4 ? <Leave touch={touch} what={guest === 'in' ? 'Let them out' : 'Get out'} /> : !touch && <><kbd>W</kbd><kbd>S</kbd> go, brake <kbd>A</kbd><kbd>D</kbd> steer</>}
      </div>
    );
  }
  if (bus === null) return null;
  return (
    <>
      <div className={dark ? 'turnround on' : 'turnround'} aria-hidden />
      {phase === 'riding' && <div className="standhint">{asked ? 'Stopping…' : <Leave touch={touch} what="Get off the bus" />}</div>}
    </>
  );
}
