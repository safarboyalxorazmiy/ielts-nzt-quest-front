/** The cigarette packets the kiosk sells, drawn by hand: the same pictures are on the model in the visitor's view (Pack.tsx) and on the
 *  ones to choose from at the kiosk (ui/KioskCard.tsx). Each carries a health warning. */
import { FONT } from './shopSigns';

/** Metres: a king-size box, and how much of its height is the lid. */
export const BOX = { w: 0.056, h: 0.088, d: 0.023, lid: 0.024 };
export interface Brand { name: string; kind: string; price: number; tip: string; back: string; ink?: string; serif?: boolean }
export const BRANDS: Brand[] = [
  { name: 'Marlboro', kind: 'Red', price: 28_000, tip: '#c98a4a', back: '#c8102e', serif: true },
  { name: 'American Spirit', kind: 'Yellow', price: 36_000, tip: '#efe9dc', back: '#e9b21c', ink: '#241c14' },
  { name: 'Camel', kind: 'Filters', price: 27_000, tip: '#c98a4a', back: '#dcb87c', ink: '#241c14' },
  { name: 'Newport', kind: 'Menthol', price: 30_000, tip: '#f1ede4', back: '#00857a' },
  { name: 'Lucky Strike', kind: 'Original', price: 26_000, tip: '#c98a4a', back: '#f4f1ea', ink: '#241c14' },
  { name: 'Pall Mall', kind: 'Red', price: 24_000, tip: '#c98a4a', back: '#9c1b2a', serif: true },
  { name: 'Claude', kind: 'Original', price: 29_000, tip: '#c98a4a', back: '#d9593d' },
  { name: 'Chapman', kind: 'Brown', price: 32_000, tip: '#5a3420', back: '#3b2116', ink: '#d9b36a', serif: true },
  { name: 'Kent', kind: 'Blue', price: 26_000, tip: '#f1ede4', back: '#14305f' },
  { name: 'Winston', kind: 'Blue', price: 23_000, tip: '#c98a4a', back: '#1f56a5' },
  { name: 'Parliament', kind: 'Aqua Blue', price: 34_000, tip: '#f1ede4', back: '#12377a', serif: true },
  { name: 'Esse', kind: 'Blue', price: 27_000, tip: '#f1ede4', back: '#dfe8f0', ink: '#1c4f8c' },
];
export type Face = 'front' | 'side' | 'top';
const PX = 7000, SIZE: Record<Face, [number, number]> = { front: [BOX.w, BOX.h], side: [BOX.d, BOX.h], top: [BOX.w, BOX.d] };
const SERIF = '"Times New Roman", Georgia, serif';
const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, fill: string, max?: number, squeeze = 1) => { g.save(); g.translate(x, y); g.scale(squeeze, 1); g.font = font; g.fillStyle = fill; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0, max && max / squeeze); g.restore(); };

