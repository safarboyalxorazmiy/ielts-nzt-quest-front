/** The rooms' lamps. A material is made for a certain number of lights, and three makes every one of them anew when that number changes:
 *  hiding a room together with its lamps froze the picture for seconds at each door. So there are always the same few real lights, and
 *  they are lent to whichever lamps are near the visitor and in a room that is shown. */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { type Object3D, type PointLight, Vector3 } from 'three';

interface Entry { at: Object3D; color: string; intensity: () => number; distance: number; world: Vector3 }
const lamps = new Set<Entry>();
/** A lamp in a room, used as a point light would be. `intensity` may be a function, for one that changes. */
export function Lamp({ position, color = '#ffffff', intensity, distance }: { position: [number, number, number]; color?: string; intensity: number | (() => number); distance: number }) {
  const ref = useRef<Object3D>(null), now = useRef(intensity); now.current = intensity;
  useEffect(() => {
    const e: Entry = { at: ref.current!, color, intensity: () => (typeof now.current === 'function' ? now.current() : now.current), distance, world: new Vector3() };
    lamps.add(e); return () => { lamps.delete(e); };
  }, [color, distance]);
  return <object3D ref={ref} position={position} />;
}
const shown = (o: Object3D | null): boolean => !o || (o.visible && shown(o.parent));

/** The real lights. */
export function Lamps({ many }: { many: number }) {
  const lights = useRef<(PointLight | null)[]>([]), lent = useRef<(Entry | null)[]>([]), camera = useThree((s) => s.camera);
  useFrame(() => {
    const far = (e: Entry) => e.world.distanceTo(camera.position) - e.distance;
    const near = [...lamps].filter((e) => shown(e.at) && e.intensity() > 0 && far((e.at.getWorldPosition(e.world), e)) < 14).sort((a, b) => far(a) - far(b)).slice(0, many);
    const free = near.filter((e) => !lent.current.includes(e));
    for (let i = 0; i < many; i++) {
      const l = lights.current[i]; if (!l) continue;
      let e = lent.current[i] ?? null;
      if (!e || !near.includes(e)) e = lent.current[i] = free.shift() ?? null;
      l.intensity = e ? e.intensity() : 0;   // never hidden: that would change how many there are
      if (e) { l.position.copy(e.world); l.color.set(e.color); l.distance = e.distance; }
    }
  });
  return <>{Array.from({ length: many }, (_, i) => <pointLight key={i} ref={(l) => { lights.current[i] = l; }} intensity={0} decay={2} />)}</>;
}
