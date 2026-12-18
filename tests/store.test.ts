import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Room, Seat } from '../src/api/types';
import { stageUrl, useRoom } from '../src/exam/store';

const seats = (over: Record<number, Seat['state']> = {}): Seat[] =>
  Array.from({ length: 15 }, (_, i) => ({ seat: i + 1, state: over[i + 1] ?? 'available' }));
const room = (over: Partial<Room> = {}): Room => ({ seats: seats(), mine: null, sitting: null, locked: false, ready: true, heartbeat: 30, ...over });
const mine = (seat: number, state: 'held' | 'occupied' = 'held') => ({ seat, state, sitting: state === 'occupied' ? 7 : null, avatar: 1, expires_in: 100 });

let calls: { path: string; method: string; body: unknown }[];
let replies: Record<string, { status?: number; body: unknown }[]>;

function serve() {
  vi.stubGlobal('fetch', async (url: string, init: { method?: string; body?: string } = {}) => {
    const path = new URL(url).pathname;
    const method = init.method ?? 'GET';
    calls.push({ path, method, body: init.body ? JSON.parse(init.body) : undefined });
    const queue = replies[`${method} ${path}`];
    const next = queue && (queue.length > 1 ? queue.shift()! : queue[0]);
    const { status = 200, body } = next ?? { body: {} };
    return { ok: status < 400, status, json: async () => body };
  });
}
const sent = (method: string, path: string) => calls.filter((c) => c.method === method && c.path === path);

beforeEach(() => {
  calls = [];
  replies = {};
  serve();
  vi.stubGlobal('localStorage', { getItem: () => 'test-token', setItem() {}, removeItem() {} });
  vi.stubGlobal('window', { open: vi.fn(() => ({ location: { replace: vi.fn() }, close: vi.fn() })) });
  useRoom.getState().reset();
});
afterEach(() => vi.unstubAllGlobals());

describe('guests', () => {
  it('see a free room and are asked to sign in only when they pick a station', async () => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem() {}, removeItem() {} });
    await useRoom.getState().refresh();
    expect(calls).toHaveLength(0);
    await useRoom.getState().choose(3);
    expect(useRoom.getState().loginGate).toBe(3);
    expect(sent('POST', '/v1/room/reserve')).toHaveLength(0);
  });
});

describe('choosing a station', () => {
  it('reserves a free station on the server and heads for it', async () => {
    replies['GET /v1/room'] = [{ body: room() }];
    replies['POST /v1/room/reserve'] = [{ body: { mine: mine(6) } }];
    await useRoom.getState().refresh();
    await useRoom.getState().choose(6);
    expect(sent('POST', '/v1/room/reserve')[0].body).toEqual({ seat: 6 });
    expect(useRoom.getState().phase).toBe('approaching');
    expect(useRoom.getState().room?.seats[5].state).toBe('mine');
  });

  it('never asks the server for a station it is shown as taken, reserved or closed', async () => {
    replies['GET /v1/room'] = [{ body: room({ seats: seats({ 2: 'occupied', 3: 'reserved', 5: 'unavailable' }) }) }];
    await useRoom.getState().refresh();
    for (const n of [2, 3, 5]) await useRoom.getState().choose(n);
    expect(sent('POST', '/v1/room/reserve')).toHaveLength(0);
    expect(useRoom.getState().phase).toBe('walking');
  });

  it('shows the payment gate, without asking, when the room says Premium is needed', async () => {
    replies['GET /v1/room'] = [{ body: room({ locked: true }) }];
    await useRoom.getState().refresh();
    await useRoom.getState().choose(6);
    expect(useRoom.getState().payGate).toBe(6);
    expect(sent('POST', '/v1/room/reserve')).toHaveLength(0);
  });

  it('shows the gate when the server answers 402 anyway', async () => {
    replies['GET /v1/room'] = [{ body: room() }];
    replies['POST /v1/room/reserve'] = [{ status: 402, body: { error: 'premium', area: 'mock', message: 'Premium' } }];
    await useRoom.getState().refresh();
    await useRoom.getState().choose(6);
    expect(useRoom.getState().payGate).toBe(6);
    expect(useRoom.getState().phase).toBe('walking');
  });

  it('says so and goes back to walking when someone else got there first', async () => {
    replies['GET /v1/room'] = [{ body: room() }, { body: room({ seats: seats({ 6: 'reserved' }) }) }];
    replies['POST /v1/room/reserve'] = [{ status: 409, body: { error: 'seat_taken', message: 'taken' } }];
    await useRoom.getState().refresh();
    await useRoom.getState().choose(6);
    const s = useRoom.getState();
    expect(s.phase).toBe('walking');
    expect(s.notice).toMatch(/just taken/);
    expect(s.room?.seats[5].state).toBe('reserved');
  });
});

