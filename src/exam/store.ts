/** The room's business state: which stations are free, which is mine, and the way from picking one to sitting the test.
 *  The server is the authority on all of it; this store only asks and remembers the answer. Nothing here draws. */
import { create } from 'zustand';
import { api, MAIN_URL, token, type ApiResult } from '../api/client';
import { DOORS, SPEAK_STAND } from '../three/layout';
import { pose } from '../three/pose';
import { sfx } from '../three/sound';
import type { Finished, FullMock, Reservation, Room, Sitting } from '../api/types';

/** walking → (reserving) → approaching → seated → starting → inExam → (result) → walking */
export type Phase = 'walking' | 'reserving' | 'approaching' | 'seated' | 'leaving' | 'starting' | 'inExam' | 'inBooth';

/** door0: exam room → hall; door1: hall → speaking room; cooler: the water cooler at the hall's end; stall and basin:
 *  a free cubicle or a washbasin in a restroom (which one is in the toilet store's `aim`). */
export type Spot = 'door0' | 'door1' | 'chair' | 'cooler' | 'stall' | 'basin' | 'certificate' | 'snacks' | 'coffee' | 'snow' | 'snowman' | 'cat' | 'fireworks' | 'ashtray' | 'kiosk' | 'service' | 'boat' | 'order' | 'lift' | 'bus' | 'car' | null;

/** What the speaking room's wall screen shows once the test is marked (/v1/speaking/mock/feedback). */
export interface SpeakReview { band: number | null; sections: { label: string; text: string; items: string[] }[]; attempt: number | null }

export type Result = Finished;

interface State {
  room: Room | null;
  phase: Phase;
  seat: number | null;          // the station being approached or sat at
  hovered: number | null;
  spot: Spot;
  examiner: number;
  examinerManner: 'idle' | 'talk' | 'listen';   // set by the speaking test: drives the examiner's head             // which avatar sits at the examiner's desk: a new one each time the speaking room is entered   // what else the crosshair is on: a closed door, or the chair at the examiner's desk
  notice: string | null;        // a short line that fades
  error: string | null;         // why the room can't be read
  payGate: number | null;       // the station wanted when the payment gate came up
  loginGate: number | null;     // the station wanted when a guest was asked to sign in
  examUrl: string | null;
  result: Result | null;
  speakReview: SpeakReview | null;   // the speaking test's review, shown on the speaking room's wall screen
  refresh(): Promise<void>;
  choose(seat: number): Promise<void>;
  arrived(): void;              // the camera has reached the chair
  claim(seat: number): Promise<void>;   // a guest signed in while sitting: reserve the station they are already at
  stand(): Promise<void>;
  left(): void;                 // the camera is back in the aisle
  start(): Promise<void>;
  heartbeat(): Promise<void>;
  say(text: string | null): void;
  closePayGate(): void;
  closeLoginGate(): void;
  finished(mock: Finished): void;   // a full mock is complete: show its result, once
  closeResult(): void;
  openDoor(i: number): void;
  newExaminer(): void;
  enterBooth(): void;
  exitBooth(): void;
  reset(): void;
}

export const stageUrl = (s: Sitting): string | null => {
  const stage = s.stages.find((x) => x.skill === s.next);
  // The address nzt48.uk's own Start button goes to (assets/js/app/lib.js, sitting.path).
  return stage ? `${MAIN_URL}/app/tests?${new URLSearchParams({ sitting: String(s.id), stage: stage.path })}` : null;
};

const label = (n: number) => String(n).padStart(2, '0');
const WHY: Record<string, string> = {
  seat_taken: 'Someone has just taken that station. Choose another.',
  seat_unavailable: 'That station is out of use.',
};

/** Fixed fake occupants so the room never looks empty: station -> avatar face (0-3 women, 4-7 men). */
const FAKE_TAKEN: Record<number, number> = { 2: 5, 4: 2, 7: 6, 9: 0, 11: 4, 14: 3 };
/** Mark the fake-taken stations as occupied, but only where they are otherwise free. */
const withFakeTaken = (room: Room): Room => ({
  ...room,
  seats: room.seats.map((s) =>
    s.state === 'available' && s.seat in FAKE_TAKEN ? { seat: s.seat, state: 'occupied' as const, avatar: FAKE_TAKEN[s.seat] } : s),
});

