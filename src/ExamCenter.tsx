/** The signed-in page: the room (3D, or a plan of it) and the panels over it. */
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { MAIN_URL } from './api/client';
import { signInWithNzt, useSession } from './auth/session';
import { useCertificate } from './exam/certificate';
import { CertificateCard } from './ui/CertificateCard';
import { BigMap } from './ui/BigMap';
import { ServiceCard } from './ui/ServiceCard';
import { KioskCard } from './ui/KioskCard';
import { useGameReturn } from './exam/sections';
import { ExamStartInterface } from './exam/ExamStartInterface';
import { SpeakingExam } from './exam/SpeakingExam';
import { useSeatReservation } from './exam/SeatReservation';
import { useRoom } from './exam/store';
import { GL_TIERS } from './three/glTiers';
import { PaymentGate } from './payment/PaymentGate';
import { capturePointer, input, resetInput } from './three/input';
import { toggleMap, useMap } from './three/journey';
import { useDesk } from './three/services';
import { useShop } from './three/shop';
import { useToilet } from './three/toilet';
import { ControlsGuide } from './ui/ControlsGuide';
import { ExaminationHUD } from './ui/ExaminationHUD';
import { MobileControls } from './ui/MobileControls';
import { ResultCard } from './ui/ResultCard';
import { IntroScreen } from './ui/IntroScreen';
import { preloadSounds, sfx } from './three/sound';
import { useStage } from './three/stages';
import { Icon } from './ui/Icon';
import { SeatSelector } from './ui/SeatSelector';

const ExamRoom = lazy(() => import('./three/ExamRoom'));
const MOVE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

// Development only: lets a test script read and move the visitor (never in a production build).
if (import.meta.env.DEV) void Promise.all([import('./three/pose'), import('./three/layout'), import('./three/crowd')]).then(([p, l, c]) => Object.assign(window, { __quest: { pose: p.pose, layout: l, room: useRoom, parties: c.parties } }));
const SEEN = 'nzt.quest.controls';


function webgl(): number {
  for (let i = 0; i < GL_TIERS.length; i++) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2', { ...GL_TIERS[i], failIfMajorPerformanceCaveat: false });
      if (gl) {
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return i;
      }
    } catch { /* try the next one */ }
  }
  return -1;
}

