/** Sign in to the same NZT48 account as nzt48.uk: email and password, an emailed code (new or old account), or Telegram. */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, MAIN_URL } from '../api/client';
import type { User } from '../api/types';
import { useSession } from './session';

type Mode = 'password' | 'code' | 'telegram';
type Signed = { token: string; user: User };

export function LoginScreen({ onClose }: { onClose?(): void }) {
  const signIn = useSession((s) => s.signIn);
  const [mode, setMode] = useState<Mode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [link, setLink] = useState<{ code: string; url: string } | null>(null);
  const trap = useRef<HTMLInputElement>(null);

  const choose = (m: Mode) => {
    setMode(m);
    setError('');
    setSent(false);
    setLink(null);
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    if (mode === 'password') {
      const r = await api<Signed>('/v1/auth/login', { method: 'POST', body: { email, password } });
      if (r.ok) await signIn(r.data);
      else setError(r.message);
    } else if (!sent) {
      const r = await api('/v1/auth/code/send', { method: 'POST', body: { email, lang: 'en', website: trap.current?.value ?? '' } });
      if (r.ok) setSent(true);
      else setError(r.message);
    } else {
      const r = await api<Signed>('/v1/auth/code/verify', { method: 'POST', body: { email, code, name, lang: 'en' } });
      if (r.ok) await signIn(r.data);
      else setError(r.message);
    }
    setBusy(false);
  }

  async function telegram() {
    setBusy(true);
    setError('');
    const tab = window.open('', '_blank');
    const r = await api<{ code: string; url: string }>('/v1/auth/tg-link/start', { method: 'POST', body: { lang: 'en' } });
    setBusy(false);
    if (!r.ok) {
      tab?.close();
      return setError(r.message);
    }
    if (tab) {
      tab.opener = null;
      tab.location.replace(r.data.url);
    }
    setLink(r.data);
  }

  useEffect(() => {
    if (!link) return;
    const timer = setInterval(async () => {
      const r = await api<{ status: string } & Partial<Signed>>(`/v1/auth/tg-link/poll?code=${encodeURIComponent(link.code)}`);
      if (!r.ok) return;
      if (r.data.status === 'ok') {
        clearInterval(timer);
        await signIn(r.data as Signed);
      } else if (r.data.status !== 'pending') {
        clearInterval(timer);
        setLink(null);
        setError('That Telegram link ran out or was cancelled. Try again.');
      }
    }, 2500);
    return () => clearInterval(timer);
  }, [link, signIn]);

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Sign in">
      <section className="card login">
        <p className="eyebrow">NZT48 · IELTS</p>
        <h1>Examination room</h1>
        <p className="quiet">Sign in to take this station and sit your mock test. Use your NZT48 account.</p>
        <div className="tabs" role="tablist">
          {(['password', 'code', 'telegram'] as Mode[]).map((m) => (
            <button key={m} role="tab" aria-selected={mode === m} onClick={() => choose(m)}>
              {m === 'password' ? 'Password' : m === 'code' ? 'Email code' : 'Telegram'}
            </button>
          ))}
        </div>
        {mode === 'telegram' ? (
          link ? (
            <p>
              Press Start in the NZT48 bot, then come back here. <a href={link.url} target="_blank" rel="noreferrer">Open Telegram</a>
              <span className="quiet block">Waiting for you…</span>
            </p>
          ) : (
            <button className="primary" disabled={busy} onClick={telegram}>Continue with Telegram</button>
          )
        ) : (
          <form onSubmit={submit}>
            <label>Email<input type="email" required autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setSent(false); }} /></label>
            {mode === 'password' && (
              <label>Password<input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            )}
            {mode === 'code' && sent && (
              <>
                <label>Code from the email<input inputMode="numeric" required autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} /></label>
                <label>Your name <span className="quiet">(new accounts)</span><input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>
              </>
            )}
            <input ref={trap} className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
            <button className="primary" disabled={busy}>{mode === 'password' ? 'Sign in' : sent ? 'Sign in with code' : 'Email me a code'}</button>
          </form>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <p className="quiet small">
          New here? Use the email code, or <a href={`${MAIN_URL}/app`} target="_blank" rel="noreferrer">create an account on nzt48.uk</a>.
        </p>
        {onClose && <button className="plain" onClick={onClose}>Not now</button>}
      </section>
    </div>
  );
}