/** What a visitor without an account sees: every station free apart from the fake occupants. The real room needs a login. */
const guestRoom = (): Room => withFakeTaken({
  seats: Array.from({ length: 15 }, (_, i) => ({ seat: i + 1, state: 'available' as const })),
  mine: null, sitting: null, locked: false, ready: true, heartbeat: 30,
});

/** Avatars 0–3 are women, 4–7 men; 1 and 6 are the invigilators, so the examiner is never their twin. */
const EXAMINERS = [0, 2, 3, 4, 5, 7];
const drawExaminer = (not?: number) => { const pool = EXAMINERS.filter((a) => a !== not); return pool[Math.floor(Math.random() * pool.length)]; };

const empty = { room: null, phase: 'walking' as Phase, seat: null, hovered: null, spot: null as Spot, examiner: drawExaminer(), examinerManner: 'idle' as const, notice: null, error: null, payGate: null, loginGate: null, examUrl: null, result: null, speakReview: null as SpeakReview | null };

export const useRoom = create<State>((set, get) => {
  let reading: Promise<void> | null = null;
  let noticeTimer: ReturnType<typeof setTimeout> | undefined;
  let examSitting: number | null = null;
  let shown = 0;                 // the last full mock whose result was put up
  let epoch = 0;                 // bumped by every change made here, so an older reading of the room is thrown away
  const changed = () => { epoch++; reading = null; };

  const failed = (r: Extract<ApiResult<unknown>, { ok: false }>) => get().say(WHY[r.error] ?? r.message);

  /** The test that was running has closed: finished, or stopped from the main site. */
  async function ended(sitting: number) {
    examSitting = null;
    const r = await api<FullMock>('/v1/fullmock');
    const done = r.ok ? r.data.recent.find((x) => x.id === sitting) : undefined;
    const sat = ['seated', 'starting', 'inExam'].includes(get().phase);
    if (done) get().finished(done);
    set({ examUrl: null, phase: sat ? 'leaving' : get().phase });
    if (!done) get().say('That mock test was closed. Choose a station when you are ready.');
  }

  async function read() {
    if (!token.get()) return void set({ room: guestRoom(), error: null });
    const at = epoch;
    const r = await api<Room>('/v1/room');
    if (at !== epoch) return;
    if (!r.ok) return void set({ error: get().room ? null : r.message });
    const before = examSitting, first = !get().room;
    set({ room: withFakeTaken(r.data), error: null });
    if (before && r.data.sitting !== before) await ended(before);
    else if (first && r.data.mine && get().phase === 'walking') {
      // A refresh, or another device: go back to the station already held.
      set({ seat: r.data.mine.seat, phase: 'approaching' });
    } else if (!before && !r.data.mine && get().phase === 'seated') {
      set({ phase: 'leaving' });
      get().say('Your station was released. Choose a station to carry on.');
    }
  }

  return {
    ...empty,

    refresh() {
      reading ??= read().finally(() => { reading = null; });
      return reading;
    },

    async choose(seat) {
      const { room, phase } = get();
      if (!room || phase !== 'walking') return;
      const at = room.seats[seat - 1];
      if (at.state === 'occupied' || at.state === 'reserved') return get().say(`Station ${label(seat)} is taken.`);
      if (at.state === 'unavailable') return get().say(`Station ${label(seat)} is out of use.`);
      if (room.mine?.state === 'occupied' && room.mine.seat !== seat) return get().say(`Your test is running at station ${label(room.mine.seat)}.`);
      if (room.locked && token.get()) return void set({ payGate: seat });
      if (!token.get()) {
        // Guests can walk up and sit; the sign-in form is shown on the monitor.
        set({ phase: 'approaching', seat, loginGate: seat, notice: null });
        return;
      }
      set({ phase: 'reserving', seat, notice: null });
      changed();
      const r = await api<{ mine: Reservation }>('/v1/room/reserve', { method: 'POST', body: { seat } });
      changed();
      if (r.ok) {
        set({ phase: 'approaching', room: { ...room, mine: r.data.mine, seats: room.seats.map((s) => (s.seat === seat ? { seat, state: 'mine' } : s.state === 'mine' ? { seat: s.seat, state: 'available' } : s)) } });
        sfx.confirm();
        return;
      }
      sfx.error();
      set({ phase: 'walking', seat: null });
      if (r.status === 402) set({ payGate: seat });
      else failed(r);
      await get().refresh();
    },

    arrived() {
      if (get().phase !== 'approaching') return;
      sfx.chairPull();
      const room = get().room;
      // A guest has no reservation yet: they sit down, and the monitor asks them to sign in.
      if (!room?.mine && get().loginGate === null) return void set({ phase: 'leaving' });
      set({ phase: 'seated', examUrl: null });
      if (room?.mine?.state === 'occupied') examSitting = room.sitting;
    },

    async stand() {
      const { phase, seat } = get();
      if (phase !== 'seated' && phase !== 'inExam') return;
      set({ phase: 'leaving', loginGate: null });
      sfx.chairPush();
      // A station with a test running stays the learner's: standing up to look round is not giving it up.
      if (seat && token.get() && get().room?.mine?.state !== 'occupied') await api('/v1/room/release', { method: 'POST', body: { seat } });
      changed();
      await get().refresh();
    },

    async claim(seat) {
      const room = get().room;
      if (!room || get().phase !== 'seated') return;
      changed();
      const r = await api<{ mine: Reservation }>('/v1/room/reserve', { method: 'POST', body: { seat } });
      changed();
      if (r.ok) {
        const now = get().room ?? room;
        set({ room: { ...now, mine: r.data.mine, seats: now.seats.map((s) => (s.seat === seat ? { seat, state: 'mine' } : s.state === 'mine' ? { seat: s.seat, state: 'available' } : s)) } });
        sfx.confirm();
        return;
      }
      sfx.error();
      set({ phase: 'leaving', loginGate: null });
      if (r.status === 402) set({ payGate: seat });
      else failed(r);
      await get().refresh();
    },

    left() {
      if (get().phase === 'leaving') set({ phase: 'walking', seat: null });
    },

    async start() {
      const { phase, seat } = get();
      if (phase !== 'seated' || !seat) return;
      // The exam opens in its own tab. The browser only allows that straight from the click, so open it now and fill it in after.
      const tab = window.open('', '_blank');
      set({ phase: 'starting' });
      const r = await api<Sitting>('/v1/fullmock', { method: 'POST', body: { scoped_sections: true, seat } });
      if (!r.ok) {
        tab?.close();
        if (r.error === 'seat_lost') set({ phase: 'leaving' });
        else set({ phase: 'seated' });
        if (r.status === 402) set({ payGate: seat });
        else failed(r);
        return void get().refresh();
      }
      const url = stageUrl(r.data);
      if (tab && url) { tab.opener = null; tab.location.replace(url); }
      else tab?.close();
      examSitting = r.data.id;
      changed();
      set({ phase: 'inExam', examUrl: url });
      await get().refresh();
    },

    async heartbeat() {
      const mine = get().room?.mine;
      if (!mine && !examSitting) return;
      const r = await api<{ mine: Reservation | null; reason?: string }>('/v1/room/heartbeat', { method: 'POST', body: {} });
      if (!r.ok) return;                       // offline: the server keeps the seat for a while, and the next beat tries again
      if (!r.data.mine) {
        await get().refresh();                 // a finished test is picked up there
        if (r.data.reason === 'expired' && ['seated', 'inExam'].includes(get().phase)) {
          set({ phase: 'leaving', examUrl: null });
          get().say('Your station was released after a long break. Choose a station to carry on.');
        }
      }
    },

    say(text) {
      clearTimeout(noticeTimer);
      if (text) sfx.notify();
      set({ notice: text });
      if (text) noticeTimer = setTimeout(() => set({ notice: null }), 4500);
    },
    newExaminer() { set({ examiner: drawExaminer(get().examiner) }); },
    openDoor(i) { const d = DOORS[i]; if (d && !d.open) { d.open = true; sfx.doorOpen(); } },
    enterBooth() { if (get().phase !== 'walking') return; sfx.chairPull(); set({ phase: 'inBooth', spot: null, hovered: null }); },
    exitBooth() {
      if (get().phase !== 'inBooth') return;
      sfx.chairPush();
      Object.assign(pose, { x: SPEAK_STAND.x, z: SPEAK_STAND.z, yaw: SPEAK_STAND.yaw, pitch: -0.05, speed: 0 });
      set({ phase: 'walking', seat: null });
    },
    closePayGate() { set({ payGate: null }); },
    closeLoginGate() { set({ loginGate: null }); },
    finished(mock) { if (mock.id !== shown) { shown = mock.id; set({ result: mock }); } },
    closeResult() { set({ result: null }); },
    reset() { examSitting = null; changed(); set(empty); },
  };
});
