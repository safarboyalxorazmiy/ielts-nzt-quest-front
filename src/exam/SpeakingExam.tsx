/** The speaking test, taken in the game: the examiner across the desk asks the questions aloud, the candidate answers
 *  into the microphone, and the NZT API (the same account and token as nzt48.uk) transcribes the answers and marks them.
 *  Part 1, Part 2 (a cue card with a minute to prepare) and Part 3 are the site's own mock test. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, API_URL, MAIN_URL, token } from '../api/client';
import type { FullMock } from '../api/types';
import { signInWithNzt, useSession } from '../auth/session';
import { Icon } from '../ui/Icon';
import { useRoom } from './store';

interface Test { item: number; part1: { topic?: string; questions: string[] }; part2: { cue: string; followup?: string }; part3: { questions: string[] } }
interface Step { part: 'Part 1' | 'Part 2' | 'Part 3'; question: string; max: number; prep?: number; lead?: string }
interface Feedback { band: { overall: number | null }; sections: { label: string; text: string; items: string[] }[] }
type Stage = 'intro' | 'loading' | 'ask' | 'prep' | 'go' | 'record' | 'closing' | 'marking' | 'done' | 'locked' | 'error';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

const NAMES: Record<number, string> = { 0: 'Sarah', 2: 'Emma', 3: 'Olivia', 4: 'James', 5: 'Daniel', 7: 'Michael' };
const NOD = ['Thank you.', 'Okay.', 'Right.', 'I see.', 'Thank you.'];
const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
const manner = (m: 'idle' | 'talk' | 'listen') => { if (useRoom.getState().examinerManner !== m) useRoom.setState({ examinerManner: m }); };

/** Voices load late in some browsers: wait for them once, briefly. */
let voicesReady: Promise<void> | null = null;
function loadVoices(): Promise<void> {
  const synth = window.speechSynthesis;
  if (!synth || synth.getVoices().length) return Promise.resolve();
  voicesReady ??= new Promise((done) => { synth.addEventListener('voiceschanged', () => done(), { once: true }); setTimeout(done, 1200); });
  return voicesReady;
}

/** The examiner says these lines, one sentence at a time (Chrome stops a single long utterance after about fifteen
 *  seconds), in a woman's or a man's English voice to match the examiner at the desk. A sentence that never reports
 *  its end is given up on after its own length in time, so the test can never hang on the voice. */
function say(lines: string[], onEnd: () => void): () => void {
  const text = lines.join(' ').replace(/\n+/g, '. ').replace(/\s+/g, ' ').trim();
  const woman = useRoom.getState().examiner < 4;
  let stopped = false, audio: HTMLAudioElement | null = null, browser: (() => void) | null = null;
  const finish = () => { if (!stopped) { stopped = true; manner('idle'); onEnd(); } };
  manner('talk');
  // The server's own examiner voice, a woman's or a man's to match the examiner at the desk (nzt48.uk's API);
  // the browser's voice only when the server has none.
  void api<{ audio: string | null }>('/v1/speaking/say', { method: 'POST', body: { text, voice: woman ? 'female' : 'male' }, timeout: 30000 }).then((r) => {
    if (stopped) return;
    const fallback = () => { if (!stopped && !browser) browser = sayInBrowser(lines, finish); };
    if (!r.ok || !r.data.audio) return fallback();
    audio = new Audio(API_URL + r.data.audio);
    audio.onended = finish;
    audio.onerror = fallback;
    audio.play().catch(fallback);
  });
  return () => { stopped = true; audio?.pause(); browser?.(); manner('idle'); };
}

/** The browser's voice, one sentence at a time (Chrome stops a single long utterance after about fifteen seconds). A
 *  man examiner never gets a woman's voice: without a man's voice the browser's default is read lower. A sentence that
 *  never reports its end is given up on after its own length in time, so the test can never hang on the voice. */
