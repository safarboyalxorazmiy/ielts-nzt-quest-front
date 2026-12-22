/** What the street's kitchens hand over: a burger and a piece of fried chicken, made of a few turned shapes each. */
import { BoxGeometry, type BufferGeometry, CylinderGeometry, LatheGeometry, type Material, MeshStandardMaterial, SphereGeometry, SplineCurve, Vector2 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const turned = (...p: [number, number][]) => new LatheGeometry(p.map(([r, y]) => new Vector2(r, y)), 40);
/** The same, but the outline is a smooth curve through the points. */
const smooth = (...p: [number, number][]) => new LatheGeometry(new SplineCurve(p.map(([r, y]) => new Vector2(r, y))).getPoints(60).map((v) => new Vector2(Math.max(v.x, 0.0001), v.y)), 64);
const flat = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g);
const join = (parts: BufferGeometry[][]) => mergeGeometries(parts.map((p) => mergeGeometries(p.map(flat))!), true)!;
/** Pushes a surface in and out a little, so that it looks cooked rather than turned. */
const rough = (g: BufferGeometry, by: number, scale: number) => {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * scale, y = p.getY(i) * scale, z = p.getZ(i) * scale;
    const k = 1 + by * (Math.sin(x * 3.1 + y * 5.3) * Math.sin(z * 4.7 - y * 2.9) + 0.6 * Math.sin(x * 9.7 + z * 8.3) * Math.sin(y * 11.1 + x * 4));
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
};
const mat = (color: string, roughness: number) => new MeshStandardMaterial({ color, roughness, transparent: true });

export interface Meal { geometry: BufferGeometry; material: Material[] }
function burger(): Meal {
  const bun = (y: number) => turned([0.0001, y], [0.044, y], [0.048, y + 0.004], [0.048, y + 0.011], [0.045, y + 0.014], [0.0001, y + 0.014]);
  const top = turned([0.0001, 0.018], [0.047, 0.018], [0.05, 0.023], [0.049, 0.031], [0.043, 0.041], [0.03, 0.049], [0.014, 0.053], [0.0001, 0.054]);
  const patty = (y: number) => rough(turned([0.0001, y], [0.046, y], [0.05, y + 0.004], [0.047, y + 0.009], [0.0001, y + 0.009]), 0.03, 90);
  const seeds = Array.from({ length: 46 }, (_, i) => {
    const a = i * 2.4, r = 0.042 * Math.sqrt((i + 0.5) / 46), y = 0.054 - 0.0125 * (r / 0.043) ** 2.4;
    return new SphereGeometry(0.0016, 6, 5).scale(1.5, 0.6, 1).rotateY(a * 3).translate(Math.cos(a) * r, y, Math.sin(a) * r);
  });
  const leaf = (y: number) => { const g = turned([0.03, y], [0.05, y + 0.001], [0.0545, y - 0.001]), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) > 0.04) p.setY(i, p.getY(i) + 0.0026 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 13)); g.computeVertexNormals(); return g; };
  const cheese = (y: number, turn: number) => new BoxGeometry(0.084, 0.002, 0.084).rotateY(turn).translate(0, y, 0);
  return {
    geometry: join([[bun(-0.034), bun(-0.011).scale(0.98, 1, 0.98), top], [patty(-0.0195), patty(0.005)], [leaf(-0.021), leaf(0.0165)], [cheese(-0.01, 0.4), cheese(0.0145, 1.1)], seeds]),
    material: [mat('#c98439', 0.55), mat('#4a2a18', 0.85), Object.assign(mat('#7fae3c', 0.6), { side: 2 }), mat('#f0a92b', 0.45), mat('#f2e2ba', 0.7)],
  };
}
function chicken(): Meal {
  const meat = rough(smooth([0.0001, 0.074], [0.016, 0.071], [0.03, 0.06], [0.037, 0.043], [0.036, 0.024], [0.027, 0.004], [0.017, -0.016], [0.012, -0.03], [0.0001, -0.033]), 0.05, 190);
  const bone = [new CylinderGeometry(0.0052, 0.0058, 0.04, 14).translate(0, -0.048, 0), ...[-1, 1].map((s) => new SphereGeometry(0.0085, 14, 10).translate(s * 0.0055, -0.069, 0))];
  return { geometry: join([[meat], bone]), material: [mat('#b0641f', 0.72), mat('#ecdfc6', 0.6)] };
}
export const meals = () => [burger(), chicken()];
