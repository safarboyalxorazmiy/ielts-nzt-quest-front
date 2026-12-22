/** The street's signs and menus, painted in code. */
import { CanvasTexture, SRGBColorSpace } from 'three';

const made = new Map<string, CanvasTexture>();
function paint(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  let t = made.get(key);
  if (!t) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
    t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; made.set(key, t);
  }
  return t;
}
export const FONT = '"Helvetica Neue", Arial, sans-serif';
const word = (g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, colour: string, weight = 700, align: CanvasTextAlign = 'center', spacing = 0) => {
  g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = colour; g.textAlign = align; g.textBaseline = 'middle'; g.letterSpacing = `${spacing}px`; g.fillText(text, x + spacing / 2, y); g.letterSpacing = '0px';
};
/** Lettering alone, to stand on a shop's front. */
export const lettering = (text: string, colour: string, spacing = 0, weight = 700) => paint(`word:${text}:${colour}`, 1024, 160, (g) => word(g, text, 512, 84, 118, colour, weight, 'center', spacing));

export const arches = () => paint('arches', 512, 448, (g) => {
  g.strokeStyle = '#ffc72c'; g.lineCap = 'butt'; g.lineJoin = 'round';
  for (const s of [-1, 1]) {   // each arch: a tall narrow loop, thick at the crown and thinner at the feet
    g.beginPath(); g.moveTo(256, 420); g.bezierCurveTo(256 + s * 8, 120, 256 + s * 62, 36, 256 + s * 112, 36); g.bezierCurveTo(256 + s * 172, 36, 256 + s * 214, 190, 256 + s * 216, 420);
    g.lineWidth = 50; g.stroke();
  }
});
export const coffeeDisc = () => paint('coffee-disc', 512, 512, (g) => {
  const c = 256, ring = (r: number, f: string) => { g.fillStyle = f; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill(); };
  ring(252, '#ffffff'); ring(240, '#00704a'); ring(150, '#ffffff'); ring(141, '#00704a');
  const round = (text: string, from: number, way: number) => { g.font = `800 58px ${FONT}`; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; const step = 0.232; [...text].forEach((ch, i) => { const a = from + way * (i - (text.length - 1) / 2) * step; g.save(); g.translate(c + Math.sin(a) * 195, c - Math.cos(a) * 195); g.rotate(way > 0 ? a : a + Math.PI); g.fillText(ch, 0, 0); g.restore(); }); };
  round('STARBUCKS', 0, 1); round('COFFEE', Math.PI, -1);
  // a crowned star over waves, in place of the figure in the middle
  g.fillStyle = '#fff';
  const star = (x: number, y: number, r: number) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, q = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } g.closePath(); g.fill(); };
  star(c, 218, 62); star(74, c + 6, 20); star(438, c + 6, 20);
  g.strokeStyle = '#fff'; g.lineWidth = 11; g.lineCap = 'round';
  for (let k = 0; k < 3; k++) { g.beginPath(); for (let x = -84 + k * 14; x <= 84 - k * 14; x += 4) g.lineTo(c + x, 306 + k * 25 + Math.sin(x / 11) * 6); g.stroke(); }
});
export const kfcSign = () => paint('kfc', 1024, 384, (g) => {
  g.fillStyle = '#e4002b'; g.fillRect(0, 0, 1024, 384);
  g.font = `italic 900 300px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('KFC', 512, 206);
});
export const stripes = () => paint('stripes', 512, 64, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#fff' : '#e4002b'; g.fillRect(i * 32, 0, 32, 64); } });

/** The lit boards over a counter. `columns`: what stands under each heading, and its price in som. */
const BOARDS: { back: string; ink: string; accent: string; heads: string[]; columns: [string, string][][] }[] = [
  { back: '#1d2b25', ink: '#f3efe6', accent: '#7fc4a3', heads: ['Espresso', 'Brewed', 'Cold', 'Bakery'], columns: [[['Caffè latte', '38 000'], ['Cappuccino', '38 000'], ['Flat white', '40 000'], ['Mocha', '44 000'], ['Espresso', '24 000']], [['Americano', '30 000'], ['Filter coffee', '28 000'], ['Black tea', '22 000'], ['Green tea', '22 000'], ['Hot chocolate', '42 000']], [['Iced latte', '42 000'], ['Cold brew', '40 000'], ['Iced tea', '30 000'], ['Lemonade', '32 000'], ['Still water', '10 000']], [['Croissant', '26 000'], ['Muffin', '28 000'], ['Cinnamon roll', '32 000'], ['Cheesecake', '44 000'], ['Cookie', '18 000']]] },
  { back: '#2a2a2c', ink: '#ffffff', accent: '#ffc72c', heads: ['Burgers', 'Menus', 'Fries', 'Desserts'], columns: [[['Big Mac', '42 000'], ['Cheeseburger', '24 000'], ['Hamburger', '20 000'], ['Chicken burger', '34 000'], ['Fish burger', '38 000']], [['Big Mac menu', '66 000'], ['Cheeseburger menu', '48 000'], ['Chicken menu', '58 000'], ['Nuggets menu', '60 000'], ['Kids’ menu', '45 000']], [['Fries, small', '14 000'], ['Fries, medium', '18 000'], ['Fries, large', '22 000'], ['Nuggets', '36 000'], ['Cheese sauce', '6 000']], [['Ice cream', '12 000'], ['Sundae', '20 000'], ['Apple pie', '16 000'], ['Milkshake', '26 000'], ['Doughnut', '18 000']]] },
  { back: '#8e0f22', ink: '#ffffff', accent: '#ffd9b0', heads: ['Buckets', 'Chicken', 'Wraps', 'Sides'], columns: [[['Bucket for two', '120 000'], ['Family bucket', '189 000'], ['Wings bucket', '135 000'], ['Party bucket', '249 000'], ['Strips bucket', '129 000']], [['Fried chicken', '36 000'], ['Hot wings', '39 000'], ['Chicken strips', '38 000'], ['Popcorn chicken', '32 000'], ['Chicken burger', '35 000']], [['Classic wrap', '34 000'], ['Spicy wrap', '35 000'], ['Cheese wrap', '37 000'], ['Salad wrap', '34 000'], ['Mini wrap', '20 000']], [['Fries', '18 000'], ['Coleslaw', '14 000'], ['Corn', '16 000'], ['Mashed potato', '17 000'], ['Gravy', '8 000']]] },
];
export const menuBoard = (shop: number) => paint(`menu:${shop}`, 2048, 384, (g) => {
  const b = BOARDS[shop];
  g.fillStyle = '#0d0e10'; g.fillRect(0, 0, 2048, 384);
  b.heads.forEach((head, i) => {
    const x = i * 512 + 6; g.fillStyle = b.back; g.fillRect(x, 6, 500, 372);
    word(g, head, x + 26, 46, 40, b.accent, 800, 'left'); g.fillStyle = b.accent; g.fillRect(x + 26, 76, 448, 3);
    b.columns[i].forEach(([name, price], k) => { const y = 116 + k * 52; word(g, name, x + 26, y, 30, b.ink, 500, 'left'); word(g, price, x + 474, y, 30, b.ink, 600, 'right'); });
  });
});
export const plate = (text: string) => paint(`plate:${text}`, 1024, 200, (g) => { g.fillStyle = '#1556a6'; g.fillRect(0, 0, 1024, 200); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(14, 14, 996, 172); word(g, text, 512, 104, 88, '#fff', 600); });
/** A closed shop's lit window: shelves of goods, seen through the glass. */
export const window2 = (kind: 'books' | 'pharmacy') => paint(`window:${kind}`, 1024, 512, (g) => {
  let seed = kind === 'books' ? 5 : 9; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const f = g.createLinearGradient(0, 0, 0, 512); f.addColorStop(0, kind === 'books' ? '#e8c58c' : '#e6f1ec'); f.addColorStop(1, kind === 'books' ? '#8a5f36' : '#a9bfb6'); g.fillStyle = f; g.fillRect(0, 0, 1024, 512);
  for (let s = 0; s < 4; s++) {
    const y = 118 + s * 108; g.fillStyle = kind === 'books' ? '#5a3a20' : '#cfdad5'; g.fillRect(0, y, 1024, 10);
    for (let x = 8; x < 1010;) { const w = kind === 'books' ? 9 + r() * 17 : 22 + r() * 34, h = 46 + r() * 40; g.fillStyle = kind === 'books' ? `hsl(${r() * 360} ${30 + r() * 35}% ${28 + r() * 34}%)` : `hsl(${[150, 205, 0, 45][Math.floor(r() * 4)]} ${20 + r() * 40}% ${68 + r() * 24}%)`; if (r() > 0.08) g.fillRect(x, y - h, w, h); x += w + (kind === 'books' ? 1 : 5); }
  }
  const v = g.createLinearGradient(0, 0, 1024, 0); v.addColorStop(0, 'rgba(0,0,0,.4)'); v.addColorStop(0.2, 'rgba(0,0,0,0)'); v.addColorStop(0.8, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = v; g.fillRect(0, 0, 1024, 512);
});
export const kioskGoods = () => paint('kiosk', 1024, 512, (g) => {
  let seed = 23; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#e9e2d2'; g.fillRect(0, 0, 1024, 512);
  for (let s = 0; s < 5; s++) {
    const y = 92 + s * 98; g.fillStyle = '#9a9488'; g.fillRect(0, y, 1024, 7);
    for (let x = 6; x < 1000;) {
      const packs = s < 2, w = packs ? 30 : 20 + r() * 42, h = packs ? 48 : 34 + r() * 42;
      if (packs) { g.fillStyle = ['#5b5d4c', '#66685a', '#52544a'][Math.floor(r() * 3)]; g.fillRect(x, y - h, w, h); g.fillStyle = '#efece4'; g.fillRect(x, y - h, w, 13); }   // plain packets
      else { g.fillStyle = `hsl(${r() * 360} ${45 + r() * 35}% ${40 + r() * 25}%)`; g.fillRect(x, y - h, w, h); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x + w * 0.2, y - h * 0.62, w * 0.6, h * 0.2); }
      x += w + 5;
    }
  }
});
export const adultsOnly = () => paint('18', 256, 256, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#c4141d'; g.lineWidth = 22; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke(); word(g, '18+', 128, 134, 88, '#15171a', 800); });

/* ---- signs and paintwork out on the street ---- */
const walkerMark = (g: CanvasRenderingContext2D, x: number, y: number, s: number, ink: string) => {   // somebody walking over stripes
  g.strokeStyle = g.fillStyle = ink; g.lineCap = 'round'; g.lineWidth = 9 * s;
  g.beginPath(); g.arc(x + 4 * s, y - 40 * s, 9 * s, 0, 7); g.fill();
  const l = (...p: number[]) => { g.beginPath(); g.moveTo(x + p[0] * s, y + p[1] * s); for (let i = 2; i < p.length; i += 2) g.lineTo(x + p[i] * s, y + p[i + 1] * s); g.stroke(); };
  g.lineWidth = 13 * s; l(2, -24, -2, 4); g.lineWidth = 9 * s; l(-2, 4, 14, 20, 16, 42); l(-2, 4, -10, 22, -24, 40); g.lineWidth = 7 * s; l(2, -22, 18, -10, 26, -2); l(2, -22, -14, -12, -20, 2);
};
export const crossingSign = () => paint('crossing', 256, 256, (g) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#1457a8'; g.fillRect(8, 8, 240, 240);
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(128, 26); g.lineTo(230, 214); g.lineTo(26, 214); g.closePath(); g.fill();
  walkerMark(g, 128, 148, 0.95, '#15171a'); g.fillStyle = '#15171a'; for (let i = 0; i < 5; i++) g.fillRect(58 + i * 30, 198, 18, 9);
});
export const speedSign = () => paint('speed', 256, 256, (g) => { g.fillStyle = '#c4141d'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 98, 0, 7); g.fill(); word(g, '60', 128, 136, 122, '#15171a', 800); });
export const busSign = () => paint('bus-sign', 256, 384, (g) => {
  g.fillStyle = '#1457a8'; g.fillRect(0, 0, 256, 384); g.fillStyle = '#fff'; g.fillRect(28, 28, 200, 200);
  g.fillStyle = '#15171a'; g.beginPath(); g.roundRect(62, 66, 132, 112, 14); g.fill(); g.fillStyle = '#cfe0ee'; g.fillRect(74, 80, 108, 44); g.fillStyle = '#ffd98a'; g.fillRect(76, 146, 20, 12); g.fillRect(160, 146, 20, 12); g.fillStyle = '#15171a'; g.fillRect(74, 176, 24, 20); g.fillRect(158, 176, 24, 20);
  word(g, 'BUS STOP', 128, 268, 42, '#fff', 800); word(g, '67   76   91', 128, 330, 36, '#fff', 600);
});
export const newYearPoster = () => paint('poster', 512, 800, (g) => {
  const f = g.createLinearGradient(0, 0, 0, 800); f.addColorStop(0, '#0f2347'); f.addColorStop(1, '#2d5c8f'); g.fillStyle = f; g.fillRect(0, 0, 512, 800);
  let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#fff'; for (let i = 0; i < 150; i++) { g.globalAlpha = 0.25 + r() * 0.7; g.beginPath(); g.arc(r() * 512, r() * 800, 1 + r() * 3.4, 0, 7); g.fill(); } g.globalAlpha = 1;
  for (const [w, y] of [[190, 640], [156, 560], [122, 486], [84, 418]]) { g.fillStyle = '#1f6b45'; g.beginPath(); g.moveTo(256, y - 120); g.lineTo(256 + w, y + 60); g.quadraticCurveTo(256, y + 92, 256 - w, y + 60); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(256 + w, y + 60); g.quadraticCurveTo(256, y + 92, 256 - w, y + 60); g.quadraticCurveTo(256, y + 74, 256 + w, y + 60); g.fill(); }
  for (let i = 0; i < 22; i++) { const k = r(), y = 380 + k * 290; g.fillStyle = ['#e8b84a', '#c62c34', '#f3efe6'][i % 3]; g.beginPath(); g.arc(256 + (r() - 0.5) * (60 + k * 250), y, 9, 0, 7); g.fill(); }
  word(g, 'HAPPY', 256, 96, 58, '#fff', 800); word(g, 'NEW YEAR!', 256, 162, 58, '#fff', 800); word(g, '2027', 256, 244, 92, '#ffd98a', 800);
});
export const timetable = () => paint('times', 256, 384, (g) => { g.fillStyle = '#f4f4f1'; g.fillRect(0, 0, 256, 384); g.fillStyle = '#1457a8'; g.fillRect(0, 0, 256, 54); word(g, 'TIMETABLE', 128, 29, 28, '#fff', 800); for (let i = 0; i < 12; i++) { const y = 80 + i * 24; word(g, `${String(6 + i).padStart(2, '0')}`, 34, y, 17, '#1457a8', 800); word(g, '05  17  29  41  53', 148, y, 16, '#33363a', 500); } });
export const manhole = () => paint('manhole', 256, 256, (g) => {
  g.fillStyle = '#3b3a39'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#1b1b1b'; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.stroke(); g.strokeStyle = '#5b5957'; g.lineWidth = 4; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.stroke();
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) if (Math.hypot(i, j) < 5.7) { g.fillStyle = '#64615e'; g.fillRect(128 + i * 16 - 5, 128 + j * 16 - 5, 10, 10); g.fillStyle = '#232323'; g.fillRect(128 + i * 16 - 5, 128 + j * 16 + 5, 10, 3); }
  g.fillStyle = '#121212'; for (const s of [-1, 1]) g.fillRect(128 + s * 62 - 10, 122, 20, 12);
});
/** What hangs on the walls inside: the food, large. */
export const foodPoster = (shop: number) => paint(`food:${shop}`, 512, 640, (g) => {
  const [back, ink, big, small] = [['#1f4a38', '#f3efe6', 'WINTER', 'warm cups for cold days'], ['#ffc72c', '#8f1016', 'BIG MAC', '42 000 som'], ['#a30d24', '#ffffff', 'BUCKET', '120 000 som']][shop];
  g.fillStyle = back; g.fillRect(0, 0, 512, 640); word(g, big, 256, 92, 82, ink, 800); word(g, small, 256, 584, 34, ink, 600);
  const e = (x: number, y: number, a: number, b: number, c: string) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  if (shop === 0) { g.fillStyle = '#fbfaf6'; g.beginPath(); g.moveTo(156, 230); g.lineTo(356, 230); g.lineTo(330, 510); g.lineTo(182, 510); g.closePath(); g.fill(); g.fillStyle = '#7b5a3a'; g.beginPath(); g.moveTo(164, 310); g.lineTo(348, 310); g.lineTo(338, 420); g.lineTo(174, 420); g.closePath(); g.fill(); e(256, 228, 112, 20, '#e9e5dc'); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 9; g.lineCap = 'round'; for (const x of [210, 256, 302]) { g.beginPath(); g.moveTo(x, 200); g.bezierCurveTo(x - 26, 178, x + 26, 160, x, 138); g.stroke(); } }
  else if (shop === 1) { e(256, 500, 150, 34, '#c98a3f'); e(256, 462, 164, 26, '#4a2413'); e(256, 440, 170, 17, '#ffb52e'); e(256, 424, 172, 18, '#63a03b'); e(256, 396, 156, 26, '#d69a4e'); e(256, 368, 164, 25, '#4a2413'); e(256, 348, 170, 17, '#63a03b'); g.fillStyle = '#d2903f'; g.beginPath(); g.moveTo(98, 334); g.bezierCurveTo(98, 196, 414, 196, 414, 334); g.closePath(); g.fill(); for (let i = 0; i < 26; i++) e(150 + ((i * 47) % 214), 250 + ((i * 29) % 56), 6, 3.6, '#f7e6c2'); }
  else { for (const [x, y] of [[196, 250], [262, 224], [322, 252], [230, 278], [292, 284]]) { e(x, y, 54, 42, '#b8651f'); e(x - 10, y - 10, 36, 25, '#d38634'); } g.fillStyle = '#fff'; g.beginPath(); g.moveTo(134, 286); g.lineTo(378, 286); g.lineTo(344, 520); g.lineTo(168, 520); g.closePath(); g.fill(); g.fillStyle = '#e4002b'; for (let i = 0; i < 4; i++) { const x = 152 + i * 62; g.beginPath(); g.moveTo(x, 286); g.lineTo(x + 32, 286); g.lineTo(x * 0.72 + 88, 520); g.lineTo(x * 0.72 + 66, 520); g.closePath(); g.fill(); } }
});

/** A city bus, side on (`doors`: the side with the doors), and its two ends. With `lit` only what shines at night: the windows and the number. */
const BUS_GREEN = '#1c7a4c';
export const busSide = (doors: boolean, lit: boolean) => paint(`bus:${doors}:${lit}`, 2048, 432, (g) => {
  g.fillStyle = lit ? '#000' : '#f1f3f2'; g.fillRect(0, 0, 2048, 432);
  if (!lit) { g.fillStyle = BUS_GREEN; g.fillRect(0, 318, 2048, 114); g.beginPath(); g.moveTo(0, 318); g.bezierCurveTo(500, 318, 620, 60, 1000, 0); g.lineTo(620, 0); g.bezierCurveTo(330, 60, 200, 240, 0, 250); g.fill(); g.fillStyle = '#0e1214'; g.beginPath(); g.roundRect(30, 60, 1990, 190, 22); g.fill(); }
  const light = (x: number, w: number, y = 68, h = 174) => { const f = g.createLinearGradient(0, y, 0, y + h); if (lit) { f.addColorStop(0, '#ffe9c4'); f.addColorStop(1, '#b98c55'); } else { f.addColorStop(0, '#2c383e'); f.addColorStop(1, '#161d21'); } g.fillStyle = f; g.fillRect(x, y, w, h); };
  let s = doors ? 11 : 23; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const head = (x: number, y: number) => { g.fillStyle = lit ? '#4a3018' : '#0b0f11'; g.beginPath(); g.ellipse(x, y, 17, 21, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y + 58, 38, 40, 0, Math.PI, 0); g.fill(); g.fillRect(x - 38, y + 57, 76, 242 - y - 57); };
  for (let i = 0; i < 9; i++) { const x = 40 + i * 219; light(x, 207); if (r() < 0.75) head(x + 50 + r() * 40, 160); if (r() < 0.6) head(x + 145 + r() * 30, 156 + r() * 10); }
  if (doors) for (const x of [150, 900, 1690]) { g.fillStyle = lit ? '#000' : '#0e1214'; g.fillRect(x, 52, 200, 366); light(x + 10, 84, 64, 330); light(x + 106, 84, 64, 330); }
  if (!lit) { g.fillStyle = '#0a0b0c'; for (const x of [500, 1480]) { g.beginPath(); g.arc(x, 432, 104, Math.PI, 0); g.fill(); } g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; for (let x = 0; x < 2048; x += 256) { g.beginPath(); g.moveTo(x, 262); g.lineTo(x, 432); g.stroke(); } const d = g.createLinearGradient(0, 330, 0, 432); d.addColorStop(0, 'rgba(120,108,92,0)'); d.addColorStop(1, 'rgba(120,108,92,.75)'); g.fillStyle = d; g.fillRect(0, 330, 2048, 102); }
  if (doors) { g.fillStyle = '#0a0a0a'; g.fillRect(1240, 72, 190, 46); word(g, '67  CITY CENTRE', 1335, 96, 30, '#ff9a2e', 700); }
});
export const busEnd = (front: boolean, lit: boolean) => paint(`bus-end:${front}:${lit}`, 512, 512, (g) => {
  g.fillStyle = lit ? '#000' : '#f1f3f2'; g.fillRect(0, 0, 512, 512);
  if (!lit) { g.fillStyle = BUS_GREEN; g.fillRect(0, 392, 512, 120); g.fillStyle = '#0e1214'; g.beginPath(); g.roundRect(20, 16, 472, front ? 330 : 230, 30); g.fill(); g.fillStyle = '#1a1c1e'; g.fillRect(0, 468, 512, 44); }
  const f = g.createLinearGradient(0, 100, 0, 330); if (lit) { f.addColorStop(0, '#d8b98a'); f.addColorStop(1, '#5d452a'); } else { f.addColorStop(0, '#35444c'); f.addColorStop(1, '#161d21'); } g.fillStyle = f; g.beginPath(); g.roundRect(36, 98, 440, front ? 236 : 132, 18); g.fill();
  if (front) { g.fillStyle = lit ? '#1e1309' : '#080b0c'; g.beginPath(); g.ellipse(352, 222, 25, 31, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(352, 322, 62, 68, 0, Math.PI, 0); g.fill(); g.fillRect(290, 320, 124, 14); }
  g.fillStyle = '#0a0a0a'; g.fillRect(56, 28, 400, 58); word(g, front ? '67  CITY CENTRE' : '67', 256, 59, 44, '#ff9a2e', 800);
  for (const x of [66, 446]) { g.fillStyle = front ? '#fff6e0' : '#c01620'; g.beginPath(); g.roundRect(x - 40, front ? 398 : 340, 80, front ? 40 : 86, 14); g.fill(); }
  if (!lit) { g.fillStyle = '#f4f4f1'; g.fillRect(190, 430, 132, 30); word(g, '01 | 284 BUA', 256, 446, 20, '#17181a', 700); }
});