function sayInBrowser(lines: string[], onEnd: () => void): () => void {
  const synth = window.speechSynthesis;
  let stopped = false, timer: ReturnType<typeof setTimeout> | undefined;
  const sentences = lines.join(' ').replace(/\n+/g, '. ').split(/(?<=[.?!])\s+/).map((s) => s.trim()).filter(Boolean);
  const finish = () => { if (!stopped) { stopped = true; clearTimeout(timer); onEnd(); } };
  if (!synth || !sentences.length) { timer = setTimeout(finish, 1200); return () => { stopped = true; clearTimeout(timer); }; }
  synth.cancel();
  void loadVoices().then(() => {
    const woman = useRoom.getState().examiner < 4;
    const voices = synth.getVoices().filter((v) => v.lang.startsWith('en'));
    const want = woman ? /female|samantha|karen|serena|zira|moira|tessa|victoria|kate|susan/i : /daniel|alex|fred|david|george|arthur|oliver|rishi|\bmale\b/i;
    const female = /female|samantha|karen|serena|zira|moira|tessa|victoria|kate|susan|libby|sonia|emma|amy|aria|jenny/i;
    const voice = voices.find((v) => want.test(v.name) && (woman || !female.test(v.name)))
      ?? (woman ? voices[0] : voices.find((v) => !female.test(v.name))) ?? voices[0] ?? null;
    const lowered = !woman && (!voice || female.test(voice.name));
    let k = 0;
    const next = () => {
      clearTimeout(timer);
      if (stopped) return;
      if (k >= sentences.length) return finish();
      const text = sentences[k++];
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice; u.lang = voice?.lang ?? 'en-GB'; u.rate = 0.95; if (lowered) u.pitch = 0.6;
      u.onend = next; u.onerror = next;
      timer = setTimeout(next, 1500 + text.split(/\s+/).length * 450);
      synth.speak(u);
    };
    next();
  });
  return () => { stopped = true; clearTimeout(timer); synth.cancel(); };
}

