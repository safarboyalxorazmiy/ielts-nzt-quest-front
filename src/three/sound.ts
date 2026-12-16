/** The exam room's audio. Real recorded sounds (Kenney, CC0) with a tiny synthesised fallback so the
 *  room is never silent if a file is slow to load. One AudioContext, shared buffers, mute + volume
 *  persisted to localStorage, autoplay rules respected (the context unlocks on the first click or key).
 */
const KEY = 'nzt.quest.audio';
type Setting = { muted: boolean; volume: number };
const defaults: Setting = { muted: false, volume: 0.6 };
const load = (): Setting => {
  try { return { ...defaults, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Setting>) }; }
  catch { return { ...defaults }; }
};
let setting: Setting = load();
const listeners = new Set<(s: Setting) => void>();
export function getSound(): Setting { return setting; }
export function setSound(next: Partial<Setting>): void {
  setting = { ...setting, ...next };
  try { localStorage.setItem(KEY, JSON.stringify(setting)); } catch { /* ignore */ }
  if (master) master.gain.value = setting.muted ? 0 : setting.volume;
  listeners.forEach((fn) => fn(setting));
}
export function onSound(fn: (s: Setting) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const buffers = new Map<string, AudioBuffer>();
const inflight = new Map<string, Promise<AudioBuffer | null>>();
const lastPlayed = new Map<string, number>();

function ac(): AudioContext | null {
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  } catch { return null; }
  if (ctx.state === 'suspended') void ctx.resume();
  if (!master) {
    master = ctx.createGain();
    master.gain.value = setting.muted ? 0 : setting.volume;
    master.connect(ctx.destination);
  }
  return ctx;
}

/** Unlock the context on the first user gesture (browsers require it). */
if (typeof window !== 'undefined') {
  const unlock = () => { ac(); };
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });
}

const AT = (import.meta.env.BASE_URL + 'assets/exam-center/audio/');

async function fetchBuffer(name: string): Promise<AudioBuffer | null> {
  const c = ac(); if (!c) return null;
  const have = buffers.get(name);
  if (have) return have;
  let pending = inflight.get(name);
  if (!pending) {
    pending = (async () => {
      try {
        const r = await fetch(AT + name);
        if (!r.ok) return null;
        const data = await r.arrayBuffer();
        const buf = await c.decodeAudioData(data);
        buffers.set(name, buf);
        return buf;
      } catch { return null; }
      finally { inflight.delete(name); }
    })();
    inflight.set(name, pending);
  }
  return pending;
}

/** Small synth fallback: a soft click, used only when a file is not loaded yet. */
function fallbackBlip(freq = 520): void {
  const c = ac(); if (!c || !master) return;
  const t = c.currentTime;
  const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.14, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.13);
}

/** Play a clip. `throttleMs` drops repeats fired too close together (stops floods). */
function play(name: string, opts: { gain?: number; rate?: number; throttleMs?: number } = {}): void {
  const c = ac(); if (!c || !master || setting.muted) return;
  const now = performance.now();
  const throttle = opts.throttleMs ?? 40;
  if (now - (lastPlayed.get(name) ?? 0) < throttle) return;
  lastPlayed.set(name, now);
  const buf = buffers.get(name);
  if (!buf) {
    void fetchBuffer(name);
    fallbackBlip();
    return;
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  if (opts.rate) src.playbackRate.value = opts.rate;
  const g = c.createGain(); g.gain.value = opts.gain ?? 1;
  src.connect(g); g.connect(master);
  src.start(0);
}

/** Very quiet synthesised room tone (filtered brown noise) that sits under the SFX so the room never feels dead. */
let ambient: { stop(): void } | null = null;
export function startAmbient(): void {
  const c = ac(); if (!c || !master || ambient) return;
  const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { last = (last + (Math.random() * 2 - 1) * 0.02); last *= 0.985; d[i] = last; }
  const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
  const filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 480;
  const g = c.createGain(); g.gain.value = 0.22;
  src.connect(filt); filt.connect(g); g.connect(master);
  src.start(0);
  ambient = { stop: () => { try { src.stop(); } catch { /* ok */ } ambient = null; } };
}
export function stopAmbient(): void { ambient?.stop(); }

/** Pre-fetch the frequent clips so the first play is instant. */
export function preloadSounds(): void {
  ['footstep_a.ogg', 'footstep_b.ogg', 'footstep_c.ogg', 'click.ogg', 'hover.ogg',
   'confirm.ogg', 'error.ogg', 'chair_pull.ogg', 'chair_push.ogg', 'notify.ogg',
   'door_open.ogg', 'door_close.ogg', 'key_tick.ogg'].forEach((n) => void fetchBuffer(n));
}

const FOOT = ['footstep_a.ogg', 'footstep_b.ogg', 'footstep_c.ogg'];
let footIdx = 0;

export const sfx = {
  footstep(): void {
    const v = FOOT[footIdx++ % FOOT.length];
    play(v, { gain: 0.55, rate: 0.9 + Math.random() * 0.3, throttleMs: 180 });
  },
  click(): void { play('click.ogg', { gain: 0.8 }); },
  hover(): void { play('hover.ogg', { gain: 0.35, throttleMs: 180 }); },
  confirm(): void { play('confirm.ogg', { gain: 0.75 }); },
  error(): void { play('error.ogg', { gain: 0.7 }); },
  notify(): void { play('notify.ogg', { gain: 0.55 }); },
  chairPull(): void { play('chair_pull.ogg', { gain: 0.8, rate: 0.9 }); },
  chairPush(): void { play('chair_push.ogg', { gain: 0.8, rate: 0.9 }); },
  doorOpen(): void { play('door_open.ogg', { gain: 0.65 }); },
  doorClose(): void { play('door_close.ogg', { gain: 0.65 }); },
  keyTick(): void { play('key_tick.ogg', { gain: 0.35, rate: 0.95 + Math.random() * 0.2, throttleMs: 35 }); },
};

/** Old names kept so earlier call-sites keep working. */
export const footstep = sfx.footstep;
export const blip = sfx.click;
