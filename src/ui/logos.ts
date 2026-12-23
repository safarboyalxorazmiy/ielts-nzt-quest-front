/** What stands for each place on the maps: a brand's own logo, or a plain symbol for whatever has none. */
import { at } from '../three/assets';
import type { Sight } from '../three/places';
import { TINT } from './mapDrawing';

/** The logos lie side by side in one picture, in this order. They belong to their owners; where each is from: scripts/manifest.mjs. */
const BRANDS = ['Starbucks', 'McDonald’s', 'KFC', 'Korzinka', 'Kapitalbank', 'Ipak Yo‘li Bank', 'Oxymed', 'Asaxiy Books', 'UNG Petro', 'Hilton'];
export const logoOf = (s: Sight) => BRANDS.indexOf(s.name);
/** The exam centers' own: the NZT pill, its two halves, on a square of 48 turned by -45 degrees. */
export const PILL: [string, string][] = [['M22.6 16.5H14a7.5 7.5 0 0 0 0 15h8.6z', '#8e8e93'], ['M25.4 16.5H34a7.5 7.5 0 0 1 0 15h-8.6z', '#ffffff']];
/** Lines on a square of 24. */
const SYMBOLS = {
  gym: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12', hotel: 'M3 6v13M3 16h18v3M21 16v-3a3 3 0 0 0-3-3h-7v6M7 12.5v.1',
  books: 'M12 7v12M12 7C9.500 5.300 6.500 5 3.500 5v12c3 0 6 .3 8.500 2 2.500-1.700 5.500-2 8.500-2V5c-3 0-6 .3-8.500 2', pharmacy: 'M12 5v14M5 12h14', kiosk: 'M4 9.500 6 5h12l2 4.500zM6 9.500V19h12V9.500M9.500 19v-5h5v5',
  beach: 'M4 12a8 7 0 0 1 16 0zM12 12v8M8 20h8', marina: 'M12 8v12M5 13c0 4 3 7 7 7s7-3 7-7M9 11h6M12 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4', bridge: 'M2 16h20M7 6v14M17 6v14M2 14c2-1 4-4 5-8 1 5 3 8 5 8s4-3 5-8c1 4 3 7 5 8', lake: 'M4 14h16l-2.500 4.500h-11zM12 14V4l6 7h-6', spot: 'M12 21c4-5 6-8 6-11a6 6 0 0 0-12 0c0 3 2 6 6 11zM12 10v.1',
};
export const symbolOf = (s: Sight) => SYMBOLS[(s.of && s.of in SYMBOLS ? s.of : s.id in SYMBOLS ? s.id : 'spot') as keyof typeof SYMBOLS];

let sheet: HTMLImageElement | null = null;
export const sheetUrl = () => at('environment/logos.webp');
/** Fetches the logos, the first time a map is drawn; `then` when they are there. */
export function fetchLogos(then?: () => void) {
  if (!sheet) { sheet = new Image(); sheet.src = sheetUrl(); }
  if (then && !sheet.complete) sheet.addEventListener('load', then, { once: true });
}
const paths = new Map<string, Path2D>();
/** A place's tile, `size` pixels across, its middle at x, y. */
export function tile(g: CanvasRenderingContext2D, s: Sight, x: number, y: number, size: number, picked = false) {
  const h = size / 2, n = logoOf(s), rim = Math.max(1, size * 0.06);
  g.save(); g.translate(x, y);
  g.beginPath(); g.roundRect(-h - rim, -h - rim, size + rim * 2, size + rim * 2, size * 0.3); g.fillStyle = picked ? '#f3c873' : '#fff'; g.fill();
  g.beginPath(); g.roundRect(-h, -h, size, size, size * 0.24); g.fillStyle = s.group === 'center' ? '#0a0a0a' : n < 0 ? TINT[s.group] : '#fff'; g.fill();
  if (n >= 0 && sheet?.complete && sheet.naturalWidth) { g.clip(); const w = sheet.naturalHeight; g.imageSmoothingQuality = 'high'; g.drawImage(sheet, n * w, 0, w, w, -h, -h, size, size); }
  else if (s.group === 'center') { const k = (size * 1.15) / 48; g.rotate(-Math.PI / 4); g.scale(k, k); g.translate(-24, -24); for (const [d, c] of PILL) { let p = paths.get(d); if (!p) paths.set(d, (p = new Path2D(d))); g.fillStyle = c; g.fill(p); } }
  else if (n < 0) {
    const d = symbolOf(s); let p = paths.get(d); if (!p) paths.set(d, (p = new Path2D(d)));
    const k = (size * 0.74) / 24; g.scale(k, k); g.translate(-12, -12); g.strokeStyle = '#fff'; g.lineWidth = size < 20 ? 2.8 : 2; g.lineCap = g.lineJoin = 'round'; g.stroke(p);
  }
  g.restore();
}

export interface Spot { x: number; y: number; size: number; fixed?: boolean }
/** Moves tiles that would lie over one another apart, each as little as it takes. */
export function spread<T extends Spot>(spots: T[]): T[] {
  for (let turn = 0; turn < 60; turn++) {
    let moved = false;
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
      const a = spots[i], b = spots[j], need = (a.size + b.size) / 2 + 6, dx = b.x - a.x, dy = b.y - a.y, ox = need - Math.abs(dx), oy = need - Math.abs(dy);
      if (ox <= 0.01 || oy <= 0.01) continue;
      moved = true; const flat = ox < oy, by = (flat ? ox : oy) * ((flat ? dx : dy) < 0 ? -1 : 1), share = a.fixed ? 0 : b.fixed ? 1 : 0.5, key = flat ? 'x' : 'y';
      a[key] -= by * share; b[key] += by * (1 - share);
    }
    if (!moved) break;
  }
  return spots;
}
