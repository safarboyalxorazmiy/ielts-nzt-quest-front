/** What the two maps, the small round one and the big one, draw alike: land, sea, roads and buildings, through `to`, city metres to pixels. */
import { AVENUES, BUILDINGS, LAKE, PARK, PIERS, ROAD_HALF, SAND, shoreX, STREETS } from '../three/layout';
import type { Group } from '../three/places';

export const TINT: Record<Group, string> = { center: '#c4141d', food: '#c0702a', shop: '#2f7a5a', service: '#3b5a94', car: '#5c6672', water: '#1d7f93' };
export type To = (x: number, z: number) => [number, number];
/** `k`: pixels to a metre; `view`: the stretch of the city that shows. */
export function drawLand(g: CanvasRenderingContext2D, to: To, k: number, view: { x0: number; x1: number; z0: number; z1: number }) {
  const area = (at: (z: number) => number) => { const step = Math.max(6, (view.z1 - view.z0) / 90); g.beginPath(); g.moveTo(...to(view.x1 + 50, view.z0 - step)); for (let z = view.z0 - step; z <= view.z1 + step; z += step) g.lineTo(...to(at(z), z)); g.lineTo(...to(view.x1 + 50, view.z1 + step)); g.closePath(); g.fill(); };
  const box = (b: { minX: number; maxX: number; minZ: number; maxZ: number }) => { g.beginPath(); g.moveTo(...to(b.minX, b.minZ)); g.lineTo(...to(b.maxX, b.minZ)); g.lineTo(...to(b.maxX, b.maxZ)); g.lineTo(...to(b.minX, b.maxZ)); g.closePath(); g.fill(); };
  g.fillStyle = '#2b4038'; box(PARK);
  if (view.x1 > SAND) { g.fillStyle = '#a58f66'; area(() => SAND); g.fillStyle = '#1f4a5e'; area(shoreX); }
  g.fillStyle = '#1f4a5e'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; g.lineTo(...to(LAKE.x + Math.cos(a) * LAKE.a, LAKE.z + Math.sin(a) * LAKE.b)); } g.fill();
  g.fillStyle = '#8d7455'; PIERS.forEach(box);
  g.fillStyle = '#3a4049'; for (const b of BUILDINGS) if (b.maxX > view.x0 && b.minX < view.x1 && b.maxZ > view.z0 && b.minZ < view.z1) box(b);
  g.strokeStyle = '#7b828d'; g.lineWidth = Math.max(1.5, ROAD_HALF * 2 * k); g.beginPath();
  for (const z of AVENUES) { g.moveTo(...to(view.x0 - 50, z)); g.lineTo(...to(view.x1 + 50, z)); }
  for (const x of STREETS) { g.moveTo(...to(x, view.z0 - 50)); g.lineTo(...to(x, view.z1 + 50)); }
  g.stroke();
}
export function drawWay(g: CanvasRenderingContext2D, to: To, way: { x: number; z: number }[], wide: number) {
  if (way.length < 2) return;
  g.lineJoin = g.lineCap = 'round'; g.beginPath(); way.forEach((p, i) => (i ? g.lineTo(...to(p.x, p.z)) : g.moveTo(...to(p.x, p.z))));
  g.strokeStyle = 'rgba(12,16,22,.7)'; g.lineWidth = wide + 3; g.stroke(); g.strokeStyle = '#f3c873'; g.lineWidth = wide; g.stroke();
}
export function arrow(g: CanvasRenderingContext2D, x: number, y: number, yaw: number, size: number) {
  g.save(); g.translate(x, y); g.rotate(-yaw); g.scale(size, size); g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 6); g.lineTo(0, 3); g.lineTo(-5, 6); g.closePath(); g.fillStyle = '#fff'; g.strokeStyle = '#12161c'; g.lineWidth = 1.4; g.stroke(); g.fill(); g.restore();
}
