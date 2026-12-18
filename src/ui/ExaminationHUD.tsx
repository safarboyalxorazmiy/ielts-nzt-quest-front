/** Minimal in-game HUD: a slim brand strip top-right, crosshair when walking, hint + toasts. */
import { signInWithNzt, useSession } from '../auth/session';
import { useRoom } from '../exam/store';
import { label, STATUS } from '../three/textures';
import { WaterBar } from './WaterBar';
import { ToiletOverlay } from './ToiletOverlay';
import { Icon } from './Icon';

const SPOT = {
  door0: ['Hall', 'Open the door'], door1: ['Speaking room', 'Open the door'], chair: ['Speaking test', 'Take the seat'],
  cooler: ['Water cooler', 'Have a drink'], stall: ['Toilet', 'Go in and sit down'], basin: ['Washbasin', 'Wash your hands'],
} as const;

interface Props { touch: boolean; three: boolean; canThree: boolean; onSeats(): void; onHelp(): void; onView(): void }

export function ExaminationHUD({ touch, three, canThree, onSeats, onHelp, onView }: Props) {
  const room = useRoom((s) => s.room);
  const phase = useRoom((s) => s.phase);
  const hovered = useRoom((s) => s.hovered);
  const spot = useRoom((s) => s.spot);
  const notice = useRoom((s) => s.notice);
  const error = useRoom((s) => s.error);
  const { user, signOut } = useSession();

  const free = room?.seats.filter((s) => s.state === 'available').length;
  const at = hovered && room ? room.seats[hovered - 1] : null;

  if (!three) {
    // Original top bar for the 2D plan view fallback.
    return (
      <>
        <header className="bar">
          <div><b>NZT48</b> <span>Examination room</span></div>
          <p>{room ? `${free} of ${room.seats.length} stations free` : 'Reading the room…'}</p>
          <nav>
            <button onClick={onSeats}><Icon name="map" /> Seats</button>
            <button onClick={onHelp} aria-label="Controls" title="Controls"><Icon name="hand" /></button>
            {canThree && <button onClick={onView}><Icon name="stick" /> 3D</button>}
            {user
              ? <button onClick={signOut} title={user.email ?? user.name}><Icon name="back" /> Sign out</button>
              : <button onClick={signInWithNzt}><Icon name="you" /> Sign in</button>}
          </nav>
        </header>
        {notice && <p className="toast" role="status">{notice}</p>}
        {error && <p className="toast error" role="alert">{error}</p>}
      </>
    );
  }

  return (
    <>
      {phase === 'walking' && <i className={`crosshair${at && (at.state === 'available' || at.state === 'mine') ? ' on' : ''}`} />}
      {phase === 'walking' && at && (
        <p className="hint">
          <b>{label(at.seat)}</b> {STATUS[at.state].word}
          {(at.state === 'available' || at.state === 'mine') && !touch && <span> · click or press E</span>}
        </p>
      )}
      {phase === 'walking' && !at && spot && (
        <p className="hint">
          <b>{SPOT[spot][0]}</b> {SPOT[spot][1]}
          {!touch && <span> · click or press E</span>}
        </p>
      )}
      {phase !== 'inExam' && <WaterBar />}
      <ToiletOverlay touch={touch} />
      {notice && <p className="toast" role="status">{notice}</p>}
      {error && <p className="toast error" role="alert">{error}</p>}
    </>
  );
}
