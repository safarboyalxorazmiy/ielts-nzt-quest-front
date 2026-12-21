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
let echo: GainNode | null = null;

/** The ring of a hard-walled room: a second of noise dying away. */
function tiledRoom(c: AudioContext): AudioBuffer {
  const b = c.createBuffer(2, Math.floor(c.sampleRate * 1.1), c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; }
  return b;
}
/** How much every sound rings: 0 in the carpeted rooms, about 0.35 between stone walls. */
export function setEcho(amount: number): void { if (echo && ctx) echo.gain.setTargetAtTime(amount, ctx.currentTime, 0.15); }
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
    echo = ctx.createGain(); echo.gain.value = 0;
    const hard = ctx.createConvolver(); hard.buffer = tiledRoom(ctx);
    master.connect(echo); echo.connect(hard); hard.connect(ctx.destination);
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

/** The room's bed: the store's room tone with distant voices under it (recorded for the open-source Korzinka 3D demo, korzinka.visage.my). */
let ambient: { stop(): void } | null = null;
export function startAmbient(): void {
  const c = ac(); if (!c || !master || ambient) return;
  const sources: AudioBufferSourceNode[] = [];
  ambient = { stop: () => { sources.forEach((s) => { try { s.stop(); } catch { /* ok */ } }); ambient = null; } };
  const layer = (name: string, gain: number) => void fetchBuffer(name).then((buf) => {
    if (!buf || !ambient || !master) return;
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const g = c.createGain(); g.gain.value = gain;
    src.connect(g); g.connect(master);
    src.start(0, Math.random() * buf.duration);
    sources.push(src);
  });
  layer('kz-room.mp3', 0.5);
  layer('kz-voices.mp3', 0.16);
}
export function stopAmbient(): void { ambient?.stop(); }

/** Pre-fetch the frequent clips so the first play is instant. */
export function preloadSounds(): void {
  [...FOOT, 'kz-ui0.mp3', 'kz-open0.mp3', 'kz-deny0.mp3', 'kz-beep0.mp3', 'kz-back0.mp3', 'kz-back1.mp3',
   'kz-door0.mp3', 'kz-door1.mp3'].forEach((n) => void fetchBuffer(n));
}

/** Filtered white noise for water sounds: `len` seconds, rising in `attack` seconds, the filter sliding to `to` Hz. */
function noise(len: number, type: BiquadFilterType, freq: number, q: number, peak: number, to: number, attack = 0.05): void {
  const c = ac(); if (!c || !master || setting.muted) return;
  const t = c.currentTime;
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * len), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.setValueAtTime(peak, t + len * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(f); f.connect(g); g.connect(master); src.start(t); src.stop(t + len);
}

// Walking, doors, clicks and the room's hum are the Korzinka demo's sounds; only the keyboard tick is still our own.
const FOOT = Array.from({ length: 8 }, (_, i) => `kz-step${i}.mp3`);
let footIdx = Math.floor(Math.random() * 8);

export const sfx = {
  footstep(): void {
    footIdx = (footIdx + 1 + Math.floor(Math.random() * 3)) % FOOT.length;   // never the same step twice running
    play(FOOT[footIdx], { gain: 0.7, rate: 0.96 + Math.random() * 0.08, throttleMs: 180 });
  },
  click(): void { play('kz-ui0.mp3', { gain: 0.8 }); },
  hover(): void { play('kz-ui0.mp3', { gain: 0.3, rate: 1.35, throttleMs: 180 }); },
  confirm(): void { play('kz-open0.mp3', { gain: 0.75 }); },
  error(): void { play('kz-deny0.mp3', { gain: 0.7 }); },
  notify(): void { play('kz-beep0.mp3', { gain: 0.6 }); },
  chairPull(): void { play('kz-back0.mp3', { gain: 0.8, rate: 0.85 }); },
  chairPush(): void { play('kz-back1.mp3', { gain: 0.8, rate: 0.85 }); },
  doorOpen(): void { play('kz-door0.mp3', { gain: 0.6 }); },
  doorClose(): void { play('kz-door1.mp3', { gain: 0.6 }); },
  /** A cistern flushing: a rush of water that swells and drains away. */
  flush(): void { noise(2.6, 'lowpass', 900, 0.7, 0.24, 260, 0.25); },
  /** A tap running over a basin. */
  tap(): void { noise(2.5, 'bandpass', 2400, 0.6, 0.13, 1900, 0.12); },
  /** A hand dryer: a steady roar of air that winds down. */
  dryer(): void { noise(2.4, 'bandpass', 1300, 0.4, 0.16, 700, 0.08); },
  /** The bolt on a cubicle door sliding across. */
  lock(): void { play('kz-back1.mp3', { gain: 0.5, rate: 1.6 }); },
  /** Water running into a paper cup at the cooler: a short burst of filtered noise. */
  pour(): void {
    const c = ac(); if (!c || !master || setting.muted) return;
    const t = c.currentTime, len = 0.6;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * len), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.9;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f); f.connect(g); g.connect(master); src.start(t); src.stop(t + len);
  },
  /** Three soft swallows. */
  sip(): void {
    const c = ac(); if (!c || !master || setting.muted) return;
    const t0 = c.currentTime;
    [0, 0.38, 0.76].forEach((d) => {
      const t = t0 + d, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(85, t + 0.13);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
      o.connect(g); g.connect(master!); o.start(t); o.stop(t + 0.19);
    });
  },
  keyTick(): void { play('key_tick.ogg', { gain: 0.35, rate: 0.95 + Math.random() * 0.2, throttleMs: 35 }); },
};

/** Old names kept so earlier call-sites keep working. */
export const footstep = sfx.footstep;
export const blip = sfx.click;
