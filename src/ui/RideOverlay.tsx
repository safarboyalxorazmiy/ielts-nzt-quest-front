/** On the bus or at the wheel: how to get off or out, the speed, and the dark moment while the bus turns round at the end of the road. */
import { input } from '../three/input';
import { useFuel } from '../three/fuel';
import { useMap } from '../three/journey';
import { useGuest } from '../three/guest';
import { useHelm } from '../three/helm';
import { useRide } from '../three/ride';
import { useWheel } from '../three/wheel';

const Leave = ({ touch, what, car }: { touch: boolean; what: string; car?: boolean }) => (touch ? <button onClick={() => { input[car ? 'enter' : 'interact'] = true; }}>{what}</button> : <><kbd>{car ? 'F' : 'E'}</kbd> {what}</>);

/** The screen goes dark for a moment while a taxi takes the visitor across the city. */
const Taxi = () => <div className={useMap((s) => s.dark) ? 'turnround on' : 'turnround'} aria-hidden />;
export const RideOverlay = ({ touch }: { touch: boolean }) => <><Taxi /><Riding touch={touch} /></>;
function Riding({ touch }: { touch: boolean }) {
  const { bus, phase, asked, dark } = useRide();
  const { car, phase: at, kmh } = useWheel();
  const { boat, knots, ashore } = useHelm(), { left, filling } = useFuel();
  const guest = useGuest((s) => s.phase);
  if (car !== null) {
    return at !== 'driving' ? null : (
      <div className="standhint">
        {guest && <span>{guest === 'seen' ? 'Offering a lift…' : guest === 'coming' ? 'Wait for them to get in' : 'Passenger on board'}</span>}
        <span className="speed"><b>{kmh}</b> km/h</span>
        <span className={left < 0.12 ? 'fuel low' : 'fuel'} role="img" aria-label={`Petrol: ${Math.round(left * 100)} percent`}><i style={{ width: `${left * 100}%` }} /></span>{filling && <span>Filling up…</span>}
        {kmh < 4 ? <Leave car touch={touch} what={guest === 'in' ? 'Let them out' : 'Get out'} /> : !touch && <><kbd>W</kbd><kbd>S</kbd> go, brake <kbd>A</kbd><kbd>D</kbd> steer</>}
      </div>
    );
  }
  if (boat !== null) return <div className="standhint"><span className="speed"><b>{knots}</b> knots</span>{ashore ? <Leave touch={touch} what="Get out" /> : !touch && <><kbd>W</kbd><kbd>S</kbd> go, slow <kbd>A</kbd><kbd>D</kbd> steer</>}</div>;
  if (bus === null) return null;
  return (
    <>
      <div className={dark ? 'turnround on' : 'turnround'} aria-hidden />
      {phase === 'riding' && <div className="standhint">{asked ? 'Stopping…' : <Leave touch={touch} what="Get off the bus" />}</div>}
    </>
  );
}
