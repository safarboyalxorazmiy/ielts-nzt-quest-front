import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { useSession } from './auth/session';
import ExamCenter from './ExamCenter';
import { useRoom } from './exam/store';
import './styles.css';

function App() {
  const state = useSession((s) => s.state);
  const load = useSession((s) => s.load);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (state === 'out') useRoom.getState().reset(); }, [state]);
  // No login wall: the room opens for everyone, and signing in is asked for when a station is chosen.
  if (state === 'checking') return <main className="gate"><p className="quiet">Loading…</p></main>;
  return <ExamCenter />;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
