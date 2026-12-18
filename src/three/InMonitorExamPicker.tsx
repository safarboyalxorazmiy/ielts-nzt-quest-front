/** What the monitor shows once the visitor sits down: the sign-in form for a guest, and for a signed-in
 *  learner the website's own mock-test panel (nzt48.uk), so the test, its timers and its saving are the site's.
 *  Standing up is Esc only (see ExamCenter). */
import { useEffect, useRef } from 'react';
import { MAIN_URL, token } from '../api/client';
import { useSession } from '../auth/session';
import { useRoom } from '../exam/store';
import { InMonitorLogin } from './InMonitorLogin';

export function InMonitorExamPicker() {
  const phase = useRoom((s) => s.phase);
  const seat = useRoom((s) => s.seat);
  const signedIn = useSession((st) => st.state === 'in');
  const frame = useRef<HTMLIFrameElement>(null);

  // The site inside the frame asks for the session once, and only this page's own site is ever answered.
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== MAIN_URL || e.source !== frame.current?.contentWindow) return;
      const t = token.get();
      if (e.data?.nzt === 'ready' && t) frame.current?.contentWindow?.postMessage({ nzt: 'token', token: t }, MAIN_URL);
    };
    addEventListener('message', on);
    return () => removeEventListener('message', on);
  }, []);

  if (!seat || (phase !== 'seated' && phase !== 'starting' && phase !== 'inExam')) return null;
  if (!signedIn) return <InMonitorLogin />;
  return (
    <iframe
      ref={frame}
      className="site-frame"
      title="NZT48 mock test"
      src={`${MAIN_URL}/app/tests`}
      allow="microphone; fullscreen; autoplay"
    />
  );
}
