/** The first screen a visitor sees: the hanging sign. While the room loads the lower board counts up to 100% and says what is
 *  being brought in; then the dark lifts off the room behind it and the board offers the Enter button. A visitor who has
 *  already been in this session (a reload) goes straight in once everything is there. */
import { useProgress } from '@react-three/drei';
import { useEffect, useRef, useState } from 'react';

const KEY = 'nzt.quest.intro';
/** About how many files the room asks for. Early on the loader only knows of a few, which would read as nearly done. */
const FILES = 30;
/** What is on its way, by the folder it comes from. */
const STAGES: [string, string][] = [
  ['furniture/', 'Setting out the desks'], ['computers/', 'Switching on the computers'], ['headphones/', 'Testing the headphones'],
  ['characters/', 'Calling in the candidates'], ['animations/', 'Seating the candidates'], ['props/', 'Bringing in chairs and plants'],
  ['environment/', 'Letting the snow fall outside'],
];
/** The number on the board only ever goes up, also when the sign is drawn anew once the visitor's session is known. */
let reached = 0;

/** The room is complete when it says it is ready and no file has been on its way for this long (one file often asks for the
 *  next); on a very slow line the visitor is let in after a while, and the last people and props appear as they come. */
const QUIET = 0.4, PATIENCE = 40;

/** Counts to 100 with the room's files; `done` is when the room itself has started drawing. `full` once 100 has been shown. */
function useCount(done: boolean) {
  const [percent, setPercent] = useState(Math.floor(reached));
  const [full, setFull] = useState(done && reached === 0);
  const [stage, setStage] = useState('Opening the building');
  const finished = useRef(done);
  finished.current = done;
  useEffect(() => {
    let frame = 0, last = performance.now(), hold = 0, quiet = 0, waited = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const { loaded, total, item, active } = useProgress.getState();
      quiet = finished.current && !active ? quiet + dt : 0;
      if (finished.current) waited += dt;
      const complete = quiet > QUIET || waited > PATIENCE;
      const goal = complete ? 100 : total ? Math.min(97, 8 + (90 * loaded) / Math.max(FILES, total)) : 8;
      // Quick to catch up; while a big file is on its way it still creeps on a little, so it never looks stuck.
      if (reached < goal) reached = Math.min(goal, reached + Math.max(14, (goal - reached) * 5) * dt * (complete ? 3 : 1));
      else if (!complete && reached < Math.min(97, goal + 6)) reached += 0.7 * dt;
      setPercent(Math.floor(reached));
      setStage(reached >= 99 ? 'Ready' : STAGES.find(([folder]) => item.includes(folder))?.[1] ?? 'Opening the building');
      if (reached >= 100 && (hold += dt) > 0.25) { setFull(true); return; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  return { percent, stage, full };
}

/** `auto`: only the loading, with no button at the end (the room is being reopened). */
export function IntroScreen({ done, auto = false, onEnter }: { done: boolean; auto?: boolean; onEnter(): void }) {
  const [been] = useState(() => { try { return sessionStorage.getItem(KEY) === 'done'; } catch { return false; } });
  const { percent, stage, full } = useCount(done);
  const straightIn = auto || been;
  useEffect(() => { if (full) { reached = 0; if (straightIn) onEnter(); } }, [full]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (full && straightIn) return null;
  const copy = TEXT;
  return (
    <div className={full ? 'intro' : 'intro busy'} role="dialog" aria-modal="true" aria-label={copy.title}>
      <div className="intro-sign">
        <div className="sign-top">
          <h1><span>NZT48</span> <small>IELTS</small></h1>
          <b className="badge3d">3D</b>
          <div className="sign-art" aria-hidden>
            <svg viewBox="0 0 220 140" width="100%" height="100%">
              <rect x="50" y="22" width="120" height="76" rx="8" fill="#12233d" />
              <rect x="58" y="30" width="104" height="60" rx="3" fill="#2f7cf0" />
              <rect x="66" y="40" width="60" height="6" rx="3" fill="#fff" opacity=".9" />
              <rect x="66" y="52" width="82" height="4" rx="2" fill="#fff" opacity=".6" />
              <rect x="66" y="62" width="70" height="4" rx="2" fill="#fff" opacity=".6" />
              <rect x="66" y="72" width="48" height="10" rx="3" fill="#ffd23f" />
              <rect x="100" y="98" width="20" height="14" fill="#12233d" />
              <rect x="78" y="112" width="64" height="7" rx="3.5" fill="#12233d" />
              <path d="M30 70c0-26 18-44 40-44" fill="none" stroke="#c4141d" strokeWidth="7" strokeLinecap="round" />
              <rect x="22" y="64" width="14" height="30" rx="7" fill="#c4141d" />
            </svg>
          </div>
        </div>
        <p className="sign-tag">{copy.title}<i className="clip l" aria-hidden /><i className="clip r" aria-hidden /></p>
        <div className="sign-body">
          <p className="lede">{copy.sub}</p>
          {full ? (
            <>
              <button
                className="enter"
                autoFocus
                onClick={() => { try { sessionStorage.setItem(KEY, 'done'); } catch { /* ignore */ } onEnter(); }}
              >
                {copy.cta} <span aria-hidden>→</span>
              </button>
              <p className="note">{copy.r3}</p>
            </>
          ) : (
            <div className="intro-load">
              <p className="count" aria-hidden>{percent}<small>%</small></p>
              <div className="track" role="progressbar" aria-label="Loading the room" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><i style={{ transform: `scaleX(${percent / 100})` }} /></div>
              <p className="stage" role="status">{stage}</p>
            </div>
          )}
        </div>
      </div>
      <ul className="intro-keys" aria-label="Controls">
        <li><span className="kk"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span>{copy.walk}</li>
        <li><span className="kk"><svg className="mouse" viewBox="0 0 20 30" aria-hidden><rect x="2" y="2" width="16" height="26" rx="8" /><path d="M10 8v5" /></svg></span>{copy.look}</li>
        <li><span className="kk"><kbd>E</kbd></span>{copy.sit}</li>
        <li><span className="kk"><kbd>Esc</kbd></span>{copy.free}</li>
      </ul>
    </div>
  );
}

const TEXT = { title: 'Virtual Examination Center', sub: 'A 3D walk-through of the NZT48 exam room. Pick a station, sit down, and start your mock test.', cta: 'Enter the center', walk: 'Walk', look: 'Look', sit: 'Sit', free: 'Release',
        r1: 'WASD to walk · Mouse to look · Esc to release', r2: 'Click a free station to sit · Click the screen to start the exam', r3: 'Speaking tests are held in a private booth with an examiner' };
