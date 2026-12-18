/** The paper cup in the visitor's hand while they drink at the cooler: it comes up into view, tips towards them as the
 *  head tilts back a little, and goes down again. Drawn after the camera is placed, so it moves with the view. */
import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group, Mesh } from 'three';
import { DoubleSide } from 'three';
import { SIP_SECONDS, useWater } from './water';

const smooth = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };

export function DrinkCup() {
  const camera = useThree((s) => s.camera);
  const holder = useRef<Group>(null);
  const cup = useRef<Group>(null);
  const water = useRef<Mesh>(null);
  useFrame(() => {
    const at = useWater.getState().sipping, h = holder.current, c = cup.current;
    if (!h || !c) return;
    if (at === null) { h.visible = false; return; }
    const t = (performance.now() - at) / 1000 / SIP_SECONDS;
    const up = Math.min(smooth(t / 0.22), smooth((1 - t) / 0.18));
    const tip = Math.min(smooth((t - 0.25) / 0.18), smooth((0.82 - t) / 0.14));
    camera.rotateX(tip * 0.3);   // the head tilts back with the cup
    h.visible = true;
    h.position.copy(camera.position);
    h.quaternion.copy(camera.quaternion);
    c.position.set(0.05 - 0.03 * tip, -0.36 + 0.24 * up + 0.04 * tip, -0.26 + 0.07 * tip);
    c.rotation.set(tip * 1.25, 0, -0.1 + 0.1 * tip);
    if (water.current) water.current.visible = t < 0.62;
  }, 0);
  return (
    <group ref={holder} visible={false}>
      <group ref={cup}>
        <mesh renderOrder={10}><cylinderGeometry args={[0.032, 0.024, 0.08, 24, 1, true]} /><meshStandardMaterial color="#f4f2ec" roughness={0.8} side={DoubleSide} /></mesh>
        <mesh position={[0, 0.012, 0]} renderOrder={10}><cylinderGeometry args={[0.0305, 0.0275, 0.018, 24, 1, true]} /><meshStandardMaterial color="#c4141d" roughness={0.7} /></mesh>
        <mesh position={[0, -0.04, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.024, 24]} /><meshStandardMaterial color="#ecebe4" roughness={0.8} side={DoubleSide} /></mesh>
        <mesh ref={water} position={[0, 0.026, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.03, 24]} /><meshStandardMaterial color="#8fc8ef" roughness={0.15} transparent opacity={0.85} /></mesh>
      </group>
    </group>
  );
}
