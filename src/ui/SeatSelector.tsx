/** The room as a plan: every station as a button. Used on phones, by keyboard and screen readers, and when there is no 3D. */
import { useRoom } from '../exam/store';
import { STATIONS } from '../three/layout';
import { label, STATUS } from '../three/textures';

export function SeatSelector({ onPick }: { onPick?(): void }) {
  const room = useRoom((s) => s.room);
  const choose = useRoom((s) => s.choose);
  if (!room) return <p className="quiet">Reading the room…</p>;
  return (
    <div className="plan">
      {([-1, 1] as const).map((side) => (
        <ol key={side} aria-label={side === -1 ? 'Left side, from the door' : 'Right side, from the door'}>
          {STATIONS.filter((s) => s.side === side).map(({ seat }) => {
            const state = room.seats[seat - 1].state;
            return (
              <li key={seat}>
                <button
                  className={`seat ${state}`}
                  disabled={state === 'occupied' || state === 'reserved' || state === 'unavailable'}
                  onClick={() => { void choose(seat); onPick?.(); }}
                >
                  <b>{label(seat)}</b>
                  <span>{STATUS[state].word}</span>
                </button>
              </li>
            );
          })}
        </ol>
      ))}
    </div>
  );
}
