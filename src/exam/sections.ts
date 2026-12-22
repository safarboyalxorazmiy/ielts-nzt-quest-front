/** Integrating the original NZT48 website with the game: the monitor at a station lists Listening, Reading and Writing of
 *  the learner's full mock. Picking one opens that section on nzt48.uk (its own exam screens, timers and saving). When the
 *  section ends, nzt48.uk sends the learner back here (only because they came from here: the stage address carries
 *  ?room=ORIGIN), the room takes them back to their station, and the monitor shows that section's band and what is left. */
import { useEffect } from 'react';
import { create } from 'zustand';
import { api, MAIN_URL } from '../api/client';
import type { FullMock, Sitting, Skill } from '../api/types';
import { useSession } from '../auth/session';
import { useRoom } from './store';

export const SECTIONS: Skill[] = ['listening', 'reading', 'writing'];
export const NAME: Record<Skill, string> = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking' };
const AWAY = 'nzt.quest.away';

/** A band as nzt48.uk writes it: 6.0, 6.5. */
export const bandText = (b: number) => b.toFixed(1);
/** A section is marked before nzt48.uk sends the learner back, so no band then means there will never be one, not that marking is
 *  still going on. For Writing: a task under 40 words is not marked, and without both tasks there is no band (nzt/wbank/mock.py). */
export function outcome(f: { skill: Skill; band: number | null }): { title: string; note: string | null; row: string | null } {
  if (f.band != null) return { title: `${NAME[f.skill]}: band ${bandText(f.band)}`, note: null, row: null };
  if (f.skill === 'writing') return { title: 'Writing: too short to mark', note: 'Write 40 words or more in each task to get a band.', row: 'Too short' };
  return { title: `${NAME[f.skill]}: no band`, note: `Take ${NAME[f.skill]} again to finish your mock.`, row: 'No band' };
}

interface Back { skill: Skill; sitting: number; seat: number | null }
interface Sections {
  sitting: Sitting | null;
  finished: { skill: Skill; band: number | null } | null;   // the section just taken on nzt48.uk
  pick: number;
  busy: boolean;
  back: Back | null;                                         // waiting to be taken back to the station
  load(back?: Back | null): Promise<void>;
  open(skill: Skill): Promise<void>;
  move(by: number): void;
}

/** Coming back from nzt48.uk: /?after=SKILL&sitting=ID. Read once, then wiped from the address. */
function arrival(): Back | null {
  if (typeof window === 'undefined') return null;
  const q = new URLSearchParams(location.search);
  const skill = q.get('after') as Skill | null, sitting = Number(q.get('sitting'));
  if (!skill || !(skill in NAME) || !Number.isInteger(sitting) || sitting <= 0) return null;
  q.delete('after'); q.delete('sitting');
  history.replaceState(history.state, '', location.pathname + (q.size ? `?${q}` : '') + location.hash);
  let seat: number | null = null;
  try {
    const away = JSON.parse(sessionStorage.getItem(AWAY) || 'null');
    if (away?.sitting === sitting && Number.isInteger(away.seat)) seat = away.seat;
    sessionStorage.removeItem(AWAY);
  } catch { /* private window */ }
  return { skill, sitting, seat };
}

const firstOpen = (s: Sitting | null) => Math.max(0, SECTIONS.findIndex((k) => s?.stages.find((x) => x.skill === k)?.band == null));

export const useSections = create<Sections>((set, get) => ({
  sitting: null,
  finished: null,
  pick: 0,
  busy: false,
  back: arrival(),

  async load(back: Back | null = null) {
    const r = await api<FullMock>('/v1/fullmock');
    if (!r.ok) return;
    const sitting = r.data.open;
    let finished = get().finished;
    if (back) {
      // The band of the section just taken: from the open sitting, or from the finished one if that section completed it.
      const stage = sitting?.id === back.sitting ? sitting.stages.find((x) => x.skill === back.skill) : undefined;
      const done = r.data.recent.find((x) => x.id === back.sitting);
      if (done) useRoom.getState().finished(done);   // that was the last of the four
      finished = { skill: back.skill, band: stage?.band ?? done?.bands[back.skill] ?? null };
    }
    set({ sitting, finished, pick: firstOpen(sitting) });
  },

  async open(skill) {
    const seat = useRoom.getState().seat;
    if (!seat || get().busy) return;
    set({ busy: true });
    // Starts the full mock, or carries on the one already open, at this station (the same call nzt48.uk's Start makes).
    const r = await api<Sitting>('/v1/fullmock', { method: 'POST', body: { scoped_sections: true, seat } });
    set({ busy: false });
    if (!r.ok) {
      if (r.status === 402) useRoom.setState({ payGate: seat });
      else useRoom.getState().say(r.message);
      return;
    }
    const stage = r.data.stages.find((x) => x.skill === skill);
    if (!stage) return useRoom.getState().say(`${NAME[skill]} isn’t part of this mock test.`);
    if (stage.band != null) return useRoom.getState().say(`${NAME[skill]} is already done: band ${bandText(stage.band)}.`);
    try { sessionStorage.setItem(AWAY, JSON.stringify({ sitting: r.data.id, seat, skill })); } catch { /* private window */ }
    const url = `${MAIN_URL}/app/tests?${new URLSearchParams({ sitting: String(r.data.id), stage: stage.path, room: location.origin })}`;
    useRoom.setState({ phase: 'inExam', examUrl: url });
    window.location.assign(url);
  },

  move(by) {
    set({ pick: (get().pick + by + SECTIONS.length) % SECTIONS.length });
  },
}));

/** Back from a section on nzt48.uk: once signed in and the room is read, sit down again at the same station. */
export function useGameReturn() {
  const signedIn = useSession((s) => s.state === 'in');
  const room = useRoom((s) => s.room);
  const phase = useRoom((s) => s.phase);
  const back = useSections((s) => s.back);
  useEffect(() => {
    if (!back || !signedIn || !room) return;
    useSections.setState({ back: null });
    void useSections.getState().load(back);
    // The station is still held while the test runs: the room walks back to it by itself (store.ts, read()).
    if (room.mine || phase !== 'walking') return;
    if (back.seat) void useRoom.getState().choose(back.seat);
  }, [back, signedIn, room, phase]);
}
