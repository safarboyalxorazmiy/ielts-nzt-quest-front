/** Everything written over the room: who you are, how full it is, what you're facing, and short messages. */
import { useSession } from '../auth/session';
import { useRoom } from '../exam/store';
import { useEffect, useState } from 'react';
import { getSound, onSound, setSound } from '../three/sound';
import { label, STATUS } from '../three/textures';

interface Props { touch: boolean; three: boolean; canThree: boolean; onSeats(): void; onHelp(): void; onView(): void }

export function ExaminationHUD({ touch, three, canThree, onSeats, onHelp, onView }: Props) {
  const [snd, setSnd] = useState(getSound);
  useEffect(() => onSound(setSnd), []);
  const room = useRoom((s) => s.room);
  const phase = useRoom((s) => s.phase);
  const hovered = useRoom((s) => s.hovered);
  const notice = useRoom((s) => s.notice);
  const error = useRoom((s) => s.error);
  const { user, signOut } = useSession();
  const free = room?.seats.filter((s) => s.state === 'available').length;
  const at = hovered && room ? room.seats[hovered - 1] : null;

  return (
    <>
      <header className="bar">
        <div><b>NZT48</b> <span>Examination room</span></div>
        <p>{room ? `${free} of ${room.seats.length} stations free` : 'Reading the room…'}</p>
        <nav>
          {three && <button onClick={() => setSound({ muted: !snd.muted })} title={snd.muted ? 'Sound off' : 'Sound on'} aria-label={snd.muted ? 'Unmute' : 'Mute'}>{snd.muted ? '🔇' : '🔊'}</button>}
          {three && <button onClick={onSeats}>Seats</button>}
          {three && <button onClick={onHelp} aria-label="Controls">?</button>}
          {canThree && <button onClick={onView}>{three ? '2D' : '3D'}</button>}
          {user
            ? <button onClick={signOut} title={user.email ?? user.name}>Sign out</button>
            : <button onClick={() => useRoom.setState({ loginGate: 0 })}>Sign in</button>}
        </nav>
      </header>
      {three && phase === 'walking' && <i className={`crosshair${at && (at.state === 'available' || at.state === 'mine') ? ' on' : ''}`} />}
      {three && phase === 'walking' && at && (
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
