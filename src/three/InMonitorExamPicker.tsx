/** The "choose your mock" screen shown on the monitor when the character sits down. */
import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { FullMock, Sitting, Skill } from '../api/types';
import { stageUrl, useRoom } from '../exam/store';
// `useRoom.getState()` used directly below to enter the booth
import { useSession } from '../auth/session';
import { InMonitorLogin } from './InMonitorLogin';
import { sfx } from './sound';

const NAMES: Record<Skill, string> = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking' };
const ORDER: Skill[] = ['listening', 'reading', 'writing', 'speaking'];
const ICON: Record<Skill, string> = { listening: '🎧', reading: '📖', writing: '✍', speaking: '🗣' };

export function InMonitorExamPicker() {
  const phase = useRoom((s) => s.phase);
  const seat = useRoom((s) => s.seat);
  const signedIn = useSession((st) => st.state === 'in');
  const room = useRoom((s) => s.room);
  const examUrl = useRoom((s) => s.examUrl);
  const start = useRoom((s) => s.start);
  const stand = useRoom((s) => s.stand);
  const [open, setOpen] = useState<Sitting | null>(null);
  const [chosen, setChosen] = useState<Skill | null>(null);

  const running = room?.sitting ?? null;
  useEffect(() => {
    if (!running) return setOpen(null);
    let live = true;
    void api<FullMock>('/v1/fullmock').then((r) => live && r.ok && setOpen(r.data.open));
    return () => { live = false; };
  }, [running, phase]);

  if (!seat || (phase !== 'seated' && phase !== 'starting' && phase !== 'inExam')) return null;
  if (!signedIn) return <InMonitorLogin />;

  const url = examUrl ?? (open ? stageUrl(open) : null);
  const next: Skill | null = open?.next ?? null;
  const done = (skill: Skill) => !!open?.stages.find((s) => s.skill === skill)?.band;

  if (phase === 'inExam') {
    return (
      <div className="screen-ok">
        <p className="eyebrow">Station {String(seat).padStart(2, '0')}</p>
        <h2>Exam in progress</h2>
        <p>Open in the other tab. This station is yours until you finish.</p>
        {url && <a className="primary" href={url} target="_blank" rel="noreferrer" onPointerDown={() => sfx.click()}>Open the exam</a>}
        <button className="ghost" onClick={() => { sfx.click(); void stand(); }}>Stand up</button>
      </div>
    );
  }

  if (chosen === 'speaking') {
    return (
      <div className="screen-ok">
        <p className="eyebrow">Station {String(seat).padStart(2, '0')}</p>
        <h2>Speaking exam</h2>
        <p>Your examiner is waiting in the speaking booth. Stand up and follow the arrow.</p>
        <button className="primary" onClick={() => { sfx.click(); void stand(); setTimeout(() => useRoom.getState().enterBooth(), 350); }}>Stand up and go</button>
        <button className="ghost" onClick={() => { sfx.click(); setChosen(null); }}>Back</button>
      </div>
    );
  }

  return (
    <div className="screen-ok">
      <p className="eyebrow">Station {String(seat).padStart(2, '0')}</p>
      <h2>{running ? 'Resume your mock test' : 'Choose a mock to sit'}</h2>
      <div className="skills">
        {ORDER.map((skill) => {
          const complete = done(skill);
          const isNext = next === skill;
          return (
            <button
              key={skill}
              className={`skill${isNext ? ' next' : ''}${complete ? ' complete' : ''}`}
              disabled={complete && skill !== 'speaking'}
              onClick={() => {
                sfx.click();
                if (skill === 'speaking') { setChosen('speaking'); return; }
                void start();
              }}
            >
              <span className="ic" aria-hidden>{ICON[skill]}</span>
              <span className="nm">{NAMES[skill]}</span>
              <span className="tag">{complete ? 'Done' : isNext ? 'Next' : ''}</span>
            </button>
          );
        })}
      </div>
      <button className="ghost" onClick={() => { sfx.click(); void stand(); }}>Stand up</button>
    </div>
  );
}
