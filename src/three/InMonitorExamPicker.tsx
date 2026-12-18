/** What the monitor shows once the visitor sits down. A guest is asked to sign in with their nzt48.uk account first
 *  (one click; the station is held for them as soon as the session arrives). Signed in, one Start button opens the
 *  website's own mock-test page (nzt48.uk/app/tests) as the whole page; the test, its timers and its saving all
 *  happen there. Standing up is Esc only (see ExamCenter). */
import { MAIN_URL } from '../api/client';
import { signInWithNzt, useSession } from '../auth/session';
import { useRoom } from '../exam/store';
import { sfx } from './sound';

export function InMonitorExamPicker() {
  const phase = useRoom((s) => s.phase);
  const seat = useRoom((s) => s.seat);
  const session = useSession((s) => s.state);
  if (!seat || (phase !== 'seated' && phase !== 'starting' && phase !== 'inExam')) return null;
  const signedIn = session === 'in';
  return (
    <div className="screenstart">
      <p className="eyebrow">Station {String(seat).padStart(2, '0')}</p>
      <h2>NZT48 IELTS Mock Test</h2>
      {signedIn ? (
        <button className="startbtn" onClick={() => { sfx.click(); window.location.assign(`${MAIN_URL}/app/tests`); }}>Start mock test</button>
      ) : (
        <>
          <button className="startbtn" onClick={() => { sfx.click(); signInWithNzt(); }}>Sign in with NZT48</button>
          <p className="screennote">{session === 'offline' ? 'The NZT server can’t be reached right now. Try again in a moment.' : 'One click with your nzt48.uk account. A small window opens and closes by itself.'}</p>
        </>
      )}
    </div>
  );
}