const front: ((g: CanvasRenderingContext2D, w: number, h: number) => void)[] = [
  (g, w, h) => {   // a red roof over white
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c8102e'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h * 0.5); g.lineTo(w / 2, h * 0.275); g.lineTo(0, h * 0.5); g.fill();
    g.strokeStyle = '#b8995a'; g.lineWidth = 4; g.beginPath(); g.arc(w / 2, h * 0.16, w * 0.09, 0, 7); g.stroke(); g.fillStyle = '#b8995a'; g.fillRect(w / 2 - 3, h * 0.16 - 18, 6, 36); g.fillRect(w / 2 - 18, h * 0.16 - 3, 36, 6);
    text(g, 'Marlboro', w / 2, h * 0.565, `400 104px ${SERIF}`, '#111', w * 0.86, 0.8);
    text(g, 'FILTER CIGARETTES', w / 2, h * 0.655, `600 17px ${FONT}`, '#333');
  },
  (g, w, h) => {   // a rising sun over a plain
    g.fillStyle = '#e9b21c'; g.fillRect(0, 0, w, h);
    g.save(); g.beginPath(); g.rect(w * 0.1, h * 0.3, w * 0.8, h * 0.27); g.clip(); g.fillStyle = '#f7dc86'; g.fillRect(0, 0, w, h); g.translate(w / 2, h * 0.57);
    for (let i = 0; i < 15; i++) { g.rotate(Math.PI / 15); g.fillStyle = i % 2 ? '#d1471f' : '#eb8a22'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-w, -w * 0.11); g.lineTo(-w, w * 0.11); g.fill(); } g.restore();
    g.fillStyle = '#a3271a'; g.beginPath(); g.arc(w / 2, h * 0.57, w * 0.17, Math.PI, 0); g.fill(); g.fillStyle = '#1d1a16'; g.fillRect(w * 0.1, h * 0.565, w * 0.8, 5);
    text(g, 'NATURAL', w / 2, h * 0.09, `700 25px ${FONT}`, '#1d1a16'); text(g, 'AMERICAN', w / 2, h * 0.155, `900 51px ${FONT}`, '#1d1a16', w * 0.84); text(g, 'SPIRIT', w / 2, h * 0.235, `900 60px ${FONT}`, '#a3271a', w * 0.84);
    text(g, '100% TOBACCO', w / 2, h * 0.635, `700 20px ${FONT}`, '#1d1a16');
  },
  (g, w, h) => {   // a camel between pyramids and palms
    g.fillStyle = '#e8cf9c'; g.fillRect(0, 0, w, h); g.fillStyle = '#dcb87c'; g.fillRect(0, h * 0.5, w, h * 0.2);
    g.fillStyle = '#c99a55'; for (const [x, s] of [[0.17, 0.17], [0.85, 0.13]]) { g.beginPath(); g.moveTo(w * (x - s), h * 0.52); g.lineTo(w * x, h * (0.52 - s * 1.1)); g.lineTo(w * (x + s), h * 0.52); g.fill(); }
    g.fillStyle = '#8b5a24'; g.strokeStyle = '#8b5a24'; g.lineCap = g.lineJoin = 'round';
    g.save(); g.translate(w * 0.5, h * 0.45); g.scale(w / 400, w / 400);
    g.beginPath(); g.moveTo(-92, 10); g.bezierCurveTo(-92, -30, -50, -32, -34, -40); g.bezierCurveTo(-16, -90, 12, -90, 26, -42); g.bezierCurveTo(56, -34, 66, -8, 82, -34); g.bezierCurveTo(92, -60, 92, -86, 104, -98); g.bezierCurveTo(124, -108, 146, -90, 150, -76); g.bezierCurveTo(140, -68, 124, -70, 116, -66); g.bezierCurveTo(112, -30, 104, 14, 66, 26); g.bezierCurveTo(20, 40, -50, 40, -92, 10); g.fill();
    g.lineWidth = 13; for (const [a, b, c] of [[-80, -86, -78], [-60, -56, -62], [48, 44, 50], [66, 76, 70]]) { g.beginPath(); g.moveTo(a, 12); g.lineTo(b, 66); g.lineTo(c, 122); g.stroke(); } g.lineWidth = 5; g.beginPath(); g.moveTo(-90, 4); g.lineTo(-104, 48); g.stroke(); g.restore();
    text(g, 'CAMEL', w / 2, h * 0.13, `900 92px ${SERIF}`, '#8c1d18', w * 0.86); text(g, 'TURKISH & AMERICAN BLEND', w / 2, h * 0.215, `700 16px ${FONT}`, '#5a3a18');
    text(g, 'FILTERS', w / 2, h * 0.645, `700 24px ${FONT}`, '#8c1d18');
  },
  (g, w, h) => {   // a white sweep on sea green
    g.fillStyle = '#00857a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w * 0.16, h * 0.63); g.bezierCurveTo(w * 0.16, h * 0.42, w * 0.5, h * 0.33, w * 0.9, h * 0.31); g.bezierCurveTo(w * 0.62, h * 0.38, w * 0.44, h * 0.46, w * 0.42, h * 0.63); g.fill();
    text(g, 'Newport', w / 2, h * 0.17, `700 86px ${FONT}`, '#fff', w * 0.86); text(g, 'MENTHOL', w / 2, h * 0.255, `600 22px ${FONT}`, '#d6efe9');
  },
  (g, w, h) => {   // a red target on white
    g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, w, h); const y = h * 0.34;
    for (const [r, c] of [[0.42, '#1b1b1b'], [0.405, '#f7f5ef'], [0.385, '#a08a4b'], [0.365, '#c4122f']] as const) { g.fillStyle = c; g.beginPath(); g.arc(w / 2, y, w * r, 0, 7); g.fill(); }
    text(g, 'LUCKY', w / 2, y - 33, `900 82px ${FONT}`, '#fff', w * 0.6); text(g, 'STRIKE', w / 2, y + 40, `900 82px ${FONT}`, '#fff', w * 0.62); text(g, 'ORIGINAL', w / 2, h * 0.645, `700 24px ${FONT}`, '#1b1b1b');
  },
  (g, w, h) => {   // dark red, white capitals
    g.fillStyle = '#9c1b2a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e6d3a1'; g.lineWidth = 4; g.strokeRect(w * 0.07, h * 0.04, w * 0.86, h * 0.62);
    g.fillStyle = '#e6d3a1'; g.beginPath(); g.moveTo(w * 0.5, h * 0.1); g.lineTo(w * 0.6, h * 0.12); g.lineTo(w * 0.58, h * 0.19); g.lineTo(w * 0.5, h * 0.225); g.lineTo(w * 0.42, h * 0.19); g.lineTo(w * 0.4, h * 0.12); g.fill();
    text(g, 'PALL', w / 2, h * 0.34, `400 112px ${SERIF}`, '#fff', w * 0.74, 0.9); text(g, 'MALL', w / 2, h * 0.47, `400 112px ${SERIF}`, '#fff', w * 0.74, 0.9); text(g, 'FAMOUS CIGARETTES', w / 2, h * 0.595, `600 19px ${FONT}`, '#e6d3a1');
  },
  (g, w, h) => {   // the joke packet: a coral top with two peaks of white, a starburst, and a warning of its own
    peaks(g, w, h);
    g.fillStyle = '#f0e9e2'; g.beginPath(); g.roundRect(w * 0.2, h * 0.06, w * 0.6, h * 0.058, 40); g.fill(); text(g, 'A N T H R O P I C', w / 2, h * 0.0905, `700 24px ${FONT}`, '#1b1715', w * 0.52);
    g.strokeStyle = '#f0e9e2'; g.lineWidth = 11; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 8, h * 0.215 + Math.sin(a) * 8); g.lineTo(w / 2 + Math.cos(a) * 46, h * 0.215 + Math.sin(a) * 46); g.stroke(); }
    text(g, 'Claude', w / 2, h * 0.475, `400 128px Didot, "Bodoni 72", ${SERIF}`, '#14110f', w * 0.84, 0.92);
    g.fillStyle = '#121010'; g.fillRect(w * 0.035, h * 0.575, w * 0.93, h * 0.4); g.fillStyle = '#f0e9e2'; g.fillRect(w * 0.1, h * 0.615, w * 0.8, h * 0.32);
    text(g, 'AI is', w / 2, h * 0.715, `700 74px ${FONT}`, '#121010'); text(g, 'dangerous', w / 2, h * 0.835, `700 66px ${FONT}`, '#121010', w * 0.74);
  },
  (g, w, h) => {   // dark brown, a gold frame and a gold crest
    const gold = '#d9b36a'; g.fillStyle = '#3b2116'; g.fillRect(0, 0, w, h); g.fillStyle = '#4b2c1d'; g.fillRect(0, h * 0.3, w, h * 0.2);
    g.strokeStyle = gold; g.lineWidth = 4; g.strokeRect(w * 0.06, h * 0.035, w * 0.88, h * 0.63); g.lineWidth = 2; g.strokeRect(w * 0.085, h * 0.051, w * 0.83, h * 0.598);
    g.lineWidth = 5; g.beginPath(); g.arc(w / 2, h * 0.18, w * 0.13, 0, 7); g.stroke(); text(g, 'C', w / 2, h * 0.185, `400 80px ${SERIF}`, gold);
    g.fillStyle = gold; g.fillRect(0, h * 0.3, w, 4); g.fillRect(0, h * 0.5, w, 4);
    text(g, 'CHAPMAN', w / 2, h * 0.405, `700 80px ${SERIF}`, gold, w * 0.82); text(g, 'BROWN', w / 2, h * 0.565, `600 30px ${SERIF}`, gold); text(g, 'FILTER CIGARETTES', w / 2, h * 0.62, `600 16px ${FONT}`, gold);
  },
  (g, w, h) => {   // white over navy, with a silver line where they meet
    g.fillStyle = '#f6f7f9'; g.fillRect(0, 0, w, h); g.fillStyle = '#14305f'; g.beginPath(); g.moveTo(0, h * 0.44); g.quadraticCurveTo(w / 2, h * 0.54, w, h * 0.4); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    g.strokeStyle = '#a9b3c0'; g.lineWidth = 12; g.beginPath(); g.moveTo(0, h * 0.435); g.quadraticCurveTo(w / 2, h * 0.535, w, h * 0.395); g.stroke();
    text(g, 'KENT', w / 2, h * 0.25, `700 124px ${SERIF}`, '#14305f', w * 0.82); text(g, 'BLUE', w / 2, h * 0.6, `600 28px ${FONT}`, '#fff');
  },
  (g, w, h) => {   // an eagle over a blue band
    g.fillStyle = '#f6f7f9'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f56a5'; g.fillRect(0, h * 0.33, w, h * 0.2); g.fillStyle = '#b9c2cc'; g.fillRect(0, h * 0.32, w, 6); g.fillRect(0, h * 0.53, w, 6);
    g.save(); g.translate(w / 2, h * 0.17); g.scale(w / 400, w / 400); g.fillStyle = '#1f56a5';
    for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.beginPath(); g.moveTo(0, -14); g.bezierCurveTo(40, -52, 96, -58, 140, -44); g.lineTo(116, -28); g.lineTo(124, -14); g.lineTo(98, -4); g.lineTo(102, 10); g.lineTo(72, 14); g.lineTo(70, 28); g.lineTo(0, 24); g.fill(); g.restore(); }
    g.beginPath(); g.moveTo(-14, 16); g.lineTo(14, 16); g.lineTo(26, 58); g.lineTo(0, 48); g.lineTo(-26, 58); g.fill(); g.beginPath(); g.arc(0, -26, 15, 0, 7); g.fill(); g.beginPath(); g.moveTo(8, -36); g.lineTo(30, -24); g.lineTo(8, -18); g.fill(); g.restore();
    text(g, 'Winston', w / 2, h * 0.43, `italic 700 92px ${SERIF}`, '#fff', w * 0.86); text(g, 'BLUE', w / 2, h * 0.615, `700 26px ${FONT}`, '#1f56a5');
  },
  (g, w, h) => {   // white, with blue chevrons pointing down
    g.fillStyle = '#f8f9fb'; g.fillRect(0, 0, w, h);
    for (const [y, t, c] of [[0.03, 0.16, '#12377a'], [0.215, 0.022, '#5fb4d8'], [0.255, 0.01, '#12377a']] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h * y); g.lineTo(w / 2, h * (y + 0.09)); g.lineTo(w, h * y); g.lineTo(w, h * (y + t)); g.lineTo(w / 2, h * (y + t + 0.09)); g.lineTo(0, h * (y + t)); g.fill(); }
    text(g, 'Parliament', w / 2, h * 0.47, `400 84px ${SERIF}`, '#12377a', w * 0.88); text(g, 'AQUA BLUE', w / 2, h * 0.565, `600 24px ${FONT}`, '#2c86b3'); text(g, 'RECESSED FILTER', w / 2, h * 0.63, `600 16px ${FONT}`, '#12377a');
  },
  (g, w, h) => {   // pale silver blue, with long thin curves
    const sky = g.createLinearGradient(0, 0, 0, h * 0.7); sky.addColorStop(0, '#f7fafc'); sky.addColorStop(1, '#bfd3e6'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.lineWidth = 5; for (let i = 0; i < 6; i++) { g.strokeStyle = i % 2 ? '#7fa9d0' : '#1c4f8c'; g.beginPath(); g.moveTo(w * (0.12 + i * 0.035), h * 0.7); g.bezierCurveTo(w * (0.1 + i * 0.05), h * 0.4, w * (0.75 + i * 0.03), h * 0.42, w * (0.8 + i * 0.035), 0); g.stroke(); }
    g.fillStyle = 'rgb(247 250 252 / .88)'; g.fillRect(0, h * 0.25, w, h * 0.19); text(g, 'ESSE', w / 2, h * 0.35, `300 120px ${FONT}`, '#1c4f8c', w * 0.8); text(g, 'BLUE', w * 0.72, h * 0.62, `600 26px ${FONT}`, '#1c4f8c');
  },
];
function peaks(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = '#f0e9e2'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9593d'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0);
  for (const [x, y] of [[1, 0.39], [0.72, 0.283], [0.5, 0.365], [0.28, 0.283], [0, 0.39]]) g.lineTo(w * x, h * y); g.fill();
}
const made = new Map<string, HTMLCanvasElement>(), links = new Map<string, string>();
export function packFace(brand: number, face: Face): HTMLCanvasElement {
  const key = `${brand}:${face}`, have = made.get(key); if (have) return have;
  const c = document.createElement('canvas'), [w, h] = SIZE[face].map((m) => Math.round(m * PX)); c.width = w; c.height = h;
  const g = c.getContext('2d')!, b = BRANDS[brand], ink = b.ink ?? '#fff';
  if (face === 'front' && brand === 6) front[6](g, w, h);
  else if (face === 'side' && brand === 6) {
    g.fillStyle = '#f0e9e2'; g.fillRect(0, 0, w, h); g.fillStyle = b.back; g.fillRect(0, 0, w, h * 0.39); g.fillRect(w * 0.1, h * 0.95, w * 0.8, h * 0.012);
    g.save(); g.translate(w / 2, h * 0.55); g.rotate(-Math.PI / 2); text(g, 'Claude', 0, 0, `400 74px Didot, "Bodoni 72", ${SERIF}`, '#14110f', h * 0.28); g.restore();
    g.strokeStyle = '#121010'; g.lineWidth = 8; g.strokeRect(w * 0.16, h * 0.73, w * 0.68, h * 0.18); for (let i = 0; i < 6; i++) { g.fillStyle = '#4a4440'; g.fillRect(w * 0.25, h * (0.752 + i * 0.024), w * (i % 3 === 2 ? 0.32 : 0.5), 4); }
  } else if (face === 'front') {
    front[brand](g, w, h);
    g.fillStyle = '#fff'; g.fillRect(0, h * 0.7, w, h * 0.3); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(3, h * 0.7 + 3, w - 6, h * 0.3 - 6);
    text(g, 'WARNING', w / 2, h * 0.76, `900 40px ${FONT}`, '#111'); ['Smoking causes', 'lung cancer and', 'heart disease.'].forEach((l, i) => text(g, l, w / 2, h * (0.823 + i * 0.056), `700 31px ${FONT}`, '#111', w * 0.9));
  } else {
    g.fillStyle = b.back; g.fillRect(0, 0, w, h);
    if (face === 'side') { g.save(); g.translate(w / 2, h * 0.5); g.rotate(-Math.PI / 2); text(g, b.name, 0, 0, `700 56px ${b.serif ? SERIF : FONT}`, ink, h * 0.8); g.restore(); text(g, '20', w / 2, h * 0.93, `700 34px ${FONT}`, ink); }
    else text(g, b.name, w / 2, h / 2, `700 52px ${b.serif ? SERIF : FONT}`, ink, w * 0.84);
  }
  made.set(key, c); return c;
}
export const packLink = (brand: number, face: Face) => { const k = `${brand}:${face}`; let l = links.get(k); if (!l) links.set(k, (l = packFace(brand, face).toDataURL('image/webp', 0.9))); return l; };
