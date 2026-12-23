/** The Lamborghini and the Ferrari, in the car park by the garden until somebody drives them off (wheel.ts) (CC BY 4.0, see LICENSES/Supercars-CC-BY.txt). */
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { Group, Mesh, MeshStandardMaterial, Object3D } from 'three';
import { ASSETS } from './assets';
import { reflecting } from './cityAir';
import { under } from './cityLook';
import { M } from './finishes';
import { type Supercar as Car, SUPERCARS } from './layout';
import { abroad, inTheOpen, pose } from './pose';
import { FLAT, Sheet } from './shapes';
import { Zone } from './stage';
import { useWheel } from './wheel';
import { coatOf, putOn } from './Citizens';
import { guestNow, useGuest } from './guest';
import { HumanAvatar } from './HumanAvatar';

/** Whoever has been given a lift, in the passenger's seat: hips where the seat is, leaning back against it. The women's recorded sitting
 *  (0–3) leans back by itself, the men's forward, so they are tipped by different amounts to come to the same recline,
 *  and a woman's hips go a little further up and ahead to keep her back out of the seat's. */
const SITS = { woman: { lean: -0.04, up: 0.04, ahead: 0.1 }, man: { lean: -0.34, up: 0, ahead: 0 } } as const;
const SEAT = { seat: 41, x: 0, z: 0.62, rot: Math.PI, side: 1 } as const;
const HIPS = { lamborghini: [-0.37, 0.3, -0.12], ferrari: [-0.36, 0.36, -0.08] } as const;
export function Rider({ hips }: { hips: readonly [number, number, number] }) {
  const g = guestNow();
  const who = useMemo(() => (g ? { n: g.party.who[g.n], coat: coatOf(g.party, g.n) } : null), [g]), wear = useMemo(() => (body: Object3D) => { if (who) putOn(body as never, who.coat); }, [who]);
  if (!who) return null;
  const sits = SITS[who.n < 4 ? 'woman' : 'man'];
  return <group position={[hips[0], hips[1] + sits.up, hips[2] + sits.ahead]} rotation-x={sits.lean}><group position-y={-0.65}><HumanAvatar station={SEAT} avatar={who.n} url={ASSETS.walker(who.n)} wear={wear} headset={false} examiner /></group></group>;
}
const dressed = new WeakSet<object>(), PANES = ['Window_Glass', 'Glass_Gray'];
function Supercar({ car }: { car: Car }) {
  const make = car.name === 'ferrari' ? 'ferrari' : 'lamborghini', { scene } = useGLTF(ASSETS.supercar(make));
  const panes = useMemo(() => {
    const out = new Set<MeshStandardMaterial>();
    scene.traverse((o) => { const m = (o as Mesh).material as MeshStandardMaterial | undefined; if (m && PANES.includes(m.name)) out.add(m); });
    return [...out].map((m) => ({ m, tint: m.opacity }));
  }, [scene]);
  useMemo(() => {
    if (dressed.has(scene)) return;
    dressed.add(scene);
    const seen = new Set<MeshStandardMaterial>();
    scene.traverse((o) => { const m = o as Mesh; if (m.isMesh) seen.add(m.material as MeshStandardMaterial); });
    seen.forEach((m) => { under(m, `#${m.color.getHexString()}`); reflecting(m, m.transparent ? 1.3 : 1); if (m.transparent) m.depthWrite = false; });
  }, [scene]);
  const root = useRef<Group>(null), rider = useGuest((s) => s.phase === 'in'), driven = useWheel((s) => s.car !== null && SUPERCARS[s.car] === car);
  useEffect(() => { car.ready = true; return () => { car.ready = false; }; }, [car]);
  useFrame(() => { root.current?.position.set(car.x, car.y, car.z); root.current?.rotation.set(car.pitch, car.yaw, 0, 'YXZ');
    const { car: mine } = useWheel.getState(), inside = mine !== null && SUPERCARS[mine] === car;
    panes.forEach(({ m, tint }) => { m.opacity = inside ? 0.07 : tint; m.envMapIntensity = inside ? 0.25 : 1.3; });   // the glass is dark from outside, clear from the driver's seat
  });
  return (
    <group ref={root}>
      <primitive object={scene} />
      {rider && driven && <Suspense fallback={null}><Rider hips={HIPS[make]} /></Suspense>}
      <Sheet at={[0, 0.014, 0]} size={[2.7, 5.5]} mat={M.contact} turn={FLAT} />
    </group>
  );
}
/** They are large files: fetched when the visitor first comes out of doors (or up to the roof), and drawn only from near enough to be worth it. */
export function Supercars() {
  const [wanted, want] = useState(false);
  useFrame(() => { if (!wanted && (pose.level === 1 || inTheOpen())) want(true); });
  return wanted ? <>{SUPERCARS.filter((c) => c.name !== 'parked').map((c) => <Zone key={c.name} seen={() => Math.hypot(abroad.x - c.x, abroad.z - c.z) < 60}><Suspense fallback={null}><Supercar car={c} /></Suspense></Zone>)}</> : null;
}
