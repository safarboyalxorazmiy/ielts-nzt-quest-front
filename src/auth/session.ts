/** Who is logged in. Accounts, passwords, codes and the Telegram button are the API's own, as on nzt48.uk. */
import { create } from 'zustand';
import { api, token, whenSignedOut } from '../api/client';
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
