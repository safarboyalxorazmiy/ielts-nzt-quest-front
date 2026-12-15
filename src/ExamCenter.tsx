/** The signed-in page: the room (3D, or a plan of it) and the panels over it. */
import { useProgress } from '@react-three/drei';
import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { ExamStartInterface } from './exam/ExamStartInterface';
import { useSeatReservation } from './exam/SeatReservation';
import { useRoom } from './exam/store';
import { PaymentGate } from './payment/PaymentGate';
import { input, resetInput } from './three/input';
import { ControlsGuide } from './ui/ControlsGuide';
import { ExaminationHUD } from './ui/ExaminationHUD';
import { MobileControls } from './ui/MobileControls';
import { ResultCard } from './ui/ResultCard';
import { SeatSelector } from './ui/SeatSelector';

const ExamRoom = lazy(() => import('./three/ExamRoom'));
const SEEN = 'nzt.quest.controls';

function webgl(): boolean {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

class Fallback extends Component<{ onError(): void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function Loading() {
  const progress = useProgress((s) => s.progress);
  return (
    <div className="loading" role="status">
      <p>Opening the examination room</p>
      <progress max={100} value={progress} />
    </div>
  );
}

const stored = () => { try { return localStorage.getItem(SEEN); } catch { return null; } };

export default function ExamCenter() {
  useSeatReservation();
  const [touch] = useState(() => matchMedia('(pointer: coarse)').matches);
  const [canThree] = useState(webgl);
  const [flat, setFlat] = useState(!canThree);
  const [broken, setBroken] = useState(false);
  const [ready, setReady] = useState(false);
  const [help, setHelp] = useState(() => !stored());
  const [plan, setPlan] = useState(false);
  const phase = useRoom((s) => s.phase);
  const payGate = useRoom((s) => s.payGate);
  const result = useRoom((s) => s.result);
  const three = canThree && !flat && !broken;
  const modal = help || plan || !!payGate || !!result;

  const closeHelp = () => {
    setHelp(false);
    try { localStorage.setItem(SEEN, '1'); } catch { /* private window */ }
  };
  const onReady = useCallback(() => setReady(true), []);
  const onLost = useCallback(() => setBroken(true), []);

  // Without a camera there is nothing to walk: arriving and leaving happen at once.
  useEffect(() => {
    if (three) return;
    if (phase === 'approaching') useRoom.getState().arrived();
    if (phase === 'leaving') useRoom.getState().left();
  }, [three, phase]);

  useEffect(() => {
    if ((modal || phase !== 'walking') && document.pointerLockElement) document.exitPointerLock();
  }, [modal, phase]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'KeyE' && !e.repeat) input.interact = true;
      input.keys.add(e.code);
      if (e.code.startsWith('Arrow')) e.preventDefault();
    };
    const up = (e: KeyboardEvent) => input.keys.delete(e.code);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', resetInput);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', resetInput);
      resetInput();
    };
  }, []);

  return (
    <main className={three ? 'center' : 'center flat'}>
      {three ? (
        <Fallback onError={onLost}>
          <Suspense fallback={null}>
            <ExamRoom paused={modal} touch={touch} onReady={onReady} onLost={onLost} />
          </Suspense>
          {!ready && <Loading />}
          {touch && !modal && <MobileControls />}
        </Fallback>
      ) : (
        <section className="flatroom">
          {(broken || !canThree) && <p className="quiet">The 3D room can’t run on this device, so here is its plan. Everything else works the same.</p>}
          {(phase === 'walking' || phase === 'reserving') && <SeatSelector />}
        </section>
      )}
      <ExaminationHUD
        touch={touch} three={three} canThree={canThree && !broken}
        onSeats={() => setPlan(true)} onHelp={() => setHelp(true)} onView={() => { setReady(false); setFlat((f) => !f); }}
      />
      <ExamStartInterface />
      {plan && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Seat plan">
          <section className="card">
            <h2>Choose a station</h2>
            <SeatSelector onPick={() => setPlan(false)} />
            <button className="plain" onClick={() => setPlan(false)}>Close</button>
          </section>
        </div>
      )}
      {help && three && <ControlsGuide touch={touch} onClose={closeHelp} />}
      {payGate && <PaymentGate seat={payGate} />}
      <ResultCard />
    </main>
  );
}
