/** What the monitor shows once the visitor sits down. A guest is asked to sign in with their nzt48.uk account first
 *  (one click; the station is held for them as soon as the session arrives). Signed in, it lists the full mock's
 *  Listening, Reading and Writing (Integrating the original NZT48 website with the game, exam/sections.ts): ↑ ↓ to choose,
 *  Enter or a click to open that section on nzt48.uk, where it is taken. Back from it, the monitor shows its band.
 *  Speaking is taken in the speaking room. Standing up is Esc only (see ExamCenter). */
import { useEffect } from 'react';
import { signInWithNzt, useSession } from '../auth/session';
import { bandText, NAME, outcome, SECTIONS, useSections } from '../exam/sections';
import { useRoom } from '../exam/store';
import { sfx } from './sound';

export function InMonitorExamPicker() {
  const phase = useRoom((s) => s.phase);
  const seat = useRoom((s) => s.seat);
  const session = useSession((s) => s.state);
  const { sitting, finished, pick, busy } = useSections();
  const signedIn = session === 'in';
  const seated = !!seat && phase === 'seated';

  // Seated and signed in: read the mock test, so the monitor shows which sections are done.
  useEffect(() => { if (seated && signedIn) void useSections.getState().load(); }, [seated, signedIn]);

  // ↑ ↓ (or W S) move the choice; Enter is pressed for the chosen row by ExamCenter (it presses the monitor's .startbtn).
  useEffect(() => {
    if (!seated || !signedIn) return;
    const key = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') { useSections.getState().move(-1); sfx.click(); }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') { useSections.getState().move(1); sfx.click(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [seated, signedIn]);

  if (!seat || (phase !== 'seated' && phase !== 'starting' && phase !== 'inExam')) return null;
  if (!signedIn) {
    return (
      <div className="screenstart">
        <p className="eyebrow">Station {String(seat).padStart(2, '0')}</p>
        <h2>NZT48 IELTS Mock Test</h2>
        <button className="startbtn" onClick={() => { sfx.click(); signInWithNzt(); }}>Sign in with NZT48</button>
        <p className="screennote">{session === 'offline' ? 'The NZT server can’t be reached right now. Try again in a moment.' : 'One click with your nzt48.uk account. A small window opens and closes by itself.'}</p>
      </div>
    );
  }
  const band = (skill: (typeof SECTIONS)[number]) => sitting?.stages.find((x) => x.skill === skill)?.band ?? null;
  const ended = finished && outcome(finished);
  return (
    <div className="screenstart">
      <p className="eyebrow">Station {String(seat).padStart(2, '0')} · NZT48 IELTS Mock Test</p>
      <h2>{ended ? ended.title : 'Choose a section'}</h2>
      {ended?.note && <p className="screennote">{ended.note}</p>}
      <ul className="sections" role="listbox" aria-label="Sections">
        {SECTIONS.map((skill, k) => {
          const b = band(skill), on = k === pick, failed = b == null && finished?.skill === skill ? ended?.row : null;
          return (
            <li key={skill}>
              <button
                role="option"
                aria-selected={on}
                className={`sectionrow${on ? ' on startbtn' : ''}${b != null ? ' done' : ''}`}
                disabled={busy || phase !== 'seated'}
                onMouseEnter={() => useSections.setState({ pick: k })}
                onClick={() => { sfx.click(); void useSections.getState().open(skill); }}
              >
                <span>{NAME[skill]}</span>
                <em>{b != null ? `Band ${bandText(b)}` : on ? (failed ? 'Enter to try again' : 'Enter to start') : failed ?? 'Not taken'}</em>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="screennote">{busy || phase === 'inExam' ? 'Opening the test on nzt48.uk…' : '↑ ↓ to choose · Enter to take it on nzt48.uk · you come back here when it ends'}</p>
    </div>
  );
}
