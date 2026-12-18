/** The speaking test, taken in the game: the examiner across the desk asks the questions aloud, the candidate answers
 *  into the microphone, and the NZT API (the same account and token as nzt48.uk) transcribes the answers and marks them.
 *  Part 1, Part 2 (a cue card with a minute to prepare) and Part 3 are the site's own mock test. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, MAIN_URL, token } from '../api/client';
import { useSession } from '../auth/session';
import { LoginScreen } from '../auth/LoginScreen';
import { Icon } from '../ui/Icon';
import { useRoom } from './store';

interface Test { item: number; part1: { topic?: string; questions: string[] }; part2: { cue: string; followup?: string }; part3: { questions: string[] } }
interface Step { part: 'Part 1' | 'Part 2' | 'Part 3'; question: string; max: number; prep?: number }
interface Feedback { band: { overall: number | null }; sections: { label: string; text: string; items: string[] }[] }
type Stage = 'intro' | 'loading' | 'ask' | 'prep' | 'record' | 'send' | 'marking' | 'done' | 'locked' | 'error';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

/** The examiner's voice: the browser's own, an English female one if there is one. */
function say(text: string, onEnd: () => void): () => void {
  const synth = window.speechSynthesis;
  if (!synth) { const id = setTimeout(onEnd, 1500); return () => clearTimeout(id); }
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/\n+/g, '. '));
  const voices = synth.getVoices().filter((v) => v.lang.startsWith('en'));
  u.voice = voices.find((v) => /female|samantha|google uk english female|karen|serena|zira/i.test(v.name)) ?? voices[0] ?? null;
  u.rate = 0.95;
  let done = false;
  const finish = () => { if (!done) { done = true; onEnd(); } };
  u.onend = finish; u.onerror = finish;
  synth.speak(u);
  return () => { done = true; synth.cancel(); };
}

