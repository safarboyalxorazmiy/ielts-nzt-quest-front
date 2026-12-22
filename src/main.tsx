import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { signInWindow, useSession } from './auth/session';
import ExamCenter from './ExamCenter';
import { useRoom } from './exam/store';
import { IntroScreen } from './ui/IntroScreen';
import './styles.css';

// The room's own code is fetched at once, while the visitor's session is still being looked up.
if (!signInWindow) void import('./three/ExamRoom');

function App() {
  // The small sign-in window has done its job: it closes by itself, and never loads the room.
  if (signInWindow) return <main className="gate"><p className="quiet">Signed in. You can close this window.</p></main>;
  return <Room />;
}

function Room() {
  const state = useSession((s) => s.state);
  const load = useSession((s) => s.load);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (state === 'out') useRoom.getState().reset(); }, [state]);
  // No login wall: the room opens for everyone, and signing in is asked for when a station is chosen.
  if (state === 'checking') return <main className="center"><IntroScreen done={false} onEnter={() => undefined} /></main>;
  return <ExamCenter />;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