/** The full review of this very speaking test on nzt48.uk (its History page for the attempt), in a new tab so the game stays open. */
function openReview(attempt: number | null) {
  const url = attempt ? `${MAIN_URL}/app/history/${attempt}` : `${MAIN_URL}/app/speaking`;
  const tab = window.open(url, '_blank');
  if (tab) tab.opener = null;
  else window.location.assign(url);   // a blocked tab: go there in this one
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
  const [attempt, setAttempt] = useState<number | null>(null);
  const [asking, setAsking] = useState(false);
  const [line, setLine] = useState('');   // what the examiner is saying around the question, shown as a caption
  const [login, setLogin] = useState(false);
  const answers = useRef<{ part: string; question: string; text: string; seconds: number }[]>([]);
  const jobs = useRef<Promise<void>[]>([]);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const stream = useRef<MediaStream | null>(null);
  const stopSay = useRef<() => void>(() => {});
  const started = useRef(0);
  const sitting = useRef<number | null>(null);   // the full mock this test completes

  const release = useCallback(() => {
    stopSay.current();
    try { if (recorder.current?.state === 'recording') { recorder.current.ondataavailable = null; recorder.current.onstop = null; recorder.current.stop(); } } catch { /* already stopped */ }
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null; recorder.current = null;
    window.speechSynthesis?.cancel();
    manner('idle');
  }, []);
  useEffect(() => release, [release]);
  useEffect(() => { if (phase !== 'inBooth') { release(); setStage('intro'); setTest(null); setI(0); setResult(null); setAttempt(null); setLogin(false); useRoom.setState({ speakReview: null }); } }, [phase, release]);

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
    setLine(step.lead ?? '');
    stopSay.current = say([step.lead ?? '', step.question], () => { setAsking(false); setLine(''); if (step.prep) setStage('prep'); else manner('listen'); });
    return () => stopSay.current();
  }, [stage, step]);

  // Part 2: a minute to prepare, then the long turn begins by itself.
  useEffect(() => {
    if (stage !== 'prep' || !step?.prep) return;
    setSeconds(step.prep);
    manner('listen');
    const id = setInterval(() => setSeconds((s) => {
      if (s <= 1) { clearInterval(id); startLongTurn(); return 0; }
      return s - 1;
    }), 1000);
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
    if (!token.get() || !signedIn) { setLogin(true); signInWithNzt(); return; }
    setStage('loading'); setMessage('');
    // Speaking of the full mock this learner has open, once it is the section left to do; otherwise a practice test on its own.
    const full = await api<FullMock>('/v1/fullmock');
    const open = full.ok && full.data.open?.next === 'speaking' ? full.data.open.id : null;
    sitting.current = open;
    const r = await api<Test>(open ? `/v1/fullmock/${open}/speaking` : '/v1/speaking/mock', { method: 'POST', body: {}, timeout: 120000 });
    if (!r.ok) {
      if (r.status === 402 || r.status === 403) { setMessage(r.message); return setStage('locked'); }
      setMessage(r.message); return setStage('error');
    }
    const t = r.data;
    // The examiner's own words around the questions, as in the real test.
    const name = NAMES[useRoom.getState().examiner] ?? 'Sarah', topic = t.part2.cue.split('\n')[0].replace(/^describe\s+/i, '').replace(/[.:]$/, '');
    const list: Step[] = [
      ...t.part1.questions.map((q, k): Step => ({ part: 'Part 1', question: q, max: 45,
        lead: k === 0 ? `${greeting()}. My name is ${name}, and I'm your examiner today. This is the Speaking test. In this first part, I'd like to ask you some questions about yourself.${t.part1.topic ? ` Let's talk about ${t.part1.topic}.` : ''}` : NOD[k % NOD.length] })),
      { part: 'Part 2', question: t.part2.cue, max: 120, prep: 60,
        lead: "Thank you. Now, in Part 2, I'm going to give you a topic, and I'd like you to talk about it for one to two minutes. Before you talk, you'll have one minute to think about what you're going to say. You can make some notes if you wish. Here is your topic." },
      ...(t.part2.followup ? [{ part: 'Part 2', question: t.part2.followup, max: 30, lead: 'Thank you.' } as Step] : []),
      ...t.part3.questions.map((q, k): Step => ({ part: 'Part 3', question: q, max: 75,
        lead: k === 0 ? `Thank you. We've been talking about ${topic.toLowerCase()}, and I'd now like to discuss with you some more general questions related to this.` : NOD[(k + 2) % NOD.length] })),
    ];
    answers.current = list.map((s) => ({ part: s.part, question: s.question, text: '', seconds: 0 }));
    jobs.current = [];
    setTest(t); setSteps(list); setI(0); setStage('ask');
  }

  /** End of the minute: the examiner asks the candidate to begin, then the long turn is recorded. */
  function startLongTurn() {
    const cue = 'All right. Remember, you have one to two minutes for this. I will tell you when the time is up. Can you start speaking now, please?';
    setLine(cue); setStage('go');
    stopSay.current = say([cue], () => { setLine(''); void record(); });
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
    manner('listen');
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
    if (at < steps.length - 1) { setI(at + 1); setStage('ask'); return; }
    setStage('closing');
    setLine('Thank you. That is the end of the Speaking test.');
    stopSay.current = say(['Thank you. That is the end of the Speaking test.'], () => { setLine(''); void mark(); });
  }

  async function mark() {
    setStage('marking');
    stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null;
    await Promise.all(jobs.current.splice(0));
    const r = await api<{ feedback: Feedback; attempt?: number }>('/v1/speaking/mock/feedback', { method: 'POST', body: { item: test!.item, answers: answers.current }, timeout: 180000 });
    if (!r.ok) {
      if (r.status === 402 || r.status === 403) { setMessage(r.message); return setStage('locked'); }
      setMessage(r.message); return setStage('error');
    }
    setResult(r.data.feedback); setAttempt(r.data.attempt ?? null); setStage('done');
    // The review goes up on the wall screen behind the examiner (SpeakingRoom).
    useRoom.setState({ speakReview: { band: r.data.feedback.band.overall, sections: r.data.feedback.sections, attempt: r.data.attempt ?? null } });
    if (sitting.current) {
      const full = await api<FullMock>('/v1/fullmock'), done = full.ok ? full.data.recent.find((x) => x.id === sitting.current) : undefined;
      if (done) useRoom.getState().finished(done);
    }
  }

  if (phase !== 'inBooth') return null;
  const live = stage === 'ask' || stage === 'prep' || stage === 'go' || stage === 'record';

  return (
    <div className="speak-ui">
      <button className="speak-hint" onClick={() => useRoom.getState().exitBooth()}>{!matchMedia('(pointer: coarse)').matches && <kbd>Esc</kbd>} Get up</button>
      <section className="speak-card" aria-live="polite">
        {stage === 'intro' && (
          <>
            <p className="eyebrow">IELTS Speaking · with the examiner</p>
            <h2>Ready when you are</h2>
            <p>The examiner asks the questions aloud. Answer out loud into your microphone: Part 1, then Part 2 with a minute to prepare, then Part 3. {signedIn ? 'You are signed in with your nzt48.uk account.' : 'One click signs you in with your nzt48.uk account.'}</p>
            {login && !signedIn
              ? <><p className="speak-sub">Signing in on nzt48.uk… the small window closes by itself.</p><button className="primary" onClick={signInWithNzt}><Icon name="you" /> Sign in with NZT48</button></>
              : <button className="primary" onClick={() => void begin()}><Icon name="check" /> {signedIn ? 'Begin the speaking test' : 'Sign in and begin'}</button>}
          </>
        )}
        {stage === 'loading' && <p className="speak-wait">The examiner is getting your paper ready…</p>}
        {live && step && (
          <>
            <div className="speak-top">
              <span className="speak-part">{step.part}</span>
              <span className="speak-count">Question {i + 1} of {steps.length}</span>
            </div>
            {line && <p className="speak-line"><b>{NAMES[useRoom.getState().examiner] ?? 'Examiner'}:</b> {line}</p>}
            <p className="speak-q">{step.question}</p>
            {stage === 'ask' && <p className="speak-sub">{asking ? 'The examiner is speaking…' : 'Your turn. Press Answer (or Enter) and speak.'}</p>}
            {stage === 'go' && <p className="speak-sub">Get ready: recording starts when the examiner finishes.</p>}
            {stage === 'prep' && <p className="speak-sub">Preparation time <b>{clock(seconds)}</b> — your answer begins automatically.</p>}
            {stage === 'record' && <p className="speak-sub"><i className="rec-dot" /> Recording <b>{clock(seconds)}</b> of {clock(step.max)}</p>}
            <div className="speak-actions">
              {stage !== 'record' && <button className="primary" onClick={() => void record()}><Icon name="check" /> {stage === 'prep' ? 'Start now' : 'Answer'}</button>}
              {stage === 'record' && <button className="primary stop" onClick={() => void finishAnswer()}><Icon name="arrow" /> {i === steps.length - 1 ? 'Finish' : 'Next question'}</button>}
              {stage === 'ask' && !asking && <button className="plain" onClick={() => { stopSay.current(); setAsking(true); stopSay.current = say([step.question], () => { setAsking(false); manner('listen'); }); }}>Hear it again</button>}
            </div>
          </>
        )}
        {stage === 'closing' && <p className="speak-wait"><b>{NAMES[useRoom.getState().examiner] ?? 'Examiner'}:</b> {line}</p>}
        {stage === 'marking' && <p className="speak-wait">Thank you. The examiner is writing up your result…</p>}
        {stage === 'done' && result && (
          <>
            <p className="eyebrow">Your result · on the screen</p>
            <h2>Estimated band {result.band.overall ?? '—'}</h2>
            <p>Your review is on the screen behind the examiner. Press Enter for the full review of this speaking test on nzt48.uk.</p>
            <div className="speak-actions">
              <button className="primary" onClick={() => openReview(attempt)}><Icon name="arrow" /> Full review on nzt48.uk</button>
              <button className="plain" onClick={exitBooth}>Leave the room</button>
            </div>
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
