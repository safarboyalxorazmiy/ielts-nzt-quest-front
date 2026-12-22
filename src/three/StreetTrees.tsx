/** Bare winter trees along both pavements, each branch dusted with snow, in iron grilles. Grown once by rule: a trunk that forks and
 *  forks again, thinner and more crooked each time. */
import { useMemo } from 'react';
import { BufferGeometry, Color, Float32BufferAttribute, MeshStandardMaterial, RingGeometry, Vector3 } from 'three';
import { under } from './cityLook';
import { Many } from './Garden';
import { GROUND, STREET_TREES } from './layout';

/** `far`: the same tree without its finest twigs, for where they could not be told apart. */
export function grow(seed: number, far = false): BufferGeometry {
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), at: number[] = [], normal: number[] = [], colour: number[] = [], index: number[] = [];
  const bark = new Color('#5c5148'), pale = new Color('#8d8478'), snow = new Color('#eef2f8'), c = new Color(), n = new Vector3(), side = new Vector3(), up = new Vector3();
  const limb = (from: Vector3, way: Vector3, long: number, thick: number, depth: number) => {
    const sides = depth < 1 ? 10 : depth < 3 ? 6 : 3, steps = depth < 2 ? 6 : depth < 4 ? 3 : 2, p = from.clone(), d = way.clone().normalize(), nodes: [Vector3, Vector3, number][] = [];
    side.set(1, 0, 0).cross(d).lengthSq() < 0.01 ? side.set(0, 0, 1) : side.set(1, 0, 0).cross(d); const s0 = side.clone().normalize();
    for (let i = 0; i <= steps; i++) {
      const k = i / steps, w = thick * (1 - 0.42 * k) * (depth === 0 && i === 0 ? 1.45 : 1), first = at.length / 3;
      nodes.push([p.clone(), d.clone(), w]);
      s0.addScaledVector(d, -s0.dot(d)).normalize(); up.copy(d).cross(s0);
      for (let j = 0; j < sides; j++) {
        const a = (j / sides) * Math.PI * 2; n.copy(s0).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
        const lies = Math.max(0, n.y - 0.25) * (1 - Math.abs(d.y) * 0.75) * (depth ? 1.7 : 0.4);   // snow lies along the top of what is not too steep
        at.push(p.x + n.x * w, p.y + n.y * w + lies * Math.min(0.022, w * 0.9), p.z + n.z * w); normal.push(n.x, n.y, n.z);
        c.copy(bark).lerp(pale, r() * 0.6).multiplyScalar(0.85 + r() * 0.3).lerp(snow, Math.min(1, lies * 1.6)); colour.push(c.r, c.g, c.b);
        if (i < steps) { const b = first + ((j + 1) % sides), q = first + j; index.push(q, b, q + sides, b, b + sides, q + sides); }
      }
      p.addScaledVector(d, long / steps);
      const bend = depth ? 0.2 : 0.05; d.x += (r() - 0.5) * bend; d.z += (r() - 0.5) * bend; d.y += depth > 1 ? 0.05 : 0.02; d.normalize();
    }
    if (depth >= (far ? 3 : 5)) return;
    const kids = depth === 0 ? 5 : depth === 4 ? 2 : 3;
    for (let i = 0; i < kids; i++) {
      const [q, dir, w] = nodes[Math.min(steps, Math.max(1, Math.round(steps * (depth === 0 ? 0.62 + 0.38 * (i / (kids - 1)) : 0.35 + 0.65 * ((i + 1) / kids)))))], lean = 0.42 + r() * 0.42, turn = i * 2.4 + r() * 1.2 + depth;
      const out = new Vector3(Math.cos(turn), 0, Math.sin(turn)); out.addScaledVector(dir, -out.dot(dir)).normalize();
      limb(q, dir.clone().multiplyScalar(Math.cos(lean)).addScaledVector(out, Math.sin(lean)).add(new Vector3(0, 0.1, 0)), long * (depth === 0 ? 0.62 : 0.7) * (0.8 + r() * 0.35), w * (i === kids - 1 ? 0.78 : 0.6), depth + 1);
    }
  };
  limb(new Vector3(0, -0.05, 0), new Vector3((r() - 0.5) * 0.06, 1, (r() - 0.5) * 0.06), 2.7, 0.1, 0);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(at, 3)); g.setAttribute('normal', new Float32BufferAttribute(normal, 3)); g.setAttribute('color', new Float32BufferAttribute(colour, 3)); g.setIndex(index);
  return g;
}
export const wood = under(new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
const iron = under(new MeshStandardMaterial({ color: '#4a4643', roughness: 1 }), '#4a4643');
const grille = new RingGeometry(0.12, 0.62, 28, 1).rotateX(-Math.PI / 2);

export function StreetTrees({ touch }: { touch: boolean }) {
  const kinds = useMemo(() => [11, 29].flatMap((s) => [grow(s), grow(s, true)]), []);
  const at = useMemo(() => kinds.map((_, k) => STREET_TREES.map((t, i) => ({ ...t, i })).filter((t) => t.i % 2 === k >> 1 && (Math.abs(t.x - 5) > (touch ? 24 : 44) ? 1 : 0) === k % 2 && !(touch && Math.abs(t.x) > 65)).map((t) => ({ p: [t.x, GROUND, t.z] as [number, number, number], r: [0, t.i * 1.05 + k, 0] as [number, number, number], s: [0.95 + (t.i % 3) * 0.09, 0.95 + ((t.i * 2) % 3) * 0.1, 0.95 + (t.i % 3) * 0.09] as [number, number, number] }))), [kinds, touch]);
  return (
    <>
      {kinds.map((g, k) => <Many key={k} geometry={g} material={wood} at={at[k]} />)}
      <Many geometry={grille} material={iron} at={useMemo(() => STREET_TREES.map((t) => ({ p: [t.x, GROUND + 0.012, t.z] as [number, number, number] })), [])} />
    </>
  );
}
