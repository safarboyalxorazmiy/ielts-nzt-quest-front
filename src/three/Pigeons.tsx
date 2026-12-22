/** Pigeons on the pavement: they strut and peck, fly up when somebody comes close, and settle again once it is quiet. */
import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { type BufferGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, InstancedMesh, MeshStandardMaterial, Object3D, SphereGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cityShown } from './Citizens';
import { under } from './cityLook';
import { parties } from './crowd';
import { GARDEN, GROUND } from './layout';
import { abroad, pose } from './pose';

const paint = (g: BufferGeometry, colour: (x: number, y: number, z: number) => string) => {
  g.deleteAttribute('uv'); const p = g.attributes.position, c = new Color(), out: number[] = [];
  for (let i = 0; i < p.count; i++) { c.set(colour(p.getX(i), p.getY(i), p.getZ(i))); out.push(c.r, c.g, c.b); }
  g.setAttribute('color', new Float32BufferAttribute(out, 3)); return g;
};
// facing +z; about 32 cm from beak to tail
const trunk = mergeGeometries([
  paint(new SphereGeometry(1, 20, 14).scale(0.058, 0.058, 0.115).rotateX(-0.3).translate(0, 0.135, 0), (_, y, z) => (z > 0.05 ? '#5d6470' : y > 0.13 ? '#8f959e' : '#a3a8af')),
  paint(new ConeGeometry(0.045, 0.15, 10).scale(1, 1, 0.3).rotateX(-1.75).translate(0, 0.105, -0.15), (_, __, z) => (z < -0.19 ? '#2b2e34' : '#878d96')),
  ...[-1, 1].map((s) => paint(new CylinderGeometry(0.004, 0.004, 0.09, 5).translate(s * 0.022, 0.045, 0.005), () => '#b5535a')), ...[-1, 1].map((s) => paint(new SphereGeometry(0.012, 6, 4).scale(1, 0.25, 1.9).translate(s * 0.022, 0.004, 0.014), () => '#b5535a')),
])!;
const headShape = mergeGeometries([   // from the base of the neck, so that it can peck
  paint(new CylinderGeometry(0.021, 0.04, 0.085, 12).rotateX(0.25).translate(0, 0.035, 0.012), (_, y) => (y > 0.03 ? '#3f6a62' : '#6a5678')), paint(new SphereGeometry(0.026, 14, 10).scale(1, 1, 1.15).translate(0, 0.088, 0.028), () => '#575d68'),
  paint(new ConeGeometry(0.007, 0.03, 6).rotateX(Math.PI / 2 + 0.2).translate(0, 0.082, 0.07), () => '#2a2a2c'), ...[-1, 1].map((s) => paint(new SphereGeometry(0.005, 6, 5).translate(s * 0.023, 0.093, 0.036), () => '#e06a2a')),
])!;
const wing = (s: number) => paint(new SphereGeometry(1, 16, 10).scale(0.1, 0.009, 0.06).translate(s * 0.1, 0, 0), (x, _, z) => (Math.abs(x) > 0.15 ? '#3a3d44' : z < -0.02 ? '#4a4e57' : '#9aa0a8'));

