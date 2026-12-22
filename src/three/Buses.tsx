/** The city's green and white buses. roadRules.ts drives them and has them stand at their stops; here they are drawn. The model is made by
 *  scripts/build_bus.mjs: one shape for each finish, and its wheels apart. */
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { type BufferGeometry, DoubleSide, type Group, LatheGeometry, type Material, type Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Vector2 } from 'three';
import { ASSETS } from './assets';
import { BusInside } from './BusInside';
import { cityShown } from './Citizens';
import { reflecting } from './cityAir';
import { under } from './cityLook';
import { sky, useDay } from './day';
import { M } from './finishes';
import { CITY, LANES, rise } from './layout';
import { slope } from './Traffic';
import { pose } from './pose';
import { useRide } from './ride';
import { cars } from './roadRules';
import { FLAT, type P3, Sheet } from './shapes';
import { busNumber } from './shopSigns';

const HALF = 1.25;
const coat = (color: string) => reflecting(under(new MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.08, side: DoubleSide }), color), 0.8);
const plain = (color: string, roughness: number, metalness = 0) => under(new MeshStandardMaterial({ roughness, metalness, side: DoubleSide }), color);
const glass = reflecting(new MeshStandardMaterial({ color: '#10181b', roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.5, depthWrite: false }), 1.3);
const lamp = new MeshStandardMaterial({ color: '#fff4dd', emissive: '#ffe6b8', emissiveIntensity: 0.2 }), tail = new MeshStandardMaterial({ color: '#6d0a0e', emissive: '#ff1410', roughness: 0.25 });
const inner = plain('#a9aeac', 0.8), seat = plain('#1f7a4d', 0.8), floor = plain('#4a4f55', 0.85), within = [inner, seat, floor];
for (const m of within) m.emissive.set('#ffe9c8');
const FINISH: Record<string, Material> = {
  white: coat('#eff1f0'), green: coat('#17704a'), dark: coat('#0f5236'), trim: plain('#141517', 0.7), metal: reflecting(plain('#b4b8bb', 0.3, 0.9), 1), glass, lamp, tail, amber: plain('#d9731a', 0.3), inner, seat, floor,
};
const tyre = plain('#17181a', 0.9), rim = reflecting(plain('#b9bcbe', 0.5, 0.35), 0.5);
/** A tyre turned about its axle (x), `wide` across. */
const tyreOf = (r: number, wide: number) => new LatheGeometry([[0.57, -0.5], [0.6, -0.5], [0.8, -0.52], [0.95, -0.46], [1, -0.36], [1, 0.36], [0.95, 0.46], [0.8, 0.52], [0.6, 0.5], [0.57, 0.5]].map(([a, b]) => new Vector2(a * r, b * wide)), 48).rotateZ(Math.PI / 2);

interface Shape { geometry: BufferGeometry; at: P3; turn: Mesh['quaternion']; size: Mesh['scale'] }
interface Wheel { at: P3; radius: number; wide: number }
export function Buses() {
  const aboard = useRide((s) => s.bus), { scene } = useGLTF(ASSETS.bus), h = useDay((d) => d.h);
  const buses = useMemo(() => cars.filter((c) => c.kind === 2), []), roots = useRef<(Group | null)[]>([]), hulls = useRef<(Group | null)[]>([]);
  const number = useMemo(() => new MeshStandardMaterial({ map: busNumber(), emissiveMap: busNumber(), emissive: '#ffffff', emissiveIntensity: 1.1, roughness: 0.4 }), []);
  const { body, wheels } = useMemo(() => {
    const shape = (name: string): Shape => { const m = scene.getObjectByName(name) as Mesh; return { geometry: m.geometry, at: m.position.toArray() as P3, turn: m.quaternion, size: m.scale }; };
    return {
      body: Object.keys(FINISH).map((name) => ({ name, ...shape(name) })),
      wheels: ['wheel-front', 'wheel-back'].flatMap((name) => { const { at, radius, wide } = scene.getObjectByName(name)!.userData as Wheel, round = tyreOf(radius, wide); return [1, -1].map((s) => ({ name, s, radius, at: [at[0] * s, at[1], at[2]] as P3, round, rim: shape(name) })); }),
    };
  }, [scene]);
  useEffect(() => { const dark = sky(h).dark; within.forEach((m) => { m.emissiveIntensity = 0.03 + 0.3 * dark; }); lamp.emissiveIntensity = 0.2 + 1.6 * dark; tail.emissiveIntensity = 0.15 + 0.9 * dark; }, [h]);
  useFrame(({ clock }) => {
    if (!cityShown()) return;
    buses.forEach((c, i) => {
      const g = roots.current[i], hull = hulls.current[i]; if (!g || !hull) return;
      const { z, dir } = LANES[c.lane];
      g.position.set(c.x, CITY.road + rise(c.x, z), z); g.rotation.set(slope(c.x, z, (dir * Math.PI) / 2), (dir * Math.PI) / 2, 0, 'YXZ');
      hull.position.y = Math.sin(clock.elapsedTime * 19 + i) * 0.0016;   // the engine turning over
      hull.rotation.z += ((c.stood > 0 ? -0.018 : 0) - hull.rotation.z) * 0.05;   // it kneels to the kerb while people get on
      // from a seat in it only BusInside is seen; this one comes back as the visitor steps out
      hull.visible = !(aboard !== null && cars[aboard] === c && Math.abs(pose.z - z) < HALF && Math.abs(pose.x - c.x) < c.long / 2);
      wheels.forEach((w, k) => { g.children[k + 1].rotation.x = (c.x * dir) / w.radius; });
    });
  });
  return (
    <>
      {buses.map((c, i) => (
        <group key={i} ref={(g) => { roots.current[i] = g; }}>
          <group>
            <group ref={(g) => { hulls.current[i] = g; }}>
              {body.map((b) => <mesh key={b.name} geometry={b.geometry} material={FINISH[b.name]} position={b.at} quaternion={b.turn} scale={b.size} />)}
              <Sheet at={[0, 2.71, 5.83]} size={[1.0, 0.2]} mat={number} />
            </group>
            {aboard !== null && cars[aboard] === c && <BusInside />}
          </group>
          {wheels.map((w, k) => (
            <group key={k} position={w.at}><group rotation-y={w.s > 0 ? 0 : Math.PI}>
              <mesh geometry={w.round} material={tyre} /><mesh geometry={w.rim.geometry} material={rim} position={w.rim.at} quaternion={w.rim.turn} scale={w.rim.size} />
            </group></group>
          ))}
          <Sheet at={[0, 0.013, 0]} size={[3.7, 13.4]} mat={M.contact} turn={FLAT} />
        </group>
      ))}
    </>
  );
}
useGLTF.preload(ASSETS.bus);