class Fallback extends Component<{ onError(): void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const stored = () => { try { return localStorage.getItem(SEEN); } catch { return null; } };

export default function ExamCenter() {
  useSeatReservation();
  useGameReturn();
  const [touch] = useState(() => matchMedia('(pointer: coarse)').matches);
  const [tier, setTier] = useState(webgl);
  const canThree = tier >= 0;
  const [flat, setFlat] = useState(!canThree);
  const [broken, setBroken] = useState(false);
  const [ready, setReady] = useState(false);
  const [entered, setEntered] = useState(false);
  const [help, setHelp] = useState(() => !stored());
  const [plan, setPlan] = useState(false);
  const phase = useRoom((s) => s.phase);
  const [fade, setFade] = useState(false);
  useEffect(() => { setFade(true); const id = setTimeout(() => setFade(false), 320); return () => clearTimeout(id); }, [phase === 'inBooth']);
  const payGate = useRoom((s) => s.payGate);
  const result = useRoom((s) => s.result);
  const loginGate = useRoom((s) => s.loginGate);
  const signedIn = useSession((s) => s.state === 'in');
  const user = useSession((s) => s.user);
  const certificate = useCertificate((s) => s.open);
  // The certificate in the hall's frame is the visitor's own once they are signed in.
  useEffect(() => { if (user) void useCertificate.getState().load(user); else useCertificate.getState().clear(); }, [user]);
  useEffect(() => { if (certificate) useRoom.getState().say(null); }, [certificate]);
  const kiosk = useShop((s) => s.kiosk !== null);
  const map = useMap((s) => s.open), desk = useDesk((s) => s.kind !== null);
  const three = canThree && !flat && !broken;
  const modal = help || plan || !!payGate || !!result || certificate || kiosk || map || desk || loginGate !== null;
  const modalNow = useRef(modal);
  modalNow.current = modal;
  const threeNow = useRef(three);
  threeNow.current = three && entered;

  // Signed in while a station was waiting: do the real server reservation for the held seat.
  useEffect(() => {
    if (!signedIn || loginGate === null) return;
    const seat = loginGate;
    useRoom.getState().closeLoginGate();
    // Already sitting at the station as a guest: keep them in the chair and reserve it for them.
    const sat = useRoom.getState();
    if (seat > 0 && sat.phase === 'seated' && sat.seat === seat) { void sat.claim(seat); return; }
    void useRoom.getState().refresh().then(async () => {
      if (seat <= 0) return;
      const current = useRoom.getState();
      if (current.phase !== 'walking') useRoom.setState({ phase: 'walking', seat: null });
      void useRoom.getState().choose(seat);
    });
  }, [signedIn, loginGate]);

  const closeHelp = () => {
    setHelp(false);
    capturePointer();
    try { localStorage.setItem(SEEN, '1'); } catch { /* private window */ }
  };
  const onReady = useCallback(() => setReady(true), []);
  // A lost context is first given one more go with plainer settings before the room gives up on 3D.
  const onLost = useCallback(() => {
    setReady(false);
    setTier((t) => (t >= 0 && t < GL_TIERS.length - 1 ? t + 1 : -1));
    setRetries((n) => n + 1);
  }, []);
  const [retries, setRetries] = useState(0);
  const retry = () => { setBroken(false); setRetries(0); setReady(false); setTier(webgl()); setFlat(false); };

  // Without a camera there is nothing to walk: arriving and leaving happen at once.
  const started = useStage((s) => s.stage > 0);
  useEffect(() => { if (started) preloadSounds(); }, [started]);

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
      if (e.code === 'Escape' && !e.repeat) {
        if (useMap.getState().open) { toggleMap(false); return; }
        if (useToilet.getState().phase === 'sitting') { useToilet.getState().stand(); return; }
        const { phase: p, stand, exitBooth } = useRoom.getState();
        if (p === 'seated' || p === 'inExam') void stand();   // the only way out of a seat
        else if (p === 'inBooth') exitBooth();
        return;
      }
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
      // Enter presses the button in front of the visitor: Start on the monitor, or the examiner's next step.
      if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat && !modalNow.current) {
        const { phase: p } = useRoom.getState();
        const button = p === 'seated' ? document.querySelector<HTMLElement>('.startbtn') : p === 'inBooth' ? document.querySelector<HTMLElement>('.speak-card .primary') : null;
        if (button && !(button as HTMLButtonElement).disabled) { e.preventDefault(); button.click(); return; }
      }
      // A walking key while the mouse is free captures it, so the next mouse movement turns the view without limit.
      if (MOVE.has(e.code) && !modalNow.current && useRoom.getState().phase === 'walking') capturePointer();
      if (e.code === 'KeyM' && !e.repeat && threeNow.current && useRoom.getState().phase === 'walking' && (useMap.getState().open || !modalNow.current)) { toggleMap(); return; }
      if (e.code === 'KeyE' && !e.repeat) input.interact = true;
      if (e.code === 'KeyF' && !e.repeat) input.enter = true;
      if (e.code === 'KeyC' && !e.repeat && !modalNow.current) input.light = true;
      input.keys.add(e.code);
      if (e.code.startsWith('Arrow')) e.preventDefault();
    };
    const up = (e: KeyboardEvent) => input.keys.delete(e.code);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', resetInput);
    // Esc pressed inside the website panel on the monitor is passed up by the site.
    const fromSite = (e: MessageEvent) => {
      if (e.origin !== MAIN_URL || e.data?.nzt !== 'esc') return;
      const { phase: p, stand } = useRoom.getState();
      if (p === 'seated' || p === 'inExam') void stand();
    };
    window.addEventListener('message', fromSite);
    return () => {
      window.removeEventListener('message', fromSite);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', resetInput);
      resetInput();
    };
  }, []);

  // No looping room tone: only the door sound plays once the visitor has gone in.
  useEffect(() => { if (entered && ready) sfx.doorOpen(); }, [entered, ready]);
  return (
    <main className={three ? 'center' : 'center flat'}>
      {!entered && <IntroScreen done={!three || ready} onEnter={() => { setEntered(true); capturePointer(); }} />}
      {three ? (
        <Fallback onError={onLost}>
          <Suspense fallback={null}>
            <ExamRoom key={retries} tier={tier} paused={modal} touch={touch} onReady={onReady} onLost={onLost} />
          </Suspense>
          {!ready && entered && <IntroScreen auto done={false} onEnter={() => undefined} />}
          {touch && !modal && <MobileControls />}
        </Fallback>
      ) : (
        <section className="flatroom">
          {(broken || !canThree) && <p className="quiet">The 3D room couldn’t start on this device or browser, so here is its plan. Everything else works the same. <button className="plain" onClick={retry}><Icon name="reload" /> Try 3D again</button></p>}
          {(phase === 'walking' || phase === 'reserving') && <SeatSelector />}
        </section>
      )}
      {fade && <div className="fade-overlay" aria-hidden />}
      {three && <SpeakingExam />}
      {three && (phase === 'seated' || phase === 'inExam') && <div className="standhint">{touch ? <button onClick={() => void useRoom.getState().stand()}><Icon name="up" /> Stand up</button> : <><kbd>Esc</kbd> Stand up</>}</div>}
      {entered && <ExaminationHUD
        touch={touch} three={three} canThree={canThree && !broken}
        onSeats={() => setPlan(true)} onHelp={() => setHelp(true)} onView={() => { setReady(false); setFlat((f) => !f); }}
      />}
      {!three && <ExamStartInterface />}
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
      {!three && loginGate !== null && !signedIn && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Sign in">
          <section className="card">
            <h2>Sign in to take this station</h2>
            <p className="quiet">One click, with your nzt48.uk account.</p>
            <button className="primary" onClick={signInWithNzt}>Sign in with NZT48</button>
            <button className="plain" onClick={() => useRoom.getState().closeLoginGate()}>Not now</button>
          </section>
        </div>
      )}
      {payGate && <PaymentGate seat={payGate} />}
      <ResultCard />
      <CertificateCard />
      <KioskCard />
      <ServiceCard />
      <BigMap />
    </main>
  );
}