export function SpeakingExam() {
  const phase = useRoom((s) => s.phase);
  const exitBooth = useRoom((s) => s.exitBooth);
  const signedIn = useSession((s) => s.state === 'in');
  const [stage, setStage] = useState<Stage>('intro');
  const [message, setMessage] = useState('');
  const [test, setTest] = useState<Test | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [i, setI] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [result, setResult] = useState<Feedback | null>(null);
  const [asking, setAsking] = useState(false);
  const [login, setLogin] = useState(false);
  const answers = useRef<{ part: string; question: string; text: string; seconds: number }[]>([]);
  const jobs = useRef<Promise<void>[]>([]);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const stream = useRef<MediaStream | null>(null);
  const stopSay = useRef<() => void>(() => {});
  const started = useRef(0);

  const release = useCallback(() => {
    stopSay.current();
    try { if (recorder.current?.state === 'recording') { recorder.current.ondataavailable = null; recorder.current.onstop = null; recorder.current.stop(); } } catch { /* already stopped */ }
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null; recorder.current = null;
    window.speechSynthesis?.cancel();
  }, []);
  useEffect(() => release, [release]);
  useEffect(() => { if (phase !== 'inBooth') { release(); setStage('intro'); setTest(null); setI(0); setResult(null); setLogin(false); } }, [phase, release]);

  // Signed in from the form that was opened by pressing Begin: carry straight on.
  useEffect(() => {
    if (login && signedIn && stage === 'intro') { setLogin(false); void begin(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [login, signedIn]);

  // Each question is asked aloud as the examiner's turn begins; the candidate answers when it has been put.
  const step = steps[i];
  useEffect(() => {
    if (stage !== 'ask' || !step) return;
    setAsking(true);
    stopSay.current = say(step.question, () => { setAsking(false); if (step.prep) setStage('prep'); });
    return () => stopSay.current();
  }, [stage, step]);

  // Part 2: a minute to prepare, then the long turn begins by itself.
  useEffect(() => {
    if (stage !== 'prep' || !step?.prep) return;
    setSeconds(step.prep);
    const id = setInterval(() => setSeconds((s) => { if (s <= 1) { clearInterval(id); void record(); return 0; } return s - 1; }), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, step]);

  // While recording: the clock counts up to the most this answer may take, then the answer is sent.
  useEffect(() => {
    if (stage !== 'record' || !step) return;
    const id = setInterval(() => {
      const s = Math.round((performance.now() - started.current) / 1000);
      setSeconds(s);
      if (s >= step.max) { clearInterval(id); void finishAnswer(); }
    }, 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, step]);

  async function begin() {
    if (!token.get() || !signedIn) return setLogin(true);
    setStage('loading'); setMessage('');
    const r = await api<Test>('/v1/speaking/mock', { method: 'POST', body: {}, timeout: 120000 });
    if (!r.ok) {
      if (r.status === 402 || r.status === 403) { setMessage(r.message); return setStage('locked'); }
      setMessage(r.message); return setStage('error');
    }
    const t = r.data;
    const list: Step[] = [
      ...t.part1.questions.map((q): Step => ({ part: 'Part 1', question: q, max: 45 })),
      { part: 'Part 2', question: t.part2.cue, max: 120, prep: 60 },
      ...(t.part2.followup ? [{ part: 'Part 2', question: t.part2.followup, max: 30 } as Step] : []),
      ...t.part3.questions.map((q): Step => ({ part: 'Part 3', question: q, max: 75 })),
    ];
    answers.current = list.map((s) => ({ part: s.part, question: s.question, text: '', seconds: 0 }));
    jobs.current = [];
    setTest(t); setSteps(list); setI(0); setStage('ask');
  }

  async function record() {
    if (recorder.current?.state === 'recording') return;
    try {
      stream.current ??= await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setMessage('The microphone is blocked. Allow it in the browser to answer the examiner.'); setStage('error'); return;
    }
    stopSay.current();
    chunks.current = [];
    const rec = new MediaRecorder(stream.current);
    rec.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data); };
    recorder.current = rec;
    started.current = performance.now();
    setSeconds(0); setStage('record');
    rec.start();
  }

  /** Stop recording, send the answer to be written down in the background, and move on to the next question. */
  async function finishAnswer() {
    const rec = recorder.current, at = i;
    if (!rec || rec.state !== 'recording') return;
    const blob: Blob = await new Promise((resolve) => { rec.onstop = () => resolve(new Blob(chunks.current, { type: rec.mimeType || 'audio/webm' })); rec.stop(); });
    recorder.current = null;
    jobs.current.push((async () => {
      const r = await api<{ text: string; seconds: number }>('/v1/speaking/transcribe', { method: 'POST', audio: blob, timeout: 120000 });
      if (r.ok) { answers.current[at].text = r.data.text; answers.current[at].seconds = r.data.seconds; }
    })());
    if (at < steps.length - 1) { setI(at + 1); setStage('ask'); } else void mark();
  }

  async function mark() {
    setStage('marking');
    stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null;
    await Promise.all(jobs.current.splice(0));
    const r = await api<{ feedback: Feedback }>('/v1/speaking/mock/feedback', { method: 'POST', body: { item: test!.item, answers: answers.current }, timeout: 180000 });
    if (!r.ok) {
      if (r.status === 402 || r.status === 403) { setMessage(r.message); return setStage('locked'); }
      setMessage(r.message); return setStage('error');
    }
    setResult(r.data.feedback); setStage('done');
  }

  if (phase !== 'inBooth') return null;
  const live = stage === 'ask' || stage === 'prep' || stage === 'record';

  return (
    <div className="speak-ui">
      <div className="speak-hint"><kbd>Esc</kbd> Get up</div>
      {login && !signedIn && <div className="speak-login"><LoginScreen onClose={() => setLogin(false)} /></div>}
      <section className="speak-card" aria-live="polite">
        {stage === 'intro' && (
          <>
            <p className="eyebrow">IELTS Speaking · with the examiner</p>
            <h2>Ready when you are</h2>
            <p>The examiner asks the questions aloud. Answer out loud into your microphone: Part 1, then Part 2 with a minute to prepare, then Part 3. {signedIn ? 'You are signed in with your nzt48.uk account.' : 'You will sign in with your nzt48.uk account first.'}</p>
            <button className="primary" onClick={() => void begin()}><Icon name="check" /> Begin the speaking test</button>
          </>
        )}
        {stage === 'loading' && <p className="speak-wait">The examiner is getting your paper ready…</p>}
        {live && step && (
          <>
            <div className="speak-top">
              <span className="speak-part">{step.part}</span>
              <span className="speak-count">Question {i + 1} of {steps.length}</span>
            </div>
            <p className="speak-q">{step.question}</p>
            {stage === 'ask' && <p className="speak-sub">{asking ? 'The examiner is speaking…' : 'Your turn.'}</p>}
            {stage === 'prep' && <p className="speak-sub">Preparation time <b>{clock(seconds)}</b> — your answer begins automatically.</p>}
            {stage === 'record' && <p className="speak-sub"><i className="rec-dot" /> Recording <b>{clock(seconds)}</b> of {clock(step.max)}</p>}
            <div className="speak-actions">
              {stage !== 'record' && <button className="primary" onClick={() => void record()}><Icon name="check" /> {stage === 'prep' ? 'Start now' : 'Answer'}</button>}
              {stage === 'record' && <button className="primary stop" onClick={() => void finishAnswer()}><Icon name="arrow" /> {i === steps.length - 1 ? 'Finish' : 'Next question'}</button>}
              {stage === 'ask' && !asking && <button className="plain" onClick={() => { stopSay.current(); setAsking(true); stopSay.current = say(step.question, () => setAsking(false)); }}>Hear it again</button>}
            </div>
          </>
        )}
        {stage === 'marking' && <p className="speak-wait">Thank you. The examiner is writing up your result…</p>}
        {stage === 'done' && result && (
          <>
            <p className="eyebrow">Your result</p>
            <h2>Estimated band {result.band.overall ?? '—'}</h2>
            <div className="speak-fb">
              {result.sections.filter((s) => s.label !== 'Estimated band').slice(0, 5).map((s) => (
                <div key={s.label + s.text.slice(0, 12)}>
                  {s.label && <b>{s.label}</b>}
                  <p>{s.text}</p>
                  {s.items.slice(0, 3).map((it) => <p key={it} className="speak-item">• {it}</p>)}
                </div>
              ))}
            </div>
            <button className="primary" onClick={exitBooth}>Leave the room</button>
          </>
        )}
        {stage === 'locked' && (
          <>
            <h2>Speaking is a Premium test</h2>
            <p>{message}</p>
            <a className="primary" href={`${MAIN_URL}/app/speaking`} target="_blank" rel="noreferrer">Open nzt48.uk</a>
          </>
        )}
        {stage === 'error' && (
          <>
            <p className="speak-wait">{message}</p>
            <button className="primary" onClick={() => setStage(test ? 'ask' : 'intro')}>Try again</button>
          </>
        )}
      </section>
    </div>
  );
}
