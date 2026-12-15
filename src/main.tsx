import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { LoginScreen } from './auth/LoginScreen';
import { useSession } from './auth/session';
import ExamCenter from './ExamCenter';
import { useRoom } from './exam/store';
import './styles.css';

function App() {
  const state = useSession((s) => s.state);
  const load = useSession((s) => s.load);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (state === 'out') useRoom.getState().reset(); }, [state]);

  if (state === 'checking') return <main className="gate"><p className="quiet">Loading…</p></main>;
  if (state === 'offline')
    return (
      <main className="gate">
        <section className="card">
          <h1>Can’t reach NZT48</h1>
          <p>Check your connection, then try again.</p>
          <button className="primary" onClick={() => void load()}>Try again</button>
        </section>
      </main>
    );
  return state === 'in' ? <ExamCenter /> : <LoginScreen />;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
