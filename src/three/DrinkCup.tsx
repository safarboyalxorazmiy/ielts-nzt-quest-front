/** The paper cup while the visitor drinks at the cooler, or a coffee once the machine has made it: it comes up into view, tips towards them as the
 *  head tilts back a little, and goes down again. Drawn after the camera is placed, so it moves with the view. */
import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useRef } from 'react';
import type { Group, Material, Mesh, MeshStandardMaterial } from 'three';
import { DoubleSide } from 'three';
import { BREW_SECONDS, useCoffee } from './coffee';
import { SIP_SECONDS, useWater } from './water';

const smooth = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };

/** Where the cup is in the view, `t` from 0 to 1 through the drink: its place in front of the eye, its turn, and how
 *  far it is tipped. */
function cupLocal(t: number) {
  const up = Math.min(smooth(t / 0.22), smooth((1 - t) / 0.18));
  const tip = Math.min(smooth((t - 0.25) / 0.18), smooth((0.82 - t) / 0.14));
  return {
    tip,
    pos: [0.05 - 0.03 * tip, -0.36 + 0.24 * up + 0.04 * tip, -0.26 + 0.07 * tip] as const,
    rot: [tip * 1.25, 0, -0.1 + 0.1 * tip] as const,
  };
}

export function DrinkCup() {
  const camera = useThree((s) => s.camera);
  const holder = useRef<Group>(null);
  const cup = useRef<Group>(null);
  const water = useRef<Mesh>(null), band = useRef<Mesh>(null);
  useFrame(() => {
    const brew = useCoffee.getState().at, at = brew !== null ? brew + BREW_SECONDS * 1000 : useWater.getState().sipping, h = holder.current, c = cup.current;
    if (!h || !c) return;
    if (at === null || performance.now() < at) { h.visible = false; return; }
    const t = (performance.now() - at) / 1000 / SIP_SECONDS;
    const { tip, pos, rot } = cupLocal(t);
    camera.rotateX(tip * 0.3);   // the head tilts back with the cup
    h.visible = true;
    h.position.copy(camera.position);
    h.quaternion.copy(camera.quaternion);
    c.position.set(...pos);
    c.rotation.set(...rot);
    if (water.current) { water.current.visible = t < 0.62; (water.current.material as MeshStandardMaterial).color.set(brew !== null ? '#5a331c' : '#8fc8ef'); }
    if (band.current) (band.current.material as MeshStandardMaterial).color.set(brew === null ? '#c4141d' : useCoffee.getState().bought ? '#0a6b45' : '#6b4226');
  }, 0);
  // Drawn after everything else and over a cleared depth buffer, so a wall the visitor stands close to never cuts through it.
  useLayoutEffect(() => { holder.current?.traverse((o) => { if ((o as Mesh).isMesh) { const m = o as Mesh; m.renderOrder = m.userData.clear ? 1000 : 1001; (m.material as Material).transparent = true; } }); }, []);
  return (
    <group ref={holder} visible={false}>
      <mesh position={[0, 0, -0.2]} frustumCulled={false} userData={{ clear: true }} onBeforeRender={(gl) => gl.clearDepth()}>
        <planeGeometry args={[0.001, 0.001]} /><meshBasicMaterial opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
      <group ref={cup}>
        <mesh><cylinderGeometry args={[0.032, 0.024, 0.08, 24, 1, true]} /><meshStandardMaterial color="#f4f2ec" roughness={0.8} side={DoubleSide} /></mesh>
        <mesh ref={band} position={[0, 0.012, 0]}><cylinderGeometry args={[0.0305, 0.0275, 0.018, 24, 1, true]} /><meshStandardMaterial color="#c4141d" roughness={0.7} /></mesh>
        <mesh position={[0, -0.04, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.024, 24]} /><meshStandardMaterial color="#ecebe4" roughness={0.8} side={DoubleSide} /></mesh>
        <mesh ref={water} position={[0, 0.026, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.03, 24]} /><meshStandardMaterial color="#8fc8ef" roughness={0.15} transparent opacity={0.85} /></mesh>
      </group>
    </group>
  );
}
