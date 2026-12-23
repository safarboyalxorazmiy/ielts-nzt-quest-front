/** The inside of the car the visitor has taken from a car park, and whoever rides along: there only while they sit in it. */
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Suspense, useMemo, useRef } from 'react';
import type { Group, Mesh, MeshStandardMaterial } from 'three';
import { ASSETS } from './assets';
import { FITS } from './cabins';
import { under } from './cityLook';
import { useGuest } from './guest';
import { SUPERCARS, type Supercar } from './layout';
import { Rider } from './Supercars';
import { useWheel } from './wheel';

const dimmed = new WeakSet<object>();
function Inside({ car }: { car: Supercar }) {
  const fit = FITS[car.model!], { scene } = useGLTF(ASSETS.cabin(fit.cabin)), root = useRef<Group>(null), rider = useGuest((s) => s.phase === 'in'), { eye } = fit;
  useMemo(() => { if (dimmed.has(scene)) return; dimmed.add(scene); const all = new Set<MeshStandardMaterial>(); scene.traverse((o) => { const m = o as Mesh; if (m.isMesh) all.add(m.material as MeshStandardMaterial); }); all.forEach((m) => under(m, `#${m.color.getHexString()}`)); }, [scene]);
  useFrame(() => { root.current?.position.set(car.x, car.y, car.z); root.current?.rotation.set(car.pitch, car.yaw, 0, 'YXZ'); });
  return (
    <group ref={root}>
      <group position={fit.at} scale={fit.scale}><primitive object={scene} /></group>
      {rider && <Suspense fallback={null}><Rider hips={[-eye.x, eye.y - 0.68, eye.z + 0.06]} /></Suspense>}
    </group>
  );
}
export function CabinNow() {
  const car = useWheel((s) => (s.car === null ? null : SUPERCARS[s.car]));
  return car && car.model !== undefined ? <Suspense fallback={null}><Inside key={car.id} car={car} /></Suspense> : null;
}
