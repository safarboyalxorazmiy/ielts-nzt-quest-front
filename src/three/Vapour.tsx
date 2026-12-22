/** Breath in the cold: the people near the visitor breathe out little clouds, and waiting cars puff at the exhaust. */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Sprite, SpriteMaterial, Vector3 } from 'three';
import { puffMap } from './Cigarette';
import { athome, parties } from './crowd';
import { sky, useDay } from './day';
import { CITY, GROUND, inStreet, MANHOLES } from './layout';
import { abroad, pose } from './pose';
import { about, placeOf } from './roadRules';
import { isGuest, whereabouts as places } from './guest';

const N = 84, NEAR = 13;
export function Vapour({ people }: { people: number }) {
  const puffs = useMemo(() => {
    const maps = [5, 6, 7].map(puffMap);
    return Array.from({ length: N }, (_, i) => { const sprite = new Sprite(new SpriteMaterial({ map: maps[i % 3], transparent: true, depthWrite: false })); sprite.visible = false; return { sprite, v: new Vector3(), age: 0, life: 1, from: 0, to: 0, thick: 0 }; });
  }, []);
  const s = useRef({ next: 0, due: [] as number[], smoke: [] as number[], steam: [] as number[] });
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05), t = clock.elapsedTime, dark = sky(useDay.getState().h).dark;
    const emit = (x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, from: number, to: number, thick: number) => {
      const q = puffs[s.current.next]; s.current.next = (s.current.next + 1) % N;
      q.sprite.position.set(x, y, z); q.v.set(vx, vy, vz); q.age = 0; q.life = life; q.from = from; q.to = to; q.thick = thick; q.sprite.visible = true; q.sprite.material.rotation = Math.random() * 6.28;
    };
    if (pose.level === 0 && (inStreet(abroad.x, abroad.z) || !athome(abroad))) {
      parties.slice(0, people).flatMap((p) => places(p).map((q, n) => ({ ...q, tall: p.who[n] > 3 ? 1.62 : 1.5, riding: isGuest(p, n)?.phase === 'in' }))).forEach((q, i) => {
        if (Math.hypot(q.x - abroad.x, q.z - abroad.z) > NEAR || q.riding) return;
        const cycle = (t + i * 1.37) % 3.4;
        if (cycle > 0.7 || t < (s.current.due[i] ?? 0)) return;
        s.current.due[i] = t + 0.13;
        const fx = Math.sin(q.yaw), fz = Math.cos(q.yaw);
        emit(q.x + fx * 0.17, GROUND + q.tall, q.z + fz * 0.17, fx * 0.42 + (Math.random() - 0.5) * 0.08, 0.02, fz * 0.42 + (Math.random() - 0.5) * 0.08, 1.1, 0.04, 0.3, 0.3);
      });
      MANHOLES.slice(0, 3).forEach((m, i) => {   // the city's heating mains, steaming through the covers
        if (Math.hypot(m.x - abroad.x, m.z - abroad.z) > 30 || t < (s.current.steam[i] ?? 0)) return;
        s.current.steam[i] = t + 0.3 + Math.random() * 0.2;
        emit(m.x + (Math.random() - 0.5) * 0.4, m.y + 0.1, m.z + (Math.random() - 0.5) * 0.4, 0.1, 0.75, 0, 3.4, 0.25, 1.7, 0.2);
      });
      about.forEach((c, i) => {
        if (c.v > 1.5 || t < (s.current.smoke[i] ?? 0)) return;
        const { x, z, yaw } = placeOf(c), fx = Math.sin(yaw), fz = Math.cos(yaw), back = c.long / 2 + 0.05;
        if (Math.hypot(x - abroad.x, z - abroad.z) > 18) return;
        s.current.smoke[i] = t + 0.2 + Math.random() * 0.12;
        emit(x - fx * back - fz * 0.5, CITY.road + 0.27, z - fz * back + fx * 0.5, -fx * 0.5, 0.05, -fz * 0.5 + 0.1, 1.9, 0.07, 0.7, 0.24);
      });
    }
    const tone = 0.95 - 0.45 * dark;
    for (const q of puffs) {
      if (!q.sprite.visible) continue;
      const k = (q.age += dt) / q.life;
      if (k >= 1) { q.sprite.visible = false; continue; }
      q.v.multiplyScalar(Math.exp(-1.8 * dt)); q.v.y += 0.16 * dt; q.v.x += 0.06 * dt;
      q.sprite.position.addScaledVector(q.v, dt); q.sprite.scale.setScalar(q.from + (q.to - q.from) * Math.sqrt(k));
      q.sprite.material.opacity = q.thick * Math.min(1, k * 7) * (1 - k); q.sprite.material.color.setRGB(tone, tone, tone * 1.04);
    }
  });
  return <>{puffs.map((q, i) => <primitive key={i} object={q.sprite} />)}</>;
}
