/** A small round map while the visitor is out in the city: the roads and the water, the exam centers (at the rim when they are further off),
 *  the businesses, the cars left standing, the way to wherever they are going, and the way they face, always upwards. It opens the big one. */
import { useEffect, useRef, useState } from 'react';
import { BOATS } from '../three/helm';
import { follow, toggleMap, useMap } from '../three/journey';
import { loose, SUPERCARS } from '../three/layout';
import { LOTS } from '../three/parking';
import { lengthOf, SIGHTS } from '../three/places';
import { abroad, inTheOpen, pose } from '../three/pose';
import { riding } from '../three/ride';
import { driving } from '../three/wheel';
import { sailing } from '../three/helm';
import { fetchLogos, spread, tile } from './logos';
import { arrow, drawLand, drawWay, type To } from './mapDrawing';

const SIZE = 210, SPAN = 190;   // pixels across, and metres from the middle to the rim
const PARKS = new Set(LOTS.map((l) => (l.of ? `center:${l.of.name}` : 'main')));

function draw(g: CanvasRenderingContext2D) {
  const k = SIZE / 2 / SPAN, r = SIZE / 2, me = { x: abroad.x, z: abroad.z }, cos = Math.cos(abroad.yaw), sin = Math.sin(abroad.yaw), { way, target } = useMap.getState();
  const to: To = (x, z) => { const dx = (x - me.x) * k, dz = (z - me.z) * k; return [r + dx * cos - dz * sin, r + dx * sin + dz * cos]; };
  g.clearRect(0, 0, SIZE, SIZE); g.save(); g.beginPath(); g.arc(r, r, r - 1, 0, 7); g.clip();
  g.fillStyle = '#20242b'; g.fillRect(0, 0, SIZE, SIZE);
  const R = SPAN * 1.45; drawLand(g, to, k, { x0: me.x - R, x1: me.x + R, z0: me.z - R, z1: me.z + R }); drawWay(g, to, way, 3.4);
  g.fillStyle = '#e9ebee'; for (const c of [...SUPERCARS.filter(loose), ...BOATS]) { const [x, y] = to(c.x, c.z); g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
  const near = SIGHTS.filter((s) => s.group !== 'center' && s !== target).map((s) => { const [x, y] = to(s.x, s.z); return { s, x, y, size: 17 }; }).filter((p) => Math.hypot(p.x - r, p.y - r) < r + 10);
  spread([{ x: r, y: r, size: 12, fixed: true }, ...near]); for (const p of near) tile(g, p.s, p.x, p.y, p.size);
  g.restore();
  for (const s of [...SIGHTS.filter((c) => c.group === 'center'), ...(target ? [target] : [])]) {
    let [x, y] = to(s.x, s.z); const d = Math.hypot(x - r, y - r), most = r - 9; if (d > most) { x = r + ((x - r) / d) * most; y = r + ((y - r) / d) * most; }
    tile(g, s, x, y, d > most && s !== target ? 14 : 20, s === target);
    if (s !== target && PARKS.has(s.id) && d <= most) { g.fillStyle = '#1558b0'; g.beginPath(); g.roundRect(x + 12, y - 6, 12, 12, 2.5); g.fill(); g.fillStyle = '#fff'; g.font = '700 10px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('P', x + 18, y + 0.5); }
  }
  arrow(g, r, r, 0, 1);
}
export function CityMap({ touch }: { touch: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null), [near, setNear] = useState<string | null>(null);
  useEffect(() => {
    let n = 0;
    const look = () => {
      if (pose.level || !(inTheOpen() || driving() || riding() || sailing())) { setNear(null); return; }
      if (n++ % 8 === 0) follow();
      const { target, way } = useMap.getState(), far = (d: number) => (d < 1000 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1)} km`);
      if (target) setNear(`${target.name} · ${far(lengthOf(way))}`);
      else { const [d, s] = SIGHTS.map((c) => [Math.hypot(c.x - abroad.x, c.z - abroad.z), c] as const).reduce((a, b) => (b[0] < a[0] ? b : a)); setNear(`${s.name}${PARKS.has(s.id) ? ' (parking)' : ''} · ${far(d)}`); }
      const g = canvas.current?.getContext('2d'); if (g) draw(g);
    };
    const c = canvas.current, scale = Math.min(2, window.devicePixelRatio || 1); if (c) { c.width = c.height = SIZE * scale; c.getContext('2d')?.scale(scale, scale); }
    fetchLogos(); look(); const t = setInterval(look, 66); return () => clearInterval(t);
  }, []);
  return (
    <>
      <button className={near ? 'citymap' : 'citymap off'} aria-label="Open the map" onClick={() => toggleMap(true)}><canvas ref={canvas} style={{ width: SIZE, height: SIZE }} /><span>{near}{!touch && <kbd>M</kbd>}</span></button>
      {!near && touch && <button className="mapbutton" onClick={() => toggleMap(true)}>Map</button>}
    </>
  );
}
