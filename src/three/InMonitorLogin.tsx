/** A compact sign-in form rendered on the station's monitor. Reuses the same NZT48 auth. */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '../api/client';
import { useSession } from '../auth/session';
import type { User } from '../api/types';
import { useRoom } from '../exam/store';
import { sfx } from './sound';

type Mode = 'password' | 'code';
type Signed = { token: string; user: User };

export function InMonitorLogin() {
  const seat = useRoom((s) => s.seat);
  const signIn = useSession((s) => s.signIn);
  const stand = useRoom((s) => s.stand);
  const [mode, setMode] = useState<Mode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const trap = useRef<HTMLInputElement>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(''); sfx.click();
    if (mode === 'password') {
      const r = await api<Signed>('/v1/auth/login', { method: 'POST', body: { email, password } });
      if (r.ok) { await signIn(r.data); sfx.confirm(); } else { sfx.error(); setError(r.message); }
    } else if (!sent) {
      const r = await api('/v1/auth/code/send', { method: 'POST', body: { email, lang: 'en', website: trap.current?.value ?? '' } });
      if (r.ok) { setSent(true); sfx.notify(); } else { sfx.error(); setError(r.message); }
    } else {
      const r = await api<Signed>('/v1/auth/code/verify', { method: 'POST', body: { email, code, name, lang: 'en' } });
      if (r.ok) { await signIn(r.data); sfx.confirm(); } else { sfx.error(); setError(r.message); }
    }
    setBusy(false);
  }

  useEffect(() => { /* clear sent when switching modes */ setSent(false); setError(''); }, [mode]);

  return (
    <div className="screen-login">
      <p className="eyebrow">Station {String(seat ?? 0).padStart(2, '0')} · Sign in</p>
      <h2>Welcome to NZT48</h2>
      <div className="tabs">
        <button type="button" className={mode === 'password' ? 'on' : ''} onClick={() => { sfx.click(); setMode('password'); }}>Password</button>
        <button type="button" className={mode === 'code'     ? 'on' : ''} onClick={() => { sfx.click(); setMode('code'); }}>Email code</button>
      </div>
      <form onSubmit={submit}>
        <input type="email" required placeholder="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        {mode === 'password' && (
          <input type="password" required placeholder="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        )}
        {mode === 'code' && sent && (
          <>
            <input inputMode="numeric" required placeholder="Code from email" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} />
            <input placeholder="Your name (new accounts)" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </>
        )}
        <input ref={trap} className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
        <button className="primary" disabled={busy}>{mode === 'password' ? (busy ? 'Signing in…' : 'Sign in') : sent ? 'Verify code' : 'Email me a code'}</button>
      </form>
      {error && <p className="err">{error}</p>}
      <button className="ghost" onClick={() => { sfx.click(); void stand(); }}>Stand up</button>
    </div>
  );
}
