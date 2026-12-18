/** What the monitor shows once the visitor sits down: one Start button. Pressing it opens the website's own
 *  mock-test page (nzt48.uk/app/tests) as the whole page; signing in, the test, its timers and its saving all
 *  happen there. Standing up is Esc only (see ExamCenter). */
import { MAIN_URL } from '../api/client';
import { useRoom } from '../exam/store';
import { sfx } from './sound';

export function InMonitorExamPicker() {
  const phase = useRoom((s) => s.phase);
  const seat = useRoom((s) => s.seat);
  if (!seat || (phase !== 'seated' && phase !== 'starting' && phase !== 'inExam')) return null;
  return (
    <div className="screenstart">
      <p className="eyebrow">Station {String(seat).padStart(2, '0')}</p>
      <h2>NZT48 IELTS Mock Test</h2>
      <button className="startbtn" onClick={() => { sfx.click(); window.location.assign(`${MAIN_URL}/app/tests`); }}>Start mock test</button>
    </div>
  );
}