describe('at the desk', () => {
  async function seated(held: ReturnType<typeof mine> = mine(4)) {
    replies['GET /v1/room'] = [{ body: room({ mine: held, sitting: held.sitting, seats: seats({ [held.seat]: 'mine' }) }) }];
    replies['POST /v1/room/reserve'] = [{ body: { mine: held } }];
    await useRoom.getState().refresh();
    useRoom.setState({ phase: 'approaching', seat: held.seat });
    useRoom.getState().arrived();
  }

  it('standing up gives back a station that only held, and keeps one with a test running', async () => {
    await seated();
    await useRoom.getState().stand();
    expect(sent('POST', '/v1/room/release')[0].body).toEqual({ seat: 4 });
    expect(useRoom.getState().phase).toBe('leaving');

    calls = [];
    useRoom.getState().reset();
    await seated(mine(9, 'occupied'));
    await useRoom.getState().stand();
    expect(sent('POST', '/v1/room/release')).toHaveLength(0);
  });

  it('starts the mock through the ordinary full-mock call, naming the station, and opens the exam on nzt48.uk', async () => {
    await seated();
    const sitting = { id: 7, status: 'open', next: 'listening', stages: [{ skill: 'listening', path: 'exam/12', band: null, minutes: 40 }] };
    replies['POST /v1/fullmock'] = [{ body: sitting }];
    replies['GET /v1/room'] = [{ body: room({ mine: mine(4, 'occupied'), sitting: 7, seats: seats({ 4: 'mine' }) }) }];
    await useRoom.getState().start();
    expect(sent('POST', '/v1/fullmock')[0].body).toEqual({ scoped_sections: true, seat: 4 });
    expect(useRoom.getState().phase).toBe('inExam');
    expect(useRoom.getState().examUrl).toBe(stageUrl(sitting as never));
    expect(useRoom.getState().examUrl).toMatch(/\/app\/tests\?sitting=7&stage=exam%2F12$/);
  });

  it('stays seated and says why when the server refuses to start', async () => {
    await seated();
    replies['POST /v1/fullmock'] = [{ status: 409, body: { error: 'in_exam', message: 'Finish the test you have open.' } }];
    await useRoom.getState().start();
    expect(useRoom.getState().phase).toBe('seated');
    expect(useRoom.getState().notice).toMatch(/Finish the test/);
  });

  it('closes the tab it opened if the server refuses', async () => {
    await seated();
    const tab = { location: { replace: vi.fn() }, close: vi.fn() };
    (window.open as ReturnType<typeof vi.fn>).mockReturnValue(tab);
    replies['POST /v1/fullmock'] = [{ status: 402, body: { error: 'premium', message: 'Premium' } }];
    await useRoom.getState().start();
    expect(tab.close).toHaveBeenCalled();
    expect(tab.location.replace).not.toHaveBeenCalled();
    expect(useRoom.getState().payGate).toBe(4);
  });
});

describe('while the test runs', () => {
  it('shows the result and frees the camera when the server reports the sitting finished', async () => {
    replies['GET /v1/room'] = [{ body: room({ mine: mine(9, 'occupied'), sitting: 7, seats: seats({ 9: 'mine' }) }) }, { body: room() }];
    replies['GET /v1/fullmock'] = [{ body: { open: null, recent: [{ id: 7, overall: 6.5, bands: { listening: 7 }, at: 'now' }] } }];
    await useRoom.getState().refresh();                        // a refresh puts us back at the station
    expect(useRoom.getState().phase).toBe('approaching');
    useRoom.getState().arrived();
    await useRoom.getState().refresh();
    expect(useRoom.getState().result).toEqual({ overall: 6.5, bands: { listening: 7 } });
    expect(useRoom.getState().phase).toBe('leaving');
  });

  it('leaves when the heartbeat says the hold ran out', async () => {
    replies['GET /v1/room'] = [{ body: room({ mine: mine(4), seats: seats({ 4: 'mine' }) }) }, { body: room() }];
    replies['POST /v1/room/heartbeat'] = [{ body: { mine: null, reason: 'expired', heartbeat: 30 } }];
    await useRoom.getState().refresh();
    useRoom.getState().arrived();
    await useRoom.getState().heartbeat();
    expect(useRoom.getState().phase).toBe('leaving');
    expect(useRoom.getState().notice).toMatch(/released/);
  });

  it('sends nothing when there is no station to keep alive', async () => {
    replies['GET /v1/room'] = [{ body: room() }];
    await useRoom.getState().refresh();
    await useRoom.getState().heartbeat();
    expect(sent('POST', '/v1/room/heartbeat')).toHaveLength(0);
  });
});

describe('the time of day in the window', async () => {
  const { dayProgress, DAY_MS, sky } = await import('../src/three/day');
  const stage = (band: number | null) => ({ skill: 'reading', band }) as never;
  it('starts in the morning, moves with sections done or time spent, and never goes back', () => {
    expect(dayProgress(0, null, false)).toBe(0);
    expect(dayProgress(0, { stages: [stage(6.5), stage(null), stage(null), stage(null)] } as never, false)).toBeCloseTo(0.25);
    expect(dayProgress(DAY_MS / 2, null, false)).toBeCloseTo(0.5);
    expect(dayProgress(0, null, true)).toBe(1);
    expect(dayProgress(0, null, false, 0.6)).toBe(0.6);
    expect(dayProgress(DAY_MS * 5, null, false)).toBe(1);
  });
  it('is evening at the end: lamps on, sun down in the west', () => {
    expect(sky(0).lamps).toBe(0);
    expect(sky(1).lamps).toBeGreaterThan(5);
    expect(sky(1).az).toBeGreaterThan(sky(0).az);
  });
});
