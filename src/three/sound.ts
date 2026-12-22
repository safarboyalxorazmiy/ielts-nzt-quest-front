/** The exam room's audio. Real recorded sounds (Kenney, CC0) with a tiny synthesised fallback so the
 *  room is never silent if a file is slow to load. One AudioContext, shared buffers, mute + volume
 *  persisted to localStorage, autoplay rules respected (the context unlocks on the first click or key).
 */
import { at } from './assets';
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


async function fetchBuffer(name: string): Promise<AudioBuffer | null> {
  const c = ac(); if (!c) return null;
  const have = buffers.get(name);
  if (have) return have;
  let pending = inflight.get(name);
  if (!pending) {
    pending = (async () => {
      try {
        const r = await fetch(at(`audio/${name}`));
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
let bed: GainNode | null = null;
let wind: GainNode | null = null;
/** Out in the garden the rooms' hum and voices fall away behind the glass and a soft wind blows. */
let outdoors = false;
export const getOutdoors = () => outdoors;
export function setOutdoors(out: boolean): void {
  outdoors = out;
  if (!ctx || !master) return;
  bed?.gain.setTargetAtTime(out ? 0.08 : 1, ctx.currentTime, 0.4);
  if (out && !wind) {
    const len = ctx.sampleRate * 6, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    // noise that swells twice in its six seconds and is silent where it loops
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (0.5 - 0.5 * Math.cos((i / len) * 4 * Math.PI)) * (0.6 + 0.4 * Math.sin((i / len) * 2 * Math.PI));
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    src.buffer = b; src.loop = true; f.type = 'lowpass'; f.frequency.value = 420;
    wind = ctx.createGain(); wind.gain.value = 0;
    src.connect(f); f.connect(wind); wind.connect(master); src.start();
  }
  wind?.gain.setTargetAtTime(out ? 0.16 : 0, ctx.currentTime, 0.6);
}
/** The engine of the bus or car the visitor is in. */
let engine: GainNode | null = null, tone: BiquadFilterNode | null = null;
const pipes: { o: OscillatorNode; hz: number }[] = [];
/** `rev`: 1 a bus ticking over; the supercars go up from there. */
export function setEngine(on: boolean, rev = 1): void {
  if (!ctx || !master || (!on && !engine)) return;
  if (!engine) {
    engine = ctx.createGain(); engine.gain.value = 0;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; tone = f; f.connect(engine); engine.connect(master);
    ([[41, 'sawtooth', 0.5], [61.5, 'triangle', 0.5], [82.6, 'sine', 0.35]] as const).forEach(([hz, type, much]) => { const o = ctx!.createOscillator(), g = ctx!.createGain(); o.type = type; o.frequency.value = hz; g.gain.value = much; o.connect(g); g.connect(f); o.start(); pipes.push({ o, hz }); });
  }
  tone!.frequency.setTargetAtTime(170 * rev ** 1.5, ctx.currentTime, 0.08); pipes.forEach(({ o, hz }) => o.frequency.setTargetAtTime(hz * rev, ctx!.currentTime, 0.06));
  engine.gain.setTargetAtTime(on ? 0.13 : 0, ctx.currentTime, 0.5);
}
export function startAmbient(): void {
  const c = ac(); if (!c || !master || ambient) return;
  const sources: AudioBufferSourceNode[] = [];
  ambient = { stop: () => { sources.forEach((s) => { try { s.stop(); } catch { /* ok */ } }); ambient = null; } };
  bed = c.createGain(); bed.gain.value = 1; bed.connect(master);
  const layer = (name: string, gain: number) => void fetchBuffer(name).then((buf) => {
    if (!buf || !ambient || !bed) return;
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const g = c.createGain(); g.gain.value = gain;
    src.connect(g); g.connect(bed);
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
  /** The snack machine's motor turning a spiral, and the packet landing in the hatch. */
  vend(): void { noise(0.6, 'bandpass', 320, 3, 0.2, 380, 0.06); },
  /** A boot pressing into snow. */
  snowStep(): void { noise(0.2, 'bandpass', 1500, 0.7, 0.09, 700, 0.03); },
  /** A snowball leaving the hand, and one bursting. */
  toss(): void { noise(0.2, 'bandpass', 700, 0.8, 0.07, 1800, 0.08); },
  splat(): void { noise(0.16, 'lowpass', 1700, 0.7, 0.26, 350, 0.006); },
  /** A lighter's wheel; its flame; smoke breathed out; a cough. */
  flint(): void { noise(0.045, 'highpass', 4200, 1, 0.2, 6200, 0.002); noise(0.03, 'bandpass', 1900, 2, 0.12, 1200, 0.002); },
  flame(): void { noise(0.09, 'lowpass', 500, 0.7, 0.2, 260, 0.02); noise(1.5, 'bandpass', 760, 0.5, 0.035, 520, 0.12); },
  /** Paper and tobacco catching. */
  sizzle(): void { noise(0.7, 'highpass', 5200, 0.6, 0.03, 3600, 0.1); [90, 210, 260, 420].forEach((ms) => setTimeout(() => noise(0.012, 'highpass', 5600, 1, 0.07, 4200, 0.001), ms)); },
  /** A steel lid: a ring as it opens, a clack as it shuts. */
  flipLid(open: boolean): void { noise(0.16, 'bandpass', open ? 5200 : 2600, 24, 0.5, open ? 5000 : 2300, 0.001); noise(0.03, 'bandpass', open ? 2400 : 1100, 3, 0.25, 900, 0.001); },
  /** A cardboard lid flipped open, a cigarette drawn out, and the lid shut again. */
  packet(): void { ([[600, 0.05, 1500, 0.2], [980, 0.3, 3200, 0.05], [1980, 0.045, 1200, 0.22]] as const).forEach(([ms, long, f, loud]) => setTimeout(() => noise(long, 'bandpass', f, 0.9, loud, f * 0.7, 0.006), ms)); },
  exhale(): void { noise(1.3, 'bandpass', 900, 0.6, 0.07, 480, 0.3); },
  cough(): void { [0, 330, 760].forEach((ms, i) => setTimeout(() => { noise(0.2, 'bandpass', 620 - i * 60, 1.4, 0.4, 260, 0.012); noise(0.1, 'highpass', 1800, 0.7, 0.07, 1200, 0.006); }, ms)); },
  /** A shop's till; a car that has waited long enough. */
  till(): void { noise(0.05, 'highpass', 4200, 1, 0.12, 5200, 0.004); play('kz-beep0.mp3', { gain: 0.25, rate: 1.7 }); },
  /** A bus's doors: a breath of compressed air, and the leaves folding. */
  busDoor(): void { noise(0.7, 'highpass', 2600, 0.6, 0.12, 1300, 0.02); setTimeout(() => play('kz-door1.mp3', { gain: 0.45, rate: 0.8 }), 420); },
  horn(): void { [430, 540].forEach((f) => { noise(0.38, 'bandpass', f, 26, 0.9, f, 0.02); }); },
  /** A lift arriving. */
  ding(): void { play('kz-beep0.mp3', { gain: 0.45, rate: 1.25 }); },
  /** A fuse hissing; a rocket going up; and its burst: a thump, then the sparks crackling. `loud` 0 to 1. */
  fuse(): void { noise(1.2, 'highpass', 3000, 0.6, 0.06, 5200, 0.1); },
  whistle(loud: number): void { if (loud) noise(0.85, 'bandpass', 900, 5, 0.07 * loud, 2600, 0.25); },
  bang(loud: number): void {
    if (!loud) return;
    noise(0.95, 'lowpass', 260, 0.8, 0.5 * loud, 50, 0.008);
    for (let i = 0; i < 9; i++) setTimeout(() => noise(0.05, 'bandpass', 2600 + Math.random() * 1800, 1.2, 0.06 * loud, 1800, 0.004), 420 + Math.random() * 900);
  },
  /** One beat of a heart: lub, dub. */
  heart(loud: number): void {
    const c = ac(); if (!c || !master || setting.muted) return;
    [[0, 66, 0.55], [0.15, 52, 0.4]].forEach(([d, f, v]) => {
      const t = c.currentTime + d, o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.001, v * loud), t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
      o.connect(g); g.connect(master!); o.start(t); o.stop(t + 0.2);
    });
  },
  meow(): void {
    const c = ac(); if (!c || !master || setting.muted) return;
    const t = c.currentTime, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(480, t); o.frequency.linearRampToValueAtTime(690, t + 0.16); o.frequency.linearRampToValueAtTime(430, t + 0.55);
    f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1900, t + 0.2); f.frequency.linearRampToValueAtTime(800, t + 0.55);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.08); g.gain.setValueAtTime(0.14, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.58);
    o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + 0.6);
  },
  purr(): void {
    const c = ac(); if (!c || !master || setting.muted) return;
    const t = c.currentTime, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = 26; f.type = 'lowpass'; f.frequency.value = 340;
    g.gain.setValueAtTime(0.0001, t);
    [0, 1.1].forEach((d) => { g.gain.linearRampToValueAtTime(0.3, t + d + 0.3); g.gain.linearRampToValueAtTime(0.09, t + d + 1.05); });
    g.gain.linearRampToValueAtTime(0.0001, t + 2.4);
    o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + 2.45);
  },
  /** Coffee beans being ground. */
  grind(): void { noise(0.95, 'bandpass', 700, 1.6, 0.2, 980, 0.05); },
  thud(): void { play('kz-back0.mp3', { gain: 0.6, rate: 1.3 }); },
  /** A bite of something crisp. */
  crunch(): void { [0, 70, 130].forEach((ms) => setTimeout(() => noise(0.07, 'bandpass', 2600, 0.8, 0.2, 1500, 0.006), ms)); },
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
