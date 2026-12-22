/** A small round map while the visitor is out in the city: the roads, the exam centers (at the rim when they are further off), the cars
 *  left standing, and the way they face, always upwards. Under it, the nearest center and how far it is. */
import { useEffect, useRef, useState } from 'react';
import { AVENUES, BRANCHES, FRONT_DOOR, outdoors, ROAD_HALF, STREETS, SUPERCARS, WORLD } from '../three/layout';
import { LOTS } from '../three/parking';
import { pose } from '../three/pose';
import { driving } from '../three/wheel';
import { riding } from '../three/ride';

const SIZE = 148, SPAN = 190;   // pixels across, and metres from the middle to the rim
const CENTERS = [{ name: 'Main center', x: FRONT_DOOR.x, z: FRONT_DOOR.z, park: false }, ...BRANCHES.map((b) => ({ name: b.name, x: FRONT_DOOR.x + b.dx, z: FRONT_DOOR.z + b.dz, park: LOTS.some((l) => l.of === b) }))];

function draw(g: CanvasRenderingContext2D) {
  const k = SIZE / 2 / SPAN, r = SIZE / 2, cos = Math.cos(pose.yaw), sin = Math.sin(pose.yaw);
  const to = (x: number, z: number): [number, number] => { const dx = (x - pose.x) * k, dz = (z - pose.z) * k; return [r + dx * cos - dz * sin, r + dx * sin + dz * cos]; };
  g.clearRect(0, 0, SIZE, SIZE); g.save(); g.beginPath(); g.arc(r, r, r - 1, 0, 7); g.clip();
  g.fillStyle = '#20242b'; g.fillRect(0, 0, SIZE, SIZE);
  g.strokeStyle = '#6d747e'; g.lineWidth = ROAD_HALF * 2 * k; g.beginPath();
  for (const z of AVENUES) { g.moveTo(...to(-WORLD, z)); g.lineTo(...to(WORLD, z)); }
  for (const x of STREETS) { g.moveTo(...to(x, -WORLD)); g.lineTo(...to(x, WORLD)); }
  g.stroke();
  g.fillStyle = '#e9ebee'; for (const c of SUPERCARS) { const [x, y] = to(c.x, c.z); g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
  g.restore();
  for (const c of CENTERS) {
    let [x, y] = to(c.x, c.z); const d = Math.hypot(x - r, y - r), most = r - 9; if (d > most) { x = r + ((x - r) / d) * most; y = r + ((y - r) / d) * most; }
    g.fillStyle = '#c4141d'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, d > most ? 4 : 6, 0, 7); g.fill(); g.stroke();
    if (c.park && d <= most) { g.fillStyle = '#1558b0'; g.beginPath(); g.roundRect(x + 7, y - 6, 12, 12, 2.5); g.fill(); g.fillStyle = '#fff'; g.font = '700 10px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('P', x + 13, y + 0.5); }
  }
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(r, r - 7); g.lineTo(r + 5, r + 6); g.lineTo(r, r + 3); g.lineTo(r - 5, r + 6); g.fill();
}
export function CityMap() {
  const canvas = useRef<HTMLCanvasElement>(null), [near, setNear] = useState<string | null>(null);
  useEffect(() => {
    const look = () => {
      if (pose.level || !(outdoors(pose.x, pose.z) || driving() || riding())) { setNear(null); return; }
      const [d, name] = CENTERS.map((c) => [Math.hypot(c.x - pose.x, c.z - pose.z), c.name + (c.park ? ' (parking)' : '')] as const).reduce((a, b) => (b[0] < a[0] ? b : a));
      setNear(`${name} · ${Math.round(d / 10) * 10} m`);
      const g = canvas.current?.getContext('2d'); if (g) draw(g);
    };
    const c = canvas.current, scale = Math.min(2, window.devicePixelRatio || 1); if (c) { c.width = c.height = SIZE * scale; c.getContext('2d')?.scale(scale, scale); }
    look(); const t = setInterval(look, 66); return () => clearInterval(t);
  }, []);
  return <div className={near ? 'citymap' : 'citymap off'} aria-hidden={!near}><canvas ref={canvas} style={{ width: SIZE, height: SIZE }} /><span>{near}</span></div>;
}