const FLOCKS = [{ x: 11.6, z: GARDEN.z0 - 1.5, n: 9, r: 1.3 }, { x: -13.4, z: GARDEN.z0 - 1.5, n: 6, r: 1.1 }];
interface Bird { hx: number; hz: number; x: number; y: number; z: number; yaw: number; tx: number; tz: number; next: number; peck: number; up: number; flock: number; vx: number; vz: number }   // up: seconds in the air, 0 on the ground
export function Pigeons() {
  const { birds, body, head, wings } = useMemo(() => {
    const birds: Bird[] = FLOCKS.flatMap((f, flock) => Array.from({ length: f.n }, (_, i) => { const a = i * 2.4, r = f.r * Math.sqrt((i + 0.5) / f.n), x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r * 0.6; return { hx: x, hz: z, x, y: 0, z, yaw: a, tx: x, tz: z, next: i * 0.4, peck: 0, up: 0, flock, vx: 0, vz: 0 }; }));
    const mat = under(new MeshStandardMaterial({ vertexColors: true, roughness: 0.65 })), make = (g: BufferGeometry) => { const m = new InstancedMesh(g, mat, birds.length); m.frustumCulled = false; return m; };
    return { birds, body: make(trunk), head: make(headShape), wings: [make(wing(-1)), make(wing(1))] };
  }, []);
  const o = useMemo(() => new Object3D(), []), base = useMemo(() => new Object3D(), []);
  useFrame(({ clock }, delta) => {
    if (!cityShown()) return;
    const dt = Math.min(delta, 0.05), t = clock.elapsedTime;
    const near = (x: number, z: number, d: number) => (pose.level === 0 && Math.hypot(abroad.x - x, abroad.z - z) < d) || parties.some((p) => Math.hypot(p.x - x, p.z - z) < d * 0.42);
    birds.forEach((b, i) => {
      if (!b.up && near(b.x, b.z, 2.1)) for (const q of birds) if (q.flock === b.flock && !q.up) { q.up = 0.001 + Math.random() * 0.02; const a = Math.atan2(q.x - abroad.x, q.z - abroad.z) + (Math.random() - 0.5) * 1.6; q.vx = Math.sin(a) * (2.2 + Math.random()); q.vz = Math.cos(a) * 1.4 + 1.2; q.next = 0; }
      if (b.up) {
        b.up += dt;
        const leaving = b.up < 7 || near(b.hx, b.hz, 3.4);
        if (leaving) { if (b.y < 9 + (i % 4)) b.y += (2.6 + (i % 3) * 0.4) * dt * Math.min(1, b.up * 2.5); const turn = 0.5 * dt * (i % 2 ? 1 : -1), c = Math.cos(turn), s = Math.sin(turn); if (b.up > 1.6) { const x = b.vx * c - b.vz * s; b.vz = b.vx * s + b.vz * c; b.vx = x; } }
        else { const dx = b.hx - b.x, dz = b.hz - b.z, d = Math.hypot(dx, dz) || 1, v = Math.min(3.6, 0.5 + d * 1.1); b.vx += ((dx / d) * v - b.vx) * dt * 2.4; b.vz += ((dz / d) * v - b.vz) * dt * 2.4; b.y += (Math.min(9, d * 0.55) - b.y) * dt * 1.6; if (d < 0.25 && b.y < 0.3) { b.up = 0; b.y = 0; b.tx = b.x; b.tz = b.z; } }
        b.x += b.vx * dt; b.z += b.vz * dt; b.yaw = Math.atan2(b.vx, b.vz);
      } else {
        b.y = 0;
        if (t > b.next) { b.next = t + 0.8 + Math.random() * 2.4; if (Math.random() < 0.5) { const f = FLOCKS[b.flock], a = Math.random() * 6.28, r = f.r * Math.random(); b.tx = f.x + Math.cos(a) * r; b.tz = f.z + Math.sin(a) * r * 0.6; } else b.peck = t; }
        const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz);
        if (d > 0.04) { const want = Math.atan2(dx, dz); b.yaw += Math.atan2(Math.sin(want - b.yaw), Math.cos(want - b.yaw)) * Math.min(1, dt * 7); b.x += (dx / d) * 0.32 * dt; b.z += (dz / d) * 0.32 * dt; }
      }
      const air = Math.min(1, b.up * 6), walking = !b.up && Math.hypot(b.tx - b.x, b.tz - b.z) > 0.04, p = t - b.peck, dip = !b.up && p < 0.9 ? Math.abs(Math.sin((p / 0.9) * Math.PI * 2)) : 0;
      base.position.set(b.x, GROUND + b.y, b.z); base.rotation.set(dip * 0.55 - air * 0.12, b.yaw, 0, 'YXZ'); base.updateMatrix(); body.setMatrixAt(i, base.matrix);
      const put = (m: InstancedMesh, x: number, y: number, z: number, rx: number, ry: number, rz: number, sx = 1) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.set(sx, 1, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix.premultiply(base.matrix)); };
      put(head, 0, 0.165, 0.075 + (walking ? Math.sin(t * 13 + i) * 0.014 : 0) + air * 0.03, dip * 1.3 + air * 0.8, 0, 0);
      const flap = Math.sin(t * 34 + i) * 0.95;
      [-1, 1].forEach((s, k) => (air > 0.1 ? put(wings[k], s * 0.035, 0.165, 0.01, 0, 0, s * flap, 1.35) : put(wings[k], s * 0.052, 0.155, 0.045, 0.2, s * 1.42, 0, 0.92)));
    });
    [body, head, ...wings].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  });
  return <>{[body, head, ...wings].map((m, i) => <primitive key={i} object={m} />)}</>;
}
