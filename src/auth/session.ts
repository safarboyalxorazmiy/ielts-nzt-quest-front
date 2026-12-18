/** Who is logged in. Accounts, passwords, codes and the Telegram button are the API's own, as on nzt48.uk. */
import { create } from 'zustand';
import { api, MAIN_URL, token, TOKEN_KEY, whenSignedOut } from '../api/client';
import type { Me, User } from '../api/types';

interface Session {
  state: 'checking' | 'out' | 'in' | 'offline';
  user: User | null;
  plan: Me['plan'] | null;
  load(): Promise<void>;
  signIn(session: { token: string; user: User }): Promise<void>;
  signOut(): void;
}

export const useSession = create<Session>((set, get) => ({
  state: 'checking',
  user: null,
  plan: null,
  async load() {
    if (!token.get()) return set({ state: 'out' });
    const r = await api<Me>('/v1/me');
    if (r.ok) set({ state: 'in', user: r.data.user, plan: r.data.plan });
    else set({ state: r.status === 401 || r.status === 403 ? 'out' : 'offline' });
  },
  async signIn(session) {
    token.set(session.token);
    set({ state: 'checking' });
    await get().load();
  },
  signOut() {
    token.set(null);
    set({ state: 'out', user: null, plan: null });
  },
}));

whenSignedOut(() => useSession.getState().signOut());

/** The one-click sign-in window: nzt48.uk/app/quest (signed in there, or after its own login) sends the visitor back here
 *  with the session in the address's fragment. It is stored, wiped from the address, and the sign-in window closes.
 *  `signInWindow` is true in that small window: it shows a short "signed in" note instead of loading the whole room. */
export const SIGN_IN_WINDOW = 'nzt-sign-in';
export let signInWindow = false;
if (typeof window !== 'undefined') {
  const handed = /[#&]nzt-session=([^&]+)/.exec(location.hash);
  if (handed) {
    token.set(decodeURIComponent(handed[1]));
    history.replaceState(history.state, '', location.pathname + location.search);
    // The sign-in window closes itself (Chrome may forget its name across sites, but not who opened it). Without an opener
    // (a blocked pop-up sent this tab there and back) this is the room itself, and it simply carries on signed in.
    if (window.name === SIGN_IN_WINDOW || window.opener) {
      signInWindow = true;
      try { window.opener?.postMessage({ nzt: 'signed-in' }, location.origin); } catch { /* opener gone */ }
      setTimeout(() => window.close(), 150);
    }
  }
  const pickUp = () => { if (token.get() && useSession.getState().state !== 'in') void useSession.getState().load(); };
  // Signed in in another tab or the sign-in window: this one picks the session up too.
  addEventListener('storage', (e) => { if (e.key === TOKEN_KEY && e.newValue) pickUp(); });
  // The sign-in window says so directly too, and coming back to this tab checks again (a storage event can be missed).
  addEventListener('message', (e) => { if (e.origin === location.origin && e.data?.nzt === 'signed-in') pickUp(); });
  addEventListener('focus', pickUp);
}

/** One click: a small nzt48.uk window signs in (at once when the visitor already is signed in there) and hands the session back. */
export function signInWithNzt() {
  const url = `${MAIN_URL}/app/quest?back=${encodeURIComponent(location.origin)}`;
  const w = window.open(url, SIGN_IN_WINDOW, 'width=480,height=720');
  if (!w) location.href = url;   // a blocked pop-up: go there in this tab and come back signed in
}
