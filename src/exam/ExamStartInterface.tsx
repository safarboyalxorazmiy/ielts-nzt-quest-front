/** At the desk: start (or resume) the mock test. The test itself is nzt48.uk's own exam screens, opened in a new tab,
 *  so its timers, autosave and submission are exactly what they always are. */
import { useEffect, useState } from 'react';
import { api, MAIN_URL } from '../api/client';
import type { FullMock, Sitting, Skill } from '../api/types';
import { useSession } from '../auth/session';
import { label } from '../three/textures';
import { bandText } from './sections';
import { stageUrl, useRoom } from './store';

const NAMES: Record<Skill, string> = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking' };
const ORDER = Object.keys(NAMES) as Skill[];

export function ExamStartInterface() {
  const phase = useRoom((s) => s.phase);
  const seat = useRoom((s) => s.seat);
  const room = useRoom((s) => s.room);
  const examUrl = useRoom((s) => s.examUrl);
  const start = useRoom((s) => s.start);
  const stand = useRoom((s) => s.stand);
  const user = useSession((s) => s.user);
  const [open, setOpen] = useState<Sitting | null>(null);

  const running = room?.sitting ?? null;
  useEffect(() => {
    if (!running) return setOpen(null);
    let live = true;
    void api<FullMock>('/v1/fullmock').then((r) => live && r.ok && setOpen(r.data.open));
    return () => { live = false; };
  }, [running, phase]);

  if (!seat || (phase !== 'seated' && phase !== 'starting' && phase !== 'inExam')) return null;
  const url = examUrl ?? (open ? stageUrl(open) : null);

  return (
    <section className="card desk" aria-live="polite">
      <p className="eyebrow">Station {label(seat)}</p>
      <h2>{phase === 'inExam' ? 'Your exam is in progress' : running ? 'Resume your mock test' : 'Full IELTS mock test'}</h2>

      {open && (
        <ol className="stages">
          {ORDER.map((skill) => {
            const stage = open.stages.find((s) => s.skill === skill);
            if (!stage) return null;
            return (
              <li key={skill} className={stage.band !== null ? 'done' : open.next === skill ? 'next' : ''}>
                <span>{NAMES[skill]}</span>
                <span>{stage.band !== null ? `Band ${bandText(stage.band)}` : open.next === skill ? 'Next' : ''}</span>
              </li>
            );
          })}
        </ol>
      )}

      {phase === 'inExam' ? (
        <>
          <p>The test is open in another tab. Keep this page open: your station is yours until you finish.</p>
          {url && <a className="primary" href={url} target="_blank" rel="noreferrer">Open the exam</a>}
          <p className="quiet small">If it asks you to sign in, use the same account ({user?.email ?? user?.name}).</p>
        </>
      ) : (
        <>
          <p>
            {running
              ? 'You carry on from the section you had reached.'
              : 'Listening, Reading, Writing and Speaking, on the NZT48 exam screens. They open in a new tab.'}
          </p>
          {user && !user.onboarded && (
            <p className="error">Finish setting up your profile on <a href={`${MAIN_URL}/app`} target="_blank" rel="noreferrer">nzt48.uk</a> before your first test.</p>
          )}
          <button className="primary" disabled={phase === 'starting'} onClick={() => void start()}>
            {phase === 'starting' ? 'Starting…' : running ? 'Resume exam' : 'Start exam'}
          </button>
        </>
      )}
      <button className="plain" onClick={() => void stand()}>Stand up</button>
    </section>
  );
}
