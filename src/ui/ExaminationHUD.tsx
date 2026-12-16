/** Minimal in-game HUD: a slim brand strip top-right, crosshair when walking, hint + toasts. */
import { useSession } from '../auth/session';
import { useRoom } from '../exam/store';
import { label, STATUS } from '../three/textures';

interface Props { touch: boolean; three: boolean; canThree: boolean; onSeats(): void; onHelp(): void; onView(): void }

export function ExaminationHUD({ touch, three, canThree, onSeats, onHelp, onView }: Props) {
  const room = useRoom((s) => s.room);
  const phase = useRoom((s) => s.phase);
  const hovered = useRoom((s) => s.hovered);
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
            <button onClick={onSeats}>Seats</button>
            <button onClick={onHelp} aria-label="Controls">?</button>
            {canThree && <button onClick={onView}>3D</button>}
            {user
              ? <button onClick={signOut} title={user.email ?? user.name}>Sign out</button>
              : <button onClick={() => useRoom.setState({ loginGate: 0 })}>Sign in</button>}
          </nav>
        </header>
        {notice && <p className="toast" role="status">{notice}</p>}
        {error && <p className="toast error" role="alert">{error}</p>}
      </>
    );
  }

  return (
    <>
      <div className="gamebar">
        <div className="gb-brand"><b>NZT48</b> · {room ? `${free}/${room.seats.length} free` : '…'}</div>
        <div className="gb-actions">
          <button onClick={onSeats} aria-label="Seat plan" title="Seat plan">⌗</button>
          <button onClick={onHelp} aria-label="Controls" title="Controls">?</button>
          {canThree && <button onClick={onView} title="Plan view (2D)">2D</button>}
          {user
            ? <button onClick={signOut} title={user.email ?? user.name}>Out</button>
            : <button onClick={() => useRoom.setState({ loginGate: 0 })} title="Sign in">In</button>}
        </div>
      </div>
      {phase === 'walking' && <i className={`crosshair${at && (at.state === 'available' || at.state === 'mine') ? ' on' : ''}`} />}
      {phase === 'walking' && at && (
        <p className="hint">
          <b>{label(at.seat)}</b> {STATUS[at.state].word}
          {(at.state === 'available' || at.state === 'mine') && !touch && <span> · click or press E</span>}
        </p>
      )}
      {notice && <p className="toast" role="status">{notice}</p>}
      {error && <p className="toast error" role="alert">{error}</p>}
    </>
  );
}
